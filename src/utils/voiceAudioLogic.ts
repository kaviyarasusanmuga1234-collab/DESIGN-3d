/**
 * Pure audio resampling, PCM16 conversion, and Live API error extraction utilities
 * for real-time 16kHz input / 24kHz output Gemini Live voice streaming.
 */

/**
 * Downsamples a mono Float32Array buffer from an arbitrary browser AudioContext
 * sampleRate (commonly 44100Hz or 48000Hz) to the target sampleRate (16000Hz)
 * using linear interpolation so Gemini Live receives accurate pitch and speed.
 */
export function downsampleFloat32Buffer(
  input: Float32Array,
  inputSampleRate: number,
  targetSampleRate = 16000
): Float32Array {
  if (input.length === 0) return new Float32Array(0);
  if (
    !Number.isFinite(inputSampleRate) ||
    inputSampleRate <= 0 ||
    Math.abs(inputSampleRate - targetSampleRate) < 1
  ) {
    return input;
  }

  const ratio = inputSampleRate / targetSampleRate;
  const outputLength = Math.max(1, Math.floor(input.length / ratio));
  const result = new Float32Array(outputLength);

  for (let i = 0; i < outputLength; i++) {
    const srcIndex = i * ratio;
    const low = Math.floor(srcIndex);
    const high = Math.min(low + 1, input.length - 1);
    const frac = srcIndex - low;
    result[i] = input[low] * (1 - frac) + input[high] * frac;
  }

  return result;
}

/**
 * Encodes a Float32Array [-1..1] mono audio frame to little-endian 16-bit PCM base64.
 */
export function float32ToPcm16Base64(input: Float32Array): string {
  const pcm16 = new Int16Array(input.length);
  for (let i = 0; i < input.length; i++) {
    const s = Math.max(-1, Math.min(1, input[i]));
    pcm16[i] = s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff);
  }
  const bytes = new Uint8Array(pcm16.buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const sub = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...sub);
  }
  return btoa(binary);
}

/**
 * Decodes little-endian 16-bit PCM base64 audio from Gemini Live (24kHz) into Float32Array.
 */
export function base64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const samples = new Float32Array(Math.floor(bytes.byteLength / 2));
  for (let i = 0; i < samples.length; i++) {
    samples[i] = view.getInt16(i * 2, true) / 32768;
  }
  return samples;
}

/**
 * Extracts a clear, user-actionable error message from Error, WebSocket ErrorEvent,
 * CloseEvent, or unknown upstream Gemini Live SDK errors without exposing secrets.
 */
export function extractLiveErrorMessage(
  err: unknown,
  fallback = 'Live voice connection failed.'
): string {
  if (!err) return fallback;
  if (typeof err === 'string' && err.trim()) return err.trim();
  if (err instanceof Error && err.message.trim()) return err.message.trim();

  if (typeof err === 'object') {
    const obj = err as {
      message?: unknown;
      reason?: unknown;
      code?: unknown;
      error?: { message?: unknown };
    };
    if (typeof obj.error?.message === 'string' && obj.error.message.trim()) {
      return obj.error.message.trim();
    }
    if (typeof obj.message === 'string' && obj.message.trim()) {
      return obj.message.trim();
    }
    if (typeof obj.reason === 'string' && obj.reason.trim()) {
      return obj.reason.trim();
    }
    if (typeof obj.code === 'number' && obj.code !== 1000 && obj.code !== 1005) {
      return `Live voice closed (code ${obj.code}).`;
    }
  }

  return fallback;
}
