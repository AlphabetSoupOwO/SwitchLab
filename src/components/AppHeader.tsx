import { Volume2 } from 'lucide-react';
import type { ThemeMode } from '../hooks/useThemeMode';
import { ThemePicker } from './ThemePicker';

export type ActiveTab = 'home' | 'repository' | 'compare' | 'playground' | 'quiz' | 'wiki' | 'sources';

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'repository', label: 'Repository' },
  { id: 'compare', label: 'Compare Lab' },
  { id: 'playground', label: 'Playground' },
  { id: 'quiz', label: 'Switch Quiz' },
  { id: 'wiki', label: 'Wiki' },
];

export function AppHeader({
  activeTab,
  theme,
  onSelectTheme,
  onSelectTab,
  onAuditionActive,
}: {
  activeTab: ActiveTab;
  theme: ThemeMode;
  onSelectTheme: (theme: ThemeMode) => void;
  onSelectTab: (tab: ActiveTab) => void;
  onAuditionActive: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 bg-surface border-b border-line shadow-xs transform-gpu">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 h-12 md:h-14 flex items-center justify-between gap-3 md:gap-4 lg:gap-8">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('home');
          }}
          className={`font-display text-base sm:text-lg font-bold tracking-tight whitespace-nowrap shrink-0 transition-colors ${
            activeTab === 'home' ? 'text-amber-accent' : 'text-ink hover:text-amber-accent'
          }`}
          aria-current={activeTab === 'home' ? 'page' : undefined}
        >
          SwitchLab
        </a>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-4 lg:gap-6 text-sm font-medium">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={activeTab === item.id ? 'page' : undefined}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === item.id ? 'border-cta text-ink font-semibold' : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="shrink-0 flex items-center gap-2">
          <ThemePicker theme={theme} onSelectTheme={onSelectTheme} />

          <button
            type="button"
            onClick={onAuditionActive}
            className="px-3 sm:px-4 py-1.5 sm:py-2 min-h-[36px] text-xs font-semibold rounded-md bg-cta text-cta-ink hover:bg-cta-hover active:scale-[0.98] transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Audition Active</span>
            <span className="sm:hidden">Audition</span>
          </button>
        </div>
      </div>
    </header>
  );
}
