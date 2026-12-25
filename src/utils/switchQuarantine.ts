import type { QuarantineReason, SwitchProfile } from '../types/switch';
import {
  buildAnomalyDistributions,
  scoreSwitchAnomaly,
  type AnomalyDistributions,
  type AnomalySignal,
} from './switchAnomalyScorer.ts';
import {
  evaluateQuarantineDealbreaker,
  QUARANTINE_REASON_LABELS,
  QUARANTINE_REASON_ORDER,
  type QuarantineInfo as BaseQuarantineInfo,
} from './switchQuarantineRules.ts';

export {
  DEALBREAKER_THRESHOLDS,
  EXPLICIT_SOURCE_QUARANTINE,
  QUARANTINE_REASON_LABELS,
  QUARANTINE_REASON_ORDER,
} from './switchQuarantineRules.ts';

export interface QuarantineInfo extends BaseQuarantineInfo {
  anomalyScore: number;
  rawAnomalyScore: number;
  signals: AnomalySignal[];
}

export const QUARANTINE_LABEL = 'Quarantined · DSP-first';
export const QUARANTINE_SHORT_LABEL = 'DSP-first';
export const QUARANTINE_REASON =
  'Quarantined for a dealbreaker or severe multi-signal anomaly (DSP-first playback). Excluded from default browsing, filters, sorting, default Compare slots, Surprise, Random Mix, and Blind Test.';

const DIST_CACHE = new WeakMap<SwitchProfile[], AnomalyDistributions>();
const EVAL_CACHE = new WeakMap<SwitchProfile, { distRef: AnomalyDistributions | null; info: QuarantineInfo | null }>();
let activeDist: AnomalyDistributions | null = null;

function resolveDist(catalog?: SwitchProfile[]): AnomalyDistributions | undefined {
  if (catalog) {
    let dist = DIST_CACHE.get(catalog);
    if (!dist) {
      dist = buildAnomalyDistributions(catalog);
      DIST_CACHE.set(catalog, dist);
    }
    activeDist = dist;
    return dist;
  }
  return activeDist ?? undefined;
}

export function calibrateQuarantinePool(catalog: SwitchProfile[]): AnomalyDistributions {
  return resolveDist(catalog)!;
}

export function getQuarantineInfo(sw: SwitchProfile, catalog?: SwitchProfile[]): QuarantineInfo | null {
  const dist = resolveDist(catalog) ?? null;
  const cached = EVAL_CACHE.get(sw);
  if (cached && cached.distRef === dist) return cached.info;

  const dealbreaker = evaluateQuarantineDealbreaker(sw);
  let info: QuarantineInfo | null = null;
  if (dealbreaker) {
    info = { reason: dealbreaker.reason, detail: dealbreaker.detail, anomalyScore: 100, rawAnomalyScore: 100, signals: [] };
  } else {
    const scored = scoreSwitchAnomaly(sw, dist ?? undefined);
    if (scored.quarantined && scored.primaryReason) {
      const topDetail = scored.signals
        .slice()
        .sort((a, b) => b.points - a.points)
        .slice(0, 2)
        .map((s) => s.detail)
        .join(' ');
      info = {
        reason: scored.primaryReason,
        detail: topDetail || QUARANTINE_REASON_LABELS[scored.primaryReason],
        anomalyScore: scored.score,
        rawAnomalyScore: scored.rawScore,
        signals: scored.signals,
      };
    }
  }
  EVAL_CACHE.set(sw, { distRef: dist, info });
  return info;
}

export function isQuarantinedSwitch(sw: SwitchProfile, catalog?: SwitchProfile[]): boolean {
  return getQuarantineInfo(sw, catalog) !== null;
}

export function excludeQuarantinedSwitches(switches: SwitchProfile[]): SwitchProfile[] {
  resolveDist(switches);
  return switches.filter((sw) => !isQuarantinedSwitch(sw));
}

export function partitionQuarantinedSwitches(switches: SwitchProfile[]): {
  active: SwitchProfile[];
  quarantined: SwitchProfile[];
} {
  resolveDist(switches);
  const active: SwitchProfile[] = [];
  const quarantined: SwitchProfile[] = [];
  for (let i = 0; i < switches.length; i++) {
    const sw = switches[i];
    if (isQuarantinedSwitch(sw)) quarantined.push(sw);
    else active.push(sw);
  }
  return { active, quarantined };
}

