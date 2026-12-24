import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDrawnShapeObject,
  createLocalSavedModelEntry,
  createShapeFromDragSpan,
  deleteDrawnObjectsByIds,
  HAND_DRAW_SHAPES,
  mergeTwoDrawnObjects,
  parseLocalHandDrawVoiceCommand,
  parseStoredDrawnObjects,
  parseStoredLocalSavedModels,
  simplify3DStrokePoints,
  snapMatchTwoObjects,
  updateDrawnObjectById,
} from './handDrawLogic';

test('catalog includes 3D Line, Box, Square, and core Blender shapes', () => {
  const ids = HAND_DRAW_SHAPES.map((s) => s.id);
  for (const required of ['line3d', 'box', 'square', 'sphere', 'cylinder', 'cone', 'pyramid', 'torus']) {
    assert.ok(ids.includes(required as typeof ids[number]), `Missing shape ${required}`);
  }
});

test('createDrawnShapeObject spawns distinct non-overlapping shapes and centers 3D lines', () => {
  const box = createDrawnShapeObject({ shape: 'box', existing: [], color: '#f59e0b' });
  const square = createDrawnShapeObject({ shape: 'square', existing: [box] });
  assert.notDeepEqual(box.position, square.position);
  assert.equal(box.color, '#f59e0b');
  assert.equal(square.scale[1], 0.1);

  const line = createDrawnShapeObject({
    shape: 'line3d',
    existing: [box, square],
    linePoints: [
      [1, 2, 0],
      [3, 2, 0],
      [5, 4, 0],
    ],
  });
  assert.equal(line.shape, 'line3d');
  assert.equal(line.position[0], 3);
  assert.equal(line.linePoints?.length, 3);
});

test('createShapeFromDragSpan computes realistic 3D dimensions from hand/pointer drag', () => {
  const draggedBox = createShapeFromDragSpan({
    shape: 'box',
    start: [0, 0, 0],
    end: [1.4, 0.8, 0.2],
    existing: [],
    color: '#38bdf8',
    finish: 'glossy',
  });
  assert.equal(draggedBox.position[0], 0.7);
  assert.equal(draggedBox.position[1], 0.4);
  assert.ok(draggedBox.scale[0] >= 1.3);
});

test('updateDrawnObjectById updates color, scale, position, and propagates to merged children', () => {
  const a = createDrawnShapeObject({ shape: 'box', existing: [], color: '#38bdf8' });
  const b = createDrawnShapeObject({ shape: 'sphere', existing: [a], color: '#ef4444' });
  const merged = mergeTwoDrawnObjects([a, b], a.id, b.id);
  assert.ok(merged);
  assert.equal(merged.nextObjects.length, 1);
  assert.equal(merged.mergedObject.shape, 'merged');
  assert.equal(merged.mergedObject.children?.length, 2);

  const recolored = updateDrawnObjectById(merged.nextObjects, merged.mergedObject.id, {
    color: '#10b981',
    position: [1, 1, 0],
  });
  assert.equal(recolored[0].color, '#10b981');
  assert.equal(recolored[0].children?.[0].color, '#10b981');
  assert.equal(recolored[0].children?.[1].color, '#10b981');
});

test('snapMatchTwoObjects aligns secondary object flush on top of primary object', () => {
  const base = createDrawnShapeObject({
    shape: 'box',
    existing: [],
    position: [0, 0, 0],
    scale: [1, 1, 1],
    color: '#f59e0b',
  });
  const top = createDrawnShapeObject({
    shape: 'square',
    existing: [base],
    position: [2.5, 0.2, 1.0],
    scale: [1, 0.2, 1],
    color: '#38bdf8',
  });
  const matched = snapMatchTwoObjects([base, top], base.id, top.id, {
    stackOnTop: true,
    matchColor: true,
  });
  assert.ok(matched);
  const updatedTop = matched.nextObjects.find((o) => o.id === top.id)!;
  assert.equal(updatedTop.position[0], 0);
  assert.equal(updatedTop.position[1], 0.6);
  assert.equal(updatedTop.position[2], 0);
  assert.equal(updatedTop.color, '#f59e0b');
});

test('deleteDrawnObjectsByIds removes selected objects cleanly', () => {
  const a = createDrawnShapeObject({ shape: 'box', existing: [] });
  const b = createDrawnShapeObject({ shape: 'cone', existing: [a] });
  const remaining = deleteDrawnObjectsByIds([a, b], [a.id]);
  assert.equal(remaining.length, 1);
  assert.equal(remaining[0].id, b.id);
});

