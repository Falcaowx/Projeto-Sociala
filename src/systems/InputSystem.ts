import type { Direction, KeysState } from '../types/game';

interface InputSystemActions {
  getMode: () => string;
  startCharacterSelection: () => void;
  selectCharacter: (character: 'lucas' | 'helena') => void;
  confirmCharacter: () => void;
  cancelCharacterSelection: () => void;
  interact: () => void;
  closeMinigame: () => void;
  stopDoom: () => void;
  shootDoom: () => void;
  sendDoomKey: (keyCode: number, pressed: boolean) => void;
  playBeep: () => void;
}

const DOOM_DIRECTION_KEYS: Record<Direction, number> = {
  up: 38,
  down: 40,
  left: 37,
  right: 39
};

const DIRECTIONS: Direction[] = ['up', 'down', 'left', 'right'];

function isDirection(direction: string | undefined): direction is Direction {
  return DIRECTIONS.some((candidate) => candidate === direction);
}

export class InputSystem {
  public readonly keys: KeysState = {
    up: false,
    down: false,
    left: false,
    right: false
  };

  private readonly cleanups: (() => void)[] = [];

  constructor(private readonly actions: InputSystemActions) {
    this.addWindowListener('keydown', this.handleKeyDown);
    this.addWindowListener('keyup', this.handleKeyUp);
    this.addDpadListeners();
  }

  public destroy(): void {
    this.cleanups.forEach((cleanup) => cleanup());
    this.cleanups.length = 0;
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    const key = event.key.toLowerCase();
    const mode = this.actions.getMode();
    if (mode === 'doom') {
      if (key === 'escape') {
        event.preventDefault();
        this.actions.stopDoom();
      }
      return;
    }
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
      if (mode !== 'contract') event.preventDefault();
    }

    if (mode === 'title' && (key === 'enter' || key === ' ' || key === 'z')) {
      this.actions.startCharacterSelection();
      return;
    }

    if (mode === 'charSelect') {
      if (key === 'arrowleft' || key === 'a') this.actions.selectCharacter('lucas');
      else if (key === 'arrowright' || key === 'd') this.actions.selectCharacter('helena');
      else if (key === 'enter' || key === ' ' || key === 'z') this.actions.confirmCharacter();
      else if (key === 'escape' || key === 'x') this.actions.cancelCharacterSelection();
      return;
    }

    if (key === 'arrowup' || key === 'w') this.keys.up = true;
    if (key === 'arrowdown' || key === 's') this.keys.down = true;
    if (key === 'arrowleft' || key === 'a') this.keys.left = true;
    if (key === 'arrowright' || key === 'd') this.keys.right = true;

    if (key === 'z' || key === 'enter' || key === ' ') {
      if (mode === 'doom') this.actions.shootDoom();
      else this.actions.interact();
    }
    if (key === 'x' || key === 'escape') {
      if (mode === 'doom') this.actions.stopDoom();
      else if (mode === 'minigame') this.actions.closeMinigame();
    }
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    const key = event.key.toLowerCase();
    if (key === 'arrowup' || key === 'w') this.keys.up = false;
    if (key === 'arrowdown' || key === 's') this.keys.down = false;
    if (key === 'arrowleft' || key === 'a') this.keys.left = false;
    if (key === 'arrowright' || key === 'd') this.keys.right = false;
  };

  private addWindowListener<K extends 'keydown' | 'keyup'>(
    type: K,
    listener: (event: KeyboardEvent) => void
  ): void {
    window.addEventListener(type, listener);
    this.cleanups.push(() => window.removeEventListener(type, listener));
  }

  private addDpadListeners(): void {
    document.querySelectorAll<HTMLElement>('.dpad-btn').forEach((button) => {
      const direction = button.dataset.dir;
      if (!isDirection(direction)) return;
      const dir = direction;
      const press = (event: Event): void => {
        event.preventDefault();
        button.classList.add('pressed');
        const mode = this.actions.getMode();
        if (mode === 'charSelect') {
          if (dir === 'left') this.actions.selectCharacter('lucas');
          if (dir === 'right') this.actions.selectCharacter('helena');
          return;
        }
        if (mode === 'doom') {
          this.actions.sendDoomKey(DOOM_DIRECTION_KEYS[dir], true);
          return;
        }
        this.keys[dir] = true;
      };
      const release = (event: Event): void => {
        event.preventDefault();
        this.keys[dir] = false;
        button.classList.remove('pressed');
        if (this.actions.getMode() === 'doom') {
          this.actions.sendDoomKey(DOOM_DIRECTION_KEYS[dir], false);
        }
      };

      this.addElementListener(button, 'mousedown', press);
      this.addElementListener(button, 'mouseup', release);
      this.addElementListener(button, 'mouseleave', release);
      this.addElementListener(button, 'touchstart', press, { passive: false });
      this.addElementListener(button, 'touchend', release, { passive: false });
      this.addElementListener(button, 'touchcancel', release, { passive: false });
    });
  }

  private addElementListener(
    element: HTMLElement,
    type: string,
    listener: EventListener,
    options?: AddEventListenerOptions
  ): void {
    element.addEventListener(type, listener, options);
    this.cleanups.push(() => element.removeEventListener(type, listener));
  }
}
