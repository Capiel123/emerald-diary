import type {
  BreathPatternId,
  JournalTechniqueId,
  JournalTemplateGroup,
  MeditationModeId,
  MoodOption,
} from '../types';

export const MOODS: MoodOption[] = [
  { id: 'sereno', emoji: '😌', label: 'Sereno', tint: '#34d399' },
  { id: 'grato', emoji: '🌿', label: 'Grato', tint: '#2dd4bf' },
  { id: 'leve', emoji: '✨', label: 'Leve', tint: '#7dd3fc' },
  { id: 'animado', emoji: '🌟', label: 'Animado', tint: '#6ee7b7' },
  { id: 'focado', emoji: '🎯', label: 'Focado', tint: '#38bdf8' },
  { id: 'pensativo', emoji: '🌙', label: 'Pensativo', tint: '#818cf8' },
  { id: 'cansado', emoji: '🫧', label: 'Cansado', tint: '#5eead4' },
  { id: 'ansioso', emoji: '🌊', label: 'Agitado', tint: '#93c5fd' },
  { id: 'triste', emoji: '🌧️', label: 'Triste', tint: '#94a3b8' },
];

export const CONTEXT_TAGS = ['Descanso', 'Foco', 'Saúde', 'Relações', 'Ideia', 'Silêncio'];

export const DBT_SKILLS = [
  'Pausa / STOP',
  'Pedra cinza',
  'Ação oposta',
  'Respiração',
  'Aceitação radical',
  'Check the Facts',
];

export const DREAM_STATES = [
  'Sonho lúcido',
  'Hipnagógico',
  'Recorrente',
  'Pesadelo',
  'Vívido',
  'Simbólico',
];

export interface TemplateGroupDefinition {
  id: JournalTemplateGroup;
  name: string;
  description: string;
  defaultTechnique: JournalTechniqueId;
}

export const JOURNAL_TEMPLATE_GROUPS: TemplateGroupDefinition[] = [
  {
    id: 'livre',
    name: 'Livre',
    description: 'Check-in rápido, brain dump (timer 5 min), gratidão ou noite estoica.',
    defaultTechnique: 'checkin',
  },
  {
    id: 'dbt',
    name: 'DBT',
    description: 'Check the Facts (fatos vs suposições) ou Diary Card de 0 a 5.',
    defaultTechnique: 'dbt-facts',
  },
  {
    id: 'tcc',
    name: 'TCC',
    description: 'Registro de Pensamentos Disfuncionais (RPD) com visão realista.',
    defaultTechnique: 'tcc-rpd',
  },
  {
    id: 'sombra',
    name: 'Sombra',
    description: 'Psicologia analítica: padrões repetitivos e gatilhos emocionais.',
    defaultTechnique: 'sombra',
  },
  {
    id: 'sonhos',
    name: 'Sonhos',
    description: 'Escrita automática surrealista ao acordar ou hipnagógica (Dalí).',
    defaultTechnique: 'sonhos',
  },
  {
    id: 'ano',
    name: 'Fim de Ano',
    description: 'Retrospectiva anual curta com escrita expressiva, autocompaixão e intenção.',
    defaultTechnique: 'retrospectiva-ano',
  },
];

export interface TechniqueDefinition {
  id: JournalTechniqueId;
  group: JournalTemplateGroup;
  name: string;
  shortName: string;
  description: string;
  durationHint: string;
  freeform?: boolean;
  hasBrainDumpTimer?: boolean;
  defaultPrompts: string[];
  altPrompts: string[][];
}