test('simplify3DStrokePoints removes near-duplicate points while preserving endpoints', () => {
  const simplified = simplify3DStrokePoints(
    [
      [0, 0, 0],
      [0.01, 0.01, 0],
      [0.2, 0.1, 0],
      [0.5, 0.3, 0],
    ],
    0.05
  );
  assert.equal(simplified.length, 3);
  assert.deepEqual(simplified[0], [0, 0, 0]);
  assert.deepEqual(simplified[2], [0.5, 0.3, 0]);
});

test('local saved models serialize and deserialize cleanly across reloads', () => {
  const box = createDrawnShapeObject({ shape: 'box', existing: [], color: '#a855f7' });
  const entry = createLocalSavedModelEntry({
    name: 'My Hand Sketch',
    drawnObjects: [box],
  });
  const raw = JSON.stringify([entry]);
  const parsed = parseStoredLocalSavedModels(raw);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].name, 'My Hand Sketch');
  assert.equal(parsed[0].drawnObjects[0].color, '#a855f7');

  const rawDrawn = JSON.stringify([box]);
  assert.equal(parseStoredDrawnObjects(rawDrawn).length, 1);
});

test('parseLocalHandDrawVoiceCommand recognizes Tamil and English drawing commands', () => {
  const boxCmd = parseLocalHandDrawVoiceCommand('ஒரு பாக்ஸ் கிரியேட் பண்ணு கோல்டு கலர்ல');
  assert.equal(boxCmd?.command.name, 'handDrawAction');
  assert.equal(boxCmd?.command.args.action, 'add_shape');
  assert.equal(boxCmd?.command.args.shape, 'box');
  assert.equal(boxCmd?.command.args.color, '#f59e0b');

  const sqCmd = parseLocalHandDrawVoiceCommand('ஸ்கொயர் கிரியேட் பண்ணு');
  assert.equal(sqCmd?.command.args.shape, 'square');

  const lineCmd = parseLocalHandDrawVoiceCommand('3d லைன் வரையு');
  assert.equal(lineCmd?.command.args.action, 'add_line3d');

  const mergeCmd = parseLocalHandDrawVoiceCommand('ரெண்டு ஆப்ஜெக்டையும் மேட்ச் பண்ணு');
  assert.equal(mergeCmd?.command.args.action, 'merge_objects');

  const saveCmd = parseLocalHandDrawVoiceCommand('இந்த மாடலை லோக்கல்ல சேவ் பண்ணு');
  assert.equal(saveCmd?.command.args.action, 'save_local');

  const delCmd = parseLocalHandDrawVoiceCommand('இந்த ஷேப்பை டெலிட் பண்ணு');
  assert.equal(delCmd?.command.args.action, 'delete_selected');

  const presetCmd = parseLocalHandDrawVoiceCommand('Apply carbon fiber texture to shape');
  assert.equal(presetCmd?.command.name, 'handDrawAction');
  assert.equal(presetCmd?.command.args.action, 'apply_material_preset');
  assert.equal(presetCmd?.command.args.materialPreset, 'carbon_fiber');

  const liveCamOn = parseLocalHandDrawVoiceCommand('லைவ் பேக்ரவுண்ட் கேமரா ஆன் பண்ணு');
  assert.equal(liveCamOn?.command.args.action, 'toggle_live_camera_bg');
  assert.equal(liveCamOn?.command.args.enabled, true);

  const redoCmd = parseLocalHandDrawVoiceCommand('ரீடூ');
  assert.equal(redoCmd?.command.args.action, 'redo');

  const pipeCmd = parseLocalHandDrawVoiceCommand('சர்க்கிள் பைப் கிரியேட் பண்ணு');
  assert.equal(pipeCmd?.command.args.shape, 'circlePipe');

  const wireCmd = parseLocalHandDrawVoiceCommand('Switch shape to wireframe');
  assert.equal(wireCmd?.command.args.action, 'set_wireframe');
  assert.equal(wireCmd?.command.args.wireframe, true);

  const snapThisCmd = parseLocalHandDrawVoiceCommand('snap this');
  assert.equal(snapThisCmd?.command.name, 'handDrawAction');
  assert.equal(snapThisCmd?.command.args.action, 'snap_match');

  const snapOnlyCmd = parseLocalHandDrawVoiceCommand('Snap');
  assert.equal(snapOnlyCmd?.command.args.action, 'snap_match');

  const snapTamilCmd = parseLocalHandDrawVoiceCommand('இதை ஸ்னாப் பண்ணு');
  assert.equal(snapTamilCmd?.command.args.action, 'snap_match');

  const mergeStillWorks = parseLocalHandDrawVoiceCommand('Snap and merge these two objects');
  assert.equal(mergeStillWorks?.command.args.action, 'merge_objects');
});

