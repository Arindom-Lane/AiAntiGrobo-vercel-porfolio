import { soundFx } from '../game/soundEffects.js';

// Shared warm orange lo-fi palette across all Canvas arcade mini-games
const PAL = {
  bg: '#3B2418',
  bgLight: '#FDF4E8',
  wood: '#4F3121',
  grid: 'rgba(255, 224, 188, 0.08)',
  orange: '#EE8336',
  orangeBright: '#FFAD5C',
  orangeDeep: '#C85316',
  cream: '#FFF4E2',
  leaf: '#7EA254',
  bad: '#49382E',
  sour: '#8AA13A',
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

function drawTangerine(ctx, x, y, r, gold = false) {
  ctx.save();
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.15, x, y, r);
  if (gold) {
    g.addColorStop(0, '#FFF1A8');
    g.addColorStop(0.5, '#FFB83C');
    g.addColorStop(1, '#D87312');
  } else {
    g.addColorStop(0, '#FFC67C');
    g.addColorStop(0.52, '#EE7E2E');
    g.addColorStop(1, '#C44D12');
  }
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tiny leaf
  ctx.fillStyle = PAL.leaf;
  ctx.beginPath();
  ctx.ellipse(x + r * 0.32, y - r * 0.88, r * 0.38, r * 0.18, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGameOverOverlay(ctx, w, h, title, sub) {
  ctx.save();
  ctx.fillStyle = 'rgba(34, 18, 10, 0.72)';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = PAL.cream;
  ctx.font = '700 28px Fraunces, Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, w / 2, h / 2 - 12);
  ctx.fillStyle = PAL.orangeBright;
  ctx.font = '600 15px Nunito, sans-serif';
  ctx.fillText(sub, w / 2, h / 2 + 22);
  ctx.restore();
}

// =========================================================================
// 1. TANGERINE CATCH
// =========================================================================
function createCatchGame(container, api) {
  const { canvas, ctx, w, h } = makeCanvas(container, 560, 380);
  let basketX = w / 2;
  const basketW = 86;
  let score = 0;
  let lives = 3;
  let over = false;
  let items = [];
  let spawnTimer = 0;
  const keys = { left: false, right: false };

  const onMove = (e) => {
    const r = canvas.getBoundingClientRect();
    basketX = Math.max(basketW / 2, Math.min(w - basketW / 2, ((e.clientX - r.left) / r.width) * w));
  };
  const onKey = (down) => (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a') keys.left = down;
    if (e.key === 'ArrowRight' || e.key === 'd') keys.right = down;
  };
  const kd = onKey(true);
  const ku = onKey(false);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onMove);
  window.addEventListener('keydown', kd);
  window.addEventListener('keyup', ku);

  let raf = 0;
  let last = performance.now();
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (!over) {
      if (keys.left) basketX = Math.max(basketW / 2, basketX - 360 * dt);
      if (keys.right) basketX = Math.min(w - basketW / 2, basketX + 360 * dt);

      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        const roll = Math.random();
        items.push({
          x: 26 + Math.random() * (w - 52),
          y: -18,
          vy: 145 + Math.min(180, score * 1.4) + Math.random() * 65,
          kind: roll < 0.2 ? 'bad' : roll > 0.88 ? 'gold' : 'good',
          r: roll > 0.88 ? 14 : 16,
        });
        spawnTimer = Math.max(0.32, 0.82 - score * 0.003);
      }

      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.y += it.vy * dt;
        const caught = it.y + it.r >= h - 42 && it.y - it.r <= h - 16 && Math.abs(it.x - basketX) <= basketW * 0.56;
        if (caught) {
          if (it.kind === 'bad') {
            lives -= 1;
            soundFx.playLockedNudge();
            if (lives <= 0) over = true;
          } else {
            const pts = it.kind === 'gold' ? 25 : 10;
            score += pts;
            soundFx.playStrandSnap(it.kind === 'gold' ? 'main' : 'small', score);
            api.setScore(score, `Lives: ${lives}`);
          }
          items.splice(i, 1);
          continue;
        }
        if (it.y > h + 24) {
          if (it.kind !== 'bad') {
            lives -= 1;
            api.setScore(score, `Lives: ${lives}`);
            if (lives <= 0) over = true;
          }
          items.splice(i, 1);
        }
      }
    }

    // Draw warm grove
    ctx.fillStyle = PAL.bg;
    ctx.fillRect(0, 0, w, h);
    const glow = ctx.createRadialGradient(w / 2, h * 0.3, 20, w / 2, h * 0.5, w * 0.6);
    glow.addColorStop(0, 'rgba(246, 178, 114, 0.16)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    items.forEach((it) => {
      if (it.kind === 'bad') {
        ctx.fillStyle = PAL.sour;
        ctx.beginPath();
        ctx.arc(it.x, it.y, it.r - 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#334014';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(it.x - 5, it.y - 4);
        ctx.lineTo(it.x + 5, it.y + 4);
        ctx.moveTo(it.x + 5, it.y - 4);
        ctx.lineTo(it.x - 5, it.y + 4);
        ctx.stroke();
      } else {
        drawTangerine(ctx, it.x, it.y, it.r, it.kind === 'gold');
      }
    });

    // Woven basket
    ctx.fillStyle = '#C9854B';
    ctx.strokeStyle = '#FFE2BF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(basketX - basketW / 2, h - 38);
    ctx.lineTo(basketX + basketW / 2, h - 38);
    ctx.lineTo(basketX + basketW * 0.38, h - 12);
    ctx.lineTo(basketX - basketW * 0.38, h - 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (over) {
      drawGameOverOverlay(ctx, w, h, 'Basket Full!', `Final Score: ${score} · Click Restart to play again`);
    }
  };
  api.setScore(0, 'Lives: 3');
  raf = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(raf);
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerdown', onMove);
    window.removeEventListener('keydown', kd);
    window.removeEventListener('keyup', ku);
  };
}

