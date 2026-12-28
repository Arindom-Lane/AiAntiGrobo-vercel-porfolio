import './styles/main.css';
import { portfolioData } from './data/portfolio.js';
import { TextSpillCanvas } from './effects/TextSpillCanvas.js';
import { PageOvergrowth2D } from './effects/PageOvergrowth2D.js';
import { SciFiWiperAndLaser } from './effects/SciFiWiperAndLaser.js';

// =========================================================
// 1. RENDER ARINDOM PAUL'S PORTFOLIO CONTENT (PAGE 2)
// =========================================================
function renderPortfolio() {
  document.getElementById('cv-name').textContent = portfolioData.name;

  document.getElementById('cv-contact').innerHTML = `
    <span>${portfolioData.location}</span>
    <a href="mailto:${portfolioData.email}">${portfolioData.email}</a>
    <span>${portfolioData.phone}</span>
    <a href="${portfolioData.github}" target="_blank" rel="noreferrer">${portfolioData.githubLabel}</a>
    <a href="${portfolioData.linkedin}" target="_blank" rel="noreferrer">${portfolioData.linkedinLabel}</a>
  `;

  document.getElementById('projects-list').innerHTML = portfolioData.projects
    .map(
      (p) => `
      <article class="entry">
        <div class="entry-top">
          <h4 class="entry-title">${p.title}</h4>
          <span class="entry-meta">${p.meta}</span>
        </div>
        <p class="entry-stack">${p.stack}</p>
        <ul class="entry-points">
          ${p.points.map((pt) => `<li>${pt}</li>`).join('')}
        </ul>
      </article>
    `
    )
    .join('');

  document.getElementById('research-list').innerHTML = portfolioData.research
    .map(
      (r) => `
      <article class="entry">
        <div class="entry-top">
          <h4 class="entry-title">${r.title}</h4>
          <span class="entry-meta">${r.status}</span>
        </div>
        <p class="entry-stack">${r.stack}</p>
        <ul class="entry-points">
          ${r.points.map((pt) => `<li>${pt}</li>`).join('')}
        </ul>
      </article>
    `
    )
    .join('');

  document.getElementById('skills-list').innerHTML = portfolioData.skills
    .map(
      (s) => `
      <div class="skill-row">
        <h4>${s.group}</h4>
        <p>${s.items}</p>
      </div>
    `
    )
    .join('');

  document.getElementById('edu-list').innerHTML = portfolioData.education
    .map(
      (e) => `
      <div class="edu-item">
        <div class="edu-item-top">
          <span class="edu-school">${e.school}</span>
          <span class="edu-period">${e.period}</span>
        </div>
        <p class="edu-degree">${e.degree}</p>
      </div>
    `
    )
    .join('');

  document.getElementById('leadership-honors').innerHTML = `
    <div>
      <span class="lead-role">${portfolioData.leadership.role}</span>
      <span class="lead-period">${portfolioData.leadership.period}</span>
      <p class="lead-summary">${portfolioData.leadership.summary}</p>
    </div>
    <ul class="honors-list">
      ${portfolioData.honors.map((h) => `<li>${h}</li>`).join('')}
    </ul>
  `;
}

renderPortfolio();

// =========================================================
// 2. 2D ANIME ROBOT RIG, FULL-PAGE OVERGROWTH, SCI-FI WIPER & LASER BURN
// =========================================================
const robotStage = document.getElementById('robot-stage');
const robotRig = document.getElementById('robot-rig');
const robotHeadPivot = document.getElementById('robot-head-pivot');
const headClosedEl = document.getElementById('robot-head-closed');
const headOpenEl = document.getElementById('robot-head-open');
const spillCanvas = document.getElementById('text-spill-canvas');
const overgrowthCanvas = document.getElementById('overgrowth-canvas');
const wiperLaserCanvas = document.getElementById('wiper-laser-canvas');
const overgrowthNote = document.getElementById('overgrowth-note');
const overgrowthNoteText = document.getElementById('overgrowth-note-text');
const siteHeader = document.getElementById('site-header');
const scrollHint = document.getElementById('scroll-hint');

