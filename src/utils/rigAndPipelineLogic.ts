import type { DrawnObject3D, DrawnPrimitiveChild, Vec3Tuple } from '../types/hololab';
import { snapPartsToConnectedAssembly } from './edgeContour3d';

export type HumanoidActionMode = 'idle' | 'run' | 'jump' | 'fly' | 'wave' | 'tpose';

export const HUMANOID_ACTION_OPTIONS: ReadonlyArray<{
  id: HumanoidActionMode;
  label: string;
  tamilLabel: string;
}> = [
  { id: 'idle', label: 'Idle', tamilLabel: 'நிற்கும்' },
  { id: 'run', label: 'Run', tamilLabel: 'ஓடு' },
  { id: 'jump', label: 'Jump', tamilLabel: 'குதி' },
  { id: 'fly', label: 'Fly', tamilLabel: 'பற' },
  { id: 'wave', label: 'Wave', tamilLabel: 'கையசை' },
  { id: 'tpose', label: 'Reset Pose', tamilLabel: 'மீட்டமை' },
];

export interface YoloDetectionBox {
  id: string;
  label: string;
  confidence: number;
  /** Normalized [x, y, width, height] in 0..1 */
  bbox: [number, number, number, number];
  colorHex: string;
  material: string;
}

export interface TripoStageSpec {
  id: string;
  label: string;
  detail: string;
}

export const TRIPO_PIPELINE_STAGES: readonly TripoStageSpec[] = [
  { id: 'yolo', label: 'YOLO Detect', detail: 'Detect objects, parts, bboxes & confidence' },
  { id: 'segment', label: 'Mask Segment', detail: 'Isolate foreground silhouette & color palette' },
  { id: 'depth', label: 'Depth & Normals', detail: 'Estimate multi-view relief & surface normals' },
  { id: 'mesh', label: '3D Mesh Assembly', detail: 'Construct multi-part solid geometry' },
  { id: 'rig', label: 'Auto-Rig Skeleton', detail: 'Bind articulated humanoid/part bones' },
  { id: 'texture', label: 'PBR Projection', detail: 'Apply metallic, roughness & emissive shaders' },
] as const;

export interface TripoPartSpec3D {
  name: string;
  shape: 'box' | 'sphere' | 'cylinder' | 'cone' | 'torus' | 'capsule' | 'pyramid';
  colorHex: string;
  material: string;
  position?: Vec3Tuple;
  rotation?: Vec3Tuple;
  scale?: Vec3Tuple;
  metalness?: number;
  roughness?: number;
  emissiveIntensity?: number;
}

export type TripoArchetype =
  | 'iron_man'
  | 'humanoid'
  | 'tire'
  | 'car'
  | 'lorry'
  | 'house'
  | 'vehicle'
  | 'mechanical'
  | 'object';

export interface TripoAnalysisResult {
  objectName: string;
  archetype: TripoArchetype;
  riggable: boolean;
  summary: string;
  colors: string[];
  detections: YoloDetectionBox[];
  parts: TripoPartSpec3D[];
}

export interface GroundingCitation {
  title: string;
  url: string;
}

export interface ReferenceVerifyPayload {
  query: string;
  name: string;
  summary: string;
  proportions: string;
  recommendedArchetype: TripoArchetype;
  parts: string[];
  colors: string[];
  materials: string[];
  parts3d?: TripoPartSpec3D[];
  sources: GroundingCitation[];
}

export const IRON_MAN_MARK_VI_ASSET_URL =
  '/assets/aistudio/iron_man_color_by_patokali_d2nth48-pre_b0ef55de.jpg';

