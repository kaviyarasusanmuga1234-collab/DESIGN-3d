import type {
  BlueprintModel,
  BlueprintPart,
  MaterialFinishId,
  PartOverride,
  SimulationConfig,
  Vec3Tuple,
} from '../types/hololab';

export interface ThermalPartState {
  partId: string;
  partName: string;
  heat: number; // 0..1 normalized for shader uBaseHeat
  temperatureC: number;
  conductivity: number; // 0..1 normalized thermal conductivity
  dissipationRate: number; // 0..1 normalized convective cooling rate
  heatFluxW: number;
  isHotspot: boolean;
  colorHex: string;
}

export interface ThermalHotspot {
  partId: string;
  partName: string;
  temperatureC: number;
  heat: number;
  heatFluxW: number;
  position: Vec3Tuple;
  colorHex: string;
}

export type ThermalStatusLevel = 'STANDBY' | 'NOMINAL' | 'ELEVATED' | 'CRITICAL';

export interface ThermalAnalysisReport {
  active: boolean;
  ambientTempC: number;
  peakTempC: number;
  avgTempC: number;
  totalDissipationW: number;
  coolingEfficiencyPct: number;
  thermalStatus: ThermalStatusLevel;
  parts: Record<string, ThermalPartState>;
  hotspots: ThermalHotspot[];
}

const AMBIENT_TEMP_C = 26;

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Matches the 6-stop FLIR Ironbow palette in thermalShader.ts:
 * Indigo -> Violet -> Crimson -> Molten Orange -> Solar Yellow -> Incandescent White.
 */
export function sampleThermalIronbowRgb(t: number): [number, number, number] {
  const x = clamp(t, 0, 1);
  const stops: Array<{ p: number; c: [number, number, number] }> = [
    { p: 0.0, c: [0.05, 0.06, 0.24] },
    { p: 0.2, c: [0.32, 0.05, 0.56] },
    { p: 0.42, c: [0.78, 0.09, 0.26] },
    { p: 0.65, c: [0.98, 0.42, 0.04] },
    { p: 0.86, c: [1.0, 0.86, 0.18] },
    { p: 1.0, c: [1.0, 0.99, 0.92] },
  ];

  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (x <= b.p) {
      const local = (x - a.p) / Math.max(0.0001, b.p - a.p);
      return [
        lerp(a.c[0], b.c[0], local),
        lerp(a.c[1], b.c[1], local),
        lerp(a.c[2], b.c[2], local),
      ];
    }
  }
  return stops[stops.length - 1].c;
}

