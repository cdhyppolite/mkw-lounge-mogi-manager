import { ping } from '../api.js';
import { clearOutbox, flushOutbox, listOutbox } from '../outbox.js';
import { downloadJson } from '../session.js';
import { normalizeServerUrl, notifySettingsChanged, statsSettings } from '../settings.js';
import { refreshTracksFromServer } from '../tracks.js';
import { success } from '../../ui/toast.js';
import { t } from '../../i18n/i18n.js';
import { el } from './dom.js';

function translateUrlError(message) {
	const keys = {
		'Not a valid URL.': 'invalidUrl',
		'The server URL must start with https://': 'httpsRequired',
		'Leave out any ?query or #fragment.': 'noQueryOrFragment',
	};
	return keys[message] ? t(`statsSettings.${keys[message]}`) : message;
}

function translatePingMessage(message) {
	if (message.startsWith('Connected to ')) {
		return t('statsSettings.connected', { server: message.slice('Connected to '.length).replace(/ ✓$/, '') });
	}
	if (message === 'Reached the server, but the upload token was rejected.') return t('statsSettings.tokenRejected');
	if (message.startsWith('Server does not accept schemaVersion 1 (supports ')) {
		return t('statsSettings.schemaUnsupported', { versions: message.slice('Server does not accept schemaVersion 1 (supports '.length).replace(/\)\.$/, '') });
	}
	if (message.startsWith('Unexpected response (HTTP ')) {
		return t('statsSettings.unexpectedResponse', { status: message.slice('Unexpected response (HTTP '.length).replace(/\)\.$/, '') });
	}
	if (message.startsWith('Could not reach the server')) return t('statsSettings.cannotReachServer');
	return message;
}

function translateOutboxError(message) {
	if (message === 'Upload token rejected — check the stats server settings.') return t('statsSession.tokenRejected');
	if (message === 'Rate limited by the stats server.') return t('statsSession.rateLimited');
	if (message === 'Could not reach the stats server.') return t('statsSession.cannotReachServer');
	if (message === 'Export too large for the server.') return t('statsSession.exportTooLarge');
	const serverError = message.match(/^Stats server error \(HTTP (\d+)\)\.$/);
	if (serverError) return t('statsSession.serverError', { status: serverError[1] });
	return message;
}

