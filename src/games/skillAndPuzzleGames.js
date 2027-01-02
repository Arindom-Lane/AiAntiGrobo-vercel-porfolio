import { soundFx } from '../game/soundEffects.js';

const PAL = {
  bg: '#3B2418',
  orange: '#EE8336',
  bright: '#FFB25E',
  deep: '#C85316',
  cream: '#FFF4E2',
  leaf: '#7EA254',
};

function makeCanvas(container, w = 560, h = 380) {
  const canvas = document.createElement('canvas');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.className = 'arcade-canvas';
  canvas.style.aspectRatio = `${w} / ${h}`;
  container.innerHTML = '';
  container.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { canvas, ctx, w, h };
}

function drawOverlay(ctx, w, h, title, sub) {
  ctx.save();
  ctx.fillStyle = 'rgba(34, 18, 10, 0.72)';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = PAL.cream;
  ctx.font = '700 28px Fraunces, Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, w / 2, h / 2 - 10);
  ctx.fillStyle = PAL.bright;
  ctx.font = '600 15px Nunito, sans-serif';
  ctx.fillText(sub, w / 2, h / 2 + 22);
  ctx.restore();
}

// =========================================================================
// 11. CRATE STACKER
// =========================================================================
function createStackerGame(container, api) {
  const { canvas, ctx, w, h } = makeCanvas(container, 560, 380);
  const blockH = 26;
  const stack = [{ x: w / 2 - 90, w: 180 }];
  let cur = { x: 40, w: 180, dir: 1, spd: 205 };
  let score = 0, over = false;
  const shades = ['#D9611E', '#E87B2D', '#F3943F', '#FAAE58', '#FFC675'];

  const drop = () => {
    if (over) return;
    const prev = stack[stack.length - 1];
    const left = Math.max(prev.x, cur.x);
    const right = Math.min(prev.x + prev.w, cur.x + cur.w);
    const overlap = right - left;
    if (overlap <= 8) {
      over = true;
      soundFx.playLockedNudge();
      return;
    }
    const perfect = Math.abs(cur.x - prev.x) < 6;
    const nextW = perfect ? prev.w : overlap;
    const nextX = perfect ? prev.x : left;
    stack.push({ x: nextX, w: nextW });
    score += perfect ? 25 : 15;
    soundFx.playStrandSnap(perfect ? 'main' : 'small', stack.length);
    api.setScore(score, perfect ? `Perfect! Height: ${stack.length - 1}` : `Height: ${stack.length - 1}`);
    cur = {
      x: Math.random() < 0.5 ? 20 : w - nextW - 20,
      w: nextW,
      dir: Math.random() < 0.5 ? 1 : -1,
      spd: Math.min(400, 210 + stack.length * 14),
    };
  };

  const onKey = (e) => { if (e.code === 'Space') { e.preventDefault(); drop(); } };
  canvas.addEventListener('pointerdown', drop);
  window.addEventListener('keydown', onKey);

  let raf = 0, last = performance.now();
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (!over) {
      cur.x += cur.dir * cur.spd * dt;
      if (cur.x < 16) { cur.x = 16; cur.dir = 1; }
      if (cur.x + cur.w > w - 16) { cur.x = w - 16 - cur.w; cur.dir = -1; }
    }

    ctx.fillStyle = PAL.bg;
    ctx.fillRect(0, 0, w, h);

    const camOffset = Math.max(0, (stack.length - 9) * blockH);
    stack.forEach((b, i) => {
      const y = h - 36 - i * blockH + camOffset;
      ctx.fillStyle = shades[i % shades.length];
      ctx.beginPath(); ctx.roundRect(b.x, y, b.w, blockH - 3, 5); ctx.fill();
    });

    if (!over) {
      const cy = h - 36 - stack.length * blockH + camOffset;
      ctx.fillStyle = PAL.cream;
      ctx.beginPath(); ctx.roundRect(cur.x, cy, cur.w, blockH - 3, 5); ctx.fill();
    } else {
      drawOverlay(ctx, w, h, 'Tower Complete!', `Score: ${score} · Height: ${stack.length - 1}`);
    }
  };
  api.setScore(0, 'Tap or Space to drop');
  raf = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(raf);
    canvas.removeEventListener('pointerdown', drop);
    window.removeEventListener('keydown', onKey);
  };
}

