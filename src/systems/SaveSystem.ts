interface SaveData {
  playerChar?: string;
  progress: unknown;
  contractSigned?: boolean;
  introSeen?: boolean;
  schoolIntroSeen?: boolean;
  showered?: boolean;
  hasBurrito?: boolean;
  burritoActive?: boolean;
  currentMap?: string;
  player?: {
    x?: number;
    y?: number;
    dir?: string;
    hp?: number;
    maxHp?: number;
  };
  savedAt?: number;
}

export class SaveSystem {
  private readonly key = 'jornada_ds_v2_save';

  constructor(
    private readonly serializeState: () => SaveData,
    private readonly restoreState: (data: SaveData) => void,
    private readonly notifySaved: () => void
  ) {}

  public save(): boolean {
    try {
      localStorage.setItem(this.key, JSON.stringify(this.serializeState()));
      this.notifySaved();
      return true;
    } catch (error) {
      console.warn('Erro ao salvar no localStorage:', error);
      return false;
    }
  }

  public load(): boolean {
    try {
      const raw = localStorage.getItem(this.key);
      if (!raw) return false;
      const data: SaveData | null = JSON.parse(raw);
      if (!data || !data.progress) return false;
      this.restoreState(data);
      return true;
    } catch (error) {
      console.warn('Erro ao carregar do localStorage:', error);
      return false;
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
