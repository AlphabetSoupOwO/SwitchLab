import { generateForceCurve } from '../src/data/switches.ts';
import type { ForceCurvePoint, ProviderSample } from '../src/types/switch.ts';
import { buildDspFallbackProvider, switchCatalog, upsertScrapedSwitch } from './catalog.ts';
import {
  extractCurveMetrics, inferAcousticSignature, inferEstimatedPrice, inferHardwareSpecs,
  inferMountPins, inferSoundProfile, inferSpringSpec, inferSwitchType, parseForceCsvWithMeta, pickVisualColors,
} from './inference.ts';
import { fetchTextSafe, sanitizeText, slugifyId } from './security.ts';

interface SdbEntry {
  filename: string;
  cleanName: string;
  sourceKey: 'pylon' | 'haata' | 'goat';
  sourceLabel: string;
  sourceUrl: string;
}

const SOURCE_INFO: Record<'pylon' | 'haata' | 'goat', { label: string; url: string }> = {
  pylon: { label: 'BluePylons Open-Switch-Curve-Meter', url: 'https://github.com/bluepylons/Open-Switch-Curve-Meter' },
  haata: { label: 'HaaTa / Input Club Force Archive', url: 'https://switchesdb.com/' },
  goat: { label: 'ThereminGoat Full Curve Archive', url: 'https://github.com/ThereminGoat/force-curves' },
};

