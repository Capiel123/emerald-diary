import {
  BODY_SCAN_CUES,
  CONFIDENCE_CUES,
  EV_CUES,
  HYPNO_CUES,
  MANTRA_SUGGESTIONS,
  METTA_CUES,
  NSDR_CUES,
  ROUTINE_CUES,
  SENSO_CUES,
  WALKING_CUES,
} from '../data/prompts';
import { ensureAudioReady } from './chime';

export interface VoiceCueScript {
  id: string;
  file: string;
  text: string;
}

/**
 * Complete PT-BR script used for guided meditation audio.
 * Pre-generated Gemini TTS MP3 files live in `public/audio/voice/<file>`
 * and are indexed in `public/audio/voice/manifest.json`.
 *
 * Audio playback uses decoded Web Audio AudioBuffers with a small pre-roll
 * offset and an in-memory cache so the opening syllables never clip on mobile.
 * Falls back to HTMLAudioElement or Web Speech API (pt-BR) if unavailable.
 */
export const VOICE_SCRIPT: VoiceCueScript[] = [
  {
    id: 'session-start',
    file: 'session-start.mp3',
    text: 'Encontre uma posição confortável e, se quiser, feche os olhos devagar.',
  },
  {
    id: 'session-end',
    file: 'session-end.mp3',
    text: 'Aos poucos, traga a atenção de volta ao ambiente. Abra os olhos no seu tempo.',
  },
  { id: 'breath-in', file: 'breath-in.mp3', text: 'Inspire.' },
  { id: 'breath-hold', file: 'breath-hold.mp3', text: 'Segure.' },
  { id: 'breath-out', file: 'breath-out.mp3', text: 'Expire devagar.' },
  {
    id: 'wim-start',
    file: 'wim-start.mp3',
    text: 'Comece as respirações profundas. Inspire fundo e solte sem forçar.',
  },
  {
    id: 'wim-hold',
    file: 'wim-hold.mp3',
    text: 'Solte o ar e segure confortável. Quando precisar respirar, toque na tela.',
  },
  {
    id: 'wim-recover',
    file: 'wim-recover.mp3',
    text: 'Inspire fundo e segure por quinze segundos.',
  },
  {
    id: 'wim-done',
    file: 'wim-done.mp3',
    text: 'Rodada concluída. Solte o ar e sinta o corpo em calma.',
  },
  ...BODY_SCAN_CUES.map((cue, idx) => ({
    id: `body-scan-${idx}`,
    file: `body-scan-${idx}.mp3`,
    text: `${cue.area}. ${cue.instruction}`,
  })),
  ...NSDR_CUES.map((cue, idx) => ({
    id: `nsdr-${idx}`,
    file: `nsdr-${idx}.mp3`,
    text: `${cue.area}. ${cue.instruction}`,
  })),
  ...METTA_CUES.map((cue, idx) => ({
    id: `metta-${idx}`,
    file: `metta-${idx}.mp3`,
    text: `${cue.area}. ${cue.instruction}`,
  })),
  ...WALKING_CUES.map((cue, idx) => ({
    id: `walk-${idx}`,
    file: `walk-${idx}.mp3`,
    text: `${cue.area}. ${cue.instruction}`,
  })),
  ...ROUTINE_CUES.map((cue, idx) => ({
    id: `routine-${idx}`,
    file: `routine-${idx}.mp3`,
    text: `${cue.area}. ${cue.instruction}`,
  })),
  ...CONFIDENCE_CUES.map((cue, idx) => ({
    id: `conf-${idx}`,
    file: `conf-${idx}.mp3`,
    text: `${cue.area}. ${cue.instruction}`,
  })),
  ...SENSO_CUES.map((cue, idx) => ({
    id: `senso-${idx}`,
    file: `senso-${idx}.mp3`,
    text: `${cue.area}. ${cue.instruction}`,
  })),
  ...EV_CUES.map((cue, idx) => ({
    id: `ev-${idx}`,
    file: `ev-${idx}.mp3`,
    text: `${cue.area}. ${cue.instruction}`,
  })),
  { id: 'ev-top', file: 'ev-top.mp3', text: 'Em cima.' },
  { id: 'ev-bottom', file: 'ev-bottom.mp3', text: 'Embaixo.' },
  { id: 'ev-feel', file: 'ev-feel.mp3', text: 'Sinta a energia passando pelo corpo.' },
  ...HYPNO_CUES.map((cue, idx) => ({
    id: `hypno-${idx}`,
    file: `hypno-${idx}.mp3`,
    text: `${cue.area}. ${cue.instruction}`,
  })),
  ...MANTRA_SUGGESTIONS.map((phrase, idx) => ({
    id: `mantra-${idx}`,
    file: `mantra-${idx}.mp3`,
    text: phrase,
  })),
];

