import { useMemo, useRef, useState } from 'react';
import { Sparkles, Compass, ChevronLeft, ChevronRight } from 'lucide-react';
import type { JournalEntry, MeditationSession } from '../types';
import {
  ROADMAP_MINERALS,
  computeRoadmapProgress,
  type RoadmapMineral,
} from '../data/roadmap';

interface EmeraldRoadmapProps {
  meditations: MeditationSession[];
  entries: JournalEntry[];
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

/** Isometric 2.5D stone stepping slabs along the winding cavern path */
const STONE_STEPS: Array<{ x: number; y: number; rx: number; ry: number; litIdx: number }> = [
  { x: 158, y: 660, rx: 12, ry: 5, litIdx: 1 },
  { x: 204, y: 636, rx: 13, ry: 5.2, litIdx: 1 },
  { x: 252, y: 612, rx: 12.5, ry: 5, litIdx: 1 },
  { x: 266, y: 544, rx: 12, ry: 4.8, litIdx: 2 },
  { x: 214, y: 522, rx: 13, ry: 5, litIdx: 2 },
  { x: 156, y: 454, rx: 12, ry: 4.8, litIdx: 3 },
  { x: 208, y: 432, rx: 13, ry: 5, litIdx: 3 },
  { x: 256, y: 412, rx: 12, ry: 4.8, litIdx: 3 },
  { x: 254, y: 356, rx: 12, ry: 4.8, litIdx: 4 },
  { x: 204, y: 334, rx: 13, ry: 5, litIdx: 4 },
  { x: 158, y: 314, rx: 12, ry: 4.8, litIdx: 4 },
  { x: 168, y: 260, rx: 12, ry: 4.8, litIdx: 5 },
  { x: 216, y: 240, rx: 13, ry: 5, litIdx: 5 },
  { x: 260, y: 222, rx: 12, ry: 4.8, litIdx: 5 },
  { x: 264, y: 166, rx: 12, ry: 4.8, litIdx: 6 },
  { x: 236, y: 142, rx: 12.5, ry: 5, litIdx: 6 },
];

/** Hanging warm brass atelier lantern */
function HangingLantern({ x, y, chain }: { x: number; y: number; chain: number }) {
  return (
    <g className="roadmap-lantern-sway" style={{ transformOrigin: `${x}px ${y - chain}px` }}>
      <line x1={x} y1={y - chain} x2={x} y2={y} stroke="#8f7848" strokeWidth="1" />
      <circle cx={x} cy={y + 8} r="20" fill="url(#lanternWarmGlow)" />
      <path
        d={`M ${x - 6} ${y + 2} Q ${x} ${y - 4} ${x + 6} ${y + 2} Z`}
        fill="#6b532d"
        stroke="#a4854a"
        strokeWidth="0.6"
      />
      <path
        d={`M ${x - 4.5} ${y + 2} L ${x + 4.5} ${y + 2} L ${x + 3.5} ${y + 12} L ${x - 3.5} ${y + 12} Z`}
        fill="#fef08a"
        stroke="#927438"
        strokeWidth="0.9"
      />
      <line x1={x} y1={y + 2} x2={x} y2={y + 12} stroke="#927438" strokeWidth="0.5" opacity="0.65" />
      <path
        d={`M ${x - 5} ${y + 12} L ${x + 5} ${y + 12} L ${x + 2} ${y + 15.5} L ${x - 2} ${y + 15.5} Z`}
        fill="#5c4928"
      />
    </g>
  );
}

/** Standing stone & brass lantern post for cozy atelier accents */
function PostLantern({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <ellipse cx={x} cy={y + 2} rx="8" ry="3" fill="rgba(2, 10, 8, 0.72)" />
      <path
        d={`M ${x - 3} ${y + 1} L ${x + 3} ${y + 1} L ${x + 2} ${y - 16} L ${x - 2} ${y - 16} Z`}
        fill="#133329"
        stroke="rgba(94, 234, 212, 0.16)"
        strokeWidth="0.7"
      />
      <path
        d={`M ${x - 1} ${y - 16} L ${x + 1} ${y - 16} L ${x + 1} ${y - 26} Q ${x + 4} ${y - 30} ${x + 9} ${y - 26}`}
        fill="none"
        stroke="#8b703d"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <circle cx={x + 9} cy={y - 20} r="15" fill="url(#lanternWarmGlow)" />
      <path
        d={`M ${x + 6} ${y - 24} L ${x + 12} ${y - 24} L ${x + 11.2} ${y - 16} L ${x + 6.8} ${y - 16} Z`}
        fill="#fde68a"
        stroke="#927438"
        strokeWidth="0.8"
      />
      <path d={`M ${x + 5} ${y - 24} Q ${x + 9} ${y - 28} ${x + 13} ${y - 24} Z`} fill="#5c4928" />
    </g>
  );
}

/** Tiny stacked stone cairn marker */
function StoneCairn({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`} opacity="0.88">
      <ellipse cx="0" cy="4" rx="10" ry="3.4" fill="rgba(2,10,8,0.65)" />
      <ellipse cx="0" cy="1.5" rx="7.5" ry="3" fill="#18382f" stroke="rgba(167,201,188,0.18)" strokeWidth="0.6" />
      <ellipse cx="0.5" cy="-2.2" rx="5.2" ry="2.2" fill="#1f473c" stroke="rgba(167,201,188,0.2)" strokeWidth="0.6" />
      <ellipse cx="-0.3" cy="-5.4" rx="3.1" ry="1.5" fill="#2b5d4f" stroke="rgba(167,243,208,0.26)" strokeWidth="0.6" />
    </g>
  );
}

/** Small glowing forest cavern fern/mushroom cluster */
function MossCluster({ x, y, flip = false }: { x: number; y: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${flip ? -1 : 1}, 1)`} opacity="0.82">
      <path d="M 0 0 Q -8 -10 -15 -7" fill="none" stroke="#1f6e56" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M 0 0 Q -3 -13 -8 -16" fill="none" stroke="#10b981" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M 0 0 Q 6 -11 12 -9" fill="none" stroke="#14b8a6" strokeWidth="1.5" strokeLinecap="round" />
      {/* Tiny bioluminescent mushroom */}
      <line x1="7" y1="1" x2="7" y2="-4" stroke="#a7f3d0" strokeWidth="1" opacity="0.7" />
      <path d="M 3.5 -4 Q 7 -9 10.5 -4 Z" fill="#5eead4" opacity="0.8" />
    </g>
  );
}