// =========================================================================
// 2. CITRUS SNAKE
// =========================================================================
function createSnakeGame(container, api) {
  const { canvas, ctx, w, h } = makeCanvas(container, 520, 380);
  const cols = 26;
  const rows = 19;
  const cell = 20;
  let snake = [
    { x: 10, y: 9 },
    { x: 9, y: 9 },
    { x: 8, y: 9 },
  ];
  let dir = { x: 1, y: 0 };
  let nextDir = { x: 1, y: 0 };
  let food = { x: 17, y: 9 };
  let score = 0;
  let over = false;
  let acc = 0;

  const placeFood = () => {
    for (let t = 0; t < 100; t++) {
      const fx = Math.floor(Math.random() * cols);
      const fy = Math.floor(Math.random() * rows);
      if (!snake.some((s) => s.x === fx && s.y === fy)) {
        food = { x: fx, y: fy };
        return;
      }
    }
  };

  const setDir = (dx, dy) => {
    if (dx === -dir.x && dy === -dir.y) return;
    nextDir = { x: dx, y: dy };
  };

  const onKey = (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
    if (e.key === 'ArrowUp' || e.key === 'w') setDir(0, -1);
    else if (e.key === 'ArrowDown' || e.key === 's') setDir(0, 1);
    else if (e.key === 'ArrowLeft' || e.key === 'a') setDir(-1, 0);
    else if (e.key === 'ArrowRight' || e.key === 'd') setDir(1, 0);
  };
  let swipeStart = null;
  const onDown = (e) => { swipeStart = { x: e.clientX, y: e.clientY }; };
  const onUp = (e) => {
    if (!swipeStart) return;
    const dx = e.clientX - swipeStart.x;
    const dy = e.clientY - swipeStart.y;
    if (Math.hypot(dx, dy) > 18) {
      if (Math.abs(dx) > Math.abs(dy)) setDir(dx > 0 ? 1 : -1, 0);
      else setDir(0, dy > 0 ? 1 : -1);
    }
    swipeStart = null;
  };
  window.addEventListener('keydown', onKey);
  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointerup', onUp);

  let raf = 0;
  let last = performance.now();
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (!over) {
      acc += dt;
      const step = Math.max(0.068, 0.125 - score * 0.0005);
      if (acc >= step) {
        acc -= step;
        dir = nextDir;
        const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
        if (
          head.x < 0 ||
          head.x >= cols ||
          head.y < 0 ||
          head.y >= rows ||
          snake.some((s) => s.x === head.x && s.y === head.y)
        ) {
          over = true;
          soundFx.playLockedNudge();
        } else {
          snake.unshift(head);
          if (head.x === food.x && head.y === food.y) {
            score += 15;
            soundFx.playStrandSnap('small', score);
            api.setScore(score, `Length: ${snake.length}`);
            placeFood();
          } else {
            snake.pop();
          }
        }
      }
    }

    ctx.fillStyle = PAL.bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = PAL.grid;
    for (let x = 0; x <= w; x += cell) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y <= h; y += cell) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    drawTangerine(ctx, food.x * cell + cell / 2, food.y * cell + cell / 2, cell * 0.44);

    snake.forEach((seg, idx) => {
      const t = 1 - idx / Math.max(1, snake.length);
      ctx.fillStyle = idx === 0 ? PAL.orangeBright : `rgb(${Math.round(190 + t * 50)}, ${Math.round(92 + t * 44)}, ${Math.round(32 + t * 18)})`;
      ctx.beginPath();
      ctx.roundRect(seg.x * cell + 2, seg.y * cell + 2, cell - 4, cell - 4, 5);
      ctx.fill();
    });

    if (over) drawGameOverOverlay(ctx, w, h, 'Cozy Crash!', `Score: ${score} · Length: ${snake.length}`);
  };
  api.setScore(0, 'Length: 3');
  raf = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', onKey);
    canvas.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
  };
}