export const IRON_MAN_DEFAULT_YOLO_ANALYSIS: TripoAnalysisResult = {
  objectName: 'Iron Man Mark VI',
  archetype: 'iron_man',
  riggable: true,
  summary:
    'Heroic A-pose armored humanoid with signature Mark VI inverted triangular cyan Arc Reactor, crimson-gold sculpted plates, and silver articulated joints.',
  colors: ['#b91c1c', '#facc15', '#94a3b8', '#22d3ee'],
  detections: [
    {
      id: 'det-head',
      label: 'Mark VI Helmet',
      confidence: 0.99,
      bbox: [0.40, 0.03, 0.16, 0.13],
      colorHex: '#facc15',
      material: 'Gold/Crimson Titanium Alloy',
    },
    {
      id: 'det-arc',
      label: 'Triangular Arc Reactor',
      confidence: 0.98,
      bbox: [0.38, 0.17, 0.12, 0.07],
      colorHex: '#22d3ee',
      material: 'Emissive Vibranium Core',
    },
    {
      id: 'det-torso',
      label: 'Chest & Segmented Abs',
      confidence: 0.97,
      bbox: [0.31, 0.14, 0.28, 0.28],
      colorHex: '#b91c1c',
      material: 'Clearcoated Crimson Armor',
    },
    {
      id: 'det-larm',
      label: 'Right Gauntlet & Bicep',
      confidence: 0.95,
      bbox: [0.23, 0.16, 0.13, 0.36],
      colorHex: '#b91c1c',
      material: 'Articulated Armor',
    },
    {
      id: 'det-rarm',
      label: 'Left Gauntlet & Pauldron',
      confidence: 0.96,
      bbox: [0.56, 0.14, 0.21, 0.34],
      colorHex: '#b91c1c',
      material: 'Articulated Armor',
    },
    {
      id: 'det-thighs',
      label: 'Gold Thigh Plates',
      confidence: 0.97,
      bbox: [0.31, 0.42, 0.33, 0.24],
      colorHex: '#eab308',
      material: 'Metallic Gold Alloy',
    },
    {
      id: 'det-legs',
      label: 'Crimson Greaves & Boots',
      confidence: 0.98,
      bbox: [0.23, 0.65, 0.49, 0.33],
      colorHex: '#b91c1c',
      material: 'Armored Thruster Boots',
    },
  ],
  parts: [
    { name: 'Sculpted Helmet + Glowing Eyes', shape: 'capsule', colorHex: '#b91c1c', material: 'Clearcoat Alloy', position: [0, 0.72, 0], scale: [0.24, 0.28, 0.24], metalness: 0.9, roughness: 0.2 },
    { name: 'Gold Faceplate & Jaw', shape: 'box', colorHex: '#facc15', material: 'Gold Titanium', position: [0, 0.70, 0.10], scale: [0.18, 0.20, 0.08], metalness: 0.94, roughness: 0.18 },
    { name: 'Inverted Triangle Arc Reactor', shape: 'pyramid', colorHex: '#22d3ee', material: 'Emissive Core', position: [0, 0.36, 0.17], rotation: [Math.PI, 0, 0], scale: [0.16, 0.14, 0.05], emissiveIntensity: 2.2 },
    { name: 'Chest & Segmented Ab Plates', shape: 'box', colorHex: '#b91c1c', material: 'Crimson Armor', position: [0, 0.22, 0], scale: [0.46, 0.56, 0.26], metalness: 0.88, roughness: 0.22 },
    { name: 'Articulated Arms & Gauntlets', shape: 'capsule', colorHex: '#b91c1c', material: 'Silver Hinge Joint', position: [-0.36, 0.16, 0], scale: [0.14, 0.56, 0.14], metalness: 0.86, roughness: 0.24 },
    { name: 'Gold Thighs & Crimson Boots', shape: 'capsule', colorHex: '#eab308', material: 'Heavy Alloy', position: [0.16, -0.45, 0], scale: [0.18, 0.68, 0.18], metalness: 0.92, roughness: 0.2 },
  ],
};

const VALID_TRIPO_SHAPES = new Set([
  'box',
  'sphere',
  'cylinder',
  'cone',
  'torus',
  'capsule',
  'pyramid',
]);

function mapMaterialFinish(materialDesc: string, emissiveIntensity?: number): 'glossy' | 'matte' | 'metallic' | 'neon' {
  const m = (materialDesc || '').toLowerCase();
  if ((emissiveIntensity ?? 0) > 0.4 || /glow|neon|emissive|led|plasma|core|light/.test(m)) return 'neon';
  if (/rubber|matte|cloth|fabric|wood|stone|ceramic|foam/.test(m)) return 'matte';
  if (/metal|steel|gold|iron|chrome|alloy|titanium|copper|silver|bronze|armor/.test(m)) return 'metallic';
  return 'glossy';
}

