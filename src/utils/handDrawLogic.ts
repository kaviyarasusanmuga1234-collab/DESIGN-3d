import type {
  BlueprintModel,
  DrawnObject3D,
  DrawnPrimitiveChild,
  GroundingSource,
  HandDrawFinishType,
  HandDrawHoloShaderId,
  HandDrawMaterialPresetId,
  HandDrawPlaneAxis,
  HandDrawPrimitiveType,
  HandDrawShapeFamily,
  LocalSavedModelEntry,
  MeasurementUnit,
  PartOverride,
  TrackedHand,
  Vec3Tuple,
  VoiceToolCommand,
} from '../types/hololab';
import {
  HAND_DRAW_SHAPE_FAMILIES,
  HAND_DRAW_SHAPES,
  SHAPE_CATALOG_BY_ID,
  type HandDrawShapeCatalogItem,
} from '../data/handDrawShapesCatalog';

export {
  HAND_DRAW_SHAPE_FAMILIES,
  HAND_DRAW_SHAPES,
  SHAPE_CATALOG_BY_ID,
  type HandDrawShapeCatalogItem,
};

export const VALID_HAND_DRAW_SHAPES = new Set<HandDrawPrimitiveType>(
  HAND_DRAW_SHAPES.map((s) => s.id)
);

export const HAND_DRAW_COLORS: readonly { name: string; hex: string }[] = [
  { name: 'Cyan', hex: '#38bdf8' },
  { name: 'Gold', hex: '#f59e0b' },
  { name: 'Crimson', hex: '#ef4444' },
  { name: 'Emerald', hex: '#10b981' },
  { name: 'Violet', hex: '#a855f7' },
  { name: 'Coral', hex: '#fb7185' },
  { name: 'Titanium', hex: '#cbd5e1' },
  { name: 'Obsidian', hex: '#334155' },
  { name: 'Pure White', hex: '#f8fafc' },
] as const;

export interface HandDrawMaterialPresetSpec {
  id: Exclude<HandDrawMaterialPresetId, 'none'>;
  label: string;
  tag: string;
  color: string;
  finish: HandDrawFinishType;
  defaultEmissiveIntensity: number;
  swatchBackground: string;
  accentHex: string;
}

export const HAND_DRAW_MATERIAL_PRESETS: readonly HandDrawMaterialPresetSpec[] = [
  {
    id: 'carbon_fiber',
    label: 'Carbon Fiber',
    tag: '2x2 Weave',
    color: '#2d3748',
    finish: 'glossy',
    defaultEmissiveIntensity: 0.15,
    swatchBackground:
      'repeating-linear-gradient(45deg, #0f172a 0 4px, #334155 4px 8px)',
    accentHex: '#94a3b8',
  },
  {
    id: 'brushed_titanium',
    label: 'Brushed Titanium',
    tag: 'Alloy Grain',
    color: '#cbd5e1',
    finish: 'metallic',
    defaultEmissiveIntensity: 0.12,
    swatchBackground:
      'linear-gradient(125deg, #64748b 0%, #e2e8f0 48%, #475569 100%)',
    accentHex: '#e2e8f0',
  },
  {
    id: 'glowing_neon',
    label: 'Glowing Neon',
    tag: 'Pulse Glow',
    color: '#22d3ee',
    finish: 'neon',
    defaultEmissiveIntensity: 1.5,
    swatchBackground:
      'linear-gradient(135deg, #06b6d4 0%, #3b82f6 52%, #a855f7 100%)',
    accentHex: '#22d3ee',
  },
  {
    id: 'holo_grid',
    label: 'Holo Matrix',
    tag: 'Hex Circuit',
    color: '#38bdf8',
    finish: 'neon',
    defaultEmissiveIntensity: 1.25,
    swatchBackground:
      'radial-gradient(circle at 35% 35%, #7dd3fc 0%, #0369a1 58%, #082f49 100%)',
    accentHex: '#7dd3fc',
  },
  {
    id: 'stark_gold',
    label: 'Stark Gold',
    tag: 'Brushed Au',
    color: '#f59e0b',
    finish: 'metallic',
    defaultEmissiveIntensity: 0.18,
    swatchBackground:
      'linear-gradient(135deg, #92400e 0%, #fde047 50%, #b45309 100%)',
    accentHex: '#fbbf24',
  },
  {
    id: 'holo_crystal',
    label: 'Holo Crystal',
    tag: 'Prism Glass',
    color: '#a5f3fc',
    finish: 'glossy',
    defaultEmissiveIntensity: 0.45,
    swatchBackground:
      'linear-gradient(135deg, #cffafe 0%, #38bdf8 48%, #818cf8 100%)',
    accentHex: '#a5f3fc',
  },
] as const;

export function getHandDrawMaterialPreset(
  id: HandDrawMaterialPresetId | undefined
): HandDrawMaterialPresetSpec | null {
  if (!id || id === 'none') return null;
  return HAND_DRAW_MATERIAL_PRESETS.find((preset) => preset.id === id) ?? null;
}

export function buildMaterialPresetPatch(
  presetId: HandDrawMaterialPresetId
):
  | Pick<
      DrawnObject3D,
      'materialPreset' | 'holoShader' | 'color' | 'finish' | 'emissiveIntensity'
    >
  | { materialPreset: 'none' } {
  if (presetId === 'none') {
    return { materialPreset: 'none' };
  }
  const spec = getHandDrawMaterialPreset(presetId);
  if (!spec) {
    return { materialPreset: 'none' };
  }
  return {
    materialPreset: spec.id,
    holoShader: 'none',
    color: spec.color,
    finish: spec.finish,
    emissiveIntensity: spec.defaultEmissiveIntensity,
  };
}

export interface HandDrawHoloShaderSpec {
  id: Exclude<HandDrawHoloShaderId, 'none'>;
  label: string;
  tag: string;
  description: string;
  defaultColor: string;
  defaultEmissiveIntensity: number;
  swatchBackground: string;
  accentHex: string;
}

export const HAND_DRAW_HOLO_SHADERS: readonly HandDrawHoloShaderSpec[] = [
  {
    id: 'energy_field',
    label: 'Energy Field',
    tag: 'Hex Shield',
    description: 'Animated Fresnel hex force-field barrier with travelling wave pulses',
    defaultColor: '#38bdf8',
    defaultEmissiveIntensity: 1.35,
    swatchBackground:
      'radial-gradient(circle at 30% 30%, #7dd3fc 0%, #0284c7 48%, #082f49 100%)',
    accentHex: '#38bdf8',
  },
  {
    id: 'pulsing_neon',
    label: 'Pulsing Neon',
    tag: 'Synth Flux',
    description: 'Rhythmic neon plasma veins with dual-tone harmonic luminance',
    defaultColor: '#22d3ee',
    defaultEmissiveIntensity: 1.6,
    swatchBackground:
      'linear-gradient(135deg, #06b6d4 0%, #6366f1 50%, #ec4899 100%)',
    accentHex: '#22d3ee',
  },
  {
    id: 'distorted_glass',
    label: 'Distorted Glass',
    tag: 'Refract Ripple',
    description: 'Chromatic refracting holographic crystal with animated surface ripples',
    defaultColor: '#a5f3fc',
    defaultEmissiveIntensity: 0.9,
    swatchBackground:
      'linear-gradient(135deg, #e0f2fe 0%, #38bdf8 42%, #818cf8 78%, #0f172a 100%)',
    accentHex: '#a5f3fc',
  },
  {
    id: 'quantum_plasma',
    label: 'Quantum Plasma',
    tag: 'Arc Core',
    description: 'Turbulent arc-reactor energy filaments with hot solar core eddies',
    defaultColor: '#f59e0b',
    defaultEmissiveIntensity: 1.5,
    swatchBackground:
      'radial-gradient(circle at 40% 35%, #fef08a 0%, #f59e0b 45%, #7c2d12 100%)',
    accentHex: '#fbbf24',
  },
  {
    id: 'prism_hologram',
    label: 'Prism Hologram',
    tag: 'Iridescent',
    description: 'View-angle iridescent thin-film spectrum across faceted surfaces',
    defaultColor: '#c084fc',
    defaultEmissiveIntensity: 1.15,
    swatchBackground:
      'linear-gradient(125deg, #34d399 0%, #38bdf8 38%, #a855f7 72%, #f472b6 100%)',
    accentHex: '#c084fc',
  },
  {
    id: 'cyber_scanline',
    label: 'Cyber Scanline',
    tag: 'Telemetry',
    description: 'Sweeping laser scanline projection with translucent volumetric glow',
    defaultColor: '#10b981',
    defaultEmissiveIntensity: 1.3,
    swatchBackground:
      'repeating-linear-gradient(180deg, #064e3b 0 3px, #10b981 3px 5px, #022c22 5px 9px)',
    accentHex: '#34d399',
  },
] as const;

export const VALID_HOLO_SHADERS = new Set<HandDrawHoloShaderId>([
  'none',
  ...HAND_DRAW_HOLO_SHADERS.map((s) => s.id),
]);

export function isValidHoloShaderId(raw: unknown): raw is HandDrawHoloShaderId {
  return typeof raw === 'string' && VALID_HOLO_SHADERS.has(raw as HandDrawHoloShaderId);
}

