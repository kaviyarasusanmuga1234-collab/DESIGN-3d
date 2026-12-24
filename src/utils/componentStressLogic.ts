import type {
  BlueprintModel,
  BlueprintPart,
  MaterialFinishId,
  PartOverride,
  Vec3Tuple,
} from '../types/hololab';

export type StressLoadType =
  | 'compression'
  | 'bending'
  | 'torsion'
  | 'thermal'
  | 'impact';

export interface ComponentStressConfig {
  enabled: boolean;
  loadType: StressLoadType;
  loadForceKn: number; // 5..250 kN
  showHeatmapOverlay: boolean;
  showWeakPointMarkers: boolean;
}

export type StressSeverity = 'safe' | 'elevated' | 'warning' | 'critical';

export interface MaterialMechanicsProfile {
  label: string;
  yieldStrengthMpa: number;
  youngsModulusGpa: number;
  thermalExpansionCoeff: number; // 10^-6 / K
  brittleFactor: number; // > 1.0 for brittle glass/ceramics
}

export interface PartStressResult {
  partId: string;
  partName: string;
  materialLabel: string;
  yieldStrengthMpa: number;
  vonMisesMpa: number;
  utilization: number; // vonMisesMpa / yieldStrengthMpa
  heatNormalized: number; // 0..1 clamped for color ramp
  safetyFactor: number;
  microStrain: number; // 0..1 elastic visual deformation factor
  stressConcentrationKt: number;
  severity: StressSeverity;
  isWeakPoint: boolean;
  weakPointReason: string;
  heatmapHex: string;
  heatmapRgb: [number, number, number];
}

export interface ComponentStressReport {
  loadType: StressLoadType;
  loadForceKn: number;
  parts: PartStressResult[];
  partMap: Record<string, PartStressResult>;
  weakPoints: PartStressResult[];
  peakStressMpa: number;
  minSafetyFactor: number;
  averageUtilizationPct: number;
  overallStatus: 'NOMINAL' | 'CAUTION' | 'CRITICAL';
}

export const DEFAULT_COMPONENT_STRESS_CONFIG: ComponentStressConfig = {
  enabled: false,
  loadType: 'bending',
  loadForceKn: 85,
  showHeatmapOverlay: true,
  showWeakPointMarkers: true,
};

export const STRESS_LOAD_OPTIONS: readonly {
  id: StressLoadType;
  label: string;
  shortDesc: string;
}[] = [
  { id: 'bending', label: 'Bending', shortDesc: 'Flexural cantilever moment' },
  { id: 'compression', label: 'Compress', shortDesc: 'Axial crushing load' },
  { id: 'torsion', label: 'Torsion', shortDesc: 'Rotational shear torque' },
  { id: 'thermal', label: 'Thermal', shortDesc: 'CTE expansion gradient' },
  { id: 'impact', label: 'Impact', shortDesc: 'Frontal shock wave' },
];

const FINISH_MECHANICS: Record<MaterialFinishId, MaterialMechanicsProfile> = {
  titanium: {
    label: 'Ti-6Al-4V Titanium',
    yieldStrengthMpa: 880,
    youngsModulusGpa: 114,
    thermalExpansionCoeff: 8.6,
    brittleFactor: 1.0,
  },
  matteCarbon: {
    label: 'Carbon Composite',
    yieldStrengthMpa: 640,
    youngsModulusGpa: 135,
    thermalExpansionCoeff: 2.1,
    brittleFactor: 1.12,
  },
  crimsonAlloy: {
    label: '7075-T6 Alloy',
    yieldStrengthMpa: 505,
    youngsModulusGpa: 72,
    thermalExpansionCoeff: 23.4,
    brittleFactor: 1.0,
  },
  starkGold: {
    label: 'Gold-Ti Alloy',
    yieldStrengthMpa: 360,
    youngsModulusGpa: 88,
    thermalExpansionCoeff: 14.2,
    brittleFactor: 1.0,
  },
  copperCoil: {
    label: 'Electrolytic Copper',
    yieldStrengthMpa: 235,
    youngsModulusGpa: 117,
    thermalExpansionCoeff: 16.5,
    brittleFactor: 0.95,
  },
  pcbEmerald: {
    label: 'FR-4 / Copper PCB',
    yieldStrengthMpa: 195,
    youngsModulusGpa: 24,
    thermalExpansionCoeff: 15.0,
    brittleFactor: 1.28,
  },
  opticalGlass: {
    label: 'Aluminosilicate Glass',
    yieldStrengthMpa: 125,
    youngsModulusGpa: 70,
    thermalExpansionCoeff: 7.5,
    brittleFactor: 1.55,
  },
  obsidianGlass: {
    label: 'Tempered Ceramic Glass',
    yieldStrengthMpa: 155,
    youngsModulusGpa: 74,
    thermalExpansionCoeff: 8.2,
    brittleFactor: 1.45,
  },
  holoCyan: {
    label: 'Hard-Light Lattice',
    yieldStrengthMpa: 720,
    youngsModulusGpa: 160,
    thermalExpansionCoeff: 4.0,
    brittleFactor: 1.0,
  },
};

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * 6-stop scientific FEA color ramp (Deep Blue -> Cyan -> Emerald -> Yellow -> Orange -> Crimson).
 */
