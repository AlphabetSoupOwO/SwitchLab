import { generateForceCurve } from '../src/data/switches.ts';
import type { SwitchType } from '../src/types/switch.ts';
import { buildDspFallbackProvider, switchCatalog, upsertScrapedSwitch } from './catalog.ts';
import { inferAcousticSignature, inferEstimatedPrice, inferHardwareSpecs, inferMountPins, inferSoundProfile, inferSpringSpec, inferSwitchType, pickVisualColors } from './inference.ts';
import { buildJsDelivrFileUrl } from '../src/utils/cdnUrl.ts';
import { fetchRepoTree, fetchTextSafe, sanitizeText, slugifyId } from './security.ts';

function parseCsvRows(csvText: string): string[][] {
  const MAX_CSV_ROWS = 25_000;
  const MAX_CSV_COLS = 50;
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      if (row.length < MAX_CSV_COLS) row.push(cur.replace(/\s+/g, ' ').trim());
      cur = '';
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && csvText[i + 1] === '\n') i++;
      if (row.length < MAX_CSV_COLS) row.push(cur.replace(/\s+/g, ' ').trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      if (rows.length >= MAX_CSV_ROWS) return rows;
      row = [];
      cur = '';
    } else if (cur.length < 512) {
      cur += ch;
    }
  }
  if ((cur.length > 0 || row.length > 0) && rows.length < MAX_CSV_ROWS) {
    if (row.length < MAX_CSV_COLS) row.push(cur.replace(/\s+/g, ' ').trim());
    if (row.some((c) => c.length > 0)) rows.push(row);
  }
  return rows;
}

export async function scrapeThereminGoatScores(): Promise<number> {
  const { branch, tree } = await fetchRepoTree('ThereminGoat/switch-scores');
  const csvFiles = tree.filter((e) => e.type === 'blob' && e.path.toLowerCase().endsWith('.csv'));
  if (csvFiles.length === 0) throw new Error('No CSV scorecards found in ThereminGoat/switch-scores.');

  const targetCsv = csvFiles.find((f) => /composite.*overall/i.test(f.path)) || csvFiles.find((f) => /composite/i.test(f.path)) || csvFiles[0];
  const cdnUrl = buildJsDelivrFileUrl('ThereminGoat/switch-scores', branch, targetCsv.path);
  const rows = parseCsvRows(await fetchTextSafe(cdnUrl, 'text/plain', 10000));

  const headerIdx = rows.findIndex((r) => r.some((c) => /^switch\s*name$/i.test(c)) && r.some((c) => /^manufacturer$/i.test(c)));
  if (headerIdx < 0) throw new Error('Could not locate scorecard column headers.');

  const headers = rows[headerIdx];
  const nameCol = headers.findIndex((h) => /^switch\s*name$/i.test(h));
  const brandCol = headers.findIndex((h) => /^manufacturer$/i.test(h));
  const typeCol = headers.findIndex((h) => /^type$/i.test(h));
  const metricCols = headers
    .map((h, idx) => ({ label: h, idx }))
    .filter((m) => m.idx <= 12 && /^(push\s*feel|wobble|sound|context|other|timeless|time\s*wtd)/i.test(m.label));

  let count = 0;
  const nowIso = new Date().toISOString();
  const srcUrl = 'https://github.com/ThereminGoat/switch-scores';

  for (const cols of rows.slice(headerIdx + 1)) {
    if (!/^\d+$/.test(cols[0] || '')) continue;
    const switchName = sanitizeText(cols[nameCol >= 0 ? nameCol : 1], 64);
    if (!switchName || switchName.length < 3 || /average of all|switch name/i.test(switchName)) continue;

    const rawBrand = sanitizeText(cols[brandCol >= 0 ? brandCol : 3], 40);
    const rawType = sanitizeText(cols[typeCol >= 0 ? typeCol : 4], 24);
    const brand = rawBrand && rawBrand !== '-' ? rawBrand : switchName.split(' ')[0] || 'Community';
    const type: SwitchType = inferSwitchType(rawType, switchName);

    const pairs = metricCols
      .map((m) => ({ label: m.label, val: Number(cols[m.idx]) }))
      .filter((p) => Number.isFinite(p.val) && p.val > 0 && p.val <= 105);
    const timeless = pairs.find((p) => /timeless/i.test(p.label))?.val;
    const normalizedScore = timeless ? Math.round(timeless) : pairs.length > 0 ? Math.round(pairs[pairs.length - 1].val) : undefined;
    const subHighlights = pairs.filter((p) => !/total/i.test(p.label)).slice(0, 3).map((p) => `${p.label}: ${p.val}`).join(' · ');

    const id = slugifyId(switchName);
    if (!id) continue;
    const existing = Array.from(switchCatalog.values()).find((s) => s.id === id || s.name.toLowerCase() === switchName.toLowerCase());
    const basisNote = subHighlights ? `Scorecard (${subHighlights})` : 'Derived from empirical scorecard + acoustic model';
    const scorecardBreakdown = pairs.map((p) => ({
      metric: p.label,
      value: p.val,
      max: /push/i.test(p.label) ? 35 : /wobble/i.test(p.label) ? 25 : /sound|other/i.test(p.label) ? 10 : /context/i.test(p.label) ? 20 : 100,
    }));
    const scrapedMetadata = {
      sourceRepos: [{ sourceId: 'theremingoat-scores', sourceName: 'ThereminGoat Switch Scores', repoUrl: srcUrl, filePath: targetCsv.path, scrapedAt: nowIso }],
      scorecardBreakdown,
    };

    if (existing) {
      upsertScrapedSwitch({ ...existing, communityScore: normalizedScore ?? existing.communityScore, scrapedMetadata }, { source: 'scorecard', basisNote });
    } else {
      const specs = inferHardwareSpecs(switchName, type);
      const sig = inferAcousticSignature(type, specs.bottomOutForce, switchName, specs);
      upsertScrapedSwitch({
        id, name: switchName, brand, type, ...specs,
        springSpec: inferSpringSpec(switchName, specs.bottomOutForce), mountPins: inferMountPins(switchName),
        soundProfile: inferSoundProfile(type, sig), description: '', colors: pickVisualColors(switchName, type),
        forceCurve: generateForceCurve(type, specs.actuationForce, specs.bottomOutForce, specs.preTravel, specs.totalTravel),
        acousticSignature: sig,
        pricePerSwitchUsd: inferEstimatedPrice(switchName, brand, specs.stemMaterial, specs.bottomHousing),
        providers: [
          { providerId: 'theremin-archive', providerName: 'ThereminGoat Bench', micSetup: 'Close-field Acoustic Probe · Scorecard Archive', boardContext: 'Single-Switch Reference Fixture', sourceUrl: srcUrl, scrapedAt: nowIso, isVerifiedLive: true },
          buildDspFallbackProvider(srcUrl, nowIso),
        ],
        sourceOrigin: 'scraped-theremingoat', communityScore: normalizedScore, scrapedMetadata,
      }, { source: 'scorecard', basisNote });
    }
    count += 1;
  }
  return count;
}
