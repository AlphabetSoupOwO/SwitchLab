import { generateForceCurve } from '../src/data/switches.ts';
import { buildDspFallbackProvider, upsertScrapedSwitch } from './catalog.ts';
import { inferAcousticSignature, inferEstimatedPrice, inferHardwareSpecs, inferMountPins, inferSoundProfile, inferSpringSpec, inferSwitchType, pickVisualColors } from './inference.ts';
import { buildJsDelivrFileUrl } from '../src/utils/cdnUrl.ts';
import { fetchJsonSafe, fetchRepoTree, sanitizeText, slugifyId } from './security.ts';

export async function scrapeKeyboardBuilderRepo(): Promise<number> {
  const { branch, tree } = await fetchRepoTree('rw3iss/keyboard-builder');
  const files = tree.filter((e) => e.type === 'blob' && e.path.startsWith('data/switches/') && e.path.endsWith('.json'));
  const nowIso = new Date().toISOString();
  const srcUrl = 'https://github.com/rw3iss/keyboard-builder';
  let count = 0;

  await Promise.all(
    files.map(async (file) => {
      try {
        const cdnUrl = buildJsDelivrFileUrl('rw3iss/keyboard-builder', branch, file.path);
        const familyRaw = await fetchJsonSafe(cdnUrl, 5000);
        if (!familyRaw || typeof familyRaw !== 'object' || Array.isArray(familyRaw)) return;
        const family = familyRaw as Record<string, unknown>;
        const variants = Array.isArray(family.variants) ? (family.variants as Record<string, unknown>[]).slice(0, 60) : [family];
        const brand = sanitizeText(family.manufacturer || 'Community', 40);
        for (const v of variants) {
          if (!v || typeof v !== 'object' || Array.isArray(v)) continue;
          const name = sanitizeText(v.name || family.name || '', 60);
          if (!name) continue;
          const type = v?.clicky ? 'clicky' : v?.tactile ? 'tactile' : inferSwitchType(sanitizeText(family?.type || '', 24), name);
          const specs = inferHardwareSpecs(name, type, {
            actuation_force: v?.actuationForce ?? family?.actuationForce,
            pre_travel: family?.activationDistance,
            total_travel: family?.travelDistance,
          });
          const sig = inferAcousticSignature(type, specs.bottomOutForce, name, specs);
          upsertScrapedSwitch({
            id: slugifyId(name),
            name,
            brand,
            type,
            ...specs,
            springSpec: inferSpringSpec(name, specs.bottomOutForce),
            mountPins: inferMountPins(name, family),
            soundProfile: inferSoundProfile(type, sig),
            description: '',
            colors: pickVisualColors(name, type),
            forceCurve: generateForceCurve(type, specs.actuationForce, specs.bottomOutForce, specs.preTravel, specs.totalTravel),
            acousticSignature: sig,
            pricePerSwitchUsd: inferEstimatedPrice(name, brand, specs.stemMaterial, specs.bottomHousing),
            providers: [
              { providerId: 'keybumps-studio', providerName: 'Keyboard Builder Specs', micSetup: 'Hardware Spec Catalog', boardContext: sanitizeText(family?.profile || 'MX', 32), sourceUrl: srcUrl, scrapedAt: nowIso, isVerifiedLive: true },
              buildDspFallbackProvider(srcUrl, nowIso),
            ],
            sourceOrigin: 'scraped-keyboardbuilder',
            scrapedMetadata: {
              sourceRepos: [{ sourceId: 'keyboard-builder', sourceName: 'Keyboard Builder Hardware DB', repoUrl: srcUrl, filePath: file.path, scrapedAt: nowIso }],
              rawSpecFields: { family: sanitizeText(family?.name || '', 40), profile: sanitizeText(family?.profile || 'MX', 20) },
            },
          });
          count += 1;
        }
      } catch {
        // skip invalid family json
      }
    })
  );
  return count;
}