const FEA_COLOR_STOPS: readonly [number, [number, number, number]][] = [
  [0.0, [29, 78, 216]],    // #1d4ed8 Deep Blue (Low stress)
  [0.22, [6, 182, 212]],   // #06b6d4 Cyan
  [0.44, [16, 185, 129]],  // #10b981 Emerald Green
  [0.66, [250, 204, 21]],  // #facc15 Yellow
  [0.84, [249, 115, 22]],  // #f97316 Orange
  [1.0, [239, 68, 68]],    // #ef4444 Crimson Red (Critical weak point)
];

export function stressToHeatmapColor(tInput: number): {
  rgb: [number, number, number];
  hex: string;
} {
  const t = clamp(tInput, 0, 1);
  let lower = FEA_COLOR_STOPS[0];
  let upper = FEA_COLOR_STOPS[FEA_COLOR_STOPS.length - 1];

  for (let i = 0; i < FEA_COLOR_STOPS.length - 1; i++) {
    const a = FEA_COLOR_STOPS[i];
    const b = FEA_COLOR_STOPS[i + 1];
    if (t >= a[0] && t <= b[0]) {
      lower = a;
      upper = b;
      break;
    }
  }

  const span = Math.max(1e-5, upper[0] - lower[0]);
  const f = clamp((t - lower[0]) / span, 0, 1);
  const r = Math.round(lerp(lower[1][0], upper[1][0], f));
  const g = Math.round(lerp(lower[1][1], upper[1][1], f));
  const b = Math.round(lerp(lower[1][2], upper[1][2], f));

  const hex =
    '#' +
    r.toString(16).padStart(2, '0') +
    g.toString(16).padStart(2, '0') +
    b.toString(16).padStart(2, '0');

  return { rgb: [r / 255, g / 255, b / 255], hex };
}

/**
 * Resolves engineering yield strength & stiffness for a part, reacting dynamically to
 * user material overrides (e.g., reinforcing a glass or alloy part with Titanium).
 */
export function resolvePartMaterialMechanics(
  part: BlueprintPart,
  override?: PartOverride
): MaterialMechanicsProfile {
  if (override?.finish && FINISH_MECHANICS[override.finish]) {
    return FINISH_MECHANICS[override.finish];
  }

  const hay = `${part.name} ${part.specs} ${part.category} ${part.shape} ${part.textureType ?? ''}`.toLowerCase();

  if (
    part.textureType === 'oledScreen' ||
    part.textureType === 'tvScreen' ||
    /glass|oled|display|screen|visor|lens|optic|headlight/.test(hay) ||
    (part.opacity !== undefined && part.opacity < 0.72)
  ) {
    return FINISH_MECHANICS.opticalGlass;
  }
  if (part.textureType === 'pcb' || /pcb|circuit|board|motherboard|logic|t-con|icchip|soc|chip/.test(hay)) {
    return FINISH_MECHANICS.pcbEmerald;
  }
  if (/copper|coil|heatsink|winding/.test(hay)) {
    return FINISH_MECHANICS.copperCoil;
  }
  if (part.textureType === 'carbon' || /carbon|spoiler|wing|composite/.test(hay)) {
    return FINISH_MECHANICS.matteCarbon;
  }
  if (/titanium|grade 5|ti-6al|tungsten|hardened|bolt|screw|nut/.test(hay)) {
    return FINISH_MECHANICS.titanium;
  }
  if (/gold/.test(hay)) {
    return FINISH_MECHANICS.starkGold;
  }
  if (part.metalness >= 0.85 && part.roughness <= 0.3) {
    return FINISH_MECHANICS.crimsonAlloy;
  }
  return {
    label: 'Structural Polymer / Alloy',
    yieldStrengthMpa: 280,
    youngsModulusGpa: 48,
    thermalExpansionCoeff: 19.5,
    brittleFactor: 1.08,
  };
}

