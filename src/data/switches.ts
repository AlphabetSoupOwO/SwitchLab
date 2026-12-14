import type { SwitchProfile } from '../types/switch';
import { SWITCHES_LINEAR_CLASSIC } from './switchesLinearClassic';
import { SWITCHES_LINEAR_POPPY } from './switchesLinearPoppy';
import { SWITCHES_LINEAR_BOUTIQUE } from './switchesLinearBoutique';
import { SWITCHES_TACTILE } from './switchesTactile';
import { SWITCHES_CLICKY_SILENT } from './switchesClickySilent';

export { DEFAULT_MOD_RACK, BUILT_IN_MOD_PRESETS } from './modPresets';
export { generateForceCurve } from './switchHelpers';

export const INITIAL_SWITCHES: SwitchProfile[] = [
  SWITCHES_LINEAR_CLASSIC[0],
  SWITCHES_LINEAR_CLASSIC[1],
  SWITCHES_TACTILE[0],
  SWITCHES_CLICKY_SILENT[0],
  SWITCHES_TACTILE[1],
  SWITCHES_LINEAR_CLASSIC[2],
  SWITCHES_LINEAR_POPPY[0],
  SWITCHES_LINEAR_POPPY[1],
  SWITCHES_LINEAR_POPPY[2],
  SWITCHES_CLICKY_SILENT[2],
  SWITCHES_CLICKY_SILENT[1],
  SWITCHES_TACTILE[2],
  SWITCHES_LINEAR_BOUTIQUE[0],
  SWITCHES_LINEAR_BOUTIQUE[1],
  SWITCHES_LINEAR_BOUTIQUE[2],
  SWITCHES_LINEAR_BOUTIQUE[3],
  SWITCHES_CLICKY_SILENT[3],
  SWITCHES_TACTILE[3],
];