function clampVec(v: Vec3Tuple | undefined, fallback: Vec3Tuple, min: number, max: number): Vec3Tuple {
  if (!Array.isArray(v) || v.length !== 3) return fallback;
  return [
    Math.max(min, Math.min(max, Number.isFinite(v[0]) ? Math.round(v[0] * 1000) / 1000 : fallback[0])),
    Math.max(min, Math.min(max, Number.isFinite(v[1]) ? Math.round(v[1] * 1000) / 1000 : fallback[1])),
    Math.max(min, Math.min(max, Number.isFinite(v[2]) ? Math.round(v[2] * 1000) / 1000 : fallback[2])),
  ];
}

/**
 * Assembles a TRUE multi-part 3D DrawnObject3D from YOLO-Tripo detected parts
 * with per-part geometry, relative positions, rotations, scales, and PBR finishes.
 * Preserves mergedChildren so users can right-click -> Split any part individually!
 */
export function buildTripoMultiPartDrawnObject(
  analysis: TripoAnalysisResult,
  spawnPos: Vec3Tuple,
  enableAutoRig: boolean
): DrawnObject3D {
  if (analysis.archetype === 'iron_man') {
    const im = createIronManMarkVIDrawnObject(spawnPos);
    im.showSkeleton = enableAutoRig;
    return im;
  }
  if (analysis.archetype === 'car') {
    return createSportsCarDrawnObject(spawnPos, analysis.colors[0] || '#dc2626', analysis.objectName || 'Sports Car');
  }
  if (analysis.archetype === 'lorry') {
    return createLorryDrawnObject(spawnPos, analysis.colors[0] || '#f59e0b', analysis.objectName || 'Heavy Cargo Lorry');
  }
  if (analysis.archetype === 'house') {
    return createHouseDrawnObject(spawnPos, analysis.colors[0] || '#e2e8f0', true, analysis.objectName || 'Connected House');
  }
  if (analysis.archetype === 'tire' && (!analysis.parts || analysis.parts.length < 4)) {
    return createDetailedCarTireDrawnObject(spawnPos);
  }

  const rawParts =
    Array.isArray(analysis.parts) && analysis.parts.length > 0
      ? snapPartsToConnectedAssembly(analysis.parts.slice(0, 14), 0.025).parts
      : [];
  if (rawParts.length === 0) {
    return {
      id: `tripo-${Date.now().toString(36)}`,
      name: analysis.objectName || 'Tripo 3D Object',
      shape: 'box',
      position: spawnPos,
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      uniformScale: 1,
      color: analysis.colors[0] || '#38bdf8',
      finish: 'metallic',
      archetype: analysis.archetype,
      createdAt: Date.now(),
    };
  }

  const now = Date.now();
  const children: DrawnPrimitiveChild[] = rawParts.map((part, idx) => {
    const safeShape = (VALID_TRIPO_SHAPES.has(part.shape) ? part.shape : 'box') as DrawnPrimitiveChild['shape'];
    const finish = mapMaterialFinish(part.material, part.emissiveIntensity);
    const defaultY = (idx - (rawParts.length - 1) / 2) * 0.24;
    const pos = clampVec(part.position, [0, defaultY, 0], -2.5, 2.5);
    const rot = clampVec(part.rotation, [0, 0, 0], -Math.PI * 2, Math.PI * 2);
    const scl = clampVec(part.scale, [0.45, 0.35, 0.45], 0.06, 2.5);
    const hex = /^#[0-9a-f]{6}$/i.test(part.colorHex) ? part.colorHex : analysis.colors[idx % Math.max(1, analysis.colors.length)] || '#38bdf8';

    return {
      id: `tripo-part-${now.toString(36)}-${idx}`,
      name: part.name || `Part ${idx + 1}`,
      shape: safeShape,
      position: pos,
      rotation: rot,
      scale: scl,
      color: hex,
      finish,
      emissiveIntensity: finish === 'neon' ? Math.max(0.8, part.emissiveIntensity ?? 1.4) : 0,
    };
  });

  const mergedChildren: DrawnObject3D[] = children.map((ch, idx) => ({
    id: `tripo-orig-${now.toString(36)}-${idx}`,
    name: ch.name || `Part ${idx + 1}`,
    shape: ch.shape as DrawnObject3D['shape'],
    position: [...ch.position] as Vec3Tuple,
    rotation: [...ch.rotation] as Vec3Tuple,
    scale: [...ch.scale] as Vec3Tuple,
    uniformScale: 1,
    color: ch.color,
    finish: ch.finish,
    emissiveIntensity: ch.emissiveIntensity,
    createdAt: now + idx,
  }));

  return {
    id: `tripo-mesh-${now.toString(36)}`,
    name: analysis.objectName || 'Tripo Multi-Part 3D',
    shape: 'merged',
    position: spawnPos,
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    uniformScale: 1,
    color: children[0]?.color || '#38bdf8',
    finish: children[0]?.finish || 'metallic',
    archetype: analysis.archetype,
    rigAction: analysis.riggable ? 'idle' : undefined,
    showSkeleton: analysis.riggable ? enableAutoRig : false,
    children,
    mergedChildren,
    createdAt: now,
  };
}

