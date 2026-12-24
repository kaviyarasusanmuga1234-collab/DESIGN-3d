import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeLive3DCreatePayload } from './live3dCreatorLogic';

test('normalizeLive3DCreatePayload builds valid multi-part BlueprintModel from vision analysis', () => {
  const res = normalizeLive3DCreatePayload(
    {
      analysis: {
        detectedObject: 'Smart Coffee Mug',
        category: 'Drinkware',
        materialProfile: 'Matte Ceramic & Brushed Steel',
        estimatedDimensionsCm: [10, 12, 10],
        confidence: 0.96,
        notes: 'Cylindrical insulated mug with curved ergonomic handle and LED base.',
      },
      model: {
        name: 'Smart Coffee Mug',
        category: 'Drinkware',
        summary: 'Insulated ceramic mug with side handle and thermal base.',
        wearAnchor: 'hand',
        defaultScale: 1.05,
        parts: [
          {
            id: 'mug-body',
            name: 'Ceramic Vessel',
            category: 'Body',
            specs: 'Double-wall matte ceramic 350ml',
            shape: 'cylinder',
            position: [0, 0, 0],
            rotation: [0, 0, 0],
            scale: [0.95, 1.35, 0.95],
            explodeOffset: [0, 0, 0],
            color: '#1e293b',
            metalness: 0.25,
            roughness: 0.42,
          },
          {
            id: 'mug-handle',
            name: 'Ergonomic Handle',
            category: 'Grip',
            specs: 'Curved arc handle',
            shape: 'torus',
            position: [0.62, 0, 0],
            rotation: [0, 0, 0],
            scale: [0.42, 0.55, 0.16],
            explodeOffset: [1.3, 0, 0],
            color: '#38bdf8',
            metalness: 0.7,
            roughness: 0.25,
          },
        ],
      },
    },
    12345
  );

  assert.equal(res.model.id, 'live-3d-12345');
  assert.equal(res.model.name, 'Smart Coffee Mug');
  assert.equal(res.model.parts.length, 2);
  assert.equal(res.model.parts[0].shape, 'cylinder');
  assert.equal(res.model.parts[1].shape, 'torus');
  assert.equal(res.analysis.partCount, 2);
  assert.deepEqual(res.analysis.estimatedDimensionsCm, [10, 12, 10]);
});

test('normalizeLive3DCreatePayload sanitizes invalid shapes, colors, and missing parts gracefully', () => {
  const res = normalizeLive3DCreatePayload(
    {
      model: {
        name: 'Desk Lamp',
        parts: [
          {
            id: 'lamp-head',
            name: 'Lamp Shade',
            shape: 'nonexistent_shape',
            color: 'not-a-hex',
            position: [999, -999, 0],
            scale: [0.001, 50, 1],
          },
        ],
      },
    },
    99
  );

  assert.equal(res.model.parts.length, 1);
  assert.equal(res.model.parts[0].shape, 'box');
  assert.equal(res.model.parts[0].color, '#38bdf8');
  assert.deepEqual(res.model.parts[0].position, [2.8, -2.8, 0]);
  assert.deepEqual(res.model.parts[0].scale, [0.05, 3.8, 1]);
});
