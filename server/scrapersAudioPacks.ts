import { generateForceCurve } from '../src/data/switches.ts';
import type { ProviderSample, SwitchProfile } from '../src/types/switch.ts';
import { buildDspFallbackProvider, switchCatalog, upsertScrapedSwitch } from './catalog.ts';
import { inferAcousticSignature, inferEstimatedPrice, inferHardwareSpecs, inferMountPins, inferSoundProfile, inferSpringSpec, inferSwitchType, pickVisualColors } from './inference.ts';
import { buildJsDelivrFileUrl } from '../src/utils/cdnUrl.ts';
import { fetchJsonSafe, fetchRepoTree, sanitizeText, slugifyId } from './security.ts';
import { analyzeRemoteWavDetailed } from './wavAnalyzer.ts';

export interface AudioRepoSpec {
  ownerRepo: string;
  basePrefix: string;
  providerId: string;
  providerName: string;
  origin: SwitchProfile['sourceOrigin'];
  idPrefix: string;
  excludedFolders?: RegExp;
}

function pickDownAndUpAudio(files: string[]) {
  const down =
    files.find((p) => /(?:^|\/)(?:default-down|press\/generic[^/]*|press\/a|a|30|65|key|down|sound)\.(wav|mp3|ogg)$/i.test(p)) ||
    files.find((p) => !/(?:release|\/up\b|-up\.)/i.test(p)) ||
    files[0];
  const up = files.find((p) => /(?:release\/generic|default-up|-up\.|\/up\.)\.(wav|mp3|ogg)$/i.test(p));
  return { down, up };
}

