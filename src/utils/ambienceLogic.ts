import type {
  BlueprintModel,
  ObjectActionType,
  RenderMode,
} from '../types/hololab';

export type ComplexityTier = 'minimal' | 'moderate' | 'complex' | 'dense';

export interface ModelComplexityMetrics {
  score: number; // 0..1 normalized complexity
  tier: ComplexityTier;
  partCount: number;
  uniqueShapeCount: number;
  activeSubsystemCount: number;
}

export interface AmbienceStateInput {
  complexityScore: number;
  action: ObjectActionType;
  explodeLevel: number;
  renderMode: RenderMode;
  wearMode: boolean;
  removedPartCount: number;
  isGenerating: boolean;
  isRedesigning: boolean;
  voiceActive: boolean;
}

export interface AmbienceAcousticProfile {
  baseFreqHz: number;
  harmonicFreqHz: number;
  shimmerFreqHz: number;
  filterCutoffHz: number;
  filterQ: number;
  lfoRateHz: number;
  lfoDepthHz: number;
  droneGain: number;
  harmonicGain: number;
  shimmerGain: number;
  noiseGain: number;
  noiseBandFreqHz: number;
  modeKey: 'idle' | 'activate' | 'scan' | 'assembly' | 'fabricating' | 'editing';
}

export type MicroSfxKind =
  | 'select'
  | 'hover'
  | 'move'
  | 'remove'
  | 'attach'
  | 'edit'
  | 'capture';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Computes a deterministic 0..1 structural complexity score for a 3D blueprint model
 * based on part count, geometric diversity, and animated/emissive subsystems.
 */
export function computeModelComplexity(
  model: BlueprintModel
): ModelComplexityMetrics {
  const parts = model.parts ?? [];
  const partCount = parts.length;
  const uniqueShapes = new Set(parts.map((p) => p.shape)).size;
  const activeSubsystems = parts.filter(
    (p) =>
      (p.actionBehavior && p.actionBehavior !== 'none') ||
      Boolean(p.emissive && (p.emissiveIntensity ?? 0.5) > 0.1)
  ).length;

  // Weighted normalized structural complexity
  const countFactor = clamp((partCount - 2) / 10, 0, 1);
  const shapeFactor = clamp((uniqueShapes - 1) / 7, 0, 1);
  const activeFactor = clamp(activeSubsystems / 6, 0, 1);

  const score = Number(
    clamp(countFactor * 0.5 + shapeFactor * 0.25 + activeFactor * 0.25, 0, 1).toFixed(3)
  );

  let tier: ComplexityTier = 'minimal';
  if (score >= 0.75) tier = 'dense';
  else if (score >= 0.5) tier = 'complex';
  else if (score >= 0.25) tier = 'moderate';

  return {
    score,
    tier,
    partCount,
    uniqueShapeCount: uniqueShapes,
    activeSubsystemCount: activeSubsystems,
  };
}

/**
 * Maps current lab state (model complexity, active action, explode level, render mode,
 * AI processing, and live voice ducking) into subtle, continuous Web Audio synthesis parameters.
 */
