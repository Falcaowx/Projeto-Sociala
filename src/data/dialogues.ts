import type { CastInfo, CharacterDialogueId, CourseAreaKey, DialogueLine } from '../types/game';

/* ==========================================================================
   1. DIÁLOGOS DE INTRODUÇÃO, CASA E TRANSIÇÕES
========================================================================== */

export function getMorningIntroDialogue(cast: CastInfo): DialogueLine[] {
  return [
    {
      speaker: '🌅 AMANHECER — CÓ-CO-RO-CÓÓÓ!',
      char: cast.heroKey,
      text: 'Os galos estão cantando lá fora! Um novo dia começou no seu quarto.'
    },
    {
      speaker: cast.heroUpper,
      char: cast.heroKey,
      text: 'Bocejo... Hoje é dia de visitar a EEEP Jaime Alencar de Oliveira! Primeiro vou passar no banheiro ali à direita para tomar um banho (aperte A perto do chuveiro).'
    }
  ];
}

export function getShowerTakenDialogue(cast: CastInfo): DialogueLine[] {
  return [
    {
      speaker: 'CHUVEIRO',
      char: cast.heroKey,
      text: 'Splashhh! Banho tomado e energia 100% renovada! Agora você já está pronto para sair pela porta e ir para a EEEP!'
    }
  ];
}

export function getShowerPromptDialogue(cast: CastInfo): DialogueLine[] {
  return [
    {
      speaker: cast.heroUpper,
      char: cast.heroKey,
      text: 'Opa! Melhor eu ir no banheiro à direita tomar um banho antes de sair de casa!'
    }
  ];
}

export function getSchoolIntroDialogue(cast: CastInfo): DialogueLine[] {
  return [
    {
      speaker: cast.guideUpper,
      char: cast.guideKey,
      text: `Olá, ${cast.heroFullName}! Seja muito ${cast.welcomeWord.toLowerCase()} à EEEP Jaime Alencar de Oliveira!`
    },
    {
      speaker: cast.heroUpper,
      char: cast.heroKey,
      text: `Oi, ${cast.guideName}! Acabei de chegar pela rua para conhecer o curso de Desenvolvimento de Sistemas.`
    },
    {
      speaker: cast.guideUpper,
      char: cast.guideKey,
      text: 'Eu vou ser seu guia pelo campus! Temos 4 áreas incríveis: Desenvolvimento, Manutenção, Administração e Redes.'
    },
    {
      speaker: cast.guideUpper,
      char: cast.guideKey,
      text: 'Em cada sala, conclua as 2 missões práticas e derrote a dupla de Chefes para ganhar as 4 Insígnias. Fale comigo aqui no pátio sempre que precisar!'
    }
  ];
}

export function getContinueGameDialogue(cast: CastInfo): DialogueLine[] {
  return [
    {
      speaker: cast.guideUpper,
      char: cast.guideKey,
      text: `Jogo carregado com sucesso! ${cast.welcomeWord} de volta, ${cast.heroName}.`
    }
  ];
}

/* ==========================================================================
   2. DIÁLOGOS DE NPCS, OBJETOS E EASTER EGGS
========================================================================== */

export const GTA_DIALOGUE: DialogueLine[] = [
  {
    speaker: 'MICHAEL DE SANTA',
    char: 'michael',
    text: 'Inacreditável... Mais de dez anos carregando Los Santos nas costas, e agora a Rockstar troca a gente por esse casal novo, Lucia e Jason, lá em Vice City!'
  },
  {
    speaker: 'FRANKLIN CLINTON',
    char: 'franklin',
    text: 'Ah, qual é, Mike! A gente já fez nossa grana e viveu o topo. Deixa o Jason e a Lucia correrem atrás do corre deles agora — pelo menos ninguém mais liga pedindo favor toda hora!'
  },
  {
    speaker: 'TREVOR PHILIPS',
    char: 'trevor',
    text: 'LUCIA E JASON?! EU VOU INVADIR VICE CITY DE HELICÓPTERO E MOSTRAR QUEM É O VERDADEIRO PROTAGONISTA DESSA FRANQUIA!!'
  }
];

