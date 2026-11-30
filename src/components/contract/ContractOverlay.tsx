export function ContractOverlay() {
  return (
    <div className="overlay-screen" id="contractOverlay">
      <div className="contract-paper">
        <div className="contract-header">
          <h2>
            CONTRATO DE MATRÍCULA OFICIAL
            <br />
            CURSO TÉCNICO EM DESENVOLVIMENTO DE SISTEMAS
          </h2>
        </div>
        <div className="contract-text">
          Eu, <strong>Helena</strong>, estudante vindícola que vem de outra
          escola para conhecer os cursos da{' '}
          <strong>EEEP Jaime Alencar de Oliveira</strong>, declaro que conheci
          com sucesso todas as 4 áreas do curso de Desenvolvimento de Sistemas,
          sob a orientação do guia <strong>Lucas Ferreira</strong>, e confirmo
          minha matrícula para esta nova jornada!
        </div>
        <div className="contract-stamps">
          <span className="stamp-chip">💻 Código ✓</span>
          <span className="stamp-chip">🔧 Hardware ✓</span>
          <span className="stamp-chip">📊 Gestão ✓</span>
          <span className="stamp-chip">🌐 Conexão ✓</span>
        </div>
        <div className="signature-box">
          <label>ASSINE ABAIXO COM O MOUSE OU DEDO (HELENA):</label>
          <canvas id="signatureCanvas" width={460} height={82} />
        </div>
        <div
          className="mg-feedback"
          id="contractMsg"
          style={{ color: '#b91c1c', minHeight: 18 }}
        />
        <div className="contract-actions">
          <button
            className="btn-pixel red"
            id="btnClearSign"
            style={{ padding: '8px 12px', fontSize: 9 }}
          >
            LIMPAR
          </button>
          <button
            className="btn-pixel green"
            id="btnConfirmSign"
            style={{ padding: '8px 14px', fontSize: 9 }}
          >
            ✍ ASSINAR E CONFIRMAR
          </button>
        </div>
      </div>
    </div>
  );
}
