/**
 * Custom Large Sci-Fi Circular Wiper Cursor + Robot 2D Laser Beam Renderer.
 * Runs on a single crisp top-most non-blocking 2D canvas (pointer-events: none).
 */
export class SciFiWiperAndLaser {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.x = -200;
    this.y = -200;
    this.smoothX = -200;
    this.smoothY = -200;
    this.visible = false;
    this.wiperRadius = 68; // Round circle removal radius
    this.spinAngle = 0;
    this.wipeActivity = 0; // 0..1 ramps up when actively wiping leaves
    this.isTouch = window.matchMedia('(pointer: coarse)').matches;

    this.lasers = [];

    this._resize();
    window.addEventListener('resize', () => this._resize());
  }

  _resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  setPointer(x, y, wipedCount = 0) {
    this.x = x;
    this.y = y;
    if (!this.visible) {
      this.smoothX = x;
      this.smoothY = y;
      this.visible = true;
    }
    if (wipedCount > 0) {
      this.wipeActivity = Math.min(1, this.wipeActivity + 0.35 + wipedCount * 0.05);
    }
  }

  hide() {
    this.visible = false;
  }

  /**
   * Fires a crisp anime-style 2D red sci-fi laser beam from the robot's eye/visor to the click target.
   */
  fireLaser(originX, originY, targetX, targetY, burnRadius = 145) {
    this.lasers.push({
      ox: originX,
      oy: originY,
      tx: targetX,
      ty: targetY,
      burnRadius,
      life: 0,
      maxLife: 0.42,
    });
  }

  render(dt) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // ---------------------------------------------------------
    // 1. RENDER ACTIVE ROBOT RED LASER BEAMS & IMPACT SHOCKWAVES
    // ---------------------------------------------------------
    for (let i = this.lasers.length - 1; i >= 0; i--) {
      const l = this.lasers[i];
      l.life += dt;
      if (l.life >= l.maxLife) {
        this.lasers.splice(i, 1);
        continue;
      }

      const t = l.life / l.maxLife;
      const alpha = 1 - Math.pow(t, 1.5);
      const beamWidth = (1 - t * 0.72) * 18;

      ctx.save();
      ctx.lineCap = 'round';

      // Outer crimson glow beam
      ctx.strokeStyle = `rgba(196, 22, 42, ${alpha * 0.42})`;
      ctx.lineWidth = beamWidth * 2.4;
      ctx.beginPath();
      ctx.moveTo(l.ox, l.oy);
      ctx.lineTo(l.tx, l.ty);
      ctx.stroke();

      // Architectural red mid-beam
      ctx.strokeStyle = `rgba(255, 32, 58, ${alpha * 0.95})`;
      ctx.lineWidth = beamWidth * 0.95;
      ctx.beginPath();
      ctx.moveTo(l.ox, l.oy);
      ctx.lineTo(l.tx, l.ty);
      ctx.stroke();

      // White-hot laser core
      ctx.strokeStyle = `rgba(255, 246, 246, ${alpha})`;
      ctx.lineWidth = Math.max(2, beamWidth * 0.34);
      ctx.beginPath();
      ctx.moveTo(l.ox, l.oy);
      ctx.lineTo(l.tx, l.ty);
      ctx.stroke();

      // Muzzle flash star at robot eye/visor
      const muzzleR = (1 - t) * 26;
      ctx.fillStyle = `rgba(255, 42, 68, ${alpha * 0.85})`;
      ctx.beginPath();
      ctx.arc(l.ox, l.oy, muzzleR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(l.ox, l.oy, muzzleR * 0.45, 0, Math.PI * 2);
      ctx.fill();

      // Expanding thermal burn blast ring at click target!
      const blastR = l.burnRadius * (0.28 + 0.78 * Math.pow(t, 0.55));
      ctx.strokeStyle = `rgba(255, 40, 56, ${alpha * 0.9})`;
      ctx.lineWidth = 3 * (1 - t) + 1;
      ctx.beginPath();
      ctx.arc(l.tx, l.ty, blastR, 0, Math.PI * 2);
      ctx.stroke();

      // Inner flash circle at impact point
      const flashR = l.burnRadius * 0.45 * (1 - t);
      const grad = ctx.createRadialGradient(l.tx, l.ty, 0, l.tx, l.ty, Math.max(1, flashR));
      grad.addColorStop(0, `rgba(255, 245, 235, ${alpha})`);
      grad.addColorStop(0.45, `rgba(255, 36, 56, ${alpha * 0.75})`);
      grad.addColorStop(1, 'rgba(196, 22, 42, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(l.tx, l.ty, Math.max(1, flashR), 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // ---------------------------------------------------------
    // 2. RENDER BIG CUSTOM SCI-FI CIRCULAR WIPER CURSOR
    // ---------------------------------------------------------
    if (!this.visible || this.isTouch) return;

    this.smoothX += (this.x - this.smoothX) * Math.min(1, dt * 28);
    this.smoothY += (this.y - this.smoothY) * Math.min(1, dt * 28);
    this.wipeActivity = Math.max(0, this.wipeActivity - dt * 2.4);

    // Wiper blades spin smoothly and rev up sharply when cutting through leaves!
    this.spinAngle += dt * (1.8 + this.wipeActivity * 9.5);

    const cx = this.smoothX;
    const cy = this.smoothY;
    const R = this.wiperRadius;
    const active = this.wipeActivity > 0.08;

    ctx.save();
    ctx.translate(cx, cy);

    // Subtle circular field showing exact round removal area
    ctx.fillStyle = active
      ? `rgba(196, 22, 42, ${0.06 + this.wipeActivity * 0.09})`
      : 'rgba(11, 17, 29, 0.035)';
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.fill();

    // Outer precision sci-fi circular casing (4 segmented deep blue-black arcs)
    ctx.strokeStyle = '#0b111d';
    ctx.lineWidth = 2;
    for (let s = 0; s < 4; s++) {
      const a0 = this.spinAngle * 0.35 + s * (Math.PI * 0.5) + 0.14;
      const a1 = a0 + Math.PI * 0.34;
      ctx.beginPath();
      ctx.arc(0, 0, R, a0, a1);
      ctx.stroke();
    }

    // Twin rotating red sci-fi wiper blades sweeping the circle!
    ctx.save();
    ctx.rotate(this.spinAngle);
    for (let b = 0; b < 2; b++) {
      ctx.rotate(Math.PI);

      // Trailing sweep wedge
      ctx.fillStyle = active ? 'rgba(196, 22, 42, 0.22)' : 'rgba(196, 22, 42, 0.10)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, R - 4, -0.45, 0);
      ctx.closePath();
      ctx.fill();

      // Razor crimson wiper blade arm
      ctx.strokeStyle = '#c4162a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(R - 3, 0);
      ctx.stroke();

      // Blade outer rim tip
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, R - 4, -0.22, 0.04);
      ctx.stroke();
    }
    ctx.restore();

    // Inner calibration reticle ring + 4 cardinal ticks
    ctx.strokeStyle = 'rgba(11, 17, 29, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.stroke();

    for (let t = 0; t < 4; t++) {
      const a = t * (Math.PI * 0.5);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (R - 7), Math.sin(a) * (R - 7));
      ctx.lineTo(Math.cos(a) * (R + 4), Math.sin(a) * (R + 4));
      ctx.stroke();
    }

    // Center crimson targeting core dot
    ctx.fillStyle = '#c4162a';
    ctx.beginPath();
    ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Minimal sci-fi HUD micro-label beside the wiper ring
    ctx.font = '500 9px "JetBrains Mono", monospace';
    ctx.fillStyle = active ? '#c4162a' : '#0b111d';
    ctx.textBaseline = 'middle';
    ctx.fillText(active ? 'WIPING' : 'WIPER // CLICK: LASER', R + 10, -4);

    ctx.restore();
  }
}
