import { useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles, Compass, ChevronLeft, ChevronRight, X, Play } from 'lucide-react';
import type { JournalEntry, MeditationModeId, MeditationSession } from '../types';
import { getMeditationModeById } from '../data/prompts';
import { playUnlockSparkle } from '../lib/chime';
import {
  ROADMAP_MINERALS,
  computeRoadmapProgress,
  type RoadmapMineral,
} from '../data/roadmap';

interface EmeraldRoadmapProps {
  meditations: MeditationSession[];
  entries: JournalEntry[];
  onStartMode?: (mode: MeditationModeId) => void;
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

/** Floating emerald spores / dust motes (transform + opacity only for 60 fps) */
const SPORES = [
  { left: '14%', top: '12%', size: 3, delay: '0s', dur: '11s', color: '#a7f3d0' },
  { left: '78%', top: '18%', size: 2.5, delay: '-2s', dur: '13s', color: '#7dd3fc' },
  { left: '32%', top: '26%', size: 2, delay: '-5s', dur: '10s', color: '#5eead4' },
  { left: '84%', top: '34%', size: 3.2, delay: '-1s', dur: '14s', color: '#6ee7b7' },
  { left: '19%', top: '44%', size: 2.2, delay: '-4s', dur: '12s', color: '#a7f3d0' },
  { left: '66%', top: '52%', size: 2.8, delay: '-7s', dur: '15s', color: '#7dd3fc' },
  { left: '42%', top: '64%', size: 2.4, delay: '-3s', dur: '11.5s', color: '#5eead4' },
  { left: '88%', top: '71%', size: 2.6, delay: '-6s', dur: '13.5s', color: '#6ee7b7' },
  { left: '12%', top: '79%', size: 3, delay: '-8s', dur: '12.5s', color: '#a7f3d0' },
  { left: '54%', top: '88%', size: 2.2, delay: '-2.5s', dur: '10.5s', color: '#7dd3fc' },
];

type NodeVisualState = 'unlocked' | 'current' | 'locked';

/** Integrated stone pedestal + handcrafted crystal specimen with 3 clear visual states */
function MineralNodeArt({
  mineral,
  state,
}: {
  mineral: RoadmapMineral;
  state: NodeVisualState;
}) {
  const isUnlocked = state === 'unlocked';
  const isCurrent = state === 'current';

  const bodyFill = isUnlocked
    ? mineral.color
    : isCurrent
      ? '#1f443b'
      : '#10211d';
  const darkFill = isUnlocked
    ? '#063226'
    : isCurrent
      ? '#0d221d'
      : '#091512';
  const lightFill = isUnlocked
    ? mineral.highlight
    : isCurrent
      ? '#5fa594'
      : '#233d37';
  const strokeColor = isUnlocked
    ? mineral.highlight
    : isCurrent
      ? 'rgba(125, 211, 252, 0.55)'
      : 'rgba(140, 175, 165, 0.22)';

  const bodyOpacity = isUnlocked ? 0.94 : isCurrent ? 0.92 : 0.72;
  const gradId = `gemGrad-${mineral.id}`;

  return (
    <svg
      className={`cavern-gem cavern-gem--${state}`}
      viewBox="-48 -56 96 86"
      width="92"
      height="82"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor={lightFill} stopOpacity={isUnlocked ? 0.96 : 0.75} />
          <stop offset="52%" stopColor={bodyFill} stopOpacity={bodyOpacity} />
          <stop offset="100%" stopColor={darkFill} stopOpacity="0.95" />
        </linearGradient>
      </defs>

      {/* Ambient ground light for current & unlocked states */}
      {isUnlocked && (
        <ellipse cx="0" cy="-6" rx="34" ry="26" fill={mineral.glow} opacity="0.42" />
      )}
      {isCurrent && (
        <ellipse
          cx="0"
          cy="-4"
          rx="32"
          ry="24"
          fill="rgba(94, 234, 212, 0.28)"
          className="cavern-current-halo"
        />
      )}

      {/* Integrated carved rock pedestal blending into the cavern shadow */}
      <ellipse cx="0" cy="18" rx="34" ry="10" fill="rgba(1, 7, 6, 0.72)" />
      <path
        d="M -30 8 L -18 16 L 0 21 L 19 16 L 30 8 L 26 17 L 10 25 L -11 25 L -26 17 Z"
        fill={isUnlocked ? '#0e2822' : isCurrent ? '#0c201b' : '#081412'}
        stroke={isUnlocked ? 'rgba(94, 234, 212, 0.24)' : 'rgba(130, 165, 155, 0.14)'}
        strokeWidth="0.7"
      />
      <ellipse
        cx="0"
        cy="7"
        rx="26"
        ry="8.5"
        fill={isUnlocked ? '#12362d' : isCurrent ? '#0f2923' : '#0b1a17'}
        stroke={
          isUnlocked
            ? mineral.color
            : isCurrent
              ? 'rgba(94, 234, 212, 0.36)'
              : 'rgba(130, 165, 155, 0.16)'
        }
        strokeWidth={isUnlocked ? 1 : 0.7}
      />

      {/* Soft reflection cast on top of pedestal when unlocked */}
      {isUnlocked && (
        <ellipse cx="0" cy="6" rx="18" ry="5" fill={mineral.highlight} opacity="0.22" />
      )}

      {/* Unique crystal geometry per station */}
      {mineral.order === 1 && (
        /* I. Serpentina */
        <g>
          <path
            d="M -18,5 Q -20,-13 -5,-22 Q 9,-24 18,-9 Q 21,3 11,8 L -12,8 Z"
            fill={`url(#${gradId})`}
            stroke={strokeColor}
            strokeWidth="0.9"
          />
          <polygon points="-5,-22 -2,7 -16,5 -14,-11" fill={lightFill} opacity={isUnlocked ? 0.38 : 0.12} />
          <polygon points="5,-16 17,-4 12,7 -1,7" fill={darkFill} opacity={isUnlocked ? 0.35 : 0.55} />
          <polygon points="-20,7 -14,-8 -7,7" fill={`url(#${gradId})`} opacity="0.88" stroke={strokeColor} strokeWidth="0.65" />
        </g>
      )}

      {mineral.order === 2 && (
        /* II. Malaquita */
        <g>
          <circle cx="-10" cy="-3" r="11" fill={`url(#${gradId})`} stroke={strokeColor} strokeWidth="0.85" />
          <circle cx="11" cy="-2" r="9.5" fill={`url(#${gradId})`} stroke={strokeColor} strokeWidth="0.85" />
          <circle cx="0" cy="-14" r="13" fill={`url(#${gradId})`} stroke={strokeColor} strokeWidth="0.95" />
          <path d="M -8,-15 A 9.5 9.5 0 0 1 8,-15" fill="none" stroke={darkFill} strokeWidth="1.6" opacity="0.52" />
          <path d="M -6,-11 A 6.5 6.5 0 0 1 6,-11" fill="none" stroke={lightFill} strokeWidth="1.1" opacity={isUnlocked ? 0.6 : 0.22} />
        </g>
      )}

      {mineral.order === 3 && (
        /* III. Crisocola */
        <g>
          <polygon points="-20,6 -16,-15 -8,-23 -3,7" fill={`url(#${gradId})`} stroke={strokeColor} strokeWidth="0.8" />
          <polygon points="19,6 16,-12 9,-20 4,7" fill={`url(#${gradId})`} stroke={strokeColor} strokeWidth="0.8" />
          <polygon points="-9,8 -6,-27 4,-31 11,-15 9,8" fill={`url(#${gradId})`} stroke={strokeColor} strokeWidth="0.95" />
          <polygon points="-6,-27 1,-12 -2,8 -9,8" fill={lightFill} opacity={isUnlocked ? 0.42 : 0.14} />
        </g>
      )}

      {mineral.order === 4 && (
        /* IV. Água-Marinha */
        <g>
          <polygon points="-18,6 -14,-14 -7,-22 -3,7" fill={`url(#${gradId})`} opacity="0.86" stroke={strokeColor} strokeWidth="0.75" />
          <polygon points="18,6 15,-12 9,-19 4,7" fill={`url(#${gradId})`} opacity="0.82" stroke={strokeColor} strokeWidth="0.75" />
          <polygon points="0,-40 11,-24 9,8 -9,8 -11,-24" fill={`url(#${gradId})`} stroke={strokeColor} strokeWidth="1" />
          <polygon points="0,-40 -1,8 -9,8 -11,-24" fill={lightFill} opacity={isUnlocked ? 0.48 : 0.14} />
          <polygon points="0,-40 11,-24 9,8 -1,8" fill={darkFill} opacity={isUnlocked ? 0.28 : 0.48} />
        </g>
      )}

      {mineral.order === 5 && (
        /* V. Fluorita Verde */
        <g className={isUnlocked || isCurrent ? 'cavern-gem-hover' : undefined}>
          <polygon points="0,-34 17,-12 0,6 -17,-12" fill={`url(#${gradId})`} stroke={strokeColor} strokeWidth="0.95" />
          <polygon points="0,-34 -17,-12 0,-10" fill={lightFill} opacity={isUnlocked ? 0.52 : 0.18} />
          <polygon points="0,-34 17,-12 0,-10" fill={darkFill} opacity={isUnlocked ? 0.24 : 0.46} />
          <polygon points="0,6 -17,-12 0,-10" fill={darkFill} opacity={isUnlocked ? 0.44 : 0.56} />
        </g>
      )}

      {mineral.order === 6 && (
        /* VI. Jade Imperial */
        <g>
          <path
            d="M -27 7 L -27 -24 Q 0 -46 27 -24 L 27 7"
            fill="none"
            stroke={isUnlocked ? 'rgba(74, 222, 128, 0.55)' : 'rgba(130, 165, 155, 0.16)'}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <circle cx="0" cy="-14" r="15" fill={`url(#${gradId})`} stroke={strokeColor} strokeWidth="1" />
          <circle cx="0" cy="-14" r="5.5" fill="#061914" stroke={strokeColor} strokeWidth="0.8" />
          {isUnlocked && <circle cx="0" cy="-14" r="2.2" fill="#ecfdf5" opacity="0.92" />}
        </g>
      )}

      {mineral.order === 7 && (
        /* VII. Esmeralda Bruta — Crown prism cluster */
        <g>
          <polygon points="-28,7 -19,-21 -11,-27 -6,7" fill={`url(#${gradId})`} opacity="0.88" stroke={strokeColor} strokeWidth="0.85" />
          <polygon points="28,7 19,-22 11,-27 6,7" fill={`url(#${gradId})`} opacity="0.86" stroke={strokeColor} strokeWidth="0.85" />
          <polygon points="-16,7 -13,-31 -5,-36 0,7" fill={`url(#${gradId})`} stroke={strokeColor} strokeWidth="0.9" />
          <polygon points="16,7 13,-29 5,-34 0,7" fill={darkFill} opacity={isUnlocked ? 0.52 : 0.68} stroke={strokeColor} strokeWidth="0.85" />
          <polygon points="0,-46 13,-26 10,8 -10,8 -13,-26" fill={`url(#${gradId})`} stroke={strokeColor} strokeWidth="1.15" />
          <polygon points="0,-46 -1,8 -10,8 -13,-26" fill={lightFill} opacity={isUnlocked ? 0.52 : 0.18} />
          {isUnlocked && (
            <>
              <line x1="0" y1="-39" x2="0" y2="-2" stroke="#ecfdf5" strokeWidth="1.2" opacity="0.72" />
              <circle cx="0" cy="-21" r="2.8" fill="#ecfdf5" opacity="0.95" />
            </>
          )}
        </g>
      )}

      {/* Subtle internal glint for unlocked crystals */}
      {isUnlocked && mineral.order < 7 && (
        <circle cx="-2" cy="-14" r="2.1" fill="#ecfdf5" opacity="0.9" />
      )}
    </svg>
  );
}

export default function EmeraldRoadmap({
  meditations,
  entries,
  onStartMode,
}: EmeraldRoadmapProps) {
  const layerBgRef = useRef<HTMLDivElement | null>(null);
  const layerMidRef = useRef<HTMLDivElement | null>(null);
  const layerFgRef = useRef<HTMLDivElement | null>(null);

  const progress = useMemo(
    () => computeRoadmapProgress(meditations, entries.map((e) => e.date)),
    [meditations, entries]
  );

  const [notebookId, setNotebookId] = useState<string | null>(null);
  const [burstState, setBurstState] = useState<{ id: string; key: number } | null>(null);

  const selectedIndex = notebookId
    ? Math.max(0, ROADMAP_MINERALS.findIndex((m) => m.id === notebookId))
    : 0;
  const selected = notebookId ? ROADMAP_MINERALS[selectedIndex] : null;

  const handleStationTap = (mineral: RoadmapMineral, isUnlocked: boolean) => {
    setBurstState({ id: mineral.id, key: Date.now() });
    if (isUnlocked) {
      playUnlockSparkle();
    }
    setNotebookId(mineral.id);
  };

  // Lightweight 60fps scroll-linked parallax (zero React re-renders)
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    const update = () => {
      rafId = 0;
      const y = window.scrollY || 0;
      // Apparent speeds relative to content (1.0x):
      // Background moves at 0.2x -> shifts down by +0.8y? No, fixed layers shift UP by -speed * y!
      if (layerBgRef.current) {
        layerBgRef.current.style.transform = `translate3d(0, ${(-y * 0.2).toFixed(1)}px, 0)`;
      }
      if (layerMidRef.current) {
        layerMidRef.current.style.transform = `translate3d(0, ${(-y * 0.5).toFixed(1)}px, 0)`;
      }
      if (layerFgRef.current) {
        layerFgRef.current.style.transform = `translate3d(0, ${(-y * 1.25).toFixed(1)}px, 0)`;
      }
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Organic subterranean stream / mineral energy vein passing through all 7 pedestals
  const veinPath =
    'M 118 1152 C 148 1084, 248 1052, 282 984 C 316 916, 148 884, 114 816 C 80 748, 250 716, 286 648 C 322 580, 152 548, 118 480 C 84 412, 244 380, 280 312 C 316 244, 224 202, 200 132';

  const unlockedPct =
    progress.currentIndex < 0
      ? progress.totalDays === 0 && progress.totalMinutes === 0
        ? 0
        : Math.max(0.02, progress.progressToNext * 0.14)
      : Math.min(
          1,
          (progress.currentIndex + progress.progressToNext * 0.9) /
            (ROADMAP_MINERALS.length - 1)
        );

  const stepNotebook = (delta: number) => {
    const nextIdx = Math.min(
      ROADMAP_MINERALS.length - 1,
      Math.max(0, selectedIndex + delta)
    );
    setNotebookId(ROADMAP_MINERALS[nextIdx].id);
  };

  return (
    <section className="cavern-world" aria-label="Caverna de Esmeralda — Mapa vertical">
      {/* LAYER 1 — Distant Cavern Walls & Volumetric Light Shafts (0.2x parallax) */}
      <div className="cavern-layer cavern-layer--bg" ref={layerBgRef} aria-hidden="true">
        <svg
          className="cavern-bg-svg"
          viewBox="0 0 1000 1400"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <linearGradient id="bgWallGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#0e312d" />
              <stop offset="28%" stopColor="#08201d" />
              <stop offset="62%" stopColor="#041210" />
              <stop offset="100%" stopColor="#020807" />
            </linearGradient>
            <linearGradient id="bgLightBeam" x1="50%" y1="0%" x2="50%" y2="100%">
              <stop offset="0%" stopColor="rgba(167, 243, 208, 0.28)" />
              <stop offset="45%" stopColor="rgba(45, 212, 191, 0.08)" />
              <stop offset="100%" stopColor="transparent" />
            </linearGradient>
            <radialGradient id="bgSkylight" cx="50%" cy="6%" r="48%">
              <stop offset="0%" stopColor="rgba(167, 243, 208, 0.34)" />
              <stop offset="45%" stopColor="rgba(16, 185, 129, 0.1)" />
              <stop offset="100%" stopColor="transparent" />
            </radialGradient>
          </defs>

          <rect width="1000" height="1400" fill="url(#bgWallGrad)" />
          <rect width="1000" height="720" fill="url(#bgSkylight)" />

          {/* Soft volumetric light shafts descending from top fissure */}
          <polygon points="390,0 610,0 820,980 180,980" fill="url(#bgLightBeam)" />
          <polygon points="440,0 560,0 690,760 310,760" fill="url(#bgLightBeam)" opacity="0.7" />
          <polygon points="310,0 410,0 520,680 120,680" fill="url(#bgLightBeam)" opacity="0.35" />

          {/* Distant smooth cavern rock ridges */}
          <path
            d="M 0 0 L 280 0 Q 210 210 250 420 Q 170 690 220 960 Q 160 1180 210 1400 L 0 1400 Z"
            fill="rgba(3, 14, 12, 0.56)"
          />
          <path
            d="M 1000 0 L 720 0 Q 790 240 740 460 Q 820 710 770 980 Q 840 1200 790 1400 L 1000 1400 Z"
            fill="rgba(3, 14, 12, 0.56)"
          />
        </svg>
      </div>

      {/* LAYER 2 — Midground Stalactites, Mineral Pillars & Atmospheric Fog (0.5x parallax) */}
      <div className="cavern-layer cavern-layer--mid" ref={layerMidRef} aria-hidden="true">
        <svg
          className="cavern-mid-svg"
          viewBox="0 0 1000 1600"
          preserveAspectRatio="xMidYMin slice"
        >
          <defs>
            <radialGradient id="midFogA" cx="25%" cy="35%" r="36%">
              <stop offset="0%" stopColor="rgba(45, 212, 191, 0.14)" />
              <stop offset="100%" stopColor="transparent" />
            </radialGradient>
            <radialGradient id="midFogB" cx="76%" cy="62%" r="38%">
              <stop offset="0%" stopColor="rgba(16, 185, 129, 0.12)" />
              <stop offset="100%" stopColor="transparent" />
            </radialGradient>
          </defs>

          <rect width="1000" height="1600" fill="url(#midFogA)" />
          <rect width="1000" height="1600" fill="url(#midFogB)" />

          {/* Hanging stalactite silhouettes */}
          <path
            d="M 0 0 L 340 0 Q 290 48 272 132 Q 254 54 220 96 Q 198 32 162 178 Q 134 72 94 118 Q 52 54 0 210 Z"
            fill="#04110f"
            opacity="0.72"
          />
          <path
            d="M 1000 0 L 660 0 Q 710 42 728 118 Q 748 50 784 102 Q 808 28 846 184 Q 878 68 914 126 Q 954 62 1000 220 Z"
            fill="#04110f"
            opacity="0.72"
          />

          {/* Distant tall mineral pillar silhouettes */}
          <path
            d="M 80 0 Q 126 360 98 760 Q 128 1120 76 1600 L 0 1600 L 0 0 Z"
            fill="rgba(2, 11, 9, 0.44)"
          />
          <path
            d="M 920 0 Q 872 410 902 820 Q 874 1190 924 1600 L 1000 1600 L 1000 0 Z"
            fill="rgba(2, 11, 9, 0.44)"
          />

          {/* Subtle curved rock ledges echoing cavern depth */}
          <path
            d="M 0 560 Q 260 510 520 570 T 1000 540 L 1000 620 Q 740 600 490 640 T 0 610 Z"
            fill="rgba(7, 26, 22, 0.34)"
          />
          <path
            d="M 0 1040 Q 280 990 540 1050 T 1000 1020 L 1000 1120 Q 730 1090 480 1140 T 0 1110 Z"
            fill="rgba(6, 22, 19, 0.38)"
          />
        </svg>
      </div>

      {/* LAYER 3 — Main Progression Trail (1.0x normal scroll flow) */}
      <div className="cavern-trail-shell">
        {/* Floating translucent header inside the scene */}
        <header className="cavern-floating-header">
          <div style={{ minWidth: 0 }}>
            <p className="cavern-eyebrow">Santuário mineral</p>
            <h1 className="cavern-title">Caverna de Esmeralda</h1>
          </div>
          <div className="cavern-tally" aria-label={`${progress.unlockedIds.size} de 7 cristais despertados`}>
            <span>
              {progress.unlockedIds.size}/{ROADMAP_MINERALS.length}
            </span>
            <Sparkles size={13} color="#5eead4" />
          </div>
        </header>

        {/* Scrollable 400x1280 vertical progression trail */}
        <div className="cavern-trail">
          {/* Organic subterranean mineral vein / stream SVG */}
          <svg
            className="cavern-vein-svg"
            viewBox="0 0 400 1280"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="veinUnlockedGrad" x1="0%" y1="100%" x2="0%" y2="0%">
                <stop offset="0%" stopColor="#34d399" />
                <stop offset="48%" stopColor="#2dd4bf" />
                <stop offset="100%" stopColor="#bae6fd" />
              </linearGradient>
              <filter id="veinSoftGlow" x="-40%" y="-10%" width="180%" height="120%">
                <feGaussianBlur stdDeviation="5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Locked portion — subtle dark-green translucent mineral stream */}
            <path
              d={veinPath}
              fill="none"
              stroke="rgba(20, 92, 74, 0.34)"
              strokeWidth="9"
              strokeLinecap="round"
            />
            <path
              d={veinPath}
              fill="none"
              stroke="rgba(94, 234, 212, 0.14)"
              strokeWidth="2"
              strokeLinecap="round"
            />

            {/* Unlocked portion — continuous glowing emerald/turquoise energy vein */}
            {unlockedPct > 0 && (
              <>
                <path
                  d={veinPath}
                  fill="none"
                  stroke="url(#veinUnlockedGrad)"
                  strokeWidth="6"
                  strokeLinecap="round"
                  pathLength="1"
                  strokeDasharray="1"
                  strokeDashoffset={(1 - unlockedPct).toFixed(4)}
                  filter="url(#veinSoftGlow)"
                  opacity="0.72"
                  className="cavern-vein-progress"
                />
                <path
                  d={veinPath}
                  fill="none"
                  stroke="#ecfdf5"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  pathLength="1"
                  strokeDasharray="1"
                  strokeDashoffset={(1 - unlockedPct).toFixed(4)}
                  opacity="0.78"
                  className="cavern-vein-progress"
                />
                {/* Traveling subtle energy shimmer along the vein */}
                <path
                  d={veinPath}
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  pathLength="1"
                  strokeDasharray="0.06 0.94"
                  opacity="0.75"
                  className="cavern-vein-pulse"
                />
              </>
            )}
          </svg>

          {/* 7 Interactive Crystal Nodes */}
          {ROADMAP_MINERALS.map((mineral) => {
            const isUnlocked = progress.unlockedIds.has(mineral.id);
            const isCurrent = progress.nextMineral?.id === mineral.id;
            const state: NodeVisualState = isUnlocked
              ? 'unlocked'
              : isCurrent
                ? 'current'
                : 'locked';
            const showBurst = burstState?.id === mineral.id;
            const ringR = 46;
            const ringCirc = 2 * Math.PI * ringR;
            const ringOffset = ringCirc * (1 - Math.max(0.06, progress.progressToNext));

            return (
              <button
                key={mineral.id}
                type="button"
                className={`cavern-station cavern-station--${mineral.side} cavern-station--${state}`}
                style={{
                  left: `${(mineral.x / 400) * 100}%`,
                  top: `${(mineral.y / 1280) * 100}%`,
                }}
                aria-label={`${mineral.mineralName}: ${mineral.title} (${
                  isUnlocked ? 'despertado' : isCurrent ? 'próximo objetivo' : 'em repouso'
                })`}
                onClick={() => handleStationTap(mineral, isUnlocked)}
              >
                <div className="cavern-station__gem-wrap">
                  {/* Duolingo-style circular progress ring on the current station */}
                  {isCurrent && (
                    <svg
                      className="cavern-progress-ring"
                      viewBox="0 0 104 104"
                      width="104"
                      height="104"
                      aria-hidden="true"
                    >
                      <defs>
                        <linearGradient id={`ringGrad-${mineral.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#34d399" />
                          <stop offset="100%" stopColor="#7dd3fc" />
                        </linearGradient>
                      </defs>
                      <circle
                        cx="52"
                        cy="52"
                        r={ringR}
                        fill="none"
                        stroke="rgba(167, 243, 208, 0.16)"
                        strokeWidth="3.2"
                      />
                      <circle
                        cx="52"
                        cy="52"
                        r={ringR}
                        fill="none"
                        stroke={`url(#ringGrad-${mineral.id})`}
                        strokeWidth="3.6"
                        strokeLinecap="round"
                        strokeDasharray={ringCirc}
                        strokeDashoffset={ringOffset}
                        transform="rotate(-90 52 52)"
                        className="cavern-progress-ring__arc"
                      />
                    </svg>
                  )}

                  {/* Sparkle burst particles on tap */}
                  {showBurst && (
                    <span
                      key={burstState.key}
                      className="cavern-burst"
                      aria-hidden="true"
                    >
                      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                        <i
                          key={deg}
                          style={
                            {
                              '--angle': `${deg}deg`,
                              background: isUnlocked ? mineral.highlight : '#5eead4',
                            } as React.CSSProperties
                          }
                        />
                      ))}
                    </span>
                  )}

                  <MineralNodeArt mineral={mineral} state={state} />
                </div>

                <div className={`cavern-label cavern-label--${mineral.side}`}>
                  <span className="cavern-label__title">
                    {ROMAN[mineral.order - 1]} · {mineral.mineralName}
                  </span>
                  <span className="cavern-label__meta">
                    {mineral.requiredDays}d · {mineral.requiredMinutes} min
                    {isUnlocked ? ' · Despertado' : isCurrent ? ' · Atual' : ''}
                  </span>
                  {isCurrent && (
                    <span className="cavern-label__progress" aria-hidden="true">
                      <span
                        className="cavern-label__progress-fill"
                        style={{
                          width: `${Math.max(8, Math.round(progress.progressToNext * 100))}%`,
                        }}
                      />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Quiet floating total footer just above the bottom dock */}
        <div className="cavern-footer-pill">
          <Compass size={14} color="#5eead4" />
          <span>
            {progress.totalDays} {progress.totalDays === 1 ? 'dia cuidado' : 'dias cuidados'} ·{' '}
            {progress.totalMinutes} min meditados
          </span>
        </div>
      </div>

      {/* LAYER 4 — Foreground Rock Edge Framing & Drifting Spores (1.25x parallax) */}
      <div className="cavern-layer cavern-layer--fg" ref={layerFgRef} aria-hidden="true">
        <svg
          className="cavern-fg-svg"
          viewBox="0 0 1000 1800"
          preserveAspectRatio="none"
        >
          {/* Left extreme edge dark rock framing */}
          <path
            d="M 0 0 L 48 0 Q 20 190 38 390 Q 12 620 34 880 Q 8 1140 36 1420 Q 14 1620 44 1800 L 0 1800 Z"
            fill="#020807"
            opacity="0.88"
          />
          {/* Right extreme edge dark rock framing */}
          <path
            d="M 1000 0 L 952 0 Q 980 210 962 420 Q 988 650 966 910 Q 992 1180 964 1440 Q 986 1640 956 1800 L 1000 1800 Z"
            fill="#020807"
            opacity="0.88"
          />
        </svg>

        {/* Discreet bioluminescent emerald spores */}
        {SPORES.map((s, idx) => (
          <span
            key={idx}
            className="cavern-spore"
            style={{
              left: s.left,
              top: s.top,
              width: `${s.size}px`,
              height: `${s.size}px`,
              background: s.color,
              animationDelay: s.delay,
              animationDuration: s.dur,
            }}
          />
        ))}
      </div>

      {/* Station Notebook Bottom Sheet (opens when tapping any mineral) */}
      {selected && (() => {
        const isUnlocked = progress.unlockedIds.has(selected.id);
        const isCurrent = progress.nextMineral?.id === selected.id;
        const daysPct = Math.min(100, Math.round((progress.totalDays / selected.requiredDays) * 100));
        const minsPct = Math.min(
          100,
          Math.round((progress.totalMinutes / selected.requiredMinutes) * 100)
        );

        return (
          <div
            className="sheet-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label={`Caderno da estação ${selected.mineralName}`}
            onClick={(e) => {
              if (e.target === e.currentTarget) setNotebookId(null);
            }}
          >
            <div className="sheet">
              <div className="sheet-header">
                <div style={{ minWidth: 0 }}>
                  <p
                    className="eyebrow"
                    style={{
                      color: isUnlocked ? selected.highlight : 'var(--text-muted)',
                      marginBottom: 2,
                    }}
                  >
                    Estação {ROMAN[selected.order - 1]} · {selected.mineralName} ·{' '}
                    {selected.atmosphere}
                  </p>
                  <h2 className="section-title">{selected.title}</h2>
                </div>
                <button
                  type="button"
                  className="icon-btn icon-btn--sm"
                  aria-label="Fechar caderno"
                  onClick={() => setNotebookId(null)}
                >
                  <X size={17} />
                </button>
              </div>

              <div className="row-between">
                <span
                  className={`entry-badge ${isUnlocked ? 'entry-badge--aqua' : ''}`}
                  style={{
                    background: isUnlocked ? undefined : 'rgba(111, 149, 135, 0.14)',
                    color: isUnlocked ? undefined : 'var(--text-muted)',
                  }}
                >
                  {isUnlocked ? 'Despertado' : isCurrent ? 'Atual' : 'Em repouso'}
                </span>

                <div className="row" style={{ gap: 6 }}>
                  <button
                    type="button"
                    className="icon-btn icon-btn--sm"
                    aria-label="Estação anterior"
                    disabled={selectedIndex === 0}
                    style={{ opacity: selectedIndex === 0 ? 0.36 : 1 }}
                    onClick={() => stepNotebook(-1)}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn icon-btn--sm"
                    aria-label="Próxima estação"
                    disabled={selectedIndex === ROADMAP_MINERALS.length - 1}
                    style={{
                      opacity: selectedIndex === ROADMAP_MINERALS.length - 1 ? 0.36 : 1,
                    }}
                    onClick={() => stepNotebook(1)}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              <p className="roadmap-lore">“{selected.mineralNote}”</p>

              <div className="roadmap-science">
                <div className="roadmap-science__title">{selected.scienceTitle}</div>
                <p className="muted-copy" style={{ fontSize: '0.88rem', lineHeight: 1.54 }}>
                  {selected.scienceSummary}
                </p>
                <span className="roadmap-science__source">Base: {selected.scienceSource}</span>
              </div>

              {!isUnlocked && (
                <div className="roadmap-progress-bars">
                  <div className="roadmap-bar-item">
                    <div className="row-between">
                      <span>Dias cuidados</span>
                      <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                        {Math.min(progress.totalDays, selected.requiredDays)}/
                        {selected.requiredDays}
                      </span>
                    </div>
                    <div className="roadmap-bar-track">
                      <div
                        className="roadmap-bar-fill"
                        style={{ width: `${daysPct}%`, background: 'var(--emerald-400)' }}
                      />
                    </div>
                  </div>

                  <div className="roadmap-bar-item">
                    <div className="row-between">
                      <span>Minutos meditados</span>
                      <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                        {Math.min(progress.totalMinutes, selected.requiredMinutes)}/
                        {selected.requiredMinutes} min
                      </span>
                    </div>
                    <div className="roadmap-bar-track">
                      <div
                        className="roadmap-bar-fill"
                        style={{ width: `${minsPct}%`, background: 'var(--calm-400)' }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {onStartMode && (
                <button
                  type="button"
                  className="btn btn--calm btn--full"
                  onClick={() => {
                    const targetMode = selected.recommendedMode;
                    setNotebookId(null);
                    onStartMode(targetMode);
                  }}
                >
                  <Play size={16} fill="currentColor" />
                  <span>Praticar {getMeditationModeById(selected.recommendedMode).shortName}</span>
                </button>
              )}
            </div>
          </div>
        );
      })()}
    </section>
  );
}
