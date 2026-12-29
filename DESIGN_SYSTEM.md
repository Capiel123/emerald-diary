# Emerald Gem Design System — Emerald Diary

> Um sistema de design mobile-first inspirado na profundidade, calma e refração suave de uma pedra de **esmeralda**, equilibrado com **verde-água** e destaques sutis em **azul sereno**.

---

## 1. Filosofia de Experiência

1. **Zero culpa, zero pressão**: O app não pune dias sem registro, não exibe alertas vermelhos nem "streaks perdidos". Cada retorno é bem-vindo como um respiro.
2. **Escrita leve e guiada**: Ninguém precisa escrever textos longos. Perguntas curtas, troca rápida de pergunta e seleção de humor com um toque reduzem o atrito.
3. **Presença silenciosa**: Na meditação, a interface recua para dar espaço ao ritmo da respiração, ao timer legível e a sons suaves gerados localmente.
4. **Mobile-first & adaptável ao tablet**: Toda navegação e área de toque foi desenhada para o polegar no celular (`max-width: 560px` centralizado em tablets e telas maiores).

---

## 2. Paleta de Cores

### Superfícies (Obsidiana Esmeralda)
| Token | Hex | Uso |
| :--- | :--- | :--- |
| `--bg-obsidian` | `#05110E` | Fundo principal da tela e `theme-color` da PWA |
| `--bg-emerald-deep` | `#0A1D17` | Camada intermediária, bottom sheet e fundos de seção |
| `--bg-card` | `#102B23` | Cartões elevados e superfícies interativas |
| `--bg-card-glass` | `rgba(16, 43, 35, 0.72)` | Barra inferior flutuante e cartões translúcidos |
| `--bg-input` | `rgba(5, 17, 14, 0.62)` | Campos de texto confortáveis para leitura noturna |

### Esmeralda Principal (Diário & Energia Vital)
| Token | Hex | Uso |
| :--- | :--- | :--- |
| `--emerald-700` | `#0F7657` | Fundos de destaque profundos e botões ativos |
| `--emerald-500` | `#10B981` | Cor primária de ação, dias com diário no calendário |
| `--emerald-400` | `#34D399` | Realces suaves, ícones selecionados e focos |
| `--emerald-glow` | `rgba(16, 185, 129, 0.24)` | Halo sutil e brilhos de fundo |

### Verde-Água (Harmonia & Dias Completos)
| Token | Hex | Uso |
| :--- | :--- | :--- |
| `--aqua-500` | `#14B8A6` | Ponte cromática entre esmeralda e azul |
| `--aqua-300` | `#5EEAD4` | Dias com diário + meditação no calendário e detalhes |
| `--aqua-glow` | `rgba(20, 184, 166, 0.22)` | Gradientes de atmosfera e transições de respiração |

### Azul Calmo (Apenas Destaques & Meditação)
| Token | Hex | Uso |
| :--- | :--- | :--- |
| `--calm-400` | `#38BDF8` | Destaque para meditação, timer e dias meditados |
| `--calm-300` | `#7DD3FC` | Reflexo cristalino nos anéis de respiração e brilhos |
| `--calm-glow` | `rgba(56, 189, 248, 0.22)` | Aura de foco durante sessões de meditação |

### Texto & Bordas Facetadas
| Token | Hex / RGBA | Uso |
| :--- | :--- | :--- |
| `--text-primary` | `#ECFDF5` | Títulos e texto principal (alto contraste suave) |
| `--text-secondary` | `#A7C9BC` | Descrições, subtítulos e perguntas auxiliares |
| `--text-muted` | `#6F9587` | Metadados, datas e rótulos discretos |
| `--border-facet` | `rgba(94, 234, 212, 0.14)` | Bordas finas simulando lapidação de cristal |
| `--border-strong` | `rgba(52, 211, 153, 0.34)` | Estado ativo, foco e cartões selecionados |

---

## 3. Tipografia

- **Display / Editorial**: `Cormorant Garamond` (weights `500`, `600`, `700`, itálico `400`). Usada em saudações, títulos de página e frases poéticas curtas.
- **Interface & Leitura**: `Plus Jakarta Sans` (weights `400`, `500`, `600`, `700`). Usada em botões, perguntas guiadas, entradas de diário e navegação.
- **Números de Timer**: `font-variant-numeric: tabular-nums` para evitar pulos visuais durante a contagem regressiva.

### Escala
- `--text-display`: `clamp(1.9rem, 5.2vw, 2.35rem)`
- `--text-title`: `1.35rem`
- `--text-body`: `0.95rem` (line-height `1.55`)
- `--text-caption`: `0.8rem`
- `--text-micro`: `0.72rem`

---

## 4. Espaçamento, Raios & Elevação

- **Espaçamento base**: múltiplos de `4px` (`--space-1: 4px` até `--space-8: 32px`).
- **Padding lateral mobile**: `18px` (`--page-px`).
- **Raios de borda (lapidação orgânica)**:
  - `--radius-sm`: `12px` (chips, botões pequenos, tags)
  - `--radius-md`: `18px` (campos de texto, cards secundários)
  - `--radius-lg`: `24px` (cards principais, modais)
  - `--radius-pill`: `999px` (pills de técnica, barra inferior flutuante)
- **Glassmorphism facetado**: `backdrop-filter: blur(18px)` combinado com borda superior levemente iluminada (`--border-facet`) e sombra profunda verde-escura.

---

## 5. Movimento (Ritmo da Respiração)

- **Transições de UI**: `220ms–320ms cubic-bezier(0.22, 1, 0.36, 1)` — suaves e sem quique exagerado.
- **Anel de respiração**: Escala orgânica sincronizada com os segundos da fase escolhida (`4-4-4` ou `4-7-8`).
- **Entrada de telas**: Leve fade-in + subida de `8px` (`emeraldFadeUp`).
- **Respeito a acessibilidade**: Animações decorativas respeitam `prefers-reduced-motion: reduce`.

---

## 6. Layout Mobile-First & Tablet

- O app ocupa `100dvh` com suporte a `env(safe-area-inset-top)` e `env(safe-area-inset-bottom)` para iPhones e Androids com notch/barra de gestos.
- Em tablets (`>= 600px`), o conteúdo é centralizado em uma coluna confortável (`max-width: 560px`) sobre o fundo gradiente esmeralda, preservando exatamente a mesma lógica e fluidez do celular.
- Navegação principal fixa na base (floating glass dock) com 4 destinos claros: **Início**, **Diário**, **Meditar** e **Jornada**.

---

## 7. Voz e Microcopy

- Português brasileiro acolhedor, calmo e direto.
- Evite cobranças ("Você perdeu sua sequência!", "Escreva agora!").
- Prefira convites leves ("Um minuto já basta.", "Como você está chegando hoje?", "Se quiser, troque a pergunta.").
- Toda ação de escrita pode ser salva com apenas o emoji de humor ou uma única frase curta.