export const MICAEL_DIALOGUE: DialogueLine[] = [
  {
    speaker: 'MICAEL JAQUISON',
    char: 'micael',
    text: 'Hee-hee! Olá jovem! Eu sou o Micael Jaquison... Meu maior sonho sempre foi subir nos palcos do mundo inteiro e me tornar o Rei do Pop!'
  },
  {
    speaker: 'MICAEL JAQUISON',
    char: 'micael',
    text: 'Enquanto treino meu Moonwalk aqui na calçada, te desejo boa sorte lá na escola! Shamone!'
  }
];

export function getDavidDialogue(stage: 'first' | 'hasBurrito' | 'active', cast: CastInfo): DialogueLine[] {
  if (stage === 'first') {
    return [
      {
        speaker: 'DAVID — ARRIBA SR CARLOS',
        char: 'david',
        text: `¡Hola, ${cast.heroName}! Bem-vindo ao Arriba Sr Carlos! Eu sou o David.`
      },
      {
        speaker: 'DAVID — ARRIBA SR CARLOS',
        char: 'david',
        text: 'Toma aqui por conta da casa o nosso lendário SUPER BURRITO CALIFORNIANO! Você pode comer quando quiser pelo botão [🌯 COMER] lá em cima — ele te dá 1,1x de velocidade por tempo ilimitado!'
      }
    ];
  }
  if (stage === 'hasBurrito') {
    return [
      {
        speaker: 'DAVID — ARRIBA SR CARLOS',
        char: 'david',
        text: 'O Super Burrito Californiano já está com você! Clique no botão [🌯 COMER] no topo da tela para ativar seus 1,1x de velocidade ilimitados!'
      }
    ];
  }
  return [
    {
      speaker: 'DAVID — ARRIBA SR CARLOS',
      char: 'david',
      text: 'Dá pra ver que o Super Burrito Californiano já bateu! Você está voando baixo com 1,1x de velocidade!'
    }
  ];
}

export function getBurritoDialogue(alreadyActive: boolean, cast: CastInfo): DialogueLine[] {
  if (alreadyActive) {
    return [
      {
        speaker: 'SUPER BURRITO CALIFORNIANO',
        char: cast.heroKey,
        text: 'O poder do Super Burrito Californiano do Arriba Sr Carlos já está ativo! Sua velocidade está em 1,1x ilimitada!'
      }
    ];
  }
  return [
    {
      speaker: cast.heroUpper,
      char: cast.heroKey,
      text: 'Nham! Esse Super Burrito Californiano do David é bom demais! Sinto minha velocidade aumentar em 1,1x permanentemente!'
    }
  ];
}

export function getCafeteriaDialogue(staffName: string, cast: CastInfo): DialogueLine[] {
  return [
    {
      speaker: staffName,
      char: 'npc',
      text: `Bom apetite, ${cast.heroName}! Servi um prato reforçado do refeitório da EEEP. Sua energia foi 100% restaurada!`
    }
  ];
}

export function getSofaDialogue(isDamaged: boolean, cast: CastInfo): DialogueLine[] {
  if (isDamaged) {
    return [
      {
        speaker: 'SOFÁ DA ADMINISTRAÇÃO',
        char: cast.heroKey,
        text: 'Você se acomoda no macio e elegante sofá de couro vermelho da Administração. O descanso revitalizou suas forças!'
      },
      {
        speaker: 'SISTEMA',
        char: cast.heroKey,
        text: '✨ Seu HP foi totalmente recuperado (100 HP)!'
      }
    ];
  }
  return [
    {
      speaker: 'SOFÁ DA ADMINISTRAÇÃO',
      char: cast.heroKey,
      text: 'Um clássico e aconchegante sofá de couro vermelho com manta listrada e capitonê. Um lugar perfeito para reuniões e descanso na Gestão!'
    }
  ];
}

export function getDoomPcDialogue(cast: CastInfo): DialogueLine[] {
  return [
    {
      speaker: 'PC RETRÔ DO LABORATÓRIO',
      char: cast.heroKey,
      text: 'Alguém deixou um terminal MS-DOS aberto rodando DOOM.EXE (1993) nesse computador!'
    }
  ];
}

