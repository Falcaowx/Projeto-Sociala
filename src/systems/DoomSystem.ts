import type { GameState, KeysState } from '../types/game';

interface DoomSound {
  enabled: boolean;
  beep: () => void;
  crit: () => void;
  shot: () => void;
  hit: () => void;
  stopBgm: () => void;
  setBgm: (mode: 'explore' | 'battle' | null) => void;
}

interface DoomControlInterface {
  sendKeyEvent(keyCode: number, pressed: boolean): void;
  exit?: () => Promise<void>;
}

interface DoomInstance {
  stop?: () => Promise<void>;
}

interface DosOptions {
  url: string;
  autoStart: boolean;
  kiosk: boolean;
  theme: string;
  onEvent: (event: string, arg: unknown) => void;
}

declare global {
  interface Window {
    Dos?: (container: HTMLElement, options: DosOptions) => DoomInstance;
  }
}

interface DoomSystemDependencies {
  state: GameState;
  getKeys: () => KeysState;
  sound: DoomSound;
}

export class DoomSystem {
  public active = false;
  public modeType: 'jsdos' | 'raycaster' = 'jsdos';
  private ci: DoomControlInterface | null = null;
  private dosInstance: DoomInstance | null = null;
  private sdkLoaded = false;
  private rafId: number | null = null;
  private fallbackShoot: (() => void) | null = null;
  private readonly timeouts = new Set<number>();
  private readonly BUNDLE_URLS = [
    'https://v8.js-dos.com/bundles/doom.jsdos',
    'https://cdn.dos.zone/custom/dos/doom.jsdos',
    'https://doszone-uploads.s3.dualstack.eu-central-1.amazonaws.com/custom/dos/doom.jsdos'
  ];

  constructor(private readonly dependencies: DoomSystemDependencies) {}

  private schedule(callback: () => void, delay: number): void {
    let timeout = 0;
    timeout = window.setTimeout(() => {
      this.timeouts.delete(timeout);
      callback();
    }, delay);
    this.timeouts.add(timeout);
  }

  private clearTimeouts(): void {
    this.timeouts.forEach(timeout => window.clearTimeout(timeout));
    this.timeouts.clear();
  }

