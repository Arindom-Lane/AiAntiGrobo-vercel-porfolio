import './styles/main.css';
import { portfolioData } from './data/portfolio.js';
import { TangerineGame2D } from './game/TangerineGame2D.js';
import { RobotMouthPopup } from './components/RobotMouthPopup.js';
import { TangerinaWaterfall } from './effects/TangerinaWaterfall.js';
import { OrangeArcadeController } from './games/GameModalHost.js';
import { soundFx } from './game/soundEffects.js';

// =========================================================================
// 1. STATE & DOM REFERENCES
// =========================================================================
let totalScore = 0;
let peeledTangerinas = 0;
let isPortfolioUnlocked = false;
let statusTimeout = null;
let autoUnlockTimer = null;

const siteNav = document.getElementById('site-nav');
const mobileNavBtn = document.getElementById('mobile-nav-btn');
const mobileDrawer = document.getElementById('mobile-drawer');
const mobileDrawerLinks = document.getElementById('mobile-drawer-links');
const navStatusBar = document.getElementById('nav-status-bar');
const scoreReadout = document.getElementById('score-readout');
const scoreValueEl = document.getElementById('score-value');
const tangerinaCountEl = document.getElementById('tangerina-count');
const footerScoreEl = document.getElementById('footer-score');
const soundToggleBtn = document.getElementById('sound-toggle');

const tangerinaCanvas = document.getElementById('tangerina-canvas');
const deskProgressFill = document.getElementById('desk-progress-fill');
const scoreBurstEl = document.getElementById('score-burst');
const portfolioBody = document.getElementById('portfolio-body');

// =========================================================================
// 2. PRE-UNLOCK SCROLL GUARD + 7-SECOND AUTOMATIC FALLBACK UNLOCK
//    - Unlocks INSTANTLY the moment the user even touches the tangerina!
//    - Also unlocks AUTOMATICALLY after 7 seconds if the user stays idle.
// =========================================================================
window.addEventListener(
  'wheel',
  (e) => {
    if (!isPortfolioUnlocked && e.deltaY > 8) {
      e.preventDefault();
      window.scrollTo(0, 0);
    }
  },
  { passive: false }
);

window.addEventListener('scroll', () => {
  if (!isPortfolioUnlocked && window.scrollY > 0) {
    window.scrollTo(0, 0);
  }
});

autoUnlockTimer = setTimeout(() => {
  unlockPortfolioSections('auto');
}, 7000);

// =========================================================================
// 3. RENDER MERGED PORTFOLIO CONTENT
// =========================================================================
function externalArrowSvg() {
  return `<svg viewBox="0 0 14 14" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3.5 10.5 10.5 3.5M5 3.5h5.5V9"/></svg>`;
}

