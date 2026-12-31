# Plano de Migração para App Nativo

O **Emerald Diary** já tem lógica desacoplada em `src/lib/` e UI *mobile-first* em React.

## Caminho Recomendado: Capacitor
Empacota o build `dist/` direto para **Android e iOS**, reaproveitando 100% da interface, mapa parallax e áudios Gemini TTS.

### Ganhos imediatos
- **Haptics nativos reais no iOS e Android** (`@capacitor/haptics`) — essencial para o EV/MBE, respiração e mala digital de olhos fechados.
- **Áudio em segundo plano estável** e sem corte com tela bloqueada.
- **Keep Awake nativo** (`@capacitor/keep-awake`) para Trataka e sessões longas.
- **Armazenamento persistente** (`@capacitor/preferences` ou SQLite) sem risco de limpeza do `localStorage` pelo Safari.

### Fases
1. **Fase 1 — Base nativa**: instalar `@capacitor/core`, `@capacitor/cli`, `@capacitor/android`, `@capacitor/ios` e configurar `webDir: 'dist'`.
2. **Fase 2 — Plugins essenciais**:
   - Integrar `@capacitor/haptics` em `src/lib/haptics.ts` (mantendo fallback web).
   - Integrar `@capacitor/status-bar` (`#05110E`) e `@capacitor/keep-awake`.
   - Migrar `src/lib/storage.ts` mantendo importação/exportação `.json`.
3. **Fase 3 — Notificações e áudio**:
   - Lembretes opcionais gentis via `@capacitor/local-notifications`.
   - Revisar mixagem de trilha ambiente + voz Gemini TTS no modo *background*.
4. **Fase 4 — Lojas**: gerar AAB (Play Store) e build iOS (Xcode/TestFlight).

## Alternativa: React Native / Expo
Indicada apenas se no futuro precisar de widgets de tela inicial ou sincronização em nuvem complexa. Mesmo assim, `src/types.ts`, `src/data/prompts.ts`, `src/data/roadmap.ts` e `public/audio/voice/` são reaproveitáveis diretamente.