// =========================================================================
// 3. ORANGE PONG
// =========================================================================
function createPongGame(container, api) {
  const { canvas, ctx, w, h } = makeCanvas(container, 560, 360);
  let py = h / 2;
  let cy = h / 2;
  const padH = 74;
  let bx = w / 2, by = h / 2, vx = 250, vy = 150;
  let pScore = 0, cScore = 0;
  const keys = { up: false, down: false };

  const resetBall = (dirX) => {
    bx = w / 2; by = h / 2;
    vx = dirX * 260;
    vy = (Math.random() - 0.5) * 240;
  };
  const onMove = (e) => {
    const r = canvas.getBoundingClientRect();
    py = Math.max(padH / 2, Math.min(h - padH / 2, ((e.clientY - r.top) / r.height) * h));
  };
  const kd = (e) => { if (e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); keys.up = true; } if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); keys.down = true; } };
  const ku = (e) => { if (e.key === 'ArrowUp' || e.key === 'w') keys.up = false; if (e.key === 'ArrowDown' || e.key === 's') keys.down = false; };
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onMove);
  window.addEventListener('keydown', kd);
  window.addEventListener('keyup', ku);

  let raf = 0;
  let last = performance.now();
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (keys.up) py = Math.max(padH / 2, py - 340 * dt);
    if (keys.down) py = Math.min(h - padH / 2, py + 340 * dt);

    // Cozy fair CPU paddle
    const diff = by - cy;
    cy += Math.sign(diff) * Math.min(Math.abs(diff), 220 * dt);
    cy = Math.max(padH / 2, Math.min(h - padH / 2, cy));

    bx += vx * dt;
    by += vy * dt;
    if (by < 12 || by > h - 12) { vy *= -1; by = Math.max(12, Math.min(h - 12, by)); soundFx.playPeelTick(0.4, 'small'); }

    // Left player paddle
    if (bx < 34 && bx > 18 && Math.abs(by - py) < padH / 2 + 10 && vx < 0) {
      vx = -vx * 1.05;
      vy += (by - py) * 4.2;
      soundFx.playStrandSnap('small', pScore);
    }
    // Right CPU paddle
    if (bx > w - 34 && bx < w - 18 && Math.abs(by - cy) < padH / 2 + 10 && vx > 0) {
      vx = -vx * 1.04;
      vy += (by - cy) * 3.8;
      soundFx.playPeelTick(0.7, 'sub');
    }

    if (bx > w + 16) {
      pScore += 20;
      soundFx.playStrandSnap('main', pScore);
      api.setScore(pScore, `You ${pScore / 20} – ${cScore} CPU`);
      resetBall(-1);
    } else if (bx < -16) {
      cScore += 1;
      soundFx.playLockedNudge();
      api.setScore(pScore, `You ${pScore / 20} – ${cScore} CPU`);
      resetBall(1);
    }

    ctx.fillStyle = PAL.bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255, 224, 188, 0.2)';
    ctx.setLineDash([8, 8]);
    ctx.beginPath(); ctx.moveTo(w / 2, 12); ctx.lineTo(w / 2, h - 12); ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = PAL.orangeBright;
    ctx.beginPath(); ctx.roundRect(16, py - padH / 2, 12, padH, 6); ctx.fill();
    ctx.fillStyle = '#C98552';
    ctx.beginPath(); ctx.roundRect(w - 28, cy - padH / 2, 12, padH, 6); ctx.fill();
    drawTangerine(ctx, bx, by, 11);
  };
  api.setScore(0, 'You 0 – 0 CPU');
  raf = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(raf);
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerdown', onMove);
    window.removeEventListener('keydown', kd);
    window.removeEventListener('keyup', ku);
  };
}

