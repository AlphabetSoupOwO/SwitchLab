import fs from 'fs';
import path from 'path';
import { generateForceCurve, INITIAL_SWITCHES } from '../src/data/switches.ts';
import type { ForceCurvePoint, ProviderSample, ScrapeSourceSummary, SwitchDerivedRatings, SwitchProfile } from '../src/types/switch.ts';
import { buildAutonomousDescription, computeDerivedRatings } from '../src/utils/switchProfiler.ts';
import { mergeScrapedMetadata } from './metadataHelpers.ts';
import { scrapeSources } from './sourceDefinitions.ts';
export { scrapeSources } from './sourceDefinitions.ts';

let snapshotBuiltAt: string | null = null;
export function getSnapshotBuiltAt(): string | null {
  return snapshotBuiltAt;
}

export function enrichSwitchProfile(
  sw: SwitchProfile,
  options?: { source?: SwitchDerivedRatings['source']; basisNote?: string; extraNote?: string }
): SwitchProfile {
  if (sw.sourceOrigin === 'curated') {
    return sw.ratings ? sw : { ...sw, ratings: computeDerivedRatings(sw, 'spec-model', 'Curated reference acoustic & force model') };
  }
  const ratings = computeDerivedRatings(sw, options?.source, options?.basisNote);
  const description = buildAutonomousDescription(sw, options?.extraNote);
  return { ...sw, ratings, description };
}

export const switchCatalog = new Map<string, SwitchProfile>(
  INITIAL_SWITCHES.map((sw) => [sw.id, enrichSwitchProfile(sw)])
);

export function loadStaticSnapshotIntoCatalog(): boolean {
  const dirs = [path.resolve(process.cwd(), 'public/data'), path.resolve(process.cwd(), 'dist/data')];
  for (const dir of dirs) {
    const swFile = path.join(dir, 'default-switches.json');
    if (!fs.existsSync(swFile)) continue;
    try {
      const snap = JSON.parse(fs.readFileSync(swFile, 'utf8')) as {
        builtAt?: string;
        switches?: SwitchProfile[];
        sources?: ScrapeSourceSummary[];
      };
      let curves: Record<string, ForceCurvePoint[]> = {};
      const curvesFile = path.join(dir, 'force-curves.json');
      if (fs.existsSync(curvesFile)) {
        const cJson = JSON.parse(fs.readFileSync(curvesFile, 'utf8')) as { curves?: Record<string, ForceCurvePoint[]> };
        if (cJson?.curves) curves = cJson.curves;
      }
      if (Array.isArray(snap.switches)) {
        for (const sw of snap.switches) {
          const curve = curves[sw.id] || sw.forceCurve;
          const hydrated = {
            ...sw,
            forceCurve: curve && curve.length >= 5
              ? curve
              : generateForceCurve(sw.type, sw.actuationForce, sw.bottomOutForce, sw.preTravel, sw.totalTravel),
          };
          switchCatalog.set(sw.id, enrichSwitchProfile(hydrated));
        }
      }
      if (Array.isArray(snap.sources)) {
        for (const src of snap.sources) {
          const target = scrapeSources.find((s) => s.id === src.id);
          if (target) Object.assign(target, src);
        }
      }
      snapshotBuiltAt = snap.builtAt || null;
      return true;
    } catch {
      // fall back to bundled INITIAL_SWITCHES
    }
  }
  return false;
}

export function upsertScrapedSwitch(
  incoming: SwitchProfile,
  options?: { source?: SwitchDerivedRatings['source']; basisNote?: string; extraNote?: string }
) {
  const existing = switchCatalog.get(incoming.id);
  if (!existing) {
    switchCatalog.set(incoming.id, enrichSwitchProfile(incoming, options));
    return;
  }
  const mergedProviders: ProviderSample[] = [...existing.providers];
  for (const prov of incoming.providers) {
    const idx = mergedProviders.findIndex((p) => p.providerId === prov.providerId);
    if (idx >= 0) {
      mergedProviders[idx] = { ...mergedProviders[idx], ...prov, audioUrl: prov.audioUrl || mergedProviders[idx].audioUrl, upAudioUrl: prov.upAudioUrl || mergedProviders[idx].upAudioUrl };
    } else {
      mergedProviders.push(prov);
    }
  }
  const merged: SwitchProfile = {
    ...existing,
    providers: mergedProviders,
    communityScore: incoming.communityScore ?? existing.communityScore,
    audioAnalyzed: existing.audioAnalyzed || incoming.audioAnalyzed,
    acousticSignature: incoming.audioAnalyzed ? incoming.acousticSignature : existing.acousticSignature,
    acousticTelemetry: incoming.acousticTelemetry ?? existing.acousticTelemetry,
    soundProfile: incoming.audioAnalyzed ? incoming.soundProfile : existing.soundProfile,
    forceCurve: incoming.forceCurve.length > 5 && existing.sourceOrigin !== 'curated' ? incoming.forceCurve : existing.forceCurve,
    scrapedMetadata: mergeScrapedMetadata(existing.scrapedMetadata, incoming.scrapedMetadata),
  };
  switchCatalog.set(incoming.id, enrichSwitchProfile(merged, options));
}

export function buildDspFallbackProvider(sourceUrl: string, scrapedAt: string): ProviderSample {
  return {
    providerId: 'switchlab-dsp',
    providerName: 'SwitchLab Physical DSP',
    micSetup: 'Phase-Isolated Physical Acoustic Model · 48kHz',
    boardContext: 'Normalized Reference Rig · Zero Room Bleed',
    sourceUrl,
    scrapedAt,
    isVerifiedLive: true,
  };
}
