import { soundFx } from './soundEffects.js';

// Exact measured silhouette bounds (normalized u in [0.03..0.97], 25 samples) of /images/tangerine-slice.webp (1024x550)
const SLICE_ASPECT = 1024 / 550;
const TOP_Y = [
  0.6364, 0.4691, 0.3836, 0.2964, 0.2327, 0.1909, 0.1509, 0.1055, 0.0764,
  0.06, 0.0418, 0.0345, 0.0436, 0.0345, 0.0418, 0.0545, 0.0745, 0.1073,
  0.1509, 0.18, 0.2255, 0.2945, 0.3727, 0.4618, 0.6273,
];
const BOT_Y = [
  0.8582, 0.94, 0.9636, 0.9655, 0.9582, 0.94, 0.9218, 0.8982, 0.8691,
  0.8491, 0.84, 0.8291, 0.82, 0.8236, 0.8364, 0.8455, 0.8618, 0.8873,
  0.9164, 0.94, 0.9564, 0.9636, 0.9636, 0.94, 0.8545,
];

function sampleContour(arr, u) {
  const clamped = Math.max(0.03, Math.min(0.97, u));
  const f = ((clamped - 0.03) / 0.94) * (arr.length - 1);
  const i = Math.floor(f);
  const t = f - i;
  const a = arr[Math.min(arr.length - 1, i)];
  const b = arr[Math.min(arr.length - 1, i + 1)];
  return a + (b - a) * t;
}

function isInsideSlice(u, v, pad = 0.065) {
  if (u < 0.065 || u > 0.935) return false;
  const top = sampleContour(TOP_Y, u) + pad;
  const bot = sampleContour(BOT_Y, u) - pad;
  return v >= top && v <= bot;
}

function segmentsIntersect(a, b, c, d) {
  const ccw = (p1, p2, p3) => (p3.y - p1.y) * (p2.x - p1.x) > (p2.y - p1.y) * (p3.x - p1.x);
  return ccw(a, c, d) !== ccw(b, c, d) && ccw(a, b, c) !== ccw(a, b, d);
}

/**
 * Ultra-fast 2D HTML5 Canvas Tangerine Peeling Game.
 * - Static crisp 2D tangerine slice sprite on warm lo-fi walnut wood (loads in < 50ms!).
 * - 1 consistent Main White Thread along the crown arch + freshly randomized,
 *   guaranteed non-crossing 3-4 Sub-Strings + 3-4 attached Small Wisps every round.
 * - Strict peeling order: Small wisps -> Sub-strings -> Main white thread.
 * - Triggers `onFirstTouch()` the moment the user touches/clicks anywhere on the tangerine!
 */
export class TangerineGame2D {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onFirstTouch = callbacks.onFirstTouch || (() => {});
    this.onProgress = callbacks.onProgress || (() => {});
    this.onComplete = callbacks.onComplete || (() => {});

    this.woodImg = new Image();
    this.sliceImg = new Image();
    this.woodReady = false;
    this.sliceReady = false;

    this.woodImg.onload = () => { this.woodReady = true; };
    this.sliceImg.onload = () => { this.sliceReady = true; };
    this.woodImg.src = '/images/lofi-wood-desk.webp';
    this.sliceImg.src = '/images/tangerine-slice.webp';

    this.roundIndex = 0;
    this.completedCurrent = false;
    this.touchedYet = false;
    this.prevSubUs = [];

    this.strands = [];
    this.strandMap = new Map();
    this.flyingStrands = [];
    this.particles = [];

    this.activeStrand = null;
    this.hoveredStrand = null;
    this.isDragging = false;
    this.pointerDownActive = false;
    this.pointerX = 0;
    this.pointerY = 0;
    this.dragStart = { x: 0, y: 0 };
    this.dragMoved = false;

    this.dropAnim = 1;
    this.cleanShine = 0;
    this.pulseChildrenTimer = 0;
    this.elapsed = 0;
    this.disposed = false;

    this.w = 1000;
    this.h = 560;
    this.sliceRect = { x: 140, y: 80, w: 720, h: 386 };

