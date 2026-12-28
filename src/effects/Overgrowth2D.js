/**
 * Ultra-lightweight 2D Canvas botanical overgrowth system attached directly over the 2D robot.
 * Draws procedural woody tree branches, climbing vines, and layered green leaves when the user
 * stops moving their mouse — and detaches fluttering 2D leaves as the user sweeps their cursor.
 */
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleCubic(p0, p1, p2, p3, t) {
  const mt = 1 - t;
  const x = mt * mt * mt * p0[0] + 3 * mt * mt * t * p1[0] + 3 * mt * t * t * p2[0] + t * t * t * p3[0];
  const y = mt * mt * mt * p0[1] + 3 * mt * mt * t * p1[1] + 3 * mt * t * t * p2[1] + t * t * t * p3[1];
  return [x, y];
}

export class Overgrowth2D {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.w = 340;
    this.h = 510;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = this.w * dpr;
    this.canvas.height = this.h * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.rand = mulberry32(9017);
    this.branches = [];
    this.leaves = [];
    this.shedLeaves = [];

    this._buildFlora();
  }

  _buildFlora() {
    // Normalized coordinates in [0..1] relative to robot bounds (with headroom above helmet for tree canopy)
    const specs = [
      // Woody tree trunk rising along neck/shoulder up over the helmet crown
      { pts: [[0.66, 0.96], [0.64, 0.72], [0.58, 0.44], [0.46, 0.14]], w0: 8.5, w1: 1.8, s: 0.02, e: 0.58, wood: true },
      // Canopy limb branching left from top of helmet
      { pts: [[0.52, 0.25], [0.36, 0.16], [0.22, 0.12], [0.10, 0.18]], w0: 5.0, w1: 1.2, s: 0.28, e: 0.78, wood: true },
      // Canopy limb branching right-upward
      { pts: [[0.54, 0.27], [0.68, 0.16], [0.80, 0.12], [0.92, 0.18]], w0: 4.8, w1: 1.1, s: 0.32, e: 0.82, wood: true },
      // Secondary woody branch emerging from rear helmet cables
      { pts: [[0.72, 0.56], [0.80, 0.42], [0.86, 0.28], [0.82, 0.16]], w0: 5.5, w1: 1.2, s: 0.14, e: 0.68, wood: true },
      // Climbing vine wrapping front neck & sweeping across chin/visor
      { pts: [[0.54, 0.94], [0.48, 0.74], [0.32, 0.56], [0.22, 0.34]], w0: 3.4, w1: 1.0, s: 0.06, e: 0.62, wood: false },
      // Vine coiling across circular ear turbine & cheek
      { pts: [[0.62, 0.76], [0.52, 0.56], [0.58, 0.38], [0.42, 0.24]], w0: 3.0, w1: 0.9, s: 0.12, e: 0.68, wood: false },
      // Trailing vine draping across the crimson visor
      { pts: [[0.36, 0.22], [0.26, 0.30], [0.20, 0.44], [0.24, 0.58]], w0: 2.6, w1: 0.8, s: 0.36, e: 0.86, wood: false },
      // Lower chest & shoulder climbing ivy
      { pts: [[0.38, 0.96], [0.44, 0.82], [0.58, 0.74], [0.76, 0.78]], w0: 3.2, w1: 1.0, s: 0.10, e: 0.60, wood: false },
      // Hanging vine off rear helmet tail
      { pts: [[0.78, 0.36], [0.86, 0.48], [0.88, 0.62], [0.84, 0.76]], w0: 2.4, w1: 0.8, s: 0.44, e: 0.92, wood: false },
    ];

    const leafColors = [
      '#1e4624',
      '#265c2e',
      '#2f6e37',
      '#3d8242',
      '#4f964e',
      '#19381e',
    ];

    specs.forEach((sp) => {
      const steps = 26;
      const points = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const [nx, ny] = sampleCubic(sp.pts[0], sp.pts[1], sp.pts[2], sp.pts[3], t);
        points.push([nx * this.w, ny * this.h]);
      }

      this.branches.push({
        points,
        w0: sp.w0,
        w1: sp.w1,
        start: sp.s,
        end: sp.e,
        color: sp.wood ? '#33251d' : '#244726',
      });

      const leafCount = sp.wood ? 24 : 18;
      for (let i = 0; i < leafCount; i++) {
        const u = 0.14 + (i / leafCount) * 0.84;
        const idx = Math.min(steps - 1, Math.floor(u * steps));
        const pA = points[idx];
        const pB = points[idx + 1];
        const tanAngle = Math.atan2(pB[1] - pA[1], pB[0] - pA[0]);
        const side = i % 2 === 0 ? 1 : -1;
        const angle = tanAngle + side * (0.55 + this.rand() * 0.65);

        this.leaves.push({
          x: pA[0] + (this.rand() - 0.5) * 6,
          y: pA[1] + (this.rand() - 0.5) * 6,
          angle,
          size: (sp.wood ? 11 : 8.5) + this.rand() * 10,
          color: leafColors[Math.floor(this.rand() * leafColors.length)],
          tStart: sp.s + (sp.e - sp.s) * u + 0.02,
          phase: this.rand() * Math.PI * 2,
        });
      }
    });
  }

  spawnShed(count, windX = 0, windY = 0) {
    for (let i = 0; i < count; i++) {
      if (this.shedLeaves.length > 65) this.shedLeaves.shift();
      const src = this.leaves[Math.floor(Math.random() * this.leaves.length)];
      this.shedLeaves.push({
        x: src.x,
        y: src.y,
        vx: (Math.random() - 0.5) * 140 + windX * 90,
        vy: -40 - Math.random() * 90 + windY * 45,
        angle: src.angle,
        vAngle: (Math.random() - 0.5) * 7,
        size: src.size,
        color: src.color,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.55,
      });
    }
  }

  _drawLeaf(ctx, x, y, angle, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(size * 0.52, -size * 0.42, size, 0);
    ctx.quadraticCurveTo(size * 0.52, size * 0.42, 0, 0);
    ctx.fill();

    // Subtle midrib vein
    ctx.strokeStyle = 'rgba(235, 245, 232, 0.22)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(1, 0);
    ctx.lineTo(size * 0.82, 0);
    ctx.stroke();
    ctx.restore();
  }

  render(time, dt, overgrowth) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);

    if (overgrowth <= 0.002 && this.shedLeaves.length === 0) return;

    // 1. Draw progressively growing tapered woody branches & vines
    for (let b = 0; b < this.branches.length; b++) {
      const br = this.branches[b];
      const raw = Math.max(0, Math.min(1, (overgrowth - br.start) / (br.end - br.start)));
      if (raw <= 0.002) continue;

      const eased = 1 - Math.pow(1 - raw, 2);
      const maxSeg = Math.max(1, Math.floor(eased * (br.points.length - 1)));

      ctx.strokeStyle = br.color;
      ctx.lineCap = 'round';
      for (let i = 0; i < maxSeg; i++) {
        const u = i / (br.points.length - 1);
        ctx.lineWidth = br.w0 + (br.w1 - br.w0) * u;
        ctx.beginPath();
        ctx.moveTo(br.points[i][0], br.points[i][1]);
        ctx.lineTo(br.points[i + 1][0], br.points[i + 1][1]);
        ctx.stroke();
      }
    }

    // 2. Draw unfurling green botanical leaves with gentle wind sway
    for (let i = 0; i < this.leaves.length; i++) {
      const l = this.leaves[i];
      const raw = Math.max(0, Math.min(1, (overgrowth - l.tStart) / 0.16));
      if (raw <= 0.005) continue;

      const s = (1 - Math.pow(1 - raw, 3)) * l.size;
      const sway = Math.sin(time * 1.8 + l.phase) * 0.07;
      this._drawLeaf(ctx, l.x, l.y, l.angle + sway, s, l.color);
    }

    // 3. Draw detached fluttering leaves when mouse clears overgrowth
    for (let i = this.shedLeaves.length - 1; i >= 0; i--) {
      const p = this.shedLeaves[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.shedLeaves.splice(i, 1);
        continue;
      }

      p.vy += 210 * dt;
      p.vx *= Math.pow(0.4, dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.vAngle * dt;

      const alpha = 1 - p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      this._drawLeaf(ctx, p.x, p.y, p.angle, p.size * (0.65 + 0.35 * alpha), p.color);
      ctx.restore();
    }
  }
}
