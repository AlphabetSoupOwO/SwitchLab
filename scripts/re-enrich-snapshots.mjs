import fs from 'fs';
import path from 'path';
import { register } from 'tsx/esm/api';

register();

const { extractCurveMetrics } = await import('../server/curveParser.ts');
const { inferAcousticSignature, inferEstimatedPrice, inferHardwareSpecs, inferSoundProfile, inferSpringSpec } =
  await import('../server/inference.ts');
const { downsamplePreservingLandmarks, splitAndCleanStroke } = await import('../src/utils/curveSanitizer.ts');
const { buildAutonomousDescription, computeDerivedRatings } = await import('../src/utils/switchProfiler.ts');
const { generateForceCurve } = await import('../src/data/switchHelpers.ts');

function reEnrichSwitch(sw, rawCurve) {
  if (sw.sourceOrigin === 'curated') {
    return {
      sw: { ...sw, ratings: computeDerivedRatings(sw, 'spec-model', 'Curated reference acoustic & force model') },
      curve: rawCurve,
    };
  }

  const isMeasuredCsv = sw.scrapedMetadata?.csvSourceFormat === 'csv-measured';
  const cleanedStroke = Array.isArray(rawCurve) && rawCurve.length >= 5 ? splitAndCleanStroke(rawCurve).downstroke : [];
  const nextCurve = isMeasuredCsv && cleanedStroke.length >= 6 ? downsamplePreservingLandmarks(cleanedStroke, 20) : cleanedStroke;

  const existingHyst = typeof sw.scrapedMetadata?.rawSpecFields?.['curve.hysteresisGf'] === 'number'
    ? sw.scrapedMetadata.rawSpecFields['curve.hysteresisGf']
    : undefined;
  const curveMetrics = isMeasuredCsv && nextCurve.length >= 6
    ? extractCurveMetrics(nextCurve, sw.type, existingHyst)
    : null;

  const hasSwitchDbMeta = sw.sourceOrigin === 'scraped-switchdb' || Boolean(sw.scrapedMetadata?.rawSpecFields?.['switchdb.model']);
  const nextType = curveMetrics?.type ?? sw.type;
  const nameInferred = inferHardwareSpecs(sw.name, nextType);
  const topHousing = hasSwitchDbMeta ? sw.topHousing : ((sw.topHousing === 'Nylon' || sw.topHousing === 'Polycarbonate / Nylon') ? nameInferred.topHousing : sw.topHousing);
  const bottomHousing = hasSwitchDbMeta ? sw.bottomHousing : (sw.bottomHousing === 'Nylon' ? nameInferred.bottomHousing : sw.bottomHousing);
  const stemMaterial = hasSwitchDbMeta || sw.stemMaterial !== 'POM' ? sw.stemMaterial : nameInferred.stemMaterial;

  const actuationForce = curveMetrics ? curveMetrics.actuationForce : (hasSwitchDbMeta ? sw.actuationForce : nameInferred.actuationForce);
  const bottomOutForce = curveMetrics ? curveMetrics.bottomOutForce : (hasSwitchDbMeta ? sw.bottomOutForce : nameInferred.bottomOutForce);
  const preTravel = curveMetrics ? curveMetrics.preTravel : (hasSwitchDbMeta ? sw.preTravel : nameInferred.preTravel);
  const totalTravel = curveMetrics ? curveMetrics.totalTravel : (hasSwitchDbMeta ? sw.totalTravel : nameInferred.totalTravel);

  const acousticSignature = sw.audioAnalyzed
    ? sw.acousticSignature
    : inferAcousticSignature(nextType, bottomOutForce, sw.name, {
        topHousing, bottomHousing, stemMaterial, totalTravel, preTravel,
        factoryLubed: sw.factoryLubed,
        springRateGfPerMm: curveMetrics?.springRateGfPerMm,
        tactileDropPct: curveMetrics?.tactileDropPct,
      });

  const soundProfile = sw.audioAnalyzed ? sw.soundProfile : inferSoundProfile(nextType, acousticSignature);
  const finalCurve = nextCurve.length >= 5 ? nextCurve : generateForceCurve(nextType, actuationForce, bottomOutForce, preTravel, totalTravel);

  const rawSpecFields = { ...(sw.scrapedMetadata?.rawSpecFields || {}) };
  if (curveMetrics?.linearityR2 !== undefined) rawSpecFields['curve.linearityR2'] = curveMetrics.linearityR2;
  if (curveMetrics?.hysteresisGf !== undefined) rawSpecFields['curve.hysteresisGf'] = curveMetrics.hysteresisGf;

  const updated = {
    ...sw,
    type: nextType,
    actuationForce,
    bottomOutForce,
    preTravel,
    totalTravel,
    springSpec: inferSpringSpec(sw.name, bottomOutForce),
    stemMaterial,
    topHousing,
    bottomHousing,
    soundProfile,
    acousticSignature,
    pricePerSwitchUsd: inferEstimatedPrice(sw.name, sw.brand, stemMaterial, bottomHousing),
    scrapedMetadata: sw.scrapedMetadata ? { ...sw.scrapedMetadata, rawSpecFields } : undefined,
    forceCurve: [],
  };

  const ratingsSource = sw.audioAnalyzed ? 'audio-waveform' : sw.communityScore ? 'scorecard' : isMeasuredCsv ? 'force-curve' : 'spec-model';
  const ratings = computeDerivedRatings({ ...updated, forceCurve: finalCurve }, ratingsSource, isMeasuredCsv ? `Measured from force-displacement CSV (${actuationForce}g act / ${bottomOutForce}g bot)` : undefined);
  const description = buildAutonomousDescription({ ...updated, forceCurve: finalCurve });

  return { sw: { ...updated, ratings, description }, curve: finalCurve };
}

