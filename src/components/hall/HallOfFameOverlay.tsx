import { SpriteCanvas } from '../canvas/SpriteCanvas';

export function HallOfFameOverlay() {
  return (
    <div className="overlay-screen" id="hallOfFameOverlay">
      <div className="title-badge">
        ★ HALL DA FAMA — EEEP JAIME ALENCAR DE OLIVEIRA ★
      </div>
      <div className="hof-title" id="hofTitle">
        PARABÉNS, LUCAS!
      </div>
      <div className="title-chars">
        <div className="title-char-card">
          <SpriteCanvas id="hofHeroCanvas" width={56} height={56} />
          <span id="hofHeroRole">NOVO ALUNO DS</span>
        </div>
        <div className="title-char-card">
          <SpriteCanvas id="hofGuideCanvas" width={56} height={56} />
          <span id="hofGuideRole">GUIA HELENA</span>
        </div>
      </div>
      <div className="hof-subtitle" id="hofSubtitle">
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