/**
 * Estimates geometric stress concentration factor Kt and cross-sectional load resistance
 * from the part's aspect ratio, shape class, and position.
 */
function computeGeometryStressFactors(
  part: BlueprintPart,
  override?: PartOverride
): { kt: number; slenderness: number; areaProxy: number } {
  const mult = override?.scaleMultiplier ?? [1, 1, 1];
  const sx = Math.max(0.05, Math.abs(part.scale[0] * mult[0]));
  const sy = Math.max(0.05, Math.abs(part.scale[1] * mult[1]));
  const sz = Math.max(0.05, Math.abs(part.scale[2] * mult[2]));

  const dims = [sx, sy, sz].sort((a, b) => a - b);
  const minDim = dims[0];
  const midDim = dims[1];
  const maxDim = dims[2];

  // Thin plates, slender shafts, and fasteners suffer higher notch & buckling concentration
  const slenderness = clamp(maxDim / Math.max(0.06, minDim), 1, 12);
  const areaProxy = clamp(Math.sqrt(minDim * midDim) * 1.45, 0.22, 2.8);

  let shapeKt = 1.05;
  switch (part.shape) {
    case 'bolt':
    case 'nut':
    case 'screw':
    case 'tactileButton':
    case 'usbPort':
      shapeKt = 1.85;
      break;
    case 'displayScreen':
    case 'tvPanel':
    case 'cameraArray':
    case 'headlight':
    case 'faceplate':
      shapeKt = 1.68;
      break;
    case 'circuitBoard':
    case 'icChip':
    case 'batteryPack':
      shapeKt = 1.52;
      break;
    case 'turbineFan':
    case 'gear':
    case 'spoiler':
    case 'suspensionStrut':
    case 'brakeDisc':
      shapeKt = 1.6;
      break;
    case 'phoneFrame':
    case 'carChassis':
    case 'engineBlock':
    case 'helmetCrown':
    case 'gauntletShell':
      shapeKt = 1.08;
      break;
    default:
      shapeKt = 1.24;
      break;
  }

  const kt = Number(clamp(shapeKt * (0.86 + Math.min(slenderness, 8) * 0.055), 0.9, 2.8).toFixed(2));
  return { kt, slenderness, areaProxy };
}

