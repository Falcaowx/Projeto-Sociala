/* ==========================================================================
   4. DEFINIÇÃO DOS MAPAS (CASA -> RUA -> ESCOLA COMPLETA COM CORREDORES E SALAS)
========================================================================== */
// Códigos de Tiles:
// 0: Piso livre
// 1: Parede / Árvore / Muro sólido
// 2: Grama / Floreira decorativa (andável)
// 3: Mobília / Bancada / Balcão / Armários sólidos
// 4: Porta / Escada / Tapete de transição
// 5: Placa / Pôster sólido (interagível)
// 6: Caminho / Faixa vermelha da marquise
// 8: Árvore / Palmeira grande
// 9: Asfalto da Rua (andável)
// 10: Chuveiro / Box do Banheiro (interagível)
// 11: Bancos de alvenaria / mesas do refeitório (sólido)

export const MAPS = {
  // 1. CASA DO JOGADOR (Esquerda: Quarto Indie | Direita: Banheiro)
  house: {
    theme: 'house',
    grid: [
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,3,3,0,0,0,0,0,1,10,10,0,0,3,1],
      [1,3,3,0,0,0,0,0,1,10,10,0,0,0,1],
      [1,0,0,0,0,0,0,0,1,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,1,0,0,0,0,3,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,3,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,3,0,0,0,0,0,0,1,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,1,0,0,0,0,0,1],
      [1,1,1,4,1,1,1,1,1,1,1,1,1,1,1]
    ],
    labels: [
      { text: '🚪 SAIR P/ RUA', x: 3, y: 9.2, color: '#fde047' },
      { text: '🚿 BANHEIRO', x: 11, y: 0.6, color: '#38bdf8' }
    ],
    portals: [
      { x: 3, y: 9, to: 'street', tx: 2, ty: 4, dir: 'down', requiresShower: true }
    ],
    entities: [
      {
        id: 'poster_pinkfloyd',
        type: 'poster',
        title: 'PÔSTER: PINK FLOYD',
        x: 4,
        y: 1,
        text: 'Um pôster clássico do prisma de "The Dark Side of the Moon" (Pink Floyd) na parede do quarto.'
      },
      {
        id: 'poster_nirvana',
        type: 'poster',
        title: 'PÔSTER: NIRVANA',
        x: 5,
        y: 1,
        text: 'Pôster vintage do álbum "Nevermind" do Nirvana ao lado de discos de vinil empilhados.'
      },
      {
        id: 'poster_radiohead',
        type: 'poster',
        title: 'PÔSTER: RADIOHEAD',
        x: 6,
        y: 1,
        text: 'Arte minimalista de "OK Computer" (Radiohead) com luzes LED roxas em volta.'
      },
      {
        id: 'indie_guitar',
        type: 'sign',
        title: 'GUITARRA & VITROLA',
        x: 1,
        y: 6,
        text: 'Uma guitarra Fender Jazzmaster encostada perto de uma vitrola indie tocando lo-fi.'
      },
      {
        id: 'bed_note',
        type: 'sign',
        title: 'CAMA BAGUNÇADA',
        x: 2,
        y: 2,
        text: 'Você acabou de acordar com o canto dos galos! Melhor ir ao banheiro à direita tomar um banho.'
      },
      {
        id: 'shower_box',
        type: 'shower',
        x: 10,
        y: 2
      }
    ]
  },

  // 2. RUA A CAMINHO DA EEEP JAIME ALENCAR
  street: {
    theme: 'street',
    grid: [
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,1,4,1,1,1,4,1,1,1,4,4,1,1,1],
      [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
      [9,9,9,9,9,9,9,9,9,9,9,9,9,9,9],
      [9,9,9,9,9,9,9,9,9,9,9,9,9,9,9],
      [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
      [1,8,1,8,1,8,1,8,1,8,1,8,1,8,1]
    ],
    labels: [
      { text: '🏠 CASA', x: 2, y: 2.7, color: '#fde047' },
    ],
    portals: [
      { x: 2, y: 3, to: 'house', tx: 3, ty: 8, dir: 'up' },
      { x: 6, y: 3, to: 'restaurant', tx: 7, ty: 8, dir: 'up' },
      { x: 11, y: 3, to: 'courtyard', tx: 7, ty: 8, dir: 'up' }
    ],
    entities: [
      { id: 'gta_michael', type: 'gta', who: 'michael', x: 1, y: 5, char: 'michael' },
      { id: 'gta_franklin', type: 'gta', who: 'franklin', x: 2, y: 5, char: 'franklin' },
      { id: 'gta_trevor', type: 'gta', who: 'trevor', x: 3, y: 5, char: 'trevor' },
      { id: 'micael_jaquison', type: 'micael', x: 8, y: 8, char: 'micael' },
      {
        id: 'school_facade_sign',
        type: 'sign',
        title: 'FACHADA — EDUCAÇÃO PROFISSIONAL',
        x: 12,
        y: 4,
        text: 'EEEP JAIME ALENCAR DE OLIVEIRA — Educação Profissional. Entre pelo portão verde para conhecer o campus!'
      }
    ]
  },

  // 3. RESTAURANTE "ARRIBA SR CARLOS"
  restaurant: {
    theme: 'restaurant',
    grid: [
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,3,3,3,3,3,3,3,3,3,3,3,3,3,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,3,3,3,3,3,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,3,3,0,0,0,0,0,0,0,3,3,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,3,3,0,0,0,0,0,0,0,3,3,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,1,1,1,1,1,1,4,1,1,1,1,1,1,1]
    ],
    labels: [
      { text: '🌮 ARRIBA SR CARLOS', x: 7, y: 0.7, color: '#fde047' },
      { text: 'SAÍDA RUA', x: 7, y: 9.2, color: '#fff' }
    ],
    portals: [
      { x: 7, y: 9, to: 'street', tx: 6, ty: 4, dir: 'down' }
    ],
    entities: [
      { id: 'david_npc', type: 'david', name: 'David', x: 7, y: 2, char: 'david' },
      {
        id: 'menu_board',
        type: 'sign',
        title: 'CARDÁPIO MEXICANO',
        x: 2,
        y: 2,
        text: 'ESPECIAL DA CASA: Super Burrito Californiano! Garante energia máxima e +1.1x de velocidade permanente!'
      }
    ]
  },

  // 4. PÁTIO CENTRAL DA ESCOLA (Inspirado no JSON: piso intertravado, faixas vermelhas, bancos com palmeiras e acessos aos corredores e refeitório)
  courtyard: {
    theme: 'courtyard',
    grid: [
      [1,1,1,1,1,1,4,4,4,1,1,1,1,1,1],
      [1,6,6,6,6,6,6,6,6,6,6,6,6,6,1],
      [1,6,0,0,0,0,0,0,0,0,0,0,0,6,1],
      [1,6,0,11,8,0,0,0,0,0,8,11,0,6,1],
      [4,6,0,11,11,0,0,0,0,0,11,11,0,6,4],
      [4,6,0,0,0,0,0,0,0,0,0,0,0,6,4],
      [1,6,0,11,8,0,0,0,0,0,8,11,0,6,1],
      [1,6,0,11,11,0,0,0,0,0,11,11,0,6,1],
      [1,6,6,6,6,6,6,6,6,6,6,6,6,6,1],
      [1,1,1,1,1,1,1,4,1,1,1,1,1,1,1]
    ],
    labels: [
      { text: '🏛️ ALA DE SALAS (TÉRREO)', x: 7, y: 0.6, color: '#fde047' },
      { text: '🍽️ REFEITÓRIO', x: 1.5, y: 4.5, color: '#fb923c' },
      { text: '📚 BIBLIOTECA', x: 12.5, y: 4.5, color: '#c084fc' },
      { text: '🚪 RUA', x: 7, y: 9.2, color: '#ffffff' }
    ],
    portals: [
      { x: 6, y: 0, to: 'corridor_1f', tx: 6, ty: 8, dir: 'up' },
      { x: 7, y: 0, to: 'corridor_1f', tx: 7, ty: 8, dir: 'up' },
      { x: 8, y: 0, to: 'corridor_1f', tx: 8, ty: 8, dir: 'up' },
      { x: 0, y: 4, to: 'cafeteria', tx: 13, ty: 4, dir: 'left' },
      { x: 0, y: 5, to: 'cafeteria', tx: 13, ty: 5, dir: 'left' },
      { x: 14, y: 4, to: 'library', tx: 1, ty: 4, dir: 'right' },
      { x: 14, y: 5, to: 'library', tx: 1, ty: 5, dir: 'right' },
      { x: 7, y: 9, to: 'street', tx: 11, ty: 4, dir: 'down' }
    ],
    entities: [
      { id: 'helena', type: 'guide', name: 'Helena', x: 7, y: 3, char: 'helena' },
      {
        id: 'patio_student_1',
        type: 'student',
        name: 'ALUNA BEATRIZ',
        x: 4,
        y: 5,
        char: 'npc',
        text: 'BEATRIZ: Bem-vindo ao pátio central da EEEP! Pelo corredor lá ao fundo você chega nas salas do térreo e na escada para o 2º andar!'
      },
      {
        id: 'patio_bench_info',
        type: 'sign',
        title: 'BANCO DO PÁTIO',
        x: 3,
        y: 3,
        text: 'Bancos quadrados de alvenaria branca com assento de madeira escura e palmeiras ornamentais no centro do pátio.'
      },
      {
        id: 'patio_extinguisher',
        type: 'sign',
        title: 'MAPA DO CAMPUS EEEP',
        x: 11,
        y: 3,
        text: 'TÉRREO: Refeitório (Oeste), Biblioteca (Leste), Manutenção e Administração (Corredor Norte). 2º ANDAR (Escada): Lab. Desenvolvimento e Central de Redes.'
      }
    ]
  },

  // 5. CORREDOR DO TÉRREO (Conecta Pátio -> Oficina de Manutenção, Sala de Administração e Escada para o 2º Andar)
  corridor_1f: {
    theme: 'corridor',
    grid: [
      [1,1,1,1,1,1,4,4,4,1,1,1,1,1,1],
      [1,3,3,0,0,0,6,6,6,0,0,0,3,3,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [4,0,0,0,0,0,0,0,0,0,0,0,0,0,4],
      [4,0,0,0,0,0,0,0,0,0,0,0,0,0,4],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,3,3,0,0,0,0,0,0,0,0,0,3,3,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,1,1,1,1,1,4,4,4,1,1,1,1,1,1]
    ],
    labels: [
      { text: '🪜 ESCADA 2º ANDAR', x: 7, y: 0.6, color: '#38bdf8' },
      { text: '🔧 MANUTENÇÃO', x: 1.8, y: 3.5, color: '#fb923c' },
      { text: '📊 ADMINISTRAÇÃO', x: 12.2, y: 3.5, color: '#fde047' },
      { text: '▼ PÁTIO CENTRAL', x: 7, y: 9.2, color: '#ffffff' }
    ],
    portals: [
      { x: 6, y: 0, to: 'corridor_2f', tx: 6, ty: 8, dir: 'up' },
      { x: 7, y: 0, to: 'corridor_2f', tx: 7, ty: 8, dir: 'up' },
      { x: 8, y: 0, to: 'corridor_2f', tx: 8, ty: 8, dir: 'up' },
      { x: 0, y: 3, to: 'manut', tx: 7, ty: 8, dir: 'up' },
      { x: 0, y: 4, to: 'manut', tx: 7, ty: 8, dir: 'up' },
      { x: 14, y: 3, to: 'adm', tx: 7, ty: 8, dir: 'up' },
      { x: 14, y: 4, to: 'adm', tx: 7, ty: 8, dir: 'up' },
      { x: 6, y: 9, to: 'courtyard', tx: 6, ty: 1, dir: 'down' },
      { x: 7, y: 9, to: 'courtyard', tx: 7, ty: 1, dir: 'down' },
      { x: 8, y: 9, to: 'courtyard', tx: 8, ty: 1, dir: 'down' }
    ],
    entities: [
      {
        id: 'c1_student',
        type: 'student',
        name: 'ALUNO PEDRO',
        x: 5,
        y: 4,
        char: 'npc',
        text: 'PEDRO: Aqui no térreo ficam a Oficina de Manutenção (esquerda) e a Sala de Administração (direita). Subindo a escada vermelha você chega nos labs de Desenvolvimento e Redes!'
      },
      {
        id: 'c1_lockers',
        type: 'sign',
        title: 'ARMÁRIOS & EXTINTOR',
        x: 2,
        y: 1,
        text: 'Fileira de armários escolares (lockers) cinzas e extintor de incêndio na parede branca com faixa vermelha.'
      }
    ]
  },

  // 6. CORREDOR DO 2º ANDAR (Guarda-corpos vermelhos, lockers e acesso ao Lab. Desenvolvimento e Central de Redes)
  corridor_2f: {
    theme: 'corridor2f',
    grid: [
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,3,3,3,0,0,5,0,5,0,0,3,3,3,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [4,0,0,0,0,0,0,0,0,0,0,0,0,0,4],
      [4,0,0,0,0,0,0,0,0,0,0,0,0,0,4],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,6,6,6,6,0,0,0,0,0,6,6,6,6,1],
      [1,1,1,1,1,0,0,0,0,0,1,1,1,1,1],
      [1,1,1,1,1,0,0,0,0,0,1,1,1,1,1],
      [1,1,1,1,1,1,4,4,4,1,1,1,1,1,1]
    ],
    labels: [
      { text: '💻 LAB. DESENVOLVIMENTO', x: 2.3, y: 3.5, color: '#60a5fa' },
      { text: '🌐 CENTRAL DE REDES', x: 12.1, y: 3.5, color: '#c084fc' },
      { text: '🪜 DESCER P/ TÉRREO', x: 7, y: 9.2, color: '#fde047' }
    ],
    portals: [
      { x: 0, y: 3, to: 'dev', tx: 7, ty: 8, dir: 'up' },
      { x: 0, y: 4, to: 'dev', tx: 7, ty: 8, dir: 'up' },
      { x: 14, y: 3, to: 'redes', tx: 7, ty: 8, dir: 'up' },
      { x: 14, y: 4, to: 'redes', tx: 7, ty: 8, dir: 'up' },
      { x: 6, y: 9, to: 'corridor_1f', tx: 6, ty: 1, dir: 'down' },
      { x: 7, y: 9, to: 'corridor_1f', tx: 7, ty: 1, dir: 'down' },
      { x: 8, y: 9, to: 'corridor_1f', tx: 8, ty: 1, dir: 'down' }
    ],
    entities: [
      {
        id: 'c2_student',
        type: 'student',
        name: 'ALUNA CAMILA',
        x: 9,
        y: 4,
        char: 'npc',
        text: 'CAMILA: Aqui do 2º andar dá para ver o pátio inteiro lá embaixo pelos corrimãos vermelhos! À esquerda fica o Lab de Desenvolvimento e à direita a Central de Redes.'
      },
      {
        id: 'c2_mural1',
        type: 'sign',
        title: 'MURAL DE PROJETOS DS',
        x: 6,
        y: 1,
        text: 'Exposição dos projetos integradores em React, TypeScript, Banco de Dados e Redes criados pelos alunos do 3º ano.'
      },
      {
        id: 'c2_mural2',
        type: 'sign',
        title: 'PASSARELA SUPERIOR',
        x: 8,
        y: 1,
        text: 'Corrimão tubular pintado de vermelho intenso com vista panorâmica para as palmeiras do pátio central.'
      }
    ]
  },

  // 7. REFEITÓRIO DA ESCOLA (Inspirado no JSON: estrutura metálica verde, cobogós, mesas claras com cadeiras turquesa e balcão de merenda)
  cafeteria: {
    theme: 'cafeteria',
    grid: [
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,3,3,3,3,3,3,3,0,0,3,3,3,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,11,11,11,0,0,11,11,11,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,4],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,4],
      [1,0,11,11,11,0,0,11,11,11,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
    ],
    labels: [
      { text: '🍲 BALCÃO DE MERENDA', x: 4, y: 0.6, color: '#fde047' },
      { text: 'PÁTIO ▶', x: 13.5, y: 4.5, color: '#4ade80' }
    ],
    portals: [
      { x: 14, y: 4, to: 'courtyard', tx: 1, ty: 4, dir: 'right' },
      { x: 14, y: 5, to: 'courtyard', tx: 1, ty: 5, dir: 'right' }
    ],
    entities: [
      {
        id: 'merendeira_npc',
        type: 'cafeteria_staff',
        name: 'TIA DA MERENDA',
        x: 4,
        y: 2,
        char: 'npc'
      },
      {
        id: 'cafeteria_student',
        type: 'student',
        name: 'ALUNO RAFAEL',
        x: 8,
        y: 5,
        char: 'npc',
        text: 'RAFAEL: O refeitório da EEEP é enorme! Tem paredes de cobogó para ventilar e a merenda daqui sempre recupera as energias antes das aulas práticas.'
      },
      {
        id: 'bebedouro_industrial',
        type: 'sign',
        title: 'BEBEDOURO INOX',
        x: 11,
        y: 1,
        text: 'Bebedouro industrial metálico geladinho ao lado da parede branca com faixa de azulejos vermelhos.'
      }
    ]
  },

  // 8. BIBLIOTECA & SALA DE ESTUDOS
  library: {
    theme: 'library',
    grid: [
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,3,3,0,3,3,0,3,3,0,3,3,0,0,1],
      [1,3,3,0,3,3,0,3,3,0,3,3,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [4,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [4,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,11,11,0,0,11,11,0,0,3,3,0,1],
      [1,0,0,11,11,0,0,11,11,0,0,3,3,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
    ],
    labels: [
      { text: '📚 ACERVO & ESTUDOS', x: 7, y: 0.6, color: '#c084fc' },
      { text: '◀ PÁTIO', x: 1.5, y: 4.5, color: '#4ade80' }
    ],
    portals: [
      { x: 0, y: 4, to: 'courtyard', tx: 13, ty: 4, dir: 'left' },
      { x: 0, y: 5, to: 'courtyard', tx: 13, ty: 5, dir: 'left' }
    ],
    entities: [
      {
        id: 'librarian_npc',
        type: 'student',
        name: 'BIBLIOTECÁRIA CLARA',
        x: 11,
        y: 5,
        char: 'npc',
        text: 'CLARA: Bem-vindo à Biblioteca! Aqui temos livros de Algoritmos, Arquitetura de Computadores, Administração e Redes para ajudar nos desafios dos Chefes!'
      },
      {
        id: 'book_clean_code',
        type: 'sign',
        title: 'ESTANTE DE COMPUTAÇÃO',
        x: 2,
        y: 2,
        text: 'Livros em destaque: "Código Limpo", "Redes de Computadores" e "Sistemas Operacionais Modernos".'
      }
    ]
  },

  // 9. SALA DE DESENVOLVIMENTO (2º Andar - Esquerda)
  dev: {
    theme: 'dev',
    areaKey: 'dev',
    grid: [
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,3,3,0,0,0,0,0,0,0,0,0,3,3,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,3,3,0,0,0,0,0,0,0,3,3,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,3,3,0,0,0,0,0,0,0,3,3,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,1,1,1,1,1,1,4,1,1,1,1,1,1,1]
    ],
    labels: [{ text: 'SAÍDA CORREDOR 2º', x: 7, y: 9.2, color: '#fff' }],
    portals: [{ x: 7, y: 9, to: 'corridor_2f', tx: 1, ty: 3, dir: 'right' }],
    entities: [
      { id: 'dev_m1', type: 'mission', area: 'dev', mNum: 1, name: 'Monitor de Bugs', x: 3, y: 5, char: 'npc' },
      { id: 'dev_m2', type: 'mission', area: 'dev', mNum: 2, name: 'Terminal Lógica', x: 11, y: 5, char: 'npc' },
      { id: 'dev_doom_pc', type: 'doom_pc', name: 'PC Retrô DOOM', x: 2, y: 1 },
      { id: 'dev_boss', type: 'boss', area: 'dev', name: 'Falcão & Alysson', x: 7, y: 2, char: 'falcao', char2: 'alysson' }
    ]
  },

  // 10. OFICINA DE MANUTENÇÃO (Térreo - Esquerda)
  manut: {
    theme: 'manut',
    areaKey: 'manut',
    grid: [
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,3,0,0,0,0,0,0,0,0,0,0,0,3,1],
      [1,3,0,0,0,0,0,0,0,0,0,0,0,3,1],
      [1,0,0,3,3,0,0,0,0,0,3,3,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,3,3,0,0,0,0,0,0,0,3,3,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,1,1,1,1,1,1,4,1,1,1,1,1,1,1]
    ],
    labels: [{ text: 'SAÍDA CORREDOR', x: 7, y: 9.2, color: '#fff' }],
    portals: [{ x: 7, y: 9, to: 'corridor_1f', tx: 1, ty: 3, dir: 'right' }],
    entities: [
      { id: 'manut_m1', type: 'mission', area: 'manut', mNum: 1, name: 'Bancada PC', x: 3, y: 5, char: 'npc' },
      { id: 'manut_m2', type: 'mission', area: 'manut', mNum: 2, name: 'Estação Térmica', x: 11, y: 5, char: 'npc' },
      { id: 'manut_boss', type: 'boss', area: 'manut', name: 'Igor & Leôncio', x: 7, y: 2, char: 'igor', char2: 'leoncio' }
    ]
  },

  // 11. SALA DE ADMINISTRAÇÃO (Térreo - Direita)
  adm: {
    theme: 'adm',
    areaKey: 'adm',
    grid: [
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,3,3,3,3,3,3,3,3,3,3,3,3,3,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,1,1,1,1,1,1,4,1,1,1,1,1,1,1]
    ],
    labels: [{ text: 'SAÍDA CORREDOR', x: 7, y: 9.2, color: '#fff' }],
    portals: [{ x: 7, y: 9, to: 'corridor_1f', tx: 13, ty: 3, dir: 'left' }],
    entities: [
      { id: 'adm_m1', type: 'mission', area: 'adm', mNum: 1, name: 'Analista Caixa', x: 4, y: 5, char: 'npc' },
      { id: 'adm_m2', type: 'mission', area: 'adm', mNum: 2, name: 'Quadro Kanban', x: 10, y: 5, char: 'npc' },
      { id: 'adm_boss', type: 'boss', area: 'adm', name: 'Maryanne & Wendila', x: 7, y: 2, char: 'maryanne', char2: 'wendila' },
      { id: 'adm_sofa', type: 'sofa', name: 'Sofá da Administração', x: 2, y: 6, w: 2, h: 1 }
    ]
  },

  // 12. CENTRAL DE REDES (2º Andar - Direita)
  redes: {
    theme: 'redes',
    areaKey: 'redes',
    grid: [
      [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
      [1,3,3,3,0,0,0,0,0,0,0,3,3,3,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,3,0,0,0,0,0,0,0,0,0,3,0,1],
      [1,0,3,0,0,0,0,0,0,0,0,0,3,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,3,3,0,0,0,0,0,0,0,3,3,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
      [1,1,1,1,1,1,1,4,1,1,1,1,1,1,1]
    ],
    labels: [{ text: 'SAÍDA CORREDOR 2º', x: 7, y: 9.2, color: '#fff' }],
    portals: [{ x: 7, y: 9, to: 'corridor_2f', tx: 13, ty: 3, dir: 'left' }],
    entities: [
      { id: 'redes_m1', type: 'mission', area: 'redes', mNum: 1, name: 'Rack de Cabos', x: 4, y: 5, char: 'npc' },
      { id: 'redes_m2', type: 'mission', area: 'redes', mNum: 2, name: 'Servidor Firewall', x: 10, y: 5, char: 'npc' },
      { id: 'redes_boss', type: 'boss', area: 'redes', name: 'Dudu & Alisson', x: 7, y: 2, char: 'dudu', char2: 'alisson' }
    ]
  }
};