export const TECHNIQUES: TechniqueDefinition[] = [
  {
    id: 'checkin',
    group: 'livre',
    name: 'Check-in Rápido',
    shortName: 'Check-in',
    description: 'Duas linhas gentis para aliviar a cabeça e seguir o dia.',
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
    id: 'livre',
    group: 'livre',
    name: 'Brain Dump / Fluxo Livre',
    shortName: 'Brain Dump',
    description: 'Escrita livre sem filtro (psicanálise / desabafo). Timer opcional de 5 min.',
    durationHint: '5 min opc.',
    freeform: true,
    hasBrainDumpTimer: true,
    defaultPrompts: ['Escreva sem filtro, como vier — sem corrigir nada:'],
    altPrompts: [
      [
        'Escreva sem filtro, como vier — sem corrigir nada:',
        'Se sua mente pudesse esvaziar tudo por 5 minutos, o que sairia primeiro?',
        'Anote ideias, tensões soltas ou associações livres:',
      ],
    ],
  },
  {
    id: 'gratidao',
    group: 'livre',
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
    group: 'livre',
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
    id: 'dbt-facts',
    group: 'dbt',
    name: 'DBT · Check the Facts',
    shortName: 'Fatos',
    description: 'Separa fatos puros do que a mente inventou para chegar à Mente Sábia.',
    durationHint: '3 min',
    defaultPrompts: [
      'O que aconteceu (apenas fatos puros, como uma câmera filmaria)?',
      'O que a mente inventou, supôs ou exagerou?',
      'Resposta equilibrada (Mente Sábia):',
      'Ação prática ou limite gentil:',
    ],
    altPrompts: [[], [], [], []],
  },
  {
    id: 'dbt-card',
    group: 'dbt',
    name: 'DBT · Diary Card',
    shortName: 'Diary Card',
    description: 'Check-in numérico de 0 a 5 para humor, estresse, sono e habilidades.',
    durationHint: '1 min',
    defaultPrompts: ['Observação breve sobre o que ajudou ou pesou hoje (opcional):'],
    altPrompts: [[]],
  },
  {
    id: 'tcc-rpd',
    group: 'tcc',
    name: 'TCC · RPD',
    shortName: 'RPD',
    description: 'Registro de Pensamentos Disfuncionais para testar crenças automáticas.',
    durationHint: '4 min',
    defaultPrompts: [
      'Situação (onde, quando, o que disparou):',
      'Pensamento automático que surgiu:',
      'Evidências a favor desse pensamento:',
      'Evidências contra esse pensamento:',
      'Pensamento alternativo realista:',
    ],
    altPrompts: [[], [], [], [], []],
  },
  {
    id: 'sombra',
    group: 'sombra',
    name: 'Trabalho de Sombra',
    shortName: 'Sombra',
    description: 'Psicologia analítica: padrões repetitivos e gatilhos sem julgamento.',
    durationHint: '3 min',
    defaultPrompts: [
      'O que me incomodou ou disparou uma reação forte hoje?',
      'Esse padrão já se repetiu antes? De onde ele parece vir?',
      'Qual necessidade minha estava pedindo atenção ali?',
    ],
    altPrompts: [
      [
        'O que me incomodou ou disparou uma reação forte hoje?',
        'Qual traço em outra pessoa mexeu comigo hoje?',
        'Em que momento senti vontade de me esconder ou reagir no automático?',
      ],
      [
        'Esse padrão já se repetiu antes? De onde ele parece vir?',
        'Que papel eu costumo assumir quando me sinto assim?',
        'O que estou tentando proteger quando reajo desse jeito?',
      ],
      [
        'Qual necessidade minha estava pedindo atenção ali?',
        'Se essa parte difícil pudesse falar com calma, o que diria?',
        'Como posso acolher isso com mais consciência na próxima vez?',
      ],
    ],
  },
  {
    id: 'sonhos',
    group: 'sonhos',
    name: 'Diário de Sonhos',
    shortName: 'Sonhos',
    description: 'Escrita automática surrealista ao acordar ou no limite hipnagógico (Dalí).',
    durationHint: 'rápido',
    freeform: true,
    defaultPrompts: ['Descrição livre (antes que a imagem suma):'],
    altPrompts: [
      [
        'Descrição livre (antes que a imagem suma):',
        'Escrita automática: anote fragmentos, cenas, vozes e cores sem ordem lógica:',
        'Que imagem surgiu bem na fronteira entre o sono e a vigília?',
      ],
    ],
  },
  {
    id: 'retrospectiva-ano',
    group: 'ano',
    name: 'Retrospectiva do Ano',
    shortName: 'Fim de Ano',
    description: '5 perguntas curtas com base em escrita expressiva (Pennebaker), autocompaixão e intenção para o próximo ciclo.',
    durationHint: '5 min',
    defaultPrompts: [
      '2 ou 3 momentos deste ano que merecem ficar guardados:',
      'O que mais pesou — e o que você aprendeu atravessando isso?',
      'Pelo que você quer agradecer a si mesmo ao fechar este ciclo?',
      'Qual hábito, pressão ou preocupação você escolhe deixar para trás?',
      'Uma palavra ou direção simples para guiar o próximo ano:',
    ],
    altPrompts: [
      [
        '2 ou 3 momentos deste ano que merecem ficar guardados:',
        'Qual memória pequena te fez sentir mais você mesmo este ano?',
      ],
      [
        'O que mais pesou — e o que você aprendeu atravessando isso?',
        'Qual desafio te surpreendeu pela forma como você lidou?',
      ],
      [
        'Pelo que você quer agradecer a si mesmo ao fechar este ciclo?',
        'O que você conquistou mesmo sem muita gente notar?',
      ],
      [
        'Qual hábito, pressão ou preocupação você escolhe deixar para trás?',
        'O que deixou de fazer sentido e pode ficar neste ano?',
      ],
      [
        'Uma palavra ou direção simples para guiar o próximo ano:',
        'Como você gostaria de se sentir na maior parte do próximo ano?',
      ],
    ],
  },
];

