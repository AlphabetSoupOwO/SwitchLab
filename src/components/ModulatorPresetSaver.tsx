import { useState } from 'react';
import { Save, Trash2 } from 'lucide-react';
import type { ModRackState, SavedModPreset } from '../types/switch';

export function ModulatorPresetSaver({
  savedPresets,
  onSavePreset,
  onDeletePreset,
  onLoadPreset,
}: {
  savedPresets: SavedModPreset[];
  onSavePreset: (name: string) => void;
  onDeletePreset: (id: string) => void;
  onLoadPreset: (mods: ModRackState) => void;
}) {
  const [presetName, setPresetName] = useState('');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = presetName.trim();
    if (!trimmed) return;
    onSavePreset(trimmed);
    setPresetName('');
  };

  return (
    <div className="pt-3 border-t border-line space-y-2">
      <form onSubmit={handleSave} className="flex gap-1.5">
        <input
          type="text"
          value={presetName}
          onChange={(e) => setPresetName(e.target.value)}
          placeholder="Save custom mod preset..."
          className="flex-1 min-w-0 px-2.5 py-2 sm:py-1.5 text-base sm:text-xs bg-canvas border border-line rounded-lg text-ink placeholder:text-subtle focus:outline-none focus:border-amber-accent"
        />
        <button
          type="submit"
          disabled={!presetName.trim()}
          className="px-3 py-2 sm:py-1.5 text-xs font-medium rounded-lg bg-amber-soft border border-amber-mid text-amber-tint hover:opacity-90 disabled:opacity-40 flex items-center gap-1 shrink-0 transition-colors"
        >
          <Save className="w-3.5 h-3.5" />
          Save
        </button>
      </form>

      {savedPresets.length > 0 && (
        <div className="space-y-1 max-h-28 overflow-y-auto studio-scroll">
          {savedPresets.map((preset) => (
            <div key={preset.id} className="flex items-center justify-between gap-2 px-2.5 py-1.5 sm:py-1 rounded-lg bg-canvas border border-line-soft text-xs">
              <button type="button" onClick={() => onLoadPreset({ ...preset.mods })} className="text-left text-ink-3 hover:text-amber-accent truncate flex-1 py-0.5">
                {preset.name}
              </button>
              <button type="button" aria-label={`Delete preset ${preset.name}`} onClick={() => onDeletePreset(preset.id)} className="text-subtle hover:text-rose-500 p-1.5 sm:p-0.5">
                <Trash2 className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
