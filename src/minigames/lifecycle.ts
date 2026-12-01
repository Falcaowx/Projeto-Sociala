import type { MinigameCleanup } from './types';

type ClickHandler = (event: MouseEvent) => void;

interface RegisteredClickListener {
  element: HTMLElement;
  handler: ClickHandler;
}

export interface MinigameLifecycle {
  addClickListener(element: HTMLElement, handler: ClickHandler): () => void;
  clearListeners(): void;
  clearTimeouts(): void;
  schedule(callback: () => void, delayMs: number): void;
  scheduleInterval(callback: () => void, intervalMs: number): number;
  clearInterval(intervalId: number): void;
  cleanup: MinigameCleanup;
}

export function createMinigameLifecycle(): MinigameLifecycle {
  const timeoutIds = new Set<number>();
  const intervalIds = new Set<number>();
  const clickListeners = new Set<RegisteredClickListener>();
  let isActive = true;

  function addClickListener(element: HTMLElement, handler: ClickHandler): () => void {
    if (!isActive) return () => undefined;
    element.addEventListener('click', handler);
    const listener = { element, handler };
    clickListeners.add(listener);
    return () => {
      if (!clickListeners.delete(listener)) return;
      element.removeEventListener('click', handler);
    };
  }

  function clearListeners(): void {
    clickListeners.forEach(({ element, handler }) => {
      element.removeEventListener('click', handler);
    });
    clickListeners.clear();
  }

  function clearTimeouts(): void {
    timeoutIds.forEach(timeoutId => window.clearTimeout(timeoutId));
    timeoutIds.clear();
  }

  function schedule(callback: () => void, delayMs: number): void {
    if (!isActive) return;
    let timeoutId = 0;
    timeoutId = window.setTimeout(() => {
      timeoutIds.delete(timeoutId);
      if (isActive) callback();
    }, delayMs);
    timeoutIds.add(timeoutId);
  }

  function scheduleInterval(callback: () => void, intervalMs: number): number {
    if (!isActive) return 0;
    const intervalId = window.setInterval(callback, intervalMs);
    intervalIds.add(intervalId);
    return intervalId;
  }

  function clearInterval(intervalId: number): void {
    if (!intervalIds.delete(intervalId)) return;
    window.clearInterval(intervalId);
  }

  function cleanup(): void {
    if (!isActive) return;
    isActive = false;
    clearTimeouts();
    intervalIds.forEach(intervalId => window.clearInterval(intervalId));
    intervalIds.clear();
    clearListeners();
  }

  return {
    addClickListener,
    clearListeners,
    clearTimeouts,
    schedule,
    scheduleInterval,
    clearInterval,
    cleanup
  };
}
