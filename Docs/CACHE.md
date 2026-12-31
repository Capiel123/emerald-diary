# Cache, Offline e Áudio sem Cortes

## 1. Service Worker (`public/sw.js`)
- **Versão atual**: `emerald-diary-v9`
- **Precache (`APP_SHELL`)**: HTML, manifest, todos os ícones e os **29 arquivos MP3** de voz em `./audio/voice/`.
- **Navegação**: *network-first* com fallback offline para `./index.html`.
- **Assets da mesma origem**: *stale-while-revalidate*.
- **Google Fonts**: *stale-while-revalidate* leve.
- Sempre incremente `CACHE_NAME` ao adicionar/trocar arquivos em `public/audio/voice/` ou `public/icons/`.

## 2. Persistência (`src/lib/storage.ts`)
- Chave `localStorage`: `emerald-diary:v1` (mantida para retrocompatibilidade).
- Dados suportam: `entries` (com `dbtCard` e `dream` opcionais), `meditations` (com `mantra*` e `intervalMinutes` opcionais) e `settings` (voz, trilha ambiente, sino, haptics e 3 modos fixados).
- Exportação/importação JSON disponível em Ajustes.

## 3. Correção dos cortes de áudio na meditação
Anteriormente, dois problemas causavam cortes especialmente no início da sessão:
1. `chime.ts` chamava `ctx.resume()` sem `await` e já agendava o som em `ctx.currentTime`, cortando os primeiros ms enquanto o hardware acordava no celular.
2. `voiceGuide.ts` criava `new Audio()` na hora sem decodificar previamente, e `MeditateView` disparava `body-scan-0` com `setTimeout(5600ms)` que **cancelava** `session-start.mp3` se a reprodução atrasasse.

### Solução aplicada
- **`chime.ts`**: `ensureAudioReady()` aguarda `ctx.resume()` + buffer silencioso de 1 sample + pre-roll de `+90ms` + envelope linear suave.
- **`voiceGuide.ts`**: decodifica e faz cache em memória dos MP3s via `AudioBuffer`, pré-carrega os cues da sessão (`preloadCues`) e usa **fila sequencial (`queue: true`)** para `session-start.mp3` terminar antes do primeiro cue guiado.
- **Trilha ambiente**: `soundscape.ts` faz *ducking* automático enquanto a voz fala.
