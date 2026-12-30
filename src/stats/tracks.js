// Track list for labeling. Source of truth is the stats server (GET /api/tracks);
// a cached copy lives in localStorage, and the mode-specific JSON is the bundled fallback.

import { fetchTracks } from './api.js';
import { statsSettings } from './settings.js';
import { getGameMode } from '../util.js';

/**
 * @typedef {Object} Track
 * @prop {string} abbr abbreviation, the track's identifier
 * @prop {string} name
 * @prop {string|null} cup
 * @prop {boolean} isRetro
 * @prop {string|null} origin
 * @prop {string[]} aliases
 */

import { t } from '../i18n/i18n.js';

export const UNKNOWN_ABBR = '?';

/**
 * Canonical separator for connecting tracks. Input also accepts TO<FROM and stores it as FROM>TO.
 * A race label is stored as "ABBR", "?" or "FROM>TO".
 */
export const CONNECTING_SEPARATOR = '>';

/**
 * @param {string} label Stored race label
 * @returns {{abbr:string, from:string|null, connecting:boolean}} abbr = destination track for connecting routes
 */
export function splitLabel(label) {
	const i = label.indexOf(CONNECTING_SEPARATOR);
	if (i < 0) return { abbr: label, from: null, connecting: false };
	return { abbr: label.slice(i + 1), from: label.slice(0, i), connecting: true };
}

/** @type {Map<string, Promise<Track[]>>} */
const bundled = new Map();
let lastBackgroundRefresh = 0;

/**
 * @param {unknown} raw
 * @returns {Track[]}
 */
function sanitize(raw) {
	if (!Array.isArray(raw)) throw new Error('Track list is not an array');
	/** @type {Track[]} */
	const out = [];
	for (const t of raw) {
		if (!t || typeof t !== 'object') continue;
		const abbr = String(t.abbr ?? '').trim();
		const name = String(t.name ?? '').trim();
		if (!abbr || !name || abbr === UNKNOWN_ABBR) continue;
		out.push({
			abbr, name,
			cup: typeof t.cup === 'string' ? t.cup : null,
			isRetro: !!t.isRetro,
			origin: typeof t.origin === 'string' ? t.origin : null,
			aliases: Array.isArray(t.aliases) ? t.aliases.map((/** @type {unknown} */ a) => String(a).trim()).filter(Boolean) : [],
		});
	}
	return out;
}

/**
 * @param {string} mode
 */
async function loadBundled(mode) {
	const cached = bundled.get(mode);
	if (cached) return cached;

	const filename = mode === 'ko' ? 'tracks-KO.json' : mode === '8dx' ? 'tracks-8dx.json' : 'tracks.json';
	const tracks = fetch(new URL(`./${filename}`, import.meta.url))
		.then(res => res.json())
		.then(sanitize)
		.catch(e => {
			console.warn(`Could not load bundled ${filename}`, e);
			return [];
		});
	bundled.set(mode, tracks);
	return tracks;
}

/**
 * Keep the selected bundled file authoritative while using server metadata when available.
 * @param {Track[]} serverTracks
 * @param {Track[]} bundledTracks
 * @returns {Track[]}
 */
function restrictToBundledTracks(serverTracks, bundledTracks) {
	const serverByAbbr = new Map(serverTracks.map(track => [track.abbr.toUpperCase(), track]));
	return bundledTracks.map(track => {
		const serverTrack = serverByAbbr.get(track.abbr.toUpperCase());
		return serverTrack ? { ...serverTrack, abbr: track.abbr } : track;
	});
}

/** @returns {Track[]|null} */
function readCache() {
	const raw = statsSettings.tracksCache;
	if (!raw) return null;
	try {
		const parsed = JSON.parse(raw);
		if (parsed?.server !== statsSettings.serverUrl) return null;
		const list = sanitize(parsed.tracks);
		return list.length ? list : null;
	} catch { return null; }
}

/**
 * Fetch the list from the configured server and cache it.
 * @param {string} [server]
 * @returns {Promise<Track[]>}
 */
export async function refreshTracksFromServer(server) {
	const list = sanitize(await fetchTracks(server));
	if (!list.length) throw new Error('Server returned an empty track list');
	statsSettings.tracksCache = JSON.stringify({ server: server ?? statsSettings.serverUrl, fetchedAt: new Date().toISOString(), tracks: list });
	return list;
}

/**
 * Current best track list: server (cached, refreshed in the background) or the bundled fallback.
 * @returns {Promise<TrackList>}
 */
export async function loadTracks() {
	const mode = getGameMode();
	const bundledTracks = await loadBundled(mode);
	const allowConnecting = mode === 'vs';
	if (statsSettings.serverConfigured) {
		const cached = readCache();
		if (cached) {
			if (Date.now() - lastBackgroundRefresh > 5 * 60 * 1000) {
				lastBackgroundRefresh = Date.now();
				refreshTracksFromServer().catch(() => { /* keep cache */ });
			}
			return new TrackList(restrictToBundledTracks(cached, bundledTracks), 'server (cached)', allowConnecting);
		}
		try {
			const serverTracks = await refreshTracksFromServer();
			return new TrackList(restrictToBundledTracks(serverTracks, bundledTracks), 'server', allowConnecting);
		} catch (e) {
			console.warn('Could not fetch tracks from the stats server, using bundled list', e);
		}
	}
	return new TrackList(bundledTracks, 'bundled', allowConnecting);
}

