import { Sound } from './systems/Sound';
import { DialogueSystem } from './systems/DialogueSystem';
import { SaveSystem } from './systems/SaveSystem';
import { InputSystem } from './systems/InputSystem';

const gameApi = (() => {
  'use strict';

  const TILE = 32;
  const COLS = 15;
  const ROWS = 10;
  const BASE_PLAYER_SPEED = 2.4;
  const CANVAS_WIDTH = 480;
  const CANVAS_HEIGHT = 320;

  function showSaveNotice() {
    const el = document.getElementById('saveToast');
    if (!el) return;
    el.classList.add('visible');
    clearTimeout(el._timer);
    el._timer = setTimeout(() => {
      el.classList.remove('visible');
    }, 1800);
  }

  /* ==========================================================================
     2. ESTADO GLOBAL DO JOGO E ELENCO DINÂMICO
  ========================================================================== */
  const state = {
    mode: 'title', // title | charSelect | explore | dialogue | minigame | battle | contract | hof
    playerChar: 'lucas', // 'lucas' | 'helena'
    currentMap: 'house',
    introSeen: false,
    schoolIntroSeen: false,
    showered: false,
    hasBurrito: false,
    burritoActive: false,
    contractSigned: false,
    player: {
      x: 3 * TILE + 5,
      y: 3 * TILE + 5,
      w: 22,
      h: 22,
      dir: 'down',
      frame: 0,
      stepTimer: 0,
      hp: 100,
      maxHp: 100
    },
    progress: {
      dev: { m1: false, m2: false, boss: false },
      manut: { m1: false, m2: false, boss: false },
      adm: { m1: false, m2: false, boss: false },
      redes: { m1: false, m2: false, boss: false }
    },
  };

  /* ==========================================================================
     SISTEMA DE PERSISTÊNCIA LOCAL (LOCALSTORAGE) COM AUTO-SAVE
  ========================================================================== */
  const Storage = new SaveSystem(
    () => ({
      playerChar: state.playerChar,
      progress: state.progress,
      contractSigned: state.contractSigned,
      introSeen: state.introSeen,
      schoolIntroSeen: state.schoolIntroSeen,
      showered: state.showered,
      hasBurrito: state.hasBurrito,
      burritoActive: state.burritoActive,
      currentMap: state.currentMap,
      player: {
        x: Math.round(state.player.x),
        y: Math.round(state.player.y),
        dir: state.player.dir,
        hp: state.player.hp,
        maxHp: state.player.maxHp
      },
      savedAt: Date.now()
    }),
    (data) => {
      if (data.playerChar === 'lucas' || data.playerChar === 'helena') {
        state.playerChar = data.playerChar;
      }
      state.progress = data.progress;
      state.contractSigned = !!data.contractSigned;
      state.introSeen = !!data.introSeen;
      state.schoolIntroSeen = !!data.schoolIntroSeen;
      state.showered = !!data.showered;
      state.hasBurrito = !!data.hasBurrito;
      state.burritoActive = !!data.burritoActive;
      if (data.currentMap && MAPS[data.currentMap]) {
        state.currentMap = data.currentMap;
      }
      if (data.player) {
        state.player.x = data.player.x ?? state.player.x;
        state.player.y = data.player.y ?? state.player.y;
        state.player.dir = data.player.dir ?? state.player.dir;
        state.player.hp = data.player.hp ?? 100;
        state.player.maxHp = data.player.maxHp ?? 100;
      }
      syncCharacterUI();
    },
    showSaveNotice
  );

  function getCast() {
    if (state.playerChar === 'lucas') {
      return {
        heroKey: 'lucas',
        heroName: 'Lucas',
        heroFullName: 'Lucas Ferreira',
        heroUpper: 'LUCAS',
        heroRoleLabel: 'NOVO ALUNO DS',
        studentWord: 'aluno',
        welcomeWord: 'Bem-vindo',
        guideKey: 'helena',
        guideName: 'Helena',
        guideFullName: 'Helena',
        guideUpper: 'HELENA',
        guidePrep: 'com a Helena'
      };
    }
    return {
      heroKey: 'helena',
      heroName: 'Helena',
      heroFullName: 'Helena',
      heroUpper: 'HELENA',
      heroRoleLabel: 'NOVA ALUNA DS',
      studentWord: 'aluna',
      welcomeWord: 'Bem-vinda',
      guideKey: 'lucas',
      guideName: 'Lucas',
      guideFullName: 'Lucas Ferreira',
      guideUpper: 'LUCAS',
      guidePrep: 'com o Lucas'
    };
  }

  const AREA_INFO = {
    house: { name: 'CASA — QUARTO INDIE & BANHEIRO', color: '#8b5cf6' },
    street: { name: 'RUA — CAMINHO PARA A EEEP', color: '#0284c7' },
    restaurant: { name: 'RESTAURANTE ARRIBA SR CARLOS', color: '#ea580c' },
    courtyard: { name: 'PÁTIO CENTRAL — EEEP JAIME ALENCAR', color: '#16a34a' },
    corridor_1f: { name: 'CORREDOR TÉRREO — ALA DE SALAS', color: '#0f766e' },
    corridor_2f: { name: '2º ANDAR — CORREDOR DOS LABS', color: '#1d4ed8' },
    cafeteria: { name: 'REFEITÓRIO & ÁREA DE CONVIVÊNCIA', color: '#d97706' },
    library: { name: 'BIBLIOTECA & SALA DE ESTUDOS', color: '#7c3aed' },
    dev: { name: 'LAB. DESENVOLVIMENTO (2º ANDAR)', color: '#2563eb', badge: 'Insígnia do Código', bosses: 'Falcão & Alysson Gabriel' },
    manut: { name: 'OFICINA DE MANUTENÇÃO (TÉRREO)', color: '#ea580c', badge: 'Insígnia do Hardware', bosses: 'Igor & Leôncio' },
    adm: { name: 'SALA DE ADMINISTRAÇÃO (TÉRREO)', color: '#ca8a04', badge: 'Insígnia da Gestão', bosses: 'Maryanne & Wendila' },
    redes: { name: 'CENTRAL DE REDES (2º ANDAR)', color: '#7c3aed', badge: 'Insígnia da Conexão', bosses: 'Dudu & Alisson Coelho' }
  };

  /* ==========================================================================
     3. RENDERIZADOR DE SPRITES PIXEL-ART (PERSONAGENS E RETRATOS)
  ========================================================================== */
  const CHAR_PALETTES = {
    helena: { hair: '#7c2d12', cap: '#facc15', skin: '#f6d2a8', shirt: '#ec4899', pants: '#312e81', accent: '#fde047' },
    lucas: { hair: '#1e1b4b', cap: '#dc2626', skin: '#f5cfa0', shirt: '#2563eb', pants: '#1e293b', accent: '#ffffff' },
    // Trio GTA V
    michael: { hair: '#334155', cap: '#475569', skin: '#f2c89c', shirt: '#1e293b', pants: '#0f172a', accent: '#94a3b8' },
    franklin: { hair: '#09090b', cap: '#16a34a', skin: '#7c4a2d', shirt: '#f8fafc', pants: '#1e3a8a', accent: '#22c55e' },
    trevor: { hair: '#78350f', cap: '#991b1b', skin: '#e6b88a', shirt: '#d6d3d1', pants: '#44403c', accent: '#dc2626' },
    // David (Arriba Sr Carlos - cabelos loiros e olhos verdes)
    david: { hair: '#facc15', cap: '#ea580c', skin: '#f8d5b0', shirt: '#f97316', pants: '#1e293b', accent: '#fde047', eye: '#16a34a' },
    // Micael Jaquison
    micael: { hair: '#09090b', cap: '#09090b', skin: '#f8e3d0', shirt: '#dc2626', pants: '#09090b', accent: '#facc15' },
    // Chefes das 4 áreas
    falcao: { hair: '#0f172a', cap: '#0284c7', skin: '#e6b88a', shirt: '#0f172a', pants: '#1e3a8a', accent: '#38bdf8' },
    alysson: { hair: '#3f2718', cap: '#1d4ed8', skin: '#f0c497', shirt: '#1e40af', pants: '#0f172a', accent: '#60a5fa' },
    igor: { hair: '#1c1917', cap: '#ea580c', skin: '#e8ba8c', shirt: '#c2410c', pants: '#292524', accent: '#fdba74' },
    leoncio: { hair: '#451a03', cap: '#f97316', skin: '#d8a574', shirt: '#44403c', pants: '#1c1917', accent: '#fb923c' },
    maryanne: { hair: '#450a0a', cap: '#eab308', skin: '#f5cfa0', shirt: '#a16207', pants: '#1f2937', accent: '#fef08a' },
    wendila: { hair: '#1f2937', cap: '#ca8a04', skin: '#e0ad7e', shirt: '#854d0e', pants: '#111827', accent: '#fde047' },
    dudu: { hair: '#0f172a', cap: '#7c3aed', skin: '#e8ba8c', shirt: '#5b21b6', pants: '#0f172a', accent: '#4ade80' },
    alisson: { hair: '#27272a', cap: '#6d28d9', skin: '#f2c89c', shirt: '#312e81', pants: '#09090b', accent: '#a78bfa' },
    npc: { hair: '#334155', cap: '#0ea5e9', skin: '#f2c89c', shirt: '#0f766e', pants: '#1e293b', accent: '#99f6e4' }
  };

  function drawPixelChar(ctx, x, y, size, charKey, dir = 'down', frame = 0) {
    const p = CHAR_PALETTES[charKey] || CHAR_PALETTES.npc;
    const u = size / 16;
    ctx.save();
    ctx.translate(x, y);

    // Sombra no chão
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(3 * u, 14 * u, 10 * u, 2 * u);

    const bob = frame % 2 === 1 ? -1 * u : 0;

    // Pernas animadas
    ctx.fillStyle = p.pants;
    const legL = frame % 2 === 1 ? 12 * u : 11 * u;
    const legR = frame % 2 === 1 ? 11 * u : 12 * u;
    ctx.fillRect(4 * u, legL, 3 * u, 3 * u);
    ctx.fillRect(9 * u, legR, 3 * u, 3 * u);

    // Meia branca do Micael Jaquison
    if (charKey === 'micael') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(4.5 * u, legL + 2 * u, 2 * u, 1 * u);
      ctx.fillRect(9.5 * u, legR + 2 * u, 2 * u, 1 * u);
    }

    // Corpo / Camisa
    ctx.fillStyle = p.shirt;
    ctx.fillRect(3 * u, 7 * u + bob, 10 * u, 5 * u);
    ctx.fillStyle = p.accent;
    ctx.fillRect(7 * u, 8 * u + bob, 2 * u, 3 * u);

    // Braços
    ctx.fillStyle = p.skin;
    ctx.fillRect(2 * u, 8 * u + bob, 1.5 * u, 3 * u);
    ctx.fillRect(12.5 * u, 8 * u + bob, 1.5 * u, 3 * u);
    if (charKey === 'micael') {
      // Luva branca icônica na mão direita
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(12.5 * u, 9.5 * u + bob, 1.6 * u, 1.8 * u);
    }

    // Cabeça
    ctx.fillStyle = p.skin;
    ctx.fillRect(4 * u, 2 * u + bob, 8 * u, 5 * u);

    // Cabelo / Chapéu / Boné
    ctx.fillStyle = p.hair;
    ctx.fillRect(3 * u, 1 * u + bob, 10 * u, 3 * u);
    if (charKey === 'lucas') {
      ctx.fillStyle = p.cap;
      ctx.fillRect(3 * u, 0.5 * u + bob, 10 * u, 2.5 * u);
      ctx.fillStyle = '#fff';
      ctx.fillRect(6 * u, 1.2 * u + bob, 4 * u, 1.2 * u);
    } else if (charKey === 'micael') {
      // Chapéu Fedora preto com fita branca
      ctx.fillStyle = '#09090b';
      ctx.fillRect(2 * u, 2.2 * u + bob, 12 * u, 1.2 * u);
      ctx.fillRect(4 * u, 0.3 * u + bob, 8 * u, 2 * u);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(4 * u, 1.7 * u + bob, 8 * u, 0.6 * u);
      // Cabelo longo ondulado
      ctx.fillStyle = '#09090b';
      ctx.fillRect(3 * u, 3 * u + bob, 1.5 * u, 5 * u);
      ctx.fillRect(11.5 * u, 3 * u + bob, 1.5 * u, 5 * u);
    } else if (charKey === 'david') {
      // Topete loiro + avental/detalhe
      ctx.fillStyle = '#fde047';
      ctx.fillRect(3.5 * u, 0.4 * u + bob, 9 * u, 2.6 * u);
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(5 * u, 8 * u + bob, 6 * u, 4 * u);
    } else if (charKey === 'trevor') {
      // Calvície no topo e cabelo nas laterais
      ctx.fillStyle = p.skin;
      ctx.fillRect(5 * u, 1 * u + bob, 6 * u, 2 * u);
    } else if (charKey === 'helena' || charKey === 'maryanne' || charKey === 'wendila') {
      ctx.fillStyle = p.hair;
      ctx.fillRect(3 * u, 3 * u + bob, 1.6 * u, 5 * u);
      ctx.fillRect(11.4 * u, 3 * u + bob, 1.6 * u, 5 * u);
      ctx.fillStyle = p.cap;
      ctx.fillRect(5 * u, 1 * u + bob, 6 * u, 1 * u);
    } else {
      ctx.fillStyle = p.cap;
      ctx.fillRect(4 * u, 1.5 * u + bob, 8 * u, 1.2 * u);
    }

    // Olhos
    if (dir !== 'up') {
      ctx.fillStyle = p.eye || '#0f172a';
      const eyeOffset = dir === 'left' ? -1 * u : dir === 'right' ? 1 * u : 0;
      ctx.fillRect(5.2 * u + eyeOffset, 4.3 * u + bob, 1.4 * u, 1.6 * u);
      ctx.fillRect(9.4 * u + eyeOffset, 4.3 * u + bob, 1.4 * u, 1.6 * u);
    }

    ctx.restore();
  }

  function renderPortrait(canvasId, charKey, secondKey = null) {
    const c = document.getElementById(canvasId);
    if (!c) return;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    if (secondKey) {
      drawPixelChar(ctx, 2, 6, c.height - 8, charKey, 'down', 0);
      drawPixelChar(ctx, c.width / 2 - 2, 6, c.height - 8, secondKey, 'down', 0);
    } else {
      const s = Math.min(c.width, c.height) - 6;
      drawPixelChar(ctx, (c.width - s) / 2, (c.height - s) / 2 + 2, s, charKey, 'down', 0);
    }
  }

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

  const MAPS = {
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

  function syncCharacterUI() {
    const cast = getCast();

    const guideEntity = MAPS.courtyard.entities.find(e => e.type === 'guide');
    if (guideEntity) {
      guideEntity.id = cast.guideKey;
      guideEntity.name = cast.guideName;
      guideEntity.char = cast.guideKey;
    }

    const btnGuide = document.getElementById('btnGuide');
    if (btnGuide) btnGuide.textContent = `💬 GUIA ${cast.guideUpper}`;

    const btnBurrito = document.getElementById('btnBurrito');
    if (btnBurrito) {
      if (state.burritoActive) {
        btnBurrito.style.display = 'inline-block';
        btnBurrito.textContent = '🌯 1.1x ON';
        btnBurrito.style.background = '#15803d';
        btnBurrito.style.borderColor = '#4ade80';
      } else if (state.hasBurrito) {
        btnBurrito.style.display = 'inline-block';
        btnBurrito.textContent = '🌯 COMER';
        btnBurrito.style.background = '#ea580c';
        btnBurrito.style.borderColor = '#fde047';
      } else {
        btnBurrito.style.display = 'none';
      }
    }

    const playerNameLabel = document.getElementById('playerNameLabel');
    if (playerNameLabel) playerNameLabel.textContent = cast.heroUpper;

    const contractBody = document.getElementById('contractBodyText');
    if (contractBody) {
      contractBody.innerHTML = `Eu, <strong>${cast.heroFullName}</strong>, estudante visitante que veio conhecer os cursos da <strong>EEEP Jaime Alencar de Oliveira</strong>, declaro que concluí todas as 4 áreas do curso de Desenvolvimento de Sistemas sob a orientação de <strong>${cast.guideFullName}</strong>, e confirmo minha matrícula!`;
    }
    const signLabel = document.getElementById('contractSignLabel');
    if (signLabel) {
      signLabel.textContent = `ASSINE ABAIXO COM O MOUSE OU DEDO (${cast.heroUpper}):`;
    }

    const hofTitle = document.getElementById('hofTitle');
    if (hofTitle) hofTitle.textContent = `PARABÉNS, ${cast.heroUpper}!`;
    const hofHeroRole = document.getElementById('hofHeroRole');
    if (hofHeroRole) hofHeroRole.textContent = cast.heroRoleLabel;
    const hofGuideRole = document.getElementById('hofGuideRole');
    if (hofGuideRole) hofGuideRole.textContent = `GUIA ${cast.guideUpper}`;
    const hofSubtitle = document.getElementById('hofSubtitle');
    if (hofSubtitle) {
      hofSubtitle.textContent = `Você conquistou as 4 Insígnias, venceu todos os chefes e assinou seu contrato! ${cast.welcomeWord} ao curso de Desenvolvimento de Sistemas!`;
    }
  }

  function consumeBurrito() {
    if (state.burritoActive) {
      Dialogue.start([
        { speaker: 'SUPER BURRITO CALIFORNIANO', char: getCast().heroKey, text: 'O poder do Super Burrito Californiano do Arriba Sr Carlos já está ativo! Sua velocidade está em 1,1x ilimitada!' }
      ]);
      return;
    }
    if (!state.hasBurrito) return;
    Sound.eat();
    state.burritoActive = true;
    state.player.hp = state.player.maxHp;
    syncCharacterUI();
    Storage.save();
    Dialogue.start([
      { speaker: getCast().heroUpper, char: getCast().heroKey, text: 'Nham! Esse Super Burrito Californiano do David é bom demais! Sinto minha velocidade aumentar em 1,1x permanentemente!' }
    ]);
  }

  /* ==========================================================================
     5. SISTEMA DE DIÁLOGOS ESTILO FIRERED
  ========================================================================== */
  const Dialogue = new DialogueSystem({
    setMode: (mode) => {
      state.mode = mode;
    },
    showOverlay: () => document.getElementById('dialogueOverlay').classList.add('active'),
    hideOverlay: () => document.getElementById('dialogueOverlay').classList.remove('active'),
    setSpeaker: (speaker) => {
      document.getElementById('dialogueSpeaker').textContent = speaker;
    },
    setText: (text) => {
      document.getElementById('dialogueText').textContent = text;
    },
    getDefaultCharacter: () => getCast().heroKey,
    renderPortrait: (character, secondCharacter) => {
      renderPortrait('portraitCanvas', character, secondCharacter);
    },
    playBeep: () => Sound.beep()
  });

  /* ==========================================================================
     6. HUD E SISTEMA DO GUIA DINÂMICO
  ========================================================================== */
  function countBadges() {
    return ['dev', 'manut', 'adm', 'redes'].filter(k => state.progress[k].boss).length;
  }

  function updateHUD() {
    const cast = getCast();
    const info = AREA_INFO[state.currentMap] || AREA_INFO.courtyard;
    const areaEl = document.getElementById('hudAreaName');
    if (areaEl) areaEl.textContent = info.name;

    ['dev', 'manut', 'adm', 'redes'].forEach(k => {
      const el = document.getElementById('badge-' + k);
      if (!el) return;
      if (state.progress[k].boss) el.classList.add('earned');
      else el.classList.remove('earned');
    });

    const earned = countBadges();
    let obj = '';

    if (state.currentMap === 'house') {
      obj = state.showered
        ? 'Banho tomado! Saia pela porta para ir à rua.'
        : 'Vá até o chuveiro no banheiro (direita) tomar banho!';
    } else if (state.currentMap === 'street') {
      obj = 'Siga pela rua à direita até a entrada da EEEP Jaime Alencar!';
    } else if (state.currentMap === 'restaurant') {
      obj = state.hasBurrito
        ? 'Super Burrito na mochila! Saia pela porta para voltar à rua.'
        : 'Fale com o David no balcão para pegar o Super Burrito!';
    } else if (earned === 4 && !state.contractSigned) {
      obj = `Todas as 4 Insígnias! Fale ${cast.guidePrep} no Pátio Central!`;
    } else if (state.contractSigned) {
      obj = `Parabéns! Você já é ${cast.studentWord} de DS da Jaime Alencar!`;
    } else if (['courtyard', 'corridor_1f', 'corridor_2f', 'cafeteria', 'library'].includes(state.currentMap)) {
      const nextArea = ['dev', 'manut', 'adm', 'redes'].find(k => !state.progress[k].boss);
      obj = `Explore a escola e visite ${AREA_INFO[nextArea].name} (${earned}/4 Insígnias)`;
    } else {
      const p = state.progress[state.currentMap];
      if (!p.m1 || !p.m2) {
        const done = (p.m1 ? 1 : 0) + (p.m2 ? 1 : 0);
        obj = `Conclua as 2 Missões da sala (${done}/2) para liberar os Chefes!`;
      } else if (!p.boss) {
        obj = `Missões ok! Enfrente ${AREA_INFO[state.currentMap].bosses}!`;
      } else {
        obj = 'Área concluída! Volte pelo corredor para explorar outra sala.';
      }
    }
    const objEl = document.getElementById('hudObjective');
    if (objEl) objEl.textContent = obj;
  }

  function talkToGuide() {
    const cast = getCast();
    if (state.currentMap === 'house' || state.currentMap === 'street' || state.currentMap === 'restaurant') {
      Dialogue.start([
        {
          speaker: cast.guideUpper,
          char: cast.guideKey,
          text: `Ligação rápida pelo celular: "Oi, ${cast.heroName}! Estou te esperando no Pátio Central da EEEP Jaime Alencar de Oliveira. Siga pela rua até o portão da escola!"`
        }
      ]);
      return;
    }

    const earned = countBadges();

    if (earned === 4 && !state.contractSigned) {
      Sound.fanfare();
      Dialogue.start([
        { speaker: cast.guideUpper, char: cast.guideKey, text: `${cast.heroName}!! Você conseguiu! Conquistou as 4 Insígnias da EEEP Jaime Alencar de Oliveira!` },
        { speaker: cast.heroUpper, char: cast.heroKey, text: `${cast.guideName}, quero muito te agradecer! Sem a sua orientação e suas dicas em cada área, eu não teria conseguido vencer todos os chefes.` },
        { speaker: cast.heroUpper, char: cast.heroKey, text: 'Vim conhecer a escola hoje, e agora tenho certeza absoluta de que quero fazer Desenvolvimento de Sistemas aqui!' },
        { speaker: cast.guideUpper, char: cast.guideKey, text: `Que alegria ver você mandar tão bem, ${cast.heroName}! Falcão, Alysson, Igor, Leôncio, Maryanne, Wendila, Dudu e Alisson já aprovaram sua entrada.` },
        { speaker: cast.guideUpper, char: cast.guideKey, text: 'Aqui está o Contrato Oficial de Matrícula do curso. Basta assinar para oficializar seu lugar na Jaime Alencar!' }
      ], () => {
        openContractScreen();
      });
      return;
    }

    Sound.heal();
    state.player.hp = state.player.maxHp;

    if (state.contractSigned) {
      Dialogue.start([
        { speaker: cast.guideUpper, char: cast.guideKey, text: `${cast.welcomeWord} oficialmente ao curso de Desenvolvimento de Sistemas, ${cast.heroName}! Sua energia está 100% restaurada.` }
      ]);
      return;
    }

    const pending = ['dev', 'manut', 'adm', 'redes'].filter(k => !state.progress[k].boss);
    const names = pending.map(k => AREA_INFO[k].name.replace('LAB. ', '').replace('OFICINA DE ', '').replace('SALA DE ', '').replace('CENTRAL DE ', ''));

    Dialogue.start([
      { speaker: cast.guideUpper, char: cast.guideKey, text: `Oi, ${cast.heroName}! Restaurei seu HP para 100% (tipo um Centro Pokémon!).` },
      { speaker: cast.guideUpper, char: cast.guideKey, text: `Você já tem ${earned}/4 Insígnias. Ainda faltam: ${names.join(', ')}.` },
      { speaker: cast.guideUpper, char: cast.guideKey, text: 'No corredor do térreo ficam Manutenção e Administração; subindo a escada para o 2º andar ficam Desenvolvimento e Redes!' }
    ]);
  }

  /* ==========================================================================
     7. OS 8 MINI-JOGOS (2 POR ÁREA)
  ========================================================================== */
  let activeMinigameCleanup = null;

  function closeMinigame() {
    if (activeMinigameCleanup) {
      activeMinigameCleanup();
      activeMinigameCleanup = null;
    }
    document.getElementById('minigameOverlay').classList.remove('active');
    state.mode = 'explore';
    updateHUD();
  }

  function completeMission(area, mNum) {
    const cast = getCast();
    Sound.success();
    state.progress[area]['m' + mNum] = true;
    closeMinigame();
    Storage.save();
    const bothDone = state.progress[area].m1 && state.progress[area].m2;
    Dialogue.start([
      {
        speaker: cast.guideUpper,
        char: cast.guideKey,
        text: bothDone
          ? `Mandou muito bem, ${cast.heroName}! Você concluiu as 2 missões de ${AREA_INFO[area].name}! Agora os Chefes ${AREA_INFO[area].bosses} estão prontos para a batalha no fundo da sala!`
          : `Missão ${mNum} concluída com sucesso, ${cast.heroName}! Agora faça a outra missão desta sala para desafiar os Chefes!`
      }
    ]);
    updateHUD();
  }

  function getMissionIntroDialogue(area, mNum) {
    const cast = getCast();
    const isHelena = cast.heroKey === 'helena';
    const table = {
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
    return table[area][mNum];
  }

  function openMinigameScreen(area, mNum) {
    state.mode = 'minigame';
    const overlay = document.getElementById('minigameOverlay');
    const body = document.getElementById('mgBody');
    const feedback = document.getElementById('mgFeedback');
    feedback.textContent = '';
    body.innerHTML = '';
    overlay.classList.add('active');

    if (area === 'dev' && mNum === 1) runDevM1(body, feedback);
    else if (area === 'dev' && mNum === 2) runDevM2(body, feedback);
    else if (area === 'manut' && mNum === 1) runManutM1(body, feedback);
    else if (area === 'manut' && mNum === 2) runManutM2(body, feedback);
    else if (area === 'adm' && mNum === 1) runAdmM1(body, feedback);
    else if (area === 'adm' && mNum === 2) runAdmM2(body, feedback);
    else if (area === 'redes' && mNum === 1) runRedesM1(body, feedback);
    else if (area === 'redes' && mNum === 2) runRedesM2(body, feedback);
  }

  function startMinigame(area, mNum) {
    if (state.progress[area]['m' + mNum]) {
      Dialogue.start([
        { speaker: 'MONITOR', char: 'npc', text: 'Você já completou esta missão com perfeição! Pode avançar para o próximo desafio.' }
      ]);
      return;
    }

    const intro = getMissionIntroDialogue(area, mNum);
    Dialogue.start(intro, () => {
      openMinigameScreen(area, mNum);
    }, { endMode: 'minigame' });
  }

  // --- DEV MISSÃO 1: CAÇA AOS BUGS ---
  function runDevM1(body, feedback) {
    document.getElementById('mgTitle').textContent = 'DEV M1: CAÇA AOS BUGS';
    const questions = [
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
    let idx = 0;

    function render() {
      document.getElementById('mgStatus').textContent = `Bug ${idx + 1}/3`;
      const item = questions[idx];
      body.innerHTML = `
        <div class="mg-instruction">${item.q}</div>
        <div class="mg-code-box">${item.code}</div>
        <div class="mg-options" id="bugOpts"></div>
      `;
      const optsEl = body.querySelector('#bugOpts');
      item.opts.forEach(o => {
        const btn = document.createElement('button');
        btn.className = 'mg-option-btn';
        btn.textContent = o.t;
        btn.onclick = () => {
          if (o.ok) {
            Sound.select();
            btn.classList.add('correct');
            feedback.textContent = '✓ Bug corrigido! Código compilou!';
            idx++;
            setTimeout(() => {
              feedback.textContent = '';
              if (idx >= questions.length) completeMission('dev', 1);
              else render();
            }, 650);
          } else {
            Sound.error();
            btn.classList.add('wrong');
            feedback.textContent = '✗ Ainda há erro de compilação! Tente outra correção.';
          }
        };
        optsEl.appendChild(btn);
      });
    }
    render();
  }

  // --- DEV MISSÃO 2: LÓGICA DE ALGORITMO ---
  function runDevM2(body, feedback) {
    const hero = getCast().heroName;
    document.getElementById('mgTitle').textContent = 'DEV M2: LÓGICA DE ALGORITMO';
    const steps = [
      `1. Ler as notas de ${hero}`,
      '2. Calcular a média: (n1 + n2) / 2',
      '3. Verificar SE média >= 7',
      '4. Exibir "Aprovado em DS!"',
      '5. Fim do algoritmo'
    ];
    const shuffled = [steps[2], steps[0], steps[4], steps[1], steps[3]];
    let nextExpected = 0;

    function render() {
      document.getElementById('mgStatus').textContent = `Ordem ${nextExpected}/5`;
      body.innerHTML = `
        <div class="mg-instruction">Clique nos blocos na ordem lógica correta (do início ao fim):</div>
        <div class="mg-options" id="algoOpts"></div>
      `;
      const container = body.querySelector('#algoOpts');
      shuffled.forEach(text => {
        const stepIdx = steps.indexOf(text);
        const btn = document.createElement('button');
        btn.className = 'mg-option-btn';
        btn.textContent = text.replace(/^\d+\.\s/, '▶ ');
        if (stepIdx < nextExpected) {
          btn.classList.add('correct');
          btn.disabled = true;
          btn.textContent = `✓ [${stepIdx + 1}] ` + text.replace(/^\d+\.\s/, '');
        }
        btn.onclick = () => {
          if (stepIdx === nextExpected) {
            Sound.select();
            nextExpected++;
            feedback.textContent = 'Boa sequência lógica!';
            if (nextExpected === steps.length) {
              setTimeout(() => completeMission('dev', 2), 500);
            } else {
              render();
            }
          } else {
            Sound.error();
            feedback.textContent = '✗ Essa etapa vem depois! Pense na ordem lógica.';
          }
        };
        container.appendChild(btn);
      });
    }
    render();
  }

  // --- MANUTENÇÃO MISSÃO 1: MONTAGEM DE PC ---
  function runManutM1(body, feedback) {
    document.getElementById('mgTitle').textContent = 'MANUT M1: MONTAGEM DE PC';
    const parts = [
      { id: 'cpu', label: '🧠 Processador (CPU)', slot: 'Soquete LGA da Placa-Mãe' },
      { id: 'ram', label: '📏 Memória RAM DDR4', slot: 'Slot DIMM com travas' },
      { id: 'ssd', label: '💾 SSD NVMe M.2', slot: 'Conector M.2 de Armazenamento' },
      { id: 'psu', label: '⚡ Fonte ATX 500W', slot: 'Conector de Energia 24 Pinos' }
    ];
    const slotsShuffled = [parts[2], parts[0], parts[3], parts[1]];
    let selectedPart = null;
    const matched = {};

    function render() {
      const done = Object.keys(matched).length;
      document.getElementById('mgStatus').textContent = `Peças ${done}/4`;
      body.innerHTML = `
        <div class="mg-instruction">Clique em um Componente (esquerda) e depois no Slot correto (direita):</div>
        <div class="mg-grid-2">
          <div class="mg-options" id="partsCol"></div>
          <div class="mg-options" id="slotsCol"></div>
        </div>
      `;
      const pCol = body.querySelector('#partsCol');
      const sCol = body.querySelector('#slotsCol');

      parts.forEach(p => {
        const b = document.createElement('button');
        b.className = 'mg-option-btn';
        b.textContent = p.label;
        if (matched[p.id]) { b.classList.add('correct'); b.disabled = true; }
        else if (selectedPart === p.id) b.classList.add('selected');
        b.onclick = () => {
          Sound.beep();
          selectedPart = p.id;
          feedback.textContent = `Selecionado: ${p.label}. Agora escolha o slot!`;
          render();
        };
        pCol.appendChild(b);
      });

      slotsShuffled.forEach(s => {
        const b = document.createElement('button');
        b.className = 'mg-option-btn';
        b.textContent = '🔌 ' + s.slot;
        if (matched[s.id]) { b.classList.add('correct'); b.disabled = true; }
        b.onclick = () => {
          if (!selectedPart) {
            feedback.textContent = 'Primeiro selecione um componente na esquerda!';
            return;
          }
          if (selectedPart === s.id) {
            Sound.select();
            matched[s.id] = true;
            selectedPart = null;
            feedback.textContent = '✓ Encaixe perfeito!';
            if (Object.keys(matched).length === parts.length) {
              setTimeout(() => completeMission('manut', 1), 500);
            } else render();
          } else {
            Sound.error();
            feedback.textContent = '✗ Slot incompatível! Cuidado para não entortar pinos.';
          }
        };
        sCol.appendChild(b);
      });
    }
    render();
  }

  // --- MANUTENÇÃO MISSÃO 2: LIMPEZA TÉRMICA (TEMPO REAL) ---
  function runManutM2(body, feedback) {
    document.getElementById('mgTitle').textContent = 'MANUT M2: LIMPEZA TÉRMICA';
    let temp = 95;
    let timeLeft = 18;
    let cleaned = 0;
    const goal = 10;

    body.innerHTML = `
      <div class="mg-instruction">Clique rápido nos focos de poeira/calor (🔥) para baixar a temperatura abaixo de 45°C!</div>
      <div class="mg-arena" id="dustArena" style="background: radial-gradient(circle, #292524 0%, #0c0a09 100%);"></div>
    `;
    const arena = body.querySelector('#dustArena');

    function updateStatus() {
      document.getElementById('mgStatus').textContent = `🌡 ${temp}°C | ⏱ ${timeLeft}s`;
    }
    updateStatus();

    function spawnDust() {
      const spot = document.createElement('div');
      spot.className = 'dust-spot';
      spot.textContent = '🔥';
      spot.style.left = (8 + Math.random() * 80) + '%';
      spot.style.top = (8 + Math.random() * 72) + '%';
      spot.onclick = () => {
        Sound.select();
        spot.remove();
        cleaned++;
        temp = Math.max(38, temp - 6);
        updateStatus();
        feedback.textContent = `Limpeza ${cleaned}/${goal} — Temperatura: ${temp}°C`;
        if (cleaned >= goal || temp <= 44) {
          clearInterval(timer);
          clearInterval(spawner);
          completeMission('manut', 2);
        }
      };
      arena.appendChild(spot);
      setTimeout(() => { if (spot.parentNode) spot.remove(); }, 2200);
    }

    spawnDust();
    spawnDust();
    const spawner = setInterval(spawnDust, 850);
    const timer = setInterval(() => {
      timeLeft--;
      updateStatus();
      if (timeLeft <= 0) {
        clearInterval(timer);
        clearInterval(spawner);
        Sound.error();
        feedback.textContent = 'Tempo esgotado! Reiniciando limpeza...';
        setTimeout(() => runManutM2(body, feedback), 1100);
      }
    }, 1000);

    activeMinigameCleanup = () => {
      clearInterval(timer);
      clearInterval(spawner);
    };
  }

  // --- ADMINISTRAÇÃO MISSÃO 1: FLUXO DE CAIXA ---
  function runAdmM1(body, feedback) {
    document.getElementById('mgTitle').textContent = 'ADM M1: FLUXO DE CAIXA';
    let saldo = 1000;
    let idx = 0;
    const scenarios = [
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

    function render() {
      document.getElementById('mgStatus').textContent = `💰 R$ ${saldo} | Cenário ${idx + 1}/3`;
      const s = scenarios[idx];
      body.innerHTML = `
        <div class="mg-instruction">Mantenha o saldo acima de R$ 1.200 até o final! ${s.q}</div>
        <div class="mg-options" id="admOpts"></div>
      `;
      const opts = body.querySelector('#admOpts');
      s.opts.forEach(o => {
        const b = document.createElement('button');
        b.className = 'mg-option-btn';
        b.textContent = o.t;
        b.onclick = () => {
          saldo += o.delta;
          if (o.delta > 0) Sound.select(); else Sound.error();
          feedback.textContent = `${o.msg} (Saldo: R$ ${saldo})`;
          idx++;
          setTimeout(() => {
            if (idx >= scenarios.length) {
              if (saldo >= 1200) completeMission('adm', 1);
              else {
                feedback.textContent = `Saldo final R$ ${saldo} ficou abaixo de R$ 1.200! Vamos replanejar.`;
                setTimeout(() => runAdmM1(body, feedback), 1300);
              }
            } else render();
          }, 700);
        };
        opts.appendChild(b);
      });
    }
    render();
  }

  // --- ADMINISTRAÇÃO MISSÃO 2: QUADRO KANBAN ---
  function runAdmM2(body, feedback) {
    document.getElementById('mgTitle').textContent = 'ADM M2: QUADRO KANBAN';
    const tasks = [
      { t: '🔥 Servidor caiu na hora da apresentação!', col: 'urgente' },
      { t: '📅 Definir metas do próximo semestre', col: 'planejar' },
      { t: '✅ Relatório de notas já assinado e entregue', col: 'concluido' },
      { t: '🚨 Corrigir bug de login antes da prova', col: 'urgente' },
      { t: '🗺️ Pesquisar novas tecnologias para o curso', col: 'planejar' },
      { t: '🏁 Backup semanal finalizado com sucesso', col: 'concluido' }
    ];
    let idx = 0;
    let hits = 0;

    function render() {
      document.getElementById('mgStatus').textContent = `Acertos ${hits}/5 | Card ${idx + 1}/6`;
      const card = tasks[idx];
      body.innerHTML = `
        <div class="mg-instruction">Classifique a tarefa na coluna correta do Kanban:</div>
        <div class="mg-code-box" style="text-align:center; font-size:15px; color:#fef08a;">${card.t}</div>
        <div class="mg-grid-3">
          <button class="btn-pixel red" data-col="urgente" style="padding:10px 6px; font-size:8px;">URGENTE / FAZER AGORA</button>
          <button class="btn-pixel blue" data-col="planejar" style="padding:10px 6px; font-size:8px;">PLANEJAR / BACKLOG</button>
          <button class="btn-pixel green" data-col="concluido" style="padding:10px 6px; font-size:8px;">CONCLUÍDO / ENTREGUE</button>
        </div>
      `;
      body.querySelectorAll('button[data-col]').forEach(btn => {
        btn.onclick = () => {
          if (btn.dataset.col === card.col) {
            Sound.select();
            hits++;
            feedback.textContent = '✓ Card organizado na coluna certa!';
          } else {
            Sound.error();
            feedback.textContent = '✗ Essa tarefa pertencia a outra coluna!';
          }
          idx++;
          setTimeout(() => {
            if (idx >= tasks.length) {
              if (hits >= 5) completeMission('adm', 2);
              else {
                feedback.textContent = `Você acertou ${hits}/6 (precisa de 5). Reorganizando quadro...`;
                setTimeout(() => runAdmM2(body, feedback), 1200);
              }
            } else render();
          }, 550);
        };
      });
    }
    render();
  }

  // --- REDES MISSÃO 1: PADRÃO DE CABOS RJ45 ---
  function runRedesM1(body, feedback) {
    document.getElementById('mgTitle').textContent = 'REDES M1: CRIMPAGEM DE CABOS';
    const order = [
      { id: 'verde', label: '🟢 Par Verde (Pino 1)', color: '#22c55e' },
      { id: 'laranja', label: '🟠 Par Laranja (Pino 2)', color: '#f97316' },
      { id: 'azul', label: '🔵 Par Azul (Pino 3)', color: '#3b82f6' },
      { id: 'marrom', label: '🟤 Par Marrom (Pino 4)', color: '#92400e' }
    ];
    const shuffled = [order[2], order[0], order[3], order[1]];
    let step = 0;

    function render() {
      document.getElementById('mgStatus').textContent = `Cabo ${step}/4`;
      body.innerHTML = `
        <div class="mg-instruction">Conecte os cabos na ordem T568A simplificada: <strong>Verde → Laranja → Azul → Marrom</strong></div>
        <div class="mg-grid-2" id="cableBtns"></div>
      `;
      const box = body.querySelector('#cableBtns');
      shuffled.forEach(c => {
        const cIdx = order.findIndex(o => o.id === c.id);
        const btn = document.createElement('button');
        btn.className = 'mg-option-btn';
        btn.style.borderLeft = `8px solid ${c.color}`;
        btn.textContent = c.label;
        if (cIdx < step) {
          btn.classList.add('correct');
          btn.disabled = true;
          btn.textContent = '✓ CONECTADO: ' + c.label;
        }
        btn.onclick = () => {
          if (cIdx === step) {
            Sound.select();
            step++;
            feedback.textContent = '✓ Sinal de rede subindo!';
            if (step === order.length) setTimeout(() => completeMission('redes', 1), 500);
            else render();
          } else {
            Sound.error();
            feedback.textContent = '✗ Ordem incorreta! Siga: Verde → Laranja → Azul → Marrom.';
          }
        };
        box.appendChild(btn);
      });
    }
    render();
  }

  // --- REDES MISSÃO 2: FIREWALL EM AÇÃO (TEMPO REAL) ---
  function runRedesM2(body, feedback) {
    document.getElementById('mgTitle').textContent = 'REDES M2: FIREWALL EM AÇÃO';
    let blocked = 0;
    let leaks = 0;
    const goal = 6;
    const packets = [];

    body.innerHTML = `
      <div class="mg-instruction">CLIQUE nos pacotes VERMELHOS (Malware) para bloquear! Deixe os VERDES (HTTP) passarem!</div>
      <div class="mg-arena" id="fwArena">
        <div style="position:absolute; right:4px; top:4px; bottom:4px; width:24px; background:rgba(56,189,248,0.2); border-left:2px dashed #38bdf8; display:flex; align-items:center; justify-content:center; font-size:14px;">🖥️</div>
      </div>
    `;
    const arena = body.querySelector('#fwArena');

    function updateStatus() {
      document.getElementById('mgStatus').textContent = `🛡️ ${blocked}/${goal} | ⚠️ Vazamentos: ${leaks}/3`;
    }
    updateStatus();

    function spawnPacket() {
      const isVirus = Math.random() < 0.62;
      const el = document.createElement('div');
      el.className = 'packet-item ' + (isVirus ? 'packet-virus' : 'packet-safe');
      el.textContent = isVirus ? '☠️ MALWARE' : '🔒 HTTP OK';
      const y = 12 + Math.random() * 125;
      el.style.top = y + 'px';
      el.style.left = '-10px';

      const pkt = { el, x: -10, speed: 1.8 + Math.random() * 1.4, isVirus, alive: true };
      el.onclick = () => {
        if (!pkt.alive) return;
        pkt.alive = false;
        el.remove();
        if (pkt.isVirus) {
          Sound.select();
          blocked++;
          feedback.textContent = '🛡️ Malware bloqueado pelo Firewall!';
          updateStatus();
          if (blocked >= goal) {
            cleanup();
            completeMission('redes', 2);
          }
        } else {
          Sound.error();
          feedback.textContent = '⚠️ Oops! Você bloqueou um pacote seguro HTTP!';
        }
      };
      arena.appendChild(el);
      packets.push(pkt);
    }

    const spawner = setInterval(spawnPacket, 950);
    const mover = setInterval(() => {
      const maxW = arena.clientWidth - 36;
      packets.forEach(p => {
        if (!p.alive) return;
        p.x += p.speed;
        p.el.style.left = p.x + 'px';
        if (p.x >= maxW) {
          p.alive = false;
          p.el.remove();
          if (p.isVirus) {
            Sound.error();
            leaks++;
            feedback.textContent = '🚨 Um vírus invadiu o servidor!';
            updateStatus();
            if (leaks >= 3) {
              cleanup();
              feedback.textContent = 'Muitos vírus passaram! Reiniciando Firewall...';
              setTimeout(() => runRedesM2(body, feedback), 1100);
            }
          }
        }
      });
    }, 30);

    function cleanup() {
      clearInterval(spawner);
      clearInterval(mover);
    }
    activeMinigameCleanup = cleanup;
    spawnPacket();
  }

  /* ==========================================================================
     8. SISTEMA DE BATALHA POKÉMON FIRERED + 4 MECÂNICAS ESPECIAIS ÚNICAS
  ========================================================================== */
  function getBossData(area) {
    const cast = getCast();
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

  function getBossPreMissionDialogue(area) {
    const cast = getCast();
    const table = {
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
    return table[area];
  }

  function transitionToBattle(area) {
    const fade = document.getElementById('fadeOverlay');
    Sound.select();
    if (fade) {
      fade.classList.add('active');
      setTimeout(() => {
        Battle.start(area);
        setTimeout(() => {
          fade.classList.remove('active');
        }, 140);
      }, 220);
    } else {
      Battle.start(area);
    }
  }

  const Battle = {
    area: null,
    bossHp: 140,
    bossMaxHp: 140,
    busy: false,
    buggedMoveIdx: -1,
    atkBoost: 0,
    temp: 40,
    budget: 1000,
    market: 'ESTÁVEL',
    shieldTurn: false,
    firewall: true,
    fwDownTurns: 0,
    ping: 24,
    qteTimer: null,
    qtePos: 0,
    qteDir: 1,
    qteResolve: null,

    start(area) {
      const cast = getCast();
      const data = getBossData(area);
      this.area = area;
      this.bossHp = data.maxHp;
      this.bossMaxHp = data.maxHp;
      state.player.hp = state.player.maxHp;
      this.busy = false;

      this.buggedMoveIdx = -1;
      this.atkBoost = 0;
      this.temp = 42;
      this.budget = 1000;
      this.market = 'ALTA';
      this.shieldTurn = false;
      this.firewall = true;
      this.fwDownTurns = 0;
      this.ping = 25;

      state.mode = 'battle';
      if (Sound.enabled) Sound.setBgm('battle');
      const overlay = document.getElementById('battleOverlay');
      const arena = document.getElementById('battleArena');
      arena.className = 'battle-arena ' + data.theme;
      document.getElementById('bossNameLabel').textContent = data.name;
      syncCharacterUI();

      renderPortrait('bossSpriteCanvas', data.char1, data.char2);
      renderPortrait('playerSpriteCanvas', cast.heroKey);

      overlay.classList.add('active');
      this.updateUI();
      this.setLog(`${data.name} desafiaram ${cast.heroName}!`);
      this.renderMoves();
    },

    setLog(msg) {
      document.getElementById('battleLog').textContent = msg;
    },

    updateHPBar(barId, textId, hp, maxHp) {
      const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
      const bar = document.getElementById(barId);
      bar.style.width = pct + '%';
      bar.style.backgroundColor = pct > 50 ? 'var(--hp-green)' : pct > 22 ? 'var(--hp-yellow)' : 'var(--hp-red)';
      document.getElementById(textId).textContent = `${Math.max(0, Math.round(hp))} / ${maxHp}`;
    },

    updateUI() {
      this.updateHPBar('bossHpBar', 'bossHpText', this.bossHp, this.bossMaxHp);
      this.updateHPBar('playerHpBar', 'playerHpText', state.player.hp, state.player.maxHp);

      const mTitle = document.getElementById('mechanicTitle');
      const mVal = document.getElementById('mechanicValue');

      if (this.area === 'dev') {
        mTitle.textContent = '💻 COMPILAÇÃO CRÍTICA & DEBUG';
        mVal.textContent = this.buggedMoveIdx >= 0 ? '🐛 BUG ATIVO!' : `✨ CÓDIGO LIMPO (+${this.atkBoost} ATK)`;
        mVal.style.color = this.buggedMoveIdx >= 0 ? '#f87171' : '#4ade80';
      } else if (this.area === 'manut') {
        mTitle.textContent = '🌡️ TERMÔMETRO DE OVERCLOCK';
        mVal.textContent = `${this.temp}°C ${this.temp >= 85 ? '🔥 SUPERAQUECIDO!' : this.temp <= 60 ? '❄️ IDEAL' : '⚠️ MORNO'}`;
        mVal.style.color = this.temp >= 85 ? '#f87171' : this.temp <= 60 ? '#38bdf8' : '#fde047';
      } else if (this.area === 'adm') {
        mTitle.textContent = '📊 MERCADO & ORÇAMENTO';
        mVal.textContent = `💰 R$ ${this.budget} | MERCADO: ${this.market}`;
        mVal.style.color = this.market === 'ALTA' ? '#4ade80' : this.market === 'CRISE' ? '#f87171' : '#fde047';
      } else if (this.area === 'redes') {
        mTitle.textContent = '🌐 FIREWALL & LATÊNCIA';
        mVal.textContent = `🛡️ FW: ${this.firewall ? 'ATIVO' : 'CAÍDO'} | 📡 PING: ${this.ping}ms`;
        mVal.style.color = this.firewall || this.ping > 180 ? '#f87171' : '#4ade80';
      }
    },

    getMoves() {
      if (this.area === 'dev') {
        return [
          { name: 'CÓDIGO LIMPO', meta: 'Dano seguro (20)', fn: () => this.devCleanCode() },
          { name: 'COMPILAR GOLPE', meta: 'QTE Crítico 2x!', fn: () => this.devCompileQTE() },
          { name: 'DEBUGAR', meta: 'Limpa Bug +22 HP', fn: () => this.devDebug() },
          { name: 'REFATORAR', meta: '+8 ATK e 12 Dano', fn: () => this.devRefactor() }
        ];
      }
      if (this.area === 'manut') {
        return [
          { name: 'CHAVE PHILLIPS', meta: '18 Dano (+8°C)', fn: () => this.manutAttack(18, 8, 'Chave Phillips') },
          { name: 'OVERCLOCK TURBO', meta: '40+ Dano (+28°C)', fn: () => this.manutOverclock() },
          { name: 'PASTA TÉRMICA', meta: '-35°C e +22 HP', fn: () => this.manutCooler() },
          { name: 'JATO DE AR', meta: '16 Dano (-15°C)', fn: () => this.manutAttack(16, -15, 'Jato de Ar') }
        ];
      }
      if (this.area === 'adm') {
        return [
          { name: 'PITCH RÁPIDO', meta: 'R$0 | 14 Dano +R$150', fn: () => this.admPitch() },
          { name: 'ROI MÁXIMO', meta: 'Custa R$400 | 45+ Dano', fn: () => this.admROI() },
          { name: 'INVESTIR', meta: 'R$100 -> Lucro +15 HP', fn: () => this.admInvest() },
          { name: 'CONTINGÊNCIA', meta: 'R$150 | +28 HP +Escudo', fn: () => this.admContingency() }
        ];
      }
      return [
        { name: 'CONEXÃO FIBRA', meta: '48 Dano (FW OFF!)', fn: () => this.redesFibra() },
        { name: 'PORT SCAN', meta: 'Derruba FW +14 Dano', fn: () => this.redesPortScan() },
        { name: 'ESTABILIZAR ROTA', meta: 'Ping 20ms +22 HP', fn: () => this.redesStabilize() },
        { name: 'PACOTE ICMP', meta: '18 Dano (Fura FW)', fn: () => this.redesICMP() }
      ];
    },

    renderMoves() {
      const grid = document.getElementById('battleMovesGrid');
      grid.innerHTML = '';
      const moves = this.getMoves();
      moves.forEach((m, idx) => {
        const btn = document.createElement('button');
        const isBugged = this.area === 'dev' && this.buggedMoveIdx === idx;
        btn.className = 'move-btn' + (isBugged ? ' corrupted' : '');
        btn.disabled = this.busy;
        btn.innerHTML = `<div class="move-name">${isBugged ? '🐛 BUGADO' : m.name}</div><div class="move-meta">${isBugged ? 'Use DEBUGAR!' : m.meta}</div>`;
        btn.onclick = () => {
          if (this.busy) return;
          if (isBugged) {
            Sound.error();
            this.setLog('Este golpe está corrompido por um Bug! Use DEBUGAR para corrigir!');
            return;
          }
          m.fn();
        };
        grid.appendChild(btn);
      });
    },

    shake(canvasId) {
      const el = document.getElementById(canvasId);
      el.classList.remove('shake-hit');
      void el.offsetWidth;
      el.classList.add('shake-hit');
    },

    damageBoss(dmg, msg, isCrit = false) {
      if (isCrit) Sound.crit(); else Sound.hit();
      this.bossHp = Math.max(0, this.bossHp - dmg);
      this.shake('bossSpriteCanvas');
      this.setLog(msg);
      this.updateUI();
      this.finishPlayerTurn();
    },

    devCleanCode() {
      const hero = getCast().heroName;
      this.busy = true;
      this.renderMoves();
      const dmg = 20 + this.atkBoost;
      this.damageBoss(dmg, `${hero} usou Código Limpo! Causou ${dmg} de dano!`);
    },
    devRefactor() {
      const hero = getCast().heroName;
      this.busy = true;
      this.renderMoves();
      this.atkBoost = Math.min(18, this.atkBoost + 6);
      this.damageBoss(12 + this.atkBoost, `${hero} refatorou o código! Ataque subiu e causou ${12 + this.atkBoost} de dano!`);
    },
    devDebug() {
      const hero = getCast().heroName;
      this.busy = true;
      this.renderMoves();
      Sound.heal();
      this.buggedMoveIdx = -1;
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 22);
      this.setLog(`${hero} usou Debugar! Bugs removidos e recuperou +22 HP!`);
      this.updateUI();
      this.finishPlayerTurn();
    },
    devCompileQTE() {
      this.busy = true;
      this.renderMoves();
      const qte = document.getElementById('qteOverlay');
      const cursor = document.getElementById('qteCursor');
      qte.classList.add('active');
      this.qtePos = 0;
      this.qteDir = 1;

      this.qteTimer = setInterval(() => {
        this.qtePos += this.qteDir * 3.8;
        if (this.qtePos >= 96) { this.qtePos = 96; this.qteDir = -1; }
        if (this.qtePos <= 0) { this.qtePos = 0; this.qteDir = 1; }
        cursor.style.left = this.qtePos + '%';
      }, 22);

      this.qteResolve = () => {
        clearInterval(this.qteTimer);
        this.qteTimer = null;
        this.qteResolve = null;
        qte.classList.remove('active');

        let dmg = 10;
        let msg = '';
        let crit = false;
        if (this.qtePos >= 40 && this.qtePos <= 60) {
          dmg = 42 + this.atkBoost;
          crit = true;
          msg = `⚡ COMPILAÇÃO PERFEITA! Crítico de ${dmg} de dano!`;
        } else if (this.qtePos >= 24 && this.qtePos <= 76) {
          dmg = 24 + this.atkBoost;
          msg = `Compilou com alertas! Causou ${dmg} de dano!`;
        } else {
          dmg = 10;
          msg = `Erro de Sintaxe! O golpe causou apenas ${dmg} de dano.`;
        }
        this.damageBoss(dmg, msg, crit);
      };
    },

    manutAttack(baseDmg, tempDelta, name) {
      const hero = getCast().heroName;
      this.busy = true;
      this.renderMoves();
      this.temp = Math.max(30, Math.min(100, this.temp + tempDelta));
      let dmg = baseDmg;
      if (this.temp >= 85 && Math.random() < 0.35) {
        Sound.error();
        this.setLog(`Superaquecimento (${this.temp}°C)! ${hero} perdeu precisão e errou ${name}!`);
        this.updateUI();
        this.finishPlayerTurn();
        return;
      }
      this.damageBoss(dmg, `${hero} usou ${name}! ${dmg} de dano (Temp: ${this.temp}°C).`);
    },
    manutOverclock() {
      const hero = getCast().heroName;
      this.busy = true;
      this.renderMoves();
      const safeBonus = this.temp <= 62 ? 12 : 0;
      this.temp = Math.min(100, this.temp + 28);
      const dmg = 38 + safeBonus;
      this.damageBoss(
        dmg,
        safeBonus > 0
          ? `❄️ OVERCLOCK SEGURO! Dano massivo de ${dmg}! (Temp subiu para ${this.temp}°C)`
          : `${hero} usou Overclock Turbo! ${dmg} de dano! (Temp: ${this.temp}°C)`,
        safeBonus > 0
      );
    },
    manutCooler() {
      this.busy = true;
      this.renderMoves();
      Sound.heal();
      this.temp = Math.max(32, this.temp - 35);
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 22);
      this.setLog(`Pasta Térmica aplicada! Temperatura caiu para ${this.temp}°C e +22 HP!`);
      this.updateUI();
      this.finishPlayerTurn();
    },

    admPitch() {
      const hero = getCast().heroName;
      this.busy = true;
      this.renderMoves();
      this.budget += 150;
      this.damageBoss(15, `${hero} fez um Pitch Rápido! Causou 15 de dano e ganhou +R$ 150!`);
    },
    admROI() {
      const hero = getCast().heroName;
      if (this.budget < 400) {
        Sound.error();
        this.setLog('Verba insuficiente (precisa de R$ 400)! Use Pitch Rápido ou Investir.');
        return;
      }
      this.busy = true;
      this.renderMoves();
      this.budget -= 400;
      const bonus = this.market === 'ALTA' ? 14 : 0;
      const dmg = 42 + bonus;
      this.damageBoss(
        dmg,
        bonus > 0 ? `📈 ROI MÁXIMO EM ALTA! Dano incrível de ${dmg}!` : `${hero} disparou ROI Máximo! Causou ${dmg} de dano!`,
        bonus > 0
      );
    },
    admInvest() {
      if (this.budget < 100) {
        Sound.error();
        this.setLog('Sem verba para investir (precisa de R$ 100)! Use Pitch Rápido.');
        return;
      }
      this.busy = true;
      this.renderMoves();
      Sound.select();
      const gain = this.market === 'ALTA' ? 450 : this.market === 'ESTÁVEL' ? 300 : 220;
      this.budget = this.budget - 100 + gain;
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 15);
      this.setLog(`Investimento no mercado (${this.market}) rendeu +R$ ${gain - 100} e +15 HP!`);
      this.updateUI();
      this.finishPlayerTurn();
    },
    admContingency() {
      if (this.budget < 150) {
        Sound.error();
        this.setLog('Precisa de R$ 150 para o plano de Contingência!');
        return;
      }
      this.busy = true;
      this.renderMoves();
      Sound.heal();
      this.budget -= 150;
      this.shieldTurn = true;
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 28);
      this.setLog('Plano de Contingência ativo! +28 HP e proteção contra o próximo turno!');
      this.updateUI();
      this.finishPlayerTurn();
    },

    redesFibra() {
      this.busy = true;
      this.renderMoves();
      if (this.ping > 180 && Math.random() < 0.5) {
        Sound.error();
        this.setLog(`📡 PING ALTO (${this.ping}ms)! Pacote perdido! Use Estabilizar Rota!`);
        this.finishPlayerTurn();
        return;
      }
      if (this.firewall) {
        this.damageBoss(10, '🛡️ Firewall bloqueou quase tudo! Apenas 10 de dano. Use Port Scan antes!');
      } else {
        this.damageBoss(48, '⚡ CONEXÃO FIBRA SEM FIREWALL! Dano devastador de 48!', true);
      }
    },
    redesPortScan() {
      this.busy = true;
      this.renderMoves();
      this.firewall = false;
      this.fwDownTurns = 2;
      this.damageBoss(14, '🔓 Port Scan concluído! Firewall derrubado por 2 turnos e 14 de dano!');
    },
    redesStabilize() {
      const hero = getCast().heroName;
      this.busy = true;
      this.renderMoves();
      Sound.heal();
      this.ping = 20;
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 22);
      this.setLog(`Rota estabilizada! Ping caiu para 20ms e ${hero} recuperou +22 HP!`);
      this.updateUI();
      this.finishPlayerTurn();
    },
    redesICMP() {
      this.busy = true;
      this.renderMoves();
      const dmg = this.firewall ? 16 : 22;
      this.damageBoss(dmg, `Pacote ICMP atravessou a rede! Causou ${dmg} de dano!`);
    },

    finishPlayerTurn() {
      if (this.bossHp <= 0) {
        setTimeout(() => this.victory(), 900);
        return;
      }
      setTimeout(() => this.bossTurn(), 1050);
    },

    bossTurn() {
      const hero = getCast().heroName;
      let dmg = 14 + Math.floor(Math.random() * 7);
      let msg = '';

      if (this.area === 'dev') {
        if (this.buggedMoveIdx < 0 && Math.random() < 0.45) {
          this.buggedMoveIdx = Math.random() < 0.5 ? 0 : 1;
          dmg = 12;
          msg = `Falcão & Alysson lançaram BUG CRÍTICO! Um golpe foi corrompido e causou ${dmg} de dano!`;
        } else {
          msg = `Falcão & Alysson usaram Loop Infinito! ${hero} sofreu ${dmg} de dano!`;
        }
      } else if (this.area === 'manut') {
        this.temp = Math.min(100, this.temp + 14);
        if (this.temp >= 85) {
          dmg += 10;
          msg = `Igor & Leôncio causaram Sobrecarga! Superaquecimento (${this.temp}°C) deu ${dmg} de dano!`;
        } else {
          msg = `Igor & Leôncio usaram Curto-Circuito! ${dmg} de dano e +14°C no gabinete!`;
        }
      } else if (this.area === 'adm') {
        if (this.shieldTurn) {
          dmg = Math.floor(dmg * 0.4);
          this.shieldTurn = false;
        }
        const markets = ['ALTA', 'ESTÁVEL', 'CRISE'];
        this.market = markets[Math.floor(Math.random() * markets.length)];
        if (Math.random() < 0.45) {
          const cut = Math.min(this.budget, 150);
          this.budget -= cut;
          msg = `Maryanne & Wendila aplicaram Auditoria! -R$ ${cut} e ${dmg} de dano! Mercado: ${this.market}.`;
        } else {
          msg = `Maryanne & Wendila usaram Corte de Custos! ${dmg} de dano! Mercado agora: ${this.market}.`;
        }
      } else if (this.area === 'redes') {
        if (this.fwDownTurns > 0) {
          this.fwDownTurns--;
          if (this.fwDownTurns === 0) this.firewall = true;
        }
        if (Math.random() < 0.5) {
          this.ping = Math.min(360, this.ping + 180);
          msg = `Dudu & Alisson dispararam Ataque DDoS! Ping subiu para ${this.ping}ms e ${dmg} de dano!`;
        } else {
          msg = `Dudu & Alisson usaram Pacote Corrompido! ${hero} sofreu ${dmg} de dano!`;
        }
      }

      Sound.hit();
      state.player.hp = Math.max(0, state.player.hp - dmg);
      this.shake('playerSpriteCanvas');
      this.setLog(msg);
      this.updateUI();

      if (state.player.hp <= 0) {
        setTimeout(() => this.defeat(), 1100);
      } else {
        setTimeout(() => {
          this.busy = false;
          this.renderMoves();
        }, 700);
      }
    },

    victory() {
      const cast = getCast();
      Sound.fanfare();
      if (Sound.enabled) Sound.setBgm('explore');
      const area = this.area;
      const data = getBossData(area);
      state.progress[area].boss = true;
      state.player.hp = state.player.maxHp;
      Storage.save();
      updateHUD();

      const earned = countBadges();
      const lines = [
        { speaker: data.name, char: data.char1, char2: data.char2, text: data.winText },
        { speaker: cast.heroUpper, char: cast.heroKey, text: `Consegui a ${AREA_INFO[area].badge}! (${earned}/4 Insígnias)` }
      ];
      if (earned === 4) {
        lines.push({
          speaker: cast.guideUpper,
          char: cast.guideKey,
          text: `${cast.heroName}, você conquistou TODAS as 4 Insígnias! Volte ao Pátio Central e venha falar comigo para assinar o seu contrato!`
        });
      }

      const fade = document.getElementById('fadeOverlay');
      if (fade) {
        fade.classList.add('active');
        setTimeout(() => {
          document.getElementById('battleOverlay').classList.remove('active');
          Dialogue.start(lines);
          setTimeout(() => {
            fade.classList.remove('active');
          }, 120);
        }, 180);
      } else {
        document.getElementById('battleOverlay').classList.remove('active');
        Dialogue.start(lines);
      }
    },

    defeat() {
      const cast = getCast();
      Sound.error();
      if (Sound.enabled) Sound.setBgm('explore');
      state.player.hp = state.player.maxHp;

      const lines = [
        { speaker: cast.guideUpper, char: cast.guideKey, text: `Quase lá, ${cast.heroName}! Eu restaurei suas energias. Respire fundo, use a mecânica especial da sala a seu favor e tente novamente!` }
      ];

      const fade = document.getElementById('fadeOverlay');
      if (fade) {
        fade.classList.add('active');
        setTimeout(() => {
          document.getElementById('battleOverlay').classList.remove('active');
          Dialogue.start(lines);
          setTimeout(() => {
            fade.classList.remove('active');
          }, 120);
        }, 180);
      } else {
        document.getElementById('battleOverlay').classList.remove('active');
        Dialogue.start(lines);
      }
    }
  };

  /* ==========================================================================
     9. CONTRATO INTERATIVO COM ASSINATURA EM CANVAS + HALL DA FAMA
  ========================================================================== */
  let hasSigned = false;

  function openContractScreen() {
    state.mode = 'contract';
    hasSigned = false;
    syncCharacterUI();
    document.getElementById('contractMsg').textContent = '';
    const canvas = document.getElementById('signatureCanvas');
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    document.getElementById('contractOverlay').classList.add('active');
  }

  function setupSignaturePad() {
    const canvas = document.getElementById('signatureCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let drawing = false;

    function getPos(e) {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY
      };
    }

    canvas.addEventListener('pointerdown', (e) => {
      drawing = true;
      hasSigned = true;
      canvas.setPointerCapture(e.pointerId);
      const p = getPos(e);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.strokeStyle = '#1e3a8a';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!drawing) return;
      const p = getPos(e);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    });

    canvas.addEventListener('pointerup', () => { drawing = false; });
    canvas.addEventListener('pointercancel', () => { drawing = false; });

    document.getElementById('btnClearSign').onclick = () => {
      Sound.beep();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      hasSigned = false;
      document.getElementById('contractMsg').textContent = '';
    };

    document.getElementById('btnConfirmSign').onclick = () => {
      if (!hasSigned) {
        Sound.error();
        document.getElementById('contractMsg').textContent = 'Por favor, assine no quadro acima antes de confirmar!';
        return;
      }
      const cast = getCast();
      Sound.fanfare();
      state.contractSigned = true;
      Storage.save();
      syncCharacterUI();
      document.getElementById('contractOverlay').classList.remove('active');
      document.getElementById('hallOfFameOverlay').classList.add('active');
      state.mode = 'hof';
      renderPortrait('hofHeroCanvas', cast.heroKey);
      renderPortrait('hofGuideCanvas', cast.guideKey);
      updateHUD();
    };
  }

  /* ==========================================================================
     10. EXPLORAÇÃO DO MAPA, COLISÃO E INTERAÇÕES
  ========================================================================== */
  let transitioning = false;

  function changeMap(toMap, tx, ty, dir) {
    if (transitioning) return;
    transitioning = true;
    Sound.door();
    const fade = document.getElementById('fadeOverlay');
    fade.classList.add('active');
    setTimeout(() => {
      state.currentMap = toMap;
      state.player.x = tx * TILE + 5;
      state.player.y = ty * TILE + 5;
      state.player.dir = dir;
      updateHUD();
      setTimeout(() => {
        fade.classList.remove('active');
        transitioning = false;

        // Cena de boas-vindas ao entrar no Pátio da Escola pela primeira vez
        if (toMap === 'courtyard' && !state.schoolIntroSeen) {
          state.schoolIntroSeen = true;
          const cast = getCast();
          Storage.save();
          Dialogue.start([
            { speaker: cast.guideUpper, char: cast.guideKey, text: `Olá, ${cast.heroFullName}! Seja muito ${cast.welcomeWord.toLowerCase()} à EEEP Jaime Alencar de Oliveira!` },
            { speaker: cast.heroUpper, char: cast.heroKey, text: `Oi, ${cast.guideName}! Acabei de chegar pela rua para conhecer o curso de Desenvolvimento de Sistemas.` },
            { speaker: cast.guideUpper, char: cast.guideKey, text: 'Eu vou ser seu guia pelo campus! Temos 4 áreas incríveis: Desenvolvimento, Manutenção, Administração e Redes.' },
            { speaker: cast.guideUpper, char: cast.guideKey, text: 'Em cada sala, conclua as 2 missões práticas e derrote a dupla de Chefes para ganhar as 4 Insígnias. Fale comigo aqui no pátio sempre que precisar!' }
          ]);
        }
      }, 150);
    }, 200);
  }

  function isSolidAt(px, py) {
    const map = MAPS[state.currentMap];
    const points = [
      { x: px + 2, y: py + 6 },
      { x: px + state.player.w - 2, y: py + 6 },
      { x: px + 2, y: py + state.player.h },
      { x: px + state.player.w - 2, y: py + state.player.h }
    ];

    for (const pt of points) {
      const c = Math.floor(pt.x / TILE);
      const r = Math.floor(pt.y / TILE);
      if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return true;
      const tile = map.grid[r][c];
      if (tile === 1 || tile === 3 || tile === 5 || tile === 7 || tile === 8 || tile === 10 || tile === 11) return true;

      if (map.theme === 'street') {
        const restaurantFence = [
          { x: 132, y: 128, w: 3, h: 50 },
          { x: 289, y: 128, w: 3, h: 50 },
          { x: 132, y: 174, w: 58, h: 4 },
          { x: 240, y: 174, w: 52, h: 4 }
        ];
        for (const box of restaurantFence) {
          if (pt.x >= box.x && pt.x <= box.x + box.w && pt.y >= box.y && pt.y <= box.y + box.h) {
            return true;
          }
        }
      }

      for (const ent of map.entities) {
        if (ent.type === 'sign' || ent.type === 'poster' || ent.type === 'shower' || ent.type === 'doom_pc') continue;
        if (ent.type === 'sofa') {
          const sx = ent.x * TILE;
          const sy = ent.y * TILE;
          const sw = (ent.w || 2) * TILE;
          const sh = (ent.h || 1) * TILE;
          if (pt.x >= sx && pt.x <= sx + sw && pt.y >= sy + 6 && pt.y <= sy + sh + 2) {
            return true;
          }
          continue;
        }
        const ex = ent.x * TILE;
        const ey = ent.y * TILE;
        if (pt.x > ex + 3 && pt.x < ex + TILE - 3 && pt.y > ey + 4 && pt.y < ey + TILE - 2) {
          return true;
        }
      }
    }
    return false;
  }

  function interact() {
    if (state.mode === 'dialogue') {
      Dialogue.nextLine();
      return;
    }
    if (state.mode === 'battle' && Battle.qteResolve) {
      Battle.qteResolve();
      return;
    }
    if (state.mode !== 'explore') return;

    const cast = getCast();
    const map = MAPS[state.currentMap];
    const cx = state.player.x + state.player.w / 2;
    const cy = state.player.y + state.player.h / 2;
    let fx = cx, fy = cy;
    if (state.player.dir === 'up') fy -= 24;
    if (state.player.dir === 'down') fy += 24;
    if (state.player.dir === 'left') fx -= 24;
    if (state.player.dir === 'right') fx += 24;

    let target = null;
    let bestDist = 44;
    for (const ent of map.entities) {
      if (ent.type === 'sofa') {
        const sx = ent.x * TILE;
        const sy = ent.y * TILE;
        const sw = (ent.w || 2) * TILE;
        const sh = (ent.h || 1) * TILE;
        const closestX = Math.max(sx, Math.min(fx, sx + sw));
        const closestY = Math.max(sy, Math.min(fy, sy + sh));
        const dist = Math.hypot(fx - closestX, fy - closestY);
        if (dist < bestDist) {
          bestDist = dist;
          target = ent;
        }
        continue;
      }
      const ex = ent.x * TILE + TILE / 2;
      const ey = ent.y * TILE + TILE / 2;
      const dist = Math.hypot(fx - ex, fy - ey);
      if (dist < bestDist) {
        bestDist = dist;
        target = ent;
      }
    }

    if (!target) return;

    if (target.type === 'shower') {
      Sound.shower();
      state.showered = true;
      state.player.hp = state.player.maxHp;
      updateHUD();
      Storage.save();
      Dialogue.start([
        { speaker: 'CHUVEIRO', char: cast.heroKey, text: 'Splashhh! Banho tomado e energia 100% renovada! Agora você já está pronto para sair pela porta e ir para a EEEP!' }
      ]);
    } else if (target.type === 'poster') {
      Dialogue.start([
        { speaker: target.title, char: cast.heroKey, text: target.text }
      ]);
    } else if (target.type === 'gta') {
      Dialogue.start([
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
      ]);
    } else if (target.type === 'micael') {
      Sound.select();
      Dialogue.start([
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
      ]);
    } else if (target.type === 'david') {
      if (!state.hasBurrito) {
        Sound.success();
        state.hasBurrito = true;
        syncCharacterUI();
        updateHUD();
        Storage.save();
        Dialogue.start([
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
        ]);
      } else if (!state.burritoActive) {
        Dialogue.start([
          {
            speaker: 'DAVID — ARRIBA SR CARLOS',
            char: 'david',
            text: 'O Super Burrito Californiano já está com você! Clique no botão [🌯 COMER] no topo da tela para ativar seus 1,1x de velocidade ilimitados!'
          }
        ]);
      } else {
        Dialogue.start([
          {
            speaker: 'DAVID — ARRIBA SR CARLOS',
            char: 'david',
            text: 'Dá pra ver que o Super Burrito Californiano já bateu! Você está voando baixo com 1,1x de velocidade!'
          }
        ]);
      }
    } else if (target.type === 'cafeteria_staff') {
      Sound.heal();
      state.player.hp = state.player.maxHp;
      updateHUD();
      Dialogue.start([
        {
          speaker: target.name,
          char: 'npc',
          text: `Bom apetite, ${cast.heroName}! Servi um prato reforçado do refeitório da EEEP. Sua energia foi 100% restaurada!`
        }
      ]);
    } else if (target.type === 'student') {
      Dialogue.start([
        { speaker: target.name, char: target.char || 'npc', text: target.text }
      ]);
    } else if (target.type === 'guide') {
      talkToGuide();
    } else if (target.type === 'sofa') {
      const isDamaged = state.player.hp < 100;
      if (isDamaged) {
        Dialogue.start([
          { speaker: 'SOFÁ DA ADMINISTRAÇÃO', char: cast.heroKey, text: 'Você se acomoda no macio e elegante sofá de couro vermelho da Administração. O descanso revitalizou suas forças!' },
          { speaker: 'SISTEMA', char: cast.heroKey, text: '✨ Seu HP foi totalmente recuperado (100 HP)!' }
        ], () => {
          Sound.heal();
          state.player.hp = 100;
          updateHUD();
        });
      } else {
        Dialogue.start([
          { speaker: 'SOFÁ DA ADMINISTRAÇÃO', char: cast.heroKey, text: 'Um clássico e aconchegante sofá de couro vermelho com manta listrada e capitonê. Um lugar perfeito para reuniões e descanso na Gestão!' }
        ]);
      }
    } else if (target.type === 'sign' || target.type === 'swing') {
      Dialogue.start([{ speaker: target.title || 'PLACA DA ESCOLA', char: cast.heroKey, text: target.text }]);
    } else if (target.type === 'doom_pc') {
      const cast = getCast();
      Dialogue.start([
        {
          speaker: 'PC RETRÔ DO LABORATÓRIO',
          char: cast.heroKey,
          text: 'Alguém deixou um terminal MS-DOS aberto rodando DOOM.EXE (1993) nesse computador!'
        }
      ], () => {
        DoomGame.start();
      });
    } else if (target.type === 'mission') {
      startMinigame(target.area, target.mNum);
    } else if (target.type === 'boss') {
      const prog = state.progress[target.area];
      const bData = getBossData(target.area);
      if (prog.boss) {
        Dialogue.start([
          { speaker: bData.name, char: bData.char1, char2: bData.char2, text: `Você já venceu nosso desafio e conquistou nossa Insígnia! Parabéns, ${cast.heroName}!` }
        ]);
      } else if (!prog.m1 || !prog.m2) {
        Dialogue.start(getBossPreMissionDialogue(target.area));
      } else {
        Dialogue.start(bData.intro, () => {
          transitionToBattle(target.area);
        }, { endMode: 'battle' });
      }
    }
  }

  /* ==========================================================================
     11. RENDERIZAÇÃO DOS CENÁRIOS TOP-DOWN (CASA, RUA, RESTAURANTE E ESCOLA)
  ========================================================================== */
  const canvas = document.getElementById('gameCanvas');
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  let animTick = 0;

  function drawHouseDecorations() {
    // 1. Pôster Pink Floyd (coluna 4, linha 0)
    const pfX = 4 * TILE + 4;
    ctx.fillStyle = '#09090b';
    ctx.fillRect(pfX, 4, 24, 24);
    ctx.strokeStyle = '#e2e8f0';
    ctx.strokeRect(pfX, 4, 24, 24);
    // Prisma + Arco-íris
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(pfX + 12, 8);
    ctx.lineTo(pfX + 6, 22);
    ctx.lineTo(pfX + 18, 22);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(pfX + 16, 14, 6, 2);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(pfX + 16, 16, 6, 2);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(pfX + 16, 18, 6, 2);

    // 2. Pôster Nirvana (coluna 5, linha 0)
    const nvX = 5 * TILE + 4;
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(nvX, 4, 24, 24);
    ctx.strokeStyle = '#facc15';
    ctx.strokeRect(nvX, 4, 24, 24);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(nvX + 12, 16, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillRect(nvX + 9, 13, 2, 2);
    ctx.fillRect(nvX + 13, 13, 2, 2);
    ctx.fillRect(nvX + 9, 18, 6, 1);

    // 3. Pôster Radiohead (coluna 6, linha 0)
    const rhX = 6 * TILE + 4;
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(rhX, 4, 24, 24);
    ctx.strokeStyle = '#a855f7';
    ctx.strokeRect(rhX, 4, 24, 24);
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(rhX + 5, 8, 14, 6);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(rhX + 7, 17, 10, 5);

    // 4. Cama Indie (colunas 1..2, linhas 1..2)
    ctx.fillStyle = '#312e81';
    ctx.fillRect(1 * TILE + 2, 1 * TILE + 2, 60, 58);
    ctx.fillStyle = '#6d28d9';
    ctx.fillRect(1 * TILE + 5, 1 * TILE + 22, 54, 34);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(1 * TILE + 8, 1 * TILE + 6, 22, 12);
    ctx.fillRect(1 * TILE + 34, 1 * TILE + 6, 22, 12);

    // 5. Mesa de PC Indie / Vitrola (coluna 1, linhas 6..7)
    ctx.fillStyle = '#78350f';
    ctx.fillRect(1 * TILE + 2, 6 * TILE + 2, 28, 60);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(1 * TILE + 6, 6 * TILE + 8, 18, 16);
    ctx.fillStyle = '#a855f7';
    ctx.fillRect(1 * TILE + 8, 6 * TILE + 10, 14, 10);
    // Vitrola + Vinil
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(1 * TILE + 15, 7 * TILE + 14, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(1 * TILE + 15, 7 * TILE + 14, 3, 0, Math.PI * 2);
    ctx.fill();

    // 6. Tapete redondo indie no centro do quarto
    ctx.fillStyle = 'rgba(139, 92, 246, 0.35)';
    ctx.beginPath();
    ctx.arc(4.5 * TILE, 5 * TILE, 34, 0, Math.PI * 2);
    ctx.fill();

    // 7. Pia e Vaso Sanitário do Banheiro (coluna 13)
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(13 * TILE + 4, 1 * TILE + 4, 24, 22);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(13 * TILE + 8, 1 * TILE + 8, 16, 12);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(13 * TILE + 6, 4 * TILE + 4, 20, 22);
  }

  function drawStreetFacade() {
    ctx.save();

    const drawDoor = (x, y, width, height, barred = false) => {
      ctx.fillStyle = '#2b211c';
      ctx.fillRect(x - 3, y - 3, width + 6, height + 4);
      if (barred) {
        ctx.fillStyle = '#64748b';
        ctx.fillRect(x, y, width, height);
        ctx.fillStyle = '#d1d5db';
        ctx.fillRect(x + 3, y + 3, width - 6, height - 6);
        ctx.fillStyle = '#475569';
        for (let barX = x + 5; barX < x + width - 3; barX += 5) {
          ctx.fillRect(barX, y + 4, 2, height - 8);
        }
        ctx.fillRect(x + 3, y + 2, width - 6, 2);
      } else {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(x, y, width, height);
        ctx.fillStyle = '#a45a22';
        ctx.fillRect(x + 4, y + 4, width - 8, height - 5);
        ctx.fillStyle = '#d08a42';
        ctx.fillRect(x + 5, y + 5, width - 10, 3);
        ctx.fillStyle = '#5b2b11';
        ctx.fillRect(x + width / 2 - 1, y + 5, 2, height - 7);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(x + width - 8, y + height / 2, 3, 3);
      }
    };

    const drawHouseWindow = () => {
      ctx.fillStyle = '#75452e';
      ctx.fillRect(18, 40, 30, 31);
      ctx.fillStyle = '#d1d5db';
      ctx.fillRect(20, 42, 26, 25);
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(22, 44, 10, 21);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(34, 44, 10, 21);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(24, 45, 2, 11);
      ctx.fillRect(36, 45, 2, 7);
      ctx.fillStyle = '#8b5e3c';
      ctx.fillRect(32, 42, 2, 25);
      ctx.fillRect(20, 54, 26, 2);
      ctx.fillRect(15, 69, 36, 3);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(35, 64, 10, 7);
      ctx.fillStyle = '#0f766e';
      ctx.fillRect(36, 65, 8, 4);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(39, 61, 2, 5);
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(38, 60, 2, 2);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(41, 61, 2, 2);
    };

    const drawWindow = (x, y, width, height) => {
      ctx.fillStyle = '#593a2c';
      ctx.fillRect(x - 2, y - 2, width + 4, height + 4);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x, y, width, height);
      ctx.fillStyle = '#25617a';
      ctx.fillRect(x + 2, y + 2, width - 4, height - 4);
      ctx.fillStyle = '#94a3b8';
      for (let barX = x + 5; barX < x + width; barX += 7) {
        ctx.fillRect(barX, y + 2, 2, height - 4);
      }
      ctx.fillRect(x + 2, y + height / 2, width - 4, 2);
      ctx.fillStyle = '#4b2f22';
      ctx.fillRect(x - 4, y + height, width + 8, 3);
    };

    // House facade, large paned window and warm porch light.
    ctx.fillStyle = '#172033';
    ctx.fillRect(1, 8, 128, 123);
    ctx.fillStyle = '#fff2c8';
    ctx.fillRect(5, 12, 120, 117);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(2, 10, 126, 17);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(5, 12, 120, 3);
    drawHouseWindow();
    ctx.fillStyle = '#443327';
    ctx.fillRect(54, 99, 2, 7);
    ctx.fillRect(52, 100, 6, 2);
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(53, 102, 4, 5);
    ctx.fillStyle = '#fff7b2';
    ctx.fillRect(54, 103, 2, 2);
    drawDoor(66, 99, 29, 32);
    // Mailbox at the edge of the porch.
    ctx.fillStyle = '#6b442c';
    ctx.fillRect(110, 117, 2, 14);
    ctx.fillStyle = '#263345';
    ctx.fillRect(103, 112, 14, 8);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(105, 114, 10, 4);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(104, 111, 3, 2);

    // Restaurant facade — screenshot-accurate Arriba Sr Carlos entrance.
    ctx.fillStyle = '#172033';
    ctx.fillRect(130, 8, 162, 124);
    ctx.fillStyle = '#ffead7';
    ctx.fillRect(134, 27, 154, 103);
    // Dark terracotta roof and warm yellow cornice.
    ctx.fillStyle = '#b45309';
    ctx.fillRect(131, 11, 158, 16);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(134, 12, 152, 12);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(135, 13, 150, 3);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(131, 26, 158, 3);
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(190, 18, 44, 4);

    // Sombrero above the restaurant sign.
    ctx.fillStyle = '#78350f';
    ctx.fillRect(190, 16, 44, 3);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(195, 10, 34, 8);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(200, 5, 24, 7);
    ctx.fillRect(205, 1, 14, 6);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(196, 14, 33, 3);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(200, 9, 25, 3);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(203, 4, 18, 2);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(187, 18, 50, 2);

    // Layered sign with a pixel taco emblem.
    ctx.fillStyle = '#512918';
    ctx.fillRect(148, 32, 126, 24);
    ctx.fillStyle = '#9a3412';
    ctx.fillRect(150, 34, 122, 20);
    ctx.fillStyle = '#166534';
    ctx.fillRect(153, 36, 116, 16);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1;
    ctx.strokeRect(151.5, 35.5, 119, 17);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(155, 48);
    ctx.lineTo(156, 42);
    ctx.lineTo(161, 38);
    ctx.lineTo(169, 38);
    ctx.lineTo(174, 42);
    ctx.lineTo(175, 48);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(158, 40, 3, 2);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(164, 40, 3, 2);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('ARRIBA SR CARLOS', 177, 47);

    // Colorful papel picado across the restaurant frontage.
    ctx.strokeStyle = '#78350f';
    ctx.beginPath();
    ctx.moveTo(136, 56);
    ctx.quadraticCurveTo(211, 67, 286, 56);
    ctx.stroke();
    const bannerColors = ['#ec4899', '#f59e0b', '#22c55e', '#38bdf8', '#ec4899', '#f59e0b', '#22c55e', '#38bdf8'];
    for (let i = 0; i < bannerColors.length; i++) {
      const flagX = 140 + i * 19;
      const flagY = 57 + Math.sin((i / (bannerColors.length - 1)) * Math.PI) * 7;
      ctx.fillStyle = bannerColors[i];
      ctx.fillRect(flagX, flagY, 12, 9);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(flagX + 3, flagY + 2, 2, 2);
      ctx.fillRect(flagX + 7, flagY + 5, 2, 2);
      ctx.fillStyle = bannerColors[i];
      ctx.beginPath();
      ctx.moveTo(flagX, flagY + 8);
      ctx.lineTo(flagX + 12, flagY + 8);
      ctx.lineTo(flagX + 6, flagY + 14);
      ctx.closePath();
      ctx.fill();
    }

    // Terracotta roof tiles over the entrance.
    ctx.fillStyle = '#78350f';
    ctx.fillRect(176, 56, 70, 18);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(178, 58, 66, 14);
    for (let tileX = 179; tileX < 243; tileX += 9) {
      ctx.fillStyle = '#92400e';
      ctx.fillRect(tileX, 58, 2, 14);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(tileX + 3, 60, 5, 4);
      ctx.fillRect(tileX + 3, 67, 5, 4);
    }

    // Brick corners, side windows and central wood entrance.
    ctx.fillStyle = '#9a3412';
    ctx.fillRect(134, 78, 8, 5);
    ctx.fillRect(138, 83, 8, 5);
    ctx.fillRect(134, 88, 8, 5);
    ctx.fillRect(280, 82, 8, 5);
    ctx.fillRect(276, 87, 8, 5);
    ctx.fillRect(280, 92, 8, 5);
    drawWindow(148, 84, 28, 30);
    drawWindow(246, 84, 28, 30);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(188, 76, 46, 56);
    ctx.fillStyle = '#9a3412';
    ctx.fillRect(191, 79, 40, 53);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(193, 82, 36, 50);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(196, 85, 30, 47);
    ctx.fillStyle = '#a45a22';
    ctx.fillRect(198, 87, 26, 43);
    ctx.fillStyle = '#c68a46';
    ctx.fillRect(200, 89, 22, 4);
    ctx.fillStyle = '#5b2b11';
    ctx.fillRect(210, 91, 2, 38);
    ctx.fillStyle = '#5b2b11';
    ctx.fillRect(198, 105, 26, 2);
    ctx.fillRect(198, 119, 26, 2);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(218, 111, 3, 3);

    // School facade: institutional white/gray finish with dark gray horizontal friezes.
    ctx.fillStyle = '#172033';
    ctx.fillRect(291, 7, 186, 124);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(295, 10, 180, 119);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(323, 17, 152, 76);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(323, 18, 152, 3);
    ctx.fillRect(323, 68, 152, 3);
    ctx.fillRect(323, 82, 152, 3);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(323, 21, 152, 2);
    ctx.fillRect(323, 71, 152, 2);

    // Upper-story windows with aligned gridwork.
    const drawSchoolGlass = (x, y, width, height, panes) => {
      ctx.fillStyle = '#334155';
      ctx.fillRect(x - 2, y - 2, width + 4, height + 4);
      ctx.fillStyle = '#164e63';
      ctx.fillRect(x, y, width, height);
      for (let pane = 0; pane < panes; pane++) {
        const paneX = x + (width / panes) * pane;
        ctx.fillStyle = pane % 2 ? '#38bdf8' : '#7dd3fc';
        ctx.fillRect(paneX + 2, y + 2, width / panes - 4, height - 4);
      }
      ctx.fillStyle = '#334155';
      ctx.fillRect(x + width / panes - 1, y, 2, height);
      ctx.fillRect(x + 2 * width / panes - 1, y, 2, height);
      ctx.fillRect(x, y + height / 2 - 1, width, 2);
    };
    drawSchoolGlass(326, 28, 36, 24, 2);
    drawSchoolGlass(397, 28, 62, 24, 4);
    drawSchoolGlass(326, 58, 36, 18, 2);

    // Main professional-education marquee.
    ctx.fillStyle = '#172033';
    ctx.fillRect(326, 43, 145, 24);
    ctx.fillStyle = '#475569';
    ctx.fillRect(328, 45, 141, 20);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(330, 47, 137, 16);
    ctx.strokeStyle = '#94a3b8';
    ctx.strokeRect(328.5, 45.5, 140, 19);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(334, 50, 9, 10);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(337, 52, 1, 6);
    ctx.fillRect(339, 52, 1, 6);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('EDUCAÇÃO PROFISSIONAL', 398, 57);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(454, 55, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(452, 53, 4, 4);

    // White entrance wing and its projecting ESCOLA canopy.
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(292, 17, 27, 57);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(319, 18, 4, 77);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(294, 19, 3, 73);

    // Lower-story windows, structural columns and EEEP green belt.
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(323, 104, 152, 44);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(323, 106, 152, 3);
    ctx.fillRect(323, 142, 152, 3);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(323, 104, 152, 5);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(323, 109, 152, 32);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(323, 88, 152, 16);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(323, 101, 152, 3);
    ctx.fillStyle = '#166534';
    ctx.fillRect(323, 88, 152, 13);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(323, 88, 152, 3);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('EEEP JAIME ALENCAR', 399, 99);

    drawSchoolGlass(382, 112, 24, 24, 2);
    drawSchoolGlass(414, 112, 24, 24, 2);
    drawSchoolGlass(446, 112, 24, 24, 3);

    // Structural columns and the centered metal entrance.
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(323, 112, 30, 30);
    ctx.fillStyle = '#334155';
    ctx.fillRect(326, 114, 24, 26);
    ctx.fillStyle = '#164e63';
    ctx.fillRect(328, 116, 20, 22);
    ctx.fillStyle = '#334155';
    ctx.fillRect(337, 116, 2, 22);
    ctx.fillRect(328, 126, 20, 2);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(326, 140, 24, 2);

    ctx.fillStyle = '#78350f';
    ctx.fillRect(317, 102, 8, 38);
    ctx.fillRect(350, 102, 8, 38);
    ctx.fillRect(407, 102, 8, 38);
    ctx.fillRect(469, 102, 8, 38);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(319, 104, 4, 34);
    ctx.fillRect(352, 104, 4, 34);
    ctx.fillRect(409, 104, 4, 34);
    ctx.fillRect(471, 104, 4, 34);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(317, 138, 8, 4);
    ctx.fillRect(350, 138, 8, 4);
    ctx.fillRect(407, 138, 8, 4);
    ctx.fillRect(469, 138, 8, 4);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(350, 106, 42, 40);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(354, 110, 34, 36);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(357, 115, 3, 29);
    ctx.fillRect(363, 115, 3, 29);
    ctx.fillRect(369, 115, 3, 29);
    ctx.fillRect(375, 115, 3, 29);
    ctx.fillRect(381, 115, 3, 29);
    ctx.fillRect(354, 128, 34, 3);
    ctx.fillStyle = '#d1d5db';
    ctx.fillRect(354, 110, 34, 2);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(350, 146, 42, 4);

    // Base planters and aligned flag planters.
    ctx.fillStyle = '#78350f';
    ctx.fillRect(300, 146, 44, 10);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(304, 142, 36, 5);
    for (let flowerX = 307; flowerX < 339; flowerX += 7) {
      ctx.fillStyle = flowerX % 14 === 5 ? '#f472b6' : '#facc15';
      ctx.fillRect(flowerX, 140 + (flowerX % 3), 3, 3);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(flowerX + 1, 144, 2, 4);
    }
    ctx.fillStyle = '#78350f';
    ctx.fillRect(370, 150, 20, 7);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(373, 146, 14, 5);
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(376, 145, 3, 3);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(382, 146, 3, 3);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(447, 146, 30, 10);
    ctx.fillStyle = '#166534';
    ctx.fillRect(451, 140, 22, 7);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(456, 137, 12, 8);
    ctx.fillRect(452, 142, 8, 5);
    ctx.fillRect(463, 142, 9, 5);

    ctx.restore();
  }

  function drawStreetDecor() {
    ctx.save();

    const drawFlower = (x, y, color) => {
      ctx.fillStyle = '#166534';
      ctx.fillRect(x, y + 2, 2, 4);
      ctx.fillStyle = color;
      ctx.fillRect(x - 1, y, 4, 3);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(x, y + 1, 2, 1);
    };

    const drawPlanter = (x, y, width) => {
      ctx.fillStyle = '#475569';
      ctx.fillRect(x, y, width, 16);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(x + 2, y + 3, width - 4, 10);
      ctx.fillStyle = '#166534';
      ctx.fillRect(x + 4, y + 3, width - 8, 3);
      for (let flowerX = x + 7; flowerX < x + width - 4; flowerX += 9) {
        drawFlower(flowerX, y + 4 + flowerX % 2, ['#f472b6', '#facc15', '#fb7185'][Math.floor(flowerX / 9) % 3]);
      }
      ctx.fillStyle = '#64748b';
      ctx.fillRect(x, y + 14, width, 2);
    };

    const drawFlag = (x, kind) => {
      ctx.fillStyle = '#64748b';
      ctx.fillRect(x, 104, 2, 48);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(x, 104, 1, 46);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(x - 1, 102, 4, 3);
      if (kind === 'br') {
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(x + 2, 107, 22, 14);
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(x + 5, 114);
        ctx.lineTo(x + 13, 108);
        ctx.lineTo(x + 21, 114);
        ctx.lineTo(x + 13, 120);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#2563eb';
        ctx.beginPath();
        ctx.arc(x + 13, 114, 3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(x + 2, 107, 7, 14);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(x + 9, 107, 7, 14);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(x + 16, 107, 8, 14);
        ctx.fillRect(x + 11, 112, 3, 4);
      }
    };

    const drawUmbrella = (cx, cy, colors) => {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 35, 21, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#78350f';
      ctx.fillRect(cx - 1, cy + 1, 3, 38);
      for (let panel = 0; panel < colors.length; panel++) {
        const start = Math.PI + (panel * Math.PI) / colors.length;
        const end = Math.PI + ((panel + 1) * Math.PI) / colors.length;
        ctx.fillStyle = colors[panel];
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, 19, start, end);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(cx - 2, cy - 1, 4, 3);
    };

    const drawTable = (cx, y) => {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.fillRect(cx - 17, y + 17, 34, 3);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(cx - 2, y + 5, 4, 13);
      ctx.fillStyle = '#5b341f';
      ctx.fillRect(cx - 15, y + 2, 30, 8);
      ctx.fillStyle = '#a45a22';
      ctx.fillRect(cx - 14, y + 2, 28, 4);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(cx - 8, y + 3, 5, 3);
      ctx.fillRect(cx + 4, y + 3, 5, 3);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(cx - 7, y + 4, 2, 1);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(cx + 5, y + 4, 2, 1);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(cx - 20, y + 8, 5, 10);
      ctx.fillRect(cx + 15, y + 8, 5, 10);
      ctx.fillRect(cx - 21, y + 8, 7, 2);
      ctx.fillRect(cx + 14, y + 8, 7, 2);
    };

    const drawFence = (x, width) => {
      ctx.fillStyle = '#5b341f';
      // Side returns close in each patio while leaving a small entrance in front.
      ctx.fillRect(x + 1, 148, 3, 32);
      ctx.fillRect(x + width - 4, 148, 3, 32);
      for (let sideY = 150; sideY < 180; sideY += 9) {
        ctx.fillRect(x, sideY, 8, 3);
        ctx.fillRect(x + width - 8, sideY, 8, 3);
      }
      const gateStart = x + Math.floor((width - 12) / 2);
      ctx.fillRect(x, 179, gateStart - x, 3);
      ctx.fillRect(gateStart + 12, 179, x + width - gateStart - 12, 3);
      ctx.fillRect(x, 188, gateStart - x, 3);
      ctx.fillRect(gateStart + 12, 188, x + width - gateStart - 12, 3);
      for (let postX = x + 2; postX < x + width; postX += 8) {
        if (postX > gateStart - 2 && postX < gateStart + 14) continue;
        ctx.fillRect(postX, 176, 3, 16);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(postX, 177, 2, 2);
        ctx.fillStyle = '#5b341f';
      }
    };

    const drawPot = (x, y, cactus = false) => {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.fillRect(x - 2, y + 14, 17, 3);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(x, y + 7, 13, 8);
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(x + 1, y + 7, 11, 2);
      if (cactus) {
        ctx.fillStyle = '#15803d';
        ctx.fillRect(x + 5, y - 2, 4, 10);
        ctx.fillRect(x + 2, y + 1, 3, 3);
        ctx.fillRect(x + 9, y + 2, 3, 3);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(x + 6, y, 1, 5);
      } else {
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(x + 5, y + 2, 3, 6);
        ctx.fillRect(x + 2, y + 4, 3, 2);
        ctx.fillRect(x + 8, y + 3, 3, 2);
      }
    };

    const drawWoodChair = (cx, y, facingLeft = false) => {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.fillRect(cx - 8, y + 15, 16, 3);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(cx - 7, y + 2, 14, 11);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(cx - 5, y + 4, 10, 7);
      ctx.fillStyle = '#5b341f';
      ctx.fillRect(cx - 7, y + 12, 14, 3);
      ctx.fillRect(cx - 6, y + 14, 3, 7);
      ctx.fillRect(cx + 3, y + 14, 3, 7);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(cx - 4, y + 5, 8, 2);
    };

    const drawSeatedClient = (x, y, skin, shirt, hair, facingLeft = false) => {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.fillRect(x - 8, y + 20, 16, 3);
      ctx.fillStyle = '#312e81';
      ctx.fillRect(x - 5, y + 12, 4, 8);
      ctx.fillRect(x + 2, y + 12, 4, 8);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(x - 8, y + 18, 16, 3);
      ctx.fillStyle = shirt;
      ctx.fillRect(x - 7, y + 4, 14, 10);
      ctx.fillStyle = skin;
      ctx.fillRect(x - 9, y + 7, 3, 6);
      ctx.fillRect(x + 6, y + 7, 3, 6);
      ctx.fillRect(x - 5, y - 3, 10, 8);
      ctx.fillStyle = hair;
      ctx.fillRect(x - 6, y - 5, 12, 4);
      ctx.fillRect(x - 6, y - 2, 2, 7);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(facingLeft ? x - 3 : x + 2, y, 2, 2);
      ctx.fillRect(facingLeft ? x + 2 : x - 4, y, 1, 1);
    };

    // Outdoor dining area: exact restaurant patio composition.
    drawUmbrella(160, 115, ['#ef4444', '#facc15', '#3b82f6', '#22c55e', '#ef4444', '#facc15']);
    drawUmbrella(260, 118, ['#ef4444', '#f8fafc', '#ef4444', '#f8fafc', '#ef4444', '#f8fafc']);

    // Cacti aligned just below the entrance sign.
    drawPot(181, 127, true);
    drawPot(226, 127, true);

    // Left dining table and two seated customers.
    ctx.fillStyle = '#78350f';
    ctx.fillRect(151, 139, 26, 6);
    ctx.fillStyle = '#a45a22';
    ctx.fillRect(153, 137, 22, 5);
    ctx.fillStyle = '#5b341f';
    ctx.fillRect(162, 143, 4, 13);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(156, 138, 4, 3);
    ctx.fillRect(168, 138, 4, 3);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(157, 138, 2, 1);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(169, 139, 2, 1);
    drawWoodChair(142, 136, true);
    drawWoodChair(186, 136, false);
    drawSeatedClient(142, 138, '#7c4a2d', '#f97316', '#451a03', true);
    drawSeatedClient(186, 138, '#f0c497', '#7c3aed', '#78350f', false);

    // Upper right dining table with one customer and empty chair.
    ctx.fillStyle = '#78350f';
    ctx.fillRect(248, 130, 25, 6);
    ctx.fillStyle = '#a45a22';
    ctx.fillRect(250, 128, 21, 5);
    ctx.fillStyle = '#5b341f';
    ctx.fillRect(258, 134, 4, 10);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(253, 129, 4, 3);
    ctx.fillRect(265, 129, 4, 3);
    drawWoodChair(240, 126, true);
    drawWoodChair(281, 126, false);
    drawSeatedClient(240, 128, '#f0c497', '#ec4899', '#78350f', true);

    // Lower right dining table with two seated customers.
    ctx.fillStyle = '#78350f';
    ctx.fillRect(246, 146, 27, 6);
    ctx.fillStyle = '#a45a22';
    ctx.fillRect(248, 144, 23, 5);
    ctx.fillStyle = '#5b341f';
    ctx.fillRect(258, 150, 4, 12);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(251, 145, 5, 3);
    ctx.fillRect(264, 145, 5, 3);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(252, 145, 2, 1);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(266, 146, 2, 1);
    drawWoodChair(238, 142, true);
    drawWoodChair(282, 142, false);
    drawSeatedClient(238, 144, '#7c4a2d', '#22c55e', '#09090b', true);
    drawSeatedClient(282, 144, '#f0c497', '#2563eb', '#78350f', false);

    // Closed wooden fence, with a single 52 px opening in the center of the front.
    ctx.fillStyle = '#5b341f';
    ctx.fillRect(132, 128, 3, 50);
    ctx.fillRect(289, 128, 3, 50);
    ctx.fillRect(132, 174, 58, 4);
    ctx.fillRect(240, 174, 52, 4);
    ctx.fillRect(132, 165, 58, 3);
    ctx.fillRect(240, 165, 52, 3);
    for (let postX = 136; postX <= 188; postX += 8) {
      ctx.fillRect(postX, 162, 3, 16);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(postX, 163, 2, 3);
      ctx.fillStyle = '#5b341f';
    }
    for (let postX = 244; postX <= 288; postX += 8) {
      ctx.fillRect(postX, 162, 3, 16);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(postX, 163, 2, 3);
      ctx.fillStyle = '#5b341f';
    }
    for (let sideY = 132; sideY <= 168; sideY += 9) {
      ctx.fillRect(132, sideY, 8, 3);
      ctx.fillRect(284, sideY, 8, 3);
    }
    drawPot(181, 152, false);
    drawPot(226, 152, false);

    // Flower beds, flag poles and facade planters for the school.
    drawPlanter(390, 148, 85);
    drawFlag(395, 'br');
    drawFlag(446, 'ce');

    // Asphalt cracks and storm drains.
    const drawCrack = (x, y, size) => {
      ctx.fillStyle = '#18212d';
      ctx.fillRect(x, y, size, 1);
      ctx.fillRect(x + size - 2, y - 3, 1, 4);
      ctx.fillRect(x + Math.floor(size / 2), y + 1, 1, 4);
      ctx.fillRect(x - 4, y - 3, 4, 1);
      ctx.fillStyle = '#556170';
      ctx.fillRect(x + 1, y - 1, Math.max(2, size - 3), 1);
    };
    const drawDrain = (x, y) => {
      ctx.fillStyle = '#111827';
      ctx.fillRect(x, y, 23, 10);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(x + 2, y + 2, 19, 6);
      ctx.fillStyle = '#1e293b';
      for (let slotX = x + 4; slotX < x + 20; slotX += 4) {
        ctx.fillRect(slotX, y + 3, 2, 4);
      }
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(x + 2, y + 1, 19, 1);
    };
    drawCrack(119, 207, 10);
    drawCrack(330, 207, 9);
    drawCrack(14, 241, 11);
    drawCrack(312, 239, 8);
    drawCrack(197, 278, 9);
    drawCrack(456, 282, 7);
    drawDrain(420, 194);
    drawDrain(70, 246);

    ctx.restore();
  }

  function drawSchoolInteriorProps(theme) {
    ctx.save();
    if (theme === 'courtyard') {
      // Pilares brancos com detalhe verde EEEP e faixa horizontal vermelha com extintor
      const pillars = [1, 5, 9, 13];
      pillars.forEach(c => {
        const px = c * TILE + 8;
        ctx.fillStyle = '#F5F7FA';
        ctx.fillRect(px, 4, 16, 26);
        ctx.fillStyle = '#C82333';
        ctx.fillRect(px, 16, 16, 4);
      });
      // Extintor de incêndio na coluna 11
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(11 * TILE + 12, 10, 8, 14);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(11 * TILE + 14, 7, 4, 3);
    } else if (theme === 'corridor') {
      // Escadaria central vermelha/cinza subindo para o 2º andar (colunas 6..8, linha 0)
      for (let step = 0; step < 5; step++) {
        ctx.fillStyle = step % 2 === 0 ? '#cbd5e1' : '#94a3b8';
        ctx.fillRect(6 * TILE + 2, 2 + step * 6, 3 * TILE - 4, 5);
      }
      // Corrimãos tubulares vermelhos na escada
      ctx.fillStyle = '#C82333';
      ctx.fillRect(6 * TILE, 0, 3, TILE);
      ctx.fillRect(9 * TILE - 3, 0, 3, TILE);
      ctx.fillRect(7 * TILE + 14, 0, 3, TILE);
    } else if (theme === 'corridor2f') {
      // Guarda-corpos tubulares vermelhos da passarela do 2º andar (linhas 6..8)
      ctx.fillStyle = '#C82333';
      ctx.fillRect(1 * TILE, 6 * TILE + 6, 4 * TILE, 4);
      ctx.fillRect(10 * TILE, 6 * TILE + 6, 4 * TILE, 4);
      // Vão aberto mostrando o pátio central lá embaixo
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(1 * TILE, 7 * TILE, 4 * TILE, 2 * TILE);
      ctx.fillRect(10 * TILE, 7 * TILE, 4 * TILE, 2 * TILE);
      ctx.fillStyle = '#1E7E34';
      ctx.beginPath();
      ctx.arc(3 * TILE, 8 * TILE, 12, 0, Math.PI * 2);
      ctx.arc(12 * TILE, 8 * TILE, 12, 0, Math.PI * 2);
      ctx.fill();
    } else if (theme === 'cafeteria') {
      // Estrutura metálica verde-escura no teto + cobogós brancos ao fundo
      ctx.fillStyle = '#1E7E34';
      ctx.fillRect(TILE, 2, 13 * TILE, 6);
      for (let bx = 2 * TILE; bx < 13 * TILE; bx += 2 * TILE) {
        ctx.fillRect(bx, 2, 4, 24);
      }
      // Cobogós vazados (paredes ventiladas) na direita
      ctx.fillStyle = '#F5F7FA';
      ctx.fillRect(13 * TILE + 6, 6, 20, 22);
      ctx.fillStyle = '#38bdf8';
      for (let cy = 8; cy < 26; cy += 5) {
        ctx.fillRect(13 * TILE + 9, cy, 5, 3);
        ctx.fillRect(13 * TILE + 17, cy, 5, 3);
      }
    }
    ctx.restore();
  }

  function drawTile(c, r, tile, theme) {
    const x = c * TILE;
    const y = r * TILE;

    if (theme === 'house') {
      if (c >= 9) {
        ctx.fillStyle = (c + r) % 2 === 0 ? '#e0f2fe' : '#bae6fd';
      } else {
        ctx.fillStyle = (c + r) % 2 === 0 ? '#d97706' : '#b45309';
      }
      ctx.fillRect(x, y, TILE, TILE);
    } else if (theme === 'street') {
      if (tile === 9) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(x, y, TILE, TILE);
        ctx.fillStyle = '#172f50';
        ctx.fillRect(x, y + 27, TILE, 5);
        if (r === 6) {
          ctx.fillStyle = '#facc15';
          ctx.fillRect(x + 5, y + 16, 22, 3);
        }
      } else {
        ctx.fillStyle = (c + r) % 2 === 0 ? '#cbd5e1' : '#94a3b8';
        ctx.fillRect(x, y, TILE, TILE);
      }
    } else if (theme === 'restaurant') {
      ctx.fillStyle = (c + r) % 2 === 0 ? '#fef3c7' : '#fed7aa';
      ctx.fillRect(x, y, TILE, TILE);
    } else if (theme === 'courtyard') {
      // Piso intertravado cinza claro da EEEP (do JSON)
      ctx.fillStyle = (c + r) % 2 === 0 ? '#e2e8f0' : '#cbd5e1';
      ctx.fillRect(x, y, TILE, TILE);
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.25)';
      ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
    } else if (theme === 'corridor' || theme === 'corridor2f') {
      // Piso cerâmico claro dos corredores da EEEP
      ctx.fillStyle = (c + r) % 2 === 0 ? '#F5F7FA' : '#e2e8f0';
      ctx.fillRect(x, y, TILE, TILE);
    } else if (theme === 'cafeteria') {
      // Piso de cimento queimado / cerâmica cinza em placas grandes
      ctx.fillStyle = (c + r) % 2 === 0 ? '#cbd5e1' : '#b8c2cc';
      ctx.fillRect(x, y, TILE, TILE);
      ctx.strokeStyle = '#94a3b8';
      ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
    } else if (theme === 'library') {
      ctx.fillStyle = (c + r) % 2 === 0 ? '#f3e8ff' : '#e9d5ff';
      ctx.fillRect(x, y, TILE, TILE);
    } else if (theme === 'dev') {
      ctx.fillStyle = (c + r) % 2 === 0 ? '#dbeafe' : '#cfe2ff';
      ctx.fillRect(x, y, TILE, TILE);
    } else if (theme === 'manut') {
      ctx.fillStyle = (c + r) % 2 === 0 ? '#ffedd5' : '#fed7aa';
      ctx.fillRect(x, y, TILE, TILE);
    } else if (theme === 'adm') {
      ctx.fillStyle = (c + r) % 2 === 0 ? '#fef9c3' : '#fef08a';
      ctx.fillRect(x, y, TILE, TILE);
    } else {
      ctx.fillStyle = (c + r) % 2 === 0 ? '#ede9fe' : '#ddd6fe';
      ctx.fillRect(x, y, TILE, TILE);
    }

    if (tile === 10) {
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
      ctx.fillStyle = '#7dd3fc';
      const drop = (animTick % 16);
      ctx.fillRect(x + 8, y + 6 + (drop % 14), 2, 5);
      ctx.fillRect(x + 16, y + 10 + ((drop + 6) % 14), 2, 5);
      ctx.fillRect(x + 22, y + 6 + ((drop + 11) % 14), 2, 5);
    } else if (tile === 11) {
      if (theme === 'courtyard') {
        // Bancos quadrados de alvenaria branca com assento de madeira escura
        ctx.fillStyle = '#F5F7FA';
        ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(x + 5, y + 5, TILE - 10, TILE - 10);
      } else if (theme === 'cafeteria') {
        // Mesas retangulares claras com cadeiras verde-água (turquesa)
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(x + 2, y + 6, TILE - 4, TILE - 12);
        ctx.fillStyle = '#14b8a6';
        ctx.fillRect(x + 6, y + 1, 8, 4);
        ctx.fillRect(x + 18, y + 1, 8, 4);
        ctx.fillRect(x + 6, y + TILE - 5, 8, 4);
        ctx.fillRect(x + 18, y + TILE - 5, 8, 4);
      } else {
        // Mesas de estudo da biblioteca
        ctx.fillStyle = '#92400e';
        ctx.fillRect(x + 2, y + 4, TILE - 4, TILE - 8);
      }
    } else if (tile === 2) {
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(x + 4, y + 8, 4, 6);
      ctx.fillRect(x + 18, y + 18, 4, 6);
      ctx.fillRect(x + 12, y + 4, 3, 5);
    } else if (tile === 1) {
      if (['courtyard', 'corridor', 'corridor2f', 'cafeteria', 'library'].includes(theme)) {
        // Paredes brancas da EEEP com faixa vermelha característica
        ctx.fillStyle = '#F5F7FA';
        ctx.fillRect(x, y, TILE, TILE);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(x, y + TILE - 5, TILE, 5);
        ctx.fillStyle = '#C82333';
        ctx.fillRect(x, y + 14, TILE, 4);
      } else {
        ctx.fillStyle = '#334155';
        ctx.fillRect(x, y, TILE, TILE);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(x, y + TILE - 6, TILE, 6);
        ctx.fillStyle = '#475569';
        ctx.fillRect(x + 2, y + 2, TILE - 4, 4);
      }
    } else if (tile === 3) {
      ctx.fillStyle = '#475569';
      ctx.fillRect(x + 2, y + 4, TILE - 4, TILE - 6);
      if (theme === 'restaurant') {
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(x + 4, y + 6, TILE - 8, TILE - 10);
      } else if (theme === 'corridor' || theme === 'corridor2f') {
        // Lockers (armários cinzas) nos corredores
        ctx.fillStyle = '#8C929A';
        ctx.fillRect(x + 3, y + 3, TILE - 6, TILE - 5);
        ctx.fillStyle = '#334155';
        ctx.fillRect(x + 15, y + 4, 2, TILE - 7);
        ctx.fillRect(x + 7, y + 8, 5, 2);
        ctx.fillRect(x + 20, y + 8, 5, 2);
      } else if (theme === 'cafeteria') {
        // Balcão térmico de merenda
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(x + 2, y + 4, TILE - 4, TILE - 6);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(x + 6, y + 8, TILE - 12, 10);
      } else if (theme === 'library') {
        // Estantes de livros coloridos
        ctx.fillStyle = '#78350f';
        ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(x + 5, y + 6, 4, 8);
        ctx.fillStyle = '#3b82f6';
        ctx.fillRect(x + 11, y + 6, 4, 8);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(x + 17, y + 6, 4, 8);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(x + 23, y + 6, 4, 8);
      } else if (theme === 'dev') {
        ctx.fillStyle = '#0ea5e9';
        ctx.fillRect(x + 6, y + 7, TILE - 12, 11);
      } else if (theme === 'manut') {
        ctx.fillStyle = '#f97316';
        ctx.fillRect(x + 5, y + 8, TILE - 10, 10);
      } else if (theme === 'adm') {
        ctx.fillStyle = '#ca8a04';
        ctx.fillRect(x + 4, y + 6, TILE - 8, TILE - 12);
      } else {
        ctx.fillStyle = '#1e1b4b';
        ctx.fillRect(x + 4, y + 4, TILE - 8, TILE - 8);
        ctx.fillStyle = (animTick + c) % 30 < 15 ? '#4ade80' : '#a855f7';
        ctx.fillRect(x + 8, y + 10, 4, 4);
        ctx.fillRect(x + 18, y + 10, 4, 4);
      }
    } else if (tile === 4) {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 2);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(x + 6, y + 6, TILE - 12, TILE - 8);
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(x + TILE - 8, y + TILE / 2, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(x + 6, y + 6, TILE - 12, 3);
    } else if (tile === 6) {
      if (['courtyard', 'corridor', 'corridor2f'].includes(theme)) {
        // Faixa lateral de piso vermelho sob as marquises (do JSON)
        ctx.fillStyle = '#C82333';
        ctx.fillRect(x, y, TILE, TILE);
        ctx.strokeStyle = 'rgba(255,255,255,0.18)';
        ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
      } else {
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(x + 6, y + 6, TILE - 12, TILE - 12);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(x + 10, y + 10, TILE - 20, 2);
      }
    } else if (tile === 8) {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(x + 10, y + 18, 12, 14);
      ctx.fillStyle = '#5b341f';
      ctx.fillRect(x + 12, y + 20, 3, 10);
      ctx.fillStyle = '#14532d';
      ctx.beginPath();
      ctx.arc(x + TILE / 2, y + 12, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.arc(x + TILE / 2, y + 10, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(x + TILE / 2 - 4, y + 8, 8, 0, Math.PI * 2);
      ctx.arc(x + TILE / 2 + 5, y + 12, 7, 0, Math.PI * 2);
      ctx.fill();
      if (theme === 'street') {
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(x + 8, y + 9, 3, 2);
        ctx.fillRect(x + 21, y + 6, 3, 2);
        ctx.fillStyle = '#f472b6';
        ctx.fillRect(x + 5, y + 29, 2, 2);
        ctx.fillRect(x + 25, y + 30, 2, 2);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(x + 7, y + 31, 2, 1);
        ctx.fillRect(x + 23, y + 28, 2, 1);
      }
    }
  }

  function drawRoomDecorations(theme) {
    const x = 5 * TILE;
    const y = 2;

    ctx.save();

    if (theme === 'dev') {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x + 2, y + 2, 156, 26);
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(x + 4, y + 4, 152, 3);
      ctx.fillStyle = '#111827';
      ctx.fillRect(x + 5, y + 8, 150, 15);
      ctx.font = 'bold 8px monospace';
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('</>', x + 10, y + 19);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(x + 42, y + 10, 42, 2);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(x + 42, y + 14, 58, 2);
      ctx.fillStyle = '#c084fc';
      ctx.fillRect(x + 42, y + 18, 33, 2);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(x + 107, y + 10, 40, 2);
      ctx.fillRect(x + 107, y + 14, 29, 2);
      ctx.fillRect(x + 107, y + 18, 45, 2);
    } else if (theme === 'manut') {
      ctx.fillStyle = '#292524';
      ctx.fillRect(x + 2, y + 2, 156, 26);
      ctx.fillStyle = '#78716c';
      ctx.fillRect(x + 5, y + 5, 150, 20);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(x + 7, y + 7, 146, 3);
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(x + 10, y + 12, 136, 10);
      ctx.fillStyle = '#d6d3d1';
      ctx.fillRect(x + 21, y + 12, 4, 8);
      ctx.fillRect(x + 18, y + 12, 10, 3);
      ctx.fillRect(x + 48, y + 13, 3, 7);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(x + 45, y + 11, 9, 4);
      ctx.fillStyle = '#60a5fa';
      ctx.fillRect(x + 76, y + 12, 18, 8);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(x + 80, y + 14, 10, 2);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(x + 119, y + 13, 18, 7);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(x + 122, y + 15, 12, 3);
    } else if (theme === 'adm') {
      ctx.fillStyle = '#713f12';
      ctx.fillRect(x + 2, y + 2, 156, 26);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(x + 5, y + 5, 150, 20);
      ctx.font = 'bold 7px monospace';
      ctx.fillStyle = '#78350f';
      ctx.fillText('QUADRO KANBAN', x + 9, y + 12);
      const cardColors = ['#60a5fa', '#facc15', '#4ade80'];
      cardColors.forEach((color, index) => {
        const cardX = x + 9 + index * 47;
        ctx.fillStyle = color;
        ctx.fillRect(cardX, y + 15, 40, 8);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
        ctx.fillRect(cardX + 4, y + 17, 24, 1);
        ctx.fillRect(cardX + 4, y + 20, 31, 1);
      });
    } else if (theme === 'redes') {
      ctx.fillStyle = '#1e1b4b';
      ctx.fillRect(x + 2, y + 2, 156, 26);
      ctx.fillStyle = '#312e81';
      ctx.fillRect(x + 5, y + 5, 150, 20);
      for (let rack = 0; rack < 3; rack++) {
        const rackX = x + 10 + rack * 49;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(rackX, y + 7, 42, 16);
        ctx.fillStyle = '#475569';
        ctx.fillRect(rackX + 3, y + 9, 36, 3);
        ctx.fillRect(rackX + 3, y + 14, 36, 3);
        ctx.fillRect(rackX + 3, y + 19, 36, 2);
        ctx.fillStyle = (animTick + rack * 8) % 24 < 12 ? '#4ade80' : '#22d3ee';
        ctx.fillRect(rackX + 6, y + 10, 2, 1);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(rackX + 6, y + 15, 2, 1);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(rackX + 6, y + 19, 2, 1);
      }
    }

    ctx.restore();
  }

  function drawPixelSofa(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.fillRect(4, 28, 56, 4);
    ctx.fillRect(8, 31, 48, 2);

    ctx.fillStyle = '#3b1d11';
    ctx.fillRect(4, 27, 4, 3);
    ctx.fillRect(30, 27, 4, 3);
    ctx.fillRect(56, 27, 4, 3);

    ctx.fillStyle = '#2b0b12';
    ctx.fillRect(2, 4, 60, 24);

    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(4, 5, 56, 12);

    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(5, 6, 26, 10);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(6, 6, 24, 2);
    ctx.fillStyle = '#fca5a5';
    ctx.fillRect(8, 6, 10, 1);
    ctx.fillStyle = '#450a0a';
    ctx.fillRect(11, 10, 3, 3);
    ctx.fillRect(21, 10, 3, 3);
    ctx.fillStyle = '#fee2e2';
    ctx.fillRect(12, 10, 1, 1);
    ctx.fillRect(22, 10, 1, 1);

    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(33, 6, 26, 10);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(34, 6, 24, 2);
    ctx.fillStyle = '#fca5a5';
    ctx.fillRect(36, 6, 10, 1);
    ctx.fillStyle = '#450a0a';
    ctx.fillRect(39, 10, 3, 3);
    ctx.fillRect(49, 10, 3, 3);
    ctx.fillStyle = '#fee2e2';
    ctx.fillRect(40, 10, 1, 1);
    ctx.fillRect(50, 10, 1, 1);

    ctx.fillStyle = '#2b0b12';
    ctx.fillRect(31, 5, 2, 12);

    ctx.fillStyle = '#450a0a';
    ctx.fillRect(4, 16, 56, 2);

    ctx.fillStyle = '#dc2626';
    ctx.fillRect(5, 18, 26, 9);
    ctx.fillStyle = '#f87171';
    ctx.fillRect(7, 18, 22, 1);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(5, 25, 26, 2);

    ctx.fillStyle = '#dc2626';
    ctx.fillRect(33, 18, 26, 9);
    ctx.fillStyle = '#f87171';
    ctx.fillRect(35, 18, 22, 1);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(33, 25, 26, 2);

    ctx.fillStyle = '#2b0b12';
    ctx.fillRect(31, 16, 2, 11);

    ctx.fillStyle = '#2b0b12';
    ctx.fillRect(1, 8, 5, 19);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(2, 9, 3, 17);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(2, 9, 3, 2);
    ctx.fillStyle = '#fca5a5';
    ctx.fillRect(3, 9, 1, 1);

    ctx.fillStyle = '#2b0b12';
    ctx.fillRect(58, 8, 5, 19);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(59, 9, 3, 17);

    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(58, 10, 4, 11);
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(58, 13, 4, 1);
    ctx.fillRect(58, 17, 4, 1);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(59, 21, 2, 2);

    ctx.restore();
  }

  function renderGame() {
    const cast = getCast();
    const map = MAPS[state.currentMap];
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        drawTile(c, r, map.grid[r][c], map.theme);
      }
    }

    if (map.theme === 'house') {
      drawHouseDecorations();
    } else if (map.theme === 'street') {
      drawStreetFacade();
      drawStreetDecor();
    } else if (['courtyard', 'corridor', 'corridor2f', 'cafeteria'].includes(map.theme)) {
      drawSchoolInteriorProps(map.theme);
    } else if (['dev', 'manut', 'adm', 'redes'].includes(map.theme)) {
      drawRoomDecorations(map.theme);
    }

    const renderList = [];

    map.entities.forEach(ent => {
      if (ent.type === 'sign' || ent.type === 'poster' || ent.type === 'shower') return;
      if (ent.type === 'doom_pc') {
        renderList.push({
          y: ent.y * TILE + 26,
          draw: () => {
            // Tela verde/vermelha piscando no monitor do PC
            ctx.fillStyle = animTick % 20 < 10 ? '#dc2626' : '#f97316';
            ctx.fillRect(ent.x * TILE + 7, ent.y * TILE + 8, TILE - 14, 9);
            drawFloatingTag(ent.x * TILE + 16, ent.y * TILE - 4, '🖥️ DOOM.EXE', '#991b1b', '#fde047');
          }
        });
        return;
      }
      if (ent.type === 'sofa') {
        renderList.push({
          y: ent.y * TILE + 28,
          draw: () => drawPixelSofa(ctx, ent.x * TILE, ent.y * TILE)
        });
        return;
      }
      const ex = ent.x * TILE;
      const ey = ent.y * TILE;

      if (ent.type === 'boss') {
        renderList.push({
          y: ey + 24,
          draw: () => {
            drawPixelChar(ctx, ex - 10, ey, 28, ent.char, 'down', 0);
            drawPixelChar(ctx, ex + 12, ey, 28, ent.char2, 'down', 0);
            const prog = state.progress[ent.area];
            const tag = prog.boss ? '★ VENCIDOS' : (prog.m1 && prog.m2) ? '⚔️ DESAFIAR!' : '🔒 FAÇA 2 MISSÕES';
            drawFloatingTag(ex + 16, ey - 6, tag, prog.boss ? '#16a34a' : (prog.m1 && prog.m2) ? '#dc2626' : '#475569');
          }
        });
      } else {
        const entityChar = ent.type === 'guide' ? cast.guideKey : ent.char;
        renderList.push({
          y: ey + 24,
          draw: () => {
            drawPixelChar(ctx, ex + 2, ey + 2, 28, entityChar, 'down', 0);
            if (ent.type === 'guide') {
              const allDone = countBadges() === 4 && !state.contractSigned;
              drawFloatingTag(ex + 16, ey - 4, allDone ? '★ CONTRATO!' : cast.guideUpper, allDone ? '#ca8a04' : '#2563eb');
            } else if (ent.type === 'mission') {
              const done = state.progress[ent.area]['m' + ent.mNum];
              drawFloatingTag(ex + 16, ey - 4, done ? `✓ M${ent.mNum}` : `! MISSÃO ${ent.mNum}`, done ? '#15803d' : '#2563eb');
            } else if (ent.type === 'david') {
              drawFloatingTag(ex + 16, ey - 4, state.hasBurrito ? '🌯 DAVID' : '🌯 BURRITO GRÁTIS!', '#ea580c');
            } else if (ent.type === 'cafeteria_staff') {
              drawFloatingTag(ex + 16, ey - 4, '🍲 MERENDA', '#16a34a');
            }
          }
        });
      }
    });

    // Jogador dinâmico (Lucas ou Helena)
    renderList.push({
      y: state.player.y + state.player.h,
      draw: () => drawPixelChar(ctx, state.player.x - 3, state.player.y - 4, 28, cast.heroKey, state.player.dir, state.player.frame)
    });

    renderList.sort((a, b) => a.y - b.y);
    renderList.forEach(item => item.draw());

    if (map.labels) {
      map.labels.forEach(lbl => {
        drawFloatingTag(lbl.x * TILE + 16, lbl.y * TILE, lbl.text, lbl.bg || '#0f172a', lbl.color);
      });
    }
  }

  function drawFloatingTag(cx, cy, text, bg = '#0f172a', color = '#fff') {
    ctx.save();
    ctx.font = 'bold 8px monospace';
    const w = ctx.measureText(text).width + 8;
    ctx.fillStyle = bg;
    ctx.fillRect(cx - w / 2, cy - 8, w, 12);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - w / 2, cy - 8, w, 12);
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.fillText(text, cx, cy + 1);
    ctx.restore();
  }

  /* ==========================================================================
     11B. EASTER EGG: DOOM ORIGINAL (1993) VIA JS-DOS + FALLBACK 3D OFFLINE
  ========================================================================== */
  const DoomGame = {
    active: false,
    modeType: 'jsdos', // 'jsdos' | 'raycaster'
    ci: null,
    dosInstance: null,
    sdkLoaded: false,
    rafId: null,
    BUNDLE_URLS: [
      'https://v8.js-dos.com/bundles/doom.jsdos',
      'https://cdn.dos.zone/custom/dos/doom.jsdos',
      'https://doszone-uploads.s3.dualstack.eu-central-1.amazonaws.com/custom/dos/doom.jsdos'
    ],

    loadJsDosSdk() {
      if (this.sdkLoaded && window.Dos) return Promise.resolve();
      return new Promise((resolve, reject) => {
        if (!document.getElementById('jsdos-css')) {
          const link = document.createElement('link');
          link.id = 'jsdos-css';
          link.rel = 'stylesheet';
          link.href = 'https://cdn.jsdelivr.net/npm/js-dos@8/dist/js-dos.css';
          document.head.appendChild(link);
        }
        if (window.Dos) {
          this.sdkLoaded = true;
          resolve();
          return;
        }
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/js-dos@8/dist/js-dos.js';
        script.async = true;
        script.onload = () => {
          this.sdkLoaded = true;
          resolve();
        };
        script.onerror = () => reject(new Error('Falha ao carregar SDK js-dos'));
        document.head.appendChild(script);
      });
    },

    setStatus(msg) {
      const el = document.getElementById('doomStats');
      if (el) el.textContent = msg;
    },

    async isValidZipUrl(url) {
      try {
        const res = await fetch(url);
        if (!res.ok) return false;
        const ctype = (res.headers.get('content-type') || '').toLowerCase();
        if (ctype.includes('text/html')) return false;
        const buf = await res.arrayBuffer();
        if (buf.byteLength < 1024) return false;
        const bytes = new Uint8Array(buf, 0, 2);
        // Assinatura mágica de arquivo ZIP ("PK")
        return bytes[0] === 0x50 && bytes[1] === 0x4b;
      } catch (e) {
        return false;
      }
    },

    async resolveBundleUrl() {
      // 1. Verifica se o usuário colocou um doom.jsdos real dentro de public/
      if (await this.isValidZipUrl('/doom.jsdos')) {
        return '/doom.jsdos';
      }
      // 2. Testa os mirrors oficiais do bundle Shareware do DOOM 1993
      for (const url of this.BUNDLE_URLS) {
        if (await this.isValidZipUrl(url)) {
          return url;
        }
      }
      return null;
    },

    async start() {
      if (this.active) return;
      this.active = true;
      this.modeType = 'jsdos';
      state.mode = 'doom';
      Sound.stopBgm();
      Sound.crit();

      const overlay = document.getElementById('doomOverlay');
      const container = document.getElementById('jsdosContainer');
      if (overlay) overlay.classList.add('active');
      if (container) container.innerHTML = '';
      this.setStatus('VERIFICANDO DOOM.JSDOS...');

      try {
        const [bundleUrl] = await Promise.all([
          this.resolveBundleUrl(),
          this.loadJsDosSdk()
        ]);

        if (!this.active) return;

        if (!bundleUrl) {
          throw new Error('Nenhum bundle ZIP válido encontrado online ou em /public/doom.jsdos');
        }

        this.setStatus('INICIANDO DOOM 1993...');

        this.dosInstance = window.Dos(container, {
          url: bundleUrl,
          autoStart: true,
          kiosk: true,
          theme: 'dark',
          onEvent: (event, arg) => {
            if (event === 'ci-ready') {
              this.ci = arg;
              this.setStatus('DOOM (1993) ATIVO!');
            }
          }
        });
      } catch (err) {
        console.warn('Fallback para Mini-DOOM 3D nativo:', err);
        if (!this.active) return;
        this.startFallbackRaycaster();
      }
    },

    // Fallback 3D automático caso o navegador bloqueie CORS/rede ou /public/doom.jsdos não exista
    startFallbackRaycaster() {
      this.modeType = 'raycaster';
      const container = document.getElementById('jsdosContainer');
      if (!container) return;
      container.innerHTML = '<canvas id="doomFallbackCanvas" width="480" height="252" style="width:100%;height:100%;image-rendering:pixelated;"></canvas>';

      const map = [
        [1,1,1,1,1,1,1,1,1,1,1,1],
        [1,0,0,0,0,0,0,0,0,0,0,1],
        [1,0,2,2,0,0,0,3,0,0,0,1],
        [1,0,2,0,0,0,0,3,0,0,0,1],
        [1,0,0,0,0,0,0,0,0,0,0,1],
        [1,0,0,0,3,3,0,0,0,2,0,1],
        [1,0,0,0,0,0,0,0,0,2,0,1],
        [1,0,2,0,0,0,0,0,0,0,0,1],
        [1,0,0,0,0,0,3,0,0,0,0,1],
        [1,1,1,1,1,1,1,1,1,1,1,1]
      ];
      let px = 1.5, py = 1.5, angle = 0.45, hp = 100, kills = 0, shootCd = 0, flash = 0, bob = 0;
      const enemies = [
        { x: 4.5, y: 2.5, hp: 2, alive: true, hit: 0 },
        { x: 9.5, y: 2.5, hp: 2, alive: true, hit: 0 },
        { x: 6.5, y: 6.5, hp: 2, alive: true, hit: 0 },
        { x: 2.5, y: 8.2, hp: 2, alive: true, hit: 0 },
        { x: 10.2, y: 7.5, hp: 3, alive: true, hit: 0 }
      ];

      this.setStatus('MODO OFFLINE • KILLS 0/5');
      this._fallbackShoot = () => {
        if (shootCd > 0) return;
        shootCd = 15;
        flash = 5;
        Sound.shot();
        for (const en of enemies) {
          if (!en.alive) continue;
          const dx = en.x - px, dy = en.y - py;
          const dist = Math.hypot(dx, dy);
          let rel = Math.atan2(dy, dx) - angle;
          while (rel > Math.PI) rel -= Math.PI * 2;
          while (rel < -Math.PI) rel += Math.PI * 2;
          if (Math.abs(rel) < 0.24 && dist < 7) {
            en.hp--;
            en.hit = 8;
            Sound.hit();
            if (en.hp <= 0) {
              en.alive = false;
              kills++;
              Sound.crit();
              this.setStatus(`MODO OFFLINE • KILLS ${kills}/5`);
            }
            break;
          }
        }
      };

      const canWalk = (nx, ny) => {
        const mx = Math.floor(nx), my = Math.floor(ny);
        return map[my] && map[my][mx] === 0;
      };

      const loop = () => {
        if (!this.active || this.modeType !== 'raycaster') return;
        if (shootCd > 0) shootCd--;
        if (flash > 0) flash--;
        if (Input.keys.left) angle -= 0.055;
        if (Input.keys.right) angle += 0.055;
        if (Input.keys.up) {
          const nx = px + Math.cos(angle) * 0.065;
          const ny = py + Math.sin(angle) * 0.065;
          if (canWalk(nx, py)) px = nx;
          if (canWalk(px, ny)) py = ny;
          bob += 0.22;
        }
        if (Input.keys.down) {
          const nx = px - Math.cos(angle) * 0.065;
          const ny = py - Math.sin(angle) * 0.065;
          if (canWalk(nx, py)) px = nx;
          if (canWalk(px, ny)) py = ny;
          bob += 0.22;
        }

        const c = document.getElementById('doomFallbackCanvas');
        if (c) {
          const dctx = c.getContext('2d');
          const W = c.width, H = c.height, viewH = H - 32;
          dctx.fillStyle = '#18181b';
          dctx.fillRect(0, 0, W, viewH / 2);
          dctx.fillStyle = '#3f3f46';
          dctx.fillRect(0, viewH / 2, W, viewH / 2);

          const rays = 120, fov = Math.PI / 3, stripW = W / rays;
          const zBuf = new Array(rays);
          for (let i = 0; i < rays; i++) {
            const ra = angle - fov / 2 + (i / rays) * fov;
            const rdx = Math.cos(ra), rdy = Math.sin(ra);
            let mx = Math.floor(px), my = Math.floor(py);
            const ddx = Math.abs(1 / (rdx || 0.0001)), ddy = Math.abs(1 / (rdy || 0.0001));
            let sx, sdx, sy, sdy;
            if (rdx < 0) { sx = -1; sdx = (px - mx) * ddx; } else { sx = 1; sdx = (mx + 1 - px) * ddx; }
            if (rdy < 0) { sy = -1; sdy = (py - my) * ddy; } else { sy = 1; sdy = (my + 1 - py) * ddy; }
            let hit = 0, side = 0;
            while (!hit) {
              if (sdx < sdy) { sdx += ddx; mx += sx; side = 0; }
              else { sdy += ddy; my += sy; side = 1; }
              hit = (map[my] && map[my][mx]) ? map[my][mx] : (map[my] ? 0 : 1);
            }
            const dist = Math.max(0.1, (side === 0 ? sdx - ddx : sdy - ddy) * Math.cos(ra - angle));
            zBuf[i] = dist;
            const wh = Math.min(viewH * 1.4, viewH / dist);
            const shade = Math.max(0.2, 1 - dist / 9) * (side === 1 ? 0.78 : 1);
            const col = hit === 2 ? [185, 45, 45] : hit === 3 ? [160, 115, 55] : [120, 120, 130];
            dctx.fillStyle = `rgb(${Math.floor(col[0]*shade)},${Math.floor(col[1]*shade)},${Math.floor(col[2]*shade)})`;
            dctx.fillRect(Math.floor(i * stripW), Math.floor((viewH - wh) / 2), Math.ceil(stripW) + 1, Math.ceil(wh));
          }

          enemies.filter(e => e.alive).sort((a, b) => Math.hypot(b.x - px, b.y - py) - Math.hypot(a.x - px, a.y - py)).forEach(en => {
            if (en.hit > 0) en.hit--;
            const dist = Math.hypot(en.x - px, en.y - py);
            let sa = Math.atan2(en.y - py, en.x - px) - angle;
            while (sa > Math.PI) sa -= Math.PI * 2;
            while (sa < -Math.PI) sa += Math.PI * 2;
            if (Math.abs(sa) < fov * 0.75 && dist > 0.3) {
              const sx = (0.5 + sa / fov) * W;
              const sz = Math.min(viewH * 0.9, (viewH / dist) * 0.75);
              const ri = Math.floor((sx / W) * rays);
              if (ri >= 0 && ri < rays && zBuf[ri] > dist) {
                dctx.fillStyle = en.hit > 0 ? '#fff' : '#dc2626';
                dctx.fillRect(sx - sz * 0.3, (viewH - sz) / 2 + sz * 0.2, sz * 0.6, sz * 0.65);
                dctx.fillStyle = '#4ade80';
                dctx.fillRect(sx - sz * 0.16, (viewH - sz) / 2 + sz * 0.32, sz * 0.1, sz * 0.08);
                dctx.fillRect(sx + sz * 0.06, (viewH - sz) / 2 + sz * 0.32, sz * 0.1, sz * 0.08);
              }
            }
          });

          const bx = Math.cos(bob) * 5, by = Math.abs(Math.sin(bob)) * 4;
          if (flash > 0) {
            dctx.fillStyle = '#facc15';
            dctx.beginPath();
            dctx.arc(W / 2 + bx, viewH - 54 + by, 18, 0, Math.PI * 2);
            dctx.fill();
          }
          dctx.fillStyle = '#27272a';
          dctx.fillRect(W / 2 - 10 + bx, viewH - 48 + by, 20, 48);
          dctx.fillStyle = '#18181b';
          dctx.fillRect(0, viewH, W, 32);
          dctx.fillStyle = '#facc15';
          dctx.font = 'bold 10px monospace';
          dctx.fillText(`SAÚDE: ${hp}%   KILLS: ${kills}/5   (COLOQUE doom.jsdos EM public/ P/ ORIGINAL)`, 14, viewH + 20);
        }
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    },

    sendKey(keyCode, pressed) {
      if (!this.active || !this.ci) return;
      try {
        this.ci.sendKeyEvent(keyCode, pressed);
      } catch (e) {}
    },

    shoot() {
      if (!this.active) return;
      if (this.modeType === 'raycaster' && this._fallbackShoot) {
        this._fallbackShoot();
        return;
      }
      this.sendKey(17, true);
      this.sendKey(13, true);
      setTimeout(() => {
        this.sendKey(17, false);
        this.sendKey(13, false);
      }, 90);
    },

    async stop() {
      if (!this.active) return;
      this.active = false;
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      try {
        if (this.ci && typeof this.ci.exit === 'function') {
          await this.ci.exit();
        }
        if (this.dosInstance && typeof this.dosInstance.stop === 'function') {
          await this.dosInstance.stop();
        }
      } catch (e) {}
      this.ci = null;
      this.dosInstance = null;

      const container = document.getElementById('jsdosContainer');
      if (container) container.innerHTML = '';

      const overlay = document.getElementById('doomOverlay');
      if (overlay) overlay.classList.remove('active');

      state.mode = 'explore';
      Input.keys.up = false;
      Input.keys.down = false;
      Input.keys.left = false;
      Input.keys.right = false;
      Sound.beep();
      if (Sound.enabled) Sound.setBgm('explore');
    }
  };

  /* ==========================================================================
     12. LOOP PRINCIPAL
  ========================================================================== */
  let showerPromptCooldown = 0;

  function updatePlayer() {
    if (showerPromptCooldown > 0) showerPromptCooldown--;
    if (state.mode !== 'explore' || transitioning) return;

    const currentSpeed = state.burritoActive ? BASE_PLAYER_SPEED * 1.1 : BASE_PLAYER_SPEED;

    let dx = 0, dy = 0;
    if (Input.keys.up) { dy = -currentSpeed; state.player.dir = 'up'; }
    else if (Input.keys.down) { dy = currentSpeed; state.player.dir = 'down'; }
    else if (Input.keys.left) { dx = -currentSpeed; state.player.dir = 'left'; }
    else if (Input.keys.right) { dx = currentSpeed; state.player.dir = 'right'; }

    if (dx !== 0 || dy !== 0) {
      const nx = state.player.x + dx;
      const ny = state.player.y + dy;
      if (!isSolidAt(nx, state.player.y)) state.player.x = nx;
      if (!isSolidAt(state.player.x, ny)) state.player.y = ny;

      state.player.stepTimer++;
      if (state.player.stepTimer % 10 === 0) {
        state.player.frame = (state.player.frame + 1) % 2;
      }

      const map = MAPS[state.currentMap];
      const pc = Math.floor((state.player.x + state.player.w / 2) / TILE);
      const pr = Math.floor((state.player.y + state.player.h / 2) / TILE);
      for (const p of map.portals) {
        if (p.x === pc && p.y === pr) {
          if (p.requiresShower && !state.showered) {
            if (showerPromptCooldown === 0) {
              showerPromptCooldown = 60;
              Sound.error();
              Input.keys.down = false;
              Dialogue.start([
                {
                  speaker: getCast().heroUpper,
                  char: getCast().heroKey,
                  text: 'Opa! Melhor eu ir no banheiro à direita tomar um banho antes de sair de casa!'
                }
              ]);
            }
            break;
          }
          changeMap(p.to, p.tx, p.ty, p.dir);
          break;
        }
      }
    } else {
      state.player.frame = 0;
    }
  }

  function gameLoop() {
    animTick++;
    updatePlayer();
    renderGame();
    requestAnimationFrame(gameLoop);
  }

  /* ==========================================================================
     13. EVENTOS DE TECLADO, MOUSE, SELEÇÃO DE PERSONAGEM E CONTROLES GBA
  ========================================================================== */
  function selectCharCard(charKey) {
    state.playerChar = charKey;
    Sound.beep();
    const cardLucas = document.getElementById('cardSelectLucas');
    const cardHelena = document.getElementById('cardSelectHelena');
    if (cardLucas && cardHelena) {
      cardLucas.style.border = charKey === 'lucas' ? '2px solid #facc15' : '2px solid transparent';
      cardHelena.style.border = charKey === 'helena' ? '2px solid #facc15' : '2px solid transparent';
    }
  }

  function openCharSelectFromTitle() {
    if (state.mode !== 'title') return;
    Sound.select();
    document.getElementById('titleScreen').classList.remove('active');
    document.getElementById('charSelectScreen').classList.add('active');
    state.mode = 'charSelect';
    renderPortrait('selectLucasCanvas', 'lucas');
    renderPortrait('selectHelenaCanvas', 'helena');
    selectCharCard(state.playerChar);
  }

  function confirmCharacterAndStart() {
    if (state.mode !== 'charSelect') return;
    Sound.success();
    syncCharacterUI();
    document.getElementById('charSelectScreen').classList.remove('active');
    state.mode = 'explore';
    updateHUD();
    if (Sound.enabled) Sound.setBgm('explore');

    if (!state.introSeen) {
      state.introSeen = true;
      const cast = getCast();
      Storage.save();
      Sound.rooster();
      Dialogue.start([
        {
          speaker: '🌅 AMANHECER — CÓ-CO-RO-CÓÓÓ!',
          char: cast.heroKey,
          text: 'Os galos estão cantando lá fora! Um novo dia começou no seu quarto.'
        },
        {
          speaker: cast.heroUpper,
          char: cast.heroKey,
          text: `Bocejo... Hoje é dia de visitar a EEEP Jaime Alencar de Oliveira! Primeiro vou passar no banheiro ali à direita para tomar um banho (aperte A perto do chuveiro).`
        }
      ]);
    }
  }

  function resetGame() {
    Sound.beep();
    Sound.stopBgm();
    state.currentMap = 'house';
    state.player.x = 3 * TILE + 5;
    state.player.y = 3 * TILE + 5;
    state.player.dir = 'down';
    state.player.hp = 100;
    state.contractSigned = false;
    state.introSeen = false;
    state.schoolIntroSeen = false;
    state.showered = false;
    state.hasBurrito = false;
    state.burritoActive = false;
    ['dev', 'manut', 'adm', 'redes'].forEach(k => {
      state.progress[k] = { m1: false, m2: false, boss: false };
    });
    syncCharacterUI();
    document.getElementById('hallOfFameOverlay').classList.remove('active');
    document.getElementById('charSelectScreen').classList.remove('active');
    document.getElementById('titleScreen').classList.add('active');
    state.mode = 'title';
    const btnCont = document.getElementById('btnContinueGame');
    if (btnCont) btnCont.style.display = Storage.hasSave() ? 'inline-block' : 'none';
    updateHUD();
  }

  const Input = new InputSystem({
    getMode: () => state.mode,
    startCharacterSelection: openCharSelectFromTitle,
    selectCharacter: selectCharCard,
    confirmCharacter: confirmCharacterAndStart,
    cancelCharacterSelection: () => {
      Sound.beep();
      document.getElementById('charSelectScreen').classList.remove('active');
      document.getElementById('titleScreen').classList.add('active');
      state.mode = 'title';
    },
    interact,
    closeMinigame,
    stopDoom: () => DoomGame.stop(),
    shootDoom: () => DoomGame.shoot(),
    sendDoomKey: (keyCode, pressed) => DoomGame.sendKey(keyCode, pressed),
    playBeep: () => Sound.beep()
  });

  // Botões GBA e UI
  document.getElementById('btnStartGame').onclick = openCharSelectFromTitle;
  document.getElementById('cardSelectLucas').onclick = () => selectCharCard('lucas');
  document.getElementById('cardSelectHelena').onclick = () => selectCharCard('helena');
  document.getElementById('btnConfirmChar').onclick = confirmCharacterAndStart;
  document.getElementById('dialogueOverlay').onclick = () => Dialogue.nextLine();
  document.getElementById('mgExitBtn').onclick = closeMinigame;
  document.getElementById('btnExitDoom').onclick = () => DoomGame.stop();
  document.getElementById('btnQteStop').onclick = () => { if (Battle.qteResolve) Battle.qteResolve(); };
  document.getElementById('btnBurrito').onclick = () => { if (state.mode === 'explore') consumeBurrito(); };

  document.getElementById('btnA').onclick = () => {
    if (state.mode === 'title') openCharSelectFromTitle();
    else if (state.mode === 'charSelect') confirmCharacterAndStart();
    else if (state.mode === 'doom') DoomGame.shoot();
    else interact();
  };
  document.getElementById('btnB').onclick = () => {
    if (state.mode === 'doom') DoomGame.stop();
    else if (state.mode === 'charSelect') {
      Sound.beep();
      document.getElementById('charSelectScreen').classList.remove('active');
      document.getElementById('titleScreen').classList.add('active');
      state.mode = 'title';
    } else if (state.mode === 'minigame') closeMinigame();
    else if (state.mode === 'dialogue') Dialogue.nextLine();
  };
  document.getElementById('btnGuide').onclick = () => {
    if (state.mode === 'explore') talkToGuide();
  };

  document.getElementById('btnAudio').onclick = () => {
    Sound.enabled = !Sound.enabled;
    document.getElementById('btnAudio').textContent = Sound.enabled ? '🔊 SOM' : '🔇 MUDO';
    if (Sound.enabled) {
      Sound.beep();
      if (state.mode === 'explore') Sound.setBgm('explore');
      else if (state.mode === 'battle') Sound.setBgm('battle');
    } else {
      Sound.stopBgm();
    }
  };

  document.getElementById('btnSaveGame').onclick = () => {
    Sound.select();
    Storage.save();
  };

  document.getElementById('btnContinueGame').onclick = () => {
    if (Storage.load()) {
      const cast = getCast();
      Sound.success();
      document.getElementById('titleScreen').classList.remove('active');
      state.mode = 'explore';
      updateHUD();
      if (Sound.enabled) Sound.setBgm('explore');
      Dialogue.start([
        { speaker: cast.guideUpper, char: cast.guideKey, text: `Jogo carregado com sucesso! ${cast.welcomeWord} de volta, ${cast.heroName}.` }
      ]);
    }
  };

  document.getElementById('btnContinueExplore').onclick = () => {
    Sound.beep();
    document.getElementById('hallOfFameOverlay').classList.remove('active');
    state.mode = 'explore';
  };
  document.getElementById('btnRestartGame').onclick = resetGame;

  /* ==========================================================================
     14. INICIALIZAÇÃO
  ========================================================================== */
  function initGame() {
    if (initGame._done) return;
    initGame._done = true;
    renderPortrait('titleLucas', 'lucas');
    renderPortrait('titleHelena', 'helena');
    syncCharacterUI();
    setupSignaturePad();
    if (Storage.hasSave()) {
      const btnCont = document.getElementById('btnContinueGame');
      if (btnCont) btnCont.style.display = 'inline-block';
    }
    updateHUD();
    gameLoop();
  }

  window.onload = initGame;
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', initGame);
  } else {
    initGame();
  }

  return { MAPS, drawTile, drawStreetFacade, drawPixelChar, drawFloatingTag };
})();

export const { MAPS, drawTile, drawStreetFacade, drawPixelChar, drawFloatingTag } = gameApi;
