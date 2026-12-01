import { DEV_M2_SHUFFLE_ORDER, getDevM2Steps, MINIGAME_DELAYS } from '../data/minigames';
import { createMinigameLifecycle } from './lifecycle';
import type { DevM2Context, MinigameCleanup } from './types';

const TOTAL_STEPS = 5;
const MISSION_NUMBER = 2;

export function runDevM2({
  body,
  feedback,
  title,
  status,
  sound,
  completeMission,
  heroName
}: DevM2Context): MinigameCleanup {
  title.textContent = 'DEV M2: LÓGICA DE ALGORITMO';
  const steps = getDevM2Steps(heroName);
  const shuffled = DEV_M2_SHUFFLE_ORDER.map(stepIdx => steps[stepIdx]);
  const lifecycle = createMinigameLifecycle();
  let nextExpected = 0;

  function render(): void {
    lifecycle.clearListeners();
    status.textContent = `Ordem ${nextExpected}/${TOTAL_STEPS}`;
    body.innerHTML = `
        <div class="mg-instruction">Clique nos blocos na ordem lógica correta (do início ao fim):</div>
        <div class="mg-options" id="algoOpts"></div>
      `;
    const container = body.querySelector('#algoOpts');
    if (!container) return;

    shuffled.forEach(text => {
      const stepIdx = steps.indexOf(text);
      const button = document.createElement('button');
      button.className = 'mg-option-btn';
      button.textContent = text.replace(/^\d+\.\s/, '▶ ');
      if (stepIdx < nextExpected) {
        button.classList.add('correct');
        button.disabled = true;
        button.textContent = `✓ [${stepIdx + 1}] ` + text.replace(/^\d+\.\s/, '');
      }
      lifecycle.addClickListener(button, () => {
        if (stepIdx === nextExpected) {
          sound.select();
          nextExpected++;
          feedback.textContent = 'Boa sequência lógica!';
          if (nextExpected === steps.length) {
            lifecycle.schedule(() => completeMission(MISSION_NUMBER), MINIGAME_DELAYS.devM2Complete);
          } else {
            render();
          }
        } else {
          sound.error();
          feedback.textContent = '✗ Essa etapa vem depois! Pense na ordem lógica.';
        }
      });
      container.appendChild(button);
    });
  }

  render();
  return lifecycle.cleanup;
}
