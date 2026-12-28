/**
 * Ultra-lightweight 2D Canvas kinetic text emitter.
 * Spills bold red and deep blue-black typography directly out of the robot's
 * opening mouth as it curves down in a circle toward the bottom right.
 */
export class TextSpillCanvas {
  constructor(canvas, words) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.words = words;
    this.particles = [];
    this.maxParticles = 180;
    this.running = false;
    this.lastTime = 0;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this._resize();
    this._onResize = () => this._resize();
    window.addEventListener('resize', this._onResize);
  }

  _resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  /**
   * Emits red & black text fragments directly out of the robot's mouth coordinates (x, y).
   */
  emit(x, y, intensity = 1, scrollDir = 1) {
    const count = Math.min(8, Math.max(2, Math.round(intensity * 4.5)));

    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.maxParticles) {
        this.particles.shift();
      }

      const word = this.words[Math.floor(Math.random() * this.words.length)];
      // Robot faces LEFT, so spill shoots forward-left & downward out of her open mouth!
      const angle = Math.PI * (0.72 + Math.random() * 0.52);
      const speed = 120 + Math.random() * 270 * Math.min(intensity, 1.7);

      const roll = Math.random();
      // Strict palette: architectural crimson red (#c4162a) and deep dark blue-black (#0b111d)
      let variant;
      if (roll < 0.34) variant = 'redBlockDarkText';
      else if (roll < 0.66) variant = 'darkBlockRedText';
      else if (roll < 0.85) variant = 'rawRed';
      else variant = 'rawDark';

      const fontSize =
        variant === 'rawRed' || variant === 'rawDark'
          ? 14 + Math.random() * 20
          : 10 + Math.random() * 7;

      this.particles.push({
        text: word,
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 12,
        vx: Math.cos(angle) * speed - scrollDir * 35,
        vy: Math.sin(angle) * speed * 0.7 - 30 + Math.random() * 60,
        rotation: (Math.random() - 0.5) * 0.55,
        vRot: (Math.random() - 0.5) * 1.6,
        fontSize,
        variant,
        life: 0,
        maxLife: 0.95 + Math.random() * 0.95,
      });
    }

    if (!this.running) {
      this.running = true;
      this.lastTime = performance.now();
      this._tick();
    }
  }

  _tick() {
    if (!this.running) return;
    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }

      p.vy += 380 * dt;
      const drag = Math.pow(0.45, dt);
      p.vx *= drag;
      p.vy *= drag;

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.vRot * dt;

      const t = p.life / p.maxLife;
      const alpha = t < 0.1 ? t / 0.1 : 1 - Math.pow((t - 0.1) / 0.9, 1.7);

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha * 0.95);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';

      if (p.variant === 'redBlockDarkText') {
        ctx.font = `600 ${p.fontSize}px "JetBrains Mono", monospace`;
        const w = ctx.measureText(p.text).width + 14;
        const h = p.fontSize + 8;
        ctx.fillStyle = '#c4162a';
        ctx.fillRect(-w / 2, -h / 2, w, h);
        ctx.fillStyle = '#0b111d';
        ctx.fillText(p.text, 0, 1);
      } else if (p.variant === 'darkBlockRedText') {
        ctx.font = `500 ${p.fontSize}px "JetBrains Mono", monospace`;
        const w = ctx.measureText(p.text).width + 14;
        const h = p.fontSize + 8;
        ctx.fillStyle = '#0b111d';
        ctx.fillRect(-w / 2, -h / 2, w, h);
        ctx.fillStyle = '#e02438';
        ctx.fillText(p.text, 0, 1);
      } else if (p.variant === 'rawRed') {
        ctx.font = `700 ${p.fontSize}px "Space Grotesk", sans-serif`;
        ctx.fillStyle = '#c4162a';
        ctx.fillText(p.text, 0, 0);
      } else {
        ctx.font = `700 ${p.fontSize}px "Space Grotesk", sans-serif`;
        ctx.fillStyle = '#0b111d';
        ctx.fillText(p.text, 0, 0);
      }

      ctx.restore();
    }

    // Automatically stop rAF loop when all particles finish (zero idle CPU cost!)
    if (this.particles.length === 0) {
      this.running = false;
      return;
    }

    requestAnimationFrame(() => this._tick());
  }
}
