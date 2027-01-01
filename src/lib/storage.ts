import type {
  AppData,
  BreathPatternId,
  JournalEntry,
  MeditationModeId,
  MeditationSession,
} from '../types';

const STORAGE_KEY = 'emerald-diary:v1';

const DEFAULT_PINNED_MODES: MeditationModeId[] = ['body-scan', 'respiracao', 'silencio'];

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
    pinnedMeditationModes: DEFAULT_PINNED_MODES,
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
const VALID_BREATH_PATTERNS = new Set<BreathPatternId>([
  '4-7-8',
  '2-1',
  'quadrada',
  'suspiro',
  'coerente',
  'bhramari',
]);
const VALID_MEDITATION_MODES = new Set<MeditationModeId>([
  'body-scan',
  'respiracao',
  'silencio',
  'wim-hof',
  'nsdr',
  'metta',
  'caminhada',
  'rotina',
  'confianca',
  'senso',
  'hipnose',
]);

function normalizeSettings(partial?: Partial<AppData['settings']>): AppData['settings'] {
  const merged = {
    ...DEFAULT_DATA.settings,
    ...(partial ?? {}),
  };
  if (!VALID_SOUNDSCAPES.has(merged.soundscapePreset)) {
    merged.soundscapePreset = 'caverna';
  }
  if ((merged.preferredBreathPattern as string) === 'relaxante') {
    merged.preferredBreathPattern = '4-7-8';
  } else if (!VALID_BREATH_PATTERNS.has(merged.preferredBreathPattern)) {
    merged.preferredBreathPattern = 'quadrada';
  }
  const uniquePinned = Array.isArray(merged.pinnedMeditationModes)
    ? Array.from(new Set(merged.pinnedMeditationModes)).filter((id): id is MeditationModeId =>
        VALID_MEDITATION_MODES.has(id as MeditationModeId)
      )
    : [];
  for (const fallback of DEFAULT_PINNED_MODES) {
    if (uniquePinned.length >= 3) break;
    if (!uniquePinned.includes(fallback)) uniquePinned.push(fallback);
  }
  merged.pinnedMeditationModes = uniquePinned.slice(0, 3);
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
