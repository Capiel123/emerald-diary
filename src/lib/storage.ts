import type {
  AppData,
  BreathPatternId,
  DbtCardData,
  DreamMetaData,
  JournalEntry,
  JournalEntrySection,
  JournalTechniqueId,
  JournalTemplateGroup,
  MeditationModeId,
  MeditationSession,
  MoodId,
  PromptAnswer,
} from '../types';
import {
  getBreathPatternById,
  getMeditationModeById,
  getMoodById,
  getTechniqueById,
  getTemplateGroupById,
} from '../data/prompts';

const STORAGE_KEY = 'emerald-diary:v1';
const DRAFT_STORAGE_KEY = 'emerald-diary:draft:v1';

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

export interface JournalComposerDraft {
  targetDate: string;
  group: JournalTemplateGroup;
  technique: JournalTechniqueId;
  mood: MoodId;
  tags: string[];
  draftByTech: Partial<Record<JournalTechniqueId, PromptAnswer[]>>;
  promptIndexesByTech: Partial<Record<JournalTechniqueId, number[]>>;
  dbtCard: DbtCardData;
  dbtTouched: boolean;
  dream: DreamMetaData;
  savedAt: string;
}

export function normalizeEntrySections(entry: JournalEntry): JournalEntrySection[] {
  if (Array.isArray(entry.sections) && entry.sections.length > 0) {
    return entry.sections.map((sec) => ({
      technique: sec.technique ?? entry.technique,
      prompts: Array.isArray(sec.prompts)
        ? sec.prompts.filter(
            (p): p is PromptAnswer =>
              Boolean(p) && typeof p.question === 'string' && typeof p.answer === 'string'
          )
        : [],
      ...(sec.dbtCard ? { dbtCard: sec.dbtCard } : {}),
      ...(sec.dream ? { dream: sec.dream } : {}),
    }));
  }

  return [
    {
      technique: entry.technique,
      prompts: Array.isArray(entry.prompts)
        ? entry.prompts.filter(
            (p): p is PromptAnswer =>
              Boolean(p) && typeof p.question === 'string' && typeof p.answer === 'string'
          )
        : [],
      ...(entry.dbtCard ? { dbtCard: entry.dbtCard } : {}),
      ...(entry.dream ? { dream: entry.dream } : {}),
    },
  ];
}

