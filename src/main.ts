import { destroyGame, initializeGame } from './GameEngine';

export function startGame(): () => void {
  initializeGame();
  return destroyGame;
}
