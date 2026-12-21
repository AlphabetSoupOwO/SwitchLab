import { useState } from 'react';
import { playDemoWithMods } from './demoAudio';
import { buildForceCurvePath, evalForceCurvePoint } from './demoPhysics';
import { DemoSegmentButton, DemoSegmentGroup, DemoShell } from './DemoShell';
import { DemoSvgDefs } from './DemoStagePrimitives';
import { useDemoPalette } from './demoTheme';
import { useDemoAutoPlay } from './useDemoAutoPlay';

type DemoCurveMode = 'linear' | 'tactile' | 'clicky';
const TYPES: DemoCurveMode[] = ['linear', 'tactile', 'clicky'];

const TYPE_META: Record<
  DemoCurveMode,
  { sampleId: string; desc: string; note: string; peakLabel: string; peakT: number }
> = {
  linear: {
    sampleId: 'gateron-oil-king',
    desc: 'Smooth, straight upward ramp from rest to bottom-out—consistent resistance with no tactile bump or click.',
    note: 'Smooth ramp · Zero bump · Quietest travel',
    peakLabel: 'No Bump · Linear Slope',
    peakT: 0.5,
  },
  tactile: {
    sampleId: 'gazzew-boba-u4t',
    desc: 'Force rises sharply around 1.2–1.8mm into a rounded bump before dropping cleanly past the trigger point.',
    note: 'Rounded D-bump · Distinct feedback at ~1.2mm',
    peakLabel: 'Tactile Peak',
    peakT: 0.30,
  },
  clicky: {
    sampleId: 'kailh-box-jade',
    desc: 'A sharp ridge builds pressure against the click bar, then snaps abruptly downward for crisp audible feedback.',
    note: 'Sharp snap-drop · Click-bar acoustic spike',
    peakLabel: 'Click-Bar Snap',
    peakT: 0.31,
  },
};

const GX0 = 56;
const GX1 = 594;
const GY_BOTTOM = 178;
const GY_TOP = 26;

