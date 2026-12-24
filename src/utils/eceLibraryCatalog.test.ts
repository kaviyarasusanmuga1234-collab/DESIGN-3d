import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LOCAL_APP_BRIDGES,
  TAMIL_GESTURE_VOICE_FEEDBACK,
  buildAutomatedAssemblyAnimationPlan,
  calculate555Astable,
  calculateIpc2221TraceWidth,
  calculateLedSeriesResistor,
  calculateRcFilterCutoff,
  getEceCatalogStats,
  getFullEceLibraryCatalog,
  searchEceLibrary,
} from './eceLibraryCatalog';
import { PRESET_MODELS } from '../data/presetModels';

test('ECE PCB Library provides 1000+ sensors, 1000+ boards, and 1000+ electrical/PCB components with fast search', () => {
  const stats = getEceCatalogStats();
  assert.ok(stats.sensors >= 1000, `Expected >= 1000 sensors, got ${stats.sensors}`);
  assert.ok(stats.boards >= 1000, `Expected >= 1000 boards, got ${stats.boards}`);
  assert.ok(stats.pcbElectrical >= 1000, `Expected >= 1000 PCB electrical parts, got ${stats.pcbElectrical}`);
  assert.equal(stats.total, stats.sensors + stats.boards + stats.pcbElectrical);

  const full = getFullEceLibraryCatalog();
  assert.equal(full.length, stats.total);

  const esp = searchEceLibrary({ query: 'ESP32', category: 'boards', limit: 20 });
  assert.ok(esp.totalMatches >= 50);
  assert.ok(esp.items.every((i) => i.category === 'boards'));

  const lidar = searchEceLibrary({ query: 'VL53L', category: 'sensors', limit: 10 });
  assert.ok(lidar.totalMatches >= 10);
  assert.ok(lidar.items[0].testCode.includes('void loop'));
});

test('Pro ECE Engineering calculators compute accurate LED resistor, IPC-2221 trace width, RC cutoff, and 555 frequency', () => {
  const led = calculateLedSeriesResistor(5.0, 2.0, 20);
  assert.equal(led.exactOhms, 150);
  assert.equal(led.standardE24Ohms, 150);
  assert.equal(led.recommendedRating, '1/4W (0.25W)');

  const trace = calculateIpc2221TraceWidth(2.0, 10, 1);
  assert.ok(trace.widthMils > 20 && trace.widthMils < 45);
  assert.ok(trace.widthMm > 0.5 && trace.widthMm < 1.2);

  const rc = calculateRcFilterCutoff(1000, 1);
  assert.ok(Math.abs(rc.cutoffHz - 159.15) < 0.2);

  const t555 = calculate555Astable(1000, 10000, 10);
  assert.ok(t555.freqHz > 6 && t555.freqHz < 8);
  assert.ok(t555.dutyCyclePct > 50 && t555.dutyCyclePct < 55);
});

test('buildAutomatedAssemblyAnimationPlan generates valid PartAnimationSpec for every part of a BlueprintModel', () => {
  const model = PRESET_MODELS[0];
  const plan = buildAutomatedAssemblyAnimationPlan(model);
  assert.equal(Object.keys(plan).length, model.parts.length);
  for (const part of model.parts) {
    assert.ok(plan[part.id]);
    assert.ok(plan[part.id].speed > 0);
  }
});

test('Tamil gesture-to-voice dictionary and MCP/Local App Bridges include all required integrations', () => {
  assert.equal(TAMIL_GESTURE_VOICE_FEEDBACK.part_attached.tamil, 'பகுதி இணைக்கப்பட்டது');
  assert.equal(TAMIL_GESTURE_VOICE_FEEDBACK.part_detached.tamil, 'பகுதி பிரிக்கப்பட்டது');
  assert.ok(LOCAL_APP_BRIDGES.some((b) => b.id === 'claude'));
  assert.ok(LOCAL_APP_BRIDGES.some((b) => b.id === 'chatgpt'));
  assert.ok(LOCAL_APP_BRIDGES.some((b) => b.id === 'gemini_mcp'));
  assert.ok(LOCAL_APP_BRIDGES.some((b) => b.id === 'blender'));
  assert.ok(LOCAL_APP_BRIDGES.some((b) => b.id === 'paint3d'));
  assert.ok(LOCAL_APP_BRIDGES.some((b) => b.id === 'kicad'));
});
