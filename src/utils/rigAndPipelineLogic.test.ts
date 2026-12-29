import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  IRON_MAN_DEFAULT_YOLO_ANALYSIS,
  buildTripoMultiPartDrawnObject,
  computeArrowMovePosition,
  createDetailedCarTireDrawnObject,
  createIronManMarkVIDrawnObject,
  isDrawnObjectMerged,
  isDrawnObjectRiggable,
  parseQuickVoiceIntent,
  splitMergedDrawnObject,
} from './rigAndPipelineLogic';
import { mergeTwoDrawnObjects } from './handDrawLogic';

describe('rigAndPipelineLogic', () => {
  it('creates articulated Iron Man Mark VI object with idle skeletal rig', () => {
    const im = createIronManMarkVIDrawnObject([0, 0.12, 0]);
    assert.equal(im.archetype, 'iron_man');
    assert.equal(im.rigAction, 'idle');
    assert.equal(isDrawnObjectRiggable(im), true);
    assert.equal(isDrawnObjectMerged(im), false);
    assert.ok(IRON_MAN_DEFAULT_YOLO_ANALYSIS.detections.length >= 6);
  });

  it('creates detailed Car Tire archetype object', () => {
    const tire = createDetailedCarTireDrawnObject([1.5, 0.5, 0]);
    assert.equal(tire.archetype, 'tire');
    assert.equal(tire.shape, 'torus');
  });

  it('computes keyboard Arrow movements cleanly including Shift Z depth', () => {
    assert.deepEqual(computeArrowMovePosition([0, 0, 0], 'ArrowRight', false, 0.2), [0.2, 0, 0]);
    assert.deepEqual(computeArrowMovePosition([0, 0, 0], 'ArrowLeft', false, 0.2), [-0.2, 0, 0]);
    assert.deepEqual(computeArrowMovePosition([0, 0, 0], 'ArrowUp', false, 0.2), [0, 0.2, 0]);
    assert.deepEqual(computeArrowMovePosition([0, 0, 0], 'ArrowDown', false, 0.2), [0, -0.2, 0]);
    assert.deepEqual(computeArrowMovePosition([0, 0, 0], 'ArrowUp', true, 0.2), [0, 0, -0.23]);
    assert.deepEqual(computeArrowMovePosition([0, 0, 0], 'ArrowDown', true, 0.2), [0, 0, 0.23]);
    assert.equal(computeArrowMovePosition([0, 0, 0], 'Enter', false, 0.2), null);
  });

  it('merges two objects preserving mergedChildren and splits them cleanly back into 2 objects', () => {
    const a = createIronManMarkVIDrawnObject([0, 0, 0]);
    const b = createDetailedCarTireDrawnObject([0.2, 0, 0]);
    const mergedRes = mergeTwoDrawnObjects([a, b], a.id, b.id, { autoSnapFirst: false });
    assert.ok(mergedRes);
    assert.equal(mergedRes.nextObjects.length, 1);
    assert.equal(isDrawnObjectMerged(mergedRes.mergedObject), true);
    assert.equal(mergedRes.mergedObject.mergedChildren?.length, 2);

    const splitRes = splitMergedDrawnObject(mergedRes.nextObjects, mergedRes.mergedObject.id);
    assert.ok(splitRes);
    assert.equal(splitRes.nextObjects.length, 2);
    assert.equal(splitRes.restoredIds.length, 2);
    assert.equal(splitRes.nextObjects.some((o) => o.archetype === 'iron_man'), true);
    assert.equal(splitRes.nextObjects.some((o) => o.archetype === 'tire'), true);
  });

  it('parses English and Tamil voice control intents accurately', () => {
    assert.deepEqual(parseQuickVoiceIntent('make him run'), { type: 'rig_action', action: 'run' });
    assert.deepEqual(parseQuickVoiceIntent('ஓடு'), { type: 'rig_action', action: 'run' });
    assert.deepEqual(parseQuickVoiceIntent('jump now'), { type: 'rig_action', action: 'jump' });
    assert.deepEqual(parseQuickVoiceIntent('fly up'), { type: 'rig_action', action: 'fly' });
    assert.deepEqual(parseQuickVoiceIntent('wave hand'), { type: 'rig_action', action: 'wave' });
    assert.deepEqual(parseQuickVoiceIntent('grid off'), { type: 'toggle_grid', visible: false });
    assert.deepEqual(parseQuickVoiceIntent('grid on'), { type: 'toggle_grid', visible: true });
    assert.deepEqual(parseQuickVoiceIntent('reset frame'), { type: 'reset_frame' });
    assert.deepEqual(parseQuickVoiceIntent('new tab'), { type: 'new_tab' });
    assert.deepEqual(parseQuickVoiceIntent('split'), { type: 'split' });
    assert.deepEqual(parseQuickVoiceIntent('merge'), { type: 'merge' });
    assert.deepEqual(parseQuickVoiceIntent('move right'), { type: 'move_arrow', key: 'ArrowRight' });
    assert.deepEqual(parseQuickVoiceIntent('கார் டயர்'), { type: 'reference_search', query: 'car tire' });
    assert.deepEqual(parseQuickVoiceIntent('create iron man'), { type: 'spawn_iron_man' });
  });

  it('assembles true multi-part 3D mesh from YOLO-Tripo parts and supports clean Split roundtrip', () => {
    const assembled = buildTripoMultiPartDrawnObject(
      {
        objectName: 'Cyber Drone',
        archetype: 'mechanical',
        riggable: false,
        summary: 'Quad-rotor surveillance drone',
        colors: ['#334155', '#38bdf8', '#f59e0b'],
        detections: [],
        parts: [
          {
            name: 'Central Chassis',
            shape: 'box',
            colorHex: '#334155',
            material: 'carbon fiber alloy',
            position: [0, 0, 0],
            scale: [0.6, 0.2, 0.6],
          },
          {
            name: 'Optic Core',
            shape: 'sphere',
            colorHex: '#38bdf8',
            material: 'emissive led glass',
            position: [0, 0, 0.32],
            scale: [0.16, 0.16, 0.16],
            emissiveIntensity: 1.8,
          },
          {
            name: 'Rotor Ring',
            shape: 'torus',
            colorHex: '#f59e0b',
            material: 'anodized aluminum',
            position: [0.55, 0.08, 0],
            rotation: [1.57, 0, 0],
            scale: [0.28, 0.28, 0.08],
          },
        ],
      },
      [1, 0.5, 0],
      false
    );

    assert.equal(assembled.shape, 'merged');
    assert.equal(isDrawnObjectMerged(assembled), true);
    assert.equal(assembled.children?.length, 3);
    assert.equal(assembled.mergedChildren?.length, 3);
    assert.equal(assembled.children?.[1]?.finish, 'neon');
    // Auto-connect welding snaps the floating Rotor Ring inward flush to the chassis (0.3 + 0.14 - 0.025 = 0.415).
    assert.deepEqual(assembled.children?.[2]?.position, [0.415, 0.08, 0]);

    const splitRes = splitMergedDrawnObject([assembled], assembled.id);
    assert.ok(splitRes);
    assert.equal(splitRes.nextObjects.length, 3);
    assert.deepEqual(splitRes.nextObjects[2]?.position, [1.415, 0.58, 0]);
  });
});
