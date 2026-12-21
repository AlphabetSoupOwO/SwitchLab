import { useEffect, useRef, useState } from 'react';
import { Check, Palette } from 'lucide-react';
import { THEME_OPTIONS, type ThemeMode } from '../hooks/useThemeMode';

interface ThemePickerProps {
  theme: ThemeMode;
  onSelectTheme: (theme: ThemeMode) => void;
}

export function ThemePicker({ theme, onSelectTheme }: ThemePickerProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const current = THEME_OPTIONS.find((t) => t.id === theme) || THEME_OPTIONS[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((p) => !p)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Theme: ${current.label}. Switch color theme`}
        title={`Theme: ${current.label}`}
        className="min-w-[36px] min-h-[36px] px-2 sm:px-2.5 py-1.5 rounded-md border border-line-strong bg-canvas/85 text-ink-3 hover:text-ink hover:border-muted transition-colors flex items-center gap-1.5 shrink-0"
      >
        <Palette className="w-4 h-4 text-amber-accent shrink-0" />
        <span className="hidden lg:inline text-xs font-medium whitespace-nowrap">{current.label.split(' ')[0]}</span>
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Color themes"
          className="absolute right-0 mt-2 w-64 rounded-xl bg-surface border border-line-strong p-2 space-y-1 z-50 studio-float-shadow"
        >
          <div className="px-2 py-1 text-[11px] font-medium text-muted">Studio Theme</div>
          {THEME_OPTIONS.map((opt) => {
            const active = opt.id === theme;
            return (
              <button
                key={opt.id}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  onSelectTheme(opt.id);
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                className={`w-full px-2.5 py-2 min-h-[42px] rounded-lg text-left flex items-center justify-between gap-2.5 transition-colors ${
                  active ? 'bg-surface-active text-ink font-semibold' : 'text-ink-2 hover:bg-canvas/70'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className="w-5 h-5 rounded-md border border-line-strong shrink-0 flex items-center justify-center overflow-hidden"
                    style={{ background: `linear-gradient(135deg, ${opt.canvasHex} 55%, ${opt.surfaceHex} 55%)` }}
                  >
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: opt.accentHex }} />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs leading-tight truncate">{opt.label}</div>
                    <div className="text-[11px] text-muted font-normal leading-tight truncate">{opt.tagline}</div>
                  </div>
                </div>
                {active && <Check className="w-3.5 h-3.5 text-amber-accent shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