/** Open the "Stats server" settings panel. */
export function openStatsSettings() {
	const url = el('input', { type: 'url', placeholder: 'https://stats.example.com', autocomplete: 'off', spellcheck: 'false' });
	url.value = statsSettings.serverUrl;
	const token = el('input', { type: 'password', autocomplete: 'off', spellcheck: 'false' });
	token.value = statsSettings.token;
	const toggleToken = el('button', { type: 'button', 'aria-label': t('statsSettings.showToken') }, t('statsSettings.show'));
	const playerId = el('input', { type: 'text', inputmode: 'numeric', placeholder: t('statsSettings.optional'), autocomplete: 'off' });
	playerId.value = statsSettings.selfPlayerId === null ? '' : String(statsSettings.selfPlayerId);
	const labeling = el('input', { type: 'checkbox' });
	labeling.checked = statsSettings.labelingEnabled;
	const labelingHint = el('span', { class: 'muted' });
	const live = el('input', { type: 'checkbox' });
	live.checked = statsSettings.liveSetting !== 'off';
	const testBtn = el('button', { type: 'button' }, t('statsSettings.testConnection'));
	const testOut = el('p', { class: 'muted stats-test-output' });
	const errorOut = el('p', { class: 'stats-error', hidden: true });
	const outboxOut = el('div', { class: 'stats-outbox' });
	const save = el('button', { type: 'submit', class: 'btn--primary' }, t('statsSettings.save'));
	const cancel = el('button', { type: 'button' }, t('statsSettings.cancel'));

	const updateLabelingHint = () => {
		labelingHint.textContent = statsSettings.labelingSetting
			? ''
			: t('statsSettings.labelingDefault');
	};
	updateLabelingHint();
	// Until the user touches the checkbox (and has no explicit choice saved), it follows the default:
	// on when a server URL is entered, off otherwise.
	let labelingTouched = statsSettings.labelingSetting !== '';
	labeling.addEventListener('change', () => { labelingTouched = true; labelingHint.textContent = ''; });
	url.addEventListener('input', () => { if (!labelingTouched) labeling.checked = url.value.trim() !== ''; });

	toggleToken.addEventListener('click', () => {
		const show = token.type === 'password';
		token.type = show ? 'text' : 'password';
		toggleToken.textContent = show ? t('statsSettings.hide') : t('statsSettings.show');
		toggleToken.setAttribute('aria-label', show ? t('statsSettings.hideToken') : t('statsSettings.showToken'));
	});

	testBtn.addEventListener('click', async () => {
		const norm = normalizeServerUrl(url.value);
		if (!norm.ok) { testOut.textContent = translateUrlError(norm.error); return; }
		if (!norm.url) { testOut.textContent = t('statsSettings.enterUrlFirst'); return; }
		testBtn.disabled = true;
		testOut.textContent = t('statsSettings.testing');
		const res = await ping(norm.url, token.value.trim());
		let msg = translatePingMessage(res.message);
		try {
			const tracks = await refreshTracksFromServer(norm.url);
			msg += ` · ${t('statsSettings.tracksLoaded', { count: tracks.length })}`;
		} catch {
			msg += ` · ${t('statsSettings.tracksUnavailable')}`;
		}
		testOut.textContent = msg;
		testBtn.disabled = false;
	});

	const renderOutbox = async () => {
		const entries = await listOutbox();
		outboxOut.replaceChildren();
		if (!entries.length) return;
		const rejected = entries.filter(e => e.needsAttention).length;
		const retry = el('button', { type: 'button' }, t('statsSettings.retryNow'));
		const dl = el('button', { type: 'button' }, t('statsSettings.downloadAll'));
		const clear = el('button', { type: 'button', class: 'btn--danger' }, t('statsSettings.discard'));
		retry.addEventListener('click', async () => {
			retry.disabled = true;
			const r = await flushOutbox({ includeRejected: true, includeManual: true });
			if (r.sent) success(t('statsSettings.sentQueued', { count: r.sent }));
			await renderOutbox();
		});
		dl.addEventListener('click', () => entries.forEach(e => downloadJson(e.payload, e.fileName)));
		clear.addEventListener('click', async () => {
			if (!confirm(t('statsSettings.discardConfirm', { count: entries.length }))) return;
			await clearOutbox();
			await renderOutbox();
		});
		outboxOut.append(
			el('p', {}, t('statsSettings.outboxWaiting', { count: entries.length })
				+ (rejected ? ` ${t('statsSettings.outboxRejected', { count: rejected })}` : '')),
			el('p', { class: 'muted' }, entries.map(e => e.lastError ? translateOutboxError(e.lastError) : '').filter(Boolean).slice(0, 3).join(' · ')),
			el('div', { class: 'row' }, retry, dl, clear),
		);
	};
	renderOutbox();

	const form = el('form', { method: 'dialog', class: 'modal stats-modal stats-settings' },
		el('h3', {}, t('statsSettings.title')),
		el('p', { class: 'muted' }, t('statsSettings.description')),
		el('label', { class: 'stats-field' }, el('span', {}, t('statsSettings.serverUrl')), url),
		el('label', { class: 'stats-field' }, el('span', {}, t('statsSettings.uploadToken')), el('span', { class: 'row stats-inline' }, token, toggleToken)),
		el('label', { class: 'stats-field' }, el('span', {}, t('statsSettings.playerId')), playerId),
		el('label', { class: 'stats-check' }, labeling, el('span', {}, t('statsSettings.labelTracks')), labelingHint),
		el('label', { class: 'stats-check' }, live, el('span', {}, t('statsSettings.liveRecognition')),
			el('span', { class: 'muted' }, t('statsSettings.liveRecognitionHint'))),
		el('div', { class: 'row' }, testBtn),
		testOut,
		outboxOut,
		errorOut,
		el('footer', {}, cancel, save),
	);
	const dialog = el('dialog', {}, form);
	document.body.append(dialog);

	form.addEventListener('submit', e => {
		const norm = normalizeServerUrl(url.value);
		const pid = playerId.value.trim();
		/** @type {string[]} */
		const errors = [];
		if (!norm.ok) errors.push(translateUrlError(norm.error));
		if (pid && !/^\d+$/.test(pid)) errors.push(t('statsSettings.playerIdInvalid'));
		if (norm.ok && norm.url && !token.value.trim()) errors.push(t('statsSettings.tokenRequired'));
		if (errors.length || !norm.ok) {
			e.preventDefault();
			errorOut.hidden = false;
			errorOut.textContent = errors.join(' ');
			return;
		}
		const serverChanged = norm.url !== statsSettings.serverUrl;
		statsSettings.serverUrl = norm.url;
		statsSettings.token = token.value.trim();
		statsSettings.selfPlayerId = pid ? Number(pid) : null;
		// Only store an explicit labeling choice once the user has made one.
		if (labelingTouched) statsSettings.labelingSetting = labeling.checked ? 'on' : 'off';
		statsSettings.liveSetting = live.checked ? 'on' : 'off';
		if (serverChanged) statsSettings.tracksCache = '';
		notifySettingsChanged();
		success(t('statsSettings.saved'));
		if (statsSettings.serverConfigured) flushOutbox({ includeRejected: true });
	});
	cancel.addEventListener('click', () => dialog.close());
	dialog.addEventListener('close', () => dialog.remove());
	dialog.showModal();
	url.focus();
}
