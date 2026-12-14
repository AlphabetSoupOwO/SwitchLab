export interface GeneralTriviaFact {
  id: string;
  tier: 1 | 2 | 3 | 4;
  category: string;
  prompt: string;
  clues: Array<{ label: string; value: string }>;
  hintText: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export const GENERAL_SWITCH_TRIVIA: GeneralTriviaFact[] = [
  {
    id: 'og-cherry-1983',
    tier: 1,
    category: 'Keyboard History',
    prompt: 'Which company patented the iconic "+" cross-stem MX switch architecture in 1983 that still dominates mechanical keyboards?',
    clues: [{ label: 'Era', value: '1983 Patent' }, { label: 'Stem Mount', value: 'Cross (+)' }],
    hintText: 'Named after a fruit; famous for MX Black, Red, Brown, and Blue.',
    options: ['Cherry', 'Alps Electric', 'Topre', 'Kailh'],
    correctAnswer: 'Cherry',
    explanation: 'Cherry Corp patented the Cherry MX cross-stem switch in 1983 (US Patent 4,467,160).',
  },
  {
    id: 'hall-effect-vs-mech',
    tier: 1,
    category: 'Sensing Physics',
    prompt: 'How does a Hall Effect (magnetic) switch detect actuation differently from a traditional MX mechanical switch?',
    clues: [{ label: 'Feature', value: 'Rapid Trigger / Analog' }, { label: 'Wear Contact', value: 'Zero metal leaf' }],
    hintText: 'It measures voltage shift across a semiconductor caused by a moving magnet in the stem.',
    options: [
      'Magnet + magnetic flux sensor measuring continuous travel',
      'Metallic copper contact leaves closing an electrical circuit',
      'Infrared light beam interrupted by a stem shutter',
      'Capacitive rubber dome compressing a conical coil spring',
    ],
    correctAnswer: 'Magnet + magnetic flux sensor measuring continuous travel',
    explanation: 'Hall Effect switches track continuous stem depth via magnetic flux, enabling dynamic actuation and Rapid Trigger with no physical leaf chatter.',
  },
  {
    id: 'stem-box-dustproof',
    tier: 2,
    category: 'Stem Geometry',
    prompt: 'What is the defining visual and functional purpose of a "Box / Walled" MX stem collar around the "+" cross?',
    clues: [{ label: 'Origin', value: 'Kailh Box series' }, { label: 'Key Benefit', value: 'Stability & IP rating' }],
    hintText: 'Think about lateral stem wobble and dust/splash ingress.',
    options: [
      'Reduces stem wobble and shields internals from dust/moisture',
      'Increases actuation pre-travel distance to 3.0mm',
      'Converts a linear switch into a tactile leaf switch',
      'Eliminates the need for a return coil spring',
    ],
    correctAnswer: 'Reduces stem wobble and shields internals from dust/moisture',
    explanation: 'Walled/Box stems brace the cross-mount against housing walls to cut N/S & E/W wobble and resist dust.',
  },
  {
    id: 'stem-long-pole',
    tier: 2,
    category: 'Stem Geometry',
    prompt: 'Why do "Long-Pole" stems produce a sharper, punchier bottom-out sound and slightly shorter total travel?',
    clues: [{ label: 'Travel', value: '~3.2–3.6mm instead of 4.0mm' }, { label: 'Impact Point', value: 'Center pole hits floor first' }],
    hintText: 'Compare where the energy lands: wide stem rails vs concentrated center pole.',
    options: [
      'The elongated center pole strikes the bottom housing floor before the side rails',
      'The top housing is milled taller to restrict upward return',
      'They use two stacked springs that lock at 2.5mm',
      'The metal contact leaf blocks the stem rails mid-stroke',
    ],
    correctAnswer: 'The elongated center pole strikes the bottom housing floor before the side rails',
    explanation: 'A long-pole stem bottoms out on its narrow center pin inside the bottom housing well, creating a focused, crisp bottom-out peak.',
  },
  {
    id: 'og-buckling-spring',
    tier: 2,
    category: 'Keyboard History',
    prompt: 'Which legendary 1980s keyboard mechanism bends a coil spring sideways until it snaps a pivoting hammer onto a membrane?',
    clues: [{ label: 'Famous Board', value: 'IBM Model M' }, { label: 'Acoustic', value: 'Metallic ping + snap' }],
    hintText: 'Named directly after what the coil spring physically does mid-stroke.',
    options: ['Buckling Spring', 'Alps Click Leaf', 'Topre Electro-Capacitive', 'Optical Beam'],
    correctAnswer: 'Buckling Spring',
    explanation: 'IBM Buckling Spring (Model F / Model M) compresses a spring until it buckles laterally, snapping a hammer at actuation.',
  },
  {
    id: 'og-topre-ec',
    tier: 3,
    category: 'Sensing Physics',
    prompt: 'How do Topre (electro-capacitive) switches generate both their rounded tactile bump and key registration?',
    clues: [{ label: 'Famous Boards', value: 'HHKB / Realforce' }, { label: 'Key Part', value: 'Rubber dome + conical spring' }],
    hintText: 'No physical electrical contact closes; PCB pads sense changing capacitance.',
    options: [
      'A rubber dome provides tactility while a conical spring alters PCB capacitance',
      'A magnetic Hall sensor detects a silicone-coated stem magnet',
      'Two gold-plated leaf blades scrape past a tactile bump leg',
      'An optical prism splits an LED beam at 1.8mm travel',
    ],
    correctAnswer: 'A rubber dome provides tactility while a conical spring alters PCB capacitance',
    explanation: 'Topre pairs a tactile silicone dome with a conductive conical spring whose compression changes capacitance on the PCB.',
  },
  {
    id: 'stem-pom-uhmwpe',
    tier: 3,
    category: 'Polymer Tribology',
    prompt: 'Which self-lubricating engineering polymer is prized for ultra-low friction linear stems (e.g., NK Cream, Tangerine/C3 blends)?',
    clues: [{ label: 'Friction', value: 'Low dry μ (~0.15–0.20)' }, { label: 'Acoustics', value: 'Clean, focused clack/cream' }],
    hintText: 'Polyoxymethylene (Delrin / Acetal) or ultra-high-molecular-weight polyethylene.',
    options: ['POM / UHMWPE', 'ABS Plastic', 'Cast Brass', 'Vulcanized Rubber'],
    correctAnswer: 'POM / UHMWPE',
    explanation: 'POM (acetal) and UHMWPE feature very low dry coefficients of friction, yielding smooth linear rail travel.',
  },
  {
    id: 'click-bar-vs-jacket',
    tier: 3,
    category: 'Mechanism Engineering',
    prompt: 'Why does a Kailh Click Bar sound cleaner and click on BOTH downstroke and upstroke compared to a Cherry MX Click Jacket?',
    clues: [{ label: 'MX Blue', value: 'Sliding plastic jacket' }, { label: 'Box Jade', value: 'Spring-steel torsion bar' }],
    hintText: 'Think about a thin metal wire flicked like a guitar pick vs a loose sliding plastic sleeve.',
    options: [
      'A separate metal bar is flicked on both travel directions, avoiding plastic jacket rattle',
      'The click bar is filled with silicone grease inside the stem pole',
      'Optical sensors synthesize a click tone through the keyboard PCB',
      'It removes the spring and relies on gravity for return',
    ],
    correctAnswer: 'A separate metal bar is flicked on both travel directions, avoiding plastic jacket rattle',
    explanation: 'A click bar snaps cleanly when tripped on the downstroke and again on return, eliminating loose sliding jacket rattle.',
  },
  {
    id: 'spring-multistage-physics',
    tier: 4,
    category: 'Spring Physics',
    prompt: 'Compared to a standard 14mm spring of the same 62g bottom-out weight, what does a 22mm long / dual-stage spring change?',
    clues: [{ label: 'Bottom-Out', value: 'Matched 62gf' }, { label: 'Feel', value: 'Snappier return, flatter slope' }],
    hintText: 'Greater initial pre-compression means higher starting preload force at 0mm.',
    options: [
      'Higher starting preload force and snappier top-out return with a flatter force curve',
      'Zero preload force until 2.0mm actuation travel',
      'Lower bottom-out force by 25g at full compression',
      'Converts a tactile stem into a silent dampened stem',
    ],
    correctAnswer: 'Higher starting preload force and snappier top-out return with a flatter force curve',
    explanation: 'Longer springs sit more pre-compressed inside the housing, raising initial preload and speeding up top-out rebound.',
  },
  {
    id: 'housing-nylon-vs-pc',
    tier: 4,
    category: 'Polymer Acoustics',
    prompt: 'Swapping a Polycarbonate (PC) top housing for a Nylon PA66 top housing on the same switch typically shifts top-out sound how?',
    clues: [{ label: 'PC Top', value: 'Glassy, higher stiffness' }, { label: 'Nylon Top', value: 'Higher internal damping' }],
    hintText: 'Nylon damps upper-mid/high frequencies better than rigid translucent polycarbonate.',
    options: [
      'Darker, warmer, and slightly more muted top-out with reduced harsh treble',
      'Brighter, glassier 4kHz–6kHz peak on top-out return',
      'Doubles actuation pre-travel from 2.0mm to 4.0mm',
      'Eliminates bottom-out sound while boosting click jacket volume',
    ],
    correctAnswer: 'Darker, warmer, and slightly more muted top-out with reduced harsh treble',
    explanation: 'Nylon PA66 absorbs high-frequency top-out chatter better than rigid Polycarbonate, producing a deeper, warmer return.',
  },
];
