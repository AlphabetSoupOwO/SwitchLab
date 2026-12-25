import type { ProviderSample, SwitchProfile } from '../src/types/switch.ts';
import { collectMergedVariantSpecs, mergeVariantSpecs } from '../src/utils/switchVariants.ts';
import {
  inferAcousticSignature,
  inferEstimatedPrice,
  inferSoundProfile,
  inferSpringSpec,
} from './inference.ts';
import { mergeScrapedMetadata } from './metadataHelpers.ts';

function isGenericStem(val?: string): boolean {
  return !val || val === 'Unspecified' || val === 'POM';
}

function isGenericTop(val?: string): boolean {
  return !val || val === 'Unspecified' || val === 'Polycarbonate';
}

function isGenericBottom(val?: string): boolean {
  return !val || val === 'Unspecified' || val === 'Standard Nylon';
}

function mergeProvidersList(existing: ProviderSample[], incomingList: ProviderSample[], lockExistingMeta = false): ProviderSample[] {
  const merged = [...existing];
  for (const prov of incomingList) {
    const idx = merged.findIndex((p) => p.providerId === prov.providerId);
    if (idx >= 0) {
      const cur = merged[idx];
      merged[idx] = lockExistingMeta
        ? {
            ...cur,
            audioUrl: cur.audioUrl || prov.audioUrl,
            upAudioUrl: cur.upAudioUrl || prov.upAudioUrl,
          }
        : {
            ...cur,
            providerName: cur.providerName || prov.providerName,
            micSetup: cur.micSetup || prov.micSetup,
            boardContext: cur.boardContext || prov.boardContext,
            sourceUrl: cur.sourceUrl || prov.sourceUrl,
            scrapedAt: cur.scrapedAt || prov.scrapedAt,
            isVerifiedLive: Boolean(cur.isVerifiedLive || prov.isVerifiedLive),
            audioUrl: cur.audioUrl || prov.audioUrl,
            upAudioUrl: cur.upAudioUrl || prov.upAudioUrl,
          };
    } else {
      merged.push(prov);
    }
  }
  return merged;
}

