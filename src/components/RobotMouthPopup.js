import { soundFx } from '../game/soundEffects.js';

/**
 * Arindom's Portrait Popup with a mechanical robot-hinged jaw animation
 * asking "Next tangerina?" after every clean peel (+100 pts).
 *
 * On clicking "Next tangerina" OR closing/exploring:
 * 1. Arindom's robot jaw unhinges WIDE OPEN.
 * 2. Dozens of small textured tangerinas pour straight out of his mouth and fall below the screen!
 * 3. Simultaneously, the popup window slides/drops downward off the screen!
 */
export class RobotMouthPopup {
  constructor({
    overlayEl,
    cardEl,
    canvasEl,
    speechEl,
    metaEl,
    nextBtnEl,
    exploreBtnEl,
    closeBtnEl,
    waterfall,
    onNext,
    onExplore,
  }) {
    this.overlay = overlayEl;
    this.card = cardEl;
    this.canvas = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.speechEl = speechEl;
    this.metaEl = metaEl;
    this.nextBtn = nextBtnEl;
    this.exploreBtn = exploreBtnEl;
    this.closeBtn = closeBtnEl;
    this.waterfall = waterfall;
    this.onNext = onNext;
    this.onExplore = onExplore;

    this.portraitImg = new Image();
    this.portraitReady = false;
    this.portraitImg.onload = () => {
      this.portraitReady = true;
      this._drawFrame(0, 0);
    };
    this.portraitImg.src = '/images/arindom-bust.png';

    this.isOpen = false;
    this.isDropping = false;
    this.animRaf = null;
    this.speechTimer = null;
    this.mouthOpen = 0;
    this.isSpeaking = false;
    this.speakStart = 0;
    this.playedSyllables = new Set();
    this.elapsed = 0;

    // 5-syllable robotic speech cadence for "Next tan-ge-ri-na?"
    this.syllables = [
      { start: 0.14, end: 0.30, amp: 0.88, pitch: 0.6 },
      { start: 0.42, end: 0.56, amp: 0.72, pitch: 0.2 },
      { start: 0.59, end: 0.71, amp: 0.62, pitch: 0.0 },
      { start: 0.74, end: 0.88, amp: 0.92, pitch: 0.8 },
      { start: 0.91, end: 1.12, amp: 0.98, pitch: 1.3 },
    ];

    this._bindEvents();
  }

