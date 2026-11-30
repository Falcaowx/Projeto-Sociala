import { useEffect } from 'react';
import { GameCanvas } from './components/canvas/GameCanvas';
import { Hud } from './components/hud/Hud';
import { DialogueOverlay } from './components/dialogue/DialogueOverlay';
import { MinigameOverlay } from './components/minigame/MinigameOverlay';
import { BattleOverlay } from './components/battle/BattleOverlay';
import { ContractOverlay } from './components/contract/ContractOverlay';
import { TitleScreen } from './components/screens/TitleScreen';
import { HallOfFameOverlay } from './components/hall/HallOfFameOverlay';

function GameControls() {
  return (
    <div className="gba-controls">
      <div className="dpad">
        <div />
        <button className="dpad-btn" data-dir="up" aria-label="Cima">
          ▲
        </button>
        <div />
        <button className="dpad-btn" data-dir="left" aria-label="Esquerda">
          ◀
        </button>
        <div className="dpad-center" />
        <button className="dpad-btn" data-dir="right" aria-label="Direita">
          ▶
        </button>
        <div />
        <button className="dpad-btn" data-dir="down" aria-label="Baixo">
          ▼
        </button>
        <div />
      </div>
      <div className="gba-mid-buttons">
        <div className="gba-brand">JAIME ALENCAR ADVANCE SP</div>
        <div className="pill-controls">
          <button className="pill-btn" id="btnGuide">
            💬 GUIA LUCAS
          </button>
        </div>
      </div>
      <div className="ab-buttons">
        <button className="round-btn btn-b" id="btnB" aria-label="Botão B">
          B
        </button>
        <button className="round-btn btn-a" id="btnA" aria-label="Botão A">
          A
        </button>
      </div>
    </div>
  );
}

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
