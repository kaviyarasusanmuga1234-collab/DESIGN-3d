import type { BlueprintModel, BlueprintPart, PartShapeType, Vec3Tuple } from '../types/hololab';

export interface Live3DAnalysisSummary {
  detectedObject: string;
  category: string;
  materialProfile: string;
  estimatedDimensionsCm: [number, number, number];
  confidence: number;
  partCount: number;
  notes: string;
}

export interface Live3DCreateResult {
  analysis: Live3DAnalysisSummary;
  model: BlueprintModel;
}

const VALID_SHAPES = new Set<string>([
  'box', 'roundedPlate', 'cylinder', 'torus', 'sphere', 'cone', 'capsule', 'ring',
  'bevelHex', 'phoneFrame', 'cameraArray', 'circuitBoard', 'batteryPack', 'copperCoil',
  'turbineFan', 'faceplate', 'helmetCrown', 'gauntletShell', 'pipe', 'carChassis',
  'wheel', 'engineBlock', 'bolt', 'nut', 'screw', 'gear', 'brakeDisc', 'spoiler',
  'headlight', 'tvPanel', 'displayScreen', 'icChip', 'tactileButton', 'usbPort',
  'heatsink', 'speakerModule', 'suspensionStrut', 'windowGlass', 'doorPanel',
  'doorFrame', 'doorHinge', 'doorHandle', 'fanBlade', 'wallPanel', 'roofSlope',
]);

function toVec3(raw: unknown, fallback: Vec3Tuple, minVal: number, maxVal: number): Vec3Tuple {
  if (!Array.isArray(raw) || raw.length < 3) return fallback;
  const nums = [0, 1, 2].map((i) => {
    const v = Number(raw[i]);
    if (!Number.isFinite(v)) return fallback[i];
    return Number(Math.max(minVal, Math.min(maxVal, v)).toFixed(3));
  });
  return [nums[0], nums[1], nums[2]];
}

function sanitizeHex(raw: unknown, fallback: string): string {
  if (typeof raw === 'string' && /^#[0-9a-f]{6}$/i.test(raw.trim())) {
    return raw.trim();
  }
  return fallback;
}

/**
 * Normalizes a server Gemini Vision 3D analysis payload into a guaranteed-valid
 * multi-part BlueprintModel ready to load directly into the Three.js HoloSceneEngine.
 */
