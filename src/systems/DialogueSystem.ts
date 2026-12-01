import type { DialogueLine, GameMode } from '../types/game';

interface DialogueSystemDependencies {
  setMode: (mode: GameMode) => void;
  showOverlay: () => void;
  hideOverlay: () => void;
  setSpeaker: (speaker: string) => void;
  setText: (text: string) => void;
  getDefaultCharacter: () => string;
  renderPortrait: (character: string, secondCharacter: string | null) => void;
  playBeep: () => void;
}

export interface DialogueOptions {
  endMode?: GameMode | null;
}

export class DialogueSystem {
  private queue: DialogueLine[] = [];
  private current: DialogueLine | null = null;
  private charIndex = 0;
  private typingTimer: ReturnType<typeof setInterval> | null = null;
  private onComplete: (() => void) | null = null;
  private endMode: GameMode | null = 'explore';

  constructor(private readonly dependencies: DialogueSystemDependencies) {}

  public destroy(): void {
    if (this.typingTimer) clearInterval(this.typingTimer);
    this.typingTimer = null;
    this.queue = [];
    this.current = null;
    this.onComplete = null;
  }

  public start(
    lines: DialogueLine[],
    onComplete: (() => void) | null = null,
    options?: DialogueOptions
  ): void {
    this.queue = [...lines];
    this.onComplete = onComplete;
    this.endMode = options?.endMode !== undefined ? options.endMode : 'explore';
    this.dependencies.setMode('dialogue');
    this.dependencies.showOverlay();
    this.nextLine();
  }

  public nextLine(): void {
    if (this.typingTimer) {
      clearInterval(this.typingTimer);
      this.typingTimer = null;
      if (this.current && this.charIndex < this.current.text.length) {
        this.dependencies.setText(this.current.text);
        this.charIndex = this.current.text.length;
        return;
      }
    }

    if (this.queue.length === 0) {
      this.dependencies.hideOverlay();
      if (this.endMode !== null) {
        this.dependencies.setMode(this.endMode);
      }
      const callback = this.onComplete;
      this.onComplete = null;
      if (callback) callback();
      return;
    }

    this.dependencies.playBeep();
    const current = this.queue.shift();
    if (!current) return;
    this.current = current;
    this.charIndex = 0;
    this.dependencies.setSpeaker(current.speaker);
    this.dependencies.setText('');
    this.dependencies.renderPortrait(
      current.char || this.dependencies.getDefaultCharacter(),
      current.char2 || null
    );

    const timer = setInterval(() => {
      this.charIndex++;
      this.dependencies.setText(current.text.slice(0, this.charIndex));
      if (this.charIndex >= current.text.length) {
        clearInterval(timer);
        this.typingTimer = null;
      }
    }, 18);
    this.typingTimer = timer;
  }
}
