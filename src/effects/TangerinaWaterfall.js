import { soundFx } from '../game/soundEffects.js';

/**
 * Full-viewport 2D physics overlay that erupts dozens of textured lo-fi mini-tangerinas
 * straight out of Arindom's wide-open robot mouth and lets them tumble down below the screen!
 */
export class TangerinaWaterfall {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.items = [];
    this.running = false;
    this.raf = null;

    // Pre-render two crisp hand-painted lo-fi mini-tangerina sprites (whole fruit + clove!)
    this.sprites = [
      this._createMiniWholeSprite('#F38333', '#D95D18'),
      this._createMiniWholeSprite('#FA9B42', '#DF6B1E'),
      this._createMiniCloveSprite('#F68B2E', '#DC6414'),
    ];

    this._onResize = () => this._resize();
    window.addEventListener('resize', this._onResize);
    this._resize();
  }

  _resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.vw = window.innerWidth;
    this.vh = window.innerHeight;
    this.canvas.width = Math.floor(this.vw * dpr);
    this.canvas.height = Math.floor(this.vh * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  _createMiniWholeSprite(lightCol, darkCol) {
    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 96;
    const ctx = c.getContext('2d');

    // Soft rounded tangerine body
    const g = ctx.createRadialGradient(38, 42, 6, 48, 52, 34);
    g.addColorStop(0, '#FFC675');
    g.addColorStop(0.45, lightCol);
    g.addColorStop(1, darkCol);

    ctx.save();
    ctx.shadowColor = 'rgba(46, 22, 10, 0.28)';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(48, 54, 31, 27, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Lo-fi dimple texture dots
    ctx.fillStyle = 'rgba(138, 48, 8, 0.16)';
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const r = 10 + (i % 4) * 5;
      ctx.beginPath();
      ctx.arc(48 + Math.cos(a) * r, 54 + Math.sin(a) * r * 0.85, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft cream specular highlight
    ctx.fillStyle = 'rgba(255, 245, 224, 0.42)';
    ctx.beginPath();
    ctx.ellipse(36, 43, 8, 4.5, -0.45, 0, Math.PI * 2);
    ctx.fill();

    // Cozy tiny green stem & soft leaf
    ctx.strokeStyle = '#566E38';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(48, 28);
    ctx.quadraticCurveTo(50, 20, 54, 17);
    ctx.stroke();

    ctx.fillStyle = '#73944C';
    ctx.beginPath();
    ctx.ellipse(60, 22, 11, 5.5, -0.45, 0, Math.PI * 2);
    ctx.fill();

    return c;
  }

  _createMiniCloveSprite(lightCol, darkCol) {
    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 96;
    const ctx = c.getContext('2d');

    ctx.save();
    ctx.shadowColor = 'rgba(46, 22, 10, 0.26)';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 4;

    const g = ctx.createLinearGradient(20, 26, 76, 72);
    g.addColorStop(0, '#FFBE6B');
    g.addColorStop(0.5, lightCol);
    g.addColorStop(1, darkCol);
    ctx.fillStyle = g;

    // Plump crescent tangerine wedge
    ctx.beginPath();
    ctx.moveTo(14, 62);
    ctx.quadraticCurveTo(48, 14, 82, 62);
    ctx.quadraticCurveTo(48, 52, 14, 62);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Delicate pale inner membrane rim
    ctx.strokeStyle = 'rgba(255, 242, 218, 0.65)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(17, 61);
    ctx.quadraticCurveTo(48, 52, 79, 61);
    ctx.stroke();

    return c;
  }

  /**
   * Streams `count` mini-tangerinas right out of the live moving mouth coordinates
   * (`getMouthPos()`) over `durationMs`, then animates them falling all the way below the screen!
   */
  eruptFromMouth(getMouthPos, count = 34, durationMs = 460) {
    const interval = durationMs / count;
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        const origin = getMouthPos();
        if (!origin) return;

        // Pour outward & downward straight from Arindom's wide-open robot mouth (keeping his eyes clearly visible!)
        const spread = (Math.random() - 0.5) * 420;
        const pourVelY = -35 + Math.random() * 190;

        this.items.push({
          x: origin.x + (Math.random() - 0.5) * 32,
          y: origin.y + 4 + Math.random() * 12,
          vx: spread,
          vy: pourVelY,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 11,
          size: 28 + Math.random() * 24,
          sprite: this.sprites[i % this.sprites.length],
          alpha: 1,
        });

        if (i % 3 === 0) {
          soundFx.playTangerinaCascadePop(i);
        }
        this._ensureLoop();
      }, i * interval);
    }
  }

  _ensureLoop() {
    if (this.running) return;
    this.running = true;
    let last = performance.now();

    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      this.ctx.clearRect(0, 0, this.vw, this.vh);

      const gravity = 1580;
      for (let i = this.items.length - 1; i >= 0; i--) {
        const it = this.items[i];
        it.vy += gravity * dt;
        it.vx *= 1 - 0.35 * dt;
        it.x += it.vx * dt;
        it.y += it.vy * dt;
        it.rot += it.vrot * dt;

        this.ctx.save();
        this.ctx.translate(it.x, it.y);
        this.ctx.rotate(it.rot);
        this.ctx.globalAlpha = it.alpha;
        this.ctx.drawImage(it.sprite, -it.size * 0.5, -it.size * 0.5, it.size, it.size);
        this.ctx.restore();

        if (it.y > this.vh + 90) {
          this.items.splice(i, 1);
        }
      }

      if (this.items.length > 0) {
        this.raf = requestAnimationFrame(tick);
      } else {
        this.ctx.clearRect(0, 0, this.vw, this.vh);
        this.running = false;
      }
    };

    this.raf = requestAnimationFrame(tick);
  }
}
