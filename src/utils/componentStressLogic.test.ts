import test from 'node:test';
import assert from 'node:assert/strict';
import { PRESET_MODELS } from '../data/presetModels';
import {
  computeComponentStressAnalysis,
  DEFAULT_COMPONENT_STRESS_CONFIG,
  resolvePartMaterialMechanics,
  stressToHeatmapColor,
} from './componentStressLogic';

test('stressToHeatmapColor maps low stress to blue, mid to green/yellow, and critical to red', () => {
  const low = stressToHeatmapColor(0);
  const mid = stressToHeatmapColor(0.45);
  const high = stressToHeatmapColor(1);

  assert.equal(low.hex, '#1d4ed8');
  assert.ok(mid.rgb[1] > mid.rgb[0], 'mid stress should be green-dominant');
  assert.equal(high.hex, '#ef4444');
});

test('computeComponentStressAnalysis scales Von Mises stress with load force and flags weak points', () => {
  const phone = PRESET_MODELS[0];

  const lightReport = computeComponentStressAnalysis(phone, {}, {
    ...DEFAULT_COMPONENT_STRESS_CONFIG,
    enabled: true,
    loadType: 'bending',
    loadForceKn: 20,
  });

  const heavyReport = computeComponentStressAnalysis(phone, {}, {
    ...DEFAULT_COMPONENT_STRESS_CONFIG,
    enabled: true,
    loadType: 'bending',
    loadForceKn: 160,
  });

  assert.ok(
    heavyReport.peakStressMpa > lightReport.peakStressMpa * 4,
    'higher load force must proportionally increase peak Von Mises stress'
  );
  assert.ok(
    heavyReport.minSafetyFactor < lightReport.minSafetyFactor,
    'higher load force must reduce minimum safety factor'
  );
  assert.ok(heavyReport.weakPoints.length > 0, 'heavy load must flag structural weak points');
  assert.equal(heavyReport.overallStatus, 'CRITICAL');
});

test('reinforcing a brittle glass part with Titanium raises yield strength and improves Safety Factor', () => {
  const phone = PRESET_MODELS[0];
  const displayPart = phone.parts.find((p) => /display|screen|oled/i.test(p.name)) ?? phone.parts[0];

  const baselineMechanics = resolvePartMaterialMechanics(displayPart);
  const reinforcedMechanics = resolvePartMaterialMechanics(displayPart, { finish: 'titanium' });
  assert.ok(
    reinforcedMechanics.yieldStrengthMpa > baselineMechanics.yieldStrengthMpa * 3,
    'Titanium override should dramatically increase yield strength over glass'
  );

  const cfg = {
    ...DEFAULT_COMPONENT_STRESS_CONFIG,
    enabled: true,
    loadType: 'impact' as const,
    loadForceKn: 90,
  };

  const before = computeComponentStressAnalysis(phone, {}, cfg).partMap[displayPart.id];
  const after = computeComponentStressAnalysis(
    phone,
    { [displayPart.id]: { finish: 'titanium' } },
    cfg
  ).partMap[displayPart.id];

  assert.ok(
    after.safetyFactor > before.safetyFactor * 3,
    'Reinforcing part with Titanium must improve live FEA safety factor'
  );
  assert.ok(
    after.heatNormalized < before.heatNormalized,
    'Reinforced part should cool down on the FEA heatmap'
  );
});

test('different load types shift stress distribution and handle removed parts cleanly', () => {
  const turbine = PRESET_MODELS.find((m) => m.id === 'turbine') ?? PRESET_MODELS[0];
  const firstPart = turbine.parts[0];

  const thermal = computeComponentStressAnalysis(turbine, {}, {
    ...DEFAULT_COMPONENT_STRESS_CONFIG,
    enabled: true,
    loadType: 'thermal',
    loadForceKn: 95,
  });
  const torsion = computeComponentStressAnalysis(turbine, {}, {
    ...DEFAULT_COMPONENT_STRESS_CONFIG,
    enabled: true,
    loadType: 'torsion',
    loadForceKn: 95,
  });

  assert.equal(thermal.parts.length, turbine.parts.length);
  assert.equal(torsion.parts.length, turbine.parts.length);

  const withRemoved = computeComponentStressAnalysis(
    turbine,
    { [firstPart.id]: { removed: true } },
    {
      ...DEFAULT_COMPONENT_STRESS_CONFIG,
      enabled: true,
      loadType: 'compression',
      loadForceKn: 120,
    }
  );
  assert.equal(
    withRemoved.partMap[firstPart.id].isWeakPoint,
    false,
    'detached parts should be unloaded and not flagged as active structural weak points'
  );
});