type SpeakingListener = (speaking: boolean) => void;

class VoiceGuide {
  private manifestLoaded = false;
  private availableFiles = new Set<string>();
  private bufferCache = new Map<string, AudioBuffer>();
  private currentSource: AudioBufferSourceNode | null = null;
  private currentChainNodes: AudioNode[] = [];
  private currentAudio: HTMLAudioElement | null = null;
  private speakingListener: SpeakingListener | null = null;
  private isPlaying = false;
  private playbackToken = 0;
  private gapTimer: number | null = null;
  private unduckTimer: number | null = null;
  private queue: Array<{
    cueId: string;
    volume: number;
    fallbackText?: string;
    rate?: number;
    gapBeforeMs?: number;
  }> = [];

  public onSpeakingChange(listener: SpeakingListener | null) {
    this.speakingListener = listener;
  }

  public isBusy(): boolean {
    return this.isPlaying || this.queue.length > 0 || this.gapTimer !== null;
  }

  private clearTimers(): void {
    if (this.gapTimer !== null) {
      window.clearTimeout(this.gapTimer);
      this.gapTimer = null;
    }
    if (this.unduckTimer !== null) {
      window.clearTimeout(this.unduckTimer);
      this.unduckTimer = null;
    }
  }

  private emitSpeaking(speaking: boolean) {
    this.isPlaying = speaking;
    if (speaking) {
      if (this.unduckTimer !== null) {
        window.clearTimeout(this.unduckTimer);
        this.unduckTimer = null;
      }
      this.speakingListener?.(true);
    } else if (this.queue.length === 0 && this.gapTimer === null) {
      // Gentle release hold so background music doesn't pump between closely spaced phrases
      if (this.unduckTimer !== null) window.clearTimeout(this.unduckTimer);
      this.unduckTimer = window.setTimeout(() => {
        this.unduckTimer = null;
        if (!this.isPlaying && this.queue.length === 0 && this.gapTimer === null) {
          this.speakingListener?.(false);
        }
      }, 1200);
    }
  }

  public async preloadManifest(): Promise<void> {
    if (this.manifestLoaded || typeof window === 'undefined') return;
    this.manifestLoaded = true;
    try {
      const res = await fetch('./audio/voice/manifest.json', { cache: 'no-cache' });
      if (!res.ok) return;
      const json = (await res.json()) as { files?: string[] };
      if (Array.isArray(json.files)) {
        json.files.forEach((f) => this.availableFiles.add(f));
      }
    } catch {
      // No local MP3 manifest — Web Speech API fallback remains active
    }
  }

  /** Pre-decode key cues right before a session starts to eliminate start lag/cutoffs */
  public async preloadCues(cueIds: string[]): Promise<void> {
    await this.preloadManifest();
    const ctx = await ensureAudioReady();
    if (!ctx) return;
    await Promise.all(
      cueIds.map(async (id) => {
        const script = VOICE_SCRIPT.find((item) => item.id === id);
        if (!script || !this.availableFiles.has(script.file)) return;
        await this.loadBuffer(ctx, script.file);
      })
    );
  }

