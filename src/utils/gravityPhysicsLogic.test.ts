import test from 'node:test';
import assert from 'node:assert/strict';
import type { TrackedHand, TwoHandGestureSnapshot, Vec3Tuple } from '../types/hololab';
import {
  createGravityBodyFromPart,
  extractHandForceEmitters,
  resolvePartCollisions,
  stepGravityBodies,
} from './gravityPhysicsLogic';

function makeHand(overrides: Partial<TrackedHand> = {}): TrackedHand {
  return {
    handedness: 'Right',
    palmCenter: { x: 0.5, y: 0.5 },
    indexTip: { x: 0.5, y: 0.45 },
    thumbTip: { x: 0.48, y: 0.48 },
    pinchDistance: 0.14,
    isPinching: false,
    isFist: false,
    landmarks: [],
    ...overrides,
  };
}

test('extractHandForceEmitters maps open palm to push and pinch/fist to pull', () => {
  const openPalmSnap: TwoHandGestureSnapshot = {
    handCount: 1,
    hands: [makeHand({ isPinching: false, isFist: false })],
    twoHandDistance: null,
    bothPinching: false,
    gestureLabel: 'Palm',
    tamilGestureLabel: 'Palm',
    sculptProgress: 0,
  };

  const pushEmitters = extractHandForceEmitters(openPalmSnap);
  assert.equal(pushEmitters.length, 1);
  assert.equal(pushEmitters[0].mode, 'push');

  const dualSnap: TwoHandGestureSnapshot = {
    handCount: 2,
    hands: [
      makeHand({ handedness: 'Left', isPinching: true, palmCenter: { x: 0.3, y: 0.5 } }),
      makeHand({ handedness: 'Right', isFist: true, palmCenter: { x: 0.7, y: 0.5 } }),
    ],
    twoHandDistance: 0.4,
    bothPinching: false,
    gestureLabel: '2-Hand Force Field',
    tamilGestureLabel: '2-Hand Force Field',
    sculptProgress: 0,
  };

  const pullEmitters = extractHandForceEmitters(dualSnap);
  assert.equal(pullEmitters.length, 2);
  assert.equal(pullEmitters[0].mode, 'pull');
  assert.equal(pullEmitters[1].mode, 'pull');
  assert.ok(
    pullEmitters[1].strength > pullEmitters[0].strength,
    'Fist gravity well should be stronger than pinch'
  );
});

test('stepGravityBodies drifts parts in 3D space and reacts to push/pull hand forces', () => {
  const b1 = createGravityBodyFromPart('bolt-1', [0.8, 0.35, 0.7], [0.14, 0.14, 0.14], 0);
  const b2 = createGravityBodyFromPart('chassis', [-0.9, 0.35, 0.7], [1.6, 0.8, 1.2], 1);
  assert.ok(b2.mass > b1.mass, 'Larger part should have greater inertial mass');

  const anchors = new Map<string, Vec3Tuple>([
    ['bolt-1', [0.8, 0.35, 0.7]],
    ['chassis', [-0.9, 0.35, 0.7]],
  ]);

  // 1. Open-palm PUSH centered at origin should push bolt-1 outward (+X)
  const initialX = b1.position[0];
  const pushEmitter = extractHandForceEmitters({
    handCount: 1,
    hands: [makeHand({ palmCenter: { x: 0.5, y: 0.5 }, isPinching: false, isFist: false })],
    twoHandDistance: null,
    bothPinching: false,
    gestureLabel: 'Push',
    tamilGestureLabel: 'Push',
    sculptProgress: 0,
  });

  for (let i = 0; i < 15; i++) {
    stepGravityBodies([b1, b2], anchors, pushEmitter, 0.03, i * 0.03);
  }
  assert.ok(b1.position[0] > initialX + 0.1, 'Push emitter should repel part outward');
  assert.ok(
    Math.abs(b1.rotationOffset[0]) + Math.abs(b1.rotationOffset[1]) > 0.01,
    'Drifting body should accumulate zero-G tumble rotation'
  );

  // 2. Pinched PULL emitter at origin should draw part back inward
  const pushedX = b1.position[0];
  b1.velocity = [0, 0, 0];
  const pullEmitter = extractHandForceEmitters({
    handCount: 1,
    hands: [makeHand({ palmCenter: { x: 0.5, y: 0.5 }, isPinching: true, isFist: false })],
    twoHandDistance: null,
    bothPinching: false,
    gestureLabel: 'Pull',
    tamilGestureLabel: 'Pull',
    sculptProgress: 0,
  });

  for (let i = 0; i < 20; i++) {
    stepGravityBodies([b1], anchors, pullEmitter, 0.03, 1 + i * 0.03);
  }
  assert.ok(b1.position[0] < pushedX - 0.05, 'Pull emitter should draw part inward toward hand');
});

