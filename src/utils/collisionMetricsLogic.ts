import type { AcousticMaterialType } from './collisionAudioLogic';

export type ImpactIntensityLevel = 'Idle' | 'Low' | 'Moderate' | 'High' | 'Critical';

export interface CollisionImpactSample {
  timestampSec: number;
  forceN: number;
  impactSpeed: number;
  impulse: number;
  partAId: string;
  partBId: string;
  materialA: AcousticMaterialType;
  materialB: AcousticMaterialType;
}

export interface CollisionImpactMetrics {
  /** Composite real-time impact intensity score (0..100) combining force and frequency. */
  impactIntensity: number;
  /** Peak impact intensity reached since last reset (0..100). */
  peakIntensity: number;
  /** Human-readable severity tier paired with visual accents (never color-only). */
  intensityLevel: ImpactIntensityLevel;
  /** Smoothed real-time collision force in Newtons (decays smoothly between hits). */
  rollingForceN: number;
  /** Force of the most recent collision event in Newtons. */
  lastForceN: number;
  /** Average collision force across recent collisions inside the sliding window (N). */
  avgForceN: number;
  /** Peak recorded single-collision force since last reset (N). */
  peakForceN: number;
  /** Rolling collision frequency in collisions per second (Hz) over the sliding window. */
  frequencyHz: number;
  /** Peak rolling frequency recorded since last reset (Hz). */
  peakFrequencyHz: number;
  /** Cumulative count of collisions since gravity activation or reset. */
  totalCollisions: number;
  /** Number of collisions inside the active sliding window. */
  recentCollisions: number;
  /** Last colliding material pair label, e.g. "Metal / Glass". */
  lastMaterialPair: string | null;
  /** Recent intensity samples (0..100) for compact real-time trend display. */
  intensityHistory: number[];
}

export interface CollisionMetricsTracker {
  windowSec: number;
  samples: CollisionImpactSample[];
  rollingForceN: number;
  lastForceN: number;
  peakForceN: number;
  peakFrequencyHz: number;
  peakIntensity: number;
  totalCollisions: number;
  lastMaterialPair: string | null;
  intensityHistory: number[];
  lastHistoryPushSec: number;
}

/** Nominal rigid-body elastic contact interval (15 ms) converting impulse (N·s) to Newtons. */
export const NOMINAL_CONTACT_DURATION_SEC = 0.015;
/** Rolling window duration for live frequency (collisions/sec). */
export const DEFAULT_FREQUENCY_WINDOW_SEC = 3.0;
/** Number of bars/points retained in the live intensity history sparkline. */
export const INTENSITY_HISTORY_LENGTH = 16;

const FORCE_FULL_SCALE_N = 220;
const FREQUENCY_FULL_SCALE_HZ = 6.0;
const FORCE_DECAY_RATE = 1.65; // exponential decay constant (s^-1)

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

function formatMaterialLabel(mat: AcousticMaterialType): string {
  switch (mat) {
    case 'metal':
      return 'Metal';
    case 'carbon':
      return 'Carbon';
    case 'plastic':
      return 'Polymer';
    case 'glass':
      return 'Glass';
    case 'pcb':
      return 'PCB';
  }
}

/**
 * Converts a rigid-body impulse (N·s) and relative impact speed into an instantaneous
 * impact force estimate in Newtons (F = J / Δt_contact).
 */
export function computeCollisionForceNewtons(
  impulse: number,
  impactSpeed: number,
  contactDurationSec = NOMINAL_CONTACT_DURATION_SEC
): number {
  const safeImpulse = Math.max(0, Number.isFinite(impulse) ? impulse : 0);
  const safeSpeed = Math.max(0, Number.isFinite(impactSpeed) ? impactSpeed : 0);
  const safeDuration = Math.max(0.004, contactDurationSec);
  // Use Newtonian impulse/dt, with a minor floor from impact speed if impulse is tiny
  const rawForce = safeImpulse / safeDuration;
  const fallbackForce = safeSpeed * 18;
  const effective = rawForce > 0 ? rawForce : fallbackForce;
  return Number(clamp(effective, 0, 2500).toFixed(1));
}