/** 7 distinct handcrafted 2.5D mineral specimens on isometric stone plinths */
function MineralCrystal({
  mineral,
  unlocked,
  isNext,
}: {
  mineral: RoadmapMineral;
  unlocked: boolean;
  isNext: boolean;
}) {
  const main = unlocked ? mineral.color : '#1b3830';
  const dark = unlocked ? '#08261e' : '#0b1d18';
  const light = unlocked ? mineral.highlight : '#365f52';
  const stroke = unlocked ? mineral.highlight : 'rgba(130, 175, 160, 0.35)';
  const { x, y } = mineral;

  return (
    <g>
      {/* Contact shadow */}
      <ellipse cx={x} cy={y + 18} rx={30} ry={10.5} fill="rgba(1, 8, 6, 0.72)" />

      {/* 3-face 2.5D carved stone plinth */}
      <path
        d={`M ${x - 24} ${y + 6} L ${x} ${y + 18} L ${x + 24} ${y + 6} L ${x + 21} ${y + 15} L ${x} ${y + 24} L ${x - 21} ${y + 15} Z`}
        fill="#0c201b"
        stroke="rgba(94, 234, 212, 0.2)"
        strokeWidth="0.9"
      />
      {/* Left vertical face */}
      <path
        d={`M ${x - 24} ${y + 6} L ${x} ${y + 18} L ${x} ${y + 24} L ${x - 21} ${y + 15} Z`}
        fill="#0e2620"
      />
      {/* Right vertical face (darker) */}
      <path
        d={`M ${x + 24} ${y + 6} L ${x} ${y + 18} L ${x} ${y + 24} L ${x + 21} ${y + 15} Z`}
        fill="#081713"
      />
      {/* Top stone rim */}
      <ellipse
        cx={x}
        cy={y + 5.5}
        rx={24}
        ry={8.2}
        fill={unlocked ? '#164236' : '#102821'}
        stroke={unlocked ? mineral.color : 'rgba(167, 201, 188, 0.2)'}
        strokeWidth={unlocked ? 1.2 : 0.85}
      />
      {/* Tiny moss tuft on plinth rim */}
      <path
        d={`M ${x - 21} ${y + 8} Q ${x - 16} ${y + 13} ${x - 10} ${y + 11}`}
        fill="none"
        stroke={unlocked ? '#34d399' : '#1e4a3d'}
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Aura / breathing halo */}
      {(unlocked || isNext) && (
        <ellipse
          cx={x}
          cy={y + 1}
          rx={unlocked ? 28 : 21}
          ry={14}
          fill={unlocked ? mineral.glow : 'rgba(125, 211, 252, 0.24)'}
          className={isNext ? 'roadmap-pulse' : undefined}
        />
      )}

      {/* Station VI — Carved Imperial Jade Arch behind crystal */}
      {mineral.order === 6 && (
        <g opacity={unlocked ? 0.92 : 0.58}>
          <path
            d={`M ${x - 26} ${y + 6} L ${x - 26} ${y - 26} Q ${x} ${y - 46} ${x + 26} ${y - 26} L ${x + 26} ${y + 6}`}
            fill="none"
            stroke={unlocked ? '#34d399' : '#244d41'}
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <path
            d={`M ${x - 22} ${y + 4} L ${x - 22} ${y - 24} Q ${x} ${y - 40} ${x + 22} ${y - 24} L ${x + 22} ${y + 4}`}
            fill="none"
            stroke={unlocked ? '#a7f3d0' : '#356657'}
            strokeWidth="0.9"
            opacity="0.7"
          />
        </g>
      )}

      {/* Station IV — Delicate rotating brass astrolabe rings */}
      {mineral.order === 4 && (
        <g className="roadmap-astrolabe" style={{ transformOrigin: `${x}px ${y - 10}px` }} opacity={unlocked ? 0.85 : 0.45}>
          <ellipse
            cx={x}
            cy={y - 10}
            rx={29}
            ry={11}
            fill="none"
            stroke="#c9a55c"
            strokeWidth="0.9"
            transform={`rotate(-18 ${x} ${y - 10})`}
          />
          <ellipse
            cx={x}
            cy={y - 10}
            rx={24}
            ry={18}
            fill="none"
            stroke="#b59049"
            strokeWidth="0.7"
            strokeDasharray="3 3"
          />
          <circle cx={x + 27} cy={y - 17} r="1.6" fill="#fde68a" />
        </g>
      )}

      {/* Unique crystal geometry per station */}
      {mineral.order === 1 && (
        /* I. Serpentina — organic mossy stone cluster */
        <g transform={`translate(${x}, ${y + 2})`}>
          <path
            d="M -14,5 Q -17,-9 -4,-15 Q 7,-18 14,-6 Q 17,4 8,7 L -9,7 Z"
            fill={main}
            stroke={stroke}
            strokeWidth="0.9"
          />
          <path d="M -4,-15 Q 2,-6 -9,7 Q -17,3 -14,-6 Z" fill={light} opacity={unlocked ? 0.42 : 0.16} />
          <path d="M 4,-11 Q 11,-4 10,6 L 2,6 Z" fill={dark} opacity={unlocked ? 0.36 : 0.45} />
          <polygon points="-15,6 -10,-6 -4,6" fill={main} opacity="0.88" stroke={stroke} strokeWidth="0.6" />
          <circle cx="-3" cy="-7" r="1.8" fill="#ecfdf5" opacity={unlocked ? 0.78 : 0.25} />
        </g>
      )}

      {mineral.order === 2 && (
        /* II. Malaquita — botryoidal domes with concentric bands */
        <g transform={`translate(${x}, ${y + 2})`}>
          <circle cx="-7" cy="-4" r="9.5" fill={main} stroke={stroke} strokeWidth="0.85" />
          <circle cx="8" cy="-2" r="8.2" fill={main} stroke={stroke} strokeWidth="0.85" />
          <circle cx="0" cy="-12" r="10.5" fill={main} stroke={stroke} strokeWidth="0.95" />
          {/* Concentric malachite banding */}
          <path d="M -7,-13 A 8 8 0 0 1 7,-13" fill="none" stroke={dark} strokeWidth="1.6" opacity="0.55" />
          <path d="M -5,-10 A 5.5 5.5 0 0 1 5,-10" fill="none" stroke={light} strokeWidth="1.1" opacity={unlocked ? 0.65 : 0.28} />
          <circle cx="-3.5" cy="-16" r="2.2" fill={light} opacity={unlocked ? 0.75 : 0.25} />
          <circle cx="-10" cy="-8" r="1.6" fill={light} opacity={unlocked ? 0.6 : 0.2} />
        </g>
      )}

      {mineral.order === 3 && (
        /* III. Crisocola — copper turquoise crystal cluster with warm veins */
        <g transform={`translate(${x}, ${y + 2})`}>
          <polygon points="-16,6 -13,-12 -6,-18 -2,6" fill={main} opacity="0.88" stroke={stroke} strokeWidth="0.8" />
          <polygon points="15,6 13,-10 7,-16 3,6" fill={main} opacity="0.82" stroke={stroke} strokeWidth="0.8" />
          <polygon points="-7,7 -5,-22 3,-25 9,-12 7,7" fill={main} stroke={stroke} strokeWidth="0.95" />
          <polygon points="-5,-22 1,-10 -2,7 -7,7" fill={light} opacity={unlocked ? 0.5 : 0.18} />
          <polygon points="3,-25 9,-12 7,7 1,-10" fill={dark} opacity={unlocked ? 0.34 : 0.45} />
          <path d="M -3,-14 Q 2,-6 4,4" fill="none" stroke="#99f6e4" strokeWidth="0.9" opacity={unlocked ? 0.75 : 0.22} />
        </g>
      )}

      {mineral.order === 4 && (
        /* IV. Água-Marinha — tall hexagonal prism spire */
        <g transform={`translate(${x}, ${y + 2})`}>
          <polygon points="-14,6 -11,-12 -6,-18 -3,6" fill={main} opacity="0.8" stroke={stroke} strokeWidth="0.75" />
          <polygon points="14,6 12,-9 7,-15 4,6" fill={main} opacity="0.76" stroke={stroke} strokeWidth="0.75" />
          <polygon points="0,-32 9,-20 8,6 -8,6 -9,-20" fill={main} stroke={stroke} strokeWidth="1" />
          <polygon points="0,-32 -1,6 -8,6 -9,-20" fill={light} opacity={unlocked ? 0.54 : 0.22} />
          <polygon points="0,-32 9,-20 8,6 -1,6" fill={dark} opacity={unlocked ? 0.28 : 0.45} />
          <line x1="-2" y1="-22" x2="-2" y2="-2" stroke="#e0f2fe" strokeWidth="1" opacity={unlocked ? 0.75 : 0.2} />
        </g>
      )}

      {mineral.order === 5 && (
        /* V. Fluorita Verde — levitating twin octahedron above plinth */
        <g transform={`translate(${x}, ${y - 4})`} className={unlocked || isNext ? 'roadmap-float' : undefined}>
          <polygon points="0,-24 13,-8 0,4 -13,-8" fill={main} stroke={stroke} strokeWidth="0.95" />
          <polygon points="0,-24 -13,-8 0,-6" fill={light} opacity={unlocked ? 0.58 : 0.24} />
          <polygon points="0,-24 13,-8 0,-6" fill={dark} opacity={unlocked ? 0.26 : 0.42} />
          <polygon points="0,4 -13,-8 0,-6" fill={dark} opacity={unlocked ? 0.44 : 0.52} />
          {/* Orbiting tiny shard */}
          <polygon points="16,-16 19,-11 16,-6 13,-11" fill={light} opacity={unlocked ? 0.85 : 0.35} />
          <polygon points="-16,-2 16,-2" stroke="none" fill="none" />
          <circle cx="0" cy="-10" r="2" fill="#ecfdf5" opacity={unlocked ? 0.9 : 0.3} />
        </g>
      )}

      {mineral.order === 6 && (
        /* VI. Jade Imperial — glowing sculpted bi-disc & spire */
        <g transform={`translate(${x}, ${y})`}>
          <circle cx="0" cy="-12" r="14" fill={main} stroke={stroke} strokeWidth="1" />
          <circle cx="0" cy="-12" r="5" fill="#061914" stroke={stroke} strokeWidth="0.8" />
          <path d="M -9,-20 A 13 13 0 0 1 9,-20" fill="none" stroke={light} strokeWidth="1.6" opacity={unlocked ? 0.65 : 0.22} />
          <polygon points="0,4 5,-6 -5,-6" fill={dark} opacity="0.55" />
          {unlocked && <circle cx="0" cy="-12" r="2.2" fill="#fef08a" opacity="0.92" />}
        </g>
      )}

      {mineral.order === 7 && (
        /* VII. Esmeralda Bruta — cathedral crown cluster beneath skylight */
        <g transform={`translate(${x}, ${y + 2})`}>
          <polygon points="-24,6 -16,-17 -9,-22 -5,6" fill={main} opacity={unlocked ? 0.86 : 0.58} stroke={stroke} strokeWidth="0.85" />
          <polygon points="24,6 16,-18 9,-22 5,6" fill={main} opacity={unlocked ? 0.84 : 0.55} stroke={stroke} strokeWidth="0.85" />
          <polygon points="-14,6 -11,-26 -4,-31 0,6" fill={main} opacity={unlocked ? 0.92 : 0.68} stroke={stroke} strokeWidth="0.9" />
          <polygon points="14,6 11,-24 4,-29 0,6" fill={dark} opacity={unlocked ? 0.58 : 0.66} stroke={stroke} strokeWidth="0.85" />
          {/* Tallest center prism (tip at y - 40 => 72 in SVG) */}
          <polygon points="0,-40 12,-24 9,6 -9,6 -12,-24" fill={main} stroke={stroke} strokeWidth="1.15" />
          <polygon points="0,-40 -1,6 -9,6 -12,-24" fill={light} opacity={unlocked ? 0.56 : 0.24} />
          <polygon points="0,-40 12,-24 9,6 -1,6" fill={dark} opacity={unlocked ? 0.3 : 0.45} />
          {unlocked && (
            <>
              <circle cx="0" cy="-18" r="3" fill="#ecfdf5" opacity="0.95" />
              <path d="M 0,-34 L 0,-2" stroke="#ecfdf5" strokeWidth="1.1" opacity="0.7" />
            </>
          )}
        </g>
      )}
    </g>
  );
}

