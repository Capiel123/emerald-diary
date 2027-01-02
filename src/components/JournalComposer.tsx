import { useEffect, useMemo, useRef, useState } from 'react';
import {
  RefreshCw,
  Check,
  X,
  Timer,
  Pause,
  Play,
  RotateCcw,
  Mic,
  MicOff,
  Moon,
} from 'lucide-react';
import type {
  DbtCardData,
  DreamMetaData,
  JournalEntry,
  JournalEntrySection,
  JournalTechniqueId,
  JournalTemplateGroup,
  MoodId,
  PromptAnswer,
} from '../types';
import {
  CONTEXT_TAGS,
  DBT_SKILLS,
  DREAM_STATES,
  JOURNAL_TEMPLATE_GROUPS,
  MOODS,
  TECHNIQUES,
  getTechniqueById,
  getTechniquesByGroup,
  getTemplateGroupById,
} from '../data/prompts';
import {
  clearJournalDraft,
  createId,
  loadJournalDraft,
  normalizeEntrySections,
  saveJournalDraft,
  toLocalDateKey,
} from '../lib/storage';
import { playFinishChime } from '../lib/chime';

interface JournalComposerProps {
  initialMood?: MoodId | null;
  initialGroup?: JournalTemplateGroup | null;
  targetDate?: string | null;
  yearEndYear?: number | null;
  editingEntry?: JournalEntry | null;
  chimeEnabled?: boolean;
  onConsumeInitialGroup?: () => void;
  onConsumeTargetDate?: () => void;
  onSave: (entry: JournalEntry) => void;
  onCancel?: () => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionInstance) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

const DEFAULT_DBT_CARD: DbtCardData = { mood: 3, stress: 2, sleep: 3, skills: [] };
const DEFAULT_DREAM: DreamMetaData = {
  mode: 'acordar',
  title: '',
  atmosphere: '',
  symbols: '',
  states: [],
};

function buildInitialPrompts(techId: JournalTechniqueId): PromptAnswer[] {
  const tech = getTechniqueById(techId);
  return tech.defaultPrompts.map((question, idx) => ({
    id: `p_${techId}_${idx}`,
    question,
    answer: '',
  }));
}

function hydratePromptsForTechnique(
  techId: JournalTechniqueId,
  savedPrompts?: PromptAnswer[]
): PromptAnswer[] {
  const base = buildInitialPrompts(techId);
  if (!Array.isArray(savedPrompts) || savedPrompts.length === 0) return base;

  const matchedSaved = new Set<number>();

  const hydrated = base.map((slot, idx) => {
    // 1. Exact ID match
    let foundIdx = savedPrompts.findIndex(
      (sp, sIdx) => !matchedSaved.has(sIdx) && sp.id === slot.id
    );
    // 2. Trailing numeric index match (e.g. legacy ID format)
    if (foundIdx === -1) {
      foundIdx = savedPrompts.findIndex((sp, sIdx) => {
        if (matchedSaved.has(sIdx) || typeof sp.id !== 'string') return false;
        const match = sp.id.match(/_(\d+)$/);
        return match ? Number(match[1]) === idx : false;
      });
    }
    // 3. Question text match
    if (foundIdx === -1) {
      foundIdx = savedPrompts.findIndex(
        (sp, sIdx) => !matchedSaved.has(sIdx) && sp.question.trim() === slot.question.trim()
      );
    }

    if (foundIdx !== -1) {
      matchedSaved.add(foundIdx);
      const saved = savedPrompts[foundIdx];
      return {
        ...slot,
        question: saved.question || slot.question,
        answer: saved.answer ?? '',
      };
    }

    return slot;
  });

  // Append any extra unmatched legacy prompts so nothing is ever lost when editing
  savedPrompts.forEach((sp, sIdx) => {
    if (!matchedSaved.has(sIdx) && (sp.answer?.trim() || sp.question?.trim())) {
      hydrated.push({
        id: sp.id || `p_${techId}_extra_${sIdx}`,
        question: sp.question,
        answer: sp.answer ?? '',
      });
    }
  });

  return hydrated;
}

