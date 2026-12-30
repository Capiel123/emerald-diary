export interface RoadmapMineral {
  id: string;
  order: number;
  title: string;
  mineralName: string;
  mineralNote: string;
  atmosphere: string;
  requiredDays: number;
  requiredMinutes: number;
  scienceTitle: string;
  scienceSummary: string;
  scienceSource: string;
  color: string;
  glow: string;
  highlight: string;
  x: number; // SVG viewBox 0..420
  y: number; // SVG viewBox 0..760
  side: 'left' | 'right' | 'center';
}

/**
 * 7 stations along the subterranean Emerald Cavern trail.
 * Progression is cumulative (never resets if you skip a day).
 * Each station pairs a mineral specimen from the emerald/teal family
 * with real meditation neuroscience and contemplative wonder.
 */
export const ROADMAP_MINERALS: RoadmapMineral[] = [
  {
    id: 'serpentina',
    order: 1,
    title: 'Limiar do Primeiro Fôlego',
    mineralName: 'Serpentina',
    mineralNote: 'Pedra verde-musgo encontrada na boca das cavernas úmidas.',
    atmosphere: 'Poça de entrada',
    requiredDays: 1,
    requiredMinutes: 5,
    scienceTitle: 'Ativação parassimpática',
    scienceSummary:
      'Bastam poucos minutos de expiração mais lenta para estimular o nervo vago, reduzir a frequência cardíaca e sinalizar ao corpo que é seguro desacelerar.',
    scienceSource: 'Zaccaro et al., Frontiers in Human Neuroscience',
    color: '#34d399',
    glow: 'rgba(52, 211, 153, 0.45)',
    highlight: '#a7f3d0',
    x: 112,
    y: 676,
    side: 'right',
  },
  {
    id: 'malaquita',
    order: 2,
    title: 'Lanterna da Ancoragem',
    mineralName: 'Malaquita',
    mineralNote: 'Bandas em espiral que lembram anéis de árvore e o ir e vir do ar.',
    atmosphere: 'Poste de latão',
    requiredDays: 3,
    requiredMinutes: 20,
    scienceTitle: 'Primeiros sinais de metaconsciência',
    scienceSummary:
      'Em poucas sessões o córtex pré-frontal começa a notar a mente vagando mais cedo. Perceber a distração já é a própria prática — não o erro.',
    scienceSource: 'Hasenkamp et al., NeuroImage',
    color: '#10b981',
    glow: 'rgba(16, 185, 129, 0.5)',
    highlight: '#6ee7b7',
    x: 300,
    y: 582,
    side: 'left',
  },
  {
    id: 'crisocola',
    order: 3,
    title: 'Ponte das Águas Quietas',
    mineralName: 'Crisocola',
    mineralNote: 'Mineral de cobre onde o verde da mata se dissolve em azul-água.',
    atmosphere: 'Ponte de madeira',
    requiredDays: 7,
    requiredMinutes: 45,
    scienceTitle: 'O gatilho do hábito leve',
    scienceSummary:
      'Repetir pausas curtas no mesmo contexto cria uma trilha neural mais econômica: sentar e respirar deixa de exigir tanta força de vontade.',
    scienceSource: 'Lally et al., European Journal of Social Psychology',
    color: '#14b8a6',
    glow: 'rgba(20, 184, 166, 0.48)',
    highlight: '#99f6e4',
    x: 118,
    y: 486,
    side: 'right',
  },
  {
    id: 'agua-marinha',
    order: 4,
    title: 'Terraço da Clareza',
    mineralName: 'Água-Marinha',
    mineralNote: 'Cristal límpido usado em antigos amuletos de travessia calma.',
    atmosphere: 'Astrolábio suspenso',
    requiredDays: 14,
    requiredMinutes: 90,
    scienceTitle: 'Menor ruído na Rede de Modo Padrão',
    scienceSummary:
      'A prática regular suaviza a hiperatividade ligada à ruminação — aquele diálogo repetitivo sobre o passado ou o que ainda não aconteceu.',
    scienceSource: 'Brewer et al., PNAS',
    color: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.48)',
    highlight: '#bae6fd',
    x: 298,
    y: 390,
    side: 'left',
  },
  {
    id: 'fluorita',
    order: 5,
    title: 'Altar da Flexibilidade',
    mineralName: 'Fluorita Verde',
    mineralNote: 'Octaedros translúcidos que guardam luz em ângulos secretos.',
    atmosphere: 'Altar de prismas',
    requiredDays: 21,
    requiredMinutes: 150,
    scienceTitle: 'Atenção que retorna com leveza',
    scienceSummary:
      'Estudos mostram ganho de flexibilidade atencional: você continua tendo pensamentos, mas alterna de volta para o presente com menos esforço.',
    scienceSource: 'Lutz et al., Trends in Cognitive Sciences',
    color: '#2dd4bf',
    glow: 'rgba(45, 212, 191, 0.5)',
    highlight: '#99f6e4',
    x: 120,
    y: 294,
    side: 'right',
  },
  {
    id: 'jade-imperial',
    order: 6,
    title: 'Câmara de Jade',
    mineralName: 'Jade Imperial',
    mineralNote: 'Venerada há milênios como pedra de equilíbrio e presença silenciosa.',
    atmosphere: 'Arco de jade',
    requiredDays: 40,
    requiredMinutes: 300,
    scienceTitle: 'Estabilidade emocional (protocolos MBSR)',
    scienceSummary:
      'Perto das 8 semanas de prática acumulada, protocolos clínicos observam menor reatividade da amígdala e maior regulação diante do estresse cotidiano.',
    scienceSource: 'Hölzel et al., Psychiatry Research',
    color: '#4ade80',
    glow: 'rgba(74, 222, 128, 0.48)',
    highlight: '#bbf7d0',
    x: 296,
    y: 198,
    side: 'left',
  },
  {
    id: 'esmeralda',
    order: 7,
    title: 'Coração da Caverna',
    mineralName: 'Esmeralda Bruta',
    mineralNote: 'O núcleo prismático do refúgio — lapidado apenas pelo tempo e pelo ar.',
    atmosphere: 'Fenda celeste',
    requiredDays: 60,
    requiredMinutes: 500,
    scienceTitle: 'A pausa como estado natural',
    scienceSummary:
      'Quando a meditação vira parte da textura do dia, seus efeitos deixam de morar só no timer e aparecem na forma como você escuta, decide e descansa.',
    scienceSource: 'Goleman & Davidson, Altered Traits',
    color: '#5eead4',
    glow: 'rgba(94, 234, 212, 0.62)',
    highlight: '#ecfdf5',
    x: 210,
    y: 112,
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
