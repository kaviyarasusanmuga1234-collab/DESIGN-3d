import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampPopupOffset,
  computeDraggedPopupOffset,
  createEmptyWorkspaceBlueprintModel,
} from './draggablePopupLogic';

test('clampPopupOffset clamps drag offsets within viewport range and handles non-finite inputs', () => {
  assert.deepEqual(clampPopupOffset({ dx: 120, dy: -85 }, 500), { dx: 120, dy: -85 });
  assert.deepEqual(clampPopupOffset({ dx: 900, dy: -950 }, 400), { dx: 400, dy: -400 });
  assert.deepEqual(clampPopupOffset({ dx: Number.NaN, dy: Number.POSITIVE_INFINITY }, 400), {
    dx: 0,
    dy: 0,
  });
});

test('computeDraggedPopupOffset computes delta from pointer drag start and clamps', () => {
  const next = computeDraggedPopupOffset(
    { dx: 20, dy: 10 },
    { x: 100, y: 150 },
    { x: 240, y: 110 },
    600
  );
  assert.deepEqual(next, { dx: 160, dy: -30 });
});

test('createEmptyWorkspaceBlueprintModel creates an empty 3D canvas with zero parts (no phone model)', () => {
  const emptyModel = createEmptyWorkspaceBlueprintModel(2);
  assert.equal(emptyModel.parts.length, 0);
  assert.equal(emptyModel.name, 'Empty 3D Canvas');
  assert.ok(!emptyModel.id.includes('smartphone'));
});