// =========================================================================
// 12. ORANGE SLINGSHOT
// =========================================================================
function createSlingshotGame(container, api) {
  const { canvas, ctx, w, h } = makeCanvas(container, 560, 380);
  const anchor = { x: 118, y: h - 108 };
  let ball = { x: anchor.x, y: anchor.y, vx: 0, vy: 0, flying: false };
  let dragging = false;
  let score = 0;
  let round = 1;
  let targets = [];

  const spawnTargets = () => {
    targets = [];
    const baseX = 350 + Math.random() * 55;
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3 - row; col++) {
        targets.push({
          x: baseX + col * 36 + row * 18,
          y: h - 56 - row * 34,
          w: 28,
          h: 30,
          alive: true,
        });
      }
    }
  };
  spawnTargets();

  const toLocal = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * w, y: ((e.clientY - r.top) / r.height) * h };
  };
  const onDown = (e) => {
    if (ball.flying) return;
    const p = toLocal(e);
    if (Math.hypot(p.x - ball.x, p.y - ball.y) < 55) dragging = true;
  };
  const onMove = (e) => {
    if (!dragging) return;
    const p = toLocal(e);
    const dx = p.x - anchor.x, dy = p.y - anchor.y;
    const d = Math.hypot(dx, dy);
    const maxD = 88;
    const k = d > maxD ? maxD / d : 1;
    ball.x = anchor.x + dx * k;
    ball.y = anchor.y + dy * k;
  };
  const onUp = () => {
    if (!dragging) return;
    dragging = false;
    ball.vx = (anchor.x - ball.x) * 8.4;
    ball.vy = (anchor.y - ball.y) * 8.4;
    if (Math.hypot(ball.vx, ball.vy) > 80) {
      ball.flying = true;
      soundFx.playPeelTick(0.9, 'sub');
    } else {
      ball.x = anchor.x; ball.y = anchor.y;
    }
  };
  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);

  let raf = 0, last = performance.now();
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (ball.flying) {
      ball.vy += 680 * dt;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      for (const t of targets) {
        if (!t.alive) continue;
        if (ball.x + 14 > t.x && ball.x - 14 < t.x + t.w && ball.y + 14 > t.y && ball.y - 14 < t.y + t.h) {
          t.alive = false;
          score += 20;
          soundFx.playStrandSnap('sub', score);
          api.setScore(score, `Round ${round}`);
        }
      }
      if (ball.y > h - 38) {
        ball.y = h - 38;
        ball.vy *= -0.45;
        ball.vx *= 0.72;
      }
      if (ball.x > w + 30 || ball.x < -30 || (Math.abs(ball.vx) < 22 && ball.y >= h - 42)) {
        ball = { x: anchor.x, y: anchor.y, vx: 0, vy: 0, flying: false };
        if (targets.every((t) => !t.alive)) {
          round += 1;
          score += 40;
          soundFx.playCompleteChime();
          spawnTargets();
          api.setScore(score, `Round ${round} — Clear!`);
        }
      }
    }

    ctx.fillStyle = PAL.bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#5D3925';
    ctx.fillRect(0, h - 26, w, 26);

    // Slingshot fork
    ctx.strokeStyle = '#C8854B';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(anchor.x, h - 26);
    ctx.lineTo(anchor.x, anchor.y + 16);
    ctx.lineTo(anchor.x - 12, anchor.y - 8);
    ctx.moveTo(anchor.x, anchor.y + 16);
    ctx.lineTo(anchor.x + 12, anchor.y - 8);
    ctx.stroke();

    if (dragging || !ball.flying) {
      ctx.strokeStyle = '#FFE2BF';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(anchor.x - 12, anchor.y - 6);
      ctx.lineTo(ball.x, ball.y);
      ctx.lineTo(anchor.x + 12, anchor.y - 6);
      ctx.stroke();
    }

    // Trajectory dots while aiming
    if (dragging) {
      const ivx = (anchor.x - ball.x) * 8.4;
      const ivy = (anchor.y - ball.y) * 8.4;
      ctx.fillStyle = 'rgba(255, 224, 184, 0.55)';
      for (let i = 1; i <= 9; i++) {
        const t = i * 0.065;
        ctx.beginPath();
        ctx.arc(ball.x + ivx * t, ball.y + ivy * t + 0.5 * 680 * t * t, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    targets.forEach((t) => {
      if (!t.alive) return;
      ctx.fillStyle = '#D9722E';
      ctx.strokeStyle = '#FFE0B8';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(t.x, t.y, t.w, t.h, 5); ctx.fill(); ctx.stroke();
    });

    ctx.fillStyle = PAL.bright;
    ctx.beginPath(); ctx.arc(ball.x, ball.y, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PAL.leaf;
    ctx.beginPath(); ctx.ellipse(ball.x + 4, ball.y - 12, 5, 2.5, -0.4, 0, Math.PI * 2); ctx.fill();
  };
  api.setScore(0, 'Drag back & release');
  raf = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(raf);
    canvas.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
  };
}

// =========================================================================
// 13. ZEST WHACK
// =========================================================================
function createWhackGame(container, api) {
  let score = 0;
  let timeLeft = 30;
  const active = Array(9).fill(null);
  const grid = document.createElement('div');
  grid.className = 'dom-whack-grid';
  container.innerHTML = '';
  container.appendChild(grid);

  const cells = [];
  for (let i = 0; i < 9; i++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dom-whack-hole';
    btn.innerHTML = '<span class="whack-pop"></span>';
    btn.addEventListener('click', () => {
      if (!active[i] || timeLeft <= 0) return;
      const kind = active[i];
      active[i] = null;
      btn.dataset.kind = '';
      if (kind === 'bad') {
        score = Math.max(0, score - 15);
        soundFx.playLockedNudge();
      } else {
        score += kind === 'gold' ? 30 : 15;
        soundFx.playStrandSnap(kind === 'gold' ? 'main' : 'small', score);
      }
      api.setScore(score, `${timeLeft}s left`);
    });
    grid.appendChild(btn);
    cells.push(btn);
  }

  const spawnId = setInterval(() => {
    if (timeLeft <= 0) return;
    const idx = Math.floor(Math.random() * 9);
    const r = Math.random();
    const kind = r < 0.2 ? 'bad' : r > 0.85 ? 'gold' : 'good';
    active[idx] = kind;
    cells[idx].dataset.kind = kind;
    setTimeout(() => {
      if (active[idx] === kind) {
        active[idx] = null;
        cells[idx].dataset.kind = '';
      }
    }, 950);
  }, 620);

  const timerId = setInterval(() => {
    timeLeft = Math.max(0, timeLeft - 1);
    api.setScore(score, timeLeft > 0 ? `${timeLeft}s left` : `Time up! Final: ${score}`);
    if (timeLeft === 0) {
      soundFx.playCompleteChime();
      cells.forEach((c) => (c.dataset.kind = ''));
    }
  }, 1000);

  api.setScore(0, '30s left');
  return () => {
    clearInterval(spawnId);
    clearInterval(timerId);
  };
}

// =========================================================================
// 14. JUICE POUR
// =========================================================================
function createPourGame(container, api) {
  const { canvas, ctx, w, h } = makeCanvas(container, 520, 380);
  let level = 0;
  let pouring = false;
  let targetMin = 0.58;
  let targetMax = 0.74;
  let score = 0;
  let round = 1;
  let message = 'Hold to pour into the sweet zone!';
  let lockedRound = false;

  const nextCup = () => {
    level = 0;
    const band = Math.max(0.08, 0.17 - round * 0.008);
    targetMin = 0.35 + Math.random() * (0.82 - band - 0.35);
    targetMax = targetMin + band;
    lockedRound = false;
  };

  const evaluate = () => {
    if (lockedRound) return;
    lockedRound = true;
    pouring = false;
    if (level >= targetMin && level <= targetMax) {
      const center = (targetMin + targetMax) * 0.5;
      const perfect = Math.abs(level - center) < (targetMax - targetMin) * 0.25;
      score += perfect ? 35 : 20;
      round += 1;
      message = perfect ? 'Perfect Sweet Pour! (+35)' : 'Tasty Pour! (+20)';
      soundFx.playStrandSnap(perfect ? 'main' : 'sub', score);
      api.setScore(score, `Cup #${round}`);
      setTimeout(nextCup, 750);
    } else {
      message = level > targetMax ? 'Overflowed! Try next cup' : 'A bit short! Try next cup';
      soundFx.playLockedNudge();
      setTimeout(nextCup, 850);
    }
  };

  const onDown = () => { if (!lockedRound) pouring = true; };
  const onUp = () => { if (pouring) evaluate(); };
  const kd = (e) => { if (e.code === 'Space') { e.preventDefault(); onDown(); } };
  const ku = (e) => { if (e.code === 'Space') onUp(); };
  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('keydown', kd);
  window.addEventListener('keyup', ku);

  let raf = 0, last = performance.now();
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (pouring && !lockedRound) {
      level = Math.min(1.04, level + (0.48 + round * 0.03) * dt);
      soundFx.playPeelTick(level, 'small');
      if (level >= 1.03) evaluate();
    }

    ctx.fillStyle = PAL.bg;
    ctx.fillRect(0, 0, w, h);

    // Pouring stream
    if (pouring) {
      ctx.fillStyle = PAL.bright;
      ctx.fillRect(w / 2 - 5, 24, 10, h - 75);
    }

    // Cup coordinates
    const cx = w / 2, topY = 92, botY = h - 46, cupH = botY - topY, cupW = 154;

    // Liquid inside cup
    const liqH = Math.min(1, level) * cupH;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - cupW / 2, topY);
    ctx.lineTo(cx + cupW / 2, topY);
    ctx.lineTo(cx + cupW * 0.4, botY);
    ctx.lineTo(cx - cupW * 0.4, botY);
    ctx.closePath();
    ctx.clip();
    const grad = ctx.createLinearGradient(0, botY - liqH, 0, botY);
    grad.addColorStop(0, '#FFB859');
    grad.addColorStop(1, '#DD6218');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - cupW, botY - liqH, cupW * 2, liqH + 4);
    ctx.restore();

    // Target sweet band
    const yTopBand = botY - targetMax * cupH;
    const yBotBand = botY - targetMin * cupH;
    ctx.fillStyle = 'rgba(255, 244, 214, 0.22)';
    ctx.fillRect(cx - cupW * 0.56, yTopBand, cupW * 1.12, yBotBand - yTopBand);
    ctx.strokeStyle = '#FFE4A8';
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - cupW * 0.56, yTopBand, cupW * 1.12, yBotBand - yTopBand);
    ctx.setLineDash([]);

    // Cup glass outline
    ctx.strokeStyle = PAL.cream;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - cupW / 2, topY);
    ctx.lineTo(cx - cupW * 0.4, botY);
    ctx.lineTo(cx + cupW * 0.4, botY);
    ctx.lineTo(cx + cupW / 2, topY);
    ctx.stroke();

    ctx.fillStyle = PAL.cream;
    ctx.font = '700 15px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(message, cx, 54);
  };
  api.setScore(0, 'Cup #1');
  raf = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(raf);
    canvas.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('keydown', kd);
    window.removeEventListener('keyup', ku);
  };
}

