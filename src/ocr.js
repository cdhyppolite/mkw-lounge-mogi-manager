import Tesseract from 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.esm.min.js';
import { preprocessCrop, snapshotBlobUrlFromCanvas } from './capture.js';
import { areNamesSimilar, normalizeName } from './player.js';
import { Placement } from './race.js';
import { manualResolve } from './ui/manual-resolution-dialog.js';
import { Config, isDebugMode, isGame8dx, popcount } from './util.js';

/** @typedef {import("./roster.js").Roster} Roster */
/**
 * @typedef {Object} Rect
 * @prop {number} x
 * @prop {number} y
 * @prop {number} w
 * @prop {number} h
 */

/**
 * @typedef {Object} OCRDebugRow
 * @prop {number} idx
 * @prop {Rect} rect
 * @prop {number} whiteRatio
 * @prop {string|null} rectSnapshotUrl
 * @prop {string} ocrText
 * @prop {number} confidence
 * @prop {string} normalized
 * @prop {boolean} wasBlank
 * @prop {string|null} assignedTo row index assigned to this OCR row (-1 if none)
 * @prop {number} assignedDistance final distance/cost used for this row
 * @prop {boolean} disconnected marked as disconnected due to blank
 * @prop {boolean} revokedAssign assignment revoked for exceeding max edit distance
 * @prop {boolean} ambiguousName assignment revoked due to similar names
 */
/**
 * @typedef {Object} OCRDebugReport
 * @prop {'success'|'no_scoreboard'|'manual_cancelled'|'error'} outcome
 * @prop {string} timestampISO
 * @prop {boolean} teamMode
 * @prop {number} canvasWidth
 * @prop {number} canvasHeight
 * @prop {string|null} canvasSnapshotUrl
 * @prop {string} whitelist
 * @prop {{ins:number,del:number,sub:number}} levCosts
 * @prop {number} maxEditDistance
 * @prop {number} maxNonBlankCost
 * @prop {number} blankCost
 * @prop {number} ignMismatchPenalty
 * @prop {OCRDebugRow[]} rows
 * @prop {number[][]} costMatrix
 * @prop {number[]} assignment player i -> row j
 * @prop {{place:number, playerId:string|null, resolvedName:string|null}[]} finalPlacements
 * @prop {string|undefined} errorMessage
 */
let _lastDebug = /** @type {OCRDebugReport|null} */(null);
export function getLastDebugReport() { return _lastDebug; }
function startNewDebugReport() {
	if( _lastDebug ) {
		/** @param {string|null} url */
		function tryRevokeUrl(url) {
			if( url && typeof url === 'string' && url.startsWith('blob:') ) {
				try { URL.revokeObjectURL(url); } catch {}
			}
		}
		tryRevokeUrl(_lastDebug.canvasSnapshotUrl);
		_lastDebug.rows.forEach(r => tryRevokeUrl(r.rectSnapshotUrl));
	}
	return _lastDebug = /** @type {OCRDebugReport} */({
		outcome: 'error',
		timestampISO: new Date().toISOString(),
		teamMode: false,
		canvasWidth: 0,
		canvasHeight: 0,
		canvasSnapshotUrl: null,
		whitelist: '',
		levCosts: { ins: 0, del: 0, sub: 0 },
		maxEditDistance: 0,
		maxNonBlankCost: 0,
		blankCost: 0,
		ignMismatchPenalty: 0,
		rows: [],
		costMatrix: [],
		assignment: [],
		finalPlacements: [],
		errorMessage: undefined
	});
}

/**
 * Build row rectangles from simple parameters
 * @param {{count:number,startY:number,rowHeight:number,vGap:number,x:number,w:number}} p
 * @returns {Rect[]}
 */
function generateRowRects(p) {
	const rects = [];
	for (let i = 0; i < p.count; i++) {
		rects.push({
			x: p.x,
			y: Math.round(p.startY + i * (p.rowHeight + p.vGap)),
			w: p.w,
			h: p.rowHeight
		});
	}

	return rects;
}

