// Entry point for the opt-in stats export (track labeling + MKW Advanced Stats upload).
// Kept separate from upstream code: main.js only calls setupStatsSettings() and connectStatsExport().

/** @typedef {import("../mogi.js").Mogi} Mogi */

import { error, info } from '../ui/toast.js';
import { isDebugMode } from '../util.js';
import { TrackRecognizer } from './auto-tracks.js';
import { flushOutbox, saveDraft } from './outbox.js';
import { SETTINGS_CHANGED_EVENT, statsSettings } from './settings.js';
import { LABELS_CHANGED_EVENT, StatsSession } from './session.js';
import { loadTracks } from './tracks.js';
import { el } from './ui/dom.js';
import { createLivePanel } from './ui/live-panel.js';
import { runFinishFlow } from './ui/session-dialog.js';
import { openStatsSettings } from './ui/settings-dialog.js';
import { t } from '../i18n/i18n.js';

function injectStyles() {
	if (document.getElementById('stats-css')) return;
	const link = el('link', { rel: 'stylesheet', id: 'stats-css', href: new URL('./stats.css', import.meta.url).href });
	document.head.append(link);
}

/**
 * Add the settings button to the header and retry any queued uploads.
 * Call once on page load (before a session starts).
 */
export function setupStatsSettings() {
	injectStyles();
	const btn = document.getElementById('statsSettingsButton');
	btn?.addEventListener('click', () => {
		btn.closest('details')?.removeAttribute('open');
		openStatsSettings();
	});

	// Retry queued uploads quietly. No requests at all unless a server is configured.
	if (statsSettings.serverConfigured) flushOutbox().catch(() => { });
	window.addEventListener('online', () => { if (statsSettings.serverConfigured) flushOutbox().catch(() => { }); });
}

/**
 * Wire the stats export into a running mogi: a "Stats" button next to the export buttons,
 * which starts the finish flow (self pick → track labeling → send) once the mogi has ended.
 * @param {Mogi} mogi
 * @returns {(() => Promise<void>)|null} Save a finished session before navigating away
 */
export function connectStatsExport(mogi) {
	// Wars ("WAR - Tag1 vs Tag2") are not tracked: no Stats button, no finish flow, nothing sent.
	if (mogi.roster.isWar) {
		if (isDebugMode()) Object.assign(window, { mmStats: { mogi, session: null } });
		return null;
	}

	// selfName starts empty: the picker is shown once per mogi, preselecting the remembered name.
	const session = new StatsSession(mogi);
	/** @type {Promise<void>|null} */
	let pendingSave = null;
	let saveAgain = false;
	const persistCompleted = () => {
		if (pendingSave) {
			if (mogi.ended && !session.sent && statsSettings.featureEnabled) saveAgain = true;
			return pendingSave;
		}
		if (!mogi.ended || session.sent || !statsSettings.featureEnabled) return Promise.resolve();
		pendingSave = (async () => {
			do {
				saveAgain = false;
				if (!mogi.ended || session.sent || !statsSettings.featureEnabled) return;
				const tracks = await loadTracks();
				if (!mogi.ended || session.sent || !statsSettings.featureEnabled) return;
				const payload = session.buildPayload(tracks, statsSettings.selfPlayerId, { frames: true });
				await saveDraft(payload, session.fileName);
			} while (saveAgain);
		})().catch(e => {
			console.warn('Could not save completed stats locally', e);
			error(t('statsSession.localSaveFailed'));
			throw e;
		}).finally(() => { pendingSave = null; });
		return pendingSave;
	};
	session.persistCompleted = persistCompleted;

	const btn = el('button', {
		type: 'button',
		disabled: true,
		title: t('statsSession.buttonTitle'),
		'data-i18n': 'statsSession.button',
		'data-i18n-title': 'statsSession.buttonTitle',
	}, t('statsSession.button'));
	document.getElementById('exportScores')?.before(btn);
	btn.addEventListener('click', () => runFinishFlow(session));

	// Live track recognition + next-track picks (only while linked to a stats server).
	const recognizer = new TrackRecognizer(session);
	const live = createLivePanel(session, recognizer);
	const history = document.getElementById('raceGallery')?.closest('section');
	if (history) history.before(live.element); else document.getElementById('step2')?.append(live.element);

	const refresh = () => {
		btn.hidden = !statsSettings.featureEnabled;
		btn.disabled = !mogi.ended;
		if (statsSettings.liveEnabled) { recognizer.start(); recognizer.update(); }
		live.refresh();
	};
	let deferredRefreshTimer = null;
	let deferredRefreshIdle = null;
	const scheduleDeferredRefresh = () => {
		// Stats work is intentionally lower priority than capture/OCR and the rest of the Mogi.
		// Coalesce repeated updates and run them in an idle browser period.
		if (deferredRefreshTimer != null || deferredRefreshIdle != null) return;
		const run = () => {
			deferredRefreshTimer = null;
			deferredRefreshIdle = null;
			refresh();
		};
		if (typeof window.requestIdleCallback === 'function') {
			deferredRefreshIdle = window.requestIdleCallback(run, { timeout: 1000 });
		} else {
			deferredRefreshTimer = window.setTimeout(run, 250);
		}
	};
	let linkedTo = statsSettings.liveEnabled ? statsSettings.serverUrl + statsSettings.token : '';
	window.addEventListener(SETTINGS_CHANGED_EVENT, () => {
		const now = statsSettings.liveEnabled ? statsSettings.serverUrl + statsSettings.token : '';
		if (now !== linkedTo) { linkedTo = now; recognizer.reset(); live.reloadPicks(); }
		refresh();
	});

	session.addEventListener(LABELS_CHANGED_EVENT, () => {
		if (mogi.ended) persistCompleted().catch(() => {});
	});

	// Nothing opens by itself when the mogi ends (so the Lounge table can be copied first);
	// the finish flow starts only from the Stats button. Just point at it once.
	mogi.addEventListener('update', () => {
		// Defer all stats UI/network/recognition work so capture and OCR keep priority.
		scheduleDeferredRefresh();
		if (!mogi.ended) { session.endHintShown = false; return; }
		persistCompleted().catch(() => {});
		if (session.endHintShown || session.sent || !statsSettings.featureEnabled) return;
		session.endHintShown = true;
		setTimeout(() => info(t('statsSession.mogiFinishedToast'), { timeout: 6000 }), 400);
	});
	refresh();

	if (isDebugMode()) Object.assign(window, { mmStats: { mogi, session, recognizer } });
	return persistCompleted;
}
