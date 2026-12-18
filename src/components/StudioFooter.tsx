import type { VisualDemoTopic } from './FeatureVisualDemos';

export function StudioFooter({
  onOpenWiki,
  onOpenGuide,
  onOpenSources,
  onOpenCredits,
}: {
  onOpenWiki: () => void;
  onOpenGuide: (topic: VisualDemoTopic) => void;
  onOpenSources: () => void;
  onOpenCredits: () => void;
}) {
  return (
    <footer className="border-t border-line mt-8 pt-5 pb-20 md:pb-5 px-3 sm:px-6 text-xs text-subtle">
      <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
        <span>SwitchLab — Non-Commercial Mechanical Switch Acoustic Studio</span>
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <button type="button" onClick={onOpenWiki} className="hover:text-ink-2 transition-colors font-medium text-ink-3">
            Beginner Wiki
          </button>
          <span aria-hidden="true">·</span>
          <button type="button" onClick={() => onOpenGuide('pe-foam')} className="hover:text-ink-2 transition-colors">
            Visual Demos
          </button>
          <span aria-hidden="true">·</span>
          <button type="button" onClick={onOpenSources} className="hover:text-ink-2 transition-colors">
            Public Data Sources
          </button>
          <span aria-hidden="true">·</span>
          <button type="button" onClick={onOpenCredits} className="hover:text-ink-2 transition-colors">
            Credits &amp; Legal
          </button>
          <span aria-hidden="true">·</span>
          <span>Local-only storage</span>
        </div>
      </div>
    </footer>
  );
}
