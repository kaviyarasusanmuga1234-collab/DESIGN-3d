import type {
  BlueprintModel,
  BlueprintPart,
  HandExtendedFingers,
  HandLandmark2D,
  HandSignType,
  MaterialFinishId,
  PartOverride,
  PartShapeType,
  TrackedHand,
  Vec3Tuple,
  WearAnchorType,
} from '../types/hololab';

export interface MaterialFinishPreset {
  id: MaterialFinishId;
  label: string;
  tamilLabel: string;
  color: string;
  metalness: number;
  roughness: number;
  emissive: string;
  emissiveIntensity: number;
  opacity: number;
}

export const MATERIAL_FINISH_PRESETS: Record<MaterialFinishId, MaterialFinishPreset> = {
  titanium: {
    id: 'titanium',
    label: 'Brushed Titanium',
    tamilLabel: 'டைட்டானியம்',
    color: '#9aa4b2',
    metalness: 0.92,
    roughness: 0.24,
    emissive: '#000000',
    emissiveIntensity: 0,
    opacity: 1,
  },
  starkGold: {
    id: 'starkGold',
    label: 'Stark Gold Alloy',
    tamilLabel: 'தங்க உலோகம்',
    color: '#d4a24c',
    metalness: 0.95,
    roughness: 0.18,
    emissive: '#3b2404',
    emissiveIntensity: 0.12,
    opacity: 1,
  },
  crimsonAlloy: {
    id: 'crimsonAlloy',
    label: 'Mark-85 Crimson',
    tamilLabel: 'சிவப்பு கவசம்',
    color: '#9e1c20',
    metalness: 0.88,
    roughness: 0.22,
    emissive: '#280406',
    emissiveIntensity: 0.15,
    opacity: 1,
  },
  matteCarbon: {
    id: 'matteCarbon',
    label: 'Matte Carbon',
    tamilLabel: 'கார்பன் ஃபைபர்',
    color: '#1e2430',
    metalness: 0.25,
    roughness: 0.72,
    emissive: '#000000',
    emissiveIntensity: 0,
    opacity: 1,
  },
  opticalGlass: {
    id: 'opticalGlass',
    label: 'Sapphire Glass',
    tamilLabel: 'சபையர் கண்ணாடி',
    color: '#bae6fd',
    metalness: 0.1,
    roughness: 0.08,
    emissive: '#0ea5e9',
    emissiveIntensity: 0.14,
    opacity: 0.42,
  },
  copperCoil: {
    id: 'copperCoil',
    label: 'Copper Winding',
    tamilLabel: 'செப்பு சுருள்',
    color: '#c87544',
    metalness: 0.94,
    roughness: 0.28,
    emissive: '#2c1204',
    emissiveIntensity: 0.08,
    opacity: 1,
  },
  pcbEmerald: {
    id: 'pcbEmerald',
    label: 'Circuit Silicon',
    tamilLabel: 'சர்க்யூட் போர்டு',
    color: '#134e4a',
    metalness: 0.35,
    roughness: 0.45,
    emissive: '#042f2e',
    emissiveIntensity: 0.15,
    opacity: 1,
  },
  obsidianGlass: {
    id: 'obsidianGlass',
    label: 'Obsidian Matte',
    tamilLabel: 'கருப்பு கண்ணாடி',
    color: '#0f172a',
    metalness: 0.45,
    roughness: 0.16,
    emissive: '#000000',
    emissiveIntensity: 0,
    opacity: 0.96,
  },
  holoCyan: {
    id: 'holoCyan',
    label: 'Arc Holo Energy',
    tamilLabel: 'ஹோலோ ஒளி',
    color: '#38bdf8',
    metalness: 0.2,
    roughness: 0.15,
    emissive: '#0ea5e9',
    emissiveIntensity: 0.95,
    opacity: 0.62,
  },
};

const VALID_SHAPES = new Set<PartShapeType>([
  'box',
  'roundedPlate',
  'cylinder',
  'torus',
  'sphere',
  'cone',
  'capsule',
  'ring',
  'bevelHex',
  'phoneFrame',
  'cameraArray',
  'circuitBoard',
  'batteryPack',
  'copperCoil',
  'turbineFan',
  'faceplate',
  'helmetCrown',
  'gauntletShell',
  'pipe',
  'carChassis',
  'wheel',
  'engineBlock',
  'bolt',
  'nut',
  'screw',
  'gear',
  'brakeDisc',
  'spoiler',
  'headlight',
  'tvPanel',
  'displayScreen',
  'icChip',
  'tactileButton',
  'usbPort',
  'heatsink',
  'speakerModule',
  'suspensionStrut',
  'windowGlass',
  'doorPanel',
  'doorFrame',
  'doorHinge',
  'doorHandle',
  'fanBlade',
  'wallPanel',
  'roofSlope',
]);

