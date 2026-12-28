import './styles/main.css';
import { portfolioData } from './data/portfolio.js';
import { TextSpillCanvas } from './effects/TextSpillCanvas.js';
import { Overgrowth2D } from './effects/Overgrowth2D.js';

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
// 2. LIGHTWEIGHT 2D ROBOT CHOREOGRAPHY
//    - Page 1: Exact robot image as-is
//    - Scroll: 2D mouth opens, spills red & black text along circular arc to bottom-right
//    - Page 2: Pops up at bottom-right as small 2D robot, grows 2D trees & green leaves when idle
//    - Mouse move: Clears overgrowth and scatters 2D leaves
// =========================================================
const robotStage = document.getElementById('robot-stage');
const robotRig = document.getElementById('robot-rig');
const robotJaw = document.getElementById('robot-jaw');
const spillCanvas = document.getElementById('text-spill-canvas');
const overgrowthCanvas = document.getElementById('overgrowth-canvas');
const overgrowthNote = document.getElementById('overgrowth-note');
const overgrowthNoteText = document.getElementById('overgrowth-note-text');
const siteHeader = document.getElementById('site-header');
const scrollHint = document.getElementById('scroll-hint');

const textSpill = new TextSpillCanvas(spillCanvas, portfolioData.spillWords);
const overgrowth2D = new Overgrowth2D(overgrowthCanvas);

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

// State
let vw = window.innerWidth;
let vh = window.innerHeight;
let baseRobotW = 480;
let baseRobotH = 720;

let scrollTarget = 0;
let scrollSmooth = 0;
let prevScrollSmooth = 0;

let idleSeconds = 0;
let overgrowth = 0;
let clearingEnergy = 0;
let clearWindX = 0;
let clearWindY = 0;
let prevMouseX = vw * 0.5;
let prevMouseY = vh * 0.5;
let robotCenterX = vw * 0.72;
let robotCenterY = vh * 0.56;

function updateLayoutMetrics() {
  vw = window.innerWidth;
  vh = window.innerHeight;
  // Size robot cleanly to fit viewport height on Page 1 without distortion
  baseRobotH = Math.min(vh * 0.88, 780);
  baseRobotW = baseRobotH * (2 / 3);
  if (vw < 900) {
    baseRobotW = Math.min(vw * 0.68, 360);
    baseRobotH = baseRobotW * 1.5;
  }
  robotRig.style.setProperty('--robot-base-w', `${Math.round(baseRobotW)}px`);
}

function readScrollTarget() {
  const span = Math.max(vh * 0.92, 500);
  scrollTarget = clamp(window.scrollY / span, 0, 1);
  siteHeader.classList.toggle('scrolled', window.scrollY > 30);
  scrollHint.style.opacity = window.scrollY > 50 ? '0' : '1';
}

window.addEventListener('resize', () => {
  updateLayoutMetrics();
  readScrollTarget();
});
window.addEventListener('scroll', readScrollTarget, { passive: true });

