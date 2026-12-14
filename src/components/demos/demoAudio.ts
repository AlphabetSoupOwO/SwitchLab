import { acousticEngine } from '../../audio/acousticEngine';
import { DEFAULT_MOD_RACK, INITIAL_SWITCHES } from '../../data/switches';
import type { ModRackState } from '../../types/switch';

export function playDemoWithMods(overrides: Partial<ModRackState>, switchId = 'cherry-mx-black-hyperglide') {
  const sw = INITIAL_SWITCHES.find((s) => s.id === switchId) || INITIAL_SWITCHES[0];
  acousticEngine.playAuditionCycle(sw, { ...DEFAULT_MOD_RACK, ...overrides });
}
