let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => undefined);
  }
  return sharedCtx;
}

function playTone(
  frequency: number,
  duration: number,
  gainPeak: number,
  delay = 0
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const harmonic = ctx.createOscillator();
  const gain = ctx.createGain();
  const harmonicGain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(frequency, now);

  harmonic.type = 'triangle';
  harmonic.frequency.setValueAtTime(frequency * 2.002, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  harmonicGain.gain.setValueAtTime(0.0001, now);
  harmonicGain.gain.exponentialRampToValueAtTime(gainPeak * 0.16, now + 0.03);
  harmonicGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.65);

  osc.connect(gain);
  harmonic.connect(harmonicGain);
  harmonicGain.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  harmonic.start(now);
  osc.stop(now + duration + 0.05);
  harmonic.stop(now + duration + 0.05);
}

/** Soft singing-bowl chime for meditation start */
export function playStartChime(): void {
  playTone(396, 2.2, 0.14, 0);
  playTone(594, 1.8, 0.05, 0.05);
}

/** Calm dual-chime chord for meditation completion */
export function playFinishChime(): void {
  playTone(396, 2.8, 0.15, 0);
  playTone(528, 3.2, 0.1, 0.28);
  playTone(792, 2.6, 0.04, 0.42);
}

/** Ultra-soft tick when body scan cue transitions */
export function playSoftCue(): void {
  playTone(528, 0.9, 0.045, 0);
}

/** Delicate rising crystal chime for unlocked crystals & celebratory taps */
export function playUnlockSparkle(): void {
  playTone(528, 1.1, 0.06, 0);
  playTone(659.25, 1.2, 0.055, 0.08);
  playTone(792, 1.5, 0.05, 0.16);
  playTone(1056, 1.8, 0.035, 0.25);
}