export function getHandDrawHoloShader(
  id: HandDrawHoloShaderId | undefined
): HandDrawHoloShaderSpec | null {
  if (!id || id === 'none') return null;
  return HAND_DRAW_HOLO_SHADERS.find((shader) => shader.id === id) ?? null;
}

export function buildHoloShaderPatch(
  shaderId: HandDrawHoloShaderId
):
  | Pick<
      DrawnObject3D,
      'holoShader' | 'materialPreset' | 'color' | 'emissiveIntensity'
    >
  | { holoShader: 'none' } {
  if (shaderId === 'none') {
    return { holoShader: 'none' };
  }
  const spec = getHandDrawHoloShader(shaderId);
  if (!spec) {
    return { holoShader: 'none' };
  }
  return {
    holoShader: spec.id,
    materialPreset: 'none',
    color: spec.defaultColor,
    emissiveIntensity: spec.defaultEmissiveIntensity,
  };
}

export interface ObjectSpatialMarkerData {
  id: string;
  name: string;
  position: Vec3Tuple;
  floorPoint: Vec3Tuple;
  xAxisPoint: Vec3Tuple;
  zAxisPoint: Vec3Tuple;
  heightMeters: number;
  label: string;
}

export function computeObjectSpatialMarkerData(
  obj: Pick<DrawnObject3D, 'id' | 'name' | 'position'>
): ObjectSpatialMarkerData {
  const x = round3(Number.isFinite(obj.position[0]) ? obj.position[0] : 0);
  const y = round3(Number.isFinite(obj.position[1]) ? obj.position[1] : 0);
  const z = round3(Number.isFinite(obj.position[2]) ? obj.position[2] : 0);
  const fmt = (v: number) => `${v >= 0 ? '+' : ''}${v.toFixed(2)}`;
  return {
    id: obj.id,
    name: obj.name,
    position: [x, y, z],
    floorPoint: [x, 0, z],
    xAxisPoint: [x, 0, 0],
    zAxisPoint: [0, 0, z],
    heightMeters: y,
    label: `X ${fmt(x)}  Y ${fmt(y)}  Z ${fmt(z)}`,
  };
}

export const AXIS_ORIGIN_RESET_POSE: {
  readonly cameraPosition: Vec3Tuple;
  readonly cameraTarget: Vec3Tuple;
  readonly planeAxis: HandDrawPlaneAxis;
  readonly planeDepth: number;
} = {
  cameraPosition: [4.5, 3.0, 5.8],
  cameraTarget: [0, 0, 0],
  planeAxis: 'xy',
  planeDepth: 0,
};

export function isTargetAtAxisOrigin(
  target: Vec3Tuple,
  epsilon = 0.01
): boolean {
  return (
    Math.abs(target[0]) <= epsilon &&
    Math.abs(target[1]) <= epsilon &&
    Math.abs(target[2]) <= epsilon
  );
}

export interface CoordGridShadowOcclusionSpec {
  shadowIntensity: number;
  primaryFloorOpacity: number;
  primaryWallOpacity: number;
  primaryRailOpacity: number;
  occludedLineOpacity: number;
  occludedRailOpacity: number;
  shadowFloorOpacity: number;
}

export function clampCoordGridShadowIntensity(
  v: number | undefined,
  fallback = 0.55
): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return round3(clamp(v, 0, 1));
}

/**
 * Computes depth-based occlusion parameters for the 3D coordinate grid:
 * - 0.0 (X-Ray): grid lines remain bright even behind complex 3D parts.
 * - 0.55 (Balanced): crisp foreground grid with soft occluded ghost lines behind parts.
 * - 1.0 (Full Depth Occlusion): occluded grid lines are fully hidden behind 3D parts
 *   while a deeper radial shadow backdrop separates parts from the grid plane.
 */
export function computeCoordGridShadowOcclusion(
  rawIntensity: number
): CoordGridShadowOcclusionSpec {
  const t = clampCoordGridShadowIntensity(rawIntensity, 0.55);
  const inv = 1 - t;
  const invSq = inv * inv;
  return {
    shadowIntensity: t,
    primaryFloorOpacity: round3(0.86 - t * 0.42),
    primaryWallOpacity: round3(0.36 - t * 0.22),
    primaryRailOpacity: round3(0.98 - t * 0.2),
    occludedLineOpacity: round3(invSq * 0.68),
    occludedRailOpacity: round3(invSq * 0.82),
    shadowFloorOpacity: round3(0.04 + t * 0.58),
  };
}

export function computeHudFadeEase(t: number): number {
  const c = clamp(t, 0, 1);
  return round3(c * c * (3 - 2 * c));
}

export function stepCoordGridFade(
  current: number,
  target: number,
  dt: number,
  durationSec = 0.36
): number {
  const cur = clamp(current, 0, 1);
  const tgt = clamp(target, 0, 1);
  if (Math.abs(tgt - cur) <= 0.002) return tgt;
  const step = Math.max(0, dt) / Math.max(0.05, durationSec);
  if (tgt > cur) {
    return Math.min(tgt, round3(cur + step));
  }
  return Math.max(tgt, round3(cur - step));
}

export const HAND_DRAW_STORAGE_KEY = 'stark-hololab-hand-draw-v1';
export const SAVED_LOCAL_MODELS_STORAGE_KEY = 'stark-hololab-saved-models-v1';

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

function round3(v: number): number {
  return Math.round(v * 1000) / 1000;
}

export function clampEmissiveIntensity(v: number | undefined, fallback = 0.45): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return round3(clamp(v, 0, 3));
}

export function clampUniformScale(v: number | undefined, fallback = 1): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return round3(clamp(v, 0.25, 3));
}

export interface AxisSnapResult {
  point: Vec3Tuple;
  lockedAxis: 'x' | 'y' | 'z' | null;
}

/**
 * Forces a dragged 3D coordinate to align strictly along the nearest primary
 * grid axis (X, Y, or Z) relative to the stroke/shape start point when Axis Snap is enabled.
 */
export function snapPointToPrimaryAxis(
  start: Vec3Tuple,
  current: Vec3Tuple,
  enabled: boolean,
  gridStep = 0.1
): AxisSnapResult {
  if (!enabled) {
    return {
      point: [round3(current[0]), round3(current[1]), round3(current[2])],
      lockedAxis: null,
    };
  }
  const dx = current[0] - start[0];
  const dy = current[1] - start[1];
  const dz = current[2] - start[2];
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  const az = Math.abs(dz);

  const snapGrid = (val: number) =>
    gridStep > 0 ? round3(Math.round(val / gridStep) * gridStep) : round3(val);

  if (ax >= ay && ax >= az) {
    return {
      point: [snapGrid(current[0]), round3(start[1]), round3(start[2])],
      lockedAxis: 'x',
    };
  }
  if (ay >= ax && ay >= az) {
    return {
      point: [round3(start[0]), snapGrid(current[1]), round3(start[2])],
      lockedAxis: 'y',
    };
  }
  return {
    point: [round3(start[0]), round3(start[1]), snapGrid(current[2])],
    lockedAxis: 'z',
  };
}

export function normalizeHexColor(raw: string | undefined, fallback = '#38bdf8'): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toLowerCase();
  return fallback;
}

export function getShapeDefaultScale(shape: HandDrawPrimitiveType): Vec3Tuple {
  const entry = SHAPE_CATALOG_BY_ID.get(shape);
  if (entry) {
    return [...entry.defaultScale] as Vec3Tuple;
  }
  return [0.85, 0.85, 0.85];
}

export function getShapeDisplayName(shape: HandDrawPrimitiveType): string {
  const found = SHAPE_CATALOG_BY_ID.get(shape);
  return found ? found.label : 'Shape';
}

export function getShapesByFamily(
  family: HandDrawShapeFamily | 'all'
): readonly HandDrawShapeCatalogItem[] {
  if (family === 'all') return HAND_DRAW_SHAPES;
  return HAND_DRAW_SHAPES.filter((s) => s.family === family);
}

export function searchHandDrawShapes(
  query: string,
  family: HandDrawShapeFamily | 'all' = 'all'
): readonly HandDrawShapeCatalogItem[] {
  const base = getShapesByFamily(family);
  const q = query.trim().toLowerCase();
  if (!q) return base;
  return base.filter(
    (item) =>
      item.label.toLowerCase().includes(q) ||
      item.id.toLowerCase().includes(q) ||
      item.tamilLabel.toLowerCase().includes(q) ||
      item.keywords.toLowerCase().includes(q) ||
      item.family.toLowerCase().includes(q)
  );
}

// =========================================================================
// Shape Handling: Rotate Any Degree, Size Increase/Decrease, & Size Measure
// =========================================================================

