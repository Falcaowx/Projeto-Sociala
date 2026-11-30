import { BadgeTray } from './BadgeTray';

export function Hud() {
  return (
    <div className="hud-bar">
      <div className="hud-location">
        <div className="hud-area-name" id="hudAreaName">
          QUARTO — CASA DO PROTAGONISTA
        </div>
        <div className="hud-objective" id="hudObjective">
          Tome um banho no banheiro antes de sair!
        </div>
      </div>
      <div className="hud-right">
        <BadgeTray />
        <button
          className="hud-btn"
          id="btnBurrito"
          style={{ display: 'none' }}
          title="Comer Super Burrito Californiano (+1.1x Velocidade)"
        >
          🌯 BURRITO
        </button>
        <button
          className="hud-btn"
          id="btnSaveGame"
          title="Salvar Progresso (Auto-save ativo)"
        >
          💾 SALVAR
        </button>
        <button className="hud-btn" id="btnAudio" title="Ativar/Desativar Som">
          🔊 SOM
        </button>
        <span className="save-toast" id="saveToast">
          SALVO!
        </span>
      </div>
    </div>
  );
}
