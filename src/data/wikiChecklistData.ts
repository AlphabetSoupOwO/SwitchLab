export interface CompatibilityRule {
  id: string;
  title: string;
  rule: string;
  detail: string;
}

export interface TroubleshootItem {
  id: string;
  symptom: string;
  cause: string;
  fix: string;
}

export interface ToolkitItem {
  name: string;
  needed: 'Must-Have' | 'Modding Only' | 'Skip For Now';
  why: string;
}

export const WIKI_COMPATIBILITY_RULES: CompatibilityRule[] = [
  {
    id: 'mx-vs-optical-he',
    title: '1. MX Mechanical vs. Optical vs. Magnetic (Hall-Effect)',
    rule: 'Only standard 2-metal-pin MX mechanical switches work in standard mechanical boards.',
    detail: 'Optical switches use light beams (no metal pins) and Hall-Effect / magnetic switches use magnets and sensors. They physically will not work inside a normal mechanical socket, and vice versa.',
  },
  {
    id: 'outemu-sockets',
    title: '2. Outemu / Tight Budget Sockets vs. Universal Kailh/Gateron Sockets',
    rule: 'Check if your hot-swap keyboard uses skinny "Outemu" pin sleeves.',
    detail: 'Many entry-level budget boards use narrow circular metal sleeves that only fit thin pins (Outemu, Akko, KTT). Standard Kailh, Gateron, and Cherry pins are wider and can bend unless carefully filed or paired with universal sockets.',
  },
  {
    id: 'north-south-cherry',
    title: '3. North-Facing LEDs & Cherry Keycap Interference',
    rule: 'LEDs at the top ("North") edge can bump thick Cherry-profile row-3 keycaps.',
    detail: 'On 4.0mm standard stems with North-facing LEDs, the underside of home-row Cherry caps can tap the switch housing early with a dull clunk. Fix: pick South-facing PCBs, OEM/tall keycaps, or long-pole stems (<3.6mm travel).',
  },
  {
    id: 'pin-count',
    title: '4. 3-Pin (Plate Mount) vs. 5-Pin (PCB Mount)',
    rule: '5-pin boards fit everything; 3-pin boards just need side plastic legs clipped.',
    detail: 'Besides the two metal contact pins and big center pole, 5-pin switches add two tiny plastic stabilizing legs. If your board lacks those two tiny side holes, nail clippers or flush cutters trim them off safely in 2 seconds.',
  },
  {
    id: 'spares-buffer',
    title: '5. Always Order +5 to +10 Spare Switches',
    rule: 'Never buy the exact key count of your board.',
    detail: 'Shipping packs commonly come in sets of 10, 35, 45, or 70/90. Having 5–10 spares covers accidental bent metal pins, over-lubed experiments, or a dead switch months down the road.',
  },
];

export const WIKI_TROUBLESHOOTING: TroubleshootItem[] = [
  {
    id: 'rattly-spacebar',
    symptom: 'Spacebar, Enter, or Shift ticks and rattles like loose wire',
    cause: 'Dry metal stabilizer wire slapping inside the plastic stem housing or uneven wire balance.',
    fix: 'Coat wire ends in thick dielectric grease or Krytox 205g0, check wire flatness on a phone screen, or add thin adhesive fabric pads under the stabilizer housing.',
  },
  {
    id: 'spring-ping',
    symptom: 'High-pitched metallic "ping" or spring twang after releasing a key',
    cause: 'Dry coil spring vibrating against the housing floor and center stem pole.',
    fix: 'Drop springs into a zip-top bag with 10–15 drops of Krytox GPL 105 oil and shake gently for 30 seconds ("bag-lubing"). Do not grease the top/bottom heavily with thick paste.',
  },
  {
    id: 'hollow-echo',
    symptom: 'Keyboard sounds hollow, plasticky, or rings across the desk',
    cause: 'Empty air cavity inside the case plus desk vibration.',
    fix: 'Add case foam (Poron or Poly-fil), apply 1–2 layers of painter’s tape to the PCB back, place small tape squares near aluminum screw holes (Force-Break), and use a desk mat.',
  },
  {
    id: 'mushy-tactile',
    symptom: 'Tactile bump disappeared or feels sluggish and mushy',
    cause: 'Thick lubricant (205g0) accidentally painted onto the tactile front stem legs or contact leaf.',
    fix: 'Open the switch and wipe the front stem legs + leaf clean with a dry microfiber swab. For tactiles, use thinner Tribosys 3203 on housing rails only and avoid the legs.',
  },
  {
    id: 'chatter-dead-key',
    symptom: 'One key stops registering or types "ee" twice ("chatter")',
    cause: 'Bent metal switch pin folded during insertion, loose hot-swap socket leaf, or debris on contact.',
    fix: 'Pull the switch out, inspect both copper pins straightness, gently straighten with tweezers if bent, or swap in a fresh spare switch to isolate PCB vs. switch fault.',
  },
  {
    id: 'loose-keycap',
    symptom: 'Keycap wobbles loosely or pops off the stabilizer stems',
    cause: 'Slightly worn keycap cross-stem mold tolerance.',
    fix: 'Lay one tiny square of cling wrap or thin plumber’s tape across the switch cross stem and press the keycap down gently—instant snug fit without glue.',
  },
];

export const WIKI_STARTER_TOOLKIT: ToolkitItem[] = [
  { name: 'Wire Keycap Puller + Switch Puller', needed: 'Must-Have', why: 'Wire loops won’t scratch keycap sides (avoid cheap plastic ring pullers!).' },
  { name: 'Fine Tweezers & Nail Clipper / Flush Cutter', needed: 'Must-Have', why: 'Straightens bent copper pins and clips 5-pin plastic legs if needed.' },
  { name: 'Switch Opener (MX + Kailh Dual)', needed: 'Modding Only', why: 'Pops switch housings apart in 1 second without snapping plastic clips.' },
  { name: 'Krytox 205g0 + GPL 105 Oil + #0 Brush', needed: 'Modding Only', why: 'Handles both linear housings/stabilizers (205g0) and fast spring bag-lubing (105).' },
  { name: 'Ultrasonic Cleaner / Fancy Stem Picker / Lube Station', needed: 'Skip For Now', why: 'Fun for modding 100+ switches monthly, totally unnecessary for your first 1–2 builds.' },
];
