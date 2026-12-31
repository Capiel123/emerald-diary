# Contexto Geral

## O que é
O **Emerald Diary** é uma PWA *mobile-first* que une **diário guiado (psicologia & sonhos)** e **meditação guiada** em uma experiência calma, 100% local e sem cobranças.

## Princípios de Produto
- **Zero culpa**: sem alertas vermelhos, sem cobrança diária e sem sequências punitivas.
- **Interface limpa**: modos avançados ficam organizados em sub-seletores e na biblioteca (`LayoutGrid`), sem poluir a tela principal.
- **Estética Caverna de Esmeralda**: fundo obsidiana (`#05110E`), tons esmeralda (`#0F7657`, `#10B981`, `#34D399`), verde-água (`#14B8A6`, `#5EEAD4`) e azul calmo em destaques (`#38BDF8`, `#7DD3FC`).
- **Privacidade local**: registros salvos apenas no dispositivo (`localStorage`), com backup JSON.

## Stack
- **Frontend**: React 19 + TypeScript + Vite 6
- **Ícones**: `lucide-react` + ícone vetorial estilizado em `public/icons/`
- **Áudio & Voz**:
  - 29 áudios MP3 em pt-BR gerados no **Gemini TTS** (`public/audio/voice/`)
  - Motor Web Audio `AudioBuffer` com preload e fila sequencial (`src/lib/voiceGuide.ts`)
  - Paisagens sonoras estéreo procedurais (`src/lib/soundscape.ts`: Caverna, Chuva, Ruído Marrom)
  - Sinos e cliques suaves em Web Audio API (`src/lib/chime.ts`)
- **Hápticos**: Vibration API segura (`src/lib/haptics.ts`)
- **PWA**: `manifest.webmanifest` + Service Worker (`public/sw.js`, cache `emerald-diary-v9`)
- **Deploy**: GitHub Pages via GitHub Actions (`.github/workflows/deploy.yml`)

## Links
- Repositório: `https://github.com/Capiel123/emerald-diary`
- App online (HTTPS): `https://capiel123.github.io/emerald-diary/`
