import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HAND_DRAW_SHAPE_FAMILIES,
  HAND_DRAW_SHAPES,
  adjustObjectAxisSizeMeters,
  adjustUniformScaleStep,
  computeObjectMeasurements,
  createDrawnShapeObject,
  degreesToRadians,
  formatMeasurementMeters,
  getShapeDefaultScale,
  normalizeDegrees,
  nudgeObjectRotationDegrees,
  radiansToDegrees,
  searchHandDrawShapes,
  setObjectRotationAxisDegrees,
} from './handDrawLogic';
import {
  PHOTOSHOP_TOOLS,
  adjustHexLuminance,
  cloneDrawnObjectsForClipboard,
  findMagicWandSimilarObjectIds,
  pasteDrawnObjectsFromClipboard,
  resolveStudioShortcut,
} from './photoshopToolsLogic';

test('120+ 3D shapes catalog provides >= 100 unique shapes across 10 categories with search', () => {
  assert.ok(
    HAND_DRAW_SHAPES.length >= 100,
    `Expected at least 100 shapes, got ${HAND_DRAW_SHAPES.length}`
  );
  assert.equal(HAND_DRAW_SHAPE_FAMILIES.length, 10);

  const uniqueIds = new Set(HAND_DRAW_SHAPES.map((s) => s.id));
  assert.equal(uniqueIds.size, HAND_DRAW_SHAPES.length, 'Every shape ID must be unique');

  for (const s of HAND_DRAW_SHAPES) {
    const def = getShapeDefaultScale(s.id);
    assert.equal(def.length, 3);
    assert.ok(def[0] > 0 && def[1] > 0 && def[2] > 0);
  }

  const gearResults = searchHandDrawShapes('gear', 'all');
  assert.ok(gearResults.some((s) => s.id === 'spurGear'));
  assert.ok(gearResults.some((s) => s.id === 'bevelGear'));

  const mechOnly = searchHandDrawShapes('', 'mechanical');
  assert.ok(mechOnly.length >= 10);
  assert.ok(mechOnly.every((s) => s.family === 'mechanical'));
});

test('shape handling: rotate any degree, size increase/decrease, and multi-unit size measurement', () => {
  assert.equal(normalizeDegrees(370), 10);
  assert.equal(normalizeDegrees(-190), 170);
  assert.equal(normalizeDegrees(180), 180);

  const rot45 = setObjectRotationAxisDegrees([0, 0, 0], 1, 45);
  assert.equal(radiansToDegrees(rot45[1]), 45);
  assert.equal(rot45[0], 0);
  assert.equal(rot45[2], 0);

  const rotExact = setObjectRotationAxisDegrees([0, 0, 0], 0, 137);
  assert.equal(radiansToDegrees(rotExact[0]), 137);
  assert.ok(Math.abs(degreesToRadians(90) - Math.PI / 2) < 0.005);

  const nudged = nudgeObjectRotationDegrees(rot45, 1, 90);
  assert.equal(radiansToDegrees(nudged[1]), 135);

  // Size increase / decrease steps
  assert.equal(adjustUniformScaleStep(1, 0.25), 1.25);
  assert.equal(adjustUniformScaleStep(1, -0.1), 0.9);
  assert.equal(adjustUniformScaleStep(2.9, 0.5), 3);
  assert.equal(adjustUniformScaleStep(0.3, -0.5), 0.25);

  const axisAdjusted = adjustObjectAxisSizeMeters([1, 1, 1], 2, 0, 2.4);
  assert.equal(axisAdjusted[0], 1.2);
  assert.equal(axisAdjusted[1], 1);

  // Live size measurement in cm, mm, m, in
  const gear = {
    ...createDrawnShapeObject({
      shape: 'spurGear',
      existing: [],
      scale: [1.0, 0.8, 0.5],
      rotation: setObjectRotationAxisDegrees([0, 0, 0], 1, 60),
    }),
    uniformScale: 1.5,
  };

  const cm = computeObjectMeasurements(gear, 'cm');
  assert.equal(cm.widthMeters, 1.5);
  assert.equal(cm.heightMeters, 1.2);
  assert.equal(cm.depthMeters, 0.75);
  assert.equal(cm.widthLabel, '150.0 cm');
  assert.equal(cm.heightLabel, '120.0 cm');
  assert.equal(cm.depthLabel, '75.0 cm');
  assert.equal(cm.rotationDeg[1], 60);

  const mm = computeObjectMeasurements(gear, 'mm');
  assert.equal(mm.widthLabel, '1500 mm');
  assert.equal(formatMeasurementMeters(1.5, 'm'), '1.50 m');
  assert.ok(formatMeasurementMeters(1.0, 'in').includes('39.4 in'));
});

