type BossArea = 'dev' | 'manut' | 'adm' | 'redes';

interface BossCast {
  heroKey: string;
  heroName: string;
  heroUpper: string;
  guideKey: string;
  guideUpper: string;
}

export function getBossData(area: BossArea, cast: BossCast) {
  const isHelena = cast.heroKey === 'helena';
  const table = {
    dev: {
      name: 'FALCÃO & ALYSSON',
      char1: 'falcao',
      char2: 'alysson',
      theme: 'theme-dev',
      maxHp: 145,
      intro: [
        {
          speaker: 'FALCÃO & ALYSSON',
          char: 'falcao',
          char2: 'alysson',
          text: `Mandou muito bem nas missões, ${cast.heroName}! Mas agora você vai encarar o deploy final contra a dupla de Desenvolvimento!`
        },
        {
          speaker: cast.heroUpper,
          char: cast.heroKey,
          text: `${isHelena ? 'Pronta' : 'Pronto'} para o desafio! Testei cada função e meu raciocínio lógico está afiado!`
        },
        {
          speaker: cast.guideUpper,
          char: cast.guideKey,
          text: `Surjo do nada no 2º andar para dar o help! ${cast.heroName}: acerte a zona verde no 'Compilar Golpe' para dano crítico! Se eles meterem um Bug, use 'Debugar'!`
        },
        {
          speaker: 'FALCÃO & ALYSSON',
          char: 'falcao',
          char2: 'alysson',
          text: 'Chega de papo no terminal! Vamos ver se sua lógica resiste ao nosso Loop Infinito!'
        }
      ],
      winText: `Excelente código, ${cast.heroName}! Refatoração impecável e zero bugs em produção. Você conquistou a Insígnia do Código!`
    },
    manut: {
      name: 'IGOR & LEÔNCIO',
      char1: 'igor',
      char2: 'leoncio',
      theme: 'theme-manut',
      maxHp: 150,
      intro: [
        {
          speaker: 'LEÔNCIO',
          char: 'leoncio',
          char2: 'igor',
          text: 'Achei a pasta térmica que o Dalison tinha surrupiado! Agora sim o hardware vai cantar alto!'
        },
        {
          speaker: 'IGOR',
          char: 'igor',
          text: `Você montou o PC e limpou os coolers direitinho, ${cast.heroName}. Mas aqui na bancada só passa quem controla o calor sob pressão!`
        },
        {
          speaker: cast.guideUpper,
          char: cast.guideKey,
          text: `Broto de novo na sala! Dica de mestre: controle o TERMÔMETRO! Se passar de 85°C você frita. Use 'Pasta Térmica' para resfriar e soltar o 'Overclock Turbo'!`
        },
        {
          speaker: 'LEÔNCIO & IGOR',
          char: 'leoncio',
          char2: 'igor',
          text: 'Preparem os gabinetes e apertem os parafusos! Vamos ver quem aguenta a sobrecarga!'
        }
      ],
      winText: 'Montagem limpa e gabinete gelado! Até o Leôncio parou de reclamar da pasta térmica. Tome a Insígnia do Hardware!'
    },
    adm: {
      name: 'MARYANNE & WENDILA',
      char1: 'maryanne',
      char2: 'wendila',
      theme: 'theme-adm',
      maxHp: 145,
      intro: [
        {
          speaker: 'MARYANNE',
          char: 'maryanne',
          char2: 'wendila',
          text: `Fluxo de caixa equilibrado e Kanban sem atrasos! ${cast.heroName}, você entendeu que planilhas são quadrados com propósito!`
        },
        {
          speaker: 'WENDILA',
          char: 'wendila',
          text: 'Porém, gerenciar um negócio de tecnologia de verdade exige visão estratégica e coragem sob incerteza de mercado!'
        },
        {
          speaker: cast.guideUpper,
          char: cast.guideKey,
          text: `Apareço do vácuo corporativo! Dica rápida: use 'Pitch Rápido' e 'Investir' quando o mercado estiver em ALTA. Com verba cheia, mande o 'ROI Máximo'!`
        },
        {
          speaker: 'MARYANNE & WENDILA',
          char: 'maryanne',
          char2: 'wendila',
          text: `Orçamento aprovado e auditoria iniciada! Venha provar que você é ${isHelena ? 'uma verdadeira gestora' : 'um verdadeiro gestor'}!`
        }
      ],
      winText: `Gestão brilhante, ROI positivo e planilha impecável! ${cast.heroName}, você tem visão estratégica. A Insígnia da Gestão é sua!`
    },
    redes: {
      name: 'DUDU & ALISSON',
      char1: 'dudu',
      char2: 'alisson',
      theme: 'theme-redes',
      maxHp: 155,
      intro: [
        {
          speaker: 'DUDU & ALISSON',
          char: 'dudu',
          char2: 'alisson',
          text: `Cabos crimpados no padrão e firewall ativado! Você já entende a base, ${cast.heroName}. Mas agora você entrou no domínio da Central de Redes!`
        },
        {
          speaker: cast.heroUpper,
          char: cast.heroKey,
          text: 'Minha rota tá traçada e minha conexão tá no talo! Podem mandar o tráfego que for!'
        },
        {
          speaker: cast.guideUpper,
          char: cast.guideKey,
          text: `Mais veloz que fibra óptica, aqui estou eu! ${cast.heroName}: use 'Port Scan' para derrubar o Firewall deles e 'Estabilizar Rota' se o Ping subir. Aí detone na 'Conexão Fibra'!`
        },
        {
          speaker: 'DUDU & ALISSON',
          char: 'dudu',
          char2: 'alisson',
          text: 'Comutadores ligados e pacotes na fila! Vamos ver se você não perde conexão!'
        }
      ],
      winText: 'Conexão de fibra cristalina, zero pacotes perdidos e latência mínima! Você dominou a rede. Receba a Insígnia da Conexão!'
    }
  };
  return table[area];
}