/** Translucent obsidian plaque guaranteed to stay within [12, 408] */
function StationPlaque({
  mineral,
  unlocked,
  isSelected,
}: {
  mineral: RoadmapMineral;
  unlocked: boolean;
  isSelected: boolean;
}) {
  const width = mineral.side === 'center' ? 176 : 156;
  const height = 34;

  let rectX: number;
  let rectY: number;

  if (mineral.side === 'center') {
    rectX = mineral.x - width / 2;
    rectY = 20; // well above crystal tip (72)
  } else if (mineral.side === 'right') {
    rectX = Math.min(408 - width, mineral.x + 36);
    rectY = mineral.y - 16;
  } else {
    rectX = Math.max(12, mineral.x - 36 - width);
    rectY = mineral.y - 16;
  }

  const textX = mineral.side === 'center' ? rectX + width / 2 : rectX + 10;
  const anchor = mineral.side === 'center' ? 'middle' : 'start';

  return (
    <g>
      <rect
        x={rectX}
        y={rectY}
        width={width}
        height={height}
        rx={10}
        fill={isSelected ? 'rgba(13, 44, 35, 0.94)' : 'rgba(4, 15, 12, 0.84)'}
        stroke={
          isSelected
            ? 'rgba(236, 253, 245, 0.68)'
            : unlocked
              ? mineral.color
              : 'rgba(111, 149, 135, 0.28)'
        }
        strokeWidth={isSelected ? 1.25 : 0.85}
      />
      <text
        x={textX}
        y={rectY + 14.5}
        textAnchor={anchor}
        fill={unlocked ? '#ecfdf5' : '#9ebbb0'}
        fontSize="11.2"
        fontWeight={isSelected ? '700' : '600'}
        style={{ fontFamily: 'var(--font-serif)' }}
      >
        {ROMAN[mineral.order - 1]} · {mineral.mineralName}
      </text>
      <text
        x={textX}
        y={rectY + 26.5}
        textAnchor={anchor}
        fill={unlocked ? '#5eead4' : '#6f9185'}
        fontSize="8.8"
      >
        {mineral.requiredDays}d · {mineral.requiredMinutes} min · {unlocked ? 'Desperto' : 'Em repouso'}
      </text>
    </g>
  );
}

