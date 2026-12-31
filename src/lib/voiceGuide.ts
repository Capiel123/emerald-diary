import { BODY_SCAN_CUES, METTA_CUES, NSDR_CUES } from '../data/prompts';

export interface VoiceCueScript {
  id: string;
  file: string;
  text: string;
}

/**
 * Complete PT-BR script used for guided meditation audio.
 * Pre-generated MP3 files live in `public/audio/voice/<file>` and are
 * indexed in `public/audio/voice/manifest.json`.
 * For any cue without an MP3, the app falls back to Web Speech API (pt-BR).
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
  {
    id: 'breath-in',
    file: 'breath-in.mp3',
    text: 'Inspire.',
  },
  {
    id: 'breath-hold',
    file: 'breath-hold.mp3',
    text: 'Segure.',
  },
  {
    id: 'breath-out',
    file: 'breath-out.mp3',
    text: 'Expire devagar.',
  },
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
];

type SpeakingListener = (speaking: boolean) => void;

class VoiceGuide {
  private manifestLoaded = false;
  private availableFiles = new Set<string>();
  private currentAudio: HTMLAudioElement | null = null;
  private speakingListener: SpeakingListener | null = null;

  public onSpeakingChange(listener: SpeakingListener | null) {
    this.speakingListener = listener;
  }

  private emitSpeaking(speaking: boolean) {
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

  public stop(): void {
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
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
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
      utterance.onend = () => this.emitSpeaking(false);
      utterance.onerror = () => this.emitSpeaking(false);

      window.speechSynthesis.speak(utterance);
    } catch {
      this.emitSpeaking(false);
    }
  }

  public async speakCue(
    cueId: string,
    options: { volume: number; fallbackText?: string; rate?: number }
  ): Promise<void> {
    if (options.volume <= 0.01) return;
    await this.preloadManifest();

    const script = VOICE_SCRIPT.find((item) => item.id === cueId);
    const text = options.fallbackText ?? script?.text;
    if (!text) return;

    this.stop();

    if (script && this.availableFiles.has(script.file)) {
      try {
        const audio = new Audio(`./audio/voice/${script.file}`);
        audio.volume = Math.min(1, Math.max(0, options.volume));
        audio.onplay = () => this.emitSpeaking(true);
        audio.onended = () => {
          this.currentAudio = null;
          this.emitSpeaking(false);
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
}

export const voiceGuide = new VoiceGuide();
