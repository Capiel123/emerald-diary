import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Minus,
  Plus,
  Volume2,
  VolumeX,
  Wind,
  ScanEye,
  Sparkles,
  X,
  Mic,
  MicOff,
  Music,
} from 'lucide-react';
import type {
  AppSettings,
  BreathPatternId,
  MeditationModeId,
  MeditationSession,
  MoodId,
} from '../types';
import {
  BODY_SCAN_CUES,
  BREATH_PATTERNS,
  MEDITATION_MODES,
  MOODS,
  getBreathPatternById,
  getMeditationModeById,
} from '../data/prompts';
import { createId, toLocalDateKey } from '../lib/storage';
import { playFinishChime, playSoftCue, playStartChime } from '../lib/chime';
import { voiceGuide } from '../lib/voiceGuide';
import { soundscape } from '../lib/soundscape';

interface MeditateViewProps {
  settings: AppSettings;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onSaveSession: (session: MeditationSession) => void;
}

type SessionState = 'idle' | 'running' | 'paused' | 'completed';

interface WakeLockSentinelLike {
  release: () => Promise<void>;
}

function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function MeditateView({
  settings,
  onUpdateSettings,
  onSaveSession,
}: MeditateViewProps) {
  const [mode, setMode] = useState<MeditationModeId>('body-scan');
  const [minutes, setMinutes] = useState<number>(
    getMeditationModeById('body-scan').defaultMinutes
  );
  const [breathPatternId, setBreathPatternId] = useState<BreathPatternId>(
    settings.preferredBreathPattern
  );
  const [status, setStatus] = useState<SessionState>('idle');
  const [secondsLeft, setSecondsLeft] = useState<number>(minutes * 60);
  const [feelingAfter, setFeelingAfter] = useState<MoodId>('sereno');
  const [manualOpen, setManualOpen] = useState(false);
  const [manualMinutes, setManualMinutes] = useState(10);
  const [manualMode, setManualMode] = useState<MeditationModeId>('body-scan');
  const [manualNote, setManualNote] = useState('');

  const wakeLockRef = useRef<WakeLockSentinelLike | null>(null);
  const lastCueIdxRef = useRef<number>(0);
  const lastBreathPhaseRef = useRef<number>(-1);
  const introTimerRef = useRef<number | null>(null);

  const activeMode = getMeditationModeById(mode);
  const activeBreath = getBreathPatternById(breathPatternId);
  const totalSeconds = minutes * 60;
  const elapsedSeconds = Math.max(0, totalSeconds - secondsLeft);
  const progress = totalSeconds > 0 ? elapsedSeconds / totalSeconds : 0;

  // Body scan cue index distributed evenly across session duration
  const bodyScanCueIndex = useMemo(() => {
    if (mode !== 'body-scan' || totalSeconds <= 0) return 0;
    const step = Math.floor((elapsedSeconds / totalSeconds) * BODY_SCAN_CUES.length);
    return Math.min(BODY_SCAN_CUES.length - 1, Math.max(0, step));
  }, [mode, elapsedSeconds, totalSeconds]);

  // Breathing cycle calculation
  const breathCycle = useMemo(() => {
    const phases = activeBreath.phases;
    const cycleTotal = phases.reduce((sum, p) => sum + p.seconds, 0);
    const pos = elapsedSeconds % cycleTotal;
    let cursor = 0;
    for (let idx = 0; idx < phases.length; idx += 1) {
      const phase = phases[idx];
      if (pos < cursor + phase.seconds) {
        return {
          index: idx,
          label: phase.label,
          scale: phase.scale,
          remainingInPhase: cursor + phase.seconds - pos,
          phaseSeconds: phase.seconds,
        };
      }
      cursor += phase.seconds;
    }
    return {
      index: 0,
      label: phases[0].label,
      scale: phases[0].scale,
      remainingInPhase: phases[0].seconds,
      phaseSeconds: phases[0].seconds,
    };
  }, [activeBreath, elapsedSeconds]);

  // Wake Lock helper (best effort, safe on unsupported browsers)
  const requestWakeLock = async () => {
    try {
      const nav = navigator as unknown as {
        wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
      };
      if (nav.wakeLock) {
        wakeLockRef.current = await nav.wakeLock.request('screen');
      }
    } catch {
      // Ignore quietly
    }
  };

  const releaseWakeLock = async () => {
    try {
      await wakeLockRef.current?.release();
      wakeLockRef.current = null;
    } catch {
      // Ignore quietly
    }
  };

  const clearIntroTimer = () => {
    if (introTimerRef.current !== null) {
      window.clearTimeout(introTimerRef.current);
      introTimerRef.current = null;
    }
  };

  // Timer tick
  useEffect(() => {
    if (status !== 'running') return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          clearIntroTimer();
          setStatus('completed');
          if (settings.chimeEnabled) playFinishChime();
          if (settings.voiceEnabled) {
            void voiceGuide.speakCue('session-end', { volume: settings.voiceVolume });
          }
          void releaseWakeLock();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [status, settings.chimeEnabled, settings.voiceEnabled, settings.voiceVolume]);

  // Gentle transition chime + voice guidance during body scan steps
  useEffect(() => {
    if (status !== 'running' || mode !== 'body-scan') return;
    if (bodyScanCueIndex !== lastCueIdxRef.current) {
      lastCueIdxRef.current = bodyScanCueIndex;
      if (settings.chimeEnabled) playSoftCue();
      if (settings.voiceEnabled) {
        void voiceGuide.speakCue(`body-scan-${bodyScanCueIndex}`, {
          volume: settings.voiceVolume,
        });
      }
    }
  }, [
    bodyScanCueIndex,
    mode,
    status,
    settings.chimeEnabled,
    settings.voiceEnabled,
    settings.voiceVolume,
  ]);

  // Spoken breath pacing ("Inspire", "Segure", "Expire devagar")
  useEffect(() => {
    if (status !== 'running' || mode !== 'respiracao') return;
    if (breathCycle.index !== lastBreathPhaseRef.current) {
      lastBreathPhaseRef.current = breathCycle.index;
      if (!settings.voiceEnabled) return;
      const cueId =
        breathCycle.index === 0
          ? 'breath-in'
          : breathCycle.index === 1
            ? 'breath-hold'
            : 'breath-out';
      void voiceGuide.speakCue(cueId, {
        volume: settings.voiceVolume,
        rate: 0.9,
      });
    }
  }, [breathCycle.index, mode, status, settings.voiceEnabled, settings.voiceVolume]);

  // Release wake lock & stop speech on unmount
  useEffect(() => {
    return () => {
      clearIntroTimer();
      voiceGuide.stop();
      void releaseWakeLock();
    };
  }, []);

  const handleModeChange = (nextMode: MeditationModeId) => {
    if (status === 'running' || status === 'paused') return;
    setMode(nextMode);
    const nextDef = getMeditationModeById(nextMode);
    setMinutes(nextDef.defaultMinutes);
    setSecondsLeft(nextDef.defaultMinutes * 60);
    lastCueIdxRef.current = 0;
    lastBreathPhaseRef.current = -1;
    setStatus('idle');
  };

  const handleSelectMinutes = (nextMin: number) => {
    const clamped = Math.min(60, Math.max(1, nextMin));
    setMinutes(clamped);
    setSecondsLeft(clamped * 60);
  };

  const handleStart = () => {
    const startingFresh = status === 'idle' || status === 'completed';
    if (startingFresh) {
      setSecondsLeft(minutes * 60);
      lastCueIdxRef.current = 0;
      lastBreathPhaseRef.current = mode === 'respiracao' ? 0 : -1;
      if (settings.chimeEnabled) playStartChime();
      if (settings.soundscapeEnabled && settings.soundscapePreset !== 'silencio') {
        soundscape.start(settings.soundscapePreset, settings.soundscapeVolume);
      }
      if (settings.voiceEnabled) {
        clearIntroTimer();
        void voiceGuide.speakCue('session-start', { volume: settings.voiceVolume });
        if (mode === 'body-scan') {
          introTimerRef.current = window.setTimeout(() => {
            void voiceGuide.speakCue('body-scan-0', { volume: settings.voiceVolume });
          }, 5600);
        }
      }
    }
    setStatus('running');
    void requestWakeLock();
  };

  const handlePause = () => {
    clearIntroTimer();
    voiceGuide.stop();
    setStatus('paused');
    void releaseWakeLock();
  };

  const handleReset = () => {
    clearIntroTimer();
    voiceGuide.stop();
    setStatus('idle');
    setSecondsLeft(minutes * 60);
    lastCueIdxRef.current = 0;
    lastBreathPhaseRef.current = -1;
    void releaseWakeLock();
  };

  const handleFinishEarly = () => {
    clearIntroTimer();
    setStatus('completed');
    if (settings.chimeEnabled) playFinishChime();
    if (settings.voiceEnabled) {
      void voiceGuide.speakCue('session-end', { volume: settings.voiceVolume });
    }
    void releaseWakeLock();
  };

  const handleSaveCompleted = () => {
    const actualMinutes = Math.max(1, Math.round(elapsedSeconds / 60) || minutes);
    onSaveSession({
      id: createId('m'),
      date: toLocalDateKey(),
      createdAt: new Date().toISOString(),
      mode,
      durationMinutes: status === 'completed' && secondsLeft === 0 ? minutes : actualMinutes,
      breathPattern: mode === 'respiracao' ? breathPatternId : undefined,
      feelingAfter,
    });
    handleReset();
  };

  const handleSaveManual = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSession({
      id: createId('m'),
      date: toLocalDateKey(),
      createdAt: new Date().toISOString(),
      mode: manualMode,
      durationMinutes: Math.min(120, Math.max(1, manualMinutes)),
      note: manualNote.trim() || undefined,
      manual: true,
    });
    setManualNote('');
    setManualOpen(false);
  };

  const modeIcon = (id: MeditationModeId) => {
    if (id === 'body-scan') return <ScanEye size={16} />;
    if (id === 'respiracao') return <Wind size={16} />;
    return <Sparkles size={16} />;
  };

  const ringRadius = 110;
  const circumference = 2 * Math.PI * ringRadius;
  const dashOffset = circumference * (1 - progress);

  const haloScale =
    status === 'running' && mode === 'respiracao'
      ? breathCycle.scale
      : status === 'running'
        ? 1.06
        : 0.94;

  return (
    <div className="view-enter">
      <section className="row-between" style={{ alignItems: 'flex-start' }}>
        <div>
          <p className="eyebrow" style={{ color: 'var(--calm-300)' }}>
            Pausa consciente
          </p>
          <h1 className="display-title">Meditar.</h1>
        </div>
        <button
          type="button"
          className="icon-btn"
          aria-label={settings.chimeEnabled ? 'Silenciar sino' : 'Ativar sino'}
          onClick={() => onUpdateSettings({ chimeEnabled: !settings.chimeEnabled })}
        >
          {settings.chimeEnabled ? (
            <Volume2 size={18} color="#7dd3fc" />
          ) : (
            <VolumeX size={18} color="#6f9587" />
          )}
        </button>
      </section>

      <div className="pill-row" role="tablist" aria-label="Modos de meditação">
        {MEDITATION_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={mode === m.id}
            disabled={status === 'running' || status === 'paused'}
            className={`pill ${mode === m.id ? 'pill--calm-active' : ''}`}
            style={{
              opacity: (status === 'running' || status === 'paused') && mode !== m.id ? 0.45 : 1,
            }}
            onClick={() => handleModeChange(m.id)}
          >
            {modeIcon(m.id)}
            <span>{m.shortName}</span>
          </button>
        ))}
      </div>

      <div className="pill-row" aria-label="Controles de áudio da meditação">
        {mode !== 'silencio' && (
          <button
            type="button"
            className={`pill ${settings.voiceEnabled ? 'pill--calm-active' : ''}`}
            onClick={() => {
              const next = !settings.voiceEnabled;
              if (!next) voiceGuide.stop();
              onUpdateSettings({ voiceEnabled: next });
            }}
          >
            {settings.voiceEnabled ? <Mic size={14} /> : <MicOff size={14} />}
            <span>{settings.voiceEnabled ? 'Voz guiada' : 'Olhos abertos'}</span>
          </button>
        )}

        <button
          type="button"
          className={`pill ${
            settings.soundscapeEnabled && settings.soundscapePreset !== 'silencio'
              ? 'pill--active'
              : ''
          }`}
          onClick={() => {
            const nextEnabled = !settings.soundscapeEnabled;
            onUpdateSettings({
              soundscapeEnabled: nextEnabled,
              soundscapePreset:
                nextEnabled && settings.soundscapePreset === 'silencio'
                  ? 'caverna'
                  : settings.soundscapePreset,
            });
          }}
        >
          <Music size={14} />
          <span>
            {settings.soundscapeEnabled && settings.soundscapePreset !== 'silencio'
              ? settings.soundscapePreset === 'chuva'
                ? 'Chuva na mata'
                : 'Caverna'
              : 'Sem trilha'}
          </span>
        </button>
      </div>

      <section className="glass-card glass-card--calm meditation-stage">
        <div>
          <h2 className="section-title">{activeMode.name}</h2>
          <p className="micro-copy" style={{ marginTop: 4, maxWidth: 320 }}>
            {activeMode.description}
          </p>
        </div>

        <div className="orb-wrap">
          <div
            className={`orb-halo ${mode === 'respiracao' ? 'orb-halo--breathing' : ''}`}
            style={{
              transform: `scale(${haloScale})`,
              transitionDuration:
                status === 'running' && mode === 'respiracao'
                  ? `${Math.min(2.4, breathCycle.phaseSeconds * 0.65)}s`
                  : '1.2s',
              opacity: status === 'running' ? 0.95 : 0.65,
            }}
            aria-hidden="true"
          />

          <svg className="orb-ring" viewBox="0 0 244 244" aria-hidden="true">
            <defs>
              <linearGradient id="calmRing" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#34d399" />
                <stop offset="50%" stopColor="#2dd4bf" />
                <stop offset="100%" stopColor="#38bdf8" />
              </linearGradient>
            </defs>
            <circle
              cx="122"
              cy="122"
              r={ringRadius}
              fill="none"
              stroke="rgba(125, 211, 252, 0.14)"
              strokeWidth="6"
            />
            <circle
              cx="122"
              cy="122"
              r={ringRadius}
              fill="none"
              stroke="url(#calmRing)"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transition: status === 'running' ? 'stroke-dashoffset 0.95s linear' : 'none' }}
            />
          </svg>

          <div className="orb-center">
            <span className="timer-digits">{formatTimer(secondsLeft)}</span>
            <span className="phase-label">
              {status === 'completed'
                ? 'Concluído'
                : status === 'running' && mode === 'respiracao'
                  ? `${breathCycle.label} · ${breathCycle.remainingInPhase}s`
                  : status === 'running'
                    ? 'Presente'
                    : status === 'paused'
                      ? 'Em pausa'
                      : `${minutes} min`}
            </span>
          </div>
        </div>

        {/* Active Cue Card */}
        {status !== 'completed' && mode === 'body-scan' && (
          <div className="cue-card">
            <div className="cue-card__step">
              Etapa {bodyScanCueIndex + 1}/{BODY_SCAN_CUES.length} ·{' '}
              {BODY_SCAN_CUES[bodyScanCueIndex].area}
            </div>
            <p className="cue-card__text">
              {BODY_SCAN_CUES[bodyScanCueIndex].instruction}
            </p>
          </div>
        )}

        {status !== 'completed' && mode === 'respiracao' && (
          <div className="stack-sm" style={{ width: '100%', alignItems: 'center' }}>
            {status === 'idle' ? (
              <div className="pill-row">
                {BREATH_PATTERNS.map((pattern) => (
                  <button
                    key={pattern.id}
                    type="button"
                    className={`pill ${breathPatternId === pattern.id ? 'pill--calm-active' : ''}`}
                    onClick={() => {
                      setBreathPatternId(pattern.id);
                      onUpdateSettings({ preferredBreathPattern: pattern.id });
                    }}
                  >
                    <span>{pattern.name}</span>
                    <span style={{ opacity: 0.72 }}>{pattern.ratio}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="cue-card">
                <div className="cue-card__step">
                  Ritmo {activeBreath.name} ({activeBreath.ratio})
                </div>
                <p className="cue-card__text">{activeBreath.description}</p>
              </div>
            )}
          </div>
        )}

        {/* Idle duration configurator */}
        {status === 'idle' && (
          <div className="stack-sm" style={{ width: '100%', alignItems: 'center' }}>
            <div className="pill-row" style={{ justifyContent: 'center' }}>
              {activeMode.presets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`pill ${minutes === preset ? 'pill--calm-active' : ''}`}
                  onClick={() => handleSelectMinutes(preset)}
                >
                  {preset} min
                </button>
              ))}
            </div>

            <div className="duration-stepper" aria-label="Ajustar minutos">
              <button
                type="button"
                className="stepper-btn"
                aria-label="Diminuir 1 minuto"
                onClick={() => handleSelectMinutes(minutes - 1)}
              >
                <Minus size={16} />
              </button>
              <span style={{ minWidth: 68, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                {minutes} min
              </span>
              <button
                type="button"
                className="stepper-btn"
                aria-label="Aumentar 1 minuto"
                onClick={() => handleSelectMinutes(minutes + 1)}
              >
                <Plus size={16} />
              </button>
            </div>
          </div>
        )}

        {/* Controls */}
        {status === 'idle' && (
          <button type="button" className="btn btn--calm btn--full" onClick={handleStart}>
            <Play size={18} fill="currentColor" />
            <span>Começar pausa</span>
          </button>
        )}

        {status === 'running' && (
          <div className="row" style={{ width: '100%' }}>
            <button type="button" className="btn btn--ghost btn--full" onClick={handlePause}>
              <Pause size={18} />
              <span>Pausar</span>
            </button>
            <button type="button" className="btn btn--soft" onClick={handleFinishEarly}>
              <span>Concluir</span>
            </button>
          </div>
        )}

        {status === 'paused' && (
          <div className="row" style={{ width: '100%' }}>
            <button type="button" className="btn btn--calm btn--full" onClick={handleStart}>
              <Play size={18} fill="currentColor" />
              <span>Retomar</span>
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label="Reiniciar timer"
              onClick={handleReset}
              style={{ flex: '0 0 auto', width: 48, height: 48 }}
            >
              <RotateCcw size={18} />
            </button>
          </div>
        )}

        {/* Completion state */}
        {status === 'completed' && (
          <div className="stack-md" style={{ width: '100%' }}>
            <div className="row" style={{ justifyContent: 'center', color: 'var(--aqua-300)' }}>
              <CheckCircle2 size={20} />
              <span style={{ fontWeight: 600 }}>Bom retorno. Como você se sente agora?</span>
            </div>

            <div className="mood-strip">
              {MOODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`mood-chip ${feelingAfter === m.id ? 'mood-chip--active' : ''}`}
                  onClick={() => setFeelingAfter(m.id)}
                >
                  <span className="mood-chip__emoji">{m.emoji}</span>
                  <span className="mood-chip__label">{m.label}</span>
                </button>
              ))}
            </div>

            <div className="row">
              <button
                type="button"
                className="btn btn--emerald btn--full"
                onClick={handleSaveCompleted}
              >
                <span>Registrar sessão</span>
              </button>
              <button type="button" className="btn btn--ghost" onClick={handleReset}>
                <span>Descartar</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {status === 'idle' && (
        <button
          type="button"
          className="btn btn--ghost btn--full"
          onClick={() => setManualOpen(true)}
        >
          <span>Registrar meditação feita fora do app</span>
        </button>
      )}

      {manualOpen && (
        <div
          className="sheet-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Registrar meditação manual"
          onClick={(e) => {
            if (e.target === e.currentTarget) setManualOpen(false);
          }}
        >
          <form className="sheet" onSubmit={handleSaveManual}>
            <div className="sheet-header">
              <div>
                <p className="eyebrow" style={{ color: 'var(--calm-300)' }}>
                  Registro livre
                </p>
                <h2 className="section-title">Meditação já feita</h2>
              </div>
              <button
                type="button"
                className="icon-btn"
                aria-label="Fechar"
                onClick={() => setManualOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="pill-row">
              {MEDITATION_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`pill ${manualMode === m.id ? 'pill--calm-active' : ''}`}
                  onClick={() => setManualMode(m.id)}
                >
                  {m.shortName}
                </button>
              ))}
            </div>

            <div className="row-between">
              <span className="muted-copy">Duração</span>
              <div className="duration-stepper">
                <button
                  type="button"
                  className="stepper-btn"
                  onClick={() => setManualMinutes((v) => Math.max(1, v - 1))}
                >
                  <Minus size={16} />
                </button>
                <span style={{ minWidth: 64, textAlign: 'center', fontWeight: 600 }}>
                  {manualMinutes} min
                </span>
                <button
                  type="button"
                  className="stepper-btn"
                  onClick={() => setManualMinutes((v) => Math.min(120, v + 1))}
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>

            <textarea
              className="field-textarea"
              placeholder="Alguma nota breve? (opcional)"
              value={manualNote}
              onChange={(e) => setManualNote(e.target.value)}
            />

            <button type="submit" className="btn btn--calm btn--full">
              <span>Salvar pausa</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