  /**
   * Computes the LIVE screen-space (x, y) center of Arindom's open robot mouth
   * — automatically tracks the popup even while it drops downward!
   */
  getMouthScreenPosition() {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: rect.left + rect.width * 0.508,
      y: rect.top + rect.height * 0.64,
    };
  }

  _bindEvents() {
    const triggerNext = () => {
      if (!this.isOpen || this.isDropping) return;
      this._dropWithTangerinaCascade(() => {
        this.onNext?.();
      });
    };

    const triggerExplore = () => {
      if (!this.isOpen || this.isDropping) return;
      this._dropWithTangerinaCascade(() => {
        this.onExplore?.();
      });
    };

    const triggerClose = () => {
      if (!this.isOpen || this.isDropping) return;
      this._dropWithTangerinaCascade();
    };

    this.nextBtn.addEventListener('click', triggerNext);
    this.canvas.addEventListener('click', triggerNext);
    this.speechEl.parentElement?.addEventListener('click', triggerNext);
    this.exploreBtn.addEventListener('click', triggerExplore);
    this.closeBtn.addEventListener('click', triggerClose);

    this.nextBtn.addEventListener('pointerenter', () => {
      if (this.isOpen && !this.isSpeaking && !this.isDropping) {
        this._triggerQuickClack();
      }
    });

    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) {
        triggerClose();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen && !this.isDropping) {
        triggerClose();
      }
    });
  }

  show({ totalScore, count, isFirstUnlock }) {
    clearTimeout(this.speechTimer);
    this.isOpen = true;
    this.isDropping = false;
    this.overlay.hidden = false;
    this.overlay.classList.remove('is-dropping');
    this.overlay.setAttribute('aria-hidden', 'false');

    requestAnimationFrame(() => {
      this.overlay.classList.add('is-open');
    });

    this.speechEl.textContent = 'Next tangerina?';
    const unit = count === 1 ? 'tangerina' : 'tangerinas';
    this.metaEl.textContent = isFirstUnlock
      ? `+100 PTS · Total ${totalScore} PTS — The full portfolio below is now unlocked!`
      : `+100 PTS · Total ${totalScore} PTS · ${count} ${unit} peeled clean.`;

    this.isSpeaking = true;
    this.speakStart = performance.now();
    this.playedSyllables.clear();
    this.mouthOpen = 0;

    this._startAnimLoop();
  }

  /**
   * Unhinges robot jaw WIDE OPEN, erupts 36 small textured tangerinas straight out of
   * Arindom's mouth falling below, while simultaneously dropping the popup card downward!
   */
  _dropWithTangerinaCascade(afterCallback) {
    if (this.isDropping) return;
    this.isDropping = true;
    clearTimeout(this.speechTimer);
    this.isSpeaking = false;

    // 1. Immediately stream dozens of small tangerinas out of Arindom's open mouth!
    this.waterfall?.eruptFromMouth(() => this.getMouthScreenPosition(), 36, 480);

    // 2. Brief 130ms beat so the user sees his mouth pop wide open spewing mini-tangerinas,
    //    then drop the entire popup card smoothly downward off screen!
    setTimeout(() => {
      this.overlay.classList.add('is-dropping');
    }, 130);

    // 3. Finish cleanup & run post-exit action once the popup has dropped below the viewport
    setTimeout(() => {
      this.isOpen = false;
      this.isDropping = false;
      this.overlay.classList.remove('is-open', 'is-dropping');
      this.overlay.setAttribute('aria-hidden', 'true');
      this.overlay.hidden = true;
      cancelAnimationFrame(this.animRaf);
      afterCallback?.();
    }, 760);
  }

  _triggerQuickClack() {
    this.isSpeaking = true;
    this.speakStart = performance.now() - 880;
    this.playedSyllables = new Set([0, 1, 2, 3]);
    soundFx.playRobotSyllable(1.1);
  }

  _startAnimLoop() {
    cancelAnimationFrame(this.animRaf);
    let last = performance.now();

    const tick = (now) => {
      if (!this.isOpen) return;
      this.animRaf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      this.elapsed += dt;

      let target = 0;

      if (this.isDropping) {
        // Wide-open pouring mouth while mini-tangerinas spill out!
        target = 1.42 + Math.sin(this.elapsed * 30) * 0.12;
      } else if (this.isSpeaking) {
        const tSpeak = (now - this.speakStart) / 1000;
        let matched = false;
        this.syllables.forEach((syl, idx) => {
          if (tSpeak >= syl.start && tSpeak <= syl.end) {
            const u = (tSpeak - syl.start) / (syl.end - syl.start);
            const env = Math.pow(Math.sin(u * Math.PI), 0.45);
            target = syl.amp * env;
            matched = true;
            if (!this.playedSyllables.has(idx)) {
              this.playedSyllables.add(idx);
              soundFx.playRobotSyllable(syl.pitch);
            }
          }
        });

        if (tSpeak > 1.25) {
          this.isSpeaking = false;
          clearTimeout(this.speechTimer);
          this.speechTimer = setTimeout(() => {
            if (this.isOpen && !this.isDropping) {
              this.isSpeaking = true;
              this.speakStart = performance.now();
              this.playedSyllables.clear();
            }
          }, 3200);
        } else if (!matched) {
          target = 0.04;
        }
      } else {
        target = 0.03 + Math.max(0, Math.sin(this.elapsed * 3.2)) * 0.035;
      }

      this.mouthOpen += (target - this.mouthOpen) * (1 - Math.exp(-26 * dt));
      this._drawFrame(this.mouthOpen, this.elapsed);
    };

    this.animRaf = requestAnimationFrame(tick);
  }

  _drawFrame(openAmt, t) {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    ctx.clearRect(0, 0, W, H);

    if (!this.portraitReady) {
      ctx.fillStyle = '#F5E7D6';
      ctx.fillRect(0, 0, W, H);
      return;
    }

    const sx = W / 400;
    const sy = H / 400;

    const headTilt = openAmt * 0.018 * Math.sin(t * 16);
    ctx.save();
    ctx.translate(W * 0.5, H * 0.5);
    ctx.rotate(headTilt);
    ctx.translate(-W * 0.5, -H * 0.5);

    ctx.drawImage(this.portraitImg, 0, 0, W, H);

    // Calibrated directly beneath Arindom's mustache right along his lip split
    const jawLeft = 152 * sx;
    const jawRight = 254 * sx;
    const lipY = 238 * sy;
    const chinY = 314 * sy;
    const jawDrop = openAmt * 30 * sy;
    const jawMidX = (jawLeft + jawRight) * 0.5;

    const traceJawPath = (offsetY) => {
      ctx.beginPath();
      ctx.moveTo(jawLeft, lipY + offsetY);
      ctx.lineTo(jawRight, lipY + offsetY);
      ctx.lineTo(jawRight - 5 * sx, lipY + 46 * sy + offsetY);
      ctx.quadraticCurveTo(
        jawMidX,
        chinY + 10 * sy + offsetY,
        jawLeft + 5 * sx,
        lipY + 46 * sy + offsetY
      );
      ctx.closePath();
    };

    if (jawDrop > 0.8) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(jawLeft + 2 * sx, lipY - 1 * sy);
      ctx.lineTo(jawRight - 2 * sx, lipY - 1 * sy);
      ctx.lineTo(jawRight - 6 * sx, lipY + jawDrop + 24 * sy);
      ctx.lineTo(jawLeft + 6 * sx, lipY + jawDrop + 24 * sy);
      ctx.closePath();

      const cavityGrad = ctx.createLinearGradient(0, lipY, 0, lipY + jawDrop + 20 * sy);
      cavityGrad.addColorStop(0, '#1B120D');
      cavityGrad.addColorStop(0.55, '#2E1F16');
      cavityGrad.addColorStop(1, '#160E0A');
      ctx.fillStyle = cavityGrad;
      ctx.fill();

      // Brushed metal hydraulic jaw struts
      ctx.fillStyle = '#998470';
      ctx.fillRect(jawLeft + 10 * sx, lipY, 4.5 * sx, jawDrop + 12 * sy);
      ctx.fillRect(jawRight - 14.5 * sx, lipY, 4.5 * sx, jawDrop + 12 * sy);

      // Glowing soft-orange equalizer bars inside mouth
      const barCount = 7;
      const barSpan = jawRight - jawLeft - 38 * sx;
      const barStart = jawLeft + 19 * sx;
      const barW = (barSpan / barCount) * 0.64;
      for (let i = 0; i < barCount; i++) {
        const wave = 0.35 + 0.65 * Math.abs(Math.sin(t * 15 + i * 1.15));
        const maxH = Math.max(3, jawDrop * 0.68);
        const bh = Math.max(2.5, maxH * wave);
        const bx = barStart + i * (barSpan / barCount);
        const by = lipY + (jawDrop - bh) * 0.52;
        ctx.fillStyle = i % 2 === 0 ? '#F28B3C' : '#FFD394';
        ctx.fillRect(bx, by, barW, bh);
      }

      ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
      ctx.fillRect(jawLeft + 2 * sx, lipY - 1 * sy, jawRight - jawLeft - 4 * sx, 4 * sy);
      ctx.restore();
    }

    // Lower hinged jaw slice translated smoothly downward
    ctx.save();
    traceJawPath(jawDrop);
    ctx.clip();
    ctx.drawImage(this.portraitImg, 0, jawDrop, W, H);
    ctx.restore();

    // Mechanical seam & brass rivets
    ctx.save();
    ctx.strokeStyle = 'rgba(45, 34, 26, 0.62)';
    ctx.lineWidth = 1.6 * sx;
    ctx.beginPath();
    ctx.moveTo(jawLeft, lipY);
    ctx.lineTo(jawRight, lipY);
    ctx.stroke();

    traceJawPath(jawDrop);
    ctx.strokeStyle = 'rgba(45, 34, 26, 0.55)';
    ctx.lineWidth = 1.5 * sx;
    ctx.stroke();

    const drawRivet = (rx, ry) => {
      ctx.fillStyle = '#EBBF94';
      ctx.beginPath();
      ctx.arc(rx, ry, 3.1 * sx, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3B281E';
      ctx.lineWidth = 1.1 * sx;
      ctx.stroke();
    };
    drawRivet(jawLeft + 3 * sx, lipY + 2 * sy);
    drawRivet(jawRight - 3 * sx, lipY + 2 * sy);
    ctx.restore();

    ctx.restore();
  }
}
