import { useEffect, useMemo, useState } from 'react';
import { BookOpenText, Download, Search, X } from 'lucide-react';
import type { JournalEntry, JournalTemplateGroup, MoodId } from '../types';
import {
  JOURNAL_TEMPLATE_GROUPS,
  MOODS,
  getActiveYearEndWindow,
  getMoodById,
  getTechniqueById,
  getTemplateGroupById,
} from '../data/prompts';
import {
  formatDateLong,
  formatDateShort,
  normalizeEntrySections,
} from '../lib/storage';
import JournalComposer from '../components/JournalComposer';
import JournalEntryCard from '../components/JournalEntryCard';

interface JournalViewProps {
  entries: JournalEntry[];
  initialMood: MoodId | null;
  targetDate?: string | null;
  externalEditingEntry?: JournalEntry | null;
  chimeEnabled?: boolean;
  onConsumeInitialMood: () => void;
  onConsumeTargetDate?: () => void;
  onConsumeExternalEdit?: () => void;
  onExportJson?: () => void;
  onSaveEntry: (entry: JournalEntry) => void;
  onDeleteEntry: (id: string) => void;
}

function entryMatchesQuery(entry: JournalEntry, normalizedQuery: string): boolean {
  if (!normalizedQuery) return true;
  const mood = getMoodById(entry.mood);
  const sections = normalizeEntrySections(entry);
  const haystack: string[] = [mood.label, ...(entry.tags ?? [])];

  for (const sec of sections) {
    const tech = getTechniqueById(sec.technique);
    const group = getTemplateGroupById(tech.group);
    haystack.push(tech.name, tech.shortName, group.name);
    for (const p of sec.prompts) {
      haystack.push(p.question, p.answer);
    }
    if (sec.dbtCard) {
      haystack.push('dbt', 'diary card', ...sec.dbtCard.skills);
    }
    if (sec.dream) {
      haystack.push(
        'sonho',
        sec.dream.mode,
        sec.dream.title,
        sec.dream.atmosphere,
        sec.dream.symbols,
        ...sec.dream.states
      );
    }
  }

  return haystack.some((text) => text.toLowerCase().includes(normalizedQuery));
}

function dayHeaderTitle(dateKey: string): string {
  const short = formatDateShort(dateKey);
  const long = formatDateLong(dateKey);
  if (short === 'Hoje' || short === 'Ontem') {
    return `${short} · ${long}`;
  }
  return long;
}

