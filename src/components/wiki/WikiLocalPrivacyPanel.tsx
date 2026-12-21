import { Mail, ShieldCheck } from 'lucide-react';

const ALLOWED_HOSTS = [
  'github.com',
  'objects.githubusercontent.com',
  'cdn.jsdelivr.net',
  'data.jsdelivr.net',
  'switchesdb.com',
];

export function WikiLocalPrivacyPanel() {
  return (
    <div className="bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-3 studio-card">
      <div className="space-y-1">
        <h3 className="text-sm font-bold text-ink flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-amber-accent shrink-0" />
          <span>Local-Only Posture, Allowlist &amp; Legal Disclaimers</span>
        </h3>
        <p className="text-xs text-muted leading-relaxed">
          SwitchLab is a free, non-commercial educational and acoustic simulation tool built with zero user accounts, zero tracking cookies, zero advertisements, and zero external API keys.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="p-3.5 rounded-lg bg-canvas border border-line-soft space-y-1.5">
          <div className="font-bold text-ink">Client-Side Storage &amp; Offline Scope</div>
          <p className="text-muted leading-relaxed">
            Presets, favorites, theme, bracket state, Switchle/trivia scores, and preferences persist solely in <code className="font-mono text-[11px] text-amber-accent">localStorage</code>; downloaded switch snapshots and audio buffers cache in <code className="font-mono text-[11px] text-amber-accent">IndexedDB</code>. No Service Worker is installed, so only previously cached packs remain available offline.
          </p>
          <p className="text-[11px] text-subtle leading-relaxed">
            <code className="font-mono text-ink-3">Permissions-Policy</code> blocks microphone, camera, and geolocation access.
          </p>
        </div>

        <div className="p-3.5 rounded-lg bg-canvas border border-line-soft space-y-1.5">
          <div className="font-bold text-ink">Server Allowlist &amp; Optional Network Requests</div>
          <p className="text-muted leading-relaxed">
            All DSP playback runs locally in Web Audio, while optional pack imports (<code className="font-mono text-[11px] text-ink-2">/api/scrape/import-pack</code>) and audio proxying (<code className="font-mono text-[11px] text-ink-2">/api/audio-proxy</code>) enforce HTTPS-only requests with manual redirect verification, private/loopback IP blocking, and byte caps against 5 hosts:
          </p>
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {ALLOWED_HOSTS.map((host) => (
              <span
                key={host}
                className="px-1.5 py-0.5 rounded bg-surface border border-line font-mono text-[10px] text-amber-tint"
              >
                {host}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="p-3.5 rounded-lg bg-canvas border border-line-soft space-y-1.5 text-xs text-muted leading-relaxed">
        <div className="font-bold text-ink">External Delivery &amp; Host Analytics Disclosure</div>
        <p>
          No analytics SDK or telemetry beacon is bundled in SwitchLab&apos;s app code. Stylesheets load from Google Fonts (<code className="font-mono text-[11px] text-ink-2">fonts.googleapis.com</code> / <code className="font-mono text-[11px] text-ink-2">fonts.gstatic.com</code>), and the Content Security Policy permits optional host-level Cloudflare Web Analytics (<code className="font-mono text-[11px] text-ink-2">cloudflareinsights.com</code>) if enabled on the deployment host.
        </p>
      </div>

      <div className="pt-2 border-t border-line-soft flex flex-wrap items-center justify-between gap-2 text-[11px] text-subtle">
        <span>
          Trademarks &amp; upstream datasets belong to their respective owners and licenses. See <strong className="text-ink-2 font-medium">Credits &amp; Legal</strong> in the footer for full attribution and removal notices.
        </span>
        <a
          href="mailto:alphabetsoupowo@gmail.com"
          className="inline-flex items-center gap-1.5 font-mono text-[11px] text-amber-tint hover:underline whitespace-nowrap"
        >
          <Mail className="w-3.5 h-3.5" />
          alphabetsoupowo@gmail.com
        </a>
      </div>
    </div>
  );
}