export function normalizeDegrees(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  let wrapped = ((deg % 360) + 360) % 360;
  if (wrapped > 180) wrapped -= 360;
  const rounded = Math.round(wrapped * 10) / 10;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function degreesToRadians(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  return round3((deg * Math.PI) / 180);
}

export function radiansToDegrees(rad: number): number {
  if (!Number.isFinite(rad)) return 0;
  return normalizeDegrees((rad * 180) / Math.PI);
}

export function setObjectRotationAxisDegrees(
  rotation: Vec3Tuple,
  axisIndex: 0 | 1 | 2,
  targetDegrees: number
): Vec3Tuple {
  const next: Vec3Tuple = [rotation[0], rotation[1], rotation[2]];
  next[axisIndex] = degreesToRadians(normalizeDegrees(targetDegrees));
  return next;
}

export function nudgeObjectRotationDegrees(
  rotation: Vec3Tuple,
  axisIndex: 0 | 1 | 2,
  deltaDegrees: number
): Vec3Tuple {
  const currentDeg = radiansToDegrees(rotation[axisIndex]);
  return setObjectRotationAxisDegrees(rotation, axisIndex, currentDeg + deltaDegrees);
}

export function adjustUniformScaleStep(
  currentUniformScale: number | undefined,
  deltaMultiplier: number
): number {
  const base = clampUniformScale(currentUniformScale, 1);
  return clampUniformScale(base + deltaMultiplier, 1);
}

export function adjustObjectAxisSizeMeters(
  scale: Vec3Tuple,
  uniformScale: number | undefined,
  axisIndex: 0 | 1 | 2,
  nextMeters: number
): Vec3Tuple {
  const mult = clampUniformScale(uniformScale, 1);
  const clampedMeters = clamp(nextMeters, 0.08, 6.0);
  const rawBase = clamp(clampedMeters / Math.max(0.1, mult), 0.06, 4.0);
  const next: Vec3Tuple = [scale[0], scale[1], scale[2]];
  next[axisIndex] = round3(rawBase);
  return next;
}

export interface ObjectSizeMeasurement {
  unit: MeasurementUnit;
  widthMeters: number;
  heightMeters: number;
  depthMeters: number;
  diagonalMeters: number;
  volumeCubicMeters: number;
  widthLabel: string;
  heightLabel: string;
  depthLabel: string;
  diagonalLabel: string;
  volumeLabel: string;
  rotationDeg: [number, number, number];
}

export function formatMeasurementMeters(
  meters: number,
  unit: MeasurementUnit
): string {
  const safe = Number.isFinite(meters) ? Math.max(0, meters) : 0;
  switch (unit) {
    case 'mm':
      return `${Math.round(safe * 1000)} mm`;
    case 'm':
      return `${safe.toFixed(2)} m`;
    case 'in':
      return `${(safe * 39.3701).toFixed(1)} in`;
    case 'cm':
    default:
      return `${(safe * 100).toFixed(1)} cm`;
  }
}

export function computeObjectMeasurements(
  obj: Pick<DrawnObject3D, 'scale' | 'uniformScale' | 'rotation' | 'shape' | 'linePoints' | 'children'>,
  unit: MeasurementUnit = 'cm'
): ObjectSizeMeasurement {
  const mult = clampUniformScale(obj.uniformScale, 1);
  let w = Math.abs(obj.scale[0]) * mult;
  let h = Math.abs(obj.scale[1]) * mult;
  let d = Math.abs(obj.scale[2]) * mult;

  if (obj.shape === 'line3d' && obj.linePoints && obj.linePoints.length >= 2) {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const p of obj.linePoints) {
      if (p[0] < minX) minX = p[0];
      if (p[0] > maxX) maxX = p[0];
      if (p[1] < minY) minY = p[1];
      if (p[1] > maxY) maxY = p[1];
      if (p[2] < minZ) minZ = p[2];
      if (p[2] > maxZ) maxZ = p[2];
    }
    w = Math.max(0.08, (maxX - minX) * mult);
    h = Math.max(0.08, (maxY - minY) * mult);
    d = Math.max(0.08, (maxZ - minZ) * mult);
  } else if (obj.shape === 'merged' && obj.children && obj.children.length > 0) {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const ch of obj.children) {
      const hx = Math.abs(ch.scale[0]) * 0.5;
      const hy = Math.abs(ch.scale[1]) * 0.5;
      const hz = Math.abs(ch.scale[2]) * 0.5;
      minX = Math.min(minX, ch.position[0] - hx);
      maxX = Math.max(maxX, ch.position[0] + hx);
      minY = Math.min(minY, ch.position[1] - hy);
      maxY = Math.max(maxY, ch.position[1] + hy);
      minZ = Math.min(minZ, ch.position[2] - hz);
      maxZ = Math.max(maxZ, ch.position[2] + hz);
    }
    w = Math.max(0.1, (maxX - minX) * mult);
    h = Math.max(0.1, (maxY - minY) * mult);
    d = Math.max(0.1, (maxZ - minZ) * mult);
  }

  const widthMeters = round3(w);
  const heightMeters = round3(h);
  const depthMeters = round3(d);
  const diagonalMeters = round3(Math.sqrt(w * w + h * h + d * d));
  const volumeCubicMeters = round3(w * h * d);

  let volumeLabel: string;
  if (unit === 'mm') {
    volumeLabel = `${Math.round(volumeCubicMeters * 1e9).toLocaleString()} mm³`;
  } else if (unit === 'm') {
    volumeLabel = `${volumeCubicMeters.toFixed(3)} m³`;
  } else if (unit === 'in') {
    volumeLabel = `${(volumeCubicMeters * 61023.7).toFixed(0)} in³`;
  } else {
    volumeLabel = `${Math.round(volumeCubicMeters * 1e6).toLocaleString()} cm³`;
  }

  return {
    unit,
    widthMeters,
    heightMeters,
    depthMeters,
    diagonalMeters,
    volumeCubicMeters,
    widthLabel: formatMeasurementMeters(widthMeters, unit),
    heightLabel: formatMeasurementMeters(heightMeters, unit),
    depthLabel: formatMeasurementMeters(depthMeters, unit),
    diagonalLabel: formatMeasurementMeters(diagonalMeters, unit),
    volumeLabel,
    rotationDeg: [
      radiansToDegrees(obj.rotation[0]),
      radiansToDegrees(obj.rotation[1]),
      radiansToDegrees(obj.rotation[2]),
    ],
  };
}

export function computeNextSpawnPosition(existing: readonly DrawnObject3D[]): Vec3Tuple {
  const idx = existing.length;
  if (idx === 0) {
    return [0, 0.45, 0.6];
  }
  let maxHalfExtent = 0.45;
  for (const item of existing) {
    const mult = clampUniformScale(item.uniformScale, 1);
    const rx = (item.scale[0] * 0.5) * mult;
    const rz = (item.scale[2] * 0.5) * mult;
    maxHalfExtent = Math.max(maxHalfExtent, rx, rz);
  }
  const baseRing = Math.max(1.25, maxHalfExtent + 0.9);
  const ringRadius = Math.min(3.1, baseRing + Math.floor((idx - 1) / 6) * 0.9);
  const angle = ((idx - 1) % 6) * (Math.PI / 3);
  return [
    round3(Math.cos(angle) * ringRadius),
    round3(0.45 + ((idx % 3) - 1) * 0.2),
    round3(0.6 + Math.sin(angle) * ringRadius * 0.65),
  ];
}

