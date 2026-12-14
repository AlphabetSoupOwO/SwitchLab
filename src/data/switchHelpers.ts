import type { ForceCurvePoint, ProviderSample, SwitchType } from '../types/switch';

export function generateForceCurve(
  type: SwitchType,
  actuationForce: number,
  bottomOutForce: number,
  preTravel: number,
  totalTravel: number
): ForceCurvePoint[] {
  const points: ForceCurvePoint[] = [];
  const preload = Math.max(20, Math.round(actuationForce * 0.58));
  const steps = 16;

  for (let i = 0; i <= steps; i++) {
    const mm = Number(((i / steps) * totalTravel).toFixed(2));
    const ratio = mm / totalTravel;
    let gf = preload + (bottomOutForce - preload) * ratio;

    if (type === 'tactile') {
      const bumpCenter = Math.max(0.6, preTravel * 0.65);
      const dist = Math.abs(mm - bumpCenter);
      if (dist < 0.85) {
        const bumpPeak = Math.max(10, actuationForce * 0.28);
        gf += bumpPeak * Math.cos((dist / 0.85) * (Math.PI / 2));
      }
      if (mm > bumpCenter + 0.5 && mm < preTravel + 0.4) {
        gf -= 6;
      }
    } else if (type === 'clicky') {
      const clickPos = preTravel * 0.82;
      const dist = Math.abs(mm - clickPos);
      if (dist < 0.55) {
        gf += 18 * Math.cos((dist / 0.55) * (Math.PI / 2));
      }
      if (mm >= clickPos + 0.15 && mm <= clickPos + 0.75) {
        gf -= 12;
      }
    }

    if (mm >= totalTravel - 0.1) {
      gf = bottomOutForce + 12;
    }

    points.push({ mm, gf: Math.max(15, Math.round(gf)) });
  }
  return points;
}

const COMMON_TIMESTAMP = '2026-12-01T12:00:00.000Z';

export function buildStandardProviders(
  switchId: string,
  soundNotes: { keybumps: string; mechvibes: string; theremin: string }
): ProviderSample[] {
  return [
    {
      providerId: 'keybumps-studio',
      providerName: 'Keybumps Studio',
      micSetup: 'Neumann TLM 102 · 18cm overhead · 48kHz',
      boardContext: 'KBD67 Lite · Polycarbonate Plate · Cherry PBT',
      sourceUrl: `https://github.com/BenRoe/switch-database#${switchId}`,
      scrapedAt: COMMON_TIMESTAMP,
    },
    {
      providerId: 'mechvibes-pack',
      providerName: 'Mechvibes Community',
      micSetup: 'AT2020 Condenser · 25cm desk boom · 44.1kHz',
      boardContext: 'Tofu65 · Aluminum Plate · GMK ABS',
      sourceUrl: `https://github.com/hainguyents13/mechvibes#${switchId}`,
      scrapedAt: COMMON_TIMESTAMP,
    },
    {
      providerId: 'theremin-archive',
      providerName: `ThereminGoat Bench (${soundNotes.theremin})`,
      micSetup: 'Close-field Acoustic Probe · Isolated Switch Tester',
      boardContext: 'Single-Switch Acrylic Fixture · Raw Unmounted',
      sourceUrl: `https://github.com/ThereminGoat/force-curves#${switchId}`,
      scrapedAt: COMMON_TIMESTAMP,
    },
    {
      providerId: 'switchlab-dsp',
      providerName: `SwitchLab Physical DSP (${soundNotes.keybumps})`,
      micSetup: 'Phase-Isolated Physical Acoustic Model · 48kHz',
      boardContext: `Normalized Reference Rig · ${soundNotes.mechvibes}`,
      sourceUrl: 'https://github.com/BenRoe/switch-database',
      scrapedAt: COMMON_TIMESTAMP,
    },
  ];
}