export function loadJournalDraft(): JournalComposerDraft | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<JournalComposerDraft>;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.targetDate !== 'string') {
      return null;
    }
    return {
      targetDate: parsed.targetDate,
      group: parsed.group ?? 'livre',
      technique: parsed.technique ?? 'checkin',
      mood: parsed.mood ?? 'sereno',
      tags: Array.isArray(parsed.tags) ? parsed.tags : [],
      draftByTech:
        parsed.draftByTech && typeof parsed.draftByTech === 'object' ? parsed.draftByTech : {},
      promptIndexesByTech:
        parsed.promptIndexesByTech && typeof parsed.promptIndexesByTech === 'object'
          ? parsed.promptIndexesByTech
          : {},
      dbtCard: parsed.dbtCard ?? { mood: 3, stress: 2, sleep: 3, skills: [] },
      dbtTouched: Boolean(parsed.dbtTouched),
      dream: parsed.dream ?? {
        mode: 'acordar',
        title: '',
        atmosphere: '',
        symbols: '',
        states: [],
      },
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveJournalDraft(draft: JournalComposerDraft): void {
  try {
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function clearJournalDraft(): void {
  try {
    window.localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function toLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getWeekdayName(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return '';
  const dt = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('pt-BR', { weekday: 'long' }).format(dt);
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
  'mantra',
  'ev',
  'trataka',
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

function buildEntryPlainTextSummary(
  entry: JournalEntry,
  sections: JournalEntrySection[]
): string {
  const mood = getMoodById(entry.mood);
  const parts: string[] = [
    `Data: ${entry.date} | Humor: ${mood.label} (${mood.emoji})`,
  ];
  if (entry.tags.length > 0) {
    parts.push(`Tags: ${entry.tags.join(', ')}`);
  }
  for (const sec of sections) {
    const tech = getTechniqueById(sec.technique);
    const group = getTemplateGroupById(tech.group);
    parts.push(`[${group.name} · ${tech.name}]`);
    if (sec.dbtCard) {
      parts.push(
        `DBT Diary Card: humor ${sec.dbtCard.mood}/5, estresse ${sec.dbtCard.stress}/5, sono ${sec.dbtCard.sleep}/5` +
          (sec.dbtCard.skills.length > 0
            ? ` | habilidades: ${sec.dbtCard.skills.join(', ')}`
            : '')
      );
    }
    if (sec.dream) {
      const modeLabel =
        sec.dream.mode === 'hipnagogico'
          ? 'Hipnagógico (Técnica de Dalí)'
          : 'Ao acordar';
      parts.push(`Sonho (${modeLabel})`);
      if (sec.dream.title) parts.push(`Título: ${sec.dream.title}`);
      if (sec.dream.atmosphere) parts.push(`Atmosfera: ${sec.dream.atmosphere}`);
      if (sec.dream.symbols) parts.push(`Símbolos: ${sec.dream.symbols}`);
      if (sec.dream.states.length > 0) parts.push(`Estados: ${sec.dream.states.join(', ')}`);
    }
    for (const p of sec.prompts) {
      if (p.answer.trim()) {
        parts.push(`P: ${p.question}\nR: ${p.answer}`);
      }
    }
  }
  return parts.join('\n');
}

function enrichEntryForExport(entry: JournalEntry) {
  const mood = getMoodById(entry.mood);
  const tech = getTechniqueById(entry.technique);
  const group = getTemplateGroupById(tech.group);
  const sections = normalizeEntrySections(entry);

  const enrichedSections = sections.map((sec) => {
    const sTech = getTechniqueById(sec.technique);
    const sGroup = getTemplateGroupById(sTech.group);
    return {
      technique: sec.technique,
      techniqueName: sTech.name,
      techniqueShortName: sTech.shortName,
      groupId: sGroup.id,
      groupName: sGroup.name,
      prompts: sec.prompts.map((p, idx) => ({
        index: idx + 1,
        id: p.id,
        question: p.question,
        answer: p.answer,
      })),
      ...(sec.dbtCard
        ? {
            dbtCard: {
              ...sec.dbtCard,
              scaleMax: 5,
            },
          }
        : {}),
      ...(sec.dream
        ? {
            dream: {
              ...sec.dream,
              modeLabel:
                sec.dream.mode === 'hipnagogico'
                  ? 'Hipnagógico · Técnica de Dalí'
                  : 'Registro ao acordar',
            },
          }
        : {}),
    };
  });

  return {
    id: entry.id,
    date: entry.date,
    weekday: getWeekdayName(entry.date),
    createdAt: entry.createdAt,
    updatedAt: entry.updatedAt,
    ...(entry.retroactive ? { retroactive: true } : {}),
    ...(entry.loggedAt ? { loggedAt: entry.loggedAt } : {}),
    ...(entry.yearEndYear ? { yearEndYear: entry.yearEndYear } : {}),
    mood: entry.mood,
    moodDetail: {
      id: mood.id,
      label: mood.label,
      emoji: mood.emoji,
    },
    technique: entry.technique,
    techniqueDetail: {
      id: tech.id,
      name: tech.name,
      shortName: tech.shortName,
      groupId: group.id,
      groupName: group.name,
    },
    tags: Array.isArray(entry.tags) ? entry.tags : [],
    prompts: Array.isArray(entry.prompts) ? entry.prompts : [],
    ...(entry.dbtCard ? { dbtCard: entry.dbtCard } : {}),
    ...(entry.dream ? { dream: entry.dream } : {}),
    sectionsCount: enrichedSections.length,
    sections: enrichedSections,
    plainTextSummary: buildEntryPlainTextSummary(entry, sections),
  };
}

function enrichMeditationForExport(session: MeditationSession) {
  const mode = getMeditationModeById(session.mode);
  const feelingAfter = session.feelingAfter ? getMoodById(session.feelingAfter) : null;
  const breathPattern = session.breathPattern ? getBreathPatternById(session.breathPattern) : null;

  return {
    ...session,
    weekday: getWeekdayName(session.date),
    modeName: mode.name,
    modeShortName: mode.shortName,
    ...(breathPattern ? { breathPatternName: breathPattern.name } : {}),
    ...(feelingAfter
      ? {
          feelingAfterDetail: {
            id: feelingAfter.id,
            label: feelingAfter.label,
            emoji: feelingAfter.emoji,
          },
        }
      : {}),
  };
}

export function exportAppData(data: AppData): string {
  const sortedEntries = [...data.entries].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.createdAt.localeCompare(a.createdAt);
  });
  const sortedMeditations = [...data.meditations].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.createdAt.localeCompare(a.createdAt);
  });

  const exportedEntries = sortedEntries.map(enrichEntryForExport);
  const exportedMeditations = sortedMeditations.map(enrichMeditationForExport);

  const moodCounts: Record<string, number> = {};
  const techniqueCounts: Record<string, number> = {};
  const tagCounts: Record<string, number> = {};
  let totalSections = 0;
  let dbtCount = 0;
  let dbtMoodSum = 0;
  let dbtStressSum = 0;
  let dbtSleepSum = 0;

  const journalDates = new Set<string>();
  const allDates = new Set<string>();

  for (const raw of sortedEntries) {
    journalDates.add(raw.date);
    allDates.add(raw.date);
    const moodLabel = getMoodById(raw.mood).label;
    moodCounts[moodLabel] = (moodCounts[moodLabel] ?? 0) + 1;

    for (const tag of raw.tags ?? []) {
      tagCounts[tag] = (tagCounts[tag] ?? 0) + 1;
    }

    const secs = normalizeEntrySections(raw);
    totalSections += secs.length;
    for (const sec of secs) {
      const tech = getTechniqueById(sec.technique);
      techniqueCounts[tech.name] = (techniqueCounts[tech.name] ?? 0) + 1;
      if (sec.dbtCard) {
        dbtCount += 1;
        dbtMoodSum += sec.dbtCard.mood;
        dbtStressSum += sec.dbtCard.stress;
        dbtSleepSum += sec.dbtCard.sleep;
      }
    }
  }

  let totalMeditationMinutes = 0;
  for (const m of sortedMeditations) {
    allDates.add(m.date);
    totalMeditationMinutes += m.durationMinutes ?? 0;
  }

  const orderedDatesDesc = Array.from(allDates).sort((a, b) => b.localeCompare(a));
  const topTags = Object.entries(tagCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([tag, count]) => ({ tag, count }));

  const days = orderedDatesDesc.map((date) => {
    const dayEntries = exportedEntries.filter((e) => e.date === date);
    const dayMeds = exportedMeditations.filter((m) => m.date === date);
    const dayMinutes = dayMeds.reduce((sum, m) => sum + (m.durationMinutes ?? 0), 0);
    const moods = Array.from(new Set(dayEntries.map((e) => e.moodDetail.label)));
    const techniquesUsed = Array.from(
      new Set(
        dayEntries.flatMap((e) => e.sections.map((s) => s.techniqueName))
      )
    );
    return {
      date,
      weekday: getWeekdayName(date),
      journalEntriesCount: dayEntries.length,
      meditationCount: dayMeds.length,
      meditationMinutes: dayMinutes,
      moods,
      techniquesUsed,
      journalEntries: dayEntries,
      meditations: dayMeds,
    };
  });

  const payload = {
    schema: 'emerald-diary-export',
    version: 2,
    app: 'Emerald Diary',
    exportedAt: new Date().toISOString(),
    timezone:
      (typeof Intl !== 'undefined' && Intl.DateTimeFormat().resolvedOptions().timeZone) || 'local',
    aiAnalysisGuide: {
      purpose:
        'Exportação estruturada do diário pessoal Emerald Diary em português brasileiro, pronta para leitura por IAs (análise de padrões emocionais, gatilhos, hábitos e evolução).',
      howToRead:
        'Use `days` para cruzar humor, escrita e meditação dentro do mesmo dia. Use `entries` para ler todas as páginas cronologicamente — cada página pode conter múltiplas `sections` (ex.: Check-in + DBT Diary Card + TCC RPD no mesmo registro), todas com perguntas e respostas completas e `plainTextSummary`.',
      scales: {
        dbtCard: {
          mood: '0 (muito baixo) a 5 (ótimo)',
          stress: '0 (calmo) a 5 (estresse/impulso intenso)',
          sleep: '0 (ruim) a 5 (reparador)',
        },
      },
      techniquesIncluded: [
        'Livre: Check-in Rápido, Brain Dump / Fluxo Livre, 3 Gratidões, Noite Estoica',
        'DBT: Check the Facts (fatos vs suposições) e Diary Card (0–5 + habilidades)',
        'TCC: Registro de Pensamentos Disfuncionais (RPD)',
        'Sombra: Psicologia analítica (padrões e gatilhos)',
        'Sonhos: Registro ao acordar ou hipnagógico (Técnica de Dalí)',
        'Fim de Ano: Retrospectiva anual em 5 perguntas',
      ],
    },
    summary: {
      totalEntries: exportedEntries.length,
      totalJournalDays: journalDates.size,
      totalSections,
      totalMeditations: exportedMeditations.length,
      totalMeditationMinutes,
      dateRange: {
        first: orderedDatesDesc.length > 0 ? orderedDatesDesc[orderedDatesDesc.length - 1] : null,
        last: orderedDatesDesc.length > 0 ? orderedDatesDesc[0] : null,
      },
      moodCounts,
      techniqueCounts,
      topTags,
      dbtAverages:
        dbtCount > 0
          ? {
              count: dbtCount,
              mood: Number((dbtMoodSum / dbtCount).toFixed(2)),
              stress: Number((dbtStressSum / dbtCount).toFixed(2)),
              sleep: Number((dbtSleepSum / dbtCount).toFixed(2)),
            }
          : null,
    },
    days,
    entries: exportedEntries,
    meditations: exportedMeditations,
    settings: data.settings,
  };

  return JSON.stringify(payload, null, 2);
}

function sanitizeImportedPrompt(raw: unknown, fallbackIdx: number, techId: JournalTechniqueId): PromptAnswer | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Partial<PromptAnswer>;
  if (typeof p.question !== 'string' || typeof p.answer !== 'string') return null;
  return {
    id: typeof p.id === 'string' && p.id.trim() ? p.id : `p_${techId}_${fallbackIdx}`,
    question: p.question,
    answer: p.answer,
  };
}

function sanitizeImportedDbtCard(raw: unknown): DbtCardData | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const d = raw as Partial<DbtCardData>;
  return {
    mood: typeof d.mood === 'number' ? d.mood : 3,
    stress: typeof d.stress === 'number' ? d.stress : 2,
    sleep: typeof d.sleep === 'number' ? d.sleep : 3,
    skills: Array.isArray(d.skills) ? d.skills.filter((s): s is string => typeof s === 'string') : [],
  };
}

