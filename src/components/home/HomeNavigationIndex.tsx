import { ArrowRight } from 'lucide-react';
import type { VisualDemoTopic } from '../FeatureVisualDemos';
import { HOME_NAV_GUIDES } from './homeData';

const ICON_SURFACE: Record<string, string> = {
  'text-amber-accent': 'bg-amber-soft text-amber-accent',
  'text-cyan-accent': 'bg-cyan-soft text-cyan-accent',
  'text-ink': 'bg-indigo-soft text-indigo-accent',
  'text-muted': 'bg-emerald-soft text-emerald-accent',
};

export function HomeNavigationIndex({
  onNavigate,
  onOpenVisualGuide,
}: {
  onNavigate: (tab: 'repository' | 'compare' | 'playground' | 'quiz' | 'sources') => void;
  onOpenVisualGuide: (topic: VisualDemoTopic) => void;
}) {
  return (
    <section className="space-y-6 pt-2">
      <div className="space-y-1">
        <div className="text-xs font-mono text-muted">NAVIGATION MAP</div>
        <h2 className="text-2xl font-bold text-ink">Where Everything Lives</h2>
        <p className="text-sm text-muted">Inside any studio view, switch between Simple, Normal, Studio, and Advanced detail levels anytime.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 border-t border-line">
        {HOME_NAV_GUIDES.map((item) => {
          const Icon = item.icon;
          const iconBox = ICON_SURFACE[item.accent] || 'bg-panel text-ink';
          return (
            <button
              key={item.title}
              type="button"
              onClick={() => (item.tab === 'guide' ? onOpenVisualGuide('pe-foam') : onNavigate(item.tab))}
              className="text-left py-4 sm:py-5 border-b border-line group flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 sm:gap-4 hover:bg-surface-active/60 sm:px-3 sm:-mx-3 rounded transition-colors"
            >
              <div className="flex items-start gap-3.5 sm:gap-4 min-w-0">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${iconBox}`}>
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-ink group-hover:text-amber-accent transition-colors">{item.title}</h3>
                  <p className="text-xs sm:text-sm text-muted leading-relaxed">{item.desc}</p>
                </div>
              </div>
              <span className={`text-xs font-medium whitespace-nowrap shrink-0 pl-12 sm:pl-0 sm:mt-1 flex items-center gap-1 ${item.accent}`}>
                {item.action} <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