// =========================================================================
// 15. LO-FI CITRUS BEAT (4-LANE RHYTHM)
// =========================================================================
function createRhythmGame(container, api) {
  const { canvas, ctx, w, h } = makeCanvas(container, 520, 380);
  const lanes = ['D', 'F', 'J', 'K'];
  const hitY = h - 62;
  const laneW = w / 4;
  let notes = [];
  let flash = [0, 0, 0, 0];
  let score = 0, combo = 0, spawn = 0.35;

  const hitLane = (li) => {
    flash[li] = 0.16;
    const idx = notes.findIndex((n) => n.lane === li && Math.abs(n.y - hitY) < 42);
    if (idx !== -1) {
      notes.splice(idx, 1);
      combo += 1;
      score += 10 + Math.min(20, combo * 2);
      soundFx.playStrandSnap('small', li + combo);
      api.setScore(score, `Combo ×${combo}`);
    } else {
      combo = 0;
      soundFx.playLockedNudge();
      api.setScore(score, 'Combo ×0');
    }
  };

  const onKey = (e) => {
    const k = e.key.toUpperCase();
    const idx = lanes.indexOf(k);
    if (idx !== -1) { e.preventDefault(); hitLane(idx); }
  };
  const onDown = (e) => {
    const r = canvas.getBoundingClientRect();
    const lx = ((e.clientX - r.left) / r.width) * w;
    hitLane(Math.max(0, Math.min(3, Math.floor(lx / laneW))));
  };
  window.addEventListener('keydown', onKey);
  canvas.addEventListener('pointerdown', onDown);

  let raf = 0, last = performance.now();
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    spawn -= dt;
    if (spawn <= 0) {
      notes.push({ lane: Math.floor(Math.random() * 4), y: -18 });
      spawn = 0.44 + Math.random() * 0.22;
    }

    for (let i = notes.length - 1; i >= 0; i--) {
      notes[i].y += 235 * dt;
      if (notes[i].y > h + 16) {
        notes.splice(i, 1);
        combo = 0;
        api.setScore(score, 'Combo ×0');
      }
    }
    for (let i = 0; i < 4; i++) flash[i] = Math.max(0, flash[i] - dt);

    ctx.fillStyle = PAL.bg;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 4; i++) {
      const lx = i * laneW;
      ctx.fillStyle = flash[i] > 0 ? 'rgba(255, 184, 96, 0.22)' : 'rgba(255, 240, 220, 0.03)';
      ctx.fillRect(lx + 4, 0, laneW - 8, h);
      ctx.strokeStyle = 'rgba(255, 214, 168, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(lx + laneW / 2, hitY, 22, 0, Math.PI * 2); ctx.stroke();

      ctx.fillStyle = PAL.cream;
      ctx.font = '700 16px IBM Plex Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(lanes[i], lx + laneW / 2, hitY + 6);
    }

    notes.forEach((n) => {
      const cx = n.lane * laneW + laneW / 2;
      ctx.fillStyle = PAL.orange;
      ctx.beginPath(); ctx.arc(cx, n.y, 17, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFE4BE';
      ctx.beginPath(); ctx.arc(cx - 4, n.y - 4, 5, 0, Math.PI * 2); ctx.fill();
    });
  };
  api.setScore(0, 'Press D F J K or tap lanes');
  raf = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', onKey);
    canvas.removeEventListener('pointerdown', onDown);
  };
}