function computeLoadDistributionFactor(
  part: BlueprintPart,
  loadType: StressLoadType,
  centroid: Vec3Tuple,
  maxRadius: number
): { multiplier: number; reason: string } {
  const dx = part.position[0] - centroid[0];
  const dy = part.position[1] - centroid[1];
  const dz = part.position[2] - centroid[2];
  const radialDist = Math.hypot(dx, dy, dz) / Math.max(0.25, maxRadius);
  const hay = `${part.name} ${part.category} ${part.shape}`.toLowerCase();

  switch (loadType) {
    case 'bending': {
      // Flexural bending stress peaks at outer fibers & cantilevered thin shells
      const leverFactor = 0.62 + Math.abs(dx) * 0.48 + Math.abs(dy) * 0.36 + radialDist * 0.45;
      const isThinShell = /display|screen|tv|frame|spoiler|wing|faceplate|circuit|board/.test(hay);
      return {
        multiplier: leverFactor * (isThinShell ? 1.28 : 0.96),
        reason: isThinShell
          ? 'High flexural tension across thin outer span'
          : 'Cantilever bending moment near perimeter joint',
      };
    }
    case 'compression': {
      // Axial compression loads lower support elements, fasteners, and vertical columns
      const lowerWeight = 0.78 + clamp((-dy + 0.8) * 0.38, 0, 0.95);
      const isLoadBearing = /frame|chassis|strut|wheel|bolt|screw|nut|battery|panel/.test(hay);
      return {
        multiplier: lowerWeight * (isLoadBearing ? 1.25 : 0.92),
        reason: isLoadBearing
          ? 'Concentrated axial crushing & buckling load'
          : 'Compressive transfer stress across internal cavity',
      };
    }
    case 'torsion': {
      // Torsional shear scales with radial distance from torque axis + rotating drivetrains
      const radiusXY = Math.hypot(dx, dz) / Math.max(0.25, maxRadius);
      const isRotational = /gear|wheel|turbine|fan|brake|bolt|screw|shaft|ring|coil/.test(hay);
      return {
        multiplier: (0.64 + radiusXY * 0.88) * (isRotational ? 1.32 : 0.95),
        reason: isRotational
          ? 'Peak torsional shear torque on rotational hub'
          : 'Twisting shear concentration at outer perimeter',
      };
    }
    case 'thermal': {
      // Thermal expansion stress concentrates on silicon, power cores, coils, and glass interfaces
      const isHotZone = /chip|soc|cpu|pcb|circuit|battery|core|reactor|engine|coil|heatsink|display|oled|tv/.test(
        hay
      );
      return {
        multiplier: isHotZone ? 1.48 + (1 - radialDist * 0.25) * 0.3 : 0.72 + radialDist * 0.25,
        reason: isHotZone
          ? 'Severe CTE thermal expansion mismatch & hotspot'
          : 'Secondary conductive thermal gradient load',
      };
    }
    case 'impact': {
      // Frontal / outer shell shock wave hits exposed exterior panels, glass, and optics hardest
      const frontExposure = 0.65 + clamp((dz + 0.6) * 0.45, 0, 0.85) + radialDist * 0.48;
      const isExterior = /display|screen|glass|headlight|camera|faceplate|chassis|spoiler|wheel|tv/.test(
        hay
      );
      return {
        multiplier: frontExposure * (isExterior ? 1.34 : 0.88),
        reason: isExterior
          ? 'Direct shock-wave impulse on exposed outer shell'
          : 'Secondary inertial shock transfer at mounting joint',
      };
    }
  }
}

/**
 * Computes real-time Finite-Element-style structural stress metrics across all parts
 * of a BlueprintModel, identifying weak points and continuous FEA heatmap colors.
 */
