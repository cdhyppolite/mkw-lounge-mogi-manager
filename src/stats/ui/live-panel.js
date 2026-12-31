// Live stats panel, shown under the scoreboard while linked to a stats server:
// - This room: MMR for each finishing place and notable people in the room (room-panel.js).
// - Next track: where you start the next race (= where you just finished, or what you choose:
//   race 1, or after the room reopened) and the server's "Pick a track for your start position"
//   ranking for it: tracks to pick, and to avoid.
// - Each race's start position can be changed too (it's sent with the stats).
// - Tracks: each race's recognised track. The best guess is used as is; one click swaps to
//   guess 2 or 3, or type any other abbreviation.

/**
 * @typedef {import("../session.js").StatsSession} StatsSession
 * @typedef {import("../auto-tracks.js").TrackRecognizer} TrackRecognizer
 * @typedef {import("../tracks.js").TrackList} TrackList
 * @typedef {import("../../race.js").Race} Race
 */

import { fmt, onLocaleChange, t } from '../../i18n/i18n.js';
import { fetchStartPicks } from '../api.js';
import { RECOGNIZER_STATUS_EVENT } from '../auto-tracks.js';
import { LABELS_CHANGED_EVENT } from '../session.js';
import { statsSettings } from '../settings.js';
import { loadTracks, splitLabel, trackLabel, UNKNOWN_ABBR } from '../tracks.js';
import { el } from './dom.js';
import { createRoomPanel } from './room-panel.js';
import { pickSelf } from './self-picker.js';

const PICKS_SHOWN = 5;
const AVOID_SHOWN = 3;

/** @param {number|null|undefined} x */
const signed = x => x == null ? '—' : `${x > 0 ? '+' : x < 0 ? '−' : '±'}${Math.abs(x).toFixed(1)}`;
/** @param {number|null|undefined} x */
const dec = x => x == null ? '—' : x.toFixed(1);
/** @param {number} n */
const place = n => fmt.place(n).trim();

/**
 * @param {StatsSession} session
 * @param {TrackRecognizer} recognizer
 * @returns {{ refresh: () => void, reloadPicks: () => void, element: HTMLElement }}
 */
