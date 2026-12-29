import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  AI_MODEL_PROVIDERS,
  RECONSTRUCTION_ENGINES,
  analyzeSharpEdgesAndCorners,
  groundAndCenterAssembly,
  snapPartsToConnectedAssembly,
} from './edgeContour3d';
import {
  isGeminiLiveVoiceActive,
  setGeminiLiveVoiceActive,
  speakVoiceReply,
} from './voiceReplySpeaker';
import {
  buildTripoMultiPartDrawnObject,
  createHouseDrawnObject,
  createLorryDrawnObject,
  createSportsCarDrawnObject,
  createTextSquareDrawnObject,
  parseQuickVoiceIntent,
} from './rigAndPipelineLogic';

describe('edgeContour3d & precision reconstruction', () => {
  it('detects sharp edges and corners on a crisp white square silhouette', () => {
    const w = 32;
    const h = 32;
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const inside = x >= 8 && x <= 23 && y >= 8 && y <= 23;
        const val = inside ? 255 : 0;
        const idx = (y * w + x) * 4;
        rgba[idx] = val;
        rgba[idx + 1] = val;
        rgba[idx + 2] = val;
        rgba[idx + 3] = 255;
      }
    }

    const res = analyzeSharpEdgesAndCorners(rgba, w, h, 0.25, 16);
    assert.ok(res.edgePixelRatio > 0.05);
    assert.ok(res.corners.length >= 4, `Expected >=4 square corners, got ${res.corners.length}`);
  });

  it('auto-connects floating detached parts flush against the parent body', () => {
    const { parts, snappedCount } = snapPartsToConnectedAssembly([
      {
        name: 'Chassis',
        shape: 'box',
        colorHex: '#dc2626',
        material: 'metallic',
        position: [0, 0, 0],
        scale: [2.0, 0.5, 1.0],
      },
      {
        name: 'Floating Wheel',
        shape: 'cylinder',
        colorHex: '#18181b',
        material: 'matte',
        position: [0, -1.6, 0], // clearly floating gap below chassis!
        scale: [0.4, 0.4, 0.4],
      },
      {
        name: 'Floating Spoiler',
        shape: 'box',
        colorHex: '#0f172a',
        material: 'metallic',
        position: [-2.4, 0, 0], // floating far behind chassis!
        scale: [0.4, 0.2, 0.8],
      },
    ]);

    assert.equal(snappedCount, 2);
    // Wheel top should now touch/overlap chassis bottom (-0.25)
    assert.ok(parts[1]!.position![1] > -0.5, `Wheel still floating at y=${parts[1]!.position![1]}`);
    // Spoiler right should now touch/overlap chassis left (-1.0)
    assert.ok(parts[2]!.position![0] > -1.25, `Spoiler still floating at x=${parts[2]!.position![0]}`);
  });

  it('includes Qwen, Ollama, Gemini providers and all core 3D reconstruction engines', () => {
    assert.ok(AI_MODEL_PROVIDERS.some((p) => p.id === 'ollama_qwen'));
    assert.ok(AI_MODEL_PROVIDERS.some((p) => p.id === 'qwen_local'));
    assert.ok(AI_MODEL_PROVIDERS.some((p) => p.id === 'gemini'));
    assert.ok(RECONSTRUCTION_ENGINES.some((e) => e.id === 'tripo_sr'));
    assert.ok(RECONSTRUCTION_ENGINES.some((e) => e.id === 'edge_cad'));
    assert.ok(RECONSTRUCTION_ENGINES.some((e) => e.id === 'hunyuan3d'));
  });

  it('creates precision Car, Lorry, House (with roof & fan), and Text Square objects', () => {
    const car = createSportsCarDrawnObject([0, 0, 0]);
    assert.equal(car.archetype, 'car');
    assert.equal(car.sharpEdges, true);

    const lorry = createLorryDrawnObject([0, 0, 0]);
    assert.equal(lorry.archetype, 'lorry');

    const house = createHouseDrawnObject([0, 0, 0], '#e2e8f0', true);
    assert.equal(house.archetype, 'house');
    assert.equal(house.hasInteriorFan, true);
    assert.equal(house.roofSeparated, false);

    const sq = createTextSquareDrawnObject([0, 0.7, 0], 'STARK');
    assert.equal(sq.surfaceText, 'STARK');

    const routedCar = buildTripoMultiPartDrawnObject(
      {
        objectName: 'GT Coupe',
        archetype: 'car',
        riggable: false,
        summary: 'Coupe',
        colors: ['#2563eb'],
        detections: [],
        parts: [],
      },
      [0, 0, 0],
      false
    );
    assert.equal(routedCar.archetype, 'car');
    assert.equal(routedCar.color, '#2563eb');
  });

  it('parses natural English and Tamil voice commands for vehicles, house roof, fan, text, color, dustbin, and self-heal', () => {
    assert.deepEqual(parseQuickVoiceIntent('create a sports car'), { type: 'spawn_car' });
    assert.deepEqual(parseQuickVoiceIntent('லாரி உருவாக்கு'), { type: 'spawn_lorry' });
    assert.deepEqual(parseQuickVoiceIntent('create a house'), { type: 'spawn_house' });
    assert.deepEqual(parseQuickVoiceIntent('split the roof'), { type: 'toggle_house_roof', separated: true });
    assert.deepEqual(parseQuickVoiceIntent('டாப்ப பிரிச்சு காமி'), { type: 'toggle_house_roof', separated: true });
    assert.deepEqual(parseQuickVoiceIntent('add fan inside house'), { type: 'add_house_fan' });
    assert.deepEqual(parseQuickVoiceIntent('ஹவுஸ்குள்ள ஃபேனை செட் பண்ணு'), { type: 'add_house_fan' });
    assert.deepEqual(parseQuickVoiceIntent('write STARK on it'), { type: 'write_text', text: 'STARK' });
    assert.deepEqual(parseQuickVoiceIntent('change color to red'), { type: 'change_color', colorHex: '#dc2626', colorName: 'Red' });
    assert.deepEqual(parseQuickVoiceIntent('put in dustbin'), { type: 'delete_selected' });
    assert.deepEqual(parseQuickVoiceIntent('fix errors and rebuild'), { type: 'self_heal_rebuild' });
    assert.deepEqual(parseQuickVoiceIntent('create a helicopter'), { type: 'create_any_3d', prompt: 'helicopter' });
  });

  it('uses rotation-aware bounds when snapping rotated wheels and grounds assemblies flush on y=0', () => {
    const { parts, snappedCount } = snapPartsToConnectedAssembly([
      {
        name: 'Chassis',
        shape: 'box',
        colorHex: '#dc2626',
        material: 'metallic',
        position: [0, 0.5, 0],
        scale: [1.6, 0.4, 2.4],
      },
      {
        name: 'Rotated Wheel',
        shape: 'cylinder',
        colorHex: '#18181b',
        material: 'matte',
        // Cylinder height=0.3 rotated 90deg around Z => X extent=0.3, Y extent=0.8 (diameter!)
        position: [1.5, 0.5, 0.8],
        rotation: [0, 0, Math.PI / 2],
        scale: [0.8, 0.3, 0.8],
      },
    ]);
    assert.equal(snappedCount, 1);
    // Half-widths: chassis=0.8, rotated wheel=0.15 => wheel should pull cleanly flush near 0.95 (not 1.2!)
    assert.ok(parts[1]!.position![0] < 1.0, `Rotated wheel did not snap flush: x=${parts[1]!.position![0]}`);

    const grounded = groundAndCenterAssembly(parts);
    // Wheel bottom (center - 0.4) should sit at y=0
    const wheelCenterY = grounded[1]!.position![1];
    assert.ok(Math.abs(wheelCenterY - 0.4) < 0.02, `Expected grounded wheel center near 0.4, got ${wheelCenterY}`);
  });

  it('blocks browser speechSynthesis when Gemini Live voice is active (prevents double voice)', () => {
    setGeminiLiveVoiceActive(true);
    assert.equal(isGeminiLiveVoiceActive(), true);
    const spokeBrowser = speakVoiceReply('Hello from test', { enabled: true });
    assert.equal(spokeBrowser, false);
    setGeminiLiveVoiceActive(false);
    assert.equal(isGeminiLiveVoiceActive(), false);
  });
});
