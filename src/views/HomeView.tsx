import { useMemo } from 'react';
import { BookOpen, Sparkles, Wind, ChevronRight } from 'lucide-react';
import type { JournalEntry, MeditationSession, MoodId } from '../types';
import {
  GENTLE_PHRASES,
  MOODS,
  getGreeting,
  getMoodById,
  getTechniqueById,
} from '../data/prompts';
import { formatDateLong, normalizeEntrySections, toLocalDateKey } from '../lib/storage';

interface HomeViewProps {
  entries: JournalEntry[];
  meditations: MeditationSession[];
  onSelectMood: (mood: MoodId) => void;
  onOpenJournal: () => void;
  onOpenMeditate: () => void;
  onOpenHabits: () => void;
}

export default function HomeView({
  entries,
  meditations,
  onSelectMood,
  onOpenJournal,
  onOpenMeditate,
  onOpenHabits,
}: HomeViewProps) {
  const todayKey = toLocalDateKey();
  const greeting = getGreeting();

  const dailyPhrase = useMemo(() => {
    const dayIndex = new Date().getDate() % GENTLE_PHRASES.length;
    return GENTLE_PHRASES[dayIndex];
  }, []);

  const todayEntries = useMemo(
    () => entries.filter((entry) => entry.date === todayKey),
    [entries, todayKey]
  );

  const todayMeditations = useMemo(
    () => meditations.filter((item) => item.date === todayKey),
    [meditations, todayKey]
  );

  const todayMinutes = todayMeditations.reduce((sum, s) => sum + s.durationMinutes, 0);
  const latestMoodToday = todayEntries[0]?.mood;

  return (
    <div className="view-enter">
      <section>
        <p className="eyebrow" style={{ textTransform: 'capitalize' }}>
          {formatDateLong(todayKey)}
        </p>
        <h1 className="display-title">{greeting}.</h1>
        <p className="muted-copy" style={{ marginTop: 6 }}>
          {dailyPhrase}
        </p>
      </section>

      <section className="glass-card stack-md">
        <div className="row-between">
          <div>
            <h2 className="section-title">Como você chega agora?</h2>
            <p className="micro-copy" style={{ marginTop: 2 }}>
              Toque em um sentimento para abrir uma nota curta
            </p>
          </div>
          <Sparkles size={18} color="#5eead4" aria-hidden="true" />
        </div>

        <div className="mood-strip">
          {MOODS.map((mood) => {
            const isSelected = latestMoodToday === mood.id;
            return (
              <button
                key={mood.id}
                type="button"
                className={`mood-chip ${isSelected ? 'mood-chip--active' : ''}`}
                onClick={() => onSelectMood(mood.id)}
              >
                <span className="mood-chip__emoji" aria-hidden="true">
                  {mood.emoji}
                </span>
                <span className="mood-chip__label">{mood.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="action-grid">
        <button
          type="button"
          className="glass-card glass-card--emerald action-card"
          onClick={onOpenJournal}
        >
          <div
            className="action-card__icon"
            style={{ background: 'rgba(16, 185, 129, 0.22)', border: '1px solid rgba(52, 211, 153, 0.35)' }}
          >
            <BookOpen size={20} color="#6ee7b7" />
          </div>
          <div>
            <h3 className="action-card__title">Abrir Diário</h3>
            <p className="action-card__sub">Perguntas leves em 1 ou 2 min</p>
          </div>
        </button>

        <button
          type="button"
          className="glass-card glass-card--calm action-card"
          onClick={onOpenMeditate}
        >
          <div
            className="action-card__icon"
            style={{ background: 'rgba(56, 189, 248, 0.2)', border: '1px solid rgba(125, 211, 252, 0.35)' }}
          >
            <Wind size={20} color="#7dd3fc" />
          </div>
          <div>
            <h3 className="action-card__title">Meditar</h3>
            <p className="action-card__sub">Corpo, respiração ou silêncio</p>
          </div>
        </button>
      </section>

      <section className="glass-card stack-sm">
        <div className="row-between">
          <div>
            <p className="eyebrow" style={{ marginBottom: 2 }}>
              Hoje
            </p>
            <h2 className="section-title">Seu momento de calma</h2>
          </div>
          <button
            type="button"
            className="swap-btn"
            onClick={onOpenHabits}
            style={{ padding: '6px 10px' }}
          >
            <span>Ritmo</span>
            <ChevronRight size={14} />
          </button>
        </div>

        {todayEntries.length === 0 && todayMeditations.length === 0 ? (
          <p className="muted-copy" style={{ fontSize: '0.88rem' }}>
            Ainda tranquilo por aqui. Quando fizer sentido, um emoji ou 3 minutos de respiração já contam.
          </p>
        ) : (
          <div className="stack-sm" style={{ marginTop: 4 }}>
            {todayEntries.length > 0 && (() => {
              const latestSections = normalizeEntrySections(todayEntries[0]);
              const techLabels = Array.from(
                new Set(latestSections.map((s) => getTechniqueById(s.technique).shortName))
              ).join(' + ');
              return (
                <button
                  type="button"
                  className="row home-summary-btn"
                  style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}
                  onClick={onOpenJournal}
                >
                  <span style={{ fontSize: '1.15rem' }}>
                    {getMoodById(todayEntries[0].mood).emoji}
                  </span>
                  <span>
                    <strong style={{ color: 'var(--emerald-300)' }}>
                      {todayEntries.length} {todayEntries.length === 1 ? 'registro' : 'registros'}
                    </strong>{' '}
                    no diário · {techLabels}
                  </span>
                </button>
              );
            })()}
            {todayMeditations.length > 0 && (
              <div className="row" style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                <Wind size={16} color="#7dd3fc" />
                <span>
                  <strong style={{ color: 'var(--calm-300)' }}>
                    {todayMinutes} min
                  </strong>{' '}
                  de meditação hoje ({todayMeditations.length}{' '}
                  {todayMeditations.length === 1 ? 'sessão' : 'sessões'})
                </span>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
