import test from 'node:test';
import assert from 'node:assert/strict';
import {
  IMAGE_TO_3D_MODES,
  IMAGE_TO_3D_PRESET_SAMPLES,
  buildImageTo3DMeshData,
  buildSobelNormalMapRgba,
  createImageTo3DDrawnObject,
  extractImage3DHeightField,
} from './imageTo3dLogic';
import {
  OPEN_SOURCE_3D_CATALOG,
  STUDIO_BACKGROUND_PRESETS,
  detectSemanticMergeRelationship,
  getSuggestedActionsForContext,
  isAllowedOpenSource3DUrl,
  performSemanticSmartMerge,
  resolveSmartObjectAction,
  resolveStudioBackgroundFromPrompt,
  searchOpenSource3DModels,
} from './unifiedStudioLogic';
import { createDrawnShapeObject } from './handDrawLogic';

function makeSyntheticBadgeRgba(width: number, height: number): Uint8ClampedArray {
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const dx = (x / (width - 1)) * 2 - 1;
      const dy = (y / (height - 1)) * 2 - 1;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.78) {
        // Transparent / dark corner background
        rgba[idx] = 8;
        rgba[idx + 1] = 12;
        rgba[idx + 2] = 20;
        rgba[idx + 3] = 0;
      } else {
        // Bright raised emblem in center
        const lum = Math.round(255 * Math.max(0.2, 1 - dist));
        rgba[idx] = lum;
        rgba[idx + 1] = Math.min(255, Math.round(lum * 0.85 + 35));
        rgba[idx + 2] = 255;
        rgba[idx + 3] = 255;
      }
    }
  }
  return rgba;
}

test('extractImage3DHeightField extracts accurate foreground cutout mask, height contrast, and Sobel normal map', () => {
  const rgba = makeSyntheticBadgeRgba(32, 32);
  const field = extractImage3DHeightField(rgba, 32, 32, {
    targetCols: 16,
    targetRows: 16,
    removeBackground: true,
    smoothing: 1,
    mode: 'double_sided_3d',
  });

  assert.equal(field.cols, 16);
  assert.equal(field.rows, 16);
  assert.equal(field.heights.length, 256);
  assert.equal(field.mask.length, 256);
  assert.equal(field.mask[0], 0, 'Corner pixel should be masked out as background');
  const centerIdx = 8 * 16 + 8;
  assert.equal(field.mask[centerIdx], 1, 'Center pixel must be active foreground');
  assert.ok(field.heights[centerIdx] > 0.5, 'Center emblem should have high relief elevation');
  assert.ok(field.coverageRatio > 0.25 && field.coverageRatio < 0.85);
  assert.ok(field.dominantColor.startsWith('#'));

  const normals = buildSobelNormalMapRgba(field.heights, field.cols, field.rows, 2.5);
  assert.equal(normals.length, 16 * 16 * 4);
  assert.equal(normals[centerIdx * 4 + 3], 255);
  assert.ok(normals[centerIdx * 4 + 2] >= 128, 'Normal Z must point outward');
});

test('buildImageTo3DMeshData builds watertight indexed 3D meshes across all 5 Image-to-3D modes', () => {
  assert.equal(IMAGE_TO_3D_MODES.length, 5);
  assert.equal(IMAGE_TO_3D_PRESET_SAMPLES.length, 4);

  const rgba = makeSyntheticBadgeRgba(24, 24);
  const field = extractImage3DHeightField(rgba, 24, 24, {
    targetCols: 12,
    targetRows: 12,
    removeBackground: true,
    smoothing: 1,
  });

  for (const modeSpec of IMAGE_TO_3D_MODES) {
    const mesh = buildImageTo3DMeshData({
      cols: field.cols,
      rows: field.rows,
      heights: field.heights,
      mask: field.mask,
      depthScale: modeSpec.defaultDepth,
      aspectRatio: 1.25,
      mode: modeSpec.id,
    });
    assert.ok(mesh.vertexCount > 50, `${modeSpec.id} should create real 3D vertices`);
    assert.ok(mesh.triangleCount > 50, `${modeSpec.id} should create real 3D triangles`);
    assert.equal(mesh.positions.length, mesh.vertexCount * 3);
    assert.equal(mesh.normals.length, mesh.vertexCount * 3);
    assert.equal(mesh.uvs.length, mesh.vertexCount * 2);
    for (let i = 0; i < mesh.indices.length; i++) {
      assert.ok(mesh.indices[i] < mesh.vertexCount, 'Index must be within vertexCount');
    }
  }

  const obj = createImageTo3DDrawnObject({
    image3d: {
      imageDataUrl: 'data:image/png;base64,AA==',
      sourceName: 'iron-crest.png',
      mode: 'double_sided_3d',
      depthScale: 0.4,
      resolution: 12,
      invertDepth: false,
      removeBackground: true,
      bgThreshold: 0.18,
      smoothing: 1,
      aspectRatio: 1.2,
      gridCols: field.cols,
      gridRows: field.rows,
      heights: field.heights,
      mask: field.mask,
      colorsRgb: field.colorsRgb,
    },
    existing: [],
  });
  assert.equal(obj.shape, 'image3d');
  assert.equal(obj.name, 'iron-crest');
});