function renderPortfolioContent() {
  document.getElementById('about-roles').textContent = portfolioData.roles.join(' · ');
  document.getElementById('about-bio').innerHTML = portfolioData.welcomeBio;

  document.getElementById('about-links').innerHTML = `
    <a class="inline-link" href="mailto:${portfolioData.email}">${portfolioData.email}</a>
    <a class="inline-link" href="${portfolioData.githubPrimary.url}" target="_blank" rel="noreferrer">${portfolioData.githubPrimary.label}</a>
    <a class="inline-link" href="${portfolioData.linkedin.url}" target="_blank" rel="noreferrer">LinkedIn</a>
    <a class="inline-link" href="${portfolioData.deviantart.url}" target="_blank" rel="noreferrer">DeviantArt</a>
  `;

  document.getElementById('skills-list').innerHTML = portfolioData.skills
    .map(
      (s) => `
      <div class="index-row skill-row">
        <h3 class="skill-group">${s.group}</h3>
        <p class="skill-items">${s.items.join(' · ')}</p>
      </div>
    `
    )
    .join('');

  document.getElementById('education-list').innerHTML = portfolioData.education
    .map(
      (edu, idx) => `
      <article class="index-row edu-row">
        <div>
          <h3 class="edu-school">${edu.school}</h3>
          <p class="edu-degree"><strong>${edu.degree}</strong> — ${edu.place}</p>
        </div>
        <div class="edu-meta-col">
          <span>${edu.period}</span>
          <span class="edu-metric">${edu.metric}</span>
        </div>
        ${
          edu.url || edu.image
            ? `<div class="edu-extras">
                ${
                  edu.url
                    ? `<a class="inline-link" href="${edu.url}" target="_blank" rel="noreferrer">${edu.urlLabel} ${externalArrowSvg()}</a>`
                    : ''
                }
                ${
                  edu.image
                    ? `<button type="button" class="text-action-btn edu-thumb-toggle" data-edu-idx="${idx}" aria-expanded="false">View campus photo</button>`
                    : ''
                }
              </div>`
            : ''
        }
        ${
          edu.image
            ? `<div class="edu-photo-drawer" id="edu-photo-${idx}" hidden>
                <img src="${edu.image}" alt="${edu.imageAlt}" class="editorial-img" loading="lazy" />
              </div>`
            : ''
        }
      </article>
    `
    )
    .join('');

  document.querySelectorAll('.edu-thumb-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = btn.getAttribute('data-edu-idx');
      const drawer = document.getElementById(`edu-photo-${idx}`);
      const isOpen = !drawer.hidden;
      drawer.hidden = isOpen;
      btn.setAttribute('aria-expanded', String(!isOpen));
      btn.textContent = isOpen ? 'View campus photo' : 'Hide campus photo';
    });
  });

  document.getElementById('leadership-block').innerHTML = `
    <div class="lead-header">
      <span class="lead-role">${portfolioData.leadership.role}</span>
      <span class="lead-period">${portfolioData.leadership.period}</span>
    </div>
    <p class="lead-summary">${portfolioData.leadership.summary}</p>
  `;

  document.getElementById('honors-list').innerHTML = portfolioData.honors
    .map((h) => `<li>${h}</li>`)
    .join('');

  document.getElementById('projects-list').innerHTML = portfolioData.projects
    .map((p) => {
      const linksHtml = p.links.length
        ? `<div class="project-links">
            ${p.links
              .map(
                (l) =>
                  `<a class="inline-link" href="${l.url}" target="_blank" rel="noreferrer">${l.label} ${externalArrowSvg()}</a>`
              )
              .join('')}
          </div>`
        : '';

      const galleryHtml = p.gallery.length
        ? `<div class="project-gallery" data-project-gallery="${p.id}">
            <div class="gallery-stage">
              <img
                src="${p.gallery[0].src}"
                alt="${p.title} — ${p.gallery[0].caption}"
                class="gallery-img"
                data-gallery-img="${p.id}"
                loading="lazy"
              />
            </div>
            <div class="gallery-controls">
              <p class="gallery-caption" data-gallery-caption="${p.id}">${p.gallery[0].caption}</p>
              ${
                p.gallery.length > 1
                  ? `<div class="gallery-nav" role="tablist" aria-label="${p.title} screenshots">
                      ${p.gallery
                        .map(
                          (g, gi) =>
                            `<button type="button" class="gallery-step-btn ${gi === 0 ? 'is-active' : ''}" data-gallery-id="${p.id}" data-slide-idx="${gi}" aria-selected="${gi === 0 ? 'true' : 'false'}">${gi + 1} / ${p.gallery.length}</button>`
                        )
                        .join('')}
                    </div>`
                  : ''
              }
            </div>
          </div>`
        : '';

      return `
        <article class="index-row project-row">
          <div>
            <h3 class="project-title">${p.title}</h3>
            <div class="project-meta-line">
              <span>${p.category}</span>
              <span>·</span>
              <span>${p.meta}</span>
            </div>
            <p class="project-stack">${p.stack.join(' · ')}</p>
            ${linksHtml}
          </div>
          <div>
            <p class="project-summary">${p.summary}</p>
            <ul class="project-points">
              ${p.points.map((pt) => `<li>${pt}</li>`).join('')}
            </ul>
            ${galleryHtml}
          </div>
        </article>
      `;
    })
    .join('');

  document.querySelectorAll('.gallery-step-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pid = btn.getAttribute('data-gallery-id');
      const idx = Number(btn.getAttribute('data-slide-idx'));
      const proj = portfolioData.projects.find((item) => item.id === pid);
      if (!proj || !proj.gallery[idx]) return;

      const img = document.querySelector(`[data-gallery-img="${pid}"]`);
      const cap = document.querySelector(`[data-gallery-caption="${pid}"]`);
      img.src = proj.gallery[idx].src;
      img.alt = `${proj.title} — ${proj.gallery[idx].caption}`;
      cap.textContent = proj.gallery[idx].caption;

      document.querySelectorAll(`.gallery-step-btn[data-gallery-id="${pid}"]`).forEach((b, bi) => {
        b.classList.toggle('is-active', bi === idx);
        b.setAttribute('aria-selected', String(bi === idx));
      });
    });
  });

  document.getElementById('research-list').innerHTML = portfolioData.research
    .map(
      (r) => `
      <article class="research-entry">
        <h3 class="research-title">${r.title}</h3>
        <p class="research-status">${r.status}</p>
        <p class="research-stack">${r.stack}</p>
        <div class="research-metrics">
          ${r.metrics
            .map(
              (m) => `
            <div>
              <span class="metric-val">${m.value}</span>
              <span class="metric-lbl">${m.label}</span>
            </div>
          `
            )
            .join('')}
        </div>
        <ul class="project-points">
          ${r.points.map((pt) => `<li>${pt}</li>`).join('')}
        </ul>
        ${
          r.link
            ? `<p style="margin: 1rem 0 0;"><a class="inline-link" href="${r.link.url}" target="_blank" rel="noreferrer"><strong>${r.link.label}</strong> ${externalArrowSvg()}</a></p>`
            : ''
        }
      </article>
    `
    )
    .join('');

  document.getElementById('websites-list').innerHTML = portfolioData.websites
    .map(
      (w) => `
      <a class="index-row website-row" href="${w.url}" target="_blank" rel="noreferrer">
        <div>
          <span class="website-name">${w.name}</span>
          <span class="website-kind">${w.kind}</span>
        </div>
        <p class="website-desc">${w.description}</p>
        <span class="website-url">${w.displayUrl} ${externalArrowSvg()}</span>
      </a>
    `
    )
    .join('');

  document.getElementById('contact-details').innerHTML = `
    <div class="index-row contact-row">
      <span class="contact-key">Email</span>
      <span class="contact-val"><a class="inline-link" href="mailto:${portfolioData.email}">${portfolioData.email}</a></span>
    </div>
    <div class="index-row contact-row">
      <span class="contact-key">Mobile</span>
      <span class="contact-val"><a class="inline-link" href="tel:${portfolioData.phone.replace(/\s+/g, '')}">${portfolioData.phone}</a></span>
    </div>
    <div class="index-row contact-row">
      <span class="contact-key">Location</span>
      <span class="contact-val">${portfolioData.location}</span>
    </div>
    <div class="index-row contact-row">
      <span class="contact-key">GitHub</span>
      <span class="contact-val">
        <a class="inline-link" href="${portfolioData.githubPrimary.url}" target="_blank" rel="noreferrer">${portfolioData.githubPrimary.label}</a>
        ·
        <a class="inline-link" href="${portfolioData.githubArchive.url}" target="_blank" rel="noreferrer">${portfolioData.githubArchive.label}</a>
      </span>
    </div>
    <div class="index-row contact-row">
      <span class="contact-key">Socials</span>
      <span class="contact-val">
        <a class="inline-link" href="${portfolioData.linkedin.url}" target="_blank" rel="noreferrer">LinkedIn</a>
        ·
        <a class="inline-link" href="${portfolioData.deviantart.url}" target="_blank" rel="noreferrer">DeviantArt</a>
        ·
        <a class="inline-link" href="${portfolioData.youtube.url}" target="_blank" rel="noreferrer">YouTube</a>
      </span>
    </div>
  `;

  const gformBtn = document.getElementById('toggle-gform-btn');
  const gformWrap = document.getElementById('gform-wrap');
  const gformIframe = document.getElementById('gform-iframe');
  gformBtn.addEventListener('click', () => {
    const opening = gformWrap.hidden;
    if (opening && !gformIframe.src) {
      gformIframe.src = portfolioData.googleFormEmbed;
    }
    gformWrap.hidden = !opening;
    gformBtn.setAttribute('aria-expanded', String(opening));
    gformBtn.textContent = opening ? 'Close embedded form' : 'Open embedded Google Form';
  });
}