export function createDrawnShapeObject(params: {
  shape: HandDrawPrimitiveType;
  existing: readonly DrawnObject3D[];
  position?: Vec3Tuple;
  rotation?: Vec3Tuple;
  scale?: Vec3Tuple;
  color?: string;
  finish?: HandDrawFinishType;
  materialPreset?: HandDrawMaterialPresetId;
  holoShader?: HandDrawHoloShaderId;
  emissiveIntensity?: number;
  wireframe?: boolean;
  name?: string;
  linePoints?: Vec3Tuple[];
  lineRadius?: number;
}): DrawnObject3D {
  const {
    shape,
    existing,
    position,
    rotation,
    scale,
    color = '#38bdf8',
    finish = 'glossy',
    materialPreset = 'none',
    holoShader = 'none',
    emissiveIntensity,
    wireframe = false,
    name,
    linePoints,
    lineRadius = 0.055,
  } = params;

  const sameShapeCount =
    existing.filter((item) => item.shape === shape).length + 1;
  const defaultName = `${getShapeDisplayName(shape)} ${sameShapeCount}`;

  let resolvedPos: Vec3Tuple = position ?? computeNextSpawnPosition(existing);
  let resolvedLinePoints: Vec3Tuple[] | undefined = linePoints;

  if (shape === 'line3d') {
    if (linePoints && linePoints.length >= 2) {
      let cx = 0;
      let cy = 0;
      let cz = 0;
      for (const pt of linePoints) {
        cx += pt[0];
        cy += pt[1];
        cz += pt[2];
      }
      cx /= linePoints.length;
      cy /= linePoints.length;
      cz /= linePoints.length;
      resolvedPos = [round3(cx), round3(cy), round3(cz)];
      resolvedLinePoints = linePoints.map((pt) => [
        round3(pt[0] - cx),
        round3(pt[1] - cy),
        round3(pt[2] - cz),
      ]);
    } else {
      resolvedLinePoints = [
        [-0.95, -0.25, 0.1],
        [-0.45, 0.45, -0.2],
        [0.05, 0.1, 0.3],
        [0.55, 0.55, -0.1],
        [0.95, -0.15, 0.15],
      ];
    }
  }

  const presetSpec = getHandDrawMaterialPreset(materialPreset);
  const shaderSpec = getHandDrawHoloShader(holoShader);
  const defaultGlow =
    shaderSpec?.defaultEmissiveIntensity ??
    presetSpec?.defaultEmissiveIntensity ??
    (finish === 'neon' ? 1.0 : 0.35);

  return {
    id: `draw-${shape}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: name?.trim() || defaultName,
    shape,
    position: resolvedPos,
    rotation: rotation ? [round3(rotation[0]), round3(rotation[1]), round3(rotation[2])] : [0, 0, 0],
    scale: scale ?? getShapeDefaultScale(shape),
    uniformScale: 1,
    color: normalizeHexColor(color),
    finish,
    materialPreset,
    holoShader,
    emissiveIntensity: clampEmissiveIntensity(emissiveIntensity, defaultGlow),
    wireframe,
    linePoints: resolvedLinePoints,
    lineRadius: shape === 'line3d' ? clamp(lineRadius, 0.015, 0.22) : undefined,
    createdAt: Date.now(),
  };
}

export function createShapeFromDragSpan(params: {
  shape: Exclude<HandDrawPrimitiveType, 'line3d'>;
  start: Vec3Tuple;
  end: Vec3Tuple;
  existing: readonly DrawnObject3D[];
  color: string;
  finish: HandDrawFinishType;
  materialPreset?: HandDrawMaterialPresetId;
  holoShader?: HandDrawHoloShaderId;
  emissiveIntensity?: number;
  wireframe?: boolean;
}): DrawnObject3D {
  const {
    shape,
    start,
    end,
    existing,
    color,
    finish,
    materialPreset = 'none',
    holoShader = 'none',
    emissiveIntensity,
    wireframe = false,
  } = params;
  const cx = round3((start[0] + end[0]) * 0.5);
  const cy = round3((start[1] + end[1]) * 0.5);
  const cz = round3((start[2] + end[2]) * 0.5);
  const dx = Math.abs(end[0] - start[0]);
  const dy = Math.abs(end[1] - start[1]);
  const dz = Math.abs(end[2] - start[2]);
  const span = Math.max(0.35, Math.hypot(dx, dy, dz));

  let scale: Vec3Tuple;
  if (shape === 'square') {
    scale = [
      round3(Math.max(0.45, dx || span)),
      0.1,
      round3(Math.max(0.45, Math.max(dy, dz, span * 0.85))),
    ];
  } else if (shape === 'box' || shape === 'rectFrame') {
    scale = [
      round3(Math.max(0.35, dx || span * 0.8)),
      round3(Math.max(0.35, dy || span * 0.8)),
      round3(Math.max(0.35, dz || Math.max(dx, dy, 0.5) * 0.7)),
    ];
  } else {
    const s = round3(clamp(span * 0.9, 0.35, 3.2));
    const base = getShapeDefaultScale(shape);
    const ratioY = base[1] / Math.max(0.1, base[0]);
    const ratioZ = base[2] / Math.max(0.1, base[0]);
    scale = [s, round3(s * ratioY), round3(s * ratioZ)];
  }

  return createDrawnShapeObject({
    shape,
    existing,
    position: [cx, cy, cz],
    scale,
    color,
    finish,
    materialPreset,
    holoShader,
    emissiveIntensity,
    wireframe,
  });
}

export function sanitizeDrawnObjectName(
  rawName: string,
  fallbackName: string
): string {
  const cleaned = rawName.replace(/\s+/g, ' ').trim().slice(0, 48);
  return cleaned.length > 0 ? cleaned : fallbackName;
}

export function renameDrawnObjectById(
  objects: readonly DrawnObject3D[],
  id: string,
  rawName: string
): DrawnObject3D[] {
  return objects.map((obj) => {
    if (obj.id !== id) return obj;
    const nextName = sanitizeDrawnObjectName(rawName, obj.name);
    if (nextName === obj.name) return obj;
    return {
      ...obj,
      name: nextName,
    };
  });
}

export function computeDrawPlaneCenter(
  planeAxis: HandDrawPlaneAxis,
  planeDepth: number
): Vec3Tuple {
  const depth = round3(clamp(Number.isFinite(planeDepth) ? planeDepth : 0, -2.5, 2.5));
  if (planeAxis === 'xz') return [0, depth, 0];
  if (planeAxis === 'yz') return [depth, 0, 0];
  return [0, 0, depth];
}

export function centerDrawnObjectOnPlane(
  objects: readonly DrawnObject3D[],
  id: string,
  planeAxis: HandDrawPlaneAxis,
  planeDepth: number
): {
  nextObjects: DrawnObject3D[];
  centeredObject: DrawnObject3D;
  center: Vec3Tuple;
} | null {
  const target = objects.find((obj) => obj.id === id);
  if (!target) return null;
  const center = computeDrawPlaneCenter(planeAxis, planeDepth);
  const centeredObject: DrawnObject3D = {
    ...target,
    position: center,
  };
  const nextObjects = objects.map((obj) => (obj.id === id ? centeredObject : obj));
  return { nextObjects, centeredObject, center };
}

export function evaluateTwoFingerTapGesture(params: {
  touchCount: number;
  durationMs: number;
  maxMovementPx: number;
  maxDurationMs?: number;
  maxMovePx?: number;
}): boolean {
  const {
    touchCount,
    durationMs,
    maxMovementPx,
    maxDurationMs = 340,
    maxMovePx = 28,
  } = params;
  return (
    touchCount === 2 &&
    Number.isFinite(durationMs) &&
    durationMs >= 0 &&
    durationMs <= maxDurationMs &&
    Number.isFinite(maxMovementPx) &&
    maxMovementPx >= 0 &&
    maxMovementPx <= maxMovePx
  );
}

export function updateDrawnObjectById(
  objects: readonly DrawnObject3D[],
  id: string,
  patch: Partial<
    Pick<
      DrawnObject3D,
      | 'name'
      | 'position'
      | 'rotation'
      | 'scale'
      | 'uniformScale'
      | 'color'
      | 'finish'
      | 'materialPreset'
      | 'holoShader'
      | 'emissiveIntensity'
      | 'wireframe'
      | 'lineRadius'
      | 'bendAngleDeg'
      | 'bendAxis'
      | 'image3d'
      | 'circuitPin'
    >
  >
): DrawnObject3D[] {
  return objects.map((obj) => {
    if (obj.id !== id) return obj;
    const nextName =
      patch.name !== undefined
        ? sanitizeDrawnObjectName(patch.name, obj.name)
        : obj.name;
    const nextColor = patch.color ? normalizeHexColor(patch.color, obj.color) : obj.color;
    const nextFinish = patch.finish ?? obj.finish;
    const nextMaterialPreset =
      patch.materialPreset !== undefined ? patch.materialPreset : obj.materialPreset;
    const nextHoloShader =
      patch.holoShader !== undefined ? patch.holoShader : obj.holoShader;
    const nextEmissive =
      patch.emissiveIntensity !== undefined
        ? clampEmissiveIntensity(patch.emissiveIntensity, obj.emissiveIntensity ?? 0.45)
        : obj.emissiveIntensity;
    const nextUniformScale =
      patch.uniformScale !== undefined
        ? clampUniformScale(patch.uniformScale, obj.uniformScale ?? 1)
        : obj.uniformScale ?? 1;
    const nextWireframe = patch.wireframe ?? obj.wireframe;
    return {
      ...obj,
      ...patch,
      name: nextName,
      uniformScale: nextUniformScale,
      color: nextColor,
      finish: nextFinish,
      materialPreset: nextMaterialPreset,
      holoShader: nextHoloShader,
      emissiveIntensity: nextEmissive,
      wireframe: nextWireframe,
      lineRadius:
        patch.lineRadius !== undefined
          ? clamp(patch.lineRadius, 0.015, 0.25)
          : obj.lineRadius,
      children: obj.children
        ? obj.children.map((ch) => ({
            ...ch,
            color: patch.color ? nextColor : ch.color,
            finish: patch.finish ? nextFinish : ch.finish,
            materialPreset:
              patch.materialPreset !== undefined ? nextMaterialPreset : ch.materialPreset,
            holoShader:
              patch.holoShader !== undefined ? nextHoloShader : ch.holoShader,
            emissiveIntensity:
              patch.emissiveIntensity !== undefined ? nextEmissive : ch.emissiveIntensity,
            wireframe: patch.wireframe !== undefined ? nextWireframe : ch.wireframe,
          }))
        : undefined,
    };
  });
}

export function deleteDrawnObjectsByIds(
  objects: readonly DrawnObject3D[],
  ids: readonly string[]
): DrawnObject3D[] {
  const idSet = new Set(ids);
  return objects.filter((o) => !idSet.has(o.id));
}

function extractObjectChildren(obj: DrawnObject3D): DrawnPrimitiveChild[] {
  const u = clampUniformScale(obj.uniformScale, 1);
  if (obj.shape === 'merged' && obj.children && obj.children.length > 0) {
    return obj.children.map((child) => ({
      ...child,
      position: [
        round3(obj.position[0] + child.position[0] * obj.scale[0] * u),
        round3(obj.position[1] + child.position[1] * obj.scale[1] * u),
        round3(obj.position[2] + child.position[2] * obj.scale[2] * u),
      ],
      rotation: [
        round3(obj.rotation[0] + child.rotation[0]),
        round3(obj.rotation[1] + child.rotation[1]),
        round3(obj.rotation[2] + child.rotation[2]),
      ],
      scale: [
        round3(child.scale[0] * obj.scale[0] * u),
        round3(child.scale[1] * obj.scale[1] * u),
        round3(child.scale[2] * obj.scale[2] * u),
      ],
      emissiveIntensity: child.emissiveIntensity ?? obj.emissiveIntensity,
      linePoints: child.linePoints?.map((p) => [...p] as Vec3Tuple),
    }));
  }

  return [
    {
      id: `${obj.id}-sub`,
      shape: obj.shape === 'merged' ? 'box' : obj.shape,
      position: [...obj.position] as Vec3Tuple,
      rotation: [...obj.rotation] as Vec3Tuple,
      scale: [
        round3(obj.scale[0] * u),
        round3(obj.scale[1] * u),
        round3(obj.scale[2] * u),
      ],
      color: obj.color,
      finish: obj.finish,
      materialPreset: obj.materialPreset,
      holoShader: obj.holoShader,
      emissiveIntensity: obj.emissiveIntensity,
      wireframe: obj.wireframe,
      linePoints: obj.linePoints?.map((p) => [...p] as Vec3Tuple),
      lineRadius: obj.lineRadius,
    },
  ];
}

/**
 * Estimates accurate half-extents [hx, hy, hz] for a drawn object so snap/merge aligns
 * contact surfaces cleanly without sinking or leaving air gaps.
 */
export function estimateDrawnObjectHalfExtents(obj: DrawnObject3D): Vec3Tuple {
  const u = clampUniformScale(obj.uniformScale, 1);
  if (obj.shape === 'merged' && obj.children && obj.children.length > 0) {
    let maxX = 0.25;
    let maxY = 0.25;
    let maxZ = 0.25;
    for (const ch of obj.children) {
      maxX = Math.max(maxX, Math.abs(ch.position[0]) + Math.abs(ch.scale[0]) * 0.5);
      maxY = Math.max(maxY, Math.abs(ch.position[1]) + Math.abs(ch.scale[1]) * 0.5);
      maxZ = Math.max(maxZ, Math.abs(ch.position[2]) + Math.abs(ch.scale[2]) * 0.5);
    }
    return [
      round3(maxX * obj.scale[0] * u),
      round3(maxY * obj.scale[1] * u),
      round3(maxZ * obj.scale[2] * u),
    ];
  }
  const factor: Vec3Tuple =
    obj.shape === 'sphere'
      ? [0.54, 0.54, 0.54]
      : obj.shape === 'torus' || obj.shape === 'circleLine'
        ? [0.56, 0.56, 0.2]
        : obj.shape === 'pipe3d' || obj.shape === 'cylinder'
          ? [0.46, 0.5, 0.46]
          : [0.5, 0.5, 0.5];
  return [
    round3(Math.max(0.05, obj.scale[0] * factor[0] * u)),
    round3(Math.max(0.05, obj.scale[1] * factor[1] * u)),
    round3(Math.max(0.05, obj.scale[2] * factor[2] * u)),
  ];
}

/**
 * Snaps Object B flush onto Object A's contact face (top, side, or nearest approach axis).
 */
export function snapMatchTwoObjects(
  objects: readonly DrawnObject3D[],
  primaryId: string,
  secondaryId: string,
  options?: { matchColor?: boolean; stackOnTop?: boolean; snapAxis?: 'y' | 'x' | 'z' | 'nearest' }
): { nextObjects: DrawnObject3D[]; matchedIds: [string, string] } | null {
  const primary = objects.find((o) => o.id === primaryId);
  const secondary = objects.find((o) => o.id === secondaryId);
  if (!primary || !secondary || primary.id === secondary.id) return null;

  const hA = estimateDrawnObjectHalfExtents(primary);
  const hB = estimateDrawnObjectHalfExtents(secondary);

  let axis: 'x' | 'y' | 'z' = options?.stackOnTop === false ? 'x' : 'y';
  let sign = 1;

  if (options?.snapAxis === 'nearest') {
    const dx = secondary.position[0] - primary.position[0];
    const dy = secondary.position[1] - primary.position[1];
    const dz = secondary.position[2] - primary.position[2];
    const ax = Math.abs(dx);
    const ay = Math.abs(dy);
    const az = Math.abs(dz);
    if (ax >= ay && ax >= az) {
      axis = 'x';
      sign = dx >= 0 ? 1 : -1;
    } else if (ay >= ax && ay >= az) {
      axis = 'y';
      sign = dy >= 0 ? 1 : -1;
    } else {
      axis = 'z';
      sign = dz >= 0 ? 1 : -1;
    }
  } else if (options?.snapAxis) {
    axis = options.snapAxis;
  }

  const targetPos: Vec3Tuple =
    axis === 'y'
      ? [
          primary.position[0],
          round3(primary.position[1] + sign * (hA[1] + hB[1])),
          primary.position[2],
        ]
      : axis === 'x'
        ? [
            round3(primary.position[0] + sign * (hA[0] + hB[0])),
            primary.position[1],
            primary.position[2],
          ]
        : [
            primary.position[0],
            primary.position[1],
            round3(primary.position[2] + sign * (hA[2] + hB[2])),
          ];

  const nextObjects = objects.map((obj) => {
    if (obj.id !== secondary.id) return obj;
    return {
      ...obj,
      position: targetPos,
      rotation: [...primary.rotation] as Vec3Tuple,
      color: options?.matchColor ? primary.color : obj.color,
      finish: options?.matchColor ? primary.finish : obj.finish,
      materialPreset: options?.matchColor ? primary.materialPreset : obj.materialPreset,
      holoShader: options?.matchColor ? primary.holoShader : obj.holoShader,
      emissiveIntensity: options?.matchColor
        ? primary.emissiveIntensity
        : obj.emissiveIntensity,
    };
  });

  return { nextObjects, matchedIds: [primary.id, secondary.id] };
}

/**
 * Snaps two selected drawn objects cleanly together and merges them into a single
 * unified composite 3D object so they can be transformed, colored, or saved as one.
 */
export function mergeTwoDrawnObjects(
  objects: readonly DrawnObject3D[],
  primaryId: string,
  secondaryId: string,
  options?: { autoSnapFirst?: boolean; snapAxis?: 'y' | 'x' | 'z' | 'nearest' }
): { nextObjects: DrawnObject3D[]; mergedObject: DrawnObject3D } | null {
  let working = [...objects];
  if (options?.autoSnapFirst !== false) {
    const snapped = snapMatchTwoObjects(working, primaryId, secondaryId, {
      stackOnTop: true,
      matchColor: false,
      snapAxis: options?.snapAxis ?? 'y',
    });
    if (snapped) {
      working = snapped.nextObjects;
    }
  }

  const primary = working.find((o) => o.id === primaryId);
  const secondary = working.find((o) => o.id === secondaryId);
  if (!primary || !secondary || primary.id === secondary.id) return null;

  const combinedChildren = [
    ...extractObjectChildren(primary),
    ...extractObjectChildren(secondary),
  ];

  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (const ch of combinedChildren) {
    cx += ch.position[0];
    cy += ch.position[1];
    cz += ch.position[2];
  }
  cx /= combinedChildren.length;
  cy /= combinedChildren.length;
  cz /= combinedChildren.length;

  const localizedChildren: DrawnPrimitiveChild[] = combinedChildren.map((ch, idx) => ({
    ...ch,
    id: `merged-child-${idx}-${ch.id}`,
    position: [
      round3(ch.position[0] - cx),
      round3(ch.position[1] - cy),
      round3(ch.position[2] - cz),
    ],
  }));

  const r3 = (v: number) => Math.round(v * 1000) / 1000;
  const toRelativeOrig = (o: DrawnObject3D): DrawnObject3D => ({
    ...o,
    position: [
      r3(o.position[0] - cx),
      r3(o.position[1] - cy),
      r3(o.position[2] - cz),
    ],
  });

  const mergedObject: DrawnObject3D = {
    id: `draw-merged-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: `${primary.name} + ${secondary.name}`,
    shape: 'merged',
    position: [round3(cx), round3(cy), round3(cz)],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    color: primary.color,
    finish: primary.finish,
    materialPreset: primary.materialPreset,
    holoShader: primary.holoShader,
    emissiveIntensity: primary.emissiveIntensity,
    wireframe: Boolean(primary.wireframe && secondary.wireframe),
    children: localizedChildren,
    mergedChildren: [toRelativeOrig(primary), toRelativeOrig(secondary)],
    createdAt: Date.now(),
  };

  const remaining = working.filter((o) => o.id !== primary.id && o.id !== secondary.id);
  return {
    nextObjects: [...remaining, mergedObject],
    mergedObject,
  };
}