export function createIronManMarkVIDrawnObject(position: Vec3Tuple = [0, 0.15, 0]): DrawnObject3D {
  return {
    id: `iron-man-mk6-${Date.now().toString(36)}`,
    name: 'Iron Man Mark VI',
    shape: 'capsule',
    position,
    rotation: [0, 0, 0],
    scale: [1.05, 1.05, 1.05],
    uniformScale: 1.05,
    color: '#b91c1c',
    finish: 'metallic',
    rigAction: 'idle',
    showSkeleton: false,
    archetype: 'iron_man',
    createdAt: Date.now(),
  };
}

export function createDetailedCarTireDrawnObject(position: Vec3Tuple = [1.8, 0.65, 0]): DrawnObject3D {
  return {
    id: `car-tire-${Date.now().toString(36)}`,
    name: 'Performance Car Tire',
    shape: 'torus',
    position,
    rotation: [0, -0.35, 0],
    scale: [1.0, 1.0, 1.0],
    uniformScale: 1.0,
    color: '#18181b',
    finish: 'matte',
    archetype: 'tire',
    createdAt: Date.now(),
  };
}

export function createSportsCarDrawnObject(
  position: Vec3Tuple = [0, 0.0, 0],
  color = '#dc2626',
  name = 'Connected Sports Car'
): DrawnObject3D {
  return {
    id: `car-${Date.now().toString(36)}`,
    name,
    shape: 'box',
    position,
    rotation: [0, -0.42, 0],
    scale: [1.0, 1.0, 1.0],
    uniformScale: 1.0,
    color,
    finish: 'metallic',
    archetype: 'car',
    sharpEdges: true,
    createdAt: Date.now(),
  };
}

export function createLorryDrawnObject(
  position: Vec3Tuple = [0, 0.0, 0],
  color = '#f59e0b',
  name = 'Heavy Cargo Lorry'
): DrawnObject3D {
  return {
    id: `lorry-${Date.now().toString(36)}`,
    name,
    shape: 'box',
    position,
    rotation: [0, -0.48, 0],
    scale: [0.95, 0.95, 0.95],
    uniformScale: 0.95,
    color,
    finish: 'metallic',
    archetype: 'lorry',
    sharpEdges: true,
    createdAt: Date.now(),
  };
}

export function createHouseDrawnObject(
  position: Vec3Tuple = [0, 0.0, 0],
  color = '#e2e8f0',
  hasInteriorFan = true,
  name = 'Connected House'
): DrawnObject3D {
  return {
    id: `house-${Date.now().toString(36)}`,
    name,
    shape: 'box',
    position,
    rotation: [0, -0.35, 0],
    scale: [1.0, 1.0, 1.0],
    uniformScale: 1.0,
    color,
    finish: 'matte',
    archetype: 'house',
    roofSeparated: false,
    hasInteriorFan,
    fanSpinSpeed: 5.5,
    sharpEdges: true,
    createdAt: Date.now(),
  };
}

