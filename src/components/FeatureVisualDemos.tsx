import { ForceCurveDemo } from './demos/ForceCurveDemo';
import { LubeDemo } from './demos/LubeDemo';
import { PeFoamDemo } from './demos/PeFoamDemo';
import { PhasesSlowMoDemo } from './demos/PhasesSlowMoDemo';
import { PlateMaterialDemo } from './demos/PlateMaterialDemo';
import { SameSourceDemo } from './demos/SameSourceDemo';
import { StemPoleDemo } from './demos/StemPoleDemo';
import { SwitchFilmDemo } from './demos/SwitchFilmDemo';
import { TapeAndCaseDemo } from './demos/TapeAndCaseDemo';

export type VisualDemoTopic =
  | 'pe-foam'
  | 'lube'
  | 'tape-case'
  | 'plate-material'
  | 'plate-keycap'
  | 'switch-film'
  | 'stem-pole'
  | 'force-curve'
  | 'phases'
  | 'same-source';

export {
  PeFoamDemo,
  LubeDemo,
  TapeAndCaseDemo,
  PlateMaterialDemo,
  SwitchFilmDemo,
  StemPoleDemo,
  ForceCurveDemo,
  PhasesSlowMoDemo,
  SameSourceDemo,
};

export function FeatureVisualDemo({ topic }: { topic: VisualDemoTopic }) {
  switch (topic) {
    case 'pe-foam':
      return <PeFoamDemo />;
    case 'lube':
      return <LubeDemo />;
    case 'tape-case':
      return <TapeAndCaseDemo />;
    case 'plate-material':
    case 'plate-keycap':
      return <PlateMaterialDemo />;
    case 'switch-film':
      return <SwitchFilmDemo />;
    case 'stem-pole':
      return <StemPoleDemo />;
    case 'force-curve':
      return <ForceCurveDemo />;
    case 'phases':
      return <PhasesSlowMoDemo />;
    case 'same-source':
      return <SameSourceDemo />;
  }
}