export class TrackList {
	/** @type {Track[]} */ tracks;
	/** @type {string} */ source;
	/** @type {boolean} */ allowsConnecting;
	/** @type {Map<string, Track>} */ #lookup = new Map();

	/**
	 * @param {Track[]} tracks
	 * @param {string} source
	 * @param {boolean} allowsConnecting
	 */
	constructor(tracks, source, allowsConnecting) {
		this.tracks = tracks;
		this.source = source;
		this.allowsConnecting = allowsConnecting;
		for (const t of tracks) this.#lookup.set(t.abbr.toUpperCase(), t);
		for (const t of tracks) for (const a of t.aliases) if (!this.#lookup.has(a.toUpperCase())) this.#lookup.set(a.toUpperCase(), t);
	}

	/**
	 * Resolve typed input (case-insensitive abbreviation or alias).
	 * @param {string} input
	 * @returns {Track|null}
	 */
	resolve(input) {
		return this.#lookup.get(input.trim().toUpperCase()) ?? null;
	}

	/**
	 * Resolve a whole typed label: "bc", "?", "mbc>cc" or its reverse "cc<mbc".
	 * @param {string} input
	 * @returns {string|null} Canonical label, or null if any part is unknown
	 */
	resolveLabel(input) {
		const raw = input.trim();
		// Connecting routes are only valid in the standard VS game mode.
		if (!this.allowsConnecting && /[<>→]/.test(raw)) return null;
		/** @param {string} part */
		const one = part => part.trim() === UNKNOWN_ABBR ? UNKNOWN_ABBR : (this.resolve(part)?.abbr ?? null);
		if (raw.includes('<')) {
			const parts = raw.split('<');
			if (parts.length !== 2 || parts.some(part => /[>→]/.test(part))) return null;
			const [to, from] = parts.map(one);
			if (!from || !to) return null;
			return `${from}${CONNECTING_SEPARATOR}${to}`;
		}
		const value = raw.replace(/\s*(?:→|->)\s*/g, CONNECTING_SEPARATOR).replace(/\s*>\s*/g, CONNECTING_SEPARATOR);
		const parts = value.split(CONNECTING_SEPARATOR);
		if (parts.length > 2) return null;
		if (parts.length === 1) return value ? one(value) : null;
		const [from, to] = parts.map(one);
		if (!from || !to) return null;
		return `${from}${CONNECTING_SEPARATOR}${to}`;
	}

	/**
	 * Human-readable description of a stored label.
	 * @param {string} label
	 */
	describeLabel(label) {
		/** @param {string} abbr */
		const nameOf = abbr => abbr === UNKNOWN_ABBR ? t('statsLabeler.unknownTrack') : (this.byAbbr(abbr) ? trackLabel(/** @type {Track} */(this.byAbbr(abbr))) : abbr);
		const { abbr, from, connecting } = splitLabel(label);
		if (connecting) return t('statsLabeler.connectingDescription', { from: nameOf(/** @type {string} */(from)), to: nameOf(abbr) });
		if (abbr === UNKNOWN_ABBR) return t('statsLabeler.unknownRace');
		return nameOf(abbr);
	}

	/** @param {string} abbr */
	byAbbr(abbr) {
		return this.tracks.find(t => t.abbr === abbr) ?? null;
	}

	/**
	 * Autocomplete suggestions, best first.
	 * @param {string} input
	 * @param {number} [limit]
	 * @returns {Track[]}
	 */
	suggest(input, limit = 6) {
		const q = input.trim().toUpperCase();
		if (!q || q === UNKNOWN_ABBR) return [];

		/** @param {Track} t */
		const rank = t => {
			const abbr = t.abbr.toUpperCase();
			const aliases = t.aliases.map(a => a.toUpperCase());

			if (abbr === q) return 0;
			if (aliases.includes(q)) return 1;
			if (abbr.startsWith(q)) return 2;
			if (aliases.some(a => a.startsWith(q))) return 3;

			const name = t.name.toUpperCase();
			if (name.split(/[\s.'-]+/).some(w => w.startsWith(q))) return 4;
			if (name.includes(q)) return 5;
			if (q.length >= 2 && levenshtein(q, abbr) <= 1) return 6;

			return -1;
		};

		return this.tracks
			.map(t => ({ t, r: rank(t) }))
			.filter(x => x.r >= 0)
			.sort((a, b) => a.r - b.r || a.t.abbr.localeCompare(b.t.abbr))
			.slice(0, limit)
			.map(x => x.t);
	}
}

/** @param {Track} t */
export function trackLabel(t) {
	const retro = t.isRetro ? ` (retro${t.origin ? `, ${t.origin}` : ''})` : '';
	return `${t.name}${retro}`;
}

/**
 * @param {string} a
 * @param {string} b
 */
function levenshtein(a, b) {
	const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
	for (let i = 1; i <= a.length; i++) {
		let prev = dp[0];
		dp[0] = i;
		for (let j = 1; j <= b.length; j++) {
			const tmp = dp[j];
			dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
			prev = tmp;
		}
	}
	return dp[b.length];
}
