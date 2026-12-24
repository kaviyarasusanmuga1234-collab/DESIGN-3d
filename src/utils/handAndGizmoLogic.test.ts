import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyScaleStepClamped,
  computeFourSideRotateButtonPositions,
  computeHandScaleFromDrag,
  computeSideRotateStepEuler,
  shouldShowFourSideRotateOverlay,
} from './handAndGizmoLogic';

test('computeFourSideRotateButtonPositions places buttons outside all 4 edges and respects safe sidebar margin', () => {
  const pos = computeFourSideRotateButtonPositions({
    bounds: {
      corners: [
        { x: 650, y: 260 },
        { x: 850, y: 260 },
        { x: 850, y: 580 },
        { x: 650, y: 580 },
      ],
      center: { x: 750, y: 420 },
    },
    viewportWidth: 1440,
    viewportHeight: 900,
    safeLeftPx: 400,
    offsetPx: 26,
  });

  assert.equal(pos.top.x, 750);
  assert.equal(pos.top.y, 234);
  assert.equal(pos.bottom.x, 750);
  assert.equal(pos.bottom.y, 606);
  assert.equal(pos.left.x, 624);
  assert.equal(pos.left.y, 420);
  assert.equal(pos.right.x, 876);
  assert.equal(pos.right.y, 420);

  // When object is near the left sidebar, left button clamps safely outside sidebar
  const clamped = computeFourSideRotateButtonPositions({
    bounds: {
      corners: [
        { x: 380, y: 20 },
        { x: 520, y: 20 },
        { x: 520, y: 880 },
        { x: 380, y: 880 },
      ],
      center: { x: 450, y: 450 },
    },
    viewportWidth: 1440,
    viewportHeight: 900,
    safeLeftPx: 400,
    safeTopPx: 30,
    safeBottomPx: 80,
  });
  assert.ok(clamped.left.x >= 400);
  assert.ok(clamped.top.y >= 30);
  assert.ok(clamped.bottom.y <= 820);
});

test('computeSideRotateStepEuler rotates yaw on left/right and pitch on top/bottom cleanly', () => {
  const right = computeSideRotateStepEuler([0, 0, 0], 'right', 30);
  assert.ok(right[1] > 0.5 && right[1] < 0.55);
  assert.equal(right[0], 0);

  const left = computeSideRotateStepEuler([0, 0, 0], 'left', 30);
  assert.ok(left[1] < -0.5 && left[1] > -0.55);

  const top = computeSideRotateStepEuler([0, 0, 0], 'top', 30);
  assert.ok(top[0] < -0.5);

  const bottom = computeSideRotateStepEuler([0, 0, 0], 'bottom', 30);
  assert.ok(bottom[0] > 0.5);
});

test('computeHandScaleFromDrag and applyScaleStepClamped decrease and increase size smoothly within bounds', () => {
  const smaller = computeHandScaleFromDrag(1.0, -80, 60);
  assert.ok(smaller < 0.8, `Expected smaller scale, got ${smaller}`);

  const larger = computeHandScaleFromDrag(1.0, 80, -60);
  assert.ok(larger > 1.2, `Expected larger scale, got ${larger}`);

  assert.equal(computeHandScaleFromDrag(1.0, -5000, 5000, 0.2, 3.5), 0.2);
  assert.equal(computeHandScaleFromDrag(1.0, 5000, -5000, 0.2, 3.5), 3.5);

  assert.equal(applyScaleStepClamped(1.0, 0.85), 0.85);
  assert.equal(applyScaleStepClamped(1.0, 1.15), 1.15);
  assert.equal(applyScaleStepClamped(0.22, 0.5), 0.2);
});

test('shouldShowFourSideRotateOverlay hides buttons by default and only shows when enabled AND an object is clicked', () => {
  // Disabled in Tools -> always hidden even if object clicked
  assert.equal(
    shouldShowFourSideRotateOverlay({
      enabledInTools: false,
      hasClickedDrawnObject: true,
      hasClickedModelPart: true,
      hasActiveBounds: true,
    }),
    false
  );

  // Enabled in Tools, but no object clicked -> hidden
  assert.equal(
    shouldShowFourSideRotateOverlay({
      enabledInTools: true,
      hasClickedDrawnObject: false,
      hasClickedModelPart: false,
      hasActiveBounds: true,
    }),
    false
  );

  // Enabled in Tools + clicked model part -> visible
  assert.equal(
    shouldShowFourSideRotateOverlay({
      enabledInTools: true,
      hasClickedDrawnObject: false,
      hasClickedModelPart: true,
      hasActiveBounds: true,
    }),
    true
  );

  // Enabled in Tools + clicked drawn object -> visible
  assert.equal(
    shouldShowFourSideRotateOverlay({
      enabledInTools: true,
      hasClickedDrawnObject: true,
      hasClickedModelPart: false,
      hasActiveBounds: true,
    }),
    true
  );

  // Blocked by modal/crop -> hidden
  assert.equal(
    shouldShowFourSideRotateOverlay({
      enabledInTools: true,
      hasClickedDrawnObject: true,
      hasClickedModelPart: false,
      hasActiveBounds: true,
      blockedByModalOrCrop: true,
    }),
    false
  );
});