window.addEventListener(
  'pointermove',
  (e) => {
    const dx = e.clientX - prevMouseX;
    const dy = e.clientY - prevMouseY;
    const dist = Math.hypot(dx, dy);
    prevMouseX = e.clientX;
    prevMouseY = e.clientY;

    if (dist > 1.2) {
      idleSeconds = 0;
      const nearRobot = Math.hypot(e.clientX - robotCenterX, e.clientY - robotCenterY) < 260;
      const boost = nearRobot ? 2.5 : 1.15;
      clearingEnergy = Math.min(0.26, clearingEnergy + Math.min(0.14, (dist / 360) * boost));
      clearWindX = clamp(dx / 18, -2, 2);
      clearWindY = clamp(dy / 18, -2, 2);
    }
  },
  { passive: true }
);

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

  // --- Positions (robot center coordinates in viewport pixels) ---
  const heroX = isMobile ? vw * 0.62 : vw * 0.755;
  const heroY = isMobile ? vh * 0.64 : vh * 0.56;
  const heroScale = 1.0;

  const smallW = isMobile ? 112 : 168;
  const cornerScale = smallW / baseRobotW;
  const cornerX = vw - smallW * 0.58 - (isMobile ? 12 : 26);
  const cornerY = vh - (smallW * 1.5) * 0.46 - 16;

  let x = heroX;
  let y = heroY;
  let scale = heroScale;
  let rotDeg = 0;
  let mouthOpen = 0; // 0 = closed (exact original photo), 1 = wide open (-22deg)

  if (p < 0.76) {
    const arcU = clamp((p - 0.02) / 0.74, 0, 1);
    const sU = easeInOutCubic(arcU);

    if (arcU > 0) {
      // Sweeping 2D circular arc curving outward & down toward bottom-right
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
      rotDeg = Math.sin(sU * Math.PI) * -14;

      // Mouth smoothly opens wide during descent, then closes before popping up
      mouthOpen = Math.sin(clamp(arcU / 0.92, 0, 1) * Math.PI);
    }
  } else {
    // Pop up cleanly at the bottom-right as a small 2D robot!
    const popU = clamp((p - 0.76) / 0.24, 0, 1);
    const pop = easeOutBack(popU);

    x = cornerX;
    y = lerp(vh + baseRobotH * cornerScale * 0.65, cornerY, pop);
    scale = lerp(cornerScale * 0.65, cornerScale, clamp(pop, 0, 1.08));
    rotDeg = 0;
    mouthOpen = 0;
  }

  robotCenterX = x;
  robotCenterY = y;

  // Apply GPU-composited 2D transforms
  const tx = x - baseRobotW * 0.5;
  const ty = y - baseRobotH * 0.5;
  robotStage.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)}) rotate(${rotDeg.toFixed(2)}deg)`;

  // 2D Jaw rotation: negative angle drops lower lip & chin cleanly downward!
  const jawAngle = -(mouthOpen * 22);
  robotJaw.style.transform = `rotate(${jawAngle.toFixed(2)}deg)`;

  // Emit red & black text directly from the robot's open mouth while scrolling down the circle!
  if (p > 0.03 && p < 0.76 && scrollVel > 0.014 && mouthOpen > 0.14) {
    // Mouth coordinates relative to robot center: (-0.255 * W, -0.045 * H)
    const rad = (rotDeg * Math.PI) / 180;
    const localMx = -0.255 * baseRobotW * scale;
    const localMy = -0.045 * baseRobotH * scale;
    const mouthX = x + localMx * Math.cos(rad) - localMy * Math.sin(rad);
    const mouthY = y + localMx * Math.sin(rad) + localMy * Math.cos(rad);

    textSpill.emit(mouthX, mouthY, clamp(scrollVel * 1.9, 0.3, 2.2), scrollDelta >= 0 ? 1 : -1);
  }

  // --- Idle 2D Overgrowth (active when small robot is popped up at bottom-right) ---
  const isSmallCompanion = p >= 0.76;
  if (isSmallCompanion) {
    idleSeconds += dt;

    if (clearingEnergy > 0.001) {
      const strip = Math.min(overgrowth, clearingEnergy * 1.9);
      overgrowth = Math.max(0, overgrowth - strip);
      if (strip > 0.004) {
        overgrowth2D.spawnShed(Math.min(6, Math.ceil(strip * 60)), clearWindX, clearWindY);
      }
      clearingEnergy *= Math.exp(-10 * dt);
    } else if (idleSeconds > 1.4) {
      overgrowth = Math.min(1, overgrowth + 0.11 * dt);
    }
  } else {
    // Keep Page 1 hero robot clean & exact as-is!
    idleSeconds = 0;
    overgrowth = Math.max(0, overgrowth - dt * 2.2);
  }

  overgrowth2D.render(elapsed, dt, overgrowth);

  // Subtle status hint ONLY when the small bottom-right robot actually starts growing leaves
  const showNote = isSmallCompanion && overgrowth > 0.06;
  overgrowthNote.classList.toggle('visible', showNote);
  if (showNote) {
    overgrowthNoteText.textContent = `${Math.round(overgrowth * 100)}% · MOVE MOUSE`;
  }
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
