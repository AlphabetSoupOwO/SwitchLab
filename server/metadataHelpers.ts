import type { ScrapedSourceMetadata } from '../src/types/switch.ts';
import { sanitizeText } from './security.ts';

export function flattenRecordFields(
  obj: Record<string, unknown>,
  prefix = ''
): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v === null || v === undefined) continue;
    if (typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v))) {
      out[key] = v;
    } else if (typeof v === 'string') {
      const clean = sanitizeText(v, 140);
      if (clean) out[key] = clean;
    } else if (Array.isArray(v) && v.length > 0 && v.length <= 8) {
      const joined = v.map((item) => (typeof item === 'string' || typeof item === 'number' ? String(item) : '')).filter(Boolean).join(', ');
      if (joined) out[key] = sanitizeText(joined, 140);
    } else if (typeof v === 'object' && !Array.isArray(v) && !prefix) {
      Object.assign(out, flattenRecordFields(v as Record<string, unknown>, k));
    }
  }
  return out;
}

export function mergeScrapedMetadata(
  prev?: ScrapedSourceMetadata,
  next?: ScrapedSourceMetadata
): ScrapedSourceMetadata | undefined {
  if (!prev) return next;
  if (!next) return prev;
  const repos = [...prev.sourceRepos];
  for (const r of next.sourceRepos) {
    const idx = repos.findIndex((x) => x.sourceId === r.sourceId);
    if (idx >= 0) repos[idx] = { ...repos[idx], ...r };
    else repos.push(r);
  }
  return {
    sourceRepos: repos,
    scorecardBreakdown: next.scorecardBreakdown?.length ? next.scorecardBreakdown : prev.scorecardBreakdown,
    rawSpecFields: { ...(prev.rawSpecFields || {}), ...(next.rawSpecFields || {}) },
    csvPointCount: next.csvPointCount ?? prev.csvPointCount,
    csvSourceFormat: next.csvSourceFormat ?? prev.csvSourceFormat,
    audioPackAssets: next.audioPackAssets ?? prev.audioPackAssets,
  };
}