export function mergeScrapedSwitchProfiles(existing: SwitchProfile, incoming: SwitchProfile): SwitchProfile {
  const existingIsCurated = existing.sourceOrigin === 'curated';
  const providers = mergeProvidersList(existing.providers, incoming.providers, existingIsCurated);
  const scrapedMetadata = mergeScrapedMetadata(existing.scrapedMetadata, incoming.scrapedMetadata);

  const mergedVariants = mergeVariantSpecs(existing.mergedVariants, collectMergedVariantSpecs(existing, [incoming]));

  if (existingIsCurated) {
    const curatedMeta = scrapedMetadata
      ? {
          ...scrapedMetadata,
          csvSourceFormat: existing.scrapedMetadata?.csvSourceFormat,
          csvPointCount: existing.scrapedMetadata?.csvPointCount,
        }
      : undefined;
    return {
      ...existing,
      providers,
      mergedVariants,
      communityScore: existing.communityScore,
      scrapedMetadata: curatedMeta,
    };
  }

  const incomingCsvPts = incoming.scrapedMetadata?.csvSourceFormat === 'csv-measured'
    ? (incoming.scrapedMetadata.csvPointCount || incoming.forceCurve.length)
    : 0;
  const existingCsvPts = existing.scrapedMetadata?.csvSourceFormat === 'csv-measured'
    ? (existing.scrapedMetadata.csvPointCount || existing.forceCurve.length)
    : 0;
  const incomingHasCsv = incomingCsvPts >= 6;
  const existingHasCsv = existingCsvPts >= 6;
  const incomingHasBetterCsv = incomingHasCsv && (!existingHasCsv || incomingCsvPts > existingCsvPts);
  const incomingIsSwitchDb = incoming.sourceOrigin === 'scraped-switchdb';
  const existingIsSwitchDb = existing.sourceOrigin === 'scraped-switchdb';
  const adoptMechanics = incomingHasBetterCsv || (!existingHasCsv && incomingIsSwitchDb);

  const type = adoptMechanics ? incoming.type : existing.type;
  const actuationForce = adoptMechanics ? incoming.actuationForce : existing.actuationForce;
  const bottomOutForce = adoptMechanics ? incoming.bottomOutForce : existing.bottomOutForce;
  const preTravel = adoptMechanics ? incoming.preTravel : existing.preTravel;
  const totalTravel = adoptMechanics ? incoming.totalTravel : existing.totalTravel;
  const forceCurve =
    incomingHasBetterCsv || (!existingHasCsv && incoming.forceCurve.length > existing.forceCurve.length && incoming.forceCurve.length > 5)
      ? incoming.forceCurve
      : existing.forceCurve;

  const canPreferSwitchDb = incomingIsSwitchDb && !existingIsSwitchDb;
  const stemMaterial =
    !isGenericStem(incoming.stemMaterial) && (isGenericStem(existing.stemMaterial) || canPreferSwitchDb)
      ? incoming.stemMaterial
      : existing.stemMaterial;
  const topHousing =
    !isGenericTop(incoming.topHousing) && (isGenericTop(existing.topHousing) || canPreferSwitchDb)
      ? incoming.topHousing
      : existing.topHousing;
  const bottomHousing =
    !isGenericBottom(incoming.bottomHousing) && (isGenericBottom(existing.bottomHousing) || canPreferSwitchDb)
      ? incoming.bottomHousing
      : existing.bottomHousing;

  const factoryLubed = existing.factoryLubed || incoming.factoryLubed;
  const mountPins = incomingIsSwitchDb && incoming.mountPins ? incoming.mountPins : existing.mountPins;
  const audioAnalyzed = existing.audioAnalyzed || incoming.audioAnalyzed;
  const acousticTelemetry = incoming.audioAnalyzed
    ? incoming.acousticTelemetry
    : existing.audioAnalyzed
      ? existing.acousticTelemetry
      : existing.acousticTelemetry ?? incoming.acousticTelemetry;

  const rawR2 = typeof scrapedMetadata?.rawSpecFields?.['curve.linearityR2'] === 'number'
    ? scrapedMetadata.rawSpecFields['curve.linearityR2']
    : undefined;
  const acousticSignature = incoming.audioAnalyzed
    ? incoming.acousticSignature
    : existing.audioAnalyzed
      ? existing.acousticSignature
      : inferAcousticSignature(type, bottomOutForce, existing.name, {
          topHousing,
          bottomHousing,
          stemMaterial,
          totalTravel,
          preTravel,
          factoryLubed,
          tactileDropPct: rawR2 !== undefined && type === 'tactile' ? 18 : undefined,
        });

  const soundProfile = incoming.audioAnalyzed
    ? incoming.soundProfile
    : existing.audioAnalyzed
      ? existing.soundProfile
      : inferSoundProfile(type, acousticSignature);

  const springSpec = adoptMechanics ? inferSpringSpec(existing.name, bottomOutForce) : existing.springSpec;
  const pricePerSwitchUsd = inferEstimatedPrice(existing.name, existing.brand, stemMaterial, bottomHousing);

  const preservedMetadata = existingHasCsv && !incomingHasBetterCsv
    ? {
        ...(scrapedMetadata || {}),
        sourceRepos: scrapedMetadata?.sourceRepos || [],
        csvSourceFormat: 'csv-measured' as const,
        csvPointCount: existing.scrapedMetadata?.csvPointCount ?? existingCsvPts,
      }
    : scrapedMetadata;

  return {
    ...existing,
    type,
    actuationForce,
    bottomOutForce,
    preTravel,
    totalTravel,
    springSpec,
    mountPins,
    mergedVariants,
    stemMaterial,
    topHousing,
    bottomHousing,
    factoryLubed,
    forceCurve,
    providers,
    communityScore: existing.communityScore ?? incoming.communityScore,
    audioAnalyzed,
    acousticSignature,
    acousticTelemetry,
    soundProfile,
    pricePerSwitchUsd,
    scrapedMetadata: preservedMetadata,
  };
}