test('resolvePartCollisions separates overlapping parts and bounces them elastically while conserving momentum', () => {
  const a = createGravityBodyFromPart('part-a', [-0.22, 0, 0], [0.6, 0.6, 0.6], 0);
  const b = createGravityBodyFromPart('part-b', [0.22, 0, 0], [0.6, 0.6, 0.6], 1);
  // Force head-on collision along X axis
  a.mass = 1.0;
  b.mass = 1.0;
  a.velocity = [1.5, 0, 0];
  b.velocity = [-1.5, 0, 0];
  a.angularVelocity = [0, 0, 0];
  b.angularVelocity = [0, 0, 0];

  const momentumBefore = a.mass * a.velocity[0] + b.mass * b.velocity[0];
  const events = resolvePartCollisions([a, b], 2);

  assert.equal(events.length, 1, 'Should report exactly one collision contact event');
  assert.ok(events[0].impactSpeed > 2.5, 'Impact speed should reflect closing speed');
  assert.ok(a.velocity[0] < -0.9, 'Part A should bounce back in -X');
  assert.ok(b.velocity[0] > 0.9, 'Part B should bounce back in +X');
  assert.ok(
    b.position[0] - a.position[0] >= 0.58,
    'Overlapping bounding boxes should be depenetrated'
  );

  const momentumAfter = a.mass * a.velocity[0] + b.mass * b.velocity[0];
  assert.ok(
    Math.abs(momentumAfter - momentumBefore) < 1e-6,
    'Total linear momentum must be conserved during elastic bounce'
  );
});

test('resolvePartCollisions transfers greater rebound speed to lighter fasteners than heavy chassis and skips separated parts', () => {
  const bolt = createGravityBodyFromPart('lug-bolt', [-0.45, 0, 0], [0.2, 0.2, 0.2], 0);
  const chassis = createGravityBodyFromPart('chassis', [0.45, 0, 0], [1.8, 0.8, 1.2], 1);
  // Overlap slightly along X with glancing Y velocity to verify spin transfer
  bolt.velocity = [2.0, 0.8, 0];
  chassis.velocity = [-0.2, 0, 0];
  bolt.angularVelocity = [0, 0, 0];
  chassis.angularVelocity = [0, 0, 0];

  const pxBefore = bolt.mass * bolt.velocity[0] + chassis.mass * chassis.velocity[0];
  const events = resolvePartCollisions([bolt, chassis], 2);

  assert.equal(events.length, 1);
  assert.ok(bolt.velocity[0] < -0.5, 'Light bolt should sharply rebound off heavy chassis');
  assert.ok(
    Math.abs(bolt.velocity[0] - 2.0) > Math.abs(chassis.velocity[0] - -0.2) * 2,
    'Light bolt should experience a much larger delta-v than heavy chassis'
  );
  assert.ok(
    Math.hypot(bolt.angularVelocity[0], bolt.angularVelocity[1], bolt.angularVelocity[2]) > 0.05,
    'Glancing bounce should impart angular tumble spin'
  );

  const pxAfter = bolt.mass * bolt.velocity[0] + chassis.mass * chassis.velocity[0];
  assert.ok(Math.abs(pxAfter - pxBefore) < 1e-5, 'Momentum conserved in asymmetric collision');

  // Separated parts should emit zero collisions
  const farEvents = resolvePartCollisions(
    [
      createGravityBodyFromPart('p1', [-2.5, 0, 0], [0.4, 0.4, 0.4], 0),
      createGravityBodyFromPart('p2', [2.5, 0, 0], [0.4, 0.4, 0.4], 1),
    ],
    2
  );
  assert.equal(farEvents.length, 0);
});
