import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeLabAnalytics,
  computeStructuralIntegrity,
  isFastenerPart,
  isPartRedesigned,
} from './analyticsLogic';
import { PRESET_MODELS } from '../data/presetModels';
import type { BlueprintModel } from '../types/hololab';

const customAudiModel: BlueprintModel = {
  id: 'ai-audi-r8',
  name: 'Audi R8 V10 Performance',
  tamilName: 'ஆடி ஆர்8 கார்',
  category: 'Automotive',
  summary: 'Full precision Audi R8 assembly including fasteners.',
  tamilSummary: 'ஆடி கார் முழு பாகங்கள்.',
  wearAnchor: 'workbench',
  isAiGenerated: true,
  parts: [
    {
      id: 'chassis',
      name: 'Aluminum Space Frame Chassis',
      tamilName: 'சேஸிஸ்',
      category: 'Chassis',
      description: 'Audi ASF body frame',
      tamilDescription: 'உடற்பகுதி',
      specs: 'ASF Alloy',
      shape: 'carChassis',
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [2.2, 0.7, 1.1],
      explodeOffset: [0, 0.5, 0],
      color: '#cbd5e1',
      metalness: 0.9,
      roughness: 0.2,
    },
    {
      id: 'lug-bolt-1',
      name: 'M14 Titanium Wheel Lug Bolt',
      tamilName: 'சக்கர போல்ட்',
      category: 'Fasteners',
      description: 'M14x1.5 hex wheel bolt',
      tamilDescription: 'போல்ட்',
      specs: 'M14x1.5',
      shape: 'bolt',
      position: [0.7, -0.3, 0.5],
      rotation: [0, 0, 0],
      scale: [0.08, 0.14, 0.08],
      explodeOffset: [0.8, -0.4, 0.8],
      color: '#94a3b8',
      metalness: 0.95,
      roughness: 0.2,
    },
    {
      id: 'lock-nut-1',
      name: 'Suspension Flanged Lock Nut',
      tamilName: 'லாக் நட்',
      category: 'Fasteners',
      description: 'M12 hex lock nut',
      tamilDescription: 'நட்',
      specs: 'M12',
      shape: 'nut',
      position: [-0.7, -0.3, 0.5],
      rotation: [0, 0, 0],
      scale: [0.09, 0.09, 0.09],
      explodeOffset: [-0.8, -0.4, 0.8],
      color: '#d4a24c',
      metalness: 0.92,
      roughness: 0.22,
    },
    {
      id: 'cover-screw-1',
      name: 'Valve Cover Torx Screw',
      tamilName: 'ஸ்க்ரூ',
      category: 'Fasteners',
      description: 'M6 Torx screw',
      tamilDescription: 'ஸ்க்ரூ',
      specs: 'M6 Torx',
      shape: 'screw',
      position: [0, 0.35, 0],
      rotation: [0, 0, 0],
      scale: [0.06, 0.12, 0.06],
      explodeOffset: [0, 1.1, 0],
      color: '#cbd5e1',
      metalness: 0.9,
      roughness: 0.25,
    },
  ],
};

test('isFastenerPart detects bolt, nut, screw shapes and fastener naming', () => {
  assert.equal(isFastenerPart(customAudiModel.parts[0]), false);
  assert.equal(isFastenerPart(customAudiModel.parts[1]), true);
  assert.equal(isFastenerPart(customAudiModel.parts[2]), true);
  assert.equal(isFastenerPart(customAudiModel.parts[3]), true);
});

test('isPartRedesigned distinguishes real design overrides from identity defaults', () => {
  const part = PRESET_MODELS[0].parts[0];
  assert.equal(isPartRedesigned(part, undefined), false);
  assert.equal(isPartRedesigned(part, { removed: true }), false);
  assert.equal(isPartRedesigned(part, { scaleMultiplier: [1, 1, 1] }), false);
  assert.equal(isPartRedesigned(part, { color: part.color }), false);

  assert.equal(isPartRedesigned(part, { finish: 'starkGold' }), true);
  assert.equal(isPartRedesigned(part, { color: '#ff0000' }), true);
  assert.equal(isPartRedesigned(part, { scaleMultiplier: [1.3, 1.3, 1.3] }), true);
  assert.equal(isPartRedesigned(part, { shape: 'cylinder' }), true);
});

