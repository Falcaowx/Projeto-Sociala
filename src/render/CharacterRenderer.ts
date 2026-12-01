import type { Direction } from '../types/game';

interface CharacterPalette {
  hair: string;
  cap: string;
  skin: string;
  shirt: string;
  pants: string;
  accent: string;
  eye?: string;
}

export const CHAR_PALETTES: Record<string, CharacterPalette> = {
    helena: { hair: '#7c2d12', cap: '#facc15', skin: '#f6d2a8', shirt: '#ec4899', pants: '#312e81', accent: '#fde047' },
    lucas: { hair: '#1e1b4b', cap: '#dc2626', skin: '#f5cfa0', shirt: '#2563eb', pants: '#1e293b', accent: '#ffffff' },
    // Trio GTA V
    michael: { hair: '#334155', cap: '#475569', skin: '#f2c89c', shirt: '#1e293b', pants: '#0f172a', accent: '#94a3b8' },
    franklin: { hair: '#09090b', cap: '#16a34a', skin: '#7c4a2d', shirt: '#f8fafc', pants: '#1e3a8a', accent: '#22c55e' },
    trevor: { hair: '#78350f', cap: '#991b1b', skin: '#e6b88a', shirt: '#d6d3d1', pants: '#44403c', accent: '#dc2626' },
    // David (Arriba Sr Carlos - cabelos loiros e olhos verdes)
    david: { hair: '#facc15', cap: '#ea580c', skin: '#f8d5b0', shirt: '#f97316', pants: '#1e293b', accent: '#fde047', eye: '#16a34a' },
    // Micael Jaquison
    micael: { hair: '#09090b', cap: '#09090b', skin: '#f8e3d0', shirt: '#dc2626', pants: '#09090b', accent: '#facc15' },
    // Chefes das 4 áreas
    falcao: { hair: '#0f172a', cap: '#0284c7', skin: '#e6b88a', shirt: '#0f172a', pants: '#1e3a8a', accent: '#38bdf8' },
    alysson: { hair: '#3f2718', cap: '#1d4ed8', skin: '#f0c497', shirt: '#1e40af', pants: '#0f172a', accent: '#60a5fa' },
    igor: { hair: '#1c1917', cap: '#ea580c', skin: '#e8ba8c', shirt: '#c2410c', pants: '#292524', accent: '#fdba74' },
    leoncio: { hair: '#451a03', cap: '#f97316', skin: '#d8a574', shirt: '#44403c', pants: '#1c1917', accent: '#fb923c' },
    maryanne: { hair: '#450a0a', cap: '#eab308', skin: '#f5cfa0', shirt: '#a16207', pants: '#1f2937', accent: '#fef08a' },
    wendila: { hair: '#1f2937', cap: '#ca8a04', skin: '#e0ad7e', shirt: '#854d0e', pants: '#111827', accent: '#fde047' },
    dudu: { hair: '#0f172a', cap: '#7c3aed', skin: '#e8ba8c', shirt: '#5b21b6', pants: '#0f172a', accent: '#4ade80' },
    alisson: { hair: '#27272a', cap: '#6d28d9', skin: '#f2c89c', shirt: '#312e81', pants: '#09090b', accent: '#a78bfa' },
    npc: { hair: '#334155', cap: '#0ea5e9', skin: '#f2c89c', shirt: '#0f766e', pants: '#1e293b', accent: '#99f6e4' }
  };

