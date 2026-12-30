import type { AppData, JournalEntry, MeditationSession } from '../types';

const STORAGE_KEY = 'emerald-diary:v1';

export const DEFAULT_DATA: AppData = {
  version: 1,
  entries: [],
  meditations: [],
  settings: {
    chimeEnabled: true,
    voiceEnabled: true,
    soundscapeEnabled: false,
    soundscapePreset: 'caverna',
    soundscapeVolume: 0.42,
    voiceVolume: 0.9,
    defaultDuration: 5,
    preferredBreathPattern: 'quadrada',
  },
};

export function toLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDateLong(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(dt);
}

export function formatDateShort(dateKey: string): string {
  const today = toLocalDateKey();
  if (dateKey === today) return 'Hoje';
  const yesterdayDt = new Date();
  yesterdayDt.setDate(yesterdayDt.getDate() - 1);
  if (dateKey === toLocalDateKey(yesterdayDt)) return 'Ontem';

  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
  }).format(dt);
}

export function formatTime(iso: string): string {
  const dt = new Date(iso);
  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(dt);
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

const VALID_SOUNDSCAPES = new Set(['silencio', 'caverna', 'chuva', 'marrom']);

function normalizeSettings(partial?: Partial<AppData['settings']>): AppData['settings'] {
  const merged = {
    ...DEFAULT_DATA.settings,
    ...(partial ?? {}),
  };
  if (!VALID_SOUNDSCAPES.has(merged.soundscapePreset)) {
    merged.soundscapePreset = 'caverna';
  }
  return merged;
}

export function loadAppData(): AppData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DATA;
    const parsed = JSON.parse(raw) as Partial<AppData>;
    return {
      version: 1,
      entries: Array.isArray(parsed.entries) ? parsed.entries : [],
      meditations: Array.isArray(parsed.meditations) ? parsed.meditations : [],
      settings: normalizeSettings(parsed.settings),
    };
  } catch {
    return DEFAULT_DATA;
  }
}

export function saveAppData(data: AppData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage quota or private browsing fallback — keep app usable in memory
  }
}

export function exportAppData(data: AppData): string {
  return JSON.stringify(data, null, 2);
}

export function parseImportedData(raw: string): AppData | null {
  try {
    const parsed = JSON.parse(raw) as Partial<AppData>;
    if (!parsed || typeof parsed !== 'object') return null;
    const entries = Array.isArray(parsed.entries) ? (parsed.entries as JournalEntry[]) : [];
    const meditations = Array.isArray(parsed.meditations)
      ? (parsed.meditations as MeditationSession[])
      : [];
    return {
      version: 1,
      entries,
      meditations,
      settings: normalizeSettings(parsed.settings),
    };
  } catch {
    return null;
  }
}
