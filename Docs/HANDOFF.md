# Handoff Técnico

## Comandos rápidos
```bash
npm install
npm run dev -- --host   # PC + celular na mesma rede Wi-Fi
npx tsc --noEmit        # Checagem TypeScript
npm run build           # Gera dist/ com base './'
```

## Deploy automático
Push na branch `main` dispara `.github/workflows/deploy.yml` e publica em:
`https://capiel123.github.io/emerald-diary/`

## Estrutura real do projeto
```text
public/
  audio/voice/                     # 29 MP3s pt-BR (Gemini TTS) + manifest.json
  icons/                           # Ícone SVG estilizado + PNGs (32, 180, 192, 512, maskable)
  manifest.webmanifest
  sw.js                            # Cache emerald-diary-v9
src/
  components/EmeraldRoadmap.tsx    # Mapa 2.5D parallax da Caverna de Esmeralda
  components/JournalComposer.tsx   # Composer: Livre, DBT, TCC, Sombra, Sonhos
  data/prompts.ts                  # Técnicas, 6 respirações, 9 modos, cues guiados
  data/roadmap.ts                  # 7 estações minerais da Caverna
  lib/chime.ts                     # Web Audio API com unlock + pre-roll
  lib/haptics.ts                   # Wrapper seguro de Vibration API
  lib/soundscape.ts                # Paisagens sonoras estéreo procedurais
  lib/storage.ts                   # localStorage + datas locais + JSON backup
  lib/voiceGuide.ts                # AudioBuffer cache + fila sequencial + fallback TTS
  styles/tokens.css
  styles/global.css
  styles/extensions.css            # EV wave, Mala digital, Trataka, DBT, Sonhos
  views/HomeView.tsx
  views/JournalView.tsx
  views/MeditateView.tsx           # Picker de 3 slots + biblioteca com 9 métodos
  views/JourneyView.tsx            # Wrapper full-bleed do mapa 2.5D
  views/HabitsView.tsx             # Calendário mensal Ritmo Gentil
Docs/                              # Documentação do projeto
```

## Observação sobre novos áudios Gemini TTS
Este ambiente não possui chave de API do Gemini TTS anexada, então os 29 MP3s já existentes em `public/audio/voice/` foram preservados intactos. Para gerar novos cues (ex.: EV/MBE, Mantra, Trataka), basta adicionar os `.mp3` em `public/audio/voice/`, registrar no `manifest.json`, no `VOICE_SCRIPT` (`voiceGuide.ts`) e no `APP_SHELL` do `sw.js` (incrementando `CACHE_NAME`).
