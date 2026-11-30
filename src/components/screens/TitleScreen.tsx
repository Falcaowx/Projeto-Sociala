import { SpriteCanvas } from '../canvas/SpriteCanvas';

export function TitleScreen() {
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