// =========================================================================
// 16. GROVE MEMORY (16-CARD CITRUS MATCH)
// =========================================================================
function createMemoryGame(container, api) {
  const symbols = [
    { id: 'clove', label: 'Clove', svg: '<path d="M4 16q8-12 16 0q-8-3-16 0z"/>' },
    { id: 'whole', label: 'Orange', svg: '<circle cx="12" cy="13" r="6.5"/><path d="M12 6.5V4M12 6c2-2 4-2 5-1"/>' },
    { id: 'leaf', label: 'Leaf', svg: '<path d="M5 19C5 10 11 5 19 5c0 8-5 14-14 14z"/><path d="M5 19l9-9"/>' },
    { id: 'sun', label: 'Sun', svg: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.5 1.5M16.9 16.9l1.5 1.5"/>' },
    { id: 'cup', label: 'Juice', svg: '<path d="M7 5h10l-1.2 13a2 2 0 0 1-2 1.8h-3.6a2 2 0 0 1-2-1.8L7 5z"/><path d="M8 12h8"/>' },
    { id: 'star', label: 'Bloom', svg: '<path d="M12 3l2.4 6.2L21 12l-6.6 2.8L12 21l-2.4-6.2L3 12l6.6-2.8z"/>' },
    { id: 'drop', label: 'Zest', svg: '<path d="M12 4C8 10 6 12.5 6 15a6 6 0 0 0 12 0c0-2.5-2-5-6-11z"/>' },
    { id: 'crate', label: 'Crate', svg: '<rect x="4" y="6" width="16" height="12" rx="2"/><path d="M4 12h16M10 6v12"/>' },
  ];
  const deck = [...symbols, ...symbols].sort(() => Math.random() - 0.5);
  let flipped = [];
  let matched = 0, moves = 0, score = 0, lock = false;

  const grid = document.createElement('div');
  grid.className = 'dom-memory-grid';
  container.innerHTML = '';
  container.appendChild(grid);

  deck.forEach((sym, i) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'dom-memory-card';
    card.innerHTML = `<span class="mem-front"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${sym.svg}</svg></span>`;
    card.addEventListener('click', () => {
      if (lock || card.classList.contains('is-flipped') || card.classList.contains('is-matched')) return;
      card.classList.add('is-flipped');
      soundFx.playPeelTick(0.5, 'small');
      flipped.push({ card, sym, i });
      if (flipped.length === 2) {
        moves += 1;
        lock = true;
        const [a, b] = flipped;
        if (a.sym.id === b.sym.id) {
          matched += 1;
          score += 25;
          a.card.classList.add('is-matched');
          b.card.classList.add('is-matched');
          flipped = [];
          lock = false;
          soundFx.playStrandSnap(matched === 8 ? 'main' : 'sub', matched);
          if (matched === 8) {
            score += Math.max(0, 80 - moves * 2);
            soundFx.playCompleteChime();
            api.setScore(score, `All 8 pairs in ${moves} moves!`);
          } else {
            api.setScore(score, `Pairs: ${matched}/8 · Moves: ${moves}`);
          }
        } else {
          setTimeout(() => {
            a.card.classList.remove('is-flipped');
            b.card.classList.remove('is-flipped');
            flipped = [];
            lock = false;
          }, 680);
          api.setScore(score, `Pairs: ${matched}/8 · Moves: ${moves}`);
        }
      }
    });
    grid.appendChild(card);
  });

  api.setScore(0, 'Pairs: 0/8');
  return () => {};
}