const VALID_ANCHORS = new Set<WearAnchorType>([
  'hand',
  'chest',
  'forearm',
  'head',
  'workbench',
]);

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

export function sanitizeHexColor(raw: unknown, fallback = '#64748b'): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed;
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const [, r, g, b] = trimmed;
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return fallback;
}

export function sanitizeTuple(
  raw: unknown,
  fallback: Vec3Tuple,
  min = -6,
  max = 6
): Vec3Tuple {
  if (!Array.isArray(raw) || raw.length < 3) return [...fallback];
  return [
    clamp(Number(raw[0]), min, max),
    clamp(Number(raw[1]), min, max),
    clamp(Number(raw[2]), min, max),
  ];
}

export function normalizeBlueprintModel(raw: unknown): BlueprintModel {
  const input = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const rawParts = Array.isArray(input.parts) ? input.parts : [];
  const parts: BlueprintPart[] = rawParts.slice(0, 36).map((item, idx) => {
    const p = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    const shapeCandidate = typeof p.shape === 'string' ? (p.shape as PartShapeType) : 'box';
    const shape: PartShapeType = VALID_SHAPES.has(shapeCandidate) ? shapeCandidate : 'roundedPlate';
    const position = sanitizeTuple(p.position, [0, 0, 0], -4, 4);
    const defaultExplode: Vec3Tuple = [
      position[0] * 1.4,
      position[1] * 1.4,
      position[2] * 1.6 + (idx % 2 === 0 ? 0.55 : -0.55),
    ];
    const explodeOffset = sanitizeTuple(p.explodeOffset, defaultExplode, -5, 5);
    const hasNonZeroExplode =
      Math.abs(explodeOffset[0]) + Math.abs(explodeOffset[1]) + Math.abs(explodeOffset[2]) > 0.08;

    return {
      id: typeof p.id === 'string' && p.id.trim() ? p.id.trim() : `part-${idx + 1}`,
      name: typeof p.name === 'string' && p.name.trim() ? p.name.trim() : `Component ${idx + 1}`,
      tamilName:
        typeof p.tamilName === 'string' && p.tamilName.trim()
          ? p.tamilName.trim()
          : typeof p.name === 'string' && p.name.trim()
            ? p.name.trim()
            : `பாகம் ${idx + 1}`,
      category: typeof p.category === 'string' && p.category.trim() ? p.category.trim() : 'Module',
      description:
        typeof p.description === 'string' && p.description.trim()
          ? p.description.trim()
          : 'Precision engineered holographic sub-assembly.',
      tamilDescription:
        typeof p.tamilDescription === 'string' && p.tamilDescription.trim()
          ? p.tamilDescription.trim()
          : 'துல்லியமாக வடிவமைக்கப்பட்ட முப்பரிமாண பாகம்.',
      specs: typeof p.specs === 'string' && p.specs.trim() ? p.specs.trim() : 'Grade-5 Alloy',
      shape,
      position,
      rotation: sanitizeTuple(p.rotation, [0, 0, 0], -Math.PI * 2, Math.PI * 2),
      scale: sanitizeTuple(p.scale, [0.8, 0.8, 0.8], 0.025, 4.5),
      explodeOffset: hasNonZeroExplode
        ? explodeOffset
        : [
            Math.cos((idx / Math.max(1, rawParts.length)) * Math.PI * 2) * 1.1,
            (idx - rawParts.length / 2) * 0.25,
            Math.sin((idx / Math.max(1, rawParts.length)) * Math.PI * 2) * 1.1,
          ],
      color: sanitizeHexColor(p.color, '#94a3b8'),
      metalness: clamp(Number(p.metalness ?? 0.65), 0, 1),
      roughness: clamp(Number(p.roughness ?? 0.35), 0.05, 1),
      emissive: p.emissive ? sanitizeHexColor(p.emissive, '#000000') : '#000000',
      emissiveIntensity: clamp(Number(p.emissiveIntensity ?? 0), 0, 2.5),
      opacity: clamp(Number(p.opacity ?? 1), 0.15, 1),
      textureType:
        p.textureType === 'brushedMetal' ||
        p.textureType === 'oledScreen' ||
        p.textureType === 'tvScreen' ||
        p.textureType === 'pcb' ||
        p.textureType === 'carbon'
          ? p.textureType
          : 'brushedMetal',
      actionBehavior:
        p.actionBehavior === 'spinY' ||
        p.actionBehavior === 'spinZ' ||
        p.actionBehavior === 'pulseGlow' ||
        p.actionBehavior === 'hingeOpen' ||
        p.actionBehavior === 'floatPulse' ||
        p.actionBehavior === 'recoil'
          ? p.actionBehavior
          : 'floatPulse',
    };
  });

  const wearCandidate =
    typeof input.wearAnchor === 'string' ? (input.wearAnchor as WearAnchorType) : 'workbench';

  return {
    id:
      typeof input.id === 'string' && input.id.trim()
        ? input.id.trim()
        : `ai-model-${Date.now()}`,
    name: typeof input.name === 'string' && input.name.trim() ? input.name.trim() : 'Custom Object',
    tamilName:
      typeof input.tamilName === 'string' && input.tamilName.trim()
        ? input.tamilName.trim()
        : typeof input.name === 'string' && input.name.trim()
          ? input.name.trim()
          : 'புதிய பொருள்',
    category:
      typeof input.category === 'string' && input.category.trim()
        ? input.category.trim()
        : 'AI Prototype',
    summary:
      typeof input.summary === 'string' && input.summary.trim()
        ? input.summary.trim()
        : 'AI-synthesized multi-part 3D engineering assembly.',
    tamilSummary:
      typeof input.tamilSummary === 'string' && input.tamilSummary.trim()
        ? input.tamilSummary.trim()
        : 'செயற்கை நுண்ணறிவால் உருவாக்கப்பட்ட பல-பாக முப்பரிமாண மாதிரி.',
    wearAnchor: VALID_ANCHORS.has(wearCandidate) ? wearCandidate : 'workbench',
    defaultScale: clamp(Number(input.defaultScale ?? 1), 0.4, 2.4),
    isAiGenerated: true,
    researchSummary:
      typeof input.researchSummary === 'string' && input.researchSummary.trim()
        ? input.researchSummary.trim()
        : undefined,
    sources: Array.isArray(input.sources)
      ? input.sources
          .filter(
            (s): s is { title: string; uri: string } =>
              Boolean(s) &&
              typeof s === 'object' &&
              typeof (s as { uri?: unknown }).uri === 'string'
          )
          .map((s) => ({
            title:
              typeof s.title === 'string' && s.title.trim() ? s.title.trim() : s.uri,
            uri: s.uri,
          }))
          .slice(0, 8)
      : undefined,
    parts: parts.length > 0 ? parts : [createFallbackCorePart()],
  };
}

