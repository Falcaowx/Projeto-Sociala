import { REDES_M2_CONFIG } from '../data/minigames';
import { createMinigameLifecycle } from './lifecycle';
import type { MinigameContext, MinigameCleanup } from './types';

interface Packet {
  element: HTMLDivElement;
  x: number;
  speed: number;
  isVirus: boolean;
  alive: boolean;
  removeClickListener(): void;
}

const MISSION_NUMBER = 2;

export function runRedesM2({
  body,
  feedback,
  title,
  status,
  sound,
  completeMission
}: MinigameContext): MinigameCleanup {
  const lifecycle = createMinigameLifecycle();
  let blocked = 0;
  let leaks = 0;
  let arena: HTMLElement | null = null;
  let packets: Packet[] = [];
  let spawnerId: number | null = null;
  let moverId: number | null = null;

  function updateStatus(): void {
    status.textContent = `🛡️ ${blocked}/${REDES_M2_CONFIG.goal} | ⚠️ Vazamentos: ${leaks}/${REDES_M2_CONFIG.maxLeaks}`;
  }

  function clearIntervals(): void {
    if (spawnerId !== null) lifecycle.clearInterval(spawnerId);
    if (moverId !== null) lifecycle.clearInterval(moverId);
    spawnerId = null;
    moverId = null;
  }

  function spawnPacket(): void {
    const currentArena = arena;
    if (!currentArena) return;

    const isVirus = Math.random() < REDES_M2_CONFIG.virusProbability;
    const element = document.createElement('div');
    element.className = 'packet-item ' + (isVirus ? 'packet-virus' : 'packet-safe');
    element.textContent = isVirus ? '☠️ MALWARE' : '🔒 HTTP OK';
    const y = REDES_M2_CONFIG.minimumY + Math.random() * REDES_M2_CONFIG.yRange;
    element.style.top = y + 'px';
    element.style.left = REDES_M2_CONFIG.initialX + 'px';

    const packet: Packet = {
      element,
      x: REDES_M2_CONFIG.initialX,
      speed: REDES_M2_CONFIG.baseSpeed + Math.random() * REDES_M2_CONFIG.speedRange,
      isVirus,
      alive: true,
      removeClickListener: () => undefined
    };
    packet.removeClickListener = lifecycle.addClickListener(element, () => {
      if (!packet.alive) return;
      packet.alive = false;
      packet.removeClickListener();
      element.remove();
      if (packet.isVirus) {
        sound.select();
        blocked++;
        feedback.textContent = '🛡️ Malware bloqueado pelo Firewall!';
        updateStatus();
        if (blocked >= REDES_M2_CONFIG.goal) {
          clearIntervals();
          completeMission(MISSION_NUMBER);
        }
      } else {
        sound.error();
        feedback.textContent = '⚠️ Oops! Você bloqueou um pacote seguro HTTP!';
      }
    });
    currentArena.appendChild(element);
    packets.push(packet);
  }

  function startAttempt(): void {
    clearIntervals();
    lifecycle.clearTimeouts();
    lifecycle.clearListeners();
    blocked = 0;
    leaks = 0;
    packets = [];
    title.textContent = 'REDES M2: FIREWALL EM AÇÃO';
    body.innerHTML = `
      <div class="mg-instruction">CLIQUE nos pacotes VERMELHOS (Malware) para bloquear! Deixe os VERDES (HTTP) passarem!</div>
      <div class="mg-arena" id="fwArena">
        <div style="position:absolute; right:4px; top:4px; bottom:4px; width:24px; background:rgba(56,189,248,0.2); border-left:2px dashed #38bdf8; display:flex; align-items:center; justify-content:center; font-size:14px;">🖥️</div>
      </div>
    `;
    arena = body.querySelector<HTMLElement>('#fwArena');
    if (!arena) return;

    updateStatus();
    spawnerId = lifecycle.scheduleInterval(spawnPacket, REDES_M2_CONFIG.spawnInterval);
    moverId = lifecycle.scheduleInterval(() => {
      const currentArena = arena;
      if (!currentArena) return;
      const maxW = currentArena.clientWidth - REDES_M2_CONFIG.serverInset;
      packets.forEach(packet => {
        if (!packet.alive) return;
        packet.x += packet.speed;
        packet.element.style.left = packet.x + 'px';
        if (packet.x >= maxW) {
          packet.alive = false;
          packet.removeClickListener();
          packet.element.remove();
          if (packet.isVirus) {
            sound.error();
            leaks++;
            feedback.textContent = '🚨 Um vírus invadiu o servidor!';
            updateStatus();
            if (leaks >= REDES_M2_CONFIG.maxLeaks) {
              clearIntervals();
              feedback.textContent = 'Muitos vírus passaram! Reiniciando Firewall...';
              lifecycle.schedule(startAttempt, REDES_M2_CONFIG.retryDelay);
            }
          }
        }
      });
      packets = packets.filter(packet => packet.alive);
    }, REDES_M2_CONFIG.moveInterval);
    spawnPacket();
  }

  startAttempt();
  return lifecycle.cleanup;
}