export function ForceCurveDemo() {
  const [manualMode, setManualMode] = useState<DemoCurveMode>('tactile');
  const [pinnedStage, setPinnedStage] = useState<'auto' | 'rest' | 'bump' | 'bottom'>('auto');
  const { autoState, autoIndex, kinematics, stopAuto, toggleAuto } = useDemoAutoPlay(3, 1450, 1450);
  const mode = autoState ? TYPES[autoIndex] : manualMode;
  const p = useDemoPalette();

  const t = pinnedStage === 'rest' ? 0 : pinnedStage === 'bump' ? 0.30 : pinnedStage === 'bottom' ? 1 : kinematics.depth;
  const pt = evalForceCurvePoint(mode, t, GX0, GX1, GY_BOTTOM, GY_TOP);
  const curvePath = buildForceCurvePath(mode, 72, GX0, GX1, GY_BOTTOM, GY_TOP);
  const areaPath = `${curvePath} L${GX1} ${GY_BOTTOM} L${GX0} ${GY_BOTTOM} Z`;
  const ghostLinear = buildForceCurvePath('linear', 24, GX0, GX1, GY_BOTTOM, GY_TOP);
  const meta = TYPE_META[mode];
  const peakPt = evalForceCurvePoint(mode, meta.peakT, GX0, GX1, GY_BOTTOM, GY_TOP);
  const meterHeightPct = Math.max(0, Math.min(1, (pt.gf - 20) / 62));

  return (
    <DemoShell
      title="How Force Curves Work"
      subtitle="Live resistance (gf) charted across full stem travel (0–4mm)"
      autoState={autoState}
      autoLabel={autoState ? 'Auto Tour' : 'Play Tour'}
      onToggleAuto={() => {
        setPinnedStage('auto');
        toggleAuto();
      }}
      stageTagLeft={`${mode.toUpperCase()} CURVE · ${pt.gf} gf @ ${pt.travelMm.toFixed(1)} mm`}
      stageTagRight="ACTUATION ~2.0mm"
      controls={
        <DemoSegmentGroup>
          {TYPES.map((type) => (
            <DemoSegmentButton
              key={type}
              active={mode === type}
              onClick={() => {
                stopAuto();
                setManualMode(type);
                setPinnedStage('auto');
                playDemoWithMods({}, TYPE_META[type].sampleId);
              }}
            >
              <span className="capitalize">{type}</span>
            </DemoSegmentButton>
          ))}
        </DemoSegmentGroup>
      }
      stageChildren={
        <div className="w-full h-full flex flex-col gap-2 min-w-0">
          <svg viewBox="0 0 760 220" className="w-full h-full flex-1" aria-label="Wide interactive force curve graph with synced stem cutaway">
            <DemoSvgDefs idPrefix="fcurve" p={p} />

            {/* Minor vertical 0.5mm travel grid */}
            {[0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4].map((mm) => {
              const x = GX0 + (mm / 4) * (GX1 - GX0);
              const major = Number.isInteger(mm);
              return (
                <g key={mm}>
                  <line
                    x1={x}
                    y1={GY_TOP}
                    x2={x}
                    y2={GY_BOTTOM}
                    stroke={p.housingEdge}
                    strokeWidth={major ? '0.9' : '0.6'}
                    strokeOpacity={major ? 0.55 : 0.25}
                    strokeDasharray={major ? '2 5' : undefined}
                  />
                  {major && (
                    <text x={x} y={GY_BOTTOM + 16} textAnchor="middle" fill={p.textSubtle} fontSize="9.5" fontFamily="JetBrains Mono, monospace">
                      {mm}.0mm
                    </text>
                  )}
                </g>
              );
            })}

            {/* Horizontal gf grid lines */}
            {[20, 30, 40, 50, 60, 70, 80].map((gf) => {
              const y = GY_BOTTOM - ((gf - 20) / 62) * (GY_BOTTOM - GY_TOP);
              const major = gf % 20 === 0;
              return (
                <g key={gf}>
                  <line
                    x1={GX0}
                    y1={y}
                    x2={GX1}
                    y2={y}
                    stroke={p.housingEdge}
                    strokeWidth={major ? '1' : '0.6'}
                    strokeOpacity={major ? 0.72 : 0.28}
                    strokeDasharray={gf === 20 ? undefined : '2 5'}
                  />
                  {major && (
                    <text x={GX0 - 10} y={y + 3.5} textAnchor="end" fill={p.textSubtle} fontSize="9.5" fontFamily="JetBrains Mono, monospace">
                      {gf}gf
                    </text>
                  )}
                </g>
              );
            })}

            {/* Axes */}
            <line x1={GX0} y1={GY_TOP - 2} x2={GX0} y2={GY_BOTTOM} stroke={p.neutralMid} strokeWidth="1.4" />
            <line x1={GX0} y1={GY_BOTTOM} x2={GX1} y2={GY_BOTTOM} stroke={p.neutralMid} strokeWidth="1.4" />

            {/* Vertical 2.0mm actuation marker */}
            <line
              x1={GX0 + (GX1 - GX0) * 0.5}
              y1={GY_TOP}
              x2={GX0 + (GX1 - GX0) * 0.5}
              y2={GY_BOTTOM}
              stroke={p.accent}
              strokeWidth="1.3"
              strokeDasharray="4 4"
              opacity="0.58"
            />
            <text x={GX0 + (GX1 - GX0) * 0.5} y={GY_TOP - 8} textAnchor="middle" fill={p.accent} fontSize="8.8" fontFamily="JetBrains Mono, monospace">
              2.0mm TRIGGER
            </text>

            {/* Ghost linear reference curve for tactile & clicky */}
            {mode !== 'linear' && (
              <path d={ghostLinear} fill="none" stroke={p.neutralMid} strokeWidth="1.3" strokeDasharray="4 4" opacity="0.45" />
            )}

            {/* Shaded gradient area + active force curve */}
            <path d={areaPath} fill="url(#fcurve-accent-fade)" />
            <path d={curvePath} fill="none" stroke={p.accent} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />

            {/* Peak callout dot & label anchored cleanly left of the 2.0mm trigger line */}
            {mode !== 'linear' && (
              <g>
                <circle cx={peakPt.x} cy={peakPt.y} r="3.4" fill={p.accentBright} />
                <line x1={peakPt.x - 4} y1={peakPt.y - 4} x2={peakPt.x - 14} y2={Math.max(GY_TOP + 10, peakPt.y - 12)} stroke={p.accent} strokeWidth="1" opacity="0.7" />
                <text x={peakPt.x - 18} y={Math.max(GY_TOP + 12, peakPt.y - 9)} textAnchor="end" fill={p.accent} fontSize="8.8" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                  {meta.peakLabel} · {peakPt.gf}gf
                </text>
              </g>
            )}

            {/* Live crosshair dropping from moving tracer */}
            <line x1={pt.x} y1={pt.y} x2={pt.x} y2={GY_BOTTOM} stroke={p.accent} strokeWidth="1.1" strokeDasharray="3 3" opacity="0.6" />
            <line x1={GX0} y1={pt.y} x2={pt.x} y2={pt.y} stroke={p.accent} strokeWidth="1.1" strokeDasharray="3 3" opacity="0.6" />
            <circle cx={pt.x} cy={pt.y} r="12" fill={p.accent} opacity="0.22" />
            <circle cx={pt.x} cy={pt.y} r="5.8" fill={p.accent} stroke={p.accentInk} strokeWidth="1.4" />

            <text x="16" y={(GY_TOP + GY_BOTTOM) / 2} transform={`rotate(-90 16 ${(GY_TOP + GY_BOTTOM) / 2})`} textAnchor="middle" fill={p.textSubtle} fontSize="8.8" fontFamily="JetBrains Mono, monospace">
              FORCE (gf)
            </text>
            <text x={(GX0 + GX1) / 2} y="209" textAnchor="middle" fill={p.textSubtle} fontSize="8.5" fontFamily="JetBrains Mono, monospace">
              STEM TRAVEL DISTANCE (mm)
            </text>

            {/* Right docked synced switch chamber + live gf gauge */}
            <g transform="translate(618, 22)">
              <rect x="0" y="0" width="128" height="162" rx="10" fill={p.isDark ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.04)'} stroke={p.housingEdge} strokeWidth="1.2" />
              <text x="64" y="18" textAnchor="middle" fill={p.textMuted} fontSize="8.4" fontFamily="JetBrains Mono, monospace">LIVE STEM</text>

              {/* Housing */}
              <path d="M18 92 L90 92 L84 128 L24 128 Z" fill="url(#fcurve-housing-bot)" stroke={p.housingEdge} strokeWidth="1.3" />
              <path d="M24 62 L84 62 L90 92 L18 92 Z" fill="url(#fcurve-housing-top)" stroke={p.housingEdge} strokeWidth="1.3" />
              <path
                d={`M68 122 L68 90 L${mode !== 'linear' && t > 0.22 && t < 0.42 ? 58 : 63} 78`}
                fill="none"
                stroke={p.accent}
                strokeWidth="2"
                strokeLinecap="round"
              />

              {/* Moving stem + keycap */}
              <g transform={`translate(0, ${t * 26})`}>
                <rect x="42" y="50" width="24" height="30" rx="2.5" fill="url(#fcurve-stem)" stroke={p.stemEdge} strokeWidth="1.1" />
                <path d="M22 30 L86 30 L92 52 L16 52 Z" fill="url(#fcurve-keycap)" stroke={t > 0.24 && t < 0.44 && mode !== 'linear' ? p.accent : p.housingEdge} strokeWidth="1.4" />
              </g>

              {/* Vertical live force bar meter */}
              <rect x="104" y="34" width="10" height="94" rx="4" fill={p.isDark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.09)'} />
              <rect
                x="104"
                y={34 + 94 * (1 - meterHeightPct)}
                width="10"
                height={94 * meterHeightPct}
                rx="4"
                fill={p.accent}
              />

              <text x="64" y="148" textAnchor="middle" fill={p.accent} fontSize="11.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                {pt.gf} gf · {pt.travelMm.toFixed(1)}mm
              </text>
            </g>
          </svg>

          <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1 pb-0.5">
            {([
              { id: 'auto', label: 'Live Stroke' },
              { id: 'rest', label: '1. Top (0mm)' },
              { id: 'bump', label: '2. Trigger' },
              { id: 'bottom', label: '3. Bottom-Out' },
            ] as const).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setPinnedStage(s.id)}
                className={`px-2.5 py-0.5 text-[11px] rounded-md border whitespace-nowrap transition-colors duration-100 ${
                  pinnedStage === s.id
                    ? 'border-amber-mid bg-amber-soft text-amber-tint font-semibold'
                    : 'border-line bg-surface/60 text-muted hover:text-ink'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      }
      stageClassName="h-[258px] sm:h-[290px]"
      description={meta.desc}
      metricBadge={meta.note}
      audioLabel={`Hear ${mode[0].toUpperCase()}${mode.slice(1)}`}
      onPlayAudio={() => playDemoWithMods({}, meta.sampleId)}
    />
  );
}