export function computeAmbienceProfile(
  input: AmbienceStateInput
): AmbienceAcousticProfile {
  const c = clamp(input.complexityScore, 0, 1);
  const explode = clamp(input.explodeLevel, 0, 1);
  const removedBoost = clamp(input.removedPartCount * 0.08, 0, 0.35);
  const holoBoost = input.renderMode === 'hologram' ? 1 : 0;
  const wearBoost = input.wearMode ? 1 : 0;

  // Fundamental drone sits in warm low-tech register (52Hz - 68Hz)
  // More complex models sit deeper and richer with stronger harmonic overtones
  let baseFreqHz = 64 - c * 11;
  let harmonicRatio = 1.498; // Pure musical fifth
  let shimmerFreqHz = 340 + c * 165 + explode * 75 + holoBoost * 65;
  let filterCutoffHz = 280 + c * 220 + explode * 260 + holoBoost * 180;
  let filterQ = 1.1 + c * 0.9;
  let lfoRateHz = 0.22 + c * 0.14;
  let lfoDepthHz = 38 + c * 28;
  let droneGain = 0.055 + c * 0.025;
  let harmonicGain = 0.02 + c * 0.024 + removedBoost * 0.015;
  let shimmerGain = 0.008 + c * 0.014 + explode * 0.012 + holoBoost * 0.014;
  let noiseGain = 0.006 + c * 0.004 + explode * 0.005;
  let noiseBandFreqHz = 720 + c * 320 + explode * 420;
  let modeKey: AmbienceAcousticProfile['modeKey'] = 'idle';

  if (input.isGenerating) {
    modeKey = 'fabricating';
    baseFreqHz += 6;
    harmonicRatio = 1.5;
    shimmerFreqHz += 120;
    filterCutoffHz += 360;
    lfoRateHz = 2.6;
    lfoDepthHz = 140;
    droneGain += 0.018;
    shimmerGain += 0.022;
    noiseGain += 0.008;
    noiseBandFreqHz = 1350;
  } else if (input.isRedesigning) {
    modeKey = 'editing';
    baseFreqHz += 4;
    shimmerFreqHz += 95;
    filterCutoffHz += 240;
    lfoRateHz = 1.9;
    lfoDepthHz = 95;
    shimmerGain += 0.016;
  } else if (input.action === 'assembly') {
    // Rhythmic magnetic servo hum during assembly/disassembly cycle
    modeKey = 'assembly';
    baseFreqHz += 5;
    harmonicRatio = 1.334; // Perfect fourth mechanical resonance
    filterCutoffHz += 260;
    filterQ += 0.8;
    lfoRateHz = 1.4;
    lfoDepthHz = 135;
    droneGain += 0.024;
    harmonicGain += 0.018;
    noiseGain += 0.007;
    noiseBandFreqHz = 960;
  } else if (input.action === 'scan') {
    // High-precision diagnostic lidar shimmer & slow harmonic sweep
    modeKey = 'scan';
    baseFreqHz += 2;
    harmonicRatio = 2.0; // Clean octave
    shimmerFreqHz += 150;
    filterCutoffHz += 420;
    filterQ += 1.4;
    lfoRateHz = 2.1;
    lfoDepthHz = 190;
    shimmerGain += 0.024;
    noiseGain += 0.006;
    noiseBandFreqHz = 1650;
  } else if (input.action === 'activate') {
    // Energized Arc/turbine thrumming hum
    modeKey = 'activate';
    baseFreqHz += 9;
    harmonicRatio = 1.498;
    shimmerFreqHz += 90;
    filterCutoffHz += 480;
    filterQ += 1.0;
    lfoRateHz = 3.6;
    lfoDepthHz = 165;
    droneGain += 0.032;
    harmonicGain += 0.022;
    shimmerGain += 0.016;
    noiseGain += 0.009;
    noiseBandFreqHz = 1180;
  }

  if (wearBoost > 0) {
    filterCutoffHz += 110;
    shimmerGain += 0.008;
  }

  // Automatic smooth ducking when Gemini Live Voice is connected so speech stays crisp
  const duckMultiplier = input.voiceActive ? 0.38 : 1.0;

  return {
    baseFreqHz: Number(baseFreqHz.toFixed(2)),
    harmonicFreqHz: Number((baseFreqHz * harmonicRatio).toFixed(2)),
    shimmerFreqHz: Number(clamp(shimmerFreqHz, 240, 1200).toFixed(2)),
    filterCutoffHz: Number(clamp(filterCutoffHz, 180, 2200).toFixed(2)),
    filterQ: Number(clamp(filterQ, 0.7, 5.0).toFixed(2)),
    lfoRateHz: Number(clamp(lfoRateHz, 0.15, 6.0).toFixed(2)),
    lfoDepthHz: Number(clamp(lfoDepthHz, 15, 340).toFixed(2)),
    droneGain: Number((droneGain * duckMultiplier).toFixed(4)),
    harmonicGain: Number((harmonicGain * duckMultiplier).toFixed(4)),
    shimmerGain: Number((shimmerGain * duckMultiplier).toFixed(4)),
    noiseGain: Number((noiseGain * duckMultiplier).toFixed(4)),
    noiseBandFreqHz: Number(clamp(noiseBandFreqHz, 400, 2600).toFixed(2)),
    modeKey,
  };
}

/**
 * Quantizes continuous slider or pinch-drag motion into clean mechanical click detents.
 */
export function shouldTriggerDetentClick(
  prevValue: number,
  nextValue: number,
  step = 0.05
): boolean {
  if (step <= 0) return false;
  return Math.floor(prevValue / step) !== Math.floor(nextValue / step);
}

// D-minor pentatonic tech scale ratios for cohesive, pleasant UI micro-clicks
const PENTATONIC_HZ = [587.33, 698.46, 783.99, 880.0, 1046.5, 1174.66, 1396.91];

/**
 * Computes a musical, part-indexed pitch for micro-interactions so different components
 * produce distinct yet harmonious holographic clicks.
 */
export function computePartMicroPitch(
  partIndex: number,
  totalParts: number,
  kind: MicroSfxKind
): number {
  const safeTotal = Math.max(1, totalParts);
  const clampedIdx = clamp(partIndex, 0, safeTotal - 1);
  const scaleIdx = clampedIdx % PENTATONIC_HZ.length;
  const base = PENTATONIC_HZ[scaleIdx];

  switch (kind) {
    case 'hover':
      return Number((base * 1.5).toFixed(2));
    case 'select':
      return Number(base.toFixed(2));
    case 'move':
      return Number((base * 1.25).toFixed(2));
    case 'remove':
      return Number((base * 0.78).toFixed(2));
    case 'attach':
      return Number((base * 1.12).toFixed(2));
    case 'edit':
      return Number((base * 1.334).toFixed(2));
    case 'capture':
      return 1318.51; // Crisp E6 optical shutter
  }
}
