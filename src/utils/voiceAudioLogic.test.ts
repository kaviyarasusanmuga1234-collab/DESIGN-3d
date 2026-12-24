import test from 'node:test';
import assert from 'node:assert/strict';
import {
  base64Pcm16ToFloat32,
  downsampleFloat32Buffer,
  extractLiveErrorMessage,
  float32ToPcm16Base64,
} from './voiceAudioLogic';

test('downsampleFloat32Buffer converts 48kHz to 16kHz cleanly and preserves 16kHz pass-through', () => {
  const input48k = new Float32Array(480);
  for (let i = 0; i < input48k.length; i++) {
    input48k[i] = Math.sin((2 * Math.PI * 440 * i) / 48000);
  }
  const down = downsampleFloat32Buffer(input48k, 48000, 16000);
  assert.equal(down.length, 160);
  assert.ok(Math.abs(down[0] - input48k[0]) < 1e-5);
  assert.ok(Math.abs(down[1] - input48k[3]) < 1e-5);

  const passthrough = downsampleFloat32Buffer(down, 16000, 16000);
  assert.equal(passthrough, down);
});

test('float32ToPcm16Base64 and base64Pcm16ToFloat32 round-trip within 16-bit precision', () => {
  const samples = new Float32Array([-1, -0.5, 0, 0.5, 0.99]);
  const b64 = float32ToPcm16Base64(samples);
  const decoded = base64Pcm16ToFloat32(b64);

  assert.equal(decoded.length, samples.length);
  for (let i = 0; i < samples.length; i++) {
    assert.ok(Math.abs(decoded[i] - samples[i]) < 0.001);
  }
});

test('extractLiveErrorMessage handles ErrorEvent, nested error, CloseEvent, and Error objects', () => {
  assert.equal(
    extractLiveErrorMessage({ message: 'Unexpected server response: 403' }),
    'Unexpected server response: 403'
  );
  assert.equal(
    extractLiveErrorMessage({ error: { message: 'Invalid voice config' } }),
    'Invalid voice config'
  );
  assert.equal(
    extractLiveErrorMessage({ code: 1008, reason: 'Model not supported' }),
    'Model not supported'
  );
  assert.equal(
    extractLiveErrorMessage({ code: 1006 }),
    'Live voice closed (code 1006).'
  );
  assert.equal(
    extractLiveErrorMessage(new Error('API key missing')),
    'API key missing'
  );
});
