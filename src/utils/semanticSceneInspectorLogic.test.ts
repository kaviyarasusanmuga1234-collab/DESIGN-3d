import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeSceneForLogicalAssemblies,
  applyLogicalAssemblyMerge,
  classifyDrawnObjectCategory,
  computeDeltaVector3D,
  computeEuclideanDistance3D,
  createDefaultCarDrawnObject,
  createDefaultMotorDrawnObject,
} from './semanticSceneInspectorLogic';
import type { DrawnObject3D } from '../types/hololab';

const makeDrawnObject = (overrides: Partial<DrawnObject3D>): DrawnObject3D => ({
  id: overrides.id ?? 'obj-1',
  name: overrides.name ?? 'Custom Object',
  shape: overrides.shape ?? 'box',
  color: overrides.color ?? '#00f3ff',
  finish: overrides.finish ?? 'metallic',
  position: overrides.position ?? [0.5, 0.2, 0.1],
  rotation: overrides.rotation ?? [0, 0, 0],
  scale: overrides.scale ?? [1, 1, 1],
  createdAt: overrides.createdAt ?? 1000,
});

test('computeEuclideanDistance3D and computeDeltaVector3D compute accurate 3D metrics', () => {
  assert.equal(computeEuclideanDistance3D([0, 0, 0], [3, 4, 0]), 5);
  assert.deepEqual(computeDeltaVector3D([1.5, 0.5, -0.25], [0.5, 0.25, 0.25]), [1, 0.25, -0.5]);
});

test('classifyDrawnObjectCategory classifies car, motor, pcb, sensor, power, house, and fan', () => {
  assert.equal(classifyDrawnObjectCategory(makeDrawnObject({ name: 'Brushless DC Motor' })), 'motor');
  assert.equal(classifyDrawnObjectCategory(makeDrawnObject({ name: 'ESP32 Wi-Fi Board' })), 'pcb');
  assert.equal(classifyDrawnObjectCategory(makeDrawnObject({ name: 'Ultrasonic Sensor HC-SR04' })), 'sensor');
  assert.equal(classifyDrawnObjectCategory(makeDrawnObject({ name: 'LiPo Battery Pack' })), 'power');
  assert.equal(classifyDrawnObjectCategory(makeDrawnObject({ name: 'Sports Car Chassis' })), 'vehicle');
  assert.equal(classifyDrawnObjectCategory(makeDrawnObject({ name: 'Smart House Room' })), 'house');
  assert.equal(classifyDrawnObjectCategory(makeDrawnObject({ name: 'Ceiling Turbine Fan' })), 'fan');
});

test('analyzeSceneForLogicalAssemblies detects relative positions of car and motor and suggests engine bay mount', () => {
  const car = createDefaultCarDrawnObject([0, 0.35, 0]);
  const motor = createDefaultMotorDrawnObject([1.2, 0.35, 0.4]);

  const { nodes, suggestions } = analyzeSceneForLogicalAssemblies({
    drawnObjects: [car, motor],
  });

  assert.equal(nodes.length, 2);
  assert.ok(suggestions.length >= 1);
  const top = suggestions[0];
  assert.equal(top.mergeMode, 'inside_engine_bay');
  assert.equal(top.actionKind, 'merge_drawn_pair');
  assert.equal(top.isPrimaryMotorCarMount, true);
  assert.ok(top.title.toLowerCase().includes('mount'));
});

test('applyLogicalAssemblyMerge merges motor inside car engine bay with translucent cutaway shell', () => {
  const car = createDefaultCarDrawnObject([0, 0.35, 0]);
  const motor = createDefaultMotorDrawnObject([1.2, 0.35, 0.4]);

  const { suggestions } = analyzeSceneForLogicalAssemblies({
    drawnObjects: [car, motor],
  });

  const motorCarSuggestion = suggestions[0];
  const result = applyLogicalAssemblyMerge({
    suggestion: motorCarSuggestion,
    drawnObjects: [car, motor],
  });

  assert.equal(result.updatedDrawnObjects.length, 1);
  assert.equal(result.mergedObject.shape, 'merged');
  assert.ok((result.mergedObject.children?.length ?? 0) >= 2);
  assert.ok(result.mergedObject.children?.some((c) => c.translucentCutaway === true));
});

test('applyLogicalAssemblyMerge supports single-click motor-in-car merge even when scene starts empty', () => {
  const { suggestions } = analyzeSceneForLogicalAssemblies({
    drawnObjects: [],
  });

  const readySuggestion = suggestions.find((s) => s.id === 'assembly:mount-motor-in-car');
  assert.ok(readySuggestion);

  const result = applyLogicalAssemblyMerge({
    suggestion: readySuggestion!,
    drawnObjects: [],
  });

  assert.equal(result.updatedDrawnObjects.length, 1);
  assert.equal(result.mergedObject.shape, 'merged');
  assert.ok(result.announcementEnglish.toLowerCase().includes('engine bay'));
});
