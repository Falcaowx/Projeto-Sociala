import { BadgeTray } from './BadgeTray';

export function Hud() {
  return (
    <div className="hud-bar">
      <div className="hud-location">
        <div className="hud-area-name" id="hudAreaName">
          EEEP JAIME ALENCAR
        </div>
        <div className="hud-objective" id="hudObjective">
          Fale com a Helena no pátio!
        </div>
      </div>
      <div className="hud-right">
        <BadgeTray />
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
