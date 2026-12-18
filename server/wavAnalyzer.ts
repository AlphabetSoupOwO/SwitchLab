import { analyzePcmDetailed } from '../src/audio/pcmSignalMath.ts';
import type { AcousticSignature, AcousticTelemetry, SwitchType } from '../src/types/switch.ts';
import { toCdnUrl } from '../src/utils/cdnUrl.ts';
import { fetchBytesSafe, validateExternalHttpsUrl } from './security.ts';

function decodeWavBuffer(buf: Buffer): { samples: Float32Array; sampleRate: number } | null {
  if (buf.length < 44 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') return null;
  let offset = 12;
  let audioFormat = 1;
  let channels = 1;
  let sampleRate = 44100;
  let bitsPerSample = 16;
  let dataStart = -1;
  let dataLen = 0;

  while (offset + 8 <= buf.length) {
    const chunkId = buf.toString('ascii', offset, offset + 4);
    const chunkSize = buf.readUInt32LE(offset + 4);
    if (chunkId === 'fmt ' && offset + 24 <= buf.length) {
      audioFormat = buf.readUInt16LE(offset + 8);
      channels = buf.readUInt16LE(offset + 10);
      sampleRate = buf.readUInt32LE(offset + 12);
      bitsPerSample = buf.readUInt16LE(offset + 22);
    } else if (chunkId === 'data') {
      dataStart = offset + 8;
      dataLen = Math.min(chunkSize, buf.length - dataStart);
      break;
    }
    if (chunkSize > buf.length) break;
    offset += 8 + chunkSize + (chunkSize % 2);
  }
  if (
    dataStart < 0 ||
    dataLen < 128 ||
    (audioFormat !== 1 && audioFormat !== 3) ||
    sampleRate < 8000 ||
    sampleRate > 192000 ||
    channels < 1 ||
    channels > 8 ||
    (bitsPerSample !== 8 && bitsPerSample !== 16 && bitsPerSample !== 24 && bitsPerSample !== 32)
  ) {
    return null;
  }

  const bytesPerSample = bitsPerSample / 8;
  const frameSize = bytesPerSample * channels;
  const frameCount = Math.min(Math.floor(dataLen / frameSize), sampleRate * 2);
  if (frameCount < 32) return null;
  const samples = new Float32Array(frameCount);

  for (let i = 0; i < frameCount; i++) {
    const pos = dataStart + i * frameSize;
    if (bitsPerSample === 16) samples[i] = buf.readInt16LE(pos) / 32768;
    else if (bitsPerSample === 8) samples[i] = (buf.readUInt8(pos) - 128) / 128;
    else if (bitsPerSample === 24) {
      const val = buf.readUIntLE(pos, 3);
      samples[i] = (val & 0x800000 ? val | ~0xffffff : val) / 8388608;
    } else if (bitsPerSample === 32 && audioFormat === 3) samples[i] = buf.readFloatLE(pos);
    else if (bitsPerSample === 32) samples[i] = buf.readInt32LE(pos) / 2147483648;
  }
  return { samples, sampleRate };
}

export async function analyzeRemoteWavDetailed(
  url: string,
  type: SwitchType
): Promise<{ signature: AcousticSignature; telemetry: AcousticTelemetry } | null> {
  const safeUrl = toCdnUrl(url);
  if (!/\.wav(\?|$)/i.test(safeUrl)) return null;
  try {
    const validated = validateExternalHttpsUrl(safeUrl);
    const { bytes } = await fetchBytesSafe(validated.toString(), 1.8 * 1024 * 1024, 'audio/wav,audio/*,*/*', 4500, 'SwitchLab-Analyzer/1.0');
    const buf = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const decoded = decodeWavBuffer(buf);
    if (!decoded) return null;
    return analyzePcmDetailed(decoded.samples, decoded.sampleRate, type, 'measured-wav');
  } catch {
    return null;
  }
}

export async function analyzeRemoteWav(url: string, type: SwitchType): Promise<AcousticSignature | null> {
  return (await analyzeRemoteWavDetailed(url, type))?.signature ?? null;
}