/**
 * Maps a 0..100 impact intensity score to an explicit severity tier.
 */
export function classifyImpactIntensityLevel(intensity: number): ImpactIntensityLevel {
  const score = clamp(Math.round(intensity), 0, 100);
  if (score <= 0) return 'Idle';
  if (score < 30) return 'Low';
  if (score < 60) return 'Moderate';
  if (score < 85) return 'High';
  return 'Critical';
}

/**
 * Combines real-time collision force (Newtons) and collision frequency (Hz)
 * into a calibrated 0..100 Impact Intensity index.
 */
export function computeImpactIntensityScore(
  rollingForceN: number,
  frequencyHz: number
): number {
  const safeForce = Math.max(0, Number.isFinite(rollingForceN) ? rollingForceN : 0);
  const safeFreq = Math.max(0, Number.isFinite(frequencyHz) ? frequencyHz : 0);
  if (safeForce < 0.5 && safeFreq < 0.01) return 0;

  // Mild concave response curve so gentle taps register cleanly while heavy clusters hit 85-100
  const forceNorm = clamp(Math.pow(safeForce / FORCE_FULL_SCALE_N, 0.85), 0, 1);
  const freqNorm = clamp(Math.pow(safeFreq / FREQUENCY_FULL_SCALE_HZ, 0.85), 0, 1);
  const combined = (forceNorm * 0.62 + freqNorm * 0.38) * 100;
  return Math.round(clamp(combined, 1, 100));
}

export const EMPTY_COLLISION_METRICS: CollisionImpactMetrics = {
  impactIntensity: 0,
  peakIntensity: 0,
  intensityLevel: 'Idle',
  rollingForceN: 0,
  lastForceN: 0,
  avgForceN: 0,
  peakForceN: 0,
  frequencyHz: 0,
  peakFrequencyHz: 0,
  totalCollisions: 0,
  recentCollisions: 0,
  lastMaterialPair: null,
  intensityHistory: Array(INTENSITY_HISTORY_LENGTH).fill(0),
};

export function createCollisionMetricsTracker(
  windowSec = DEFAULT_FREQUENCY_WINDOW_SEC
): CollisionMetricsTracker {
  return {
    windowSec: Math.max(0.5, windowSec),
    samples: [],
    rollingForceN: 0,
    lastForceN: 0,
    peakForceN: 0,
    peakFrequencyHz: 0,
    peakIntensity: 0,
    totalCollisions: 0,
    lastMaterialPair: null,
    intensityHistory: Array(INTENSITY_HISTORY_LENGTH).fill(0),
    lastHistoryPushSec: -1,
  };
}

export function resetCollisionMetricsTracker(tracker: CollisionMetricsTracker): void {
  tracker.samples = [];
  tracker.rollingForceN = 0;
  tracker.lastForceN = 0;
  tracker.peakForceN = 0;
  tracker.peakFrequencyHz = 0;
  tracker.peakIntensity = 0;
  tracker.totalCollisions = 0;
  tracker.lastMaterialPair = null;
  tracker.intensityHistory = Array(INTENSITY_HISTORY_LENGTH).fill(0);
  tracker.lastHistoryPushSec = -1;
}

export interface RecordCollisionInput {
  timestampSec: number;
  impulse: number;
  impactSpeed: number;
  partAId: string;
  partBId: string;
  materialA: AcousticMaterialType;
  materialB: AcousticMaterialType;
}

/**
 * Records a single inter-part collision event into the tracker and returns its computed force (N).
 */
