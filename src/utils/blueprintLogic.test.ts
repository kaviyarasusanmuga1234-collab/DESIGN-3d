import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeHandLandmarks,
  computePartEffectiveScale,
  computePartTargetPosition,
  createGallerySnapshotRecord,
  findPartByQuery,
  mapTwoHandSpreadToExplode,
  normalizeBlueprintModel,
  parseStoredGallerySnapshots,
  sanitizeHexColor,
} from './blueprintLogic';
import type { BlueprintPart, HandLandmark2D } from '../types/hololab';

const sampleParts: BlueprintPart[] = [
  {
    id: 'oled-display',
    name: 'OLED Super Retina Display',
    tamilName: 'ஓஎல்இடி டிஸ்ப்ளே திரை',
    category: 'Display',
    description: 'Edge-to-edge 120Hz OLED display glass.',
    tamilDescription: '120Hz ஓஎல்இடி திரை.',
    specs: '6.7-inch LTPO OLED',
    shape: 'roundedPlate',
    position: [0, 0, 0.16],
    rotation: [0, 0, 0],
    scale: [1.1, 2.2, 0.05],
    explodeOffset: [0, 0, 1.4],
    color: '#0f172a',
    metalness: 0.2,
    roughness: 0.1,
  },
  {
    id: 'li-ion-battery',
    name: 'L-Shaped Li-Ion Battery',
    tamilName: 'லித்தியம் பேட்டரி',
    category: 'Power',
    description: 'High density L-shaped rechargeable battery cell.',
    tamilDescription: 'அதிக திறன் கொண்ட பேட்டரி.',
    specs: '4685 mAh 3.88V',
    shape: 'batteryPack',
    position: [-0.15, -0.2, 0],
    rotation: [0, 0, 0],
    scale: [0.65, 1.15, 0.09],
    explodeOffset: [-1.1, -0.3, -0.4],
    color: '#1e293b',
    metalness: 0.35,
    roughness: 0.55,
  },
  {
    id: 'triple-camera',
    name: 'Triple Pro Camera Array',
    tamilName: 'மூன்று லென்ஸ் கேமரா',
    category: 'Optics',
    description: '48MP main, ultrawide, and periscope telephoto module.',
    tamilDescription: '48MP ப்ரோ கேமரா மாடியூல்.',
    specs: '48MP f/1.78 + LiDAR',
    shape: 'cameraArray',
    position: [-0.24, 0.65, -0.18],
    rotation: [0, 0, 0],
    scale: [0.55, 0.55, 0.18],
    explodeOffset: [-0.9, 0.9, -1.2],
    color: '#334155',
    metalness: 0.85,
    roughness: 0.2,
  },
];

test('sanitizeHexColor normalizes 3-digit hex and falls back safely', () => {
  assert.equal(sanitizeHexColor('#f0a'), '#ff00aa');
  assert.equal(sanitizeHexColor('#38bdf8'), '#38bdf8');
  assert.equal(sanitizeHexColor('invalid-color', '#123456'), '#123456');
});

test('normalizeBlueprintModel clamps invalid numbers and ensures parts exist', () => {
  const model = normalizeBlueprintModel({
    name: 'Quantum Drone',
    tamilName: 'குவாண்டம் ட்ரோன்',
    parts: [
      {
        name: 'Carbon Hull',
        shape: 'unknownShape',
        position: [100, -50, 0.5],
        scale: [0.001, 99, 1],
        metalness: 5,
        roughness: -2,
        color: 'nope',
      },
    ],
  });

  assert.equal(model.name, 'Quantum Drone');
  assert.equal(model.parts.length, 1);
  assert.equal(model.parts[0].shape, 'roundedPlate');
  assert.deepEqual(model.parts[0].position, [4, -4, 0.5]);
  assert.deepEqual(model.parts[0].scale, [0.025, 4.5, 1]);
  assert.equal(model.parts[0].metalness, 1);
  assert.equal(model.parts[0].roughness, 0.05);
  assert.equal(model.parts[0].color, '#94a3b8');

  const audiSample = normalizeBlueprintModel({
    name: 'Audi R8',
    parts: [
      { name: 'Body', shape: 'carChassis' },
      { name: 'M14 Lug Bolt', shape: 'bolt' },
      { name: 'M10 Lock Nut', shape: 'nut' },
      { name: 'M6 Torx Screw', shape: 'screw' },
    ],
  });
  assert.deepEqual(
    audiSample.parts.map((p) => p.shape),
    ['carChassis', 'bolt', 'nut', 'screw']
  );

  const emptyFallback = normalizeBlueprintModel({});
  assert.equal(emptyFallback.parts.length, 1);
});