test('material preset catalog provides Carbon Fiber, Brushed Titanium, and Glowing Neon and propagates to merged shapes', async () => {
  const {
    HAND_DRAW_MATERIAL_PRESETS,
    buildMaterialPresetPatch,
    getHandDrawMaterialPreset,
  } = await import('./handDrawLogic');

  const ids = HAND_DRAW_MATERIAL_PRESETS.map((p) => p.id);
  assert.ok(ids.includes('carbon_fiber'));
  assert.ok(ids.includes('brushed_titanium'));
  assert.ok(ids.includes('glowing_neon'));
  assert.ok(ids.includes('holo_grid'));

  const patch = buildMaterialPresetPatch('brushed_titanium');
  assert.equal(patch.materialPreset, 'brushed_titanium');
  assert.equal(getHandDrawMaterialPreset('brushed_titanium')?.finish, 'metallic');

  const box = createDrawnShapeObject({ shape: 'box', existing: [], materialPreset: 'carbon_fiber' });
  const sphere = createDrawnShapeObject({ shape: 'sphere', existing: [box] });
  const merged = mergeTwoDrawnObjects([box, sphere], box.id, sphere.id);
  assert.ok(merged);
  assert.equal(merged.mergedObject.children?.[0].materialPreset, 'carbon_fiber');

  const updated = updateDrawnObjectById(
    merged.nextObjects,
    merged.mergedObject.id,
    buildMaterialPresetPatch('glowing_neon')
  );
  assert.equal(updated[0].materialPreset, 'glowing_neon');
  assert.equal(updated[0].children?.[0].materialPreset, 'glowing_neon');
  assert.equal(updated[0].children?.[1].materialPreset, 'glowing_neon');

  const saved = createLocalSavedModelEntry({ name: 'Textured Sketch', drawnObjects: updated });
  const restored = parseStoredLocalSavedModels(JSON.stringify([saved]));
  assert.equal(restored[0].drawnObjects[0].materialPreset, 'glowing_neon');
});