  loadJsDosSdk(): Promise<void> {
    if (this.sdkLoaded && window.Dos) return Promise.resolve();
    return new Promise<void>((resolve, reject) => {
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
  }
  setStatus(msg: string): void {
    const el = document.getElementById('doomStats');
    if (el) el.textContent = msg;
  }
  async isValidZipUrl(url: string): Promise<boolean> {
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
    } catch {
      return false;
    }
  }
  async resolveBundleUrl(): Promise<string | null> {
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
  }
  async start(): Promise<void> {
    if (this.active) return;
    this.active = true;
    this.modeType = 'jsdos';
    this.dependencies.state.mode = 'doom';
    this.dependencies.sound.stopBgm();
    this.dependencies.sound.crit();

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

      if (!container || !window.Dos) throw new Error('SDK js-dos indisponivel');
      this.dosInstance = window.Dos(container, {
        url: bundleUrl,
        autoStart: true,
        kiosk: true,
        theme: 'dark',
        onEvent: (event, arg) => {
          if (event === 'ci-ready') {
            this.ci = arg as DoomControlInterface;
            this.setStatus('DOOM (1993) ATIVO!');
          }
        }
      });
    } catch (err) {
      console.warn('Fallback para Mini-DOOM 3D nativo:', err);
      if (!this.active) return;
      this.startFallbackRaycaster();
    }
  }
  // Fallback 3D automático caso o navegador bloqueie CORS/rede ou /public/doom.jsdos não exista
  startFallbackRaycaster(): void {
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
    let px = 1.5, py = 1.5, angle = 0.45, kills = 0, shootCd = 0, flash = 0, bob = 0;
    const hp = 100;
    const enemies = [
      { x: 4.5, y: 2.5, hp: 2, alive: true, hit: 0 },
      { x: 9.5, y: 2.5, hp: 2, alive: true, hit: 0 },
      { x: 6.5, y: 6.5, hp: 2, alive: true, hit: 0 },
      { x: 2.5, y: 8.2, hp: 2, alive: true, hit: 0 },
      { x: 10.2, y: 7.5, hp: 3, alive: true, hit: 0 }
    ];

    this.setStatus('MODO OFFLINE • KILLS 0/5');
    this.fallbackShoot = () => {
      if (shootCd > 0) return;
      shootCd = 15;
      flash = 5;
      this.dependencies.sound.shot();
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
          this.dependencies.sound.hit();
          if (en.hp <= 0) {
            en.alive = false;
            kills++;
            this.dependencies.sound.crit();
            this.setStatus(`MODO OFFLINE • KILLS ${kills}/5`);
          }
          break;
        }
      }
    };

    const canWalk = (nx: number, ny: number): boolean => {
      const mx = Math.floor(nx), my = Math.floor(ny);
      return map[my]?.[mx] === 0;
    };

    const loop = () => {
      if (!this.active || this.modeType !== 'raycaster') return;
      if (shootCd > 0) shootCd--;
      if (flash > 0) flash--;
      if (this.dependencies.getKeys().left) angle -= 0.055;
      if (this.dependencies.getKeys().right) angle += 0.055;
      if (this.dependencies.getKeys().up) {
        const nx = px + Math.cos(angle) * 0.065;
        const ny = py + Math.sin(angle) * 0.065;
        if (canWalk(nx, py)) px = nx;
        if (canWalk(px, ny)) py = ny;
        bob += 0.22;
      }
      if (this.dependencies.getKeys().down) {
        const nx = px - Math.cos(angle) * 0.065;
        const ny = py - Math.sin(angle) * 0.065;
        if (canWalk(nx, py)) px = nx;
        if (canWalk(px, ny)) py = ny;
        bob += 0.22;
      }

      const c = document.getElementById('doomFallbackCanvas');
      if (c instanceof HTMLCanvasElement) {
        const dctx = c.getContext('2d');
        if (!dctx) return;
        const W = c.width, H = c.height, viewH = H - 32;
        dctx.fillStyle = '#18181b';
        dctx.fillRect(0, 0, W, viewH / 2);
        dctx.fillStyle = '#3f3f46';
        dctx.fillRect(0, viewH / 2, W, viewH / 2);

        const rays = 120, fov = Math.PI / 3, stripW = W / rays;
        const zBuf = new Array<number>(rays);
        for (let i = 0; i < rays; i++) {
          const ra = angle - fov / 2 + (i / rays) * fov;
          const rdx = Math.cos(ra), rdy = Math.sin(ra);
          let mx = Math.floor(px), my = Math.floor(py);
          const ddx = Math.abs(1 / (rdx || 0.0001)), ddy = Math.abs(1 / (rdy || 0.0001));
          let sx: number, sdx: number, sy: number, sdy: number;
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
  }
  sendKey(keyCode: number, pressed: boolean): void {
    if (!this.active || !this.ci) return;
    try {
      this.ci.sendKeyEvent(keyCode, pressed);
    } catch (error) {
      console.warn('Erro ao enviar comando ao DOOM:', error);
    }
  }
  shoot(): void {
    if (!this.active) return;
    if (this.modeType === 'raycaster' && this.fallbackShoot) {
      this.fallbackShoot();
      return;
    }
    this.sendKey(17, true);
    this.sendKey(13, true);
    this.schedule(() => {
      this.sendKey(17, false);
      this.sendKey(13, false);
    }, 90);
  }
  async stop(): Promise<void> {
    if (!this.active) return;
    this.active = false;
    this.clearTimeouts();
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
    } catch (error) {
      console.warn('Erro ao encerrar o DOOM:', error);
    }
    this.ci = null;
    this.dosInstance = null;
    this.fallbackShoot = null;

    const container = document.getElementById('jsdosContainer');
    if (container) container.innerHTML = '';

    const overlay = document.getElementById('doomOverlay');
    if (overlay) overlay.classList.remove('active');

    this.dependencies.state.mode = 'explore';
    const keys = this.dependencies.getKeys();
    keys.up = false;
    keys.down = false;
    keys.left = false;
    keys.right = false;
    this.dependencies.sound.beep();
    if (this.dependencies.sound.enabled) this.dependencies.sound.setBgm('explore');
  }
}