renderPortfolioContent();

// =========================================================================
// 4. NAVIGATION UNLOCK & MOBILE DRAWER
// =========================================================================
function showNavStatus(msg, durationMs = 3200) {
  navStatusBar.textContent = msg;
  navStatusBar.classList.add('is-visible');
  clearTimeout(statusTimeout);
  statusTimeout = setTimeout(() => {
    navStatusBar.classList.remove('is-visible');
  }, durationMs);
}

function syncMobileDrawerLinks() {
  mobileDrawerLinks.innerHTML = siteNav.innerHTML;
  mobileDrawerLinks.querySelectorAll('.nav-link').forEach((link) => {
    link.addEventListener('click', (e) => {
      if (link.classList.contains('nav-locked')) {
        e.preventDefault();
        setMobileDrawer(false);
        return;
      }
      setMobileDrawer(false);
    });
  });
}

function setMobileDrawer(open) {
  mobileNavBtn.setAttribute('aria-expanded', String(open));
  mobileDrawer.hidden = !open;
  mobileDrawer.setAttribute('aria-hidden', String(!open));
  if (isPortfolioUnlocked) {
    document.body.style.overflow = open ? 'hidden' : '';
  }
}

mobileNavBtn.addEventListener('click', () => {
  const next = mobileNavBtn.getAttribute('aria-expanded') !== 'true';
  syncMobileDrawerLinks();
  setMobileDrawer(next);
});