test('emissive intensity, wireframe toggle, shape families, two-hand join gesture, and AI shape normalizer work accurately', async () => {
  const {
    buildDrawnObjectFromAiAnalysis,
    evaluateTwoHandJoinGesture,
    getShapesByFamily,
  } = await import('./handDrawLogic');

  // Shape families cover Pipes, Circle, Rectangle, and Triangle
  assert.ok(getShapesByFamily('pipes').some((s) => s.id === 'pipe3d'));
  assert.ok(getShapesByFamily('circle').some((s) => s.id === 'circlePipe'));
  assert.ok(getShapesByFamily('circle').some((s) => s.id === 'circleLine'));
  assert.ok(getShapesByFamily('rectangle').some((s) => s.id === 'rectPipe'));
  assert.ok(getShapesByFamily('triangle').some((s) => s.id === 'triPrism'));
  assert.ok(getShapesByFamily('triangle').some((s) => s.id === 'triPipe'));

  // Emissive intensity & wireframe propagate cleanly to merged children
  const p = createDrawnShapeObject({ shape: 'pipe3d', existing: [], emissiveIntensity: 2.1, wireframe: true });
  assert.equal(p.emissiveIntensity, 2.1);
  assert.equal(p.wireframe, true);
  const c = createDrawnShapeObject({ shape: 'circlePipe', existing: [p] });
  const merged = mergeTwoDrawnObjects([p, c], p.id, c.id, { snapAxis: 'nearest' });
  assert.ok(merged);
  const brightened = updateDrawnObjectById(merged.nextObjects, merged.mergedObject.id, {
    emissiveIntensity: 2.8,
    wireframe: true,
  });
  assert.equal(brightened[0].emissiveIntensity, 2.8);
  assert.equal(brightened[0].children?.[0].emissiveIntensity, 2.8);
  assert.equal(brightened[0].children?.[1].wireframe, true);

  // Two-hand join auto-merge detection
  const mkHand = (x: number, y: number, isPinching: boolean) => ({
    handedness: 'Left' as const,
    landmarks: [],
    palmCenter: { x, y },
    indexTip: { x, y },
    thumbTip: { x, y },
    pinchDistance: isPinching ? 0.02 : 0.12,
    isPinching,
    isFist: false,
  });
  const farEval = evaluateTwoHandJoinGesture([mkHand(0.2, 0.5, true), mkHand(0.8, 0.5, true)]);
  assert.equal(farEval.shouldMerge, false);
  const nearEval = evaluateTwoHandJoinGesture([mkHand(0.46, 0.5, true), mkHand(0.54, 0.5, true)]);
  assert.equal(nearEval.shouldMerge, true);
  assert.equal(nearEval.joinProgress, 1);

  // AI Grounded Shape builder creates clean multi-part DrawnObject3D
  const aiObj = buildDrawnObjectFromAiAnalysis({
    name: 'T-Junction Manifold',
    parts: [
      { shape: 'pipe3d', position: [0, 0, 0], scale: [0.6, 1.4, 0.6], color: '#38bdf8' },
      { shape: 'elbowPipe', position: [0.5, 0.3, 0], scale: [0.6, 0.6, 0.6], materialPreset: 'brushed_titanium' },
    ],
    existing: [],
    sources: [{ title: 'Pipe Engineering Reference', uri: 'https://example.com' }],
  });
  assert.equal(aiObj.shape, 'merged');
  assert.equal(aiObj.children?.length, 2);
  assert.equal(aiObj.sources?.length, 1);
});

test('uniformScale multiplier clamps cleanly, updates objects, and scales half-extents', async () => {
  const { clampUniformScale, estimateDrawnObjectHalfExtents } = await import('./handDrawLogic');

  assert.equal(clampUniformScale(0.05), 0.25);
  assert.equal(clampUniformScale(9.5), 3);
  assert.equal(clampUniformScale(1.8), 1.8);

  const box = createDrawnShapeObject({ shape: 'box', existing: [], scale: [1, 1, 1] });
  assert.equal(box.uniformScale, 1);
  const baseExtents = estimateDrawnObjectHalfExtents(box);

  const scaledList = updateDrawnObjectById([box], box.id, { uniformScale: 2.0 });
  assert.equal(scaledList[0].uniformScale, 2.0);
  const scaledExtents = estimateDrawnObjectHalfExtents(scaledList[0]);
  assert.ok(Math.abs(scaledExtents[0] - baseExtents[0] * 2) < 1e-6);
  assert.ok(Math.abs(scaledExtents[1] - baseExtents[1] * 2) < 1e-6);
});

test('snapPointToPrimaryAxis aligns to dominant X, Y, or Z grid axis when enabled and passes raw point when disabled', async () => {
  const { snapPointToPrimaryAxis } = await import('./handDrawLogic');

  const disabled = snapPointToPrimaryAxis([0, 0, 0], [1.23, 0.44, -0.17], false);
  assert.equal(disabled.lockedAxis, null);
  assert.deepEqual(disabled.point, [1.23, 0.44, -0.17]);

  const xSnap = snapPointToPrimaryAxis([0, 0.5, 0.2], [1.34, 0.62, 0.25], true, 0.1);
  assert.equal(xSnap.lockedAxis, 'x');
  assert.equal(xSnap.point[1], 0.5);
  assert.equal(xSnap.point[2], 0.2);
  assert.ok(Math.abs(xSnap.point[0] - 1.3) < 1e-6);

  const ySnap = snapPointToPrimaryAxis([0.4, 0, 0], [0.5, 1.46, 0.08], true, 0.1);
  assert.equal(ySnap.lockedAxis, 'y');
  assert.equal(ySnap.point[0], 0.4);
  assert.ok(Math.abs(ySnap.point[1] - 1.5) < 1e-6);

  const zSnap = snapPointToPrimaryAxis([0, 0, 0.1], [0.1, 0.05, -0.88], true, 0.1);
  assert.equal(zSnap.lockedAxis, 'z');
  assert.equal(zSnap.point[0], 0);
  assert.equal(zSnap.point[1], 0);
  assert.ok(Math.abs(zSnap.point[2] - -0.9) < 1e-6);

  const onCmd = parseLocalHandDrawVoiceCommand('Turn axis snap on');
  assert.equal(onCmd?.command.args.action, 'toggle_axis_snap');
  assert.equal(onCmd?.command.args.enabled, true);

  const offCmd = parseLocalHandDrawVoiceCommand('Disable axis snap');
  assert.equal(offCmd?.command.args.action, 'toggle_axis_snap');
  assert.equal(offCmd?.command.args.enabled, false);
});

