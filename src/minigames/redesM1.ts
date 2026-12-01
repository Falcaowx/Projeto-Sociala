import { MINIGAME_DELAYS, REDES_M1_ORDER, REDES_M1_SHUFFLE_ORDER } from '../data/minigames';
import { createMinigameLifecycle } from './lifecycle';
import type { MinigameContext, MinigameCleanup } from './types';

const TOTAL_CABLES = 4;
const MISSION_NUMBER = 1;

export function runRedesM1({
  body,
  feedback,
  title,
  status,
  sound,
  completeMission
}: MinigameContext): MinigameCleanup {
  title.textContent = 'REDES M1: CRIMPAGEM DE CABOS';
  const order = REDES_M1_ORDER;
  const shuffled = REDES_M1_SHUFFLE_ORDER.map(orderIdx => order[orderIdx]);
  const lifecycle = createMinigameLifecycle();
  let step = 0;

  function render(): void {
    lifecycle.clearListeners();
    status.textContent = `Cabo ${step}/${TOTAL_CABLES}`;
    body.innerHTML = `
        <div class="mg-instruction">Conecte os cabos na ordem T568A simplificada: <strong>Verde → Laranja → Azul → Marrom</strong></div>
        <div class="mg-grid-2" id="cableBtns"></div>
      `;
    const box = body.querySelector('#cableBtns');
    if (!box) return;

    shuffled.forEach(cable => {
      const cableIndex = order.findIndex(item => item.id === cable.id);
      const button = document.createElement('button');
      button.className = 'mg-option-btn';
      button.style.borderLeft = `8px solid ${cable.color}`;
      button.textContent = cable.label;
      if (cableIndex < step) {
        button.classList.add('correct');
        button.disabled = true;
        button.textContent = '✓ CONECTADO: ' + cable.label;
      }
      lifecycle.addClickListener(button, () => {
        if (cableIndex === step) {
          sound.select();
          step++;
          feedback.textContent = '✓ Sinal de rede subindo!';
          if (step === order.length) {
            lifecycle.schedule(() => completeMission(MISSION_NUMBER), MINIGAME_DELAYS.redesM1Complete);
          } else {
            render();
          }
        } else {
          sound.error();
          feedback.textContent = '✗ Ordem incorreta! Siga: Verde → Laranja → Azul → Marrom.';
        }
      });
      box.appendChild(button);
    });
  }

  render();
  return lifecycle.cleanup;
}