export function drawPixelChar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  charKey: string,
  dir: Direction = 'down',
  frame = 0
): void {
    const p = CHAR_PALETTES[charKey] || CHAR_PALETTES.npc;
    const u = size / 16;
    ctx.save();
    ctx.translate(x, y);

    // Sombra no chão
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(3 * u, 14 * u, 10 * u, 2 * u);

    const bob = frame % 2 === 1 ? -1 * u : 0;

    // Pernas animadas
    ctx.fillStyle = p.pants;
    const legL = frame % 2 === 1 ? 12 * u : 11 * u;
    const legR = frame % 2 === 1 ? 11 * u : 12 * u;
    ctx.fillRect(4 * u, legL, 3 * u, 3 * u);
    ctx.fillRect(9 * u, legR, 3 * u, 3 * u);

    // Meia branca do Micael Jaquison
    if (charKey === 'micael') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(4.5 * u, legL + 2 * u, 2 * u, 1 * u);
      ctx.fillRect(9.5 * u, legR + 2 * u, 2 * u, 1 * u);
    }

    // Corpo / Camisa
    ctx.fillStyle = p.shirt;
    ctx.fillRect(3 * u, 7 * u + bob, 10 * u, 5 * u);
    ctx.fillStyle = p.accent;
    ctx.fillRect(7 * u, 8 * u + bob, 2 * u, 3 * u);

    // Braços
    ctx.fillStyle = p.skin;
    ctx.fillRect(2 * u, 8 * u + bob, 1.5 * u, 3 * u);
    ctx.fillRect(12.5 * u, 8 * u + bob, 1.5 * u, 3 * u);
    if (charKey === 'micael') {
      // Luva branca icônica na mão direita
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(12.5 * u, 9.5 * u + bob, 1.6 * u, 1.8 * u);
    }

    // Cabeça
    ctx.fillStyle = p.skin;
    ctx.fillRect(4 * u, 2 * u + bob, 8 * u, 5 * u);

    // Cabelo / Chapéu / Boné
    ctx.fillStyle = p.hair;
    ctx.fillRect(3 * u, 1 * u + bob, 10 * u, 3 * u);
    if (charKey === 'lucas') {
      ctx.fillStyle = p.cap;
      ctx.fillRect(3 * u, 0.5 * u + bob, 10 * u, 2.5 * u);
      ctx.fillStyle = '#fff';
      ctx.fillRect(6 * u, 1.2 * u + bob, 4 * u, 1.2 * u);
    } else if (charKey === 'micael') {
      // Chapéu Fedora preto com fita branca
      ctx.fillStyle = '#09090b';
      ctx.fillRect(2 * u, 2.2 * u + bob, 12 * u, 1.2 * u);
      ctx.fillRect(4 * u, 0.3 * u + bob, 8 * u, 2 * u);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(4 * u, 1.7 * u + bob, 8 * u, 0.6 * u);
      // Cabelo longo ondulado
      ctx.fillStyle = '#09090b';
      ctx.fillRect(3 * u, 3 * u + bob, 1.5 * u, 5 * u);
      ctx.fillRect(11.5 * u, 3 * u + bob, 1.5 * u, 5 * u);
    } else if (charKey === 'david') {
      // Topete loiro + avental/detalhe
      ctx.fillStyle = '#fde047';
      ctx.fillRect(3.5 * u, 0.4 * u + bob, 9 * u, 2.6 * u);
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(5 * u, 8 * u + bob, 6 * u, 4 * u);
    } else if (charKey === 'trevor') {
      // Calvície no topo e cabelo nas laterais
      ctx.fillStyle = p.skin;
      ctx.fillRect(5 * u, 1 * u + bob, 6 * u, 2 * u);
    } else if (charKey === 'helena' || charKey === 'maryanne' || charKey === 'wendila') {
      ctx.fillStyle = p.hair;
      ctx.fillRect(3 * u, 3 * u + bob, 1.6 * u, 5 * u);
      ctx.fillRect(11.4 * u, 3 * u + bob, 1.6 * u, 5 * u);
      ctx.fillStyle = p.cap;
      ctx.fillRect(5 * u, 1 * u + bob, 6 * u, 1 * u);
    } else {
      ctx.fillStyle = p.cap;
      ctx.fillRect(4 * u, 1.5 * u + bob, 8 * u, 1.2 * u);
    }

    // Olhos
    if (dir !== 'up') {
      ctx.fillStyle = p.eye || '#0f172a';
      const eyeOffset = dir === 'left' ? -1 * u : dir === 'right' ? 1 * u : 0;
      ctx.fillRect(5.2 * u + eyeOffset, 4.3 * u + bob, 1.4 * u, 1.6 * u);
      ctx.fillRect(9.4 * u + eyeOffset, 4.3 * u + bob, 1.4 * u, 1.6 * u);
    }

    ctx.restore();
  }

export function renderPortrait(canvasId: string, charKey: string, secondKey: string | null = null): void {
    const canvas = document.getElementById(canvasId);
    if (!(canvas instanceof HTMLCanvasElement)) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (secondKey) {
      drawPixelChar(ctx, 2, 6, canvas.height - 8, charKey, 'down', 0);
      drawPixelChar(ctx, canvas.width / 2 - 2, 6, canvas.height - 8, secondKey, 'down', 0);
    } else {
      const s = Math.min(canvas.width, canvas.height) - 6;
      drawPixelChar(ctx, (canvas.width - s) / 2, (canvas.height - s) / 2 + 2, s, charKey, 'down', 0);
    }
  }



