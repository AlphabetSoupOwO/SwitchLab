import { Moon, Sun, Volume2 } from 'lucide-react';
import type { ThemeMode } from '../hooks/useThemeMode';

export type ActiveTab = 'home' | 'repository' | 'compare' | 'playground' | 'quiz' | 'sources';

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'repository', label: 'Repository' },
  { id: 'compare', label: 'Compare Lab' },
  { id: 'playground', label: 'Playground' },
  { id: 'quiz', label: 'Switch Quiz' },
];

export function AppHeader({
  activeTab,
  theme,
  onToggleTheme,
  onSelectTab,
  onAuditionActive,
}: {
  activeTab: ActiveTab;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSelectTab: (tab: ActiveTab) => void;
  onAuditionActive: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 bg-surface/90 backdrop-blur-md border-b border-line">
      <div className="max-w-[1440px] mx-auto px-2.5 min-[400px]:px-4 sm:px-6 h-12 md:h-14 flex items-center justify-between gap-3 md:gap-4 lg:gap-8">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('home');
          }}
          className="font-display text-base sm:text-lg font-bold tracking-tight text-ink whitespace-nowrap shrink-0"
        >
          SwitchLab
        </a>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-3 lg:gap-6 text-sm font-medium">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === item.id ? 'border-[#B45309] dark:border-[#F59E0B] text-ink font-semibold' : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="shrink-0 flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="min-w-[36px] min-h-[36px] p-2 rounded-md border border-line-strong bg-canvas/80 text-muted hover:text-ink hover:border-amber-accent transition-colors flex items-center justify-center shrink-0"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-[#F59E0B]" /> : <Moon className="w-4 h-4 text-indigo-accent" />}
          </button>

          <button
            type="button"
            onClick={onAuditionActive}
            className="px-2.5 min-[380px]:px-3 sm:px-4 py-1.5 sm:py-2 min-h-[36px] text-xs font-semibold rounded-md bg-[#B45309] dark:bg-[#F59E0B] text-[#FAF8F5] dark:text-[#0B0D10] hover:bg-[#92400E] dark:hover:bg-[#FBBF24] active:scale-[0.98] transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0"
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
