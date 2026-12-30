import { useMemo, useState } from 'react';
import { Sparkles, Compass } from 'lucide-react';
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

/** Handcrafted faceted crystal specimen glyphs per station */
function MineralCrystal({
  mineral,
  unlocked,
  isNext,
}: {
  mineral: RoadmapMineral;
  unlocked: boolean;
  isNext: boolean;
}) {
  const fillMain = unlocked ? mineral.color : '#17332b';
  const fillDark = unlocked ? '#08271e' : '#0b1c17';
  const fillLight = unlocked ? mineral.highlight : '#2c5347';
  const stroke = unlocked ? mineral.highlight : 'rgba(111, 149, 135, 0.35)';

  return (
    <g>
      {/* 2.5D carved stone plinth / pedestal */}
      <ellipse
        cx={mineral.x}
        cy={mineral.y + 15}
        rx={26}
        ry={9.5}
        fill="rgba(2, 10, 8, 0.65)"
      />
      <path
        d={`M ${mineral.x - 22} ${mineral.y + 5} L ${mineral.x + 22} ${mineral.y + 5} L ${mineral.x + 19} ${mineral.y + 13} Q ${mineral.x} ${mineral.y + 19} ${mineral.x - 19} ${mineral.y + 13} Z`}
        fill="#0d221c"
        stroke="rgba(94, 234, 212, 0.16)"
        strokeWidth="0.9"
      />
      <ellipse
        cx={mineral.x}
        cy={mineral.y + 5}
        rx={22}
        ry={7.5}
        fill={unlocked ? '#163f33' : '#102720'}
        stroke={unlocked ? mineral.color : 'rgba(167, 201, 188, 0.18)'}
        strokeWidth={unlocked ? 1.1 : 0.8}
        opacity={unlocked ? 0.95 : 0.8}
      />

      {/* Soft aura under crystal */}
      {(unlocked || isNext) && (
        <ellipse
          cx={mineral.x}
          cy={mineral.y + 2}
          rx={unlocked ? 24 : 18}
          ry={12}
          fill={unlocked ? mineral.glow : 'rgba(125, 211, 252, 0.2)'}
          className={isNext ? 'roadmap-pulse' : undefined}
        />
      )}

      {/* Multi-faceted crystal body */}
      {mineral.order === 7 ? (
        // Crown heart emerald cluster
        <g transform={`translate(${mineral.x}, ${mineral.y - 2})`}>
          <polygon
            points="0,-28 11,-16 8,6 -8,6 -11,-16"
            fill={fillMain}
            stroke={stroke}
            strokeWidth="1"
          />
          <polygon points="0,-28 0,6 -11,-16" fill={fillLight} opacity={unlocked ? 0.48 : 0.2} />
          <polygon points="0,-28 11,-16 8,6 0,6" fill={fillDark} opacity={unlocked ? 0.34 : 0.5} />
          {/* Side shards */}
          <polygon
            points="-18,-8 -10,-15 -6,6 -15,7"
            fill={fillMain}
            opacity={unlocked ? 0.85 : 0.6}
            stroke={stroke}
            strokeWidth="0.8"
          />
          <polygon
            points="18,-9 10,-15 6,6 15,7"
            fill={fillMain}
            opacity={unlocked ? 0.82 : 0.55}
            stroke={stroke}
            strokeWidth="0.8"
          />
          {unlocked && (
            <circle cx="0" cy="-11" r="2.2" fill="#ecfdf5" opacity="0.9" />
          )}
        </g>
      ) : mineral.order % 2 === 0 ? (
        // Tall prism spire with twin side crystal
        <g transform={`translate(${mineral.x}, ${mineral.y - 1})`}>
          <polygon
            points="-13,6 -10,-9 -5,-14 -3,6"
            fill={fillMain}
            opacity={unlocked ? 0.78 : 0.55}
            stroke={stroke}
            strokeWidth="0.7"
          />
          <polygon
            points="0,-23 9,-11 7,6 -7,6 -9,-11"
            fill={fillMain}
            stroke={stroke}
            strokeWidth="0.9"
          />
          <polygon points="0,-23 -1,6 -9,-11" fill={fillLight} opacity={unlocked ? 0.46 : 0.18} />
          <polygon points="0,-23 9,-11 7,6 -1,6" fill={fillDark} opacity={unlocked ? 0.32 : 0.45} />
        </g>
      ) : (
        // Octahedral / faceted rough mineral
        <g transform={`translate(${mineral.x}, ${mineral.y})`}>
          <polygon
            points="0,-21 12,-5 8,6 -8,6 -12,-5"
            fill={fillMain}
            stroke={stroke}
            strokeWidth="0.9"
          />
          <polygon points="0,-21 -12,-5 0,2" fill={fillLight} opacity={unlocked ? 0.52 : 0.22} />
          <polygon points="0,-21 12,-5 0,2" fill={fillDark} opacity={unlocked ? 0.28 : 0.48} />
          <polygon points="-12,-5 0,2 -8,6" fill={fillDark} opacity={unlocked ? 0.42 : 0.55} />
          <polygon points="12,-5 0,2 8,6" fill={fillLight} opacity={unlocked ? 0.25 : 0.14} />
        </g>
      )}
    </g>
  );
}

