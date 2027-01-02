import { ORANGE_GAMES } from './catalog.js';

const STORAGE_KEY = 'arindom_orange_arcade_best_v1';

function loadBestScores() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

function saveBestScores(map) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

/**
 * Interactive Orange-Themed Mini-Game Modal Host + Bottom "Next Games" Shelf Renderer.
 * Lazy-imports game modules only when a game is launched so Page 1 stays < 100ms fast!
 */
export class OrangeArcadeController {
  constructor({
    shelfGridEl,
    filterBarEl,
    modalOverlayEl,
    modalTitleEl,
    modalScoreEl,
    modalStatusEl,
    modalControlsEl,
    modalStageEl,
    restartBtnEl,
    closeBtnEl,
    onPointsEarned,
  }) {
    this.shelfGrid = shelfGridEl;
    this.filterBar = filterBarEl;
    this.overlay = modalOverlayEl;
    this.titleEl = modalTitleEl;
    this.scoreEl = modalScoreEl;
    this.statusEl = modalStatusEl;
    this.controlsEl = modalControlsEl;
    this.stageEl = modalStageEl;
    this.restartBtn = restartBtnEl;
    this.closeBtn = closeBtnEl;
    this.onPointsEarned = onPointsEarned || (() => {});

    this.bestScores = loadBestScores();
    this.activeCategory = 'All';
    this.activeGame = null;
    this.teardownFn = null;
    this.sessionAwarded = 0;

    this._bindModalEvents();
    this._bindFilters();
    this.renderShelf();
  }

  _bindFilters() {
    if (!this.filterBar) return;
    this.filterBar.querySelectorAll('[data-game-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeCategory = btn.getAttribute('data-game-filter');
        this.filterBar.querySelectorAll('[data-game-filter]').forEach((b) => {
          b.classList.toggle('is-active', b === btn);
          b.setAttribute('aria-pressed', String(b === btn));
        });
        this.renderShelf();
      });
    });
  }

  _bindModalEvents() {
    this.closeBtn.addEventListener('click', () => this.close());
    this.restartBtn.addEventListener('click', () => {
      if (this.activeGame) this.open(this.activeGame.id);
    });
    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) this.close();
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.activeGame) this.close();
    });
  }

  renderShelf() {
    const list =
      this.activeCategory === 'All'
        ? ORANGE_GAMES
        : ORANGE_GAMES.filter((g) => g.category === this.activeCategory);

    this.shelfGrid.innerHTML = list
      .map((g) => {
        const best = this.bestScores[g.id] || 0;
        return `
          <button type="button" class="orange-game-card" data-launch-game="${g.id}">
            <div class="game-card-top">
              <span class="game-card-icon" aria-hidden="true">${g.icon}</span>
              <span class="game-card-cat">${g.category}</span>
            </div>
            <h3 class="game-card-title">${g.title}</h3>
            <p class="game-card-tagline">${g.tagline}</p>
            <div class="game-card-foot">
              <span class="game-card-best">${best > 0 ? `Best ${best}` : 'Play now'}</span>
              <span class="game-card-arrow" aria-hidden="true">→</span>
            </div>
          </button>
        `;
      })
      .join('');

    this.shelfGrid.querySelectorAll('[data-launch-game]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.open(btn.getAttribute('data-launch-game'));
      });
    });
  }

  async open(gameId) {
    const game = ORANGE_GAMES.find((g) => g.id === gameId);
    if (!game) return;

    this._cleanupCurrent();
    this.activeGame = game;
    this.sessionAwarded = 0;

    this.titleEl.textContent = game.title;
    this.scoreEl.textContent = '0 PTS';
    this.statusEl.textContent = 'Loading…';
    this.controlsEl.textContent = game.controls;
    this.stageEl.innerHTML = '';

    this.overlay.hidden = false;
    this.overlay.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(() => this.overlay.classList.add('is-open'));

    // Dynamically import only the needed bundle so Page 1 stays tiny!
    const api = {
      setScore: (val, statusText = '') => {
        this.scoreEl.textContent = `${val} PTS`;
        if (statusText) this.statusEl.textContent = statusText;
        if (val > this.sessionAwarded) {
          const delta = val - this.sessionAwarded;
          this.sessionAwarded = val;
          this.onPointsEarned(delta);
        }
        if (val > (this.bestScores[game.id] || 0)) {
          this.bestScores[game.id] = val;
          saveBestScores(this.bestScores);
        }
      },
    };

    if (game.module === 'arcade') {
      const mod = await import('./arcadeCanvasGames.js');
      if (this.activeGame?.id !== game.id) return;
      this.teardownFn = mod.mountArcadeGame(game.id, this.stageEl, api);
    } else {
      const mod = await import('./skillAndPuzzleGames.js');
      if (this.activeGame?.id !== game.id) return;
      this.teardownFn = mod.mountSkillOrPuzzleGame(game.id, this.stageEl, api);
    }
  }

  _cleanupCurrent() {
    if (typeof this.teardownFn === 'function') {
      this.teardownFn();
      this.teardownFn = null;
    }
    this.stageEl.innerHTML = '';
  }

  close() {
    if (!this.activeGame) return;
    this._cleanupCurrent();
    this.activeGame = null;
    this.overlay.classList.remove('is-open');
    this.overlay.setAttribute('aria-hidden', 'true');
    this.renderShelf();
    setTimeout(() => {
      if (!this.activeGame) this.overlay.hidden = true;
    }, 240);
  }
}
