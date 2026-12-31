/**
 * @typedef {import("../session.js").StatsSession} StatsSession
 * @typedef {import("../api.js").SendResult} SendResult
 */

import { fmt, t } from '../../i18n/i18n.js';
import { getSessionStatus, postSession } from '../api.js';
import { readMissingFrames } from '../auto-tracks.js';
import { enqueue, flushOutbox, removeFromOutbox } from '../outbox.js';
import { downloadJson } from '../session.js';
import { statsSettings } from '../settings.js';
import { loadTracks } from '../tracks.js';
import { el } from './dom.js';
import { pickSelf } from './self-picker.js';
import { labelTracks } from './track-labeler.js';
import { openStatsSettings } from './settings-dialog.js';

/** @param {SendResult} result */
function translateSendResult(result) {
	if (result.kind === 'pending' || result.kind === 'linked') {
		if (result.status === 'pending') return t('statsSession.waitingForTable');
		if (result.status === 'matched_provisional') return t('statsSession.linkedProvisional', { table: result.tableId ?? '?' });
		if (result.status === 'confirmed') return t('statsSession.linkedConfirmed', { table: result.tableId ?? '?' });
		if (!result.status) return t('statsSession.waitingForTable');
		return t('statsSession.serverStatus', { status: result.status });
	}
	if (result.kind === 'unauthorized') return t('statsSession.tokenRejected');
	if (result.kind === 'retry') {
		if (result.httpStatus === 429) return t('statsSession.rateLimited');
		if (result.httpStatus && result.httpStatus >= 500) return t('statsSession.serverError', { status: result.httpStatus });
		return t('statsSession.cannotReachServer');
	}
	if (result.kind === 'invalid' && result.httpStatus === 413) return t('statsSession.exportTooLarge');
	return result.message;
}

/**
 * Send the session to the stats server. Failures that might succeed later go to the outbox.
 * @param {StatsSession} session
 * @param {import("../tracks.js").TrackList} tracks
 * @returns {Promise<SendResult>}
 */
export async function sendSession(session, tracks) {
	await readMissingFrames(session);
	const payload = session.buildPayload(tracks, statsSettings.selfPlayerId, { frames: true });
	const res = await postSession(payload);
	session.lastResult = res;
	if (res.kind === 'pending' || res.kind === 'linked') {
		session.sent = true;
		await session.persistCompleted?.().catch(e => console.warn('Could not finish saving the sent stats locally', e));
		await removeFromOutbox(session.sessionId);
		flushOutbox(); // a good moment to deliver anything queued from earlier mogis
	} else if (res.kind === 'retry') {
		await enqueue(payload, session.fileName, res.message);
	} else {
		await enqueue(payload, session.fileName, res.message, true);
	}
	return res;
}

/**
 * The full Finish flow, started from the Stats button: pick self → label tracks → summary
 * (sends automatically when a server is configured and this mogi hasn't been sent yet).
 * @param {StatsSession} session
 */
export async function runFinishFlow(session) {
	if (!session.selfPlayer) {
		const name = await pickSelf(session.mogi, session.selfName);
		if (!name) return;
		session.setSelfName(name);
	}
	const tracks = await loadTracks();
	let justLabeled = false;
	if (statsSettings.labelingEnabled && session.labeledCount < session.races.length) {
		const done = await labelTracks(session, tracks);
		if (!done) return;
		justLabeled = true;
	}
	await openSessionDialog(session, { autoSend: justLabeled || (!session.sent && !session.lastResult) });
}

/**
 * Summary of the mogi export, with send / download / relabel actions.
 * @param {StatsSession} session
 * @param {{autoSend?: boolean}} [opts]
 */
