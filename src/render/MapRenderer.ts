import { COLS, ROWS, TILE } from '../constants/game';
import type { Direction, ProgressState } from '../types/game';
import { getCharactersForMap } from '../data/characters';
import { drawPixelChar } from './CharacterRenderer';

interface MapRenderEntity {
  type: string;
  x: number;
  y: number;
  area?: string;
  char?: string;
  char2?: string;
  mNum?: number;
}

interface MapRenderLabel {
  text: string;
  x: number;
  y: number;
  color?: string;
  bg?: string;
}

interface MapRenderMap {
  theme: string;
  grid: number[][];
  entities: MapRenderEntity[];
  labels?: MapRenderLabel[];
}

interface MapRenderPlayer {
  x: number;
  y: number;
  w: number;
  h: number;
  dir: Direction;
  frame: number;
}

interface MapRenderProgress {
  m1: boolean;
  m2: boolean;
  boss: boolean;
}

interface MapRenderInput {
  mapId: string;
  map: MapRenderMap;
  player: MapRenderPlayer;
  cast: { heroKey: string; guideKey: string; guideUpper: string };
  progress: ProgressState;
  contractSigned: boolean;
  hasBurrito: boolean;
  animTick: number;
  countBadges: () => number;
}

function getCourseAreaProgress(progress: ProgressState, area?: string): MapRenderProgress | undefined {
  if (area === 'dev' || area === 'manut' || area === 'adm' || area === 'redes') {
    return progress[area];
  }
  return undefined;
}

