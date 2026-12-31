export type MoodId = 'sereno' | 'grato' | 'leve' | 'pensativo' | 'cansado' | 'ansioso';

export type JournalTemplateGroup = 'livre' | 'dbt' | 'tcc' | 'sombra' | 'sonhos';

export type JournalTechniqueId =
  | 'checkin'
  | 'gratidao'
  | 'estoico'
  | 'livre'
  | 'dbt-facts'
  | 'dbt-card'
  | 'tcc-rpd'
  | 'sombra'
  | 'sonhos';

export type MeditationModeId =
  | 'body-scan'
  | 'respiracao'
  | 'silencio'
  | 'wim-hof'
  | 'nsdr'
  | 'metta'
  | 'mantra'
  | 'ev'
  | 'trataka'
  | 'caminhada'
  | 'rotina'
  | 'confianca'
  | 'senso';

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

export interface DbtCardData {
  mood: number; // 0-5
  stress: number; // 0-5
  sleep: number; // 0-5
  skills: string[];
}

export interface DreamMetaData {
  mode: 'acordar' | 'hipnagogico';
  title: string;
  atmosphere: string;
  symbols: string;
  states: string[];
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
  dbtCard?: DbtCardData;
  dream?: DreamMetaData;
}

export interface MeditationSession {
  id: string;
  date: string; // Local YYYY-MM-DD
  createdAt: string; // ISO
  mode: MeditationModeId;
  durationMinutes: number;
  breathPattern?: BreathPatternId;
  mantraText?: string;
  mantraTarget?: number;
  mantraCount?: number;
  intervalMinutes?: number;
  feelingAfter?: MoodId;
  note?: string;
  manual?: boolean;
}

export type SoundscapePresetId = 'silencio' | 'caverna' | 'chuva' | 'marrom';

export interface AppSettings {
  chimeEnabled: boolean;
  voiceEnabled: boolean;
  hapticsEnabled?: boolean;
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
