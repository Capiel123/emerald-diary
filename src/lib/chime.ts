let sharedCtx: AudioContext | null = null;
let isUnlockBound = false;

export function getSharedAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  return sharedCtx;
}

/**
 * Awaits AudioContext resume and primes the mobile audio pipeline with a
 * 1-sample silent buffer so the very start of chimes/TTS never gets clipped.
 */
export async function ensureAudioReady(): Promise<AudioContext | null> {
  const ctx = getSharedAudioContext();
  if (!ctx) return null;

  if (ctx.state === 'suspended') {
    try {
      await ctx.resume();
    } catch {
      return null;
    }
  }

  try {
    const buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
  } catch {
    // Ignore silently
  }

  return ctx;
}

export function bindAudioUnlock(): void {
  if (typeof window === 'undefined' || isUnlockBound) return;
  isUnlockBound = true;

  const unlock = () => {
    void ensureAudioReady();
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('touchstart', unlock);
    window.removeEventListener('keydown', unlock);
  };

  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('touchstart', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
}

interface ToneOptions {
  frequency: number;
  duration: number;
  gainPeak: number;
  delay?: number;
  attack?: number;
  harmonicRatio?: number;
  harmonicGain?: number;
}

function scheduleTone(ctx: AudioContext, options: ToneOptions): void {
  const {
    frequency,
    duration,
    gainPeak,
    delay = 0,
    attack = 0.06,
    harmonicRatio = 2.002,
    harmonicGain = 0.14,
  } = options;

  // 90ms pre-roll avoids clipping the first milliseconds on mobile hardware
  const startAt = ctx.currentTime + 0.09 + delay;
  const endAt = startAt + duration;

  const osc = ctx.createOscillator();
  const harmonic = ctx.createOscillator();
  const gain = ctx.createGain();
  const hGain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(frequency, startAt);

  harmonic.type = 'triangle';
  harmonic.frequency.setValueAtTime(frequency * harmonicRatio, startAt);

  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.linearRampToValueAtTime(gainPeak, startAt + attack);
  gain.gain.exponentialRampToValueAtTime(0.0008, Math.max(startAt + attack + 0.05, endAt - 0.12));
  gain.gain.linearRampToValueAtTime(0, endAt);

  hGain.gain.setValueAtTime(0.0001, startAt);
  hGain.gain.linearRampToValueAtTime(gainPeak * harmonicGain, startAt + Math.min(0.05, attack));
  hGain.gain.exponentialRampToValueAtTime(0.0005, startAt + duration * 0.65);
  hGain.gain.linearRampToValueAtTime(0, startAt + duration * 0.72);

  osc.connect(gain);
  harmonic.connect(hGain);
  hGain.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startAt);
  harmonic.start(startAt);
  osc.stop(endAt + 0.06);
  harmonic.stop(endAt + 0.06);
}

/** Soft singing-bowl chime for meditation start */
export function playStartChime(): void {
  void ensureAudioReady().then((ctx) => {
    if (!ctx) return;
    scheduleTone(ctx, { frequency: 396, duration: 2.5, gainPeak: 0.14, attack: 0.08 });
    scheduleTone(ctx, {
      frequency: 594,
      duration: 2.0,
      gainPeak: 0.05,
      delay: 0.08,
      attack: 0.07,
    });
  });
}

/** Calm harmonic chord for meditation completion */
export function playFinishChime(): void {
  void ensureAudioReady().then((ctx) => {
    if (!ctx) return;
    scheduleTone(ctx, { frequency: 396, duration: 3.0, gainPeak: 0.14, attack: 0.08 });
    scheduleTone(ctx, { frequency: 528, duration: 3.2, gainPeak: 0.095, delay: 0.3, attack: 0.09 });
    scheduleTone(ctx, { frequency: 792, duration: 2.6, gainPeak: 0.038, delay: 0.5, attack: 0.08 });
  });
}

/** Gentle crystal bell for Vipassana / Open Observation intervals */
export function playIntervalChime(): void {
  void ensureAudioReady().then((ctx) => {
    if (!ctx) return;
    scheduleTone(ctx, { frequency: 432, duration: 2.2, gainPeak: 0.1, attack: 0.07 });
    scheduleTone(ctx, { frequency: 648, duration: 1.5, gainPeak: 0.035, delay: 0.06, attack: 0.06 });
  });
}

/** Ultra-soft tick when body scan cue transitions */
export function playSoftCue(): void {
  void ensureAudioReady().then((ctx) => {
    if (!ctx) return;
    scheduleTone(ctx, {
      frequency: 528,
      duration: 0.95,
      gainPeak: 0.045,
      attack: 0.05,
      harmonicGain: 0.08,
    });
  });
}

/** Delicate wooden-like click for digital mala mantra counting */
export function playMalaTick(): void {
  void ensureAudioReady().then((ctx) => {
    if (!ctx) return;
    scheduleTone(ctx, {
      frequency: 660,
      duration: 0.22,
      gainPeak: 0.034,
      attack: 0.015,
      harmonicRatio: 1.5,
      harmonicGain: 0.12,
    });
  });
}

/** Delicate rising crystal chime for unlocked crystals & celebratory taps */
export function playUnlockSparkle(): void {
  void ensureAudioReady().then((ctx) => {
    if (!ctx) return;
    scheduleTone(ctx, { frequency: 528, duration: 1.1, gainPeak: 0.06, attack: 0.04 });
    scheduleTone(ctx, { frequency: 659.25, duration: 1.2, gainPeak: 0.055, delay: 0.08, attack: 0.04 });
    scheduleTone(ctx, { frequency: 792, duration: 1.5, gainPeak: 0.05, delay: 0.16, attack: 0.04 });
    scheduleTone(ctx, { frequency: 1056, duration: 1.8, gainPeak: 0.035, delay: 0.25, attack: 0.04 });
  });
}

/** Ultra-soft pure sine pulse for fast EV wave endpoints (top / bottom) */
export function playEvWavePulse(end: 'top' | 'bottom'): void {
  void ensureAudioReady().then((ctx) => {
    if (!ctx) return;
    scheduleTone(ctx, {
      frequency: end === 'top' ? 528 : 396,
      duration: 0.16,
      gainPeak: 0.024,
      attack: 0.02,
      harmonicGain: 0.04,
    });
  });
}
