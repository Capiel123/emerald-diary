import { useState } from 'react';
import { ChevronDown, ChevronUp, Edit3, Trash2, Moon, Sparkles } from 'lucide-react';
import type { JournalEntry, JournalTemplateGroup } from '../types';
import { getMoodById, getTechniqueById, getTemplateGroupById } from '../data/prompts';
import { formatDateShort, formatTime, normalizeEntrySections } from '../lib/storage';

interface JournalEntryCardProps {
  entry: JournalEntry;
  expanded: boolean;
  onToggleExpand?: () => void;
  onEdit?: (entry: JournalEntry) => void;
  onDelete?: (id: string) => void;
  compactHeader?: boolean;
}

function badgeGroupClass(group: JournalTemplateGroup): string {
  if (group === 'ano') return 'entry-badge--yearend';
  if (group === 'sonhos') return 'entry-badge--calm';
  if (group === 'dbt') return 'entry-badge--aqua';
  if (group === 'tcc') return 'entry-badge--tcc';
  if (group === 'sombra') return 'entry-badge--sombra';
  return '';
}

function DbtBar({ value, tone }: { value: number; tone: 'emerald' | 'rose' | 'calm' }) {
  const safeVal = Math.max(0, Math.min(5, Math.round(value)));
  return (
    <div className="dbt-bar" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((step) => (
        <span
          key={step}
          className={`dbt-bar__seg ${step <= safeVal ? `dbt-bar__seg--${tone}` : ''}`}
        />
      ))}
    </div>
  );
}