const dataDir = path.resolve(process.cwd(), 'public/data');
const builtAt = new Date().toISOString();
const defPath = path.join(dataDir, 'default-switches.json');
const fcPath = path.join(dataDir, 'force-curves.json');
const manPath = path.join(dataDir, 'manifest.json');

const defJson = JSON.parse(fs.readFileSync(defPath, 'utf8'));
const fcJson = JSON.parse(fs.readFileSync(fcPath, 'utf8'));
const newCurves = {};
const newSwitches = defJson.switches.map((sw) => {
  const { sw: nextSw, curve } = reEnrichSwitch(sw, fcJson.curves?.[sw.id] || sw.forceCurve);
  if (Array.isArray(curve) && curve.length >= 5) newCurves[nextSw.id] = curve;
  return nextSw;
});

fs.writeFileSync(fcPath, JSON.stringify({ builtAt, count: Object.keys(newCurves).length, curves: newCurves }));
fs.writeFileSync(defPath, JSON.stringify({ ...defJson, builtAt, totalCount: newSwitches.length, switches: newSwitches }));
fs.writeFileSync(manPath, JSON.stringify({ builtAt, totalCount: newSwitches.length }));

const extDir = path.join(dataDir, 'extended');
for (const file of fs.readdirSync(extDir).filter((f) => f.endsWith('.json'))) {
  const p = path.join(extDir, file);
  const ext = JSON.parse(fs.readFileSync(p, 'utf8'));
  const extSwitches = (ext.switches || []).map((sw) => {
    const { sw: nextSw, curve } = reEnrichSwitch(sw, fcJson.curves?.[sw.id] || sw.forceCurve);
    return sw.scrapedMetadata?.csvPointCount ? { ...nextSw, forceCurve: curve } : nextSw;
  });
  fs.writeFileSync(p, JSON.stringify({ ...ext, builtAt, switches: extSwitches }));
}

console.log(`Re-enriched ${newSwitches.length} default switches + ${fs.readdirSync(extDir).length} extended shards.`);
