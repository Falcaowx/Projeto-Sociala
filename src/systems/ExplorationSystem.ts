import {
  getDialogueById,
  getDoomPcDialogue,
  getSchoolIntroDialogue,
  getShowerPromptDialogue,
  getShowerTakenDialogue,
  getSofaDialogue
} from '../data/dialogues';
import { getBossData } from '../data/bosses';
import { getCharactersForMap, type CharacterDefinition } from '../data/characters';
import type {
  CastInfo,
  CourseAreaKey,
  DialogueLine,
  Direction,
  GameState,
  KeysState
} from '../types/game';
import type { DialogueOptions } from './DialogueSystem';

interface ExplorationEntity {
  id: string;
  type: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  area?: string;
  mNum?: number;
  title?: string;
  text?: string;
  name?: string;
  char?: string;
  requiresShower?: boolean;
  character?: CharacterDefinition;
}

interface ExplorationMap {
  theme: string;
  grid: number[][];
  portals: ExplorationPortal[];
  entities: ExplorationEntity[];
}

interface ExplorationPortal {
  x: number;
  y: number;
  to: string;
  tx: number;
  ty: number;
  dir: string;
  requiresShower?: boolean;
}

interface ExplorationSound {
  door: () => void;
  error: () => void;
  shower: () => void;
  select: () => void;
  success: () => void;
  heal: () => void;
}

interface ExplorationDependencies {
  state: GameState;
  maps: Record<string, ExplorationMap>;
  keys: KeysState;
  getCast: () => CastInfo;
  sound: ExplorationSound;
  startDialogue: (
    lines: DialogueLine[],
    onComplete?: (() => void) | null,
    options?: DialogueOptions
  ) => void;
  nextDialogueLine: () => void;
  getBattleQteResolve: () => (() => void) | null;
  talkToGuide: () => void;
  startMinigame: (
    area: CourseAreaKey,
    missionNumber: 1 | 2,
    dialogueId: 'mission-intro'
  ) => void;
  startBattle: (area: CourseAreaKey) => void;
  startDoom: () => void;
  updateHUD: () => void;
  syncCharacterUI: () => void;
  save: () => boolean;
}

const TILE = 32;
const COLS = 15;
const ROWS = 10;

export class ExplorationSystem {
  private transitioning = false;
  private showerPromptCooldown = 0;
  private readonly timeouts = new Set<number>();

  constructor(private readonly dependencies: ExplorationDependencies) {}

  public destroy(): void {
    this.timeouts.forEach(timeout => window.clearTimeout(timeout));
    this.timeouts.clear();
    this.transitioning = false;
  }

  public isSolidAt(px: number, py: number): boolean {
    const { state, maps } = this.dependencies;
    const map = maps[state.currentMap];
    if (!map) return true;
    const points = [
      { x: px + 2, y: py + 6 },
      { x: px + state.player.w - 2, y: py + 6 },
      { x: px + 2, y: py + state.player.h },
      { x: px + state.player.w - 2, y: py + state.player.h }
    ];
    const entities = this.getEntities(state.currentMap, map);

    for (const point of points) {
      const column = Math.floor(point.x / TILE);
      const row = Math.floor(point.y / TILE);
      if (column < 0 || column >= COLS || row < 0 || row >= ROWS) return true;
      const tile = map.grid[row][column];
      if (tile === 1 || tile === 3 || tile === 5 || tile === 7 || tile === 8 || tile === 10 || tile === 11) return true;

      if (map.theme === 'street') {
        const restaurantFence = [
          { x: 132, y: 128, w: 3, h: 50 },
          { x: 289, y: 128, w: 3, h: 50 },
          { x: 132, y: 174, w: 58, h: 4 },
          { x: 240, y: 174, w: 52, h: 4 }
        ];
        for (const box of restaurantFence) {
          if (point.x >= box.x && point.x <= box.x + box.w && point.y >= box.y && point.y <= box.y + box.h) {
            return true;
          }
        }
      }

      for (const entity of entities) {
        if (entity.type === 'sign' || entity.type === 'poster' || entity.type === 'shower' || entity.type === 'doom_pc') continue;
        if (entity.type === 'sofa') {
          const sx = entity.x * TILE;
          const sy = entity.y * TILE;
          const sw = (entity.w || 2) * TILE;
          const sh = (entity.h || 1) * TILE;
          if (point.x >= sx && point.x <= sx + sw && point.y >= sy + 6 && point.y <= sy + sh + 2) {
            return true;
          }
          continue;
        }
        const ex = entity.x * TILE;
        const ey = entity.y * TILE;
        if (point.x > ex + 3 && point.x < ex + TILE - 3 && point.y > ey + 4 && point.y < ey + TILE - 2) {
          return true;
        }
      }
    }
    return false;
  }