function isDreamMetaFilled(dream: DreamMetaData): boolean {
  return Boolean(
    dream.title.trim() ||
      dream.atmosphere.trim() ||
      dream.symbols.trim() ||
      dream.states.length > 0
  );
}

function countFilledPrompts(list?: PromptAnswer[]): number {
  if (!Array.isArray(list)) return 0;
  return list.filter((p) => p.answer.trim().length > 0).length;
}

export default function JournalComposer({
  initialMood,
  initialGroup,
  targetDate,
  yearEndYear,
  editingEntry,
  chimeEnabled = true,
  onConsumeInitialGroup,
  onConsumeTargetDate,
  onSave,
  onCancel,
}: JournalComposerProps) {
  const todayKey = toLocalDateKey();
  const resolvedDate = editingEntry?.date ?? targetDate ?? todayKey;

  const [group, setGroup] = useState<JournalTemplateGroup>(
    editingEntry ? getTechniqueById(editingEntry.technique).group : initialGroup ?? 'livre'
  );
  const [technique, setTechnique] = useState<JournalTechniqueId>(
    editingEntry
      ? editingEntry.technique
      : initialGroup
        ? getTemplateGroupById(initialGroup).defaultTechnique
        : 'checkin'
  );
  const [mood, setMood] = useState<MoodId>(editingEntry?.mood ?? initialMood ?? 'sereno');
  const [tags, setTags] = useState<string[]>(editingEntry?.tags ?? []);
  const [draftByTech, setDraftByTech] = useState<
    Partial<Record<JournalTechniqueId, PromptAnswer[]>>
  >(() => ({
    [editingEntry
      ? editingEntry.technique
      : initialGroup
        ? getTemplateGroupById(initialGroup).defaultTechnique
        : 'checkin']: hydratePromptsForTechnique(
      editingEntry
        ? editingEntry.technique
        : initialGroup
          ? getTemplateGroupById(initialGroup).defaultTechnique
          : 'checkin',
      editingEntry?.prompts
    ),
  }));
  const [promptIndexesByTech, setPromptIndexesByTech] = useState<
    Partial<Record<JournalTechniqueId, number[]>>
  >({});
  const [dbtCard, setDbtCard] = useState<DbtCardData>(
    editingEntry?.dbtCard ?? DEFAULT_DBT_CARD
  );
  const [dbtTouched, setDbtTouched] = useState<boolean>(Boolean(editingEntry?.dbtCard));
  const [dream, setDream] = useState<DreamMetaData>(editingEntry?.dream ?? DEFAULT_DREAM);
  const [dumpRunning, setDumpRunning] = useState(false);
  const [dumpSeconds, setDumpSeconds] = useState(300);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const speechAvailable = Boolean(getSpeechRecognitionCtor());
  const draftHydratedRef = useRef(false);
  const wasEditingRef = useRef(Boolean(editingEntry));
  const speechTechRef = useRef<JournalTechniqueId>(technique);

  useEffect(() => {
    speechTechRef.current = technique;
  }, [technique]);

  // Hydrate persistent draft once on mount (or when exiting edit mode) for matching target date
  useEffect(() => {
    if (editingEntry) {
      wasEditingRef.current = true;
      return;
    }

    const shouldRestore = !draftHydratedRef.current || wasEditingRef.current;
    wasEditingRef.current = false;
    if (!shouldRestore) return;
    draftHydratedRef.current = true;

    const saved = loadJournalDraft();
    if (!saved || saved.targetDate !== resolvedDate) return;

    setGroup(initialGroup ?? saved.group);
    const nextTech = initialGroup
      ? getTemplateGroupById(initialGroup).defaultTechnique
      : saved.technique;
    setTechnique(nextTech);
    setMood(initialMood ?? saved.mood);
    setTags(saved.tags);
    const nextDraftByTech: Partial<Record<JournalTechniqueId, PromptAnswer[]>> = {
      ...saved.draftByTech,
    };
    if (!nextDraftByTech[nextTech]) {
      nextDraftByTech[nextTech] = buildInitialPrompts(nextTech);
    }
    setDraftByTech(nextDraftByTech);
    setPromptIndexesByTech(saved.promptIndexesByTech);
    setDbtCard(saved.dbtCard);
    setDbtTouched(saved.dbtTouched);
    setDream(saved.dream);
    // Intentionally run on mount / edit toggle / targetDate change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingEntry, resolvedDate]);

  useEffect(() => {
    if (initialMood && !editingEntry) setMood(initialMood);
  }, [initialMood, editingEntry]);

  useEffect(() => {
    if (initialGroup && !editingEntry) {
      const nextTech = getTemplateGroupById(initialGroup).defaultTechnique;
      setGroup(initialGroup);
      setTechnique(nextTech);
      setDraftByTech((prev) =>
        prev[nextTech] ? prev : { ...prev, [nextTech]: buildInitialPrompts(nextTech) }
      );
      onConsumeInitialGroup?.();
    }
  }, [initialGroup, editingEntry, onConsumeInitialGroup]);

  // Hydrate ALL sections when editing an existing entry
  useEffect(() => {
    if (!editingEntry) return;
    const sections = normalizeEntrySections(editingEntry);
    const firstTech = sections[0]?.technique ?? editingEntry.technique;

    const nextDraftByTech: Partial<Record<JournalTechniqueId, PromptAnswer[]>> = {};
    let nextDbtCard: DbtCardData = DEFAULT_DBT_CARD;
    let nextDbtTouched = false;
    let nextDream: DreamMetaData = DEFAULT_DREAM;

    for (const sec of sections) {
      nextDraftByTech[sec.technique] = hydratePromptsForTechnique(sec.technique, sec.prompts);
      if (sec.dbtCard) {
        nextDbtCard = {
          mood: sec.dbtCard.mood,
          stress: sec.dbtCard.stress,
          sleep: sec.dbtCard.sleep,
          skills: [...sec.dbtCard.skills],
        };
        nextDbtTouched = true;
      }
      if (sec.dream) {
        nextDream = {
          mode: sec.dream.mode,
          title: sec.dream.title,
          atmosphere: sec.dream.atmosphere,
          symbols: sec.dream.symbols,
          states: [...sec.dream.states],
        };
      }
    }

    if (!nextDraftByTech[firstTech]) {
      nextDraftByTech[firstTech] = buildInitialPrompts(firstTech);
    }

    setGroup(getTechniqueById(firstTech).group);
    setTechnique(firstTech);
    setMood(editingEntry.mood);
    setTags(Array.isArray(editingEntry.tags) ? [...editingEntry.tags] : []);
    setDraftByTech(nextDraftByTech);
    setPromptIndexesByTech({});
    setDbtCard(nextDbtCard);
    setDbtTouched(nextDbtTouched);
    setDream(nextDream);
  }, [editingEntry]);

  // Auto-save draft to localStorage while composing a new entry
  useEffect(() => {
    if (editingEntry || !draftHydratedRef.current) return;

    const hasAnyPromptText = Object.values(draftByTech).some((list) => countFilledPrompts(list) > 0);
    const hasMeaningfulDraft =
      hasAnyPromptText ||
      dbtTouched ||
      isDreamMetaFilled(dream) ||
      tags.length > 0 ||
      mood !== 'sereno';

    if (hasMeaningfulDraft) {
      saveJournalDraft({
        targetDate: resolvedDate,
        group,
        technique,
        mood,
        tags,
        draftByTech,
        promptIndexesByTech,
        dbtCard,
        dbtTouched,
        dream,
        savedAt: new Date().toISOString(),
      });
    } else {
      clearJournalDraft();
    }
  }, [
    editingEntry,
    resolvedDate,
    group,
    technique,
    mood,
    tags,
    draftByTech,
    promptIndexesByTech,
    dbtCard,
    dbtTouched,
    dream,
  ]);

  useEffect(() => {
    if (!dumpRunning) return;
    const id = window.setInterval(() => {
      setDumpSeconds((prev) => {
        if (prev <= 1) {
          setDumpRunning(false);
          if (chimeEnabled) playFinishChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [dumpRunning, chimeEnabled]);

  useEffect(() => {
    return () => recognitionRef.current?.stop();
  }, []);

  const hasFilledContent = (techId: JournalTechniqueId): boolean => {
    if (countFilledPrompts(draftByTech[techId]) > 0) return true;
    if (techId === 'dbt-card' && dbtTouched) return true;
    if (techId === 'sonhos' && isDreamMetaFilled(dream)) return true;
    return false;
  };

  const filledTechs = useMemo(
    () =>
      TECHNIQUES.filter((t) => {
        if (countFilledPrompts(draftByTech[t.id]) > 0) return true;
        if (t.id === 'dbt-card' && dbtTouched) return true;
        if (t.id === 'sonhos' && isDreamMetaFilled(dream)) return true;
        return false;
      }),
    [draftByTech, dbtTouched, dream]
  );

  const filledGroups = useMemo(
    () => new Set<JournalTemplateGroup>(filledTechs.map((t) => t.group)),
    [filledTechs]
  );

  const activeTech = getTechniqueById(technique);
  const activePrompts = draftByTech[technique] ?? buildInitialPrompts(technique);
  const groupTechniques = getTechniquesByGroup(group);
  const isDream = technique === 'sonhos';
  const isDbtCard = technique === 'dbt-card';
  const isYearEnd = technique === 'retrospectiva-ano';
  const isRetroactive = !editingEntry && resolvedDate !== todayKey;

  const ensureTechInitialized = (techId: JournalTechniqueId) => {
    setDraftByTech((prev) =>
      prev[techId] ? prev : { ...prev, [techId]: buildInitialPrompts(techId) }
    );
  };

  const handleSelectGroup = (nextGroup: JournalTemplateGroup) => {
    setGroup(nextGroup);
    const groupTechs = getTechniquesByGroup(nextGroup);
    const alreadyFilledInGroup = groupTechs.find((t) => hasFilledContent(t.id));
    const nextTech =
      alreadyFilledInGroup?.id ?? getTemplateGroupById(nextGroup).defaultTechnique;
    setTechnique(nextTech);
    ensureTechInitialized(nextTech);
    setDumpRunning(false);
    setDumpSeconds(300);
  };

  const handleSelectTechnique = (nextId: JournalTechniqueId) => {
    if (nextId === technique) return;
    setGroup(getTechniqueById(nextId).group);
    setTechnique(nextId);
    ensureTechInitialized(nextId);
    setDumpRunning(false);
    setDumpSeconds(300);
  };

  const handleSwapPrompt = (idx: number) => {
    const pool = activeTech.altPrompts[idx];
    if (!pool || pool.length <= 1) return;
    const currentIndexes = promptIndexesByTech[technique] ?? [];
    const nextIndex = ((currentIndexes[idx] ?? 0) + 1) % pool.length;

    setPromptIndexesByTech((prev) => {
      const copy = [...(prev[technique] ?? [])];
      copy[idx] = nextIndex;
      return { ...prev, [technique]: copy };
    });
    setDraftByTech((prev) => {
      const current = prev[technique] ?? buildInitialPrompts(technique);
      return {
        ...prev,
        [technique]: current.map((item, i) =>
          i === idx ? { ...item, question: pool[nextIndex] } : item
        ),
      };
    });
  };

  const handleAnswerChange = (idx: number, value: string) => {
    setDraftByTech((prev) => {
      const current = prev[technique] ?? buildInitialPrompts(technique);
      return {
        ...prev,
        [technique]: current.map((item, i) => (i === idx ? { ...item, answer: value } : item)),
      };
    });
  };

  const toggleDictation = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;
    const recognition = new Ctor();
    recognition.lang = 'pt-BR';
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((r) => r[0].transcript)
        .join(' ')
        .trim();
      if (!transcript) return;
      const targetTech = speechTechRef.current;
      setDraftByTech((prev) => {
        const current = prev[targetTech] ?? buildInitialPrompts(targetTech);
        return {
          ...prev,
          [targetTech]: current.map((item, idx) =>
            idx === 0
              ? { ...item, answer: item.answer ? `${item.answer} ${transcript}` : transcript }
              : item
          ),
        };
      });
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  const toggleTag = (tag: string) => {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  };

  const resetComposer = () => {
    setTags([]);
    setDraftByTech({ [technique]: buildInitialPrompts(technique) });
    setPromptIndexesByTech({});
    setDbtCard(DEFAULT_DBT_CARD);
    setDbtTouched(false);
    setDream({ ...DEFAULT_DREAM, mode: dream.mode });
    setDumpRunning(false);
    setDumpSeconds(300);
  };

  const handleClearDraft = () => {
    clearJournalDraft();
    setMood('sereno');
    resetComposer();
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const now = new Date().toISOString();

    const buildSection = (techId: JournalTechniqueId): JournalEntrySection => {
      const filledPrompts = (draftByTech[techId] ?? [])
        .map((item) => ({ ...item, answer: item.answer.trim() }))
        .filter((item) => item.answer.length > 0);

      const sec: JournalEntrySection = {
        technique: techId,
        prompts: filledPrompts,
      };
      if (techId === 'dbt-card') {
        sec.dbtCard = { ...dbtCard, skills: [...dbtCard.skills] };
      }
      if (techId === 'sonhos') {
        sec.dream = {
          ...dream,
          title: dream.title.trim(),
          atmosphere: dream.atmosphere.trim(),
          symbols: dream.symbols.trim(),
          states: [...dream.states],
        };
      }
      return sec;
    };

    const collectedSections = filledTechs.map((t) => buildSection(t.id));
    const sections =
      collectedSections.length > 0 ? collectedSections : [buildSection(technique)];

    const primary = sections[0];
    const dbtSection = sections.find((s) => s.dbtCard);
    const dreamSection = sections.find((s) => s.dream);
    const hasYearEnd = sections.some((s) => s.technique === 'retrospectiva-ano');

    onSave({
      id: editingEntry?.id ?? createId('j'),
      date: resolvedDate,
      createdAt: editingEntry?.createdAt ?? now,
      updatedAt: now,
      retroactive: editingEntry?.retroactive ?? (isRetroactive ? true : undefined),
      loggedAt: editingEntry?.loggedAt ?? (isRetroactive ? now : undefined),
      yearEndYear: hasYearEnd
        ? (editingEntry?.yearEndYear ?? yearEndYear ?? new Date().getFullYear())
        : undefined,
      mood,
      technique: primary.technique,
      tags,
      prompts: primary.prompts,
      dbtCard: dbtSection?.dbtCard,
      dream: dreamSection?.dream,
      sections,
    });

    if (!editingEntry) {
      clearJournalDraft();
      if (isRetroactive) onConsumeTargetDate?.();
      resetComposer();
    }
  };

  const dumpDisplay = `${String(Math.floor(dumpSeconds / 60)).padStart(2, '0')}:${String(
    dumpSeconds % 60
  ).padStart(2, '0')}`;

  const draftBadgeLabel = (techId: JournalTechniqueId): string => {
    const tech = getTechniqueById(techId);
    const promptCount = countFilledPrompts(draftByTech[techId]);
    if (techId === 'dbt-card') {
      return promptCount > 0 ? `${tech.shortName} · 0–5 + ${promptCount}` : `${tech.shortName} · 0–5`;
    }
    if (techId === 'sonhos' && isDreamMetaFilled(dream)) {
      return promptCount > 0 ? `${tech.shortName} · ${promptCount + 1}` : tech.shortName;
    }
    return promptCount > 0 ? `${tech.shortName} · ${promptCount}` : tech.shortName;
  };

  const submitLabel = editingEntry
    ? 'Salvar alterações'
    : filledTechs.length > 1
      ? `Guardar página (${filledTechs.length} modos)`
      : 'Guardar página';

  return (
    <form
      className={`glass-card stack-md ${
        isYearEnd
          ? 'glass-card--yearend'
          : isDream
            ? 'glass-card--dream'
            : 'glass-card--emerald'
      }`}
      onSubmit={handleSubmit}
    >
      <div className="row-between">
        <div>
          <p
            className="eyebrow"
            style={{
              marginBottom: 2,
              color: isYearEnd ? '#fde68a' : isDream ? '#7dd3fc' : undefined,
            }}
          >
            {editingEntry
              ? 'Editando página'
              : isYearEnd
                ? `Edição especial · ${yearEndYear ?? new Date().getFullYear()}`
                : isRetroactive
                  ? `Retroativo · ${resolvedDate.split('-').reverse().join('/')}`
                  : 'Nova página'}
          </p>
          <h2 className="section-title row" style={{ gap: 8 }}>
            {isDream && <Moon size={18} color="#93c5fd" />}
            <span>{activeTech.name}</span>
          </h2>
        </div>
        {(onCancel || isRetroactive) && (
          <button
            type="button"
            className="icon-btn"
            aria-label="Cancelar"
            onClick={() => {
              if (onCancel) onCancel();
              else onConsumeTargetDate?.();
            }}
          >
            <X size={18} />
          </button>
        )}
      </div>

      {isRetroactive && (
        <div
          className="prompt-card"
          style={{
            padding: '8px 12px',
            borderColor: 'rgba(125, 211, 252, 0.28)',
            fontSize: '0.78rem',
            color: 'rgba(186, 230, 253, 0.92)',
          }}
        >
          Registrando memória de <strong>{resolvedDate.split('-').reverse().join('/')}</strong> — será marcada como feita depois da data real.
        </div>
      )}

      <div className="pill-row" role="tablist" aria-label="Templates de diário">
        {JOURNAL_TEMPLATE_GROUPS.map((tpl) => {
          const hasGroupContent = filledGroups.has(tpl.id);
          return (
            <button
              key={tpl.id}
              type="button"
              role="tab"
              aria-selected={group === tpl.id}
              className={`pill ${
                group === tpl.id
                  ? tpl.id === 'sonhos'
                    ? 'pill--calm-active'
                    : 'pill--active'
                  : ''
              }`}
              onClick={() => handleSelectGroup(tpl.id)}
            >
              <span>{tpl.name}</span>
              {hasGroupContent && (
                <span
                  className="pill-filled-dot"
                  aria-label="Com conteúdo preenchido"
                />
              )}
            </button>
          );
        })}
      </div>

      {groupTechniques.length > 1 && (
        <div className="submode-row" aria-label="Submodo do template" style={{ marginTop: -4 }}>
          {groupTechniques.map((tech) => {
            const isFilled = hasFilledContent(tech.id);
            return (
              <button
                key={tech.id}
                type="button"
                className={`submode-chip ${technique === tech.id ? 'submode-chip--active' : ''} ${
                  isFilled ? 'submode-chip--filled' : ''
                }`}
                onClick={() => handleSelectTechnique(tech.id)}
              >
                {isFilled && <Check size={11} aria-hidden="true" />}
                <span>{tech.shortName}</span>
                <span className="submode-chip__time">{tech.durationHint}</span>
              </button>
            );
          })}
        </div>
      )}

      <p className="micro-copy" style={{ marginTop: -4 }}>
        {activeTech.description}
      </p>

      {activeTech.hasBrainDumpTimer && (
        <div className="row-between prompt-card" style={{ flexDirection: 'row', padding: '10px 12px' }}>
          <div className="row" style={{ gap: 8 }}>
            <Timer size={16} color="#5eead4" />
            <span style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 600, fontSize: '0.9rem' }}>
              {dumpDisplay}
            </span>
            <span className="micro-copy">fluxo livre</span>
          </div>
          <div className="row" style={{ gap: 6 }}>
            <button type="button" className="swap-btn" onClick={() => setDumpRunning((r) => !r)}>
              {dumpRunning ? <Pause size={12} /> : <Play size={12} />}
              <span>{dumpRunning ? 'Pausar' : '5 min'}</span>
            </button>
            <button
              type="button"
              className="swap-btn"
              aria-label="Reiniciar timer"
              onClick={() => {
                setDumpRunning(false);
                setDumpSeconds(300);
              }}
            >
              <RotateCcw size={12} />
            </button>
          </div>
        </div>
      )}

      <div className="stack-sm">
        <span className="micro-copy" style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>
          Sentimento agora
        </span>
        <div className="mood-strip">
          {MOODS.map((option) => (
            <button
              key={option.id}
              type="button"
              className={`mood-chip ${mood === option.id ? 'mood-chip--active' : ''}`}
              onClick={() => setMood(option.id)}
            >
              <span className="mood-chip__emoji" aria-hidden="true">
                {option.emoji}
              </span>
              <span className="mood-chip__label">{option.label}</span>
            </button>
          ))}
        </div>
      </div>

      {isDbtCard && (
        <div className="stack-md">
          {(
            [
              { key: 'mood', label: 'Humor geral (0 baixo · 5 ótimo)' },
              { key: 'stress', label: 'Estresse / impulso (0 calmo · 5 intenso)' },
              { key: 'sleep', label: 'Qualidade do sono (0 ruim · 5 reparador)' },
            ] as const
          ).map((metric) => (
            <div key={metric.key} className="prompt-card">
              <span className="prompt-card__label">{metric.label}</span>
              <div className="scale-row">
                {[0, 1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    className={`scale-btn ${dbtCard[metric.key] === value ? 'scale-btn--active' : ''}`}
                    onClick={() => {
                      setDbtTouched(true);
                      setDbtCard((prev) => ({ ...prev, [metric.key]: value }));
                    }}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>
          ))}

          <div className="stack-sm">
            <span className="micro-copy">Habilidades usadas hoje</span>
            <div className="tag-wrap">
              {DBT_SKILLS.map((skill) => (
                <button
                  key={skill}
                  type="button"
                  className={`tag-chip ${dbtCard.skills.includes(skill) ? 'tag-chip--active' : ''}`}
                  onClick={() => {
                    setDbtTouched(true);
                    setDbtCard((prev) => ({
                      ...prev,
                      skills: prev.skills.includes(skill)
                        ? prev.skills.filter((s) => s !== skill)
                        : [...prev.skills, skill],
                    }));
                  }}
                >
                  {skill}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {isDream && (
        <div className="stack-sm">
          <div className="pill-row">
            <button
              type="button"
              className={`tag-chip ${dream.mode === 'acordar' ? 'tag-chip--active' : ''}`}
              onClick={() => setDream((prev) => ({ ...prev, mode: 'acordar' }))}
            >
              Ao acordar
            </button>
            <button
              type="button"
              className={`tag-chip ${dream.mode === 'hipnagogico' ? 'tag-chip--active' : ''}`}
              onClick={() => setDream((prev) => ({ ...prev, mode: 'hipnagogico' }))}
            >
              Hipnagógico · Dalí
            </button>
          </div>
          <input
            type="text"
            className="field-input"
            placeholder="Título poético ou místico (opcional)"
            value={dream.title}
            onChange={(e) => setDream((prev) => ({ ...prev, title: e.target.value }))}
          />
          <input
            type="text"
            className="field-input"
            placeholder="Atmosfera / sensação (ex.: neblina azul, pressa suave)"
            value={dream.atmosphere}
            onChange={(e) => setDream((prev) => ({ ...prev, atmosphere: e.target.value }))}
          />
          <input
            type="text"
            className="field-input"
            placeholder="Símbolos recorrentes (ex.: chave, água, escada)"
            value={dream.symbols}
            onChange={(e) => setDream((prev) => ({ ...prev, symbols: e.target.value }))}
          />
          <div className="tag-wrap">
            {DREAM_STATES.map((state) => (
              <button
                key={state}
                type="button"
                className={`tag-chip ${dream.states.includes(state) ? 'tag-chip--active' : ''}`}
                onClick={() =>
                  setDream((prev) => ({
                    ...prev,
                    states: prev.states.includes(state)
                      ? prev.states.filter((s) => s !== state)
                      : [...prev.states, state],
                  }))
                }
              >
                {state}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="stack-sm">
        {activePrompts.map((item, idx) => {
          const canSwap = Boolean(activeTech.altPrompts[idx]?.length > 1);
          const showMic = idx === 0 && (isDream || activeTech.freeform) && speechAvailable;
          return (
            <div key={item.id} className="prompt-card">
              <div className="prompt-card__head">
                <label className="prompt-card__label" htmlFor={`prompt-${technique}-${idx}`}>
                  {item.question}
                </label>
                <div className="row" style={{ gap: 6, flexShrink: 0 }}>
                  {showMic && (
                    <button
                      type="button"
                      className="swap-btn"
                      onClick={toggleDictation}
                      title="Ditar por voz"
                    >
                      {isListening ? <MicOff size={12} /> : <Mic size={12} />}
                      <span>{isListening ? 'Parar' : 'Voz'}</span>
                    </button>
                  )}
                  {canSwap && (
                    <button
                      type="button"
                      className="swap-btn"
                      onClick={() => handleSwapPrompt(idx)}
                      title="Trocar pergunta"
                    >
                      <RefreshCw size={12} />
                      <span>Trocar</span>
                    </button>
                  )}
                </div>
              </div>
              <textarea
                id={`prompt-${technique}-${idx}`}
                className={`field-textarea ${activeTech.freeform ? 'field-textarea--tall' : ''}`}
                placeholder={
                  isDream
                    ? 'Escreva em fluxo livre, antes que o sonho suma...'
                    : activeTech.freeform
                      ? 'Solte o que vier à mente...'
                      : 'Pode ser só uma frase curta...'
                }
                value={item.answer}
                onChange={(e) => handleAnswerChange(idx, e.target.value)}
              />
            </div>
          );
        })}
      </div>

      <div className="stack-sm">
        <span className="micro-copy">Contexto opcional</span>
        <div className="tag-wrap">
          {CONTEXT_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              className={`tag-chip ${tags.includes(tag) ? 'tag-chip--active' : ''}`}
              onClick={() => toggleTag(tag)}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {filledTechs.length > 0 && (
        <div className="draft-tray" aria-label="Modos preenchidos nesta página">
          <div className="row-between" style={{ gap: 8 }}>
            <span className="micro-copy" style={{ color: 'var(--emerald-300)', fontWeight: 600 }}>
              {filledTechs.length === 1
                ? 'Rascunho salvo automaticamente (1 modo)'
                : `Tudo salvo junto nesta página (${filledTechs.length} modos)`}
            </span>
            {!editingEntry && (
              <button
                type="button"
                className="text-link-btn"
                style={{ fontSize: '0.72rem' }}
                onClick={handleClearDraft}
              >
                Limpar
              </button>
            )}
          </div>
          <div className="tag-wrap" style={{ gap: 6 }}>
            {filledTechs.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`draft-chip ${technique === t.id ? 'draft-chip--active' : ''}`}
                onClick={() => handleSelectTechnique(t.id)}
              >
                <Check size={11} aria-hidden="true" />
                <span>{draftBadgeLabel(t.id)}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <button type="submit" className={`btn btn--full ${isDream ? 'btn--calm' : 'btn--emerald'}`}>
        <Check size={18} />
        <span>{submitLabel}</span>
      </button>
      <p className="micro-copy" style={{ textAlign: 'center', marginTop: -4 }}>
        Nenhuma resposta é obrigatória — trocar de aba ou modo não apaga o que você escreveu.
      </p>
    </form>
  );
}
