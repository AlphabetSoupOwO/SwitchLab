import { generateForceCurve } from '../src/data/switches.ts';
import type { SwitchProfile } from '../src/types/switch.ts';
import { buildDspFallbackProvider, upsertScrapedSwitch } from './catalog.ts';
import { inferAcousticSignature, inferEstimatedPrice, inferHardwareSpecs, inferMountPins, inferSoundProfile, inferSpringSpec, inferSwitchType, pickVisualColors } from './inference.ts';
import { buildJsDelivrFileUrl } from '../src/utils/cdnUrl.ts';
import { fetchRepoTree, fetchTextSafe, sanitizeText, slugifyId } from './security.ts';

function parseSwitchDbTs(tsText: string, filePath: string, nowIso: string, srcUrl: string): SwitchProfile | null {
  const model = sanitizeText(tsText.match(/model:\s*['"`]([^'"`]+)['"`]/)?.[1] || '', 60);
  if (!model) return null;
  const pathParts = filePath.split('/');
  const rawBrand = sanitizeText(pathParts[2] || pathParts[3] || 'SwitchDB', 40).replace(/\b\w/g, (m) => m.toUpperCase());
  const fullName = model.toLowerCase().includes(rawBrand.toLowerCase()) ? model : `${rawBrand} ${model}`;
  const rawType = tsText.match(/type:\s*['"`]([^'"`]+)['"`]/)?.[1] || '';
  const type = inferSwitchType(rawType, fullName);

  const actMatch = tsText.match(/actuation:\s*Force\.Gram\(\s*(\d+(?:\.\d+)?)/);
  const botMatch = tsText.match(/bottom:\s*Force\.Gram\(\s*(\d+(?:\.\d+)?)/);
  const preMatch = tsText.match(/pre:\s*Travel\.Millimeter\(\s*(\d+(?:\.\d+)?)/);
  const totMatch = tsText.match(/total:\s*Travel\.Millimeter\(\s*(\d+(?:\.\d+)?)/);
  const stemMat = tsText.match(/stem:[\s\S]*?Material\.([A-Za-z0-9_]+)/)?.[1];
  const upperMat = tsText.match(/upper:\s*Material\.([A-Za-z0-9_]+)/)?.[1];
  const lowerMat = tsText.match(/lower:\s*Material\.([A-Za-z0-9_]+)/)?.[1];
  const hexColor = tsText.match(/stem:[\s\S]*?Color\.[A-Za-z]+\(\s*['"](#[0-9a-fA-F]{6})['"]/)?.[1];
  const lubed = /lubrication:\s*['"`](factory|hand)['"`]/.test(tsText);
  const pins = /mount:\s*['"`]3pin['"`]/.test(tsText) ? '3-pin' : '5-pin';

  const specs = inferHardwareSpecs(fullName, type, {
    actuation_force: actMatch ? Number(actMatch[1]) : undefined,
    bottom_out_force: botMatch ? Number(botMatch[1]) : undefined,
    pre_travel: preMatch ? Number(preMatch[1]) : undefined,
    total_travel: totMatch ? Number(totMatch[1]) : undefined,
    stem: stemMat,
    top_housing: upperMat,
    bottom_housing: lowerMat,
    factory_lubed: lubed,
  });
  const sig = inferAcousticSignature(type, specs.bottomOutForce, fullName, specs);
  const colors = pickVisualColors(fullName, type);
  if (hexColor) colors.stem = hexColor;

  return {
    id: slugifyId(fullName),
    name: fullName,
    brand: rawBrand,
    type,
    ...specs,
    springSpec: inferSpringSpec(fullName, specs.bottomOutForce),
    mountPins: pins || inferMountPins(fullName),
    soundProfile: inferSoundProfile(type, sig),
    description: '',
    colors,
    forceCurve: generateForceCurve(type, specs.actuationForce, specs.bottomOutForce, specs.preTravel, specs.totalTravel),
    acousticSignature: sig,
    pricePerSwitchUsd: inferEstimatedPrice(fullName, rawBrand, specs.stemMaterial, specs.bottomHousing),
    providers: [
      {
        providerId: 'keybumps-studio',
        providerName: 'SwitchDB Spec Archive',
        micSetup: 'Polymer-Aware Acoustic Spec Model',
        boardContext: `${specs.topHousing} / ${specs.bottomHousing} · ${specs.stemMaterial} Stem`,
        sourceUrl: srcUrl,
        scrapedAt: nowIso,
        isVerifiedLive: true,
      },
      buildDspFallbackProvider(srcUrl, nowIso),
    ],
    sourceOrigin: 'scraped-switchdb',
    scrapedMetadata: {
      sourceRepos: [{ sourceId: 'switchdb', sourceName: 'SwitchDB Community Archive', repoUrl: srcUrl, filePath, scrapedAt: nowIso }],
      rawSpecFields: {
        'switchdb.model': model,
        'switchdb.stemMaterial': specs.stemMaterial,
        'switchdb.upperHousing': specs.topHousing,
        'switchdb.lowerHousing': specs.bottomHousing,
        'switchdb.lubrication': lubed ? 'factory' : 'none',
      },
    },
  };
}

export async function scrapeSwitchDbRepo(): Promise<number> {
  const { branch, tree } = await fetchRepoTree('skwee357/switchdb');
  const tsEntries = tree.filter(
    (e) => e.type === 'blob' && e.path.startsWith('src/switches/') && e.path.endsWith('.ts') && !e.path.endsWith('index.ts')
  );
  const nowIso = new Date().toISOString();
  const srcUrl = 'https://github.com/skwee357/switchdb';
  let count = 0;

  for (let i = 0; i < tsEntries.length; i += 20) {
    await Promise.all(
      tsEntries.slice(i, i + 20).map(async (entry) => {
        const cdnUrl = buildJsDelivrFileUrl('skwee357/switchdb', branch, entry.path);
        try {
          const tsText = await fetchTextSafe(cdnUrl, 'text/plain', 5000);
          const parsed = parseSwitchDbTs(tsText, entry.path, nowIso, srcUrl);
          if (parsed) {
            upsertScrapedSwitch(parsed, { source: 'spec-model', basisNote: `SwitchDB TypeScript DSL (${parsed.stemMaterial} / ${parsed.bottomHousing})` });
            count += 1;
          }
        } catch {
          // skip invalid entry
        }
      })
    );
  }
  return count;
}

export { scrapeKeyboardBuilderRepo } from './scrapersKeyboardBuilder.ts';
