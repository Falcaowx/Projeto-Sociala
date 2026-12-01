import { MANUT_M2_CONFIG } from '../data/minigames';
import { createMinigameLifecycle } from './lifecycle';
import type { MinigameContext, MinigameCleanup } from './types';

export function runManutM2({
  body,
  feedback,
  title,
  status,
  sound,
  completeMission
}: MinigameContext): MinigameCleanup {
  title.textContent = 'MANUT M2: LIMPEZA TÉRMICA';
  const lifecycle = createMinigameLifecycle();
  let temp = MANUT_M2_CONFIG.initialTemp;
  let timeLeft = MANUT_M2_CONFIG.initialTimeLeft;
  let cleaned = 0;
  let arena: HTMLElement | null = null;
  let spawnerId: number | null = null;
  let timerId: number | null = null;

  function updateStatus(): void {
    status.textContent = `🌡 ${temp}°C | ⏱ ${timeLeft}s`;
  }

  function clearAttemptIntervals(): void {
    if (timerId !== null) lifecycle.clearInterval(timerId);
    if (spawnerId !== null) lifecycle.clearInterval(spawnerId);
    timerId = null;
    spawnerId = null;
  }

  function spawnDust(): void {
    const currentArena = arena;
    if (!currentArena) return;

    const spot = document.createElement('div');
    spot.className = 'dust-spot';
    spot.textContent = '🔥';
    spot.style.left = (MANUT_M2_CONFIG.spotLeftMin + Math.random() * MANUT_M2_CONFIG.spotLeftRange) + '%';
    spot.style.top = (MANUT_M2_CONFIG.spotTopMin + Math.random() * MANUT_M2_CONFIG.spotTopRange) + '%';
    let removeClickListener: () => void = () => undefined;
    removeClickListener = lifecycle.addClickListener(spot, () => {
      removeClickListener();
      sound.select();
      spot.remove();
      cleaned++;
      temp = Math.max(MANUT_M2_CONFIG.minimumTemp, temp - MANUT_M2_CONFIG.tempDropPerSpot);
      updateStatus();
      feedback.textContent = `Limpeza ${cleaned}/${MANUT_M2_CONFIG.goal} — Temperatura: ${temp}°C`;
      if (cleaned >= MANUT_M2_CONFIG.goal || temp <= MANUT_M2_CONFIG.successTemp) {
        clearAttemptIntervals();
        completeMission(2);
      }
    });
    currentArena.appendChild(spot);
    lifecycle.schedule(() => {
      removeClickListener();
      if (spot.parentNode) spot.remove();
    }, MANUT_M2_CONFIG.spotLifetime);
  }

  function startAttempt(): void {
    clearAttemptIntervals();
    lifecycle.clearTimeouts();
    lifecycle.clearListeners();
    temp = MANUT_M2_CONFIG.initialTemp;
    timeLeft = MANUT_M2_CONFIG.initialTimeLeft;
    cleaned = 0;
    body.innerHTML = `
      <div class="mg-instruction">Clique rápido nos focos de poeira/calor (🔥) para baixar a temperatura abaixo de 45°C!</div>
      <div class="mg-arena" id="dustArena" style="background: radial-gradient(circle, #292524 0%, #0c0a09 100%);"></div>
    `;
    arena = body.querySelector<HTMLElement>('#dustArena');
    if (!arena) return;

    updateStatus();
    spawnDust();
    spawnDust();
    spawnerId = lifecycle.scheduleInterval(spawnDust, MANUT_M2_CONFIG.spotSpawnInterval);
    timerId = lifecycle.scheduleInterval(() => {
      timeLeft--;
      updateStatus();
      if (timeLeft <= 0) {
        clearAttemptIntervals();
        sound.error();
        feedback.textContent = 'Tempo esgotado! Reiniciando limpeza...';
        lifecycle.schedule(startAttempt, MANUT_M2_CONFIG.retryDelay);
      }
    }, MANUT_M2_CONFIG.timerInterval);
  }

  startAttempt();
  return lifecycle.cleanup;
}