// =========================================================================
// 17. LANTERN GROVE (5x5 LIGHTS OUT)
// =========================================================================
function createLightsGame(container, api) {
  const N = 5;
  const board = Array.from({ length: N }, () => Array(N).fill(true));
  let moves = 0, score = 0;

  const toggle = (r, c) => {
    [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dr, dc]) => {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < N && nc >= 0 && nc < N) board[nr][nc] = !board[nr][nc];
    });
  };
  // Guaranteed solvable scramble starting from all-lit board
  for (let i = 0; i < 6; i++) toggle(Math.floor(Math.random() * N), Math.floor(Math.random() * N));

  const grid = document.createElement('div');
  grid.className = 'dom-lights-grid';
  container.innerHTML = '';
  container.appendChild(grid);

  const render = () => {
    grid.innerHTML = '';
    const litCount = board.flat().filter(Boolean).length;
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `dom-light-cell ${board[r][c] ? 'is-lit' : ''}`;
        btn.setAttribute('aria-label', `Lantern ${r + 1},${c + 1}`);
        btn.addEventListener('click', () => {
          toggle(r, c);
          moves += 1;
          soundFx.playPeelTick(0.6, 'small');
          render();
          if (board.every((row) => row.every(Boolean))) {
            score = Math.max(40, 160 - moves * 6);
            soundFx.playCompleteChime();
            api.setScore(score, `All 25 lanterns lit in ${moves} moves!`);
          } else {
            api.setScore(score, `Lit: ${board.flat().filter(Boolean).length}/25 · Moves: ${moves}`);
          }
        });
        grid.appendChild(btn);
      }
    }
    if (litCount < 25) api.setScore(score, `Lit: ${litCount}/25 · Moves: ${moves}`);
  };
  render();
  return () => {};
}