test('3-second proximity hold auto-merge detects close pairs, counts down 3s, and resets when separated or dismissed', async () => {
  const {
    INITIAL_PROXIMITY_MERGE_STATE,
    advanceProximityMergeTimer,
    findClosestDrawnPairInProximity,
  } = await import('./handDrawLogic');

  // Default spawn spacing must NOT false-trigger proximity merge
  const a = createDrawnShapeObject({ shape: 'box', existing: [] });
  const b = createDrawnShapeObject({ shape: 'sphere', existing: [a] });
  assert.equal(findClosestDrawnPairInProximity([a, b], 0.24), null);

  // Moving b right next to a DOES trigger proximity candidate
  const movedB = updateDrawnObjectById([a, b], b.id, { position: [0.65, 0.45, 0.6] });
  const candidate = findClosestDrawnPairInProximity(movedB, 0.24);
  assert.ok(candidate, 'Expected close pair to be detected');

  // Tick at t=1000 starts 3-second countdown
  const s1 = advanceProximityMergeTimer(INITIAL_PROXIMITY_MERGE_STATE, candidate, 1000, 3000);
  assert.equal(s1.phase, 'loading');
  assert.equal(s1.remainingSeconds, 3);

  // Mid-countdown at t=2500 -> 50% progress, 1.5s remaining
  const s2 = advanceProximityMergeTimer(s1, candidate, 2500, 3000);
  assert.equal(s2.phase, 'loading');
  assert.ok(Math.abs(s2.progress - 0.5) < 1e-6);
  assert.ok(Math.abs(s2.remainingSeconds - 1.5) < 1e-6);

  // Complete at t=4000 -> ready_to_merge
  const s3 = advanceProximityMergeTimer(s2, candidate, 4000, 3000);
  assert.equal(s3.phase, 'ready_to_merge');
  assert.equal(s3.progress, 1);

  // Moving apart resets cleanly to idle
  const sReset = advanceProximityMergeTimer(s2, null, 2800, 3000);
  assert.equal(sReset.phase, 'idle');
  assert.equal(sReset.pairKey, null);

  // Dismissed pair stays idle until separated
  const dismissedState = { ...INITIAL_PROXIMITY_MERGE_STATE, dismissedPairKey: candidate.pairKey };
  const sDismissed = advanceProximityMergeTimer(dismissedState, candidate, 5000, 3000);
  assert.equal(sDismissed.phase, 'idle');
});

test('renameDrawnObjectById sanitizes labels, ignores blank edits, and caps length cleanly', async () => {
  const { renameDrawnObjectById, sanitizeDrawnObjectName } = await import('./handDrawLogic');

  assert.equal(sanitizeDrawnObjectName('   Reactor   Core  ', 'Box 1'), 'Reactor Core');
  assert.equal(sanitizeDrawnObjectName('   ', 'Box 1'), 'Box 1');
  assert.equal(sanitizeDrawnObjectName('A'.repeat(80), 'Box 1').length, 48);

  const pipe = createDrawnShapeObject({ shape: 'pipe3d', existing: [] });
  const box = createDrawnShapeObject({ shape: 'box', existing: [pipe] });

  const renamed = renameDrawnObjectById([pipe, box], pipe.id, '  Plasma Conduit  ');
  assert.equal(renamed[0].name, 'Plasma Conduit');
  assert.equal(renamed[1].name, box.name);

  const unchanged = renameDrawnObjectById(renamed, pipe.id, '    ');
  assert.equal(unchanged[0].name, 'Plasma Conduit');
});

