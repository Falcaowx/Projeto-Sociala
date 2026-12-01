import { ADM_M1_CONFIG, ADM_M1_SCENARIOS } from '../data/minigames';
import { createMinigameLifecycle } from './lifecycle';
import type { MinigameContext, MinigameCleanup } from './types';

const TOTAL_SCENARIOS = 3;
const MISSION_NUMBER = 1;

export function runAdmM1({
  body,
  feedback,
  title,
  status,
  sound,
  completeMission
}: MinigameContext): MinigameCleanup {
  const scenarios = ADM_M1_SCENARIOS;
  const lifecycle = createMinigameLifecycle();
  let saldo = ADM_M1_CONFIG.initialBalance;
  let idx = 0;

  function render(): void {
    lifecycle.clearListeners();
    status.textContent = `💰 R$ ${saldo} | Cenário ${idx + 1}/${TOTAL_SCENARIOS}`;
    const scenario = scenarios[idx];
    body.innerHTML = `
        <div class="mg-instruction">Mantenha o saldo acima de R$ 1.200 até o final! ${scenario.q}</div>
        <div class="mg-options" id="admOpts"></div>
      `;
    const options = body.querySelector('#admOpts');
    if (!options) return;

    scenario.opts.forEach(option => {
      const button = document.createElement('button');
      button.className = 'mg-option-btn';
      button.textContent = option.t;
      lifecycle.addClickListener(button, () => {
        saldo += option.delta;
        if (option.delta > 0) sound.select();
        else sound.error();
        feedback.textContent = `${option.msg} (Saldo: R$ ${saldo})`;
        idx++;
        lifecycle.schedule(() => {
          if (idx >= scenarios.length) {
            if (saldo >= ADM_M1_CONFIG.minimumFinalBalance) {
              completeMission(MISSION_NUMBER);
            } else {
              feedback.textContent = `Saldo final R$ ${saldo} ficou abaixo de R$ 1.200! Vamos replanejar.`;
              lifecycle.schedule(startAttempt, ADM_M1_CONFIG.retryDelay);
            }
          } else {
            render();
          }
        }, ADM_M1_CONFIG.choiceDelay);
      });
      options.appendChild(button);
    });
  }

  function startAttempt(): void {
    lifecycle.clearListeners();
    lifecycle.clearTimeouts();
    title.textContent = 'ADM M1: FLUXO DE CAIXA';
    saldo = ADM_M1_CONFIG.initialBalance;
    idx = 0;
    render();
  }

  title.textContent = 'ADM M1: FLUXO DE CAIXA';
  render();
  return lifecycle.cleanup;
}
