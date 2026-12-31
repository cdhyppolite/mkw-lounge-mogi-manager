/** @typedef {import("../race.js").Placement} Placement */
/** @typedef {import("../player.js").Player} Player */

import { fmt, t } from "../i18n/i18n.js";
import { areNamesSimilar } from "../player.js";
import { TEAM_COLOURS } from "../team.js";
import { toLetter } from "../util.js";

function makeDialog(previewUrl) {
	const dialog = document.createElement('dialog');
	dialog.innerHTML = `
		<form method="dialog" class="modal">
			<h3>${t('manualResolution.title')}</h3>
			<div class="grid"></div>
			<footer>
				<button value="cancel">${t('cancel')}</button>
				<button value="confirm" type="button" class="btn--primary">${t('confirm')}</button>
			</footer>
		</form>
	`;
	const preview = document.createElement('img');
	preview.className = 'manual-resolution-preview';
	preview.src = previewUrl;
	preview.alt = t('manualResolution.capturedScreen');
	dialog.querySelector('h3')?.after(preview);
	const grid = /** @type {HTMLDivElement} */(dialog.querySelector('div.grid'));
	const cancel = /** @type {HTMLButtonElement} */(dialog.querySelector('button[value=cancel]'));
	const confirm = /** @type {HTMLButtonElement} */(dialog.querySelector('button[value=confirm]'));
	document.body.append(dialog);
	dialog.addEventListener('close', () => {
		dialog.remove();
		URL.revokeObjectURL(previewUrl);
	});
	return { dialog, grid, cancel, confirm };
}

/**
 * @param {Placement[]} placements
 * @param {Player[]} remaining
 * @param {number} placementDisplayOffset
 * @param {boolean} allowFinalPlayerAutoAssign
 * @param {string} previewUrl
 * @returns {Promise<boolean>} true = confirmed/applied, false = canceled
 */
export function manualResolve(placements, remaining, placementDisplayOffset=0, allowFinalPlayerAutoAssign=true, previewUrl) {
	return new Promise((resolve) => {
		const { dialog, grid, cancel, confirm } = makeDialog(previewUrl);
		grid.innerHTML = '';

		const unresolved = placements.filter(p => !p.playerId);

		for (const row of unresolved) {
			const y1 = document.createElement('div'); y1.className = 'mono muted'; y1.textContent = fmt.place(row.placement + placementDisplayOffset);
			const y2 = document.createElement('div'); y2.textContent = t('capture.ocrResult', { ocrText: row.ocrText, ocrConfidence: row.ocrConfidence });
			const y3 = document.createElement('div');
			const sel = document.createElement('select'); sel.dataset.placement = String(row.placement); sel.dataset.ocrText = row.ocrText;
			sel.add(new Option(t('manualResolution.selectPlayer'), ''));
			for (const p of remaining) {
				const teamLabel = p.team ? `(${p.team.tag || toLetter(p.team.seed)}) ` : '';
				const option = new Option(`${teamLabel}${p.activePlayer.name}`, p.id);
				if (p.team) option.dataset.teamColor = TEAM_COLOURS[p.team.index] ?? p.team.colour;
				sel.add(option);
			}
			y3.appendChild(sel);
			grid.append(y1, y2, y3);
		}
		const selects = [...grid.querySelectorAll('select')];
		const syncDisabledOptions = () => {
			for (const select of selects) {
				for (const option of select.options) {
					option.disabled = Boolean(option.value) && selects.some(other => other !== select && other.value === option.value);
					option.style.backgroundColor = select.disabled || option.disabled ? '' : option.dataset.teamColor ?? '';
				}
				const selectedOption = select.selectedOptions[0];
				select.style.backgroundColor = select.disabled || selectedOption?.disabled
					? ''
					: selectedOption?.dataset.teamColor ?? '';
			}
		};
		syncDisabledOptions();
		/**
		 * Rechecks unresolved rows after each choice and fills an assignment only when
		 * one player-row match is certain, including the final unmatched player or a
		 * one-to-one match within a group of similar names.
		 */
		const autoAssignCertainMatches = () => {
			let changed;
			do {
				changed = false;
				const selectedIds = new Set(selects.map(select => select.value).filter(Boolean));
				const unresolvedSelects = selects.filter(select => !select.value);
				const availablePlayers = remaining.filter(player => !selectedIds.has(player.id));

				if (allowFinalPlayerAutoAssign && unresolvedSelects.length === 1 && availablePlayers.length === 1) {
					unresolvedSelects[0].value = availablePlayers[0].id;
					changed = true;
					continue;
				}

				/** @type {({ kind: 'row', select: HTMLSelectElement, name: string } | { kind: 'player', player: Player, name: string })[]} */
				const nodes = [
					...selects.map(select => ({ kind: 'row', select, name: select.dataset.ocrText ?? '' })),
					...remaining.map(player => ({ kind: 'player', player, name: player.activePlayer.ign }))
				];
				const visited = new Set();
				for (let i = 0; i < nodes.length && !changed; i++) {
					if (visited.has(i)) continue;
					/** @type {number[]} */
					const component = [];
					const pending = [i];
					visited.add(i);
					while (pending.length) {
						const index = pending.pop();
						component.push(index);
						for (let j = 0; j < nodes.length; j++) {
							if (visited.has(j) || !areNamesSimilar(nodes[index].name, nodes[j].name)) continue;
							visited.add(j);
							pending.push(j);
						}
					}

					const componentRows = component.map(index => nodes[index]).filter(node => node.kind === 'row');
					const componentPlayers = component.map(index => nodes[index]).filter(node => node.kind === 'player');
					const hasManualAssignment = componentRows.some(node => node.select.value);
					const openRows = componentRows.filter(node => !node.select.value);
					const openPlayers = componentPlayers.filter(node => !selectedIds.has(node.player.id));
					if (
						hasManualAssignment &&
						openRows.length === 1 &&
						openPlayers.length === 1 &&
						areNamesSimilar(openRows[0].name, openPlayers[0].name)
					) {
						openRows[0].select.value = openPlayers[0].player.id;
						changed = true;
					}
				}
			} while (changed);
			syncDisabledOptions();
		};
		for (const select of selects) select.addEventListener('change', autoAssignCertainMatches);

		confirm.addEventListener('click', () => {
			const chosen = selects.map(s => s.value).filter(Boolean);

			// Require all unresolved rows to be chosen and choices to be unique
			if (chosen.length !== selects.length) return;
			if (new Set(chosen).size !== chosen.length) return;

			// Apply mappings
			for (const s of selects) {
				const placement = Number(s.dataset.placement);
				const idx = placements.findIndex(p => p.placement === placement);
				const row = placements.find(p => p.placement === placement);
				if( !row) return;
				const p = remaining.find(pp => pp.id === s.value);
				if( !p) return;
				placements[idx] = row.withPlayerIdAndResolvedName(p.id, p.activePlayer.name);
			}

			dialog.close();
			resolve(true);
		});

		cancel.addEventListener('click', () => {
			dialog.close();
			resolve(false);
		});

		dialog.addEventListener('cancel', ()=>resolve(false));

		dialog.showModal();
	});
}