export async function openSessionDialog(session, opts = {}) {
	let tracks = await loadTracks();
	const server = statsSettings.serverConfigured;

	const selfLine = el('p', {});
	const table = el('table', { class: 'stats-races mono' });
	const status = el('p', { class: 'stats-status', 'aria-live': 'polite' });
	const statusActions = el('span', { class: 'row' });
	const labelBtn = el('button', { type: 'button' }, t('statsSession.labelTracks'));
	const downloadBtn = el('button', { type: 'button' }, t('statsSession.downloadJson'));
	const sendBtn = el('button', { type: 'button', class: 'btn--primary' }, session.sent ? t('statsSession.resend') : t('statsSession.send'));
	const closeBtn = el('button', { type: 'button' }, t('statsSession.close'));
	const changeSelf = el('button', { type: 'button', class: 'stats-link' }, t('statsSession.change'));

	const form = el('form', { method: 'dialog', class: 'modal stats-modal stats-session' },
		el('h3', {}, t('statsSession.title')),
		selfLine,
		el('div', { class: 'stats-races-wrap' }, table),
		el('div', { class: 'row' }, status, statusActions),
		el('p', { class: 'muted' }, server
			? t('statsSession.serverDescription', { id: session.sessionId.slice(0, 8) })
			: t('statsSession.noServerDescription')),
		el('footer', {}, closeBtn, el('ins', { class: 'spacer' }), labelBtn, downloadBtn, server ? sendBtn : null),
	);
	const dialog = el('dialog', {}, form);
	document.body.append(dialog);

	const render = () => {
		selfLine.replaceChildren(`${t('statsSession.you')}: `, el('strong', {}, session.selfName ?? t('statsSession.notChosen')), ' ', changeSelf);
		const me = session.selfPlayer;
		table.replaceChildren(
			el('thead', {}, el('tr', {}, el('th', {}, '#'), el('th', {}, t('statsSession.track')), el('th', {}, t('statsSession.you')), el('th', {}, t('statsSession.points')), el('th', {}, ''))),
			el('tbody', {}, ...session.races.map((race, i) => {
				const label = session.labelOf(race);
				const r = me ? session.selfResult(race) : null;
				const edit = el('button', { type: 'button', class: 'stats-link' }, t('statsSession.edit'));
				edit.addEventListener('click', async () => {
					dialog.close();
					await labelTracks(session, tracks, i);
					openSessionDialog(session);
				});
				return el('tr', {},
					el('td', {}, String(i + 1)),
					el('td', { class: label ? '' : 'muted' }, label ? `${label} · ${tracks.describeLabel(label)}` : '—',
						session.isAutoLabel(race) ? el('span', { class: 'stats-tag', title: t('statsSession.recognisedAutomatically') }, t('statsSession.auto')) : null),
					el('td', {}, r ? (r.dc ? 'DC' : fmt.place(r.placement).trim()) : '—'),
					el('td', {}, r ? `+${r.points}` : '—'),
					el('td', {}, edit),
				);
			})),
		);
	};

	/** @param {SendResult|null} res */
	const showResult = res => {
		statusActions.replaceChildren();
		status.className = 'stats-status';
		if (!server) { status.textContent = ''; return; }
		if (!res) { status.textContent = session.sent ? t('statsSession.sentEarlier') : t('statsSession.notSentYet'); return; }
		status.textContent = translateSendResult(res);
		if (res.kind === 'pending' || res.kind === 'linked') status.classList.add('is-ok');
		else status.classList.add('stats-error');
		if (res.kind === 'unauthorized') {
			const fix = el('button', { type: 'button', class: 'stats-link' }, t('statsSession.openSettings'));
			fix.addEventListener('click', () => { dialog.close(); openStatsSettings(); });
			statusActions.append(fix);
		}
		if (res.kind === 'retry') {
			status.textContent = `${translateSendResult(res)} ${t('statsSession.retrySaved')}`;
		}
		if (res.kind === 'invalid') {
			status.textContent = t('statsSession.rejected', { message: res.message });
		}
	};

	const send = async () => {
		if (!session.selfPlayer) {
			const name = await pickSelf(session.mogi, session.selfName);
			if (!name) return;
			session.setSelfName(name);
			render();
		}
		sendBtn.disabled = true;
		status.className = 'stats-status';
		status.textContent = t('statsSession.sending');
		tracks = await loadTracks();
		const res = await sendSession(session, tracks);
		showResult(res);
		sendBtn.textContent = session.sent ? t('statsSession.resend') : t('statsSession.send');
		sendBtn.disabled = false;
	};

	changeSelf.addEventListener('click', async () => {
		const name = await pickSelf(session.mogi, session.selfName);
		if (name) { session.setSelfName(name); render(); }
	});
	labelBtn.addEventListener('click', async () => {
		dialog.close();
		await labelTracks(session, tracks, 0);
		openSessionDialog(session);
	});
	downloadBtn.addEventListener('click', () => {
		downloadJson(session.buildPayload(tracks, statsSettings.selfPlayerId), session.fileName);
	});
	sendBtn.addEventListener('click', send);
	closeBtn.addEventListener('click', () => dialog.close());
	dialog.addEventListener('close', () => dialog.remove());

	render();
	showResult(session.lastResult);
	dialog.showModal();

	if (server && opts.autoSend && session.selfPlayer) {
		await send();
	} else if (server && session.sent) {
		// Status check: "waiting" → "linked" once the Lounge table is matched.
		const st = await getSessionStatus(session.sessionId);
		if (st.ok && dialog.open) {
			const kind = st.status === 'matched_provisional' || st.status === 'confirmed' ? 'linked' : 'pending';
			const statusMessage = st.status === 'pending' ? t('statsSession.waitingForTable')
				: st.status === 'matched_provisional' ? t('statsSession.linkedProvisional', { table: st.tableId ?? '?' })
					: st.status === 'confirmed' ? t('statsSession.linkedConfirmed', { table: st.tableId ?? '?' })
						: t('statsSession.serverStatus', { status: st.status ?? 'unknown' });
			session.lastResult = {
				kind, status: st.status, tableId: st.tableId,
				message: statusMessage + (st.reason ? ` (${st.reason})` : ''),
			};
			showResult(session.lastResult);
		}
	}
}
