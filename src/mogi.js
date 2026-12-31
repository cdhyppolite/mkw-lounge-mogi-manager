import { Roster } from './roster.js';
import { Placement, POINTS_BY_PLACEMENT_12P, POINTS_BY_PLACEMENT_24P, POINTS_BY_PLACEMENT_KO_TOUR_SQ, Race } from './race.js';
import { info, success } from './ui/toast.js';
import { onLocaleChange, t } from './i18n/i18n.js';
import { Team } from './team.js';
import { getGameMode } from './util.js';

/** @type {Map<string, number>} */
const raceCountOverrides = new Map();

/**
 * @param {string} mode
 */
export function getAltRaceCounts(mode) {
	return mode === 'ko' ? [3, 5] : [8, 12];
}

export function getRaceCount() {
	const mode = getGameMode();
	return raceCountOverrides.get(mode) ?? (mode === 'ko' ? 5 : 12);
}

/**
 * Store an MKC roster's selected race count for the current game mode.
 * @param {string} mode
 * @param {number} count
 */
export function setRaceCountForMode(mode, count) {
	if (!Number.isInteger(count) || count < 1) throw new Error(`Invalid race count for ${mode}: ${count}`);
	raceCountOverrides.set(mode, count);
}

export class Mogi extends EventTarget {
	/** @type {Roster} */ #roster;
	get roster() { return this.#roster; }

	/** @type {Race[]} */ #races = [];
	get races() { return [...this.#races]; }

	get size() { return this.#races.length; }
	get ended() { return this.#races.length >= getRaceCount(); }
	get maxScore() { 
		const points = getGameMode() === 'ko'
			? POINTS_BY_PLACEMENT_KO_TOUR_SQ
			: this.#roster.is24p ? POINTS_BY_PLACEMENT_24P : POINTS_BY_PLACEMENT_12P;
		return points.reduce((a, b) => a + b) * getRaceCount();
	}

	/** @type {number} */
	#startTime = Date.now();
	get startDate() { return new Date(this.#startTime); }

	playersPerTeam = 1;
	/** @type {Team[]} */ #teams = [];
	get teams() { return [...this.#teams]; }
	/** @param {number} seed */
	teamBySeed(seed) { return this.#teams.find(t => t.seed === seed); }

	/** @param {Roster} roster */
	constructor(roster) {
		super();
		this.#roster = roster;
		const players = [...roster];
		this.playersPerTeam = players.filter(p => p.seed === 1).length;
		if( this.playersPerTeam > 1) {
			const teamCount = Math.max(...players.map(p=>p.seed));
			for( let i = 1; i <= teamCount; i++) {
				const team = new Team(i, players.filter(p => p.seed === i));
				if (roster.isWar && roster.warTags[i - 1]) team.tag = roster.warTags[i - 1];
				this.#teams.push(team);
			}
		}
		window.addEventListener('beforeunload', e => {
			if( this.#races.length > 0 && !this.ended) {
				e.preventDefault();
				e.returnValue = '';
			}
		});
		queueMicrotask(() => this.triggerUpdate());
		onLocaleChange(() => this.triggerUpdate()); // refresh all dynamic UI elements
	}

	triggerUpdate() {
		this.dispatchEvent(new Event('update'));
	}

	/**
	 * @param {Race} race
	 */
	addRace(race) {
		if( this.ended) throw new Error('Too many races');
		this.#races.push(race);
		this.triggerUpdate();
		success(t('capture.raceSaved', { number: this.#races.length }));
	}

	/**
	 * @param {number} idx
	 * @param {Placement[]} placements
	 */
	updateRace(idx, placements) {
		const oldRace = this.#races.at(idx);
		if( !oldRace) throw new Error('Race not found');
		const newRace = oldRace.withPlacements(placements);
		this.#races.splice(idx, 1, newRace);
		this.triggerUpdate();
		success(t('editRace.raceUpdated', { number: idx+1 }));
	}

	/**
	 * Swap two players' placements across every captured race.
	 * @param {string} firstPlayerId
	 * @param {string} secondPlayerId
	 */
	swapPlayerResults(firstPlayerId, secondPlayerId) {
		if (firstPlayerId === secondPlayerId) throw new Error('Choose two different players');
		const firstPlayer = this.#roster.byId(firstPlayerId);
		const secondPlayer = this.#roster.byId(secondPlayerId);
		if (!firstPlayer || !secondPlayer) throw new Error('Could not find both players in the roster');
		const updatedRaces = this.#races.map((race, index) => {
			const placements = race.placements;
			const firstIndex = placements.findIndex(p => p.playerId === firstPlayerId);
			const secondIndex = placements.findIndex(p => p.playerId === secondPlayerId);
			if (firstIndex < 0 || secondIndex < 0) {
				throw new Error(`Both players must have results in race ${index + 1}`);
			}
			const first = placements[firstIndex];
			const second = placements[secondIndex];
			if (!first || !second) throw new Error(`Could not read results in race ${index + 1}`);
			placements[firstIndex] = first.withPlacement(second.placement, second.dc)
				.withPlayerIdAndResolvedName(first.playerId, second.resolvedName);
			placements[secondIndex] = second.withPlacement(first.placement, first.dc)
				.withPlayerIdAndResolvedName(second.playerId, first.resolvedName);
			return race.withPlacements(placements);
		});
		const firstIgn = firstPlayer.activePlayer.rawIgn;
		firstPlayer.activePlayer.rawIgn = secondPlayer.activePlayer.rawIgn;
		secondPlayer.activePlayer.rawIgn = firstIgn;
		this.#races = updatedRaces;
		this.triggerUpdate();
	}

	/**
	 * @param {number} idx
	 */
	deleteRace(idx) {
		const race = this.#races.at(idx);
		if( !race) throw new Error('Race not found');
		this.#races.splice(idx, 1);
		this.triggerUpdate();
		info(t('editRace.raceDeleted', { number: idx+1 }));
	}

	/**
	 * @returns {Map<string,number>} Player ID => Score
	 */
	calculatePlayerScores() {
		const scores = new Map();
		for (const race of this.#races) {
			const playerScores = race.calculatePlayerScores();
			for (const [playerId, score] of playerScores) {
				const oldScore = scores.get(playerId) ?? 0;
				scores.set(playerId, oldScore + score);
			}
		}
		return scores;
	}

	export() {
		return {
			meta: {
				createdAt: this.startDate.toISOString(),
				playersPerTeam: this.playersPerTeam,
				tier: this.roster.tier,
				formatVersion: 5
			},
			roster: [...this.roster].map(p => ({
				id: p.id,
				name: p.name,
				seed: p.seed,
				mmr: p.mmr,
				ign: p.ign,
				substitutes: p.substitutes.map(s => ({
					id: s.id,
					name: s.name,
					ign: s.ign,
					joinedAt: s.joinedAt
				})),
				team: p.team?.index
			})),
			teams: this.#teams.map(t => ({
				index: t.index,
				seed: t.seed,
				tag: t.tag,
				colour: t.colour,
				icon: t.icon,
				players: t.players.map(p=>p.id)
			})),
			races: this.races.map(r => ({
				completedAt: new Date(r.timestamp).toISOString(),
				placements: r.placements.map(x => ({
					placement: x.placement,
					playerId: x.playerId,
					resolvedName: x.resolvedName,
					ocrText: x.ocrText,
					ocrConfidence: x.ocrConfidence,
					dc: x.dc,
					score: x.score
				}))
			}))
		};
	}
}
