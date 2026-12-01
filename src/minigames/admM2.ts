import { ADM_M2_CONFIG, ADM_M2_TASKS, MINIGAME_DELAYS } from '../data/minigames';
import { createMinigameLifecycle } from './lifecycle';
import type { MinigameContext, MinigameCleanup } from './types';

const MISSION_NUMBER = 2;

export function runAdmM2({
  body,
  feedback,
  title,
  status,
  sound,
  completeMission
}: MinigameContext): MinigameCleanup {
  const tasks = ADM_M2_TASKS;
  const lifecycle = createMinigameLifecycle();
  let idx = 0;
  let hits = 0;

  function render(): void {
    lifecycle.clearListeners();
    status.textContent = `Acertos ${hits}/${ADM_M2_CONFIG.requiredHits} | Card ${idx + 1}/${tasks.length}`;
    const card = tasks[idx];
    body.innerHTML = `
        <div class="mg-instruction">Classifique a tarefa na coluna correta do Kanban:</div>
        <div class="mg-code-box" style="text-align:center; font-size:15px; color:#fef08a;">${card.t}</div>
        <div class="mg-grid-3">
          <button class="btn-pixel red" data-col="urgente" style="padding:10px 6px; font-size:8px;">URGENTE / FAZER AGORA</button>
          <button class="btn-pixel blue" data-col="planejar" style="padding:10px 6px; font-size:8px;">PLANEJAR / BACKLOG</button>
          <button class="btn-pixel green" data-col="concluido" style="padding:10px 6px; font-size:8px;">CONCLUÍDO / ENTREGUE</button>
        </div>
      `;
    body.querySelectorAll<HTMLButtonElement>('button[data-col]').forEach(button => {
      lifecycle.addClickListener(button, () => {
        if (button.dataset.col === card.col) {
          sound.select();
          hits++;
          feedback.textContent = '✓ Card organizado na coluna certa!';
        } else {
          sound.error();
          feedback.textContent = '✗ Essa tarefa pertencia a outra coluna!';
        }
        idx++;
        lifecycle.schedule(() => {
          if (idx >= tasks.length) {
            if (hits >= ADM_M2_CONFIG.requiredHits) {
              completeMission(MISSION_NUMBER);
            } else {
              feedback.textContent = `Você acertou ${hits}/${tasks.length} (precisa de ${ADM_M2_CONFIG.requiredHits}). Reorganizando quadro...`;
              lifecycle.schedule(startAttempt, MINIGAME_DELAYS.admM2Retry);
            }
          } else {
            render();
          }
        }, MINIGAME_DELAYS.admM2Choice);
      });
    });
  }

  function startAttempt(): void {
    lifecycle.clearListeners();
    lifecycle.clearTimeouts();
    title.textContent = 'ADM M2: QUADRO KANBAN';
    idx = 0;
    hits = 0;
    render();
  }

  title.textContent = 'ADM M2: QUADRO KANBAN';
  render();
  return lifecycle.cleanup;
}
