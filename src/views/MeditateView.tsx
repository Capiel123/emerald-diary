import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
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
  Flame,
  Moon,
  Heart,
  LayoutGrid,
  Check,
  Waves,
  Repeat,
  CircleDot,
  Maximize2,
  Footprints,
  Droplets,
  Compass,
  Feather,
  Orbit,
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
  CONFIDENCE_CUES,
  HYPNO_CUES,
  MALA_TARGETS,
  MANTRA_SUGGESTIONS,
  MEDITATION_MODES,
  METTA_CUES,
  MOODS,
  NSDR_CUES,
  ROUTINE_CUES,
  SENSO_CUES,
  VIPASSANA_INTERVALS,
  WALKING_CUES,
  WIM_HOF_CONFIG,
  getBreathPatternById,
  getMeditationModeById,
  type BodyScanCue,
} from '../data/prompts';
import { createId, toLocalDateKey } from '../lib/storage';
import {
  ensureAudioReady,
  playEvWavePulse,
  playFinishChime,
  playIntervalChime,
  playMalaTick,
  playSoftCue,
  playStartChime,
  playUnlockSparkle,
} from '../lib/chime';
import { HAPTIC_PATTERNS, triggerHaptic } from '../lib/haptics';
import { voiceGuide } from '../lib/voiceGuide';
import { soundscape } from '../lib/soundscape';

interface MeditateViewProps {
  settings: AppSettings;
  initialMode?: MeditationModeId | null;
  onConsumeInitialMode?: () => void;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onSaveSession: (session: MeditationSession) => void;
}

type SessionState = 'idle' | 'running' | 'paused' | 'completed';
type WimPhase = 'breaths' | 'hold' | 'recovery';

interface WakeLockSentinelLike {
  release: () => Promise<void>;
}

function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getGuidedCuesForMode(mode: MeditationModeId): { cues: BodyScanCue[]; prefix: string } | null {
  if (mode === 'body-scan') return { cues: BODY_SCAN_CUES, prefix: 'body-scan' };
  if (mode === 'nsdr') return { cues: NSDR_CUES, prefix: 'nsdr' };
  if (mode === 'metta') return { cues: METTA_CUES, prefix: 'metta' };
  if (mode === 'caminhada') return { cues: WALKING_CUES, prefix: 'walk' };
  if (mode === 'rotina') return { cues: ROUTINE_CUES, prefix: 'routine' };
  if (mode === 'confianca') return { cues: CONFIDENCE_CUES, prefix: 'conf' };
  if (mode === 'senso') return { cues: SENSO_CUES, prefix: 'senso' };
  if (mode === 'hipnose') return { cues: HYPNO_CUES, prefix: 'hypno' };
  return null;
}