/** Tiny hanging brass lantern echoing a cozy magical atelier */
function HangingLantern({ x, y, chain }: { x: number; y: number; chain: number }) {
  return (
    <g opacity="0.88">
      <line
        x1={x}
        y1={y - chain}
        x2={x}
        y2={y}
        stroke="#7a6842"
        strokeWidth="0.9"
      />
      <circle cx={x} cy={y + 6} r="14" fill="url(#lanternWarmGlow)" />
      <path
        d={`M ${x - 4} ${y + 2} L ${x + 4} ${y + 2} L ${x + 3} ${y + 10} L ${x - 3} ${y + 10} Z`}
        fill="#fde68a"
        stroke="#927438"
        strokeWidth="0.9"
      />
      <path
        d={`M ${x - 5.5} ${y + 2} Q ${x} ${y - 2} ${x + 5.5} ${y + 2} Z`}
        fill="#5c4928"
      />
      <line x1={x - 3.5} y1={y + 10} x2={x + 3.5} y2={y + 10} stroke="#5c4928" strokeWidth="1.2" />
    </g>
  );
}

export default function EmeraldRoadmap({ meditations, entries }: EmeraldRoadmapProps) {
  const progress = useMemo(
    () => computeRoadmapProgress(meditations, entries.map((e) => e.date)),
    [meditations, entries]
  );

  const initialFocus = useMemo(() => {
    if (progress.nextMineral) return progress.nextMineral.id;
    return ROADMAP_MINERALS[ROADMAP_MINERALS.length - 1].id;
  }, [progress.nextMineral]);

  const [selectedId, setSelectedId] = useState<string>(initialFocus);
  const selected =
    ROADMAP_MINERALS.find((m) => m.id === selectedId) ?? ROADMAP_MINERALS[0];
  const isSelectedUnlocked = progress.unlockedIds.has(selected.id);
  const isSelectedNext = progress.nextMineral?.id === selected.id;

  const trailPath =
    'M 112 416 C 175 408, 250 382, 294 356 C 330 334, 190 318, 132 296 C 78 276, 232 256, 288 236 C 332 220, 190 198, 138 176 C 94 157, 230 140, 278 118 C 310 103, 240 82, 210 58';

  const unlockedPct =
    progress.currentIndex < 0
      ? Math.max(0.05, progress.progressToNext * 0.14)
      : Math.min(
          1,
          (progress.currentIndex + progress.progressToNext * 0.88) /
            (ROADMAP_MINERALS.length - 1)
        );

  return (
    <section className="roadmap-shell" aria-label="Trilha 2.5D da Caverna de Esmeralda">
      <div className="roadmap-frame">
        <div className="roadmap-topbar">
          <div>
            <p className="eyebrow" style={{ marginBottom: 2 }}>
              Santuário mineral
            </p>
            <h2 className="section-title" style={{ fontSize: '1.22rem' }}>
              Caverna de Esmeralda
            </h2>
          </div>
          <div className="roadmap-tally">
            <span>{progress.unlockedIds.size}/{ROADMAP_MINERALS.length}</span>
            <Sparkles size={13} color="#5eead4" />
          </div>
        </div>

        {/* 2.5D layered SVG cavern */}
        <svg
          className="roadmap-svg"
          viewBox="0 0 420 470"
          role="img"
          aria-label="Mapa 2.5D em caverna esmeralda com 7 minerais da jornada de meditação"
        >
          <defs>
            <linearGradient id="cavernBg" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#07211c" />
              <stop offset="45%" stopColor="#051612" />
              <stop offset="100%" stopColor="#030d0a" />
            </linearGradient>

            <radialGradient id="topHeartGlow" cx="50%" cy="14%" r="45%">
              <stop offset="0%" stopColor="rgba(94, 234, 212, 0.28)" />
              <stop offset="55%" stopColor="rgba(16, 185, 129, 0.08)" />
              <stop offset="100%" stopColor="transparent" />
            </radialGradient>

            <radialGradient id="lanternWarmGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(253, 230, 138, 0.42)" />
              <stop offset="60%" stopColor="rgba(245, 158, 11, 0.1)" />
              <stop offset="100%" stopColor="transparent" />
            </radialGradient>

            <linearGradient id="poolGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgba(20, 184, 166, 0.24)" />
              <stop offset="100%" stopColor="rgba(5, 17, 14, 0.05)" />
            </linearGradient>

            <linearGradient id="veinGlow" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#34d399" />
              <stop offset="55%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#a7f3d0" />
            </linearGradient>
          </defs>

          {/* Back cavern atmosphere */}
          <rect x="0" y="0" width="420" height="470" fill="url(#cavernBg)" />
          <rect x="0" y="0" width="420" height="320" fill="url(#topHeartGlow)" />

          {/* Distant vaulted cavern arches (parallax depth layer 1) */}
          <path
            d="M 0 0 L 420 0 L 420 260 Q 345 190 360 110 Q 315 24 210 18 Q 105 24 60 110 Q 75 190 0 260 Z"
            fill="#030e0b"
            opacity="0.72"
          />
          <path
            d="M 0 0 L 128 0 L 106 38 L 92 18 L 70 68 L 52 34 L 26 96 L 0 110 Z"
            fill="#081c17"
            opacity="0.9"
          />
          <path
            d="M 420 0 L 292 0 L 316 42 L 330 22 L 352 74 L 372 38 L 398 104 L 420 120 Z"
            fill="#081c17"
            opacity="0.9"
          />

          {/* Layered mossy rock terraces (2.5D depth) */}
          <path
            d="M 0 432 Q 110 400 225 416 Q 340 432 420 398 L 420 470 L 0 470 Z"
            fill="#071b16"
          />
          <path
            d="M 0 360 Q 130 326 260 356 Q 355 376 420 342 L 420 415 Q 290 426 165 408 Q 70 394 0 418 Z"
            fill="#0a241d"
            opacity="0.82"
          />
          <path
            d="M 0 268 Q 95 232 215 256 Q 335 280 420 232 L 420 330 Q 295 352 175 322 Q 70 296 0 332 Z"
            fill="#081f19"
            opacity="0.65"
          />
          <path
            d="M 0 185 Q 115 152 210 176 Q 305 200 420 148 L 420 225 Q 300 250 180 228 Q 85 210 0 245 Z"
            fill="#071c16"
            opacity="0.58"
          />

          {/* Quiet subterranean water pool at base */}
          <ellipse cx="210" cy="452" rx="196" ry="26" fill="url(#poolGrad)" />
          <path
            d="M 88 450 Q 145 446 205 450 T 328 450"
            fill="none"
            stroke="rgba(125, 211, 252, 0.22)"
            strokeWidth="1"
          />

          {/* Decorative wall crystal clusters (mystical cavern framing) */}
          <g opacity="0.68">
            <polygon points="18,340 28,312 36,338" fill="#0f7657" />
            <polygon points="28,344 38,322 45,342" fill="#14b8a6" opacity="0.8" />
            <polygon points="384,312 396,282 406,312" fill="#0f7657" />
            <polygon points="374,318 386,296 394,318" fill="#38bdf8" opacity="0.55" />
            <polygon points="22,208 32,184 40,208" fill="#0e7490" opacity="0.7" />
            <polygon points="382,190 392,164 401,190" fill="#10b981" opacity="0.65" />
          </g>

          {/* Hanging warm atelier lanterns */}
          <HangingLantern x={62} y={136} chain={88} />
          <HangingLantern x={360} y={128} chain={78} />
          <HangingLantern x={48} y={292} chain={54} />

          {/* Floating mineral dust motes */}
          <g className="roadmap-motes" aria-hidden="true">
            <circle cx="164" cy="112" r="1.4" fill="#a7f3d0" opacity="0.75" />
            <circle cx="256" cy="156" r="1.1" fill="#fde68a" opacity="0.65" />
            <circle cx="118" cy="236" r="1.3" fill="#7dd3fc" opacity="0.65" />
            <circle cx="318" cy="288" r="1.2" fill="#5eead4" opacity="0.7" />
            <circle cx="212" cy="340" r="1.4" fill="#fde68a" opacity="0.55" />
            <circle cx="172" cy="396" r="1.1" fill="#6ee7b7" opacity="0.7" />
            <circle cx="248" cy="84" r="1.5" fill="#7dd3fc" opacity="0.8" />
          </g>

          {/* Carved shadow footpath */}
          <path
            d={trailPath}
            fill="none"
            stroke="rgba(4, 15, 12, 0.9)"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d={trailPath}
            fill="none"
            stroke="rgba(111, 149, 135, 0.28)"
            strokeWidth="2.5"
            strokeDasharray="4 7"
            strokeLinecap="round"
          />

          {/* Glowing mineral vein along unlocked progress */}
          <path
            d={trailPath}
            fill="none"
            stroke="url(#veinGlow)"
            strokeWidth="3.2"
            strokeLinecap="round"
            pathLength="1"
            strokeDasharray={`${unlockedPct} 1`}
            style={{ filter: 'drop-shadow(0 0 6px rgba(94, 234, 212, 0.65))' }}
          />

          {/* 7 Interactive Mineral Stations */}
          {ROADMAP_MINERALS.map((mineral) => {
            const unlocked = progress.unlockedIds.has(mineral.id);
            const isNext = progress.nextMineral?.id === mineral.id;
            const isSelected = selected.id === mineral.id;
            const labelX = mineral.side === 'right' ? mineral.x + 34 : mineral.x - 34;
            const textAnchor = mineral.side === 'right' ? 'start' : 'end';

            return (
              <g
                key={mineral.id}
                role="button"
                tabIndex={0}
                aria-label={`${mineral.mineralName}: ${mineral.title} (${
                  unlocked ? 'desperto' : 'em formação'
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
                    cy={mineral.y + 5}
                    rx={31}
                    ry={13}
                    fill="none"
                    stroke="rgba(236, 253, 245, 0.62)"
                    strokeWidth="1.2"
                    strokeDasharray="3 3"
                  />
                )}

                <MineralCrystal mineral={mineral} unlocked={unlocked} isNext={isNext} />

                {/* Minimal editorial station label */}
                <g transform={`translate(${labelX}, ${mineral.y - 2})`}>
                  <text
                    textAnchor={textAnchor}
                    fill={unlocked ? '#ecfdf5' : '#89aca0'}
                    fontSize="11.5"
                    fontWeight={isSelected ? '700' : '600'}
                    style={{ fontFamily: 'var(--font-serif)' }}
                  >
                    {ROMAN[mineral.order - 1]} · {mineral.mineralName}
                  </text>
                  <text
                    y="12"
                    textAnchor={textAnchor}
                    fill={unlocked ? '#5eead4' : '#64857a'}
                    fontSize="8.8"
                  >
                    {mineral.requiredDays}d · {mineral.requiredMinutes} min
                  </text>
                </g>
              </g>
            );
          })}
        </svg>

        {/* Quiet bottom progress line */}
        <div className="roadmap-summary">
          <div className="row" style={{ gap: 6 }}>
            <Compass size={14} color="#5eead4" />
            <span>
              {progress.totalDays} {progress.totalDays === 1 ? 'dia cuidado' : 'dias cuidados'} ·{' '}
              {progress.totalMinutes} min meditados
            </span>
          </div>
          {progress.nextMineral && (
            <span className="micro-copy">
              Próximo: {progress.nextMineral.mineralName}
            </span>
          )}
        </div>
      </div>

      {/* Selected Mineral & Science Detail Card */}
      <article className="roadmap-detail glass-card">
        <div className="row-between" style={{ alignItems: 'flex-start' }}>
          <div>
            <p
              className="eyebrow"
              style={{ color: isSelectedUnlocked ? selected.highlight : 'var(--text-muted)' }}
            >
              Estação {ROMAN[selected.order - 1]} · {selected.mineralName}
            </p>
            <h3 className="section-title" style={{ fontSize: '1.25rem' }}>
              {selected.title}
            </h3>
          </div>
          <span
            className={`entry-badge ${isSelectedUnlocked ? 'entry-badge--aqua' : ''}`}
            style={{
              background: isSelectedUnlocked ? undefined : 'rgba(111, 149, 135, 0.14)',
              color: isSelectedUnlocked ? undefined : 'var(--text-muted)',
              flex: '0 0 auto',
            }}
          >
            {isSelectedUnlocked ? 'Desperto' : isSelectedNext ? 'A seguir' : 'Em repouso'}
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
          <div className="roadmap-req">
            <span>
              Meta acumulada: {Math.min(progress.totalDays, selected.requiredDays)}/
              {selected.requiredDays} dias
            </span>
            <span>
              {Math.min(progress.totalMinutes, selected.requiredMinutes)}/
              {selected.requiredMinutes} min
            </span>
          </div>
        )}
      </article>
    </section>
  );
}
