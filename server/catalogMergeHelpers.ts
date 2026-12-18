import type { ProviderSample, SwitchProfile } from '../src/types/switch.ts';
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

function mergeProvidersList(existing: ProviderSample[], incomingList: ProviderSample[]): ProviderSample[] {
  const merged = [...existing];
  for (const prov of incomingList) {
    const idx = merged.findIndex((p) => p.providerId === prov.providerId);
    if (idx >= 0) {
      merged[idx] = {
        ...merged[idx],
        ...prov,
        audioUrl: prov.audioUrl || merged[idx].audioUrl,
        upAudioUrl: prov.upAudioUrl || merged[idx].upAudioUrl,
      };
    } else {
      merged.push(prov);
    }
  }
  return merged;
}

export function mergeScrapedSwitchProfiles(existing: SwitchProfile, incoming: SwitchProfile): SwitchProfile {
  const providers = mergeProvidersList(existing.providers, incoming.providers);
  const scrapedMetadata = mergeScrapedMetadata(existing.scrapedMetadata, incoming.scrapedMetadata);

  if (existing.sourceOrigin === 'curated') {
    return {
      ...existing,
      providers,
      communityScore: incoming.communityScore ?? existing.communityScore,
      scrapedMetadata,
    };
  }

  const incomingHasCsv = incoming.scrapedMetadata?.csvSourceFormat === 'csv-measured' && incoming.forceCurve.length >= 6;
  const existingHasCsv = existing.scrapedMetadata?.csvSourceFormat === 'csv-measured' && existing.forceCurve.length >= 6;
  const incomingIsSwitchDb = incoming.sourceOrigin === 'scraped-switchdb';
  const adoptMechanics = incomingHasCsv || (!existingHasCsv && incomingIsSwitchDb);

  const type = adoptMechanics ? incoming.type : existing.type;
  const actuationForce = adoptMechanics ? incoming.actuationForce : existing.actuationForce;
  const bottomOutForce = adoptMechanics ? incoming.bottomOutForce : existing.bottomOutForce;
  const preTravel = adoptMechanics ? incoming.preTravel : existing.preTravel;
  const totalTravel = adoptMechanics ? incoming.totalTravel : existing.totalTravel;
  const forceCurve =
    incomingHasCsv || (incoming.forceCurve.length > 5 && !existingHasCsv)
      ? incoming.forceCurve
      : existing.forceCurve;

  const stemMaterial =
    incomingIsSwitchDb || (isGenericStem(existing.stemMaterial) && !isGenericStem(incoming.stemMaterial))
      ? incoming.stemMaterial
      : existing.stemMaterial;
  const topHousing =
    incomingIsSwitchDb || (isGenericTop(existing.topHousing) && !isGenericTop(incoming.topHousing))
      ? incoming.topHousing
      : existing.topHousing;
  const bottomHousing =
    incomingIsSwitchDb || (isGenericBottom(existing.bottomHousing) && !isGenericBottom(incoming.bottomHousing))
      ? incoming.bottomHousing
      : existing.bottomHousing;

  const factoryLubed = existing.factoryLubed || incoming.factoryLubed;
  const mountPins = incomingIsSwitchDb ? incoming.mountPins : existing.mountPins;
  const audioAnalyzed = existing.audioAnalyzed || incoming.audioAnalyzed;
  const acousticTelemetry = incoming.audioAnalyzed
    ? incoming.acousticTelemetry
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

  return {
    ...existing,
    type,
    actuationForce,
    bottomOutForce,
    preTravel,
    totalTravel,
    springSpec,
    mountPins,
    stemMaterial,
    topHousing,
    bottomHousing,
    factoryLubed,
    forceCurve,
    providers,
    communityScore: incoming.communityScore ?? existing.communityScore,
    audioAnalyzed,
    acousticSignature,
    acousticTelemetry,
    soundProfile,
    pricePerSwitchUsd,
    scrapedMetadata,
  };
}
