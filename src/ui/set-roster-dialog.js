import { t } from "../i18n/i18n.js";
import { getGameMode } from "../util.js";
import { Roster, MAX_ROSTER_SIZE, getAllowedRosterSizes } from "../roster.js";
import { getAltRaceCounts, setRaceCountForMode } from "../mogi.js";
import { error, success } from "./toast.js";
import { setupGameModeSwitcher } from "./game-mode-switcher.js";

/**
 * Opens a dialog to choose the race count for an MKC roster.
 * @param {string} mode
 * @returns {Promise<number|null>}
 */
function requestRaceCount(mode) {
	return new Promise(resolve => {
		// Suggest two race counts or allow manual entry
		const counts = getAltRaceCounts(mode);
		const dialog = document.createElement('dialog');
		dialog.innerHTML = `
			<form method="dialog" class="modal">
				<h3>${t('rosterSetup.raceCountTitle')}</h3>
				<p>${t('rosterSetup.raceCountInstructions')}</p>
				<label><input type="radio" name="race-count" value="regular" checked />
					${counts[1]}</label>
				<label><input type="radio" name="race-count" value="suggested" />
					${counts[0]}</label>
				<label><input type="radio" name="race-count" value="custom" />
					${t('rosterSetup.raceCountCustom')}</label>
				<input type="text" inputmode="numeric" pattern="0*[1-9][0-9]*" required aria-label="${t('rosterSetup.raceCountCustom')}" />
				<footer>
					<button type="button" value="cancel">${t('cancel')}</button>
					<button type="button" value="confirm" class="btn--primary">${t('confirm')}</button>
				</footer>
			</form>
		`;
		const radios = /** @type {NodeListOf<HTMLInputElement>} */(dialog.querySelectorAll('input[type=radio]'));
		const customInput = /** @type {HTMLInputElement} */(dialog.querySelector('input[inputmode=numeric]'));
		const cancel = /** @type {HTMLButtonElement} */(dialog.querySelector('button[value=cancel]'));
		const confirm = /** @type {HTMLButtonElement} */(dialog.querySelector('button[value=confirm]'));
		let settled = false;
		const finish = (count) => {
			// Prevent against resolving the choice twice through overlapping close events.
			if (settled) return;
			settled = true;
			dialog.close();
			resolve(count);
		};

		document.body.append(dialog);
		dialog.addEventListener('close', () => {
			dialog.remove();
			if (!settled) {
				settled = true;
				resolve(null);
			}
		});
		cancel.addEventListener('click', () => finish(null));
		// Restrict both typing and pasting to digits; the required pattern also rejects zero.
		customInput.addEventListener('beforeinput', event => {
			if (event.data !== null && /\D/.test(event.data)) event.preventDefault();
		});
		customInput.addEventListener('paste', event => {
			if (/\D/.test(event.clipboardData?.getData('text') ?? '')) event.preventDefault();
		});
		customInput.addEventListener('input', () => {
			if (/\D/.test(customInput.value)) customInput.value = '';
			const customRadio = radios[2];
			customRadio.checked = true;
		});
		confirm.addEventListener('click', () => {
			const selection = [...radios].find(radio => radio.checked)?.value;
			if (selection === 'custom') {
				if (!customInput.checkValidity()) {
					customInput.reportValidity();
					return;
				}
				const count = Number(customInput.value);
				finish(count);
				return;
			}
			finish(selection === 'suggested' ? counts[0] : counts[1]);
		});
		dialog.showModal();
		radios[0].focus();
	});
}


function makeDialog() {
	const dialog = document.createElement('dialog');
	dialog.innerHTML = `
		<form method="dialog" class="modal">
			<h3>${t('rosterSetup.title')}</h3>
			<p class="muted">${t('rosterSetup.instructions', { count: getAllowedRosterSizes(getGameMode()).join(' / ') })}</p>
			<textarea rows="${MAX_ROSTER_SIZE}" placeholder="Room 1 MMR: 9999 - Tier A&#xA;1. Player1, Player2 (9999 MMR)&#xA;...&#xA;&#xA;-- or for a war --&#xA;&#xA;WAR - Tag1 vs Tag2&#xA;1. P1, P2, P3, P4, P5, P6&#xA;2. P7, P8, P9, P10, P11, P12 &#xA;&#xA;-- or for MKCentral Tournament --&#xA;&#xA;Room 1&#xA;RegistryName1 | Player1 (0000-0000-0000)&#xA;Name1 / Name2 | Player2 (1111-1111-1111)&#xA;..."></textarea>
			<footer>
				<button type="button" value="cancel">${t('cancel')}</button>
				<button type="button" class="btn--primary">${t('confirm')}</button>
			</footer>
		</form>
	`;
	const input = /** @type {HTMLTextAreaElement} */(dialog.querySelector('textarea'));
	const instructions = /** @type {HTMLParagraphElement} */(dialog.querySelector('.muted'));
	const cancel = /** @type {HTMLButtonElement} */(dialog.querySelector('button[value=cancel]'));
	const confirm = /** @type {HTMLButtonElement} */(dialog.querySelector('.btn--primary'));
	const mainGameMode = /** @type {HTMLSelectElement} */(document.getElementById('gameMode'));
	const dialogGameMode = /** @type {HTMLSelectElement} */(mainGameMode.cloneNode(true));
	dialogGameMode.removeAttribute('id');
	setupGameModeSwitcher(dialogGameMode);
	dialogGameMode.addEventListener('change', () => {
		mainGameMode.value = dialogGameMode.value;
		mainGameMode.dispatchEvent(new Event('change', { bubbles: true }));
		instructions.textContent = t('rosterSetup.instructions', {
			count: getAllowedRosterSizes(dialogGameMode.value).join(' / ')
		});
	});
	cancel.before(dialogGameMode);
	const spacer = document.createElement('ins');
	spacer.className = 'spacer';
	cancel.before(spacer);
	document.body.append(dialog);
	dialog.addEventListener('close', () => dialog.remove());
	return { dialog, input, cancel, confirm };
}

/**
 * @param {HTMLButtonElement} btn
	 * @returns {Promise<Roster>}
 */
export function requestRoster(btn) {
	return new Promise(resolve => {
		btn.addEventListener('click', () => {
			const { dialog, input, cancel, confirm } = makeDialog();
			dialog.showModal();
			input.focus();
			cancel.addEventListener('click', () => {
				dialog.close();
			});
			confirm.addEventListener('click', async () => {
				confirm.disabled = true;
				try {
					const roster = Roster.parse(input.value);
					const allowedSizes = getAllowedRosterSizes(getGameMode());
					if( !allowedSizes.includes(roster.size) ) throw new Error(t('rosterSetup.wrongLength', { count: allowedSizes.join(' / '), actual: roster.size }));
					if (roster.isMkc) {
						// MKC rosters can use a non-standard race count for their game mode.
						const raceCount = await requestRaceCount(getGameMode());
						if (raceCount === null) {
							confirm.disabled = false;
							input.focus();
							return;
						}
						setRaceCountForMode(getGameMode(), raceCount);
					}
					dialog.close();
					success(t('rosterSetup.rosterLoaded'));
					resolve(roster);
				} catch(err) {
					error(/** @type {any} */(err).message || err);
					confirm.disabled = false;
				}
			});
		});
	});
}
