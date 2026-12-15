import fs from 'fs';
import path from 'path';
import { register } from 'tsx/esm/api';

register();
process.env.SWITCHLAB_BYPASS_TREE_CACHE = '1';

const REPO_LIST = [
  'ThereminGoat/switch-scores', 'skwee357/switchdb', 'ThereminGoat/force-curves',
  'hainguyents13/mechvibes', 'rw3iss/keyboard-builder', 'NSTechBytes/MonkeySounds',
  'rockykusuma/klinkmac', 'cjlangan/MechSim', 'dusklinux/wayclick_soundpacks',
];

function compactTree(ownerRepo, snap) {
  if (ownerRepo !== 'ThereminGoat/force-curves') return snap;
  const seenFolders = new Set();
  const filtered = [];
  for (const entry of snap.tree) {
    const folder = entry.path.split('/')[0];
    if (!folder || folder.startsWith('.') || !entry.path.includes('/')) continue;
    if (entry.path.toLowerCase().endsWith('.csv') || !seenFolders.has(folder)) {
      seenFolders.add(folder);
      filtered.push(entry);
    }
  }
  return { branch: snap.branch, tree: filtered };
}

function stripCurves(list, keepMeasured) {
  const curves = {};
  const switches = list.map((sw) => {
    const isMeasured = Boolean(sw.scrapedMetadata?.csvPointCount);
    if (Array.isArray(sw.forceCurve) && sw.forceCurve.length >= 5) {
      if (keepMeasured && isMeasured) return sw;
      curves[sw.id] = sw.forceCurve;
    }
    return { ...sw, forceCurve: [] };
  });
  return { switches, curves };
}

function writeManifestFromSnapshot(manifestPath, defaultSwitchesPath) {
  try {
    const snap = JSON.parse(fs.readFileSync(defaultSwitchesPath, 'utf8'));
    const builtAt = snap?.builtAt || new Date().toISOString();
    const totalCount = Number(snap?.totalCount || snap?.switches?.length || 0);
    fs.writeFileSync(manifestPath, JSON.stringify({ builtAt, totalCount }));
  } catch {
    // ignore if snapshot unreadable
  }
}

async function main() {
  const outDir = path.resolve(process.cwd(), 'public/data');
  const extDir = path.join(outDir, 'extended');
  const serverDataDir = path.resolve(process.cwd(), 'server/data');
  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(extDir, { recursive: true });
  fs.mkdirSync(serverDataDir, { recursive: true });

  const defaultSwitchesPath = path.join(outDir, 'default-switches.json');
  const forceCurvesPath = path.join(outDir, 'force-curves.json');
  const manifestPath = path.join(outDir, 'manifest.json');
  const legacyPublicTrees = path.join(outDir, 'repo-trees.json');
  const repoTreesPath = path.join(serverDataDir, 'repo-trees.json');

  const forceRefresh = process.argv.includes('--refresh') || process.env.SYNC_DATASETS === '1';
  const hasAllStaticData =
    fs.existsSync(defaultSwitchesPath) &&
    fs.existsSync(forceCurvesPath) &&
    fs.existsSync(path.join(extDir, 'switchesdb-curves.json'));
  if (!forceRefresh && hasAllStaticData) {
    if (!fs.existsSync(manifestPath)) {
      writeManifestFromSnapshot(manifestPath, defaultSwitchesPath);
    }
    console.log('[sync-datasets] Using pre-built static snapshots in public/data/ (pass --refresh to re-scrape).');
    return;
  }

  const { scrapeSources, switchCatalog } = await import('../server/catalog.ts');
  const { runSourceScrape } = await import('../server/scrapersAudio.ts');
  const { fetchRepoTree } = await import('../server/security.ts');
  const { clearStaticTreeCache } = await import('../server/treeFetcher.ts');

  const builtAt = new Date().toISOString();
  console.log('[sync-datasets] Indexing GitHub repositories via jsDelivr / zero-API tree resolution...');

  const trees = {};
  await Promise.allSettled(
    REPO_LIST.map(async (repo) => {
      try {
        const snap = await fetchRepoTree(repo);
        trees[repo] = compactTree(repo, snap);
        console.log(`  ✓ ${repo} (${snap.branch}, ${trees[repo].tree.length} entries)`);
      } catch (err) {
        console.warn(`  ⚠ Skipped tree index for ${repo}: ${err instanceof Error ? err.message : String(err)}`);
      }
    })
  );

  if (Object.keys(trees).length > 0) {
    fs.writeFileSync(repoTreesPath, JSON.stringify({ builtAt, trees }));
    if (fs.existsSync(legacyPublicTrees)) fs.unlinkSync(legacyPublicTrees);
    delete process.env.SWITCHLAB_BYPASS_TREE_CACHE;
    clearStaticTreeCache();
  }

  const defaultIds = scrapeSources.filter((s) => s.tier === 'default').map((s) => s.id);
  const defResults = await Promise.allSettled(defaultIds.map((id) => runSourceScrape(id)));
  const defOk = defResults.filter((r) => r.status === 'fulfilled' && r.value.ok).length;

  if (defOk === 0 && fs.existsSync(defaultSwitchesPath)) {
    if (!fs.existsSync(manifestPath)) {
      writeManifestFromSnapshot(manifestPath, defaultSwitchesPath);
    }
    console.warn('[sync-datasets] Offline; keeping existing static snapshots.');
    return;
  }

  const defaultSnapshotSources = scrapeSources.map((s) => ({ ...s }));
  const { switches: defaultSwitches, curves } = stripCurves(Array.from(switchCatalog.values()), false);

  fs.writeFileSync(forceCurvesPath, JSON.stringify({ builtAt, count: Object.keys(curves).length, curves }));
  fs.writeFileSync(defaultSwitchesPath, JSON.stringify({
    builtAt, totalCount: defaultSwitches.length, sources: defaultSnapshotSources, switches: defaultSwitches,
  }));
  fs.writeFileSync(manifestPath, JSON.stringify({ builtAt, totalCount: defaultSwitches.length }));

  const extendedSources = scrapeSources.filter((s) => s.tier === 'extended');
  for (const src of extendedSources) {
    const res = await runSourceScrape(src.id);
    if (!res.ok) continue;
    const matched = Array.from(switchCatalog.values()).filter((sw) =>
      sw.scrapedMetadata?.sourceRepos?.some((r) => r.sourceId === src.id)
    );
    const compact = stripCurves(matched, true).switches;
    const shardPath = path.join(extDir, `${src.id}.json`);
    fs.writeFileSync(shardPath, JSON.stringify({ builtAt, sourceSummary: { ...src }, switches: compact }));
    const kb = Math.round(fs.statSync(shardPath).size / 1024);
    console.log(`  ✓ Extended shard ${src.id}.json (${compact.length} switches, ${kb}KB)`);
  }

  const swKb = Math.round(fs.statSync(defaultSwitchesPath).size / 1024);
  const fcKb = Math.round(fs.statSync(forceCurvesPath).size / 1024);
  console.log(`[sync-datasets] Wrote ${defaultSwitches.length} default switches (${swKb}KB) + ${Object.keys(curves).length} curves (${fcKb}KB)`);
}

main().catch((err) => {
  console.error('[sync-datasets] Snapshot failed:', err);
  process.exitCode = 1;
});
