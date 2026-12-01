import { Sound } from './systems/Sound';
import { renderPortrait } from './render/CharacterRenderer';
import { MapRenderer } from './render/MapRenderer';
import { DialogueSystem } from './systems/DialogueSystem';
import { SaveSystem } from './systems/SaveSystem';
import { InputSystem } from './systems/InputSystem';
import { BattleSystem } from './systems/BattleSystem';
import { ContractSystem } from './systems/ContractSystem';
import { ExplorationSystem } from './systems/ExplorationSystem';
import { UiController } from './systems/UiController';
import { DoomSystem } from './systems/DoomSystem';
import type {
  GameState,
  CastInfo,
  CourseAreaKey,
  AreaInfo,
  Direction
} from './types/game';
import {
  getDialogueById,
  getContinueGameDialogue,
  getBurritoDialogue,
  MISSION_ALREADY_DONE_DIALOGUE,
  getMissionCompleteDialogue,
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

let runtimeInitialized = false;
let cleanupRuntime: (() => void) | null = null;

export function destroyGame(): void {
  cleanupRuntime?.();
  cleanupRuntime = null;
  runtimeInitialized = false;
}

export function initializeGame(): void {
  if (runtimeInitialized) return;
  runtimeInitialized = true;

  const gameApi = (() => {
  'use strict';

  const TILE = 32;
  const BASE_PLAYER_SPEED = 2.4;
  const CANVAS_WIDTH = 480;
  const CANVAS_HEIGHT = 320;
  const MAPS_BY_NAME: Record<string, (typeof MAP_DATA)[keyof typeof MAP_DATA]> = MAP_DATA;
  const getElement = (id: string): HTMLElement => {
    const element = document.getElementById(id);
    if (!element) throw new Error(`Required element not found: #${id}`);
    return element;
  };
  let saveNoticeTimer: ReturnType<typeof setTimeout> | null = null;
  let gameLoopRafId: number | null = null;
  const isDirection = (value: string): value is Direction =>
    value === 'up' || value === 'down' || value === 'left' || value === 'right';
  const isProgressState = (value: unknown): value is GameState['progress'] => {
    if (!value || typeof value !== 'object') return false;
    const progress = value as Record<string, unknown>;
    return (['dev', 'manut', 'adm', 'redes'] as const).every(area => {
      const entry = progress[area];
      if (!entry || typeof entry !== 'object') return false;
      const areaProgress = entry as Record<string, unknown>;
      return typeof areaProgress.m1 === 'boolean'
        && typeof areaProgress.m2 === 'boolean'
        && typeof areaProgress.boss === 'boolean';
    });
  };

  function showSaveNotice(): void {
    const el = document.getElementById('saveToast');
    if (!el) return;
    el.classList.add('visible');
    if (saveNoticeTimer) clearTimeout(saveNoticeTimer);
    saveNoticeTimer = setTimeout(() => {
      el.classList.remove('visible');
      saveNoticeTimer = null;
    }, 1800);
  }

  /* ==========================================================================
     2. ESTADO GLOBAL DO JOGO E ELENCO DINÂMICO
  ========================================================================== */
  const state: GameState = {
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
      if (isProgressState(data.progress)) state.progress = data.progress;
      state.contractSigned = !!data.contractSigned;
      state.introSeen = !!data.introSeen;
      state.schoolIntroSeen = !!data.schoolIntroSeen;
      state.showered = !!data.showered;
      state.hasBurrito = !!data.hasBurrito;
      state.burritoActive = !!data.burritoActive;
      if (data.currentMap && MAPS_BY_NAME[data.currentMap]) {
        state.currentMap = data.currentMap;
      }
      if (data.player) {
        state.player.x = data.player.x ?? state.player.x;
        state.player.y = data.player.y ?? state.player.y;
        if (typeof data.player.dir === 'string' && isDirection(data.player.dir)) {
          state.player.dir = data.player.dir;
        }
        state.player.hp = data.player.hp ?? 100;
        state.player.maxHp = data.player.maxHp ?? 100;
      }
      syncCharacterUI();
    },
    showSaveNotice
  );

  function getCast(): CastInfo {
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

  const AREA_INFO: Record<string, AreaInfo> = {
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
  function syncCharacterUI(): void {
    uiController.syncCharacterUI();
  }

  function consumeBurrito(): void {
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
    showOverlay: () => getElement('dialogueOverlay').classList.add('active'),
    hideOverlay: () => getElement('dialogueOverlay').classList.remove('active'),
    setSpeaker: (speaker) => {
      getElement('dialogueSpeaker').textContent = speaker;
    },
    setText: (text) => {
      getElement('dialogueText').textContent = text;
    },
    getDefaultCharacter: () => getCast().heroKey,
    renderPortrait: (character, secondCharacter) => {
      renderPortrait('portraitCanvas', character, secondCharacter);
    },
    playBeep: () => Sound.beep()
  });

  const uiController = new UiController({
    state,
    maps: MAPS_BY_NAME,
    areaInfo: AREA_INFO,
    sound: Sound,
    getCast,
    renderPortrait: (canvasId, charKey) => renderPortrait(canvasId, charKey),
    startDialogue: lines => Dialogue.start(lines),
    save: () => Storage.save()
  });

  /* ==========================================================================
     6. HUD E SISTEMA DO GUIA DINÂMICO
  ========================================================================== */
  function countBadges(): number {
    return uiController.countBadges();
  }

  function updateHUD(): void {
    uiController.updateHUD();
  }

  function talkToGuide(): void {
    const cast = getCast();
    if (state.currentMap === 'house' || state.currentMap === 'street' || state.currentMap === 'restaurant') {
      Dialogue.start(getDialogueById('guide', cast, { guideStage: 'phone' }));
      return;
    }

    const earned = countBadges();

    if (earned === 4 && !state.contractSigned) {
      Sound.fanfare();
      Dialogue.start(getDialogueById('guide', cast, { guideStage: 'contract' }), () => {
        openContractScreen();
      });
      return;
    }

    Sound.heal();
    state.player.hp = state.player.maxHp;

    if (state.contractSigned) {
      Dialogue.start(getDialogueById('guide', cast, { guideStage: 'signed' }));
      return;
    }

    const areas: CourseAreaKey[] = ['dev', 'manut', 'adm', 'redes'];
    const pending = areas.filter(area => !state.progress[area].boss);
    const names = pending.map(k => AREA_INFO[k].name.replace('LAB. ', '').replace('OFICINA DE ', '').replace('SALA DE ', '').replace('CENTRAL DE ', ''));

    Dialogue.start(getDialogueById('guide', cast, { guideStage: 'status', earned, names }));
  }

  /* ==========================================================================
     7. OS 8 MINI-JOGOS (2 POR ÁREA)
  ========================================================================== */
  let activeMinigameCleanup: (() => void) | null = null;

  function closeMinigame(): void {
    if (activeMinigameCleanup) {
      activeMinigameCleanup();
      activeMinigameCleanup = null;
    }
    getElement('minigameOverlay').classList.remove('active');
    state.mode = 'explore';
    updateHUD();
  }

  function completeMission(area: CourseAreaKey, mNum: 1 | 2): void {
    const cast = getCast();
    Sound.success();
    state.progress[area][mNum === 1 ? 'm1' : 'm2'] = true;
    closeMinigame();
    Storage.save();
    const bothDone = state.progress[area].m1 && state.progress[area].m2;
    Dialogue.start(
      getMissionCompleteDialogue(AREA_INFO[area].name, AREA_INFO[area].bosses!, mNum, bothDone, cast)
    );
    updateHUD();
  }

  function openMinigameScreen(area: CourseAreaKey, mNum: 1 | 2): void {
    const overlay = getElement('minigameOverlay');
    const body = getElement('mgBody');
    const feedback = getElement('mgFeedback');
    const title = getElement('mgTitle');
    const status = getElement('mgStatus');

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
      completeMission: (missionNumber: 1 | 2) => completeMission('dev', missionNumber)
    };
    const manutContext = {
      ...context,
      completeMission: (missionNumber: 1 | 2) => completeMission('manut', missionNumber)
    };
    const admContext = {
      ...context,
      completeMission: (missionNumber: 1 | 2) => completeMission('adm', missionNumber)
    };
    const redesContext = {
      ...context,
      completeMission: (missionNumber: 1 | 2) => completeMission('redes', missionNumber)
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

  function startMinigame(
    area: CourseAreaKey,
    mNum: 1 | 2,
    dialogueId: 'mission-intro'
  ): void {
    if (state.progress[area][mNum === 1 ? 'm1' : 'm2']) {
      Dialogue.start(MISSION_ALREADY_DONE_DIALOGUE);
      return;
    }

    const cast = getCast();
    const intro = getDialogueById(dialogueId, cast, { area, missionNumber: mNum });
    Dialogue.start(intro, () => {
      openMinigameScreen(area, mNum);
    }, { endMode: 'minigame' });
  }

  /* ==========================================================================
     8. SISTEMA DE BATALHA POKÉMON FIRERED + 4 MECÂNICAS ESPECIAIS ÚNICAS
  ========================================================================== */
  function transitionToBattle(area: CourseAreaKey): void {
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

  const Battle = new BattleSystem({
    state,
    sound: Sound,
    getCast,
    getBossData,
    renderPortrait,
    syncCharacterUI,
    save: () => Storage.save(),
    updateHUD,
    countBadges,
    getAreaBadge: area => AREA_INFO[area].badge!,
    getVictoryDialogue: getBattleVictoryDialogue,
    getDefeatDialogue: getBattleDefeatDialogue,
    startDialogue: lines => Dialogue.start(lines)
  });

  /* ==========================================================================
     9. CONTRATO INTERATIVO COM ASSINATURA EM CANVAS + HALL DA FAMA
  ========================================================================== */
  const Contract = new ContractSystem({
    sound: Sound,
    getCast,
    setMode: mode => { state.mode = mode; },
    setContractSigned: signed => { state.contractSigned = signed; },
    save: () => Storage.save(),
    syncCharacterUI,
    renderPortrait,
    updateHUD
  });

  function openContractScreen(): void {
    Contract.open();
  }

  /* ==========================================================================
     10. EXPLORATION AND INTERACTIONS
  ========================================================================== */
  function interact(): void {
    exploration.interact();
  }

  const canvasElement = document.getElementById('gameCanvas');
  if (!(canvasElement instanceof HTMLCanvasElement)) {
    throw new Error('Required canvas not found: #gameCanvas');
  }
  const canvas = canvasElement;
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable');
  ctx.imageSmoothingEnabled = false;
  let animTick = 0;

  const mapRenderer = new MapRenderer(ctx);

  function renderGame(): void {
    mapRenderer.renderGame({
      mapId: state.currentMap,
      map: MAPS_BY_NAME[state.currentMap],
      player: state.player,
      cast: getCast(),
      progress: state.progress,
      contractSigned: state.contractSigned,
      hasBurrito: state.hasBurrito,
      animTick,
      countBadges
    });
  }

  /* ==========================================================================
     11B. EASTER EGG: DOOM ORIGINAL (1993) VIA JS-DOS + FALLBACK 3D OFFLINE
  ========================================================================== */
  /* ==========================================================================
     12. LOOP PRINCIPAL
  ========================================================================== */
  function updatePlayer(): void {
    exploration.updatePlayer(BASE_PLAYER_SPEED);
  }

  let gameRunning = true;

  function gameLoop(): void {
    if (!gameRunning) return;
    animTick++;
    updatePlayer();
    renderGame();
    gameLoopRafId = requestAnimationFrame(gameLoop);
  }

  /* ==========================================================================
     13. EVENTOS DE TECLADO, MOUSE, SELEÇÃO DE PERSONAGEM E CONTROLES GBA
  ========================================================================== */
  function selectCharCard(charKey: 'lucas' | 'helena'): void {
    uiController.selectCharCard(charKey);
  }

  function openCharSelectFromTitle(): void {
    uiController.openCharSelectFromTitle();
  }

  function confirmCharacterAndStart(): void {
    uiController.confirmCharacterAndStart();
  }

  function resetGame(): void {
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
    const areas: CourseAreaKey[] = ['dev', 'manut', 'adm', 'redes'];
    areas.forEach(area => {
      state.progress[area] = { m1: false, m2: false, boss: false };
    });
    syncCharacterUI();
    uiController.showTitleScreen();
    const btnCont = getElement('btnContinueGame');
    if (btnCont) btnCont.style.display = Storage.hasSave() ? 'inline-block' : 'none';
    updateHUD();
  }

  const Input = new InputSystem({
    getMode: () => state.mode,
    startCharacterSelection: openCharSelectFromTitle,
    selectCharacter: selectCharCard,
    confirmCharacter: confirmCharacterAndStart,
    cancelCharacterSelection: () => uiController.cancelCharacterSelection(),
    interact,
    closeMinigame,
    stopDoom: () => DoomGame.stop(),
    shootDoom: () => DoomGame.shoot(),
    sendDoomKey: (keyCode, pressed) => DoomGame.sendKey(keyCode, pressed),
    playBeep: () => Sound.beep()
  });

  const DoomGame = new DoomSystem({
    state,
    getKeys: () => Input.keys,
    sound: Sound
  });

  const exploration = new ExplorationSystem({
    state,
    maps: MAPS_BY_NAME,
    keys: Input.keys,
    getCast,
    sound: Sound,
    startDialogue: (lines, onComplete, options) => Dialogue.start(lines, onComplete, options),
    nextDialogueLine: () => Dialogue.nextLine(),
    getBattleQteResolve: () => Battle.qteResolve,
    talkToGuide,
    startMinigame,
    startBattle: transitionToBattle,
    startDoom: () => { void DoomGame.start(); },
    updateHUD,
    syncCharacterUI,
    save: () => Storage.save()
  });

  const eventCleanups: (() => void)[] = [];
  const addClick = (id: string, handler: () => void): void => {
    const element = getElement(id);
    const listener: EventListener = () => handler();
    element.addEventListener('click', listener);
    eventCleanups.push(() => element.removeEventListener('click', listener));
  };

  // Botões GBA e UI
  addClick('btnStartGame', openCharSelectFromTitle);
  addClick('cardSelectLucas', () => selectCharCard('lucas'));
  addClick('cardSelectHelena', () => selectCharCard('helena'));
  addClick('btnConfirmChar', confirmCharacterAndStart);
  addClick('dialogueOverlay', () => Dialogue.nextLine());
  addClick('mgExitBtn', closeMinigame);
  addClick('btnExitDoom', () => { void DoomGame.stop(); });
  addClick('btnQteStop', () => { if (Battle.qteResolve) Battle.qteResolve(); });
  addClick('btnBurrito', () => { if (state.mode === 'explore') consumeBurrito(); });

  addClick('btnA', () => {
    if (state.mode === 'title') openCharSelectFromTitle();
    else if (state.mode === 'charSelect') confirmCharacterAndStart();
    else if (state.mode === 'doom') DoomGame.shoot();
    else interact();
  });
  addClick('btnB', () => {
    if (state.mode === 'doom') void DoomGame.stop();
    else if (state.mode === 'charSelect') {
      uiController.cancelCharacterSelection();
    } else if (state.mode === 'minigame') closeMinigame();
    else if (state.mode === 'dialogue') Dialogue.nextLine();
  });
  addClick('btnGuide', () => {
    if (state.mode === 'explore') talkToGuide();
  });

  addClick('btnAudio', () => {
    Sound.enabled = !Sound.enabled;
    getElement('btnAudio').textContent = Sound.enabled ? '🔊 SOM' : '🔇 MUDO';
    if (Sound.enabled) {
      Sound.beep();
      if (state.mode === 'explore') Sound.setBgm('explore');
      else if (state.mode === 'battle') Sound.setBgm('battle');
    } else {
      Sound.stopBgm();
    }
  });

  addClick('btnSaveGame', () => {
    Sound.select();
    Storage.save();
  });

  addClick('btnContinueGame', () => {
    if (Storage.load()) {
      const cast = getCast();
      Sound.success();
      getElement('titleScreen').classList.remove('active');
      state.mode = 'explore';
      updateHUD();
      if (Sound.enabled) Sound.setBgm('explore');
      Dialogue.start(getContinueGameDialogue(cast));
    }
  });

  addClick('btnContinueExplore', () => {
    Sound.beep();
    getElement('hallOfFameOverlay').classList.remove('active');
    state.mode = 'explore';
  });
  addClick('btnRestartGame', resetGame);

  /* ==========================================================================
     14. INICIALIZAÇÃO
  ========================================================================== */
  let gameInitialized = false;
  function initGame(): void {
    if (gameInitialized) return;
    gameInitialized = true;
    renderPortrait('titleLucas', 'lucas');
    renderPortrait('titleHelena', 'helena');
    syncCharacterUI();
    Contract.setupSignaturePad();
    if (Storage.hasSave()) {
      const btnCont = getElement('btnContinueGame');
      if (btnCont) btnCont.style.display = 'inline-block';
    }
    updateHUD();
    gameLoop();
  }

  function destroyRuntime(): void {
    gameRunning = false;
    if (gameLoopRafId !== null) {
      cancelAnimationFrame(gameLoopRafId);
      gameLoopRafId = null;
    }
    if (saveNoticeTimer !== null) {
      clearTimeout(saveNoticeTimer);
      saveNoticeTimer = null;
    }
    eventCleanups.forEach(cleanup => cleanup());
    eventCleanups.length = 0;
    Input.destroy();
    Dialogue.destroy();
    Battle.destroy();
    Contract.destroy();
    exploration.destroy();
    if (DoomGame.active) void DoomGame.stop();
    if (activeMinigameCleanup) {
      activeMinigameCleanup();
      activeMinigameCleanup = null;
    }
    window.removeEventListener('DOMContentLoaded', initGame);
    if (window.onload === initGame) window.onload = null;
  }

  window.onload = initGame;
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', initGame);
  } else {
    initGame();
  }

  return { destroy: destroyRuntime };
  })();

  cleanupRuntime = gameApi.destroy;
}