siteNav.querySelectorAll('.nav-link').forEach((link) => {
  link.addEventListener('click', (e) => {
    if (link.classList.contains('nav-locked')) {
      e.preventDefault();
      return;
    }
    siteNav.querySelectorAll('.nav-link').forEach((n) => n.classList.remove('is-active'));
    link.classList.add('is-active');
  });
});

function unlockPortfolioSections(reason = 'touch') {
  if (isPortfolioUnlocked) return;
  isPortfolioUnlocked = true;
  clearTimeout(autoUnlockTimer);

  document.documentElement.classList.remove('is-locked');
  document.body.classList.remove('is-locked');

  portfolioBody.hidden = false;
  portfolioBody.setAttribute('data-unlocked', 'true');

  const lockedLinks = Array.from(siteNav.querySelectorAll('.nav-link.nav-locked'));
  lockedLinks.forEach((link, i) => {
    setTimeout(() => {
      link.classList.remove('nav-locked');
      link.classList.add('just-unlocked');
      link.removeAttribute('aria-disabled');
      link.removeAttribute('tabindex');
    }, i * 65);
  });

  syncMobileDrawerLinks();
  setupScrollSpy();

  if (reason === 'touch') {
    showNavStatus('Portfolio unlocked — scroll down or click any tab anytime, or finish peeling for +100 pts!', 3800);
  }
}

function setupScrollSpy() {
  const sections = ['tangerina-stage', 'about', 'education', 'projects', 'research', 'websites', 'contact']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  const visibleRatios = new Map();
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        visibleRatios.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
      });
      let bestId = null;
      let bestRatio = 0;
      sections.forEach((sec) => {
        const r = visibleRatios.get(sec.id) || 0;
        if (r > bestRatio) {
          bestRatio = r;
          bestId = sec.id;
        }
      });
      if (!bestId) return;
      const key = bestId === 'tangerina-stage' ? 'desk' : bestId;
      siteNav.querySelectorAll('.nav-link').forEach((a) => {
        a.classList.toggle('is-active', a.getAttribute('data-nav') === key);
      });
    },
    { threshold: [0, 0.15, 0.35, 0.6], rootMargin: '-12% 0px -35% 0px' }
  );

  sections.forEach((sec) => observer.observe(sec));
}