  /**
   * Trims leading/trailing hiss below -42 dB and applies a soft downward expander
   * (< -40 dB attenuated up to -16 dB) to clean quiet pauses across all voice MP3s.
   */
  private cleanVoiceBuffer(ctx: AudioContext, decoded: AudioBuffer): AudioBuffer {
    const sr = decoded.sampleRate;
    const channels = decoded.numberOfChannels;
    const length = decoded.length;
    if (length < 16) return decoded;

    // 1. Compute smoothed 20ms RMS envelope across channels
    const win = Math.max(1, Math.floor(sr * 0.02));
    const halfWin = Math.floor(win / 2);
    const chData: Float32Array[] = [];
    for (let c = 0; c < channels; c += 1) {
      chData.push(decoded.getChannelData(c));
    }

    const prefixSq = new Float64Array(length + 1);
    for (let i = 0; i < length; i += 1) {
      let s = 0;
      for (let c = 0; c < channels; c += 1) {
        const v = chData[c][i];
        s += v * v;
      }
      prefixSq[i + 1] = prefixSq[i] + s / channels;
    }

    const rmsAt = (i: number): number => {
      const a = Math.max(0, i - halfWin);
      const b = Math.min(length, i + halfWin);
      const n = Math.max(1, b - a);
      return Math.sqrt((prefixSq[b] - prefixSq[a]) / n);
    };

    // 2. Trim silence/hiss below -42 dB (0.008), keeping 20ms lead and 55ms tail
    const trimThresh = 0.008;
    let start = 0;
    for (let i = 0; i < length; i += 8) {
      if (rmsAt(i) >= trimThresh) {
        start = Math.max(0, i - Math.floor(sr * 0.02));
        break;
      }
    }
    let end = length;
    for (let i = length - 1; i > start; i -= 8) {
      if (rmsAt(i) >= trimThresh) {
        end = Math.min(length, i + Math.floor(sr * 0.055));
        break;
      }
    }

    const outLen = Math.max(1, end - start);
    const outBuf = ctx.createBuffer(channels, outLen, sr);

    // 3. Soft downward expander below -40 dB (0.01) down to -16 dB (0.158)
    const expThresh = 0.01;
    const minGain = Math.pow(10, -16 / 20); // ~0.1585
    const attackCoeff = 1 - Math.exp(-1 / (sr * 0.015)); // 15ms
    const releaseCoeff = 1 - Math.exp(-1 / (sr * 0.09)); // 90ms

    const gainEnv = new Float32Array(outLen);
    let g = 1.0;
    for (let i = 0; i < outLen; i += 1) {
      const level = rmsAt(start + i);
      let target = 1.0;
      if (level < expThresh) {
        const ratio = Math.max(0, level / expThresh);
        // Smooth quadratic curve from minGain up to 1.0
        target = minGain + (1 - minGain) * (ratio * ratio);
      }
      const coeff = target > g ? attackCoeff : releaseCoeff;
      g += coeff * (target - g);
      gainEnv[i] = g;
    }

    const fadeIn = Math.min(outLen >> 1, Math.floor(sr * 0.018));
    const fadeOut = Math.min(outLen >> 1, Math.floor(sr * 0.045));

    for (let c = 0; c < channels; c += 1) {
      const src = chData[c];
      const dst = outBuf.getChannelData(c);
      for (let i = 0; i < outLen; i += 1) {
        let edge = 1.0;
        if (i < fadeIn) edge = i / fadeIn;
        else if (outLen - 1 - i < fadeOut) edge = (outLen - 1 - i) / fadeOut;
        dst[i] = src[start + i] * gainEnv[i] * edge;
      }
    }

    return outBuf;
  }

