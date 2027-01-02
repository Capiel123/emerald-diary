import type { SoundscapePresetId } from '../types';
import { getSharedAudioContext } from './chime';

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
    description: 'Acordes profundos em estéreo, gotas de água com eco de gruta e harmônicos de cristal.',
  },
  {
    id: 'chuva',
    label: 'Chuva na Mata',
    shortLabel: 'Chuva',
    description: 'Chuva real com gotas individuais em estéreo, folhagem úmida e brisa suave.',
  },
  {
    id: 'marrom',
    label: 'Ruído Marrom',
    shortLabel: 'Marrom',
    description: 'Ruído grave aveludado em estéreo para foco profundo, calma ou sono.',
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
  private duckFilter: BiquadFilterNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private activeNodes: ActiveNodes | null = null;
  private activeTimers: number[] = [];
  private activeIntervals: number[] = [];
  private stopFadeTimer: number | null = null;
  private currentPreset: SoundscapePresetId = 'silencio';
  private isPlaying = false;
  private targetVolume = 0.42;
  private isDucked = false;

  private anchorParam(param: AudioParam, now: number): void {
    const extended = param as AudioParam & { cancelAndHoldAtTime?: (t: number) => void };
    if (typeof extended.cancelAndHoldAtTime === 'function') {
      extended.cancelAndHoldAtTime(now);
    } else {
      const current = param.value;
      param.cancelScheduledValues(now);
      param.setValueAtTime(current, now);
    }
  }

  private ensureContext(): AudioContext | null {
    const shared = getSharedAudioContext();
    if (!shared) return null;
    this.ctx = shared;

    if (!this.masterGain) {
      this.compressor = shared.createDynamicsCompressor();
      this.compressor.threshold.value = -16;
      this.compressor.ratio.value = 3;
      this.compressor.knee.value = 18;
      this.compressor.attack.value = 0.01;
      this.compressor.release.value = 0.25;

      this.duckGain = shared.createGain();
      this.duckGain.gain.value = this.isDucked ? 0.42 : 1;

      this.duckFilter = shared.createBiquadFilter();
      this.duckFilter.type = 'lowpass';
      this.duckFilter.frequency.value = this.isDucked ? 2400 : 20000;
      this.duckFilter.Q.value = 0.5;

      this.masterGain = shared.createGain();
      this.masterGain.gain.value = 0.0001;

      // Chain: preset -> compressor -> duckGain -> duckFilter -> masterGain -> destination
      this.compressor.connect(this.duckGain);
      this.duckGain.connect(this.duckFilter);
      this.duckFilter.connect(this.masterGain);
      this.masterGain.connect(shared.destination);
    }

    if (shared.state === 'suspended') {
      shared.resume().catch(() => undefined);
    }
    return shared;
  }

  private createPanner(ctx: AudioContext, pan: number): AudioNode {
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      return panner;
    }
    return ctx.createGain();
  }

  private addTimeout(fn: () => void, ms: number): number {
    const id = window.setTimeout(() => {
      this.activeTimers = this.activeTimers.filter((t) => t !== id);
      fn();
    }, ms);
    this.activeTimers.push(id);
    return id;
  }

  private addInterval(fn: () => void, ms: number): number {
    const id = window.setInterval(fn, ms);
    this.activeIntervals.push(id);
    return id;
  }

  private clearSchedulers(): void {
    this.activeTimers.forEach((id) => window.clearTimeout(id));
    this.activeTimers = [];
    this.activeIntervals.forEach((id) => window.clearInterval(id));
    this.activeIntervals = [];
  }

  /**
   * Stereo decorrelated impulse response with discrete early reflections
   * and progressive 1-pole lowpass damping to mimic wet stone or forest air.
   */
  private createStereoReverb(
    ctx: AudioContext,
    duration: number,
    decay: number,
    brightness = 0.35
  ): ConvolverNode {
    const sr = ctx.sampleRate;
    const length = Math.max(1, Math.floor(sr * duration));
    const impulse = ctx.createBuffer(2, length, sr);

    const earlyMs = [
      { ms: 14, gain: 0.38 },
      { ms: 29, gain: 0.26 },
      { ms: 47, gain: 0.18 },
    ];

    for (let ch = 0; ch < 2; ch += 1) {
      const data = impulse.getChannelData(ch);
      let lp = 0;

      for (let i = 0; i < length; i += 1) {
        const n = i / length;
        const env = Math.pow(1 - n, decay);
        const raw = (Math.random() * 2 - 1) * env;
        // Progressive high-frequency absorption as the tail evolves
        const coeff = Math.max(0.06, brightness * (1 - n * 0.72));
        lp += coeff * (raw - lp);
        data[i] = lp * 1.45;
      }

      // Inject subtle decorrelated early reflections
      for (let e = 0; e < earlyMs.length; e += 1) {
        const jitter = ch === 0 ? 0 : (e + 1) * 3;
        const idx = Math.floor(((earlyMs[e].ms + jitter) / 1000) * sr);
        if (idx > 0 && idx < length) {
          data[idx] += earlyMs[e].gain * (ch === 0 ? 1 : -0.88);
        }
      }
    }

    const convolver = ctx.createConvolver();
    convolver.buffer = impulse;
    return convolver;
  }

  /**
   * Generates a 2-channel decorrelated noise buffer with a 0.15s linear
   * head/tail crossfade so looping is completely click-free.
   */
  private createStereoNoiseBuffer(
    ctx: AudioContext,
    type: 'white' | 'pink' | 'brown',
    seconds = 5
  ): AudioBuffer {
    const sr = ctx.sampleRate;
    const fadeSamples = Math.floor(sr * 0.15);
    const length = Math.max(fadeSamples * 4, Math.floor(sr * seconds));
    const buffer = ctx.createBuffer(2, length, sr);

    for (let ch = 0; ch < 2; ch += 1) {
      const out = buffer.getChannelData(ch);
      const raw = new Float32Array(length + fadeSamples);

      if (type === 'white') {
        for (let i = 0; i < raw.length; i += 1) {
          raw[i] = Math.random() * 2 - 1;
        }
      } else if (type === 'brown') {
        let last = 0;
        let dc = 0;
        for (let i = 0; i < raw.length; i += 1) {
          const white = Math.random() * 2 - 1;
          // Leaky integrator prevents runaway drift
          last = last * 0.996 + white * 0.045;
          dc = dc * 0.9992 + last * 0.0008;
          raw[i] = Math.max(-1, Math.min(1, (last - dc) * 3.2));
        }
      } else {
        // Paul Kellet pink noise approximation
        let b0 = 0;
        let b1 = 0;
        let b2 = 0;
        let b3 = 0;
        let b4 = 0;
        let b5 = 0;
        let b6 = 0;
        for (let i = 0; i < raw.length; i += 1) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          raw[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
          b6 = white * 0.115926;
        }
      }

      // Copy body
      for (let i = 0; i < length; i += 1) {
        out[i] = raw[i];
      }
      // Crossfade tail overflow into head for seamless loop
      for (let i = 0; i < fadeSamples; i += 1) {
        const t = i / fadeSamples;
        out[i] = raw[length + i] * (1 - t) + raw[i] * t;
      }
    }

    return buffer;
  }

  private scheduleCavernDroplet(ctx: AudioContext, dryDest: AudioNode, reverb: ConvolverNode) {
    const trigger = () => {
      if (!this.isPlaying || this.currentPreset !== 'caverna') return;
      const now = ctx.currentTime;
      const baseFreq = 650 + Math.random() * 500;
      const pan = (Math.random() * 2 - 1) * 0.75;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const panner = this.createPanner(ctx, pan);
      const wet = ctx.createGain();
      wet.gain.value = 0.9;

      // Minnaert bubble upward chirp physics
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.62, now + 0.042);

      const peak = 0.032 + Math.random() * 0.022;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peak, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

      osc.connect(gain);
      gain.connect(panner);
      panner.connect(dryDest);
      panner.connect(wet);
      wet.connect(reverb);

      osc.start(now);
      osc.stop(now + 0.14);

      this.addTimeout(() => {
        osc.disconnect();
        gain.disconnect();
        panner.disconnect();
        wet.disconnect();
      }, 280);

      const nextMs = 2800 + Math.random() * 4400;
      this.addTimeout(trigger, nextMs);
    };

    this.addTimeout(trigger, 1400 + Math.random() * 1800);
  }

  private scheduleCrystalBowl(ctx: AudioContext, dryDest: AudioNode, reverb: ConvolverNode) {
    // D major pentatonic shimmer: D5, E5, F#5, A5, B5, D6
    const scale = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66];

    const trigger = () => {
      if (!this.isPlaying || this.currentPreset !== 'caverna') return;
      const now = ctx.currentTime;
      const freq = scale[Math.floor(Math.random() * scale.length)];
      const pan = (Math.random() * 2 - 1) * 0.65;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const partial = ctx.createOscillator();
      const mainGain = ctx.createGain();
      const partialGain = ctx.createGain();
      const panner = this.createPanner(ctx, pan);
      const wet = ctx.createGain();
      wet.gain.value = 0.85;

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, now);

      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 1.0035, now); // gentle beating

      partial.type = 'sine';
      partial.frequency.setValueAtTime(freq * 2.756, now); // singing bowl partial

      const peak = 0.024 + Math.random() * 0.012;
      mainGain.gain.setValueAtTime(0.0001, now);
      mainGain.gain.linearRampToValueAtTime(peak, now + 0.35);
      mainGain.gain.exponentialRampToValueAtTime(0.0001, now + 5.85);

      partialGain.gain.setValueAtTime(0.0001, now);
      partialGain.gain.linearRampToValueAtTime(peak * 0.12, now + 0.22);
      partialGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);

      osc1.connect(mainGain);
      osc2.connect(mainGain);
      partial.connect(partialGain);
      partialGain.connect(mainGain);
      mainGain.connect(panner);
      panner.connect(dryDest);
      panner.connect(wet);
      wet.connect(reverb);

      osc1.start(now);
      osc2.start(now);
      partial.start(now);
      osc1.stop(now + 6.0);
      osc2.stop(now + 6.0);
      partial.stop(now + 2.8);

      this.addTimeout(() => {
        osc1.disconnect();
        osc2.disconnect();
        partial.disconnect();
        mainGain.disconnect();
        partialGain.disconnect();
        panner.disconnect();
        wet.disconnect();
      }, 6300);

      const nextMs = 7500 + Math.random() * 7500;
      this.addTimeout(trigger, nextMs);
    };

    this.addTimeout(trigger, 3200 + Math.random() * 2600);
  }

  private buildCavernaGraph(ctx: AudioContext, dest: AudioNode): ActiveNodes {
    const oscillators: OscillatorNode[] = [];
    const nodes: AudioNode[] = [];
    const sources: AudioBufferSourceNode[] = [];

    const reverb = this.createStereoReverb(ctx, 3.8, 2.3, 0.28);
    const reverbReturn = ctx.createGain();
    reverbReturn.gain.value = 0.6;
    reverb.connect(reverbReturn);
    reverbReturn.connect(dest);
    nodes.push(reverb, reverbReturn);

    const bus = ctx.createGain();
    bus.gain.value = 0.36;
    bus.connect(dest);
    nodes.push(bus);

    // 1. Sub-bass breathing foundation (55Hz & 110Hz)
    const subBus = ctx.createGain();
    subBus.gain.value = 0.16;
    subBus.connect(bus);
    const subLfo = ctx.createOscillator();
    const subLfoGain = ctx.createGain();
    subLfo.type = 'sine';
    subLfo.frequency.value = 0.055; // ~18s breath cycle
    subLfoGain.gain.value = 0.055;
    subLfo.connect(subLfoGain);
    subLfoGain.connect(subBus.gain);
    subLfo.start();
    oscillators.push(subLfo);
    nodes.push(subBus, subLfoGain);

    [
      { freq: 55.0, pan: -0.14, level: 0.72 },
      { freq: 110.0, pan: 0.14, level: 0.42 },
    ].forEach(({ freq, pan, level }) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const p = this.createPanner(ctx, pan);
      osc.type = 'sine';
      osc.frequency.value = freq;
      g.gain.value = level;
      osc.connect(g);
      g.connect(p);
      p.connect(subBus);
      osc.start();
      oscillators.push(osc);
      nodes.push(g, p);
    });

    // 2. Stereo multi-layer pad routed through two asynchronous lowpass filters
    const filterA = ctx.createBiquadFilter();
    filterA.type = 'lowpass';
    filterA.frequency.value = 440;
    filterA.Q.value = 1.0;

    const filterB = ctx.createBiquadFilter();
    filterB.type = 'lowpass';
    filterB.frequency.value = 460;
    filterB.Q.value = 1.1;

    const lfoA = ctx.createOscillator();
    const lfoAGain = ctx.createGain();
    lfoA.type = 'sine';
    lfoA.frequency.value = 0.045;
    lfoAGain.gain.value = 160; // ~280Hz..600Hz
    lfoA.connect(lfoAGain);
    lfoAGain.connect(filterA.frequency);
    lfoA.start();

    const lfoB = ctx.createOscillator();
    const lfoBGain = ctx.createGain();
    lfoB.type = 'sine';
    lfoB.frequency.value = 0.071;
    lfoBGain.gain.value = 160; // ~300Hz..620Hz
    lfoB.connect(lfoBGain);
    lfoBGain.connect(filterB.frequency);
    lfoB.start();

    const padWet = ctx.createGain();
    padWet.gain.value = 0.55;
    filterA.connect(bus);
    filterB.connect(bus);
    filterA.connect(padWet);
    filterB.connect(padWet);
    padWet.connect(reverb);

    oscillators.push(lfoA, lfoB);
    nodes.push(filterA, filterB, lfoAGain, lfoBGain, padWet);

    const padVoices = [
      { freq: 110.0, pan: -0.55, detune: -5, level: 0.16, type: 'sine' as OscillatorType, f: filterA },
      { freq: 164.81, pan: 0.42, detune: 4, level: 0.14, type: 'triangle' as OscillatorType, f: filterB },
      { freq: 220.0, pan: -0.22, detune: -3, level: 0.12, type: 'sine' as OscillatorType, f: filterA },
      { freq: 246.94, pan: 0.55, detune: 6, level: 0.075, type: 'triangle' as OscillatorType, f: filterB },
      { freq: 277.18, pan: -0.4, detune: -4, level: 0.068, type: 'triangle' as OscillatorType, f: filterA },
      { freq: 329.63, pan: 0.25, detune: 5, level: 0.06, type: 'sine' as OscillatorType, f: filterB },
    ];

    padVoices.forEach((v) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const p = this.createPanner(ctx, v.pan);
      osc.type = v.type;
      osc.frequency.value = v.freq;
      osc.detune.value = v.detune;
      g.gain.value = v.level;
      osc.connect(g);
      g.connect(p);
      p.connect(v.f);
      osc.start();
      oscillators.push(osc);
      nodes.push(g, p);
    });

    // 3. Slow crystalline shimmer (440Hz + 659.25Hz)
    const shimmerGain = ctx.createGain();
    shimmerGain.gain.value = 0.018;
    const shimmerLfo = ctx.createOscillator();
    const shimmerLfoGain = ctx.createGain();
    shimmerLfo.type = 'sine';
    shimmerLfo.frequency.value = 0.045; // ~22s cycle
    shimmerLfoGain.gain.value = 0.016;
    shimmerLfo.connect(shimmerLfoGain);
    shimmerLfoGain.connect(shimmerGain.gain);
    shimmerLfo.start();
    shimmerGain.connect(reverb);
    oscillators.push(shimmerLfo);
    nodes.push(shimmerGain, shimmerLfoGain);

    [
      { freq: 440.0, pan: -0.35 },
      { freq: 659.25, pan: 0.35 },
    ].forEach(({ freq, pan }) => {
      const osc = ctx.createOscillator();
      const p = this.createPanner(ctx, pan);
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.connect(p);
      p.connect(shimmerGain);
      osc.start();
      oscillators.push(osc);
      nodes.push(p);
    });

    // 4. Deep cavern air bed (stereo brown noise lowpass @ 190Hz)
    const airSrc = ctx.createBufferSource();
    airSrc.buffer = this.createStereoNoiseBuffer(ctx, 'brown', 5);
    airSrc.loop = true;
    const airLp = ctx.createBiquadFilter();
    airLp.type = 'lowpass';
    airLp.frequency.value = 190;
    const airGain = ctx.createGain();
    airGain.gain.value = 0.14;
    airSrc.connect(airLp);
    airLp.connect(airGain);
    airGain.connect(bus);
    airSrc.start();
    sources.push(airSrc);
    nodes.push(airLp, airGain);

    // 5. Subterranean droplets & crystal bowls
    this.scheduleCavernDroplet(ctx, bus, reverb);
    this.scheduleCrystalBowl(ctx, bus, reverb);

    return {
      stop: () => {
        oscillators.forEach((o) => {
          try { o.stop(); } catch { /* noop */ }
          o.disconnect();
        });
        sources.forEach((s) => {
          try { s.stop(); } catch { /* noop */ }
          s.disconnect();
        });
        nodes.forEach((n) => {
          try { n.disconnect(); } catch { /* noop */ }
        });
      },
    };
  }

  private buildChuvaGraph(ctx: AudioContext, dest: AudioNode): ActiveNodes {
    const oscillators: OscillatorNode[] = [];
    const sources: AudioBufferSourceNode[] = [];
    const nodes: AudioNode[] = [];

    // Short damp outdoor canopy reverb (1.1s)
    const reverb = this.createStereoReverb(ctx, 1.1, 2.8, 0.42);
    const reverbReturn = ctx.createGain();
    reverbReturn.gain.value = 0.32;
    reverb.connect(reverbReturn);
    reverbReturn.connect(dest);
    nodes.push(reverb, reverbReturn);

    const rainBus = ctx.createGain();
    rainBus.gain.value = 0.72;
    rainBus.connect(dest);
    nodes.push(rainBus);

    // Layer 1 — Distant stereo rain sheet (natural EQ, no harsh TV hiss)
    const pinkSrc = ctx.createBufferSource();
    pinkSrc.buffer = this.createStereoNoiseBuffer(ctx, 'pink', 6);
    pinkSrc.loop = true;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 280;

    const bodyEq = ctx.createBiquadFilter();
    bodyEq.type = 'peaking';
    bodyEq.frequency.value = 420;
    bodyEq.Q.value = 0.8;
    bodyEq.gain.value = 2;

    const antiHiss = ctx.createBiquadFilter();
    antiHiss.type = 'peaking';
    antiHiss.frequency.value = 3600;
    antiHiss.Q.value = 1.1;
    antiHiss.gain.value = -5;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2900;
    lp.Q.value = 0.6;

    const lpLfo = ctx.createOscillator();
    const lpLfoGain = ctx.createGain();
    lpLfo.type = 'sine';
    lpLfo.frequency.value = 0.08;
    lpLfoGain.gain.value = 380;
    lpLfo.connect(lpLfoGain);
    lpLfoGain.connect(lp.frequency);
    lpLfo.start();

    const sheetGain = ctx.createGain();
    sheetGain.gain.value = 0.36;

    const gustLfo = ctx.createOscillator();
    const gustLfoGain = ctx.createGain();
    gustLfo.type = 'sine';
    gustLfo.frequency.value = 0.065;
    gustLfoGain.gain.value = 0.36 * 0.14;
    gustLfo.connect(gustLfoGain);
    gustLfoGain.connect(sheetGain.gain);
    gustLfo.start();

    pinkSrc.connect(hp);
    hp.connect(bodyEq);
    bodyEq.connect(antiHiss);
    antiHiss.connect(lp);
    lp.connect(sheetGain);
    sheetGain.connect(rainBus);
    pinkSrc.start();

    sources.push(pinkSrc);
    oscillators.push(lpLfo, gustLfo);
    nodes.push(hp, bodyEq, antiHiss, lp, lpLfoGain, sheetGain, gustLfoGain);

    // Layer 2 — Wet foliage / warm body (NO tonal drone/oscillator)
    const brownSrc = ctx.createBufferSource();
    brownSrc.buffer = this.createStereoNoiseBuffer(ctx, 'brown', 6);
    brownSrc.loop = true;

    const foliageBp = ctx.createBiquadFilter();
    foliageBp.type = 'bandpass';
    foliageBp.frequency.value = 320;
    foliageBp.Q.value = 0.6;

    const foliageGain = ctx.createGain();
    foliageGain.gain.value = 0.24;

    brownSrc.connect(foliageBp);
    foliageBp.connect(foliageGain);
    foliageGain.connect(rainBus);
    brownSrc.start();

    sources.push(brownSrc);
    nodes.push(foliageBp, foliageGain);

    // Layer 3 — Individual stereo raindrops & leaf drips
    const dropNoiseBuf = this.createStereoNoiseBuffer(ctx, 'white', 0.8);

    const spawnNoiseDrop = (when: number) => {
      const src = ctx.createBufferSource();
      src.buffer = dropNoiseBuf;
      const offset = Math.random() * 0.65;
      const dur = 0.01 + Math.random() * 0.014; // 10..24ms

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1100 + Math.random() * 2700;
      bp.Q.value = 2.8 + Math.random() * 2.7;

      const g = ctx.createGain();
      const peak = 0.014 + Math.random() * 0.034;
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(peak, when + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur);

      const pan = this.createPanner(ctx, (Math.random() * 2 - 1) * 0.88);
      const wet = ctx.createGain();
      wet.gain.value = 0.24;

      src.connect(bp);
      bp.connect(g);
      g.connect(pan);
      pan.connect(rainBus);
      pan.connect(wet);
      wet.connect(reverb);

      src.start(when, offset, dur + 0.01);

      this.addTimeout(() => {
        src.disconnect();
        bp.disconnect();
        g.disconnect();
        pan.disconnect();
        wet.disconnect();
      }, 240);
    };

    const spawnLeafDrip = (when: number) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const pan = this.createPanner(ctx, (Math.random() * 2 - 1) * 0.85);
      const wet = ctx.createGain();
      wet.gain.value = 0.45;

      const f0 = 460 + Math.random() * 520;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f0, when);
      osc.frequency.exponentialRampToValueAtTime(f0 * 1.36, when + 0.022);

      const peak = 0.01 + Math.random() * 0.016;
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(peak, when + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.048);

      osc.connect(g);
      g.connect(pan);
      pan.connect(rainBus);
      pan.connect(wet);
      wet.connect(reverb);

      osc.start(when);
      osc.stop(when + 0.06);

      this.addTimeout(() => {
        osc.disconnect();
        g.disconnect();
        pan.disconnect();
        wet.disconnect();
      }, 260);
    };

    this.addInterval(() => {
      if (!this.isPlaying || this.currentPreset !== 'chuva') return;
      const count = 1 + Math.floor(Math.random() * 3); // 1..3 droplets per 95ms
      for (let i = 0; i < count; i += 1) {
        const when = ctx.currentTime + Math.random() * 0.09;
        if (Math.random() < 0.78) {
          spawnNoiseDrop(when);
        } else {
          spawnLeafDrip(when);
        }
      }
    }, 95);

    return {
      stop: () => {
        oscillators.forEach((o) => {
          try { o.stop(); } catch { /* noop */ }
          o.disconnect();
        });
        sources.forEach((s) => {
          try { s.stop(); } catch { /* noop */ }
          s.disconnect();
        });
        nodes.forEach((n) => {
          try { n.disconnect(); } catch { /* noop */ }
        });
      },
    };
  }

  private buildMarromGraph(ctx: AudioContext, dest: AudioNode): ActiveNodes {
    const src = ctx.createBufferSource();
    src.buffer = this.createStereoNoiseBuffer(ctx, 'brown', 6);
    src.loop = true;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 38;

    const warmPeak = ctx.createBiquadFilter();
    warmPeak.type = 'peaking';
    warmPeak.frequency.value = 135;
    warmPeak.Q.value = 0.8;
    warmPeak.gain.value = 2.5;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 370;
    lp.Q.value = 0.65;

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.045; // ~22s very slow movement
    lfoGain.gain.value = 24;
    lfo.connect(lfoGain);
    lfoGain.connect(lp.frequency);
    lfo.start();

    const bus = ctx.createGain();
    bus.gain.value = 0.78;

    src.connect(hp);
    hp.connect(warmPeak);
    warmPeak.connect(lp);
    lp.connect(bus);
    bus.connect(dest);
    src.start();

    return {
      stop: () => {
        try { src.stop(); } catch { /* noop */ }
        try { lfo.stop(); } catch { /* noop */ }
        src.disconnect();
        lfo.disconnect();
        lfoGain.disconnect();
        hp.disconnect();
        warmPeak.disconnect();
        lp.disconnect();
        bus.disconnect();
      },
    };
  }

  private tearDownActive(): void {
    if (this.stopFadeTimer !== null) {
      window.clearTimeout(this.stopFadeTimer);
      this.stopFadeTimer = null;
    }
    this.clearSchedulers();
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
    if (!ctx || !this.masterGain || !this.compressor) return;

    if (this.isPlaying && this.currentPreset === preset) {
      this.setVolume(this.targetVolume);
      return;
    }

    this.tearDownActive();
    this.currentPreset = preset;
    this.isPlaying = true;

    this.activeNodes =
      preset === 'chuva'
        ? this.buildChuvaGraph(ctx, this.compressor)
        : preset === 'marrom'
          ? this.buildMarromGraph(ctx, this.compressor)
          : this.buildCavernaGraph(ctx, this.compressor);

    const now = ctx.currentTime;
    this.anchorParam(this.masterGain.gain, now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.exponentialRampToValueAtTime(
      Math.max(0.001, this.targetVolume),
      now + 1.4
    );
  }

  public stop(): void {
    this.clearSchedulers();

    if (!this.isPlaying || !this.ctx || !this.masterGain) {
      this.isPlaying = false;
      this.currentPreset = 'silencio';
      this.tearDownActive();
      return;
    }

    const now = this.ctx.currentTime;
    this.anchorParam(this.masterGain.gain, now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

    this.isPlaying = false;
    this.currentPreset = 'silencio';

    const nodesToStop = this.activeNodes;
    this.activeNodes = null;
    if (this.stopFadeTimer !== null) {
      window.clearTimeout(this.stopFadeTimer);
    }
    this.stopFadeTimer = window.setTimeout(() => {
      this.stopFadeTimer = null;
      nodesToStop?.stop();
    }, 700);
  }

  public setVolume(volume: number): void {
    this.targetVolume = Math.min(1, Math.max(0, volume));
    if (!this.isPlaying || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.anchorParam(this.masterGain.gain, now);
    this.masterGain.gain.setTargetAtTime(Math.max(0.0001, this.targetVolume), now, 0.12);
  }

  /** Smoothly lowers and warms ambient music while the guided meditation voice speaks. */
  public setDucked(ducked: boolean): void {
    if (this.isDucked === ducked) return;
    this.isDucked = ducked;
    if (!this.ctx || !this.duckGain) return;
    const now = this.ctx.currentTime;
    const tc = ducked ? 0.3 : 0.85;

    this.anchorParam(this.duckGain.gain, now);
    this.duckGain.gain.setTargetAtTime(ducked ? 0.42 : 1.0, now, tc);

    if (this.duckFilter) {
      this.anchorParam(this.duckFilter.frequency, now);
      this.duckFilter.frequency.setTargetAtTime(ducked ? 2400 : 20000, now, tc);
    }
  }
}

export const soundscape = new EmeraldSoundscape();
