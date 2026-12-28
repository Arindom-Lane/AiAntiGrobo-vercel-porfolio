/**
 * Full-viewport 2D Living Botanical Overgrowth Engine:
 * - Starts from the bottom-right robot and slowly conquers the ENTIRE page
 * - Attaches dense real-textured photographic ferns, ivy, hanging creepers, moss & mossy bark
 *   (from /flora-atlas.webp) onto the viewport edges AND onto ALL visible page elements
 * - Blooms crisp PIXELATED RED FLOWERS amidst the realistic green foliage
 * - Supports round-circle clearing via the Sci-Fi Wiper cursor (wipe mode)
 * - Supports laser incineration burning leaves into glowing embers, ash & scorched rings (burn mode)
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

/**
 * Generates crisp nearest-neighbor pixel-art red flower sprites on tiny offscreen canvases.
 */
function buildPixelFlowerSprites() {
  const palettes = {
    R: '#d9162b', // bright crimson red
    D: '#8c0d1c', // deep crimson shadow
    H: '#ff4258', // bright red pixel highlight
    N: '#0b111d', // deep dark blue-black center
    W: '#f4f3ef', // tiny stark white pollen pixel
  };

  const patterns = [
    // 0: 9x9 Pixel Rose/Blossom
    [
      '...RRR...',
      '.RHRRRDR.',
      '.RRRRRRR.',
      'RHRDNDRRR',
      'RRRNWNRRD',
      'RRRDNDRRD',
      '.RRRRDRD.',
      '.RDRRRDD.',
      '...DDD...',
    ],
    // 1: 7x7 Pixel Red Poppy
    [
      '..RRR..',
      '.RHRRR.',
      'RRDNRRR',
      'RRNWNDD',
      'RRDNRDD',
      '.RRRDDD',
      '..DDD..',
    ],
    // 2: 11x11 Rich Pixel Crimson Cluster
    [
      '....RRR....',
      '..RHRRRDR..',
      '.RHRRRRRDR.',
      '.RRRRDRRRR.',
      'RRRDNNNDRRD',
      'RRRNNWNNRRD',
      'RRRDNNNDRRD',
      '.RRRRDRRDD.',
      '.RDRRRRRDD.',
      '..RDRRRDD..',
      '....DDD....',
    ],
    // 3: 5x5 Tiny Pixel Red Bud
    [
      '.RHR.',
      'RRNRR',
      'RWNDR',
      'RRDRD',
      '.DDD.',
    ],
  ];

  return patterns.map((grid) => {
    const h = grid.length;
    const w = grid[0].length;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ch = grid[y][x];
        if (ch !== '.' && palettes[ch]) {
          ctx.fillStyle = palettes[ch];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    return c;
  });
}

// 4x3 Atlas sprite definitions (each cell is 256x256 in 1024x768 flora-atlas.webp)
// 0: sword fern, 1: dark ivy sprig, 2: moss cushion, 3: boston fern
// 4: monstera leaf, 5: variegated ivy, 6: serrated twig, 7: dense wall creeper
// 8: veined broadleaf, 9: olive leaf, 10: hanging curtain sprig, 11: mossy woody branch
const CELL = 256;

export class PageOvergrowth2D {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.atlas = new Image();
    this.atlasReady = false;
    this.atlas.onload = () => {
      this.atlasReady = true;
    };
    this.atlas.src = '/flora-atlas.webp';

    this.pixelFlowers = buildPixelFlowerSprites();

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.nodes = [];         // Real-textured foliage & pixel flowers
    this.vines = [];         // Procedural mossy creeping branches radiating from bottom-right
    this.particles = [];     // Swept leaves, pixel petals, burning embers & ash
    this.scorchMarks = [];   // Temporary laser scorch burn rings

    this.waveProgress = 0;   // 0..1 wave spreading outward from bottom-right across the entire page
    this.maxDist = 1;

    this._resize();
    this.rebuildLayout();
  }

  _resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.maxDist = Math.hypot(this.width, this.height);
  }

  /**
   * Generates dense vines, real-textured leaf clusters, ferns, hanging curtains, and pixelated
   * red flowers starting from bottom-right and hugging ALL visible page elements!
   */
  rebuildLayout() {
    this._resize();
    const rand = mulberry32(7731);
    const W = this.width;
    const H = this.height;

    this.nodes = [];
    this.vines = [];

    const distNorm = (x, y) => {
      // Normalized radial distance from bottom-right origin (W - 70, H - 70)
      const d = Math.hypot(W - 70 - x, H - 70 - y);
      return Math.min(1, d / (this.maxDist * 1.02));
    };

    const addFloraNode = (x, y, spriteIdx, size, angle, priorityBias = 0) => {
      const dn = Math.max(0, Math.min(0.96, distNorm(x, y) * 0.88 + priorityBias));
      this.nodes.push({
        kind: 'flora',
        x,
        y,
        spriteIdx,
        size,
        angle,
        tStart: dn,
        growth: 0,
        cleared: 0,
        cooldown: 0,
        phase: rand() * Math.PI * 2,
      });
    };

    const addPixelFlower = (x, y, scale, priorityBias = 0.04) => {
      const dn = Math.max(0.02, Math.min(0.98, distNorm(x, y) * 0.88 + priorityBias));
      this.nodes.push({
        kind: 'flower',
        x,
        y,
        flowerIdx: Math.floor(rand() * this.pixelFlowers.length),
        scale, // integer pixel multiplier (2, 3, or 4 -> razor-sharp pixels!)
        tStart: dn,
        growth: 0,
        cleared: 0,
        cooldown: 0,
        phase: rand() * Math.PI * 2,
      });
    };

    // ---------------------------------------------------------
    // 1. THICK ORGANIC WOODY VINE ARTERIES RADIATING FROM BOTTOM-RIGHT
    // ---------------------------------------------------------
    const vineTargets = [
      // Crawl all the way up right edge & sweep left across top header
      [[W - 35, H - 10], [W - 22, H * 0.65], [W - 44, H * 0.30], [W * 0.72, 48], [W * 0.36, 56], [42, 62]],
      // Dramatic sweeping canopy arch across the page (inspired by Image #2!)
      [[W - 55, H - 40], [W * 0.76, H * 0.72], [W * 0.52, H * 0.60], [W * 0.28, H * 0.68], [30, H * 0.54]],
      // Lower creeping trunk across the bottom edge -> up left red bar
      [[W - 20, H - 18], [W * 0.68, H - 24], [W * 0.34, H - 18], [26, H - 40], [20, H * 0.55], [26, H * 0.16]],
      // Mid-upper diagonal climber across projects/research
      [[W - 50, H - 90], [W * 0.82, H * 0.44], [W * 0.56, H * 0.34], [W * 0.25, H * 0.26], [35, H * 0.22]],
      // Secondary right-side fern/ivy wall
      [[W - 85, H - 30], [W - 140, H * 0.78], [W - 110, H * 0.50], [W - 150, H * 0.22], [W * 0.58, 96]],
      // Lower-mid branch sweeping left-upward
      [[W - 90, H - 60], [W * 0.62, H * 0.86], [W * 0.36, H * 0.80], [W * 0.14, H * 0.84]],
    ];

    vineTargets.forEach((rawPts) => {
      // Subdivide smoothly with organic jitter
      const pts = [];
      for (let i = 0; i < rawPts.length - 1; i++) {
        const a = rawPts[i];
        const b = rawPts[i + 1];
        const sub = 14;
        for (let s = 0; s < sub; s++) {
          const t = s / sub;
          const wobble = Math.sin(t * Math.PI) * (rand() - 0.5) * 24;
          const x = a[0] + (b[0] - a[0]) * t + wobble;
          const y = a[1] + (b[1] - a[1]) * t + wobble * 0.7;
          pts.push({
            x,
            y,
            tStart: distNorm(x, y) * 0.84,
            cleared: 0,
            cooldown: 0,
          });
        }
      }
      const last = rawPts[rawPts.length - 1];
      pts.push({ x: last[0], y: last[1], tStart: distNorm(last[0], last[1]) * 0.84, cleared: 0, cooldown: 0 });
      this.vines.push({ pts, width: 7.5 + rand() * 4.5 });

      // Densely populate every vine with real photographic branches, ferns, wall-creepers & pixel red flowers!
      for (let i = 0; i < pts.length; i += 2) {
        const p = pts[i];
        const next = pts[Math.min(pts.length - 1, i + 1)];
        const ang = Math.atan2(next.y - p.y, next.x - p.x);

        // Occasional mossy bark chunk along thick stems
        if (i % 6 === 0) {
          addFloraNode(p.x, p.y, 11, 56 + rand() * 34, ang + (rand() - 0.5) * 0.4, -0.02);
        }

        // Dense layered real leaves (creeper clusters, ivy, ferns, broadleaves)
        const spritePool = [0, 1, 2, 3, 5, 6, 7, 8, 9];
        const sp1 = spritePool[Math.floor(rand() * spritePool.length)];
        const sp2 = spritePool[Math.floor(rand() * spritePool.length)];
        addFloraNode(
          p.x + (rand() - 0.5) * 34,
          p.y + (rand() - 0.5) * 34,
          sp1,
          58 + rand() * 58,
          ang + (rand() - 0.5) * 2.2,
          0.01
        );
        if (rand() < 0.72) {
          addFloraNode(
            p.x + (rand() - 0.5) * 46,
            p.y + (rand() - 0.5) * 46,
            sp2,
            46 + rand() * 48,
            rand() * Math.PI * 2,
            0.03
          );
        }

        // Hanging leafy curtains along upper vines (inspired by Image #3!)
        if (p.y < H * 0.42 && rand() < 0.45) {
          addFloraNode(p.x, p.y + 28, 10, 82 + rand() * 54, (rand() - 0.5) * 0.25, 0.04);
        }

        // Pixelated red flowers blooming among the green leaves!
        if (rand() < 0.44) {
          addPixelFlower(
            p.x + (rand() - 0.5) * 40,
            p.y + (rand() - 0.5) * 40,
            rand() < 0.35 ? 3 : 2,
            0.05
          );
        }
      }
    });

    // ---------------------------------------------------------
    // 2. DENSE BOTANICAL CORE AROUND THE BOTTOM-RIGHT ROBOT (STARTS HERE!)
    // ---------------------------------------------------------
    for (let i = 0; i < 68; i++) {
      const r = 18 + Math.pow(rand(), 0.72) * 210;
      const a = Math.PI + rand() * Math.PI * 0.65;
      const x = W - 75 + Math.cos(a) * r * 1.15;
      const y = H - 75 + Math.sin(a) * r * 1.25;
      const sp = [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11][Math.floor(rand() * 11)];
      addFloraNode(x, y, sp, 52 + rand() * 76, rand() * Math.PI * 2, -0.05);
      if (i % 3 === 0) {
        addPixelFlower(x + (rand() - 0.5) * 26, y + (rand() - 0.5) * 26, rand() < 0.45 ? 3 : 2, 0.01);
      }
    }

    // ---------------------------------------------------------
    // 3. ATTACH LEAVES, VINES & PIXEL FLOWERS TO EVERY PAGE ELEMENT!
    // ---------------------------------------------------------
    const selectors = [
      '.site-header',
      '.statement-heading',
      '.cv-header',
      '.block-head',
      '.entry',
      '.skill-row',
      '.edu-item',
      '.cv-footer',
    ];
    const elements = document.querySelectorAll(selectors.join(','));
    elements.forEach((el) => {
      const rect = el.getBoundingClientRect();
      // Include elements currently in or near the viewport
      if (rect.width < 20 || rect.height < 10) return;
      if (rect.bottom < -120 || rect.top > H + 120) return;

      const clampedTop = Math.max(8, Math.min(H - 8, rect.top));
      const clampedBottom = Math.max(8, Math.min(H - 8, rect.bottom));
      const clampedLeft = Math.max(8, Math.min(W - 8, rect.left));
      const clampedRight = Math.max(8, Math.min(W - 8, rect.right));

      // Place realistic foliage along the top border, left/right edges, and corners of EVERY element
      const count = Math.min(12, Math.max(4, Math.floor(rect.width / 105)));
      for (let k = 0; k < count; k++) {
        const u = k / Math.max(1, count - 1);
        const onTop = rand() < 0.65;
        const x = clampedLeft + (clampedRight - clampedLeft) * u + (rand() - 0.5) * 24;
        const y = onTop
          ? clampedTop + (rand() - 0.5) * 16
          : clampedBottom + (rand() - 0.5) * 16;

        const sp = onTop && rand() < 0.35
          ? 10 // hanging creeper curtain draping off element top edge!
          : [0, 1, 2, 3, 5, 6, 7, 8, 9][Math.floor(rand() * 9)];

        addFloraNode(x, y, sp, 44 + rand() * 54, (rand() - 0.5) * 1.8, 0.02);

        // Sprinkle crisp pixelated red flowers right onto element edges too!
        if (rand() < 0.38) {
          addPixelFlower(x + (rand() - 0.5) * 22, y + (rand() - 0.5) * 18, rand() < 0.3 ? 3 : 2, 0.06);
        }
      }
    });

    // ---------------------------------------------------------
    // 4. EXTRA AMBIENT FILLER LEAF CLUSTERS SO FULL TAKEOVER LOOKS LUSH & DENSE!
    // ---------------------------------------------------------
    const gridCols = 8;
    const gridRows = 6;
    for (let gy = 0; gy < gridRows; gy++) {
      for (let gx = 0; gx < gridCols; gx++) {
        const x = ((gx + 0.2 + rand() * 0.6) / gridCols) * W;
        const y = ((gy + 0.2 + rand() * 0.6) / gridRows) * H;
        const sp = [0, 1, 2, 3, 4, 5, 7, 8, 10][Math.floor(rand() * 9)];
        addFloraNode(x, y, sp, 66 + rand() * 64, rand() * Math.PI * 2, 0.08);
        if (rand() < 0.42) {
          addPixelFlower(x + (rand() - 0.5) * 32, y + (rand() - 0.5) * 32, rand() < 0.4 ? 3 : 2, 0.11);
        }
      }
    }

    // Sort so woody bark & moss draw underneath, lush leaves in middle, and crisp pixel red flowers pop on top!
    this.nodes.sort((a, b) => {
      const layerA = a.kind === 'flower' ? 2 : a.spriteIdx === 11 || a.spriteIdx === 2 ? 0 : 1;
      const layerB = b.kind === 'flower' ? 2 : b.spriteIdx === 11 || b.spriteIdx === 2 ? 0 : 1;
      return layerA - layerB;
    });
  }

  /**
   * Clears all leaves, vines & pixelated red flowers inside a round circle!
   * @param {number} cx Circle center X (viewport px)
   * @param {number} cy Circle center Y (viewport px)
   * @param {number} radius Circle radius in px
   * @param {'wipe' | 'burn'} mode 'wipe' for sci-fi wiper cursor, 'burn' for robot laser blast
   * @returns {number} count of newly removed foliage items
   */
  clearCircle(cx, cy, radius, mode = 'wipe', vxDir = 0, vyDir = 0) {
    const r2 = radius * radius;
    const cooldown = mode === 'burn' ? 9.0 : 4.8;
    let removed = 0;

    if (mode === 'burn') {
      this.scorchMarks.push({
        x: cx,
        y: cy,
        radius: radius * 0.78,
        life: 0,
        maxLife: 2.6,
      });
      // Always burst fiery laser impact embers even on clear concrete
      for (let k = 0; k < 22; k++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 60 + Math.random() * 240;
        this.particles.push({
          kind: 'ember',
          x: cx + (Math.random() - 0.5) * 24,
          y: cy + (Math.random() - 0.5) * 24,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 60,
          size: 2.5 + Math.random() * 4,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.55,
        });
      }
    }

    // Clear vine segments inside circle
    for (let v = 0; v < this.vines.length; v++) {
      const pts = this.vines[v].pts;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const dx = p.x - cx;
        const dy = p.y - cy;
        if (dx * dx + dy * dy <= r2) {
          p.cleared = 1;
          p.cooldown = cooldown;
        }
      }
    }

    // Clear foliage sprites & pixel red flowers inside circle
    for (let i = 0; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      if (n.growth <= 0.08) continue;
      const dx = n.x - cx;
      const dy = n.y - cy;
      if (dx * dx + dy * dy <= r2) {
        n.cleared = 1;
        n.growth = 0;
        n.cooldown = cooldown + Math.random() * 2.0;
        removed++;

        if (this.particles.length < 180) {
          if (mode === 'burn') {
            // Incinerate into glowing red-orange embers + floating black ash!
            this.particles.push({
              kind: 'ash',
              x: n.x,
              y: n.y,
              vx: dx * 0.8 + (Math.random() - 0.5) * 70,
              vy: -55 - Math.random() * 110,
              size: 4 + Math.random() * 6,
              angle: Math.random() * 6,
              vAngle: (Math.random() - 0.5) * 6,
              life: 0,
              maxLife: 0.7 + Math.random() * 0.8,
            });
            if (Math.random() < 0.7) {
              this.particles.push({
                kind: 'ember',
                x: n.x,
                y: n.y,
                vx: dx * 1.4 + (Math.random() - 0.5) * 110,
                vy: -40 - Math.random() * 140,
                size: 2.5 + Math.random() * 3.5,
                life: 0,
                maxLife: 0.4 + Math.random() * 0.5,
              });
            }
          } else {
            // Sci-fi wiper sweeps real leaf sprites & pixel red flowers outward!
            const outAngle = Math.atan2(dy, dx);
            const spd = 95 + Math.random() * 150;
            this.particles.push({
              kind: n.kind === 'flower' ? 'pixelPetal' : 'leaf',
              x: n.x,
              y: n.y,
              vx: Math.cos(outAngle) * spd + vxDir * 85,
              vy: Math.sin(outAngle) * spd + vyDir * 85 - 25,
              spriteIdx: n.spriteIdx ?? 8,
              flowerIdx: n.flowerIdx ?? 0,
              size: n.kind === 'flower' ? 4 : Math.min(48, (n.size || 42) * 0.65),
              angle: Math.random() * 6,
              vAngle: (Math.random() - 0.5) * 9,
              life: 0,
              maxLife: 0.6 + Math.random() * 0.55,
            });
          }
        }
      }
    }

    return removed;
  }

  /**
   * Advances the creeping wave from bottom-right across the entire page and renders everything.
   */
  updateAndRender(time, dt, isGrowingActive) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // Advance the global bottom-right -> full-page takeover wave slowly when active
    if (isGrowingActive) {
      this.waveProgress = Math.min(1.18, this.waveProgress + 0.068 * dt);
    } else {
      // Gently recede when scrolled back to Page 1 hero
      this.waveProgress = Math.max(0, this.waveProgress - 0.85 * dt);
    }

    // 1. Render fading charred laser scorch marks on the cement
    for (let i = this.scorchMarks.length - 1; i >= 0; i--) {
      const s = this.scorchMarks[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        this.scorchMarks.splice(i, 1);
        continue;
      }
      const alpha = (1 - s.life / s.maxLife) * 0.34;
      const grad = ctx.createRadialGradient(s.x, s.y, s.radius * 0.1, s.x, s.y, s.radius);
      grad.addColorStop(0, `rgba(11, 17, 29, ${alpha})`);
      grad.addColorStop(0.55, `rgba(196, 22, 42, ${alpha * 0.55})`);
      grad.addColorStop(1, 'rgba(11, 17, 29, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.waveProgress <= 0.004 && this.particles.length === 0) return;

    // 2. Render creeping mossy woody vine stems radiating from bottom-right
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let v = 0; v < this.vines.length; v++) {
      const vine = this.vines[v];
      const pts = vine.pts;

      for (let i = 0; i < pts.length - 1; i++) {
        const pA = pts[i];
        const pB = pts[i + 1];

        if (pA.cooldown > 0) {
          pA.cooldown -= dt;
        } else if (pA.cleared > 0 && isGrowingActive) {
          pA.cleared = Math.max(0, pA.cleared - 0.35 * dt);
        }

        const localT = Math.max(0, Math.min(1, (this.waveProgress - pA.tStart) / 0.14));
        const vis = localT * (1 - pA.cleared);
        if (vis <= 0.04) continue;

        const u = i / pts.length;
        const thick = (vine.width * (1 - u * 0.65)) * vis;

        // Dark woody bark base stroke
        ctx.strokeStyle = '#2a221a';
        ctx.lineWidth = thick;
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.lineTo(pB.x, pB.y);
        ctx.stroke();

        // Subtle mossy green highlight along top of vine
        ctx.strokeStyle = 'rgba(54, 96, 48, 0.72)';
        ctx.lineWidth = thick * 0.42;
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y - 1);
        ctx.lineTo(pB.x, pB.y - 1);
        ctx.stroke();
      }
    }

    // 3. Render 650+ REAL PHOTOGRAPHIC leaf/fern/creeper sprites + PIXELATED RED FLOWERS
    for (let i = 0; i < this.nodes.length; i++) {
      const n = this.nodes[i];

      if (n.cooldown > 0) {
        n.cooldown -= dt;
      } else if (n.cleared > 0 && isGrowingActive) {
        n.cleared = Math.max(0, n.cleared - 0.4 * dt);
      }

      const target =
        this.waveProgress > n.tStart && n.cooldown <= 0
          ? Math.min(1, (this.waveProgress - n.tStart) / 0.14) * (1 - n.cleared)
          : 0;

      n.growth += (target - n.growth) * Math.min(1, dt * 4.5);
      if (n.growth <= 0.02) continue;

      const s = 1 - Math.pow(1 - n.growth, 2.6);

      if (n.kind === 'flora') {
        if (!this.atlasReady) continue;
        const col = n.spriteIdx % 4;
        const row = Math.floor(n.spriteIdx / 4);
        const drawSize = n.size * s;
        const sway = Math.sin(time * 1.45 + n.phase) * 0.055;

        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.translate(n.x, n.y);
        ctx.rotate(n.angle + sway);
        ctx.drawImage(
          this.atlas,
          col * CELL,
          row * CELL,
          CELL,
          CELL,
          -drawSize * 0.5,
          -drawSize * 0.5,
          drawSize,
          drawSize
        );
        ctx.restore();
      } else {
        // CRISP PIXELATED RED FLOWERS (nearest-neighbor sharp pixels!)
        const spr = this.pixelFlowers[n.flowerIdx];
        const pixScale = Math.max(1, Math.round(n.scale * s));
        const dw = spr.width * pixScale;
        const dh = spr.height * pixScale;
        const bob = Math.round(Math.sin(time * 2.0 + n.phase) * 1.2);

        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(
          spr,
          Math.round(n.x - dw * 0.5),
          Math.round(n.y - dh * 0.5 + bob),
          dw,
          dh
        );
        ctx.restore();
      }
    }

    // 4. Render swept leaves, pixel flower petals, burning laser embers & dark ash
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }

      const alpha = 1 - p.life / p.maxLife;
      if (p.kind === 'ember') {
        p.vy -= 140 * dt; // fiery sparks rise!
        p.vx *= Math.pow(0.25, dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        ctx.fillStyle = Math.random() < 0.5 ? `rgba(255, 68, 42, ${alpha})` : `rgba(255, 210, 80, ${alpha})`;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      } else if (p.kind === 'ash') {
        p.vy += 45 * dt;
        p.vx += Math.sin(time * 6 + i) * 35 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.angle += p.vAngle * dt;

        ctx.save();
        ctx.globalAlpha = alpha * 0.85;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = '#0b111d';
        ctx.fillRect(-p.size * 0.5, -p.size * 0.35, p.size, p.size * 0.7);
        ctx.restore();
      } else if (p.kind === 'pixelPetal') {
        p.vy += 260 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        ctx.fillStyle = `rgba(217, 22, 43, ${alpha})`;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      } else if (this.atlasReady) {
        p.vy += 240 * dt;
        p.vx *= Math.pow(0.42, dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.angle += p.vAngle * dt;
        const col = p.spriteIdx % 4;
        const row = Math.floor(p.spriteIdx / 4);
        const sz = p.size * (0.5 + 0.5 * alpha);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.drawImage(this.atlas, col * CELL, row * CELL, CELL, CELL, -sz * 0.5, -sz * 0.5, sz, sz);
        ctx.restore();
      }
    }
  }

  getCoveragePercent() {
    if (this.nodes.length === 0) return 0;
    let grown = 0;
    for (let i = 0; i < this.nodes.length; i++) {
      if (this.nodes[i].growth > 0.35) grown++;
    }
    return Math.round((grown / this.nodes.length) * 100);
  }
}