function createFallbackCorePart(): BlueprintPart {
  return {
    id: 'core-housing',
    name: 'Primary Core Housing',
    tamilName: 'முதன்மை உடற்பகுதி',
    category: 'Chassis',
    description: 'Primary precision enclosure shell.',
    tamilDescription: 'முதன்மை பாதுகாப்பு உறை.',
    specs: 'CNC Machined Alloy',
    shape: 'roundedPlate',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1.2, 1.2, 0.5],
    explodeOffset: [0, 0, 0.6],
    color: '#94a3b8',
    metalness: 0.85,
    roughness: 0.28,
    emissive: '#000000',
    emissiveIntensity: 0,
    opacity: 1,
    textureType: 'brushedMetal',
    actionBehavior: 'floatPulse',
  };
}

/**
 * Computes the target world-local position of a part given explode factor (0..1)
 * and whether the part has been detached/removed by hand or UI for close inspection.
 */
export function computePartTargetPosition(
  part: BlueprintPart,
  explodeLevel: number,
  override?: PartOverride
): Vec3Tuple {
  const e = clamp(explodeLevel, 0, 1);
  let x = part.position[0] + part.explodeOffset[0] * e;
  let y = part.position[1] + part.explodeOffset[1] * e;
  let z = part.position[2] + part.explodeOffset[2] * e;

  if (override?.removed) {
    const dirLen = Math.hypot(part.explodeOffset[0], part.explodeOffset[1], part.explodeOffset[2]);
    const nx = dirLen > 0.01 ? part.explodeOffset[0] / dirLen : 1;
    const ny = dirLen > 0.01 ? part.explodeOffset[1] / dirLen : 0.2;
    const nz = dirLen > 0.01 ? part.explodeOffset[2] / dirLen : 0.6;
    x += nx * 1.35 + (override.customOffset?.[0] ?? 0);
    y += ny * 0.95 + 0.25 + (override.customOffset?.[1] ?? 0);
    z += nz * 1.35 + (override.customOffset?.[2] ?? 0);
  } else if (override?.customOffset) {
    x += override.customOffset[0];
    y += override.customOffset[1];
    z += override.customOffset[2];
  }

  return [x, y, z];
}

