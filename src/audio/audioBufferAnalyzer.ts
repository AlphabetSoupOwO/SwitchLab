import type { SwitchProfile } from '../types/switch';
import { buildAutonomousDescription, computeDerivedRatings, inferSoundFromMetrics } from '../utils/switchProfiler';
import { analyzePcmDetailed } from './pcmSignalMath';

export function analyzeSwitchAudioBuffer(
  sw: SwitchProfile,
  buffer: AudioBuffer
): Partial<SwitchProfile> | null {
  const detailed = analyzePcmDetailed(buffer.getChannelData(0), buffer.sampleRate, sw.type, 'measured-browser');
  if (!detailed) return null;
  const { signature: sig, telemetry } = detailed;
  const soundProfile = inferSoundFromMetrics(sw.type, sig);
  const nextBase = { ...sw, acousticSignature: sig, acousticTelemetry: telemetry, soundProfile, audioAnalyzed: true };
  return {
    acousticSignature: sig,
    acousticTelemetry: telemetry,
    soundProfile,
    audioAnalyzed: true,
    ratings: computeDerivedRatings(nextBase, 'audio-waveform'),
    description: buildAutonomousDescription(nextBase),
  };
}