// =========================================================================
// 4. MARMALADE BREAKOUT
// =========================================================================
function createBreakoutGame(container, api) {
  const { canvas, ctx, w, h } = makeCanvas(container, 560, 380);
  let px = w / 2;
  const pw = 96;
  let bx = w / 2, by = h - 65, vx = 185, vy = -235;
  let score = 0;
  let over = false;
  let won = false;
  const colors = ['#E66A24', '#F18B38', '#FAA853', '#FFD088'];
  const bricks = [];
  const cols = 8, rows = 4;
  const bw = (w - 64) / cols;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      bricks.push({ x: 32 + c * bw + 3, y: 34 + r * 26, w: bw - 6, h: 19, color: colors[r], alive: true });
    }
  }
  const keys = { left: false, right: false };
  const onMove = (e) => {
    const r = canvas.getBoundingClientRect();
    px = Math.max(pw / 2, Math.min(w - pw / 2, ((e.clientX - r.left) / r.width) * w));
  };
  const kd = (e) => { if (e.key === 'ArrowLeft' || e.key === 'a') keys.left = true; if (e.key === 'ArrowRight' || e.key === 'd') keys.right = true; };
  const ku = (e) => { if (e.key === 'ArrowLeft' || e.key === 'a') keys.left = false; if (e.key === 'ArrowRight' || e.key === 'd') keys.right = false; };
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onMove);
  window.addEventListener('keydown', kd);
  window.addEventListener('keyup', ku);

  let raf = 0, last = performance.now();
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (!over && !won) {
      if (keys.left) px = Math.max(pw / 2, px - 380 * dt);
      if (keys.right) px = Math.min(w - pw / 2, px + 380 * dt);

      bx += vx * dt;
      by += vy * dt;
      if (bx < 10 || bx > w - 10) { vx *= -1; bx = Math.max(10, Math.min(w - 10, bx)); }
      if (by < 10) { vy *= -1; by = 10; }

      if (by > h - 38 && by < h - 20 && Math.abs(bx - px) < pw / 2 + 8 && vy > 0) {
        vy = -Math.abs(vy);
        vx = ((bx - px) / (pw / 2)) * 270;
        soundFx.playPeelTick(0.5, 'small');
      }

      for (const b of bricks) {
        if (!b.alive) continue;
        if (bx + 9 > b.x && bx - 9 < b.x + b.w && by + 9 > b.y && by - 9 < b.y + b.h) {
          b.alive = false;
          vy *= -1;
          score += 10;
          soundFx.playStrandSnap('small', score);
          api.setScore(score, `Bricks left: ${bricks.filter((k) => k.alive).length}`);
          break;
        }
      }

      if (bricks.every((b) => !b.alive)) {
        won = true;
        score += 50;
        soundFx.playCompleteChime();
        api.setScore(score, 'All marmalade cleared!');
      } else if (by > h + 14) {
        over = true;
        soundFx.playLockedNudge();
      }
    }

    ctx.fillStyle = PAL.bg;
    ctx.fillRect(0, 0, w, h);
    bricks.forEach((b) => {
      if (!b.alive) return;
      ctx.fillStyle = b.color;
      ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 5); ctx.fill();
    });
    ctx.fillStyle = PAL.cream;
    ctx.beginPath(); ctx.roundRect(px - pw / 2, h - 30, pw, 11, 6); ctx.fill();
    drawTangerine(ctx, bx, by, 10);

    if (won) drawGameOverOverlay(ctx, w, h, 'Sweet Sweep!', `Score: ${score} · Restart to play again`);
    else if (over) drawGameOverOverlay(ctx, w, h, 'Dropped!', `Score: ${score} · Restart to try again`);
  };
  api.setScore(0, `Bricks left: ${bricks.length}`);
  raf = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(raf);
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerdown', onMove);
    window.removeEventListener('keydown', kd);
    window.removeEventListener('keyup', ku);
  };
}

// =========================================================================
// 5. FLAPPY CLEMENTINE
// =========================================================================
function createFlappyGame(container, api) {
  const { canvas, ctx, w, h } = makeCanvas(container, 560, 380);
  let y = h * 0.45, vy = 0, score = 0, over = false, started = false;
  let pipes = [];
  let spawn = 0.6;

  const flap = () => {
    if (over) return;
    started = true;
    vy = -275;
    soundFx.playPeelTick(0.8, 'small');
  };
  const onKey = (e) => { if (e.code === 'Space' || e.key === 'ArrowUp') { e.preventDefault(); flap(); } };
  canvas.addEventListener('pointerdown', flap);
  window.addEventListener('keydown', onKey);

  let raf = 0, last = performance.now();
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (started && !over) {
      vy += 760 * dt;
      y += vy * dt;
      spawn -= dt;
      if (spawn <= 0) {
        const gap = 112;
        const topH = 44 + Math.random() * (h - gap - 96);
        pipes.push({ x: w + 30, topH, gap, passed: false });
        spawn = 1.55;
      }
      for (let i = pipes.length - 1; i >= 0; i--) {
        const p = pipes[i];
        p.x -= 165 * dt;
        if (!p.passed && p.x + 26 < 120) {
          p.passed = true;
          score += 15;
          soundFx.playStrandSnap('sub', score);
          api.setScore(score, `Gates: ${score / 15}`);
        }
        if (120 + 13 > p.x && 120 - 13 < p.x + 48 && (y - 12 < p.topH || y + 12 > p.topH + p.gap)) {
          over = true;
          soundFx.playLockedNudge();
        }
        if (p.x < -60) pipes.splice(i, 1);
      }
      if (y < 12 || y > h - 14) { over = true; soundFx.playLockedNudge(); }
    }

    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#5A3622');
    sky.addColorStop(1, '#361E13');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    pipes.forEach((p) => {
      ctx.fillStyle = '#B86A36';
      ctx.strokeStyle = '#FFD39E';
      ctx.lineWidth = 1.5;
      ctx.fillRect(p.x, 0, 48, p.topH);
      ctx.strokeRect(p.x, 0, 48, p.topH);
      ctx.fillRect(p.x, p.topH + p.gap, 48, h - (p.topH + p.gap));
      ctx.strokeRect(p.x, p.topH + p.gap, 48, h - (p.topH + p.gap));
    });

    // Little wing + clementine
    ctx.save();
    ctx.translate(120, y);
    ctx.rotate(Math.max(-0.4, Math.min(0.6, vy / 450)));
    ctx.fillStyle = PAL.cream;
    ctx.beginPath();
    ctx.ellipse(-8, -4, 11, 5, -0.3, 0, Math.PI * 2);
    ctx.fill();
    drawTangerine(ctx, 0, 0, 14);
    ctx.restore();

    if (!started) {
      ctx.fillStyle = PAL.cream;
      ctx.font = '700 18px Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Tap or press Space to flap!', w / 2, h * 0.72);
    }
    if (over) drawGameOverOverlay(ctx, w, h, 'Bonked a Gate!', `Score: ${score} · Click Restart to fly again`);
  };
  api.setScore(0, 'Tap to fly');
  raf = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(raf);
    canvas.removeEventListener('pointerdown', flap);
    window.removeEventListener('keydown', onKey);
  };
}

