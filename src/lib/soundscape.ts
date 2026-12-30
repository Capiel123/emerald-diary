import type { SoundscapePresetId } from '../types';

export interface SoundscapePresetInfo {
  id: SoundscapePresetId;
  label: string;
  shortLabel: string;
  description: string;
}

export const SOUNDSCAPE_PRESETS: SoundscapePresetInfo[] = [
  {
    id: 'caverna',
    label: 'Caverna Esmeralda',
    shortLabel: 'Caverna',
    description: 'Drone grave acolhedor com ressonância suave de cristal.',
  },
  {
    id: 'chuva',
    label: 'Chuva na Mata',
    shortLabel: 'Chuva',
    description: 'Chuva fina e brisa filtrada com eco orgânico contínuo.',
  },
  {
    id: 'silencio',
    label: 'Sem trilha',
    shortLabel: 'Silêncio',
    description: 'Apenas o sino suave e, se desejar, a voz guiada.',
  },
];

interface ActiveNodes {
  stop: () => void;
}

class EmeraldSoundscape {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private duckGain: GainNode | null = null;
  private reverb: ConvolverNode | null = null;
  private activeNodes: ActiveNodes | null = null;
  private chimeTimer: number | null = null;
  private currentPreset: SoundscapePresetId = 'silencio';
  private isPlaying = false;
  private targetVolume = 0.42;
  private isDucked = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.duckGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;
      this.duckGain.gain.value = 1;

