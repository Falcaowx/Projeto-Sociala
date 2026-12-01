import type { BattleMove, BossData, CastInfo, DialogueLine, GameMode, ProgressState } from '../types/game';

type BattleArea = keyof ProgressState;

interface BattlePlayerState {
  hp: number;
  maxHp: number;
}

interface BattleState {
  mode: GameMode;
  player: BattlePlayerState;
  progress: ProgressState;
}

interface BattleSound {
  enabled: boolean;
  setBgm: (mode: 'explore' | 'battle' | null) => void;
  error: () => void;
  hit: () => void;
  crit: () => void;
  heal: () => void;
  select: () => void;
  fanfare: () => void;
}

interface BattleSystemDependencies {
  state: BattleState;
  sound: BattleSound;
  getCast: () => CastInfo;
  getBossData: (area: BattleArea, cast: CastInfo) => BossData;
  renderPortrait: (canvasId: string, charKey: string, secondKey?: string | null) => void;
  syncCharacterUI: () => void;
  save: () => boolean;
  updateHUD: () => void;
  countBadges: () => number;
  getAreaBadge: (area: BattleArea) => string;
  getVictoryDialogue: (data: BossData, badgeName: string, earned: number, cast: CastInfo) => DialogueLine[];
  getDefeatDialogue: (cast: CastInfo) => DialogueLine[];
  startDialogue: (lines: DialogueLine[]) => void;
}

export class BattleSystem {
  public area: BattleArea | null = null;
  public bossHp = 140;
  public bossMaxHp = 140;
  public busy = false;
  public buggedMoveIdx = -1;
  public atkBoost = 0;
  public temp = 40;
  public budget = 1000;
  public market = 'ESTÁVEL';
  public shieldTurn = false;
  public firewall = true;
  public fwDownTurns = 0;
  public ping = 24;
  public qteTimer: ReturnType<typeof setInterval> | null = null;
  public qtePos = 0;
  public qteDir = 1;
  public qteResolve: (() => void) | null = null;
  private readonly timeouts = new Set<ReturnType<typeof setTimeout>>();
  private readonly intervals = new Set<ReturnType<typeof setInterval>>();

  constructor(private readonly dependencies: BattleSystemDependencies) {}

  public cleanup(): void {
    this.timeouts.forEach(timer => clearTimeout(timer));
    this.intervals.forEach(timer => clearInterval(timer));
    this.timeouts.clear();
    this.intervals.clear();
    this.qteTimer = null;
    this.qteResolve = null;
    document.getElementById('qteOverlay')?.classList.remove('active');
  }

  public destroy(): void {
    this.cleanup();
  }

  private scheduleTimeout(callback: () => void, delay: number): ReturnType<typeof setTimeout> {
    const timer = setTimeout(() => {
      this.timeouts.delete(timer);
      callback();
    }, delay);
    this.timeouts.add(timer);
    return timer;
  }

  private scheduleInterval(callback: () => void, delay: number): ReturnType<typeof setInterval> {
    const timer = setInterval(callback, delay);
    this.intervals.add(timer);
    return timer;
  }

  private clearQteTimer(): void {
    if (this.qteTimer) {
      clearInterval(this.qteTimer);
      this.intervals.delete(this.qteTimer);
      this.qteTimer = null;
    }
  }