// =========================================================================
// 6. CITRUS DASH (ENDLESS RUNNER)
// =========================================================================
function createRunnerGame(container, api) {
  const { canvas, ctx, w, h } = makeCanvas(container, 560, 340);
  const groundY = h - 54;
  let py = groundY - 18, vy = 0, jumps = 0, roll = 0;
  let score = 0, over = false, dist = 0, spawn = 1.1;
  const obs = [];

  const jump = () => {
    if (over) return;
    if (jumps < 2) {
      vy = jumps === 0 ? -430 : -370;
      jumps += 1;
      soundFx.playPeelTick(0.6, 'small');
    }
  };
  const onKey = (e) => { if (e.code === 'Space' || e.key === 'ArrowUp') { e.preventDefault(); jump(); } };
  canvas.addEventListener('pointerdown', jump);
  window.addEventListener('keydown', onKey);

  let raf = 0, last = performance.now();
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (!over) {
      const spd = 250 + Math.min(200, dist * 0.14);
      dist += spd * dt * 0.1;
      roll += dt * 7;
      const newScore = Math.floor(dist);
      if (newScore !== score) {
        score = newScore;
        api.setScore(score, `Speed ${(spd / 250).toFixed(1)}×`);
      }

      vy += 1240 * dt;
      py += vy * dt;
      if (py >= groundY - 18) {
        py = groundY - 18;
        vy = 0;
        jumps = 0;
      }

      spawn -= dt;
      if (spawn <= 0) {
        const ch = 26 + Math.random() * 26;
        obs.push({ x: w + 30, w: 26 + Math.random() * 14, h: ch });
        spawn = Math.max(0.75, 1.45 - dist * 0.001) + Math.random() * 0.45;
      }
      for (let i = obs.length - 1; i >= 0; i--) {
        const o = obs[i];
        o.x -= spd * dt;
        if (95 + 14 > o.x && 95 - 14 < o.x + o.w && py + 15 > groundY - o.h) {
          over = true;
          soundFx.playLockedNudge();
        }
        if (o.x < -50) obs.splice(i, 1);
      }
    }

    ctx.fillStyle = PAL.bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#5E3B27';
    ctx.fillRect(0, groundY, w, h - groundY);
    ctx.strokeStyle = PAL.orangeBright;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, groundY); ctx.lineTo(w, groundY); ctx.stroke();

    obs.forEach((o) => {
      ctx.fillStyle = '#B86937';
      ctx.strokeStyle = '#FCD8AE';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(o.x, groundY - o.h, o.w, o.h, 4); ctx.fill(); ctx.stroke();
    });

    ctx.save();
    ctx.translate(95, py);
    ctx.rotate(roll);
    drawTangerine(ctx, 0, 0, 17);
    ctx.restore();

    if (over) drawGameOverOverlay(ctx, w, h, 'Crate Tumble!', `Distance Score: ${score}`);
  };
  api.setScore(0, 'Jump over crates!');
  raf = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(raf);
    canvas.removeEventListener('pointerdown', jump);
    window.removeEventListener('keydown', onKey);
  };
}

