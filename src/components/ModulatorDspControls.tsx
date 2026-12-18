import { HelpCircle } from 'lucide-react';
import type { KeycapProfile, ModRackState, PlateMaterial } from '../types/switch';
import type { VisualDemoTopic } from './FeatureVisualDemos';

const PLATES: Array<{ id: PlateMaterial; label: string }> = [
  { id: 'polycarbonate', label: 'PC' },
  { id: 'pom', label: 'POM' },
  { id: 'pp', label: 'PP' },
  { id: 'fr4', label: 'FR4' },
  { id: 'aluminum', label: 'Alu' },
  { id: 'carbon-fiber', label: 'CF' },
  { id: 'brass', label: 'Brass' },
];

const KEYCAPS: Array<{ id: KeycapProfile; label: string }> = [
  { id: 'pbt-cherry', label: 'PBT Cherry' },
  { id: 'abs-cherry', label: 'ABS Cherry' },
  { id: 'abs-sa', label: 'ABS SA' },
  { id: 'pom-oem', label: 'POM OEM' },
  { id: 'pbt-mt3', label: 'PBT MT3' },
];

export function ModulatorDspControls({
  mods,
  onChange,
  onOpenVisualGuide,
}: {
  mods: ModRackState;
  onChange: (next: ModRackState) => void;
  onOpenVisualGuide?: (topic: VisualDemoTopic) => void;
}) {
  const sliders: Array<{ key: 'peFoam' | 'lube205g0' | 'caseFoam'; label: string; topic: VisualDemoTopic }> = [
    { key: 'peFoam', label: 'PE Foam Sheet (2.3 kHz Pop)', topic: 'pe-foam' },
    { key: 'lube205g0', label: 'Krytox 205g0 Lube', topic: 'lube' },
    { key: 'caseFoam', label: 'Case Foam (Ping Absorption)', topic: 'tape-case' },
  ];

  return (
    <div className={`space-y-3.5 min-w-0 ${mods.bypassed ? 'opacity-45 pointer-events-none' : ''}`}>
      {sliders.map((s) => (
        <div key={s.key} className="min-w-0">
          <div className="flex items-center justify-between gap-2 text-xs mb-1 min-w-0">
            <span className="text-ink-3 flex items-center gap-1.5 min-w-0 flex-1">
              <span className="break-words leading-snug">{s.label}</span>
              {onOpenVisualGuide && (
                <button type="button" onClick={() => onOpenVisualGuide(s.topic)} aria-label={`Visual demo for ${s.label}`} className="p-1 -m-1 text-subtle hover:text-amber-accent transition-colors shrink-0">
                  <HelpCircle className="w-3.5 h-3.5" />
                </button>
              )}
            </span>
            <span className="font-mono tabular-nums text-amber-accent font-medium shrink-0">{mods[s.key]}%</span>
          </div>
          <div className="py-1.5 sm:py-0.5">
            <input type="range" min={0} max={100} value={mods[s.key]} onChange={(e) => onChange({ ...mods, [s.key]: Number(e.target.value) })} className="studio-slider w-full" />
          </div>
        </div>
      ))}

      <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
        <span className="text-xs text-ink-3 flex items-center gap-1.5 min-w-0">
          <span className="break-words">Tempest Tape Mod</span>
          {onOpenVisualGuide && (
            <button type="button" onClick={() => onOpenVisualGuide('tape-case')} aria-label="Visual demo for Tempest Tape Mod" className="p-1 -m-1 text-subtle hover:text-amber-accent transition-colors shrink-0">
              <HelpCircle className="w-3.5 h-3.5" />
            </button>
          )}
        </span>
        <div className="flex items-center gap-1 p-0.5 rounded-lg bg-canvas border border-line shrink-0">
          {[0, 1, 2, 3].map((layers) => (
            <button
              key={layers}
              type="button"
              onClick={() => onChange({ ...mods, tapeMod: layers })}
              className={`px-2 py-2 sm:py-1 text-xs font-mono rounded-md transition-colors whitespace-nowrap ${mods.tapeMod === layers ? 'bg-cta text-cta-ink font-semibold' : 'text-muted hover:text-ink'}`}
            >
              {layers === 0 ? 'Off' : `${layers}L`}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
        <span className="text-xs text-ink-3 flex items-center gap-1.5 min-w-0">
          <span className="break-words">Switch Films (Deskeys)</span>
          {onOpenVisualGuide && (
            <button type="button" onClick={() => onOpenVisualGuide('switch-film')} aria-label="Visual demo for Switch Films" className="p-1 -m-1 text-subtle hover:text-amber-accent transition-colors shrink-0">
              <HelpCircle className="w-3.5 h-3.5" />
            </button>
          )}
        </span>
        <button
          type="button"
          onClick={() => onChange({ ...mods, switchFilm: !mods.switchFilm })}
          className={`px-2.5 py-2 sm:py-1 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${mods.switchFilm ? 'border-amber-mid bg-amber-soft text-amber-tint font-semibold' : 'border-line bg-canvas text-muted hover:text-ink'}`}
        >
          {mods.switchFilm ? 'Filmed (Tight)' : 'Unfilmed'}
        </button>
      </div>

      <div className="space-y-1.5 min-w-0">
        <span className="text-xs text-ink-3 flex items-center gap-1.5 min-w-0">
          <span>Plate Material</span>
          {onOpenVisualGuide && (
            <button type="button" onClick={() => onOpenVisualGuide('plate-material')} aria-label="Visual demo for Plate Material" className="p-1 -m-1 text-subtle hover:text-amber-accent transition-colors shrink-0">
              <HelpCircle className="w-3.5 h-3.5" />
            </button>
          )}
        </span>
        <div className="grid grid-cols-4 gap-1 p-0.5 rounded-lg bg-canvas border border-line min-w-0">
          {PLATES.map((plate) => (
            <button
              key={plate.id}
              type="button"
              onClick={() => onChange({ ...mods, plateMaterial: plate.id })}
              className={`min-w-0 px-1 py-2 sm:py-1.5 text-[11px] rounded-md transition-colors truncate ${mods.plateMaterial === plate.id ? 'bg-amber-soft text-amber-tint font-semibold border border-amber-mid' : 'text-muted hover:text-ink'}`}
            >
              {plate.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5 min-w-0">
        <span className="text-xs text-ink-3 block">Keycap Profile</span>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-1 p-1 rounded-lg bg-canvas border border-line min-w-0">
          {KEYCAPS.map((cap, idx) => (
            <button
              key={cap.id}
              type="button"
              onClick={() => onChange({ ...mods, keycapProfile: cap.id })}
              className={`min-w-0 py-2 sm:py-1.5 px-1.5 text-[11px] rounded-md transition-colors truncate ${
                idx === KEYCAPS.length - 1 ? 'col-span-2 sm:col-span-1 lg:col-span-2' : ''
              } ${mods.keycapProfile === cap.id ? 'bg-amber-soft text-amber-tint font-semibold border border-amber-mid' : 'text-muted hover:text-ink'}`}
            >
              {cap.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
