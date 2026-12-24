import type {
  BlueprintModel,
  BlueprintPart,
  SimulationConfig,
  SimulationMode,
} from '../types/hololab';

export interface PartStressState {
  partId: string;
  partName: string;
  stress: number; // 0..1
  temperatureC: number;
  fractured: boolean;
}

export interface CircuitBusLink {
  fromPartId: string;
  toPartId: string;
  busName: string;
  frequencyMhz: number;
  voltageV: number;
  color: string;
}

export interface SimulationTelemetry {
  mode: SimulationMode;
  headline: string;
  speedKmh: number;
  dragCoefficient: number;
  dragForceN: number;
  downforceN: number;
  rpm: number;
  gear: number;
  structuralIntegrityPct: number;
  peakTempC: number;
  failureWarning: string | null;
  partStressMap: Record<string, PartStressState>;
  fracturedPartIds: string[];
  circuitLinks: CircuitBusLink[];
  processorClockGhz: number;
  busVoltageV: number;
  powerDrawW: number;
  signalIntegrityPct: number;
}

export const DEFAULT_SIMULATION_CONFIG: SimulationConfig = {
  mode: 'none',
  speedKmh: 160,
  stressLevel: 0.55,
  circuitLoad: 0.72,
  thermalOverlay: false,
};

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

export function isElectronicPart(part: BlueprintPart): boolean {
  const hay = `${part.id} ${part.name} ${part.category} ${part.shape}`.toLowerCase();
  return /chip|soc|cpu|pcb|circuit|board|battery|power|oled|screen|display|tv|camera|sensor|coil|usb|speaker|core|reactor|t-con|mainboard/.test(
    hay
  );
}

export function isVehicleLikeModel(model: BlueprintModel): boolean {
  const hay = `${model.name} ${model.category} ${model.parts.map((p) => p.shape).join(' ')}`.toLowerCase();
  return /car|audi|ferrari|porsche|tesla|bmw|truck|bike|vehicle|carchassis|wheel|engineblock|spoiler/.test(
    hay
  );
}

/**
 * Classifies key functional circuit nodes (power source, main processor/PCB, peripherals)
 * and builds realistic 3D electrical signal links for the Chip / Circuit Test simulation.
 */
export function buildCircuitBusLinks(model: BlueprintModel): CircuitBusLink[] {
  const parts = model.parts;
  if (parts.length < 2) return [];

  const findFirst = (pattern: RegExp, excludeIds: Set<string>): BlueprintPart | undefined =>
    parts.find(
      (p) =>
        !excludeIds.has(p.id) &&
        pattern.test(`${p.id} ${p.name} ${p.category} ${p.shape}`.toLowerCase())
    );

  const used = new Set<string>();
  const processor =
    findFirst(/icchip|soc|cpu|processor|circuitboard|motherboard|logic|mainboard|t-con|ecu|core|reactor/, used) ??
    parts[0];
  used.add(processor.id);

  const power =
    findFirst(/battery|power|psu|cell|coil|engine|motor|generator/, used) ??
    parts.find((p) => p.id !== processor.id);
  if (power) used.add(power.id);

  const links: CircuitBusLink[] = [];

  if (power && power.id !== processor.id) {
    links.push({
      fromPartId: power.id,
      toPartId: processor.id,
      busName: 'PMIC Power Rail',
      frequencyMhz: 120,
      voltageV: 3.85,
      color: '#f59e0b',
    });
  }

  // Connect processor to up to 6 key functional peripherals (display, camera, ports, heatsink, actuators, buttons)
  const peripheralCandidates = parts.filter((p) => !used.has(p.id));
  const rankedPeripherals = [...peripheralCandidates].sort((a, b) => {
    const score = (p: BlueprintPart) => {
      const h = `${p.name} ${p.shape} ${p.category}`.toLowerCase();
      if (/display|screen|tv|oled|camera|sensor|usb|port|button|speaker|headlight|fan|turbine/.test(h)) {
        return 3;
      }
      if (/heatsink|coil|motor|wheel|gear/.test(h)) return 2;
      if (/bolt|nut|screw/.test(h)) return 0;
      return 1;
    };
    return score(b) - score(a);
  });

  const busColors = ['#38bdf8', '#22d3ee', '#34d399', '#a78bfa', '#f472b6', '#fbbf24'];
  const maxPeripherals = Math.min(6, rankedPeripherals.length);
  for (let i = 0; i < maxPeripherals; i++) {
    const target = rankedPeripherals[i];
    const h = `${target.name} ${target.shape}`.toLowerCase();
    const busName = /display|screen|tv|oled/.test(h)
      ? 'MIPI DSI / Display'
      : /camera|sensor/.test(h)
        ? 'MIPI CSI-2 Optic'
        : /usb|port/.test(h)
          ? 'USB-PD / High-Speed I/O'
          : /button|switch/.test(h)
            ? 'GPIO Interrupt'
            : /speaker|audio/.test(h)
              ? 'I2S Audio Bus'
              : 'CAN / Telemetry Bus';
    links.push({
      fromPartId: processor.id,
      toPartId: target.id,
      busName,
      frequencyMhz: 480 + i * 240,
      voltageV: 1.8,
      color: busColors[i % busColors.length],
    });
  }

  return links;
}