  public changeMap(toMap: string, tx: number, ty: number, dir: Direction): void {
    if (this.transitioning) return;
    this.transitioning = true;
    this.dependencies.sound.door();
    const fade = document.getElementById('fadeOverlay');
    fade?.classList.add('active');

    this.schedule(() => {
      const { state } = this.dependencies;
      state.currentMap = toMap;
      state.player.x = tx * TILE + 5;
      state.player.y = ty * TILE + 5;
      state.player.dir = dir;
      this.dependencies.updateHUD();
      this.schedule(() => {
        fade?.classList.remove('active');
        this.transitioning = false;

        if (toMap === 'courtyard' && !state.schoolIntroSeen) {
          state.schoolIntroSeen = true;
          const cast = this.dependencies.getCast();
          this.dependencies.save();
          this.dependencies.startDialogue(getSchoolIntroDialogue(cast));
        }
      }, 150);
    }, 200);
  }

  public interact(): void {
    const { state } = this.dependencies;
    if (state.mode === 'dialogue') {
      this.dependencies.nextDialogueLine();
      return;
    }
    if (state.mode === 'battle') {
      const resolveQte = this.dependencies.getBattleQteResolve();
      if (resolveQte) {
        resolveQte();
        return;
      }
    }
    if (state.mode !== 'explore') return;

    const cast = this.dependencies.getCast();
    const map = this.dependencies.maps[state.currentMap];
    if (!map) return;
    const cx = state.player.x + state.player.w / 2;
    const cy = state.player.y + state.player.h / 2;
    let fx = cx, fy = cy;
    if (state.player.dir === 'up') fy -= 24;
    if (state.player.dir === 'down') fy += 24;
    if (state.player.dir === 'left') fx -= 24;
    if (state.player.dir === 'right') fx += 24;

    let target: ExplorationEntity | null = null;
    let bestDist = 44;
    for (const entity of this.getEntities(state.currentMap, map)) {
      if (entity.type === 'sofa') {
        const sx = entity.x * TILE;
        const sy = entity.y * TILE;
        const sw = (entity.w || 2) * TILE;
        const sh = (entity.h || 1) * TILE;
        const closestX = Math.max(sx, Math.min(fx, sx + sw));
        const closestY = Math.max(sy, Math.min(fy, sy + sh));
        const dist = Math.hypot(fx - closestX, fy - closestY);
        if (dist < bestDist) {
          bestDist = dist;
          target = entity;
        }
        continue;
      }
      const ex = entity.x * TILE + TILE / 2;
      const ey = entity.y * TILE + TILE / 2;
      const dist = Math.hypot(fx - ex, fy - ey);
      if (dist < bestDist) {
        bestDist = dist;
        target = entity;
      }
    }

    if (!target) return;

    if (target.character) {
      this.interactWithCharacter(target.character, cast);
    } else if (target.type === 'shower') {
      this.dependencies.sound.shower();
      state.showered = true;
      state.player.hp = state.player.maxHp;
      this.dependencies.updateHUD();
      this.dependencies.save();
      this.dependencies.startDialogue(getShowerTakenDialogue(cast));
    } else if (target.type === 'poster') {
      this.dependencies.startDialogue([
        { speaker: target.title ?? '', char: cast.heroKey, text: target.text ?? '' }
      ]);
    } else if (target.type === 'sofa') {
      const isDamaged = state.player.hp < 100;
      if (isDamaged) {
        this.dependencies.startDialogue(getSofaDialogue(true, cast), () => {
          this.dependencies.sound.heal();
          state.player.hp = 100;
          this.dependencies.updateHUD();
        });
      } else {
        this.dependencies.startDialogue(getSofaDialogue(false, cast));
      }
    } else if (target.type === 'sign' || target.type === 'swing') {
      this.dependencies.startDialogue([
        { speaker: target.title || 'PLACA DA ESCOLA', char: cast.heroKey, text: target.text ?? '' }
      ]);
    } else if (target.type === 'doom_pc') {
      this.dependencies.startDialogue(getDoomPcDialogue(cast), () => this.dependencies.startDoom());
    }
  }

  private getEntities(mapId: string, map: ExplorationMap): ExplorationEntity[] {
    const characters = getCharactersForMap(mapId).map(character => ({
      id: character.id,
      type: 'character',
      x: character.x,
      y: character.y,
      name: character.name,
      char: character.spriteKey,
      character
    }));
    return [...characters, ...map.entities];
  }

