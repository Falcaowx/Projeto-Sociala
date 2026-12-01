import type { CastInfo } from '../types/game';

interface ContractSound {
  beep: () => void;
  error: () => void;
  fanfare: () => void;
}

interface ContractSystemDependencies {
  sound: ContractSound;
  getCast: () => CastInfo;
  setMode: (mode: 'contract' | 'hof') => void;
  setContractSigned: (signed: boolean) => void;
  save: () => boolean;
  syncCharacterUI: () => void;
  renderPortrait: (canvasId: string, charKey: string) => void;
  updateHUD: () => void;
}

export class ContractSystem {
  private hasSigned = false;
  private drawing = false;
  private canvas: HTMLCanvasElement | null = null;
  private context: CanvasRenderingContext2D | null = null;
  private clearButton: HTMLElement | null = null;
  private confirmButton: HTMLElement | null = null;

  constructor(private readonly dependencies: ContractSystemDependencies) {}

  public setupSignaturePad(): void {
    const canvasElement = document.getElementById('signatureCanvas');
    if (!(canvasElement instanceof HTMLCanvasElement)) return;
    const context = canvasElement.getContext('2d');
    if (!context) return;

    if (this.canvas === canvasElement) return;
    this.destroy();
    this.canvas = canvasElement;
    this.context = context;

    canvasElement.addEventListener('pointerdown', this.handlePointerDown);
    canvasElement.addEventListener('pointermove', this.handlePointerMove);
    canvasElement.addEventListener('pointerup', this.handlePointerEnd);
    canvasElement.addEventListener('pointercancel', this.handlePointerEnd);

    this.clearButton = document.getElementById('btnClearSign');
    this.confirmButton = document.getElementById('btnConfirmSign');
    this.clearButton?.addEventListener('click', this.handleClear);
    this.confirmButton?.addEventListener('click', this.handleConfirm);
  }

  public open(): void {
    this.dependencies.setMode('contract');
    this.hasSigned = false;
    this.dependencies.syncCharacterUI();

    const message = document.getElementById('contractMsg');
    if (message) message.textContent = '';

    if (this.canvas && this.context) {
      this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    document.getElementById('contractOverlay')?.classList.add('active');
  }

  public destroy(): void {
    if (this.canvas) {
      this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
      this.canvas.removeEventListener('pointermove', this.handlePointerMove);
      this.canvas.removeEventListener('pointerup', this.handlePointerEnd);
      this.canvas.removeEventListener('pointercancel', this.handlePointerEnd);
    }
    this.clearButton?.removeEventListener('click', this.handleClear);
    this.confirmButton?.removeEventListener('click', this.handleConfirm);
    this.canvas = null;
    this.context = null;
    this.clearButton = null;
    this.confirmButton = null;
    this.drawing = false;
  }

  private readonly handlePointerDown = (event: PointerEvent): void => {
    if (!this.canvas || !this.context) return;
    this.drawing = true;
    this.hasSigned = true;
    this.canvas.setPointerCapture(event.pointerId);
    const position = this.getPosition(event);
    this.context.beginPath();
    this.context.moveTo(position.x, position.y);
    this.context.strokeStyle = '#1e3a8a';
    this.context.lineWidth = 3;
    this.context.lineCap = 'round';
    this.context.lineJoin = 'round';
  };

  private readonly handlePointerMove = (event: PointerEvent): void => {
    if (!this.drawing || !this.context) return;
    const position = this.getPosition(event);
    this.context.lineTo(position.x, position.y);
    this.context.stroke();
  };

  private readonly handlePointerEnd = (): void => {
    this.drawing = false;
  };

  private readonly handleClear = (): void => {
    this.dependencies.sound.beep();
    if (this.canvas && this.context) {
      this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
    this.hasSigned = false;
    const message = document.getElementById('contractMsg');
    if (message) message.textContent = '';
  };

  private readonly handleConfirm = (): void => {
    if (!this.hasSigned) {
      this.dependencies.sound.error();
      const message = document.getElementById('contractMsg');
      if (message) {
        message.textContent = 'Por favor, assine no quadro acima antes de confirmar!';
      }
      return;
    }

    const cast = this.dependencies.getCast();
    this.dependencies.sound.fanfare();
    this.dependencies.setContractSigned(true);
    this.dependencies.save();
    this.dependencies.syncCharacterUI();
    document.getElementById('contractOverlay')?.classList.remove('active');
    document.getElementById('hallOfFameOverlay')?.classList.add('active');
    this.dependencies.setMode('hof');
    this.dependencies.renderPortrait('hofHeroCanvas', cast.heroKey);
    this.dependencies.renderPortrait('hofGuideCanvas', cast.guideKey);
    this.dependencies.updateHUD();
  };

  private getPosition(event: PointerEvent): { x: number; y: number } {
    if (!this.canvas) return { x: 0, y: 0 };
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY
    };
  }
}
