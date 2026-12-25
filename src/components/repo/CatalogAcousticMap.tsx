import { useMemo, useState } from 'react';
import { useIsDarkTheme } from '../../hooks/useThemeMode';
import type { SwitchProfile, SwitchType } from '../../types/switch';
import { getQuarantineInfo, isQuarantinedSwitch } from '../../utils/switchQuarantine';
import { getSwitchQuickSummary } from '../../utils/switchSummary';
import { QuarantineBadge } from '../QuarantineBadge';

const DARK_TYPE_COLORS: Record<SwitchType, string> = {
  linear: '#F59E0B',
  tactile: '#06B6D4',
  clicky: '#10B981',
  silent: '#94A3B8',
};

const LIGHT_TYPE_COLORS: Record<SwitchType, string> = {
  linear: '#B45309',
  tactile: '#0E7490',
  clicky: '#047857',
  silent: '#54657A',
};

function hashJitter(id: string): [number, number] {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return [((h % 11) - 5) * 1.1, (((h >> 4) % 11) - 5) * 1.1];
}

export function CatalogAcousticMap({
  switches,
  activeSwitchId,
  onSelectSwitch,
}: {
  switches: SwitchProfile[];
  activeSwitchId: string;
  onSelectSwitch: (sw: SwitchProfile) => void;
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const isDark = useIsDarkTheme();
  const palette = isDark ? DARK_TYPE_COLORS : LIGHT_TYPE_COLORS;

  const points = useMemo(() => {
    const w = 720;
    const h = 320;
    const padL = 56;
    const padR = 26;
    const padT = 22;
    const padB = 38;
    return switches.map((sw) => {
      const [jx, jy] = hashJitter(sw.id);
      const force = Math.max(35, Math.min(90, sw.bottomOutForce));
      const hz = Math.max(110, Math.min(480, sw.acousticSignature.fundamentalHz));
      const x = padL + ((force - 35) / 55) * (w - padL - padR) + jx;
      const y = h - padB - ((hz - 110) / 370) * (h - padT - padB) + jy;
      return { sw, x, y, color: palette[sw.type], quarantined: isQuarantinedSwitch(sw) };
    });
  }, [switches, palette]);

  const inspected = points.find((p) => p.sw.id === (hoveredId || activeSwitchId))?.sw || switches[0];
  const summary = inspected ? getSwitchQuickSummary(inspected) : null;

  return (
    <div className="bg-surface border border-line rounded-lg p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div>
          <h3 className="font-semibold text-ink">2D Acoustic &amp; Weight Map</h3>
          <p className="text-muted">Click any switch node to audition. Bottom = deeper bass pitch; right = heavier spring.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono">
          {(['linear', 'tactile', 'clicky', 'silent'] as SwitchType[]).map((t) => (
            <span key={t} className="flex items-center gap-1.5 capitalize text-ink-3">
              <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: palette[t] }} />
              {t}
            </span>
          ))}
        </div>
      </div>

      <div className="bg-canvas border border-line rounded-md p-2 overflow-x-auto studio-scroll">
        <div className="sm:hidden text-[10px] font-mono text-subtle pb-1 px-1">Swipe chart horizontally to inspect all force weights</div>
        <svg viewBox="0 0 720 320" className="w-full min-w-[480px] h-auto block">
          {[150, 250, 350, 450].map((hz) => {
            const y = 320 - 38 - ((hz - 110) / 370) * (320 - 22 - 38);
            return (
              <g key={hz}>
                <line x1="56" y1={y} x2="694" y2={y} stroke="var(--studio-border-soft)" />
                <text x="10" y={y + 3} fill="var(--studio-subtle)" fontSize="9" fontFamily="JetBrains Mono, monospace">{hz}Hz</text>
              </g>
            );
          })}
          {[40, 50, 60, 70, 80].map((gf) => {
            const x = 56 + ((gf - 35) / 55) * (720 - 56 - 26);
            return (
              <g key={gf}>
                <line x1={x} y1="22" x2={x} y2="282" stroke="var(--studio-border-soft)" />
                <text x={x - 10} y="302" fill="var(--studio-subtle)" fontSize="9" fontFamily="JetBrains Mono, monospace">{gf}gf</text>
              </g>
            );
          })}
          <text x="64" y="34" fill="var(--studio-subtle)" fontSize="9" fontFamily="JetBrains Mono, monospace">BRIGHT / CLACK</text>
          <text x="64" y="274" fill="var(--studio-subtle)" fontSize="9" fontFamily="JetBrains Mono, monospace">DEEP / THOCK</text>

          {points.map(({ sw, x, y, color, quarantined }) => {
            const active = sw.id === activeSwitchId;
            const hovered = sw.id === hoveredId;
            return (
              <g key={sw.id} onMouseEnter={() => setHoveredId(sw.id)} onMouseLeave={() => setHoveredId(null)} onClick={() => onSelectSwitch(sw)} className="cursor-pointer">
                <circle cx={x} cy={y} r={16} fill="transparent" />
                {active && <circle cx={x} cy={y} r={10} fill="none" stroke={isDark ? '#F1F3F5' : '#111827'} strokeWidth="1.5" strokeOpacity="0.85" />}
                <circle
                  cx={x}
                  cy={y}
                  r={active || hovered ? 6.5 : 4.5}
                  fill={quarantined ? 'transparent' : color}
                  fillOpacity={active || hovered ? 1 : 0.85}
                  stroke={quarantined ? color : isDark ? '#0B0D10' : '#E2E7EE'}
                  strokeWidth={quarantined ? '1.5' : '1'}
                  strokeDasharray={quarantined ? '2 1.5' : undefined}
                />
              </g>
            );
          })}
        </svg>
      </div>

      {inspected && summary && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded bg-canvas border border-line text-xs">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="font-semibold text-ink">{inspected.name}</span>
            {(() => {
              const info = getQuarantineInfo(inspected);
              return info ? <QuarantineBadge iconOnly reason={info.reason} detail={info.detail} score={info.anomalyScore} /> : null;
            })()}
            <span className="text-muted capitalize">{inspected.type} · {inspected.soundProfile}</span>
            <span className="font-mono tabular-nums text-amber-accent">{inspected.bottomOutForce}gf</span>
            <span className="font-mono tabular-nums text-cyan-accent">{inspected.acousticSignature.fundamentalHz}Hz</span>
          </div>
          <span className="text-muted">{summary.effortAnalogy.split('—')[0].trim()} · {summary.loudnessLabel.split('—')[0].trim()}</span>
        </div>
      )}
    </div>
  );
}