/* ==========================================================================
   3. DIÁLOGOS DO GUIA (CAMPUS, HP E CONTRATO)
========================================================================== */

export function getGuidePhoneDialogue(cast: CastInfo): DialogueLine[] {
  return [
    {
      speaker: cast.guideUpper,
      char: cast.guideKey,
      text: `Ligação rápida pelo celular: "Oi, ${cast.heroName}! Estou te esperando no Pátio Central da EEEP Jaime Alencar de Oliveira. Siga pela rua até o portão da escola!"`
    }
  ];
}

export function getGuideContractDialogue(cast: CastInfo): DialogueLine[] {
  return [
    {
      speaker: cast.guideUpper,
      char: cast.guideKey,
      text: `${cast.heroName}!! Você conseguiu! Conquistou as 4 Insígnias da EEEP Jaime Alencar de Oliveira!`
    },
    {
      speaker: cast.heroUpper,
      char: cast.heroKey,
      text: `${cast.guideName}, quero muito te agradecer! Sem a sua orientação e suas dicas em cada área, eu não teria conseguido vencer todos os chefes.`
    },
    {
      speaker: cast.heroUpper,
      char: cast.heroKey,
      text: 'Vim conhecer a escola hoje, e agora tenho certeza absoluta de que quero fazer Desenvolvimento de Sistemas aqui!'
    },
    {
      speaker: cast.guideUpper,
      char: cast.guideKey,
      text: `Que alegria ver você mandar tão bem, ${cast.heroName}! Falcão, Alysson, Igor, Leôncio, Maryanne, Wendila, Dudu e Alisson já aprovaram sua entrada.`
    },
    {
      speaker: cast.guideUpper,
      char: cast.guideKey,
      text: 'Aqui está o Contrato Oficial de Matrícula do curso. Basta assinar para oficializar seu lugar na Jaime Alencar!'
    }
  ];
}

export function getGuideSignedDialogue(cast: CastInfo): DialogueLine[] {
  return [
    {
      speaker: cast.guideUpper,
      char: cast.guideKey,
      text: `${cast.welcomeWord} oficialmente ao curso de Desenvolvimento de Sistemas, ${cast.heroName}! Sua energia está 100% restaurada.`
    }
  ];
}

export function getGuideStatusDialogue(cast: CastInfo, earned: number, names: string[]): DialogueLine[] {
  return [
    {
      speaker: cast.guideUpper,
      char: cast.guideKey,
      text: `Oi, ${cast.heroName}! Restaurei seu HP para 100% (tipo um Centro Pokémon!).`
    },
    {
      speaker: cast.guideUpper,
      char: cast.guideKey,
      text: `Você já tem ${earned}/4 Insígnias. Ainda faltam: ${names.join(', ')}.`
    },
    {
      speaker: cast.guideUpper,
      char: cast.guideKey,
      text: 'No corredor do térreo ficam Manutenção e Administração; subindo a escada para o 2º andar ficam Desenvolvimento e Redes!'
    }
  ];
}

/* ==========================================================================
   4. DIÁLOGOS DE MISSÕES PRÁTICAS
========================================================================== */

export const MISSION_ALREADY_DONE_DIALOGUE: DialogueLine[] = [
  {
    speaker: 'MONITOR',
    char: 'npc',
    text: 'Você já completou esta missão com perfeição! Pode avançar para o próximo desafio.'
  }
];

