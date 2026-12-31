import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Edit3, Trash2, BookOpenText, Moon, Sparkles, X } from 'lucide-react';
import type { JournalEntry, JournalTemplateGroup, MoodId } from '../types';
import {
  JOURNAL_TEMPLATE_GROUPS,
  MOODS,
  getActiveYearEndWindow,
  getMoodById,
  getTechniqueById,
} from '../data/prompts';
import { formatDateShort, formatTime } from '../lib/storage';
import JournalComposer from '../components/JournalComposer';

interface JournalViewProps {
  entries: JournalEntry[];
  initialMood: MoodId | null;
  targetDate?: string | null;
  chimeEnabled?: boolean;
  onConsumeInitialMood: () => void;
  onConsumeTargetDate?: () => void;
  onSaveEntry: (entry: JournalEntry) => void;
  onDeleteEntry: (id: string) => void;
}

export default function JournalView({
  entries,
  initialMood,
  targetDate,
  chimeEnabled = true,
  onConsumeInitialMood,
  onConsumeTargetDate,
  onSaveEntry,
  onDeleteEntry,
}: JournalViewProps) {
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [filterGroup, setFilterGroup] = useState<JournalTemplateGroup | 'all'>('all');
  const [filterMood, setFilterMood] = useState<MoodId | 'all'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [composerGroup, setComposerGroup] = useState<JournalTemplateGroup | null>(null);

  const yearEndYear = useMemo(() => getActiveYearEndWindow(), []);
  const dismissKey = yearEndYear ? `emerald-diary:dismiss-yearend:${yearEndYear}` : null;
  const [yearEndDismissed, setYearEndDismissed] = useState<boolean>(() => {
    if (!dismissKey || typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(dismissKey) === '1';
    } catch {
      return false;
    }
  });
  const hasYearEndEntry = useMemo(
    () =>
      yearEndYear !== null &&
      entries.some((e) => e.technique === 'retrospectiva-ano' && e.yearEndYear === yearEndYear),
    [entries, yearEndYear]
  );

  const handleDismissYearEnd = () => {
    setYearEndDismissed(true);
    if (dismissKey) {
      try {
        window.localStorage.setItem(dismissKey, '1');
      } catch {
        // Ignore storage errors
      }
    }
  };

  const filteredEntries = useMemo(() => {
    return entries.filter((entry) => {
      const entryGroup = getTechniqueById(entry.technique).group;
      const matchGroup = filterGroup === 'all' || entryGroup === filterGroup;
      const matchMood = filterMood === 'all' || entry.mood === filterMood;
      return matchGroup && matchMood;
    });
  }, [entries, filterGroup, filterMood]);

  const handleSave = (entry: JournalEntry) => {
    onSaveEntry(entry);
    setEditingEntry(null);
    if (initialMood) onConsumeInitialMood();
    if (targetDate) onConsumeTargetDate?.();
    setExpandedId(entry.id);
  };

  return (
    <div className="view-enter">
      <section>
        <p className="eyebrow">Diário guiado</p>
        <h1 className="display-title">Suas páginas.</h1>
        <p className="muted-copy" style={{ marginTop: 4 }}>
          Escolha um template curto ou escreva livremente, sem pressão.
        </p>
      </section>

      {yearEndYear !== null && !yearEndDismissed && !hasYearEndEntry && !editingEntry && (
        <aside className="yearend-banner" aria-label={`Retrospectiva de ${yearEndYear}`}>
          <div style={{ minWidth: 0 }}>
            <p className="yearend-banner__title">
              ✦ Seu fechamento de {yearEndYear}
            </p>
            <p className="yearend-banner__sub">
              5 perguntas leves — disponível até 14 de janeiro, sem pressa.
            </p>
          </div>
          <div className="row" style={{ gap: 6, flexShrink: 0 }}>
            <button
              type="button"
              className="swap-btn"
              style={{
                color: '#fef3c7',
                borderColor: 'rgba(251, 191, 36, 0.42)',
                background: 'rgba(245, 158, 11, 0.2)',
              }}
              onClick={() => setComposerGroup('ano')}
            >
              <span>Começar</span>
            </button>
            <button
              type="button"
              className="icon-btn icon-btn--sm"
              aria-label="Dispensar aviso de fim de ano"
              onClick={handleDismissYearEnd}
            >
              <X size={15} />
            </button>
          </div>
        </aside>
      )}

      <JournalComposer
        initialMood={initialMood}
        initialGroup={composerGroup}
        targetDate={targetDate}
        yearEndYear={yearEndYear}
        editingEntry={editingEntry}
        chimeEnabled={chimeEnabled}
        onConsumeInitialGroup={() => setComposerGroup(null)}
        onConsumeTargetDate={onConsumeTargetDate}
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
            <div className="pill-row" aria-label="Filtrar por template">
              <button
                type="button"
                className={`pill ${filterGroup === 'all' ? 'pill--active' : ''}`}
                onClick={() => setFilterGroup('all')}
              >
                Todos
              </button>
              {JOURNAL_TEMPLATE_GROUPS.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  className={`pill ${filterGroup === tpl.id ? 'pill--active' : ''}`}
                  onClick={() => setFilterGroup(tpl.id)}
                >
                  {tpl.name}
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
          <div className="glass-card" style={{ textAlign: 'center', padding: '28px 20px' }}>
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
              const isDream = entry.technique === 'sonhos';
              const isYearEnd = entry.technique === 'retrospectiva-ano';
              const previewText = entry.dream?.title || entry.prompts[0]?.answer;

              return (
                <article
                  key={entry.id}
                  className={`entry-card ${isYearEnd ? 'entry-card--yearend' : ''}`}
                  style={isDream ? { borderColor: 'rgba(125, 211, 252, 0.24)' } : undefined}
                >
                  <button
                    type="button"
                    className="entry-card__head"
                    onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                  >
                    <div className="entry-card__meta">
                      <div className="entry-mood-badge" aria-hidden="true">
                        {isYearEnd ? (
                          <Sparkles size={18} color="#fde68a" />
                        ) : isDream ? (
                          <Moon size={18} color="#93c5fd" />
                        ) : (
                          mood.emoji
                        )}
                      </div>
                      <div>
                        <div className="row wrap" style={{ gap: 6 }}>
                          <span style={{ fontWeight: 600, fontSize: '0.92rem' }}>
                            {isYearEnd
                              ? `Retrospectiva ${entry.yearEndYear ?? ''}`.trim()
                              : isDream && entry.dream?.title
                                ? entry.dream.title
                                : mood.label}
                          </span>
                          <span
                            className={`entry-badge ${
                              isYearEnd
                                ? 'entry-badge--yearend'
                                : isDream
                                  ? 'entry-badge--calm'
                                  : ''
                            }`}
                          >
                            {isYearEnd && entry.yearEndYear ? `✦ ${entry.yearEndYear}` : tech.shortName}
                          </span>
                          {entry.retroactive && (
                            <span className="entry-badge entry-badge--retro">retroativo</span>
                          )}
                        </div>
                        <div className="micro-copy" style={{ marginTop: 2 }}>
                          {formatDateShort(entry.date)} · {formatTime(entry.createdAt)}
                          {entry.retroactive && entry.loggedAt
                            ? ` · escrito em ${new Date(entry.loggedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}`
                            : ''}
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
                      {entry.dbtCard && (
                        <div className="prompt-card">
                          <div className="row wrap" style={{ gap: 12, fontSize: '0.84rem' }}>
                            <span>Humor: <strong>{entry.dbtCard.mood}/5</strong></span>
                            <span>Estresse: <strong>{entry.dbtCard.stress}/5</strong></span>
                            <span>Sono: <strong>{entry.dbtCard.sleep}/5</strong></span>
                          </div>
                          {entry.dbtCard.skills.length > 0 && (
                            <div className="tag-wrap">
                              {entry.dbtCard.skills.map((skill) => (
                                <span key={skill} className="tag-chip tag-chip--active">
                                  {skill}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {entry.dream && (
                        <div className="prompt-card">
                          <span className="micro-copy" style={{ color: 'var(--calm-300)' }}>
                            {entry.dream.mode === 'hipnagogico'
                              ? 'Hipnagógico · Técnica de Dalí'
                              : 'Registro ao acordar'}
                          </span>
                          {entry.dream.atmosphere && (
                            <p style={{ margin: 0, fontSize: '0.86rem' }}>
                              <strong>Atmosfera:</strong> {entry.dream.atmosphere}
                            </p>
                          )}
                          {entry.dream.symbols && (
                            <p style={{ margin: 0, fontSize: '0.86rem' }}>
                              <strong>Símbolos:</strong> {entry.dream.symbols}
                            </p>
                          )}
                          {entry.dream.states.length > 0 && (
                            <div className="tag-wrap">
                              {entry.dream.states.map((st) => (
                                <span key={st} className="tag-chip tag-chip--active">
                                  {st}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {entry.prompts.map((item) => (
                        <div key={item.id} className="prompt-card">
                          <span className="micro-copy" style={{ color: 'var(--aqua-300)' }}>
                            {item.question}
                          </span>
                          <p style={{ margin: 0, fontSize: '0.9rem', whiteSpace: 'pre-wrap' }}>
                            {item.answer}
                          </p>
                        </div>
                      ))}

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