export default function EmeraldRoadmap({ meditations, entries }: EmeraldRoadmapProps) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const progress = useMemo(
    () => computeRoadmapProgress(meditations, entries.map((e) => e.date)),
    [meditations, entries]
  );

  const initialFocus = useMemo(() => {
    if (progress.nextMineral) return progress.nextMineral.id;
    return ROADMAP_MINERALS[ROADMAP_MINERALS.length - 1].id;
  }, [progress.nextMineral]);

  const [selectedId, setSelectedId] = useState<string>(initialFocus);
  const selectedIndex = Math.max(
    0,
    ROADMAP_MINERALS.findIndex((m) => m.id === selectedId)
  );
  const selected = ROADMAP_MINERALS[selectedIndex] ?? ROADMAP_MINERALS[0];
  const isSelectedUnlocked = progress.unlockedIds.has(selected.id);
  const isSelectedNext = progress.nextMineral?.id === selected.id;

  const trailPath =
    'M 112 676 C 175 660, 260 618, 300 582 C 335 548, 178 518, 118 486 C 68 458, 240 422, 298 390 C 340 366, 178 326, 120 294 C 72 268, 244 232, 296 198 C 328 176, 250 144, 210 112';

  const unlockedPct =
    progress.currentIndex < 0
      ? Math.max(0.04, progress.progressToNext * 0.14)
      : Math.min(
          1,
          (progress.currentIndex + progress.progressToNext * 0.88) /
            (ROADMAP_MINERALS.length - 1)
        );

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = frameRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2; // -1..1
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    el.style.setProperty('--tilt-x', `${(-ny * 1.8).toFixed(2)}deg`);
    el.style.setProperty('--tilt-y', `${(nx * 1.8).toFixed(2)}deg`);
  };

  const handlePointerLeave = () => {
    const el = frameRef.current;
    if (!el) return;
    el.style.setProperty('--tilt-x', '0deg');
    el.style.setProperty('--tilt-y', '0deg');
  };

  const stepSelected = (delta: number) => {
    const nextIdx = Math.min(
      ROADMAP_MINERALS.length - 1,
      Math.max(0, selectedIndex + delta)
    );
    setSelectedId(ROADMAP_MINERALS[nextIdx].id);
  };

  const daysPct = Math.min(100, Math.round((progress.totalDays / selected.requiredDays) * 100));
  const minsPct = Math.min(
    100,
    Math.round((progress.totalMinutes / selected.requiredMinutes) * 100)
  );

  return (
    <section className="roadmap-shell" aria-label="Trilha 2.5D da Caverna de Esmeralda">
      {/* Header cleanly outside the SVG so nothing overlaps the cavern */}
      <div className="roadmap-header">
        <div style={{ minWidth: 0 }}>
          <h2 className="section-title" style={{ fontSize: '1.2rem' }}>
            Caverna de Esmeralda
          </h2>
          <p className="micro-copy">
            Toque em cada mineral para abrir o caderno da estação
          </p>
        </div>
        <div className="roadmap-tally">
          <span>
            {progress.unlockedIds.size}/{ROADMAP_MINERALS.length}
          </span>
          <Sparkles size={13} color="#5eead4" />
        </div>
      </div>

      {/* 2.5D Diorama Frame with gentle interactive tilt */}
      <div
        ref={frameRef}
        className="roadmap-frame roadmap-stage-3d"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <svg
          className="roadmap-svg"
          viewBox="0 0 420 760"
          role="img"
          aria-label="Mapa 2.5D em caverna esmeralda com 7 minerais da jornada de meditação"
        >
          <defs>
            <linearGradient id="cavernBg" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#082721" />
              <stop offset="32%" stopColor="#061b16" />
              <stop offset="70%" stopColor="#041310" />
              <stop offset="100%" stopColor="#030d0a" />
            </linearGradient>

            <radialGradient id="topHeartGlow" cx="50%" cy="13%" r="42%">
              <stop offset="0%" stopColor="rgba(167, 243, 208, 0.34)" />
              <stop offset="45%" stopColor="rgba(56, 189, 248, 0.14)" />
              <stop offset="100%" stopColor="transparent" />
            </radialGradient>

            <linearGradient id="godRay" x1="50%" y1="0%" x2="50%" y2="100%">
              <stop offset="0%" stopColor="rgba(167, 243, 208, 0.24)" />
              <stop offset="65%" stopColor="rgba(94, 234, 212, 0.05)" />
              <stop offset="100%" stopColor="transparent" />
            </linearGradient>

            <radialGradient id="lanternWarmGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(254, 240, 138, 0.48)" />
              <stop offset="48%" stopColor="rgba(245, 158, 11, 0.16)" />
              <stop offset="100%" stopColor="transparent" />
            </radialGradient>

            <linearGradient id="streamGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(14, 116, 144, 0.14)" />
              <stop offset="45%" stopColor="rgba(20, 184, 166, 0.36)" />
              <stop offset="75%" stopColor="rgba(56, 189, 248, 0.32)" />
              <stop offset="100%" stopColor="rgba(6, 78, 59, 0.12)" />
            </linearGradient>

            <linearGradient id="poolGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgba(20, 184, 166, 0.32)" />
              <stop offset="55%" stopColor="rgba(14, 116, 144, 0.18)" />
              <stop offset="100%" stopColor="rgba(3, 13, 10, 0.92)" />
            </linearGradient>

            <linearGradient id="veinGlow" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#34d399" />
              <stop offset="50%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#ecfdf5" />
            </linearGradient>
          </defs>

          {/* Back cavern atmosphere */}
          <rect x="0" y="0" width="420" height="760" fill="url(#cavernBg)" />
          <rect x="0" y="0" width="420" height="390" fill="url(#topHeartGlow)" />

          {/* Skylight fissure & diagonal god-rays over Esmeralda Bruta */}
          <polygon points="168,0 252,0 326,280 94,280" fill="url(#godRay)" />
          <polygon points="186,0 234,0 264,190 156,190" fill="url(#godRay)" opacity="0.65" />

          {/* Outer obsidian vaulted ceiling & stalactites */}
          <path
            d="M 0 0 L 146 0 L 122 30 L 106 16 L 84 62 L 66 36 L 44 118 L 28 84 L 12 168 L 0 185 Z"
            fill="#04100d"
          />
          <path
            d="M 420 0 L 274 0 L 298 32 L 314 18 L 336 66 L 352 38 L 378 122 L 392 86 L 408 164 L 420 180 Z"
            fill="#04100d"
          />
          <path
            d="M 0 0 L 420 0 L 420 760 L 386 760 Q 396 630 374 520 Q 402 410 380 288 Q 398 180 356 80 Q 300 10 210 10 Q 120 10 64 80 Q 22 180 40 288 Q 18 410 46 520 Q 24 630 34 760 L 0 760 Z"
            fill="rgba(2, 10, 8, 0.52)"
          />

          {/* Layered mossy rock terraces (depth planes) */}
          <path
            d="M 0 176 Q 112 140 210 166 Q 312 192 420 148 L 420 268 Q 300 296 184 268 Q 76 244 0 278 Z"
            fill="#071e18"
            opacity="0.72"
          />
          <path
            d="M 0 298 Q 92 260 222 292 Q 332 318 420 278 L 420 398 Q 312 428 190 404 Q 76 382 0 416 Z"
            fill="#09231c"
            opacity="0.78"
          />
          <path
            d="M 0 442 Q 126 408 242 434 Q 344 456 420 420 L 420 554 Q 290 582 174 552 Q 66 524 0 562 Z"
            fill="#071e18"
            opacity="0.82"
          />
          <path
            d="M 0 598 Q 116 566 246 594 Q 348 616 420 584 L 420 718 L 0 718 Z"
            fill="#0a251e"
            opacity="0.88"
          />

          {/* Hanging vines & luminous moss drapes */}
          <g fill="none" stroke="#145342" strokeWidth="1.4" strokeLinecap="round" opacity="0.72">
            <path d="M 68 38 Q 62 94 72 138" />
            <path d="M 86 58 Q 82 96 88 122" stroke="#10b981" strokeWidth="1" opacity="0.55" />
            <path d="M 342 46 Q 350 100 340 144" />
            <path d="M 366 94 Q 360 132 368 158" stroke="#14b8a6" strokeWidth="1" opacity="0.5" />
            <path d="M 28 244 Q 34 282 26 320" />
            <path d="M 392 318 Q 386 356 394 396" />
          </g>

          {/* Subterranean turquoise stream crossing near Station III */}
          <path
            d="M 0 518 Q 100 492 210 516 T 420 500 L 420 546 Q 315 562 204 544 T 0 554 Z"
            fill="url(#streamGrad)"
          />
          <path
            d="M 18 528 Q 92 518 176 528 M 248 530 Q 320 520 398 522"
            fill="none"
            stroke="rgba(125, 211, 252, 0.28)"
            strokeWidth="1.2"
            strokeLinecap="round"
            className="roadmap-ripple"
          />

          {/* Base reflecting pool */}
          <ellipse cx="210" cy="730" rx="205" ry="38" fill="url(#poolGrad)" />
          <path
            d="M 52 726 Q 130 718 210 726 T 368 726 M 108 742 Q 168 738 232 742 T 326 742"
            fill="none"
            stroke="rgba(125, 211, 252, 0.26)"
            strokeWidth="1.1"
            className="roadmap-ripple"
          />

          {/* Side wall crystal clusters */}
          <g opacity="0.72">
            <polygon points="10,640 24,598 34,638" fill="#0f7657" />
            <polygon points="24,644 36,612 45,642" fill="#14b8a6" />
            <polygon points="384,548 398,504 410,548" fill="#0f7657" />
            <polygon points="374,554 388,520 397,554" fill="#38bdf8" opacity="0.6" />
            <polygon points="14,386 28,348 38,384" fill="#0e7490" opacity="0.75" />
            <polygon points="386,258 400,220 412,258" fill="#10b981" opacity="0.68" />
            <polygon points="22,190 36,162 46,192" fill="#14b8a6" opacity="0.65" />
          </g>

          {/* Hanging atelier prism mobile near Station V (Fluorita) */}
          <g opacity="0.82" className="roadmap-float">
            <line x1="60" y1="224" x2="60" y2="250" stroke="#9e8247" strokeWidth="0.9" />
            <line x1="46" y1="250" x2="74" y2="250" stroke="#9e8247" strokeWidth="1" />
            <line x1="46" y1="250" x2="46" y2="262" stroke="#9e8247" strokeWidth="0.6" />
            <line x1="74" y1="250" x2="74" y2="266" stroke="#9e8247" strokeWidth="0.6" />
            <polygon points="46,262 50,268 46,274 42,268" fill="#5eead4" opacity="0.8" />
            <polygon points="74,266 77.5,271 74,277 70.5,271" fill="#7dd3fc" opacity="0.8" />
          </g>

          {/* Carved shadow footpath */}
          <path
            d={trailPath}
            fill="none"
            stroke="rgba(2, 11, 8, 0.9)"
            strokeWidth="16"
            strokeLinecap="round"
          />
          <path
            d={trailPath}
            fill="none"
            stroke="rgba(111, 149, 135, 0.24)"
            strokeWidth="2.4"
            strokeDasharray="4 7"
            strokeLinecap="round"
          />

          {/* Isometric 2.5D stone stepping slabs */}
          {STONE_STEPS.map((st, idx) => {
            const lit = progress.unlockedIds.size >= st.litIdx;
            return (
              <g key={idx}>
                <ellipse cx={st.x} cy={st.y + 3.2} rx={st.rx} ry={st.ry} fill="#061411" />
                <ellipse
                  cx={st.x}
                  cy={st.y}
                  rx={st.rx}
                  ry={st.ry}
                  fill={lit ? '#19493b' : '#102922'}
                  stroke={lit ? 'rgba(94, 234, 212, 0.42)' : 'rgba(111, 149, 135, 0.16)'}
                  strokeWidth="0.8"
                />
              </g>
            );
          })}

          {/* Arched 2.5D wooden-and-stone bridge near Station III (Crisocola) */}
          <g transform="translate(174, 504)">
            <path
              d="M -28 24 Q 4 4 38 14 L 38 24 Q 4 14 -28 34 Z"
              fill="#3d2f1f"
              stroke="#785c38"
              strokeWidth="0.8"
            />
            <path
              d="M -28 20 Q 4 0 38 10"
              fill="none"
              stroke="#8c6d42"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            {/* Bridge posts */}
            <line x1="-22" y1="22" x2="-22" y2="12" stroke="#785c38" strokeWidth="1.4" />
            <line x1="6" y1="9" x2="6" y2="-1" stroke="#785c38" strokeWidth="1.4" />
            <line x1="33" y1="12" x2="33" y2="2" stroke="#785c38" strokeWidth="1.4" />
            <path
              d="M -22 12 Q 6 -1 33 2"
              fill="none"
              stroke="#b48f52"
              strokeWidth="0.9"
            />
          </g>

          {/* Glowing mineral vein tracing cumulative progress */}
          <path
            d={trailPath}
            fill="none"
            stroke="url(#veinGlow)"
            strokeWidth="3.2"
            strokeLinecap="round"
            pathLength="1"
            strokeDasharray={`${unlockedPct} 1`}
            style={{ filter: 'drop-shadow(0 0 6px rgba(94, 234, 212, 0.68))' }}
          />

          {/* Cozy props: lantern posts, cairns, moss/mushrooms */}
          <PostLantern x={344} y={592} />
          <PostLantern x={344} y={208} />
          <StoneCairn x={58} y={672} scale={1.1} />
          <StoneCairn x={360} y={404} scale={0.92} />
          <MossCluster x={42} y={704} />
          <MossCluster x={378} y={652} flip />
          <MossCluster x={50} y={498} />
          <MossCluster x={366} y={322} flip />

          {/* Hanging warm brass atelier lanterns */}
          <HangingLantern x={62} y={134} chain={84} />
          <HangingLantern x={358} y={130} chain={82} />
          <HangingLantern x={44} y={394} chain={60} />
          <HangingLantern x={380} y={482} chain={54} />

          {/* Floating mineral & golden lantern dust motes */}
          <g className="roadmap-motes" aria-hidden="true">
            <circle cx="164" cy="144" r="1.6" fill="#a7f3d0" opacity="0.8" />
            <circle cx="256" cy="154" r="1.3" fill="#fde68a" opacity="0.72" />
            <circle cx="118" cy="242" r="1.4" fill="#7dd3fc" opacity="0.7" />
            <circle cx="318" cy="306" r="1.3" fill="#5eead4" opacity="0.72" />
            <circle cx="198" cy="404" r="1.5" fill="#fde68a" opacity="0.62" />
            <circle cx="96" cy="566" r="1.3" fill="#7dd3fc" opacity="0.7" />
            <circle cx="222" cy="616" r="1.4" fill="#6ee7b7" opacity="0.78" />
            <circle cx="248" cy="86" r="1.6" fill="#fde68a" opacity="0.84" />
            <circle cx="176" cy="96" r="1.3" fill="#7dd3fc" opacity="0.78" />
          </g>

          {/* 7 Interactive Mineral Stations */}
          {ROADMAP_MINERALS.map((mineral) => {
            const unlocked = progress.unlockedIds.has(mineral.id);
            const isNext = progress.nextMineral?.id === mineral.id;
            const isSelected = selected.id === mineral.id;

            return (
              <g
                key={mineral.id}
                role="button"
                tabIndex={0}
                aria-label={`${mineral.mineralName}: ${mineral.title} (${
                  unlocked ? 'desperto' : 'em repouso'
                })`}
                className="roadmap-node"
                onClick={() => setSelectedId(mineral.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedId(mineral.id);
                  }
                }}
              >
                {isSelected && (
                  <ellipse
                    cx={mineral.x}
                    cy={mineral.y + 6}
                    rx={33}
                    ry={13.5}
                    fill="none"
                    stroke="rgba(236, 253, 245, 0.72)"
                    strokeWidth="1.25"
                    strokeDasharray="3 3"
                  />
                )}

                <MineralCrystal mineral={mineral} unlocked={unlocked} isNext={isNext} />
                <StationPlaque mineral={mineral} unlocked={unlocked} isSelected={isSelected} />
              </g>
            );
          })}
        </svg>

        {/* Bottom diorama progress summary */}
        <div className="roadmap-summary">
          <div className="row" style={{ gap: 6, minWidth: 0 }}>
            <Compass size={14} color="#5eead4" />
            <span>
              {progress.totalDays} {progress.totalDays === 1 ? 'dia' : 'dias'} ·{' '}
              {progress.totalMinutes} min
            </span>
          </div>
          {progress.nextMineral ? (
            <span className="micro-copy">Próximo: {progress.nextMineral.mineralName}</span>
          ) : (
            <span className="micro-copy" style={{ color: 'var(--aqua-300)' }}>
              Coração desperto
            </span>
          )}
        </div>
      </div>

      {/* Quick station selector strip */}
      <div className="roadmap-nav">
        <button
          type="button"
          className="icon-btn icon-btn--sm"
          aria-label="Estação anterior"
          disabled={selectedIndex === 0}
          style={{ opacity: selectedIndex === 0 ? 0.38 : 1 }}
          onClick={() => stepSelected(-1)}
        >
          <ChevronLeft size={16} />
        </button>

        <div className="roadmap-step-chips" role="tablist" aria-label="Selecionar mineral">
          {ROADMAP_MINERALS.map((m, idx) => {
            const active = m.id === selected.id;
            const unlocked = progress.unlockedIds.has(m.id);
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`roadmap-chip ${active ? 'roadmap-chip--active' : ''} ${
                  unlocked ? 'roadmap-chip--unlocked' : ''
                }`}
                onClick={() => setSelectedId(m.id)}
              >
                {ROMAN[idx]}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className="icon-btn icon-btn--sm"
          aria-label="Próxima estação"
          disabled={selectedIndex === ROADMAP_MINERALS.length - 1}
          style={{ opacity: selectedIndex === ROADMAP_MINERALS.length - 1 ? 0.38 : 1 }}
          onClick={() => stepSelected(1)}
        >
          <ChevronRight size={16} />
        </button>
      </div>

      {/* Mineral Notebook Card */}
      <article className="roadmap-detail glass-card">
        <div className="row-between" style={{ alignItems: 'flex-start' }}>
          <div style={{ minWidth: 0 }}>
            <p
              className="eyebrow"
              style={{ color: isSelectedUnlocked ? selected.highlight : 'var(--text-muted)' }}
            >
              Estação {ROMAN[selected.order - 1]} · {selected.mineralName} · {selected.atmosphere}
            </p>
            <h3 className="section-title" style={{ fontSize: '1.22rem' }}>
              {selected.title}
            </h3>
          </div>
          <span
            className={`entry-badge ${isSelectedUnlocked ? 'entry-badge--aqua' : ''}`}
            style={{
              background: isSelectedUnlocked ? undefined : 'rgba(111, 149, 135, 0.14)',
              color: isSelectedUnlocked ? undefined : 'var(--text-muted)',
              flexShrink: 0,
            }}
          >
            {isSelectedUnlocked ? 'Desperto' : isSelectedNext ? 'Próximo' : 'Em repouso'}
          </span>
        </div>

        <p className="roadmap-lore">“{selected.mineralNote}”</p>

        <div className="roadmap-science">
          <div className="roadmap-science__title">{selected.scienceTitle}</div>
          <p className="muted-copy" style={{ fontSize: '0.86rem', lineHeight: 1.52 }}>
            {selected.scienceSummary}
          </p>
          <span className="roadmap-science__source">Base: {selected.scienceSource}</span>
        </div>

        {!isSelectedUnlocked && (
          <div className="roadmap-progress-bars">
            <div className="roadmap-bar-item">
              <div className="row-between">
                <span>Dias cuidados</span>
                <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {Math.min(progress.totalDays, selected.requiredDays)}/{selected.requiredDays}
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
      </article>
    </section>
  );
}