export default function JournalEntryCard({
  entry,
  expanded,
  onToggleExpand,
  onEdit,
  onDelete,
  compactHeader = false,
}: JournalEntryCardProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  const mood = getMoodById(entry.mood);
  const sections = normalizeEntrySections(entry);
  const hasYearEnd = sections.some((s) => s.technique === 'retrospectiva-ano');
  const hasDreamOnly = sections.length === 1 && sections[0].technique === 'sonhos';
  const dreamSec = sections.find((s) => s.dream);
  const dbtSec = sections.find((s) => s.dbtCard);

  const answeredPromptsAll = sections.flatMap((sec) => {
    const tech = getTechniqueById(sec.technique);
    return sec.prompts
      .filter((p) => p.answer.trim().length > 0)
      .map((p) => ({ ...p, techName: tech.shortName }));
  });
  const totalAnswers = answeredPromptsAll.length;
  const firstQA = answeredPromptsAll[0] ?? null;

  const headingTitle = hasYearEnd
    ? `Retrospectiva ${entry.yearEndYear ?? ''}`.trim()
    : hasDreamOnly && dreamSec?.dream?.title
      ? dreamSec.dream.title
      : mood.label;

  const metaParts: string[] = [
    `${formatDateShort(entry.date)} · ${formatTime(entry.createdAt)}`,
  ];
  if (entry.retroactive && entry.loggedAt) {
    metaParts.push(
      `escrito em ${new Date(entry.loggedAt).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'short',
      })}`
    );
  }
  const summaryBits: string[] = [];
  if (sections.length > 1) summaryBits.push(`${sections.length} modos`);
  if (totalAnswers > 0) {
    summaryBits.push(`${totalAnswers} ${totalAnswers === 1 ? 'resposta' : 'respostas'}`);
  } else if (dbtSec?.dbtCard) {
    summaryBits.push('escala 0–5');
  }
  if (summaryBits.length > 0) metaParts.push(summaryBits.join(' · '));

  return (
    <article
      className={`entry-card ${hasYearEnd ? 'entry-card--yearend' : ''} ${
        hasDreamOnly ? 'entry-card--dream' : ''
      } ${compactHeader ? 'entry-card--compact' : ''}`}
    >
      <button
        type="button"
        className="entry-card__head"
        onClick={onToggleExpand}
        aria-expanded={expanded}
        style={!onToggleExpand ? { cursor: 'default' } : undefined}
      >
        <div className="entry-card__meta">
          <div className="entry-mood-badge" aria-hidden="true">
            {hasYearEnd ? (
              <Sparkles size={17} color="#fde68a" />
            ) : hasDreamOnly ? (
              <Moon size={17} color="#93c5fd" />
            ) : (
              mood.emoji
            )}
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="row wrap" style={{ gap: 6, alignItems: 'center' }}>
              <span style={{ fontWeight: 600, fontSize: compactHeader ? '0.88rem' : '0.93rem' }}>
                {headingTitle}
              </span>
              {(hasYearEnd || hasDreamOnly) && (
                <span className="entry-mood-inline">
                  {mood.emoji} {mood.label}
                </span>
              )}
              {sections.map((sec, idx) => {
                const tech = getTechniqueById(sec.technique);
                const label =
                  sec.technique === 'retrospectiva-ano' && entry.yearEndYear
                    ? `✦ ${entry.yearEndYear}`
                    : tech.shortName;
                return (
                  <span
                    key={`${sec.technique}-${idx}`}
                    className={`entry-badge ${badgeGroupClass(tech.group)}`}
                  >
                    {label}
                  </span>
                );
              })}
              {entry.retroactive && (
                <span className="entry-badge entry-badge--retro">retroativo</span>
              )}
            </div>
            <div className="micro-copy" style={{ marginTop: 2 }}>
              {metaParts.join(' · ')}
            </div>
          </div>
        </div>
        {onToggleExpand &&
          (expanded ? (
            <ChevronUp size={18} color="#6f9587" style={{ flexShrink: 0 }} />
          ) : (
            <ChevronDown size={18} color="#6f9587" style={{ flexShrink: 0 }} />
          ))}
      </button>

      {!expanded && (
        <div className="entry-preview">
          {dbtSec?.dbtCard && (
            <div className="entry-preview__metrics">
              <span className="mini-metric">
                Humor <strong>{dbtSec.dbtCard.mood}/5</strong>
              </span>
              <span className="mini-metric">
                Estresse <strong>{dbtSec.dbtCard.stress}/5</strong>
              </span>
              <span className="mini-metric">
                Sono <strong>{dbtSec.dbtCard.sleep}/5</strong>
              </span>
            </div>
          )}

          {dreamSec?.dream && (
            <div className="entry-preview__dream">
              <span className="micro-copy" style={{ color: 'var(--calm-300)' }}>
                {dreamSec.dream.mode === 'hipnagogico' ? 'Hipnagógico · Dalí' : 'Ao acordar'}
                {dreamSec.dream.title && !hasDreamOnly ? ` · ${dreamSec.dream.title}` : ''}
                {dreamSec.dream.atmosphere ? ` · ${dreamSec.dream.atmosphere}` : ''}
              </span>
              {dreamSec.dream.states.length > 0 && (
                <div className="tag-wrap" style={{ gap: 4 }}>
                  {dreamSec.dream.states.map((st) => (
                    <span key={st} className="tag-chip tag-chip--mini tag-chip--active">
                      {st}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {firstQA ? (
            <div className="entry-preview__qa">
              <span className="entry-preview__q">{firstQA.question}</span>
              <p className="entry-preview__a">{firstQA.answer}</p>
              {totalAnswers > 1 && (
                <span className="micro-copy" style={{ color: 'var(--emerald-300)' }}>
                  + {totalAnswers - 1} {totalAnswers - 1 === 1 ? 'pergunta' : 'perguntas'}
                </span>
              )}
            </div>
          ) : (
            !dbtSec?.dbtCard &&
            !dreamSec?.dream && (
              <p className="micro-copy" style={{ fontStyle: 'italic' }}>
                Check-in rápido de humor ({mood.emoji} {mood.label})
              </p>
            )
          )}

          {entry.tags.length > 0 && (
            <div className="tag-wrap" style={{ gap: 5 }}>
              {entry.tags.map((tag) => (
                <span key={tag} className="tag-chip tag-chip--mini">
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {expanded && (
        <div className="stack-sm" style={{ paddingTop: 4 }}>
          {sections.map((sec, secIdx) => {
            const tech = getTechniqueById(sec.technique);
            const group = getTemplateGroupById(tech.group);
            const answeredPrompts = sec.prompts.filter((p) => p.answer.trim().length > 0);
            const hasMeta = Boolean(sec.dbtCard || sec.dream);

            return (
              <section
                key={`${sec.technique}-${secIdx}`}
                className={`entry-section entry-section--${group.id}`}
              >
                <div className="entry-section__head">
                  <span className="entry-section__eyebrow">
                    {group.name} · {tech.name}
                  </span>
                </div>

                {sec.dbtCard && (
                  <div className="stack-sm">
                    <div className="dbt-metrics-grid">
                      <div className="dbt-metric-box">
                        <div className="dbt-metric-box__head">
                          <span>Humor</span>
                          <strong>{sec.dbtCard.mood}/5</strong>
                        </div>
                        <DbtBar value={sec.dbtCard.mood} tone="emerald" />
                      </div>
                      <div className="dbt-metric-box">
                        <div className="dbt-metric-box__head">
                          <span>Estresse</span>
                          <strong>{sec.dbtCard.stress}/5</strong>
                        </div>
                        <DbtBar value={sec.dbtCard.stress} tone="rose" />
                      </div>
                      <div className="dbt-metric-box">
                        <div className="dbt-metric-box__head">
                          <span>Sono</span>
                          <strong>{sec.dbtCard.sleep}/5</strong>
                        </div>
                        <DbtBar value={sec.dbtCard.sleep} tone="calm" />
                      </div>
                    </div>

                    {sec.dbtCard.skills.length > 0 && (
                      <div className="stack-sm" style={{ gap: 5 }}>
                        <span className="micro-copy">Habilidades usadas</span>
                        <div className="tag-wrap" style={{ gap: 6 }}>
                          {sec.dbtCard.skills.map((skill) => (
                            <span key={skill} className="tag-chip tag-chip--active">
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {sec.dream && (
                  <div className="dream-detail">
                    <span className="micro-copy" style={{ color: 'var(--calm-300)' }}>
                      {sec.dream.mode === 'hipnagogico'
                        ? 'Hipnagógico · Técnica de Dalí'
                        : 'Registro ao acordar'}
                    </span>
                    {sec.dream.title && (
                      <h4 className="dream-detail__title">{sec.dream.title}</h4>
                    )}
                    {sec.dream.atmosphere && (
                      <p className="dream-detail__row">
                        <strong>Atmosfera:</strong> {sec.dream.atmosphere}
                      </p>
                    )}
                    {sec.dream.symbols && (
                      <p className="dream-detail__row">
                        <strong>Símbolos:</strong> {sec.dream.symbols}
                      </p>
                    )}
                    {sec.dream.states.length > 0 && (
                      <div className="tag-wrap" style={{ gap: 6 }}>
                        {sec.dream.states.map((st) => (
                          <span key={st} className="tag-chip tag-chip--active">
                            {st}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {answeredPrompts.length > 0 ? (
                  <div className="entry-qa-list">
                    {answeredPrompts.map((item, qIdx) => (
                      <div key={item.id || `${secIdx}-${qIdx}`} className="entry-qa">
                        <div className="entry-qa__q">
                          <span className="entry-qa__num">
                            {String(qIdx + 1).padStart(2, '0')}
                          </span>
                          <span>{item.question}</span>
                        </div>
                        <p className="entry-qa__a">{item.answer}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  !hasMeta && (
                    <p className="micro-copy" style={{ fontStyle: 'italic' }}>
                      Check-in rápido de humor ({mood.emoji} {mood.label})
                    </p>
                  )
                )}
              </section>
            );
          })}

          {entry.tags.length > 0 && (
            <div className="entry-context-row">
              <span className="micro-copy">Contexto</span>
              <div className="tag-wrap" style={{ gap: 6 }}>
                {entry.tags.map((tag) => (
                  <span key={tag} className="tag-chip tag-chip--active">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {(onEdit || onDelete) && (
            <div className="row wrap" style={{ paddingTop: 4, gap: 8 }}>
              {onEdit && (
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => onEdit(entry)}
                >
                  <Edit3 size={14} />
                  <span>Editar</span>
                </button>
              )}

              {onDelete &&
                (confirmDelete ? (
                  <>
                    <button
                      type="button"
                      className="btn btn--danger-soft btn--sm"
                      onClick={() => {
                        onDelete(entry.id);
                        setConfirmDelete(false);
                      }}
                    >
                      Confirmar
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() => setConfirmDelete(false)}
                    >
                      Cancelar
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="btn btn--danger-soft btn--sm"
                    onClick={() => setConfirmDelete(true)}
                  >
                    <Trash2 size={14} />
                    <span>Apagar</span>
                  </button>
                ))}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