export function computePartEffectiveScale(
  part: BlueprintPart,
  override?: PartOverride
): Vec3Tuple {
  const mult = override?.scaleMultiplier ?? [1, 1, 1];
  return [
    clamp(part.scale[0] * mult[0], 0.03, 6),
    clamp(part.scale[1] * mult[1], 0.03, 6),
    clamp(part.scale[2] * mult[2], 0.03, 6),
  ];
}

const PART_SYNONYMS: Record<string, string[]> = {
  battery: ['பேட்டரி', 'மின்கலம்', 'power', 'cell', 'li-ion'],
  camera: ['கேமரா', 'லென்ஸ்', 'lens', 'lidar', 'sensor'],
  display: ['திரை', 'டிஸ்ப்ளே', 'screen', 'oled', 'glass', 'front'],
  board: ['மதர்போர்டு', 'போர்டு', 'செயலி', 'chip', 'soc', 'cpu', 'motherboard', 'logic'],
  frame: ['சட்டகம்', 'ஃபிரேம்', 'body', 'chassis', 'housing', 'titanium'],
  coil: ['சுருள்', 'வயர்லெஸ்', 'magsafe', 'copper', 'wireless'],
  speaker: ['ஸ்பீக்கர்', 'ஒலி', 'taptic', 'haptic', 'vibrator'],
  port: ['போர்ட்', 'சார்ஜிங்', 'usb', 'charging', 'connector'],
  back: ['பின்புற', 'கண்ணாடி', 'rear', 'cover', 'backplate'],
  core: ['கோர்', 'மையம்', 'palladium', 'plasma', 'reactor'],
  faceplate: ['முகப்பு', 'முகம்', 'face', 'mask', 'visor'],
  palm: ['உள்ளங்கை', 'ரிபல்சர்', 'repulsor', 'emitter', 'beam'],
  fan: ['விசிறி', 'பிளேடு', 'blades', 'compressor', 'rotor'],
  nozzle: ['நொசில்', 'afterburner', 'exhaust', 'thruster'],
  wheel: ['சக்கரம்', 'டயர்', 'tire', 'rim', 'alloy'],
  engine: ['இன்ஜின்', 'என்ஜின்', 'motor', 'v10', 'v8', 'cylinder', 'piston'],
  bolt: ['போல்ட்', 'போல்டு', 'lug', 'fastener', 'hex'],
  nut: ['நட்', 'நட்டு', 'locknut', 'washer'],
  screw: ['ஸ்க்ரூ', 'திருகு', 'torx', 'mount'],
  brake: ['பிரேக்', 'caliper', 'disc', 'rotor'],
  window: ['விண்டோ', 'ஜன்னல்', 'windshield', 'glass', 'pane'],
  door: ['டோர்', 'கதவு', 'leaf', 'panel', 'gate', 'entrance'],
  blade: ['பிளேடு', 'இறக்கை', 'fan', 'wing', 'propeller', 'airfoil'],
  roof: ['கூரை', 'ரூஃப்', 'ceiling', 'slope', 'chimney'],
  wall: ['சுவர்', 'வால்', 'facade', 'foundation'],
  hinge: ['கீல்', 'ஹிஞ்ச்', 'pivot', 'barrel'],
  handle: ['கைப்பிடி', 'ஹேண்டில்', 'lever', 'knob', 'lock'],
};

/**
 * Matches a user-spoken or typed Tamil/English part name against a model's parts.
 */
