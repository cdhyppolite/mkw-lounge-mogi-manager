/** @typedef {import("./race.js").Placement} Placement */

import { t } from "./i18n/i18n.js";
import { normalizeName, Player } from "./player.js";

export const MAX_ROSTER_SIZE = 24;

/** @param {string} mode */
export function getAllowedRosterSizes(mode) {
	if (mode === '8dx') return [MAX_ROSTER_SIZE / 2];
	if (mode === 'ko') return [MAX_ROSTER_SIZE];
	return [MAX_ROSTER_SIZE / 2, MAX_ROSTER_SIZE];
}

export class Roster {
	/** @type {string} */
	#tier;
	get tier() { return this.#tier; }

	/** @type {boolean} */
	#isWar = false;
	get isWar() { return this.#isWar; }

	/** @type {boolean} */
	#isMkc = false;
	get isMkc() { return this.#isMkc; }

	/** @type {string[]} */
	#warTags = [];
	get warTags() { return this.#warTags; }

	/** @param {string} tier */
	constructor(tier) {
		this.#tier = tier;
	}

	/** @type {Player[]} */
	#roster = [];

	/** @param {Player} player */
	add(player) {
		if (this.is24p) throw new Error('Roster is full');
		this.#roster.push(player);
	}

	get size() { return this.#roster.length; }
	get is24p() { return this.#roster.length === MAX_ROSTER_SIZE; }
	[Symbol.iterator]() { return this.#roster.toSorted((a, b) => a.seed - b.seed)[Symbol.iterator](); }

	/** @param {string} id */
	byId(id) { return this.#roster.find(p => p.id === id); }

	/** @param {Placement[]} placements */
	lockIGNsFromPlacements(placements) {
		for (const row of placements){
			if( !row.playerId) continue;
			const ply = this.byId(row.playerId);
			if (!ply) continue;
			const raw = row.ocrText.trim();
			const norm = normalizeName(raw);
			if (!norm) continue;
			ply.activePlayer.ign = raw;
		}
	}

	/** @param {string} input */
	static parse(input) {
		const lines = input.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
		const first = lines[0];

		const warHeader = first?.match(/^WAR\s*-\s*(.+?)\s+vs\s+(.+)$/i);
		if (warHeader) {
			lines.shift();
			const WAR_TEAM_SIZE = 6;
			const tags = [warHeader[1].trim(), warHeader[2].trim()];
			const roster = new Roster('WAR');
			roster.#isWar = true;
			// Collect however many names the user knows per team. Unknown slots are
			// padded with numbered placeholders so the roster can start straight away;
			// the remaining members can be filled in via Edit roster before race 1.
			const namesBySeed = /** @type {Map<number,string[]>} */(new Map());
			const re = /^(\d+)\.\s+(.+)$/;
			for (const line of lines) {
				const m = re.exec(line);
				if (!m) throw new Error(t('rosterSetup.badLine', { line }));
				const seed = Number(m[1]);
				if (seed < 1 || seed > 2) throw new Error(t('rosterSetup.badLine', { line }));
				const names = String(m[2]).split(',').map(x => x.trim()).filter(Boolean);
				if (names.length > WAR_TEAM_SIZE) throw new Error(t('rosterSetup.badLine', { line }));
				namesBySeed.set(seed, names);
			}
			for (let seed = 1; seed <= 2; seed++) {
				const names = namesBySeed.get(seed) ?? [];
				for (let i = 0; i < WAR_TEAM_SIZE; i++) {
					const name = names[i] || `Player ${(seed - 1) * WAR_TEAM_SIZE + i + 1}`;
					roster.add(new Player(`seed-${seed}-${i}`, name, seed, 0));
				}
			}
			roster.#warTags = tags;
			return roster;
		}

		const tier = first?.match(/Tier (\w+)$/);
		const hasRoomHeader = /^Room\s+\d+/i.test(first ?? '');
		if (hasRoomHeader) lines.shift();

		// MKC roster rows can be recognized by their friend-code format, with or without a Room header.
		const isMkcRoster = lines.some(line => /\|\s*.+\((?:\d{4}-\d{4}-\d{4}|\d{12})\)$/.test(line));
		if (isMkcRoster) {
			// A row may list teammates with " + "; only the in-game name after "|" is used.
			const memberPattern = /^(.+?)\s*\|\s*(.+?)\s+\((\d{4}-\d{4}-\d{4}|\d{12})\)$/;
			const mkcRows = lines.map(line => line.split(/\s+\+\s+/).map(member => {
				const match = memberPattern.exec(member);
				if (!match) throw new Error(t('rosterSetup.badLine', { line }));
				return match[2].trim();
			}));
			const teamSize = mkcRows[0]?.length ?? 0;
			// Keep team rows consistent so a malformed roster cannot silently shift team membership.
			if (!teamSize || mkcRows.some(players => players.length !== teamSize)) {
				const invalidRow = lines[mkcRows.findIndex(players => players.length !== teamSize)];
				throw new Error(t('rosterSetup.badLine', { line: invalidRow ?? first }));
			}

			// Add CPUs to not full MKC roster
			let playerCount = mkcRows.length * teamSize;
			const targetSize = playerCount <= MAX_ROSTER_SIZE / 2
				? MAX_ROSTER_SIZE / 2
				: playerCount < MAX_ROSTER_SIZE ? MAX_ROSTER_SIZE : playerCount;
			let cpuNumber = 1;
			while (playerCount < targetSize) {
				const missingPlayers = Math.min(teamSize, targetSize - playerCount);
				mkcRows.push(Array.from({ length: missingPlayers }, () => `CPU ${cpuNumber++}`));
				playerCount += missingPlayers;
			}

			const roster = new Roster(hasRoomHeader ? 'SQ' : '?');
			roster.#isMkc = true;
			// Each input row is one seed; MKC rosters have no MMR, so store zero for every player.
			mkcRows.forEach((players, rowIndex) => {
				const seed = rowIndex + 1;
				players.forEach((name, playerIndex) => {
					roster.add(new Player(`seed-${seed}-${playerIndex}`, name, seed, 0));
				});
			});
			return roster;
		}
		const roster = new Roster(tier ? tier[1] : '?');
		const re = /^(\d+)\.\s+(.*?)\s+\((\d+)\s*MMR\)$/;
		for( const line of lines) {
			const m = re.exec(line);
			if(!m) throw new Error(t('rosterSetup.badLine', { line }));
			const seed  = Number(m[1]);
			const names = String(m[2]).split(',').map(x => x.trim()).filter(Boolean);
			const mmr   = Number(m[3]);
			for( let i = 0; i < names.length; i++) {
				const player = new Player(`seed-${seed}-${i}`, names[i], seed, mmr);
				roster.add(player);
			}
		}
		return roster;
	}
}
