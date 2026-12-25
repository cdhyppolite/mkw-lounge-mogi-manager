/** @typedef {import("./mogi.js").Mogi} Mogi */

import { t } from "./i18n/i18n.js";
import { OCR_GRID, processResultsScreen } from "./ocr.js";
import { Race } from "./race.js";
import { error, info } from "./ui/toast.js";
import { ctx2d, getGameMode, isGame8dx, rgb2hsv } from "./util.js";

/**
 * Capture a single frame from a video element into a canvas.
 * @param {HTMLVideoElement} videoEl
 * @param {HTMLCanvasElement} [canvas]
 * @returns {HTMLCanvasElement} The given canvas, or a new one
 */
export function captureFrame(videoEl, canvas=document.createElement('canvas')) {
	const { canvasWidth: w, canvasHeight: h } = OCR_GRID;
	canvas.width = w; canvas.height = h;
	const ctx = ctx2d(canvas, { willReadFrequently: true });
	const vidW = videoEl.videoWidth, vidH = videoEl.videoHeight;
	if (!vidW || !vidH) return canvas; // video not loaded, return empty frame
	const scale = Math.min(vidW / w, vidH / h);
	const sx = Math.floor((vidW - w * scale) / 2), sy = Math.floor((vidH - h * scale) / 2);
	const sW = Math.floor(w * scale), sH = Math.floor(h * scale);
	ctx.drawImage(videoEl, sx, sy, sW, sH, 0, 0, w, h);
	return canvas;
}

/**
 * Lightweight pre-processing (scale, grayscale + threshold).
 * @param {HTMLCanvasElement} src
 * @param {{x:number,y:number,w:number,h:number}} r
 * @param {number} [scale]
 * @param {HTMLCanvasElement} [scratch]
 * @param {boolean} [useHueBasedThreshold] Use hue to determine threshold
 */
export function preprocessCrop(src, r, scale=1, scratch=document.createElement('canvas'), useHueBasedThreshold=false, is8dxResults=false) {
	scratch.width = r.w * scale; scratch.height = r.h * scale;
	const pctx = ctx2d(scratch, { willReadFrequently: true });
	pctx.imageSmoothingEnabled = false;
	pctx.drawImage(src, r.x, r.y, r.w, r.h, 0, 0, r.w * scale, r.h * scale);

	const img = pctx.getImageData(0, 0, scratch.width, scratch.height);
	const [hue] = rgb2hsv(img.data[0], img.data[1], img.data[2]);
	const lowerThreshold = is8dxResults
		? 192 //Value for 8dx

		//or the mkworld team color is team enable
		: (useHueBasedThreshold ? (
			hue < 25 ? 70 : // red team
			hue < 50 ? 120 : // yellow team
			hue < 200 ? 80 : // green team
			hue < 300 ? 50 : // blue team
			70 // red team again
		) : 0);
	const upperThreshold = 240; // aggressive threshold for white
	let whitePixels = 0;
	for (let i = 0; i < img.data.length; i += 4) {
		const r0 = img.data[i] ?? 0, g0 = img.data[i + 1] ?? 0, b0 = img.data[i + 2] ?? 0;
		const y0 = (r0 * 299 + g0 * 587 + b0 * 114) / 1000;
		const v = y0 < lowerThreshold || y0 > upperThreshold ? 255 : 0;
		img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
		if (v === 255) whitePixels++;
	}

	// for 8dx if the crop area is too white, invert the colors and redo the white ratio before OCR.
	if (is8dxResults && whitePixels / (scratch.width * scratch.height) >= 0.58) {
		// Invert colors (Similar to Ctrl+I in Photoshop).
		for (let i = 0; i < img.data.length; i += 4) {
			img.data[i] = 255 - img.data[i];
			img.data[i + 1] = 255 - img.data[i + 1];
			img.data[i + 2] = 255 - img.data[i + 2];
		}
		whitePixels = 0;
		for (let i = 0; i < img.data.length; i += 4) {
			// Recount only fully white pixels after inversion.
			const r0 = img.data[i] ?? 0, g0 = img.data[i + 1] ?? 0, b0 = img.data[i + 2] ?? 0;
			if (r0 === 255 && g0 === 255 && b0 === 255) whitePixels++;
		}
	}

	// Final white ratio is taken from the post-inversion crop so OCR can judge the image correctly.
	const whiteRatio = whitePixels / (scratch.width * scratch.height);
	pctx.putImageData(img, 0, 0);
	return { canvas: scratch, whiteRatio };
}

/**
 * Turn a pre-captured canvas into a Blob URL.
 * @param {HTMLCanvasElement} base
 * @returns {Promise<string>}
 */
export function snapshotBlobUrlFromCanvas(base) {
	return new Promise((resolve, reject) => {
		base.toBlob(b => {
			b ? resolve(URL.createObjectURL(b)) : reject(new Error('toBlob failed'));
		}, 'image/jpeg', 0.85);
	});
}

/**
 * Temporarily store results of the first part of a 24p race, so it can be used again later
 * @type {Race | null}
 */
