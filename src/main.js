import { Sound } from './systems/Sound';
import { drawPixelChar, renderPortrait } from './render/CharacterRenderer';
import { MapRenderer } from './render/MapRenderer';
import { DialogueSystem } from './systems/DialogueSystem';
import { SaveSystem } from './systems/SaveSystem';
import { InputSystem } from './systems/InputSystem';
import {
  getMorningIntroDialogue,
  getShowerTakenDialogue,
  getShowerPromptDialogue,
  getSchoolIntroDialogue,
  getContinueGameDialogue,
  GTA_DIALOGUE,
  MICAEL_DIALOGUE,
  getDavidDialogue,
  getBurritoDialogue,
  getCafeteriaDialogue,
  getSofaDialogue,
  getDoomPcDialogue,
  getGuidePhoneDialogue,
  getGuideContractDialogue,
  getGuideSignedDialogue,
  getGuideStatusDialogue,
  MISSION_ALREADY_DONE_DIALOGUE,
  getMissionIntroDialogue,
  getMissionCompleteDialogue,
  getBossPreMissionDialogue,
  getBossDefeatedDialogue,
  getBattleVictoryDialogue,
  getBattleDefeatDialogue
} from './data/dialogues';
import { MAPS as MAP_DATA } from './data/maps';
import { getBossData } from './data/bosses';
import { runDevM1 } from './minigames/devM1';
import { runDevM2 } from './minigames/devM2';
import { runManutM1 } from './minigames/manutM1';
import { runManutM2 } from './minigames/manutM2';
import { runAdmM1 } from './minigames/admM1';
import { runAdmM2 } from './minigames/admM2';
import { runRedesM1 } from './minigames/redesM1';
import { runRedesM2 } from './minigames/redesM2';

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
      if (data.currentMap && MAP_DATA[data.currentMap]) {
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
  function syncCharacterUI() {
    const cast = getCast();

    const guideEntity = MAP_DATA.courtyard.entities.find(e => e.type === 'guide');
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
    const cast = getCast();
    if (state.burritoActive) {
      Dialogue.start(getBurritoDialogue(true, cast));
      return;
    }
    if (!state.hasBurrito) return;
    Sound.eat();
    state.burritoActive = true;
    state.player.hp = state.player.maxHp;
    syncCharacterUI();
    Storage.save();
    Dialogue.start(getBurritoDialogue(false, cast));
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
      Dialogue.start(getGuidePhoneDialogue(cast));
      return;
    }

    const earned = countBadges();

    if (earned === 4 && !state.contractSigned) {
      Sound.fanfare();
      Dialogue.start(getGuideContractDialogue(cast), () => {
        openContractScreen();
      });
      return;
    }

    Sound.heal();
    state.player.hp = state.player.maxHp;

    if (state.contractSigned) {
      Dialogue.start(getGuideSignedDialogue(cast));
      return;
    }

    const pending = ['dev', 'manut', 'adm', 'redes'].filter(k => !state.progress[k].boss);
    const names = pending.map(k => AREA_INFO[k].name.replace('LAB. ', '').replace('OFICINA DE ', '').replace('SALA DE ', '').replace('CENTRAL DE ', ''));

    Dialogue.start(getGuideStatusDialogue(cast, earned, names));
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
    Dialogue.start(getMissionCompleteDialogue(AREA_INFO[area].name, AREA_INFO[area].bosses, mNum, bothDone, cast));
    updateHUD();
  }

  function openMinigameScreen(area, mNum) {
    const overlay = document.getElementById('minigameOverlay');
    const body = document.getElementById('mgBody');
    const feedback = document.getElementById('mgFeedback');
    const title = document.getElementById('mgTitle');
    const status = document.getElementById('mgStatus');
    if (!overlay || !body || !feedback || !title || !status) return;

    state.mode = 'minigame';
    feedback.textContent = '';
    body.innerHTML = '';
    overlay.classList.add('active');
    const context = {
      body,
      feedback,
      title,
      status,
      sound: Sound,
      completeMission: missionNumber => completeMission('dev', missionNumber)
    };
    const manutContext = {
      ...context,
      completeMission: missionNumber => completeMission('manut', missionNumber)
    };
    const admContext = {
      ...context,
      completeMission: missionNumber => completeMission('adm', missionNumber)
    };
    const redesContext = {
      ...context,
      completeMission: missionNumber => completeMission('redes', missionNumber)
    };

    if (area === 'dev' && mNum === 1) activeMinigameCleanup = runDevM1(context);
    else if (area === 'dev' && mNum === 2) activeMinigameCleanup = runDevM2({ ...context, heroName: getCast().heroName });
    else if (area === 'manut' && mNum === 1) activeMinigameCleanup = runManutM1(manutContext);
    else if (area === 'manut' && mNum === 2) activeMinigameCleanup = runManutM2(manutContext);
    else if (area === 'adm' && mNum === 1) activeMinigameCleanup = runAdmM1(admContext);
    else if (area === 'adm' && mNum === 2) activeMinigameCleanup = runAdmM2(admContext);
    else if (area === 'redes' && mNum === 1) activeMinigameCleanup = runRedesM1(redesContext);
    else if (area === 'redes' && mNum === 2) activeMinigameCleanup = runRedesM2(redesContext);
  }

  function startMinigame(area, mNum) {
    if (state.progress[area]['m' + mNum]) {
      Dialogue.start(MISSION_ALREADY_DONE_DIALOGUE);
      return;
    }

    const cast = getCast();
    const intro = getMissionIntroDialogue(area, mNum, cast);
    Dialogue.start(intro, () => {
      openMinigameScreen(area, mNum);
    }, { endMode: 'minigame' });
  }

  /* ==========================================================================
     8. SISTEMA DE BATALHA POKÉMON FIRERED + 4 MECÂNICAS ESPECIAIS ÚNICAS
  ========================================================================== */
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
      const data = getBossData(area, cast);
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
      const data = getBossData(area, cast);
      state.progress[area].boss = true;
      state.player.hp = state.player.maxHp;
      Storage.save();
      updateHUD();

      const earned = countBadges();
      const lines = getBattleVictoryDialogue(data, AREA_INFO[area].badge, earned, cast);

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

      const lines = getBattleDefeatDialogue(cast);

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
          Dialogue.start(getSchoolIntroDialogue(cast));
        }
      }, 150);
    }, 200);
  }

  function isSolidAt(px, py) {
    const map = MAP_DATA[state.currentMap];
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
    const map = MAP_DATA[state.currentMap];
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
      Dialogue.start(getShowerTakenDialogue(cast));
    } else if (target.type === 'poster') {
      Dialogue.start([
        { speaker: target.title, char: cast.heroKey, text: target.text }
      ]);
    } else if (target.type === 'gta') {
      Dialogue.start(GTA_DIALOGUE);
    } else if (target.type === 'micael') {
      Sound.select();
      Dialogue.start(MICAEL_DIALOGUE);
    } else if (target.type === 'david') {
      if (!state.hasBurrito) {
        Sound.success();
        state.hasBurrito = true;
        syncCharacterUI();
        updateHUD();
        Storage.save();
        Dialogue.start(getDavidDialogue('first', cast));
      } else if (!state.burritoActive) {
        Dialogue.start(getDavidDialogue('hasBurrito', cast));
      } else {
        Dialogue.start(getDavidDialogue('active', cast));
      }
    } else if (target.type === 'cafeteria_staff') {
      Sound.heal();
      state.player.hp = state.player.maxHp;
      updateHUD();
      Dialogue.start(getCafeteriaDialogue(target.name, cast));
    } else if (target.type === 'student') {
      Dialogue.start([
        { speaker: target.name, char: target.char || 'npc', text: target.text }
      ]);
    } else if (target.type === 'guide') {
      talkToGuide();
    } else if (target.type === 'sofa') {
      const isDamaged = state.player.hp < 100;
      if (isDamaged) {
        Dialogue.start(getSofaDialogue(true, cast), () => {
          Sound.heal();
          state.player.hp = 100;
          updateHUD();
        });
      } else {
        Dialogue.start(getSofaDialogue(false, cast));
      }
    } else if (target.type === 'sign' || target.type === 'swing') {
      Dialogue.start([{ speaker: target.title || 'PLACA DA ESCOLA', char: cast.heroKey, text: target.text }]);
    } else if (target.type === 'doom_pc') {
      const cast = getCast();
      Dialogue.start(getDoomPcDialogue(cast), () => {
        DoomGame.start();
      });
    } else if (target.type === 'mission') {
      startMinigame(target.area, target.mNum);
    } else if (target.type === 'boss') {
      const prog = state.progress[target.area];
      const bData = getBossData(target.area, cast);
      if (prog.boss) {
        Dialogue.start(getBossDefeatedDialogue(bData.name, cast.heroName));
      } else if (!prog.m1 || !prog.m2) {
        Dialogue.start(getBossPreMissionDialogue(target.area, cast));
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

  const mapRenderer = new MapRenderer(ctx);

  function drawTile(c, r, tile, theme) {
    mapRenderer.drawTile(c, r, tile, theme, animTick);
  }

  function drawStreetFacade() {
    mapRenderer.drawStreetFacade();
  }

  function renderGame() {
    mapRenderer.renderGame({
      map: MAP_DATA[state.currentMap],
      player: state.player,
      cast: getCast(),
      progress: state.progress,
      contractSigned: state.contractSigned,
      hasBurrito: state.hasBurrito,
      animTick,
      countBadges
    });
  }

  function drawFloatingTag(cx, cy, text, bg = '#0f172a', color = '#fff') {
    mapRenderer.drawFloatingTag(cx, cy, text, bg, color);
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

      const map = MAP_DATA[state.currentMap];
      const pc = Math.floor((state.player.x + state.player.w / 2) / TILE);
      const pr = Math.floor((state.player.y + state.player.h / 2) / TILE);
      for (const p of map.portals) {
        if (p.x === pc && p.y === pr) {
          if (p.requiresShower && !state.showered) {
            if (showerPromptCooldown === 0) {
              showerPromptCooldown = 60;
              Sound.error();
              Input.keys.down = false;
              Dialogue.start(getShowerPromptDialogue(getCast()));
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
      Dialogue.start(getMorningIntroDialogue(cast));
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
      Dialogue.start(getContinueGameDialogue(cast));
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

  return { MAPS: MAP_DATA, drawTile, drawStreetFacade, drawPixelChar, drawFloatingTag };
})();

export const { MAPS, drawTile, drawStreetFacade, drawFloatingTag } = gameApi;
export { drawPixelChar };