  start(area: BattleArea): void {
    this.cleanup();
    const cast = this.dependencies.getCast();
    const data = this.dependencies.getBossData(area, cast);
    this.area = area;
    this.bossHp = data.maxHp;
    this.bossMaxHp = data.maxHp;
    this.dependencies.state.player.hp = this.dependencies.state.player.maxHp;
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

    this.dependencies.state.mode = 'battle';
    if (this.dependencies.sound.enabled) this.dependencies.sound.setBgm('battle');
    const overlay = document.getElementById('battleOverlay');
    const arena = document.getElementById('battleArena');
    if (arena) arena.className = 'battle-arena ' + data.theme;
    const bossNameLabel = document.getElementById('bossNameLabel');
    if (bossNameLabel) bossNameLabel.textContent = data.name;
    this.dependencies.syncCharacterUI();

    this.dependencies.renderPortrait('bossSpriteCanvas', data.char1, data.char2);
    this.dependencies.renderPortrait('playerSpriteCanvas', cast.heroKey);

    overlay?.classList.add('active');
    this.updateUI();
    this.setLog(`${data.name} desafiaram ${cast.heroName}!`);
    this.renderMoves();
  }
  setLog(msg: string): void {
    const log = document.getElementById('battleLog');
    if (log) log.textContent = msg;
  }
  updateHPBar(barId: string, textId: string, hp: number, maxHp: number): void {
    const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
    const bar = document.getElementById(barId);
    const text = document.getElementById(textId);
    if (!bar || !text) return;
    bar.style.width = pct + '%';
    bar.style.backgroundColor = pct > 50 ? 'var(--hp-green)' : pct > 22 ? 'var(--hp-yellow)' : 'var(--hp-red)';
    text.textContent = `${Math.max(0, Math.round(hp))} / ${maxHp}`;
  }
  updateUI(): void {
    this.updateHPBar('bossHpBar', 'bossHpText', this.bossHp, this.bossMaxHp);
    this.updateHPBar('playerHpBar', 'playerHpText', this.dependencies.state.player.hp, this.dependencies.state.player.maxHp);

    const mTitle = document.getElementById('mechanicTitle');
    const mVal = document.getElementById('mechanicValue');
    if (!mTitle || !mVal) return;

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
  }
  getMoves(): BattleMove[] {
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
  }
  renderMoves(): void {
    const grid = document.getElementById('battleMovesGrid');
    if (!grid) return;
    grid.innerHTML = '';
    const moves = this.getMoves();
    moves.forEach((m, idx) => {
      const btn = document.createElement('button');
      const isBugged = this.area === 'dev' && this.buggedMoveIdx === idx;
      btn.className = 'move-btn' + (isBugged ? ' corrupted' : '');
      btn.disabled = this.busy;
      btn.innerHTML = `<div class="move-name">${isBugged ? '🐛 BUGADO' : m.name}</div><div class="move-meta">${isBugged ? 'Use DEBUGAR!' : m.meta}</div>`;
      btn.addEventListener('click', () => {
        if (this.busy) return;
        if (isBugged) {
          this.dependencies.sound.error();
          this.setLog('Este golpe está corrompido por um Bug! Use DEBUGAR para corrigir!');
          return;
        }
        m.fn();
      });
      grid.appendChild(btn);
    });
  }
  shake(canvasId: string): void {
    const el = document.getElementById(canvasId);
    if (!el) return;
    el.classList.remove('shake-hit');
    void el.offsetWidth;
    el.classList.add('shake-hit');
  }
  damageBoss(dmg: number, msg: string, isCrit: boolean = false): void {
    if (isCrit) this.dependencies.sound.crit(); else this.dependencies.sound.hit();
    this.bossHp = Math.max(0, this.bossHp - dmg);
    this.shake('bossSpriteCanvas');
    this.setLog(msg);
    this.updateUI();
    this.finishPlayerTurn();
  }
  devCleanCode(): void {
    const hero = this.dependencies.getCast().heroName;
    this.busy = true;
    this.renderMoves();
    const dmg = 20 + this.atkBoost;
    this.damageBoss(dmg, `${hero} usou Código Limpo! Causou ${dmg} de dano!`);
  }
  devRefactor(): void {
    const hero = this.dependencies.getCast().heroName;
    this.busy = true;
    this.renderMoves();
    this.atkBoost = Math.min(18, this.atkBoost + 6);
    this.damageBoss(12 + this.atkBoost, `${hero} refatorou o código! Ataque subiu e causou ${12 + this.atkBoost} de dano!`);
  }
  devDebug(): void {
    const hero = this.dependencies.getCast().heroName;
    this.busy = true;
    this.renderMoves();
    this.dependencies.sound.heal();
    this.buggedMoveIdx = -1;
    this.dependencies.state.player.hp = Math.min(this.dependencies.state.player.maxHp, this.dependencies.state.player.hp + 22);
    this.setLog(`${hero} usou Debugar! Bugs removidos e recuperou +22 HP!`);
    this.updateUI();
    this.finishPlayerTurn();
  }
  devCompileQTE(): void {
    this.busy = true;
    this.renderMoves();
    const qte = document.getElementById('qteOverlay');
    const cursor = document.getElementById('qteCursor');
    if (!qte || !cursor) return;
    qte.classList.add('active');
    this.qtePos = 0;
    this.qteDir = 1;

    this.qteTimer = this.scheduleInterval(() => {
      this.qtePos += this.qteDir * 3.8;
      if (this.qtePos >= 96) { this.qtePos = 96; this.qteDir = -1; }
      if (this.qtePos <= 0) { this.qtePos = 0; this.qteDir = 1; }
      cursor.style.left = this.qtePos + '%';
    }, 22);

    this.qteResolve = () => {
      this.clearQteTimer();
      this.qteTimer = null;
      this.qteResolve = null;
      qte.classList.remove('active');

      let dmg: number;
      let msg: string;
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
  }
  manutAttack(baseDmg: number, tempDelta: number, name: string): void {
    const hero = this.dependencies.getCast().heroName;
    this.busy = true;
    this.renderMoves();
    this.temp = Math.max(30, Math.min(100, this.temp + tempDelta));
    const dmg = baseDmg;
    if (this.temp >= 85 && Math.random() < 0.35) {
      this.dependencies.sound.error();
      this.setLog(`Superaquecimento (${this.temp}°C)! ${hero} perdeu precisão e errou ${name}!`);
      this.updateUI();
      this.finishPlayerTurn();
      return;
    }
    this.damageBoss(dmg, `${hero} usou ${name}! ${dmg} de dano (Temp: ${this.temp}°C).`);
  }
  manutOverclock(): void {
    const hero = this.dependencies.getCast().heroName;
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
  }
  manutCooler(): void {
    this.busy = true;
    this.renderMoves();
    this.dependencies.sound.heal();
    this.temp = Math.max(32, this.temp - 35);
    this.dependencies.state.player.hp = Math.min(this.dependencies.state.player.maxHp, this.dependencies.state.player.hp + 22);
    this.setLog(`Pasta Térmica aplicada! Temperatura caiu para ${this.temp}°C e +22 HP!`);
    this.updateUI();
    this.finishPlayerTurn();
  }
  admPitch(): void {
    const hero = this.dependencies.getCast().heroName;
    this.busy = true;
    this.renderMoves();
    this.budget += 150;
    this.damageBoss(15, `${hero} fez um Pitch Rápido! Causou 15 de dano e ganhou +R$ 150!`);
  }
  admROI(): void {
    const hero = this.dependencies.getCast().heroName;
    if (this.budget < 400) {
      this.dependencies.sound.error();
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
  }
  admInvest(): void {
    if (this.budget < 100) {
      this.dependencies.sound.error();
      this.setLog('Sem verba para investir (precisa de R$ 100)! Use Pitch Rápido.');
      return;
    }
    this.busy = true;
    this.renderMoves();
    this.dependencies.sound.select();
    const gain = this.market === 'ALTA' ? 450 : this.market === 'ESTÁVEL' ? 300 : 220;
    this.budget = this.budget - 100 + gain;
    this.dependencies.state.player.hp = Math.min(this.dependencies.state.player.maxHp, this.dependencies.state.player.hp + 15);
    this.setLog(`Investimento no mercado (${this.market}) rendeu +R$ ${gain - 100} e +15 HP!`);
    this.updateUI();
    this.finishPlayerTurn();
  }
  admContingency(): void {
    if (this.budget < 150) {
      this.dependencies.sound.error();
      this.setLog('Precisa de R$ 150 para o plano de Contingência!');
      return;
    }
    this.busy = true;
    this.renderMoves();
    this.dependencies.sound.heal();
    this.budget -= 150;
    this.shieldTurn = true;
    this.dependencies.state.player.hp = Math.min(this.dependencies.state.player.maxHp, this.dependencies.state.player.hp + 28);
    this.setLog('Plano de Contingência ativo! +28 HP e proteção contra o próximo turno!');
    this.updateUI();
    this.finishPlayerTurn();
  }
  redesFibra(): void {
    this.busy = true;
    this.renderMoves();
    if (this.ping > 180 && Math.random() < 0.5) {
      this.dependencies.sound.error();
      this.setLog(`📡 PING ALTO (${this.ping}ms)! Pacote perdido! Use Estabilizar Rota!`);
      this.finishPlayerTurn();
      return;
    }
    if (this.firewall) {
      this.damageBoss(10, '🛡️ Firewall bloqueou quase tudo! Apenas 10 de dano. Use Port Scan antes!');
    } else {
      this.damageBoss(48, '⚡ CONEXÃO FIBRA SEM FIREWALL! Dano devastador de 48!', true);
    }
  }
  redesPortScan(): void {
    this.busy = true;
    this.renderMoves();
    this.firewall = false;
    this.fwDownTurns = 2;
    this.damageBoss(14, '🔓 Port Scan concluído! Firewall derrubado por 2 turnos e 14 de dano!');
  }
  redesStabilize(): void {
    const hero = this.dependencies.getCast().heroName;
    this.busy = true;
    this.renderMoves();
    this.dependencies.sound.heal();
    this.ping = 20;
    this.dependencies.state.player.hp = Math.min(this.dependencies.state.player.maxHp, this.dependencies.state.player.hp + 22);
    this.setLog(`Rota estabilizada! Ping caiu para 20ms e ${hero} recuperou +22 HP!`);
    this.updateUI();
    this.finishPlayerTurn();
  }
  redesICMP(): void {
    this.busy = true;
    this.renderMoves();
    const dmg = this.firewall ? 16 : 22;
    this.damageBoss(dmg, `Pacote ICMP atravessou a rede! Causou ${dmg} de dano!`);
  }
  finishPlayerTurn(): void {
    if (this.bossHp <= 0) {
      this.scheduleTimeout(() => this.victory(), 900);
      return;
    }
    this.scheduleTimeout(() => this.bossTurn(), 1050);
  }
  bossTurn(): void {
    const hero = this.dependencies.getCast().heroName;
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

    this.dependencies.sound.hit();
    this.dependencies.state.player.hp = Math.max(0, this.dependencies.state.player.hp - dmg);
    this.shake('playerSpriteCanvas');
    this.setLog(msg);
    this.updateUI();

    if (this.dependencies.state.player.hp <= 0) {
      this.scheduleTimeout(() => this.defeat(), 1100);
    } else {
      this.scheduleTimeout(() => {
        this.busy = false;
        this.renderMoves();
      }, 700);
    }
  }
  victory(): void {
    this.cleanup();
    const cast = this.dependencies.getCast();
    this.dependencies.sound.fanfare();
    if (this.dependencies.sound.enabled) this.dependencies.sound.setBgm('explore');
    const area = this.area;
    if (!area) return;
    const data = this.dependencies.getBossData(area, cast);
    this.dependencies.state.progress[area].boss = true;
    this.dependencies.state.player.hp = this.dependencies.state.player.maxHp;
    this.dependencies.save();
    this.dependencies.updateHUD();

    const earned = this.dependencies.countBadges();
    const lines = this.dependencies.getVictoryDialogue(data, this.dependencies.getAreaBadge(area), earned, cast);

    const fade = document.getElementById('fadeOverlay');
    const overlay = document.getElementById('battleOverlay');
    if (fade) {
      fade.classList.add('active');
      this.scheduleTimeout(() => {
        overlay?.classList.remove('active');
        this.dependencies.startDialogue(lines);
        this.scheduleTimeout(() => {
          fade.classList.remove('active');
        }, 120);
      }, 180);
    } else {
      overlay?.classList.remove('active');
      this.dependencies.startDialogue(lines);
    }
  }
  defeat(): void {
    this.cleanup();
    const cast = this.dependencies.getCast();
    this.dependencies.sound.error();
    if (this.dependencies.sound.enabled) this.dependencies.sound.setBgm('explore');
    this.dependencies.state.player.hp = this.dependencies.state.player.maxHp;

    const lines = this.dependencies.getDefeatDialogue(cast);

    const fade = document.getElementById('fadeOverlay');
    const overlay = document.getElementById('battleOverlay');
    if (fade) {
      fade.classList.add('active');
      this.scheduleTimeout(() => {
        overlay?.classList.remove('active');
        this.dependencies.startDialogue(lines);
        this.scheduleTimeout(() => {
          fade.classList.remove('active');
        }, 120);
      }, 180);
    } else {
      overlay?.classList.remove('active');
      this.dependencies.startDialogue(lines);
    }
  }
}
