import { initI18n } from "./src/i18n/i18n.js";
import { Mogi } from "./src/mogi.js";
import { setupAutoCapture } from "./src/ui/autocapture-toggle.js";
import { setupCameraList, setupCaptureButton } from "./src/ui/capture-button.js";
import { connectExportButton } from "./src/ui/export-results-dialog.js";
import { connectGallery } from "./src/ui/gallery.js";
import { setupGameModeSwitcher } from "./src/ui/game-mode-switcher.js";
import { setupLocaleSwitcher } from "./src/ui/locale-switcher.js";
import { setupDebugOcrButton } from "./src/ui/ocr-debug-dialog.js";
import { setupOverlay } from "./src/ui/overlay-toggle.js";
import { connectScoreboard, connectScoreboardScreenshotter } from "./src/ui/scoreboard.js";
import { requestRoster } from "./src/ui/set-roster-dialog.js";
import { setTeamModeForOcrEnabled } from "./src/capture.js";
import { setForceManualResolveIfSimilar } from "./src/ocr.js";
import { t } from "./src/i18n/i18n.js";
import { connectStatsExport, setupStatsSettings } from "./src/stats/index.js";
import { Config, getGameMode, isDebugMode } from "./src/util.js";

async function main() {
	const step1 = /** @type {HTMLDivElement} */(document.getElementById('step1'));
	const step2 = /** @type {HTMLDivElement} */(document.getElementById('step2'));

	const localeSelect = /** @type {HTMLSelectElement} */(document.getElementById('locale'));
	const gameModeSelect = /** @type {HTMLSelectElement} */(document.getElementById('gameMode'));
	const settingsMenu = /** @type {HTMLDetailsElement} */(document.querySelector('.settings-menu-container'));
	const teamOcrToggle = /** @type {HTMLButtonElement} */(document.getElementById('teamOcr'));
	const forceManualResolveToggle = /** @type {HTMLInputElement} */(document.getElementById('forceManualResolveIfSimilar'));

	document.addEventListener('click', event => {
		if (event.target instanceof Node && !settingsMenu.contains(event.target)) {
			settingsMenu.open = false;
		}
	});

	setupLocaleSwitcher(localeSelect);
	const lockGameModeToRosterSize = setupGameModeSwitcher(gameModeSelect);
	forceManualResolveToggle.checked = Config.get('forceManualResolveIfSimilar', 'off') === 'on';
	setForceManualResolveIfSimilar(forceManualResolveToggle.checked);
	forceManualResolveToggle.addEventListener('change', () => {
		Config.set('forceManualResolveIfSimilar', forceManualResolveToggle.checked ? 'on' : 'off');
		setForceManualResolveIfSimilar(forceManualResolveToggle.checked);
	});
	teamOcrToggle.addEventListener('click', () => {
		const enabled = teamOcrToggle.getAttribute('aria-pressed') !== 'true';
		const labelKey = enabled ? 'capture.teamModeAuto' : 'capture.teamModeDisabled';
		teamOcrToggle.setAttribute('aria-pressed', String(enabled));
		teamOcrToggle.dataset.i18n = labelKey;
		teamOcrToggle.textContent = t(labelKey);
		setTeamModeForOcrEnabled(enabled);
	});
	initI18n();
	setupStatsSettings();

	const startButton = /** @type {HTMLButtonElement} */(document.getElementById('start'));

	const video = /** @type {HTMLVideoElement} */(document.getElementById('preview'));
	const cameraSelect = /** @type {HTMLSelectElement} */(document.getElementById('camera'));
	const captureBtn = /** @type {HTMLButtonElement} */(document.getElementById('capture'));
	const autoCaptureToggle = /** @type {HTMLInputElement} */(document.getElementById('autoCapture'));
	const useOverlayToggle = /** @type {HTMLInputElement} */(document.getElementById('useOverlay'));
	const outputOl = /** @type {HTMLOListElement} */(document.getElementById('output'));
	const scoreTable = /** @type {HTMLTableElement} */(document.getElementById('scoreTable'));
	const gapTable = /** @type {HTMLTableElement} */(document.getElementById('gapTable'));
	const raceGallery = /** @type {HTMLDivElement} */(document.getElementById('raceGallery'));
	const updateRaceGalleryColumns = () => {
		const minWidth = getGameMode() === 'ko' ? 190 : 160;
		raceGallery.style.gridTemplateColumns = `repeat(auto-fill, minmax(${minWidth}px, 1fr))`;
	};
	updateRaceGalleryColumns();
	const snapshotButton = /** @type {HTMLButtonElement} */(document.getElementById('snapshotScores'));
	const exportBtn = /** @type {HTMLButtonElement} */(document.getElementById('exportScores'));
	const downloadBtn = /** @type {HTMLButtonElement} */(document.getElementById('downloadMogi'));
	const newSessionLink = /** @type {HTMLAnchorElement} */(document.getElementById('newSession'));

	const roster = await requestRoster(startButton);
	lockGameModeToRosterSize(roster.size);

	step1.style.display = 'none';
	step2.style.display = 'block';

	const mogi = new Mogi(roster);
	setupCameraList(cameraSelect, video);
	setupCaptureButton(captureBtn, video, outputOl, mogi);
	setupAutoCapture(autoCaptureToggle, captureBtn, video, mogi);
	const saveCompletedStats = connectStatsExport(mogi);
	setupOverlay(useOverlayToggle, mogi, newSessionLink, saveCompletedStats ?? undefined);
	connectScoreboard(scoreTable, gapTable, video, mogi);
	connectScoreboardScreenshotter(snapshotButton, scoreTable, gapTable);
	connectExportButton(exportBtn, downloadBtn, mogi);
	connectGallery(raceGallery, mogi);
	gameModeSelect.addEventListener('change', () => {
		updateRaceGalleryColumns();
		mogi.triggerUpdate();
	});
	mogi.addEventListener('update', () => {
		if (mogi.races.length > 0) lockGameModeToRosterSize(roster.size, true);
	});

	if( isDebugMode() ) setupDebugOcrButton();
}

main();