  private interactWithCharacter(character: CharacterDefinition, cast: CastInfo): void {
    const { state } = this.dependencies;
    const interaction = character.interaction;

    if (interaction?.type === 'contract') {
      this.dependencies.talkToGuide();
    } else if (interaction?.type === 'burrito') {
      if (!state.hasBurrito) {
        this.dependencies.sound.success();
        state.hasBurrito = true;
        this.dependencies.syncCharacterUI();
        this.dependencies.updateHUD();
        this.dependencies.save();
        this.dependencies.startDialogue(getDialogueById(character.dialogueId, cast, { stage: 'first' }));
      } else {
        const stage = state.burritoActive ? 'active' : 'hasBurrito';
        this.dependencies.startDialogue(getDialogueById(character.dialogueId, cast, { stage }));
      }
    } else if (interaction?.type === 'healing') {
      this.dependencies.sound.heal();
      state.player.hp = state.player.maxHp;
      this.dependencies.updateHUD();
      this.dependencies.startDialogue(
        getDialogueById(character.dialogueId, cast, { staffName: character.name })
      );
    } else if (interaction?.type === 'select') {
      this.dependencies.sound.select();
      this.dependencies.startDialogue(getDialogueById(character.dialogueId, cast));
    } else if (interaction?.type === 'minigame') {
      if (character.dialogueId !== 'mission-intro') {
        throw new Error(`Minigame character "${character.id}" must use the mission-intro dialogue.`);
      }
      this.dependencies.startMinigame(
        interaction.area,
        interaction.missionNumber,
        character.dialogueId
      );
    } else if (interaction?.type === 'boss') {
      const progress = state.progress[interaction.area];
      const bossData = getBossData(interaction.area, cast);
      if (progress.boss) {
        this.dependencies.startDialogue(
          getDialogueById('boss-defeated', cast, { bossName: bossData.name })
        );
      } else if (!progress.m1 || !progress.m2) {
        this.dependencies.startDialogue(
          getDialogueById(character.dialogueId, cast, { area: interaction.area })
        );
      } else {
        this.dependencies.startDialogue(bossData.intro, () => {
          this.dependencies.startBattle(interaction.area);
        }, { endMode: 'battle' });
      }
    } else {
      this.dependencies.startDialogue(getDialogueById(character.dialogueId, cast));
    }
  }

  public updatePlayer(baseSpeed: number): void {
    const { state, keys } = this.dependencies;
    if (this.showerPromptCooldown > 0) this.showerPromptCooldown--;
    if (state.mode !== 'explore' || this.transitioning) return;

    const currentSpeed = state.burritoActive ? baseSpeed * 1.1 : baseSpeed;
    let dx = 0, dy = 0;
    if (keys.up) { dy = -currentSpeed; state.player.dir = 'up'; }
    else if (keys.down) { dy = currentSpeed; state.player.dir = 'down'; }
    else if (keys.left) { dx = -currentSpeed; state.player.dir = 'left'; }
    else if (keys.right) { dx = currentSpeed; state.player.dir = 'right'; }

    if (dx !== 0 || dy !== 0) {
      const nx = state.player.x + dx;
      const ny = state.player.y + dy;
      if (!this.isSolidAt(nx, state.player.y)) state.player.x = nx;
      if (!this.isSolidAt(state.player.x, ny)) state.player.y = ny;

      state.player.stepTimer++;
      if (state.player.stepTimer % 10 === 0) {
        state.player.frame = (state.player.frame + 1) % 2;
      }

      const map = this.dependencies.maps[state.currentMap];
      if (!map) return;
      const playerColumn = Math.floor((state.player.x + state.player.w / 2) / TILE);
      const playerRow = Math.floor((state.player.y + state.player.h / 2) / TILE);
      for (const portal of map.portals) {
        if (portal.x === playerColumn && portal.y === playerRow) {
          if (portal.requiresShower && !state.showered) {
            if (this.showerPromptCooldown === 0) {
              this.showerPromptCooldown = 60;
              this.dependencies.sound.error();
              keys.down = false;
              this.dependencies.startDialogue(getShowerPromptDialogue(this.dependencies.getCast()));
            }
            break;
          }
          this.changeMap(portal.to, portal.tx, portal.ty, portal.dir as Direction);
          break;
        }
      }
    } else {
      state.player.frame = 0;
    }
  }

  private schedule(callback: () => void, delay: number): void {
    let timeout = 0;
    timeout = window.setTimeout(() => {
      this.timeouts.delete(timeout);
      callback();
    }, delay);
    this.timeouts.add(timeout);
  }
}