test('computePartTargetPosition smoothly interpolates explode and detaches removed parts', () => {
  const assembled = computePartTargetPosition(sampleParts[0], 0);
  assert.deepEqual(assembled, [0, 0, 0.16]);

  const halfExploded = computePartTargetPosition(sampleParts[0], 0.5);
  assert.ok(Math.abs(halfExploded[2] - 0.86) < 1e-6);

  const removed = computePartTargetPosition(sampleParts[0], 0, { removed: true });
  assert.ok(removed[2] > 1.4, 'Removed part should detach strongly along its outward vector');
});

test('computePartEffectiveScale multiplies and clamps dimensions', () => {
  const scaled = computePartEffectiveScale(sampleParts[0], {
    scaleMultiplier: [1.5, 0.5, 2],
  });
  assert.ok(Math.abs(scaled[0] - 1.65) < 1e-6);
  assert.ok(Math.abs(scaled[1] - 1.1) < 1e-6);
  assert.ok(Math.abs(scaled[2] - 0.1) < 1e-6);
});

test('findPartByQuery matches Tamil and English engineering part queries', () => {
  assert.equal(findPartByQuery(sampleParts, 'பேட்டரி')?.id, 'li-ion-battery');
  assert.equal(findPartByQuery(sampleParts, 'battery')?.id, 'li-ion-battery');
  assert.equal(findPartByQuery(sampleParts, 'கேமரா')?.id, 'triple-camera');
  assert.equal(findPartByQuery(sampleParts, 'screen')?.id, 'oled-display');
  assert.equal(findPartByQuery(sampleParts, 'திரை')?.id, 'oled-display');
  assert.equal(findPartByQuery(sampleParts, 'nonexistent-xyz'), null);
});

test('analyzeHandLandmarks detects pinch and fist gestures accurately', () => {
  const makeLandmarks = (pinchDist: number, fingerCurl: number): HandLandmark2D[] => {
    const pts: HandLandmark2D[] = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.5, z: 0 }));
    pts[0] = { x: 0.5, y: 0.6, z: 0 };
    pts[5] = { x: 0.45, y: 0.5, z: 0 };
    pts[9] = { x: 0.5, y: 0.48, z: 0 };
    pts[17] = { x: 0.56, y: 0.52, z: 0 };
    pts[4] = { x: 0.48, y: 0.4, z: 0 };
    pts[8] = { x: 0.48 + pinchDist, y: 0.4, z: 0 };
    pts[12] = { x: 0.5, y: 0.5 - fingerCurl, z: 0 };
    pts[16] = { x: 0.53, y: 0.5 - fingerCurl, z: 0 };
    pts[20] = { x: 0.56, y: 0.5 - fingerCurl, z: 0 };
    return pts;
  };

  const pinchingHand = analyzeHandLandmarks(makeLandmarks(0.02, 0.25), 'Right');
  assert.equal(pinchingHand.isPinching, true);
  assert.equal(pinchingHand.isFist, false);

  const openHand = analyzeHandLandmarks(makeLandmarks(0.18, 0.25), 'Left');
  assert.equal(openHand.isPinching, false);
  assert.equal(openHand.isFist, false);

  const fistHand = analyzeHandLandmarks(makeLandmarks(0.08, 0.02), 'Right');
  assert.equal(fistHand.isFist, true);
});

test('mapTwoHandSpreadToExplode clamps within 0..1', () => {
  assert.equal(mapTwoHandSpreadToExplode(0.1), 0);
  assert.ok(Math.abs(mapTwoHandSpreadToExplode(0.4) - 0.5) < 1e-9);
  assert.equal(mapTwoHandSpreadToExplode(0.9), 1);
});

test('createGallerySnapshotRecord clones overrides and camera pose cleanly', () => {
  const overrides = {
    'li-ion-battery': {
      finish: 'starkGold' as const,
      color: '#d4a24c',
      removed: true,
      scaleMultiplier: [1.2, 1.2, 1.2] as [number, number, number],
    },
  };
  const snap = createGallerySnapshotRecord({
    imageDataUrl: 'data:image/png;base64,abc',
    model: {
      id: 'smartphone',
      name: 'Pro Smartphone',
      tamilName: 'Smartphone',
      category: 'Electronics',
      summary: 'Phone',
      tamilSummary: 'Phone',
      wearAnchor: 'hand',
      parts: sampleParts,
    },
    part: sampleParts[1],
    explodeLevel: 0.75,
    renderMode: 'realistic',
    partOverrides: overrides,
    cameraPose: {
      position: [3.5, 2.0, 4.8],
      target: [0, 0.25, 0],
      modelRotation: [0, 0.4, 0],
    },
    now: 1700000000000,
  });

  // Mutating original overrides must not mutate stored snapshot
  overrides['li-ion-battery'].color = '#000000';
  overrides['li-ion-battery'].scaleMultiplier[0] = 0.5;

  assert.equal(snap.partId, 'li-ion-battery');
  assert.equal(snap.explodeLevel, 0.75);
  assert.equal(snap.partOverrides['li-ion-battery'].color, '#d4a24c');
  assert.equal(snap.partOverrides['li-ion-battery'].scaleMultiplier?.[0], 1.2);
  assert.deepEqual(snap.cameraPose.position, [3.5, 2.0, 4.8]);
});