export function computeComponentStressAnalysis(
  model: BlueprintModel,
  overrides: Record<string, PartOverride>,
  config: ComponentStressConfig,
  elapsedSec = 0
): ComponentStressReport {
  const loadForceKn = clamp(config.loadForceKn, 5, 250);
  const parts = model.parts;

  if (parts.length === 0) {
    return {
      loadType: config.loadType,
      loadForceKn,
      parts: [],
      partMap: {},
      weakPoints: [],
      peakStressMpa: 0,
      minSafetyFactor: 10,
      averageUtilizationPct: 0,
      overallStatus: 'NOMINAL',
    };
  }

  // Compute model geometric centroid & bounding radius
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (const p of parts) {
    cx += p.position[0];
    cy += p.position[1];
    cz += p.position[2];
  }
  const centroid: Vec3Tuple = [cx / parts.length, cy / parts.length, cz / parts.length];

  let maxRadius = 0.4;
  for (const p of parts) {
    const r = Math.hypot(
      p.position[0] - centroid[0],
      p.position[1] - centroid[1],
      p.position[2] - centroid[2]
    );
    if (r > maxRadius) maxRadius = r;
  }

  const results: PartStressResult[] = [];
  const partMap: Record<string, PartStressResult> = {};
  let peakStressMpa = 0;
  let minSafetyFactor = 99;
  let totalUtilization = 0;

  parts.forEach((part, idx) => {
    const ov = overrides[part.id];
    const mechanics = resolvePartMaterialMechanics(part, ov);
    const geom = computeGeometryStressFactors(part, ov);
    const loadDist = computeLoadDistributionFactor(part, config.loadType, centroid, maxRadius);

    // Subtle live harmonic cycle (±2.5%) representing real-time dynamic load oscillation
    const dynamicRipple = 1 + Math.sin(elapsedSec * 3.2 + idx * 0.9) * 0.025;

    // Removed parts are unloaded from the structural path
    const loadActiveFactor = ov?.removed ? 0.08 : 1.0;

    // Physical nominal stress (MPa) = (Force / AreaProxy) * Kt * LoadDistribution * BrittleFactor
    const rawStressMpa =
      (loadForceKn * 1.48 / geom.areaProxy) *
      geom.kt *
      loadDist.multiplier *
      mechanics.brittleFactor *
      dynamicRipple *
      loadActiveFactor;

    const vonMisesMpa = Number(clamp(rawStressMpa, 1, 2400).toFixed(1));
    const utilization = Number((vonMisesMpa / mechanics.yieldStrengthMpa).toFixed(3));
    const safetyFactor = Number(
      clamp(mechanics.yieldStrengthMpa / Math.max(1, vonMisesMpa), 0.15, 12).toFixed(2)
    );

    // Map utilization smoothly onto 0..1 FEA heatmap range (1.0 utilization = 100% red yield)
    const heatNormalized = clamp(utilization * 0.92, 0.02, 1);
    const color = stressToHeatmapColor(heatNormalized);

    const severity: StressSeverity =
      safetyFactor < 1.15
        ? 'critical'
        : safetyFactor < 1.65
          ? 'warning'
          : safetyFactor < 2.4
            ? 'elevated'
            : 'safe';

    const microStrain = Number(
      clamp((vonMisesMpa / (mechanics.youngsModulusGpa * 18)) * loadActiveFactor, 0, 1).toFixed(4)
    );

    const isWeakPoint = !ov?.removed && (severity === 'critical' || severity === 'warning');

    const result: PartStressResult = {
      partId: part.id,
      partName: part.name,
      materialLabel: mechanics.label,
      yieldStrengthMpa: mechanics.yieldStrengthMpa,
      vonMisesMpa,
      utilization,
      heatNormalized,
      safetyFactor,
      microStrain,
      stressConcentrationKt: geom.kt,
      severity,
      isWeakPoint,
      weakPointReason: loadDist.reason,
      heatmapHex: color.hex,
      heatmapRgb: color.rgb,
    };

    results.push(result);
    partMap[part.id] = result;
    if (vonMisesMpa > peakStressMpa) peakStressMpa = vonMisesMpa;
    if (!ov?.removed && safetyFactor < minSafetyFactor) minSafetyFactor = safetyFactor;
    totalUtilization += utilization;
  });

  // Sort parts by highest stress utilization (lowest safety factor) first
  const sortedByRisk = [...results].sort((a, b) => b.utilization - a.utilization);

  let weakPoints = sortedByRisk.filter((p) => p.isWeakPoint);
  // Always highlight at least the single highest stress concentrator when simulation is running at moderate load
  if (weakPoints.length === 0 && sortedByRisk.length > 0 && sortedByRisk[0].utilization >= 0.28) {
    sortedByRisk[0].isWeakPoint = true;
    weakPoints = [sortedByRisk[0]];
  }

  const overallStatus: 'NOMINAL' | 'CAUTION' | 'CRITICAL' =
    minSafetyFactor < 1.15
      ? 'CRITICAL'
      : minSafetyFactor < 1.75
        ? 'CAUTION'
        : 'NOMINAL';

  return {
    loadType: config.loadType,
    loadForceKn,
    parts: sortedByRisk,
    partMap,
    weakPoints: weakPoints.slice(0, 5),
    peakStressMpa: Number(peakStressMpa.toFixed(1)),
    minSafetyFactor: minSafetyFactor === 99 ? 10 : minSafetyFactor,
    averageUtilizationPct: Math.round(clamp((totalUtilization / parts.length) * 100, 0, 150)),
    overallStatus,
  };
}