export interface FlaggedSwitchAuditEntry {
  id: string;
  name: string;
  reason: QuarantineReason;
  score: number;
  detail: string;
}

export interface QuarantineReasonSummary {
  totalQuarantined: number;
  byReason: Record<QuarantineReason, number>;
  entries: Array<{ reason: QuarantineReason; label: string; count: number }>;
  topFlagged: FlaggedSwitchAuditEntry[];
}

export function summarizeQuarantineReasons(switches: SwitchProfile[], topLimit = 15): QuarantineReasonSummary {
  const dist = resolveDist(switches);
  const byReason = {} as Record<QuarantineReason, number>;
  for (const r of QUARANTINE_REASON_ORDER) byReason[r] = 0;
  const flagged: FlaggedSwitchAuditEntry[] = [];
  for (let i = 0; i < switches.length; i++) {
    const sw = switches[i];
    const info = getQuarantineInfo(sw);
    if (!info) continue;
    byReason[info.reason] = (byReason[info.reason] ?? 0) + 1;
    flagged.push({ id: sw.id, name: sw.name, reason: info.reason, score: info.anomalyScore, detail: info.detail });
  }
  void dist;
  flagged.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  const entries = QUARANTINE_REASON_ORDER
    .map((reason) => ({ reason, label: QUARANTINE_REASON_LABELS[reason], count: byReason[reason] }))
    .filter((entry) => entry.count > 0);
  return { totalQuarantined: flagged.length, byReason, entries, topFlagged: flagged.slice(0, topLimit) };
}

export function formatQuarantineReasonBreakdown(summary: QuarantineReasonSummary): string {
  if (summary.totalQuarantined === 0) return 'none (0 quarantined)';
  return summary.entries.map((e) => `${e.reason}=${e.count}`).join(', ');
}

export interface QuarantineAuditEntry {
  sw: SwitchProfile;
  info: QuarantineInfo;
  reasonLabel: string;
}

export function getQuarantinedAuditEntries(switches: SwitchProfile[]): QuarantineAuditEntry[] {
  resolveDist(switches);
  const out: QuarantineAuditEntry[] = [];
  for (let i = 0; i < switches.length; i++) {
    const sw = switches[i];
    const info = getQuarantineInfo(sw);
    if (!info) continue;
    out.push({ sw, info, reasonLabel: QUARANTINE_REASON_LABELS[info.reason] });
  }
  out.sort((a, b) => b.info.anomalyScore - a.info.anomalyScore || a.sw.name.localeCompare(b.sw.name));
  return out;
}

export interface RepositoryPoolResolution {
  browsePool: SwitchProfile[];
  queryPool: SwitchProfile[];
  activeCount: number;
  quarantinedCount: number;
  hasQuery: boolean;
  includesQuarantinedViaSearch: boolean;
}

export function resolveRepositoryPool(
  sourceCatalog: SwitchProfile[],
  includeQuarantined: boolean,
  query: string
): RepositoryPoolResolution {
  const { active, quarantined } = partitionQuarantinedSwitches(sourceCatalog);
  const hasQuery = query.trim().length > 0;
  const includesQuarantinedViaSearch = !includeQuarantined && hasQuery && quarantined.length > 0;
  return {
    browsePool: includeQuarantined ? sourceCatalog : active,
    queryPool: includeQuarantined || hasQuery ? sourceCatalog : active,
    activeCount: active.length,
    quarantinedCount: quarantined.length,
    hasQuery,
    includesQuarantinedViaSearch,
  };
}

export function sortActiveBeforeQuarantined(switches: SwitchProfile[]): SwitchProfile[] {
  const active: SwitchProfile[] = [];
  const quarantined: SwitchProfile[] = [];
  for (let i = 0; i < switches.length; i++) {
    const sw = switches[i];
    if (isQuarantinedSwitch(sw)) quarantined.push(sw);
    else active.push(sw);
  }
  return quarantined.length === 0 ? switches : [...active, ...quarantined];
}