test('parseStoredGallerySnapshots handles valid JSON and ignores invalid input', () => {
  assert.deepEqual(parseStoredGallerySnapshots(null), []);
  assert.deepEqual(parseStoredGallerySnapshots('{bad json'), []);
  const parsed = parseStoredGallerySnapshots(
    JSON.stringify([
      { id: 'snap-1', imageDataUrl: 'data:image/png;base64,123' },
      { bad: true },
    ])
  );
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].id, 'snap-1');
});

test('analyzeHandLandmarks classifies hand signs for drawing, rotation, removal, and deletion', () => {
  const mkSignLandmarks = (opts: {
    thumbUp?: boolean;
    thumbDown?: boolean;
    index?: boolean;
    middle?: boolean;
    ring?: boolean;
    pinky?: boolean;
    pinch?: boolean;
  }): HandLandmark2D[] => {
    const pts: HandLandmark2D[] = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.55, z: 0 }));
    pts[0] = { x: 0.5, y: 0.78, z: 0 };
    // Thumb chain (1..4)
    pts[2] = { x: 0.43, y: 0.66, z: 0 };
    pts[3] = { x: 0.39, y: 0.62, z: 0 };
    pts[4] = opts.thumbDown
      ? { x: 0.36, y: 0.92, z: 0 }
      : opts.thumbUp
        ? { x: 0.32, y: 0.52, z: 0 }
        : { x: 0.46, y: 0.62, z: 0 };
    // Index (5..8)
    pts[5] = { x: 0.45, y: 0.56, z: 0 };
    pts[6] = { x: 0.45, y: 0.47, z: 0 };
    pts[8] = opts.index ? { x: 0.45, y: 0.25, z: 0 } : { x: 0.45, y: 0.59, z: 0 };
    // Middle (9..12)
    pts[9] = { x: 0.5, y: 0.54, z: 0 };
    pts[10] = { x: 0.5, y: 0.45, z: 0 };
    pts[12] = opts.middle ? { x: 0.5, y: 0.23, z: 0 } : { x: 0.5, y: 0.59, z: 0 };
    // Ring (13..16)
    pts[13] = { x: 0.55, y: 0.56, z: 0 };
    pts[14] = { x: 0.55, y: 0.47, z: 0 };
    pts[16] = opts.ring ? { x: 0.55, y: 0.26, z: 0 } : { x: 0.55, y: 0.6, z: 0 };
    // Pinky (17..20)
    pts[17] = { x: 0.6, y: 0.59, z: 0 };
    pts[18] = { x: 0.6, y: 0.51, z: 0 };
    pts[20] = opts.pinky ? { x: 0.6, y: 0.3, z: 0 } : { x: 0.6, y: 0.62, z: 0 };

    if (opts.pinch) {
      pts[4] = { x: 0.45, y: 0.36, z: 0 };
      pts[8] = { x: 0.46, y: 0.36, z: 0 };
    }
    return pts;
  };

  assert.equal(analyzeHandLandmarks(mkSignLandmarks({ index: true }), 'Right').sign, 'point');
  assert.equal(
    analyzeHandLandmarks(
      mkSignLandmarks({ thumbUp: true, index: true, middle: true, ring: true, pinky: true }),
      'Right'
    ).sign,
    'open_palm'
  );
  assert.equal(
    analyzeHandLandmarks(mkSignLandmarks({ index: true, middle: true }), 'Right').sign,
    'peace'
  );
  assert.equal(
    analyzeHandLandmarks(
      mkSignLandmarks({ pinch: true, middle: true, ring: true, pinky: true }),
      'Right'
    ).sign,
    'pinch'
  );
  assert.equal(analyzeHandLandmarks(mkSignLandmarks({}), 'Right').sign, 'fist');
  assert.equal(
    analyzeHandLandmarks(mkSignLandmarks({ thumbDown: true }), 'Right').sign,
    'thumbs_down'
  );
});


