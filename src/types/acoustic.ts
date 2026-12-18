import type {
  CaseDampenerVariant, FilmVariant, FoamVariant, KeycapProfile, LubeCompound,
  MountStyle, PlateMaterial, SpringArchitecture, SpringOilVariant, StabModDetail,
  StabTuning, SwitchType, TapeVariant,
} from './switchCore';

export interface ModRackState {
  bypassed: boolean;
  peFoam: number;
  lube205g0: number;
  tapeMod: number;
  switchFilm: boolean;
  caseFoam: number;
  plateMaterial: PlateMaterial;
  keycapProfile: KeycapProfile;
  mountStyle: MountStyle;
  springSwapWeight: number | null;
  stabTuning: StabTuning;
  forceBreakMod?: boolean;
  springOil?: SpringOilVariant;
  foamVariant?: FoamVariant;
  lubeCompound?: LubeCompound;
  filmVariant?: FilmVariant;
  caseDampenerVariant?: CaseDampenerVariant;
  tapeVariant?: TapeVariant;
  springArchitecture?: SpringArchitecture;
  stabModDetail?: StabModDetail;
}

export interface SavedModPreset {
  id: string;
  name: string;
  createdAt: string;
  mods: ModRackState;
}

export interface CompareSlotConfig {
  uid: string;
  switchId: string;
  providerId: string;
  modsOverride: ModRackState | null;
  vacant?: boolean;
}

export interface CompareState {
  slotAId: string;
  slotBId: string;
  providerAId: string;
  providerBId: string;
  lockSameProvider: boolean;
  rejectDspFallback?: boolean;
  slots?: CompareSlotConfig[];
}

export type AcousticPhase = 'idle' | 'pre-travel' | 'actuation' | 'bottom-out' | 'top-out';

export interface PhaseEvent {
  id: number;
  phase: AcousticPhase;
  timestamp: number;
  travelMm: number;
  forceGf: number;
  label: string;
  sourceMode: 'sample' | 'dsp';
  switchName: string;
  switchType?: SwitchType;
}

export interface ScrapeSourceSummary {
  id: string;
  name: string;
  repoUrl: string;
  category: 'specs' | 'force-curves' | 'sound-packs';
  tier: 'default' | 'extended';
  unlocked: boolean;
  status: 'ready' | 'locked' | 'syncing' | 'synced' | 'error';
  lastSyncedAt: string | null;
  itemsCount: number;
  qualityNote: string;
  note: string;
}
