export type MoodId = 'sereno' | 'grato' | 'leve' | 'pensativo' | 'cansado' | 'ansioso';

export type JournalTechniqueId = 'checkin' | 'gratidao' | 'estoico' | 'livre';

export type MeditationModeId =
  | 'body-scan'
  | 'respiracao'
  | 'silencio'
  | 'wim-hof'
  | 'nsdr'
  | 'metta';

export type BreathPatternId =
  | '4-7-8'
  | '2-1'
  | 'quadrada'
  | 'suspiro'
  | 'coerente'
  | 'bhramari';

export type TabId = 'home' | 'journal' | 'meditate' | 'journey' | 'habits';

export interface MoodOption {
  id: MoodId;
  emoji: string;
  label: string;
  tint: string;
}

export interface PromptAnswer {
  id: string;
  question: string;
  answer: string;
}

export interface JournalEntry {
  id: string;
  date: string; // Local YYYY-MM-DD
  createdAt: string; // ISO
  updatedAt: string; // ISO
  mood: MoodId;
  technique: JournalTechniqueId;
  tags: string[];
  prompts: PromptAnswer[];
}

export interface MeditationSession {
  id: string;
  date: string; // Local YYYY-MM-DD
  createdAt: string; // ISO
  mode: MeditationModeId;
  durationMinutes: number;
  breathPattern?: BreathPatternId;
  feelingAfter?: MoodId;
  note?: string;
  manual?: boolean;
}

export type SoundscapePresetId = 'silencio' | 'caverna' | 'chuva' | 'marrom';

export interface AppSettings {
  chimeEnabled: boolean;
  voiceEnabled: boolean;
  soundscapeEnabled: boolean;
  soundscapePreset: SoundscapePresetId;
  soundscapeVolume: number; // 0..1
  voiceVolume: number; // 0..1
  defaultDuration: number;
  preferredBreathPattern: BreathPatternId;
  pinnedMeditationModes: MeditationModeId[];
}

export interface AppData {
  version: number;
  entries: JournalEntry[];
  meditations: MeditationSession[];
  settings: AppSettings;
}
