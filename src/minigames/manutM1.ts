import { MANUT_M1_PARTS, MANUT_M1_SLOT_ORDER, MINIGAME_DELAYS } from '../data/minigames';
import { createMinigameLifecycle } from './lifecycle';
import type { MinigameContext, MinigameCleanup } from './types';

const TOTAL_PARTS = 4;
const MISSION_NUMBER = 1;

export function runManutM1({
  body,
  feedback,
  title,
  status,
  sound,
  completeMission
}: MinigameContext): MinigameCleanup {
  title.textContent = 'MANUT M1: MONTAGEM DE PC';
  const parts = MANUT_M1_PARTS;
  const slotsShuffled = MANUT_M1_SLOT_ORDER.map(partIdx => parts[partIdx]);
  const lifecycle = createMinigameLifecycle();
  let selectedPart: string | null = null;
  const matched: Record<string, boolean> = {};

  function render(): void {
    lifecycle.clearListeners();
    const done = Object.keys(matched).length;
    status.textContent = `Peças ${done}/${TOTAL_PARTS}`;
    body.innerHTML = `
        <div class="mg-instruction">Clique em um Componente (esquerda) e depois no Slot correto (direita):</div>
        <div class="mg-grid-2">
          <div class="mg-options" id="partsCol"></div>
          <div class="mg-options" id="slotsCol"></div>
        </div>
      `;
    const partsColumn = body.querySelector('#partsCol');
    const slotsColumn = body.querySelector('#slotsCol');
    if (!partsColumn || !slotsColumn) return;

    parts.forEach(part => {
      const button = document.createElement('button');
      button.className = 'mg-option-btn';
      button.textContent = part.label;
      if (matched[part.id]) {
        button.classList.add('correct');
        button.disabled = true;
      } else if (selectedPart === part.id) {
        button.classList.add('selected');
      }
      lifecycle.addClickListener(button, () => {
        sound.beep();
        selectedPart = part.id;
        feedback.textContent = `Selecionado: ${part.label}. Agora escolha o slot!`;
        render();
      });
      partsColumn.appendChild(button);
    });

    slotsShuffled.forEach(slot => {
      const button = document.createElement('button');
      button.className = 'mg-option-btn';
      button.textContent = '🔌 ' + slot.slot;
      if (matched[slot.id]) {
        button.classList.add('correct');
        button.disabled = true;
      }
      lifecycle.addClickListener(button, () => {
        if (!selectedPart) {
          feedback.textContent = 'Primeiro selecione um componente na esquerda!';
          return;
        }
        if (selectedPart === slot.id) {
          sound.select();
          matched[slot.id] = true;
          selectedPart = null;
          feedback.textContent = '✓ Encaixe perfeito!';
          if (Object.keys(matched).length === parts.length) {
            lifecycle.schedule(() => completeMission(MISSION_NUMBER), MINIGAME_DELAYS.manutM1Complete);
          } else {
            render();
          }
        } else {
          sound.error();
          feedback.textContent = '✗ Slot incompatível! Cuidado para não entortar pinos.';
        }
      });
      slotsColumn.appendChild(button);
    });
  }

  render();
  return lifecycle.cleanup;
}
