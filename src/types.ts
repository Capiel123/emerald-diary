export type MoodId = 'sereno' | 'grato' | 'leve' | 'pensativo' | 'cansado' | 'ansioso';

export type JournalTechniqueId = 'checkin' | 'gratidao' | 'estoico' | 'livre';

export type MeditationModeId = 'body-scan' | 'respiracao' | 'silencio';

export type BreathPatternId = 'quadrada' | 'relaxante';

export type TabId = 'home' | 'journal' | 'meditate' | 'habits';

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

export interface AppSettings {
  chimeEnabled: boolean;
  defaultDuration: number;
  preferredBreathPattern: BreathPatternId;
}

export interface AppData {
  version: number;
  entries: JournalEntry[];
  meditations: MeditationSession[];
  settings: AppSettings;
}
