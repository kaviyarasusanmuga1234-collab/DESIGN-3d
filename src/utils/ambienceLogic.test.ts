import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAmbienceProfile,
  computeModelComplexity,
  computePartMicroPitch,
  shouldTriggerDetentClick,
} from './ambienceLogic';
import { PRESET_MODELS } from '../data/presetModels';
import type { BlueprintModel } from '../types/hololab';

const minimalModel: BlueprintModel = {
  id: 'simple-cube',
  name: 'Simple Cube',
  tamilName: 'Simple Cube',
  category: 'Test',
  summary: 'Minimal test model',
  tamilSummary: 'Minimal test model',
  wearAnchor: 'workbench',
  parts: [
    {
      id: 'p1',
      name: 'Block A',
      tamilName: 'Block A',
      category: 'Shell',
      description: 'Base',
      tamilDescription: 'Base',
      specs: '1cm',
      shape: 'box',
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      explodeOffset: [0, 0, 0],
      color: '#999999',
      metalness: 0.5,
      roughness: 0.5,
      actionBehavior: 'none',
    },
    {
      id: 'p2',
      name: 'Block B',
      tamilName: 'Block B',
      category: 'Shell',
      description: 'Cap',
      tamilDescription: 'Cap',
      specs: '1cm',
      shape: 'box',
      position: [0, 1, 0],
      rotation: [0, 0, 0],
      scale: [1, 0.2, 1],
      explodeOffset: [0, 1, 0],
      color: '#aaaaaa',
      metalness: 0.5,
      roughness: 0.5,
      actionBehavior: 'none',
    },
  ],
};

test('computeModelComplexity ranks complex presets higher than minimal models', () => {
  const simple = computeModelComplexity(minimalModel);
  const smartphone = computeModelComplexity(PRESET_MODELS[0]);
  const arcReactor = computeModelComplexity(PRESET_MODELS[1]);

  assert.equal(simple.tier, 'minimal');
  assert.ok(simple.score >= 0 && simple.score < 0.2);
  assert.ok(smartphone.score > simple.score);
  assert.ok(arcReactor.score > simple.score);
  assert.ok(smartphone.score <= 1 && arcReactor.score <= 1);
});

test('computeAmbienceProfile responds distinctly to assembly, scan, and activate actions', () => {
  const baseInput = {
    complexityScore: 0.72,
    explodeLevel: 0,
    renderMode: 'realistic' as const,
    wearMode: false,
    removedPartCount: 0,
    isGenerating: false,
    isRedesigning: false,
    voiceActive: false,
  };

  const idle = computeAmbienceProfile({ ...baseInput, action: 'idle' });
  const assembly = computeAmbienceProfile({ ...baseInput, action: 'assembly' });
  const scan = computeAmbienceProfile({ ...baseInput, action: 'scan' });
  const activate = computeAmbienceProfile({ ...baseInput, action: 'activate' });

  assert.equal(idle.modeKey, 'idle');
  assert.equal(assembly.modeKey, 'assembly');
  assert.equal(scan.modeKey, 'scan');
  assert.equal(activate.modeKey, 'activate');

  // Assembly and activate should produce a noticeably richer hum & faster LFO than idle
  assert.ok(assembly.droneGain > idle.droneGain);
  assert.ok(assembly.lfoRateHz > idle.lfoRateHz);
  assert.ok(activate.droneGain > assembly.droneGain);
  assert.ok(activate.lfoRateHz > assembly.lfoRateHz);

  // Scan should lift the crystalline shimmer and filter resonance above idle
  assert.ok(scan.shimmerFreqHz > idle.shimmerFreqHz);
  assert.ok(scan.shimmerGain > idle.shimmerGain);
});

test('computeAmbienceProfile raises shimmer in hologram/exploded states and ducks for live voice', () => {
  const realistic = computeAmbienceProfile({
    complexityScore: 0.6,
    action: 'idle',
    explodeLevel: 0,
    renderMode: 'realistic',
    wearMode: false,
    removedPartCount: 0,
    isGenerating: false,
    isRedesigning: false,
    voiceActive: false,
  });

  const holoExploded = computeAmbienceProfile({
    complexityScore: 0.6,
    action: 'idle',
    explodeLevel: 0.9,
    renderMode: 'hologram',
    wearMode: false,
    removedPartCount: 2,
    isGenerating: false,
    isRedesigning: false,
    voiceActive: false,
  });

  const withVoice = computeAmbienceProfile({
    complexityScore: 0.6,
    action: 'idle',
    explodeLevel: 0.9,
    renderMode: 'hologram',
    wearMode: false,
    removedPartCount: 2,
    isGenerating: false,
    isRedesigning: false,
    voiceActive: true,
  });

  assert.ok(holoExploded.filterCutoffHz > realistic.filterCutoffHz);
  assert.ok(holoExploded.shimmerGain > realistic.shimmerGain);
  assert.ok(withVoice.droneGain < holoExploded.droneGain * 0.5);
  assert.ok(withVoice.shimmerGain < holoExploded.shimmerGain * 0.5);
});

test('shouldTriggerDetentClick triggers on step crossings and ignores sub-step jitter', () => {
  assert.equal(shouldTriggerDetentClick(0.11, 0.12, 0.05), false);
  assert.equal(shouldTriggerDetentClick(0.14, 0.16, 0.05), true);
  assert.equal(shouldTriggerDetentClick(0.51, 0.49, 0.05), true);
});

test('computePartMicroPitch returns distinct harmonic frequencies for parts and actions', () => {
  const p0 = computePartMicroPitch(0, 8, 'select');
  const p3 = computePartMicroPitch(3, 8, 'select');
  const remove = computePartMicroPitch(2, 8, 'remove');
  const attach = computePartMicroPitch(2, 8, 'attach');

  assert.notEqual(p0, p3);
  assert.ok(attach > remove);
  assert.ok(p0 > 300 && p0 < 2000);
});