let temp24PlayerResults = null;

let teamModeForOcrEnabled = true;

/** @param {boolean} enabled */
export function setTeamModeForOcrEnabled(enabled) {
	teamModeForOcrEnabled = enabled;
}

/**
 * Capture a frame and OCR the results screen.
 * @param {HTMLVideoElement} video
 * @param {Mogi} mogi
 */
export async function captureResultsScreen(video, mogi) {
	try {
		const teamsEnabled = (mogi.playersPerTeam >= mogi.roster.size / 4) && !isGame8dx();
		const teamMode = teamsEnabled && teamModeForOcrEnabled;
		const isKo = getGameMode() === 'ko';
		if (temp24PlayerResults !== null && (!isKo || teamMode)) {
			// Capture the second half of a 24p race
			const base = captureFrame(video);
			// this may throw MANUAL_CANCELLED or NO_SCOREBOARD
			const excludedIds = new Set(temp24PlayerResults.placements.map(p => p.playerId));
			const placements = await processResultsScreen(base, OCR_GRID.nameRectsBottom12, mogi.roster, teamMode, excludedIds, 12);
			const combinedPlacements = [
				...temp24PlayerResults.placements,
				...placements.map(place => place.withPlacement(place.placement + 12, place.dc))
				
			];
			// Only if successful, make the snapshot and push the race
			const snapshotUrlBottom12 = await snapshotBlobUrlFromCanvas(base);
			const totalResults = new Race(Date.now(), combinedPlacements, ...temp24PlayerResults.snapshotUrls, snapshotUrlBottom12);
			temp24PlayerResults = null;
			mogi.roster.lockIGNsFromPlacements(placements)
			mogi.addRace(totalResults)
		}
		else {
			// KO without teams shows all players at once; KO team mode take two captures Top 12 & Bottom 12.
			const gameModeResultsRects = isKo && !teamMode
				? OCR_GRID.nameRectsKo
				: isGame8dx() ? OCR_GRID.nameRects8dx : OCR_GRID.nameRectsTop12;

			const base = captureFrame(video);
			// this may throw MANUAL_CANCELLED or NO_SCOREBOARD
			const isFirstHalfOf24p = mogi.roster.is24p && (!isKo || teamMode);
			const placements = await processResultsScreen(base, gameModeResultsRects, mogi.roster, teamMode, new Set(), 0, !isFirstHalfOf24p);
			// Only if successful, make the snapshot and push the race
			const snapshotUrlTop12 = await snapshotBlobUrlFromCanvas(base);
			const race = new Race(Date.now(), placements, snapshotUrlTop12);
			if (mogi.roster.is24p && (!isKo || teamMode)) {
				temp24PlayerResults = race;
				//TODO: add translations
				info(t('capture.capturedHalf'))
				return;
			}
			if (isKo && !teamMode) temp24PlayerResults = null;
			mogi.roster.lockIGNsFromPlacements(placements);
			mogi.addRace(race);
		}
	} catch (e) {
		// If the user canceled manual resolve, just abort quietly
		if (/** @type {any} */(e)?.code === 'MANUAL_CANCELLED') {
			console.log('Capture canceled by user.');
			info(t('capture.captureCancelled'));
			return;
		}
		// If no scoreboard found, warn the user
		if (/** @type {any} */(e)?.code === 'NO_SCOREBOARD') {
			console.log('No scoreboard detected in frame.');
			error(t('capture.noScoreboardDetected'));
			return;
		}
		// Otherwise, surface the error
		console.error(e);
		error(t('capture.ocrFailed'));
		return;
	}
}

/**
 * Capture pause menu player list.
 * @param {HTMLVideoElement} video
 * @param {Mogi} mogi
 */
export async function capturePauseScreen(video, mogi) {
	try {
		const base = captureFrame(video);

		//Choose pause rectangles depending of the game (12p, 24p, or 8dx).
		let gameModePauseRects;
		if (isGame8dx()) 
			gameModePauseRects = OCR_GRID.pauseRects8dx;
		else
			gameModePauseRects = mogi.roster.is24p ? OCR_GRID.pauseRects24p : OCR_GRID.pauseRects12p;
		
		// this may throw MANUAL_CANCELLED or NO_SCOREBOARD
		const placements = await processResultsScreen(base, gameModePauseRects, mogi.roster);
		return placements;
	} catch (e) {
		// If the user canceled manual resolve, just abort quietly
		if (/** @type {any} */(e)?.code === 'MANUAL_CANCELLED') {
			console.log('Capture canceled by user.');
			info(t('capture.captureCancelled'));
			return;
		}
		// If no scoreboard found, warn the user
		if (/** @type {any} */(e)?.code === 'NO_SCOREBOARD') {
			console.log('No scoreboard detected in frame.');
			error(t('capture.noPauseScreenDetected'));
			return;
		}
		// Otherwise, surface the error
		console.error(e);
		error(t('capture.ocrFailed'));
		return;
	}
}
