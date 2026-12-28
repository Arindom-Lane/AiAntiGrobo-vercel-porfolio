import './styles/main.css';
import { portfolioData } from './data/portfolio.js';
import { SceneManager } from './three/SceneManager.js';
import { TextSpillCanvas } from './effects/TextSpillCanvas.js';

// =========================================================
// 1. HYDRATE PORTFOLIO CONTENT FROM CENTRAL DATA CONFIG
// =========================================================
function renderPortfolioContent() {
  document.getElementById('brand-name').textContent = portfolioData.brand;
  document.getElementById('brand-tag').textContent = portfolioData.brandTag;
  document.getElementById('hero-eyebrow').textContent = portfolioData.heroEyebrow;
  document.getElementById('hero-subtitle').textContent = portfolioData.heroSubtitle;

  const titleEl = document.getElementById('hero-title');
  titleEl.innerHTML = portfolioData.heroTitle.map((line) => `<span>${line}</span>`).join('');

  const emailEl = document.getElementById('contact-email');
  emailEl.textContent = portfolioData.email;
  emailEl.href = `mailto:${portfolioData.email}`;

  const menuEmailEl = document.getElementById('menu-email');
  menuEmailEl.textContent = portfolioData.email;
  menuEmailEl.href = `mailto:${portfolioData.email}`;
  document.getElementById('menu-location').textContent = portfolioData.location;

  // Render Projects
  const projectsGrid = document.getElementById('projects-grid');
  projectsGrid.innerHTML = portfolioData.projects
    .map(
      (project) => `
      <article class="project-card" data-project-id="${project.id}" tabindex="0" role="button">
        <div>
          <div class="project-top">
            <span class="project-id">${project.id}</span>
            <span>${project.year}</span>
          </div>
          <h3 class="project-title">${project.title}</h3>
          <p class="project-category">${project.category}</p>
          <p class="project-summary">${project.summary}</p>
        </div>
        <div class="project-footer">
          <span>${project.metrics}</span>
          <span class="project-open-cta">INSPECT →</span>
        </div>
      </article>
    `
    )
    .join('');

  // Render Capabilities
  const capList = document.getElementById('capabilities-list');
  capList.innerHTML = portfolioData.capabilities
    .map(
      (cap) => `
      <div class="capability-item">
        <span class="capability-index">${cap.index}</span>
        <div>
          <h3>${cap.title}</h3>
          <p>${cap.desc}</p>
        </div>
      </div>
    `
    )
    .join('');

  // Render Socials
  const socialLinks = document.getElementById('social-links');
  socialLinks.innerHTML = portfolioData.socials
    .map((s) => `<a href="${s.href}" target="_blank" rel="noreferrer">${s.label}</a>`)
    .join('');
}

renderPortfolioContent();

// =========================================================
// 2. INITIALIZE RED/BLACK TEXT SPILL & THREE.JS SCENE
// =========================================================
const spillCanvas = document.getElementById('text-spill-canvas');
const webglCanvas = document.getElementById('webgl-canvas');

const textSpill = new TextSpillCanvas(spillCanvas, portfolioData.spillWords);

// UI telemetry elements
const siteHeader = document.getElementById('site-header');
const scrollCue = document.getElementById('scroll-cue');
const bioPill = document.getElementById('bio-pill');
const bioPillText = document.getElementById('bio-pill-text');
const ambientEmerald = document.getElementById('ambient-emerald');
const companionHud = document.getElementById('companion-hud');
const companionStatus = document.getElementById('companion-status');
const companionHint = document.getElementById('companion-hint');
const statOvergrowth = document.getElementById('stat-overgrowth');
const statLeaves = document.getElementById('stat-leaves');
const statIdle = document.getElementById('stat-idle');
const statFps = document.getElementById('stat-fps');

