import { useEffect, useState } from 'react';
import { RefreshCw, Check, X } from 'lucide-react';
import type { JournalEntry, JournalTechniqueId, MoodId, PromptAnswer } from '../types';
import {
  CONTEXT_TAGS,
  MOODS,
  TECHNIQUES,
  getTechniqueById,
} from '../data/prompts';
import { createId, toLocalDateKey } from '../lib/storage';

interface JournalComposerProps {
  initialMood?: MoodId | null;
  editingEntry?: JournalEntry | null;
  onSave: (entry: JournalEntry) => void;
  onCancel?: () => void;
}

export default function JournalComposer({
  initialMood,
  editingEntry,
  onSave,
  onCancel,
}: JournalComposerProps) {
  const [technique, setTechnique] = useState<JournalTechniqueId>(
    editingEntry?.technique ?? 'checkin'
  );
  const [mood, setMood] = useState<MoodId>(
    editingEntry?.mood ?? initialMood ?? 'sereno'
  );
  const [tags, setTags] = useState<string[]>(editingEntry?.tags ?? []);
  const [promptIndexes, setPromptIndexes] = useState<number[]>([0, 0, 0]);
  const [prompts, setPrompts] = useState<PromptAnswer[]>(() => {
    if (editingEntry) return editingEntry.prompts;
    const tech = getTechniqueById('checkin');
    return tech.defaultPrompts.map((q, idx) => ({
      id: `p_${idx}`,
      question: q,
      answer: '',
    }));
  });

  useEffect(() => {
    if (initialMood && !editingEntry) {
      setMood(initialMood);
    }
  }, [initialMood, editingEntry]);

  useEffect(() => {
    if (editingEntry) {
      setTechnique(editingEntry.technique);
      setMood(editingEntry.mood);
      setTags(editingEntry.tags);
      setPrompts(editingEntry.prompts);
    }
  }, [editingEntry]);

  const activeTech = getTechniqueById(technique);

  const handleSelectTechnique = (nextId: JournalTechniqueId) => {
    if (nextId === technique) return;
    setTechnique(nextId);
    const nextTech = getTechniqueById(nextId);
    const nextIndexes = nextTech.defaultPrompts.map(() => 0);
    setPromptIndexes(nextIndexes);
    setPrompts((prev) =>
      nextTech.defaultPrompts.map((question, idx) => ({
        id: `p_${nextId}_${idx}`,
        question,
        answer: prev[idx]?.answer ?? '',
      }))
    );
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

    const entry: JournalEntry = {
      id: editingEntry?.id ?? createId('j'),
      date: editingEntry?.date ?? toLocalDateKey(),
      createdAt: editingEntry?.createdAt ?? now,
      updatedAt: now,
      mood,
      technique,
      tags,
      prompts: filledPrompts,
    };

    onSave(entry);

    if (!editingEntry) {
      setTags([]);
      setPrompts(
        activeTech.defaultPrompts.map((question, idx) => ({
          id: `p_${technique}_${idx}`,
          question,
          answer: '',
        }))
      );
      setPromptIndexes(activeTech.defaultPrompts.map(() => 0));
    }
  };

  return (
    <form className="glass-card glass-card--emerald stack-md" onSubmit={handleSubmit}>
      <div className="row-between">
        <div>
          <p className="eyebrow" style={{ marginBottom: 2 }}>
            {editingEntry ? 'Editando página' : 'Nova página'}
          </p>
          <h2 className="section-title">{activeTech.name}</h2>
        </div>
        {onCancel && (
          <button type="button" className="icon-btn" aria-label="Cancelar" onClick={onCancel}>
            <X size={18} />
          </button>
        )}
      </div>

      <div className="pill-row" role="tablist" aria-label="Técnicas de diário">
        {TECHNIQUES.map((tech) => (
          <button
            key={tech.id}
            type="button"
            role="tab"
            aria-selected={technique === tech.id}
            className={`pill ${technique === tech.id ? 'pill--active' : ''}`}
            onClick={() => handleSelectTechnique(tech.id)}
          >
            <span>{tech.shortName}</span>
            <span style={{ opacity: 0.65, fontSize: '0.72rem' }}>{tech.durationHint}</span>
          </button>
        ))}
      </div>

      <p className="micro-copy" style={{ marginTop: -4 }}>
        {activeTech.description}
      </p>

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

      <div className="stack-sm">
        {prompts.map((item, idx) => {
          const canSwap = Boolean(activeTech.altPrompts[idx]?.length > 1);
          return (
            <div key={item.id} className="prompt-card">
              <div className="prompt-card__head">
                <label className="prompt-card__label" htmlFor={`prompt-${idx}`}>
                  {item.question}
                </label>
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
              <textarea
                id={`prompt-${idx}`}
                className={`field-textarea ${activeTech.freeform ? 'field-textarea--tall' : ''}`}
                placeholder={
                  activeTech.freeform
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
          {CONTEXT_TAGS.map((tag) => {
            const active = tags.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                className={`tag-chip ${active ? 'tag-chip--active' : ''}`}
                onClick={() => toggleTag(tag)}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </div>

      <button type="submit" className="btn btn--emerald btn--full">
        <Check size={18} />
        <span>{editingEntry ? 'Salvar alterações' : 'Guardar página'}</span>
      </button>
      <p className="micro-copy" style={{ textAlign: 'center', marginTop: -4 }}>
        Nenhuma resposta é obrigatória — só o emoji já conta.
      </p>
    </form>
  );
}
