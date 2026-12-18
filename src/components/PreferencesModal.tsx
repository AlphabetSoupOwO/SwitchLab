import { useEffect, useState } from 'react';
import { BookOpen, Check, Compass, SlidersHorizontal, Tag, X } from 'lucide-react';
import { FAMILIAR_BASELINES } from '../data/baselineProfiles';
import { THEME_OPTIONS, type ThemeMode } from '../hooks/useThemeMode';
import type { BaselineId } from '../types/switch';
import type { ActiveTab } from './AppHeader';

interface PreferencesModalProps {
  open: boolean;
  isFirstVisit: boolean;
  baselineId: BaselineId;
  theme: ThemeMode;
  showCostPredictor: boolean;
  onChangeBaseline: (id: BaselineId) => void;
  onSelectTheme: (theme: ThemeMode) => void;
  onToggleCostPredictor: () => void;
  onFinish: (navigateTo?: ActiveTab) => void;
  onClose: () => void;
}

export function PreferencesModal({
  open,
  isFirstVisit,
  baselineId,
  theme,
  showCostPredictor,
  onChangeBaseline,
  onSelectTheme,
  onToggleCostPredictor,
  onFinish,
  onClose,
}: PreferencesModalProps) {
  const [goalPath, setGoalPath] = useState<'stay' | 'quiz' | 'repository' | 'wiki'>('stay');

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 isolate bg-black/72 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Studio Preferences"
    >
      <div className="relative w-full max-w-2xl max-h-[95dvh] sm:max-h-[90dvh] bg-surface border border-line-strong rounded-t-2xl sm:rounded-2xl flex flex-col overflow-hidden studio-float-shadow glow-border-focal">
        <div className="sm:hidden w-9 h-1 rounded-full bg-subtle/40 mx-auto mt-1.5 shrink-0" aria-hidden="true" />

        <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-line flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-2.5 sm:gap-3 min-w-0">
            <div className="p-2 rounded-lg bg-canvas border border-line shrink-0 mt-0.5">
              <SlidersHorizontal className="w-4 h-4 text-amber-accent" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-ink leading-snug">
                {isFirstVisit ? 'Welcome to SwitchLab' : 'Studio Preferences'}
              </h2>
              <p className="text-xs text-muted mt-0.5 leading-relaxed">
                {isFirstVisit
                  ? 'Set a few quick preferences so switches and specs feel clear from the start. You can change these anytime.'
                  : 'Adjust your familiar keyboard translator, color theme, and pricing visibility.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preferences"
            className="min-w-[42px] min-h-[42px] -mr-2 -mt-1 flex items-center justify-center rounded-lg text-muted hover:text-ink transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto studio-scroll px-4 sm:px-6 py-3.5 sm:py-5 space-y-4 sm:space-y-5">
          <div className="p-3.5 rounded-xl bg-canvas border border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-semibold text-ink">New to mechanical keyboards?</div>
              <p className="text-xs text-muted leading-relaxed">
                Read plain-English guides on switch types, sound words like thock vs. clack, mods, and how SwitchLab works.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onFinish('wiki')}
              className="px-3.5 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-xs font-semibold rounded-lg border border-amber-mid bg-amber-soft text-amber-tint hover:border-amber-accent transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Open Beginner Wiki
            </button>
          </div>

          <div className="space-y-2">
            <label htmlFor="pref-baseline" className="block text-xs font-semibold text-ink">
              1. What keyboard do you currently type on? <span className="font-normal text-muted">(Optional baseline translator)</span>
            </label>
            <select
              id="pref-baseline"
              value={baselineId}
              onChange={(e) => onChangeBaseline(e.target.value as BaselineId)}
              className="w-full px-3 py-2.5 text-base sm:text-sm bg-canvas border border-line-strong rounded-lg text-ink focus:outline-none focus:border-amber-accent"
            >
              <option value="none">No baseline yet — just show switch weights</option>
              {FAMILIAR_BASELINES.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
            <p className="text-[11px] text-muted leading-relaxed">
              Helps translate numbers like 45gf or 62g into &ldquo;lighter than your laptop&rdquo; or &ldquo;firmer than a standard office board.&rdquo;
            </p>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-ink">2. Choose your Studio Theme</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {THEME_OPTIONS.map((opt) => {
                const active = opt.id === theme;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSelectTheme(opt.id)}
                    className={`p-3 rounded-xl border text-left transition-colors flex items-center justify-between gap-3 min-h-[54px] ${
                      active
                        ? 'bg-surface-active border-amber-accent text-ink'
                        : 'bg-canvas border-line hover:border-line-strong text-ink-2'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        aria-hidden="true"
                        className="w-7 h-7 rounded-lg border border-line-strong shrink-0 flex items-center justify-center"
                        style={{ background: `linear-gradient(135deg, ${opt.canvasHex} 55%, ${opt.surfaceHex} 55%)` }}
                      >
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: opt.accentHex }} />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{opt.label}</div>
                        <div className="text-[11px] text-muted truncate">{opt.tagline}</div>
                      </div>
                    </div>
                    {active && <Check className="w-4 h-4 text-amber-accent shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-canvas border border-line">
            <div className="flex items-start gap-2.5 min-w-0">
              <Tag className="w-4 h-4 text-muted shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-ink">Show Estimated Cost Tiers ($ – $$$$$)</div>
                <p className="text-[11px] text-muted leading-snug mt-0.5">
                  Display relative budget-to-boutique tiers on switches and mod configurations.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={showCostPredictor}
              onClick={onToggleCostPredictor}
              className={`px-3 py-1.5 min-h-[38px] rounded-lg border text-xs font-semibold transition-colors shrink-0 ${
                showCostPredictor
                  ? 'bg-amber-soft border-amber-mid text-amber-tint'
                  : 'bg-surface border-line-strong text-muted hover:text-ink'
              }`}
            >
              {showCostPredictor ? 'On' : 'Off'}
            </button>
          </div>

          {isFirstVisit && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-ink">3. Where would you like to start?</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { id: 'stay' as const, label: 'Explore Home Overview', sub: 'See what SwitchLab does' },
                  { id: 'quiz' as const, label: 'Take Switch Finder Quiz', sub: '10 quick sound & feel picks' },
                  { id: 'repository' as const, label: 'Browse Switch Catalog', sub: 'Scroll & audition switches' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setGoalPath(opt.id)}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      goalPath === opt.id
                        ? 'bg-surface-active border-amber-accent text-ink'
                        : 'bg-canvas border-line text-muted hover:text-ink hover:border-line-strong'
                    }`}
                  >
                    <div className="text-xs font-semibold text-ink">{opt.label}</div>
                    <div className="text-[11px] text-muted mt-0.5">{opt.sub}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-5 sm:px-6 py-3.5 border-t border-line bg-canvas/90 flex flex-wrap items-center justify-between gap-2.5 shrink-0 pb-[calc(0.85rem+env(safe-area-inset-bottom))] sm:pb-3.5">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 min-h-[42px] sm:min-h-0 text-xs font-medium text-muted hover:text-ink transition-colors"
          >
            {isFirstVisit ? 'Skip for now' : 'Cancel'}
          </button>
          <button
            type="button"
            onClick={() => onFinish(goalPath === 'stay' ? undefined : goalPath)}
            className="px-5 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 text-xs font-semibold rounded-lg bg-cta text-cta-ink hover:bg-cta-hover transition-colors flex items-center gap-1.5"
          >
            <Compass className="w-3.5 h-3.5" />
            {isFirstVisit ? 'Save & Start' : 'Save Preferences'}
          </button>
        </div>
      </div>
    </div>
  );
}