test('computeStructuralIntegrity tracks preset vs custom distribution in real time', () => {
  const smartphone = PRESET_MODELS[0];
  const total = smartphone.parts.length;

  // Baseline unmodified preset
  const baseline = computeStructuralIntegrity(smartphone, {});
  assert.equal(baseline.scorePct, 100);
  assert.equal(baseline.status, 'nominal');
  assert.equal(baseline.originalPresetCount, total);
  assert.equal(baseline.customDesignedCount, 0);
  assert.equal(baseline.originalPresetPct, 100);
  assert.equal(baseline.customDesignedPct, 0);

  // Redesign 2 parts (finish + scale distortion)
  const redesignedTwo = computeStructuralIntegrity(smartphone, {
    [smartphone.parts[0].id]: { finish: 'starkGold', color: '#d4a24c' },
    [smartphone.parts[1].id]: {
      scaleMultiplier: [1.5, 1.5, 1.5],
      shape: 'cylinder',
    },
  });
  assert.equal(redesignedTwo.customDesignedCount, 2);
  assert.equal(redesignedTwo.originalPresetCount, total - 2);
  assert.equal(
    redesignedTwo.originalPresetPct + redesignedTwo.customDesignedPct,
    100
  );
  assert.equal(redesignedTwo.redesignedCount, 2);
  assert.equal(redesignedTwo.status, 'modified');
  assert.ok(redesignedTwo.scorePct < 100 && redesignedTwo.scorePct > 75);
  assert.deepEqual(redesignedTwo.modifiedPartNames, [
    smartphone.parts[0].name,
    smartphone.parts[1].name,
  ]);

  // Redesign majority of parts -> Custom Spec
  const majorityOverrides: Record<string, { finish: 'crimsonAlloy' }> = {};
  for (let i = 0; i < Math.ceil(total / 2); i += 1) {
    majorityOverrides[smartphone.parts[i].id] = { finish: 'crimsonAlloy' };
  }
  const customSpec = computeStructuralIntegrity(smartphone, majorityOverrides);
  assert.equal(customSpec.status, 'custom');
  assert.ok(customSpec.customDesignedPct >= 50);

  // Detaching multiple parts -> Strained
  const strained = computeStructuralIntegrity(smartphone, {
    [smartphone.parts[0].id]: { removed: true },
    [smartphone.parts[1].id]: { removed: true },
    [smartphone.parts[2].id]: { removed: true },
  });
  assert.equal(strained.detachedCount, 3);
  assert.equal(strained.status, 'strained');
  assert.ok(strained.scorePct < 75);
});

test('computeLabAnalytics aggregates generated models, fasteners, categories, and structural integrity', () => {
  const analytics = computeLabAnalytics({
    presets: PRESET_MODELS,
    customModels: [customAudiModel],
    activeModel: customAudiModel,
    partOverrides: {
      'lug-bolt-1': { removed: true, color: '#d4a24c' },
    },
    explodeLevel: 0.5,
    galleryCount: 2,
  });

  assert.equal(analytics.summary.generatedCount, 1);
  assert.equal(analytics.summary.totalModels, PRESET_MODELS.length + 1);
  assert.equal(analytics.summary.activePartCount, 4);
  assert.equal(analytics.summary.activeFastenerCount, 3);
  assert.equal(analytics.summary.detachedCount, 1);
  assert.equal(analytics.summary.modifiedCount, 1);
  assert.equal(analytics.summary.assemblyIntegrityPct, 75);
  assert.equal(analytics.summary.explodePct, 50);
  assert.equal(analytics.summary.galleryCount, 2);

  // AI-generated model has 100% custom-designed distribution and lowered structural integrity when a part is detached
  assert.equal(analytics.structuralIntegrity.customDesignedCount, 4);
  assert.equal(analytics.structuralIntegrity.originalPresetCount, 0);
  assert.equal(analytics.structuralIntegrity.customDesignedPct, 100);
  assert.equal(analytics.structuralIntegrity.status, 'strained');

  // Fasteners should be top category (3 of 4 = 75%)
  assert.equal(analytics.activeCategories[0].category, 'Fasteners');
  assert.equal(analytics.activeCategories[0].count, 3);
  assert.equal(analytics.activeCategories[0].percentage, 75);
});