/**
 * Evaluates two-hand grab & bring-together magnetic auto-merge progress.
 * Returns merge trigger when both hands hold parts and bring them within merge distance.
 */
export interface TwoHandJoinEvaluation {
  bothPinching: boolean;
  distance: number;
  joinProgress: number;
  shouldMerge: boolean;
}

export function evaluateTwoHandJoinGesture(
  hands: readonly TrackedHand[],
  mergeThreshold = 0.135,
  attractThreshold = 0.34
): TwoHandJoinEvaluation {
  if (hands.length < 2) {
    return { bothPinching: false, distance: 1, joinProgress: 0, shouldMerge: false };
  }
  const h1 = hands[0];
  const h2 = hands[1];
  const distance = Math.hypot(
    h1.indexTip.x - h2.indexTip.x,
    h1.indexTip.y - h2.indexTip.y
  );
  const bothPinching = h1.isPinching && h2.isPinching;
  if (!bothPinching) {
    return { bothPinching: false, distance: round3(distance), joinProgress: 0, shouldMerge: false };
  }
  const joinProgress = clamp(
    (attractThreshold - distance) / Math.max(0.05, attractThreshold - mergeThreshold),
    0,
    1
  );
  return {
    bothPinching: true,
    distance: round3(distance),
    joinProgress: round3(joinProgress),
    shouldMerge: distance <= mergeThreshold,
  };
}

