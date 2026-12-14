import { scrapeSources } from './catalog.ts';
import { scrapeAudioPackCollection } from './scrapersAudioPacks.ts';
import { scrapeKeyboardBuilderRepo, scrapeSwitchDbRepo } from './scrapersCore.ts';
import { scrapeSwitchesDbArchive } from './scrapersSwitchesDb.ts';
import { scrapeThereminGoatCurves, scrapeThereminGoatScores } from './scrapersTheremin.ts';

const WAYCLICK_EXCLUDED = /^(?:voice_demo|animalese|animal_crossing|cry_of_fear|osu|rosenclick|sine_bumps|trails_in_the_sky|minimal_tick|audio_pack_1|mouse)/i;

export async function runSourceScrape(target: string): Promise<{ sourceId: string; ok: boolean; count: number; error?: string }> {
  const sourceMeta = scrapeSources.find((s) => s.id === target);
  if (!sourceMeta) return { sourceId: target, ok: false, count: 0, error: 'Unknown source' };
  sourceMeta.unlocked = true;
  sourceMeta.status = 'syncing';
  try {
    let count = 0;
    if (target === 'theremingoat-scores') count = await scrapeThereminGoatScores();
    else if (target === 'switchdb') count = await scrapeSwitchDbRepo();
    else if (target === 'theremingoat') count = await scrapeThereminGoatCurves(300, 64);
    else if (target === 'mechvibes') {
      count = await scrapeAudioPackCollection({
        ownerRepo: 'hainguyents13/mechvibes',
        basePrefix: 'src/audio',
        providerId: 'mechvibes-pack',
        providerName: 'Mechvibes Official',
        origin: 'scraped-mechvibes',
        idPrefix: 'mv',
      });
    } else if (target === 'switchesdb-curves') count = await scrapeSwitchesDbArchive();
    else if (target === 'keyboard-builder') count = await scrapeKeyboardBuilderRepo();
    else if (target === 'monkeysounds') {
      count = await scrapeAudioPackCollection({
        ownerRepo: 'NSTechBytes/MonkeySounds',
        basePrefix: 'Sounds/Keyboard/Default',
        providerId: 'monkeysounds-pack',
        providerName: 'MonkeySounds WAV',
        origin: 'scraped-monkeysounds',
        idPrefix: 'ms',
        excludedFolders: /^(?:ios|opera-gx)$/i,
      });
    } else if (target === 'klinkmac') {
      count = await scrapeAudioPackCollection({
        ownerRepo: 'rockykusuma/klinkmac',
        basePrefix: 'KlinkMac/Resources/Packs',
        providerId: 'klinkmac-pack',
        providerName: 'KlinkMac Dual-Stroke',
        origin: 'scraped-klinkmac',
        idPrefix: 'km',
      });
    } else if (target === 'mechsim') {
      count = await scrapeAudioPackCollection({
        ownerRepo: 'cjlangan/MechSim',
        basePrefix: 'audio',
        providerId: 'mechsim-pack',
        providerName: 'MechSim Community',
        origin: 'scraped-mechsim',
        idPrefix: 'msim',
      });
    } else if (target === 'wayclick') {
      count = await scrapeAudioPackCollection({
        ownerRepo: 'dusklinux/wayclick_soundpacks',
        basePrefix: '',
        providerId: 'wayclick-pack',
        providerName: 'Wayclick Switch Packs',
        origin: 'scraped-wayclick',
        idPrefix: 'wc',
        excludedFolders: WAYCLICK_EXCLUDED,
      });
    }

    sourceMeta.status = 'synced';
    sourceMeta.itemsCount = count;
    sourceMeta.lastSyncedAt = new Date().toISOString();
    return { sourceId: target, ok: true, count };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Upstream scrape failed';
    sourceMeta.status = 'error';
    sourceMeta.note = `Fallback active (${message})`;
    return { sourceId: target, ok: false, count: 0, error: message };
  }
}

export async function warmupPublicSources() {
  const defaults = scrapeSources.filter((s) => s.tier === 'default').map((s) => s.id);
  await Promise.allSettled(defaults.map((id) => runSourceScrape(id)));
}
