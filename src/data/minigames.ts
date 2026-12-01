export const DEV_M1_QUESTIONS = [
  {
    code: 'let nota = 8;\nif (nota = 10) {\n  console.log("Nota máxima!");\n}',
    q: 'Qual correção resolve o bug na condição do IF?',
    opts: [
      { t: 'Trocar (nota = 10) por (nota === 10)', ok: true },
      { t: 'Apagar a palavra let', ok: false },
      { t: 'Trocar console.log por print()', ok: false }
    ]
  },
  {
    code: 'function somar(a, b) {\n  let total = a + b;\n  // Faltou devolver o resultado!\n}',
    q: 'O que falta para a função retornar a soma?',
    opts: [
      { t: 'Adicionar: break total;', ok: false },
      { t: 'Adicionar: return total;', ok: true },
      { t: 'Trocar a + b por a - b', ok: false }
    ]
  },
  {
    code: 'let alunos = ["Lucas", "Helena"];\nconsole.log(alunos[2]); // undefined!',
    q: 'Por que deu undefined? Como acessar "Helena"?',
    opts: [
      { t: 'Arrays começam no índice 0, então usar alunos[1]', ok: true },
      { t: 'Usar alunos[3] para pegar o último', ok: false },
      { t: 'Colocar aspas no número 2', ok: false }
    ]
  }
];

export function getDevM2Steps(hero: string): string[] {
  return [
    `1. Ler as notas de ${hero}`,
    '2. Calcular a média: (n1 + n2) / 2',
    '3. Verificar SE média >= 7',
    '4. Exibir "Aprovado em DS!"',
    '5. Fim do algoritmo'
  ];
}

export const DEV_M2_SHUFFLE_ORDER = [2, 0, 4, 1, 3];

export const MANUT_M1_PARTS = [
  { id: 'cpu', label: '🧠 Processador (CPU)', slot: 'Soquete LGA da Placa-Mãe' },
  { id: 'ram', label: '📏 Memória RAM DDR4', slot: 'Slot DIMM com travas' },
  { id: 'ssd', label: '💾 SSD NVMe M.2', slot: 'Conector M.2 de Armazenamento' },
  { id: 'psu', label: '⚡ Fonte ATX 500W', slot: 'Conector de Energia 24 Pinos' }
];

export const MANUT_M1_SLOT_ORDER = [2, 0, 3, 1];

export const MANUT_M2_CONFIG = {
  initialTemp: 95,
  initialTimeLeft: 18,
  goal: 10,
  minimumTemp: 38,
  successTemp: 44,
  tempDropPerSpot: 6,
  spotLeftMin: 8,
  spotLeftRange: 80,
  spotTopMin: 8,
  spotTopRange: 72,
  spotSpawnInterval: 850,
  spotLifetime: 2200,
  timerInterval: 1000,
  retryDelay: 1100
};

export const ADM_M1_CONFIG = {
  initialBalance: 1000,
  minimumFinalBalance: 1200,
  choiceDelay: 700,
  retryDelay: 1300
};

export const ADM_M2_CONFIG = {
  requiredHits: 5
};

export const ADM_M1_SCENARIOS = [
  {
    q: 'Um cliente pediu um site escolar. Como definir o orçamento inicial?',
    opts: [
      { t: 'Cobrar R$ 600 com escopo claro (+R$ 400 lucro)', delta: 400, msg: 'Ótima precificação!' },
      { t: 'Fazer de graça sem contrato (-R$ 300 custo)', delta: -300, msg: 'Prejuízo no caixa!' },
      { t: 'Gastar tudo em brindes antes de vender (-R$ 400)', delta: -400, msg: 'Faltou planejamento!' }
    ]
  },
  {
    q: 'O laboratório precisa de licenças de software. Qual a melhor gestão?',
    opts: [
      { t: 'Comprar 20 licenças caras sem usar (-R$ 500)', delta: -500, msg: 'Desperdício de verba!' },
      { t: 'Usar ferramentas Open Source confiáveis (+R$ 200 economia)', delta: 200, msg: 'Decisão inteligente e sustentável!' },
      { t: 'Ignorar o orçamento (-R$ 250)', delta: -250, msg: 'Furo no fluxo de caixa!' }
    ]
  },
  {
    q: 'Sobrou caixa no projeto de TI. O que fazer para crescer?',
    opts: [
      { t: 'Criar reserva de emergência e investir em marketing (+R$ 300)', delta: 300, msg: 'Gestão exemplar!' },
      { t: 'Gastar tudo em festa sem controle (-R$ 600)', delta: -600, msg: 'O caixa zerou!' },
      { t: 'Deixar contas atrasarem com multa (-R$ 350)', delta: -350, msg: 'Juros corroeram o lucro!' }
    ]
  }
];

export const ADM_M2_TASKS = [
  { t: '🔥 Servidor caiu na hora da apresentação!', col: 'urgente' },
  { t: '📅 Definir metas do próximo semestre', col: 'planejar' },
  { t: '✅ Relatório de notas já assinado e entregue', col: 'concluido' },
  { t: '🚨 Corrigir bug de login antes da prova', col: 'urgente' },
  { t: '🗺️ Pesquisar novas tecnologias para o curso', col: 'planejar' },
  { t: '🏁 Backup semanal finalizado com sucesso', col: 'concluido' }
];

export const REDES_M1_ORDER = [
  { id: 'verde', label: '🟢 Par Verde (Pino 1)', color: '#22c55e' },
  { id: 'laranja', label: '🟠 Par Laranja (Pino 2)', color: '#f97316' },
  { id: 'azul', label: '🔵 Par Azul (Pino 3)', color: '#3b82f6' },
  { id: 'marrom', label: '🟤 Par Marrom (Pino 4)', color: '#92400e' }
];

export const REDES_M1_SHUFFLE_ORDER = [2, 0, 3, 1];

export const REDES_M2_CONFIG = {
  goal: 6,
  virusProbability: 0.62,
  minimumY: 12,
  yRange: 125,
  initialX: -10,
  baseSpeed: 1.8,
  speedRange: 1.4,
  serverInset: 36,
  spawnInterval: 950,
  moveInterval: 30,
  maxLeaks: 3,
  retryDelay: 1100
};

export const MINIGAME_DELAYS = {
  devM1Feedback: 650,
  devM2Complete: 500,
  manutM1Complete: 500,
  redesM1Complete: 500,
  admM2Choice: 550,
  admM2Retry: 1200
};