// =========================================================================
// 7. JUICER DODGE
// =========================================================================
function createDodgeGame(container, api) {
  const { canvas, ctx, w, h } = makeCanvas(container, 560, 380);
  let px = w / 2, py = h / 2, tx = w / 2, ty = h / 2;
  let score = 0, over = false, elapsed = 0;
  const blades = Array.from({ length: 5 }, (_, i) => ({
    x: i % 2 === 0 ? 30 : w - 30,
    y: 40 + i * 70,
    vx: (i % 2 === 0 ? 1 : -1) * (105 + i * 18),
    vy: (Math.random() - 0.5) * 160,
    r: 15,
  }));
  let orb = { x: w * 0.25, y: h * 0.3 };
  const keys = {};

  const onMove = (e) => {
    const r = canvas.getBoundingClientRect();
    tx = Math.max(18, Math.min(w - 18, ((e.clientX - r.left) / r.width) * w));
    ty = Math.max(18, Math.min(h - 18, ((e.clientY - r.top) / r.height) * h));
  };
  const kd = (e) => { keys[e.key] = true; };
  const ku = (e) => { keys[e.key] = false; };
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onMove);
  window.addEventListener('keydown', kd);
  window.addEventListener('keyup', ku);

  let raf = 0, last = performance.now();
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    elapsed += dt;

    if (!over) {
      if (keys.ArrowLeft || keys.a) tx = Math.max(18, tx - 300 * dt);
      if (keys.ArrowRight || keys.d) tx = Math.min(w - 18, tx + 300 * dt);
      if (keys.ArrowUp || keys.w) ty = Math.max(18, ty - 300 * dt);
      if (keys.ArrowDown || keys.s) ty = Math.min(h - 18, ty + 300 * dt);

      px += (tx - px) * (1 - Math.exp(-14 * dt));
      py += (ty - py) * (1 - Math.exp(-14 * dt));

      if (Math.hypot(px - orb.x, py - orb.y) < 26) {
        score += 20;
        soundFx.playStrandSnap('small', score);
        api.setScore(score, `Orbs: ${score / 20}`);
        orb = { x: 40 + Math.random() * (w - 80), y: 40 + Math.random() * (h - 80) };
      }

      for (const b of blades) {
        b.x += b.vx * dt * (1 + score * 0.002);
        b.y += b.vy * dt * (1 + score * 0.002);
        if (b.x < b.r || b.x > w - b.r) b.vx *= -1;
        if (b.y < b.r || b.y > h - b.r) b.vy *= -1;
        if (Math.hypot(px - b.x, py - b.y) < b.r + 12) {
          over = true;
          soundFx.playLockedNudge();
        }
      }
    }

    ctx.fillStyle = PAL.bg;
    ctx.fillRect(0, 0, w, h);

    // Zest orb
    ctx.fillStyle = '#FFE694';
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, 9 + Math.sin(elapsed * 6) * 2, 0, Math.PI * 2);
    ctx.fill();

    // Spinning juicer blades
    blades.forEach((b) => {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(elapsed * 6);
      ctx.strokeStyle = '#D6A47B';
      ctx.fillStyle = '#6A4430';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const rad = i % 2 === 0 ? b.r : b.r * 0.55;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    drawTangerine(ctx, px, py, 14);
    if (over) drawGameOverOverlay(ctx, w, h, 'Juiced!', `Score: ${score}`);
  };
  api.setScore(0, 'Collect glowing zest orbs');
  raf = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(raf);
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerdown', onMove);
    window.removeEventListener('keydown', kd);
    window.removeEventListener('keyup', ku);
  };
}