export interface ProximityPairCandidate {
  idA: string;
  idB: string;
  nameA: string;
  nameB: string;
  pairKey: string;
  surfaceGap: number;
}

export interface ProximityMergeTimerState {
  phase: 'idle' | 'loading' | 'ready_to_merge';
  pairKey: string | null;
  idA: string | null;
  idB: string | null;
  nameA: string;
  nameB: string;
  startedAt: number | null;
  progress: number;
  remainingSeconds: number;
  dismissedPairKey: string | null;
}

export const INITIAL_PROXIMITY_MERGE_STATE: ProximityMergeTimerState = {
  phase: 'idle',
  pairKey: null,
  idA: null,
  idB: null,
  nameA: '',
  nameB: '',
  startedAt: null,
  progress: 0,
  remainingSeconds: 3,
  dismissedPairKey: null,
};

/**
 * Finds the closest pair of drawn 3D objects whose outer surfaces are within
 * `surfaceGapThreshold` meters (3D AABB surface distance) of each other.
 */
export function findClosestDrawnPairInProximity(
  objects: readonly DrawnObject3D[],
  surfaceGapThreshold = 0.24
): ProximityPairCandidate | null {
  if (objects.length < 2) return null;
  let best: ProximityPairCandidate | null = null;

  const isPcbCircuitPart = (obj: DrawnObject3D) =>
    Boolean(obj.circuitPin) ||
    obj.id.startsWith('pcb-') ||
    obj.id.startsWith('ece-') ||
    obj.id.startsWith('autofix-') ||
    obj.id.startsWith('upgrade-');

  for (let i = 0; i < objects.length; i++) {
    const a = objects[i];
    if (isPcbCircuitPart(a)) continue;
    const hA = estimateDrawnObjectHalfExtents(a);
    for (let j = i + 1; j < objects.length; j++) {
      const b = objects[j];
      if (isPcbCircuitPart(b)) continue;
      const hB = estimateDrawnObjectHalfExtents(b);
      const gapX = Math.max(0, Math.abs(a.position[0] - b.position[0]) - (hA[0] + hB[0]));
      const gapY = Math.max(0, Math.abs(a.position[1] - b.position[1]) - (hA[1] + hB[1]));
      const gapZ = Math.max(0, Math.abs(a.position[2] - b.position[2]) - (hA[2] + hB[2]));
      const surfaceGap = round3(Math.hypot(gapX, gapY, gapZ));
      if (surfaceGap <= surfaceGapThreshold) {
        if (!best || surfaceGap < best.surfaceGap) {
          const sorted = [a.id, b.id].sort();
          best = {
            idA: a.id,
            idB: b.id,
            nameA: a.name,
            nameB: b.name,
            pairKey: `${sorted[0]}::${sorted[1]}`,
            surfaceGap,
          };
        }
      }
    }
  }
  return best;
}

/**
 * Advances the 3-second proximity-hold merge countdown state machine.
 * Holding two drawn objects close for 3000ms transitions to 'ready_to_merge'.
 * Moving them apart cancels the timer and clears any dismissed pair lock.
 */
export function advanceProximityMergeTimer(
  prev: ProximityMergeTimerState,
  candidate: ProximityPairCandidate | null,
  nowMs: number,
  durationMs = 3000
): ProximityMergeTimerState {
  if (!candidate) {
    return {
      ...INITIAL_PROXIMITY_MERGE_STATE,
      remainingSeconds: round3(durationMs / 1000),
      dismissedPairKey: null,
    };
  }

  if (prev.dismissedPairKey === candidate.pairKey) {
    return {
      ...INITIAL_PROXIMITY_MERGE_STATE,
      remainingSeconds: round3(durationMs / 1000),
      dismissedPairKey: prev.dismissedPairKey,
    };
  }

  const startedAt =
    prev.pairKey === candidate.pairKey && prev.startedAt !== null
      ? prev.startedAt
      : nowMs;
  const elapsed = Math.max(0, nowMs - startedAt);
  const progress = round3(clamp(elapsed / Math.max(100, durationMs), 0, 1));
  const remainingSeconds = round3(Math.max(0, (durationMs - elapsed) / 1000));

  return {
    phase: elapsed >= durationMs ? 'ready_to_merge' : 'loading',
    pairKey: candidate.pairKey,
    idA: candidate.idA,
    idB: candidate.idB,
    nameA: candidate.nameA,
    nameB: candidate.nameB,
    startedAt,
    progress,
    remainingSeconds,
    dismissedPairKey: null,
  };
}

/**
 * Normalizes a server-analyzed Google Search grounded 3D shape blueprint into a clean
 * multi-part DrawnObject3D ready for immediate placement and editing on the canvas.
 */
