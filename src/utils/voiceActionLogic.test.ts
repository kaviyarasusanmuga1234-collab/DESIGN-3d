import assert from 'node:assert/strict';
import test from 'node:test';
import {
  normalizeVoiceCommandResponse,
  resolveHexColorFromText,
  resolveMaterialFinishFromText,
  resolveVoiceEditOperation,
} from './voiceActionLogic';

test('resolves English and Tamil material finish synonyms cleanly', () => {
  assert.equal(resolveMaterialFinishFromText('Stark Gold'), 'starkGold');
  assert.equal(resolveMaterialFinishFromText('தங்கம்'), 'starkGold');
  assert.equal(resolveMaterialFinishFromText('copper coil'), 'copperCoil');
  assert.equal(resolveMaterialFinishFromText('matte carbon fiber'), 'matteCarbon');
  assert.equal(resolveMaterialFinishFromText('optical glass'), 'opticalGlass');
  assert.equal(resolveMaterialFinishFromText('unknown-stone'), undefined);
});

test('resolves hex and named colors', () => {
  assert.equal(resolveHexColorFromText('#FF4400'), '#ff4400');
  assert.equal(resolveHexColorFromText('crimson'), '#b91c1c');
  assert.equal(resolveHexColorFromText('cyan'), '#06b6d4');
});

test('resolves voiceEditPart patches with clamped scale and cumulative offset', () => {
  const res = resolveVoiceEditOperation(
    {
      partQuery: 'chassis',
      operation: 'material',
      finish: 'copper',
      scalePercent: 250,
      offsetX: 0.4,
      rotateYDeg: 90,
    },
    { customOffset: [0.2, 0, 0] }
  );

  assert.equal(res.operation, 'patch');
  assert.equal(res.partQuery, 'chassis');
  assert.equal(res.overridePatch?.finish, 'copperCoil');
  assert.deepEqual(res.overridePatch?.scaleMultiplier, [1.65, 1.65, 1.65]);
  assert.deepEqual(res.overridePatch?.customOffset, [0.6, 0, 0]);
  assert.ok(Math.abs((res.overridePatch?.customRotation?.[1] ?? 0) - Math.PI / 2) < 0.01);
});

test('resolves clone, mirror, delete, and reset operations', () => {
  assert.equal(resolveVoiceEditOperation({ operation: 'clone' }).operation, 'clone');
  assert.equal(resolveVoiceEditOperation({ operation: 'mirror' }).operation, 'mirror');
  assert.equal(resolveVoiceEditOperation({ operation: 'delete' }).operation, 'delete');
  assert.equal(resolveVoiceEditOperation({ operation: 'reset' }).operation, 'reset');
});

test('normalizes structured Gemini voice command payloads and strips invalid tools', () => {
  const normalized = normalizeVoiceCommandResponse({
    confirmation: 'Enabled Thermal Analysis at 320 km/h.',
    commands: [
      { name: 'toggleThermalAnalysis', args: { enabled: true, speedKmh: 320 } },
      { name: 'nonExistentTool', args: {} },
      { name: 'voiceEditPart', args: { partQuery: 'selected', finish: 'starkGold' } },
    ],
  });

  assert.equal(normalized.commands.length, 2);
  assert.equal(normalized.commands[0].name, 'toggleThermalAnalysis');
  assert.equal(normalized.commands[1].name, 'voiceEditPart');
  assert.equal(normalized.confirmation, 'Enabled Thermal Analysis at 320 km/h.');
});
