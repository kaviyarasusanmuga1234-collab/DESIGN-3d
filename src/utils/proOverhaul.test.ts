import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCornerCropScalePatch,
  createDefaultCornerDeforms,
  deformVertexByCorners,
  measurementUnitValueToMeters,
  metersToMeasurementUnitValue,
  resetSingleCornerDeform,
  updateSingleCornerDeform,
} from './cornerDeformLogic';
import {
  ONLINE_REAL_ECE_CATALOG,
  convertDrawnObjectToLibraryItem,
  convertLibraryItemToDrawnObject,
  findComponentByNameInLibraries,
  upsertCustomComponentInLibrary,
} from './customComponentLibrary';
import {
  buildElectronicsCircuitScene,
  parseUniversalVoiceCommand,
} from './electronicsLabLogic';
import { computeSmoothedHandPoint } from '../services/handTracker';
import type { DrawnObject3D } from '../types/hololab';

test('cornerDeformLogic isolates deformation to selected corner without disturbing opposite corners', () => {
  const base = createDefaultCornerDeforms();
  const updated = updateSingleCornerDeform(base, 0, {
    dx: -0.25,
    dz: 0.35,
    bendDeg: 45,
    chamfer: 0.2,
  });

  assert.equal(updated[0].dx, -0.25);
  assert.equal(updated[0].bendDeg, 45);
  assert.deepEqual(updated[1], base[1]);
  assert.deepEqual(updated[2], base[2]);
  assert.deepEqual(updated[3], base[3]);

  // Top-Left quadrant (-0.5, +0.5, 0) moves significantly
  const deformedTL = deformVertexByCorners(-0.5, 0.5, 0, [0.5, 0.5, 0.5], updated);
  assert.notEqual(deformedTL[0], -0.5);
  assert.notEqual(deformedTL[2], 0);

  // Opposite Bottom-Right corner (+0.5, -0.5, 0) stays completely pinned!
  const pinnedBR = deformVertexByCorners(0.5, -0.5, 0, [0.5, 0.5, 0.5], updated);
  assert.deepEqual(pinnedBR, [0.5, -0.5, 0]);

  const reset = resetSingleCornerDeform(updated, 0);
  assert.deepEqual(reset[0], base[0]);
});

test('measurement unit conversions convert 83 cm <-> 0.83 m accurately', () => {
  assert.equal(measurementUnitValueToMeters(83, 'cm'), 0.83);
  assert.equal(metersToMeasurementUnitValue(0.83, 'cm'), 83);
  assert.equal(measurementUnitValueToMeters(120, 'mm'), 0.12);
  assert.equal(metersToMeasurementUnitValue(0.12, 'mm'), 120);
});

test('computeCornerCropScalePatch expands object scale cleanly from corner drag', () => {
  const scaled = computeCornerCropScalePatch({
    currentScale: [1, 1, 1],
    cornerIndex: 1, // Top-Right (+x, +y)
    dragDeltaPxX: 40,
    dragDeltaPxY: -40,
    boxWidthPx: 200,
    boxHeightPx: 200,
  });
  assert.ok(scaled[0] > 1.1);
  assert.ok(scaled[1] > 1.1);
  assert.equal(scaled[2], 1);
});

