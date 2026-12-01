import { DEV_M1_QUESTIONS, MINIGAME_DELAYS } from '../data/minigames';
import { createMinigameLifecycle } from './lifecycle';
import type { MinigameContext, MinigameCleanup } from './types';

const TOTAL_QUESTIONS = 3;
const MISSION_NUMBER = 1;

export function runDevM1({
  body,
  feedback,
  title,
  status,
  sound,
  completeMission
}: MinigameContext): MinigameCleanup {
  title.textContent = 'DEV M1: CAÇA AOS BUGS';
  const questions = DEV_M1_QUESTIONS;
  const lifecycle = createMinigameLifecycle();
  let idx = 0;

  function render(): void {
    lifecycle.clearListeners();
    status.textContent = `Bug ${idx + 1}/${TOTAL_QUESTIONS}`;
    const item = questions[idx];
    body.innerHTML = `
        <div class="mg-instruction">${item.q}</div>
        <div class="mg-code-box">${item.code}</div>
        <div class="mg-options" id="bugOpts"></div>
      `;
    const optsEl = body.querySelector('#bugOpts');
    if (!optsEl) return;

    item.opts.forEach(option => {
      const button = document.createElement('button');
      button.className = 'mg-option-btn';
      button.textContent = option.t;
      lifecycle.addClickListener(button, () => {
        if (option.ok) {
          sound.select();
          button.classList.add('correct');
          feedback.textContent = '✓ Bug corrigido! Código compilou!';
          idx++;
          lifecycle.schedule(() => {
            feedback.textContent = '';
            if (idx >= questions.length) completeMission(MISSION_NUMBER);
            else render();
          }, MINIGAME_DELAYS.devM1Feedback);
        } else {
          sound.error();
          button.classList.add('wrong');
          feedback.textContent = '✗ Ainda há erro de compilação! Tente outra correção.';
        }
      });
      optsEl.appendChild(button);
    });
  }

  render();
  return lifecycle.cleanup;
}