export const OCR_GRID = {
	canvasWidth: 1920,
	canvasHeight: 1080,
	nameRectsTop12: generateRowRects({count: 12, startY: 57, rowHeight: 47, vGap: 30, x: 1270, w: 340}),
	nameRectsBottom12: generateRowRects({count: 12, startY: 132, rowHeight: 47, vGap: 30, x: 1270, w: 340}),
	pauseRects12p: [
		...generateRowRects({count: 6, startY: 35, rowHeight: 47, vGap: 29, x: 260, w: 255}),
		...generateRowRects({count: 6, startY: 35, rowHeight: 47, vGap: 29, x: 670, w: 255}),
	],
	pauseRects24p: [
		...generateRowRects({count: 12, startY: 35, rowHeight: 47, vGap: 29, x: 260, w: 255}),
		...generateRowRects({count: 12, startY: 35, rowHeight: 47, vGap: 29, x: 670, w: 255}),
	],
	nameRects8dx: generateRowRects({count: 12, startY: 90, rowHeight: 47, vGap: 31, x: 1015, w: 330}), //use x = 1075 for offline test with cpu
	
	pauseRects8dx: [
		...generateRowRects({count: 6, startY: 103, rowHeight: 38, vGap: 94, x: 192, w: 290}),
		...generateRowRects({count: 6, startY: 103, rowHeight: 38, vGap: 94, x: 1058, w: 290}),
	],
	nameRectsKo: [
		...generateRowRects({count: 12, startY: 218, rowHeight: 42, vGap: 22, x: 179, w: 255}),
		...generateRowRects({count: 12, startY: 218, rowHeight: 42, vGap: 22, x: 700, w: 255}),
	],
};

/**
 * Directional, weighted edit distance from a -> b.
 * Costs are integers (keeps the assignment DP happy).
 * @param {string} a
 * @param {string} b
 * @param {{ins:number, del:number, sub:number}} w
 */
function levenshteinWeighted(a, b, w = { ins: 1, del: 1, sub: 1 }) {
	if (a === b) return 0;
	const al = a.length, bl = b.length;
	if (!al) return bl * w.ins;
	if (!bl) return al * w.del;

	const v0 = new Array(bl + 1);
	const v1 = new Array(bl + 1);
	for (let j = 0; j <= bl; j++) v0[j] = j * w.ins;

	for (let i = 0; i < al; i++) {
		v1[0] = (i + 1) * w.del;
		const ca = a.charCodeAt(i);
		for (let j = 0; j < bl; j++) {
			const cb = b.charCodeAt(j);
			const costSub = ca === cb ? 0 : w.sub;
			v1[j + 1] = Math.min(
				v1[j] + w.ins,        // insert into a (extra char in b)
				v0[j + 1] + w.del,    // delete from a
				v0[j] + costSub       // substitute / match
			);
		}
		for (let j = 0; j <= bl; j++) v0[j] = v1[j];
	}
	return v1[bl];
}

/**
 * Solve a rectangular assignment problem.
 *
 * Every OCR row gets assigned to exactly one player, while players
 * that do not appear on the scoreboard remain unassigned.
 *
 * @param {number[][]} cost - players x OCR rows
 * @returns {number[]} assignment array A where A[playerIndex] = ocrRowIndex,
 *                     or -1 if that player was not assigned an OCR row.
 */
