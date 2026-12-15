import type { BaselineId, ComplexityLevel } from '../types/switch';

const KEYS = {
  complexity: 'switchlab_complexity_v1',
  calibrated: 'switchlab_comfort_calibrated_v1',
  showVisualizers: 'switchlab_show_visualizers_v1',
  showModRack: 'switchlab_show_mod_rack_v1',
  showCostPredictor: 'switchlab_show_cost_predictor_v1',
  baseline: 'switchlab_baseline_v1',
};

function readBool(key: string, fallback: boolean): boolean {
  try {
    const raw = localStorage.getItem(key);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
    return fallback;
  } catch { return fallback; }
}

function writeBool(key: string, val: boolean) {
  try { localStorage.setItem(key, val ? 'true' : 'false'); } catch { /* ignore */ }
}

export const loadComfortCalibrated = () => readBool(KEYS.calibrated, false);
export const saveComfortCalibrated = (val: boolean) => writeBool(KEYS.calibrated, val);
export const loadShowVisualizers = (fallback: boolean) => readBool(KEYS.showVisualizers, fallback);
export const saveShowVisualizers = (val: boolean) => writeBool(KEYS.showVisualizers, val);
export const loadShowModRack = (fallback: boolean) => readBool(KEYS.showModRack, fallback);
export const saveShowModRack = (val: boolean) => writeBool(KEYS.showModRack, val);
export const loadShowCostPredictor = () => readBool(KEYS.showCostPredictor, false);
export const saveShowCostPredictor = (val: boolean) => writeBool(KEYS.showCostPredictor, val);

export function loadComplexityLevel(): ComplexityLevel {
  try {
    const raw = localStorage.getItem(KEYS.complexity);
    if (raw === 'simple' || raw === 'standard' || raw === 'pro' || raw === 'advanced') return raw;
    return 'simple';
  } catch { return 'simple'; }
}

export function saveComplexityLevel(level: ComplexityLevel) {
  try { localStorage.setItem(KEYS.complexity, level); } catch { /* ignore */ }
}

const LEGACY_BASELINE_MAP: Record<string, BaselineId> = {
  macbook: 'laptop',
  'mx-red': 'linear-gaming',
  'mx-brown': 'tactile-mech',
  'mx-blue': 'clicky-gaming',
};

const VALID_BASELINES = new Set<BaselineId>([
  'none', 'laptop', 'membrane', 'linear-gaming', 'tactile-mech', 'clicky-gaming', 'silent-switches', 'low-profile',
]);

export function loadBaselineId(): BaselineId {
  try {
    const raw = localStorage.getItem(KEYS.baseline);
    if (!raw) return 'none';
    if (raw in LEGACY_BASELINE_MAP) return LEGACY_BASELINE_MAP[raw];
    if (VALID_BASELINES.has(raw as BaselineId)) return raw as BaselineId;
    return 'none';
  } catch { return 'none'; }
}

export function saveBaselineId(id: BaselineId) {
  try { localStorage.setItem(KEYS.baseline, id); } catch { /* ignore */ }
}