export function createLivePanel(session, recognizer) {
	const mogi = session.mogi;
	/** @type {TrackList|null} */ let tracks = null;
	/** @type {any} */ let startPicks = null;
	let startPicksError = false;
	let startPicksLoading = false;

	const nextBody = el('div', { class: 'stats-next' });
	const status = el('span', { class: 'muted stats-live-status', 'aria-live': 'polite' });
	const list = el('ol', { class: 'stats-live-races' });
	const datalist = el('datalist', { id: 'stats-live-tracklist' });
	const nextHeading = el('h2', {}, t('statsLive.nextTrack'));
	const tracksHeading = el('h2', {}, t('statsLive.tracks'));
	const section = el('section', { class: 'panel stats-live' },
		nextHeading,
		nextBody,
		el('div', { class: 'row stats-live-head' }, tracksHeading, status),
		list,
		datalist,
	);

	/** The user's roster player: the one chosen this mogi, else the remembered name if it's in the roster. */
	const me = () => session.selfPlayer ?? [...mogi.roster].find(p => p.name === statsSettings.selfName) ?? null;

	const room = createRoomPanel(session, me);
	section.prepend(room.element);

	/**
	 * Start-position picker for race number n: "auto" = the previous finish, or a place you choose.
	 * @param {number} n
	 * @param {import("../../player.js").Player|null} p
	 * @param {string} label
	 */
	const startSelect = (n, p, label) => {
		const { start, entered, finish } = session.startOf(n, p?.id);
		const count = Math.max(12, mogi.roster.size);
		const sel = /** @type {HTMLSelectElement} */(el('select', {
			class: `stats-start${entered ? ' is-entered' : ''}${start == null ? ' is-missing' : ''}`, 'aria-label': label,
			title: t(n === 1 ? 'statsLive.startRaceOneTitle' : 'statsLive.startRaceTitle'),
		},
			el('option', { value: '' }, finish != null ? `${place(finish)} (${t('statsLive.auto')})` : '—'),
			...Array.from({ length: count }, (_, i) => el('option', { value: String(i + 1) }, place(i + 1))),
		));
		sel.value = entered ? String(start) : '';
		sel.addEventListener('change', () => session.setStart(n, sel.value ? Number(sel.value) : null));
		return sel;
	};

	const loadStartPicks = async () => {
		if (startPicksLoading) return;
		startPicksLoading = true;
		try {
			startPicks = await fetchStartPicks(statsSettings.selfPlayerId);
			startPicksError = false;
		} catch (e) {
			console.warn('Could not load start-position picks', e);
			startPicksError = true;
		} finally {
			startPicksLoading = false;
			renderNext();
		}
	};

	const renderNext = () => {
		const races = session.races;
		const p = me();
		const who = p
			? el('span', { class: 'muted' }, ` ${t('statsLive.asPlayer', { name: p.name })} `)
			: null;
		const change = el('button', { type: 'button', class: 'stats-link' }, p ? t('statsLive.changePlayer') : t('statsLive.whichPlayer'));
		change.addEventListener('click', async () => {
			const name = await pickSelf(mogi, session.selfName);
			if (name) { session.setSelfName(name); renderNext(); room.refresh(); }
		});

		if (!p) return nextBody.replaceChildren(el('p', {}, t('statsLive.choosePlayerForPicks'), change));
		if (mogi.ended) return nextBody.replaceChildren(el('p', { class: 'muted' }, t('statsLive.mogiFinished')));
		const n = races.length + 1;
		const { start, entered, finish } = session.startOf(n, p.id);
		const note = entered ? (finish != null && finish !== start ? ` · ${t('statsLive.finishedPlaceRace', { place: place(finish), race: n - 1 })}` : '')
			: finish != null ? ` · ${t('statsLive.whereFinishedRace', { race: n - 1 })}` : '';
		const intro = el('p', { class: 'stats-next-start' },
			`${t('statsLive.raceStart', { race: n })} `, startSelect(n, p, t('statsLive.startPositionAria', { race: n })), el('span', { class: 'muted' }, note), who, change);
		if (start == null) {
			return nextBody.replaceChildren(intro, el('p', { class: 'muted' }, n === 1
				? t('statsLive.chooseStartRaceOne')
				: t('statsLive.placementMissing', { race: n - 1 })));
		}
		if (startPicksError) return nextBody.replaceChildren(intro, el('p', { class: 'stats-error' }, t('statsLive.startPicksError')));
		if (!startPicks) return nextBody.replaceChildren(intro, el('p', { class: 'muted' }, t('statsLive.loadingPicks')));
		if (!startPicks.races) return nextBody.replaceChildren(intro, el('p', { class: 'muted' }, t('statsLive.noMatchedRaces')));

		const st = startPicks.byStart?.[start - 1];
		const allowedTracks = new Set((tracks?.tracks ?? []).map(track => track.abbr.toUpperCase()));
		// Only the tracks present in the gamemode can be recommended.
		const listForStart = /** @type {any[]} */(startPicks.picks?.[start] ?? [])
			.filter(track => allowedTracks.has(String(track.abbr).toUpperCase()));
		const played = new Set(races.map(r => splitLabel(session.labelOf(r) ?? UNKNOWN_ABBR).abbr));
		// Tracks already raced this mogi are left out entirely; the next best/worst fill in.
		const open = listForStart.filter(t => !played.has(t.abbr));
		const best = open.filter(t => t.edge > 0).slice(0, PICKS_SHOWN);
		const worst = open.filter(t => t.edge < 0).slice(-AVOID_SHOWN).reverse();

		/** @param {any} t @param {'good'|'bad'} kind */
		const card = (track, kind) => el('div', {
			class: `stats-pick is-${kind}${track.n < 3 ? ' is-thin' : ''}`,
			title: t('statsLive.trackPickTitle', { name: track.name, edge: signed(track.edge), average: dec(track.avgPoints), finish: dec(track.avgFinish), count: track.n, fewRaces: track.n < 3 ? ` (${t('statsLive.fewRaces')})` : '' }),
		},
			el('strong', { class: 'mono' }, track.abbr), ' ',
			el('span', { class: 'stats-pick-name' }, track.name),
			el('span', { class: 'stats-pick-edge' }, signed(track.edge)),
			el('small', { class: 'muted' }, `n ${track.n}`),
		);
		nextBody.replaceChildren(
			intro,
			el('p', { class: 'muted small' }, st ? t('statsLive.baselineDescription', { place: place(start), points: dec(st.baseline) }) : ''),
			el('div', { class: 'stats-picks' }, el('span', { class: 'stats-picks-label' }, t('statsLive.pick')),
				...(best.length ? best.map(t => card(t, 'good')) : [el('span', { class: 'muted' }, played.size && listForStart.some(t => t.edge > 0) ? t('statsLive.allBetterPlayed') : t('statsLive.noBetterTrack'))])),
			...(worst.length ? [el('div', { class: 'stats-picks' }, el('span', { class: 'stats-picks-label' }, t('statsLive.avoid')), ...worst.map(t => card(t, 'bad')))] : []),
		);
	};

	/** @param {Race} race @param {string} label */
	const choose = (race, label) => {
		session.setLabel(race, label);
		recognizer.update(); // re-rank the other races with this track taken
	};

	const renderRaces = () => {
		const races = session.races;
		const recognitionError = recognizer.message.replace(/^Track recognition off:\s*/, '');
		const translatedRecognitionError = ({
			'the server has no labelled track examples yet': t('statsLive.recognitionNoExamples'),
			'Upload token rejected': t('statsLive.recognitionTokenRejected'),
			'This stats server is too old for track recognition (update it)': t('statsLive.recognitionServerOld'),
		})[recognitionError] ?? recognitionError;
		status.textContent = recognizer.status === 'loading' ? t('statsLive.recognitionLoading')
			: recognizer.status === 'ready' ? recognizer.message.startsWith('Image model unavailable')
				? t('statsLive.recognitionColorOnly')
				: t('statsLive.recognitionReady', { count: recognizer.exampleCount })
			: recognizer.status === 'error' ? t('statsLive.recognitionOff', { error: translatedRecognitionError })
			: '';
		status.classList.toggle('stats-error', recognizer.status === 'error');
		if (!races.length) {
			list.replaceChildren(el('li', { class: 'muted stats-live-empty' }, t('statsLive.emptyTracks')));
			return;
		}
		// Re-rendering mid-typing (a race finished recognising) keeps what you were typing.
		const focused = /** @type {HTMLInputElement|null} */(document.activeElement);
		const focusedIdx = focused?.dataset?.statsRace;
		const typing = focusedIdx != null ? focused?.value ?? '' : '';
		// Newest race first, so the latest track sits right under the scoreboard.
		list.replaceChildren(...races.map((race, i) => {
			const label = session.labelOf(race);
			const guesses = session.guessesOf(race);
			const auto = session.isAutoLabel(race);
			const working = recognizer.isWorking(race.timestamp);
			const describe = (/** @type {string} */ l) => tracks?.describeLabel(l) ?? l;

			const current = label
				? el('span', { class: 'stats-live-track', title: describe(label) },
					el('strong', { class: 'mono' }, label), ' ', el('span', {}, describe(label)),
					el('span', { class: `stats-tag${auto ? '' : ' is-manual'}` }, auto ? t('statsLive.auto') : t('statsLive.manual')))
				: el('span', { class: 'muted stats-live-track' }, working ? t('statsLive.recognising') : recognizer.status === 'ready' ? t('statsLive.notRecognised') : '—');

			const swaps = guesses.map((g, gi) => {
				const track = tracks?.byAbbr(g);
				const b = el('button', {
					type: 'button', class: `stats-guess${g === label ? ' is-on' : ''}`,
					title: t('statsLive.guessTitle', { number: gi + 1, track: track ? trackLabel(track) : g }), 'aria-pressed': String(g === label),
				}, el('small', { class: 'muted' }, `${gi + 1}`), ' ', g);
				b.addEventListener('click', () => choose(race, g));
				return b;
			});

			const input = el('input', {
				type: 'text', list: 'stats-live-tracklist', placeholder: t('statsLive.otherTrack'), size: '7', autocomplete: 'off',
				spellcheck: 'false', autocapitalize: 'off', 'aria-label': t('statsLive.raceTrackAria', { race: i + 1 }), 'data-stats-race': String(i),
			});
			const apply = () => {
				const v = input.value.trim();
				if (!v) return;
				const resolved = tracks?.resolveLabel(v) ?? null;
				if (!resolved) {
					input.classList.add('stats-error');
					input.title = t('statsLive.invalidTrackAbbr', { abbr: v });
					return;
				}
				input.value = '';
				choose(race, resolved);
			};
			input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); apply(); } if (e.key === 'Escape') input.value = ''; });
			input.addEventListener('change', apply);
			input.addEventListener('input', () => { input.classList.remove('stats-error'); input.title = ''; });

			const thumbnails = race.snapshotUrls.map((url, imageIndex) => {
				const thumb = el('img', {
					src: url,
					alt: t('statsLive.raceResultsAlt', { race: i + 1 }) + (race.snapshotUrls.length > 1 ? ` (${imageIndex + 1})` : ''),
					loading: 'lazy',
				});
				return el('a', { href: url, target: '_blank', rel: 'noreferrer', class: 'stats-live-thumb' }, thumb);
			});
			return el('li', { class: `stats-live-race${auto ? ' is-auto' : ''}` },
				el('span', { class: 'mono muted stats-live-num' }, `${t('statsLive.raceShort')}${i + 1}`),
				el('div', { class: 'stats-live-thumbnails' }, ...thumbnails),
				el('label', { class: 'stats-live-start' }, el('small', { class: 'muted' }, t('statsLive.start')), startSelect(i + 1, me(), t('statsLive.startPositionAria', { race: i + 1 }))),
				current,
				el('span', { class: 'row stats-live-swaps' }, ...swaps, input),
			);
		}).reverse());
		if (focusedIdx != null) {
			const again = /** @type {HTMLInputElement|null} */(list.querySelector(`[data-stats-race="${focusedIdx}"]`));
			if (again) { again.value = typing; again.focus(); }
		}
	};

	const refresh = () => {
		section.hidden = !statsSettings.liveEnabled;
		if (section.hidden) return;
		if (!startPicks && !startPicksError) loadStartPicks();
		room.refresh();
		renderNext();
		renderRaces();
	};

	onLocaleChange(() => {
		nextHeading.textContent = t('statsLive.nextTrack');
		tracksHeading.textContent = t('statsLive.tracks');
		room.refresh();
		renderNext();
		renderRaces();
	});

	loadTracks().then(t => {
		tracks = t;
		datalist.replaceChildren(...t.tracks.map(x => el('option', { value: x.abbr }, trackLabel(x))));
		renderNext();
		renderRaces();
	});

	session.addEventListener(LABELS_CHANGED_EVENT, () => { if (!section.hidden) { renderRaces(); renderNext(); } });
	recognizer.addEventListener(RECOGNIZER_STATUS_EVENT, () => { if (!section.hidden) renderRaces(); });

	return {
		element: section,
		refresh,
		/** Reload the picks (e.g. after the server settings changed). */
		reloadPicks: () => { startPicks = null; startPicksError = false; refresh(); },
	};
}