// =========================================================================
// 8. PEEL POP (FRUIT SLICER)
// =========================================================================
function createSliceGame(container, api) {
  const { canvas, ctx, w, h } = makeCanvas(container, 560, 380);
  let score = 0, lives = 3, over = false, spawn = 0.4;
  let fruits = [], splashes = [], trail = [];
  let slicing = false;

  const toLocal = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * w, y: ((e.clientY - r.top) / r.height) * h };
  };
  const onDown = (e) => { slicing = true; trail.push({ ...toLocal(e), t: 0.16 }); };
  const onUp = () => { slicing = false; };
  const onMove = (e) => {
    if (!slicing || over) return;
    const pt = toLocal(e);
    trail.push({ ...pt, t: 0.16 });
    for (let i = fruits.length - 1; i >= 0; i--) {
      const f = fruits[i];
      if (!f.cut && Math.hypot(pt.x - f.x, pt.y - f.y) < f.r + 12) {
        f.cut = true;
        if (f.bad) {
          lives = 0; over = true; soundFx.playLockedNudge();
        } else {
          score += 15;
          soundFx.playStrandSnap('sub', score);
          api.setScore(score, `Lives: ${lives}`);
          for (let k = 0; k < 8; k++) {
            splashes.push({ x: f.x, y: f.y, vx: (Math.random() - 0.5) * 220, vy: (Math.random() - 0.5) * 220, life: 0.45 });
          }
        }
        fruits.splice(i, 1);
      }
    }
  };
  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointermove', onMove);

  let raf = 0, last = performance.now();
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (!over) {
      spawn -= dt;
      if (spawn <= 0) {
        const bad = Math.random() < 0.18;
        fruits.push({
          x: 70 + Math.random() * (w - 140),
          y: h + 20,
          vx: (Math.random() - 0.5) * 140,
          vy: -(460 + Math.random() * 110),
          r: bad ? 17 : 22,
          bad,
          cut: false,
        });
        spawn = 0.68 + Math.random() * 0.42;
      }
      for (let i = fruits.length - 1; i >= 0; i--) {
        const f = fruits[i];
        f.vy += 650 * dt;
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        if (f.y > h + 45 && f.vy > 0) {
          if (!f.bad) {
            lives -= 1;
            api.setScore(score, `Lives: ${lives}`);
            if (lives <= 0) over = true;
          }
          fruits.splice(i, 1);
        }
      }
    }

    for (let i = trail.length - 1; i >= 0; i--) {
      trail[i].t -= dt;
      if (trail[i].t <= 0) trail.splice(i, 1);
    }
    for (let i = splashes.length - 1; i >= 0; i--) {
      const s = splashes[i];
      s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.life <= 0) splashes.splice(i, 1);
    }

    ctx.fillStyle = PAL.bg;
    ctx.fillRect(0, 0, w, h);

    fruits.forEach((f) => {
      if (f.bad) {
        ctx.fillStyle = '#2B1F1B';
        ctx.strokeStyle = '#9D7B65';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else {
        drawTangerine(ctx, f.x, f.y, f.r);
      }
    });

    splashes.forEach((s) => {
      ctx.fillStyle = `rgba(255, 178, 86, ${Math.max(0, s.life * 2)})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, 4.5, 0, Math.PI * 2); ctx.fill();
    });

    if (trail.length > 1) {
      ctx.strokeStyle = 'rgba(255, 244, 224, 0.85)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      trail.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();
    }

    if (over) drawGameOverOverlay(ctx, w, h, 'Slice Session Over', `Score: ${score}`);
  };
  api.setScore(0, 'Lives: 3');
  raf = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(raf);
    canvas.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
    canvas.removeEventListener('pointermove', onMove);
  };
}

// =========================================================================
// 9. CITRUS 2048
// =========================================================================
function createMerge2048Game(container, api) {
  let grid = Array.from({ length: 4 }, () => Array(4).fill(0));
  let score = 0;

  const TILE_STYLES = {
    0: ['#F4E4D0', '#685244'],
    2: ['#FDEBD4', '#4A2F1D'],
    4: ['#FBD9B3', '#4A2F1D'],
    8: ['#F7B97E', '#3A1E0E'],
    16: ['#F2984B', '#FFF8F0'],
    32: ['#E67A2E', '#FFF8F0'],
    64: ['#D35F1B', '#FFF8F0'],
    128: ['#C24D12', '#FFF8F0'],
    256: ['#B3420D', '#FFF8F0'],
    512: ['#9E370A', '#FFF8F0'],
    1024: ['#8B2C06', '#FFF8F0'],
    2048: ['#FFB834', '#2C180A'],
  };

  const board = document.createElement('div');
  board.className = 'dom-2048-grid';
  container.innerHTML = '';
  container.appendChild(board);

  const addTile = () => {
    const empty = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (!grid[r][c]) empty.push([r, c]);
    if (!empty.length) return;
    const [r, c] = empty[Math.floor(Math.random() * empty.length)];
    grid[r][c] = Math.random() < 0.85 ? 2 : 4;
  };

  const render = () => {
    board.innerHTML = '';
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const val = grid[r][c];
        const [bg, fg] = TILE_STYLES[val] || ['#7D2706', '#FFF8F0'];
        const tile = document.createElement('div');
        tile.className = 'dom-2048-tile';
        tile.style.background = bg;
        tile.style.color = fg;
        tile.textContent = val ? String(val) : '';
        board.appendChild(tile);
      }
    }
  };

  const slideRow = (row) => {
    const nz = row.filter((v) => v > 0);
    const out = [];
    let gained = 0;
    for (let i = 0; i < nz.length; i++) {
      if (nz[i] === nz[i + 1]) {
        const m = nz[i] * 2;
        out.push(m);
        gained += m;
        i++;
      } else out.push(nz[i]);
    }
    while (out.length < 4) out.push(0);
    return { out, gained };
  };

  const move = (dir) => {
    const prev = JSON.stringify(grid);
    let totalGain = 0;
    const rot = (g) => g[0].map((_, c) => g.map((row) => row[c]).reverse());
    let g = grid.map((r) => r.slice());
    const turns = { left: 0, down: 1, right: 2, up: 3 }[dir];
    for (let t = 0; t < turns; t++) g = rot(g);
    g = g.map((row) => {
      const { out, gained } = slideRow(row);
      totalGain += gained;
      return out;
    });
    for (let t = 0; t < (4 - turns) % 4; t++) g = rot(g);
    grid = g;

    if (JSON.stringify(grid) !== prev) {
      score += totalGain;
      addTile();
      if (totalGain > 0) soundFx.playStrandSnap('small', score);
      else soundFx.playPeelTick(0.3, 'small');
      api.setScore(score, `Best tile: ${Math.max(...grid.flat())}`);
      render();
    }
  };

  const onKey = (e) => {
    const map = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down' };
    if (map[e.key]) {
      e.preventDefault();
      move(map[e.key]);
    }
  };
  let swipe = null;
  const onDown = (e) => { swipe = { x: e.clientX, y: e.clientY }; };
  const onUp = (e) => {
    if (!swipe) return;
    const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
    if (Math.hypot(dx, dy) > 22) {
      move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    }
    swipe = null;
  };
  window.addEventListener('keydown', onKey);
  board.addEventListener('pointerdown', onDown);
  window.addEventListener('pointerup', onUp);

  addTile();
  addTile();
  api.setScore(0, 'Reach 2048!');
  render();

  return () => {
    window.removeEventListener('keydown', onKey);
    board.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
  };
}

// =========================================================================
// 10. ORCHARD INVADERS
// =========================================================================
function createInvadersGame(container, api) {
  const { canvas, ctx, w, h } = makeCanvas(container, 560, 380);
  let px = w / 2, score = 0, over = false, won = false;
  let shots = [], fireCd = 0, dir = 1;
  const bugs = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 8; c++) {
      bugs.push({ x: 80 + c * 56, y: 46 + r * 38, alive: true });
    }
  }
  const keys = { left: false, right: false };
  const onMove = (e) => {
    const r = canvas.getBoundingClientRect();
    px = Math.max(24, Math.min(w - 24, ((e.clientX - r.left) / r.width) * w));
  };
  const kd = (e) => { if (e.key === 'ArrowLeft' || e.key === 'a') keys.left = true; if (e.key === 'ArrowRight' || e.key === 'd') keys.right = true; };
  const ku = (e) => { if (e.key === 'ArrowLeft' || e.key === 'a') keys.left = false; if (e.key === 'ArrowRight' || e.key === 'd') keys.right = false; };
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onMove);
  window.addEventListener('keydown', kd);
  window.addEventListener('keyup', ku);

  let raf = 0, last = performance.now();
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (!over && !won) {
      if (keys.left) px = Math.max(24, px - 320 * dt);
      if (keys.right) px = Math.min(w - 24, px + 320 * dt);

      fireCd -= dt;
      if (fireCd <= 0) {
        shots.push({ x: px, y: h - 42 });
        fireCd = 0.28;
      }

      for (let i = shots.length - 1; i >= 0; i--) {
        shots[i].y -= 420 * dt;
        let hit = false;
        for (const b of bugs) {
          if (b.alive && Math.hypot(shots[i].x - b.x, shots[i].y - b.y) < 17) {
            b.alive = false;
            hit = true;
            score += 15;
            soundFx.playStrandSnap('small', score);
            api.setScore(score, `Wave left: ${bugs.filter((k) => k.alive).length}`);
            break;
          }
        }
        if (hit || shots[i].y < -10) shots.splice(i, 1);
      }

      const alive = bugs.filter((b) => b.alive);
      if (!alive.length) {
        won = true; score += 60; soundFx.playCompleteChime(); api.setScore(score, 'Orchard Saved!');
      } else {
        const edgeHit = alive.some((b) => (dir > 0 && b.x > w - 34) || (dir < 0 && b.x < 34));
        if (edgeHit) {
          dir *= -1;
          alive.forEach((b) => (b.y += 18));
        }
        const spd = 48 + (24 - alive.length) * 5;
        alive.forEach((b) => {
          b.x += dir * spd * dt;
          if (b.y > h - 54) { over = true; soundFx.playLockedNudge(); }
        });
      }
    }

    ctx.fillStyle = PAL.bg;
    ctx.fillRect(0, 0, w, h);

    bugs.forEach((b) => {
      if (!b.alive) return;
      ctx.fillStyle = '#D67C3B';
      ctx.beginPath(); ctx.roundRect(b.x - 14, b.y - 10, 28, 20, 7); ctx.fill();
      ctx.fillStyle = PAL.cream;
      ctx.beginPath(); ctx.arc(b.x - 5, b.y - 2, 2.5, 0, Math.PI * 2); ctx.arc(b.x + 5, b.y - 2, 2.5, 0, Math.PI * 2); ctx.fill();
    });

    shots.forEach((s) => {
      ctx.fillStyle = PAL.orangeBright;
      ctx.beginPath(); ctx.ellipse(s.x, s.y, 3.5, 8, 0, 0, Math.PI * 2); ctx.fill();
    });

    // Seed launcher
    ctx.fillStyle = PAL.cream;
    ctx.beginPath();
    ctx.moveTo(px, h - 42);
    ctx.lineTo(px + 20, h - 18);
    ctx.lineTo(px - 20, h - 18);
    ctx.closePath();
    ctx.fill();

    if (won) drawGameOverOverlay(ctx, w, h, 'Grove Protected!', `Score: ${score}`);
    else if (over) drawGameOverOverlay(ctx, w, h, 'Bugs Reached the Grove', `Score: ${score}`);
  };
  api.setScore(0, 'Wave left: 24');
  raf = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(raf);
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerdown', onMove);
    window.removeEventListener('keydown', kd);
    window.removeEventListener('keyup', ku);
  };
}

export function mountArcadeGame(id, container, api) {
  switch (id) {
    case 'catch': return createCatchGame(container, api);
    case 'snake': return createSnakeGame(container, api);
    case 'pong': return createPongGame(container, api);
    case 'breakout': return createBreakoutGame(container, api);
    case 'flappy': return createFlappyGame(container, api);
    case 'runner': return createRunnerGame(container, api);
    case 'dodge': return createDodgeGame(container, api);
    case 'slice': return createSliceGame(container, api);
    case 'merge2048': return createMerge2048Game(container, api);
    case 'invaders': return createInvadersGame(container, api);
    default: return () => {};
  }
}