export function createTextSquareDrawnObject(
  position: Vec3Tuple = [0, 0.7, 0],
  text = 'DESIGN X',
  color = '#2563eb'
): DrawnObject3D {
  return {
    id: `square-${Date.now().toString(36)}`,
    name: text ? `Square · ${text.slice(0, 16)}` : 'Sharp Square Block',
    shape: 'box',
    position,
    rotation: [0, 0, 0],
    scale: [1.35, 1.35, 0.36],
    uniformScale: 1.0,
    color,
    finish: 'glossy',
    surfaceText: text,
    surfaceTextColor: '#f8fafc',
    surfaceTextScale: 1.0,
    sharpEdges: true,
    createdAt: Date.now(),
  };
}

/**
 * Arrow-key translation calculator for selected 3D objects.
 * Up/Down = Y axis (or Z depth when Shift is held).
 * Left/Right = X axis.
 */
export function computeArrowMovePosition(
  pos: Vec3Tuple,
  key: string,
  shiftKey: boolean,
  stepSize = 0.22
): Vec3Tuple | null {
  const step = shiftKey ? stepSize * 1.15 : stepSize;
  const r3 = (v: number) => Math.round(v * 1000) / 1000;
  switch (key) {
    case 'ArrowLeft':
      return [r3(pos[0] - step), pos[1], pos[2]];
    case 'ArrowRight':
      return [r3(pos[0] + step), pos[1], pos[2]];
    case 'ArrowUp':
      return shiftKey
        ? [pos[0], pos[1], r3(pos[2] - step)]
        : [pos[0], r3(pos[1] + step), pos[2]];
    case 'ArrowDown':
      return shiftKey
        ? [pos[0], pos[1], r3(pos[2] + step)]
        : [pos[0], r3(pos[1] - step), pos[2]];
    default:
      return null;
  }
}

/**
 * Splits a merged composite DrawnObject3D back into its individual separate objects.
 * Prefers full `mergedChildren` snapshots when present, falling back to `children`.
 */
export function splitMergedDrawnObject(
  objects: readonly DrawnObject3D[],
  mergedId: string
): { nextObjects: DrawnObject3D[]; restoredIds: string[] } | null {
  const target = objects.find((o) => o.id === mergedId);
  if (!target) return null;

  const isMerged =
    target.shape === 'merged' ||
    (Array.isArray(target.mergedChildren) && target.mergedChildren.length >= 2) ||
    (Array.isArray(target.children) && target.children.length >= 2);
  if (!isMerged) return null;

  const r3 = (v: number) => Math.round(v * 1000) / 1000;
  const restored: DrawnObject3D[] = [];

  if (Array.isArray(target.mergedChildren) && target.mergedChildren.length >= 2) {
    for (let i = 0; i < target.mergedChildren.length; i++) {
      const orig = target.mergedChildren[i]!;
      restored.push({
        ...orig,
        id: `${orig.id}-split-${Date.now().toString(36)}-${i}`,
        position: [
          r3(target.position[0] + orig.position[0]),
          r3(target.position[1] + orig.position[1]),
          r3(target.position[2] + orig.position[2]),
        ],
        createdAt: Date.now() + i,
      });
    }
  } else if (Array.isArray(target.children) && target.children.length >= 2) {
    target.children.forEach((ch: DrawnPrimitiveChild, i: number) => {
      const spreadX = (i - (target.children!.length - 1) / 2) * 0.45;
      restored.push({
        id: `split-${Date.now().toString(36)}-${i}-${Math.random().toString(36).slice(2, 5)}`,
        name: ch.name || `Part ${i + 1}`,
        shape: ch.shape,
        position: [
          r3(target.position[0] + ch.position[0] + spreadX),
          r3(target.position[1] + ch.position[1]),
          r3(target.position[2] + ch.position[2]),
        ],
        rotation: [...ch.rotation] as Vec3Tuple,
        scale: [...ch.scale] as Vec3Tuple,
        uniformScale: 1,
        color: ch.color,
        finish: ch.finish,
        materialPreset: ch.materialPreset,
        holoShader: ch.holoShader,
        emissiveIntensity: ch.emissiveIntensity,
        wireframe: ch.wireframe,
        pbrTextureId: ch.pbrTextureId,
        pcbVariant: ch.pcbVariant,
        image3d: ch.image3d,
        externalModel: ch.externalModel,
        createdAt: Date.now() + i,
      });
    });
  } else {
    return null;
  }

  const remaining = objects.filter((o) => o.id !== mergedId);
  return {
    nextObjects: [...remaining, ...restored],
    restoredIds: restored.map((r) => r.id),
  };
}

