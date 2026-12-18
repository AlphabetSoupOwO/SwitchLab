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

const OWNER_REPO_RE = /^[a-zA-Z0-9-]{1,39}\/[a-zA-Z0-9._-]{1,100}$/;
const SAFE_BRANCH_RE = /^[a-zA-Z0-9._/-]{1,80}$/;
const MAX_TREE_ENTRIES = 15_000;

function isSafeRepoPath(rawPath: unknown): rawPath is string {
  if (typeof rawPath !== 'string') return false;
  if (!rawPath || rawPath.length > 260) return false;
  if (/[\u0000-\u001f\u007f\\?#]/.test(rawPath) || rawPath.startsWith('/') || rawPath.includes('://')) return false;
  const segs = rawPath.split('/');
  return segs.every((seg) => seg.length > 0 && seg !== '.' && seg !== '..');
}

function isSafeBranchName(branch: string): boolean {
  return SAFE_BRANCH_RE.test(branch) && !branch.includes('..') && !branch.startsWith('/') && !branch.endsWith('/');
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
        const tree: GitTreeEntry[] = [];
        for (const f of data.files) {
          if (tree.length >= MAX_TREE_ENTRIES) break;
          const normalized = typeof f?.name === 'string' ? f.name.replace(/^\/+/, '') : '';
          if (isSafeRepoPath(normalized)) {
            tree.push({ path: normalized, type: 'blob' });
          }
        }
        if (tree.length > 0) return { branch, tree };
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
    const candidateBranch = branchMatch?.[1] || 'main';
    const branch = isSafeBranchName(candidateBranch) ? candidateBranch : 'main';
    const data = (await fetchJsonSafe(
      `https://github.com/${ownerRepo}/tree-list/${oidMatch[1]}`,
      12000
    )) as { paths?: string[] };
    if (!Array.isArray(data?.paths)) return null;
    const tree: GitTreeEntry[] = [];
    for (const p of data.paths) {
      if (tree.length >= MAX_TREE_ENTRIES) break;
      if (isSafeRepoPath(p)) tree.push({ path: p, type: 'blob' });
    }
    if (tree.length === 0) return null;
    return { branch, tree };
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
  if (!OWNER_REPO_RE.test(ownerRepo) || ownerRepo.includes('..')) {
    throw new Error('Invalid repository identifier.');
  }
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
