// Cozy lo-fi ASMR Web Audio synthesizer for crisp citrus peeling,
// tiered snaps (small -> sub -> main), locked wooden nudges, unlock chords,
// robot mouth chirps, and tumbling mini-tangerina cascade pops.

class SoundController {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.lastRustle = 0;
    this.lastNudge = 0;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(flag) {
    this.muted = Boolean(flag);
  }

  isMuted() {
    return this.muted;
  }

  // Warm papery-fibrous ASMR tear sound as a white string peels off
  playPeelTick(progress = 0.5, tier = 'small') {
    const nowMs = performance.now();
    if (nowMs - this.lastRustle < 52) return;
    this.lastRustle = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const dur = tier === 'main' ? 0.055 : tier === 'sub' ? 0.042 : 0.03;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    // Pink-ish fibrous crackle envelope
    let b0 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.72 * b0 + 0.28 * white;
      const env = Math.sin((i / bufferSize) * Math.PI);
      const microPop = Math.random() > 0.94 ? 1.85 : 1.0;
      data[i] = b0 * env * 0.36 * microPop;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    const baseF = tier === 'main' ? 1150 : tier === 'sub' ? 1650 : 2300;
    band.frequency.setValueAtTime(baseF + progress * 950, now);
    band.Q.setValueAtTime(2.4, now);

    const gain = ctx.createGain();
    const vol = tier === 'main' ? 0.16 : tier === 'sub' ? 0.12 : 0.095;
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.01);

    src.connect(band);
    band.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  // Soft wooden marimba "tock" when tugging a locked sub-string or main thread early
  playLockedNudge() {
    const nowMs = performance.now();
    if (nowMs - this.lastNudge < 260) return;
    this.lastNudge = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(215, now);
    osc.frequency.exponentialRampToValueAtTime(148, now + 0.085);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  // Juicy satisfying pop + cozy lo-fi kalimba pluck tailored by tier (small -> sub -> main)
  playStrandSnap(tier = 'small', progressIdx = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. Tactile juicy citrus bubble-pop transient
    const popOsc = ctx.createOscillator();
    const popGain = ctx.createGain();
    const popStart = tier === 'main' ? 280 : tier === 'sub' ? 370 : 490;
    popOsc.type = 'sine';
    popOsc.frequency.setValueAtTime(popStart, now);
    popOsc.frequency.exponentialRampToValueAtTime(popStart * 2.15, now + 0.052);

    popGain.gain.setValueAtTime(0.001, now);
    popGain.gain.linearRampToValueAtTime(tier === 'main' ? 0.17 : 0.13, now + 0.008);
    popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    popOsc.connect(popGain);
    popGain.connect(ctx.destination);
    popOsc.start(now);
    popOsc.stop(now + 0.09);

    // 2. Warm cozy lo-fi kalimba / Rhodes harmonic note ascending as you clear tiers
    const scale = [392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 783.99, 880.0];
    const baseNote =
      tier === 'main'
        ? 783.99
        : tier === 'sub'
          ? scale[Math.min(scale.length - 1, 3 + (progressIdx % 4))]
          : scale[Math.min(scale.length - 1, progressIdx % 5)];

    const noteOsc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const noteGain = ctx.createGain();
    const lpf = ctx.createBiquadFilter();

    noteOsc.type = 'triangle';
    noteOsc.frequency.setValueAtTime(baseNote, now + 0.012);
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(baseNote * 2, now + 0.012);

    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(1900, now);

    const decay = tier === 'main' ? 0.55 : tier === 'sub' ? 0.34 : 0.22;
    noteGain.gain.setValueAtTime(0.001, now + 0.012);
    noteGain.gain.linearRampToValueAtTime(tier === 'main' ? 0.14 : 0.095, now + 0.025);
    noteGain.gain.exponentialRampToValueAtTime(0.0005, now + decay);

    noteOsc.connect(lpf);
    overtone.connect(lpf);
    lpf.connect(noteGain);
    noteGain.connect(ctx.destination);

    noteOsc.start(now + 0.012);
    overtone.start(now + 0.012);
    noteOsc.stop(now + decay + 0.02);
    overtone.stop(now + decay + 0.02);
  }

  // Lush warm lo-fi major-9th Rhodes bloom when the entire tangerine is peeled clean (+100 pts!)
  playCompleteChime() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    // Cozy warm lo-fi Fmaj9 -> Cmaj9 arpeggio
    const chord = [349.23, 440.0, 523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, idx) => {
      const t = now + idx * 0.068;
      const osc = ctx.createOscillator();
      const warm = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      warm.type = 'sine';
      warm.frequency.setValueAtTime(freq * 1.003, t); // Gentle lo-fi tape chorus warmth

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2200, t);
      filter.frequency.exponentialRampToValueAtTime(700, t + 0.9);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.088, t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0003, t + 0.92);

      osc.connect(filter);
      warm.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      warm.start(t);
      osc.stop(t + 0.95);
      warm.stop(t + 0.95);
    });
  }

  // Charming retro robotic vocal syllable blips synced to "Next tan-ge-ri-na?"
  playRobotSyllable(pitchOffset = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    const f0 = 215 + pitchOffset * 36;
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.linearRampToValueAtTime(f0 * 1.08, now + 0.09);

    mod.type = 'square';
    mod.frequency.setValueAtTime(42, now);
    modGain.gain.setValueAtTime(15, now);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(920 + pitchOffset * 170, now);
    filter.Q.setValueAtTime(4.2, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.072, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.115);

    mod.connect(modGain);
    modGain.connect(osc.frequency);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    mod.start(now);
    osc.stop(now + 0.125);
    mod.stop(now + 0.125);
  }

  // Rapid playful juicy "bloop-pop" sounds as dozens of mini tangerinas tumble out of Arindom's mouth!
  playTangerinaCascadePop(idx = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const base = 290 + ((idx * 67) % 340);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.85, now + 0.055);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.072);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.078);
  }
}

export const soundFx = new SoundController();