export function isDrawnObjectMerged(obj: DrawnObject3D | null | undefined): boolean {
  if (!obj) return false;
  return (
    obj.shape === 'merged' ||
    (Array.isArray(obj.mergedChildren) && obj.mergedChildren.length >= 2) ||
    (Array.isArray(obj.children) && obj.children.length >= 2)
  );
}

export function isDrawnObjectRiggable(obj: DrawnObject3D | null | undefined): boolean {
  if (!obj) return false;
  const nameLower = obj.name.toLowerCase();
  return (
    obj.archetype === 'iron_man' ||
    obj.archetype === 'humanoid' ||
    /iron\s*man|mark\s*(vi|6|85|50)|humanoid|hero|robot|armor|suit|character/.test(nameLower)
  );
}

export type QuickVoiceIntent =
  | { type: 'rig_action'; action: HumanoidActionMode }
  | { type: 'toggle_grid'; visible: boolean }
  | { type: 'reset_frame' }
  | { type: 'new_tab' }
  | { type: 'merge' }
  | { type: 'split' }
  | { type: 'move_arrow'; key: 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight' }
  | { type: 'open_yolo_tripo' }
  | { type: 'spawn_iron_man' }
  | { type: 'spawn_car' }
  | { type: 'spawn_lorry' }
  | { type: 'spawn_house' }
  | { type: 'toggle_house_roof'; separated: boolean }
  | { type: 'add_house_fan' }
  | { type: 'spawn_square'; text?: string }
  | { type: 'write_text'; text: string }
  | { type: 'change_color'; colorHex: string; colorName: string }
  | { type: 'smart_action'; mode: 'orbit_360' | 'hover_float' | 'pulse_glow' | 'car_drive' | 'none'; label: string }
  | { type: 'delete_selected' }
  | { type: 'self_heal_rebuild'; prompt?: string }
  | { type: 'reference_search'; query: string }
  | { type: 'create_any_3d'; prompt: string }
  | null;

const COLOR_NAME_MAP: ReadonlyArray<[RegExp, string, string]> = [
  [/\b(red|crimson|scarlet)\b|சிவப்பு/i, '#dc2626', 'Red'],
  [/\b(blue|navy)\b|நீலம்/i, '#2563eb', 'Blue'],
  [/\b(cyan|aqua|sky)\b/i, '#06b6d4', 'Cyan'],
  [/\b(green|emerald|lime)\b|பச்சை/i, '#16a34a', 'Green'],
  [/\b(yellow|gold|amber)\b|மஞ்சள்|தங்கம்/i, '#facc15', 'Gold'],
  [/\b(orange)\b|ஆரஞ்சு/i, '#f97316', 'Orange'],
  [/\b(purple|violet)\b|ஊதா/i, '#7c3aed', 'Purple'],
  [/\b(pink|magenta)\b|இளஞ்சிவப்பு/i, '#ec4899', 'Pink'],
  [/\b(white|silver)\b|வெள்ளை/i, '#f1f5f9', 'White'],
  [/\b(black|dark)\b|கருப்பு/i, '#18181b', 'Black'],
];

export function parseQuickVoiceIntent(transcript: string): QuickVoiceIntent {
  const raw = transcript.trim();
  const t = raw.toLowerCase();
  if (!t) return null;

  // Roof separation / interior fan (Tamil + English)
  if (
    /(split|separate|open|lift|detach)\s*(the\s*)?(roof|top)/i.test(t) ||
    /(டாப்ப|கூரை).*?(பிரி|திற|எடு)/.test(t)
  ) {
    return { type: 'toggle_house_roof', separated: true };
  }
  if (/(close|attach|put back)\s*(the\s*)?(roof|top)/i.test(t) || /(கூரை).*?(மூடு|சேர்)/.test(t)) {
    return { type: 'toggle_house_roof', separated: false };
  }
  if (
    /(add|put|set|place|create)\s*(a\s*)?fan\s*(inside|in)/i.test(t) ||
    /(ஹவுஸ்குள்ள|ஹவுஸ்\s*குள்ள|வீட்டுக்குள்ள|வீட்டில்).*?(ஃபே|விசிறி)/.test(t)
  ) {
    return { type: 'add_house_fan' };
  }

  // Write text onto selected object
  const writeMatchEn = raw.match(/(?:write|label|text|put\s+text)\s+["']?([^"']+?)["']?(?:\s+on\s+(?:it|square|box|block|object))?$/i);
  if (writeMatchEn?.[1] && !/create|build|square/i.test(writeMatchEn[1])) {
    return { type: 'write_text', text: writeMatchEn[1].trim().slice(0, 32) };
  }
  const writeMatchTa = raw.match(/["']?([^"']+?)["']?\s*(?:எழுது|டெக்ஸ்ட்)/i);
  if (writeMatchTa?.[1]) {
    const cleanedTa = writeMatchTa[1].replace(/அந்த|ஸ்கொயர்|மேல|நான்|சொல்ற/g, '').trim();
    if (cleanedTa) return { type: 'write_text', text: cleanedTa.slice(0, 32) };
  }

  // Color change
  if (/\b(color|colour|paint|turn\s+it)\b/i.test(t) || /கலர்|நிறம்/.test(t)) {
    for (const [re, hex, label] of COLOR_NAME_MAP) {
      if (re.test(t)) {
        return { type: 'change_color', colorHex: hex, colorName: label };
      }
    }
  }

  // Self-heal / fix errors
  if (/\b(fix\s*error|self\s*heal|auto\s*fix|repair|rebuild)\b/i.test(t) || /(எரர்|பிழை).*?(பிக்ஸ்|சரி)/.test(t)) {
    return { type: 'self_heal_rebuild' };
  }

  // Delete / Dustbin
  if (/\b(delete|remove|trash|dustbin|bin\s*it)\b/i.test(t) || /(டஸ்ட்\s*பின்|நீக்கு|டிலீட்)/.test(t)) {
    return { type: 'delete_selected' };
  }

  // Specific high-fidelity 3D models
  if (/\b(lorry|truck|cargo\s*truck|container\s*truck)\b/i.test(t) || /(லாரி|ட்ரக்)/.test(t)) {
    return { type: 'spawn_lorry' };
  }
  if (/\b(house|home|building|villa)\b/i.test(t) || /(வீடு|ஹவுஸ்)/.test(t)) {
    return { type: 'spawn_house' };
  }
  if (/\b(square|box\s*plaque|plaque)\b/i.test(t) || /(ஸ்கொயர்)/.test(t)) {
    const quote = raw.match(/["']([^"']+)["']/)?.[1];
    return { type: 'spawn_square', text: quote };
  }
  if (/\b(car\s*tire|car\s*tyre|tyre|tire)\b/i.test(t) || /(கார்\s*டயர்|டயர்)/.test(t)) {
    return { type: 'reference_search', query: 'car tire' };
  }
  if (/\b(sports\s*car|car|sedan|audi|bmw|lambo|ferrari)\b/i.test(t) || /(கார்)/.test(t)) {
    return { type: 'spawn_car' };
  }
  if (/\b(iron\s*man|mark\s*(vi|6))\b/i.test(t) || /அயர்ன்\s*மேன்/.test(t)) {
    return { type: 'spawn_iron_man' };
  }

  // Rig & smart actions
  if (/\b(run|running|sprint)\b/i.test(t) || /(ஓடு|ஓட)/.test(t)) {
    return { type: 'rig_action', action: 'run' };
  }
  if (/\b(jump|jumping|leap)\b/i.test(t) || /(குதி|குதிக்க)/.test(t)) {
    return { type: 'rig_action', action: 'jump' };
  }
  if (/\b(fly|flying|hover)\b/i.test(t) || /(பற|பறக்க)/.test(t)) {
    return { type: 'rig_action', action: 'fly' };
  }
  if (/\b(wave|hello|greet)\b/i.test(t) || /(கையசை)/.test(t)) {
    return { type: 'rig_action', action: 'wave' };
  }
  if (/\b(idle|stand|stop moving)\b/i.test(t) || /(நில்|நிற்கு)/.test(t)) {
    return { type: 'rig_action', action: 'idle' };
  }
  if (/\b(drive|roll\s*wheels)\b/i.test(t) || /(ஓட்டு|டிரைவ்)/.test(t)) {
    return { type: 'smart_action', mode: 'car_drive', label: 'Drive Mode' };
  }
  if (/\b(spin|rotate\s*360|orbit\s*action)\b/i.test(t) || /(சுற்று|ரொட்டேட்)/.test(t)) {
    return { type: 'smart_action', mode: 'orbit_360', label: '360° Spin' };
  }
  if (/\b(float|bounce\s*action)\b/i.test(t)) {
    return { type: 'smart_action', mode: 'hover_float', label: 'Hover Float' };
  }
  if (/\b(glow|pulse\s*light)\b/i.test(t)) {
    return { type: 'smart_action', mode: 'pulse_glow', label: 'Pulse Glow' };
  }
  if (/\bgrid\s*(off|hide|disable|remove)\b/i.test(t) || /கிரிட்\s*(ஆஃப்|வேண்டாம்)/.test(t)) {
    return { type: 'toggle_grid', visible: false };
  }
  if (/\bgrid\s*(on|show|enable)\b/i.test(t) || /கிரிட்\s*(ஆன்|காட்டு)/.test(t)) {
    return { type: 'toggle_grid', visible: true };
  }
  if (/\b(reset\s*frame|reset\s*camera|reset\s*view|straighten)\b/i.test(t) || /ரீசெட்\s*ஃபிரேம்/.test(t)) {
    return { type: 'reset_frame' };
  }
  if (/\b(new\s*tab|new\s*project|blank\s*page)\b/i.test(t) || /புதிய\s*டேப்/.test(t)) {
    return { type: 'new_tab' };
  }
  if (/\b(split|unmerge|separate\s*parts)\b/i.test(t) || /பிரி/.test(t)) {
    return { type: 'split' };
  }
  if (/\b(merge|attach|join\s*objects)\b/i.test(t) || /இணை/.test(t)) {
    return { type: 'merge' };
  }
  if (/\b(move\s*left|go\s*left)\b/i.test(t) || /இடது/.test(t)) {
    return { type: 'move_arrow', key: 'ArrowLeft' };
  }
  if (/\b(move\s*right|go\s*right)\b/i.test(t) || /வலது/.test(t)) {
    return { type: 'move_arrow', key: 'ArrowRight' };
  }
  if (/\b(move\s*up|go\s*up)\b/i.test(t) || /மேலே/.test(t)) {
    return { type: 'move_arrow', key: 'ArrowUp' };
  }
  if (/\b(move\s*down|go\s*down)\b/i.test(t) || /கீழே/.test(t)) {
    return { type: 'move_arrow', key: 'ArrowDown' };
  }
  if (/\b(yolo|tripo|image\s*to\s*3d|reconstruct)\b/i.test(t)) {
    return { type: 'open_yolo_tripo' };
  }
  if (/\b(search|verify|reference|find\s*online)\b/i.test(t)) {
    const cleaned = t.replace(/\b(search|verify|reference|find\s*online|for|create|make)\b/gi, '').trim();
    if (cleaned.length >= 2) {
      return { type: 'reference_search', query: cleaned };
    }
  }
  // Universal fallback: "create / build / make <ANY 3D object>"
  const createMatch = raw.match(/^(?:create|build|make|generate|design|spawn)\s+(?:a|an|the)?\s*(.+)/i);
  if (createMatch?.[1] && createMatch[1].trim().length >= 2) {
    return { type: 'create_any_3d', prompt: createMatch[1].trim() };
  }
  return null;
}