function sanitizeImportedDream(raw: unknown): DreamMetaData | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const d = raw as Partial<DreamMetaData>;
  return {
    mode: d.mode === 'hipnagogico' ? 'hipnagogico' : 'acordar',
    title: typeof d.title === 'string' ? d.title : '',
    atmosphere: typeof d.atmosphere === 'string' ? d.atmosphere : '',
    symbols: typeof d.symbols === 'string' ? d.symbols : '',
    states: Array.isArray(d.states) ? d.states.filter((s): s is string => typeof s === 'string') : [],
  };
}

function sanitizeImportedEntry(raw: unknown): JournalEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const e = raw as Partial<JournalEntry>;
  if (typeof e.id !== 'string' || typeof e.date !== 'string') return null;
  const technique: JournalTechniqueId = e.technique ?? 'checkin';
  const prompts = Array.isArray(e.prompts)
    ? e.prompts
        .map((p, i) => sanitizeImportedPrompt(p, i, technique))
        .filter((p): p is PromptAnswer => p !== null)
    : [];
  const dbtCard = sanitizeImportedDbtCard(e.dbtCard);
  const dream = sanitizeImportedDream(e.dream);

  let sections: JournalEntrySection[] | undefined;
  if (Array.isArray(e.sections) && e.sections.length > 0) {
    sections = e.sections
      .map((sec) => {
        if (!sec || typeof sec !== 'object') return null;
        const s = sec as Partial<JournalEntrySection>;
        const sTech: JournalTechniqueId = s.technique ?? technique;
        const sPrompts = Array.isArray(s.prompts)
          ? s.prompts
              .map((p, i) => sanitizeImportedPrompt(p, i, sTech))
              .filter((p): p is PromptAnswer => p !== null)
          : [];
        const sDbt = sanitizeImportedDbtCard(s.dbtCard);
        const sDream = sanitizeImportedDream(s.dream);
        const cleanSec: JournalEntrySection = {
          technique: sTech,
          prompts: sPrompts,
          ...(sDbt ? { dbtCard: sDbt } : {}),
          ...(sDream ? { dream: sDream } : {}),
        };
        return cleanSec;
      })
      .filter((s): s is JournalEntrySection => s !== null);
  }

  return {
    id: e.id,
    date: e.date,
    createdAt: typeof e.createdAt === 'string' ? e.createdAt : new Date().toISOString(),
    updatedAt: typeof e.updatedAt === 'string' ? e.updatedAt : new Date().toISOString(),
    ...(e.retroactive ? { retroactive: true } : {}),
    ...(typeof e.loggedAt === 'string' ? { loggedAt: e.loggedAt } : {}),
    ...(typeof e.yearEndYear === 'number' ? { yearEndYear: e.yearEndYear } : {}),
    mood: e.mood ?? 'sereno',
    technique,
    tags: Array.isArray(e.tags) ? e.tags.filter((t): t is string => typeof t === 'string') : [],
    prompts,
    ...(dbtCard ? { dbtCard } : {}),
    ...(dream ? { dream } : {}),
    ...(sections && sections.length > 0 ? { sections } : {}),
  };
}