function solveAssignmentDP(cost) {
	const playerCount = cost.length;
	if (playerCount === 0) return [];
	const rowCount = cost[0]?.length ?? 0;
	if (rowCount === 0) {
		return new Array(playerCount).fill(-1);
	}

	const rowCountForHungarian = rowCount;
	const colCountForHungarian = playerCount;

	// Hungarian algorithm for minimum-cost assignment where
	// rows <= columns.
	const u = new Array(rowCountForHungarian + 1).fill(0);
	const v = new Array(colCountForHungarian + 1).fill(0);
	const p = new Array(colCountForHungarian + 1).fill(0);
	const way = new Array(colCountForHungarian + 1).fill(0);

	for (let i = 1; i <= rowCountForHungarian; i++) {
		p[0] = i;
		let j0 = 0;
		const minv = new Array(colCountForHungarian + 1).fill(Infinity);
		const used = new Array(colCountForHungarian + 1).fill(false);
		do {
			used[j0] = true;
			const i0 = p[j0];
			let delta = Infinity;
			let j1 = 0;

			for (let j = 1; j <= colCountForHungarian; j++) {
				if (used[j]) continue;
				const cur =
					cost[j - 1][i0 - 1] -
					u[i0] -
					v[j];
				if (cur < minv[j]) {
					minv[j] = cur;
					way[j] = j0;
				}
				if (minv[j] < delta) {
					delta = minv[j];
					j1 = j;
				}
			}
			for (let j = 0; j <= colCountForHungarian; j++) {
				if (used[j]) {
					u[p[j]] += delta;
					v[j] -= delta;
				}
				else {
					minv[j] -= delta;
				}
			}
			j0 = j1;
		} while (p[j0] !== 0);

		// Augmenting path.
		do {
			const j1 = way[j0];
			p[j0] = p[j1];
			j0 = j1;
		} while (j0 !== 0);
	}

	// reconstruct
	const assign = new Array(playerCount).fill(-1);
	for (let j = 1; j <= colCountForHungarian; j++) {
		const ocrRow = p[j];
		if (ocrRow > 0) {
			assign[j - 1] = ocrRow - 1;
		}
	}
	return assign;
}


let _worker = /** @type {any} */(null);
// Enable manual resolution when two player names are too similar to distinguish reliably.
let forceManualResolveIfSimilar = Config.get('forceManualResolveIfSimilar', 'off') === 'on';

/** @param {boolean} enabled */
export function setForceManualResolveIfSimilar(enabled) {
	forceManualResolveIfSimilar = enabled;
}

async function getWorker() {
	if (_worker) return _worker;
	_worker = await Tesseract.createWorker('eng', 1, { logger: () => { } }, { load_system_dawg: 'F', load_freq_dawg: 'F' });
	return _worker;
}

const scratch = document.createElement('canvas');

/**
 * Core API — kicks off capture, OCR, fuzzy match, optional manual resolve, then resolves placements.
 * @param {HTMLCanvasElement} canvas
 * @param {Rect[]} nameRects
 * @param {Roster} roster
 * @param {boolean} teamMode
 * @param {number} placementDisplayOffset
 * @param {boolean} allowFinalPlayerAutoAssign Whether the resolver may infer the last unmatched player
 * @returns {Promise<Placement[]>}
 */
