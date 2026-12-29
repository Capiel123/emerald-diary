# Emerald Diary

Um aplicativo **mobile-first (PWA)** de diário guiado e meditação simples, inspirado na estética serena da pedra de esmeralda — com tons de verde esmeralda, verde-água e destaques sutis em azul calmo.

> Sem cobranças, sem culpa, sem sequências punitivas. Um refúgio leve para usar no celular (e adaptado confortavelmente para tablet).

## Funcionalidades

- **Início acolhedor**: saudação gentil, frase diária e registro rápido de humor com emojis (1 toque).
- **Diário sem atrito**:
  - 4 técnicas pré-definidas: **Check-in Rápido**, **3 Gratidões**, **Noite Estoica** e **Mente Livre**.
  - Perguntas curtas já prontas com botão **Trocar** para variar a reflexão.
  - Tags opcionais de contexto (`Descanso`, `Foco`, `Saúde`, `Relações`, `Ideia`, `Silêncio`).
  - Nenhuma resposta é obrigatória — salvar só o emoji já conta.
  - Filtros por técnica/humor, edição e exclusão com confirmação.
- **Meditação simples (3 modos)**:
  - **Escaneamento Corporal** com timer configurável e instruções guiadas que avançam automaticamente durante a prática.
  - **Respiração Calma** com ritmos `4-4-4` (Quadrada) e `4-7-8` (Relaxante) e halo animado.
  - **Silêncio Livre** com sino suave (Web Audio API, 100% offline).
  - Registro opcional de sessões feitas fora do app.
- **Ritmo Gentil (Hábitos)**:
  - Calendário mensal interativo: esmeralda para diário, azul calmo para meditação e verde-água quando ambos acontecem no mesmo dia.
  - Resumo de dias cuidados, minutos meditados, páginas escritas e clima recente.
- **Privacidade & PWA offline**:
  - Todos os dados ficam salvos localmente no aparelho (`localStorage`).
  - Exportação e importação em JSON nos ajustes.
  - Manifesto e Service Worker prontos para instalar na tela inicial do celular.

## Design System

A documentação completa da paleta, tipografia, raios, espaçamentos e diretrizes de UX está em [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md).

## Como rodar localmente

```bash
npm install
npm run dev
```

Para gerar a versão de produção:

```bash
npm run build
```

## Instalar no celular

- **Android (Chrome)**: toque em `⋮` → **Adicionar à tela inicial**.
- **iPhone (Safari)**: toque em **Compartilhar** → **Adicionar à Tela de Início**.