      this.reverb = this.createReverb(this.ctx, 3.8, 2.4);
      this.duckGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private createReverb(ctx: AudioContext, duration: number, decay: number): ConvolverNode {
    const length = Math.floor(ctx.sampleRate * duration);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i += 1) {
        const n = i / length;
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - n, decay);
      }
    }
    const convolver = ctx.createConvolver();
    convolver.buffer = impulse;
    return convolver;
  }

  private createNoiseBuffer(ctx: AudioContext, type: 'pink' | 'brown'): AudioBuffer {
    const bufferSize = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = buffer.getChannelData(0);

    if (type === 'brown') {
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i += 1) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 2.8;
      }
    } else {
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < bufferSize; i += 1) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  private scheduleCrystalChime(scaleFreqs: number[], volume: number, minMs: number, maxMs: number) {
    if (this.chimeTimer !== null) {
      window.clearTimeout(this.chimeTimer);
      this.chimeTimer = null;
    }

    const trigger = () => {
      if (!this.isPlaying || !this.ctx || !this.duckGain || !this.reverb) return;
      const now = this.ctx.currentTime;
      const freq = scaleFreqs[Math.floor(Math.random() * scaleFreqs.length)];

      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const overGain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 2.003, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 4.4);

      overGain.gain.setValueAtTime(0.0001, now);
      overGain.gain.exponentialRampToValueAtTime(volume * 0.18, now + 0.05);
      overGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);

      const wet = this.ctx.createGain();
      wet.gain.value = 0.65;

      osc.connect(gain);
      overtone.connect(overGain);
      overGain.connect(gain);

      gain.connect(this.duckGain);
      gain.connect(wet);
      wet.connect(this.reverb);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + 4.6);
      overtone.stop(now + 2.4);

      const nextDelay = minMs + Math.random() * (maxMs - minMs);
      this.chimeTimer = window.setTimeout(trigger, nextDelay);
    };

    this.chimeTimer = window.setTimeout(trigger, 2800 + Math.random() * 2500);
  }

  private buildCavernaGraph(ctx: AudioContext, dest: AudioNode, reverb: ConvolverNode): ActiveNodes {
    const oscillators: OscillatorNode[] = [];
    const lfos: OscillatorNode[] = [];
    const cleanupNodes: AudioNode[] = [];

    const padBus = ctx.createGain();
    padBus.gain.value = 0.28;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 1.2;

    // Very slow breathing modulation on filter cutoff
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.065; // ~15s cycle
    lfoGain.gain.value = 160;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();
    lfos.push(lfo);

    // Warm emerald cavern chord (D major add9 / open fifth feel)
    const freqs = [110.0, 164.81, 220.0, 277.18, 329.63];
    const detunes = [-5, 4, -3, 6, -4];
    const levels = [0.24, 0.16, 0.14, 0.08, 0.07];

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx < 2 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      osc.detune.value = detunes[idx];
      g.gain.value = levels[idx];
      osc.connect(g);
      g.connect(filter);
      osc.start();
      oscillators.push(osc);
      cleanupNodes.push(g);
    });

    // Subtle cavern air / distant water bed
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = this.createNoiseBuffer(ctx, 'brown');
    noiseSrc.loop = true;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.value = 260;

    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.085;

    noiseSrc.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(padBus);
    noiseSrc.start();

    const reverbSend = ctx.createGain();
    reverbSend.gain.value = 0.45;
    filter.connect(padBus);
    filter.connect(reverbSend);
    reverbSend.connect(reverb);

    const reverbReturn = ctx.createGain();
    reverbReturn.gain.value = 0.55;
    reverb.connect(reverbReturn);
    reverbReturn.connect(dest);

    padBus.connect(dest);

    this.scheduleCrystalChime([440, 493.88, 554.37, 659.25, 739.99], 0.042, 7000, 14000);

    return {
      stop: () => {
        oscillators.forEach((o) => {
          try { o.stop(); } catch { /* noop */ }
          o.disconnect();
        });
        lfos.forEach((o) => {
          try { o.stop(); } catch { /* noop */ }
          o.disconnect();
        });
        try { noiseSrc.stop(); } catch { /* noop */ }
        noiseSrc.disconnect();
        cleanupNodes.forEach((n) => n.disconnect());
        filter.disconnect();
        noiseFilter.disconnect();
        noiseGain.disconnect();
        padBus.disconnect();
        reverbSend.disconnect();
        reverbReturn.disconnect();
        try { reverb.disconnect(); } catch { /* noop */ }
      },
    };
  }

  private buildChuvaGraph(ctx: AudioContext, dest: AudioNode, reverb: ConvolverNode): ActiveNodes {
    const rainBus = ctx.createGain();
    rainBus.gain.value = 0.46;

    // Gentle high-mid rain patter
    const pinkSrc = ctx.createBufferSource();
    pinkSrc.buffer = this.createNoiseBuffer(ctx, 'pink');
    pinkSrc.loop = true;

    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 1150;
    band.Q.value = 0.5;

    const pinkGain = ctx.createGain();
    pinkGain.gain.value = 0.28;

    // Warm wind / canopy rustle
    const brownSrc = ctx.createBufferSource();
    brownSrc.buffer = this.createNoiseBuffer(ctx, 'brown');
    brownSrc.loop = true;

    const low = ctx.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 340;

    const brownGain = ctx.createGain();
    brownGain.gain.value = 0.24;

    const windLfo = ctx.createOscillator();
    const windLfoGain = ctx.createGain();
    windLfo.type = 'sine';
    windLfo.frequency.value = 0.09;
    windLfoGain.gain.value = 110;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(low.frequency);
    windLfo.start();

    // Very soft grounding drone so rain feels cozy and warm
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.value = 130.81;
    subGain.gain.value = 0.025;
    subOsc.connect(subGain);
    subGain.connect(rainBus);
    subOsc.start();

    pinkSrc.connect(band);
    band.connect(pinkGain);
    pinkGain.connect(rainBus);

    brownSrc.connect(low);
    low.connect(brownGain);
    brownGain.connect(rainBus);

    const reverbReturn = ctx.createGain();
    reverbReturn.gain.value = 0.35;
    reverb.connect(reverbReturn);
    reverbReturn.connect(dest);

    rainBus.connect(dest);

    this.scheduleCrystalChime([523.25, 587.33, 659.25, 783.99], 0.026, 9500, 17500);

    return {
      stop: () => {
        try { pinkSrc.stop(); } catch { /* noop */ }
        try { brownSrc.stop(); } catch { /* noop */ }
        try { windLfo.stop(); } catch { /* noop */ }
        try { subOsc.stop(); } catch { /* noop */ }
        pinkSrc.disconnect();
        brownSrc.disconnect();
        windLfo.disconnect();
        subOsc.disconnect();
        band.disconnect();
        low.disconnect();
        pinkGain.disconnect();
        brownGain.disconnect();
        subGain.disconnect();
        rainBus.disconnect();
        reverbReturn.disconnect();
        try { reverb.disconnect(); } catch { /* noop */ }
      },
    };
  }

  private tearDownActive() {
    if (this.chimeTimer !== null) {
      window.clearTimeout(this.chimeTimer);
      this.chimeTimer = null;
    }
    if (this.activeNodes) {
      this.activeNodes.stop();
      this.activeNodes = null;
    }
  }

  public start(preset: SoundscapePresetId, volume: number): void {
    this.targetVolume = Math.min(1, Math.max(0, volume));

    if (preset === 'silencio') {
      this.stop();
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.duckGain || !this.reverb) return;

    if (this.isPlaying && this.currentPreset === preset) {
      this.setVolume(this.targetVolume);
      return;
    }

    this.tearDownActive();
    this.currentPreset = preset;
    this.isPlaying = true;

    this.activeNodes =
      preset === 'chuva'
        ? this.buildChuvaGraph(ctx, this.duckGain, this.reverb)
        : this.buildCavernaGraph(ctx, this.duckGain, this.reverb);

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.exponentialRampToValueAtTime(
      Math.max(0.001, this.targetVolume),
      now + 1.4
    );
  }

  public stop(): void {
    if (!this.isPlaying || !this.ctx || !this.masterGain) {
      this.isPlaying = false;
      this.currentPreset = 'silencio';
      this.tearDownActive();
      return;
    }

    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

    this.isPlaying = false;
    this.currentPreset = 'silencio';

    const nodesToStop = this.activeNodes;
    this.activeNodes = null;
    if (this.chimeTimer !== null) {
      window.clearTimeout(this.chimeTimer);
      this.chimeTimer = null;
    }

    window.setTimeout(() => {
      nodesToStop?.stop();
    }, 700);
  }

  public setVolume(volume: number): void {
    this.targetVolume = Math.min(1, Math.max(0, volume));
    if (!this.isPlaying || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(Math.max(0.0001, this.targetVolume), now, 0.12);
  }

  /** Smoothly lowers ambient music while the guided meditation voice speaks. */
  public setDucked(ducked: boolean): void {
    if (this.isDucked === ducked) return;
    this.isDucked = ducked;
    if (!this.ctx || !this.duckGain) return;
    const now = this.ctx.currentTime;
    this.duckGain.gain.cancelScheduledValues(now);
    this.duckGain.gain.setTargetAtTime(ducked ? 0.36 : 1.0, now, ducked ? 0.18 : 0.45);
  }
}

export const soundscape = new EmeraldSoundscape();