/**
 * Computes real-time deterministic engineering telemetry for City Drive,
 * Aerodynamic Airflow CFD, High-Speed Structural Damage, and Chip Circuit Tests.
 */
export function computeSimulationTelemetry(
  model: BlueprintModel,
  config: SimulationConfig,
  elapsedSec = 0
): SimulationTelemetry {
  const speedKmh = clamp(config.speedKmh, 0, 380);
  const speedMs = speedKmh / 3.6;
  const stressInput = clamp(config.stressLevel, 0, 1);
  const circuitLoad = clamp(config.circuitLoad, 0.1, 1);

  const vehicle = isVehicleLikeModel(model);
  // Estimate drag coefficient from vehicle vs electronic/industrial silhouette
  const dragCoefficient = vehicle ? 0.28 : 0.44;
  const frontalAreaM2 = vehicle ? 2.08 : 0.42;
  const airDensity = 1.225;
  const dragForceN = Math.round(0.5 * airDensity * speedMs * speedMs * dragCoefficient * frontalAreaM2);
  const downforceN = Math.round(dragForceN * (vehicle ? 1.45 : 0.35));

  // Transmission gear & engine RPM for city drive
  const gear =
    speedKmh < 35
      ? 1
      : speedKmh < 70
        ? 2
        : speedKmh < 115
          ? 3
          : speedKmh < 165
            ? 4
            : speedKmh < 220
              ? 5
              : speedKmh < 280
                ? 6
                : 7;
  const gearRatios = [3.6, 2.4, 1.75, 1.32, 1.04, 0.85, 0.72];
  const baseRpm = 950 + speedKmh * 34 * (gearRatios[gear - 1] ?? 1) * 0.42;
  const rpm = Math.round(clamp(baseRpm + Math.sin(elapsedSec * 5) * 45, 850, 8800));

  // Per-part structural stress & thermal distribution
  const partStressMap: Record<string, PartStressState> = {};
  const fracturedPartIds: string[] = [];
  let peakTempC = 34;
  let totalStress = 0;

  const speedFactor = clamp(speedKmh / 340, 0, 1.15);
  const effectiveDamageDrive =
    config.mode === 'damage_test'
      ? clamp(speedFactor * 0.72 + stressInput * 0.48, 0, 1.25)
      : config.mode === 'airflow'
        ? clamp(speedFactor * 0.45, 0, 0.65)
        : config.mode === 'city_drive'
          ? clamp(speedFactor * 0.32, 0, 0.45)
          : config.mode === 'chip_test'
            ? clamp(circuitLoad * 0.55, 0.1, 0.75)
            : 0;

  model.parts.forEach((part, idx) => {
    const h = `${part.name} ${part.shape} ${part.category}`.toLowerCase();
    // Outer exposed panels, wings, glass, brakes, fasteners, and high-power cores take higher thermal/aero load
    let exposureWeight = 0.72;
    if (/spoiler|glass|headlight|faceplate|display|screen|tv|brake|wheel|turbine|fan/.test(h)) {
      exposureWeight = 1.18;
    } else if (/engine|core|icchip|soc|circuit|battery|heatsink/.test(h)) {
      exposureWeight = 1.08;
    } else if (/bolt|nut|screw/.test(h)) {
      exposureWeight = 0.96;
    }

    const spatialExposure = clamp(
      Math.hypot(part.position[0], part.position[1], part.position[2]) * 0.12,
      0,
      0.24
    );
    const waveJitter =
      config.mode === 'damage_test' ? Math.sin(elapsedSec * 7 + idx * 1.3) * 0.04 : 0;

    const rawStress = clamp(
      effectiveDamageDrive * exposureWeight + spatialExposure * effectiveDamageDrive + waveJitter,
      0,
      1
    );

    const tempC = Math.round(
      32 + rawStress * (config.mode === 'chip_test' ? 68 : 740) + (idx % 3) * 4
    );
    if (tempC > peakTempC) peakTempC = tempC;

    const fractured =
      config.mode === 'damage_test' &&
      rawStress >= 0.82 &&
      (speedKmh >= 220 || stressInput >= 0.72);
    if (fractured) {
      fracturedPartIds.push(part.id);
    }

    totalStress += rawStress;
    partStressMap[part.id] = {
      partId: part.id,
      partName: part.name,
      stress: Number(rawStress.toFixed(3)),
      temperatureC: tempC,
      fractured,
    };
  });

  const avgStress = model.parts.length > 0 ? totalStress / model.parts.length : 0;
  const structuralIntegrityPct = Math.round(
    clamp(100 - avgStress * 62 - fracturedPartIds.length * 4.5, 14, 100)
  );

  let failureWarning: string | null = null;
  if (config.mode === 'damage_test') {
    if (fracturedPartIds.length > 0) {
      const firstPart = partStressMap[fracturedPartIds[0]]?.partName ?? 'Outer assembly';
      failureWarning = `Critical shear on ${firstPart} (${fracturedPartIds.length} component${fracturedPartIds.length === 1 ? '' : 's'} destabilized)`;
    } else if (peakTempC > 420) {
      failureWarning = `Elevated thermal load (${peakTempC}°C) — approaching yield threshold`;
    }
  } else if (config.mode === 'chip_test' && peakTempC > 82) {
    failureWarning = `Thermal throttling detected on silicon die (${peakTempC}°C)`;
  }

  const circuitLinks = buildCircuitBusLinks(model);
  const processorClockGhz = Number((1.4 + circuitLoad * 2.4).toFixed(2));
  const busVoltageV = Number((1.15 + circuitLoad * 0.35).toFixed(2));
  const powerDrawW = Number((2.8 + circuitLoad * 18.5 + model.parts.length * 0.35).toFixed(1));
  const signalIntegrityPct = Math.round(clamp(99.6 - circuitLoad * 4.2, 88, 100));

  const headline =
    config.mode === 'city_drive'
      ? `City Highway Drive · ${Math.round(speedKmh)} km/h`
      : config.mode === 'airflow'
        ? `CFD Wind Tunnel · Cd ${dragCoefficient.toFixed(2)}`
        : config.mode === 'damage_test'
          ? `High-Speed Stress · ${structuralIntegrityPct}% Integrity`
          : config.mode === 'chip_test'
            ? `Chip & Bus Test · ${processorClockGhz} GHz`
            : 'Standby';

  return {
    mode: config.mode,
    headline,
    speedKmh: Math.round(speedKmh),
    dragCoefficient,
    dragForceN,
    downforceN,
    rpm,
    gear,
    structuralIntegrityPct,
    peakTempC,
    failureWarning,
    partStressMap,
    fracturedPartIds,
    circuitLinks,
    processorClockGhz,
    busVoltageV,
    powerDrawW,
    signalIntegrityPct,
  };
}
