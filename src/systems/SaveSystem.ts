import type { AreaKey, ProgressState, SaveData } from '../types/game';

interface SaveState {
  progress: ProgressState;
  contractSigned: boolean;
  introSeen: boolean;
  currentMap: AreaKey;
  player: Pick<SaveData['player'], 'x' | 'y' | 'dir' | 'hp' | 'maxHp'>;
}

type LoadedSaveData = Pick<SaveData, 'progress'> &
  Omit<Partial<SaveData>, 'progress'> & {
    player?: Partial<SaveData['player']> | null;
  };

export class SaveSystem {
  private readonly key = 'jornada_ds_v1_save';

  public save(state: SaveState): boolean {
    try {
      const data: SaveData = {
        progress: state.progress,
        contractSigned: state.contractSigned,
        introSeen: state.introSeen,
        currentMap: state.currentMap,
        player: {
          x: Math.round(state.player.x),
          y: Math.round(state.player.y),
          dir: state.player.dir,
          hp: state.player.hp,
          maxHp: state.player.maxHp
        },
        savedAt: Date.now()
      };
      localStorage.setItem(this.key, JSON.stringify(data));
      return true;
    } catch (error) {
      console.warn('Erro ao salvar no localStorage:', error);
      return false;
    }
  }

  public load(): LoadedSaveData | null {
    try {
      const raw = localStorage.getItem(this.key);
      if (!raw) return null;
      const data = JSON.parse(raw) as LoadedSaveData | null;
      if (!data || !data.progress) return null;
      return data;
    } catch (error) {
      console.warn('Erro ao carregar do localStorage:', error);
      return null;
    }
  }

  public hasSave(): boolean {
    try {
      return !!localStorage.getItem(this.key);
    } catch {
      return false;
    }
  }

  public clear(): void {
    try {
      localStorage.removeItem(this.key);
    } catch {
      return;
    }
  }
}
