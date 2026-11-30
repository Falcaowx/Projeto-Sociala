import { HpCard } from './HpCard';
import { SpriteCanvas } from '../canvas/SpriteCanvas';

export function BattleOverlay() {
  return (
    <div className="overlay-screen" id="battleOverlay">
      <div className="battle-arena theme-dev" id="battleArena">
        <div className="mechanic-bar" id="mechanicBar">
          <span id="mechanicTitle">MECÂNICA ESPECIAL</span>
          <span className="mechanic-pill" id="mechanicValue">
            ATIVO
          </span>
        </div>
        <div className="battle-row-top">
          <HpCard
            character="FALCÃO & ALYSSON"
            characterId="bossNameLabel"
            level="Nv.25"
            barId="bossHpBar"
            textId="bossHpText"
            initialHp="140 / 140"
          />
          <div className="sprite-stage">
            <SpriteCanvas
              id="bossSpriteCanvas"
              width={112}
              height={72}
              className="battle-sprite-canvas"
            />
            <div className="sprite-platform" />
          </div>
        </div>
        <div className="battle-row-bottom">
          <div className="sprite-stage">
            <SpriteCanvas
              id="playerSpriteCanvas"
              width={84}
              height={72}
              className="battle-sprite-canvas"
            />
            <div className="sprite-platform" />
          </div>
          <HpCard
            character="HELENA"
            level="Nv.20"
            barId="playerHpBar"
            textId="playerHpText"
            initialHp="100 / 100"
          />
        </div>
        <div id="qteOverlay">
          <div style={{ fontSize: 10, color: '#fde047', textAlign: 'center' }}>
            ⚡ COMPILAÇÃO CRÍTICA! PARE NA ZONA VERDE!
          </div>
          <div className="qte-bar">
            <div className="qte-zone-yellow" />
            <div className="qte-zone-green" />
            <div className="qte-cursor" id="qteCursor" />
          </div>
          <button className="btn-pixel green" id="btnQteStop">
            COMPILAR AGORA! (ESPAÇO)
          </button>
        </div>
      </div>
      <div className="battle-bottom-panel">
        <div className="battle-log-box" id="battleLog">
          Os chefes entraram na arena!
        </div>
        <div className="battle-moves-grid" id="battleMovesGrid" />
      </div>
    </div>
  );
}