export interface MeditationModeDefinition {
  id: MeditationModeId;
  name: string;
  shortName: string;
  description: string;
  scienceNote: string;
  feelingHint: string;
  safetyNote?: string;
  presets: number[];
  defaultMinutes: number;
}

export const MEDITATION_MODES: MeditationModeDefinition[] = [
  {
    id: 'body-scan',
    name: 'Escaneamento Corporal',
    shortName: 'Corpo',
    description: 'Percorra o corpo com atenção leve, soltando tensões sem esforço.',
    scienceNote: 'Treina interocepção e reduz tensão muscular (base MBSR).',
    feelingHint: 'Ombros mais baixos, mandíbula solta e presença física tranquila.',
    presets: [3, 5, 10, 15, 20],
    defaultMinutes: 5,
  },
  {
    id: 'respiracao',
    name: 'Respiração Calma',
    shortName: 'Respiração',
    description: 'Acompanhe o pulso luminoso para desacelerar o ritmo interno.',
    scienceNote: 'Expirações longas estimulam o nervo vago e a variabilidade cardíaca.',
    feelingHint: 'Batimentos desacelerando e a mente saindo do modo alerta.',
    presets: [2, 3, 5, 10],
    defaultMinutes: 3,
  },
  {
    id: 'silencio',
    name: 'Vipassana / Silêncio',
    shortName: 'Vipassana',
    description: 'Observação aberta e silêncio livre com sino suave em intervalos opcionais.',
    scienceNote: 'Fortalece atenção sustentada e percepção de pensamentos sem julgamento.',
    feelingHint: 'Espaço mental mais silencioso — pensamentos vêm e vão sem prender.',
    presets: [5, 10, 15, 20, 30],
    defaultMinutes: 10,
  },
  {
    id: 'ev',
    name: 'EV / Ondas (MBE)',
    shortName: 'EV / MBE',
    description: 'Onda vertical subindo e descendo pelo corpo, acelerando com haptics.',
    scienceNote: 'Mobilização Básica de Energias (MBE) + interocepção com olhos fechados.',
    feelingHint: 'Pulso claro percorrendo dos pés à cabeça, gerando foco e vitalidade.',
    presets: [3, 5, 10, 15],
    defaultMinutes: 5,
  },
  {
    id: 'mantra',
    name: 'Mantra · Mala Digital',
    shortName: 'Mantra',
    description: 'Repetição de som ou frase curta com contador de 27, 54 ou 108 ciclos.',
    scienceNote: 'Concentração rítmica (japa) reduz ruminação mental e ancora a atenção.',
    feelingHint: 'Ritmo estável no corpo e menos ruído nos pensamentos.',
    presets: [27, 54, 108],
    defaultMinutes: 5,
  },
  {
    id: 'trataka',
    name: 'Trataka (Ponto Fixo)',
    shortName: 'Trataka',
    description: 'Tela escura total com um ponto esmeralda minimalista pulsando devagar.',
    scienceNote: 'Prática clássica de foco visual fixo (dharana) que desacelera a distração.',
    feelingHint: 'Olhar descansado e mente quieta em um único ponto luminoso.',
    presets: [2, 3, 5, 10],
    defaultMinutes: 3,
  },
  {
    id: 'wim-hof',
    name: 'Método Wim Hof',
    shortName: 'Wim Hof',
    description: '3 rodadas de 30 respirações profundas, retenção sem ar e recuperação de 15s.',
    scienceNote: 'Alcalose respiratória controlada e modulação autonômica (Kox et al., PNAS 2014).',
    feelingHint: 'Leve formigamento, calor no peito e depois uma calma bem alerta.',
    safetyNote: 'Pratique sempre sentado ou deitado. Nunca na água, em pé ou dirigindo.',
    presets: [1, 2, 3, 4],
    defaultMinutes: 3,
  },
  {
    id: 'nsdr',
    name: 'NSDR / Yoga Nidra',
    shortName: 'NSDR',
    description: 'Descanso profundo sem dormir, soltando o estado de alerta mental.',
    scienceNote: 'Associado à restauração de dopamina basal e calma simpática (Kjaer et al.).',
    feelingHint: 'Corpo pesado e descansado, como um cochilo leve sem perder a lucidez.',
    presets: [5, 10, 15, 20],
    defaultMinutes: 10,
  },
  {
    id: 'metta',
    name: 'Compaixão (Metta)',
    shortName: 'Compaixão',
    description: 'Cultivo guiado de gentileza por si mesmo e por outras pessoas.',
    scienceNote: 'Eleva afeto positivo e reduz reatividade ao estresse social (Fredrickson et al.).',
    feelingHint: 'Sensação de calor suave no peito e menos rigidez consigo mesmo.',
    presets: [3, 5, 10, 15],
    defaultMinutes: 5,
  },
  {
    id: 'caminhada',
    name: 'Caminhada Consciente',
    shortName: 'Rua',
    description: 'Meditação em movimento, de olhos abertos, feita para andar na rua ou no parque.',
    scienceNote: 'Usada no MBSR para reduzir ruminação e ansiedade em ambientes cheios (Kabat-Zinn).',
    feelingHint: 'Mais presença nos passos, cabeça leve e menos tensão no trajeto.',
    safetyNote: 'De olhos abertos e atento ao trânsito. Deixe o som ambiente perceptível.',
    presets: [5, 10, 15, 20],
    defaultMinutes: 10,
  },
  {
    id: 'rotina',
    name: 'Presença na Rotina',
    shortName: 'Rotina',
    description: 'Atenção plena informal para o banho, lavar louça ou tarefas repetitivas.',
    scienceNote: 'Focar nos sentidos ao lavar louça reduziu o nervosismo em 27% e elevou a inspiração em 25% (Hanley et al., 2015).',
    feelingHint: 'O tempo parece desacelerar e a tarefa vira um respiro sem esforço.',
    presets: [5, 10, 15, 20],
    defaultMinutes: 10,
  },
  {
    id: 'confianca',
    name: 'Presença & Confiança',
    shortName: 'Confiança',
    description: 'Prática discreta para ônibus, Uber, apresentações ou antes de entrar em uma festa.',
    scienceNote: 'Reinterpretar a excitação como energia em vez de ameaça melhora o desempenho social (Brooks, 2014).',
    feelingHint: 'Postura firme, voz mais calma e o frio na barriga virando prontidão.',
    presets: [2, 3, 5, 10],
    defaultMinutes: 3,
  },
  {
    id: 'senso',
    name: 'Foco Sensorial',
    shortName: 'Sensorial',
    description: 'Atenção ao tato, calor e ritmo do corpo, sem pressa e sem cobrança de resultado.',
    scienceNote: 'Baseado no Sensate Focus (Masters & Johnson) e interocepção (Brotto et al.) para desligar a autocrítica.',
    feelingHint: 'Menos cobrança mental, corpo mais solto e percepção física mais nítida.',
    presets: [5, 10, 15, 20],
    defaultMinutes: 10,
  },
  {
    id: 'hipnose',
    name: 'Auto-hipnose',
    shortName: 'Hipnose',
    description: 'Indução calma com relaxamento, contagem regressiva e sugestão positiva — sempre no controle.',
    scienceNote: 'A auto-hipnose reduz ansiedade e estresse com efeito moderado a grande (meta-análise de 22 RCTs; APA).',
    feelingHint: 'Corpo pesado e mente focada, calma e muito receptiva a boas intenções.',
    safetyNote: 'Pratique sentado ou deitado, nunca dirigindo.',
    presets: [5, 10, 15, 20],
    defaultMinutes: 10,
  },
];