export default function JournalView({
  entries,
  initialMood,
  targetDate,
  externalEditingEntry,
  chimeEnabled = true,
  onConsumeInitialMood,
  onConsumeTargetDate,
  onConsumeExternalEdit,
  onExportJson,
  onSaveEntry,
  onDeleteEntry,
}: JournalViewProps) {
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    () => new Set(entries.slice(0, 3).map((e) => e.id))
  );
  const [filterGroup, setFilterGroup] = useState<JournalTemplateGroup | 'all'>('all');
  const [filterMood, setFilterMood] = useState<MoodId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [composerGroup, setComposerGroup] = useState<JournalTemplateGroup | null>(null);

  useEffect(() => {
    if (externalEditingEntry) {
      setEditingEntry(externalEditingEntry);
      setExpandedIds((prev) => {
        const next = new Set(prev);
        next.add(externalEditingEntry.id);
        return next;
      });
      onConsumeExternalEdit?.();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [externalEditingEntry, onConsumeExternalEdit]);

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
      entries.some(
        (e) =>
          (e.technique === 'retrospectiva-ano' ||
            normalizeEntrySections(e).some((s) => s.technique === 'retrospectiva-ano')) &&
          e.yearEndYear === yearEndYear
      ),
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

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredEntries = useMemo(() => {
    return entries
      .filter((entry) => {
        const sections = normalizeEntrySections(entry);
        const matchGroup =
          filterGroup === 'all' ||
          sections.some((sec) => getTechniqueById(sec.technique).group === filterGroup);
        const matchMood = filterMood === 'all' || entry.mood === filterMood;
        const matchQuery = entryMatchesQuery(entry, normalizedQuery);
        return matchGroup && matchMood && matchQuery;
      })
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [entries, filterGroup, filterMood, normalizedQuery]);

  const groupedByDay = useMemo(() => {
    const groups: Array<{ date: string; items: JournalEntry[] }> = [];
    const map = new Map<string, JournalEntry[]>();
    for (const entry of filteredEntries) {
      let list = map.get(entry.date);
      if (!list) {
        list = [];
        map.set(entry.date, list);
        groups.push({ date: entry.date, items: list });
      }
      list.push(entry);
    }
    return groups;
  }, [filteredEntries]);

  const allExpanded =
    filteredEntries.length > 0 && filteredEntries.every((e) => expandedIds.has(e.id));

  const toggleExpandAll = () => {
    if (allExpanded) {
      setExpandedIds(new Set());
    } else {
      setExpandedIds(new Set(filteredEntries.map((e) => e.id)));
    }
  };

  const toggleExpandOne = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSave = (entry: JournalEntry) => {
    onSaveEntry(entry);
    setEditingEntry(null);
    if (initialMood) onConsumeInitialMood();
    if (targetDate) onConsumeTargetDate?.();
    setExpandedIds((prev) => {
      const next = new Set(prev);
      next.add(entry.id);
      return next;
    });
  };

  const handleEditEntry = (entry: JournalEntry) => {
    setEditingEntry(entry);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="view-enter">
      <section>
        <p className="eyebrow">Diário guiado</p>
        <h1 className="display-title">Suas páginas.</h1>
        <p className="muted-copy" style={{ marginTop: 4 }}>
          Combine quantos modos quiser na mesma página — tudo fica guardado junto e completo.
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
        <div className="row-between" style={{ flexWrap: 'wrap', gap: 8 }}>
          <div>
            <h2 className="section-title">Memórias</h2>
            <span className="micro-copy">
              {filteredEntries.length} {filteredEntries.length === 1 ? 'página' : 'páginas'}
              {groupedByDay.length > 0
                ? ` em ${groupedByDay.length} ${groupedByDay.length === 1 ? 'dia' : 'dias'}`
                : ''}
            </span>
          </div>

          {entries.length > 0 && (
            <div className="row" style={{ gap: 6 }}>
              {filteredEntries.length > 0 && (
                <button
                  type="button"
                  className="swap-btn"
                  onClick={toggleExpandAll}
                >
                  <span>{allExpanded ? 'Recolher' : 'Expandir tudo'}</span>
                </button>
              )}
              {onExportJson && (
                <button
                  type="button"
                  className="swap-btn"
                  onClick={onExportJson}
                  title="Exportar JSON completo para backup e análise por IA"
                >
                  <Download size={12} />
                  <span>Exportar JSON</span>
                </button>
              )}
            </div>
          )}
        </div>

        {entries.length > 0 && (
          <div className="stack-sm">
            <div className="journal-search">
              <Search size={15} className="journal-search__icon" aria-hidden="true" />
              <input
                type="search"
                className="journal-search__input"
                placeholder="Buscar em perguntas, respostas, tags ou sonhos..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Buscar registros do diário"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="journal-search__clear"
                  aria-label="Limpar busca"
                  onClick={() => setSearchQuery('')}
                >
                  <X size={14} />
                </button>
              )}
            </div>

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
                : 'Nenhuma página com esse filtro ou busca.'}
            </p>
          </div>
        ) : (
          <div className="stack-md">
            {groupedByDay.map((dayGroup) => (
              <div key={dayGroup.date} className="day-group">
                <div className="day-group__header">
                  <h3 className="day-group__title">{dayHeaderTitle(dayGroup.date)}</h3>
                  <span className="micro-copy">
                    {dayGroup.items.length}{' '}
                    {dayGroup.items.length === 1 ? 'registro' : 'registros'}
                  </span>
                </div>
                <div className="stack-sm">
                  {dayGroup.items.map((entry) => (
                    <JournalEntryCard
                      key={entry.id}
                      entry={entry}
                      expanded={expandedIds.has(entry.id)}
                      onToggleExpand={() => toggleExpandOne(entry.id)}
                      onEdit={handleEditEntry}
                      onDelete={onDeleteEntry}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