// =========================================================================
// 18. CITRUS WORDLE (5-LETTER ORANGE & DEV WORDS)
// =========================================================================
function createWordleGame(container, api) {
  const WORDS = ['PEELS', 'JUICY', 'SWEET', 'SLICE', 'ZESTY', 'GROVE', 'CLOVE', 'SUNNY', 'AMBER', 'WARMS', 'STACK', 'REACT', 'NESTS', 'PIXEL', 'AUDIO'];
  const secret = WORDS[Math.floor(Math.random() * WORDS.length)];
  const rows = [];
  let current = '';
  let finished = false;
  let score = 0;

  const wrap = document.createElement('div');
  wrap.className = 'dom-wordle';
  const boardEl = document.createElement('div');
  boardEl.className = 'wordle-board';
  const kbEl = document.createElement('div');
  kbEl.className = 'wordle-kb';
  wrap.append(boardEl, kbEl);
  container.innerHTML = '';
  container.appendChild(wrap);

  const scoreGuess = (guess) => {
    const res = Array(5).fill('miss');
    const rem = secret.split('');
    for (let i = 0; i < 5; i++) {
      if (guess[i] === rem[i]) { res[i] = 'hit'; rem[i] = null; }
    }
    for (let i = 0; i < 5; i++) {
      if (res[i] === 'hit') continue;
      const idx = rem.indexOf(guess[i]);
      if (idx !== -1) { res[i] = 'near'; rem[idx] = null; }
    }
    return res;
  };

  const render = () => {
    boardEl.innerHTML = '';
    for (let r = 0; r < 6; r++) {
      const rowDiv = document.createElement('div');
      rowDiv.className = 'wordle-row';
      const entry = rows[r];
      const str = entry ? entry.word : r === rows.length ? current : '';
      for (let c = 0; c < 5; c++) {
        const cell = document.createElement('div');
        cell.className = `wordle-cell ${entry ? `is-${entry.marks[c]}` : ''}`;
        cell.textContent = str[c] || '';
        rowDiv.appendChild(cell);
      }
      boardEl.appendChild(rowDiv);
    }
  };

  const submit = () => {
    if (finished || current.length !== 5) return;
    const marks = scoreGuess(current);
    rows.push({ word: current, marks });
    if (current === secret) {
      finished = true;
      score = (7 - rows.length) * 25;
      soundFx.playCompleteChime();
      api.setScore(score, `Solved "${secret}" in ${rows.length}/6!`);
    } else if (rows.length >= 6) {
      finished = true;
      soundFx.playLockedNudge();
      api.setScore(0, `Word was ${secret}`);
    } else {
      soundFx.playStrandSnap('small', rows.length);
      api.setScore(0, `Try ${rows.length + 1} / 6`);
    }
    current = '';
    render();
  };

  const press = (k) => {
    if (finished) return;
    if (k === 'ENTER') submit();
    else if (k === 'DEL' || k === 'BACKSPACE') { current = current.slice(0, -1); render(); }
    else if (/^[A-Z]$/.test(k) && current.length < 5) { current += k; soundFx.playPeelTick(0.4, 'small'); render(); }
  };

  ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].forEach((line, li) => {
    const r = document.createElement('div');
    r.className = 'wordle-kb-row';
    if (li === 2) {
      const ent = document.createElement('button');
      ent.type = 'button'; ent.className = 'wordle-key is-wide'; ent.textContent = 'ENTER';
      ent.addEventListener('click', () => press('ENTER'));
      r.appendChild(ent);
    }
    for (const ch of line) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'wordle-key'; b.textContent = ch;
      b.addEventListener('click', () => press(ch));
      r.appendChild(b);
    }
    if (li === 2) {
      const del = document.createElement('button');
      del.type = 'button'; del.className = 'wordle-key is-wide'; del.textContent = 'DEL';
      del.addEventListener('click', () => press('DEL'));
      r.appendChild(del);
    }
    kbEl.appendChild(r);
  });

  const onKey = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toUpperCase();
    if (k === 'ENTER' || k === 'BACKSPACE' || /^[A-Z]$/.test(k)) {
      e.preventDefault();
      press(k);
    }
  };
  window.addEventListener('keydown', onKey);
  api.setScore(0, 'Guess the 5-letter citrus/dev word');
  render();

  return () => window.removeEventListener('keydown', onKey);
}