test('studio shortcuts resolve Ctrl+C copy, Ctrl+P/Ctrl+V paste, Photoshop tools, and ignore typing inputs', () => {
  assert.deepEqual(
    resolveStudioShortcut({ key: 'c', ctrlKey: true }),
    { type: 'copy_selected' }
  );
  assert.deepEqual(
    resolveStudioShortcut({ key: 'p', ctrlKey: true }),
    { type: 'paste_clipboard' }
  );
  assert.deepEqual(
    resolveStudioShortcut({ key: 'v', ctrlKey: true }),
    { type: 'paste_clipboard' }
  );
  assert.deepEqual(
    resolveStudioShortcut({ key: 'x', ctrlKey: true }),
    { type: 'cut_selected' }
  );
  assert.deepEqual(
    resolveStudioShortcut({ key: 'd', ctrlKey: true }),
    { type: 'duplicate_selected' }
  );
  assert.deepEqual(
    resolveStudioShortcut({ key: 'z', ctrlKey: true }),
    { type: 'undo' }
  );
  assert.deepEqual(
    resolveStudioShortcut({ key: 'y', ctrlKey: true }),
    { type: 'redo' }
  );
  assert.deepEqual(
    resolveStudioShortcut({ key: 'b' }),
    { type: 'select_ps_tool', tool: 'brush' }
  );
  assert.deepEqual(
    resolveStudioShortcut({ key: 's' }),
    { type: 'select_ps_tool', tool: 'clone_stamp' }
  );
  assert.deepEqual(
    resolveStudioShortcut({ key: 'u' }),
    { type: 'select_ps_tool', tool: 'shapes' }
  );
  assert.deepEqual(
    resolveStudioShortcut({ key: 'd' }),
    { type: 'select_ps_tool', tool: 'brush' }
  );
  assert.deepEqual(
    resolveStudioShortcut({ key: 'h' }),
    { type: 'select_ps_tool', tool: 'hand_pan' }
  );
  assert.deepEqual(
    resolveStudioShortcut({ key: '-' }),
    { type: 'size_decrease' }
  );
  assert.deepEqual(
    resolveStudioShortcut({ key: '+' }),
    { type: 'size_increase' }
  );
  assert.equal(
    resolveStudioShortcut({ key: 'c', ctrlKey: true, isTypingInput: true }),
    null
  );
  assert.ok(PHOTOSHOP_TOOLS.length >= 20);
});

test('clipboard copy/paste clones deeply with fresh IDs and offsets, plus Magic Wand and Dodge/Burn', () => {
  const a = createDrawnShapeObject({ shape: 'spurGear', existing: [], color: '#38bdf8' });
  const b = createDrawnShapeObject({ shape: 'bevelGear', existing: [a], color: '#ef4444' });
  const c = createDrawnShapeObject({ shape: 'heart3d', existing: [a, b], color: '#10b981' });

  const copied = cloneDrawnObjectsForClipboard([a, b, c], [a.id]);
  assert.equal(copied.length, 1);
  assert.equal(copied[0].id, a.id);

  const pasted = pasteDrawnObjectsFromClipboard(copied, 1);
  assert.equal(pasted.length, 1);
  assert.notEqual(pasted[0].id, a.id);
  assert.ok(pasted[0].name.endsWith('Copy'));
  assert.ok(pasted[0].position[0] > a.position[0]);

  // Magic wand matches same family (mechanical: spurGear + bevelGear)
  const wandIds = findMagicWandSimilarObjectIds([a, b, c], a.id);
  assert.ok(wandIds.includes(a.id));
  assert.ok(wandIds.includes(b.id));
  assert.ok(!wandIds.includes(c.id));

  // Dodge lightens, Burn darkens
  const lighter = adjustHexLuminance('#204080', 0.25);
  const darker = adjustHexLuminance('#204080', -0.25);
  assert.notEqual(lighter, '#204080');
  assert.notEqual(darker, '#204080');
  assert.ok(parseInt(lighter.slice(1, 3), 16) > parseInt('20', 16));
  assert.ok(parseInt(darker.slice(1, 3), 16) < parseInt('20', 16));
});
