import test from 'node:test';
import assert from 'node:assert/strict';
import type { CameraScanCandidate } from '../types/hololab';
import {
  build3DObjectFromCandidateRelativeImage,
  computeCandidateCropPixels,
  generateCandidateRelativeImageRgba,
  parseHexRgb,
} from './cameraScannerImageLogic';

const SAMPLE_PHONE_CANDIDATE: CameraScanCandidate = {
  id: 'cand-phone-1',
  label: 'Smartphone',
  category: 'mobile',
  confidence: 0.96,
  bboxNormalized: [0.2, 0.15, 0.45, 0.7],
  aspectRatio3D: [0.9, 1.8, 0.18],
  primaryColor: '#38bdf8',
  secondaryColor: '#0f172a',
  finish: 'metallic',
  description: 'Pro flagship smartphone with dual camera island and OLED screen',
};

const SAMPLE_HAND_CANDIDATE: CameraScanCandidate = {
  id: 'cand-hand-1',
  label: 'Human Hand',
  category: 'hand',
  confidence: 0.93,
  bboxNormalized: [0.1, 0.1, 0.6, 0.8],
  aspectRatio3D: [1.0, 1.3, 0.35],
  primaryColor: '#f59e0b',
  secondaryColor: '#1e293b',
  finish: 'matte',
  description: 'Articulated hand holding device',
};

test('parseHexRgb parses 3-digit and 6-digit hex strings with fallback', () => {
  assert.deepEqual(parseHexRgb('#38bdf8', [0, 0, 0]), [56, 189, 248]);
  assert.deepEqual(parseHexRgb('#fff', [0, 0, 0]), [255, 255, 255]);
  assert.deepEqual(parseHexRgb('invalid', [10, 20, 30]), [10, 20, 30]);
});

test('computeCandidateCropPixels clamps normalized bounding box into valid pixel region', () => {
  const crop = computeCandidateCropPixels([0.25, 0.2, 0.5, 0.6], 640, 480);
  assert.equal(crop.sx, 160);
  assert.equal(crop.sy, 96);
  assert.equal(crop.sw, 320);
  assert.equal(crop.sh, 288);
});

test('generateCandidateRelativeImageRgba synthesizes transparent-background depth-shaded relative image', () => {
  const img = generateCandidateRelativeImageRgba(SAMPLE_PHONE_CANDIDATE, 64, 'depth_relief');
  assert.equal(img.width, 64);
  assert.equal(img.height, 64);
  assert.equal(img.rgba.length, 64 * 64 * 4);

  // Corner pixel (0, 0) is transparent background for clean 3D silhouette cutout
  assert.equal(img.rgba[3], 0);

  // Center pixel (32, 32) is opaque foreground with non-zero luminance
  const centerIdx = (32 * 64 + 32) * 4;
  assert.equal(img.rgba[centerIdx + 3], 255);
  assert.ok(img.rgba[centerIdx] + img.rgba[centerIdx + 1] + img.rgba[centerIdx + 2] > 60);
});

test('build3DObjectFromCandidateRelativeImage builds an image3d DrawnObject3D from the candidate relative image', () => {
  const relImg = generateCandidateRelativeImageRgba(SAMPLE_HAND_CANDIDATE, 64, 'depth_relief');
  const obj = build3DObjectFromCandidateRelativeImage(
    SAMPLE_HAND_CANDIDATE,
    {
      rgba: relImg.rgba,
      width: relImg.width,
      height: relImg.height,
      imageDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    },
    {
      mode: 'double_sided_3d',
      depthScale: 0.46,
      idSuffix: 1700000000000,
    }
  );

  assert.equal(obj.shape, 'image3d');
  assert.equal(obj.name, 'Human Hand (Image 3D)');
  assert.ok(obj.image3d);
  assert.equal(obj.image3d.mode, 'double_sided_3d');
  assert.equal(obj.image3d.depthScale, 0.46);
  assert.ok(obj.image3d.heights.length > 400);
  assert.ok(obj.image3d.mask.some((m) => m === 1));
  assert.ok(obj.image3d.mask.some((m) => m === 0));
});