// =========================================================================
// 19. ORCHARD SWEEPER (8x8 MINESWEEPER)
// =========================================================================
function createMinesGame(container, api) {
  const N = 8, MINES = 9;
  const mines = new Set();
  while (mines.size < MINES) mines.add(Math.floor(Math.random() * N * N));
  const rev = Array(N * N).fill(false);
  const flag = Array(N * N).fill(false);
  let flagMode = false, over = false, score = 0;

  const wrap = document.createElement('div');
  wrap.className = 'dom-mines-wrap';
  const modeBtn = document.createElement('button');
  modeBtn.type = 'button';
  modeBtn.className = 'mines-mode-btn';
  modeBtn.textContent = 'Mode: Reveal Tile (click to switch to Flag)';
  modeBtn.addEventListener('click', () => {
    flagMode = !flagMode;
    modeBtn.textContent = flagMode ? 'Mode: Flag Pit (click to switch to Reveal)' : 'Mode: Reveal Tile (click to switch to Flag)';
  });
  const grid = document.createElement('div');
  grid.className = 'dom-mines-grid';
  wrap.append(modeBtn, grid);
  container.innerHTML = '';
  container.appendChild(wrap);

  const countAdj = (idx) => {
    const r = Math.floor(idx / N), c = idx % N;
    let cnt = 0;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < N && nc >= 0 && nc < N && mines.has(nr * N + nc)) cnt++;
    }
    return cnt;
  };

  const reveal = (idx) => {
    if (rev[idx] || flag[idx] || over) return;
    rev[idx] = true;
    if (mines.has(idx)) {
      over = true;
      soundFx.playLockedNudge();
      api.setScore(score, 'Hit a sour pit!');
      return;
    }
    score += 5;
    if (countAdj(idx) === 0) {
      const r = Math.floor(idx / N), c = idx % N;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < N && nc >= 0 && nc < N) reveal(nr * N + nc);
      }
    }
    const safeOpened = rev.filter((v, i) => v && !mines.has(i)).length;
    if (safeOpened === N * N - MINES) {
      over = true;
      score += 80;
      soundFx.playCompleteChime();
      api.setScore(score, 'Orchard Cleared!');
    } else {
      soundFx.playPeelTick(0.6, 'small');
      api.setScore(score, `Safe left: ${N * N - MINES - safeOpened}`);
    }
  };

  const render = () => {
    grid.innerHTML = '';
    for (let i = 0; i < N * N; i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'dom-mine-cell';
      if (rev[i]) {
        b.classList.add('is-open');
        if (mines.has(i)) { b.classList.add('is-mine'); b.textContent = '×'; }
        else { const n = countAdj(i); b.textContent = n ? String(n) : ''; }
      } else if (flag[i]) {
        b.classList.add('is-flag');
        b.textContent = '!';
      }
      b.addEventListener('click', () => {
        if (over) return;
        if (flagMode) { flag[i] = !flag[i]; render(); }
        else { reveal(i); render(); }
      });
      b.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        if (!over && !rev[i]) { flag[i] = !flag[i]; render(); }
      });
      grid.appendChild(b);
    }
  };
  api.setScore(0, `Avoid ${MINES} hidden pits`);
  render();
  return () => {};
}

