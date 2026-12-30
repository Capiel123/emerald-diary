# Áudios de Voz Guiada (Opcional)

O Emerald Diary já funciona com voz guiada via `Web Speech API` (`pt-BR`) como fallback automático offline.

Para uma voz **ultra-natural e serena**, gere os arquivos abaixo uma única vez (ex.: no [ElevenLabs](https://elevenlabs.io) ou com `edge-tts`), salve nesta pasta (`public/audio/voice/`) e adicione os nomes no `manifest.json`:

```json
{
  "files": [
    "session-start.mp3",
    "session-end.mp3",
    "breath-in.mp3",
    "breath-hold.mp3",
    "breath-out.mp3",
    "body-scan-0.mp3",
    "body-scan-1.mp3",
    "body-scan-2.mp3",
    "body-scan-3.mp3",
    "body-scan-4.mp3",
    "body-scan-5.mp3",
    "body-scan-6.mp3",
    "body-scan-7.mp3"
  ]
}
```

## Roteiro PT-BR sugerido

- `session-start.mp3`: "Encontre uma posição confortável e, se quiser, feche os olhos devagar."
- `session-end.mp3`: "Aos poucos, traga a atenção de volta ao ambiente. Abra os olhos no seu tempo."
- `breath-in.mp3`: "Inspire."
- `breath-hold.mp3`: "Segure."
- `breath-out.mp3`: "Expire devagar."
- `body-scan-0.mp3`: "Respiração e postura. Sinta o apoio do corpo onde você está e faça duas respirações profundas e lentas."
- `body-scan-1.mp3`: "Rosto e mandíbula. Suavize a testa, ao redor dos olhos e deixe a mandíbula relaxar levemente."
- `body-scan-2.mp3`: "Pescoço e ombros. Ao expirar, permita que os ombros desçam para longe das orelhas."
- `body-scan-3.mp3`: "Peito e respiração. Observe o movimento tranquilo do ar entrando e saindo, sem tentar mudá-lo."
- `body-scan-4.mp3`: "Abdômen e lombar. Solte qualquer tensão guardada na barriga e perceba as costas apoiadas."
- `body-scan-5.mp3`: "Braços e mãos. Note a temperatura das palmas e o peso sereno dos braços."
- `body-scan-6.mp3`: "Pernas e pés. Atenção às pernas, tornozelos e solas dos pés tocando o chão ou o colchão."
- `body-scan-7.mp3`: "Corpo inteiro. Perceba o corpo como um todo, calmo e presente neste instante."

## Dica rápida com Edge TTS (gratuito, via Python)

```bash
pip install edge-tts
edge-tts --voice pt-BR-FranciscaNeural --rate="-14%" --text "Inspire." --write-media breath-in.mp3
```