function sanitizeImportedMeditation(raw: unknown): MeditationSession | null {
  if (!raw || typeof raw !== 'object') return null;
  const m = raw as Partial<MeditationSession>;
  if (typeof m.id !== 'string' || typeof m.date !== 'string') return null;
  return {
    id: m.id,
    date: m.date,
    createdAt: typeof m.createdAt === 'string' ? m.createdAt : new Date().toISOString(),
    mode: m.mode ?? 'body-scan',
    durationMinutes: typeof m.durationMinutes === 'number' ? m.durationMinutes : 5,
    ...(m.breathPattern ? { breathPattern: m.breathPattern } : {}),
    ...(typeof m.mantraText === 'string' ? { mantraText: m.mantraText } : {}),
    ...(typeof m.mantraTarget === 'number' ? { mantraTarget: m.mantraTarget } : {}),
    ...(typeof m.mantraCount === 'number' ? { mantraCount: m.mantraCount } : {}),
    ...(typeof m.intervalMinutes === 'number' ? { intervalMinutes: m.intervalMinutes } : {}),
    ...(m.feelingAfter ? { feelingAfter: m.feelingAfter } : {}),
    ...(typeof m.note === 'string' ? { note: m.note } : {}),
    ...(m.manual ? { manual: true } : {}),
  };
}

export function parseImportedData(raw: string): AppData | null {
  try {
    const parsed = JSON.parse(raw) as Partial<AppData> & { schema?: string };
    if (!parsed || typeof parsed !== 'object') return null;
    if (!Array.isArray(parsed.entries) && !Array.isArray(parsed.meditations)) {
      return null;
    }
    const entries = Array.isArray(parsed.entries)
      ? parsed.entries
          .map(sanitizeImportedEntry)
          .filter((e): e is JournalEntry => e !== null)
      : [];
    const meditations = Array.isArray(parsed.meditations)
      ? parsed.meditations
          .map(sanitizeImportedMeditation)
          .filter((m): m is MeditationSession => m !== null)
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
