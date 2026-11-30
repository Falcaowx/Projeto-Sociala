export function GameControls() {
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
            💬 GUIA HELENA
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
