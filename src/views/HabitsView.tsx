import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Trash2, Wind, BookOpen } from 'lucide-react';
import type { JournalEntry, MeditationSession } from '../types';
import {
  getBreathPatternById,
  getMeditationModeById,
  getMoodById,
} from '../data/prompts';
import {
  formatDateShort,
  formatTime,
  toLocalDateKey,
} from '../lib/storage';
import JournalEntryCard from '../components/JournalEntryCard';

interface HabitsViewProps {
  entries: JournalEntry[];
  meditations: MeditationSession[];
  onDeleteMeditation: (id: string) => void;
  onWriteForDate?: (dateKey: string) => void;
  onEditEntry?: (entry: JournalEntry) => void;
  onDeleteEntry?: (id: string) => void;
}

const WEEKDAYS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

export default function HabitsView({
  entries,
  meditations,
  onDeleteMeditation,
  onWriteForDate,
  onEditEntry,
  onDeleteEntry,
}: HabitsViewProps) {
  const todayKey = toLocalDateKey();
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selectedDay, setSelectedDay] = useState<string>(todayKey);
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());

  const toggleEntryExpanded = (id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const monthLabel = useMemo(() => {
    return new Intl.DateTimeFormat('pt-BR', {
      month: 'long',
      year: 'numeric',
    }).format(new Date(cursor.year, cursor.month, 1));
  }, [cursor]);

  const monthPrefix = `${cursor.year}-${String(cursor.month + 1).padStart(2, '0')}`;

  const journalByDate = useMemo(() => {
    const map = new Map<string, JournalEntry[]>();
    for (const entry of entries) {
      const list = map.get(entry.date) ?? [];
      list.push(entry);
      map.set(entry.date, list);
    }
    return map;
  }, [entries]);

  const meditationByDate = useMemo(() => {
    const map = new Map<string, MeditationSession[]>();
    for (const s of meditations) {
      const list = map.get(s.date) ?? [];
      list.push(s);
      map.set(s.date, list);
    }
    return map;
  }, [meditations]);

  const monthStats = useMemo(() => {
    const activeDays = new Set<string>();
    const monthEntries = entries.filter((e) => e.date.startsWith(monthPrefix));
    const monthMeditations = meditations.filter((m) => m.date.startsWith(monthPrefix));

    monthEntries.forEach((e) => activeDays.add(e.date));
    monthMeditations.forEach((m) => activeDays.add(m.date));

    const totalMinutes = monthMeditations.reduce((sum, m) => sum + m.durationMinutes, 0);

    const moodCounts = new Map<string, number>();
    for (const entry of monthEntries) {
      moodCounts.set(entry.mood, (moodCounts.get(entry.mood) ?? 0) + 1);
    }
    let topMood: string | null = null;
    let topCount = 0;
    moodCounts.forEach((count, moodId) => {
      if (count > topCount) {
        topMood = moodId;
        topCount = count;
      }
    });

    return {
      activeDays: activeDays.size,
      totalMinutes,
      journalCount: monthEntries.length,
      topMood: topMood ? getMoodById(topMood) : null,
    };
  }, [entries, meditations, monthPrefix]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(cursor.year, cursor.month, 1).getDay();
    const totalDays = new Date(cursor.year, cursor.month + 1, 0).getDate();
    const cells: Array<{ key: string; day: number | null }> = [];

    for (let i = 0; i < firstDay; i += 1) {
      cells.push({ key: `empty-${i}`, day: null });
    }
    for (let d = 1; d <= totalDays; d += 1) {
      const dateKey = `${monthPrefix}-${String(d).padStart(2, '0')}`;
      cells.push({ key: dateKey, day: d });
    }
    return cells;
  }, [cursor, monthPrefix]);

  const shiftMonth = (delta: number) => {
    setCursor((prev) => {
      const dt = new Date(prev.year, prev.month + delta, 1);
      return { year: dt.getFullYear(), month: dt.getMonth() };
    });
  };

  const selectedEntries = journalByDate.get(selectedDay) ?? [];
  const selectedMeditations = meditationByDate.get(selectedDay) ?? [];

  return (
    <div className="view-enter">
      <section>
        <p className="eyebrow">Calendário & histórico</p>
        <h1 className="display-title">Seu ritmo.</h1>
        <p className="muted-copy" style={{ marginTop: 4 }}>
          Cada dia cuidado ilumina uma pedra — sem pressa de preencher tudo.
        </p>
      </section>

      <section className="stats-grid">
        <div className="stat-card">
          <span className="stat-card__value" style={{ color: 'var(--emerald-300)' }}>
            {monthStats.activeDays}
          </span>
          <span className="stat-card__label">Dias cuidados no mês</span>
        </div>

        <div className="stat-card">
          <span className="stat-card__value" style={{ color: 'var(--calm-300)' }}>
            {monthStats.totalMinutes} min
          </span>
          <span className="stat-card__label">Tempo meditado</span>
        </div>

        <div className="stat-card">
          <span className="stat-card__value" style={{ color: 'var(--aqua-300)' }}>
            {monthStats.journalCount}
          </span>
          <span className="stat-card__label">Páginas no diário</span>
        </div>

        <div className="stat-card">
          <span className="stat-card__value" style={{ fontSize: '1.35rem' }}>
            {monthStats.topMood
              ? `${monthStats.topMood.emoji} ${monthStats.topMood.label}`
              : '—'}
          </span>
          <span className="stat-card__label">Clima recente</span>
        </div>
      </section>

      <section className="glass-card">
        <div className="calendar-header">
          <button
            type="button"
            className="icon-btn"
            aria-label="Mês anterior"
            onClick={() => shiftMonth(-1)}
          >
            <ChevronLeft size={18} />
          </button>
          <span className="calendar-month">{monthLabel}</span>
          <button
            type="button"
            className="icon-btn"
            aria-label="Próximo mês"
            onClick={() => shiftMonth(1)}
          >
            <ChevronRight size={18} />
          </button>
        </div>

        <div className="calendar-weekdays">
          {WEEKDAYS.map((w, idx) => (
            <span key={idx} className="calendar-weekday">
              {w}
            </span>
          ))}
        </div>

        <div className="calendar-grid">
          {calendarCells.map((cell) => {
            if (!cell.day) {
              return <div key={cell.key} className="cal-day cal-day--empty" />;
            }
            const hasJournal = journalByDate.has(cell.key);
            const hasMeditation = meditationByDate.has(cell.key);
            const isToday = cell.key === todayKey;
            const isSelected = cell.key === selectedDay;

            const stateClass =
              hasJournal && hasMeditation
                ? 'cal-day--both'
                : hasJournal
                  ? 'cal-day--journal'
                  : hasMeditation
                    ? 'cal-day--meditation'
                    : '';

            return (
              <button
                key={cell.key}
                type="button"
                className={`cal-day ${stateClass} ${isToday ? 'cal-day--today' : ''} ${
                  isSelected ? 'cal-day--selected' : ''
                }`}
                onClick={() => setSelectedDay(cell.key)}
              >
                <span>{cell.day}</span>
                {(hasJournal || hasMeditation) && (
                  <span className="cal-dots" aria-hidden="true">
                    {hasJournal && <span className="cal-dot cal-dot--journal" />}
                    {hasMeditation && <span className="cal-dot cal-dot--meditation" />}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="legend-row">
          <span className="legend-item">
            <span className="legend-swatch" style={{ background: 'rgba(16, 185, 129, 0.5)' }} />
            Diário
          </span>
          <span className="legend-item">
            <span className="legend-swatch" style={{ background: 'rgba(56, 189, 248, 0.5)' }} />
            Meditação
          </span>
          <span className="legend-item">
            <span
              className="legend-swatch"
              style={{
                background: 'linear-gradient(135deg, #10b981, #38bdf8)',
              }}
            />
            Ambos
          </span>
        </div>
      </section>

      <section className="glass-card stack-sm">
        <div className="row-between">
          <div>
            <p className="eyebrow" style={{ marginBottom: 2 }}>
              Detalhe do dia
            </p>
            <h2 className="section-title">{formatDateShort(selectedDay)}</h2>
          </div>
          {onWriteForDate && selectedDay <= todayKey && (
            <button
              type="button"
              className="swap-btn"
              onClick={() => onWriteForDate(selectedDay)}
            >
              <BookOpen size={13} />
              <span>{selectedDay === todayKey ? 'Escrever hoje' : 'Escrever neste dia'}</span>
            </button>
          )}
        </div>

        {selectedEntries.length === 0 && selectedMeditations.length === 0 ? (
          <p className="micro-copy" style={{ fontSize: '0.86rem' }}>
            Um dia silencioso. Sem problema nenhum.
          </p>
        ) : (
          <div className="stack-sm">
            {selectedEntries.map((entry) => (
              <JournalEntryCard
                key={entry.id}
                entry={entry}
                expanded={!collapsedIds.has(entry.id)}
                onToggleExpand={() => toggleEntryExpanded(entry.id)}
                onEdit={onEditEntry}
                onDelete={onDeleteEntry}
                compactHeader
              />
            ))}

            {selectedMeditations.map((s) => {
              const modeDef = getMeditationModeById(s.mode);
              const detailBits: string[] = [];
              if (s.breathPattern) {
                detailBits.push(`Ritmo: ${getBreathPatternById(s.breathPattern).name}`);
              }
              if (s.mantraText) {
                const countInfo =
                  typeof s.mantraCount === 'number' && typeof s.mantraTarget === 'number'
                    ? ` (${s.mantraCount}/${s.mantraTarget})`
                    : '';
                detailBits.push(`Mantra: “${s.mantraText}”${countInfo}`);
              }
              if (s.intervalMinutes) {
                detailBits.push(`Sino a cada ${s.intervalMinutes} min`);
              }
              if (s.feelingAfter) {
                const afterMood = getMoodById(s.feelingAfter);
                detailBits.push(`Depois: ${afterMood.emoji} ${afterMood.label}`);
              }
              if (s.note) {
                detailBits.push(s.note);
              }
              return (
                <div key={s.id} className="prompt-card">
                  <div className="row-between">
                    <div className="row wrap" style={{ gap: 6 }}>
                      <Wind size={15} color="#7dd3fc" />
                      <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>
                        {modeDef.name}
                      </span>
                      <span className="entry-badge entry-badge--calm">
                        {s.durationMinutes} min
                      </span>
                    </div>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label="Remover sessão"
                      style={{ width: 30, height: 30 }}
                      onClick={() => onDeleteMeditation(s.id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                  {detailBits.length > 0 && (
                    <p className="micro-copy" style={{ lineHeight: 1.45 }}>
                      {detailBits.join(' · ')}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {meditations.length > 0 && (
        <section className="stack-sm">
          <h2 className="section-title">Últimas meditações</h2>
          <div className="stack-sm">
            {meditations.slice(0, 5).map((s) => (
              <div key={s.id} className="entry-card">
                <div className="row-between">
                  <div className="row">
                    <div className="entry-mood-badge" aria-hidden="true">
                      <Wind size={18} color="#7dd3fc" />
                    </div>
                    <div>
                      <div className="row" style={{ gap: 8 }}>
                        <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                          {getMeditationModeById(s.mode).name}
                        </span>
                        <span className="entry-badge entry-badge--calm">
                          {s.durationMinutes} min
                        </span>
                      </div>
                      <div className="micro-copy">
                        {formatDateShort(s.date)} · {formatTime(s.createdAt)}
                        {s.manual ? ' · manual' : ''}
                      </div>
                    </div>
                  </div>
                  {s.feelingAfter && (
                    <span style={{ fontSize: '1.2rem' }} title={getMoodById(s.feelingAfter).label}>
                      {getMoodById(s.feelingAfter).emoji}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