test('centerDrawnObjectOnPlane resets coordinates to the exact active 3D drawing plane center and evaluates two-finger taps', async () => {
  const {
    centerDrawnObjectOnPlane,
    computeDrawPlaneCenter,
    evaluateTwoFingerTapGesture,
  } = await import('./handDrawLogic');

  assert.deepEqual(computeDrawPlaneCenter('xy', 0.6), [0, 0, 0.6]);
  assert.deepEqual(computeDrawPlaneCenter('xz', -0.4), [0, -0.4, 0]);
  assert.deepEqual(computeDrawPlaneCenter('yz', 1.2), [1.2, 0, 0]);

  const pipe = createDrawnShapeObject({
    shape: 'pipe3d',
    existing: [],
    position: [1.5, 0.9, -0.8],
  });

  const centeredXY = centerDrawnObjectOnPlane([pipe], pipe.id, 'xy', 0.6);
  assert.ok(centeredXY);
  assert.deepEqual(centeredXY.centeredObject.position, [0, 0, 0.6]);

  const centeredXZ = centerDrawnObjectOnPlane(centeredXY.nextObjects, pipe.id, 'xz', 0.3);
  assert.ok(centeredXZ);
  assert.deepEqual(centeredXZ.centeredObject.position, [0, 0.3, 0]);

  const centeredYZ = centerDrawnObjectOnPlane(centeredXZ.nextObjects, pipe.id, 'yz', -0.5);
  assert.ok(centeredYZ);
  assert.deepEqual(centeredYZ.centeredObject.position, [-0.5, 0, 0]);

  // Two-finger tap gesture acceptance / rejection boundaries
  assert.equal(
    evaluateTwoFingerTapGesture({ touchCount: 2, durationMs: 120, maxMovementPx: 6 }),
    true
  );
  assert.equal(
    evaluateTwoFingerTapGesture({ touchCount: 1, durationMs: 100, maxMovementPx: 2 }),
    false
  );
  assert.equal(
    evaluateTwoFingerTapGesture({ touchCount: 3, durationMs: 100, maxMovementPx: 2 }),
    false
  );
  assert.equal(
    evaluateTwoFingerTapGesture({ touchCount: 2, durationMs: 520, maxMovementPx: 4 }),
    false
  );
  assert.equal(
    evaluateTwoFingerTapGesture({ touchCount: 2, durationMs: 120, maxMovementPx: 45 }),
    false
  );
});

test('Material Gallery holographic shaders validate, build clean patches, and propagate to merged children', async () => {
  const {
    HAND_DRAW_HOLO_SHADERS,
    buildHoloShaderPatch,
    buildMaterialPresetPatch,
    getHandDrawHoloShader,
    isValidHoloShaderId,
  } = await import('./handDrawLogic');

  const ids = HAND_DRAW_HOLO_SHADERS.map((s) => s.id);
  assert.ok(ids.includes('energy_field'));
  assert.ok(ids.includes('pulsing_neon'));
  assert.ok(ids.includes('distorted_glass'));
  assert.equal(HAND_DRAW_HOLO_SHADERS.length, 6);

  assert.equal(isValidHoloShaderId('energy_field'), true);
  assert.equal(isValidHoloShaderId('distorted_glass'), true);
  assert.equal(isValidHoloShaderId('unknown_shader'), false);

  const energySpec = getHandDrawHoloShader('energy_field');
  assert.ok(energySpec);
  const patch = buildHoloShaderPatch('energy_field');
  assert.equal(patch.holoShader, 'energy_field');
  assert.equal('materialPreset' in patch && patch.materialPreset, 'none');

  const clearPatch = buildHoloShaderPatch('none');
  assert.equal(clearPatch.holoShader, 'none');

  // Applying a holographic shader to a merged object propagates to all children
  const a = createDrawnShapeObject({ shape: 'pipe3d', existing: [] });
  const b = createDrawnShapeObject({ shape: 'box', existing: [a] });
  const merged = mergeTwoDrawnObjects([a, b], a.id, b.id);
  assert.ok(merged);

  const styled = updateDrawnObjectById(merged.nextObjects, merged.mergedObject.id, patch);
  assert.equal(styled[0].holoShader, 'energy_field');
  assert.equal(styled[0].materialPreset, 'none');
  assert.equal(styled[0].children?.[0].holoShader, 'energy_field');
  assert.equal(styled[0].children?.[1].holoShader, 'energy_field');

  // Switching back to a standard material preset resets holoShader cleanly
  const presetPatch = buildMaterialPresetPatch('carbon_fiber');
  const reverted = updateDrawnObjectById(styled, styled[0].id, presetPatch);
  assert.equal(reverted[0].materialPreset, 'carbon_fiber');
  assert.equal(reverted[0].holoShader, 'none');
  assert.equal(reverted[0].children?.[0].holoShader, 'none');
});

