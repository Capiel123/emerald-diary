import type { JournalEntry, MeditationSession } from '../types';
import EmeraldRoadmap from '../components/EmeraldRoadmap';

interface JourneyViewProps {
  entries: JournalEntry[];
  meditations: MeditationSession[];
}

export default function JourneyView({ entries, meditations }: JourneyViewProps) {
  return <EmeraldRoadmap meditations={meditations} entries={entries} />;
}