const sceneManager = new SceneManager(webglCanvas, {
  onSpillEmit(x, y, intensity, direction, scrollProgress) {
    textSpill.emit(x, y, intensity, direction, scrollProgress);
  },
  onTelemetry(data) {
    const pct = Math.round(data.overgrowth * 100);
    const pctStr = String(pct).padStart(2, '0');

    // Header bio pill
    bioPillText.textContent = `BIO ${pctStr}%`;
    bioPill.classList.toggle('growing', pct >= 3);

    // Ambient emerald atmospheric glow scales with living foliage
    ambientEmerald.style.opacity = String(0.12 + data.overgrowth * 0.65);

    // Bottom-right miniature companion status badge
    companionHud.classList.toggle('visible', data.isCompanionMode);
    companionHud.classList.toggle('overgrown', pct >= 5);

    if (pct >= 5) {
      companionStatus.textContent = `OVERGROWN ${pctStr}%`;
      companionHint.textContent = 'MOVE MOUSE TO REMOVE OVERGROWTH';
    } else {
      companionStatus.textContent = 'UNIT 01 · STANDBY';
      companionHint.textContent = 'PAUSE CURSOR TO GROW · MOVE TO CLEAR';
    }

    // Lab live telemetry numbers
    statOvergrowth.textContent = `${pct}%`;
    statLeaves.textContent = `${data.activeLeaves} / ${data.totalLeaves}`;
    statIdle.textContent = `${data.idleSeconds.toFixed(1)}s`;
    statFps.textContent = `${data.fps} FPS`;
  },
});

// =========================================================
// 3. HEADER SCROLL STATE & FULL-SCREEN MINIMALIST MENU
// =========================================================
function updateHeaderOnScroll() {
  const y = window.scrollY;
  siteHeader.classList.toggle('scrolled', y > 36);
  scrollCue.style.opacity = y > 80 ? '0' : '1';
}
window.addEventListener('scroll', updateHeaderOnScroll, { passive: true });
updateHeaderOnScroll();

const menuToggle = document.getElementById('menu-toggle');
const fullscreenMenu = document.getElementById('fullscreen-menu');

function setMenuOpen(isOpen) {
  menuToggle.setAttribute('aria-expanded', String(isOpen));
  fullscreenMenu.classList.toggle('open', isOpen);
  fullscreenMenu.setAttribute('aria-hidden', String(!isOpen));
  document.body.style.overflow = isOpen ? 'hidden' : '';
}

menuToggle.addEventListener('click', () => {
  const currentlyOpen = menuToggle.getAttribute('aria-expanded') === 'true';
  setMenuOpen(!currentlyOpen);
});

fullscreenMenu.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => setMenuOpen(false));
});

// =========================================================
// 4. INTERACTIVE PROJECT MODAL & LAB CONTROLS
// =========================================================
const projectModal = document.getElementById('project-modal');
const modalBackdrop = document.getElementById('modal-backdrop');
const modalClose = document.getElementById('modal-close');

function openProjectModal(projectId) {
  const project = portfolioData.projects.find((p) => p.id === projectId);
  if (!project) return;

  document.getElementById('modal-id').textContent = `${project.id} // ${project.year}`;
  document.getElementById('modal-title').textContent = project.title;
  document.getElementById('modal-category').textContent = project.category;
  document.getElementById('modal-details').textContent = project.details;
  document.getElementById('modal-metrics').textContent = project.metrics;
  document.getElementById('modal-stack').innerHTML = project.stack
    .map((item) => `<span class="stack-tag">${item}</span>`)
    .join('');

  projectModal.classList.add('open');
  projectModal.setAttribute('aria-hidden', 'false');
}

function closeProjectModal() {
  projectModal.classList.remove('open');
  projectModal.setAttribute('aria-hidden', 'true');
}

document.getElementById('projects-grid').addEventListener('click', (e) => {
  const card = e.target.closest('.project-card');
  if (card) openProjectModal(card.dataset.projectId);
});

document.getElementById('projects-grid').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    const card = e.target.closest('.project-card');
    if (card) {
      e.preventDefault();
      openProjectModal(card.dataset.projectId);
    }
  }
});

modalBackdrop.addEventListener('click', closeProjectModal);
modalClose.addEventListener('click', closeProjectModal);

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeProjectModal();
    setMenuOpen(false);
  }
});

// Lab interactive test buttons
document.getElementById('btn-grow-demo').addEventListener('click', () => {
  sceneManager.triggerOvergrowthDemo(1.0);
});

document.getElementById('btn-clear-demo').addEventListener('click', () => {
  sceneManager.clearOvergrowthNow();
});

document.getElementById('btn-spill-demo').addEventListener('click', () => {
  textSpill.burstAt(sceneManager.robotScreenPos.x, sceneManager.robotScreenPos.y);
});
