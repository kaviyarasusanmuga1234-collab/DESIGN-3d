import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyImpactIntensityLevel,
  computeCollisionForceNewtons,
  computeImpactIntensityScore,
  createCollisionMetricsTracker,
  recordCollisionSample,
  resetCollisionMetricsTracker,
  stepCollisionMetrics,
} from './collisionMetricsLogic';

test('computeCollisionForceNewtons converts rigid-body impulse to proportional Newtons', () => {
  const lightForce = computeCollisionForceNewtons(0.3, 0.5);
  const heavyForce = computeCollisionForceNewtons(2.4, 2.5);
  assert.equal(lightForce, 20);
  assert.equal(heavyForce, 160);
  assert.ok(heavyForce > lightForce);
});

test('sliding window tracks collision frequency and expires stale samples', () => {
  const tracker = createCollisionMetricsTracker(2.0);

  // 4 impacts within t=1.0..1.6 inside a 2.0s window -> 2.0 Hz
  for (let i = 0; i < 4; i++) {
    recordCollisionSample(tracker, {
      timestampSec: 1.0 + i * 0.2,
      impulse: 1.2,
      impactSpeed: 1.4,
      partAId: 'part-a',
      partBId: 'part-b',
      materialA: 'metal',
      materialB: 'glass',
    });
  }

  const active = stepCollisionMetrics(tracker, 1.8, 0.016);
  assert.equal(active.totalCollisions, 4);
  assert.equal(active.recentCollisions, 4);
  assert.equal(active.frequencyHz, 2.0);
  assert.equal(active.peakForceN, 80);
  assert.equal(active.lastMaterialPair, 'Metal / Glass');
  assert.ok(active.impactIntensity > 25);

  // Advance past the 2.0s window -> stale hits expire, frequency returns to 0
  const expired = stepCollisionMetrics(tracker, 4.5, 0.2);
  assert.equal(expired.recentCollisions, 0);
  assert.equal(expired.frequencyHz, 0);
  assert.equal(expired.totalCollisions, 4);
  assert.equal(expired.peakFrequencyHz, 2.0);
});

test('impact intensity scales monotonically with force & frequency and decays cleanly', () => {
  const lowScore = computeImpactIntensityScore(22, 0.4);
  const midScore = computeImpactIntensityScore(110, 2.5);
  const criticalScore = computeImpactIntensityScore(260, 7.0);

  assert.ok(lowScore > 0 && lowScore < midScore);
  assert.ok(midScore < criticalScore);
  assert.equal(criticalScore, 100);

  assert.equal(classifyImpactIntensityLevel(0), 'Idle');
  assert.equal(classifyImpactIntensityLevel(18), 'Low');
  assert.equal(classifyImpactIntensityLevel(45), 'Moderate');
  assert.equal(classifyImpactIntensityLevel(72), 'High');
  assert.equal(classifyImpactIntensityLevel(92), 'Critical');

  const tracker = createCollisionMetricsTracker(3.0);
  recordCollisionSample(tracker, {
    timestampSec: 1.0,
    impulse: 2.1,
    impactSpeed: 2.2,
    partAId: 'chassis',
    partBId: 'battery',
    materialA: 'metal',
    materialB: 'carbon',
  });
  const peakSnap = stepCollisionMetrics(tracker, 1.02, 0.02);
  assert.ok(peakSnap.impactIntensity >= 35);

  // Step quiet frames until force decays to 0 and window expires
  let quietSnap = peakSnap;
  for (let s = 1; s <= 16; s++) {
    quietSnap = stepCollisionMetrics(tracker, 1.02 + s * 0.4, 0.4);
  }
  assert.equal(quietSnap.impactIntensity, 0);
  assert.equal(quietSnap.intensityLevel, 'Idle');
  assert.equal(quietSnap.rollingForceN, 0);
  assert.ok(quietSnap.peakIntensity >= 35);
});

test('resetCollisionMetricsTracker clears accumulated peaks, counts, and history', () => {
  const tracker = createCollisionMetricsTracker(3.0);
  recordCollisionSample(tracker, {
    timestampSec: 0.5,
    impulse: 1.8,
    impactSpeed: 1.9,
    partAId: 'a',
    partBId: 'b',
    materialA: 'metal',
    materialB: 'metal',
  });
  stepCollisionMetrics(tracker, 0.6, 0.05);

  resetCollisionMetricsTracker(tracker);
  const afterReset = stepCollisionMetrics(tracker, 0.7, 0.016);
  assert.equal(afterReset.totalCollisions, 0);
  assert.equal(afterReset.peakForceN, 0);
  assert.equal(afterReset.peakFrequencyHz, 0);
  assert.equal(afterReset.peakIntensity, 0);
  assert.equal(afterReset.impactIntensity, 0);
  assert.equal(afterReset.lastMaterialPair, null);
});
