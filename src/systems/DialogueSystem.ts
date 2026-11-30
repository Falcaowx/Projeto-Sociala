import type { DialogueLine } from '../types/game';

interface DialogueSystemDependencies {
  setMode: (mode: 'dialogue' | 'explore') => void;
  showOverlay: () => void;
  hideOverlay: () => void;
  setSpeaker: (speaker: string) => void;
  setText: (text: string) => void;
  getDefaultCharacter: () => string;
  renderPortrait: (character: string, secondCharacter: string | null) => void;
  playBeep: () => void;
}

export class DialogueSystem {
  private queue: DialogueLine[] = [];
  private current: DialogueLine | null = null;
  private charIndex = 0;
  private typingTimer: ReturnType<typeof setInterval> | null = null;
  private onComplete: (() => void) | null = null;

  constructor(private readonly dependencies: DialogueSystemDependencies) {}

  public start(lines: DialogueLine[], onComplete: (() => void) | null = null): void {
    this.queue = [...lines];
    this.onComplete = onComplete;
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
      this.dependencies.setMode('explore');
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
