import { useEffect } from 'react';
import { GameCanvas } from './components/canvas/GameCanvas';
import { Hud } from './components/hud/Hud';
import { DialogueOverlay } from './components/dialogue/DialogueOverlay';
import { MinigameOverlay } from './components/minigame/MinigameOverlay';
import { BattleOverlay } from './components/battle/BattleOverlay';
import { ContractOverlay } from './components/contract/ContractOverlay';
import { TitleScreen } from './components/screens/TitleScreen';
import { HallOfFameOverlay } from './components/hall/HallOfFameOverlay';
import { GameControls } from './components/controls/GameControls';

export default function App() {
  useEffect(() => {
    void import('./main.js');
  }, []);

  return (
    <main className="console-wrapper">
      <Hud />
      <div className="screen-bezel">
        <div className="screen-viewport">
          <GameCanvas />
          <div className="fade-overlay" id="fadeOverlay" />
          <TitleScreen />
          <DialogueOverlay />
          <MinigameOverlay />
          <BattleOverlay />
          <ContractOverlay />
          <HallOfFameOverlay />
        </div>
      </div>
      <GameControls />
    </main>
  );
}
