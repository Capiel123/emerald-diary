import type {
  BreathPatternId,
  JournalTechniqueId,
  MeditationModeId,
  MoodOption,
} from '../types';

export const MOODS: MoodOption[] = [
  { id: 'sereno', emoji: '😌', label: 'Sereno', tint: '#34d399' },
  { id: 'grato', emoji: '🌿', label: 'Grato', tint: '#2dd4bf' },
  { id: 'leve', emoji: '✨', label: 'Leve', tint: '#7dd3fc' },
  { id: 'pensativo', emoji: '🌙', label: 'Pensativo', tint: '#38bdf8' },
  { id: 'cansado', emoji: '🫧', label: 'Cansado', tint: '#5eead4' },
  { id: 'ansioso', emoji: '🌊', label: 'Agitado', tint: '#93c5fd' },
];

export const CONTEXT_TAGS = ['Descanso', 'Foco', 'Saúde', 'Relações', 'Ideia', 'Silêncio'];

export interface TechniqueDefinition {
  id: JournalTechniqueId;
  name: string;
  shortName: string;
  description: string;
  durationHint: string;
  freeform?: boolean;
  defaultPrompts: string[];
  altPrompts: string[][];
}

export const TECHNIQUES: TechniqueDefinition[] = [
  {
    id: 'checkin',
    name: 'Check-in Rápido',
    shortName: 'Check-in',
    description: 'Três linhas gentis para aliviar a cabeça e seguir o dia.',
    durationHint: '1 min',
    defaultPrompts: [
      'O que está ocupando mais espaço na minha mente agora?',
      'Qual pequeno gesto faria bem ao meu resto de dia?',
    ],
    altPrompts: [
      [
        'O que está ocupando mais espaço na minha mente agora?',
        'Se eu pudesse soltar uma cobrança hoje, qual seria?',
        'Como meu corpo está se sentindo neste instante?',
      ],
      [
        'Qual pequeno gesto faria bem ao meu resto de dia?',
        'O que merece um pouco mais de leveza agora?',
        'Qual é a única coisa que realmente importa hoje?',
      ],
    ],
  },
  {
    id: 'gratidao',
    name: '3 Gratidões',
    shortName: 'Gratidão',
    description: 'Treina o olhar para detalhes bons — mesmo em dias comuns.',
    durationHint: '2 min',
    defaultPrompts: [
      'Algo simples que tornou meu dia mais confortável:',
      'Uma pessoa, conversa ou memória que trouxe calma:',
      'Uma pequena coisa em mim que aprecio hoje:',
    ],
    altPrompts: [
      [
        'Algo simples que tornou meu dia mais confortável:',
        'Um momento pequeno que me fez sorrir ou respirar melhor:',
        'Um detalhe bonito que reparei hoje:',
      ],
      [
        'Uma pessoa, conversa ou memória que trouxe calma:',
        'Um gesto de gentileza que recebi ou ofereci:',
        'Algo que funcionou bem, mesmo sem esforço extra:',
      ],
      [
        'Uma pequena coisa em mim que aprecio hoje:',
        'Algo que aprendi ou percebi com mais clareza:',
        'Um motivo tranquilo para agradecer ao fechar o dia:',
      ],
    ],
  },
  {
    id: 'estoico',
    name: 'Noite Estoica',
    shortName: 'Estoica',
    description: 'Reflexão breve para encerrar o dia com clareza e paz.',
    durationHint: '3 min',
    defaultPrompts: [
      'O que fiz bem hoje, mesmo que tenha sido pequeno?',
      'O que está fora do meu controle e posso deixar ir?',
      'O que vou levar de aprendizado para amanhã?',
    ],
    altPrompts: [
      [
        'O que fiz bem hoje, mesmo que tenha sido pequeno?',
        'Em que momento hoje consegui manter a calma?',
        'Qual atitude de hoje me deixou em paz?',
      ],
      [
        'O que está fora do meu controle e posso deixar ir?',
        'Qual preocupação de hoje posso entregar ao silêncio?',
        'Onde gastei energia que não precisava?',
      ],
      [
        'O que vou levar de aprendizado para amanhã?',
        'Como quero me sentir ao acordar amanhã?',
        'O que faria de um jeito mais gentil na próxima vez?',
      ],
    ],
  },
  {
    id: 'livre',
    name: 'Mente Livre',
    shortName: 'Livre',
    description: 'Espaço aberto para despejar pensamentos sem regras.',
    durationHint: 'no seu tempo',
    freeform: true,
    defaultPrompts: ['Escreva do jeito que vier, uma palavra ou um parágrafo:'],
    altPrompts: [
      [
        'Escreva do jeito que vier, uma palavra ou um parágrafo:',
        'Se sua mente pudesse desabafar sem filtro por um minuto, o que ela diria?',
        'Anote ideias, sensações ou qualquer coisa que queira guardar:',
      ],
    ],
  },
];