  private async loadBuffer(ctx: AudioContext, file: string): Promise<AudioBuffer | null> {
    const cached = this.bufferCache.get(file);
    if (cached) return cached;
    try {
      const res = await fetch(`./audio/voice/${file}`);
      if (!res.ok) return null;
      const arr = await res.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arr);
      const cleaned = this.cleanVoiceBuffer(ctx, decoded);
      this.bufferCache.set(file, cleaned);
      return cleaned;
    } catch {
      return null;
    }
  }

  public stop(): void {
    this.playbackToken += 1;
    this.queue = [];
    this.clearTimers();
    if (this.currentSource) {
      try {
        this.currentSource.onended = null;
        this.currentSource.stop();
        this.currentSource.disconnect();
      } catch {
        // Ignore already-stopped source
      }
      this.currentSource = null;
    }
    if (this.currentChainNodes.length > 0) {
      for (const node of this.currentChainNodes) {
        try {
          node.disconnect();
        } catch {
          // Ignore
        }
      }
      this.currentChainNodes = [];
    }
    if (this.currentAudio) {
      this.currentAudio.onended = null;
      this.currentAudio.onerror = null;
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
      this.currentAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    this.isPlaying = false;
    this.speakingListener?.(false);
  }

  private flushNext(token: number): void {
    if (token !== this.playbackToken) return;
    const next = this.queue.shift();
    if (!next) {
      this.emitSpeaking(false);
      return;
    }
    const gap = Math.max(0, next.gapBeforeMs ?? 0);
    if (gap > 0) {
      // Keep ducking engaged through short inter-cue gaps
      this.isPlaying = false;
      this.gapTimer = window.setTimeout(() => {
        this.gapTimer = null;
        if (token !== this.playbackToken) return;
        void this.playNow(next.cueId, next, token);
      }, gap);
    } else {
      void this.playNow(next.cueId, next, token);
    }
  }

  private pickPortugueseVoice(): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return null;

    const ptBr = voices.filter((v) => v.lang.toLowerCase().startsWith('pt-br'));
    const pool = ptBr.length > 0 ? ptBr : voices.filter((v) => v.lang.toLowerCase().startsWith('pt'));
    if (!pool.length) return null;

    const preferredNames = ['natural', 'neural', 'francisca', 'thalita', 'luciana', 'google', 'maria'];
    for (const key of preferredNames) {
      const match = pool.find((v) => v.name.toLowerCase().includes(key));
      if (match) return match;
    }
    return pool[0];
  }

  private speakWithTTS(text: string, volume: number, rate: number, token: number): void {
    if (token !== this.playbackToken) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.flushNext(token);
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'pt-BR';
      utterance.rate = rate;
      utterance.pitch = 0.96;
      utterance.volume = Math.min(1, Math.max(0, volume));

      const voice = this.pickPortugueseVoice();
      if (voice) utterance.voice = voice;

      utterance.onstart = () => {
        if (token === this.playbackToken) this.emitSpeaking(true);
      };
      utterance.onend = () => this.flushNext(token);
      utterance.onerror = () => this.flushNext(token);

      this.emitSpeaking(true);
      window.speechSynthesis.speak(utterance);
    } catch {
      this.flushNext(token);
    }
  }

  private async playNow(
    cueId: string,
    options: { volume: number; fallbackText?: string; rate?: number },
    token: number
  ): Promise<void> {
    if (token !== this.playbackToken) return;
    const script = VOICE_SCRIPT.find((item) => item.id === cueId);
    const text = options.fallbackText ?? script?.text;
    if (!text) {
      this.flushNext(token);
      return;
    }

    if (script && this.availableFiles.has(script.file)) {
      const ctx = await ensureAudioReady();
      if (token !== this.playbackToken) return;
      if (ctx) {
        const buffer = await this.loadBuffer(ctx, script.file);
        if (token !== this.playbackToken) return;
        if (buffer) {
          try {
            const source = ctx.createBufferSource();
            const highpass = ctx.createBiquadFilter();
            highpass.type = 'highpass';
            highpass.frequency.value = 85;
            highpass.Q.value = 0.7;

            const highshelf = ctx.createBiquadFilter();
            highshelf.type = 'highshelf';
            highshelf.frequency.value = 5500;
            highshelf.gain.value = -3;

            const lowpass = ctx.createBiquadFilter();
            lowpass.type = 'lowpass';
            lowpass.frequency.value = 9000;
            lowpass.Q.value = 0.7;

            const gain = ctx.createGain();
            source.buffer = buffer;

            const startAt = ctx.currentTime + 0.08;
            const endAt = startAt + buffer.duration;
            const targetVol = Math.min(1, Math.max(0, options.volume));
            gain.gain.setValueAtTime(0.0001, startAt);
            gain.gain.linearRampToValueAtTime(targetVol, startAt + 0.025);
            const fadeOutStart = Math.max(startAt + 0.03, endAt - 0.035);
            gain.gain.setValueAtTime(targetVol, fadeOutStart);
            gain.gain.linearRampToValueAtTime(0.0001, endAt);

            source.connect(highpass);
            highpass.connect(highshelf);
            highshelf.connect(lowpass);
            lowpass.connect(gain);
            gain.connect(ctx.destination);

            const chainNodes: AudioNode[] = [highpass, highshelf, lowpass, gain];
            this.currentChainNodes = chainNodes;

            source.onended = () => {
              if (this.currentSource === source) {
                this.currentSource = null;
                this.currentChainNodes = [];
                for (const node of chainNodes) {
                  try {
                    node.disconnect();
                  } catch {
                    // Ignore
                  }
                }
                this.flushNext(token);
              }
            };
            this.currentSource = source;
            this.emitSpeaking(true);
            source.start(startAt);
            return;
          } catch {
            this.currentSource = null;
            this.currentChainNodes = [];
          }
        }
      }

      if (token !== this.playbackToken) return;

      // Fallback HTMLAudioElement if AudioContext decoding isn't available
      try {
        const audio = new Audio(`./audio/voice/${script.file}`);
        audio.preload = 'auto';
        audio.volume = Math.min(1, Math.max(0, options.volume));
        audio.onplay = () => {
          if (token === this.playbackToken) this.emitSpeaking(true);
        };
        audio.onended = () => {
          if (this.currentAudio === audio) {
            this.currentAudio = null;
            this.flushNext(token);
          }
        };
        audio.onerror = () => {
          if (this.currentAudio === audio) {
            this.currentAudio = null;
            this.speakWithTTS(text, options.volume, options.rate ?? 0.88, token);
          }
        };
        this.currentAudio = audio;
        this.emitSpeaking(true);
        await audio.play();
        return;
      } catch {
        this.currentAudio = null;
      }
    }

    this.speakWithTTS(text, options.volume, options.rate ?? 0.88, token);
  }

  public async speakCue(
    cueId: string,
    options: {
      volume: number;
      fallbackText?: string;
      rate?: number;
      queue?: boolean;
      gapBeforeMs?: number;
    }
  ): Promise<void> {
    if (options.volume <= 0.01) return;

    if (options.queue && this.isBusy()) {
      this.queue.push({
        cueId,
        volume: options.volume,
        fallbackText: options.fallbackText,
        rate: options.rate,
        gapBeforeMs: options.gapBeforeMs ?? 1200,
      });
      await this.preloadManifest();
      return;
    }

    this.stop();
    const token = this.playbackToken;
    // Mark busy synchronously BEFORE any await so concurrent calls cannot race
    this.isPlaying = true;
    this.speakingListener?.(true);
    await this.preloadManifest();
    if (token !== this.playbackToken) return;
    await this.playNow(cueId, options, token);
  }

  /**
   * Plays a sequence of cues atomically with natural breathing gaps between them
   * and an optional initial delay so the opening chime rings cleanly first.
   */
  public async speakSequence(
    cueIds: string[],
    options: { volume: number; initialDelayMs?: number; gapMs?: number; rate?: number }
  ): Promise<void> {
    if (options.volume <= 0.01 || cueIds.length === 0) return;

    this.stop();
    const token = this.playbackToken;
    const initialDelay = Math.max(0, options.initialDelayMs ?? 0);
    const gapMs = Math.max(0, options.gapMs ?? 1800);

    // Pre-mark busy synchronously before awaiting manifest/buffer decode
    this.isPlaying = initialDelay === 0;
    this.queue = cueIds.slice(initialDelay > 0 ? 0 : 1).map((id, i) => ({
      cueId: id,
      volume: options.volume,
      rate: options.rate,
      gapBeforeMs: initialDelay > 0 && i === 0 ? 0 : gapMs,
    }));

    await this.preloadManifest();
    if (token !== this.playbackToken) return;

    if (initialDelay > 0) {
      this.gapTimer = window.setTimeout(() => {
        this.gapTimer = null;
        if (token !== this.playbackToken) return;
        this.flushNext(token);
      }, initialDelay);
    } else {
      await this.playNow(cueIds[0], options, token);
    }
  }
}

export const voiceGuide = new VoiceGuide();