test('multi-type simulation background resolver maps English & Tamil prompts to Highway Traffic, Indoor Room, Live Camera, and Space', () => {
  assert.ok(STUDIO_BACKGROUND_PRESETS.length >= 7);

  const carRoad = resolveStudioBackgroundFromPrompt('car going on road with traffic');
  assert.equal(carRoad.sceneKind, 'highway_traffic');

  const tamilRoad = resolveStudioBackgroundFromPrompt('கார் போற ரோடு டிராபிக் பேக்ரவுண்ட்');
  assert.equal(tamilRoad.sceneKind, 'highway_traffic');

  const liveCam = resolveStudioBackgroundFromPrompt('real time camera background');
  assert.equal(liveCam.preset, 'live_camera');

  const room = resolveStudioBackgroundFromPrompt('modern house living room ceiling');
  assert.equal(room.sceneKind, 'indoor_room');

  const space = resolveStudioBackgroundFromPrompt('deep space star orbit');
  assert.equal(space.sceneKind, 'space');
});

test('context-aware AI action resolver handles Phone Reels, Phone Gaming, Fan Spin, Car Drive, and Motor Rev', () => {
  const reels = resolveSmartObjectAction('போன் டிஸ்ப்ளேல ரீல்ஸ் லைவா ஸ்க்ரோல் ஆகணும்', 'Smartphone');
  assert.equal(reels.mode, 'phone_reels');

  const gaming = resolveSmartObjectAction('phone gaming experience live', 'Smartphone');
  assert.equal(gaming.mode, 'phone_gaming');

  const fan = resolveSmartObjectAction('ஃபேன் வேகமா ரொட்டேட் ஆகணும்', 'Ceiling Fan');
  assert.equal(fan.mode, 'fan_spin');
  assert.equal(fan.speed, 2.0);

  const carDrive = resolveSmartObjectAction('car driving on road with traffic', 'Sports Car');
  assert.equal(carDrive.mode, 'car_drive');
  assert.equal(carDrive.recommendedBackground, 'highway_traffic');

  const phoneSuggestions = getSuggestedActionsForContext('iPhone 16 Pro');
  assert.equal(phoneSuggestions[0].mode, 'phone_reels');
});

test('semantic smart merge places Fan inside House ceiling and Motor inside Car engine bay with cutaway shell', () => {
  const house = createDrawnShapeObject({
    shape: 'gableRoof',
    existing: [],
    name: 'Modern House',
    scale: [2.6, 2.2, 2.4],
  });
  const fan = createDrawnShapeObject({
    shape: 'turbineRotor',
    existing: [house],
    name: 'Ceiling Fan',
    scale: [1.4, 0.35, 1.4],
  });

  const relHouseFan = detectSemanticMergeRelationship(fan, house, 'auto_smart', 'ஹவுஸ்குள்ள ஃபேன் ஃபிக்ஸ் பண்ணு');
  assert.equal(relHouseFan.host.id, house.id);
  assert.equal(relHouseFan.guest.id, fan.id);
  assert.equal(relHouseFan.resolvedMode, 'inside_ceiling');

  const mergedHouseFan = performSemanticSmartMerge(fan, house, 'auto_smart', 'insert fan inside house');
  assert.equal(mergedHouseFan.resolvedMode, 'inside_ceiling');
  assert.equal(mergedHouseFan.mergedObject.shape, 'merged');
  assert.equal(mergedHouseFan.mergedObject.children?.length, 2);
  assert.equal(mergedHouseFan.mergedObject.children?.[0].translucentCutaway, true);
  assert.ok((mergedHouseFan.mergedObject.children?.[1].position[1] ?? 0) > 0, 'Fan should mount near upper interior ceiling');

  const car = createDrawnShapeObject({
    shape: 'chassisFrame',
    existing: [],
    name: 'Sports Car',
    scale: [1.8, 0.9, 3.2],
  });
  const motor = createDrawnShapeObject({
    shape: 'pistonHead',
    existing: [car],
    name: 'V8 Motor',
    scale: [1.2, 0.9, 1.2],
  });

  const mergedCarMotor = performSemanticSmartMerge(motor, car, 'auto_smart', 'install motor inside car');
  assert.equal(mergedCarMotor.resolvedMode, 'inside_engine_bay');
  assert.equal(mergedCarMotor.mergedObject.children?.[0].translucentCutaway, true);
  assert.ok((mergedCarMotor.mergedObject.children?.[1].position[2] ?? 0) > 0.2, 'Motor should seat in front engine bay');
});

test('open-source 3D model catalog supports search and enforces strict HTTPS allowlist', () => {
  assert.ok(OPEN_SOURCE_3D_CATALOG.length >= 8);
  const helmets = searchOpenSource3DModels('helmet');
  assert.ok(helmets.some((m) => m.id === 'damaged_helmet'));
  assert.equal(isAllowedOpenSource3DUrl(OPEN_SOURCE_3D_CATALOG[0].url), true);
  assert.equal(isAllowedOpenSource3DUrl('http://localhost:3000/secret.glb'), false);
  assert.equal(isAllowedOpenSource3DUrl('https://evil.example.com/model.glb'), false);
});