// =========================================================================
// 20. JUICE PIPE FLOW (4x4 ROTATABLE ORANGE PIPES)
// =========================================================================
function createPipesGame(container, api) {
  // Guaranteed solvable 4x4 path from (0,0) Left-entry to (3,3) Right-exit
  // Connectors bitmask: N=1, E=2, S=4, W=8
  const BASE = [
    [10, 12, 12, 8],
    [6, 5, 3, 12],
    [3, 9, 10, 5],
    [6, 10, 10, 10],
  ];
  // Wait: verify clean solved path: (0,0) W-E [10] -> (0,1) W-S [12] -> (1,1) N-S [5] -> (2,1) N-E [3] -> (2,2) W-E [10] -> (2,3) W-S [12] -> (3,3) N-E [3]!
  const SOLVED_TYPES = [
    [10, 12, 6, 12],
    [5, 5, 5, 5],
    [3, 3, 10, 12],
    [10, 10, 10, 3],
  ];
  const rotMask = (m, turns) => {
    let cur = m;
    for (let t = 0; t < turns; t++) {
      let nxt = 0;
      if (cur & 1) nxt |= 2;
      if (cur & 2) nxt |= 4;
      if (cur & 4) nxt |= 8;
      if (cur & 8) nxt |= 1;
      cur = nxt;
    }
    return cur;
  };

  const state = SOLVED_TYPES.map((row) =>
    row.map((mask) => ({ mask, rot: (1 + Math.floor(Math.random() * 3)) % 4 }))
  );
  let moves = 0, solved = false;

  const grid = document.createElement('div');
  grid.className = 'dom-pipes-grid';
  container.innerHTML = '';
  container.appendChild(grid);

  const traceFlow = () => {
    const wet = Array.from({ length: 4 }, () => Array(4).fill(false));
    const q = [];
    const m0 = rotMask(state[0][0].mask, state[0][0].rot);
    if (m0 & 8) { wet[0][0] = true; q.push([0, 0]); }
    const dirs = [[-1, 0, 1, 4], [0, 1, 2, 8], [1, 0, 4, 1], [0, -1, 8, 2]];
    while (q.length) {
      const [r, c] = q.shift();
      const curM = rotMask(state[r][c].mask, state[r][c].rot);
      for (const [dr, dc, outBit, inBit] of dirs) {
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nr >= 4 || nc < 0 || nc >= 4 || wet[nr][nc]) continue;
        if ((curM & outBit) && (rotMask(state[nr][nc].mask, state[nr][nc].rot) & inBit)) {
          wet[nr][nc] = true;
          q.push([nr, nc]);
        }
      }
    }
    const endWet = wet[3][3] && (rotMask(state[3][3].mask, state[3][3].rot) & 2);
    return { wet, endWet };
  };

  const pipeSvg = (mask, isWet) => {
    const col = isWet ? '#F58A32' : '#9B7C64';
    const segs = [];
    if (mask & 1) segs.push('<line x1="24" y1="24" x2="24" y2="0"/>');
    if (mask & 2) segs.push('<line x1="24" y1="24" x2="48" y2="24"/>');
    if (mask & 4) segs.push('<line x1="24" y1="24" x2="24" y2="48"/>');
    if (mask & 8) segs.push('<line x1="24" y1="24" x2="0" y2="24"/>');
    return `<svg viewBox="0 0 48 48" width="100%" height="100%" stroke="${col}" stroke-width="10" stroke-linecap="round">${segs.join('')}<circle cx="24" cy="24" r="5" fill="${col}" stroke="none"/></svg>`;
  };

  const render = () => {
    const { wet, endWet } = traceFlow();
    grid.innerHTML = '';
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `dom-pipe-cell ${wet[r][c] ? 'is-wet' : ''} ${r === 0 && c === 0 ? 'is-start' : ''} ${r === 3 && c === 3 ? 'is-end' : ''}`;
        const m = rotMask(state[r][c].mask, state[r][c].rot);
        btn.innerHTML = pipeSvg(m, wet[r][c]);
        btn.addEventListener('click', () => {
          if (solved) return;
          state[r][c].rot = (state[r][c].rot + 1) % 4;
          moves += 1;
          soundFx.playPeelTick(0.6, 'small');
          render();
        });
        grid.appendChild(btn);
      }
    }
    if (endWet && !solved) {
      solved = true;
      const pts = Math.max(50, 150 - moves * 4);
      soundFx.playCompleteChime();
      api.setScore(pts, `Fresh juice flowing in ${moves} turns!`);
    } else if (!solved) {
      api.setScore(0, `Connect top-left IN → bottom-right OUT · Turns: ${moves}`);
    }
  };
  render();
  return () => {};
}

export function mountSkillOrPuzzleGame(id, container, api) {
  switch (id) {
    case 'stacker': return createStackerGame(container, api);
    case 'slingshot': return createSlingshotGame(container, api);
    case 'whack': return createWhackGame(container, api);
    case 'pour': return createPourGame(container, api);
    case 'rhythm': return createRhythmGame(container, api);
    case 'memory': return createMemoryGame(container, api);
    case 'lights': return createLightsGame(container, api);
    case 'wordle': return createWordleGame(container, api);
    case 'mines': return createMinesGame(container, api);
    case 'pipes': return createPipesGame(container, api);
    default: return () => {};
  }
}