test('computeObjectSpatialMarkerData outputs exact floor/axis projections and formatted XYZ label', async () => {
  const { computeObjectSpatialMarkerData } = await import('./handDrawLogic');

  const marker = computeObjectSpatialMarkerData({
    id: 'obj-1',
    name: 'Arc Conduit',
    position: [1.25, 0.8, -0.45],
  });
  assert.deepEqual(marker.position, [1.25, 0.8, -0.45]);
  assert.deepEqual(marker.floorPoint, [1.25, 0, -0.45]);
  assert.deepEqual(marker.xAxisPoint, [1.25, 0, 0]);
  assert.deepEqual(marker.zAxisPoint, [0, 0, -0.45]);
  assert.equal(marker.heightMeters, 0.8);
  assert.equal(marker.label, 'X +1.25  Y +0.80  Z -0.45');
});

test('AXIS_ORIGIN_RESET_POSE targets exact (0,0,0) origin and isTargetAtAxisOrigin validates tolerance', async () => {
  const { AXIS_ORIGIN_RESET_POSE, isTargetAtAxisOrigin } = await import('./handDrawLogic');

  assert.deepEqual(AXIS_ORIGIN_RESET_POSE.cameraTarget, [0, 0, 0]);
  assert.equal(AXIS_ORIGIN_RESET_POSE.planeAxis, 'xy');
  assert.equal(AXIS_ORIGIN_RESET_POSE.planeDepth, 0);
  assert.equal(isTargetAtAxisOrigin([0, 0, 0]), true);
  assert.equal(isTargetAtAxisOrigin([0.005, -0.004, 0.002]), true);
  assert.equal(isTargetAtAxisOrigin([-0.35, 0.25, 0]), false);
  assert.equal(isTargetAtAxisOrigin([1.2, 0, -0.5]), false);
});

test('computeCoordGridShadowOcclusion maps 0..1 shadow intensity to depth occlusion and backdrop contrast', async () => {
  const {
    clampCoordGridShadowIntensity,
    computeCoordGridShadowOcclusion,
  } = await import('./handDrawLogic');

  assert.equal(clampCoordGridShadowIntensity(-0.5), 0);
  assert.equal(clampCoordGridShadowIntensity(1.8), 1);
  assert.equal(clampCoordGridShadowIntensity(0.45), 0.45);

  const xray = computeCoordGridShadowOcclusion(0);
  const mid = computeCoordGridShadowOcclusion(0.55);
  const full = computeCoordGridShadowOcclusion(1);

  assert.ok(xray.occludedLineOpacity > 0.5, '0% shadow intensity keeps occluded grid lines prominent');
  assert.ok(mid.occludedLineOpacity > 0 && mid.occludedLineOpacity < xray.occludedLineOpacity);
  assert.equal(full.occludedLineOpacity, 0, '100% shadow intensity fully occludes grid lines behind parts');
  assert.equal(full.occludedRailOpacity, 0);
  assert.ok(full.shadowFloorOpacity > mid.shadowFloorOpacity);
  assert.ok(mid.shadowFloorOpacity > xray.shadowFloorOpacity);
});

test('stepCoordGridFade and computeHudFadeEase animate smooth HUD fade-in and fade-out without overshoot', async () => {
  const { computeHudFadeEase, stepCoordGridFade } = await import('./handDrawLogic');

  assert.equal(computeHudFadeEase(0), 0);
  assert.equal(computeHudFadeEase(0.5), 0.5);
  assert.equal(computeHudFadeEase(1), 1);
  assert.ok(computeHudFadeEase(0.25) < 0.25, 'Ease-in starts gently');
  assert.ok(computeHudFadeEase(0.75) > 0.75, 'Ease-out settles smoothly');

  // Fade-in progression 0 -> 1 over ~0.36s
  let fade = 0;
  for (let i = 0; i < 6; i++) {
    fade = stepCoordGridFade(fade, 1, 0.03, 0.36);
  }
  assert.ok(fade > 0.4 && fade < 0.6, `Mid fade-in expected ~0.5, got ${fade}`);
  for (let i = 0; i < 12; i++) {
    fade = stepCoordGridFade(fade, 1, 0.03, 0.36);
  }
  assert.equal(fade, 1);

  // Fade-out progression 1 -> 0 cleanly settles to 0
  for (let i = 0; i < 6; i++) {
    fade = stepCoordGridFade(fade, 0, 0.03, 0.36);
  }
  assert.ok(fade > 0.4 && fade < 0.6, `Mid fade-out expected ~0.5, got ${fade}`);
  for (let i = 0; i < 12; i++) {
    fade = stepCoordGridFade(fade, 0, 0.03, 0.36);
  }
  assert.equal(fade, 0);
});

