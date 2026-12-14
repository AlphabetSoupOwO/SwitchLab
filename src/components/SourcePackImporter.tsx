import { useState } from 'react';
import { Upload } from 'lucide-react';
import { toCdnUrl } from '../utils/cdnUrl';

export function SourcePackImporter({
  onImportPack,
}: {
  onImportPack: (manifestUrl: string, switchName: string) => Promise<string | null>;
}) {
  const [manifestUrl, setManifestUrl] = useState('');
  const [packTitle, setPackTitle] = useState('');
  const [importFeedback, setImportFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [importing, setImporting] = useState(false);

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manifestUrl.trim()) return;
    setImporting(true);
    setImportFeedback(null);
    const err = await onImportPack(toCdnUrl(manifestUrl.trim()), packTitle.trim());
    setImporting(false);
    if (err) {
      setImportFeedback({ ok: false, text: err });
    } else {
      setImportFeedback({ ok: true, text: 'Sound pack manifest scraped and added to repository.' });
      setManifestUrl('');
      setPackTitle('');
    }
  };

  return (
    <section className="bg-surface border border-line rounded-lg p-3.5 sm:p-5 space-y-4">
      <div className="flex items-center gap-2.5">
        <Upload className="w-4 h-4 text-amber-accent" />
        <h3 className="text-sm font-semibold text-ink">Import Public GitHub Sound-Pack Manifest</h3>
      </div>
      <p className="text-xs text-muted">
        Paste a GitHub or jsDelivr <span className="font-mono text-ink-3">config.json</span> soundpack URL (e.g., Mechvibes pack format). Raw GitHub links are automatically rewritten to <span className="font-mono text-ink-3">cdn.jsdelivr.net</span>.
      </p>

      <form onSubmit={handleImport} className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <input
          type="url"
          required
          value={manifestUrl}
          onChange={(e) => setManifestUrl(e.target.value)}
          placeholder="https://cdn.jsdelivr.net/gh/.../config.json"
          className="md:col-span-7 px-3 py-2 text-base sm:text-xs font-mono bg-canvas border border-line-strong rounded text-ink placeholder:text-subtle focus:outline-none focus:border-amber-accent"
        />
        <input
          type="text"
          value={packTitle}
          onChange={(e) => setPackTitle(e.target.value)}
          placeholder="Switch Name (optional)"
          className="md:col-span-3 px-3 py-2 text-base sm:text-xs bg-canvas border border-line-strong rounded text-ink placeholder:text-subtle focus:outline-none focus:border-amber-accent"
        />
        <button
          type="submit"
          disabled={importing}
          className="md:col-span-2 px-4 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-xs font-semibold rounded bg-[#0E7490] dark:bg-[#06B6D4] text-[#FAF8F5] dark:text-[#0B0D10] hover:bg-[#155E75] dark:hover:bg-[#22D3EE] disabled:opacity-50 whitespace-nowrap"
        >
          {importing ? 'Importing...' : 'Import Pack'}
        </button>
      </form>

      {importFeedback && (
        <div
          className={`text-xs px-3 py-2 rounded border ${
            importFeedback.ok
              ? 'border-[#06B6D4]/40 bg-[#06B6D4]/10 text-cyan-tint'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
          }`}
        >
          {importFeedback.text}
        </div>
      )}
    </section>
  );
}
