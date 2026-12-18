import { CloudRain, Headphones, Volume2, VolumeX } from 'lucide-react';
import { AMBIENT_THEMES, type AmbientThemeId } from '../audio/ambientEngine';
import { PLAYGROUND_MOD_TASTERS } from '../data/surpriseModPool';
import type { ModRackState, SwitchProfile } from '../types/switch';

interface PlaygroundAmbientBarProps {
  theme: AmbientThemeId;
  volume: number;
  activeSwitch: SwitchProfile;
  mods: ModRackState;
  onSelectTheme: (id: AmbientThemeId) => void;
  onChangeVolume: (vol: number) => void;
  onTestStudioWhisper?: () => void;
}

function estimateSwitchPeakDba(sw: SwitchProfile, mods: ModRackState): number {
  let base = sw.type === 'silent' ? 37 : sw.type === 'clicky' ? 67 : sw.type === 'tactile' ? 56 : 53;
  if (mods.bypassed) return base;
  if (mods.lube205g0 >= 70) base -= 3;
  if (mods.caseFoam >= 75) base -= 2.5;
  if (mods.caseDampenerVariant === 'sorbothane-50') base -= 3.5;
  if (mods.plateMaterial === 'brass') base += 3.5;
  if (mods.plateMaterial === 'pom' || mods.plateMaterial === 'pp') base -= 2;
  if (mods.tapeMod >= 3) base += 2;
  if (mods.stabTuning === 'rattle') base += 4;
  return Math.round(Math.max(32, Math.min(76, base)));
}

export function PlaygroundAmbientBar({
  theme, volume, activeSwitch, mods, onSelectTheme, onChangeVolume, onTestStudioWhisper,
}: PlaygroundAmbientBarProps) {
  const currentMeta = AMBIENT_THEMES.find((t) => t.id === theme) || AMBIENT_THEMES[0];
  const switchDba = estimateSwitchPeakDba(activeSwitch, mods);
  const effectiveRoomDba = theme === 'off' ? 22 : Math.round(24 + (currentMeta.noiseFloorDba - 24) * (0.45 + volume * 0.65));
  const deltaDba = switchDba - effectiveRoomDba;
  const maskingLabel =
    theme === 'off'
      ? 'Isolated Mic'
      : deltaDba <= 2
        ? 'Blends Into Room'
        : deltaDba <= 9
          ? 'Subtle Presence'
          : 'Cuts Through Room';
  const maskingTone =
    theme === 'off'
      ? 'text-muted'
      : deltaDba <= 2
        ? 'text-emerald-accent'
        : deltaDba <= 9
          ? 'text-amber-accent'
          : 'text-rose-accent';
  const whisperPreset = PLAYGROUND_MOD_TASTERS.find((p) => p.id === 'taster-whisper');

  return (
    <div className="p-3 rounded-xl bg-canvas border border-line space-y-2.5 min-w-0 max-w-full">
      <div className="flex flex-col gap-2.5 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
            {theme === 'off' ? (
              <Headphones className="w-4 h-4 text-muted shrink-0 mt-0.5 sm:mt-0" />
            ) : (
              <CloudRain className="w-4 h-4 text-amber-accent shrink-0 mt-0.5 sm:mt-0" />
            )}
            <div className="min-w-0">
              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-x-2 gap-y-0.5 text-xs">
                <span className="font-semibold text-ink">Room Ambience</span>
                <span aria-hidden="true" className="hidden sm:inline text-subtle">·</span>
                <span className="font-mono text-[11px] text-muted break-words">{currentMeta.summary}</span>
              </div>
            </div>
          </div>

          {whisperPreset && onTestStudioWhisper && (
            <button
              type="button"
              onClick={onTestStudioWhisper}
              title={whisperPreset.summary}
              className="px-2.5 py-1.5 min-h-[36px] sm:min-h-0 text-xs font-medium rounded-lg border border-line-strong bg-surface text-ink-2 hover:border-amber-mid hover:text-amber-tint transition-colors whitespace-nowrap shrink-0"
            >
              Load Studio Whisper
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 @lg/workspace:grid-cols-5 @4xl/workspace:grid-cols-9 gap-1.5 min-w-0 max-w-full">
          {AMBIENT_THEMES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTheme(item.id)}
              title={`${item.label} (~${item.noiseFloorDba} dBA)`}
              className={`px-2 py-1.5 min-h-[34px] text-xs font-medium rounded-lg border transition-colors text-center truncate ${
                theme === item.id
                  ? 'border-amber-mid bg-amber-soft text-amber-tint font-semibold'
                  : 'border-line bg-surface text-muted hover:text-ink'
              }`}
            >
              {item.shortLabel}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-line-soft text-[11px] min-w-0">
        <div className="flex items-center gap-2.5 min-w-0 w-full min-[420px]:flex-1 min-[420px]:min-w-[180px] sm:max-w-xs">
          {theme === 'off' || volume === 0 ? (
            <VolumeX className="w-3.5 h-3.5 text-subtle shrink-0" />
          ) : (
            <Volume2 className="w-3.5 h-3.5 text-amber-accent shrink-0" />
          )}
          <label htmlFor="ambient-vol" className="text-muted whitespace-nowrap">Room Level</label>
          <input
            id="ambient-vol"
            type="range"
            min={0}
            max={100}
            value={Math.round(volume * 100)}
            disabled={theme === 'off'}
            onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
            className="studio-slider w-full min-w-0 disabled:opacity-40"
          />
          <span className="font-mono tabular-nums text-ink-3 w-9 shrink-0 text-right">{Math.round(volume * 100)}%</span>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono tabular-nums">
          <span className="text-muted">
            Switch Peak ~<strong className="text-ink">{switchDba} dBA</strong>
          </span>
          <span aria-hidden="true" className="text-subtle">·</span>
          <span className="text-muted">
            Room Floor ~<strong className="text-ink">{effectiveRoomDba} dBA</strong>
          </span>
          <span aria-hidden="true" className="text-subtle">·</span>
          <span className={`font-semibold ${maskingTone}`}>{maskingLabel}</span>
        </div>
      </div>
    </div>
  );
}