export function buildDrawnObjectFromAiAnalysis(params: {
  name: string;
  parts: ReadonlyArray<{
    shape?: string;
    position?: unknown;
    rotation?: unknown;
    scale?: unknown;
    color?: string;
    finish?: string;
    materialPreset?: string;
    emissiveIntensity?: number;
  }>;
  existing: readonly DrawnObject3D[];
  sources?: GroundingSource[];
  defaultMaterialPreset?: HandDrawMaterialPresetId;
  defaultEmissiveIntensity?: number;
}): DrawnObject3D {
  const safeVec3 = (raw: unknown, fallback: Vec3Tuple, min: number, max: number): Vec3Tuple => {
    if (!Array.isArray(raw) || raw.length < 3) return fallback;
    return [
      round3(clamp(Number(raw[0]), min, max)),
      round3(clamp(Number(raw[1]), min, max)),
      round3(clamp(Number(raw[2]), min, max)),
    ];
  };

  const validFinishes: HandDrawFinishType[] = ['glossy', 'matte', 'metallic', 'neon'];
  const validPresets: HandDrawMaterialPresetId[] = [
    'none',
    'carbon_fiber',
    'brushed_titanium',
    'glowing_neon',
    'holo_grid',
    'stark_gold',
    'holo_crystal',
  ];

  const children: DrawnPrimitiveChild[] = params.parts.slice(0, 18).map((p, idx) => {
    const shape: HandDrawPrimitiveType =
      typeof p.shape === 'string' && VALID_HAND_DRAW_SHAPES.has(p.shape as HandDrawPrimitiveType)
        ? (p.shape as HandDrawPrimitiveType)
        : 'box';
    const finish: HandDrawFinishType =
      typeof p.finish === 'string' && validFinishes.includes(p.finish as HandDrawFinishType)
        ? (p.finish as HandDrawFinishType)
        : 'metallic';
    const materialPreset: HandDrawMaterialPresetId =
      typeof p.materialPreset === 'string' &&
      validPresets.includes(p.materialPreset as HandDrawMaterialPresetId)
        ? (p.materialPreset as HandDrawMaterialPresetId)
        : params.defaultMaterialPreset ?? 'none';

    return {
      id: `ai-shape-part-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      shape,
      position: safeVec3(p.position, [0, 0, 0], -3.2, 3.2),
      rotation: safeVec3(p.rotation, [0, 0, 0], -Math.PI * 2, Math.PI * 2),
      scale: safeVec3(p.scale, getShapeDefaultScale(shape), 0.08, 3.5),
      color: normalizeHexColor(p.color, '#38bdf8'),
      finish,
      materialPreset,
      emissiveIntensity: clampEmissiveIntensity(
        p.emissiveIntensity,
        params.defaultEmissiveIntensity ?? 0.45
      ),
      wireframe: false,
    };
  });

  if (children.length === 0) {
    return createDrawnShapeObject({
      shape: 'box',
      existing: params.existing,
      name: params.name,
      materialPreset: params.defaultMaterialPreset,
      emissiveIntensity: params.defaultEmissiveIntensity,
    });
  }

  const spawnPos = computeNextSpawnPosition(params.existing);
  const primaryChild = children[0];
  return {
    id: `draw-ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: params.name.trim() || 'AI Grounded Shape',
    shape: 'merged',
    position: spawnPos,
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    color: primaryChild.color,
    finish: primaryChild.finish,
    materialPreset: primaryChild.materialPreset,
    emissiveIntensity: primaryChild.emissiveIntensity,
    wireframe: false,
    children,
    sources: params.sources,
    createdAt: Date.now(),
  };
}

export function simplify3DStrokePoints(
  rawPoints: readonly Vec3Tuple[],
  minSpacing = 0.055,
  maxPoints = 96
): Vec3Tuple[] {
  if (rawPoints.length <= 2) return rawPoints.map((p) => [round3(p[0]), round3(p[1]), round3(p[2])]);
  const out: Vec3Tuple[] = [[round3(rawPoints[0][0]), round3(rawPoints[0][1]), round3(rawPoints[0][2])]];
  for (let i = 1; i < rawPoints.length; i++) {
    const prev = out[out.length - 1];
    const cur = rawPoints[i];
    const dist = Math.hypot(cur[0] - prev[0], cur[1] - prev[1], cur[2] - prev[2]);
    if (dist >= minSpacing || i === rawPoints.length - 1) {
      out.push([round3(cur[0]), round3(cur[1]), round3(cur[2])]);
    }
  }
  if (out.length <= maxPoints) return out;
  const stride = (out.length - 1) / (maxPoints - 1);
  const resampled: Vec3Tuple[] = [];
  for (let i = 0; i < maxPoints; i++) {
    resampled.push(out[Math.min(out.length - 1, Math.round(i * stride))]);
  }
  return resampled;
}

export function createLocalSavedModelEntry(params: {
  name: string;
  drawnObjects: readonly DrawnObject3D[];
  blueprintModel?: BlueprintModel;
  partOverrides?: Record<string, PartOverride>;
  includeLabModel?: boolean;
}): LocalSavedModelEntry {
  const hasDraw = params.drawnObjects.length > 0;
  const hasLab = Boolean(params.includeLabModel && params.blueprintModel);
  const kind: LocalSavedModelEntry['kind'] =
    hasDraw && hasLab ? 'combined' : hasLab ? 'lab_model' : 'hand_draw';

  const clonedDrawn = params.drawnObjects.map((o) => ({
    ...o,
    position: [...o.position] as Vec3Tuple,
    rotation: [...o.rotation] as Vec3Tuple,
    scale: [...o.scale] as Vec3Tuple,
    linePoints: o.linePoints?.map((p) => [...p] as Vec3Tuple),
    children: o.children?.map((ch) => ({
      ...ch,
      position: [...ch.position] as Vec3Tuple,
      rotation: [...ch.rotation] as Vec3Tuple,
      scale: [...ch.scale] as Vec3Tuple,
      linePoints: ch.linePoints?.map((p) => [...p] as Vec3Tuple),
    })),
  }));

  const clonedBlueprint =
    hasLab && params.blueprintModel
      ? (JSON.parse(JSON.stringify(params.blueprintModel)) as BlueprintModel)
      : undefined;
  const clonedOverrides =
    hasLab && params.partOverrides
      ? (JSON.parse(JSON.stringify(params.partOverrides)) as Record<string, PartOverride>)
      : undefined;

  return {
    id: `local-save-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: params.name.trim() || (hasLab && params.blueprintModel ? params.blueprintModel.name : 'My 3D Sketch'),
    kind,
    savedAt: Date.now(),
    objectCount:
      clonedDrawn.length + (clonedBlueprint ? clonedBlueprint.parts.length : 0),
    drawnObjects: clonedDrawn,
    blueprintModel: clonedBlueprint,
    partOverrides: clonedOverrides,
  };
}

export function parseStoredDrawnObjects(raw: string | null): DrawnObject3D[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is DrawnObject3D =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as DrawnObject3D).id === 'string' &&
        typeof (item as DrawnObject3D).shape === 'string' &&
        Array.isArray((item as DrawnObject3D).position)
    );
  } catch {
    return [];
  }
}

export function parseStoredLocalSavedModels(raw: string | null): LocalSavedModelEntry[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is LocalSavedModelEntry =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as LocalSavedModelEntry).id === 'string' &&
        typeof (item as LocalSavedModelEntry).name === 'string' &&
        Array.isArray((item as LocalSavedModelEntry).drawnObjects)
    );
  } catch {
    return [];
  }
}

/**
 * Deterministic Tamil & English voice command parser for Hand Draw 3D Studio,
 * Live Camera AR Background, Undo/Redo, Solid/Wireframe, Emissive Glow, and Search-Grounded Shapes.
 */
export function parseLocalHandDrawVoiceCommand(
  instruction: string
): { command: VoiceToolCommand; confirmation: string } | null {
  const q = instruction.trim().toLowerCase();
  if (!q) return null;

  const colorRules: Array<[RegExp, string]> = [
    [/சிவப்பு|ரெட்|\bred\b|crimson/, '#ef4444'],
    [/கோல்டு|தங்கம்|\bgold\b|yellow|மஞ்சள்/, '#f59e0b'],
    [/பச்சை|கிரீன்|\bgreen\b|emerald/, '#10b981'],
    [/நீலம்|ப்ளூ|\bblue\b|cyan|சயான்|ஆக்வா/, '#38bdf8'],
    [/பர்பிள்|ஊதா|purple|violet/, '#a855f7'],
    [/வெள்ளை|வொயிட்|\bwhite\b/, '#f8fafc'],
    [/கருப்பு|பிளாக்|\bblack\b|obsidian/, '#334155'],
    [/சில்வர்|வெள்ளி|silver|titanium/, '#cbd5e1'],
    [/பிங்க்|coral|pink/, '#fb7185'],
  ];
  const matchedColor = colorRules.find(([rx]) => rx.test(q))?.[1];

  // 0a. Live Background Camera AR mode (Tamil & English)
  if (
    /(லைவ்\s*பேக்ரவுண்ட்|live\s*background|background\s*camera|பேக்ரவுண்ட்\s*கேமரா|camera\s*background|ar\s*passthrough|live\s*cam\s*bg)/.test(
      q
    )
  ) {
    const turnOff = /ஆஃப்|ஆப்|off|close|stop|மூடு|disable/.test(q);
    return {
      command: {
        name: 'handDrawAction',
        args: { action: 'toggle_live_camera_bg', enabled: !turnOff },
      },
      confirmation: turnOff
        ? 'Disabled Live Background Camera and restored Lab Workbench.'
        : 'Activated Live Background Camera — floating 3D objects over live view.',
    };
  }

  // 0b. Common Undo / Redo voice command
  if (/^\s*(redo|ரீடூ|முன்னாடி\s*போ)\s*$/i.test(q) || /\bredo\b|ரீடூ/.test(q)) {
    return {
      command: { name: 'handDrawAction', args: { action: 'redo' } },
      confirmation: 'Redid last action.',
    };
  }
  if (/^\s*(undo|அண்டு|பின்னாடி\s*போ)\s*$/i.test(q) || /\bundo\b|அண்டு/.test(q)) {
    return {
      command: { name: 'handDrawAction', args: { action: 'undo' } },
      confirmation: 'Undid last action.',
    };
  }

  // 0c. Solid / Wireframe mode for selected drawn shape
  if (/(wireframe|வயர்ஃபிரேம்|வயர்பிரேம்|solid\s*mode|சாலிட்\s*மோடு)/.test(q)) {
    const toSolid = /solid|சாலிட்|off|ஆஃப்/.test(q);
    return {
      command: {
        name: 'handDrawAction',
        args: { action: 'set_wireframe', wireframe: !toSolid },
      },
      confirmation: toSolid
        ? 'Switched selected shape to Solid rendering mode.'
        : 'Switched selected shape to Wireframe rendering mode.',
    };
  }

  // 0d-2. Global Axis Snap toggle (X/Y/Z grid alignment while dragging)
  if (/(axis\s*snap|grid\s*snap|ஆக்சிஸ்\s*ஸ்னாப்|ஆக்சிஸ்\s*லாக்)/.test(q)) {
    const turnOff = /off|disable|ஆஃப்|ஆப்|நிறுத்து/.test(q);
    return {
      command: {
        name: 'handDrawAction',
        args: { action: 'toggle_axis_snap', enabled: !turnOff },
      },
      confirmation: turnOff
        ? 'Disabled Axis Snap — freeform 3D drawing active.'
        : 'Enabled Axis Snap — lines and shapes align to nearest X, Y, or Z axis.',
    };
  }

  // 0d. Emissive Intensity glow brighter / dimmer
  if (/(emissive|glow\s*bright|glow\s*dim|brighter\s*glow|dimmer\s*glow|குளோ|கிளோ)/.test(q)) {
    const dimmer = /dim|low|less|reduce|off|குறை|கம்மி/.test(q);
    return {
      command: {
        name: 'handDrawAction',
        args: { action: 'set_emissive_intensity', emissiveIntensity: dimmer ? 0.2 : 2.2 },
      },
      confirmation: dimmer
        ? 'Dimmed holographic emissive glow intensity.'
        : 'Boosted holographic emissive glow intensity.',
    };
  }

  // 0e. Google Search-grounded AI Shape analysis
  if (/(google\s*search|கூகுள்\s*சர்ச்|அனலைஸ்\s*பண்ணி|analyze\s+shape|search\s+shape)/.test(q)) {
    return {
      command: {
        name: 'handDrawAction',
        args: { action: 'ai_analyze_shape', prompt: instruction.trim() },
      },
      confirmation: 'Analyzing requested 3D shape with Google Search grounding.',
    };
  }

  // 0f. Material Preset voice command
  const presetRules: Array<[RegExp, Exclude<HandDrawMaterialPresetId, 'none'>]> = [
    [/carbon\s*fiber|carbon\s*weave|கார்பன்\s*ஃபைபர்|கார்பன்/, 'carbon_fiber'],
    [/brushed\s*titanium|titanium\s*preset|டைட்டானியம்/, 'brushed_titanium'],
    [/glowing\s*neon|neon\s*texture|neon\s*preset|நியான்/, 'glowing_neon'],
    [/holo\s*matrix|holo\s*grid|holographic\s*grid|ஹாலோ\s*மேட்ரிக்ஸ்/, 'holo_grid'],
    [/stark\s*gold|gold\s*alloy|ஸ்டார்க்\s*கோல்டு/, 'stark_gold'],
    [/holo\s*crystal|crystal\s*glass|prism\s*glass|கிரிஸ்டல்/, 'holo_crystal'],
  ];
  if (/(preset|texture|material|ஷேப்|சேப்|shape|பாக்ஸ்|ஸ்கொயர்|லைன்|பைப்|pipe|apply|போடு|மாத்து)/.test(q)) {
    for (const [rx, presetId] of presetRules) {
      if (rx.test(q)) {
        const spec = getHandDrawMaterialPreset(presetId);
        return {
          command: {
            name: 'handDrawAction',
            args: { action: 'apply_material_preset', materialPreset: presetId },
          },
          confirmation: `Applied ${spec?.label ?? presetId} holographic material preset.`,
        };
      }
    }
  }

  // 1. Save locally
  if (
    /(லோக்கல்ல|லோகல்ல|local|locally).*(சேவ்|save)|(சேவ்|save).*(லோக்கல்|local|மாடல்|model|ஆப்ஜெக்ட்|ஸ்கெட்ச்|sketch)|சேவிங்/.test(
      q
    )
  ) {
    return {
      command: {
        name: 'handDrawAction',
        args: { action: 'save_local', includeLabModel: /எல்லா|all|மாடல்|model/.test(q) },
      },
      confirmation: 'Saved your 3D model locally in the browser vault.',
    };
  }

  // 2a. Voice-activated Snap Match ("snap this", "snap", "snap these", "snap match", "align shapes", Tamil "ஸ்னாப்")
  if (
    !/(merge|மெர்ஜ்|combine|ஒண்ணா\s*சேர்|ஒன்றாக\s*சேர்)/.test(q) &&
    /(^\s*snap\s*(this|these|them|it|now|match|together|objects?|shapes?|parts?)?\s*$|\bsnap\s+(this|these|them|match|together|objects?|shapes?|parts?)\b|\balign\s+(this|these|two|objects?|shapes?|parts?)\b|ஸ்னாப்(\s*பண்ணு)?|இதை\s*ஸ்னாப்)/.test(
      q
    )
  ) {
    return {
      command: {
        name: 'handDrawAction',
        args: { action: 'snap_match' },
      },
      confirmation: 'Snapped and aligned the two 3D objects together.',
    };
  }

  // 2b. Match & merge two created objects
  if (
    /(மேட்ச்|match|merge|மெர்ஜ்|ஒண்ணா சேர்|ஒன்றாக சேர்|combine|join).*(ஆப்ஜெக்ட்|object|ரெண்டு|two|shape|ஷேப்|சேப்|பார்ட்|part)|(ரெண்டு|two|இரண்டு).*(மேட்ச்|match|merge|மெர்ஜ்|சேர்)/.test(
      q
    )
  ) {
    return {
      command: {
        name: 'handDrawAction',
        args: { action: 'merge_objects' },
      },
      confirmation: 'Matched and merged the two 3D objects together.',
    };
  }

  // 3. Delete drawn shape/object
  if (
    /(டெலிட்|delete|remove|அழி|நீக்கு).*(ஷேப்|சேப்|shape|பாக்ஸ்|box|ஸ்கொயர்|square|லைன்|line|பைப்|pipe|ஆப்ஜெக்ட்|drawn|sketch)|(ஷேப்|சேப்|லைன்|பாக்ஸ்|பைப்).*(டெலிட்|delete|அழி)/.test(
      q
    )
  ) {
    return {
      command: {
        name: 'handDrawAction',
        args: { action: /எல்லா|all/.test(q) ? 'clear_all' : 'delete_selected' },
      },
      confirmation: /எல்லா|all/.test(q)
        ? 'Cleared all drawn 3D objects.'
        : 'Deleted the selected 3D drawn object.',
    };
  }

  // 4. Open / Close Hand Draw Studio or Hand Tracking
  if (
    /(ஹேண்ட்|hand).*(ட்ரா|டிரா|draw|டிராயிங்|ட்ராயிங்|டிராக்|track|ஸ்டுடியோ|studio)|3d.*(ட்ராயிங்|டிராயிங்|drawing)/.test(
      q
    ) &&
    !/(பாக்ஸ்|box|ஸ்கொயர்|square|ஸ்பியர்|sphere|சிலிண்டர்|cylinder|கோன்|cone|பிரமிட்|pyramid|டோரஸ்|torus|லைன்|line|பைப்|pipe|சர்க்கிள்|circle|ரெக்டாங்கிள்|rect|ட்ரையாங்கிள்|triangle)/.test(
      q
    )
  ) {
    const close = /மூடு|close|off|ஆஃப்|stop/.test(q);
    return {
      command: {
        name: 'handDrawAction',
        args: {
          action: close ? 'close_studio' : 'open_studio',
          enableHandCamera: /கேமரா|camera|track|டிராக்/.test(q),
        },
      },
      confirmation: close
        ? 'Closed Hand Draw 3D Studio.'
        : 'Opened Hand Draw 3D Studio with 3D XYZ axes.',
    };
  }

  // 5. Create 3D Pipes, Lines, Circle/Rectangle/Triangle Family Shapes via voice
  const shapeMatchers: Array<[RegExp, HandDrawPrimitiveType]> = [
    [/elbow\s*pipe|எல்போ\s*பைப்/, 'elbowPipe'],
    [/circle\s*pipe|சர்க்கிள்\s*பைப்/, 'circlePipe'],
    [/circle\s*line|சர்க்கிள்\s*லைன்/, 'circleLine'],
    [/rect(angle)?\s*pipe|square\s*pipe|ரெக்ட்\s*பைப்|ரெக்டாங்கிள்\s*பைப்/, 'rectPipe'],
    [/rect(angle)?\s*beam|i-?beam|ரெக்ட்\s*பீம்/, 'rectBeam'],
    [/rect(angle)?\s*frame|ரெக்ட்\s*பிரேம்/, 'rectFrame'],
    [/tri(angle)?\s*pipe|ட்ரையாங்கிள்\s*பைப்/, 'triPipe'],
    [/tri(angle)?\s*prism|triangle|ட்ரையாங்கிள்/, 'triPrism'],
    [/tetrahedron|டெட்ரா/, 'tetrahedron'],
    [/3d\s*pipe|\bpipe\b|பைப்/, 'pipe3d'],
    [/3d\s*லைன்|3டி\s*லைன்|3d\s*line|லைன்\s*வர|draw\s*line|freehand\s*line|கோடு\s*வர/, 'line3d'],
    [/ஸ்கொயர்|சதுரம்|\bsquare\b/, 'square'],
    [/பாக்ஸ்|க்யூப்|\bbox\b|\bcube\b/, 'box'],
    [/ஸ்பியர்|கோளம்|பால்|\bsphere\b/, 'sphere'],
    [/சிலிண்டர்|உருளை|\bcylinder\b/, 'cylinder'],
    [/கோன்|கூம்பு|\bcone\b/, 'cone'],
    [/பிரமிட்|\bpyramid\b/, 'pyramid'],
    [/டோரஸ்|ரிங்|வளையம்|\btorus\b/, 'torus'],
    [/கேப்சூல்|\bcapsule\b/, 'capsule'],
    [/ஹெக்ஸ்|அறுகோணம்|\bhex/, 'hexPrism'],
  ];

  const wantsCreate =
    /கிரியேட்|உருவாக்கு|வரைய|வரை|போடு|ஆட்|சேர்|create|draw|add|make|spawn|place/.test(q);
  for (const [rx, shape] of shapeMatchers) {
    if (rx.test(q) && (wantsCreate || shape === 'line3d' || shape === 'pipe3d')) {
      return {
        command: {
          name: 'handDrawAction',
          args: {
            action: shape === 'line3d' ? 'add_line3d' : 'add_shape',
            shape,
            ...(matchedColor ? { color: matchedColor } : {}),
          },
        },
        confirmation:
          shape === 'line3d'
            ? 'Activated 3D Line tool and drew a 3D Blender tube stroke.'
            : `Created 3D ${getShapeDisplayName(shape)} on the 3D axes.`,
      };
    }
  }

  // 6. Adjust color / scale / position of selected drawn shape
  if (
    matchedColor &&
    /(கலர்|color|வண்ணம்|நிறம்|ஷேப்|சேப்|shape|பாக்ஸ்|ஸ்கொயர்|லைன்|பைப்|pipe)/.test(q)
  ) {
    return {
      command: {
        name: 'handDrawAction',
        args: { action: 'color_selected', color: matchedColor },
      },
      confirmation: `Updated drawn 3D shape color to ${matchedColor}.`,
    };
  }

  if (
    /(ஷேப்|சேப்|shape|பாக்ஸ்|ஸ்கொயர்|லைன்|பைப்|pipe|drawn).*(பெருசா|சின்னதா|அட்ஜஸ்ட்|scale|bigger|smaller|rotate|சுத்து|நகர்த்து|move)/.test(
      q
    )
  ) {
    const scaleFactor = /பெருசா|bigger|larger|increase/.test(q)
      ? 1.25
      : /சின்னதா|smaller|shrink/.test(q)
        ? 0.8
        : undefined;
    const rotateY = /சுத்து|rotate|turn/.test(q) ? 0.52 : undefined;
    const offsetX = /வலது|right/.test(q) ? 0.5 : /இடது|left/.test(q) ? -0.5 : 0;
    const offsetY = /மேலே|up/.test(q) ? 0.4 : /கீழே|down/.test(q) ? -0.4 : 0;
    return {
      command: {
        name: 'handDrawAction',
        args: {
          action: 'adjust_selected',
          scaleFactor,
          rotateY,
          offsetX,
          offsetY,
        },
      },
      confirmation: 'Adjusted selected 3D drawn shape transform.',
    };
  }

  return null;
}