export default function MeditateView({
  settings,
  initialMode,
  onConsumeInitialMode,
  onUpdateSettings,
  onSaveSession,
}: MeditateViewProps) {
  const pinnedModes = settings.pinnedMeditationModes?.length === 3
    ? settings.pinnedMeditationModes
    : (['body-scan', 'respiracao', 'silencio'] as MeditationModeId[]);

  const [mode, setMode] = useState<MeditationModeId>(initialMode ?? pinnedModes[0]);
  const [minutes, setMinutes] = useState<number>(
    getMeditationModeById(initialMode ?? pinnedModes[0]).defaultMinutes
  );
  const [breathPatternId, setBreathPatternId] = useState<BreathPatternId>(
    settings.preferredBreathPattern
  );
  const [breathClock, setBreathClock] = useState<number>(0);
  const [status, setStatus] = useState<SessionState>('idle');
  const [secondsLeft, setSecondsLeft] = useState<number>(minutes * 60);
  const [feelingAfter, setFeelingAfter] = useState<MoodId>('sereno');
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualMinutes, setManualMinutes] = useState(10);
  const [manualMode, setManualMode] = useState<MeditationModeId>('body-scan');
  const [manualNote, setManualNote] = useState('');

  // Wim Hof interactive protocol state
  const [wimRounds, setWimRounds] = useState<number>(3);
  const [wimRound, setWimRound] = useState<number>(1);
  const [wimPhase, setWimPhase] = useState<WimPhase>('breaths');
  const [wimBreathCount, setWimBreathCount] = useState<number>(1);
  const [wimInhale, setWimInhale] = useState<boolean>(true);
  const [wimHoldSeconds, setWimHoldSeconds] = useState<number>(0);
  const [wimRecoveryLeft, setWimRecoveryLeft] = useState<number>(WIM_HOF_CONFIG.recoveryHoldSeconds);
  const [wimStartedAt, setWimStartedAt] = useState<number | null>(null);

  // Mantra / Digital Mala, EV wave, Trataka dark focus & Vipassana interval bell
  const [intervalMinutes, setIntervalMinutes] = useState<number>(3);
  const [mantraText, setMantraText] = useState<string>(MANTRA_SUGGESTIONS[0]);
  const [malaTarget, setMalaTarget] = useState<number>(27);
  const [malaCount, setMalaCount] = useState<number>(0);
  const [evPosition, setEvPosition] = useState<number>(0.15);
  const [evPhaseLabel, setEvPhaseLabel] = useState<string>('Onda EV');
  const evPosRef = useRef<number>(0.15);
  const evProgressRef = useRef<number>(0);
  const evDirectionRef = useRef<1 | -1>(1);
  const evTurnCountRef = useRef<number>(0);
  const evLastSpokenEndRef = useRef<'top' | 'bottom' | null>(null);
  const evLastVoiceAtRef = useRef<number>(0);
  const evPhaseRef = useRef<1 | 2 | 3>(1);
  const evFeelPlayedPhase2Ref = useRef<boolean>(false);
  const evSettingsRef = useRef({
    voiceEnabled: settings.voiceEnabled,
    chimeEnabled: settings.chimeEnabled,
    hapticsEnabled: settings.hapticsEnabled ?? true,
    voiceVolume: settings.voiceVolume,
    minutes,
  });
  const [tratakaFullscreen, setTratakaFullscreen] = useState(false);
  const [tratakaHudVisible, setTratakaHudVisible] = useState(true);
  const lastIntervalMarkRef = useRef<number>(0);

  const wakeLockRef = useRef<WakeLockSentinelLike | null>(null);
  const lastCueIdxRef = useRef<number>(0);
  const lastBreathPhaseRef = useRef<number>(-1);
  const introTimerRef = useRef<number | null>(null);

  // Apply mode coming from Journey "Praticar agora" shortcut
  useEffect(() => {
    if (!initialMode) return;
    if (status === 'idle' || status === 'completed') {
      setMode(initialMode);
      const nextDef = getMeditationModeById(initialMode);
      if (initialMode === 'wim-hof') {
        setWimRounds(nextDef.defaultMinutes);
      } else {
        setMinutes(nextDef.defaultMinutes);
        setSecondsLeft(nextDef.defaultMinutes * 60);
      }
      setStatus('idle');
    }
    onConsumeInitialMode?.();
  }, [initialMode]);

  const activeMode = getMeditationModeById(mode);
  const activeBreath = getBreathPatternById(breathPatternId);
  const guidedPack = getGuidedCuesForMode(mode);
  const isWimHof = mode === 'wim-hof';
  const isMantra = mode === 'mantra';
  const isEv = mode === 'ev';
  const isTrataka = mode === 'trataka';

  const totalSeconds = minutes * 60;
  const elapsedSeconds = Math.max(0, totalSeconds - secondsLeft);
  const progress = isWimHof
    ? wimPhase === 'breaths'
      ? wimBreathCount / WIM_HOF_CONFIG.breathsPerRound
      : wimPhase === 'recovery'
        ? (WIM_HOF_CONFIG.recoveryHoldSeconds - wimRecoveryLeft) / WIM_HOF_CONFIG.recoveryHoldSeconds
        : Math.min(1, wimHoldSeconds / 90)
    : isMantra
      ? Math.min(1, malaCount / malaTarget)
      : totalSeconds > 0
        ? elapsedSeconds / totalSeconds
        : 0;

  // Guided cue index distributed evenly across session duration
  const activeCueIndex = useMemo(() => {
    if (!guidedPack || totalSeconds <= 0) return 0;
    const step = Math.floor((elapsedSeconds / totalSeconds) * guidedPack.cues.length);
    return Math.min(guidedPack.cues.length - 1, Math.max(0, step));
  }, [guidedPack, elapsedSeconds, totalSeconds]);

  // Breathing cycle calculation (for Respiração Calma)
  const breathCycle = useMemo(() => {
    const phases = activeBreath.phases;
    const cycleTotal = phases.reduce((sum, p) => sum + p.seconds, 0);
    const pos = breathClock % cycleTotal;
    let cursor = 0;
    for (let idx = 0; idx < phases.length; idx += 1) {
      const phase = phases[idx];
      if (pos < cursor + phase.seconds) {
        return {
          index: idx,
          label: phase.label,
          cue: phase.cue,
          scale: phase.scale,
          remainingInPhase: Math.ceil(cursor + phase.seconds - pos),
          phaseSeconds: phase.seconds,
        };
      }
      cursor += phase.seconds;
    }
    return {
      index: 0,
      label: phases[0].label,
      cue: phases[0].cue,
      scale: phases[0].scale,
      remainingInPhase: Math.ceil(phases[0].seconds),
      phaseSeconds: phases[0].seconds,
    };
  }, [activeBreath, breathClock]);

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

  // Standard timer tick (all non-Wim Hof and non-Mantra modes)
  useEffect(() => {
    if (status !== 'running' || isWimHof || isMantra) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          clearIntroTimer();
          setStatus('completed');
          setTratakaFullscreen(false);
          if (settings.chimeEnabled) playUnlockSparkle();
          triggerHaptic(HAPTIC_PATTERNS.sessionDone, settings.hapticsEnabled ?? true);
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
  }, [status, isWimHof, isMantra, settings.chimeEnabled, settings.hapticsEnabled, settings.voiceEnabled, settings.voiceVolume]);

  // Keep EV refs synced without restarting the wave interval
  evProgressRef.current = progress;
  evSettingsRef.current = {
    voiceEnabled: settings.voiceEnabled,
    chimeEnabled: settings.chimeEnabled,
    hapticsEnabled: settings.hapticsEnabled ?? true,
    voiceVolume: settings.voiceVolume,
    minutes,
  };

  // EV / MBE vertical wave — 3 phases (guided voice alternation, accelerating pulse, gentle settling)
  useEffect(() => {
    if (status !== 'running' || !isEv) return;
    let lastTickMs = performance.now();

    const id = window.setInterval(() => {
      const nowPerf = performance.now();
      const dtSec = Math.min(0.25, Math.max(0.01, (nowPerf - lastTickMs) / 1000));
      lastTickMs = nowPerf;

      const p = Math.min(1, Math.max(0, evProgressRef.current));
      const cfg = evSettingsRef.current;

      let halfCycleSec: number;
      if (p < 0.62) {
        if (evPhaseRef.current !== 1) {
          evPhaseRef.current = 1;
          setEvPhaseLabel('Ritmo guiado');
        }
        const t = p / 0.62;
        halfCycleSec = 3.0 - t * (3.0 - 1.55);
      } else if (p < 0.86) {
        if (evPhaseRef.current !== 2) {
          evPhaseRef.current = 2;
          setEvPhaseLabel('Acelerando');
          if (cfg.voiceEnabled) {
            void voiceGuide.speakCue('ev-3', {
              volume: cfg.voiceVolume,
              queue: true,
              gapBeforeMs: 400,
            });
            evLastVoiceAtRef.current = Date.now();
          }
        }
        const t = (p - 0.62) / 0.24;
        halfCycleSec = 1.55 - t * (1.55 - 0.65);

        if (
          p >= 0.74 &&
          cfg.minutes >= 5 &&
          !evFeelPlayedPhase2Ref.current &&
          cfg.voiceEnabled &&
          !voiceGuide.isBusy()
        ) {
          evFeelPlayedPhase2Ref.current = true;
          evLastVoiceAtRef.current = Date.now();
          void voiceGuide.speakCue('ev-feel', { volume: cfg.voiceVolume });
        }
      } else {
        if (evPhaseRef.current !== 3) {
          evPhaseRef.current = 3;
          setEvPhaseLabel('Acomodando');
          if (cfg.voiceEnabled) {
            void voiceGuide.speakCue('ev-4', {
              volume: cfg.voiceVolume,
              queue: true,
              gapBeforeMs: 400,
            });
            evLastVoiceAtRef.current = Date.now();
          }
        }
        const t = Math.min(1, (p - 0.86) / 0.14);
        halfCycleSec = 0.65 + t * (2.2 - 0.65);
      }

      const step = dtSec / halfCycleSec;
      let next = evPosRef.current + evDirectionRef.current * step;
      let hitEnd: 'top' | 'bottom' | null = null;

      if (next >= 1) {
        next = 1;
        evDirectionRef.current = -1;
        hitEnd = 'top';
      } else if (next <= 0) {
        next = 0;
        evDirectionRef.current = 1;
        hitEnd = 'bottom';
      }

      evPosRef.current = next;
      setEvPosition(next);

      if (hitEnd) {
        evTurnCountRef.current += 1;
        const turn = evTurnCountRef.current;
        const nowMs = Date.now();

        if (evPhaseRef.current === 1) {
          triggerHaptic(HAPTIC_PATTERNS.evFast, cfg.hapticsEnabled);
          const canSpeak =
            cfg.voiceEnabled &&
            evLastSpokenEndRef.current !== hitEnd &&
            !voiceGuide.isBusy() &&
            nowMs - evLastVoiceAtRef.current >= 950;

          if (canSpeak) {
            const cueId =
              hitEnd === 'top' && turn % 8 === 0 && p > 0.25 && p < 0.55
                ? 'ev-feel'
                : hitEnd === 'top'
                  ? 'ev-top'
                  : 'ev-bottom';
            evLastSpokenEndRef.current = hitEnd;
            evLastVoiceAtRef.current = nowMs;
            void voiceGuide.speakCue(cueId, { volume: cfg.voiceVolume });
          } else if (cfg.chimeEnabled) {
            playEvWavePulse(hitEnd);
          }
        } else {
          triggerHaptic(HAPTIC_PATTERNS.evFast, cfg.hapticsEnabled);
          if (cfg.chimeEnabled) {
            playEvWavePulse(hitEnd);
          }
        }
      }
    }, 50);

    return () => window.clearInterval(id);
  }, [status, isEv]);

  // Vipassana / Open Observation interval bell (3 or 5 min)
  useEffect(() => {
    if (status !== 'running' || mode !== 'silencio' || intervalMinutes <= 0) return;
    if (elapsedSeconds <= 0 || elapsedSeconds >= totalSeconds) return;
    const intervalSec = intervalMinutes * 60;
    const currentMark = Math.floor(elapsedSeconds / intervalSec);
    if (currentMark > 0 && currentMark !== lastIntervalMarkRef.current) {
      lastIntervalMarkRef.current = currentMark;
      if (settings.chimeEnabled) playIntervalChime();
      triggerHaptic(HAPTIC_PATTERNS.phaseShift, settings.hapticsEnabled ?? true);
    }
  }, [elapsedSeconds, totalSeconds, mode, intervalMinutes, status, settings.chimeEnabled, settings.hapticsEnabled]);

  // Wim Hof breathing phase (30 automatic cycles)
  useEffect(() => {
    if (status !== 'running' || !isWimHof || wimPhase !== 'breaths') return;
    let tick = 0;
    const id = window.setInterval(() => {
      tick += 1;
      const isNextInhale = tick % 2 === 0;
      setWimInhale(isNextInhale);
      if (isNextInhale) {
        setWimBreathCount((prev) => {
          if (prev >= WIM_HOF_CONFIG.breathsPerRound) {
            window.clearInterval(id);
            setWimPhase('hold');
            setWimHoldSeconds(0);
            if (settings.chimeEnabled) playSoftCue();
            if (settings.voiceEnabled) {
              void voiceGuide.speakCue('wim-hold', { volume: settings.voiceVolume });
            }
            return prev;
          }
          return prev + 1;
        });
      }
    }, WIM_HOF_CONFIG.breathCycleMs / 2);
    return () => window.clearInterval(id);
  }, [status, isWimHof, wimPhase, settings.chimeEnabled, settings.voiceEnabled, settings.voiceVolume]);

  // Wim Hof retention hold stopwatch
  useEffect(() => {
    if (status !== 'running' || !isWimHof || wimPhase !== 'hold') return;
    const id = window.setInterval(() => {
      setWimHoldSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [status, isWimHof, wimPhase]);

  // Wim Hof 15s recovery hold countdown
  useEffect(() => {
    if (status !== 'running' || !isWimHof || wimPhase !== 'recovery') return;
    const id = window.setInterval(() => {
      setWimRecoveryLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          if (wimRound >= wimRounds) {
            setStatus('completed');
            if (settings.chimeEnabled) playUnlockSparkle();
            if (settings.voiceEnabled) {
              void voiceGuide.speakCue('wim-done', { volume: settings.voiceVolume });
            }
            void releaseWakeLock();
          } else {
            setWimRound((r) => r + 1);
            setWimPhase('breaths');
            setWimBreathCount(1);
            setWimInhale(true);
            setWimRecoveryLeft(WIM_HOF_CONFIG.recoveryHoldSeconds);
            if (settings.chimeEnabled) playStartChime();
            if (settings.voiceEnabled) {
              void voiceGuide.speakCue('wim-start', { volume: settings.voiceVolume });
            }
          }
          return WIM_HOF_CONFIG.recoveryHoldSeconds;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [
    status,
    isWimHof,
    wimPhase,
    wimRound,
    wimRounds,
    settings.chimeEnabled,
    settings.voiceEnabled,
    settings.voiceVolume,
  ]);

  // Guided cue transitions (Body Scan, NSDR, Metta, Walk, Routine, Confidence, Sensory)
  useEffect(() => {
    if (status !== 'running' || !guidedPack) return;
    if (activeCueIndex !== lastCueIdxRef.current) {
      lastCueIdxRef.current = activeCueIndex;
      if (settings.chimeEnabled) playSoftCue();
      if (settings.voiceEnabled) {
        void voiceGuide.speakCue(`${guidedPack.prefix}-${activeCueIndex}`, {
          volume: settings.voiceVolume,
          queue: true,
          gapBeforeMs: 1400,
        });
      }
    }
  }, [
    activeCueIndex,
    guidedPack,
    status,
    settings.chimeEnabled,
    settings.voiceEnabled,
    settings.voiceVolume,
  ]);

  // High-precision half-second clock for breathing rhythms (supports 5.5s coherent & 2+1+6 sigh)
  useEffect(() => {
    if (status !== 'running' || mode !== 'respiracao') return;
    const id = window.setInterval(() => {
      setBreathClock((prev) => Number((prev + 0.5).toFixed(1)));
    }, 500);
    return () => window.clearInterval(id);
  }, [status, mode]);

  // Spoken breath pacing & subtle haptic pulse ("Inspire", "Segure", "Solte")
  useEffect(() => {
    if (status !== 'running' || mode !== 'respiracao') return;
    if (breathCycle.index !== lastBreathPhaseRef.current) {
      lastBreathPhaseRef.current = breathCycle.index;
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        const pattern =
          breathCycle.cue === 'in' ? 18 : breathCycle.cue === 'hold' ? [12, 60, 12] : 28;
        try {
          navigator.vibrate(pattern);
        } catch {
          // Ignore quietly on unsupported platforms
        }
      }
      if (!settings.voiceEnabled) return;
      // Never interrupt an in-flight cue during fast breath transitions (e.g. 1s sigh top-off)
      if (voiceGuide.isBusy()) return;
      const cueId =
        breathCycle.cue === 'in'
          ? 'breath-in'
          : breathCycle.cue === 'hold'
            ? 'breath-hold'
            : 'breath-out';
      void voiceGuide.speakCue(cueId, {
        volume: settings.voiceVolume,
        rate: 0.9,
      });
    }
  }, [
    breathCycle.index,
    breathCycle.cue,
    mode,
    status,
    settings.voiceEnabled,
    settings.voiceVolume,
  ]);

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
    if (nextMode === 'wim-hof') {
      setWimRounds(nextDef.defaultMinutes);
      setWimRound(1);
      setWimPhase('breaths');
      setWimBreathCount(1);
      setWimInhale(true);
      setWimHoldSeconds(0);
      setWimRecoveryLeft(WIM_HOF_CONFIG.recoveryHoldSeconds);
    } else {
      setMinutes(nextDef.defaultMinutes);
      setSecondsLeft(nextDef.defaultMinutes * 60);
    }
    lastCueIdxRef.current = 0;
    lastBreathPhaseRef.current = -1;
    lastIntervalMarkRef.current = 0;
    setBreathClock(0);
    setMalaCount(0);
    setTratakaFullscreen(false);
    setStatus('idle');
  };

  const handleSelectMinutes = (nextVal: number) => {
    if (isWimHof) {
      setWimRounds(Math.min(6, Math.max(1, nextVal)));
      return;
    }
    const clamped = Math.min(60, Math.max(1, nextVal));
    setMinutes(clamped);
    setSecondsLeft(clamped * 60);
  };

  const handleStart = async () => {
    const startingFresh = status === 'idle' || status === 'completed';
    await ensureAudioReady();

    if (startingFresh) {
      lastCueIdxRef.current = 0;
      lastBreathPhaseRef.current = mode === 'respiracao' ? 0 : -1;
      lastIntervalMarkRef.current = 0;
      setBreathClock(0);
      setMalaCount(0);
      if (isEv) {
        evPosRef.current = 0.15;
        evDirectionRef.current = 1;
        evTurnCountRef.current = 0;
        evLastSpokenEndRef.current = null;
        evLastVoiceAtRef.current = Date.now();
        evPhaseRef.current = 1;
        evFeelPlayedPhase2Ref.current = false;
        setEvPosition(0.15);
        setEvPhaseLabel('Ritmo guiado');
      }
      if (settings.chimeEnabled) playStartChime();
      triggerHaptic(HAPTIC_PATTERNS.softTap, settings.hapticsEnabled ?? true);
      if (settings.soundscapeEnabled && settings.soundscapePreset !== 'silencio') {
        soundscape.start(settings.soundscapePreset, settings.soundscapeVolume);
      }

      if (isWimHof) {
        setWimRound(1);
        setWimPhase('breaths');
        setWimBreathCount(1);
        setWimInhale(true);
        setWimHoldSeconds(0);
        setWimRecoveryLeft(WIM_HOF_CONFIG.recoveryHoldSeconds);
        setWimStartedAt(Date.now());
        if (settings.voiceEnabled) {
          void voiceGuide.preloadCues(['wim-start', 'wim-hold', 'wim-recover', 'wim-done']);
          void voiceGuide.speakSequence(['wim-start'], {
            volume: settings.voiceVolume,
            initialDelayMs: 900,
          });
        }
      } else {
        setSecondsLeft(minutes * 60);
        if (isTrataka) {
          setTratakaFullscreen(true);
          setTratakaHudVisible(true);
        }
        if (settings.voiceEnabled && !isMantra && !isTrataka) {
          clearIntroTimer();
          if (mode === 'respiracao') {
            // Skip 7s session-start on breathwork so the first breath cycle never gets overlapped
            await voiceGuide.preloadCues(['breath-in', 'breath-hold', 'breath-out']);
            void voiceGuide.speakSequence(['breath-in'], {
              volume: settings.voiceVolume,
              initialDelayMs: 700,
              rate: 0.9,
            });
          } else if (isEv) {
            evPosRef.current = 0.15;
            evDirectionRef.current = 1;
            evTurnCountRef.current = 0;
            evLastSpokenEndRef.current = null;
            evLastVoiceAtRef.current = Date.now();
            evPhaseRef.current = 1;
            evFeelPlayedPhase2Ref.current = false;
            setEvPosition(0.15);
            setEvPhaseLabel('Ritmo guiado');
            await voiceGuide.preloadCues(['ev-0', 'ev-top', 'ev-bottom', 'ev-feel', 'ev-3', 'ev-4']);
            void voiceGuide.speakSequence(['ev-0'], {
              volume: settings.voiceVolume,
              initialDelayMs: 700,
            });
          } else if (guidedPack) {
            const sequence =
              minutes >= 3
                ? ['session-start', `${guidedPack.prefix}-0`]
                : [`${guidedPack.prefix}-0`];
            await voiceGuide.preloadCues(sequence);
            void voiceGuide.speakSequence(sequence, {
              volume: settings.voiceVolume,
              initialDelayMs: 1200,
              gapMs: 2200,
            });
          } else {
            await voiceGuide.preloadCues(['session-start']);
            void voiceGuide.speakSequence(['session-start'], {
              volume: settings.voiceVolume,
              initialDelayMs: 1200,
            });
          }
        }
      }
    }
    setStatus('running');
    void requestWakeLock();
  };

  const handleMalaTap = () => {
    if (status === 'idle') setStatus('running');
    const next = malaCount + 1;
    setMalaCount(next);
    if (next >= malaTarget) {
      setStatus('completed');
      if (settings.chimeEnabled) playUnlockSparkle();
      triggerHaptic(HAPTIC_PATTERNS.malaComplete, settings.hapticsEnabled ?? true);
      void releaseWakeLock();
    } else {
      if (settings.chimeEnabled) playMalaTick();
      triggerHaptic(HAPTIC_PATTERNS.softTap, settings.hapticsEnabled ?? true);
      if (settings.voiceEnabled && !voiceGuide.isBusy()) {
        const idx = MANTRA_SUGGESTIONS.indexOf(mantraText);
        if (idx >= 0) {
          void voiceGuide.speakCue(`mantra-${idx}`, { volume: settings.voiceVolume });
        } else {
          void voiceGuide.speakCue('mantra-custom', {
            volume: settings.voiceVolume,
            fallbackText: mantraText,
            rate: 0.85,
          });
        }
      }
    }
  };

  const handleWimAdvance = () => {
    if (wimPhase === 'breaths') {
      setWimPhase('hold');
      setWimHoldSeconds(0);
      if (settings.chimeEnabled) playSoftCue();
      if (settings.voiceEnabled) {
        void voiceGuide.speakCue('wim-hold', { volume: settings.voiceVolume });
      }
    } else if (wimPhase === 'hold') {
      setWimPhase('recovery');
      setWimRecoveryLeft(WIM_HOF_CONFIG.recoveryHoldSeconds);
      if (settings.chimeEnabled) playSoftCue();
      if (settings.voiceEnabled) {
        void voiceGuide.speakCue('wim-recover', { volume: settings.voiceVolume });
      }
    }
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
    setBreathClock(0);
    setWimRound(1);
    setWimPhase('breaths');
    setWimBreathCount(1);
    setWimInhale(true);
    setWimHoldSeconds(0);
    setWimRecoveryLeft(WIM_HOF_CONFIG.recoveryHoldSeconds);
    setWimStartedAt(null);
    lastCueIdxRef.current = 0;
    lastBreathPhaseRef.current = -1;
    evPosRef.current = 0.15;
    evDirectionRef.current = 1;
    evTurnCountRef.current = 0;
    evLastSpokenEndRef.current = null;
    evLastVoiceAtRef.current = 0;
    evPhaseRef.current = 1;
    evFeelPlayedPhase2Ref.current = false;
    setEvPosition(0.15);
    setEvPhaseLabel('Onda EV');
    void releaseWakeLock();
  };

  const handleFinishEarly = () => {
    clearIntroTimer();
    setStatus('completed');
    setTratakaFullscreen(false);
    if (settings.chimeEnabled) playFinishChime();
    if (settings.voiceEnabled && !isMantra && !isTrataka && !isEv) {
      void voiceGuide.speakCue('session-end', { volume: settings.voiceVolume });
    }
    void releaseWakeLock();
  };

  const handleSaveCompleted = () => {
    let actualMinutes = minutes;
    if (isWimHof) {
      const elapsedMs = wimStartedAt ? Date.now() - wimStartedAt : wimRounds * 180_000;
      actualMinutes = Math.max(1, Math.round(elapsedMs / 60_000));
    } else if (isMantra) {
      actualMinutes = Math.max(1, Math.round(malaCount / 10));
    } else {
      actualMinutes =
        status === 'completed' && secondsLeft === 0
          ? minutes
          : Math.max(1, Math.round(elapsedSeconds / 60) || minutes);
    }

    onSaveSession({
      id: createId('m'),
      date: toLocalDateKey(),
      createdAt: new Date().toISOString(),
      mode,
      durationMinutes: actualMinutes,
      breathPattern: mode === 'respiracao' ? breathPatternId : undefined,
      mantraText: isMantra ? mantraText.trim() || undefined : undefined,
      mantraTarget: isMantra ? malaTarget : undefined,
      mantraCount: isMantra ? malaCount : undefined,
      intervalMinutes: mode === 'silencio' && intervalMinutes > 0 ? intervalMinutes : undefined,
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

  const handleTogglePin = (targetId: MeditationModeId) => {
    const current = [...pinnedModes];
    if (current.includes(targetId)) {
      return; // Keep 3 pinned slots full; tap another unpinned mode to swap it in
    }
    // Replace the last slot (or the currently inactive slot) so UX stays effortless
    const replaceIdx = current.findIndex((id) => id !== mode);
    const next = [...current];
    next[replaceIdx >= 0 ? replaceIdx : 2] = targetId;
    onUpdateSettings({ pinnedMeditationModes: next });
  };

  const modeIcon = (id: MeditationModeId, size = 15) => {
    if (id === 'body-scan') return <ScanEye size={size} />;
    if (id === 'respiracao') return <Wind size={size} />;
    if (id === 'wim-hof') return <Flame size={size} />;
    if (id === 'nsdr') return <Moon size={size} />;
    if (id === 'metta') return <Heart size={size} />;
    if (id === 'ev') return <Waves size={size} />;
    if (id === 'mantra') return <Repeat size={size} />;
    if (id === 'trataka') return <CircleDot size={size} />;
    if (id === 'caminhada') return <Footprints size={size} />;
    if (id === 'rotina') return <Droplets size={size} />;
    if (id === 'confianca') return <Compass size={size} />;
    if (id === 'senso') return <Feather size={size} />;
    if (id === 'hipnose') return <Orbit size={size} />;
    return <Sparkles size={size} />;
  };

  // Always show exactly 3 buttons on the main screen (active mode guaranteed visible!)
  const visibleThreeModes = useMemo(() => {
    const base = [...pinnedModes];
    if (!base.includes(mode)) {
      base[2] = mode;
    }
    return base.map((id) => getMeditationModeById(id));
  }, [pinnedModes, mode]);

  const ringRadius = 110;
  const circumference = 2 * Math.PI * ringRadius;
  const dashOffset = circumference * (1 - progress);

  const haloScale =
    status === 'running' && mode === 'respiracao'
      ? breathCycle.scale
      : status === 'running' && isWimHof && wimPhase === 'breaths'
        ? wimInhale
          ? 1.22
          : 0.84
        : status === 'running' && isWimHof && wimPhase === 'recovery'
          ? 1.18
          : status === 'running'
            ? 1.06
            : 0.94;

  const centerDigits = isWimHof
    ? status === 'idle'
      ? `${wimRounds}×`
      : wimPhase === 'breaths'
        ? `${wimBreathCount}/${WIM_HOF_CONFIG.breathsPerRound}`
        : wimPhase === 'hold'
          ? formatTimer(wimHoldSeconds)
          : formatTimer(wimRecoveryLeft)
    : formatTimer(secondsLeft);

  const centerLabel =
    status === 'completed'
      ? 'Concluído'
      : isWimHof
        ? status === 'idle'
          ? `${wimRounds} ${wimRounds === 1 ? 'rodada' : 'rodadas'}`
          : wimPhase === 'breaths'
            ? `R${wimRound}/${wimRounds} · ${wimInhale ? 'Inspire' : 'Solte'}`
            : wimPhase === 'hold'
              ? `R${wimRound}/${wimRounds} · Retenção`
              : `R${wimRound}/${wimRounds} · Recupere`
        : status === 'running' && mode === 'respiracao'
          ? `${breathCycle.label} · ${breathCycle.remainingInPhase}s`
          : status === 'running'
            ? 'Presente'
            : status === 'paused'
              ? 'Em pausa'
              : `${minutes} min`;

  return (
    <div className="view-enter view-enter--compact">
      <section className="meditate-header">
        <h1 className="display-title meditate-title">Meditar.</h1>
        <div className="row" style={{ gap: 6, flexShrink: 0 }}>
          <button
            type="button"
            className="icon-btn icon-btn--sm"
            aria-label="Trocar ou explorar métodos de meditação"
            title="Explorar todos os métodos"
            disabled={status === 'running' || status === 'paused'}
            style={{ opacity: status === 'running' || status === 'paused' ? 0.42 : 1 }}
            onClick={() => setLibraryOpen(true)}
          >
            <LayoutGrid size={16} color="#a7f3d0" />
          </button>
          {mode !== 'silencio' && (
            <button
              type="button"
              className={`icon-btn icon-btn--sm ${settings.voiceEnabled ? 'icon-btn--active' : ''}`}
              aria-label={settings.voiceEnabled ? 'Desativar voz guiada' : 'Ativar voz guiada'}
              title={settings.voiceEnabled ? 'Voz guiada ligada' : 'Modo olhos abertos'}
              onClick={() => {
                const next = !settings.voiceEnabled;
                if (!next) voiceGuide.stop();
                onUpdateSettings({ voiceEnabled: next });
              }}
            >
              {settings.voiceEnabled ? (
                <Mic size={16} color="#5eead4" />
              ) : (
                <MicOff size={16} color="#6f9587" />
              )}
            </button>
          )}
          <button
            type="button"
            className={`icon-btn icon-btn--sm ${settings.chimeEnabled ? 'icon-btn--active' : ''}`}
            aria-label={settings.chimeEnabled ? 'Silenciar sino' : 'Ativar sino'}
            title={settings.chimeEnabled ? 'Sino suave ligado' : 'Sino silenciado'}
            onClick={() => onUpdateSettings({ chimeEnabled: !settings.chimeEnabled })}
          >
            {settings.chimeEnabled ? (
              <Volume2 size={16} color="#7dd3fc" />
            ) : (
              <VolumeX size={16} color="#6f9587" />
            )}
          </button>
        </div>
      </section>

      {/* Strictly 3 quick mode buttons so screen stays serene & uncluttered */}
      <div className="mode-segment" role="tablist" aria-label="Modos de meditação">
        {visibleThreeModes.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={mode === m.id}
            disabled={status === 'running' || status === 'paused'}
            className={`mode-segment__btn ${mode === m.id ? 'mode-segment__btn--active' : ''}`}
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

      <section className="glass-card glass-card--calm meditation-stage">
        {status === 'idle' && mode === 'respiracao' && (
          <div className="pill-scroll" role="group" aria-label="Ritmo da respiração">
            {BREATH_PATTERNS.map((pattern) => (
              <button
                key={pattern.id}
                type="button"
                className={`pill pill--compact ${breathPatternId === pattern.id ? 'pill--calm-active' : ''}`}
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
        )}

        {status === 'idle' && mode === 'silencio' && (
          <div className="pill-scroll" role="group" aria-label="Sino de intervalo">
            {VIPASSANA_INTERVALS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={`pill pill--compact ${intervalMinutes === opt.value ? 'pill--calm-active' : ''}`}
                onClick={() => setIntervalMinutes(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        {status === 'idle' && isMantra && (
          <div className="stack-sm" style={{ width: '100%' }}>
            <input
              type="text"
              className="field-input"
              placeholder="Seu mantra ou frase curta..."
              value={mantraText}
              onChange={(e) => setMantraText(e.target.value)}
              style={{ textAlign: 'center' }}
            />
            <div className="pill-group" role="group" aria-label="Ciclos da mala">
              {MALA_TARGETS.map((target) => (
                <button
                  key={target}
                  type="button"
                  className={`pill pill--compact ${malaTarget === target ? 'pill--calm-active' : ''}`}
                  onClick={() => {
                    setMalaTarget(target);
                    setMalaCount(0);
                  }}
                >
                  {target} ciclos
                </button>
              ))}
            </div>
          </div>
        )}

        {status === 'idle' && mode !== 'respiracao' && mode !== 'silencio' && !isMantra && (
          <p className="meditate-hint">
            {isWimHof
              ? 'Sentado ou deitado · nunca na água'
              : isEv
                ? 'Onda vertical estilo MBE · acelera com haptics'
                : isTrataka
                  ? 'Tela escura total · ponto esmeralda fixo'
                  : mode === 'caminhada'
                    ? 'Olhos abertos · atento ao redor'
                    : mode === 'rotina'
                      ? 'Banho, louça ou tarefa repetitiva'
                      : mode === 'confianca'
                        ? 'Ônibus, Uber ou antes de entrar'
                        : mode === 'senso'
                          ? 'Sem meta · apenas sensação e presença'
                          : mode === 'hipnose'
                            ? 'Sentado ou deitado · você no controle'
                            : guidedPack
                              ? `${activeMode.shortName} guiado · ${settings.voiceEnabled ? 'voz ligada' : 'olhos abertos'}`
                              : 'Silêncio livre com sino suave'}
          </p>
        )}

        {isMantra && status !== 'completed' ? (
          <div className="stack-sm" style={{ alignItems: 'center' }}>
            <button
              type="button"
              className="mala-orb"
              onClick={handleMalaTap}
              aria-label="Contar ciclo do mantra"
            >
              <span className="mala-count">{malaCount}</span>
              <span className="mala-target">de {malaTarget}</span>
              <span className="micro-copy" style={{ marginTop: 4 }}>
                toque para contar
              </span>
            </button>
            {mantraText.trim() && (
              <p className="muted-copy" style={{ fontStyle: 'italic', fontSize: '0.88rem', textAlign: 'center' }}>
                “{mantraText.trim()}”
              </p>
            )}
          </div>
        ) : isEv && status !== 'completed' ? (
          <div className="ev-stage">
            <div className="ev-track" aria-hidden="true">
              <div
                className="ev-pulse"
                style={{ top: `${Math.round((1 - evPosition) * 142)}px` }}
              />
            </div>
            <div className="orb-center" style={{ width: 158, height: 158 }}>
              <span className="timer-digits" style={{ fontSize: '2.15rem' }}>
                {formatTimer(secondsLeft)}
              </span>
              <span className="phase-label">
                {status === 'running' ? evPhaseLabel : status === 'paused' ? 'Em pausa' : 'Onda EV'}
              </span>
            </div>
          </div>
        ) : (
        <div className="orb-wrap">
          <div
            className={`orb-halo ${mode === 'respiracao' || isWimHof ? 'orb-halo--breathing' : ''}`}
            style={{
              transform: `scale(${haloScale})`,
              transitionDuration:
                status === 'running' && mode === 'respiracao'
                  ? `${Math.min(2.4, breathCycle.phaseSeconds * 0.65)}s`
                  : status === 'running' && isWimHof && wimPhase === 'breaths'
                    ? '1.15s'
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
              style={{
                transition: status === 'running' ? 'stroke-dashoffset 0.85s linear' : 'none',
              }}
            />
          </svg>

          <div className="orb-center">
            <span className="timer-digits">{centerDigits}</span>
            <span className="phase-label">{centerLabel}</span>
          </div>
        </div>
        )}

        {/* Active Cue Card — only during running or paused session */}
        {(status === 'running' || status === 'paused') && guidedPack && (
          <div className="cue-card">
            <div className="cue-card__step">
              Etapa {activeCueIndex + 1}/{guidedPack.cues.length} ·{' '}
              {guidedPack.cues[activeCueIndex].area}
            </div>
            <p className="cue-card__text">
              {guidedPack.cues[activeCueIndex].instruction}
            </p>
          </div>
        )}

        {(status === 'running' || status === 'paused') && mode === 'respiracao' && (
          <div className="cue-card">
            <div className="cue-card__step">
              Ritmo {activeBreath.name} ({activeBreath.ratio})
            </div>
            <p className="cue-card__text">{activeBreath.description}</p>
          </div>
        )}

        {(status === 'running' || status === 'paused') && isWimHof && (
          <div className="cue-card">
            <div className="cue-card__step">
              Wim Hof · Rodada {wimRound} de {wimRounds}
            </div>
            <p className="cue-card__text">
              {wimPhase === 'breaths'
                ? 'Inspire fundo pelo abdômen e solte sem forçar.'
                : wimPhase === 'hold'
                  ? 'Solte o ar e descanse em retenção. Toque quando sentir vontade de inspirar.'
                  : 'Inspire fundo e segure por 15 segundos para recuperar.'}
            </p>
          </div>
        )}

        {/* Idle presets + Play CTA row */}
        {status === 'idle' && !isMantra && (
          <div className="stack-sm" style={{ width: '100%', alignItems: 'center', gap: 12 }}>
            <div className="pill-group" role="group" aria-label={isWimHof ? 'Rodadas' : 'Durações rápidas'}>
              {activeMode.presets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`pill pill--compact ${
                    (isWimHof ? wimRounds : minutes) === preset ? 'pill--calm-active' : ''
                  }`}
                  onClick={() => handleSelectMinutes(preset)}
                >
                  {isWimHof ? `${preset}r` : `${preset}m`}
                </button>
              ))}
            </div>

            <div className="meditate-cta-row">
              <button
                type="button"
                className="stepper-btn stepper-btn--lg"
                aria-label={isWimHof ? 'Diminuir 1 rodada' : 'Diminuir 1 minuto'}
                onClick={() => handleSelectMinutes((isWimHof ? wimRounds : minutes) - 1)}
              >
                <Minus size={17} />
              </button>
              <button
                type="button"
                className="btn btn--calm"
                style={{ flex: 1, minWidth: 0 }}
                onClick={handleStart}
              >
                <Play size={17} fill="currentColor" />
                <span>Começar pausa</span>
              </button>
              <button
                type="button"
                className="stepper-btn stepper-btn--lg"
                aria-label={isWimHof ? 'Aumentar 1 rodada' : 'Aumentar 1 minuto'}
                onClick={() => handleSelectMinutes((isWimHof ? wimRounds : minutes) + 1)}
              >
                <Plus size={17} />
              </button>
            </div>
          </div>
        )}

        {status === 'running' && isWimHof && (wimPhase === 'breaths' || wimPhase === 'hold') && (
          <div className="row" style={{ width: '100%' }}>
            <button
              type="button"
              className="btn btn--calm btn--full"
              onClick={handleWimAdvance}
            >
              <span>{wimPhase === 'breaths' ? 'Ir para retenção' : 'Respirar agora'}</span>
            </button>
            <button type="button" className="btn btn--ghost" onClick={handlePause}>
              <Pause size={17} />
            </button>
          </div>
        )}

        {status === 'running' && isMantra && (
          <div className="row" style={{ width: '100%' }}>
            <button type="button" className="btn btn--soft btn--full" onClick={handleFinishEarly}>
              <span>Concluir mala</span>
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label="Zerar contador"
              onClick={handleReset}
              style={{ flex: '0 0 auto', width: 48, height: 48 }}
            >
              <RotateCcw size={18} />
            </button>
          </div>
        )}

        {status === 'running' && !isMantra && (!isWimHof || wimPhase === 'recovery') && (
          <div className="row" style={{ width: '100%' }}>
            <button type="button" className="btn btn--ghost btn--full" onClick={handlePause}>
              <Pause size={18} />
              <span>Pausar</span>
            </button>
            {isTrataka && (
              <button
                type="button"
                className="icon-btn"
                aria-label="Abrir foco escuro em tela cheia"
                onClick={() => setTratakaFullscreen(true)}
                style={{ flex: '0 0 auto', width: 48, height: 48 }}
              >
                <Maximize2 size={17} />
              </button>
            )}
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
          <div className="stack-md celebrate-pop" style={{ width: '100%' }}>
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

      {tratakaFullscreen &&
        createPortal(
          <div
            className="trataka-overlay"
            onClick={() => setTratakaHudVisible((v) => !v)}
            role="dialog"
            aria-label="Modo Trataka em tela escura"
          >
            <div className="trataka-dot" aria-hidden="true" />
            <div
              className="trataka-hud"
              style={{ opacity: tratakaHudVisible ? 1 : 0.14 }}
              onClick={(e) => e.stopPropagation()}
            >
              <span style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 600, fontSize: '0.95rem' }}>
                {formatTimer(secondsLeft)}
              </span>
              <button
                type="button"
                className="swap-btn"
                onClick={() => setTratakaFullscreen(false)}
              >
                Sair
              </button>
            </div>
          </div>,
          document.body
        )}

      {status === 'idle' && (
        <>
          <div className="row" style={{ justifyContent: 'center', gap: 16 }}>
            <button
              type="button"
              className="text-link-btn"
              onClick={() => setLibraryOpen(true)}
            >
              Trocar modos ({MEDITATION_MODES.length})
            </button>
            <button
              type="button"
              className="text-link-btn"
              onClick={() => setManualOpen(true)}
            >
              Registrar fora do app
            </button>
          </div>

          <aside className="meditate-insight" aria-label="Sobre este método">
            <div className="meditate-insight__meta">
              <span className="meditate-insight__tag">
                {mode === 'respiracao' ? activeBreath.origin : activeMode.shortName}
              </span>
              {mode === 'respiracao' && (
                <span className="meditate-insight__ratio">{activeBreath.ratio}</span>
              )}
            </div>
            <p className="meditate-insight__text">
              {mode === 'respiracao' ? activeBreath.description : activeMode.scienceNote}
            </p>
            <p className="meditate-insight__feel">
              <span>O que sentir:</span>{' '}
              {mode === 'respiracao' ? activeBreath.feeling : activeMode.feelingHint}
            </p>
            {mode === 'respiracao' && activeBreath.tip && (
              <p className="meditate-insight__tip">{activeBreath.tip}</p>
            )}
            {mode !== 'respiracao' && activeMode.safetyNote && (
              <p className="meditate-insight__warn">{activeMode.safetyNote}</p>
            )}
          </aside>
        </>
      )}

      {/* Mode Library & 3-Slot Customizer Sheet */}
      {libraryOpen &&
        createPortal(
          <div
            className="sheet-backdrop"
            role="dialog"
          aria-modal="true"
          aria-label="Biblioteca de práticas"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLibraryOpen(false);
          }}
        >
          <div className="sheet">
            <div className="sheet-header">
              <div style={{ minWidth: 0 }}>
                <p className="eyebrow" style={{ color: 'var(--calm-300)' }}>
                  {MEDITATION_MODES.length} práticas com base científica
                </p>
                <h2 className="section-title">Escolher modos</h2>
              </div>
              <button
                type="button"
                className="icon-btn icon-btn--sm"
                aria-label="Fechar biblioteca"
                onClick={() => setLibraryOpen(false)}
              >
                <X size={17} />
              </button>
            </div>

            <p className="micro-copy" style={{ lineHeight: 1.45 }}>
              A tela principal mantém só <strong>3 botões rápidos</strong>. Toque em uma prática
              para usar agora ou fixe nos seus 3 atalhos.
            </p>

            <div className="stack-sm">
              {MEDITATION_MODES.map((m) => {
                const isPinned = pinnedModes.includes(m.id);
                const isActive = mode === m.id;
                return (
                  <div
                    key={m.id}
                    className={`mode-library-card ${isActive ? 'mode-library-card--active' : ''}`}
                  >
                    <div className="settings-row">
                      <div className="settings-row__lead">
                        <span className="mode-library-icon">{modeIcon(m.id, 17)}</span>
                        <div className="settings-row__text">
                          <div className="settings-row__title">{m.name}</div>
                          <div className="micro-copy" style={{ marginTop: 2, lineHeight: 1.4 }}>
                            {m.scienceNote}
                          </div>
                          {m.safetyNote && (
                            <div
                              className="micro-copy"
                              style={{ marginTop: 3, color: '#fde68a', opacity: 0.85 }}
                            >
                              {m.safetyNote}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="row" style={{ gap: 8, marginTop: 10 }}>
                      <button
                        type="button"
                        className={`btn btn--sm ${isActive ? 'btn--calm' : 'btn--soft'}`}
                        style={{ flex: 1 }}
                        onClick={() => {
                          handleModeChange(m.id);
                          setLibraryOpen(false);
                        }}
                      >
                        <span>{isActive ? 'Selecionado' : 'Usar agora'}</span>
                      </button>

                      <button
                        type="button"
                        className={`btn btn--sm ${isPinned ? 'btn--soft' : 'btn--ghost'}`}
                        onClick={() => handleTogglePin(m.id)}
                      >
                        {isPinned && <Check size={13} />}
                        <span>{isPinned ? 'Fixado' : 'Fixar'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>,
        document.body
      )}

      {manualOpen &&
        createPortal(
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

            <div className="pill-group pill-group--left">
              {MEDITATION_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`pill pill--compact ${manualMode === m.id ? 'pill--calm-active' : ''}`}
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
        </div>,
        document.body
      )}
    </div>
  );
}
