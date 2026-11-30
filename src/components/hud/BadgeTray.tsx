export function BadgeTray() {
  return (
    <div
      className="badges-tray"
      title="Insígnias do Curso de Desenvolvimento de Sistemas"
    >
      <div
        className="badge-slot"
        id="badge-dev"
        title="Insígnia do Código (Desenvolvimento)"
      >
        💻
      </div>
      <div
        className="badge-slot"
        id="badge-manut"
        title="Insígnia do Hardware (Manutenção)"
      >
        🔧
      </div>
      <div
        className="badge-slot"
        id="badge-adm"
        title="Insígnia da Gestão (Administração)"
      >
        📊
      </div>
      <div
        className="badge-slot"
        id="badge-redes"
        title="Insígnia da Conexão (Redes)"
      >
        🌐
      </div>
    </div>
  );
}
