import type { MeditationModeId } from '../types';

export interface RoadmapMineral {
  id: string;
  order: number;
  title: string;
  mineralName: string;
  mineralNote: string;
  atmosphere: string;
  recommendedMode: MeditationModeId;
  requiredDays: number;
  requiredMinutes: number;
  scienceTitle: string;
  scienceSummary: string;
  scienceSource: string;
  color: string;
  glow: string;
  highlight: string;
  x: number; // Trail coordinate 0..400
  y: number; // Trail coordinate 0..1280
  side: 'left' | 'right' | 'center';
}

/**
 * 7 stations along the subterranean Emerald Cavern trail.
 * Progression is cumulative (never resets if you skip a day).
 * Each station pairs a mineral specimen from the emerald/teal family
 * with real meditation neuroscience and a recommended practice.
 */
export const ROADMAP_MINERALS: RoadmapMineral[] = [
  {
    id: 'serpentina',
    order: 1,
    title: 'Limiar do Primeiro Fôlego',
    mineralName: 'Serpentina',
    mineralNote: 'Pedra verde-musgo encontrada na boca das cavernas úmidas.',
    atmosphere: 'Poça de entrada',
    recommendedMode: 'respiracao',
    requiredDays: 1,
    requiredMinutes: 5,
    scienceTitle: 'Ativação parassimpática',
    scienceSummary:
      'Bastam poucos minutos de expiração mais lenta para estimular o nervo vago, reduzir a frequência cardíaca e sinalizar ao corpo que é seguro desacelerar.',
    scienceSource: 'Zaccaro et al., Frontiers in Human Neuroscience',
    color: '#34d399',
    glow: 'rgba(52, 211, 153, 0.5)',
    highlight: '#a7f3d0',
    x: 118,
    y: 1152,
    side: 'right',
  },
  {
    id: 'malaquita',
    order: 2,
    title: 'Pedra da Ancoragem',
    mineralName: 'Malaquita',
    mineralNote: 'Bandas em espiral que lembram anéis de árvore e o ir e vir do ar.',
    atmosphere: 'Salão musgoso',
    recommendedMode: 'body-scan',
    requiredDays: 3,
    requiredMinutes: 20,
    scienceTitle: 'Primeiros sinais de metaconsciência',
    scienceSummary:
      'Em poucas sessões o córtex pré-frontal começa a notar a mente vagando mais cedo. Perceber a distração já é a própria prática — não o erro.',
    scienceSource: 'Hasenkamp et al., NeuroImage',
    color: '#10b981',
    glow: 'rgba(16, 185, 129, 0.55)',
    highlight: '#6ee7b7',
    x: 282,
    y: 984,
    side: 'left',
  },
  {
    id: 'crisocola',
    order: 3,
    title: 'Pulso do Gelo',
    mineralName: 'Crisocola',
    mineralNote: 'Mineral de cobre onde o verde da mata se dissolve em azul-água.',
    atmosphere: 'Método Wim Hof',
    recommendedMode: 'wim-hof',
    requiredDays: 7,
    requiredMinutes: 45,
    scienceTitle: 'Modulação autonômica e energia (Wim Hof)',
    scienceSummary:
      'Respirações cíclicas profundas seguidas de retenção geram alcalose controlada, liberação voluntária de adrenalina e maior foco e disposição.',
    scienceSource: 'Kox et al., PNAS (2014)',
    color: '#14b8a6',
    glow: 'rgba(20, 184, 166, 0.52)',
    highlight: '#99f6e4',
    x: 114,
    y: 816,
    side: 'right',
  },
  {
    id: 'agua-marinha',
    order: 4,
    title: 'Terraço da Clareza',
    mineralName: 'Água-Marinha',
    mineralNote: 'Cristal límpido usado em antigos amuletos de travessia calma.',
    atmosphere: 'NSDR / Yoga Nidra',
    recommendedMode: 'nsdr',
    requiredDays: 14,
    requiredMinutes: 90,
    scienceTitle: 'Descanso profundo e recuperação neural',
    scienceSummary:
      'Protocolos de NSDR suavizam a hiperatividade da Rede de Modo Padrão e ajudam a restaurar reservas de atenção e dopamina basal após esforço mental.',
    scienceSource: 'Kjaer et al., Brain Research / Brewer et al., PNAS',
    color: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.54)',
    highlight: '#bae6fd',
    x: 286,
    y: 648,
    side: 'left',
  },
  {
    id: 'fluorita',
    order: 5,
    title: 'Altar da Flexibilidade',
    mineralName: 'Fluorita Verde',
    mineralNote: 'Octaedros translúcidos que guardam luz em ângulos secretos.',
    atmosphere: 'Galeria dos prismas',
    recommendedMode: 'silencio',
    requiredDays: 21,
    requiredMinutes: 150,
    scienceTitle: 'Atenção que retorna com leveza',
    scienceSummary:
      'Estudos mostram ganho de flexibilidade atencional: você continua tendo pensamentos, mas alterna de volta para o presente com menos esforço.',
    scienceSource: 'Lutz et al., Trends in Cognitive Sciences',
    color: '#2dd4bf',
    glow: 'rgba(45, 212, 191, 0.54)',
    highlight: '#99f6e4',
    x: 118,
    y: 480,
    side: 'right',
  },
  {
    id: 'jade-imperial',
    order: 6,
    title: 'Câmara de Jade',
    mineralName: 'Jade Imperial',
    mineralNote: 'Venerada há milênios como pedra de equilíbrio e presença silenciosa.',
    atmosphere: 'Compaixão (Metta)',
    recommendedMode: 'metta',
    requiredDays: 40,
    requiredMinutes: 300,
    scienceTitle: 'Afeto positivo e menor reatividade (Metta)',
    scienceSummary:
      'A prática de bondade amorosa fortalece circuitos de empatia e reduz a reatividade ao estresse social e à autocrítica rígida.',
    scienceSource: 'Fredrickson et al., JPSP / Hölzel et al.',
    color: '#4ade80',
    glow: 'rgba(74, 222, 128, 0.52)',
    highlight: '#bbf7d0',
    x: 280,
    y: 312,
    side: 'left',
  },
  {
    id: 'esmeralda',
    order: 7,
    title: 'Coração da Caverna',
    mineralName: 'Esmeralda Bruta',
    mineralNote: 'O núcleo prismático do refúgio — lapidado apenas pelo tempo e pelo ar.',
    atmosphere: 'Fenda celeste',
    recommendedMode: 'silencio',
    requiredDays: 60,
    requiredMinutes: 500,
    scienceTitle: 'A pausa como estado natural',
    scienceSummary:
      'Quando a meditação vira parte da textura do dia, seus efeitos deixam de morar só no timer e aparecem na forma como você escuta, decide e descansa.',
    scienceSource: 'Goleman & Davidson, Altered Traits',
    color: '#5eead4',
    glow: 'rgba(94, 234, 212, 0.68)',
    highlight: '#ecfdf5',
    x: 200,
    y: 132,
    side: 'center',
  },
];

