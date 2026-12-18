export interface PolymerGuideRow {
  material: string;
  pitch: string;
  feel: string;
  notes: string;
}

export interface SpringGuideRow {
  style: string;
  lengthMm: string;
  feelEffect: string;
  bestFor: string;
}

export interface PlateLadderRow {
  material: string;
  stiffness: string;
  pitch: string;
  bestPairing: string;
}

export interface MountStyleRow {
  mount: string;
  flex: string;
  soundCharacter: string;
  watchOut: string;
}

export interface KeycapGuideRow {
  topic: string;
  comparison: string;
  soundImpact: string;
  durability: string;
}

export interface BoardSizeRow {
  size: string;
  keyCount: string;
  recommendedOrder: string;
  whatChanges: string;
}

export const WIKI_BOARD_SIZES: BoardSizeRow[] = [
  { size: 'Full-Size (100%)', keyCount: '104–108 keys', recommendedOrder: '110 switches', whatChanges: 'Includes number pad, navigation cluster, and top F1–F12 row.' },
  { size: 'TKL (80%)', keyCount: '87–88 keys', recommendedOrder: '90 switches', whatChanges: 'Drops the number pad for extra mouse room while keeping arrows + F-row.' },
  { size: '75%', keyCount: '80–84 keys', recommendedOrder: '90 switches', whatChanges: 'Packs F-row and arrows tightly together for compact desk footprints.' },
  { size: '65%', keyCount: '67–68 keys', recommendedOrder: '70–75 switches', whatChanges: 'Drops F-row (uses Fn + 1–12) while keeping dedicated arrow keys.' },
  { size: '60%', keyCount: '61–64 keys', recommendedOrder: '70 switches', whatChanges: 'Smallest mainstream size; gaming favorite with arrows via Fn layer.' },
];

export const WIKI_POLYMER_GUIDE: PolymerGuideRow[] = [
  { material: 'Nylon (PA66 / PA12)', pitch: 'Deep / Warm', feel: 'Slightly textured dry, softens with lube', notes: 'Classic warm housing material; PA12 is smoother and deeper than standard PA66.' },
  { material: 'Polycarbonate (PC)', pitch: 'Bright / Crisp', feel: 'Clean, snappy, transparent for RGB', notes: 'Great for top housings when you want sharper clack and strong LED shine-through.' },
  { material: 'POM (Acetal)', pitch: 'Rounded / Creamy', feel: 'Naturally slick, low-friction glide', notes: 'Top choice for stems and all-POM smooth linears; ages smoother over months.' },
  { material: 'UHMWPE / LY', pitch: 'Muted / Creamy', feel: 'Ultra-low friction, buttery', notes: 'Very slippery stem plastic; shines on tight molds with low wobble.' },
  { material: 'POK / UPE Blends', pitch: 'Poppy / Focused', feel: 'Dense, firm bottom-out snap', notes: 'Modern enthusiast polymers tuned for crisp poppy return without harsh ping.' },
];

export const WIKI_SPRING_GUIDE: SpringGuideRow[] = [
  { style: 'Standard Single-Stage', lengthMm: '14–15 mm', feelEffect: 'Light initial start, builds firmly toward bottom-out', bestFor: 'Classic Cherry-style progressive cushion' },
  { style: 'Long Single-Stage', lengthMm: '16–18 mm', feelEffect: 'Higher starting force, uniform weight top-to-bottom, snappy return', bestFor: 'Snappy linear rhythm and fast rebound' },
  { style: 'Extra-Long / Extension', lengthMm: '20–22 mm', feelEffect: 'Immediate firm preload with crisp snap back to rest', bestFor: 'Eliminating mushy return on tactile switches' },
  { style: 'Dual / Triple-Stage', lengthMm: '18–22 mm', feelEffect: 'Distinct two-part compression feel and lively return velocity', bestFor: 'Preventing keycap wobble on heavy sculpted caps' },
  { style: 'Progressive', lengthMm: '14–16 mm', feelEffect: 'Soft, light top half that ramps steeply before bottoming out', bestFor: 'Heavy typists avoiding hard plate bottom-out' },
];

export const WIKI_PLATE_LADDER: PlateLadderRow[] = [
  { material: 'Polypropylene (PP)', stiffness: '1 / 7 Very Soft', pitch: 'Deepest / Muted', bestPairing: 'Deep thocky linears and padded gasket builds' },
  { material: 'POM', stiffness: '2 / 7 Soft', pitch: 'Warm / Marbly', bestPairing: 'Creamy all-foam or PE sheet setups' },
  { material: 'Polycarbonate (PC)', stiffness: '3 / 7 Flexible', pitch: 'Muted / Rounded', bestPairing: 'Cushioned long-session typing builds' },
  { material: 'FR4 (Fiberglass PCB)', stiffness: '4 / 7 Balanced', pitch: 'Neutral / Clean', bestPairing: 'First custom keyboard—neutral sweet spot' },
  { material: 'Aluminum', stiffness: '5 / 7 Firm', pitch: 'Crisp / Classic', bestPairing: 'Balanced clack + crisp long-pole stems' },
  { material: 'Carbon Fiber', stiffness: '6 / 7 Stiff', pitch: 'Sharp / Dry', bestPairing: 'Ultra-light fast linears & snappy tactiles' },
  { material: 'Brass / Stainless', stiffness: '7 / 7 Rigid', pitch: 'Brightest / Loud', bestPairing: 'Maximum clack and zero flex under heavy fingers' },
];

export const WIKI_MOUNT_STYLES: MountStyleRow[] = [
  { mount: 'Gasket Mount', flex: 'Soft / Cushioned', soundCharacter: 'Clean, isolated, reduces harsh desk resonance', watchOut: 'Needs case balance—too much foam turns soft gaskets stiff again.' },
  { mount: 'Top Mount', flex: 'Medium-Firm', soundCharacter: 'Direct, lively, classic crisp clack', watchOut: 'Slightly firmer bottom-out near outer screws.' },
  { mount: 'O-Ring / Gummy Mount', flex: 'Medium + Bouncy', soundCharacter: 'Organic, open, even tone across alphas', watchOut: 'Check PCB cutout fitment—only fits standardized 60%/65% layouts.' },
  { mount: 'Tray Mount', flex: 'Stiff / Uneven', soundCharacter: 'Firmest around standoffs, brighter near center screws', watchOut: 'Easy budget starter; adding silicone O-rings on standoffs softens harsh spots.' },
];

export const WIKI_KEYCAP_GUIDE: KeycapGuideRow[] = [
  { topic: 'PBT Plastic (1.4–1.7mm)', comparison: 'Matte, subtly grainy, resists finger-oil shine for years', soundImpact: 'Deeper, warmer, dryer thock', durability: 'Very high; rarely polishes glossy' },
  { topic: 'ABS Plastic (1.3–1.6mm)', comparison: 'Silky smooth surface, vivid colors, eventually shines glossy', soundImpact: 'Sharper, clearer mid-high clack', durability: 'High structural strength; cosmetic shine over time' },
  { topic: 'Double-Shot vs. Dye-Sub', comparison: 'Double-shot molds two plastics; dye-sub infuses ink into PBT', soundImpact: 'Similar at matching thickness (1.5mm+ ideal)', durability: 'Double-shot legends can never wear off' },
  { topic: 'Profile Height (Cherry vs SA/MT3)', comparison: 'Cherry/OEM sit low & ergonomic; SA/MT3 sit tall & scooped', soundImpact: 'Taller hollow caps act like resonance chambers (deeper)', durability: 'Thickness matters more than profile height alone' },
];
