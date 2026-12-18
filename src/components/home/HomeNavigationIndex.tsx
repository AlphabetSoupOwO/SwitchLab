import { ArrowRight } from 'lucide-react';
import type { ActiveTab } from '../AppHeader';
import type { VisualDemoTopic } from '../FeatureVisualDemos';
import { HOME_NAV_GUIDES } from './homeData';

export function HomeNavigationIndex({
  onNavigate,
  onOpenVisualGuide,
}: {
  onNavigate: (tab: ActiveTab) => void;
  onOpenVisualGuide: (topic: VisualDemoTopic) => void;
}) {
  return (
    <section className="space-y-5 pt-2">
      <div className="space-y-1">
        <div className="text-xs font-medium text-muted">Full Studio Directory</div>
        <h2 className="text-xl sm:text-2xl font-bold text-ink">Where Everything Lives</h2>
        <p className="text-sm text-muted">Jump straight to any workspace, the Beginner Wiki, or public data sources.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 border-t border-line">
        {HOME_NAV_GUIDES.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.title}
              type="button"
              onClick={() => (item.tab === 'guide' ? onOpenVisualGuide('pe-foam') : onNavigate(item.tab))}
              className="text-left py-4 sm:py-5 border-b border-line group flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 sm:gap-4 hover:bg-surface-active/50 sm:px-3 sm:-mx-3 rounded transition-colors"
            >
              <div className="flex items-start gap-3.5 sm:gap-4 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-surface border border-line flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-amber-accent" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-ink group-hover:text-amber-accent transition-colors">{item.title}</h3>
                  <p className="text-xs sm:text-sm text-muted leading-relaxed">{item.desc}</p>
                </div>
              </div>
              <span className="text-xs font-medium text-ink-3 group-hover:text-amber-accent whitespace-nowrap shrink-0 pl-12 sm:pl-0 sm:mt-1 flex items-center gap-1 transition-colors">
                {item.action} <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
