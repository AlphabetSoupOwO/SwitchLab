export type PromptCategory = 'all' | 'keyboards' | 'prose' | 'code' | 'everyday' | 'science';

export interface TypingPassage {
  id: string;
  category: Exclude<PromptCategory, 'all'>;
  title: string;
  text: string;
}

export const PROMPT_CATEGORIES: Array<{ id: PromptCategory; label: string }> = [
  { id: 'all', label: 'All Topics' },
  { id: 'keyboards', label: 'Keyboards' },
  { id: 'prose', label: 'Prose' },
  { id: 'code', label: 'Code & Tech' },
  { id: 'everyday', label: 'Everyday' },
  { id: 'science', label: 'Science & Music' },
];

export const TYPING_PASSAGES: TypingPassage[] = [
  {
    id: 'kb-1',
    category: 'keyboards',
    title: 'Housing & Plate Acoustics',
    text: 'The quick brown fox jumps over the lazy dog while testing nylon housing thock and polycarbonate plate flex. A soft gasket mount lets the entire assembly breathe without harsh metallic ping.',
  },
  {
    id: 'kb-2',
    category: 'keyboards',
    title: 'Long-Pole Tuning',
    text: 'Crisp long-pole stems bottom out cleanly on FR4 plates with two layers of tempest tape and light Krytox 205g0. Even small adjustments to stabilizer wire balance change how the spacebar settles.',
  },
  {
    id: 'kb-3',
    category: 'keyboards',
    title: 'Spring Swap Dynamics',
    text: 'Swapping from a short 55g spring to a long two-stage 63.5g coil shifts both return snap and bottom-out pitch. Lighter springs feel effortless during long writing sessions, while heavier coils keep rapid typos in check.',
  },
  {
    id: 'kb-4',
    category: 'keyboards',
    title: 'Click Bar vs Tactile Leaf',
    text: 'A click bar creates two distinct acoustic transients because it snaps on the way down and resets on the return stroke. Tactile leaves shape the force curve internally, giving a rounded bump without extra high-frequency chatter.',
  },
  {
    id: 'prose-1',
    category: 'prose',
    title: 'Harbor Fog at Dawn',
    text: 'Before the ferries woke the channel, harbor fog drifted low across the wooden pilings like spun wool. Somewhere past the breakwater, a buoy bell rang twice and faded back into the quiet grey water.',
  },
  {
    id: 'prose-2',
    category: 'prose',
    title: 'Midnight Bakery',
    text: 'Warm rye and cardamom spilled through the cracked transom hours before sunrise. Bakers moved in practiced silence, dusting marble benches with flour while rain tapped steady rhythms on the awning outside.',
  },
  {
    id: 'prose-3',
    category: 'prose',
    title: 'Desert Observatory',
    text: 'Once the valley cooled after dusk, the dome rotated with a low hydraulic hum and opened toward Orion. Thin mountain air sharpened every pinpoint of starlight until the Milky Way looked close enough to touch.',
  },
  {
    id: 'prose-4',
    category: 'prose',
    title: 'Train Through Autumn',
    text: 'Maple leaves spun across the gravel siding as the regional express leaned into the river bend. Inside the quiet car, passengers traced condensation on the glass and watched farmsteads flicker past.',
  },
  {
    id: 'code-1',
    category: 'code',
    title: 'Web Audio Graph',
    text: 'Audio nodes route from each synthesized voice into a shared biquad filter bank before reaching the master limiter. Keeping buffer scheduling deterministic prevents subtle jitter when rapid keystrokes overlap.',
  },
  {
    id: 'code-2',
    category: 'code',
    title: 'State & Persistence',
    text: 'Clean component boundaries keep audio synthesis decoupled from layout rendering. Whenever preferences update, pure helper functions serialize only the changed slice without blocking the main animation frame.',
  },
  {
    id: 'code-3',
    category: 'code',
    title: 'Latency Budgets',
    text: 'Interactive tools feel immediate when visual feedback lands under sixteen milliseconds. Deferring heavy spectrum calculations off the critical input path keeps every key press crisp even on mobile screens.',
  },
  {
    id: 'code-4',
    category: 'code',
    title: 'API Caching Layer',
    text: 'Edge caches absorb bursts of identical queries while background workers revalidate stale records quietly. Structured error handling ensures fallback defaults load cleanly whenever upstream networks stall.',
  },
  {
    id: 'day-1',
    category: 'everyday',
    title: 'Morning Desk Routine',
    text: 'First coffee on the left side of the mat, notebook open to today’s priorities, and inbox cleared before nine. Taking ten calm minutes to plan the afternoon saves an hour of scattered context switching later.',
  },
  {
    id: 'day-2',
    category: 'everyday',
    title: 'Weekend Market List',
    text: 'Pick up sourdough, roasted almonds, fresh basil, and two pints of berries on the walk back from the park. If the line at the roaster is short, grab another bag of washed Ethiopian beans for next week.',
  },
  {
    id: 'day-3',
    category: 'everyday',
    title: 'Project Kickoff Note',
    text: 'Thanks everyone for jumping on the call early today. Let’s lock the core milestones by Thursday afternoon, share the prototype link with the design team, and leave room for two rounds of real user testing.',
  },
  {
    id: 'day-4',
    category: 'everyday',
    title: 'Evening Walk',
    text: 'Stepping away from the screen around sunset always resets my focus better than another cup of tea. Streetlights flicker on one by one along the cedar avenue as the neighborhood settles down for dinner.',
  },
  {
    id: 'sci-1',
    category: 'science',
    title: 'Resonance & Materials',
    text: 'Every solid material vibrates at preferred frequencies determined by stiffness, density, and internal damping. Soft polymers absorb sharp overtones quickly, whereas rigid metals sustain bright harmonic ringing.',
  },
  {
    id: 'sci-2',
    category: 'science',
    title: 'Acoustic Harmonics',
    text: 'A human ear identifies an instrument within milliseconds from its initial attack transient rather than the steady tail. Shaping the first twenty milliseconds of an impact completely transforms perceived warmth.',
  },
  {
    id: 'sci-3',
    category: 'science',
    title: 'Orbital Mechanics',
    text: 'Spacecraft rarely steer directly toward another planet in straight lines. Instead, navigators fire brief burns at precise orbital points so gravity bends the trajectory across millions of kilometers.',
  },
  {
    id: 'sci-4',
    category: 'science',
    title: 'Ocean Currents',
    text: 'Deep thermohaline currents circulate heat across hemispheres over centuries, driven by subtle shifts in water temperature and salinity. Coastal climates depend on those slow conveyor belts far more than daily winds.',
  },
];

export function getPassagesByCategory(category: PromptCategory): TypingPassage[] {
  return category === 'all' ? TYPING_PASSAGES : TYPING_PASSAGES.filter((p) => p.category === category);
}