export async function scrapeAudioPackCollection(spec: AudioRepoSpec): Promise<number> {
  const { branch, tree } = await fetchRepoTree(spec.ownerRepo);
  const nowIso = new Date().toISOString();
  const packMap = new Map<string, { audio: string[]; configPath?: string }>();
  const prefix = spec.basePrefix ? `${spec.basePrefix.replace(/\/+$/, '')}/` : '';

  for (const entry of tree) {
    if (entry.type !== 'blob') continue;
    if (prefix && !entry.path.startsWith(prefix)) continue;
    const rel = prefix ? entry.path.slice(prefix.length) : entry.path;
    const packFolder = rel.split('/')[0];
    if (!packFolder || packFolder.startsWith('.') || !rel.includes('/')) continue;
    if (spec.excludedFolders && spec.excludedFolders.test(packFolder)) continue;

    const cur = packMap.get(packFolder) || { audio: [] };
    if (/\.(wav|mp3|ogg)$/i.test(entry.path)) cur.audio.push(entry.path);
    else if (/(?:^|\/)(?:config|manifest)\.json$/i.test(entry.path)) cur.configPath = entry.path;
    if (cur.audio.length > 0 || cur.configPath) packMap.set(packFolder, cur);
  }

  const packs = Array.from(packMap.entries()).filter(([, d]) => d.audio.length > 0);
  const wavMap = new Map<string, Awaited<ReturnType<typeof analyzeRemoteWavDetailed>>>();
  const wavTargets = packs
    .map(([folder, data]) => ({ folder, down: pickDownAndUpAudio(data.audio).down }))
    .filter((t) => /\.wav$/i.test(t.down))
    .slice(0, 20);

  for (let i = 0; i < wavTargets.length; i += 8) {
    await Promise.all(
      wavTargets.slice(i, i + 8).map(async ({ folder, down }) => {
        const cdnUrl = buildJsDelivrFileUrl(spec.ownerRepo, branch, down);
        const res = await analyzeRemoteWavDetailed(cdnUrl, inferSwitchType('', folder));
        if (res) wavMap.set(folder, res);
      })
    );
  }

  let mapped = 0;
  for (const [packFolder, packData] of packs) {
    let displayTitle = sanitizeText(packFolder.replace(/[-_]+/g, ' '), 55).replace(/\b\w/g, (m) => m.toUpperCase());
    if (!displayTitle) continue;

    let { down: chosenAudio, up: upAudio } = pickDownAndUpAudio(packData.audio);
    let configKeysCount: number | undefined;
    if (packData.configPath) {
      try {
        const cfgUrl = buildJsDelivrFileUrl(spec.ownerRepo, branch, packData.configPath);
        const cfg = (await fetchJsonSafe(cfgUrl, 3000)) as Record<string, unknown>;
        if (typeof cfg?.name === 'string' && cfg.name.trim().length > 2) displayTitle = sanitizeText(cfg.name, 55);
        const defs = (cfg?.defines && typeof cfg.defines === 'object' ? cfg.defines : null) as Record<string, unknown> | null;
        if (defs) configKeysCount = Object.keys(defs).length;
      } catch { /* ignore config errors */ }
    }

    const cdnDownUrl = buildJsDelivrFileUrl(spec.ownerRepo, branch, chosenAudio);
    const cdnUpUrl = upAudio ? buildJsDelivrFileUrl(spec.ownerRepo, branch, upAudio) : undefined;
    const sourceUrl = `https://github.com/${spec.ownerRepo}/tree/${branch}/${(prefix + packFolder).split('/').map(encodeURIComponent).join('/')}`;
    const type = inferSwitchType('', displayTitle);
    const specs = inferHardwareSpecs(displayTitle, type);
    const wavDetailed = wavMap.get(packFolder) || null;
    const sig = wavDetailed?.signature || inferAcousticSignature(type, specs.bottomOutForce, displayTitle, specs);
    const extSet = Array.from(new Set(packData.audio.map((p) => p.split('.').pop()?.toUpperCase() || 'AUDIO')));

    const prov: ProviderSample = {
      providerId: spec.providerId,
      providerName: spec.providerName,
      micSetup: `${wavDetailed ? 'Analyzed' : 'Scraped'} Pack (${displayTitle}) · ${packData.audio.length} audio assets`,
      boardContext: `Public Sound Pack · ${spec.ownerRepo}`,
      audioUrl: cdnDownUrl,
      ...(cdnUpUrl ? { upAudioUrl: cdnUpUrl } : {}),
      sourceUrl,
      scrapedAt: nowIso,
      isVerifiedLive: true,
    };
    const scrapedMetadata = {
      sourceRepos: [{ sourceId: spec.origin.replace('scraped-', ''), sourceName: spec.providerName, repoUrl: sourceUrl, filePath: chosenAudio, scrapedAt: nowIso }],
      audioPackAssets: { packName: displayTitle, totalFiles: packData.audio.length, sampleFilenames: packData.audio.slice(0, 8).map((p) => p.split('/').pop() || p), configKeysCount, formatSummary: extSet.join(' / ') },
    };

    const id = slugifyId(packFolder);
    const titleSlug = slugifyId(displayTitle);
    const existingMatch = Array.from(switchCatalog.values()).find(
      (sw) => sw.id === id || sw.id === titleSlug || sw.name.toLowerCase() === displayTitle.toLowerCase()
    );
    const analyzeOpts = wavDetailed ? { source: 'audio-waveform' as const } : undefined;
    if (existingMatch) {
      upsertScrapedSwitch({
        ...existingMatch,
        audioAnalyzed: Boolean(wavDetailed) || existingMatch.audioAnalyzed,
        acousticSignature: wavDetailed ? sig : existingMatch.acousticSignature,
        acousticTelemetry: wavDetailed?.telemetry ?? existingMatch.acousticTelemetry,
        soundProfile: wavDetailed ? inferSoundProfile(existingMatch.type, sig) : existingMatch.soundProfile,
        providers: [prov],
        scrapedMetadata,
      }, analyzeOpts);
    } else {
      upsertScrapedSwitch({
        id: `${spec.idPrefix}-${id}`,
        name: displayTitle,
        brand: displayTitle.split(' ')[0] || 'Community',
        type,
        ...specs,
        springSpec: inferSpringSpec(displayTitle, specs.bottomOutForce),
        mountPins: inferMountPins(displayTitle),
        soundProfile: inferSoundProfile(type, sig),
        description: '',
        colors: pickVisualColors(displayTitle, type),
        forceCurve: generateForceCurve(type, specs.actuationForce, specs.bottomOutForce, specs.preTravel, specs.totalTravel),
        acousticSignature: sig,
        acousticTelemetry: wavDetailed?.telemetry,
        audioAnalyzed: Boolean(wavDetailed),
        pricePerSwitchUsd: inferEstimatedPrice(displayTitle, displayTitle.split(' ')[0] || 'Community', specs.stemMaterial, specs.bottomHousing),
        providers: [prov, buildDspFallbackProvider(sourceUrl, nowIso)],
        sourceOrigin: spec.origin,
        scrapedMetadata,
      }, analyzeOpts);
    }
    mapped += 1;
  }
  return mapped;
}
