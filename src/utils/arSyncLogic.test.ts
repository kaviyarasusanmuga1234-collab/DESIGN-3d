import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildArPreviewUrl,
  createArSyncPayload,
  parseArPreviewParams,
  resolveArBaseUrl,
} from './arSyncLogic';
import { PRESET_MODELS } from '../data/presetModels';

test('resolveArBaseUrl prefers valid APP_URL and ignores placeholder', () => {
  assert.equal(
    resolveArBaseUrl('https://hololab.example.run.app/', 'http://localhost:3000'),
    'https://hololab.example.run.app'
  );
  assert.equal(
    resolveArBaseUrl('MY_APP_URL', 'http://localhost:3000/'),
    'http://localhost:3000'
  );
  assert.equal(
    resolveArBaseUrl('', 'https://ais-dev.run.app'),
    'https://ais-dev.run.app'
  );
});

test('buildArPreviewUrl and parseArPreviewParams round-trip cleanly', () => {
  const url = buildArPreviewUrl('https://ais-dev.run.app/', {
    sessionId: 'ar-9f8e7d',
    modelId: 'arc-reactor',
    explodeLevel: 0.75,
    renderMode: 'hologram',
    partId: 'palladium-core',
  });

  const parsedObj = new URL(url);
  assert.equal(parsedObj.origin, 'https://ais-dev.run.app');

  const parsed = parseArPreviewParams(parsedObj.search);
  assert.equal(parsed.isArMode, true);
  assert.equal(parsed.sessionId, 'ar-9f8e7d');
  assert.equal(parsed.modelId, 'arc-reactor');
  assert.equal(parsed.explodeLevel, 0.75);
  assert.equal(parsed.renderMode, 'hologram');
  assert.equal(parsed.partId, 'palladium-core');
});

test('parseArPreviewParams returns non-AR defaults when ar param is absent', () => {
  const parsed = parseArPreviewParams('');
  assert.equal(parsed.isArMode, false);
  assert.equal(parsed.sessionId, null);
  assert.equal(parsed.renderMode, 'realistic');
});

test('createArSyncPayload deep-clones overrides and clamps explodeLevel', () => {
  const overrides = {
    battery: { color: '#d4a24c', removed: true, scaleMultiplier: [1.2, 1.2, 1.2] as [number, number, number] },
  };
  const payload = createArSyncPayload({
    model: PRESET_MODELS[0],
    partOverrides: overrides,
    explodeLevel: 1.4,
    renderMode: 'hologram',
    selectedPartId: 'battery',
    partName: 'Battery',
  });

  overrides.battery.scaleMultiplier[0] = 99;
  assert.equal(payload.explodeLevel, 1);
  assert.equal(payload.partOverrides.battery.scaleMultiplier?.[0], 1.2);
  assert.equal(payload.renderMode, 'hologram');
});
