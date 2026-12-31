import {
  BODY_SCAN_CUES,
  CONFIDENCE_CUES,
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
];

type SpeakingListener = (speaking: boolean) => void;

class VoiceGuide {
  private manifestLoaded = false;
  private availableFiles = new Set<string>();
  private bufferCache = new Map<string, AudioBuffer>();
  private currentSource: AudioBufferSourceNode | null = null;
  private currentAudio: HTMLAudioElement | null = null;
  private speakingListener: SpeakingListener | null = null;
  private isPlaying = false;
  private queue: Array<{
    cueId: string;
    volume: number;
    fallbackText?: string;
    rate?: number;
  }> = [];

  public onSpeakingChange(listener: SpeakingListener | null) {
    this.speakingListener = listener;
  }

  private emitSpeaking(speaking: boolean) {
    this.isPlaying = speaking;
    this.speakingListener?.(speaking);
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

  private async loadBuffer(ctx: AudioContext, file: string): Promise<AudioBuffer | null> {
    const cached = this.bufferCache.get(file);
    if (cached) return cached;
    try {
      const res = await fetch(`./audio/voice/${file}`);
      if (!res.ok) return null;
      const arr = await res.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arr);
      this.bufferCache.set(file, decoded);
      return decoded;
    } catch {
      return null;
    }
  }

  public stop(): void {
    this.queue = [];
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
    if (this.currentAudio) {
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
    this.emitSpeaking(false);
  }

  private flushNext(): void {
    const next = this.queue.shift();
    if (!next) {
      this.emitSpeaking(false);
      return;
    }
    void this.playNow(next.cueId, next);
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

  private speakWithTTS(text: string, volume: number, rate: number): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.flushNext();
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

      utterance.onstart = () => this.emitSpeaking(true);
      utterance.onend = () => this.flushNext();
      utterance.onerror = () => this.flushNext();

      window.speechSynthesis.speak(utterance);
    } catch {
      this.flushNext();
    }
  }

  private async playNow(
    cueId: string,
    options: { volume: number; fallbackText?: string; rate?: number }
  ): Promise<void> {
    const script = VOICE_SCRIPT.find((item) => item.id === cueId);
    const text = options.fallbackText ?? script?.text;
    if (!text) {
      this.flushNext();
      return;
    }

    if (script && this.availableFiles.has(script.file)) {
      const ctx = await ensureAudioReady();
      if (ctx) {
        const buffer = await this.loadBuffer(ctx, script.file);
        if (buffer) {
          try {
            const source = ctx.createBufferSource();
            const gain = ctx.createGain();
            source.buffer = buffer;

            const startAt = ctx.currentTime + 0.08;
            const targetVol = Math.min(1, Math.max(0, options.volume));
            gain.gain.setValueAtTime(0.001, startAt);
            gain.gain.linearRampToValueAtTime(targetVol, startAt + 0.035);

            source.connect(gain);
            gain.connect(ctx.destination);
            source.onended = () => {
              if (this.currentSource === source) {
                this.currentSource = null;
                this.flushNext();
              }
            };
            this.currentSource = source;
            this.emitSpeaking(true);
            source.start(startAt);
            return;
          } catch {
            this.currentSource = null;
          }
        }
      }

      // Fallback HTMLAudioElement if AudioContext decoding isn't available
      try {
        const audio = new Audio(`./audio/voice/${script.file}`);
        audio.preload = 'auto';
        audio.volume = Math.min(1, Math.max(0, options.volume));
        audio.onplay = () => this.emitSpeaking(true);
        audio.onended = () => {
          this.currentAudio = null;
          this.flushNext();
        };
        audio.onerror = () => {
          this.currentAudio = null;
          this.speakWithTTS(text, options.volume, options.rate ?? 0.88);
        };
        this.currentAudio = audio;
        await audio.play();
        return;
      } catch {
        this.currentAudio = null;
      }
    }

    this.speakWithTTS(text, options.volume, options.rate ?? 0.88);
  }

  public async speakCue(
    cueId: string,
    options: { volume: number; fallbackText?: string; rate?: number; queue?: boolean }
  ): Promise<void> {
    if (options.volume <= 0.01) return;
    await this.preloadManifest();

    if (options.queue && this.isPlaying) {
      this.queue.push({
        cueId,
        volume: options.volume,
        fallbackText: options.fallbackText,
        rate: options.rate,
      });
      return;
    }

    this.stop();
    await this.playNow(cueId, options);
  }
}

export const voiceGuide = new VoiceGuide();