export function getMissionIntroDialogue(area: string, mNum: number, cast: CastInfo): DialogueLine[] {
  const isHelena = cast.heroKey === 'helena';
  const table: Record<string, Record<number, DialogueLine[]>> = {
    dev: {
      1: [
        {
          speaker: 'MONITOR DE CÓDIGO',
          char: 'npc',
          text: `E aí, ${cast.heroName}! Nosso script em JavaScript quebrou e está dando tela vermelha de erro no console!`
        },
        {
          speaker: 'MONITOR DE CÓDIGO',
          char: 'npc',
          text: 'Preciso da sua atenção: analise as 3 instruções com defeito e aponte a correção certa para o código compilar!'
        }
      ],
      2: [
        {
          speaker: 'MONITORA DE ALGORITMOS',
          char: 'npc',
          text: `${isHelena ? 'Bem-vinda' : 'Bem-vindo'} ao Terminal de Lógica, ${cast.heroName}! Um bom desenvolvedor pensa na sequência antes de sair digitando.`
        },
        {
          speaker: 'MONITORA DE ALGORITMOS',
          char: 'npc',
          text: 'Coloque as 5 etapas do algoritmo na ordem correta para calcular a média e emitir o resultado da aprovação!'
        }
      ]
    },
    manut: {
      1: [
        {
          speaker: 'MONITOR DA BANCADA',
          char: 'npc',
          text: `Cuidado onde pisa, ${cast.heroName}! Tem parafuso, cabo e componente espalhado por toda a bancada.`
        },
        {
          speaker: 'MONITOR DA BANCADA',
          char: 'npc',
          text: 'O Leôncio pediu para montar este PC: clique no Componente à esquerda e depois no Slot correspondente na Placa-Mãe!'
        }
      ],
      2: [
        {
          speaker: 'MONITORA TÉRMICA',
          char: 'npc',
          text: 'Alerta vermelho! Esse processador está fervendo a 95°C porque a poeira entupiu as aletas do cooler!'
        },
        {
          speaker: 'MONITORA TÉRMICA',
          char: 'npc',
          text: 'Clique rápido nos focos de poeira e calor antes que o tempo esgote para baixar a temperatura abaixo de 45°C!'
        }
      ]
    },
    adm: {
      1: [
        {
          speaker: 'MONITOR FINANCEIRO',
          char: 'npc',
          text: `Planilhas a postos, ${cast.heroName}! A Maryanne não admite furos nas contas nem decisões sem planejamento financeiro.`
        },
        {
          speaker: 'MONITOR FINANCEIRO',
          char: 'npc',
          text: 'Analise cada cenário de receita e despesa e mantenha nosso saldo final de caixa acima de R$ 1.200!'
        }
      ],
      2: [
        {
          speaker: 'MONITORA DE GESTÃO',
          char: 'npc',
          text: 'O caos corporativo ameaça a sala! Demandas e tarefas estão chegando de todos os lados sem prioridade.'
        },
        {
          speaker: 'MONITORA DE GESTÃO',
          char: 'npc',
          text: 'Classifique cada tarefa com agilidade na coluna certa do Kanban: Urgente (fazer agora), Planejar (backlog) ou Concluído!'
        }
      ]
    },
    redes: {
      1: [
        {
          speaker: 'MONITOR DE REDES',
          char: 'npc',
          text: `Fala, ${cast.heroName}! Sem cabeamento estruturado e conector bem feito, não existe internet no campus!`
        },
        {
          speaker: 'MONITOR DE REDES',
          char: 'npc',
          text: 'Conecte os 4 pares de fios na ordem correta da norma técnica: Verde, Laranja, Azul e Marrom!'
        }
      ],
      2: [
        {
          speaker: 'MONITORA DE FIREWALL',
          char: 'npc',
          text: 'Atenção imediata! Nosso gateway está sob bombardeio de pacotes maliciosos tentando invadir o servidor da escola!'
        },
        {
          speaker: 'MONITORA DE FIREWALL',
          char: 'npc',
          text: 'Clique com precisão nos pacotes vermelhos (Malware) para bloqueá-los, mas deixe o tráfego verde (HTTP seguro) passar!'
        }
      ]
    }
  };
  return table[area]?.[mNum] || [];
}

export function getMissionCompleteDialogue(
  areaName: string,
  bosses: string,
  mNum: number,
  bothDone: boolean,
  cast: CastInfo
): DialogueLine[] {
  return [
    {
      speaker: cast.guideUpper,
      char: cast.guideKey,
      text: bothDone
        ? `Mandou muito bem, ${cast.heroName}! Você concluiu as 2 missões de ${areaName}! Agora os Chefes ${bosses} estão prontos para a batalha no fundo da sala!`
        : `Missão ${mNum} concluída com sucesso, ${cast.heroName}! Agora faça a outra missão desta sala para desafiar os Chefes!`
    }
  ];
}

/* ==========================================================================
   5. DIÁLOGOS DE CHEFES E BATALHAS
========================================================================== */