    this._bindEvents();
    this.handleResize();
    this.spawnTangerine(0, false);
    this._startLoop();
  }

  // Convert normalized slice coords (u, v in 0..1) -> canvas pixels
  _uvToPx(u, v) {
    return {
      x: this.sliceRect.x + u * this.sliceRect.w,
      y: this.sliceRect.y + v * this.sliceRect.h,
    };
  }

  _pxToUv(px, py) {
    return {
      u: (px - this.sliceRect.x) / Math.max(1, this.sliceRect.w),
      v: (py - this.sliceRect.y) / Math.max(1, this.sliceRect.h),
    };
  }

  _isPointOnTangerine(px, py) {
    const { u, v } = this._pxToUv(px, py);
    return isInsideSlice(u, v, -0.04);
  }

  _notifyFirstTouch() {
    if (this.touchedYet) return;
    this.touchedYet = true;
    this.onFirstTouch();
  }

  /**
   * Generates 1 consistent Main White Thread + 3-4 randomized non-crossing Sub-Strings
   * + 3-4 randomized non-crossing Small Wisps attached to the sub-strings.
   */
  _generateHierarchicalStrands() {
    const specs = [];

    // --- 1. MAIN WHITE THREAD (consistent organic arch along the upper tangerine crown) ---
    const mainPts = [];
    const mainCount = 34;
    for (let i = 0; i < mainCount; i++) {
      const t = i / (mainCount - 1);
      const u = 0.065 + t * 0.87;
      const top = sampleContour(TOP_Y, u);
      const bot = sampleContour(BOT_Y, u);
      // Follows the upper ridge organically just like the reference screenshots
      const ridgeOffset = 0.145 + Math.sin(t * Math.PI) * 0.055;
      const v = Math.min(bot - 0.12, top + ridgeOffset + Math.sin(t * 11) * 0.008);
      mainPts.push({ u, v });
    }

    const mainSpec = {
      id: 'main',
      tier: 'main',
      parentId: null,
      childrenIds: [],
      ptsUV: mainPts,
      width: 9.5,
    };
    specs.push(mainSpec);

    // --- 2. 3-4 RANDOMIZED NON-CROSSING SUB-STRINGS sprouting from Main White Thread ---
    const subCount = Math.random() < 0.5 ? 3 : 4;
    const subUs = [];
    const laneSpan = 0.68 / subCount;
    for (let i = 0; i < subCount; i++) {
      const laneMin = 0.16 + i * laneSpan + 0.025;
      const laneMax = 0.16 + (i + 1) * laneSpan - 0.025;
      let uPick = laneMin + Math.random() * Math.max(0.01, laneMax - laneMin);
      // Ensure it never repeats the exact same spot as the previous tangerine!
      for (let tries = 0; tries < 25; tries++) {
        const cand = laneMin + Math.random() * Math.max(0.01, laneMax - laneMin);
        if (this.prevSubUs.every((prev) => Math.abs(prev - cand) > 0.045)) {
          uPick = cand;
          break;
        }
      }
      subUs.push(uPick);
    }
    this.prevSubUs = subUs.slice();

    const subSpecs = [];
    const allPlacedPolylines = [];

    const checkNoCrossing = (ptsUv) => {
      for (const other of allPlacedPolylines) {
        for (let i = 1; i < ptsUv.length - 1; i++) {
          for (let j = 1; j < other.length - 1; j++) {
            if (
              segmentsIntersect(
                { x: ptsUv[i].u, y: ptsUv[i].v },
                { x: ptsUv[i + 1].u, y: ptsUv[i + 1].v },
                { x: other[j].u, y: other[j].v },
                { x: other[j + 1].u, y: other[j + 1].v }
              )
            ) {
              return false;
            }
          }
        }
      }
      return true;
    };

    for (let si = 0; si < subUs.length; si++) {
      const targetU = subUs[si];
      let bestIdx = 0;
      let bestD = Infinity;
      mainPts.forEach((p, idx) => {
        const d = Math.abs(p.u - targetU);
        if (d < bestD) {
          bestD = d;
          bestIdx = idx;
        }
      });

      const root = mainPts[bestIdx];
      // Fan smoothly along citrus radial rays so adjacent sub-strings NEVER cross!
      const radialBias = (root.u - 0.5) * 0.65; // left leans slightly left, right leans slightly right
      const baseAngle = Math.PI * 0.5 - radialBias;

      let chosenPts = null;
      for (let attempt = 0; attempt < 22; attempt++) {
        const jitterAng = (Math.random() - 0.5) * 0.34;
        const ang = baseAngle + jitterAng;
        const curveBend = (Math.random() - 0.5) * 0.28;
        const targetLen = 0.26 + Math.random() * 0.22; // in normalized UV space (y-scaled)
        const steps = 14;
        const pts = [{ u: root.u, v: root.v }];
        let cu = root.u;
        let cv = root.v;

        for (let s = 1; s <= steps; s++) {
          const frac = s / steps;
          const a = ang + curveBend * frac + Math.sin(frac * Math.PI * 1.5) * 0.08;
          // Aspect-correct step so diagonal angles look natural on 1.86:1 slice
          const du = (Math.cos(a) * (targetLen / steps)) / SLICE_ASPECT;
          const dv = Math.sin(a) * (targetLen / steps);
          const nu = cu + du;
          const nv = cv + dv;
          if (!isInsideSlice(nu, nv, 0.095)) break;
          cu = nu;
          cv = nv;
          pts.push({ u: cu, v: cv });
        }

        if (pts.length >= 6 && checkNoCrossing(pts)) {
          chosenPts = pts;
          break;
        }
      }

      if (!chosenPts) continue;
      allPlacedPolylines.push(chosenPts);

      // Index 0 = FREE OUTER TIP where you grab and peel inward toward the Main Thread!
      const subId = `sub-${si}`;
      const subSpec = {
        id: subId,
        tier: 'sub',
        parentId: 'main',
        childrenIds: [],
        ptsUV: chosenPts.slice().reverse(),
        width: 5.8,
      };
      mainSpec.childrenIds.push(subId);
      subSpecs.push(subSpec);
      specs.push(subSpec);
    }

    // --- 3. 3-4 RANDOMIZED NON-CROSSING SMALL STRINGS attached directly to the Sub-Strings ---
    const smallTarget = Math.max(subSpecs.length, 3 + Math.floor(Math.random() * 2));
    let smallCounter = 0;

    for (let k = 0; k < smallTarget; k++) {
      const parentSub = subSpecs[k % subSpecs.length];
      if (!parentSub || parentSub.ptsUV.length < 4) continue;

      const existing = parentSub.childrenIds.length;
      const attachFrac =
        existing === 0
          ? 0.25 + Math.random() * 0.35
          : 0.58 + Math.random() * 0.2;
      const pIdx = Math.min(
        parentSub.ptsUV.length - 2,
        Math.max(1, Math.round(attachFrac * (parentSub.ptsUV.length - 1)))
      );
      const anchor = parentSub.ptsUV[pIdx];

      // Tangent along parent sub-string (towards its outer tip)
      const pPrev = parentSub.ptsUV[pIdx - 1];
      const pNext = parentSub.ptsUV[pIdx + 1];
      const tangAng = Math.atan2(
        pPrev.v - pNext.v,
        (pPrev.u - pNext.u) * SLICE_ASPECT
      );

      const prefSide = existing === 0 ? (Math.random() < 0.5 ? 1 : -1) : -1;
      let chosenSmall = null;

      for (let attempt = 0; attempt < 24; attempt++) {
        const side = attempt < 12 ? prefSide : -prefSide;
        const branchAng = tangAng + side * (0.65 + Math.random() * 0.55);
        const len = 0.14 + Math.random() * 0.11;
        const bend = side * (0.15 + Math.random() * 0.25);
        const steps = 9;
        const pts = [{ u: anchor.u, v: anchor.v }];
        let cu = anchor.u;
        let cv = anchor.v;

        for (let s = 1; s <= steps; s++) {
          const frac = s / steps;
          const a = branchAng + bend * frac;
          const nu = cu + (Math.cos(a) * (len / steps)) / SLICE_ASPECT;
          const nv = cv + Math.sin(a) * (len / steps);
          if (!isInsideSlice(nu, nv, 0.085)) break;
          cu = nu;
          cv = nv;
          pts.push({ u: cu, v: cv });
        }

        if (pts.length >= 4 && checkNoCrossing(pts)) {
          chosenSmall = pts;
          break;
        }
      }

      if (!chosenSmall) continue;
      allPlacedPolylines.push(chosenSmall);

      const smallId = `small-${smallCounter++}`;
      parentSub.childrenIds.push(smallId);
      specs.push({
        id: smallId,
        tier: 'small',
        parentId: parentSub.id,
        childrenIds: [],
        ptsUV: chosenSmall.slice().reverse(),
        width: 3.6,
      });
    }

    return specs;
  }

  isStrandUnlocked(strand) {
    if (!strand || strand.peeled) return false;
    if (!strand.childrenIds || strand.childrenIds.length === 0) return true;
    return strand.childrenIds.every((cid) => {
      const ch = this.strandMap.get(cid);
      return !ch || ch.peeled;
    });
  }

  spawnTangerine(roundIndex = this.roundIndex, animateDrop = true) {
    this.roundIndex = roundIndex;
    this.completedCurrent = false;
    this.activeStrand = null;
    this.hoveredStrand = null;
    this.isDragging = false;
    this.pointerDownActive = false;
    this.cleanShine = 0;

    this.strands = [];
    this.strandMap.clear();
    this.flyingStrands = [];

    const specs = this._generateHierarchicalStrands();
    specs.forEach((spec) => {
      const tipPx = this._uvToPx(spec.ptsUV[0].u, spec.ptsUV[0].v);
      const strand = {
        ...spec,
        peelProgress: 0,
        peeled: false,
        autoPeeling: false,
        nudgeTimer: 0,
        curTip: { x: tipPx.x, y: tipPx.y },
        targetTip: { x: tipPx.x, y: tipPx.y },
      };
      this.strands.push(strand);
      this.strandMap.set(strand.id, strand);
    });

    this.dropAnim = animateDrop ? 0 : 1;
    this._emitProgress();
  }

  _getStrandPxPoints(strand) {
    return strand.ptsUV.map((p) => this._uvToPx(p.u, p.v));
  }

  _findNearestStrand(lx, ly, maxPx = 56) {
    let bestUnlocked = null;
    let bestUnlockedScore = maxPx;
    let bestLocked = null;
    let bestLockedDist = maxPx * 0.65;

    for (const strand of this.strands) {
      if (strand.peeled || strand.autoPeeling) continue;
      const unlocked = this.isStrandUnlocked(strand);
      const pts = this._getStrandPxPoints(strand);
      const tip = strand.peelProgress > 0.02 ? strand.curTip : pts[0];
      let minDist = Math.hypot(lx - tip.x, ly - tip.y);

      for (let i = 1; i < pts.length; i++) {
        const t = i / (pts.length - 1);
        if (t < strand.peelProgress) continue;
        const d = Math.hypot(lx - pts[i].x, ly - pts[i].y) + 5;
        if (d < minDist) minDist = d;
      }

      if (unlocked) {
        const tierBias = strand.tier === 'small' ? -12 : strand.tier === 'sub' ? -5 : 0;
        const score = minDist + tierBias;
        if (minDist < maxPx && score < bestUnlockedScore) {
          bestUnlockedScore = score;
          bestUnlocked = strand;
        }
      } else if (minDist < bestLockedDist) {
        bestLockedDist = minDist;
        bestLocked = strand;
      }
    }

    if (bestUnlocked) return { strand: bestUnlocked, locked: false };
    if (bestLocked) return { strand: bestLocked, locked: true };
    return null;
  }

  _spawnPithFlecks(px, py, count = 5, color = '#FAF2DE') {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 140;
      this.particles.push({
        x: px,
        y: py,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 65,
        r: 2 + Math.random() * 3.5,
        color,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35,
      });
    }
  }

  _completeStrand(strand) {
    if (strand.peeled) return;
    strand.peeled = true;
    strand.autoPeeling = false;
    strand.peelProgress = 1;

    const pts = this._getStrandPxPoints(strand);
    const endPt = pts[pts.length - 1];
    const peeledSoFar = this.strands.filter((s) => s.peeled).length;
    soundFx.playStrandSnap(strand.tier, peeledSoFar);

    this._spawnPithFlecks(endPt.x, endPt.y, strand.tier === 'main' ? 12 : 6, '#FFF8E8');
    this._spawnPithFlecks(endPt.x, endPt.y, strand.tier === 'main' ? 8 : 3, '#FFC578');

    // Launch graceful flying ribbon off the desk
    this.flyingStrands.push({
      pts: pts.map((p) => ({ x: p.x, y: p.y })),
      width: strand.width,
      vx: (Math.random() - 0.5) * 180,
      vy: -240 - Math.random() * 120,
      rot: 0,
      vrot: (Math.random() - 0.5) * 6,
      life: 0,
      cx: endPt.x,
      cy: endPt.y,
    });

    this._emitProgress();

    const remaining = this.strands.filter((s) => !s.peeled).length;
    if (remaining === 0 && !this.completedCurrent) {
      this.completedCurrent = true;
      this.cleanShine = 1;
      soundFx.playCompleteChime();

      for (let k = 0; k < 22; k++) {
        const ang = (k / 22) * Math.PI * 2;
        this._spawnPithFlecks(
          this.sliceRect.x + this.sliceRect.w * 0.5 + Math.cos(ang) * this.sliceRect.w * 0.34,
          this.sliceRect.y + this.sliceRect.h * 0.5 + Math.sin(ang) * this.sliceRect.h * 0.28,
          1,
          k % 2 === 0 ? '#FFD68C' : '#FFF7E6'
        );
      }

      setTimeout(() => {
        if (!this.disposed && this.completedCurrent) {
          this.onComplete(this.roundIndex + 1);
        }
      }, 450);
    }
  }

  peelNextStrandAnimated() {
    if (this.completedCurrent) return false;
    this._notifyFirstTouch();
    const order = ['small', 'sub', 'main'];
    for (const tier of order) {
      const next = this.strands.find(
        (s) => s.tier === tier && !s.peeled && !s.autoPeeling && this.isStrandUnlocked(s)
      );
      if (next) {
        const pts = this._getStrandPxPoints(next);
        next.curTip = { x: pts[0].x, y: pts[0].y - 14 };
        next.autoPeeling = true;
        return true;
      }
    }
    return false;
  }

  _emitProgress() {
    const total = this.strands.length || 1;
    let sum = 0;
    let peeledCount = 0;
    for (const s of this.strands) {
      if (s.peeled) {
        sum += 1;
        peeledCount += 1;
      } else {
        sum += s.peelProgress;
      }
    }
    this.onProgress({
      ratio: Math.min(1, sum / total),
      peeledCount,
      totalCount: total,
      remaining: total - peeledCount,
    });
  }

  _bindEvents() {
    const engage = (strand, lx, ly, pointerId = null) => {
      this.activeStrand = strand;
      this.hoveredStrand = strand;
      this.isDragging = true;
      this.dragStart = { x: lx, y: ly };
      this.dragMoved = false;

      if (strand.peelProgress < 0.08) {
        strand.peelProgress = 0.08;
        strand.curTip = { x: lx, y: ly };
        strand.targetTip = { x: lx, y: ly };
        soundFx.playPeelTick(0.08, strand.tier);
        this._emitProgress();
      }
      if (pointerId !== null) this.canvas.setPointerCapture?.(pointerId);
      this.canvas.style.cursor = 'grabbing';
    };

    this._onPointerDown = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const lx = e.clientX - rect.left;
      const ly = e.clientY - rect.top;
      this.pointerX = lx;
      this.pointerY = ly;
      this.pointerDownActive = true;

      // Instant unlock the moment the user even touches the tangerine!
      if (this._isPointOnTangerine(lx, ly)) {
        this._notifyFirstTouch();
      }

      if (this.completedCurrent) return;

      const hit = this._findNearestStrand(lx, ly, 62);
      if (!hit) return;

      this._notifyFirstTouch();

      if (hit.locked) {
        hit.strand.nudgeTimer = 0.34;
        this.pulseChildrenTimer = 0.85;
        soundFx.playLockedNudge();
        return;
      }

      engage(hit.strand, lx, ly, e.pointerId);
    };

    this._onPointerMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const lx = e.clientX - rect.left;
      const ly = e.clientY - rect.top;
      this.pointerX = lx;
      this.pointerY = ly;

      // Forgiving swipe-catch if dragging with button held down
      if (!this.isDragging && this.pointerDownActive && !this.completedCurrent) {
        const swipeHit = this._findNearestStrand(lx, ly, 52);
        if (swipeHit && !swipeHit.locked) {
          this._notifyFirstTouch();
          engage(swipeHit.strand, lx, ly);
        }
      }

      if (this.isDragging && this.activeStrand && !this.activeStrand.peeled) {
        const strand = this.activeStrand;
        if (Math.hypot(lx - this.dragStart.x, ly - this.dragStart.y) > 6) {
          this.dragMoved = true;
        }
        strand.targetTip = { x: lx, y: ly };

        const pts = this._getStrandPxPoints(strand);
        const total = pts.length;
        const curIdx = Math.floor(strand.peelProgress * (total - 1));
        const anchor = pts[Math.min(curIdx, total - 1)];
        const nextPt = pts[Math.min(curIdx + 2, total - 1)];
        const endPt = pts[total - 1];

        let bestAlong = strand.peelProgress;
        let closestDist = Infinity;
        for (let i = curIdx; i < total; i++) {
          const d = Math.hypot(lx - pts[i].x, ly - pts[i].y);
          if (d < closestDist) {
            closestDist = d;
            bestAlong = i / (total - 1);
          }
        }

        const tx = nextPt.x - anchor.x;
        const ty = nextPt.y - anchor.y;
        const tLen = Math.hypot(tx, ty) || 1;
        const pullX = lx - anchor.x;
        const pullY = ly - anchor.y;
        const forwardPull = (pullX * tx + pullY * ty) / tLen;
        const pullDist = Math.hypot(pullX, pullY);

        let nextProg = strand.peelProgress;
        if (closestDist < 120 && bestAlong > strand.peelProgress) {
          nextProg = Math.max(nextProg, bestAlong);
        }
        if (forwardPull > 10) {
          nextProg = Math.max(nextProg, strand.peelProgress + Math.min(0.28, (forwardPull / 240)));
        } else if (pullDist > 52) {
          nextProg = Math.max(nextProg, strand.peelProgress + 0.065);
        }

        if (strand.peelProgress > 0.62 && Math.hypot(lx - endPt.x, ly - endPt.y) < 52) {
          nextProg = 1.0;
        }

        const prev = strand.peelProgress;
        strand.peelProgress = Math.min(1, nextProg);

        if (strand.peelProgress - prev > 0.01) {
          soundFx.playPeelTick(strand.peelProgress, strand.tier);
          if (Math.random() < 0.35) {
            const pIdx = Math.min(total - 1, Math.floor(strand.peelProgress * (total - 1)));
            this._spawnPithFlecks(pts[pIdx].x, pts[pIdx].y, 1, '#FAF2DE');
          }
          this._emitProgress();
        }

        const cutoff = strand.tier === 'small' ? 0.66 : 0.78;
        if (strand.peelProgress >= cutoff) {
          this._completeStrand(strand);
          this.activeStrand = null;
          this.isDragging = false;
          this.canvas.style.cursor = 'default';
        }
        return;
      }

      if (!this.completedCurrent) {
        const hit = this._findNearestStrand(lx, ly, 48);
        if (hit && !hit.locked) {
          this.hoveredStrand = hit.strand;
          this.canvas.style.cursor = 'grab';
        } else if (hit && hit.locked) {
          this.hoveredStrand = null;
          this.canvas.style.cursor = 'not-allowed';
        } else {
          this.hoveredStrand = null;
          this.canvas.style.cursor = 'default';
        }
      }
    };

    this._onPointerUp = (e) => {
      this.pointerDownActive = false;
      if (this.isDragging && this.activeStrand && !this.activeStrand.peeled) {
        if (!this.dragMoved || this.activeStrand.peelProgress >= 0.48) {
          this.activeStrand.autoPeeling = true;
        }
      }
      this.isDragging = false;
      this.activeStrand = null;
      this.canvas.releasePointerCapture?.(e.pointerId);
      this.canvas.style.cursor = this.hoveredStrand ? 'grab' : 'default';
    };

    this._onResize = () => this.handleResize();

    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
    window.addEventListener('resize', this._onResize);
  }

  handleResize() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = Math.max(300, Math.floor(rect.width));
    this.h = Math.max(240, Math.floor(rect.height));
    this.canvas.width = Math.floor(this.w * dpr);
    this.canvas.height = Math.floor(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Generous hero framing of the static 2D tangerine slice inside the wooden desk
    const maxW = this.w * 0.78;
    const maxH = this.h * 0.78;
    let sw = maxW;
    let sh = sw / SLICE_ASPECT;
    if (sh > maxH) {
      sh = maxH;
      sw = sh * SLICE_ASPECT;
    }
    this.sliceRect = {
      x: (this.w - sw) * 0.5,
      y: (this.h - sh) * 0.52,
      w: sw,
      h: sh,
    };

    // Keep resting tips aligned after resize
    this.strands.forEach((s) => {
      if (!s.peeled && s.peelProgress < 0.02) {
        const pt = this._uvToPx(s.ptsUV[0].u, s.ptsUV[0].v);
        s.curTip = { x: pt.x, y: pt.y };
        s.targetTip = { x: pt.x, y: pt.y };
      }
    });
  }

  _startLoop() {
    let last = performance.now();
    const tick = (now) => {
      if (this.disposed) return;
      this._raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      this._update(dt);
      this._render();
    };
    this._raf = requestAnimationFrame(tick);
  }

  _update(dt) {
    this.elapsed += dt;

    if (this.dropAnim < 1) {
      this.dropAnim = Math.min(1, this.dropAnim + dt * 2.4);
    }
    if (this.cleanShine > 0) {
      this.cleanShine = Math.max(0, this.cleanShine - dt * 0.9);
    }
    if (this.pulseChildrenTimer > 0) {
      this.pulseChildrenTimer = Math.max(0, this.pulseChildrenTimer - dt);
    }

    for (const s of this.strands) {
      if (s.peeled) continue;
      if (s.nudgeTimer > 0) s.nudgeTimer = Math.max(0, s.nudgeTimer - dt);

      const pts = this._getStrandPxPoints(s);
      if (s.autoPeeling) {
        const spd = s.tier === 'small' ? 2.5 : s.tier === 'sub' ? 1.9 : 1.45;
        s.peelProgress = Math.min(1, s.peelProgress + dt * spd);
        const idx = Math.min(pts.length - 1, Math.floor(s.peelProgress * (pts.length - 1)));
        const nxt = pts[Math.min(pts.length - 1, idx + 2)];
        const anc = pts[idx];
        const dx = nxt.x - anc.x;
        const dy = nxt.y - anc.y;
        const len = Math.hypot(dx, dy) || 1;
        s.targetTip = {
          x: anc.x + (dx / len) * 44,
          y: anc.y + (dy / len) * 32 - 36,
        };
        s.curTip.x += (s.targetTip.x - s.curTip.x) * (1 - Math.exp(-16 * dt));
        s.curTip.y += (s.targetTip.y - s.curTip.y) * (1 - Math.exp(-16 * dt));
        soundFx.playPeelTick(s.peelProgress, s.tier);
        this._emitProgress();

        if (s.peelProgress >= 0.94) {
          this._completeStrand(s);
        }
      } else if (this.isDragging && this.activeStrand === s) {
        s.curTip.x += (s.targetTip.x - s.curTip.x) * (1 - Math.exp(-20 * dt));
        s.curTip.y += (s.targetTip.y - s.curTip.y) * (1 - Math.exp(-20 * dt));
      } else if (s.peelProgress > 0.01) {
        const idx = Math.min(pts.length - 1, Math.floor(s.peelProgress * (pts.length - 1)));
        const restX = pts[idx].x;
        const restY = pts[idx].y - 26;
        s.curTip.x += (restX - s.curTip.x) * (1 - Math.exp(-9 * dt));
        s.curTip.y += (restY - s.curTip.y) * (1 - Math.exp(-9 * dt));
      } else {
        s.curTip.x = pts[0].x;
        s.curTip.y = pts[0].y;
      }
    }

    // Update flying peeled ribbons
    for (let i = this.flyingStrands.length - 1; i >= 0; i--) {
      const f = this.flyingStrands[i];
      f.life += dt;
      f.vy += 880 * dt;
      f.cx += f.vx * dt;
      f.cy += f.vy * dt;
      f.rot += f.vrot * dt;
      if (f.life > 0.68) this.flyingStrands.splice(i, 1);
    }

    // Update floating flecks
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      p.vy += 320 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life >= p.maxLife) this.particles.splice(i, 1);
    }
  }

  _drawWoodBackground(ctx) {
    if (this.woodReady) {
      // Cover fit preserving aspect ratio
      const iw = this.woodImg.naturalWidth;
      const ih = this.woodImg.naturalHeight;
      const scale = Math.max(this.w / iw, this.h / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      ctx.drawImage(this.woodImg, (this.w - dw) * 0.5, (this.h - dh) * 0.5, dw, dh);
    } else {
      ctx.fillStyle = '#5B3A26';
      ctx.fillRect(0, 0, this.w, this.h);
    }
  }

  _drawStrand(ctx, strand, offsetY = 0) {
    const pts = this._getStrandPxPoints(strand);
    const total = pts.length;
    const p = Math.min(0.98, Math.max(0, strand.peelProgress));
    const exactIdx = p * (total - 1);
    const splitIdx = Math.floor(exactIdx);
    const frac = exactIdx - splitIdx;

    const a0 = pts[Math.min(splitIdx, total - 1)];
    const a1 = pts[Math.min(splitIdx + 1, total - 1)];
    const anchor = {
      x: a0.x + (a1.x - a0.x) * frac,
      y: a0.y + (a1.y - a0.y) * frac + offsetY,
    };

    const shakeX =
      strand.nudgeTimer > 0
        ? Math.sin(strand.nudgeTimer * 48) * 3.5 * (strand.nudgeTimer / 0.34)
        : 0;

    const unlocked = this.isStrandUnlocked(strand);
    const scaleW = Math.max(0.62, this.sliceRect.w / 760);
    const baseW = strand.width * scaleW;

    ctx.save();
    ctx.translate(shakeX, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 1. Delicate translucent lacy pith membrane clinging around unpeeled portion
    if (splitIdx < total - 1) {
      ctx.beginPath();
      ctx.moveTo(anchor.x, anchor.y);
      for (let i = splitIdx + 1; i < total; i++) {
        ctx.lineTo(pts[i].x, pts[i].y + offsetY);
      }
      ctx.strokeStyle = 'rgba(255, 249, 236, 0.36)';
      ctx.lineWidth = baseW * 2.15;
      ctx.stroke();

      // Tiny wispy fringe hairs along the main white thread (matching the reference screenshots!)
      if (strand.tier === 'main') {
        ctx.strokeStyle = 'rgba(255, 250, 238, 0.48)';
        ctx.lineWidth = 1.6 * scaleW;
        for (let i = splitIdx + 1; i < total - 1; i += 2) {
          const px = pts[i].x;
          const py = pts[i].y + offsetY;
          const s = Math.sin(i * 11.7);
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.quadraticCurveTo(px + s * 10 * scaleW, py - 11 * scaleW, px + s * 16 * scaleW, py - (15 + Math.abs(s) * 14) * scaleW);
          ctx.stroke();
        }
      }

      // 2. Soft grounded shadow beneath glued strand
      ctx.beginPath();
      ctx.moveTo(anchor.x + 1.5, anchor.y + 3);
      for (let i = splitIdx + 1; i < total; i++) {
        ctx.lineTo(pts[i].x + 1.5, pts[i].y + offsetY + 3);
      }
      ctx.strokeStyle = 'rgba(116, 46, 6, 0.28)';
      ctx.lineWidth = baseW * 1.12;
      ctx.stroke();

      // 3. Textured soft cream pith body (unpeeled)
      ctx.beginPath();
      ctx.moveTo(anchor.x, anchor.y);
      for (let i = splitIdx + 1; i < total; i++) {
        ctx.lineTo(pts[i].x, pts[i].y + offsetY);
      }
      ctx.strokeStyle = unlocked ? '#FBF5E6' : '#F3E7CE';
      ctx.lineWidth = baseW;
      ctx.stroke();

      // Bright fibrous cotton top highlight
      ctx.strokeStyle = unlocked ? 'rgba(255, 254, 250, 0.88)' : 'rgba(255, 250, 238, 0.55)';
      ctx.lineWidth = baseW * 0.44;
      ctx.stroke();
    }

    // 4. Lifted curling peeled tail (with separated soft cast shadow!)
    if (p > 0.01) {
      const tip = { x: strand.curTip.x, y: strand.curTip.y + offsetY };
      const midX = (anchor.x + tip.x) * 0.5;
      const midY = (anchor.y + tip.y) * 0.5 - 24 * scaleW;

      // Cast shadow offset downward on the orange flesh
      ctx.beginPath();
      ctx.moveTo(anchor.x, anchor.y + 4);
      ctx.quadraticCurveTo(midX + 6, midY + 26 * scaleW, tip.x + 8, tip.y + 24 * scaleW);
      ctx.strokeStyle = 'rgba(92, 36, 4, 0.24)';
      ctx.lineWidth = baseW * 0.95;
      ctx.stroke();

      // Lifted soft cream ribbon
      ctx.beginPath();
      ctx.moveTo(anchor.x, anchor.y);
      ctx.quadraticCurveTo(midX, midY, tip.x, tip.y);
      ctx.strokeStyle = '#FDF8EC';
      ctx.lineWidth = baseW * 1.02;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = baseW * 0.42;
      ctx.stroke();
    }

    // 5. Soft warm glowing pull-tip bud on every currently unlocked peelable strand
    if (unlocked && !this.completedCurrent) {
      const tip = p > 0.01 ? { x: strand.curTip.x, y: strand.curTip.y + offsetY } : { x: pts[0].x, y: pts[0].y + offsetY };
      const extraPulse = this.pulseChildrenTimer > 0 ? 1.45 : 1.0;
      const rad = (7 + Math.sin(this.elapsed * 4.2 + tip.x * 0.02) * 1.8) * scaleW * extraPulse;
      const g = ctx.createRadialGradient(tip.x, tip.y, 1, tip.x, tip.y, rad * 1.9);
      g.addColorStop(0, 'rgba(255, 253, 245, 0.95)');
      g.addColorStop(0.55, 'rgba(255, 232, 192, 0.55)');
      g.addColorStop(1, 'rgba(255, 220, 165, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, rad * 1.9, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawSmileyGrip(ctx, x, y, isPulling) {
    const scale = Math.max(0.75, this.sliceRect.w / 760);
    const pulse = isPulling ? 1.12 : 1.0 + Math.sin(this.elapsed * 3.8) * 0.06;
    const r = 14.5 * scale * pulse;

    ctx.save();
    ctx.translate(x, y);

    ctx.shadowColor = 'rgba(54, 28, 10, 0.36)';
    ctx.shadowBlur = 9;
    ctx.shadowOffsetY = 3;

    const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.3, r * 0.15, 0, 0, r);
    grad.addColorStop(0, '#FFFDF8');
    grad.addColorStop(0.78, '#F6EBDA');
    grad.addColorStop(1, '#E2CEB0');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.96, r * 1.04, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(130, 94, 62, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Soft peach blush cheeks
    ctx.fillStyle = 'rgba(232, 122, 64, 0.34)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.46, r * 0.14, r * 0.18, r * 0.11, 0, 0, Math.PI * 2);
    ctx.ellipse(r * 0.46, r * 0.14, r * 0.18, r * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2F2017';
    ctx.strokeStyle = '#2F2017';
    ctx.lineCap = 'round';

    if (isPulling) {
      ctx.lineWidth = 1.9 * scale;
      ctx.beginPath();
      ctx.arc(-r * 0.32, -r * 0.08, r * 0.15, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r * 0.32, -r * 0.08, r * 0.15, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, r * 0.08, r * 0.22, 0.14 * Math.PI, 0.86 * Math.PI);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(-r * 0.3, -r * 0.1, r * 0.11, 0, Math.PI * 2);
      ctx.arc(r * 0.3, -r * 0.1, r * 0.11, 0, Math.PI * 2);
      ctx.fill();

      ctx.lineWidth = 1.7 * scale;
      ctx.beginPath();
      ctx.arc(0, r * 0.05, r * 0.19, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();
    }

    ctx.restore();
  }

  _render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);

    // 1. Cozy soft lo-fi walnut wooden tabletop
    this._drawWoodBackground(ctx);

    // Drop-in elastic settle when a fresh tangerine arrives
    let dropOffsetY = 0;
    let dropScale = 1;
    if (this.dropAnim < 1) {
      const t = this.dropAnim;
      const ease = 1 - Math.pow(2, -10 * t);
      const bounce = Math.sin(t * Math.PI * 2.2) * Math.pow(1 - t, 2.2) * 14;
      dropOffsetY = -(1 - ease) * 160 + bounce;
      dropScale = 0.86 + ease * 0.14;
    }

    const cx = this.sliceRect.x + this.sliceRect.w * 0.5;
    const cy = this.sliceRect.y + this.sliceRect.h * 0.5;

    ctx.save();
    ctx.translate(cx, cy + dropOffsetY);
    ctx.scale(dropScale, dropScale);
    ctx.translate(-cx, -cy);

    // 2. Soft grounded ambient contact shadow right beneath the 2D tangerine slice
    ctx.save();
    const shGrad = ctx.createRadialGradient(
      cx + 6,
      cy + this.sliceRect.h * 0.16,
      this.sliceRect.w * 0.12,
      cx + 6,
      cy + this.sliceRect.h * 0.16,
      this.sliceRect.w * 0.56
    );
    shGrad.addColorStop(0, 'rgba(30, 14, 4, 0.58)');
    shGrad.addColorStop(0.65, 'rgba(34, 16, 6, 0.30)');
    shGrad.addColorStop(1, 'rgba(34, 16, 6, 0)');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(
      cx + 6,
      cy + this.sliceRect.h * 0.16,
      this.sliceRect.w * 0.54,
      this.sliceRect.h * 0.44,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();

    // 3. Static ultra-crisp 2D tangerine slice sprite!
    if (this.sliceReady) {
      ctx.save();
      ctx.shadowColor = 'rgba(42, 18, 4, 0.42)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 12;
      ctx.drawImage(
        this.sliceImg,
        this.sliceRect.x,
        this.sliceRect.y,
        this.sliceRect.w,
        this.sliceRect.h
      );
      ctx.restore();
    }

    // Subtle celebratory golden sheen pulse right when peeled 100% clean
    if (this.cleanShine > 0) {
      ctx.save();
      const alpha = Math.sin(this.cleanShine * Math.PI) * 0.24;
      const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, this.sliceRect.w * 0.52);
      g.addColorStop(0, `rgba(255, 236, 186, ${alpha.toFixed(3)})`);
      g.addColorStop(1, 'rgba(255, 220, 150, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, this.sliceRect.w * 0.52, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 4. Draw white pith threads cleanly in bottom-to-top layering order (main -> sub -> small)
    const drawOrder = ['main', 'sub', 'small'];
    for (const tier of drawOrder) {
      for (const s of this.strands) {
        if (!s.peeled && s.tier === tier) {
          this._drawStrand(ctx, s, 0);
        }
      }
    }

    // 5. Cute drawn smiley grip sitting on active / hovered / next ready strand tip
    const focusStrand =
      (this.isDragging && this.activeStrand) ||
      this.strands.find((s) => s.autoPeeling) ||
      this.hoveredStrand ||
      this.strands.find((s) => s.tier === 'small' && this.isStrandUnlocked(s)) ||
      this.strands.find((s) => s.tier === 'sub' && this.isStrandUnlocked(s)) ||
      this.strands.find((s) => s.tier === 'main' && this.isStrandUnlocked(s));

    if (focusStrand && !focusStrand.peeled && !this.completedCurrent) {
      const pts = this._getStrandPxPoints(focusStrand);
      const tip = focusStrand.peelProgress > 0.01 ? focusStrand.curTip : pts[0];
      const isPulling = this.isDragging || focusStrand.autoPeeling;
      this._drawSmileyGrip(ctx, tip.x, tip.y, isPulling);
    }

    ctx.restore();

    // 6. Flying detached ribbons
    for (const f of this.flyingStrands) {
      const alpha = Math.max(0, 1 - f.life / 0.68);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(f.cx, f.cy);
      ctx.rotate(f.rot);
      ctx.scale(alpha, alpha);
      ctx.strokeStyle = '#FFF9EC';
      ctx.lineWidth = f.width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-26, 0);
      ctx.quadraticCurveTo(0, -16, 26, 4);
      ctx.stroke();
      ctx.restore();
    }

    // 7. Soft pith flecks & citrus sparkle particles
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * alpha, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this._raf);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
    window.removeEventListener('resize', this._onResize);
  }
}
