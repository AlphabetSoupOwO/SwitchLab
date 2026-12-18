import { useIsDarkTheme } from '../../hooks/useThemeMode';

export type CraftArtworkId = 'board' | 'switch' | 'pefoam' | 'lube';

export function HomeCraftSvgArtwork({ id }: { id: CraftArtworkId }) {
  const isDark = useIsDarkTheme();
  const housingStroke = isDark ? 'rgba(255,255,255,0.24)' : 'rgba(15,23,42,0.28)';
  const stemStroke = isDark ? 'rgba(255,255,255,0.3)' : 'rgba(15,23,42,0.34)';
  const amber = isDark ? '#F59E0B' : '#B45309';
  const cyan = isDark ? '#FBBF24' : '#C2590A';
  const emerald = isDark ? '#D97706' : '#9A4108';
  const indigo = isDark ? '#94A3B8' : '#64748B';
  const plateFill = isDark ? '#1E293B' : '#B8C4D4';
  const caseFill = isDark ? '#171B22' : '#CBD5E1';
  const keycapFill = isDark ? '#272C36' : '#334155';
  const labelMuted = isDark ? '#94A3B8' : '#435267';

  if (id === 'board') {
    return (
      <svg viewBox="0 0 420 210" className="w-full h-full" aria-hidden="true">
        <rect x="28" y="136" width="364" height="36" rx="4" fill={caseFill} stroke={housingStroke} strokeWidth="1.5" />
        <rect x="42" y="128" width="336" height="10" rx="2" fill={isDark ? '#0F172A' : '#94A3B8'} opacity="0.7" />
        <rect x="34" y="108" width="20" height="10" rx="2" fill={amber} opacity="0.88" />
        <rect x="366" y="108" width="20" height="10" rx="2" fill={amber} opacity="0.88" />
        <path d="M46 113 Q210 123 374 113" fill="none" stroke={cyan} strokeWidth="5" strokeLinecap="round" />
        {[110, 210, 310].map((cx, i) => (
          <g key={cx} transform={`translate(${cx}, 0)`}>
            <path d="M-24 88 L24 88 L20 112 L-20 112 Z" fill={plateFill} stroke={housingStroke} strokeWidth="1.3" />
            <path d="M-19 68 L19 68 L24 88 L-24 88 Z" fill={i === 1 ? cyan : i === 0 ? amber : indigo} fillOpacity="0.28" stroke={housingStroke} strokeWidth="1.3" />
            <rect x="-8" y="56" width="16" height="14" rx="2" fill={i === 1 ? cyan : i === 0 ? amber : indigo} stroke={stemStroke} strokeWidth="1" />
            <path d="M-28 32 L28 32 L33 56 L-33 56 Z" fill={keycapFill} stroke={housingStroke} strokeWidth="1.4" />
            <line x1="-24" y1="34.5" x2="24" y2="34.5" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" />
          </g>
        ))}
        <path d="M168 156 Q210 144 252 156" fill="none" stroke={amber} strokeWidth="1.6" strokeDasharray="3 3" />
        <text x="210" y="192" textAnchor="middle" fill={labelMuted} fontSize="9.5" fontFamily="JetBrains Mono, monospace">
          GASKET PORON MOUNTS · FLEX PLATE · ISOLATED CAVITY
        </text>
      </svg>
    );
  }

  if (id === 'switch') {
    return (
      <svg viewBox="0 0 280 210" className="w-full h-full" aria-hidden="true">
        <path d="M84 116 L196 116 L188 164 L92 164 Z" fill={isDark ? '#1F2937' : '#CBD5E1'} fillOpacity="0.82" stroke={housingStroke} strokeWidth="1.5" />
        <rect x="136" y="164" width="8" height="14" rx="2" fill="#64748B" />
        <rect x="102" y="164" width="4" height="12" rx="1" fill={amber} />
        <rect x="174" y="164" width="4" height="12" rx="1" fill={amber} />
        <path d="M94 74 L186 74 L196 116 L84 116 Z" fill={cyan} fillOpacity="0.22" stroke={housingStroke} strokeWidth="1.5" />
        <path d="M131 158 L149 151 L131 144 L149 137 L131 130 L149 123 L140 116" fill="none" stroke={isDark ? '#CBD5E1' : '#475569'} strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M170 150 L170 112 Q161 104 156 96" fill="none" stroke={amber} strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="158" cy="100" r="6" fill={amber} fillOpacity="0.18" stroke={amber} strokeWidth="1.4" />
        <rect x="122" y="54" width="36" height="58" rx="3" fill={cyan} fillOpacity="0.92" stroke={stemStroke} strokeWidth="1.3" />
        <rect x="136" y="112" width="8" height="16" rx="2" fill={cyan} />
        <rect x="134" y="38" width="12" height="16" rx="1.5" fill={cyan} stroke={stemStroke} strokeWidth="1" />
        <rect x="129" y="43" width="22" height="5" rx="1" fill={cyan} />
        <line x1="88" y1="62" x2="120" y2="62" stroke={cyan} strokeWidth="1" strokeDasharray="2 2" />
        <text x="84" y="65" textAnchor="end" fill={labelMuted} fontSize="8.5" fontFamily="JetBrains Mono, monospace">POM STEM</text>
        <line x1="164" y1="100" x2="200" y2="96" stroke={amber} strokeWidth="1" strokeDasharray="2 2" />
        <text x="204" y="99" textAnchor="start" fill={labelMuted} fontSize="8.5" fontFamily="JetBrains Mono, monospace">COPPER LEAF</text>
        <text x="140" y="195" textAnchor="middle" fill={labelMuted} fontSize="8.5" fontFamily="JetBrains Mono, monospace">COILED SPRING · 5-PIN HOUSING</text>
      </svg>
    );
  }

  if (id === 'pefoam') {
    return (
      <svg viewBox="0 0 280 210" className="w-full h-full" aria-hidden="true">
        <rect x="38" y="144" width="204" height="18" rx="3" fill={isDark ? '#1E293B' : '#334155'} stroke={housingStroke} strokeWidth="1.4" />
        <text x="140" y="156" textAnchor="middle" fill="#E2E8F0" fontSize="8.5" fontFamily="JetBrains Mono, monospace">HOTSWAP PCB</text>
        <rect x="44" y="124" width="192" height="15" rx="2" fill={emerald} fillOpacity="0.24" stroke={emerald} strokeWidth="1.5" />
        <text x="140" y="134.5" textAnchor="middle" fill={emerald} fontSize="8" fontFamily="JetBrains Mono, monospace">0.5mm PE FOAM LAYER</text>
        <path d="M98 92 L182 92 L176 121 L104 121 Z" fill={plateFill} stroke={housingStroke} strokeWidth="1.4" />
        <path d="M106 66 L174 66 L182 92 L98 92 Z" fill={emerald} fillOpacity="0.25" stroke={housingStroke} strokeWidth="1.4" />
        <rect x="128" y="52" width="24" height="15" rx="2" fill={emerald} stroke={stemStroke} strokeWidth="1.1" />
        <path d="M84 82 Q68 64 82 44" fill="none" stroke={emerald} strokeWidth="2" strokeLinecap="round" />
        <path d="M196 82 Q212 64 198 44" fill="none" stroke={emerald} strokeWidth="2" strokeLinecap="round" />
        <path d="M72 88 Q50 62 72 34" fill="none" stroke={amber} strokeWidth="1.5" opacity="0.65" strokeLinecap="round" />
        <path d="M208 88 Q230 62 208 34" fill="none" stroke={amber} strokeWidth="1.5" opacity="0.65" strokeLinecap="round" />
        <text x="140" y="186" textAnchor="middle" fill={labelMuted} fontSize="8.5" fontFamily="JetBrains Mono, monospace">+7 dB @ 2.3 kHz MARBLY POP</text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 280 210" className="w-full h-full" aria-hidden="true">
      <rect x="40" y="42" width="24" height="104" rx="3" fill={plateFill} stroke={housingStroke} strokeWidth="1.4" />
      <rect x="64" y="46" width="7" height="96" rx="2" fill={indigo} opacity="0.88" />
      <rect x="74" y="54" width="32" height="72" rx="3" fill={isDark ? '#E2E8F0' : '#DCE3EC'} stroke="#64748B" strokeWidth="1.2" />
      <rect x="85" y="40" width="10" height="14" rx="1.5" fill={isDark ? '#E2E8F0' : '#DCE3EC'} stroke="#64748B" strokeWidth="1" />
      <path d="M126 62 L162 46" stroke={amber} strokeWidth="4.5" strokeLinecap="round" />
      <path d="M114 68 L126 62" stroke={indigo} strokeWidth="4" strokeLinecap="round" />
      <path d="M107 72 L115 67" stroke={cyan} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M128 118 Q154 90 180 118 T232 118" fill="none" stroke={cyan} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M128 142 L140 132 L152 149 L164 130 L176 149 L188 134 L200 147 L232 142" fill="none" stroke={amber} strokeWidth="1.5" strokeDasharray="3 2" opacity="0.7" />
      <text x="180" y="96" textAnchor="middle" fill={cyan} fontSize="8.5" fontFamily="JetBrains Mono, monospace">LUBED SILKY GLIDE</text>
      <text x="140" y="184" textAnchor="middle" fill={labelMuted} fontSize="8.5" fontFamily="JetBrains Mono, monospace">PTFE RAIL FILM SILENCES SCRATCH</text>
    </svg>
  );
}