export function getBossPreMissionDialogue(area: string, cast: CastInfo): DialogueLine[] {
  const table: Record<string, DialogueLine[]> = {
    dev: [
      {
        speaker: 'FALCÃO',
        char: 'falcao',
        text: 'Alysson, quem subiu commit direto na branch principal numa sexta-feira às 18h sem rodar os testes?!'
      },
      {
        speaker: 'ALYSSON',
        char: 'alysson',
        text: `Não olha pra mim, na minha máquina funcionava! Opa... e aí, ${cast.heroName}! Veio pro desafio de Dev?`
      },
      {
        speaker: 'FALCÃO',
        char: 'falcao',
        text: 'Antes de enfrentar os chefes da programação, vá até os monitores caçar os 3 bugs e montar a sequência lógica do algoritmo!'
      }
    ],
    manut: [
      {
        speaker: 'LEÔNCIO',
        char: 'leoncio',
        text: 'CARALHO, DALISON! ONDE TU ENFIOU A PORRA DA PASTA TÉRMICA?! Eu precisava dessa pasta pra ontem, o processador vai torrar!!'
      },
      {
        speaker: 'IGOR',
        char: 'igor',
        text: `Calma, Leôncio, respira fundo... Olha ali, a visitante ${cast.heroName} acabou de entrar na Oficina.`
      },
      {
        speaker: 'LEÔNCIO',
        char: 'leoncio',
        text: 'Argh... foi mal pelo estresse! Mas se você quer a Insígnia do Hardware, primeiro monte o PC e faça a limpeza térmica com os monitores da bancada!'
      }
    ],
    adm: [
      {
        speaker: 'MARYANNE',
        char: 'maryanne',
        text: 'Olha só a harmonia dessas células perfeitamente alinhadas! São quadrados com propósito, Wendila! Pura arte administrativa!'
      },
      {
        speaker: 'WENDILA',
        char: 'wendila',
        text: `Maryanne, controla a empolgação com o Excel! A nova aluna ${cast.heroName} está nos observando.`
      },
      {
        speaker: 'MARYANNE',
        char: 'maryanne',
        text: 'Uma futura administradora! Adorei! Mas antes de desafiar nosso orçamento, mostre que domina o Fluxo de Caixa e o Kanban com nossos monitores!'
      }
    ],
    redes: [
      {
        speaker: 'ALISSON',
        char: 'alisson',
        text: 'Dudu, a latência do gateway explodiu pra 400ms! Certeza que alguém conectou um cabo em loop no switch do rack!'
      },
      {
        speaker: 'DUDU',
        char: 'dudu',
        text: `Loop nada, é broadcast storm! Mas espera aí... olá, ${cast.heroName}! Chegou bem na hora do tráfego pesado.`
      },
      {
        speaker: 'DUDU & ALISSON',
        char: 'dudu',
        char2: 'alisson',
        text: 'Quer disputar a Insígnia da Conexão? Primeiro ajude nossa equipe a crimpar os cabos no padrão e blindar o servidor Firewall!'
      }
    ]
  };
  return table[area] || [];
}

export function getBossDefeatedDialogue(bossName: string, heroName: string): DialogueLine[] {
  return [
    {
      speaker: bossName,
      text: `Você já venceu nosso desafio e conquistou nossa Insígnia! Parabéns, ${heroName}!`
    }
  ];
}

export function getBattleVictoryDialogue(
  data: { name: string; char1: string; char2?: string; winText: string },
  badgeName: string,
  earned: number,
  cast: CastInfo
): DialogueLine[] {
  const lines: DialogueLine[] = [
    {
      speaker: data.name,
      char: data.char1,
      char2: data.char2,
      text: data.winText
    },
    {
      speaker: cast.heroUpper,
      char: cast.heroKey,
      text: `Consegui a ${badgeName}! (${earned}/4 Insígnias)`
    }
  ];
  if (earned === 4) {
    lines.push({
      speaker: cast.guideUpper,
      char: cast.guideKey,
      text: `${cast.heroName}, você conquistou TODAS as 4 Insígnias! Volte ao Pátio Central e venha falar comigo para assinar o seu contrato!`
    });
  }
  return lines;
}

