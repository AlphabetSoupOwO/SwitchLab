import { useEffect } from 'react';
import { ExternalLink, Mail, Scale, Sparkles, X } from 'lucide-react';
import { DATA_SOURCE_CREDITS, PROJECT_CREDITS, STACK_CREDITS } from '../data/creditsData';
import { safeExternalHttpUrl } from '../utils/cdnUrl';

export function CreditsLegalModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/68 flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="credits-legal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[88dvh] bg-surface border border-line-strong rounded-2xl studio-float-shadow glow-border-focal flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-5 py-3.5 border-b border-line flex items-center justify-between gap-3 bg-panel/60">
          <div className="flex items-center gap-2.5">
            <Scale className="w-4 h-4 text-amber-accent shrink-0" />
            <h2 id="credits-legal-title" className="text-sm sm:text-base font-bold text-ink">
              Credits, Open Licenses &amp; Legal Notice
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close credits and legal modal"
            className="p-1.5 rounded-md text-muted hover:text-ink hover:bg-surface-active transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto studio-scroll p-4 sm:p-5 space-y-5 text-xs">
          <section className="space-y-2.5">
            <h3 className="text-[11px] font-mono uppercase tracking-wider text-amber-accent font-semibold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Project Credits
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {PROJECT_CREDITS.map((item) => (
                <div key={item.name} className="p-3 rounded-xl bg-canvas border border-line space-y-1">
                  <div className="font-semibold text-ink">{item.name}</div>
                  <div className="font-mono text-[11px] text-amber-tint">{item.role}</div>
                  <p className="text-muted leading-relaxed">{item.note}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-2.5">
            <h3 className="text-[11px] font-mono uppercase tracking-wider text-amber-accent font-semibold">
              Community Data, Force Curves &amp; Audio Contributors
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {DATA_SOURCE_CREDITS.map((src) => (
                <div key={src.name} className="p-3 rounded-xl bg-canvas border border-line space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-ink leading-snug">{src.name}</span>
                    {src.license && (
                      <span className="px-1.5 py-0.5 rounded-md bg-panel border border-line font-mono text-[10px] text-ink-2 shrink-0">
                        {src.license}
                      </span>
                    )}
                  </div>
                  <p className="text-muted leading-relaxed">{src.note}</p>
                  {safeExternalHttpUrl(src.url || '') && (
                    <a
                      href={safeExternalHttpUrl(src.url || '')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-amber-tint hover:underline font-mono text-[11px]"
                    >
                      Upstream Source <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-2">
            <h3 className="text-[11px] font-mono uppercase tracking-wider text-muted font-semibold">
              Open-Source Stack &amp; Delivery
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {STACK_CREDITS.map((lib) => (
                <span key={lib} className="px-2 py-1 rounded bg-canvas border border-line font-mono text-[11px] text-ink-2">
                  {lib}
                </span>
              ))}
            </div>
          </section>

          <section className="p-3.5 rounded-lg bg-canvas border border-line space-y-2 text-muted leading-relaxed">
            <h3 className="text-[11px] font-mono uppercase tracking-wider text-ink font-semibold">
              Non-Commercial, Trademark &amp; Privacy Notice
            </h3>
            <p>
              SwitchLab is a free, non-commercial educational and acoustic simulation tool with zero user accounts, zero tracking
              cookies, zero advertisements, and zero external API keys. All real-time Web Audio DSP synthesis, preferences, and
              cached sound packs stay local on your device (localStorage / IndexedDB), while optional catalog syncs, custom pack
              imports, and audio proxying communicate over HTTPS with the 5 allowlisted public repository/CDN hosts. Stylesheets
              load from Google Fonts, and no analytics SDK is bundled in app code (CSP permits optional host-level Cloudflare Web
              Analytics only if enabled by the deployment host).
            </p>
            <p>
              All switch brand names, product names, and trademarks (including Cherry, Gateron, Kailh, ZealPC, NovelKeys, Gazzew,
              Akko, and others) belong to their respective trademark owners and are referenced strictly for identification and
              descriptive comparison. Audio DSP mod effects, dBA loudness, ratings, percentiles, cost tiers, and derived telemetry
              scores are deterministic physical approximations — not lab recordings of modded hardware. Upstream scraped force CSVs,
              scorecards, and sound packs reflect each contributor&apos;s single rig, microphone, desk, case, and tested unit rather
              than a controlled laboratory standard across manufacturing batches.
            </p>
            <p>
              Upstream datasets and audio packs remain the property of their respective authors and licenses. Maintainers or rights
              holders who wish to update attribution or request dataset removal may do so through the upstream source repositories
              listed above or by contacting us directly.
            </p>
            <div className="pt-2 border-t border-line flex flex-wrap items-center justify-between gap-2 text-ink-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-ink font-semibold">Contact Point</span>
              <a
                href="mailto:alphabetsoupowo@gmail.com"
                className="inline-flex items-center gap-1.5 font-mono text-[11px] text-amber-tint hover:underline"
              >
                <Mail className="w-3.5 h-3.5" />
                alphabetsoupowo@gmail.com
              </a>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