export async function processResultsScreen(canvas, nameRects, roster, teamMode=false, excludeIds=new Set(), placementDisplayOffset=0, allowFinalPlayerAutoAssign=true) {
	const dbg = isDebugMode() ? startNewDebugReport() : null;
	const whitelist = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 -#★☆♪→←↑↓?',
		levCosts = { ins: 3, del: 1, sub: 2 },
		maxEditDistance = 10;
	if( dbg ) {
		dbg.teamMode = teamMode;
		dbg.canvasWidth = canvas.width;
		dbg.canvasHeight = canvas.height;
		dbg.canvasSnapshotUrl = await snapshotBlobUrlFromCanvas(canvas);
		dbg.whitelist = whitelist;
		dbg.levCosts = levCosts;
		dbg.maxEditDistance = maxEditDistance;
	}

	const worker = await getWorker();
	await worker.setParameters({
		tessedit_char_whitelist: whitelist,
		preserve_interword_spaces: '1',
		tessedit_do_invert: '1',
		textord_heavy_nr: '0',
		tessedit_pageseg_mode: '6' // SINGLE_BLOCK
	});

	/** @type {{ text:string, confidence:number }[]} */
	const rawRows = [];
	for ( let idx = 0; idx < nameRects.length; idx++ ) {
		const rect = nameRects[idx];
		const { canvas: img, whiteRatio } = preprocessCrop(canvas, rect, 1, scratch, teamMode, isGame8dx());
		if (whiteRatio < 0.01 || whiteRatio > 0.3) {
			// nothing found, skip
			rawRows.push({ text: '', confidence: 0 });
			if( dbg ) dbg.rows.push({
				idx, rect, whiteRatio,
				rectSnapshotUrl: await snapshotBlobUrlFromCanvas(img),
				ocrText: '', confidence: 0,
				normalized: '', wasBlank: true,
				assignedTo: null, assignedDistance: 0,
				disconnected: true, revokedAssign: false, ambiguousName: false
			});
			continue;
		}
		const { data } = await worker.recognize(img);
		const best = (data?.text ?? '').replace(/\s+/g, ' ').trim();
		const conf = (data && Number.isFinite(data.confidence)) ? data.confidence : 0;
		rawRows.push({ text: best, confidence: conf });
		if( dbg ) dbg.rows.push({
			idx, rect, whiteRatio,
			rectSnapshotUrl: await snapshotBlobUrlFromCanvas(img),
			ocrText: best, confidence: Math.round(conf),
			normalized: normalizeName(best), wasBlank: false,
			assignedTo: null, assignedDistance: 0,
			disconnected: false, revokedAssign: false, ambiguousName: false
		});
	}

	// Prepare normalized data
	const rosterArray = [...roster].filter(p => !excludeIds.has(p.id));
	const placements = rawRows.map((row, i) => new Placement(i + 1, null, row.text, row.text, Math.round(row.confidence), false, roster.is24p));
	const normRows = rawRows.map(r => normalizeName(r.text));

	// Early exit if 2+ blanks
	if (normRows.filter(s => !s).length > 2) {
		if( dbg ) dbg.outcome = 'no_scoreboard';
		const err = new Error('No scoreboard detected');
		// @ts-ignore add a code for easy identification
		err.code = 'NO_SCOREBOARD';
		throw err;
	}

	// Build an integer cost matrix: players (rows) × OCR rows (cols)
	const playerCount = rosterArray.length;
	const ocrRows = normRows.length;
	const isBlankCol = normRows.map(s => !s);

	// Use IGN if available, else roster name, for each player
	const targetNorm = rosterArray.map(p => normalizeName(p.activePlayer.ign));

	/** @type {number[][]} */
	const cost = Array.from({ length: playerCount }, () => Array(ocrRows).fill(0));

	let maxNonBlankCost = 0;
	// Pass 1: fill non-blank base costs and track the maximum seen
	for (let i = 0; i < playerCount; i++) {
		for (let j = 0; j < ocrRows; j++) {
			if (isBlankCol[j]) continue;
			const d = levenshteinWeighted(targetNorm[i], normRows[j], levCosts);
			cost[i][j] = d;
			if (d > maxNonBlankCost) maxNonBlankCost = d;
		}
	}
	if( dbg ) dbg.maxNonBlankCost = maxNonBlankCost;

	// Choose penalties
	const BLANK_COST = maxNonBlankCost + 2;        // blanks are strictly worse than any non-blank match
	const IGN_MISMATCH_PENALTY = maxNonBlankCost + 50; // big stick for stealing someone else's IGN
	if( dbg ) {
		dbg.blankCost = BLANK_COST;
		dbg.ignMismatchPenalty = IGN_MISMATCH_PENALTY;
	}

	// Pass 2: assign blank costs
	for (let i = 0; i < playerCount; i++) {
		for (let j = 0; j < ocrRows; j++) {
			if (isBlankCol[j]) cost[i][j] = BLANK_COST;
		}
	}

	// Pass 3: if a row exactly matches a known IGN, heavily penalize assigning it to anyone else.
	for (let j = 0; j < ocrRows; j++) {
		if (isBlankCol[j]) continue;
		const owner = targetNorm.indexOf(normRows[j]);
		if (owner < 0) continue;
		for (let i = 0; i < playerCount; i++) {
			if (i === owner) continue;
			cost[i][j] += IGN_MISMATCH_PENALTY;
		}
	}
	if( dbg ) dbg.costMatrix = cost.map(row=>[...row]); // deep copy to preserve original state

	// Solve globally: which OCR row should each player map to?
	const assign = solveAssignmentDP(cost);
	if( dbg ) dbg.assignment = [...assign];

	// Apply assignment (invert to fill per-row placements) and record distances
	/** @type {number[]} */ const assignedDist = new Array(ocrRows).fill(0);
	for (let i = 0; i < playerCount; i++) {
		const j = assign[i];

		// This player isn't in the 12 OCR rows.
		if (j < 0) continue;

		placements[j] = placements[j].withPlayerIdAndResolvedName(
			rosterArray[i].id,
			rosterArray[i].activePlayer.name
		);

		assignedDist[j] = cost[i][j];

		if (dbg && dbg.rows[j]) {
			dbg.rows[j].assignedTo = rosterArray[i].id;
			dbg.rows[j].assignedDistance = assignedDist[j];
		}
	}

	// Ambiguity handling:
	//  - Mark blank rows as disconnected
	//  - If a row has *non-blank* OCR and its assigned distance exceeds maxEditDistance, revoke assignment
	for (let j = 0; j < ocrRows; j++) {
		const isBlank = !normRows[j];
		if (isBlank) {
			placements[j] = placements[j].withPlacement(placements[j].placement, true);
			if( dbg && dbg.rows[j] ) dbg.rows[j].disconnected = true;
		}
		else if (assignedDist[j] > maxEditDistance) {
			placements[j] = placements[j].withPlayerIdAndResolvedName(null, placements[j].ocrText);
			if( dbg && dbg.rows[j] ) dbg.rows[j].revokedAssign = true;
		}
	}

	if (forceManualResolveIfSimilar) {
		// Compare normalized names only when they have the same length.
		/** @type {Set<number>} */
		const ambiguousRows = new Set();

		// OCR results can be confused with each other, even when the assignment found a best match.
		for (let i = 0; i < ocrRows; i++) {
			if (isBlankCol[i]) continue;
			for (let j = i + 1; j < ocrRows; j++) {
				if (!isBlankCol[j] && areNamesSimilar(normRows[i], normRows[j])) {
					ambiguousRows.add(i);
					ambiguousRows.add(j);
				}
			}
		}

		// Similar roster names are also ambiguous when both players appear on the scoreboard.
		for (let i = 0; i < playerCount; i++) {
			for (let j = i + 1; j < playerCount; j++) {
				if (!areNamesSimilar(targetNorm[i], targetNorm[j])) continue;
				const firstRow = assign[i];
				const secondRow = assign[j];
				if (firstRow >= 0 && secondRow >= 0 && !isBlankCol[firstRow] && !isBlankCol[secondRow]) {
					ambiguousRows.add(firstRow);
					ambiguousRows.add(secondRow);
				}
			}
		}

		// Revoke automatic matches for all ambiguous rows so the resolver asks the user.
		for (const row of ambiguousRows) {
			if (!placements[row].playerId) continue;
			placements[row] = placements[row].withPlayerIdAndResolvedName(null, placements[row].ocrText);
			if (dbg?.rows[row]) dbg.rows[row].ambiguousName = true;
		}
	}

	// If anything is unresolved, open the manual resolver with the remaining players
	if (placements.some(p => !p.playerId)) {
		const remaining = rosterArray.filter(p => !placements.some(r => r.playerId === p.id));
		if (remaining.length === 1) {
			// One mismatch: just auto-assign it
			const missingIndex = placements.findIndex(p => !p.playerId);
			placements[missingIndex] = placements[missingIndex].withPlayerIdAndResolvedName(remaining[0].id, remaining[0].activePlayer.name);
		}
		else {
			// On the first half of a 24-player race, unshown players are still available,
			// so the resolver must not assume the final unmatched player is the only candidate.
			const previewUrl = await snapshotBlobUrlFromCanvas(canvas);
			const confirmed = await manualResolve(placements, remaining, placementDisplayOffset, allowFinalPlayerAutoAssign, previewUrl);
			if (!confirmed) {
				if( dbg ) dbg.outcome = 'manual_cancelled';
				const err = new Error('Manual resolve canceled');
				// @ts-ignore add a code for easy identification
				err.code = 'MANUAL_CANCELLED';
				throw err;
			}
		}
	}

	if( dbg ) {
		dbg.outcome = 'success';
		dbg.finalPlacements = placements.map((p,row) => ({place: row+1, playerId: p.playerId, resolvedName: p.resolvedName}));
	}

	return placements;
}