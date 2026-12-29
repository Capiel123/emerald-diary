import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Edit3, Trash2, BookOpenText } from 'lucide-react';
import type { JournalEntry, JournalTechniqueId, MoodId } from '../types';
import { MOODS, TECHNIQUES, getMoodById, getTechniqueById } from '../data/prompts';
import { formatDateShort, formatTime } from '../lib/storage';
import JournalComposer from '../components/JournalComposer';

interface JournalViewProps {
  entries: JournalEntry[];
  initialMood: MoodId | null;
  onConsumeInitialMood: () => void;
  onSaveEntry: (entry: JournalEntry) => void;
  onDeleteEntry: (id: string) => void;
}

export default function JournalView({
  entries,
  initialMood,
  onConsumeInitialMood,
  onSaveEntry,
  onDeleteEntry,
}: JournalViewProps) {
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [filterTech, setFilterTech] = useState<JournalTechniqueId | 'all'>('all');
  const [filterMood, setFilterMood] = useState<MoodId | 'all'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredEntries = useMemo(() => {
    return entries.filter((entry) => {
      const matchTech = filterTech === 'all' || entry.technique === filterTech;
      const matchMood = filterMood === 'all' || entry.mood === filterMood;
      return matchTech && matchMood;
    });
  }, [entries, filterTech, filterMood]);

  const handleSave = (entry: JournalEntry) => {
    onSaveEntry(entry);
    setEditingEntry(null);
    if (initialMood) {
      onConsumeInitialMood();
    }
    setExpandedId(entry.id);
  };

  return (
    <div className="view-enter">
      <section>
        <p className="eyebrow">Diário guiado</p>
        <h1 className="display-title">Suas páginas.</h1>
        <p className="muted-copy" style={{ marginTop: 4 }}>
          Escolha um formato curto ou escreva livremente, sem pressão.
        </p>
      </section>

      <JournalComposer
        initialMood={initialMood}
        editingEntry={editingEntry}
        onSave={handleSave}
        onCancel={editingEntry ? () => setEditingEntry(null) : undefined}
      />

      <section className="stack-md" style={{ marginTop: 6 }}>
        <div className="row-between">
          <h2 className="section-title">Memórias recentes</h2>
          <span className="micro-copy">
            {filteredEntries.length} {filteredEntries.length === 1 ? 'nota' : 'notas'}
          </span>
        </div>

        {entries.length > 0 && (
          <div className="stack-sm">
            <div className="pill-row" aria-label="Filtrar por técnica">
              <button
                type="button"
                className={`pill ${filterTech === 'all' ? 'pill--active' : ''}`}
                onClick={() => setFilterTech('all')}
              >
                Todas
              </button>
              {TECHNIQUES.map((tech) => (
                <button
                  key={tech.id}
                  type="button"
                  className={`pill ${filterTech === tech.id ? 'pill--active' : ''}`}
                  onClick={() => setFilterTech(tech.id)}
                >
                  {tech.shortName}
                </button>
              ))}
            </div>

            <div className="pill-row" aria-label="Filtrar por humor">
              <button
                type="button"
                className={`pill ${filterMood === 'all' ? 'pill--active' : ''}`}
                onClick={() => setFilterMood('all')}
              >
                Todos os humores
              </button>
              {MOODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`pill ${filterMood === m.id ? 'pill--active' : ''}`}
                  onClick={() => setFilterMood(m.id)}
                >
                  <span>{m.emoji}</span>
                  <span>{m.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {filteredEntries.length === 0 ? (
          <div
            className="glass-card"
            style={{ textAlign: 'center', padding: '28px 20px' }}
          >
            <BookOpenText size={26} color="#5eead4" style={{ marginBottom: 8, opacity: 0.8 }} />
            <p className="muted-copy" style={{ fontSize: '0.9rem' }}>
              {entries.length === 0
                ? 'Seu caderno esmeralda está pronto para a primeira página.'
                : 'Nenhuma página com esse filtro ainda.'}
            </p>
          </div>
        ) : (
          <div className="stack-sm">
            {filteredEntries.map((entry) => {
              const mood = getMoodById(entry.mood);
              const tech = getTechniqueById(entry.technique);
              const isExpanded = expandedId === entry.id;
              const previewText = entry.prompts[0]?.answer;

              return (
                <article key={entry.id} className="entry-card">
                  <button
                    type="button"
                    className="entry-card__head"
                    onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                  >
                    <div className="entry-card__meta">
                      <div className="entry-mood-badge" aria-hidden="true">
                        {mood.emoji}
                      </div>
                      <div>
                        <div className="row" style={{ gap: 8 }}>
                          <span style={{ fontWeight: 600, fontSize: '0.92rem' }}>
                            {mood.label}
                          </span>
                          <span className="entry-badge">{tech.shortName}</span>
                        </div>
                        <div className="micro-copy" style={{ marginTop: 2 }}>
                          {formatDateShort(entry.date)} · {formatTime(entry.createdAt)}
                        </div>
                      </div>
                    </div>
                    {isExpanded ? (
                      <ChevronUp size={18} color="#6f9587" />
                    ) : (
                      <ChevronDown size={18} color="#6f9587" />
                    )}
                  </button>

                  {!isExpanded && previewText && (
                    <p
                      className="muted-copy"
                      style={{
                        fontSize: '0.86rem',
                        overflow: 'hidden',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                      }}
                    >
                      {previewText}
                    </p>
                  )}

                  {isExpanded && (
                    <div className="stack-sm" style={{ paddingTop: 6 }}>
                      {entry.prompts.length === 0 ? (
                        <p className="micro-copy" style={{ fontStyle: 'italic' }}>
                          Check-in rápido apenas com o sentimento do momento.
                        </p>
                      ) : (
                        entry.prompts.map((item) => (
                          <div key={item.id} className="prompt-card">
                            <span className="micro-copy" style={{ color: 'var(--aqua-300)' }}>
                              {item.question}
                            </span>
                            <p style={{ margin: 0, fontSize: '0.9rem', whiteSpace: 'pre-wrap' }}>
                              {item.answer}
                            </p>
                          </div>
                        ))
                      )}

                      {entry.tags.length > 0 && (
                        <div className="tag-wrap">
                          {entry.tags.map((tag) => (
                            <span key={tag} className="tag-chip tag-chip--active">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="row" style={{ paddingTop: 4 }}>
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          onClick={() => {
                            setEditingEntry(entry);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                        >
                          <Edit3 size={14} />
                          <span>Editar</span>
                        </button>

                        {confirmDeleteId === entry.id ? (
                          <>
                            <button
                              type="button"
                              className="btn btn--danger-soft btn--sm"
                              onClick={() => {
                                onDeleteEntry(entry.id);
                                setConfirmDeleteId(null);
                              }}
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              className="btn btn--ghost btn--sm"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancelar
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="btn btn--danger-soft btn--sm"
                            onClick={() => setConfirmDeleteId(entry.id)}
                          >
                            <Trash2 size={14} />
                            <span>Apagar</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