export interface RoadmapProgress {
  totalDays: number;
  totalMinutes: number;
  unlockedIds: Set<string>;
  currentIndex: number; // highest unlocked index (-1 if none)
  nextMineral: RoadmapMineral | null;
  progressToNext: number; // 0..1
}

export function computeRoadmapProgress(
  meditations: Array<{ date: string; durationMinutes: number }>,
  journalDates: string[] = []
): RoadmapProgress {
  const activeDates = new Set<string>();
  let totalMinutes = 0;

  for (const m of meditations) {
    activeDates.add(m.date);
    totalMinutes += Math.max(0, m.durationMinutes);
  }
  // Journal days also gently nourish the cavern path
  for (const d of journalDates) {
    activeDates.add(d);
  }

  const totalDays = activeDates.size;
  const unlockedIds = new Set<string>();
  let currentIndex = -1;

  ROADMAP_MINERALS.forEach((item, idx) => {
    const unlocked = totalDays >= item.requiredDays && totalMinutes >= item.requiredMinutes;
    if (unlocked) {
      unlockedIds.add(item.id);
      currentIndex = idx;
    }
  });

  const nextMineral =
    currentIndex < ROADMAP_MINERALS.length - 1 ? ROADMAP_MINERALS[currentIndex + 1] : null;

  let progressToNext = 1;
  if (nextMineral) {
    const prev = currentIndex >= 0 ? ROADMAP_MINERALS[currentIndex] : null;
    const prevDays = prev ? prev.requiredDays : 0;
    const prevMins = prev ? prev.requiredMinutes : 0;

    const daySpan = Math.max(1, nextMineral.requiredDays - prevDays);
    const minSpan = Math.max(1, nextMineral.requiredMinutes - prevMins);

    const dayPct = Math.min(1, Math.max(0, (totalDays - prevDays) / daySpan));
    const minPct = Math.min(1, Math.max(0, (totalMinutes - prevMins) / minSpan));
    progressToNext = (dayPct + minPct) / 2;
  }

  return {
    totalDays,
    totalMinutes,
    unlockedIds,
    currentIndex,
    nextMineral,
    progressToNext,
  };
}