test('customComponentLibrary deduplicates, searches, and roundtrips DrawnObject3D pro properties', () => {
  assert.ok(ONLINE_REAL_ECE_CATALOG.some((c) => c.id === 'online-esp32-wroom32'));
  assert.ok(ONLINE_REAL_ECE_CATALOG.some((c) => c.id === 'online-arduino-uno-r3'));
  assert.ok(ONLINE_REAL_ECE_CATALOG.some((c) => c.id === 'online-rpi5-sbc'));

  const esp32 = ONLINE_REAL_ECE_CATALOG.find((c) => c.id === 'online-esp32-wroom32')!;
  const lib1 = upsertCustomComponentInLibrary([], esp32);
  const lib2 = upsertCustomComponentInLibrary(lib1, esp32);
  assert.equal(lib2.length, 1);

  const obj: DrawnObject3D = {
    id: 'obj-1234',
    name: 'Stark Drone Frame',
    shape: 'box',
    pcbVariant: 'custom',
    position: [0, 0.5, 0],
    rotation: [0, 0, 0],
    scale: [1.2, 0.4, 0.8],
    uniformScale: 1,
    color: '#38bdf8',
    finish: 'metallic',
    materialPreset: 'none',
    holoShader: 'none',
    emissiveIntensity: 0.3,
    wireframe: false,
    surfaceText: 'STARK-83',
    showProGrid: true,
    createdAt: 1000,
  };

  const savedItem = convertDrawnObjectToLibraryItem(obj);
  const mergedLib = upsertCustomComponentInLibrary(lib2, savedItem);
  assert.equal(mergedLib.length, 2);

  const foundSaved = findComponentByNameInLibraries('Stark Drone Frame', mergedLib);
  assert.ok(foundSaved);
  assert.equal(foundSaved.id, savedItem.id);

  const respawned = convertLibraryItemToDrawnObject(foundSaved, 1);
  assert.equal(respawned.surfaceText, 'STARK-83');
  assert.equal(respawned.showProGrid, true);
  assert.equal(respawned.pcbVariant, 'custom');

  const foundEsp = findComponentByNameInLibraries('esp32', mergedLib);
  assert.ok(foundEsp);
  assert.equal(foundEsp.pcbVariant, 'esp32');
});

test('buildElectronicsCircuitScene creates real PCB board variant + physical 3D jumper wires', () => {
  const scene = buildElectronicsCircuitScene('ESP32 2 LED blink PCB');
  const mcu = scene.objects.find((o) => o.pcbVariant === 'esp32');
  const wires = scene.objects.filter((o) => o.shape === 'line3d' && (o.linePoints?.length ?? 0) >= 2);
  assert.ok(mcu, 'Expected ESP32 object with pcbVariant="esp32"');
  assert.ok(wires.length >= 2, 'Expected physical 3D jumper wire traces connecting components');
});

test('parseUniversalVoiceCommand routes auto-rotate, scanner, dimensions, surface text, crop, and library recall', () => {
  const rotOff = parseUniversalVoiceCommand('auto rotation off');
  assert.equal(rotOff?.kind, 'toggle_auto_rotate');
  assert.equal(rotOff?.payload.enabled, false);

  const rotOffTamil = parseUniversalVoiceCommand('ஆட்டோ ரொட்டேஷன் ஆஃப் பண்ணு');
  assert.equal(rotOffTamil?.kind, 'toggle_auto_rotate');
  assert.equal(rotOffTamil?.payload.enabled, false);

  const scan = parseUniversalVoiceCommand('open camera 3d scanner');
  assert.equal(scan?.kind, 'open_camera_scanner');

  const dim = parseUniversalVoiceCommand('set width 83 cm');
  assert.equal(dim?.kind, 'set_dimension');
  assert.equal(dim?.payload.axisIndex, 0);
  assert.equal(dim?.payload.value, 83);
  assert.equal(dim?.payload.unit, 'cm');

  const txt = parseUniversalVoiceCommand('write text Stark');
  assert.equal(txt?.kind, 'write_surface_text');
  assert.equal(txt?.payload.text, 'Stark');

  const recall = parseUniversalVoiceCommand('call my esp32');
  assert.equal(recall?.kind, 'library_recall');

  const crop = parseUniversalVoiceCommand('activate crop tool');
  assert.equal(crop?.kind, 'ui_action');
  assert.equal(crop?.payload.button, 'activate_crop');
});

test('computeSmoothedHandPoint clamps normalized bounds and tracks with sensitivity scaling', () => {
  const p1 = computeSmoothedHandPoint(null, { x: 0.75, y: 0.25 }, 1.8);
  assert.ok(p1.x > 0.75 && p1.x <= 0.99);
  assert.ok(p1.y < 0.25 && p1.y >= 0.01);

  const clamped = computeSmoothedHandPoint(null, { x: 1.5, y: -0.5 }, 2.0);
  assert.equal(clamped.x, 0.99);
  assert.equal(clamped.y, 0.01);

  const p2 = computeSmoothedHandPoint(p1, { x: 0.85, y: 0.2 }, 1.8);
  assert.ok(p2.x > p1.x && p2.x <= 0.99);
});
