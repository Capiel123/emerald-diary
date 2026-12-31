import type { JournalEntry, MeditationModeId, MeditationSession } from '../types';
import EmeraldRoadmap from '../components/EmeraldRoadmap';

interface JourneyViewProps {
  entries: JournalEntry[];
  meditations: MeditationSession[];
  onStartMode: (mode: MeditationModeId) => void;
}

export default function JourneyView({ entries, meditations, onStartMode }: JourneyViewProps) {
  return <EmeraldRoadmap meditations={meditations} entries={entries} onStartMode={onStartMode} />;
}