export const MALA_TARGETS = [27, 54, 108];

export const MANTRA_SUGGESTIONS = [
  'Inspiro paz, expiro tensão',
  'Estou aqui, estou em segurança',
  'Om Mani Padme Hum',
  'Silêncio e clareza',
];

export const VIPASSANA_INTERVALS = [
  { value: 0, label: 'Sem intervalo' },
  { value: 3, label: 'Sino 3 min' },
  { value: 5, label: 'Sino 5 min' },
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

export const NSDR_CUES: BodyScanCue[] = [
  {
    area: 'Entrega & Peso',
    instruction: 'Solte o peso inteiro do corpo na superfície abaixo de você. Não há nada para resolver agora.',
  },
  {
    area: 'Expiração Longa',
    instruction: 'Inspire pelo nariz e solte o ar bem devagar, deixando o corpo afundar um pouco mais.',
  },
  {
    area: 'Olhos & Testa',
    instruction: 'Descanse o olhar atrás das pálpebras fechadas e deixe a testa completamente lisa.',
  },
  {
    area: 'Língua & Garganta',
    instruction: 'Solte a língua do céu da boca e deixe a garganta e o pescoço ficarem amplos.',
  },
  {
    area: 'Espaço Silencioso',
    instruction: 'Escute os sons distantes sem rotulá-los, apenas como ondas que chegam e passam.',
  },
  {
    area: 'Retorno Sereno',
    instruction: 'Aos poucos sinta as mãos e os pés. Traga essa sensação de descanso limpo com você.',
  },
];

export const METTA_CUES: BodyScanCue[] = [
  {
    area: 'Para Você',
    instruction: 'Repita em silêncio: que eu esteja em paz, que eu tenha leveza e cuidado hoje.',
  },
  {
    area: 'Alguém Querido',
    instruction: 'Traga à mente alguém que você aprecia e deseje: que você esteja bem e protegido.',
  },
  {
    area: 'Alguém Neutro',
    instruction: 'Lembre de alguém que você apenas cruzou hoje. Deseje um dia tranquilo a essa pessoa.',
  },
  {
    area: 'Para Todos',
    instruction: 'Amplie esse sentimento ao ambiente inteiro: que todos possamos respirar com calma.',
  },
  {
    area: 'Permanência',
    instruction: 'Descanse por um instante nessa sensação de abertura no peito, sem forçar nada.',
  },
];

export const WALKING_CUES: BodyScanCue[] = [
  {
    area: 'Passos Presentes',
    instruction: 'Caminhe no seu ritmo natural, de olhos abertos. Sinta cada pé tocar o chão e empurrar o corpo à frente.',
  },
  {
    area: 'Ombros & Postura',
    instruction: 'Solte os ombros e relaxe as mãos enquanto caminha. Não precisa acelerar nem se apressar agora.',
  },
  {
    area: 'Olhar Panorâmico',
    instruction: 'Em vez de fixar em um ponto ou no celular, abra a visão para as laterais da rua com naturalidade.',
  },
  {
    area: 'Sons da Cidade',
    instruction: 'Ouça os passos, o vento e o movimento ao redor como fundo amplo, mantendo atenção ao ambiente.',
  },
  {
    area: 'Ritmo Leve',
    instruction: 'Continue andando com calma, percebendo a respiração acompanhar os passos até o fim do trajeto.',
  },
];

export const ROUTINE_CUES: BodyScanCue[] = [
  {
    area: 'Intenção Simples',
    instruction: 'Você não precisa terminar rápido. Por alguns minutos, esta tarefa simples é tudo o que existe agora.',
  },
  {
    area: 'Temperatura & Tato',
    instruction: 'Sinta a temperatura da água, do sabão ou do objeto nas mãos. Note o peso e a textura real.',
  },
  {
    area: 'Aroma & Som',
    instruction: 'Repare no cheiro do sabonete ou detergente e no som contínuo da água ou do movimento.',
  },
  {
    area: 'Voltar às Mãos',
    instruction: 'Quando a cabeça ensaiar conversas ou pendências, apenas note e traga a atenção de volta às mãos.',
  },
  {
    area: 'Fechamento Leve',
    instruction: 'Faça uma respiração calma e aprecie a sensação simples de cuidado concluído.',
  },
];

export const CONFIDENCE_CUES: BodyScanCue[] = [
  {
    area: 'Apoio no Assento',
    instruction: 'Sinta o peso do corpo apoiado no banco e os pés firmes no chão. Você chegou até aqui.',
  },
  {
    area: 'Energia a Favor',
    instruction: 'Se o coração estiver mais rápido, reconheça isso apenas como energia e prontidão, não como ameaça.',
  },
  {
    area: 'Postura Aberta',
    instruction: 'Solte a mandíbula, desça os ombros e alongue levemente o pescoço, ocupando seu espaço com calma.',
  },
  {
    area: 'Voz & Ritmo',
    instruction: 'Faça duas expirações mais longas. Você não precisa agradar todo mundo nem falar rápido.',
  },
  {
    area: 'Pronto para Ir',
    instruction: 'Mantenha o olhar tranquilo e entre no lugar um passo de cada vez, no seu tempo.',
  },
];

export const SENSO_CUES: BodyScanCue[] = [
  {
    area: 'Desligar o Relógio',
    instruction: 'Solte qualquer expectativa de ritmo ou resultado. Por agora, o único convite é sentir o corpo sem pressa.',
  },
  {
    area: 'Saída da Cabeça',
    instruction: 'Se surgir algum pensamento avaliando como você está indo, reconheça com leveza e volte para as sensações físicas.',
  },
  {
    area: 'Calor & Textura',
    instruction: 'Observe o calor da pele, a pressão do toque e os detalhes suaves do contato. Apenas perceba, sem julgar.',
  },
  {
    area: 'Respiração Ampla',
    instruction: 'Solte a mandíbula, o abdômen e a região pélvica ao expirar. Deixe a respiração ficar livre e natural.',
  },
  {
    area: 'Permanência Leve',
    instruction: 'Continue acompanhando o que o corpo sente momento a momento, com curiosidade e calma.',
  },
];

export const EV_CUES: BodyScanCue[] = [
  {
    area: 'Esfera de Energia',
    instruction: 'Solte o corpo e feche os olhos. Sinta uma esfera de energia serena no topo da cabeça.',
  },
  {
    area: 'Descida & Subida',
    instruction: 'Leve essa energia devagar até os pés e suba de volta pela cabeça, acompanhando o pulso.',
  },
  {
    area: 'Fluidez Natural',
    instruction: 'Deixe o ritmo ganhar fluidez. Subindo e descendo sem esforço, soltando qualquer tensão.',
  },
  {
    area: 'Aceleração Suave',
    instruction: 'Acelere suavemente no ritmo das vibrações. Mantenha a mente tranquila e o corpo presente.',
  },
  {
    area: 'Acomodação',
    instruction: 'Aos poucos desacelere o movimento. Deixe a energia se acomodar pelo corpo inteiro em calma.',
  },
];

export const HYPNO_CUES: BodyScanCue[] = [
  {
    area: 'Foco & Pálpebras',
    instruction: 'Fixe a atenção na respiração. Ao soltar o ar, deixe as pálpebras ficarem mais pesadas e tranquilas.',
  },
  {
    area: 'Descida Suave',
    instruction: 'Conte devagar de cinco até um. A cada número, o corpo relaxa mais fundo e você continua no controle.',
  },
  {
    area: 'Lugar Calmo',
    instruction: 'Imagine um espaço seguro e sereno. Observe as cores, o som e a sensação de paz ao redor.',
  },
  {
    area: 'Sugestão Positiva',
    instruction: 'Repita mentalmente: minha mente fica clara e calma, e eu conduzo meu dia com leveza e presença.',
  },
  {
    area: 'Retorno Lúcido',
    instruction: 'Conte mentalmente até três. Ao voltar, traga essa tranquilidade calma e atenção desperta com você.',
  },
];

/**
 * Returns the year to reflect on when inside the gentle year-end window:
 * Dec 15–31 (current year) or Jan 1–14 (previous year — 2 weeks after New Year).
 */
export function getActiveYearEndWindow(date = new Date()): number | null {
  const month = date.getMonth(); // 0 = Jan, 11 = Dec
  const day = date.getDate();
  if (month === 11 && day >= 15) return date.getFullYear();
  if (month === 0 && day <= 14) return date.getFullYear() - 1;
  return null;
}

export const WIM_HOF_CONFIG = {
  breathsPerRound: 30,
  breathCycleMs: 2600,
  recoveryHoldSeconds: 15,
};

export interface BreathPhase {
  label: string;
  seconds: number;
  scale: number;
  cue: 'in' | 'hold' | 'out';
}

export interface BreathPatternDefinition {
  id: BreathPatternId;
  name: string;
  ratio: string;
  origin: string;
  description: string;
  feeling: string;
  tip?: string;
  phases: BreathPhase[];
}

export const BREATH_PATTERNS: BreathPatternDefinition[] = [
  {
    id: 'quadrada',
    name: 'Quadrada',
    ratio: '4 · 4 · 4 · 4',
    origin: 'Sama Vritti · Pranayama',
    description: 'Estabiliza a mente em momentos de estresse ou foco.',
    feeling: 'Sensação de centro firme e respiração mais parelha.',
    phases: [
      { label: 'Inspire', seconds: 4, scale: 1.18, cue: 'in' },
      { label: 'Segure cheio', seconds: 4, scale: 1.18, cue: 'hold' },
      { label: 'Solte', seconds: 4, scale: 0.84, cue: 'out' },
      { label: 'Segure vazio', seconds: 4, scale: 0.84, cue: 'hold' },
    ],
  },
  {
    id: '4-7-8',
    name: '4-7-8',
    ratio: '4 · 7 · 8',
    origin: 'Pranayama · Dr. Andrew Weil',
    description: 'Puxa o freio do sistema nervoso antes de dormir.',
    feeling: 'Peso agradável no corpo e sono chegando mais fácil.',
    phases: [
      { label: 'Inspire', seconds: 4, scale: 1.2, cue: 'in' },
      { label: 'Segure', seconds: 7, scale: 1.2, cue: 'hold' },
      { label: 'Solte lento', seconds: 8, scale: 0.82, cue: 'out' },
    ],
  },
  {
    id: '2-1',
    name: '2:1 Vagal',
    ratio: '4 · 8',
    origin: 'Vishama Vritti · Ioga',
    description: 'Expiração longa ativa o nervo vago e reduz os batimentos.',
    feeling: 'Aperto no peito aliviando já nos primeiros ciclos.',
    phases: [
      { label: 'Inspire', seconds: 4, scale: 1.18, cue: 'in' },
      { label: 'Solte longo', seconds: 8, scale: 0.82, cue: 'out' },
    ],
  },
  {
    id: 'suspiro',
    name: 'Suspiro',
    ratio: '2 + 1 · 6',
    origin: 'Neurociência · Huberman',
    description: 'Duas inspirações curtas (puxão extra no topo) e saída bem longa pela boca.',
    feeling: 'Queda rápida no pico de tensão em 2 ou 3 repetições.',
    phases: [
      { label: 'Inspire', seconds: 2, scale: 1.1, cue: 'in' },
      { label: 'Puxão extra', seconds: 1, scale: 1.22, cue: 'in' },
      { label: 'Solte longo', seconds: 6, scale: 0.82, cue: 'out' },
    ],
  },
  {
    id: 'coerente',
    name: 'Coerente',
    ratio: '5,5 · 5,5',
    origin: 'Biofeedback cardíaco',
    description: 'Sincroniza coração e respiração sem pausas bruscas.',
    feeling: 'Ritmo contínuo e suave, como ondas calmas no peito.',
    phases: [
      { label: 'Inspire', seconds: 5.5, scale: 1.18, cue: 'in' },
      { label: 'Solte', seconds: 5.5, scale: 0.84, cue: 'out' },
    ],
  },
  {
    id: 'bhramari',
    name: 'Abelha',
    ratio: '4 · 8 hum',
    origin: 'Bhramari · Pranayama',
    description: 'Solte o ar com um zumbido suave ("hummm") de boca fechada.',
    feeling: 'Vibração macia na garganta que abafa pensamentos repetitivos.',
    phases: [
      { label: 'Inspire', seconds: 4, scale: 1.18, cue: 'in' },
      { label: 'Zumbido suave', seconds: 8, scale: 0.82, cue: 'out' },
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

export function getTemplateGroupById(id: JournalTemplateGroup): TemplateGroupDefinition {
  return JOURNAL_TEMPLATE_GROUPS.find((g) => g.id === id) ?? JOURNAL_TEMPLATE_GROUPS[0];
}

export function getTechniquesByGroup(group: JournalTemplateGroup): TechniqueDefinition[] {
  return TECHNIQUES.filter((tech) => tech.group === group);
}

export function getMeditationModeById(id: MeditationModeId): MeditationModeDefinition {
  return MEDITATION_MODES.find((mode) => mode.id === id) ?? MEDITATION_MODES[0];
}

export function getBreathPatternById(id: BreathPatternId): BreathPatternDefinition {
  return BREATH_PATTERNS.find((pattern) => pattern.id === id) ?? BREATH_PATTERNS[0];
}
