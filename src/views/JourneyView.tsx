import { useMemo } from 'react';
import type { JournalEntry, MeditationSession } from '../types';
import { computeRoadmapProgress } from '../data/roadmap';
import EmeraldRoadmap from '../components/EmeraldRoadmap';

interface JourneyViewProps {
  entries: JournalEntry[];
  meditations: MeditationSession[];
}

export default function JourneyView({ entries, meditations }: JourneyViewProps) {
  const progress = useMemo(
    () => computeRoadmapProgress(meditations, entries.map((e) => e.date)),
    [meditations, entries]
  );

  return (
    <div className="view-enter">
      <section>
        <p className="eyebrow">Santuário mineral</p>
        <h1 className="display-title">Sua jornada.</h1>
        <p className="muted-copy" style={{ marginTop: 4 }}>
          Cada pausa acumulada desperta um cristal na caverna — nunca zera se você pular um dia.
        </p>
      </section>

      <EmeraldRoadmap meditations={meditations} entries={entries} />

      <div className="journey-footnote">
        <span>
          Total acumulado:{' '}
          <strong>
            {progress.totalDays} {progress.totalDays === 1 ? 'dia cuidado' : 'dias cuidados'}
          </strong>
        </span>
        <span>·</span>
        <span>
          <strong>{progress.totalMinutes} min</strong> meditados
        </span>
      </div>
    </div>
  );
}