test('120+ 3D shape catalog has unique IDs across all 10 families and supports keyword search', async () => {
  const { getShapesByFamily, searchHandDrawShapes } = await import('./handDrawLogic');

  assert.ok(HAND_DRAW_SHAPES.length >= 100, `Expected >=100 shapes, got ${HAND_DRAW_SHAPES.length}`);
  const uniqueIds = new Set(HAND_DRAW_SHAPES.map((s) => s.id));
  assert.equal(uniqueIds.size, HAND_DRAW_SHAPES.length, 'All shape IDs must be unique');

  const families = [
    'pipes',
    'circle',
    'rectangle',
    'triangle',
    'polyhedra',
    'mechanical',
    'architecture',
    'aerospace',
    'electronics',
    'symbols',
  ] as const;
  for (const fam of families) {
    assert.ok(getShapesByFamily(fam).length >= 5, `Family ${fam} should contain shapes`);
  }

  const gears = searchHandDrawShapes('gear');
  assert.ok(gears.some((s) => s.id === 'spurGear'));
  const stars = searchHandDrawShapes('star');
  assert.ok(stars.some((s) => s.id === 'star5'));
  const aeroSearch = searchHandDrawShapes('wing', 'aerospace');
  assert.ok(aeroSearch.length >= 1);
  assert.ok(aeroSearch.every((s) => s.family === 'aerospace'));
});

test('precision any-degree rotation, size increase/decrease, and multi-unit CAD measurements compute accurately', async () => {
  const {
    adjustObjectAxisSizeMeters,
    adjustUniformScaleStep,
    computeObjectMeasurements,
    degreesToRadians,
    formatMeasurementMeters,
    normalizeDegrees,
    nudgeObjectRotationDegrees,
    radiansToDegrees,
    setObjectRotationAxisDegrees,
  } = await import('./handDrawLogic');

  assert.equal(normalizeDegrees(270), -90);
  assert.equal(normalizeDegrees(-225), 135);
  assert.equal(normalizeDegrees(37.5), 37.5);
  assert.ok(Math.abs(radiansToDegrees(degreesToRadians(47.25)) - 47.25) < 0.15);

  const gear = createDrawnShapeObject({ shape: 'spurGear', existing: [], scale: [1, 0.5, 1] });
  const rotY = setObjectRotationAxisDegrees(gear.rotation, 1, 47.5);
  assert.ok(Math.abs(radiansToDegrees(rotY[1]) - 47.5) < 0.15);

  const nudged = nudgeObjectRotationDegrees(rotY, 1, 45);
  assert.ok(Math.abs(radiansToDegrees(nudged[1]) - 92.5) < 0.2);

  assert.equal(adjustUniformScaleStep(1.0, 0.1), 1.1);
  assert.equal(adjustUniformScaleStep(1.0, -0.25), 0.75);
  assert.equal(adjustUniformScaleStep(0.3, -0.25), 0.25);

  const resizedScale = adjustObjectAxisSizeMeters(gear.scale, gear.uniformScale, 0, 2.0);
  assert.equal(resizedScale[0], 2.0);
  assert.equal(resizedScale[1], 0.5);

  const mCm = computeObjectMeasurements(gear, 'cm');
  const mMm = computeObjectMeasurements(gear, 'mm');
  const mIn = computeObjectMeasurements(gear, 'in');
  assert.equal(mCm.widthLabel, '100.0 cm');
  assert.equal(mMm.widthLabel, '1000 mm');
  assert.ok(mIn.widthLabel.endsWith(' in'));
  assert.equal(formatMeasurementMeters(1.25, 'm'), '1.25 m');
  assert.ok(mCm.volumeCubicMeters > 0 && mCm.diagonalMeters > mCm.widthMeters);
});