export function sampleThermalIronbowHex(t: number): string {
  const [r, g, b] = sampleThermalIronbowRgb(t);
  const toHex = (v: number) =>
    Math.round(clamp(v, 0, 1) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

const FINISH_CONDUCTIVITY: Record<MaterialFinishId, number> = {
  copperCoil: 0.96,
  starkGold: 0.86,
  titanium: 0.58,
  crimsonAlloy: 0.66,
  pcbEmerald: 0.42,
  matteCarbon: 0.36,
  holoCyan: 0.52,
  obsidianGlass: 0.2,
  opticalGlass: 0.18,
};

function resolvePartThermalProperties(
  part: BlueprintPart,
  override?: PartOverride
): { conductivity: number; dissipationRate: number; heatSourceWeight: number } {
  const hay = `${part.id} ${part.name} ${part.category} ${part.shape} ${part.specs}`.toLowerCase();

  let conductivity =
    override?.finish && FINISH_CONDUCTIVITY[override.finish] !== undefined
      ? FINISH_CONDUCTIVITY[override.finish]
      : /copper|coil|heatsink/.test(hay)
        ? 0.94
        : /gold|brass/.test(hay)
          ? 0.84
          : /glass|lens|screen|display|oled|tv|ceramic/.test(hay)
            ? 0.2
            : /carbon|polymer|plastic|rubber|tire/.test(hay)
              ? 0.34
              : /pcb|circuit|board/.test(hay)
                ? 0.44
                : clamp(0.28 + part.metalness * 0.52, 0.22, 0.82);

  let dissipationRate = 0.32;
  if (/heatsink|fan|turbine|radiator|vent|fin/.test(hay)) {
    dissipationRate = 0.92;
  } else if (/spoiler|frame|chassis|bezel|housing|shell/.test(hay)) {
    dissipationRate = 0.64;
  } else if (/brake|wheel|disc|pipe/.test(hay)) {
    dissipationRate = 0.54;
  } else if (/battery|core|engine|icchip|soc/.test(hay)) {
    dissipationRate = 0.26;
  }

  // Inherent thermal load during High-Speed simulation (strong contrast between hot cores vs cooler outer mounts)
  let heatSourceWeight = 0.26;
  if (/combust|afterburn|engine|reactor|core|thruster|exhaust|coil/.test(hay)) {
    heatSourceWeight = 1.0;
  } else if (/brake|disc|icchip|soc|processor|power|battery|rotor|blade|shaft|turbine/.test(hay)) {
    heatSourceWeight = 0.72;
  } else if (/spoiler|headlight|faceplate|nose|hood|visor|nozzle|wheel|gear/.test(hay)) {
    heatSourceWeight = 0.52;
  } else if (/heatsink|fan|pipe|intake|cowling|shroud|frame|chassis|bezel|cover|glass|housing/.test(hay)) {
    heatSourceWeight = 0.28;
  } else if (/bolt|nut|screw|fastener|stand|mount/.test(hay)) {
    heatSourceWeight = 0.22;
  }

  conductivity = clamp(conductivity, 0.12, 0.98);
  dissipationRate = clamp(dissipationRate, 0.15, 0.96);

  return { conductivity, dissipationRate, heatSourceWeight };
}

/**
 * Pure deterministic heat generation, inter-part conduction, and convective dissipation
 * solver for the HoloSceneEngine Thermal Analysis shader overlay.
 */
export function computeThermalAnalysis(
  model: BlueprintModel,
  overrides: Record<string, PartOverride>,
  config: SimulationConfig,
  elapsedSec = 0
): ThermalAnalysisReport {
  const isActive = config.mode === 'damage_test' && Boolean(config.thermalOverlay);
  const activeParts = model.parts.filter((p) => !overrides[p.id]?.removed);

  if (!isActive || activeParts.length === 0) {
    const standbyParts: Record<string, ThermalPartState> = {};
    for (const part of activeParts) {
      const props = resolvePartThermalProperties(part, overrides[part.id]);
      standbyParts[part.id] = {
        partId: part.id,
        partName: part.name,
        heat: 0,
        temperatureC: AMBIENT_TEMP_C,
        conductivity: props.conductivity,
        dissipationRate: props.dissipationRate,
        heatFluxW: 0,
        isHotspot: false,
        colorHex: sampleThermalIronbowHex(0),
      };
    }

    return {
      active: false,
      ambientTempC: AMBIENT_TEMP_C,
      peakTempC: AMBIENT_TEMP_C,
      avgTempC: AMBIENT_TEMP_C,
      totalDissipationW: 0,
      coolingEfficiencyPct: 100,
      thermalStatus: 'STANDBY',
      parts: standbyParts,
      hotspots: [],
    };
  }

  const speedKmh = clamp(config.speedKmh, 0, 380);
  const speedNorm = clamp(speedKmh / 340, 0.08, 1.15);
  const stressNorm = clamp(config.stressLevel, 0.1, 1);

  // Aerodynamic stagnation heat scales with velocity^1.35 + structural stress
  const speedDrive = clamp(Math.pow(speedNorm, 1.35) * 0.72 + stressNorm * 0.34, 0.12, 1.08);

  // Step 1: Intrinsic heat generation per part
  const meta = activeParts.map((part, idx) => {
    const ov = overrides[part.id];
    const props = resolvePartThermalProperties(part, ov);
    const pos: Vec3Tuple = [
      part.position[0] + (ov?.customOffset?.[0] ?? 0),
      part.position[1] + (ov?.customOffset?.[1] ?? 0),
      part.position[2] + (ov?.customOffset?.[2] ?? 0),
    ];

    // Slight positional gradient + subtle oscillation
    const positionalBias = clamp(Math.hypot(pos[0], pos[1], pos[2]) * 0.035, 0, 0.09);
    const dynamicFlutter = Math.sin(elapsedSec * 2.6 + idx * 1.17) * 0.02 * speedNorm;
    const rawHeat = clamp(
      speedDrive * (props.heatSourceWeight * 0.94 + positionalBias) + dynamicFlutter,
      0.06,
      0.98
    );

    return {
      part,
      pos,
      props,
      rawHeat,
      conductedHeat: rawHeat,
    };
  });

  // Step 2: Localized inter-part conductive heat transfer & heatsink convective cooling
  const sigmaSq = 0.68 * 0.68;
  for (let i = 0; i < meta.length; i++) {
    const a = meta[i];
    let deltaConduction = 0;
    let totalWeight = 0;

    for (let j = 0; j < meta.length; j++) {
      if (i === j) continue;
      const b = meta[j];
      const dx = a.pos[0] - b.pos[0];
      const dy = a.pos[1] - b.pos[1];
      const dz = a.pos[2] - b.pos[2];
      const distSq = dx * dx + dy * dy + dz * dz;
      const spatialKernel = Math.exp(-distSq / (2 * sigmaSq));
      const pairConductivity = (a.props.conductivity + b.props.conductivity) * 0.5;
      const coupling = spatialKernel * pairConductivity * 0.24;
      deltaConduction += (b.rawHeat - a.rawHeat) * coupling;
      totalWeight += coupling;
    }

    const normalizedTransfer =
      totalWeight > 0 ? deltaConduction / Math.max(1, totalWeight * 1.35) : 0;

    // Convective heat dissipation cools high-airflow/heatsink parts proportionally to speed
    const convectiveCooling =
      a.props.dissipationRate * (0.16 + speedNorm * 0.14) * a.rawHeat;

    a.conductedHeat = clamp(a.rawHeat + normalizedTransfer - convectiveCooling, 0.05, 0.98);
  }

  // Step 3: Build part thermal states & extract top 4 hotspots
  const partMap: Record<string, ThermalPartState> = {};
  const ranked: ThermalHotspot[] = [];
  let sumTemp = 0;
  let peakTempC = AMBIENT_TEMP_C;
  let totalDissipationW = 0;
  let totalGeneratedW = 0;

  for (const item of meta) {
    const heat = Number(item.conductedHeat.toFixed(4));
    const temperatureC = Math.round(AMBIENT_TEMP_C + Math.pow(heat, 1.15) * 785);
    const scaleVolume =
      Math.max(0.08, item.part.scale[0] * item.part.scale[1] * item.part.scale[2]);
    const areaFactor = clamp(Math.pow(scaleVolume, 0.45), 0.35, 3.2);
    const heatFluxW = Number(
      (
        (temperatureC - AMBIENT_TEMP_C) *
        (0.18 + item.props.dissipationRate * 0.65) *
        (0.55 + item.props.conductivity * 0.6) *
        areaFactor
      ).toFixed(1)
    );
    const generatedW = Number(
      ((temperatureC - AMBIENT_TEMP_C) * 0.58 * areaFactor).toFixed(1)
    );
    const colorHex = sampleThermalIronbowHex(heat);

    totalDissipationW += heatFluxW;
    totalGeneratedW += Math.max(generatedW, heatFluxW);
    sumTemp += temperatureC;
    if (temperatureC > peakTempC) peakTempC = temperatureC;

    partMap[item.part.id] = {
      partId: item.part.id,
      partName: item.part.name,
      heat,
      temperatureC,
      conductivity: Number(item.props.conductivity.toFixed(2)),
      dissipationRate: Number(item.props.dissipationRate.toFixed(2)),
      heatFluxW,
      isHotspot: false,
      colorHex,
    };

    ranked.push({
      partId: item.part.id,
      partName: item.part.name,
      temperatureC,
      heat,
      heatFluxW,
      position: item.pos,
      colorHex,
    });
  }

  ranked.sort((a, b) => b.temperatureC - a.temperatureC || b.heat - a.heat);
  const hotspots = ranked.slice(0, 4);
  for (const spot of hotspots) {
    if (partMap[spot.partId]) {
      partMap[spot.partId].isHotspot = true;
    }
  }

  const avgTempC = Math.round(sumTemp / activeParts.length);
  const coolingEfficiencyPct = Math.round(
    clamp((totalDissipationW / Math.max(1, totalGeneratedW)) * 100, 18, 98)
  );
  const thermalStatus: ThermalStatusLevel =
    peakTempC >= 540 ? 'CRITICAL' : peakTempC >= 320 ? 'ELEVATED' : 'NOMINAL';

  return {
    active: true,
    ambientTempC: AMBIENT_TEMP_C,
    peakTempC,
    avgTempC,
    totalDissipationW: Math.round(totalDissipationW),
    coolingEfficiencyPct,
    thermalStatus,
    parts: partMap,
    hotspots,
  };
}