export interface MeditationModeDefinition {
  id: MeditationModeId;
  name: string;
  shortName: string;
  description: string;
  presets: number[];
  defaultMinutes: number;
}

export const MEDITATION_MODES: MeditationModeDefinition[] = [
  {
    id: 'body-scan',
    name: 'Escaneamento Corporal',
    shortName: 'Corpo',
    description: 'Percorra o corpo com atenção leve, soltando tensões sem esforço.',
    presets: [3, 5, 10, 15, 20],
    defaultMinutes: 5,
  },
  {
    id: 'respiracao',
    name: 'Respiração Calma',
    shortName: 'Respiração',
    description: 'Acompanhe o pulso luminoso para desacelerar o ritmo interno.',
    presets: [2, 3, 5, 10],
    defaultMinutes: 3,
  },
  {
    id: 'silencio',
    name: 'Silêncio Livre',
    shortName: 'Silêncio',
    description: 'Apenas você, um timer sereno e um sino suave no início e no fim.',
    presets: [5, 10, 15, 20, 30],
    defaultMinutes: 10,
  },
];

export interface BodyScanCue {
  area: string;
  instruction: string;
}

export const BODY_SCAN_CUES: BodyScanCue[] = [
  {
    area: 'Respiração & Postura',
    instruction: 'Sinta o apoio do corpo onde você está e faça duas respirações profundas e lentas.',
  },
  {
    area: 'Rosto & Mandíbula',
    instruction: 'Suavize a testa, ao redor dos olhos e deixe a mandíbula relaxar levemente.',
  },
  {
    area: 'Pescoço & Ombros',
    instruction: 'Ao expirar, permita que os ombros desçam para longe das orelhas.',
  },
  {
    area: 'Peito & Respiração',
    instruction: 'Observe o movimento tranquilo do ar entrando e saindo, sem tentar mudá-lo.',
  },
  {
    area: 'Abdômen & Lombar',
    instruction: 'Solte qualquer tensão guardada na barriga e perceba as costas apoiadas.',
  },
  {
    area: 'Braços & Mãos',
    instruction: 'Note a temperatura das palmas e o peso sereno dos braços.',
  },
  {
    area: 'Pernas & Pés',
    instruction: 'Atenção às pernas, tornozelos e solas dos pés tocando o chão ou o colchão.',
  },
  {
    area: 'Corpo Inteiro',
    instruction: 'Perceba o corpo como um todo, calmo e presente neste instante.',
  },
];

export interface BreathPhase {
  label: string;
  seconds: number;
  scale: number;
}

export interface BreathPatternDefinition {
  id: BreathPatternId;
  name: string;
  ratio: string;
  description: string;
  phases: BreathPhase[];
}

export const BREATH_PATTERNS: BreathPatternDefinition[] = [
  {
    id: 'quadrada',
    name: 'Quadrada',
    ratio: '4 · 4 · 4',
    description: 'Equilíbrio suave para focar e acalmar.',
    phases: [
      { label: 'Inspire', seconds: 4, scale: 1.18 },
      { label: 'Segure', seconds: 4, scale: 1.18 },
      { label: 'Expire', seconds: 4, scale: 0.84 },
    ],
  },
  {
    id: 'relaxante',
    name: 'Relaxante',
    ratio: '4 · 7 · 8',
    description: 'Expirações longas para soltar a agitação.',
    phases: [
      { label: 'Inspire', seconds: 4, scale: 1.2 },
      { label: 'Segure', seconds: 7, scale: 1.2 },
      { label: 'Expire', seconds: 8, scale: 0.82 },
    ],
  },
];

export const GENTLE_PHRASES = [
  'Um minuto de calma já muda o tom do dia.',
  'Sem pressa e sem cobrança — volte sempre que quiser.',
  'Uma frase curta também é uma boa página.',
  'Você não precisa resolver tudo hoje. Só respirar.',
  'Cada pausa consciente lapida um pouco mais de clareza.',
];

export function getGreeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'Bom dia';
  if (hour >= 12 && hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function getMoodById(id: string): MoodOption {
  return MOODS.find((mood) => mood.id === id) ?? MOODS[0];
}

export function getTechniqueById(id: JournalTechniqueId): TechniqueDefinition {
  return TECHNIQUES.find((tech) => tech.id === id) ?? TECHNIQUES[0];
}

export function getMeditationModeById(id: MeditationModeId): MeditationModeDefinition {
  return MEDITATION_MODES.find((mode) => mode.id === id) ?? MEDITATION_MODES[0];
}

export function getBreathPatternById(id: BreathPatternId): BreathPatternDefinition {
  return BREATH_PATTERNS.find((pattern) => pattern.id === id) ?? BREATH_PATTERNS[0];
}
