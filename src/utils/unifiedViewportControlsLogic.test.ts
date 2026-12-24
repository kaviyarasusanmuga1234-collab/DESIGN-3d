import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyTwoFingerRotationToEuler,
  clampVec3Offset,
  computeCameraPlaneDragDelta,
  computeTwoFingerTouchDelta,
  computeTwoFingerWheelAction,
  resolveMouseToolCanvasMode,
  resolveTwoFingerSwipeTarget,
  resolveUnifiedDragTarget,
} from './unifiedViewportControlsLogic';

test('resolveUnifiedDragTarget prioritizes direct hits and unifies drawn objects, parts, and active model', () => {
  // Armed draw mode takes priority for stroke drawing
  assert.deepEqual(
    resolveUnifiedDragTarget({
      hitDrawnId: null,
      hitPartId: 'battery',
      selectedDrawnId: null,
      selectedPartId: null,
      hasActiveModel: true,
      pointerDrawArmed: true,
    }),
    { kind: 'draw' }
  );

  // Direct hit on a drawn object grabs that drawn object
  assert.deepEqual(
    resolveUnifiedDragTarget({
      hitDrawnId: 'drawn-1',
      hitPartId: 'battery',
      selectedDrawnId: null,
      selectedPartId: 'screen',
      hasActiveModel: true,
      pointerDrawArmed: false,
    }),
    { kind: 'drawn', id: 'drawn-1' }
  );

  // Direct hit on a model part grabs that specific part
  assert.deepEqual(
    resolveUnifiedDragTarget({
      hitDrawnId: null,
      hitPartId: 'battery',
      selectedDrawnId: 'drawn-1',
      selectedPartId: null,
      hasActiveModel: true,
      pointerDrawArmed: false,
    }),
    { kind: 'part', id: 'battery' }
  );

  // Dragging empty space moves currently selected drawn object or selected part
  assert.deepEqual(
    resolveUnifiedDragTarget({
      hitDrawnId: null,
      hitPartId: null,
      selectedDrawnId: 'drawn-2',
      selectedPartId: null,
      hasActiveModel: true,
      pointerDrawArmed: false,
    }),
    { kind: 'drawn', id: 'drawn-2' }
  );

  assert.deepEqual(
    resolveUnifiedDragTarget({
      hitDrawnId: null,
      hitPartId: null,
      selectedDrawnId: null,
      selectedPartId: 'camera-array',
      hasActiveModel: true,
      pointerDrawArmed: false,
    }),
    { kind: 'part', id: 'camera-array' }
  );

  // With nothing specifically selected, dragging moves the whole active 3D model
  assert.deepEqual(
    resolveUnifiedDragTarget({
      hitDrawnId: null,
      hitPartId: null,
      selectedDrawnId: null,
      selectedPartId: null,
      hasActiveModel: true,
      pointerDrawArmed: false,
    }),
    { kind: 'model' }
  );
});

test('computeTwoFingerWheelAction orbits on 2-finger scroll and zooms on Ctrl+wheel pinch', () => {
  const orbit = computeTwoFingerWheelAction({
    deltaX: 50,
    deltaY: -30,
    ctrlKey: false,
    metaKey: false,
  });
  assert.equal(orbit.kind, 'orbit');
  if (orbit.kind === 'orbit') {
    assert.ok(orbit.deltaYawRad < 0, 'positive deltaX rotates yaw smoothly');
    assert.ok(orbit.deltaPitchRad > 0, 'negative deltaY pitches smoothly');
  }

  const zoomIn = computeTwoFingerWheelAction({
    deltaX: 0,
    deltaY: -40,
    ctrlKey: true,
    metaKey: false,
  });
  assert.equal(zoomIn.kind, 'zoom');
  if (zoomIn.kind === 'zoom') {
    assert.ok(zoomIn.zoomFactor < 1, 'pinch out zooms camera closer');
  }
});

test('computeTwoFingerTouchDelta computes midpoint orbit and pinch zoom accurately', () => {
  const res = computeTwoFingerTouchDelta(
    { x: 100, y: 200 },
    { x: 200, y: 200 },
    { x: 140, y: 180 },
    { x: 280, y: 180 }
  );
  assert.ok(res.deltaYawRad < 0, 'rightward midpoint swipe orbits horizontally');
  assert.ok(res.deltaPitchRad > 0, 'upward midpoint swipe orbits vertically');
  assert.ok(res.zoomFactor < 1, 'spreading two fingers zooms in');
});