export function recordCollisionSample(
  tracker: CollisionMetricsTracker,
  input: RecordCollisionInput
): number {
  const forceN = computeCollisionForceNewtons(input.impulse, input.impactSpeed);
  tracker.totalCollisions += 1;
  tracker.lastForceN = forceN;
  if (forceN > tracker.peakForceN) {
    tracker.peakForceN = forceN;
  }

  // Blend incoming impact into rolling force so rapid repeated hits accumulate intensity
  tracker.rollingForceN = clamp(
    Math.max(forceN, tracker.rollingForceN * 0.68 + forceN * 0.58),
    0,
    2500
  );

  tracker.samples.push({
    timestampSec: input.timestampSec,
    forceN,
    impactSpeed: input.impactSpeed,
    impulse: input.impulse,
    partAId: input.partAId,
    partBId: input.partBId,
    materialA: input.materialA,
    materialB: input.materialB,
  });

  const labelA = formatMaterialLabel(input.materialA);
  const labelB = formatMaterialLabel(input.materialB);
  tracker.lastMaterialPair = labelA === labelB ? `${labelA} / ${labelB}` : `${labelA} / ${labelB}`;

  return forceN;
}

/**
 * Advances the sliding window and exponential force decay by dt seconds, then produces
 * an immutable telemetry snapshot ready for UI consumption.
 */
export function stepCollisionMetrics(
  tracker: CollisionMetricsTracker,
  nowSec: number,
  dtSec: number
): CollisionImpactMetrics {
  const safeDt = clamp(dtSec, 0, 0.5);
  const cutoff = nowSec - tracker.windowSec;

  // Prune expired samples outside the sliding frequency window
  if (tracker.samples.length > 0 && tracker.samples[0].timestampSec < cutoff) {
    let firstValid = 0;
    while (
      firstValid < tracker.samples.length &&
      tracker.samples[firstValid].timestampSec < cutoff
    ) {
      firstValid += 1;
    }
    if (firstValid > 0) {
      tracker.samples.splice(0, firstValid);
    }
  }

  // Smooth exponential decay of active force between impacts
  if (safeDt > 0 && tracker.rollingForceN > 0) {
    tracker.rollingForceN *= Math.exp(-FORCE_DECAY_RATE * safeDt);
    if (tracker.rollingForceN < 0.4) {
      tracker.rollingForceN = 0;
    }
  }

  const recentCollisions = tracker.samples.length;
  const frequencyHz = Number((recentCollisions / tracker.windowSec).toFixed(2));
  if (frequencyHz > tracker.peakFrequencyHz) {
    tracker.peakFrequencyHz = frequencyHz;
  }

  let avgForceN = 0;
  if (recentCollisions > 0) {
    let sum = 0;
    for (let i = 0; i < recentCollisions; i++) {
      sum += tracker.samples[i].forceN;
    }
    avgForceN = Number((sum / recentCollisions).toFixed(1));
  }

  const rollingForceRounded = Number(tracker.rollingForceN.toFixed(1));
  const impactIntensity = computeImpactIntensityScore(rollingForceRounded, frequencyHz);
  if (impactIntensity > tracker.peakIntensity) {
    tracker.peakIntensity = impactIntensity;
  }

  // Push sparkline history sample at ~4 Hz (every 0.25s)
  if (tracker.lastHistoryPushSec < 0 || nowSec - tracker.lastHistoryPushSec >= 0.25) {
    tracker.lastHistoryPushSec = nowSec;
    tracker.intensityHistory.push(impactIntensity);
    if (tracker.intensityHistory.length > INTENSITY_HISTORY_LENGTH) {
      tracker.intensityHistory.shift();
    }
  }

  return {
    impactIntensity,
    peakIntensity: tracker.peakIntensity,
    intensityLevel: classifyImpactIntensityLevel(impactIntensity),
    rollingForceN: rollingForceRounded,
    lastForceN: Number(tracker.lastForceN.toFixed(1)),
    avgForceN,
    peakForceN: Number(tracker.peakForceN.toFixed(1)),
    frequencyHz,
    peakFrequencyHz: Number(tracker.peakFrequencyHz.toFixed(2)),
    totalCollisions: tracker.totalCollisions,
    recentCollisions,
    lastMaterialPair: tracker.lastMaterialPair,
    intensityHistory: [...tracker.intensityHistory],
  };
}