export function findPartByQuery(
  parts: BlueprintPart[],
  query: string
): BlueprintPart | null {
  const q = query.trim().toLowerCase();
  if (!q || parts.length === 0) return null;

  // 1. Exact ID or direct substring match in English/Tamil name or category
  for (const part of parts) {
    const haystack = `${part.id} ${part.name} ${part.tamilName} ${part.category}`.toLowerCase();
    if (haystack.includes(q)) return part;
  }

  // 2. Synonym expansion across Tamil <-> English engineering terms
  const expandedTerms = new Set<string>(q.split(/\s+/).filter(Boolean));
  for (const [key, synonyms] of Object.entries(PART_SYNONYMS)) {
    const allTerms = [key, ...synonyms];
    if (allTerms.some((t) => q.includes(t.toLowerCase()))) {
      for (const t of allTerms) expandedTerms.add(t.toLowerCase());
    }
  }

  let bestPart: BlueprintPart | null = null;
  let bestScore = 0;

  for (const part of parts) {
    const haystack = `${part.id} ${part.name} ${part.tamilName} ${part.category} ${part.description}`.toLowerCase();
    let score = 0;
    for (const term of expandedTerms) {
      if (term.length >= 2 && haystack.includes(term)) {
        score += term.length;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestPart = part;
    }
  }

  return bestScore > 0 ? bestPart : null;
}

export function classifyHandSign(params: {
  extended: HandExtendedFingers;
  isPinching: boolean;
  isFist: boolean;
  thumbTipY: number;
  wristY: number;
}): HandSignType {
  const { extended, isPinching, isFist, thumbTipY, wristY } = params;
  const openCount =
    Number(extended.index) +
    Number(extended.middle) +
    Number(extended.ring) +
    Number(extended.pinky);

  // Thumbs down: thumb clearly pointing downward below wrist while other 4 fingers curled
  if (
    extended.thumb &&
    openCount === 0 &&
    thumbTipY > wristY + 0.04
  ) {
    return 'thumbs_down';
  }

  // Tight fist (all 4 fingers curled into palm) should not be mistaken for a pinch
  if (isFist && openCount === 0) {
    return 'fist';
  }

  if (isPinching) return 'pinch';

  // Index Point: index extended, middle/ring/pinky curled -> draw 3D lines/shapes
  if (extended.index && !extended.middle && !extended.ring && !extended.pinky) {
    return 'point';
  }

  // Peace / V-sign: index + middle extended, ring + pinky curled -> remove/detach part
  if (extended.index && extended.middle && !extended.ring && !extended.pinky) {
    return 'peace';
  }

  // Three fingers: index + middle + ring extended, pinky curled
  if (extended.index && extended.middle && extended.ring && !extended.pinky) {
    return 'three_fingers';
  }

  // Open palm: at least 4 fingers extended -> rotate screen / orbit
  if (openCount >= 4) {
    return 'open_palm';
  }

  if (isFist || openCount === 0) {
    return 'fist';
  }

  return 'unknown';
}

/**
 * Computes hand metrics and hand sign from 21 MediaPipe hand landmarks (normalized 0..1 coordinates).
 */
export function analyzeHandLandmarks(
  landmarks: HandLandmark2D[],
  handedness: 'Left' | 'Right'
): TrackedHand {
  const wrist = landmarks[0] ?? { x: 0.5, y: 0.5, z: 0 };
  const thumbMcp = landmarks[2] ?? wrist;
  const thumbTip = landmarks[4] ?? wrist;
  const indexMcp = landmarks[5] ?? wrist;
  const indexPip = landmarks[6] ?? indexMcp;
  const indexTip = landmarks[8] ?? wrist;
  const middleMcp = landmarks[9] ?? wrist;
  const middlePip = landmarks[10] ?? middleMcp;
  const middleTip = landmarks[12] ?? wrist;
  const ringMcp = landmarks[13] ?? wrist;
  const ringPip = landmarks[14] ?? ringMcp;
  const ringTip = landmarks[16] ?? wrist;
  const pinkyMcp = landmarks[17] ?? wrist;
  const pinkyPip = landmarks[18] ?? pinkyMcp;
  const pinkyTip = landmarks[20] ?? wrist;

  const palmCenter = {
    x: (wrist.x + indexMcp.x + middleMcp.x + pinkyMcp.x) / 4,
    y: (wrist.y + indexMcp.y + middleMcp.y + pinkyMcp.y) / 4,
  };

  // Determine per-finger extension using tip-to-wrist vs pip-to-wrist distance (orientation invariant)
  const dist2D = (a: { x: number; y: number }, b: { x: number; y: number }) =>
    Math.hypot(a.x - b.x, a.y - b.y);
  const isFingerExtended = (tip: HandLandmark2D, pip: HandLandmark2D, mcp: HandLandmark2D) =>
    dist2D(tip, wrist) > dist2D(pip, wrist) * 1.12 &&
    dist2D(tip, palmCenter) > dist2D(mcp, palmCenter) * 1.15;

  const extendedFingers: HandExtendedFingers = {
    thumb: dist2D(thumbTip, indexMcp) > dist2D(thumbMcp, indexMcp) * 1.15,
    index: isFingerExtended(indexTip, indexPip, indexMcp),
    middle: isFingerExtended(middleTip, middlePip, middleMcp),
    ring: isFingerExtended(ringTip, ringPip, ringMcp),
    pinky: isFingerExtended(pinkyTip, pinkyPip, pinkyMcp),
  };

  // Check if all four fingers are curled close to palm center -> fist gesture
  const tipDistances = [indexTip, middleTip, ringTip, pinkyTip].map((tip) =>
    Math.hypot(tip.x - palmCenter.x, tip.y - palmCenter.y)
  );
  const avgTipDist = tipDistances.reduce((a, b) => a + b, 0) / tipDistances.length;
  const allFourCurled =
    !extendedFingers.index &&
    !extendedFingers.middle &&
    !extendedFingers.ring &&
    !extendedFingers.pinky;

  const pinchDistance = Math.hypot(thumbTip.x - indexTip.x, thumbTip.y - indexTip.y);
  const isFist = avgTipDist < 0.115 || (allFourCurled && pinchDistance >= 0.068);
  const isPinching = pinchDistance < 0.068 && !(avgTipDist < 0.115 && allFourCurled);

  const sign = classifyHandSign({
    extended: extendedFingers,
    isPinching,
    isFist,
    thumbTipY: thumbTip.y,
    wristY: wrist.y,
  });

  return {
    handedness,
    landmarks,
    palmCenter,
    indexTip: { x: indexTip.x, y: indexTip.y },
    thumbTip: { x: thumbTip.x, y: thumbTip.y },
    pinchDistance,
    isPinching,
    isFist,
    sign,
    extendedFingers,
  };
}

/**
 * Maps normalized two-hand palm distance (0.12 .. 0.68) to an explode level (0 .. 1).
 */
export function mapTwoHandSpreadToExplode(distance: number): number {
  const minSpread = 0.16;
  const maxSpread = 0.64;
  return clamp((distance - minSpread) / (maxSpread - minSpread), 0, 1);
}

export function createGallerySnapshotRecord(params: {
  imageDataUrl: string;
  model: BlueprintModel;
  part: BlueprintPart;
  explodeLevel: number;
  renderMode: 'realistic' | 'hologram';
  partOverrides: Record<string, PartOverride>;
  cameraPose: {
    position: Vec3Tuple;
    target: Vec3Tuple;
    modelRotation: Vec3Tuple;
  };
  now?: number;
}) {
  const timestamp = params.now ?? Date.now();
  const clonedOverrides: Record<string, PartOverride> = {};
  for (const [k, v] of Object.entries(params.partOverrides)) {
    clonedOverrides[k] = {
      ...v,
      scaleMultiplier: v.scaleMultiplier ? [...v.scaleMultiplier] : undefined,
      customOffset: v.customOffset ? [...v.customOffset] : undefined,
    };
  }
  return {
    id: `snap-${timestamp}-${Math.random().toString(36).slice(2, 7)}`,
    imageDataUrl: params.imageDataUrl,
    modelId: params.model.id,
    modelName: params.model.name,
    partId: params.part.id,
    partName: params.part.name,
    explodeLevel: clamp(params.explodeLevel, 0, 1),
    renderMode: params.renderMode,
    partOverrides: clonedOverrides,
    cameraPose: {
      position: [...params.cameraPose.position] as Vec3Tuple,
      target: [...params.cameraPose.target] as Vec3Tuple,
      modelRotation: [...params.cameraPose.modelRotation] as Vec3Tuple,
    },
    createdAt: timestamp,
  };
}

export function parseStoredGallerySnapshots<T extends { id?: unknown; imageDataUrl?: unknown }>(
  raw: string | null
): T[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is T =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as T).id === 'string' &&
        typeof (item as T).imageDataUrl === 'string'
    );
  } catch {
    return [];
  }
}

