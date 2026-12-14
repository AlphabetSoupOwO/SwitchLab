import { Compass, GitCompare, Grid3X3, Home, Keyboard } from 'lucide-react';
import type { ActiveTab } from './AppHeader';

const MOBILE_TABS: Array<{ id: ActiveTab; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'repository', label: 'Catalog', icon: Grid3X3 },
  { id: 'compare', label: 'Compare', icon: GitCompare },
  { id: 'playground', label: 'Type', icon: Keyboard },
  { id: 'quiz', label: 'Quiz', icon: Compass },
];

export function MobileBottomNav({
  activeTab,
  onSelectTab,
}: {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
}) {
  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-surface/95 backdrop-blur-md border-t border-line pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-13">
        {MOBILE_TABS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] min-[360px]:text-[11px] font-medium tracking-tight transition-colors ${
                active ? 'text-amber-accent font-semibold' : 'text-muted active:text-ink'
              }`}
            >
              {active && (
                <span aria-hidden="true" className="absolute top-0 inset-x-2.5 min-[380px]:inset-x-4 h-0.5 rounded-b bg-[#B45309] dark:bg-[#F59E0B]" />
              )}
              <Icon className="w-5 h-5" strokeWidth={active ? 2.25 : 1.75} />
              <span className="whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