export function normalizeLive3DCreatePayload(
  raw: Record<string, unknown>,
  idSeed = Date.now()
): Live3DCreateResult {
  const rawModel = (raw.model && typeof raw.model === 'object' ? raw.model : raw) as Record<
    string,
    unknown
  >;
  const rawAnalysis = (
    raw.analysis && typeof raw.analysis === 'object' ? raw.analysis : {}
  ) as Record<string, unknown>;

  const name =
    typeof rawModel.name === 'string' && rawModel.name.trim()
      ? rawModel.name.trim().slice(0, 56)
      : typeof rawAnalysis.detectedObject === 'string' && rawAnalysis.detectedObject.trim()
        ? rawAnalysis.detectedObject.trim().slice(0, 56)
        : 'Live Captured 3D Object';

  const category =
    typeof rawModel.category === 'string' && rawModel.category.trim()
      ? rawModel.category.trim().slice(0, 32)
      : typeof rawAnalysis.category === 'string' && rawAnalysis.category.trim()
        ? rawAnalysis.category.trim().slice(0, 32)
        : 'Live 3D Scan';

  const summary =
    typeof rawModel.summary === 'string' && rawModel.summary.trim()
      ? rawModel.summary.trim()
      : `Live camera 3D reconstruction of ${name}.`;

  const rawParts = Array.isArray(rawModel.parts) ? rawModel.parts : [];
  const normalizedParts: BlueprintPart[] = [];

  for (let i = 0; i < rawParts.length; i += 1) {
    const p = rawParts[i];
    if (!p || typeof p !== 'object') continue;
    const item = p as Record<string, unknown>;
    const shapeStr = typeof item.shape === 'string' ? item.shape.trim() : 'box';
    const shape = (VALID_SHAPES.has(shapeStr) ? shapeStr : 'box') as PartShapeType;
    const partId =
      typeof item.id === 'string' && item.id.trim()
        ? `${item.id.trim().replace(/[^a-z0-9_-]+/gi, '-')}-${i}`
        : `live-part-${i + 1}`;
    const partName =
      typeof item.name === 'string' && item.name.trim()
        ? item.name.trim().slice(0, 44)
        : `Component ${i + 1}`;

    const partDescription =
      typeof item.description === 'string' && item.description.trim()
        ? item.description.trim()
        : typeof item.specs === 'string' && item.specs.trim()
          ? item.specs.trim()
          : 'Live camera reconstructed 3D component';

    normalizedParts.push({
      id: partId,
      name: partName,
      tamilName:
        typeof item.tamilName === 'string' && item.tamilName.trim()
          ? item.tamilName.trim()
          : partName,
      category:
        typeof item.category === 'string' && item.category.trim()
          ? item.category.trim()
          : 'Structure',
      description: partDescription,
      tamilDescription:
        typeof item.tamilDescription === 'string' && item.tamilDescription.trim()
          ? item.tamilDescription.trim()
          : partDescription,
      specs:
        typeof item.specs === 'string' && item.specs.trim()
          ? item.specs.trim()
          : 'Live camera reconstructed geometry',
      shape,
      position: toVec3(item.position, [0, 0, 0], -2.8, 2.8),
      rotation: toVec3(item.rotation, [0, 0, 0], -Math.PI * 2, Math.PI * 2),
      scale: toVec3(item.scale, [0.8, 0.8, 0.8], 0.05, 3.8),
      explodeOffset: toVec3(item.explodeOffset, [0, 0.6 + i * 0.15, 0.8], -3.2, 3.2),
      color: sanitizeHex(item.color, '#38bdf8'),
      metalness: Math.max(0, Math.min(1, Number(item.metalness ?? 0.45) || 0.45)),
      roughness: Math.max(0.06, Math.min(0.95, Number(item.roughness ?? 0.35) || 0.35)),
      emissive: sanitizeHex(item.emissive, '#000000'),
      emissiveIntensity: Math.max(0, Math.min(1.6, Number(item.emissiveIntensity ?? 0) || 0)),
      opacity: Math.max(0.2, Math.min(1, Number(item.opacity ?? 1) || 1)),
      textureType:
        typeof item.textureType === 'string' &&
        ['none', 'brushedMetal', 'oledScreen', 'tvScreen', 'pcb', 'carbon'].includes(
          item.textureType
        )
          ? (item.textureType as BlueprintPart['textureType'])
          : 'none',
      actionBehavior:
        typeof item.actionBehavior === 'string' &&
        ['none', 'spinY', 'spinZ', 'pulseGlow', 'hingeOpen', 'floatPulse', 'recoil'].includes(
          item.actionBehavior
        )
          ? (item.actionBehavior as BlueprintPart['actionBehavior'])
          : 'none',
    });
  }

  if (normalizedParts.length === 0) {
    normalizedParts.push(
      {
        id: 'live-core-body-0',
        name: `${name} Main Body`,
        tamilName: `${name} முதன்மை உடல்`,
        category: 'Chassis',
        description: 'Live camera primary 3D enclosure',
        tamilDescription: 'கேமரா மூலம் உருவாக்கப்பட்ட முதன்மை 3D அமைப்பு',
        specs: 'Live camera primary 3D enclosure',
        shape: 'roundedPlate',
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        scale: [1.3, 1.5, 0.45],
        explodeOffset: [0, 0, -0.9],
        color: '#38bdf8',
        metalness: 0.6,
        roughness: 0.32,
        emissive: '#000000',
        emissiveIntensity: 0,
        opacity: 1,
        textureType: 'brushedMetal',
        actionBehavior: 'none',
      },
      {
        id: 'live-front-detail-1',
        name: `${name} Front Assembly`,
        tamilName: `${name} முன்பக்க அமைப்பு`,
        category: 'Interface',
        description: 'Captured frontal surface relief',
        tamilDescription: 'முன்பக்க 3D வடிவமைப்பு',
        specs: 'Captured frontal surface relief',
        shape: 'box',
        position: [0, 0.08, 0.28],
        rotation: [0, 0, 0],
        scale: [1.05, 1.15, 0.16],
        explodeOffset: [0, 0.25, 1.25],
        color: '#0f172a',
        metalness: 0.35,
        roughness: 0.2,
        emissive: '#0ea5e9',
        emissiveIntensity: 0.22,
        opacity: 0.96,
        textureType: 'none',
        actionBehavior: 'pulseGlow',
      }
    );
  }

  const wearAnchorRaw = typeof rawModel.wearAnchor === 'string' ? rawModel.wearAnchor : 'workbench';
  const wearAnchor = (
    ['hand', 'chest', 'forearm', 'head', 'workbench'].includes(wearAnchorRaw)
      ? wearAnchorRaw
      : 'workbench'
  ) as BlueprintModel['wearAnchor'];

  const model: BlueprintModel = {
    id: `live-3d-${idSeed}`,
    name,
    tamilName:
      typeof rawModel.tamilName === 'string' && rawModel.tamilName.trim()
        ? rawModel.tamilName.trim()
        : name,
    category,
    summary,
    tamilSummary:
      typeof rawModel.tamilSummary === 'string' && rawModel.tamilSummary.trim()
        ? rawModel.tamilSummary.trim()
        : summary,
    wearAnchor,
    defaultScale: Math.max(0.65, Math.min(1.4, Number(rawModel.defaultScale ?? 1) || 1)),
    parts: normalizedParts,
  };

  const dims = toVec3(rawAnalysis.estimatedDimensionsCm, [18, 12, 8], 1, 500);
  const analysis: Live3DAnalysisSummary = {
    detectedObject: name,
    category,
    materialProfile:
      typeof rawAnalysis.materialProfile === 'string' && rawAnalysis.materialProfile.trim()
        ? rawAnalysis.materialProfile.trim()
        : 'Composite Metal & Polymer',
    estimatedDimensionsCm: dims,
    confidence: Math.max(0.5, Math.min(0.99, Number(rawAnalysis.confidence ?? 0.94) || 0.94)),
    partCount: normalizedParts.length,
    notes:
      typeof rawAnalysis.notes === 'string' && rawAnalysis.notes.trim()
        ? rawAnalysis.notes.trim()
        : summary,
  };

  return { analysis, model };
}
