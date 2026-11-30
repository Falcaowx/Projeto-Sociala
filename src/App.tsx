import { useEffect } from 'react';
import { GameCanvas } from './components/canvas/GameCanvas';
import { SpriteCanvas } from './components/canvas/SpriteCanvas';
import { Hud } from './components/hud/Hud';
import { DialogueOverlay } from './components/dialogue/DialogueOverlay';
import { MinigameOverlay } from './components/minigame/MinigameOverlay';
import { BattleOverlay } from './components/battle/BattleOverlay';
import { ContractOverlay } from './components/contract/ContractOverlay';

function TitleScreen() {
  return (
    <div className="overlay-screen active" id="titleScreen">
      <div className="title-badge">
        EDIÇÃO FIRERED • DESENVOLVIMENTO DE SISTEMAS
      </div>
      <div className="title-logo">
        <h1>
          JORNADA DS:
          <br />
          JAIME ALENCAR
        </h1>
        <p>De aluno da Escola Johnson a futuro Dev!</p>
      </div>
      <div className="title-chars">
        <div className="title-char-card">
          <SpriteCanvas
            id="titleHelena"
            width={48}
            height={48}
            className="battle-sprite-canvas"
          />
          <span>ESTUDANTE HELENA</span>
        </div>
        <div className="title-char-card">
          <SpriteCanvas
            id="titleLucas"
            width={48}
            height={48}
            className="battle-sprite-canvas"
          />
          <span>GUIA LUCAS</span>
        </div>
      </div>
      <div
        style={{
          display: 'flex',
          gap: 10,
          flexWrap: 'wrap',
          justifyContent: 'center',
          margin: '4px 0'
        }}
      >
        <button
          className="btn-pixel blue"
          id="btnContinueGame"
          style={{ display: 'none' }}
        >
          ▶ CONTINUAR JORNADA
        </button>
        <button className="btn-pixel" id="btnStartGame">
          ▶ INICIAR JORNADA
        </button>
      </div>
      <div className="blink-text">PRESSIONE ENTER OU CLIQUE PARA COMEÇAR</div>
    </div>
  );
}

function HallOfFameOverlay() {
  return (
    <div className="overlay-screen" id="hallOfFameOverlay">
      <div className="title-badge">
        ★ HALL DA FAMA — EEEP JAIME ALENCAR DE OLIVEIRA ★
      </div>
      <div className="hof-title">PARABÉNS, HELENA!</div>
      <div className="title-chars">
        <div className="title-char-card">
          <SpriteCanvas
            id="hofHelena"
            width={56}
            height={56}
            className="battle-sprite-canvas"
          />
          <span>NOVA ALUNA DS</span>
        </div>
        <div className="title-char-card">
          <SpriteCanvas
            id="hofLucas"
            width={56}
            height={56}
            className="battle-sprite-canvas"
          />
          <span>GUIA LUCAS</span>
        </div>
      </div>
      <div className="hof-subtitle">
        Você conquistou as 4 Insígnias, venceu todos os chefes e assinou seu
        contrato! Bem-vindo ao curso de Desenvolvimento de Sistemas!
      </div>
      <div
        style={{
          display: 'flex',
          gap: 10,
          flexWrap: 'wrap',
          justifyContent: 'center'
        }}
      >
        <button
          className="btn-pixel blue"
          id="btnContinueExplore"
          style={{ padding: '10px 14px', fontSize: 9 }}
        >
          EXPLORAR CAMPUS
        </button>
        <button
          className="btn-pixel"
          id="btnRestartGame"
          style={{ padding: '10px 14px', fontSize: 9 }}
        >
          JOGAR NOVAMENTE
        </button>
      </div>
    </div>
  );
}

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
