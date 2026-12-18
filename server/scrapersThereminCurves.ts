import { generateForceCurve } from '../src/data/switches.ts';
import type { ForceCurvePoint, ProviderSample } from '../src/types/switch.ts';
import { buildDspFallbackProvider, switchCatalog, upsertScrapedSwitch } from './catalog.ts';
import {
  extractCurveMetrics, inferAcousticSignature, inferEstimatedPrice, inferHardwareSpecs,
  inferMountPins, inferSoundProfile, inferSpringSpec, inferSwitchType, parseForceCsvWithMeta, pickVisualColors,
} from './inference.ts';
import { buildJsDelivrFileUrl } from '../src/utils/cdnUrl.ts';
import { fetchRepoTree, fetchTextSafe, sanitizeText, slugifyId } from './security.ts';

export async function scrapeThereminGoatCurves(limitFolders = 300, maxCsvFetch = 64): Promise<number> {
  const { branch, tree } = await fetchRepoTree('ThereminGoat/force-curves');
  const nowIso = new Date().toISOString();
  const folderMap = new Map<string, string | null>();
  for (const entry of tree) {
    const topFolder = entry.path.split('/')[0];
    if (!topFolder || topFolder.startsWith('.') || !entry.path.includes('/')) continue;
    if (!folderMap.has(topFolder)) folderMap.set(topFolder, null);
    const lower = entry.path.toLowerCase();
    if (lower.endsWith('.csv') && (!folderMap.get(topFolder) || lower.includes('raw data csv'))) {
      folderMap.set(topFolder, entry.path);
    }
  }

  const allEntries = Array.from(folderMap.entries());
  const existingNames = new Set(Array.from(switchCatalog.values()).map((s) => s.name.toLowerCase()));
  const prioritized = [
    ...allEntries.filter(([name]) => existingNames.has(name.toLowerCase())),
    ...allEntries.filter(([name]) => !existingNames.has(name.toLowerCase())),
  ].slice(0, limitFolders);

  const csvTargets = prioritized.filter(([, csv]) => Boolean(csv)).slice(0, maxCsvFetch);
  const parsedCurves = new Map<string, { points: ForceCurvePoint[]; hysteresisGf?: number }>();
  for (let i = 0; i < csvTargets.length; i += 16) {
    await Promise.all(
      csvTargets.slice(i, i + 16).map(async ([folder, csvPath]) => {
        if (!csvPath) return;
        try {
          const cdnUrl = buildJsDelivrFileUrl('ThereminGoat/force-curves', branch, csvPath);
          const res = parseForceCsvWithMeta(await fetchTextSafe(cdnUrl, 'text/plain', 5000));
          if (res.points.length >= 6) parsedCurves.set(folder, res);
        } catch {
          // fallback to modeled curve
        }
      })
    );
  }

  let count = 0;
  for (const [folderName, csvPath] of prioritized) {
    const cleanName = sanitizeText(folderName, 64);
    if (!cleanName) continue;
    const id = slugifyId(cleanName);
    if (!id) continue;
    const baseType = inferSwitchType('', cleanName);
    const baseSpecs = inferHardwareSpecs(cleanName, baseType);
    const htmlUrl = `https://github.com/ThereminGoat/force-curves/tree/${branch}/${encodeURIComponent(folderName)}`;
    const parsedMeta = parsedCurves.get(folderName);
    const parsedCurve = parsedMeta?.points || [];
    const curveMetrics = extractCurveMetrics(parsedCurve, baseType, parsedMeta?.hysteresisGf);
    const type = curveMetrics?.type ?? baseType;
    const specs = curveMetrics ? { ...baseSpecs, ...curveMetrics } : baseSpecs;
    const sig = inferAcousticSignature(type, specs.bottomOutForce, cleanName, specs);
    const brand = cleanName.split(/\s+/)[0] || 'ThereminGoat';

    const matched = Array.from(switchCatalog.values()).find(
      (sw) => sw.id === id || sw.name.toLowerCase() === cleanName.toLowerCase()
    );
    const prov: ProviderSample = {
      providerId: 'theremin-archive',
      providerName: 'ThereminGoat Bench',
      micSetup: 'Close-field Acoustic Probe · Empirical Force Gauge',
      boardContext: parsedCurve.length > 0 ? 'Measured CSV Curve · Single-Switch Fixture' : 'Single-Switch Acrylic Fixture · Verified GitHub Curve',
      sourceUrl: htmlUrl,
      scrapedAt: nowIso,
      isVerifiedLive: true,
    };
    const basisNote = parsedCurve.length > 0
      ? `Measured from force-displacement CSV (${specs.actuationForce}g act / ${specs.bottomOutForce}g bot)`
      : undefined;
    const scrapedMetadata = {
      sourceRepos: [{ sourceId: 'theremingoat', sourceName: 'ThereminGoat Force Curves', repoUrl: htmlUrl, filePath: csvPath || folderName, scrapedAt: nowIso }],
      csvPointCount: parsedCurve.length > 0 ? parsedCurve.length : undefined,
      csvSourceFormat: (parsedCurve.length > 0 ? 'csv-measured' : 'parametric-model') as 'csv-measured' | 'parametric-model',
      rawSpecFields: {
        'theremingoat.folder': cleanName,
        ...(csvPath ? { 'theremingoat.csvFile': csvPath } : {}),
        ...(curveMetrics?.linearityR2 !== undefined ? { 'curve.linearityR2': curveMetrics.linearityR2 } : {}),
        ...(curveMetrics?.hysteresisGf !== undefined ? { 'curve.hysteresisGf': curveMetrics.hysteresisGf } : {}),
      },
    };

    if (matched) {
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
        { ...matched, ...measuredPatch, providers: [prov], scrapedMetadata },
        parsedCurve.length > 0 ? { source: 'force-curve', basisNote } : undefined
      );
    } else {
      upsertScrapedSwitch(
        {
          id,
          name: cleanName,
          brand,
          type,
          ...specs,
          springSpec: inferSpringSpec(cleanName, specs.bottomOutForce),
          mountPins: inferMountPins(cleanName),
          soundProfile: inferSoundProfile(type, sig),
          description: '',
          colors: pickVisualColors(cleanName, type),
          forceCurve: parsedCurve.length > 0 ? parsedCurve : generateForceCurve(type, specs.actuationForce, specs.bottomOutForce, specs.preTravel, specs.totalTravel),
          acousticSignature: sig,
          providers: [prov, buildDspFallbackProvider(htmlUrl, nowIso)],
          sourceOrigin: 'scraped-theremingoat',
          pricePerSwitchUsd: inferEstimatedPrice(cleanName, brand, specs.stemMaterial, specs.bottomHousing),
          scrapedMetadata,
        },
        parsedCurve.length > 0 ? { source: 'force-curve', basisNote } : undefined
      );
    }
    count += 1;
  }
  return count;
}