export class MapRenderer {
  private readonly ctx: CanvasRenderingContext2D;

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
  }

  drawHouseDecorations(): void {
    // 1. Pôster Pink Floyd (coluna 4, linha 0)
    const pfX = 4 * TILE + 4;
    this.ctx.fillStyle = '#09090b';
    this.ctx.fillRect(pfX, 4, 24, 24);
    this.ctx.strokeStyle = '#e2e8f0';
    this.ctx.strokeRect(pfX, 4, 24, 24);
    // Prisma + Arco-íris
    this.ctx.strokeStyle = '#ffffff';
    this.ctx.beginPath();
    this.ctx.moveTo(pfX + 12, 8);
    this.ctx.lineTo(pfX + 6, 22);
    this.ctx.lineTo(pfX + 18, 22);
    this.ctx.closePath();
    this.ctx.stroke();
    this.ctx.fillStyle = '#ef4444';
    this.ctx.fillRect(pfX + 16, 14, 6, 2);
    this.ctx.fillStyle = '#facc15';
    this.ctx.fillRect(pfX + 16, 16, 6, 2);
    this.ctx.fillStyle = '#38bdf8';
    this.ctx.fillRect(pfX + 16, 18, 6, 2);

    // 2. Pôster Nirvana (coluna 5, linha 0)
    const nvX = 5 * TILE + 4;
    this.ctx.fillStyle = '#0c4a6e';
    this.ctx.fillRect(nvX, 4, 24, 24);
    this.ctx.strokeStyle = '#facc15';
    this.ctx.strokeRect(nvX, 4, 24, 24);
    this.ctx.fillStyle = '#facc15';
    this.ctx.beginPath();
    this.ctx.arc(nvX + 12, 16, 7, 0, Math.PI * 2);
    this.ctx.stroke();
    this.ctx.fillRect(nvX + 9, 13, 2, 2);
    this.ctx.fillRect(nvX + 13, 13, 2, 2);
    this.ctx.fillRect(nvX + 9, 18, 6, 1);

    // 3. Pôster Radiohead (coluna 6, linha 0)
    const rhX = 6 * TILE + 4;
    this.ctx.fillStyle = '#e0f2fe';
    this.ctx.fillRect(rhX, 4, 24, 24);
    this.ctx.strokeStyle = '#a855f7';
    this.ctx.strokeRect(rhX, 4, 24, 24);
    this.ctx.fillStyle = '#1e3a8a';
    this.ctx.fillRect(rhX + 5, 8, 14, 6);
    this.ctx.fillStyle = '#ef4444';
    this.ctx.fillRect(rhX + 7, 17, 10, 5);

    // 4. Cama Indie (colunas 1..2, linhas 1..2)
    this.ctx.fillStyle = '#312e81';
    this.ctx.fillRect(1 * TILE + 2, 1 * TILE + 2, 60, 58);
    this.ctx.fillStyle = '#6d28d9';
    this.ctx.fillRect(1 * TILE + 5, 1 * TILE + 22, 54, 34);
    this.ctx.fillStyle = '#f8fafc';
    this.ctx.fillRect(1 * TILE + 8, 1 * TILE + 6, 22, 12);
    this.ctx.fillRect(1 * TILE + 34, 1 * TILE + 6, 22, 12);

    // 5. Mesa de PC Indie / Vitrola (coluna 1, linhas 6..7)
    this.ctx.fillStyle = '#78350f';
    this.ctx.fillRect(1 * TILE + 2, 6 * TILE + 2, 28, 60);
    this.ctx.fillStyle = '#0f172a';
    this.ctx.fillRect(1 * TILE + 6, 6 * TILE + 8, 18, 16);
    this.ctx.fillStyle = '#a855f7';
    this.ctx.fillRect(1 * TILE + 8, 6 * TILE + 10, 14, 10);
    // Vitrola + Vinil
    this.ctx.fillStyle = '#18181b';
    this.ctx.beginPath();
    this.ctx.arc(1 * TILE + 15, 7 * TILE + 14, 8, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.fillStyle = '#f43f5e';
    this.ctx.beginPath();
    this.ctx.arc(1 * TILE + 15, 7 * TILE + 14, 3, 0, Math.PI * 2);
    this.ctx.fill();

    // 6. Tapete redondo indie no centro do quarto
    this.ctx.fillStyle = 'rgba(139, 92, 246, 0.35)';
    this.ctx.beginPath();
    this.ctx.arc(4.5 * TILE, 5 * TILE, 34, 0, Math.PI * 2);
    this.ctx.fill();

    // 7. Pia e Vaso Sanitário do Banheiro (coluna 13)
    this.ctx.fillStyle = '#f8fafc';
    this.ctx.fillRect(13 * TILE + 4, 1 * TILE + 4, 24, 22);
    this.ctx.fillStyle = '#38bdf8';
    this.ctx.fillRect(13 * TILE + 8, 1 * TILE + 8, 16, 12);
    this.ctx.fillStyle = '#f8fafc';
    this.ctx.fillRect(13 * TILE + 6, 4 * TILE + 4, 20, 22);
  }

  drawStreetFacade(): void {
    this.ctx.save();

    const drawDoor = (x: number, y: number, width: number, height: number, barred: boolean = false) => {
      this.ctx.fillStyle = '#2b211c';
      this.ctx.fillRect(x - 3, y - 3, width + 6, height + 4);
      if (barred) {
        this.ctx.fillStyle = '#64748b';
        this.ctx.fillRect(x, y, width, height);
        this.ctx.fillStyle = '#d1d5db';
        this.ctx.fillRect(x + 3, y + 3, width - 6, height - 6);
        this.ctx.fillStyle = '#475569';
        for (let barX = x + 5; barX < x + width - 3; barX += 5) {
          this.ctx.fillRect(barX, y + 4, 2, height - 8);
        }
        this.ctx.fillRect(x + 3, y + 2, width - 6, 2);
      } else {
        this.ctx.fillStyle = '#78350f';
        this.ctx.fillRect(x, y, width, height);
        this.ctx.fillStyle = '#a45a22';
        this.ctx.fillRect(x + 4, y + 4, width - 8, height - 5);
        this.ctx.fillStyle = '#d08a42';
        this.ctx.fillRect(x + 5, y + 5, width - 10, 3);
        this.ctx.fillStyle = '#5b2b11';
        this.ctx.fillRect(x + width / 2 - 1, y + 5, 2, height - 7);
        this.ctx.fillStyle = '#facc15';
        this.ctx.fillRect(x + width - 8, y + height / 2, 3, 3);
      }
    };

    const drawHouseWindow = () => {
      this.ctx.fillStyle = '#75452e';
      this.ctx.fillRect(18, 40, 30, 31);
      this.ctx.fillStyle = '#d1d5db';
      this.ctx.fillRect(20, 42, 26, 25);
      this.ctx.fillStyle = '#7dd3fc';
      this.ctx.fillRect(22, 44, 10, 21);
      this.ctx.fillStyle = '#bae6fd';
      this.ctx.fillRect(34, 44, 10, 21);
      this.ctx.fillStyle = '#ffffff';
      this.ctx.fillRect(24, 45, 2, 11);
      this.ctx.fillRect(36, 45, 2, 7);
      this.ctx.fillStyle = '#8b5e3c';
      this.ctx.fillRect(32, 42, 2, 25);
      this.ctx.fillRect(20, 54, 26, 2);
      this.ctx.fillRect(15, 69, 36, 3);
      this.ctx.fillStyle = '#78350f';
      this.ctx.fillRect(35, 64, 10, 7);
      this.ctx.fillStyle = '#0f766e';
      this.ctx.fillRect(36, 65, 8, 4);
      this.ctx.fillStyle = '#22c55e';
      this.ctx.fillRect(39, 61, 2, 5);
      this.ctx.fillStyle = '#f472b6';
      this.ctx.fillRect(38, 60, 2, 2);
      this.ctx.fillStyle = '#facc15';
      this.ctx.fillRect(41, 61, 2, 2);
    };

    const drawWindow = (x: number, y: number, width: number, height: number) => {
      this.ctx.fillStyle = '#593a2c';
      this.ctx.fillRect(x - 2, y - 2, width + 4, height + 4);
      this.ctx.fillStyle = '#1e293b';
      this.ctx.fillRect(x, y, width, height);
      this.ctx.fillStyle = '#25617a';
      this.ctx.fillRect(x + 2, y + 2, width - 4, height - 4);
      this.ctx.fillStyle = '#94a3b8';
      for (let barX = x + 5; barX < x + width; barX += 7) {
        this.ctx.fillRect(barX, y + 2, 2, height - 4);
      }
      this.ctx.fillRect(x + 2, y + height / 2, width - 4, 2);
      this.ctx.fillStyle = '#4b2f22';
      this.ctx.fillRect(x - 4, y + height, width + 8, 3);
    };

    // House facade, large paned window and warm porch light.
    this.ctx.fillStyle = '#172033';
    this.ctx.fillRect(1, 8, 128, 123);
    this.ctx.fillStyle = '#fff2c8';
    this.ctx.fillRect(5, 12, 120, 117);
    this.ctx.fillStyle = '#b45309';
    this.ctx.fillRect(2, 10, 126, 17);
    this.ctx.fillStyle = '#d97706';
    this.ctx.fillRect(5, 12, 120, 3);
    drawHouseWindow();
    this.ctx.fillStyle = '#443327';
    this.ctx.fillRect(54, 99, 2, 7);
    this.ctx.fillRect(52, 100, 6, 2);
    this.ctx.fillStyle = '#fde68a';
    this.ctx.fillRect(53, 102, 4, 5);
    this.ctx.fillStyle = '#fff7b2';
    this.ctx.fillRect(54, 103, 2, 2);
    drawDoor(66, 99, 29, 32);
    // Mailbox at the edge of the porch.
    this.ctx.fillStyle = '#6b442c';
    this.ctx.fillRect(110, 117, 2, 14);
    this.ctx.fillStyle = '#263345';
    this.ctx.fillRect(103, 112, 14, 8);
    this.ctx.fillStyle = '#cbd5e1';
    this.ctx.fillRect(105, 114, 10, 4);
    this.ctx.fillStyle = '#dc2626';
    this.ctx.fillRect(104, 111, 3, 2);

    // Restaurant facade — screenshot-accurate Arriba Sr Carlos entrance.
    this.ctx.fillStyle = '#172033';
    this.ctx.fillRect(130, 8, 162, 124);
    this.ctx.fillStyle = '#ffead7';
    this.ctx.fillRect(134, 27, 154, 103);
    // Dark terracotta roof and warm yellow cornice.
    this.ctx.fillStyle = '#b45309';
    this.ctx.fillRect(131, 11, 158, 16);
    this.ctx.fillStyle = '#d97706';
    this.ctx.fillRect(134, 12, 152, 12);
    this.ctx.fillStyle = '#f59e0b';
    this.ctx.fillRect(135, 13, 150, 3);
    this.ctx.fillStyle = '#78350f';
    this.ctx.fillRect(131, 26, 158, 3);
    this.ctx.fillStyle = '#7c2d12';
    this.ctx.fillRect(190, 18, 44, 4);

    // Sombrero above the restaurant sign.
    this.ctx.fillStyle = '#78350f';
    this.ctx.fillRect(190, 16, 44, 3);
    this.ctx.fillStyle = '#d97706';
    this.ctx.fillRect(195, 10, 34, 8);
    this.ctx.fillStyle = '#facc15';
    this.ctx.fillRect(200, 5, 24, 7);
    this.ctx.fillRect(205, 1, 14, 6);
    this.ctx.fillStyle = '#dc2626';
    this.ctx.fillRect(196, 14, 33, 3);
    this.ctx.fillStyle = '#16a34a';
    this.ctx.fillRect(200, 9, 25, 3);
    this.ctx.fillStyle = '#facc15';
    this.ctx.fillRect(203, 4, 18, 2);
    this.ctx.fillStyle = '#78350f';
    this.ctx.fillRect(187, 18, 50, 2);

    // Layered sign with a pixel taco emblem.
    this.ctx.fillStyle = '#512918';
    this.ctx.fillRect(148, 32, 126, 24);
    this.ctx.fillStyle = '#9a3412';
    this.ctx.fillRect(150, 34, 122, 20);
    this.ctx.fillStyle = '#166534';
    this.ctx.fillRect(153, 36, 116, 16);
    this.ctx.strokeStyle = '#facc15';
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(151.5, 35.5, 119, 17);
    this.ctx.fillStyle = '#facc15';
    this.ctx.beginPath();
    this.ctx.moveTo(155, 48);
    this.ctx.lineTo(156, 42);
    this.ctx.lineTo(161, 38);
    this.ctx.lineTo(169, 38);
    this.ctx.lineTo(174, 42);
    this.ctx.lineTo(175, 48);
    this.ctx.closePath();
    this.ctx.fill();
    this.ctx.fillStyle = '#dc2626';
    this.ctx.fillRect(158, 40, 3, 2);
    this.ctx.fillStyle = '#4ade80';
    this.ctx.fillRect(164, 40, 3, 2);
    this.ctx.fillStyle = '#fde047';
    this.ctx.font = 'bold 8px monospace';
    this.ctx.textAlign = 'left';
    this.ctx.fillText('ARRIBA SR CARLOS', 177, 47);

    // Colorful papel picado across the restaurant frontage.
    this.ctx.strokeStyle = '#78350f';
    this.ctx.beginPath();
    this.ctx.moveTo(136, 56);
    this.ctx.quadraticCurveTo(211, 67, 286, 56);
    this.ctx.stroke();
    const bannerColors = ['#ec4899', '#f59e0b', '#22c55e', '#38bdf8', '#ec4899', '#f59e0b', '#22c55e', '#38bdf8'];
    for (let i = 0; i < bannerColors.length; i++) {
      const flagX = 140 + i * 19;
      const flagY = 57 + Math.sin((i / (bannerColors.length - 1)) * Math.PI) * 7;
      this.ctx.fillStyle = bannerColors[i];
      this.ctx.fillRect(flagX, flagY, 12, 9);
      this.ctx.fillStyle = 'rgba(255,255,255,0.65)';
      this.ctx.fillRect(flagX + 3, flagY + 2, 2, 2);
      this.ctx.fillRect(flagX + 7, flagY + 5, 2, 2);
      this.ctx.fillStyle = bannerColors[i];
      this.ctx.beginPath();
      this.ctx.moveTo(flagX, flagY + 8);
      this.ctx.lineTo(flagX + 12, flagY + 8);
      this.ctx.lineTo(flagX + 6, flagY + 14);
      this.ctx.closePath();
      this.ctx.fill();
    }

    // Terracotta roof tiles over the entrance.
    this.ctx.fillStyle = '#78350f';
    this.ctx.fillRect(176, 56, 70, 18);
    this.ctx.fillStyle = '#b45309';
    this.ctx.fillRect(178, 58, 66, 14);
    for (let tileX = 179; tileX < 243; tileX += 9) {
      this.ctx.fillStyle = '#92400e';
      this.ctx.fillRect(tileX, 58, 2, 14);
      this.ctx.fillStyle = '#d97706';
      this.ctx.fillRect(tileX + 3, 60, 5, 4);
      this.ctx.fillRect(tileX + 3, 67, 5, 4);
    }

    // Brick corners, side windows and central wood entrance.
    this.ctx.fillStyle = '#9a3412';
    this.ctx.fillRect(134, 78, 8, 5);
    this.ctx.fillRect(138, 83, 8, 5);
    this.ctx.fillRect(134, 88, 8, 5);
    this.ctx.fillRect(280, 82, 8, 5);
    this.ctx.fillRect(276, 87, 8, 5);
    this.ctx.fillRect(280, 92, 8, 5);
    drawWindow(148, 84, 28, 30);
    drawWindow(246, 84, 28, 30);
    this.ctx.fillStyle = '#78350f';
    this.ctx.fillRect(188, 76, 46, 56);
    this.ctx.fillStyle = '#9a3412';
    this.ctx.fillRect(191, 79, 40, 53);
    this.ctx.fillStyle = '#d97706';
    this.ctx.fillRect(193, 82, 36, 50);
    this.ctx.fillStyle = '#78350f';
    this.ctx.fillRect(196, 85, 30, 47);
    this.ctx.fillStyle = '#a45a22';
    this.ctx.fillRect(198, 87, 26, 43);
    this.ctx.fillStyle = '#c68a46';
    this.ctx.fillRect(200, 89, 22, 4);
    this.ctx.fillStyle = '#5b2b11';
    this.ctx.fillRect(210, 91, 2, 38);
    this.ctx.fillStyle = '#5b2b11';
    this.ctx.fillRect(198, 105, 26, 2);
    this.ctx.fillRect(198, 119, 26, 2);
    this.ctx.fillStyle = '#facc15';
    this.ctx.fillRect(218, 111, 3, 3);

    // School facade: institutional white/gray finish with dark gray horizontal friezes.
    this.ctx.fillStyle = '#172033';
    this.ctx.fillRect(291, 7, 186, 124);
    this.ctx.fillStyle = '#f8fafc';
    this.ctx.fillRect(295, 10, 180, 119);
    this.ctx.fillStyle = '#e2e8f0';
    this.ctx.fillRect(323, 17, 152, 76);
    this.ctx.fillStyle = '#64748b';
    this.ctx.fillRect(323, 18, 152, 3);
    this.ctx.fillRect(323, 68, 152, 3);
    this.ctx.fillRect(323, 82, 152, 3);
    this.ctx.fillStyle = '#94a3b8';
    this.ctx.fillRect(323, 21, 152, 2);
    this.ctx.fillRect(323, 71, 152, 2);

    // Upper-story windows with aligned gridwork.
    const drawSchoolGlass = (x: number, y: number, width: number, height: number, panes: number) => {
      this.ctx.fillStyle = '#334155';
      this.ctx.fillRect(x - 2, y - 2, width + 4, height + 4);
      this.ctx.fillStyle = '#164e63';
      this.ctx.fillRect(x, y, width, height);
      for (let pane = 0; pane < panes; pane++) {
        const paneX = x + (width / panes) * pane;
        this.ctx.fillStyle = pane % 2 ? '#38bdf8' : '#7dd3fc';
        this.ctx.fillRect(paneX + 2, y + 2, width / panes - 4, height - 4);
      }
      this.ctx.fillStyle = '#334155';
      this.ctx.fillRect(x + width / panes - 1, y, 2, height);
      this.ctx.fillRect(x + 2 * width / panes - 1, y, 2, height);
      this.ctx.fillRect(x, y + height / 2 - 1, width, 2);
    };
    drawSchoolGlass(326, 28, 36, 24, 2);
    drawSchoolGlass(397, 28, 62, 24, 4);
    drawSchoolGlass(326, 58, 36, 18, 2);

    // Main professional-education marquee.
    this.ctx.fillStyle = '#172033';
    this.ctx.fillRect(326, 43, 145, 24);
    this.ctx.fillStyle = '#475569';
    this.ctx.fillRect(328, 45, 141, 20);
    this.ctx.fillStyle = '#0f172a';
    this.ctx.fillRect(330, 47, 137, 16);
    this.ctx.strokeStyle = '#94a3b8';
    this.ctx.strokeRect(328.5, 45.5, 140, 19);
    this.ctx.fillStyle = '#ef4444';
    this.ctx.fillRect(334, 50, 9, 10);
    this.ctx.fillStyle = '#f8fafc';
    this.ctx.fillRect(337, 52, 1, 6);
    this.ctx.fillRect(339, 52, 1, 6);
    this.ctx.fillStyle = '#f8fafc';
    this.ctx.font = 'bold 7px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('EDUCAÇÃO PROFISSIONAL', 398, 57);
    this.ctx.fillStyle = '#ef4444';
    this.ctx.beginPath();
    this.ctx.arc(454, 55, 5, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.fillStyle = '#facc15';
    this.ctx.fillRect(452, 53, 4, 4);

    // White entrance wing and its projecting ESCOLA canopy.
    this.ctx.fillStyle = '#f8fafc';
    this.ctx.fillRect(292, 17, 27, 57);
    this.ctx.fillStyle = '#cbd5e1';
    this.ctx.fillRect(319, 18, 4, 77);
    this.ctx.fillStyle = '#e2e8f0';
    this.ctx.fillRect(294, 19, 3, 73);

    // Lower-story windows, structural columns and EEEP green belt.
    this.ctx.fillStyle = '#f8fafc';
    this.ctx.fillRect(323, 104, 152, 44);
    this.ctx.fillStyle = '#e2e8f0';
    this.ctx.fillRect(323, 106, 152, 3);
    this.ctx.fillRect(323, 142, 152, 3);
    this.ctx.fillStyle = '#78350f';
    this.ctx.fillRect(323, 104, 152, 5);
    this.ctx.fillStyle = '#f8fafc';
    this.ctx.fillRect(323, 109, 152, 32);
    this.ctx.fillStyle = '#f8fafc';
    this.ctx.fillRect(323, 88, 152, 16);
    this.ctx.fillStyle = '#cbd5e1';
    this.ctx.fillRect(323, 101, 152, 3);
    this.ctx.fillStyle = '#166534';
    this.ctx.fillRect(323, 88, 152, 13);
    this.ctx.fillStyle = '#15803d';
    this.ctx.fillRect(323, 88, 152, 3);
    this.ctx.fillStyle = '#f8fafc';
    this.ctx.font = 'bold 9px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('EEEP JAIME ALENCAR', 399, 99);

    drawSchoolGlass(382, 112, 24, 24, 2);
    drawSchoolGlass(414, 112, 24, 24, 2);
    drawSchoolGlass(446, 112, 24, 24, 3);

    // Structural columns and the centered metal entrance.
    this.ctx.fillStyle = '#f8fafc';
    this.ctx.fillRect(323, 112, 30, 30);
    this.ctx.fillStyle = '#334155';
    this.ctx.fillRect(326, 114, 24, 26);
    this.ctx.fillStyle = '#164e63';
    this.ctx.fillRect(328, 116, 20, 22);
    this.ctx.fillStyle = '#334155';
    this.ctx.fillRect(337, 116, 2, 22);
    this.ctx.fillRect(328, 126, 20, 2);
    this.ctx.fillStyle = '#f8fafc';
    this.ctx.fillRect(326, 140, 24, 2);

    this.ctx.fillStyle = '#78350f';
    this.ctx.fillRect(317, 102, 8, 38);
    this.ctx.fillRect(350, 102, 8, 38);
    this.ctx.fillRect(407, 102, 8, 38);
    this.ctx.fillRect(469, 102, 8, 38);
    this.ctx.fillStyle = '#f8fafc';
    this.ctx.fillRect(319, 104, 4, 34);
    this.ctx.fillRect(352, 104, 4, 34);
    this.ctx.fillRect(409, 104, 4, 34);
    this.ctx.fillRect(471, 104, 4, 34);
    this.ctx.fillStyle = '#94a3b8';
    this.ctx.fillRect(317, 138, 8, 4);
    this.ctx.fillRect(350, 138, 8, 4);
    this.ctx.fillRect(407, 138, 8, 4);
    this.ctx.fillRect(469, 138, 8, 4);
    this.ctx.fillStyle = '#f8fafc';
    this.ctx.fillRect(350, 106, 42, 40);
    this.ctx.fillStyle = '#1e293b';
    this.ctx.fillRect(354, 110, 34, 36);
    this.ctx.fillStyle = '#94a3b8';
    this.ctx.fillRect(357, 115, 3, 29);
    this.ctx.fillRect(363, 115, 3, 29);
    this.ctx.fillRect(369, 115, 3, 29);
    this.ctx.fillRect(375, 115, 3, 29);
    this.ctx.fillRect(381, 115, 3, 29);
    this.ctx.fillRect(354, 128, 34, 3);
    this.ctx.fillStyle = '#d1d5db';
    this.ctx.fillRect(354, 110, 34, 2);
    this.ctx.fillStyle = '#64748b';
    this.ctx.fillRect(350, 146, 42, 4);

    // Base planters and aligned flag planters.
    this.ctx.fillStyle = '#78350f';
    this.ctx.fillRect(300, 146, 44, 10);
    this.ctx.fillStyle = '#16a34a';
    this.ctx.fillRect(304, 142, 36, 5);
    for (let flowerX = 307; flowerX < 339; flowerX += 7) {
      this.ctx.fillStyle = flowerX % 14 === 5 ? '#f472b6' : '#facc15';
      this.ctx.fillRect(flowerX, 140 + (flowerX % 3), 3, 3);
      this.ctx.fillStyle = '#22c55e';
      this.ctx.fillRect(flowerX + 1, 144, 2, 4);
    }
    this.ctx.fillStyle = '#78350f';
    this.ctx.fillRect(370, 150, 20, 7);
    this.ctx.fillStyle = '#16a34a';
    this.ctx.fillRect(373, 146, 14, 5);
    this.ctx.fillStyle = '#f472b6';
    this.ctx.fillRect(376, 145, 3, 3);
    this.ctx.fillStyle = '#facc15';
    this.ctx.fillRect(382, 146, 3, 3);
    this.ctx.fillStyle = '#78350f';
    this.ctx.fillRect(447, 146, 30, 10);
    this.ctx.fillStyle = '#166534';
    this.ctx.fillRect(451, 140, 22, 7);
    this.ctx.fillStyle = '#22c55e';
    this.ctx.fillRect(456, 137, 12, 8);
    this.ctx.fillRect(452, 142, 8, 5);
    this.ctx.fillRect(463, 142, 9, 5);

    this.ctx.restore();
  }

  drawStreetDecor(): void {
    this.ctx.save();

    const drawFlower = (x: number, y: number, color: string) => {
      this.ctx.fillStyle = '#166534';
      this.ctx.fillRect(x, y + 2, 2, 4);
      this.ctx.fillStyle = color;
      this.ctx.fillRect(x - 1, y, 4, 3);
      this.ctx.fillStyle = '#facc15';
      this.ctx.fillRect(x, y + 1, 2, 1);
    };

    const drawPlanter = (x: number, y: number, width: number) => {
      this.ctx.fillStyle = '#475569';
      this.ctx.fillRect(x, y, width, 16);
      this.ctx.fillStyle = '#78350f';
      this.ctx.fillRect(x + 2, y + 3, width - 4, 10);
      this.ctx.fillStyle = '#166534';
      this.ctx.fillRect(x + 4, y + 3, width - 8, 3);
      for (let flowerX = x + 7; flowerX < x + width - 4; flowerX += 9) {
        drawFlower(flowerX, y + 4 + flowerX % 2, ['#f472b6', '#facc15', '#fb7185'][Math.floor(flowerX / 9) % 3]);
      }
      this.ctx.fillStyle = '#64748b';
      this.ctx.fillRect(x, y + 14, width, 2);
    };

    const drawFlag = (x: number, kind: string) => {
      this.ctx.fillStyle = '#64748b';
      this.ctx.fillRect(x, 104, 2, 48);
      this.ctx.fillStyle = '#cbd5e1';
      this.ctx.fillRect(x, 104, 1, 46);
      this.ctx.fillStyle = '#facc15';
      this.ctx.fillRect(x - 1, 102, 4, 3);
      if (kind === 'br') {
        this.ctx.fillStyle = '#16a34a';
        this.ctx.fillRect(x + 2, 107, 22, 14);
        this.ctx.fillStyle = '#facc15';
        this.ctx.beginPath();
        this.ctx.moveTo(x + 5, 114);
        this.ctx.lineTo(x + 13, 108);
        this.ctx.lineTo(x + 21, 114);
        this.ctx.lineTo(x + 13, 120);
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.fillStyle = '#2563eb';
        this.ctx.beginPath();
        this.ctx.arc(x + 13, 114, 3, 0, Math.PI * 2);
        this.ctx.fill();
      } else {
        this.ctx.fillStyle = '#16a34a';
        this.ctx.fillRect(x + 2, 107, 7, 14);
        this.ctx.fillStyle = '#f8fafc';
        this.ctx.fillRect(x + 9, 107, 7, 14);
        this.ctx.fillStyle = '#dc2626';
        this.ctx.fillRect(x + 16, 107, 8, 14);
        this.ctx.fillRect(x + 11, 112, 3, 4);
      }
    };

    const drawUmbrella = (cx: number, cy: number, colors: string[]) => {
      this.ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      this.ctx.beginPath();
      this.ctx.ellipse(cx, cy + 35, 21, 4, 0, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.fillStyle = '#78350f';
      this.ctx.fillRect(cx - 1, cy + 1, 3, 38);
      for (let panel = 0; panel < colors.length; panel++) {
        const start = Math.PI + (panel * Math.PI) / colors.length;
        const end = Math.PI + ((panel + 1) * Math.PI) / colors.length;
        this.ctx.fillStyle = colors[panel];
        this.ctx.beginPath();
        this.ctx.moveTo(cx, cy);
        this.ctx.arc(cx, cy, 19, start, end);
        this.ctx.closePath();
        this.ctx.fill();
      }
      this.ctx.fillStyle = '#fef3c7';
      this.ctx.fillRect(cx - 2, cy - 1, 4, 3);
    };

    const drawPot = (x: number, y: number, cactus: boolean = false) => {
      this.ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      this.ctx.fillRect(x - 2, y + 14, 17, 3);
      this.ctx.fillStyle = '#b45309';
      this.ctx.fillRect(x, y + 7, 13, 8);
      this.ctx.fillStyle = '#ea580c';
      this.ctx.fillRect(x + 1, y + 7, 11, 2);
      if (cactus) {
        this.ctx.fillStyle = '#15803d';
        this.ctx.fillRect(x + 5, y - 2, 4, 10);
        this.ctx.fillRect(x + 2, y + 1, 3, 3);
        this.ctx.fillRect(x + 9, y + 2, 3, 3);
        this.ctx.fillStyle = '#4ade80';
        this.ctx.fillRect(x + 6, y, 1, 5);
      } else {
        this.ctx.fillStyle = '#22c55e';
        this.ctx.fillRect(x + 5, y + 2, 3, 6);
        this.ctx.fillRect(x + 2, y + 4, 3, 2);
        this.ctx.fillRect(x + 8, y + 3, 3, 2);
      }
    };

    const drawWoodChair = (cx: number, y: number) => {
      this.ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      this.ctx.fillRect(cx - 8, y + 15, 16, 3);
      this.ctx.fillStyle = '#78350f';
      this.ctx.fillRect(cx - 7, y + 2, 14, 11);
      this.ctx.fillStyle = '#b45309';
      this.ctx.fillRect(cx - 5, y + 4, 10, 7);
      this.ctx.fillStyle = '#5b341f';
      this.ctx.fillRect(cx - 7, y + 12, 14, 3);
      this.ctx.fillRect(cx - 6, y + 14, 3, 7);
      this.ctx.fillRect(cx + 3, y + 14, 3, 7);
      this.ctx.fillStyle = '#d97706';
      this.ctx.fillRect(cx - 4, y + 5, 8, 2);
    };

    const drawSeatedClient = (x: number, y: number, skin: string, shirt: string, hair: string, facingLeft: boolean = false) => {
      this.ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      this.ctx.fillRect(x - 8, y + 20, 16, 3);
      this.ctx.fillStyle = '#312e81';
      this.ctx.fillRect(x - 5, y + 12, 4, 8);
      this.ctx.fillRect(x + 2, y + 12, 4, 8);
      this.ctx.fillStyle = '#78350f';
      this.ctx.fillRect(x - 8, y + 18, 16, 3);
      this.ctx.fillStyle = shirt;
      this.ctx.fillRect(x - 7, y + 4, 14, 10);
      this.ctx.fillStyle = skin;
      this.ctx.fillRect(x - 9, y + 7, 3, 6);
      this.ctx.fillRect(x + 6, y + 7, 3, 6);
      this.ctx.fillRect(x - 5, y - 3, 10, 8);
      this.ctx.fillStyle = hair;
      this.ctx.fillRect(x - 6, y - 5, 12, 4);
      this.ctx.fillRect(x - 6, y - 2, 2, 7);
      this.ctx.fillStyle = '#0f172a';
      this.ctx.fillRect(facingLeft ? x - 3 : x + 2, y, 2, 2);
      this.ctx.fillRect(facingLeft ? x + 2 : x - 4, y, 1, 1);
    };

    // Outdoor dining area: exact restaurant patio composition.
    drawUmbrella(160, 115, ['#ef4444', '#facc15', '#3b82f6', '#22c55e', '#ef4444', '#facc15']);
    drawUmbrella(260, 118, ['#ef4444', '#f8fafc', '#ef4444', '#f8fafc', '#ef4444', '#f8fafc']);

    // Cacti aligned just below the entrance sign.
    drawPot(181, 127, true);
    drawPot(226, 127, true);

    // Left dining table and two seated customers.
    this.ctx.fillStyle = '#78350f';
    this.ctx.fillRect(151, 139, 26, 6);
    this.ctx.fillStyle = '#a45a22';
    this.ctx.fillRect(153, 137, 22, 5);
    this.ctx.fillStyle = '#5b341f';
    this.ctx.fillRect(162, 143, 4, 13);
    this.ctx.fillStyle = '#f8fafc';
    this.ctx.fillRect(156, 138, 4, 3);
    this.ctx.fillRect(168, 138, 4, 3);
    this.ctx.fillStyle = '#ef4444';
    this.ctx.fillRect(157, 138, 2, 1);
    this.ctx.fillStyle = '#22c55e';
    this.ctx.fillRect(169, 139, 2, 1);
    drawWoodChair(142, 136);
    drawWoodChair(186, 136);
    drawSeatedClient(142, 138, '#7c4a2d', '#f97316', '#451a03', true);
    drawSeatedClient(186, 138, '#f0c497', '#7c3aed', '#78350f', false);

    // Upper right dining table with one customer and empty chair.
    this.ctx.fillStyle = '#78350f';
    this.ctx.fillRect(248, 130, 25, 6);
    this.ctx.fillStyle = '#a45a22';
    this.ctx.fillRect(250, 128, 21, 5);
    this.ctx.fillStyle = '#5b341f';
    this.ctx.fillRect(258, 134, 4, 10);
    this.ctx.fillStyle = '#f8fafc';
    this.ctx.fillRect(253, 129, 4, 3);
    this.ctx.fillRect(265, 129, 4, 3);
    drawWoodChair(240, 126);
    drawWoodChair(281, 126);
    drawSeatedClient(240, 128, '#f0c497', '#ec4899', '#78350f', true);

    // Lower right dining table with two seated customers.
    this.ctx.fillStyle = '#78350f';
    this.ctx.fillRect(246, 146, 27, 6);
    this.ctx.fillStyle = '#a45a22';
    this.ctx.fillRect(248, 144, 23, 5);
    this.ctx.fillStyle = '#5b341f';
    this.ctx.fillRect(258, 150, 4, 12);
    this.ctx.fillStyle = '#f8fafc';
    this.ctx.fillRect(251, 145, 5, 3);
    this.ctx.fillRect(264, 145, 5, 3);
    this.ctx.fillStyle = '#ef4444';
    this.ctx.fillRect(252, 145, 2, 1);
    this.ctx.fillStyle = '#22c55e';
    this.ctx.fillRect(266, 146, 2, 1);
    drawWoodChair(238, 142);
    drawWoodChair(282, 142);
    drawSeatedClient(238, 144, '#7c4a2d', '#22c55e', '#09090b', true);
    drawSeatedClient(282, 144, '#f0c497', '#2563eb', '#78350f', false);

    // Closed wooden fence, with a single 52 px opening in the center of the front.
    this.ctx.fillStyle = '#5b341f';
    this.ctx.fillRect(132, 128, 3, 50);
    this.ctx.fillRect(289, 128, 3, 50);
    this.ctx.fillRect(132, 174, 58, 4);
    this.ctx.fillRect(240, 174, 52, 4);
    this.ctx.fillRect(132, 165, 58, 3);
    this.ctx.fillRect(240, 165, 52, 3);
    for (let postX = 136; postX <= 188; postX += 8) {
      this.ctx.fillRect(postX, 162, 3, 16);
      this.ctx.fillStyle = '#b45309';
      this.ctx.fillRect(postX, 163, 2, 3);
      this.ctx.fillStyle = '#5b341f';
    }
    for (let postX = 244; postX <= 288; postX += 8) {
      this.ctx.fillRect(postX, 162, 3, 16);
      this.ctx.fillStyle = '#b45309';
      this.ctx.fillRect(postX, 163, 2, 3);
      this.ctx.fillStyle = '#5b341f';
    }
    for (let sideY = 132; sideY <= 168; sideY += 9) {
      this.ctx.fillRect(132, sideY, 8, 3);
      this.ctx.fillRect(284, sideY, 8, 3);
    }
    drawPot(181, 152, false);
    drawPot(226, 152, false);

    // Flower beds, flag poles and facade planters for the school.
    drawPlanter(390, 148, 85);
    drawFlag(395, 'br');
    drawFlag(446, 'ce');

    // Asphalt cracks and storm drains.
    const drawCrack = (x: number, y: number, size: number) => {
      this.ctx.fillStyle = '#18212d';
      this.ctx.fillRect(x, y, size, 1);
      this.ctx.fillRect(x + size - 2, y - 3, 1, 4);
      this.ctx.fillRect(x + Math.floor(size / 2), y + 1, 1, 4);
      this.ctx.fillRect(x - 4, y - 3, 4, 1);
      this.ctx.fillStyle = '#556170';
      this.ctx.fillRect(x + 1, y - 1, Math.max(2, size - 3), 1);
    };
    const drawDrain = (x: number, y: number) => {
      this.ctx.fillStyle = '#111827';
      this.ctx.fillRect(x, y, 23, 10);
      this.ctx.fillStyle = '#64748b';
      this.ctx.fillRect(x + 2, y + 2, 19, 6);
      this.ctx.fillStyle = '#1e293b';
      for (let slotX = x + 4; slotX < x + 20; slotX += 4) {
        this.ctx.fillRect(slotX, y + 3, 2, 4);
      }
      this.ctx.fillStyle = '#94a3b8';
      this.ctx.fillRect(x + 2, y + 1, 19, 1);
    };
    drawCrack(119, 207, 10);
    drawCrack(330, 207, 9);
    drawCrack(14, 241, 11);
    drawCrack(312, 239, 8);
    drawCrack(197, 278, 9);
    drawCrack(456, 282, 7);
    drawDrain(420, 194);
    drawDrain(70, 246);

    this.ctx.restore();
  }

  drawSchoolInteriorProps(theme: string): void {
    this.ctx.save();
    if (theme === 'courtyard') {
      // Pilares brancos com detalhe verde EEEP e faixa horizontal vermelha com extintor
      const pillars = [1, 5, 9, 13];
      pillars.forEach(c => {
        const px = c * TILE + 8;
        this.ctx.fillStyle = '#F5F7FA';
        this.ctx.fillRect(px, 4, 16, 26);
        this.ctx.fillStyle = '#C82333';
        this.ctx.fillRect(px, 16, 16, 4);
      });
      // Extintor de incêndio na coluna 11
      this.ctx.fillStyle = '#dc2626';
      this.ctx.fillRect(11 * TILE + 12, 10, 8, 14);
      this.ctx.fillStyle = '#0f172a';
      this.ctx.fillRect(11 * TILE + 14, 7, 4, 3);
    } else if (theme === 'corridor') {
      // Escadaria central vermelha/cinza subindo para o 2º andar (colunas 6..8, linha 0)
      for (let step = 0; step < 5; step++) {
        this.ctx.fillStyle = step % 2 === 0 ? '#cbd5e1' : '#94a3b8';
        this.ctx.fillRect(6 * TILE + 2, 2 + step * 6, 3 * TILE - 4, 5);
      }
      // Corrimãos tubulares vermelhos na escada
      this.ctx.fillStyle = '#C82333';
      this.ctx.fillRect(6 * TILE, 0, 3, TILE);
      this.ctx.fillRect(9 * TILE - 3, 0, 3, TILE);
      this.ctx.fillRect(7 * TILE + 14, 0, 3, TILE);
    } else if (theme === 'corridor2f') {
      // Guarda-corpos tubulares vermelhos da passarela do 2º andar (linhas 6..8)
      this.ctx.fillStyle = '#C82333';
      this.ctx.fillRect(1 * TILE, 6 * TILE + 6, 4 * TILE, 4);
      this.ctx.fillRect(10 * TILE, 6 * TILE + 6, 4 * TILE, 4);
      // Vão aberto mostrando o pátio central lá embaixo
      this.ctx.fillStyle = '#cbd5e1';
      this.ctx.fillRect(1 * TILE, 7 * TILE, 4 * TILE, 2 * TILE);
      this.ctx.fillRect(10 * TILE, 7 * TILE, 4 * TILE, 2 * TILE);
      this.ctx.fillStyle = '#1E7E34';
      this.ctx.beginPath();
      this.ctx.arc(3 * TILE, 8 * TILE, 12, 0, Math.PI * 2);
      this.ctx.arc(12 * TILE, 8 * TILE, 12, 0, Math.PI * 2);
      this.ctx.fill();
    } else if (theme === 'cafeteria') {
      // Estrutura metálica verde-escura no teto + cobogós brancos ao fundo
      this.ctx.fillStyle = '#1E7E34';
      this.ctx.fillRect(TILE, 2, 13 * TILE, 6);
      for (let bx = 2 * TILE; bx < 13 * TILE; bx += 2 * TILE) {
        this.ctx.fillRect(bx, 2, 4, 24);
      }
      // Cobogós vazados (paredes ventiladas) na direita
      this.ctx.fillStyle = '#F5F7FA';
      this.ctx.fillRect(13 * TILE + 6, 6, 20, 22);
      this.ctx.fillStyle = '#38bdf8';
      for (let cy = 8; cy < 26; cy += 5) {
        this.ctx.fillRect(13 * TILE + 9, cy, 5, 3);
        this.ctx.fillRect(13 * TILE + 17, cy, 5, 3);
      }
    }
    this.ctx.restore();
  }

  drawTile(c: number, r: number, tile: number, theme: string, animTick: number): void {
    const x = c * TILE;
    const y = r * TILE;

    if (theme === 'house') {
      if (c >= 9) {
        this.ctx.fillStyle = (c + r) % 2 === 0 ? '#e0f2fe' : '#bae6fd';
      } else {
        this.ctx.fillStyle = (c + r) % 2 === 0 ? '#d97706' : '#b45309';
      }
      this.ctx.fillRect(x, y, TILE, TILE);
    } else if (theme === 'street') {
      if (tile === 9) {
        this.ctx.fillStyle = '#334155';
        this.ctx.fillRect(x, y, TILE, TILE);
        this.ctx.fillStyle = '#172f50';
        this.ctx.fillRect(x, y + 27, TILE, 5);
        if (r === 6) {
          this.ctx.fillStyle = '#facc15';
          this.ctx.fillRect(x + 5, y + 16, 22, 3);
        }
      } else {
        this.ctx.fillStyle = (c + r) % 2 === 0 ? '#cbd5e1' : '#94a3b8';
        this.ctx.fillRect(x, y, TILE, TILE);
      }
    } else if (theme === 'restaurant') {
      this.ctx.fillStyle = (c + r) % 2 === 0 ? '#fef3c7' : '#fed7aa';
      this.ctx.fillRect(x, y, TILE, TILE);
    } else if (theme === 'courtyard') {
      // Piso intertravado cinza claro da EEEP (do JSON)
      this.ctx.fillStyle = (c + r) % 2 === 0 ? '#e2e8f0' : '#cbd5e1';
      this.ctx.fillRect(x, y, TILE, TILE);
      this.ctx.strokeStyle = 'rgba(100, 116, 139, 0.25)';
      this.ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
    } else if (theme === 'corridor' || theme === 'corridor2f') {
      // Piso cerâmico claro dos corredores da EEEP
      this.ctx.fillStyle = (c + r) % 2 === 0 ? '#F5F7FA' : '#e2e8f0';
      this.ctx.fillRect(x, y, TILE, TILE);
    } else if (theme === 'cafeteria') {
      // Piso de cimento queimado / cerâmica cinza em placas grandes
      this.ctx.fillStyle = (c + r) % 2 === 0 ? '#cbd5e1' : '#b8c2cc';
      this.ctx.fillRect(x, y, TILE, TILE);
      this.ctx.strokeStyle = '#94a3b8';
      this.ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
    } else if (theme === 'library') {
      this.ctx.fillStyle = (c + r) % 2 === 0 ? '#f3e8ff' : '#e9d5ff';
      this.ctx.fillRect(x, y, TILE, TILE);
    } else if (theme === 'dev') {
      this.ctx.fillStyle = (c + r) % 2 === 0 ? '#dbeafe' : '#cfe2ff';
      this.ctx.fillRect(x, y, TILE, TILE);
    } else if (theme === 'manut') {
      this.ctx.fillStyle = (c + r) % 2 === 0 ? '#ffedd5' : '#fed7aa';
      this.ctx.fillRect(x, y, TILE, TILE);
    } else if (theme === 'adm') {
      this.ctx.fillStyle = (c + r) % 2 === 0 ? '#fef9c3' : '#fef08a';
      this.ctx.fillRect(x, y, TILE, TILE);
    } else {
      this.ctx.fillStyle = (c + r) % 2 === 0 ? '#ede9fe' : '#ddd6fe';
      this.ctx.fillRect(x, y, TILE, TILE);
    }

    if (tile === 10) {
      this.ctx.fillStyle = '#0284c7';
      this.ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
      this.ctx.fillStyle = '#7dd3fc';
      const drop = (animTick % 16);
      this.ctx.fillRect(x + 8, y + 6 + (drop % 14), 2, 5);
      this.ctx.fillRect(x + 16, y + 10 + ((drop + 6) % 14), 2, 5);
      this.ctx.fillRect(x + 22, y + 6 + ((drop + 11) % 14), 2, 5);
    } else if (tile === 11) {
      if (theme === 'courtyard') {
        // Bancos quadrados de alvenaria branca com assento de madeira escura
        this.ctx.fillStyle = '#F5F7FA';
        this.ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
        this.ctx.fillStyle = '#78350f';
        this.ctx.fillRect(x + 5, y + 5, TILE - 10, TILE - 10);
      } else if (theme === 'cafeteria') {
        // Mesas retangulares claras com cadeiras verde-água (turquesa)
        this.ctx.fillStyle = '#f8fafc';
        this.ctx.fillRect(x + 2, y + 6, TILE - 4, TILE - 12);
        this.ctx.fillStyle = '#14b8a6';
        this.ctx.fillRect(x + 6, y + 1, 8, 4);
        this.ctx.fillRect(x + 18, y + 1, 8, 4);
        this.ctx.fillRect(x + 6, y + TILE - 5, 8, 4);
        this.ctx.fillRect(x + 18, y + TILE - 5, 8, 4);
      } else {
        // Mesas de estudo da biblioteca
        this.ctx.fillStyle = '#92400e';
        this.ctx.fillRect(x + 2, y + 4, TILE - 4, TILE - 8);
      }
    } else if (tile === 2) {
      this.ctx.fillStyle = '#4ade80';
      this.ctx.fillRect(x, y, TILE, TILE);
      this.ctx.fillStyle = '#16a34a';
      this.ctx.fillRect(x + 4, y + 8, 4, 6);
      this.ctx.fillRect(x + 18, y + 18, 4, 6);
      this.ctx.fillRect(x + 12, y + 4, 3, 5);
    } else if (tile === 1) {
      if (['courtyard', 'corridor', 'corridor2f', 'cafeteria', 'library'].includes(theme)) {
        // Paredes brancas da EEEP com faixa vermelha característica
        this.ctx.fillStyle = '#F5F7FA';
        this.ctx.fillRect(x, y, TILE, TILE);
        this.ctx.fillStyle = '#cbd5e1';
        this.ctx.fillRect(x, y + TILE - 5, TILE, 5);
        this.ctx.fillStyle = '#C82333';
        this.ctx.fillRect(x, y + 14, TILE, 4);
      } else {
        this.ctx.fillStyle = '#334155';
        this.ctx.fillRect(x, y, TILE, TILE);
        this.ctx.fillStyle = '#1e293b';
        this.ctx.fillRect(x, y + TILE - 6, TILE, 6);
        this.ctx.fillStyle = '#475569';
        this.ctx.fillRect(x + 2, y + 2, TILE - 4, 4);
      }
    } else if (tile === 3) {
      this.ctx.fillStyle = '#475569';
      this.ctx.fillRect(x + 2, y + 4, TILE - 4, TILE - 6);
      if (theme === 'restaurant') {
        this.ctx.fillStyle = '#ea580c';
        this.ctx.fillRect(x + 4, y + 6, TILE - 8, TILE - 10);
      } else if (theme === 'corridor' || theme === 'corridor2f') {
        // Lockers (armários cinzas) nos corredores
        this.ctx.fillStyle = '#8C929A';
        this.ctx.fillRect(x + 3, y + 3, TILE - 6, TILE - 5);
        this.ctx.fillStyle = '#334155';
        this.ctx.fillRect(x + 15, y + 4, 2, TILE - 7);
        this.ctx.fillRect(x + 7, y + 8, 5, 2);
        this.ctx.fillRect(x + 20, y + 8, 5, 2);
      } else if (theme === 'cafeteria') {
        // Balcão térmico de merenda
        this.ctx.fillStyle = '#e2e8f0';
        this.ctx.fillRect(x + 2, y + 4, TILE - 4, TILE - 6);
        this.ctx.fillStyle = '#f97316';
        this.ctx.fillRect(x + 6, y + 8, TILE - 12, 10);
      } else if (theme === 'library') {
        // Estantes de livros coloridos
        this.ctx.fillStyle = '#78350f';
        this.ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
        this.ctx.fillStyle = '#ef4444';
        this.ctx.fillRect(x + 5, y + 6, 4, 8);
        this.ctx.fillStyle = '#3b82f6';
        this.ctx.fillRect(x + 11, y + 6, 4, 8);
        this.ctx.fillStyle = '#22c55e';
        this.ctx.fillRect(x + 17, y + 6, 4, 8);
        this.ctx.fillStyle = '#facc15';
        this.ctx.fillRect(x + 23, y + 6, 4, 8);
      } else if (theme === 'dev') {
        this.ctx.fillStyle = '#0ea5e9';
        this.ctx.fillRect(x + 6, y + 7, TILE - 12, 11);
      } else if (theme === 'manut') {
        this.ctx.fillStyle = '#f97316';
        this.ctx.fillRect(x + 5, y + 8, TILE - 10, 10);
      } else if (theme === 'adm') {
        this.ctx.fillStyle = '#ca8a04';
        this.ctx.fillRect(x + 4, y + 6, TILE - 8, TILE - 12);
      } else {
        this.ctx.fillStyle = '#1e1b4b';
        this.ctx.fillRect(x + 4, y + 4, TILE - 8, TILE - 8);
        this.ctx.fillStyle = (animTick + c) % 30 < 15 ? '#4ade80' : '#a855f7';
        this.ctx.fillRect(x + 8, y + 10, 4, 4);
        this.ctx.fillRect(x + 18, y + 10, 4, 4);
      }
    } else if (tile === 4) {
      this.ctx.fillStyle = '#78350f';
      this.ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 2);
      this.ctx.fillStyle = '#92400e';
      this.ctx.fillRect(x + 6, y + 6, TILE - 12, TILE - 8);
      this.ctx.fillStyle = '#fbbf24';
      this.ctx.beginPath();
      this.ctx.arc(x + TILE - 8, y + TILE / 2, 3, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.fillStyle = 'rgba(255,255,255,0.25)';
      this.ctx.fillRect(x + 6, y + 6, TILE - 12, 3);
    } else if (tile === 6) {
      if (['courtyard', 'corridor', 'corridor2f'].includes(theme)) {
        // Faixa lateral de piso vermelho sob as marquises (do JSON)
        this.ctx.fillStyle = '#C82333';
        this.ctx.fillRect(x, y, TILE, TILE);
        this.ctx.strokeStyle = 'rgba(255,255,255,0.18)';
        this.ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
      } else {
        this.ctx.fillStyle = '#22c55e';
        this.ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
        this.ctx.fillStyle = '#16a34a';
        this.ctx.fillRect(x + 6, y + 6, TILE - 12, TILE - 12);
        this.ctx.fillStyle = '#4ade80';
        this.ctx.fillRect(x + 10, y + 10, TILE - 20, 2);
      }
    } else if (tile === 8) {
      this.ctx.fillStyle = '#78350f';
      this.ctx.fillRect(x + 10, y + 18, 12, 14);
      this.ctx.fillStyle = '#5b341f';
      this.ctx.fillRect(x + 12, y + 20, 3, 10);
      this.ctx.fillStyle = '#14532d';
      this.ctx.beginPath();
      this.ctx.arc(x + TILE / 2, y + 12, 15, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.fillStyle = '#15803d';
      this.ctx.beginPath();
      this.ctx.arc(x + TILE / 2, y + 10, 12, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.fillStyle = '#22c55e';
      this.ctx.beginPath();
      this.ctx.arc(x + TILE / 2 - 4, y + 8, 8, 0, Math.PI * 2);
      this.ctx.arc(x + TILE / 2 + 5, y + 12, 7, 0, Math.PI * 2);
      this.ctx.fill();
      if (theme === 'street') {
        this.ctx.fillStyle = '#4ade80';
        this.ctx.fillRect(x + 8, y + 9, 3, 2);
        this.ctx.fillRect(x + 21, y + 6, 3, 2);
        this.ctx.fillStyle = '#f472b6';
        this.ctx.fillRect(x + 5, y + 29, 2, 2);
        this.ctx.fillRect(x + 25, y + 30, 2, 2);
        this.ctx.fillStyle = '#facc15';
        this.ctx.fillRect(x + 7, y + 31, 2, 1);
        this.ctx.fillRect(x + 23, y + 28, 2, 1);
      }
    }
  }

  drawRoomDecorations(theme: string, animTick: number): void {
    const x = 5 * TILE;
    const y = 2;

    this.ctx.save();

    if (theme === 'dev') {
      this.ctx.fillStyle = '#0f172a';
      this.ctx.fillRect(x + 2, y + 2, 156, 26);
      this.ctx.fillStyle = '#2563eb';
      this.ctx.fillRect(x + 4, y + 4, 152, 3);
      this.ctx.fillStyle = '#111827';
      this.ctx.fillRect(x + 5, y + 8, 150, 15);
      this.ctx.font = 'bold 8px monospace';
      this.ctx.fillStyle = '#38bdf8';
      this.ctx.fillText('</>', x + 10, y + 19);
      this.ctx.fillStyle = '#4ade80';
      this.ctx.fillRect(x + 42, y + 10, 42, 2);
      this.ctx.fillStyle = '#facc15';
      this.ctx.fillRect(x + 42, y + 14, 58, 2);
      this.ctx.fillStyle = '#c084fc';
      this.ctx.fillRect(x + 42, y + 18, 33, 2);
      this.ctx.fillStyle = '#64748b';
      this.ctx.fillRect(x + 107, y + 10, 40, 2);
      this.ctx.fillRect(x + 107, y + 14, 29, 2);
      this.ctx.fillRect(x + 107, y + 18, 45, 2);
    } else if (theme === 'manut') {
      this.ctx.fillStyle = '#292524';
      this.ctx.fillRect(x + 2, y + 2, 156, 26);
      this.ctx.fillStyle = '#78716c';
      this.ctx.fillRect(x + 5, y + 5, 150, 20);
      this.ctx.fillStyle = '#f97316';
      this.ctx.fillRect(x + 7, y + 7, 146, 3);
      this.ctx.fillStyle = '#1c1917';
      this.ctx.fillRect(x + 10, y + 12, 136, 10);
      this.ctx.fillStyle = '#d6d3d1';
      this.ctx.fillRect(x + 21, y + 12, 4, 8);
      this.ctx.fillRect(x + 18, y + 12, 10, 3);
      this.ctx.fillRect(x + 48, y + 13, 3, 7);
      this.ctx.fillStyle = '#ef4444';
      this.ctx.fillRect(x + 45, y + 11, 9, 4);
      this.ctx.fillStyle = '#60a5fa';
      this.ctx.fillRect(x + 76, y + 12, 18, 8);
      this.ctx.fillStyle = '#94a3b8';
      this.ctx.fillRect(x + 80, y + 14, 10, 2);
      this.ctx.fillStyle = '#fbbf24';
      this.ctx.fillRect(x + 119, y + 13, 18, 7);
      this.ctx.fillStyle = '#78350f';
      this.ctx.fillRect(x + 122, y + 15, 12, 3);
    } else if (theme === 'adm') {
      this.ctx.fillStyle = '#713f12';
      this.ctx.fillRect(x + 2, y + 2, 156, 26);
      this.ctx.fillStyle = '#fef3c7';
      this.ctx.fillRect(x + 5, y + 5, 150, 20);
      this.ctx.font = 'bold 7px monospace';
      this.ctx.fillStyle = '#78350f';
      this.ctx.fillText('QUADRO KANBAN', x + 9, y + 12);
      const cardColors = ['#60a5fa', '#facc15', '#4ade80'];
      cardColors.forEach((color, index) => {
        const cardX = x + 9 + index * 47;
        this.ctx.fillStyle = color;
        this.ctx.fillRect(cardX, y + 15, 40, 8);
        this.ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
        this.ctx.fillRect(cardX + 4, y + 17, 24, 1);
        this.ctx.fillRect(cardX + 4, y + 20, 31, 1);
      });
    } else if (theme === 'redes') {
      this.ctx.fillStyle = '#1e1b4b';
      this.ctx.fillRect(x + 2, y + 2, 156, 26);
      this.ctx.fillStyle = '#312e81';
      this.ctx.fillRect(x + 5, y + 5, 150, 20);
      for (let rack = 0; rack < 3; rack++) {
        const rackX = x + 10 + rack * 49;
        this.ctx.fillStyle = '#0f172a';
        this.ctx.fillRect(rackX, y + 7, 42, 16);
        this.ctx.fillStyle = '#475569';
        this.ctx.fillRect(rackX + 3, y + 9, 36, 3);
        this.ctx.fillRect(rackX + 3, y + 14, 36, 3);
        this.ctx.fillRect(rackX + 3, y + 19, 36, 2);
        this.ctx.fillStyle = (animTick + rack * 8) % 24 < 12 ? '#4ade80' : '#22d3ee';
        this.ctx.fillRect(rackX + 6, y + 10, 2, 1);
        this.ctx.fillStyle = '#facc15';
        this.ctx.fillRect(rackX + 6, y + 15, 2, 1);
        this.ctx.fillStyle = '#38bdf8';
        this.ctx.fillRect(rackX + 6, y + 19, 2, 1);
      }
    }

    this.ctx.restore();
  }

  drawPixelSofa(x: number, y: number): void {
    this.ctx.save();
    this.ctx.translate(x, y);

    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    this.ctx.fillRect(4, 28, 56, 4);
    this.ctx.fillRect(8, 31, 48, 2);

    this.ctx.fillStyle = '#3b1d11';
    this.ctx.fillRect(4, 27, 4, 3);
    this.ctx.fillRect(30, 27, 4, 3);
    this.ctx.fillRect(56, 27, 4, 3);

    this.ctx.fillStyle = '#2b0b12';
    this.ctx.fillRect(2, 4, 60, 24);

    this.ctx.fillStyle = '#7f1d1d';
    this.ctx.fillRect(4, 5, 56, 12);

    this.ctx.fillStyle = '#b91c1c';
    this.ctx.fillRect(5, 6, 26, 10);
    this.ctx.fillStyle = '#ef4444';
    this.ctx.fillRect(6, 6, 24, 2);
    this.ctx.fillStyle = '#fca5a5';
    this.ctx.fillRect(8, 6, 10, 1);
    this.ctx.fillStyle = '#450a0a';
    this.ctx.fillRect(11, 10, 3, 3);
    this.ctx.fillRect(21, 10, 3, 3);
    this.ctx.fillStyle = '#fee2e2';
    this.ctx.fillRect(12, 10, 1, 1);
    this.ctx.fillRect(22, 10, 1, 1);

    this.ctx.fillStyle = '#b91c1c';
    this.ctx.fillRect(33, 6, 26, 10);
    this.ctx.fillStyle = '#ef4444';
    this.ctx.fillRect(34, 6, 24, 2);
    this.ctx.fillStyle = '#fca5a5';
    this.ctx.fillRect(36, 6, 10, 1);
    this.ctx.fillStyle = '#450a0a';
    this.ctx.fillRect(39, 10, 3, 3);
    this.ctx.fillRect(49, 10, 3, 3);
    this.ctx.fillStyle = '#fee2e2';
    this.ctx.fillRect(40, 10, 1, 1);
    this.ctx.fillRect(50, 10, 1, 1);

    this.ctx.fillStyle = '#2b0b12';
    this.ctx.fillRect(31, 5, 2, 12);

    this.ctx.fillStyle = '#450a0a';
    this.ctx.fillRect(4, 16, 56, 2);

    this.ctx.fillStyle = '#dc2626';
    this.ctx.fillRect(5, 18, 26, 9);
    this.ctx.fillStyle = '#f87171';
    this.ctx.fillRect(7, 18, 22, 1);
    this.ctx.fillStyle = '#991b1b';
    this.ctx.fillRect(5, 25, 26, 2);

    this.ctx.fillStyle = '#dc2626';
    this.ctx.fillRect(33, 18, 26, 9);
    this.ctx.fillStyle = '#f87171';
    this.ctx.fillRect(35, 18, 22, 1);
    this.ctx.fillStyle = '#991b1b';
    this.ctx.fillRect(33, 25, 26, 2);

    this.ctx.fillStyle = '#2b0b12';
    this.ctx.fillRect(31, 16, 2, 11);

    this.ctx.fillStyle = '#2b0b12';
    this.ctx.fillRect(1, 8, 5, 19);
    this.ctx.fillStyle = '#991b1b';
    this.ctx.fillRect(2, 9, 3, 17);
    this.ctx.fillStyle = '#ef4444';
    this.ctx.fillRect(2, 9, 3, 2);
    this.ctx.fillStyle = '#fca5a5';
    this.ctx.fillRect(3, 9, 1, 1);

    this.ctx.fillStyle = '#2b0b12';
    this.ctx.fillRect(58, 8, 5, 19);
    this.ctx.fillStyle = '#991b1b';
    this.ctx.fillRect(59, 9, 3, 17);

    this.ctx.fillStyle = '#fef9c3';
    this.ctx.fillRect(58, 10, 4, 11);
    this.ctx.fillStyle = '#991b1b';
    this.ctx.fillRect(58, 13, 4, 1);
    this.ctx.fillRect(58, 17, 4, 1);
    this.ctx.fillStyle = '#fef08a';
    this.ctx.fillRect(59, 21, 2, 2);

    this.ctx.restore();
  }

  renderGame(input: MapRenderInput): void {
    const { mapId, map, player, cast, progress, contractSigned, hasBurrito, animTick, countBadges } = input;
    this.ctx.clearRect(0, 0, this.ctx.canvas.width, this.ctx.canvas.height);

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        this.drawTile(c, r, map.grid[r][c], map.theme, animTick);
      }
    }

    if (map.theme === 'house') {
      this.drawHouseDecorations();
    } else if (map.theme === 'street') {
      this.drawStreetFacade();
      this.drawStreetDecor();
    } else if (['courtyard', 'corridor', 'corridor2f', 'cafeteria'].includes(map.theme)) {
      this.drawSchoolInteriorProps(map.theme);
    } else if (['dev', 'manut', 'adm', 'redes'].includes(map.theme)) {
      this.drawRoomDecorations(map.theme, animTick);
    }

    const renderList: Array<{ y: number; draw: () => void }> = [];

    map.entities.forEach(ent => {
      if (ent.type === 'sign' || ent.type === 'poster' || ent.type === 'shower') return;
      if (ent.type === 'doom_pc') {
        renderList.push({
          y: ent.y * TILE + 26,
          draw: () => {
            // Tela verde/vermelha piscando no monitor do PC
            this.ctx.fillStyle = animTick % 20 < 10 ? '#dc2626' : '#f97316';
            this.ctx.fillRect(ent.x * TILE + 7, ent.y * TILE + 8, TILE - 14, 9);
            this.drawFloatingTag(ent.x * TILE + 16, ent.y * TILE - 4, '🖥️ DOOM.EXE', '#991b1b', '#fde047');
          }
        });
        return;
      }
      if (ent.type === 'sofa') {
        renderList.push({
          y: ent.y * TILE + 28,
          draw: () => this.drawPixelSofa(ent.x * TILE, ent.y * TILE)
        });
      }
    });

    getCharactersForMap(mapId).forEach(character => {
      const ex = character.x * TILE;
      const ey = character.y * TILE;
      const interaction = character.interaction;
      if (interaction?.type === 'boss') {
        renderList.push({
          y: ey + 24,
          draw: () => {
            drawPixelChar(this.ctx, ex - 10, ey, 28, character.spriteKey, 'down', 0);
            drawPixelChar(this.ctx, ex + 12, ey, 28, character.spriteKey2 ?? 'npc', 'down', 0);
            const prog = getCourseAreaProgress(progress, interaction.area);
            if (!prog) return;
            const tag = prog.boss ? '★ VENCIDOS' : (prog.m1 && prog.m2) ? '⚔️ DESAFIAR!' : '🔒 FAÇA 2 MISSÕES';
            this.drawFloatingTag(ex + 16, ey - 6, tag, prog.boss ? '#16a34a' : (prog.m1 && prog.m2) ? '#dc2626' : '#475569');
          }
        });
        return;
      }

      const spriteKey = interaction?.type === 'contract' ? cast.guideKey : character.spriteKey;
      renderList.push({
        y: ey + 24,
        draw: () => {
          drawPixelChar(this.ctx, ex + 2, ey + 2, 28, spriteKey, 'down', 0);
          if (interaction?.type === 'contract') {
            const allDone = countBadges() === 4 && !contractSigned;
            this.drawFloatingTag(ex + 16, ey - 4, allDone ? '★ CONTRATO!' : cast.guideUpper, allDone ? '#ca8a04' : '#2563eb');
          } else if (interaction?.type === 'minigame') {
            const areaProgress = getCourseAreaProgress(progress, interaction.area);
            const done = interaction.missionNumber === 1
              ? areaProgress?.m1 ?? false
              : areaProgress?.m2 ?? false;
            this.drawFloatingTag(
              ex + 16,
              ey - 4,
              done ? `✓ M${interaction.missionNumber}` : `! MISSÃO ${interaction.missionNumber}`,
              done ? '#15803d' : '#2563eb'
            );
          } else if (interaction?.type === 'burrito') {
            this.drawFloatingTag(ex + 16, ey - 4, hasBurrito ? '🌯 DAVID' : '🌯 BURRITO GRÁTIS!', '#ea580c');
          } else if (interaction?.type === 'healing') {
            this.drawFloatingTag(ex + 16, ey - 4, '🍲 MERENDA', '#16a34a');
          }
        }
      });
    });

    // Jogador dinâmico (Lucas ou Helena)
    renderList.push({
      y: player.y + player.h,
      draw: () => drawPixelChar(this.ctx, player.x - 3, player.y - 4, 28, cast.heroKey, player.dir, player.frame)
    });

    renderList.sort((a, b) => a.y - b.y);
    renderList.forEach(item => item.draw());

    if (map.labels) {
      map.labels.forEach(lbl => {
        this.drawFloatingTag(lbl.x * TILE + 16, lbl.y * TILE, lbl.text, lbl.bg || '#0f172a', lbl.color);
      });
    }
  }

  drawFloatingTag(cx: number, cy: number, text: string, bg = '#0f172a', color = '#fff'): void {
    this.ctx.save();
    this.ctx.font = 'bold 8px monospace';
    const w = this.ctx.measureText(text).width + 8;
    this.ctx.fillStyle = bg;
    this.ctx.fillRect(cx - w / 2, cy - 8, w, 12);
    this.ctx.strokeStyle = '#fff';
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(cx - w / 2, cy - 8, w, 12);
    this.ctx.fillStyle = color;
    this.ctx.textAlign = 'center';
    this.ctx.fillText(text, cx, cy + 1);
    this.ctx.restore();
  }

}
