import { useEffect, useRef, useState } from 'react';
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
  getTechniqueById,
  getTechniquesByGroup,
  getTemplateGroupById,
} from '../data/prompts';
import { createId, toLocalDateKey } from '../lib/storage';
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

function buildInitialPrompts(techId: JournalTechniqueId): PromptAnswer[] {
  const tech = getTechniqueById(techId);
  return tech.defaultPrompts.map((question, idx) => ({
    id: `p_${techId}_${idx}`,
    question,
    answer: '',
  }));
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
  const initialTech = editingEntry?.technique ?? 'checkin';
  const [group, setGroup] = useState<JournalTemplateGroup>(
    editingEntry ? getTechniqueById(editingEntry.technique).group : initialGroup ?? 'livre'
  );
  const [technique, setTechnique] = useState<JournalTechniqueId>(
    editingEntry ? initialTech : initialGroup ? getTemplateGroupById(initialGroup).defaultTechnique : initialTech
  );
  const [mood, setMood] = useState<MoodId>(editingEntry?.mood ?? initialMood ?? 'sereno');
  const [tags, setTags] = useState<string[]>(editingEntry?.tags ?? []);
  const [promptIndexes, setPromptIndexes] = useState<number[]>([]);
  const [prompts, setPrompts] = useState<PromptAnswer[]>(() =>
    editingEntry ? editingEntry.prompts : buildInitialPrompts(technique)
  );
  const [dbtCard, setDbtCard] = useState<DbtCardData>(
    editingEntry?.dbtCard ?? { mood: 3, stress: 2, sleep: 3, skills: [] }
  );
  const [dream, setDream] = useState<DreamMetaData>(
    editingEntry?.dream ?? {
      mode: 'acordar',
      title: '',
      atmosphere: '',
      symbols: '',
      states: [],
    }
  );
  const [dumpRunning, setDumpRunning] = useState(false);
  const [dumpSeconds, setDumpSeconds] = useState(300);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const speechAvailable = Boolean(getSpeechRecognitionCtor());

  useEffect(() => {
    if (initialMood && !editingEntry) setMood(initialMood);
  }, [initialMood, editingEntry]);

  useEffect(() => {
    if (initialGroup && !editingEntry) {
      const nextTech = getTemplateGroupById(initialGroup).defaultTechnique;
      setGroup(initialGroup);
      setTechnique(nextTech);
      setPrompts(buildInitialPrompts(nextTech));
      setPromptIndexes([]);
      onConsumeInitialGroup?.();
    }
  }, [initialGroup, editingEntry, onConsumeInitialGroup]);

  useEffect(() => {
    if (editingEntry) {
      setGroup(getTechniqueById(editingEntry.technique).group);
      setTechnique(editingEntry.technique);
      setMood(editingEntry.mood);
      setTags(editingEntry.tags);
      setPrompts(
        editingEntry.prompts.length > 0
          ? editingEntry.prompts
          : buildInitialPrompts(editingEntry.technique)
      );
      setDbtCard(editingEntry.dbtCard ?? { mood: 3, stress: 2, sleep: 3, skills: [] });
      setDream(
        editingEntry.dream ?? {
          mode: 'acordar',
          title: '',
          atmosphere: '',
          symbols: '',
          states: [],
        }
      );
    }
  }, [editingEntry]);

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

  const todayKey = toLocalDateKey();
  const activeTech = getTechniqueById(technique);
  const groupTechniques = getTechniquesByGroup(group);
  const isDream = technique === 'sonhos';
  const isDbtCard = technique === 'dbt-card';
  const isYearEnd = technique === 'retrospectiva-ano';
  const resolvedDate = editingEntry?.date ?? targetDate ?? todayKey;
  const isRetroactive = !editingEntry && resolvedDate !== todayKey;

  const handleSelectGroup = (nextGroup: JournalTemplateGroup) => {
    setGroup(nextGroup);
    const nextTech = getTemplateGroupById(nextGroup).defaultTechnique;
    setTechnique(nextTech);
    setPrompts(buildInitialPrompts(nextTech));
    setPromptIndexes([]);
    setDumpRunning(false);
    setDumpSeconds(300);
  };

  const handleSelectTechnique = (nextId: JournalTechniqueId) => {
    if (nextId === technique) return;
    setTechnique(nextId);
    setPrompts(buildInitialPrompts(nextId));
    setPromptIndexes([]);
    setDumpRunning(false);
    setDumpSeconds(300);
  };

  const handleSwapPrompt = (idx: number) => {
    const pool = activeTech.altPrompts[idx];
    if (!pool || pool.length <= 1) return;
    const nextIndex = ((promptIndexes[idx] ?? 0) + 1) % pool.length;
    setPromptIndexes((prev) => {
      const copy = [...prev];
      copy[idx] = nextIndex;
      return copy;
    });
    setPrompts((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, question: pool[nextIndex] } : item))
    );
  };

  const handleAnswerChange = (idx: number, value: string) => {
    setPrompts((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, answer: value } : item))
    );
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
      setPrompts((prev) =>
        prev.map((item, idx) =>
          idx === 0
            ? { ...item, answer: item.answer ? `${item.answer} ${transcript}` : transcript }
            : item
        )
      );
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

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const now = new Date().toISOString();
    const filledPrompts = prompts
      .map((item) => ({ ...item, answer: item.answer.trim() }))
      .filter((item) => item.answer.length > 0);

    onSave({
      id: editingEntry?.id ?? createId('j'),
      date: resolvedDate,
      createdAt: editingEntry?.createdAt ?? now,
      updatedAt: now,
      retroactive: editingEntry?.retroactive ?? (isRetroactive ? true : undefined),
      loggedAt: editingEntry?.loggedAt ?? (isRetroactive ? now : undefined),
      yearEndYear: isYearEnd ? (editingEntry?.yearEndYear ?? yearEndYear ?? new Date().getFullYear()) : undefined,
      mood,
      technique,
      tags,
      prompts: filledPrompts,
      dbtCard: isDbtCard ? dbtCard : undefined,
      dream: isDream
        ? {
            ...dream,
            title: dream.title.trim(),
            atmosphere: dream.atmosphere.trim(),
            symbols: dream.symbols.trim(),
          }
        : undefined,
    });

    if (!editingEntry) {
      if (isRetroactive) onConsumeTargetDate?.();
      setTags([]);
      setPrompts(buildInitialPrompts(technique));
      setPromptIndexes([]);
      setDumpRunning(false);
      setDumpSeconds(300);
      if (isDbtCard) setDbtCard({ mood: 3, stress: 2, sleep: 3, skills: [] });
      if (isDream) {
        setDream({ mode: dream.mode, title: '', atmosphere: '', symbols: '', states: [] });
      }
    }
  };

  const dumpDisplay = `${String(Math.floor(dumpSeconds / 60)).padStart(2, '0')}:${String(
    dumpSeconds % 60
  ).padStart(2, '0')}`;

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
        {JOURNAL_TEMPLATE_GROUPS.map((tpl) => (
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
            {tpl.name}
          </button>
        ))}
      </div>

      {groupTechniques.length > 1 && (
        <div className="submode-row" aria-label="Submodo do template" style={{ marginTop: -4 }}>
          {groupTechniques.map((tech) => (
            <button
              key={tech.id}
              type="button"
              className={`submode-chip ${technique === tech.id ? 'submode-chip--active' : ''}`}
              onClick={() => handleSelectTechnique(tech.id)}
            >
              <span>{tech.shortName}</span>
              <span className="submode-chip__time">{tech.durationHint}</span>
            </button>
          ))}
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

      {!isDbtCard && !isDream && (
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
      )}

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
                    onClick={() => setDbtCard((prev) => ({ ...prev, [metric.key]: value }))}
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
                  onClick={() =>
                    setDbtCard((prev) => ({
                      ...prev,
                      skills: prev.skills.includes(skill)
                        ? prev.skills.filter((s) => s !== skill)
                        : [...prev.skills, skill],
                    }))
                  }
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
        {prompts.map((item, idx) => {
          const canSwap = Boolean(activeTech.altPrompts[idx]?.length > 1);
          const showMic = idx === 0 && (isDream || activeTech.freeform) && speechAvailable;
          return (
            <div key={item.id} className="prompt-card">
              <div className="prompt-card__head">
                <label className="prompt-card__label" htmlFor={`prompt-${idx}`}>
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
                id={`prompt-${idx}`}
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

      {!isDream && (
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
      )}

      <button type="submit" className={`btn btn--full ${isDream ? 'btn--calm' : 'btn--emerald'}`}>
        <Check size={18} />
        <span>{editingEntry ? 'Salvar alterações' : 'Guardar página'}</span>
      </button>
      <p className="micro-copy" style={{ textAlign: 'center', marginTop: -4 }}>
        Nenhuma resposta é obrigatória — o que você conseguir hoje já basta.
      </p>
    </form>
  );
}