function updateScoreDisplay(added = false) {
  scoreValueEl.textContent = `${totalScore} PTS`;
  tangerinaCountEl.textContent = `${peeledTangerinas} PEELED`;
  footerScoreEl.textContent = `${totalScore} PTS · ${peeledTangerinas} ${
    peeledTangerinas === 1 ? 'tangerina' : 'tangerinas'
  } peeled`;

  if (added) {
    scoreReadout.classList.add('is-pulsing');
    setTimeout(() => scoreReadout.classList.remove('is-pulsing'), 950);

    scoreBurstEl.classList.remove('is-active');
    void scoreBurstEl.offsetWidth;
    scoreBurstEl.classList.add('is-active');
  }
}

soundToggleBtn.addEventListener('click', () => {
  const nextMuted = !soundFx.isMuted();
  soundFx.setMuted(nextMuted);
  soundToggleBtn.setAttribute('aria-pressed', String(nextMuted));
  soundToggleBtn.setAttribute(
    'aria-label',
    nextMuted ? 'Unmute sound effects' : 'Mute sound effects'
  );
});

// =========================================================================
// 5. WATERFALL, ROBOT-MOUTH POPUP & INSTANT 2D TANGERINE GAME
// =========================================================================
const waterfall = new TangerinaWaterfall(document.getElementById('tangerina-waterfall-canvas'));

let tangerinaGame = null;

const robotPopup = new RobotMouthPopup({
  overlayEl: document.getElementById('robot-popup-overlay'),
  cardEl: document.getElementById('robot-popup-card'),
  canvasEl: document.getElementById('robot-mouth-canvas'),
  speechEl: document.getElementById('robot-speech-text'),
  metaEl: document.getElementById('robot-meta'),
  nextBtnEl: document.getElementById('next-tangerina-btn'),
  exploreBtnEl: document.getElementById('explore-portfolio-btn'),
  closeBtnEl: document.getElementById('popup-close-btn'),
  waterfall,
  onNext: () => {
    tangerinaGame?.spawnTangerine(peeledTangerinas, true);
  },
  onExplore: () => {
    document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' });
  },
});

tangerinaGame = new TangerineGame2D(tangerinaCanvas, {
  onFirstTouch: () => {
    // Touching anywhere on the tangerine immediately unlocks all tabs & scroll!
    unlockPortfolioSections('touch');
  },
  onProgress: ({ ratio }) => {
    deskProgressFill.style.width = `${Math.round(ratio * 100)}%`;
  },
  onComplete: () => {
    const isFirstUnlock = !isPortfolioUnlocked;
    totalScore += 100;
    peeledTangerinas += 1;

    updateScoreDisplay(true);
    unlockPortfolioSections('peel');

    robotPopup.show({
      totalScore,
      count: peeledTangerinas,
      isFirstUnlock,
    });
  },
});

// =========================================================================
// 6. NEXT GAMES — 20 ORANGE-THEMED MINI-GAMES AT THE BOTTOM OF THE PAGE
// =========================================================================
const orangeArcade = new OrangeArcadeController({
  shelfGridEl: document.getElementById('orange-games-grid'),
  filterBarEl: document.getElementById('games-filter-bar'),
  modalOverlayEl: document.getElementById('game-modal-overlay'),
  modalTitleEl: document.getElementById('game-modal-title'),
  modalScoreEl: document.getElementById('game-modal-score'),
  modalStatusEl: document.getElementById('game-modal-status'),
  modalControlsEl: document.getElementById('game-modal-controls'),
  modalStageEl: document.getElementById('game-modal-stage'),
  restartBtnEl: document.getElementById('game-restart-btn'),
  closeBtnEl: document.getElementById('game-close-btn'),
  onPointsEarned: (delta) => {
    totalScore += delta;
    updateScoreDisplay(false);
  },
});

// Keyboard accessibility (Space still peels smoothly when no modal or mini-game is open!)
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && !robotPopup.isOpen && !orangeArcade.activeGame) {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'A' || tag === 'BUTTON') return;
    if (window.scrollY < window.innerHeight * 0.6) {
      e.preventDefault();
      tangerinaGame.peelNextStrandAnimated();
    }
  }
});

document.getElementById('back-to-desk-link').addEventListener('click', () => {
  if (tangerinaGame.completedCurrent) {
    tangerinaGame.spawnTangerine(peeledTangerinas, true);
  }
});

syncMobileDrawerLinks();