const textSpill = new TextSpillCanvas(spillCanvas, portfolioData.spillWords);
const pageOvergrowth = new PageOvergrowth2D(overgrowthCanvas);
const wiperAndLaser = new SciFiWiperAndLaser(wiperLaserCanvas);

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeInOutCubic(x) {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutBack(x) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

// Viewport & state
let vw = window.innerWidth;
let vh = window.innerHeight;
let baseRobotW = 500;
let baseRobotH = 667;

let scrollTarget = 0;
let scrollSmooth = 0;
let prevScrollSmooth = 0;

let pointerX = vw * 0.5;
let pointerY = vh * 0.5;
let prevPointerX = pointerX;
let prevPointerY = pointerY;
let idleSeconds = 0;

// Live robot transforms tracked for mouth spill & eye laser origin
let robotCenterX = vw * 0.75;
let robotCenterY = vh * 0.58;
let robotScale = 1.0;
let robotRotDeg = 0;

// Laser aiming & firing recoil state
let laserFlashTimer = 0;
let laserAimPitch = 0;

function updateLayoutMetrics() {
  vw = window.innerWidth;
  vh = window.innerHeight;
  // 3:4 aspect ratio (768x1024 2D anime illustration)
  baseRobotH = Math.min(vh * 0.90, 790);
  baseRobotW = baseRobotH * 0.75;
  if (vw < 900) {
    baseRobotW = Math.min(vw * 0.72, 390);
    baseRobotH = baseRobotW * (4 / 3);
  }
  robotRig.style.setProperty('--robot-base-w', `${Math.round(baseRobotW)}px`);
  pageOvergrowth.rebuildLayout();
}

let scrollRebuildTimer = null;
function readScrollTarget() {
  const span = Math.max(vh * 0.92, 500);
  scrollTarget = clamp(window.scrollY / span, 0, 1);
  siteHeader.classList.toggle('scrolled', window.scrollY > 30);
  scrollHint.style.opacity = window.scrollY > 50 ? '0' : '1';

  // Refresh element-attached leaf anchors after scrolling settles on Page 2
  if (scrollRebuildTimer) clearTimeout(scrollRebuildTimer);
  scrollRebuildTimer = setTimeout(() => {
    if (scrollTarget >= 0.75) {
      const prevWave = pageOvergrowth.waveProgress;
      pageOvergrowth.rebuildLayout();
      pageOvergrowth.waveProgress = prevWave;
    }
  }, 180);
}

window.addEventListener('resize', () => {
  updateLayoutMetrics();
  readScrollTarget();
});
window.addEventListener('scroll', readScrollTarget, { passive: true });

// --- Custom Sci-Fi Circular Wiper removes leaves inside a round circle ---
window.addEventListener(
  'pointermove',
  (e) => {
    const dx = e.clientX - prevPointerX;
    const dy = e.clientY - prevPointerY;
    const dist = Math.hypot(dx, dy);
    prevPointerX = e.clientX;
    prevPointerY = e.clientY;
    pointerX = e.clientX;
    pointerY = e.clientY;

    let wiped = 0;
    if (dist > 0.8) {
      idleSeconds = 0;
      wiped = pageOvergrowth.clearCircle(
        e.clientX,
        e.clientY,
        wiperAndLaser.wiperRadius,
        'wipe',
        clamp(dx / 16, -2.5, 2.5),
        clamp(dy / 16, -2.5, 2.5)
      );
    }

    wiperAndLaser.setPointer(e.clientX, e.clientY, wiped);
  },
  { passive: true }
);

window.addEventListener('pointerleave', () => wiperAndLaser.hide());

// --- Click Anywhere: Robot aims 2D head, shoots red laser & burns leaves in blast zone ---
function getRobotEyeWorldPos() {
  // Eye/visor sits at normalized (0.28, 0.23) of the 768x1024 2D robot rig
  const localX = (0.28 - 0.5) * baseRobotW * robotScale;
  const localY = (0.23 - 0.5) * baseRobotH * robotScale;
  const rad = (robotRotDeg * Math.PI) / 180;
  return {
    x: robotCenterX + localX * Math.cos(rad) - localY * Math.sin(rad),
    y: robotCenterY + localX * Math.sin(rad) + localY * Math.cos(rad),
  };
}

window.addEventListener('pointerdown', (e) => {
  // Let nav menu drawer clicks stay crisp without firing behind the open overlay
  if (menuDrawer.classList.contains('open')) return;

  const tx = e.clientX;
  const ty = e.clientY;
  const eye = getRobotEyeWorldPos();

  // Aim 2D head vertically toward the clicked target!
  const aimAngleRad = Math.atan2(ty - eye.y, eye.x - tx);
  laserAimPitch = clamp((-aimAngleRad * 180) / Math.PI * 0.35, -16, 16);
  laserFlashTimer = 0.36;

  // Fire blazing 2D red laser from robot eye to clicked spot + burn leaves in 145px circle!
  wiperAndLaser.fireLaser(eye.x, eye.y, tx, ty, 145);
  pageOvergrowth.clearCircle(tx, ty, 145, 'burn');
});

updateLayoutMetrics();
readScrollTarget();
scrollSmooth = scrollTarget;

let lastFrame = performance.now();
let elapsed = 0;

function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min((now - lastFrame) / 1000, 0.05);
  lastFrame = now;
  elapsed += dt;

  prevScrollSmooth = scrollSmooth;
  scrollSmooth = lerp(scrollSmooth, scrollTarget, 1 - Math.exp(-9.0 * dt));
  const scrollDelta = scrollSmooth - prevScrollSmooth;
  const scrollVel = Math.abs(scrollDelta) / Math.max(dt, 0.001);

  const p = scrollSmooth;
  const isMobile = vw < 900;

  // --- Robot 2D Trajectory: Page 1 Hero -> Circular Arc -> Page 2 Bottom-Right Small Robot ---
  const heroX = isMobile ? vw * 0.62 : vw * 0.755;
  const heroY = isMobile ? vh * 0.64 : vh * 0.56;
  const heroScale = 1.0;

  const smallW = isMobile ? 128 : 196;
  const cornerScale = smallW / baseRobotW;
  const cornerX = vw - smallW * 0.52 - (isMobile ? 6 : 16);
  const cornerY = vh - (smallW * (4 / 3)) * 0.46 - 10;

  let x = heroX;
  let y = heroY;
  let scale = heroScale;
  let rotDeg = 0;
  let screamAmount = 0; // 0 = closed 2D face, 1 = wide-open fanged 2D mouth!

  if (p < 0.76) {
    const arcU = clamp((p - 0.02) / 0.74, 0, 1);
    const sU = easeInOutCubic(arcU);

    if (arcU > 0) {
      const angle = lerp(Math.PI * 0.52, -Math.PI * 0.58, sU);
      const radX = vw * (isMobile ? 0.24 : 0.22);
      const radY = vh * 0.34;
      const cx = lerp(heroX, cornerX - radX * 0.15, sU);
      const cy = lerp(heroY + radY * 0.85, vh * 0.76, sU);

      const enter = clamp(arcU / 0.12, 0, 1);
      const dip = clamp((arcU - 0.78) / 0.22, 0, 1) * (vh * 0.36);

      x = lerp(heroX, cx + Math.cos(angle) * radX, enter);
      y = lerp(heroY, cy - Math.sin(angle) * radY, enter) + dip;
      scale = lerp(heroScale, cornerScale * 0.92, sU);
      rotDeg = Math.sin(sU * Math.PI) * -12;

      // Unhinge into the ferocious wide-open fanged 2D mouth during circular scroll descent!
      screamAmount = Math.sin(clamp(arcU / 0.92, 0, 1) * Math.PI);
    }
  } else {
    const popU = clamp((p - 0.76) / 0.24, 0, 1);
    const pop = easeOutBack(popU);

    x = cornerX;
    y = lerp(vh + baseRobotH * cornerScale * 0.65, cornerY, pop);
    scale = lerp(cornerScale * 0.65, cornerScale, clamp(pop, 0, 1.08));
    rotDeg = 0;
    screamAmount = 0;
  }

  robotCenterX = x;
  robotCenterY = y;
  robotScale = scale;
  robotRotDeg = rotDeg;

  // Position entire 2D robot stage
  const tx = x - baseRobotW * 0.5;
  const ty = y - baseRobotH * 0.5;
  robotStage.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)}) rotate(${rotDeg.toFixed(2)}deg)`;

  // --- 2D Head Up-and-Down Motion + Screaming Open Mouth Swap + Laser Aim ---
  if (laserFlashTimer > 0) {
    laserFlashTimer = Math.max(0, laserFlashTimer - dt);
  }
  const laserPulse = laserFlashTimer > 0 ? Math.min(1, laserFlashTimer / 0.12) : 0;

  // Continuous organic 2D up-and-down head nod + subtle vertical tracking toward mouse Y!
  const normCursorY = (pointerY / Math.max(1, vh) - 0.5) * 2; // -1 (top) to +1 (bottom)
  const bobWave = Math.sin(elapsed * 2.1); // smooth rhythmic 2D up/down head motion
  const headBobY = bobWave * 7.5 + normCursorY * 5.0; // vertical translate in px
  const basePitchDeg = bobWave * 4.8 - normCursorY * 6.5; // up/down tilt in degrees
  const screamTiltDeg = screamAmount * 7.5; // tilts head back slightly as fanged jaw opens wide
  const totalHeadPitch = lerp(basePitchDeg + screamTiltDeg, laserAimPitch, laserPulse);

  robotHeadPivot.style.transform = `translate3d(0, ${headBobY.toFixed(2)}px, 0) rotate(${totalHeadPitch.toFixed(2)}deg)`;

  // Clean crisp 2D cel-frame swap between closed mouth & ferocious wide-open fanged mouth!
  const isMouthOpen = screamAmount > 0.16 || laserPulse > 0.25;
  headOpenEl.style.opacity = isMouthOpen ? '1' : '0';
  headClosedEl.style.opacity = isMouthOpen ? '0' : '1';

  // Emit red & black text directly from the wide-open fanged 2D mouth while scrolling!
  if (p > 0.03 && p < 0.76 && scrollVel > 0.014 && screamAmount > 0.16) {
    const rad = (rotDeg * Math.PI) / 180;
    const localMx = -0.28 * baseRobotW * scale;
    const localMy = -0.10 * baseRobotH * scale;
    const mouthX = x + localMx * Math.cos(rad) - localMy * Math.sin(rad);
    const mouthY = y + localMx * Math.sin(rad) + localMy * Math.cos(rad);
    textSpill.emit(mouthX, mouthY, clamp(scrollVel * 2.0, 0.35, 2.3), scrollDelta >= 0 ? 1 : -1);
  }

  // --- Full-Page Real-Textured Overgrowth starting from bottom-right ---
  // Activates on Page 2 (slowly taking over the entire page from bottom-right outward!)
  const isPageTwo = p >= 0.76;
  if (isPageTwo) {
    idleSeconds += dt;
  } else {
    idleSeconds = 0;
  }

  // Starts growing shortly after landing on Page 2 (and keeps creeping across the page!)
  const shouldGrow = isPageTwo && idleSeconds > 0.9;
  pageOvergrowth.updateAndRender(elapsed, dt, shouldGrow);

  // Subtle compact status hint when overgrowth is spreading
  const cov = pageOvergrowth.getCoveragePercent();
  const showNote = isPageTwo && cov >= 4;
  overgrowthNote.classList.toggle('visible', showNote);
  if (showNote) {
    overgrowthNoteText.textContent = `${cov}% OVERGROWN · WIPE / CLICK LASER`;
  }

  // Render big custom Sci-Fi Wiper cursor + active robot red laser beams!
  wiperAndLaser.render(dt);
}

requestAnimationFrame(tick);

// =========================================================
// 3. MINIMAL OVERLAY MENU TOGGLE
// =========================================================
const menuBtn = document.getElementById('menu-btn');
const menuDrawer = document.getElementById('menu-drawer');

function setMenuOpen(open) {
  menuBtn.setAttribute('aria-expanded', String(open));
  menuDrawer.classList.toggle('open', open);
  menuDrawer.setAttribute('aria-hidden', String(!open));
  document.body.style.overflow = open ? 'hidden' : '';
}

menuBtn.addEventListener('click', () => {
  setMenuOpen(menuBtn.getAttribute('aria-expanded') !== 'true');
});

menuDrawer.querySelectorAll('a').forEach((a) => {
  a.addEventListener('click', () => setMenuOpen(false));
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') setMenuOpen(false);
});