export async function scrapeSwitchesDbArchive(): Promise<number> {
  const edn = await fetchTextSafe('https://switchesdb.com/data/metadata.edn', 'text/plain', 12000);
  const matches = [...edn.matchAll(/"([^"]+\.csv)"\s+\{:source\s+:(pylon|haata|goat)\}/g)];
  if (matches.length === 0) throw new Error('Could not parse SwitchesDB metadata.edn catalog.');

  const entries: SdbEntry[] = [];
  const seenIds = new Set<string>();
  for (const m of matches) {
    const filename = m[1];
    if (!filename || filename.length > 140 || filename.includes('..') || /[\/\\\u0000-\u001f\u007f]/.test(filename)) continue;
    const sourceKey = m[2] as 'pylon' | 'haata' | 'goat';
    const stripped = filename.replace(/~(?:TG|HT|BP)\.csv$/i, '').replace(/[_-]+/g, ' ');
    const cleanName = sanitizeText(stripped, 64);
    const id = slugifyId(cleanName);
    if (!cleanName || cleanName.length < 3 || !id || seenIds.has(id)) continue;
    seenIds.add(id);
    entries.push({
      filename,
      cleanName,
      sourceKey,
      sourceLabel: SOURCE_INFO[sourceKey].label,
      sourceUrl: SOURCE_INFO[sourceKey].url,
    });
  }

  const prioritizedForCsv = [
    ...entries.filter((e) => e.sourceKey === 'pylon' || e.sourceKey === 'haata'),
    ...entries.filter((e) => e.sourceKey === 'goat' && !switchCatalog.has(slugifyId(e.cleanName))),
  ].slice(0, 140);

  const curveMap = new Map<string, { points: ForceCurvePoint[]; hysteresisGf?: number }>();
  for (let i = 0; i < prioritizedForCsv.length; i += 20) {
    await Promise.all(
      prioritizedForCsv.slice(i, i + 20).map(async (entry) => {
        try {
          const url = `https://switchesdb.com/data/${encodeURIComponent(entry.filename)}`;
          const res = parseForceCsvWithMeta(await fetchTextSafe(url, 'text/csv,text/plain', 5000));
          if (res.points.length >= 6) curveMap.set(entry.filename, res);
        } catch {
          // fallback to modeled curve
        }
      })
    );
  }

  const nowIso = new Date().toISOString();
  let count = 0;
  for (const entry of entries) {
    const id = slugifyId(entry.cleanName);
    const baseType = inferSwitchType('', entry.cleanName);
    const baseSpecs = inferHardwareSpecs(entry.cleanName, baseType);
    const parsedMeta = curveMap.get(entry.filename);
    const parsedCurve = parsedMeta?.points || [];
    const curveMetrics = extractCurveMetrics(parsedCurve, baseType, parsedMeta?.hysteresisGf);
    const type = curveMetrics?.type ?? baseType;
    const specs = curveMetrics ? { ...baseSpecs, ...curveMetrics } : baseSpecs;
    const sig = inferAcousticSignature(type, specs.bottomOutForce, entry.cleanName, specs);
    const brand = entry.cleanName.split(/\s+/)[0] || 'Community';

    const prov: ProviderSample = {
      providerId: entry.sourceKey === 'goat' ? 'theremin-archive' : 'switchesdb-archive',
      providerName: entry.sourceLabel,
      micSetup: 'Empirical Force-Gauge Normalized CSV',
      boardContext: parsedCurve.length > 0 ? 'Measured Downstroke CSV · SwitchesDB' : 'Indexed Force-Curve Catalog · SwitchesDB',
      sourceUrl: entry.sourceUrl,
      scrapedAt: nowIso,
      isVerifiedLive: true,
    };
    const scrapedMetadata = {
      sourceRepos: [{ sourceId: 'switchesdb-curves', sourceName: entry.sourceLabel, repoUrl: entry.sourceUrl, filePath: entry.filename, scrapedAt: nowIso }],
      csvPointCount: parsedCurve.length > 0 ? parsedCurve.length : undefined,
      csvSourceFormat: (parsedCurve.length > 0 ? 'csv-measured' : 'parametric-model') as 'csv-measured' | 'parametric-model',
      ...(curveMetrics?.linearityR2 !== undefined || curveMetrics?.hysteresisGf !== undefined
        ? {
            rawSpecFields: {
              ...(curveMetrics?.linearityR2 !== undefined ? { 'curve.linearityR2': curveMetrics.linearityR2 } : {}),
              ...(curveMetrics?.hysteresisGf !== undefined ? { 'curve.hysteresisGf': curveMetrics.hysteresisGf } : {}),
            },
          }
        : {}),
    };
    const basisNote = parsedCurve.length > 0
      ? `Empirical ${entry.sourceLabel} CSV (${specs.actuationForce}g act / ${specs.bottomOutForce}g bot)`
      : undefined;

    const existing = switchCatalog.get(id);
    if (existing) {
      const measuredPatch = parsedCurve.length > 0 && curveMetrics
        ? {
            type,
            actuationForce: specs.actuationForce,
            bottomOutForce: specs.bottomOutForce,
            preTravel: specs.preTravel,
            totalTravel: specs.totalTravel,
            forceCurve: parsedCurve,
          }
        : {};
      upsertScrapedSwitch(
        { ...existing, ...measuredPatch, providers: [prov], scrapedMetadata },
        parsedCurve.length > 0 ? { source: 'force-curve', basisNote } : undefined
      );
    } else {
      upsertScrapedSwitch(
        {
          id,
          name: entry.cleanName,
          brand,
          type,
          ...specs,
          springSpec: inferSpringSpec(entry.cleanName, specs.bottomOutForce),
          mountPins: inferMountPins(entry.cleanName),
          soundProfile: inferSoundProfile(type, sig),
          description: '',
          colors: pickVisualColors(entry.cleanName, type),
          forceCurve: parsedCurve.length > 0 ? parsedCurve : generateForceCurve(type, specs.actuationForce, specs.bottomOutForce, specs.preTravel, specs.totalTravel),
          acousticSignature: sig,
          providers: [prov, buildDspFallbackProvider(entry.sourceUrl, nowIso)],
          sourceOrigin: 'scraped-switchesdb',
          pricePerSwitchUsd: inferEstimatedPrice(entry.cleanName, brand, specs.stemMaterial, specs.bottomHousing),
          scrapedMetadata,
        },
        parsedCurve.length > 0 ? { source: 'force-curve', basisNote } : undefined
      );
    }
    count += 1;
  }
  return count;
}
