export function MinigameOverlay() {
  return (
    <div className="overlay-screen" id="minigameOverlay">
      <div className="mg-header">
        <div className="mg-title" id="mgTitle">
          MISSÃO
        </div>
        <div className="mg-status" id="mgStatus">
          Etapa 1/3
        </div>
        <button className="hud-btn" id="mgExitBtn">
          ✖ SAIR
        </button>
      </div>
      <div className="mg-body" id="mgBody" />
      <div className="mg-feedback" id="mgFeedback" />
    </div>
  );
}