export function getBattleDefeatDialogue(cast: CastInfo): DialogueLine[] {
  return [
    {
      speaker: cast.guideUpper,
      char: cast.guideKey,
      text: `Quase lá, ${cast.heroName}! Eu restaurei suas energias. Respire fundo, use a mecânica especial da sala a seu favor e tente novamente!`
    }
  ];
}

export interface CharacterDialogueContext {
  stage?: 'first' | 'hasBurrito' | 'active';
  guideStage?: 'phone' | 'contract' | 'signed' | 'status';
  earned?: number;
  names?: string[];
  staffName?: string;
  area?: CourseAreaKey;
  missionNumber?: 1 | 2;
  bossName?: string;
}

export function getDialogueById(
  dialogueId: CharacterDialogueId,
  cast: CastInfo,
  context: CharacterDialogueContext = {}
): DialogueLine[] {
  switch (dialogueId) {
    case 'gta':
      return GTA_DIALOGUE;
    case 'micael':
      return MICAEL_DIALOGUE;
    case 'david':
      if (!context.stage) throw new Error('David dialogue requires a stage.');
      return getDavidDialogue(context.stage, cast);
    case 'cafeteria-staff':
      if (!context.staffName) throw new Error('Cafeteria dialogue requires the staff member name.');
      return getCafeteriaDialogue(context.staffName, cast);
    case 'student-beatriz':
      return [{
        speaker: 'ALUNA BEATRIZ',
        char: 'npc',
        text: 'BEATRIZ: Bem-vindo ao pátio central da EEEP! Pelo corredor lá ao fundo você chega nas salas do térreo e na escada para o 2º andar!'
      }];
    case 'student-pedro':
      return [{
        speaker: 'ALUNO PEDRO',
        char: 'npc',
        text: 'PEDRO: Aqui no térreo ficam a Oficina de Manutenção (esquerda) e a Sala de Administração (direita). Subindo a escada vermelha você chega nos labs de Desenvolvimento e Redes!'
      }];
    case 'student-camila':
      return [{
        speaker: 'ALUNA CAMILA',
        char: 'npc',
        text: 'CAMILA: Aqui do 2º andar dá para ver o pátio inteiro lá embaixo pelos corrimãos vermelhos! À esquerda fica o Lab de Desenvolvimento e à direita a Central de Redes.'
      }];
    case 'student-rafael':
      return [{
        speaker: 'ALUNO RAFAEL',
        char: 'npc',
        text: 'RAFAEL: O refeitório da EEEP é enorme! Tem paredes de cobogó para ventilar e a merenda daqui sempre recupera as energias antes das aulas práticas.'
      }];
    case 'student-clara':
      return [{
        speaker: 'BIBLIOTECÁRIA CLARA',
        char: 'npc',
        text: 'CLARA: Bem-vindo à Biblioteca! Aqui temos livros de Algoritmos, Arquitetura de Computadores, Administração e Redes para ajudar nos desafios dos Chefes!'
      }];
    case 'mission-intro':
      if (!context.area || !context.missionNumber) {
        throw new Error('Mission dialogue requires an area and mission number.');
      }
      return getMissionIntroDialogue(context.area, context.missionNumber, cast);
    case 'boss-pre-mission':
      if (!context.area) throw new Error('Boss dialogue requires an area.');
      return getBossPreMissionDialogue(context.area, cast);
    case 'boss-defeated':
      if (!context.bossName) throw new Error('Defeated boss dialogue requires the boss name.');
      return getBossDefeatedDialogue(context.bossName, cast.heroName);
    case 'guide':
      if (!context.guideStage) throw new Error('Guide dialogue requires an interaction stage.');
      if (context.guideStage === 'phone') return getGuidePhoneDialogue(cast);
      if (context.guideStage === 'contract') return getGuideContractDialogue(cast);
      if (context.guideStage === 'signed') return getGuideSignedDialogue(cast);
      if (context.earned === undefined || !context.names) {
        throw new Error('Guide status dialogue requires earned badges and remaining area names.');
      }
      return getGuideStatusDialogue(cast, context.earned, context.names);
  }
}
