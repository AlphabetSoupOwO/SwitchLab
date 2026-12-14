import fs from 'fs';
import path from 'path';

export interface GitTreeEntry {
  path: string;
  type: 'blob' | 'tree';
}

export interface RepoTreeSnapshot {
  branch: string;
  tree: GitTreeEntry[];
}

interface JsDelivrFlatFile {
  name: string;
}

let cachedStaticTrees: Record<string, RepoTreeSnapshot> | null = null;

export function clearStaticTreeCache() {
  cachedStaticTrees = null;
}

function readStaticRepoTrees(): Record<string, RepoTreeSnapshot> {
  if (cachedStaticTrees) return cachedStaticTrees;
  const candidates = [
    path.resolve(process.cwd(), 'server/data/repo-trees.json'),
    path.resolve(process.cwd(), 'public/data/repo-trees.json'),
    path.resolve(process.cwd(), 'dist/data/repo-trees.json'),
  ];
  for (const filePath of candidates) {
    try {
      if (!fs.existsSync(filePath)) continue;
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as { trees?: Record<string, RepoTreeSnapshot> };
      if (parsed?.trees && typeof parsed.trees === 'object') {
        cachedStaticTrees = parsed.trees;
        return cachedStaticTrees;
      }
    } catch {
      // ignore malformed cache and fall back to live CDN resolution
    }
  }
  cachedStaticTrees = {};
  return cachedStaticTrees;
}

async function fetchJsDelivrFlatTree(
  ownerRepo: string,
  fetchJsonSafe: (url: string, timeoutMs?: number) => Promise<unknown>
): Promise<RepoTreeSnapshot | null> {
  for (const branch of ['main', 'master']) {
    try {
      const data = (await fetchJsonSafe(
        `https://data.jsdelivr.com/v1/package/gh/${ownerRepo}@${branch}/flat`,
        7000
      )) as { files?: JsDelivrFlatFile[] };
      if (Array.isArray(data?.files) && data.files.length > 0) {
        return {
          branch,
          tree: data.files
            .map((f) => ({ path: f.name.replace(/^\/+/, ''), type: 'blob' as const }))
            .filter((f) => f.path.length > 0),
        };
      }
    } catch {
      // jsDelivr rejects >50MB repos or non-matching branch
    }
  }
  return null;
}

async function fetchGithubHtmlTreeList(
  ownerRepo: string,
  fetchTextSafe: (url: string, accept?: string, timeoutMs?: number) => Promise<string>,
  fetchJsonSafe: (url: string, timeoutMs?: number) => Promise<unknown>
): Promise<RepoTreeSnapshot | null> {
  try {
    const html = await fetchTextSafe(`https://github.com/${ownerRepo}`, 'text/html', 9000);
    const oidMatch = html.match(/"currentOid":"([a-f0-9]{40})"/);
    if (!oidMatch) return null;
    const branchMatch = html.match(/"defaultBranch":"([^"]+)"/) || html.match(/\/tree\/([^/"']+)/);
    const branch = branchMatch?.[1] || 'main';
    const data = (await fetchJsonSafe(
      `https://github.com/${ownerRepo}/tree-list/${oidMatch[1]}`,
      12000
    )) as { paths?: string[] };
    if (!Array.isArray(data?.paths)) return null;
    return {
      branch,
      tree: data.paths.map((p) => ({ path: p, type: 'blob' as const })),
    };
  } catch {
    return null;
  }
}

export async function fetchRepoTreeRateLimitFree(
  ownerRepo: string,
  fetchTextSafe: (url: string, accept?: string, timeoutMs?: number) => Promise<string>,
  fetchJsonSafe: (url: string, timeoutMs?: number) => Promise<unknown>,
  options?: { bypassStaticCache?: boolean }
): Promise<RepoTreeSnapshot> {
  if (!options?.bypassStaticCache && process.env.SWITCHLAB_BYPASS_TREE_CACHE !== '1') {
    const staticTrees = readStaticRepoTrees();
    const cached = staticTrees[ownerRepo];
    if (cached?.tree?.length > 0) return cached;
  }

  const fromCdn = await fetchJsDelivrFlatTree(ownerRepo, fetchJsonSafe);
  if (fromCdn && fromCdn.tree.length > 0) return fromCdn;

  const fromHtmlTree = await fetchGithubHtmlTreeList(ownerRepo, fetchTextSafe, fetchJsonSafe);
  if (fromHtmlTree && fromHtmlTree.tree.length > 0) return fromHtmlTree;

  throw new Error(`Unable to resolve repository tree for ${ownerRepo} without GitHub API`);
}