test('computeCameraPlaneDragDelta translates screen pixels 1:1 along camera right/up vectors', () => {
  const delta = computeCameraPlaneDragDelta({
    deltaPxX: 100,
    deltaPxY: -50,
    viewportHeight: 900,
    fovDeg: 42,
    distanceToTarget: 7.5,
    camRight: [1, 0, 0],
    camUp: [0, 1, 0],
  });
  assert.ok(delta[0] > 0.5 && delta[0] < 0.8, 'dragging right moves positive X');
  assert.ok(delta[1] > 0.25 && delta[1] < 0.4, 'dragging up moves positive Y');
  assert.equal(delta[2], 0);
});

test('clampVec3Offset bounds extreme drag coordinates safely', () => {
  assert.deepEqual(clampVec3Offset([12.5, -10.2, 1.23456], 7.5), [7.5, -7.5, 1.235]);
});

test('resolveTwoFingerSwipeTarget isolates rotation to selected object/part or whole scene when background clicked', () => {
  assert.deepEqual(
    resolveTwoFingerSwipeTarget({ selectedDrawnId: 'obj-1', selectedPartId: null }),
    { kind: 'drawn', id: 'obj-1' }
  );
  assert.deepEqual(
    resolveTwoFingerSwipeTarget({ selectedDrawnId: null, selectedPartId: 'oled-display' }),
    { kind: 'part', id: 'oled-display' }
  );
  assert.deepEqual(
    resolveTwoFingerSwipeTarget({ selectedDrawnId: null, selectedPartId: null }),
    { kind: 'scene' }
  );
});

test('applyTwoFingerRotationToEuler updates yaw and pitch cleanly and wraps radians', () => {
  const next = applyTwoFingerRotationToEuler([0, 0, 0], -0.2, 0.15, 1.5);
  assert.ok(next[1] > 0.25, 'yaw updates proportionally');
  assert.ok(next[0] < -0.2, 'pitch updates proportionally');
  assert.equal(next[2], 0);

  const wrapped = applyTwoFingerRotationToEuler([0, Math.PI - 0.05, 0], -0.4, 0, 1.5);
  assert.ok(wrapped[1] >= -Math.PI && wrapped[1] <= Math.PI, 'wrapped inside [-PI, PI]');
});

test('resolveMouseToolCanvasMode maps all drawing, rotate, orbit, and edit tools for direct mouse interaction', () => {
  assert.equal(resolveMouseToolCanvasMode({ activeTool: 'brush', pointerDrawArmed: false }), 'draw');
  assert.equal(resolveMouseToolCanvasMode({ activeTool: 'shapes', pointerDrawArmed: false }), 'draw');
  assert.equal(resolveMouseToolCanvasMode({ activeTool: 'move', pointerDrawArmed: true }), 'draw');
  assert.equal(resolveMouseToolCanvasMode({ activeTool: 'transform', pointerDrawArmed: false }), 'rotate_target');
  assert.equal(resolveMouseToolCanvasMode({ activeTool: 'hand_pan', pointerDrawArmed: false }), 'orbit_scene');
  assert.equal(resolveMouseToolCanvasMode({ activeTool: 'hand_pan', pointerDrawArmed: false, handSubMode: 'move' }), 'move_target');
  assert.equal(resolveMouseToolCanvasMode({ activeTool: 'hand_pan', pointerDrawArmed: false, handSubMode: 'size' }), 'scale_target');
  assert.equal(resolveMouseToolCanvasMode({ activeTool: 'hand_pan', pointerDrawArmed: false, handSubMode: 'rotate' }), 'rotate_target');
  assert.equal(resolveMouseToolCanvasMode({ activeTool: 'eraser', pointerDrawArmed: false }), 'click_tool');
  assert.equal(resolveMouseToolCanvasMode({ activeTool: 'paint_bucket', pointerDrawArmed: false }), 'click_tool');
  assert.equal(resolveMouseToolCanvasMode({ activeTool: 'move', pointerDrawArmed: false }), 'move_target');
});

