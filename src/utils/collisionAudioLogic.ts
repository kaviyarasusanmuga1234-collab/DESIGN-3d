import type { BlueprintPart, PartOverride } from '../types/hololab';

export type AcousticMaterialType = 'metal' | 'carbon' | 'plastic' | 'glass' | 'pcb';

export type CollisionSoundClass =
  | 'metallic_clink'
  | 'carbon_clack'
  | 'plastic_thud'
  | 'glass_chime'
  | 'composite_knock';

export interface CollisionPartialSpec {
  ratio: number;
  gain: number;
  decaySec: number;
  waveform: 'sine' | 'triangle';
}

export interface CollisionNoiseBurstSpec {
  gain: number;
  filterFreqHz: number;
  filterQ: number;
  durationSec: number;
}

export interface CollisionSoundRecipe {
  soundClass: CollisionSoundClass;
  materialA: AcousticMaterialType;
  materialB: AcousticMaterialType;
  intensity: number; // 0.15..1.0
  fundamentalHz: number;
  pitchDropRatio: number; // < 1 for soft thuds, ~1 for rigid metal/glass clinks
  partials: CollisionPartialSpec[];
  noiseBurst: CollisionNoiseBurstSpec;
  ringDurationSec: number;
}

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

/**
 * Classifies a 3D blueprint part into its physical acoustic material family
 * (metal, carbon fiber, plastic/polymer, glass, or PCB), respecting live user
 * finish overrides from the Edit tab.
 */
export function classifyPartAcousticMaterial(
  part: BlueprintPart,
  override?: PartOverride
): AcousticMaterialType {
  if (override?.finish) {
    switch (override.finish) {
      case 'titanium':
      case 'starkGold':
      case 'crimsonAlloy':
      case 'copperCoil':
        return 'metal';
      case 'matteCarbon':
        return 'carbon';
      case 'opticalGlass':
      case 'obsidianGlass':
      case 'holoCyan':
        return 'glass';
      case 'pcbEmerald':
        return 'pcb';
    }
  }

  const hay = `${part.name} ${part.specs} ${part.category} ${part.shape} ${part.textureType ?? ''}`.toLowerCase();

  if (
    part.textureType === 'carbon' ||
    /carbon|kevlar|graphite|spoiler|aero wing|composite/.test(hay)
  ) {
    return 'carbon';
  }

  if (
    part.textureType === 'oledScreen' ||
    part.textureType === 'tvScreen' ||
    (part.opacity !== undefined && part.opacity < 0.72) ||
    /glass|crystal|sapphire|ceramic|visor|lens|optic|display|screen|headlight/.test(hay)
  ) {
    return 'glass';
  }

  if (
    part.textureType === 'pcb' ||
    /pcb|circuit|motherboard|logic board|mainboard|t-con|icchip|soc|chip/.test(hay)
  ) {
    return 'pcb';
  }

  const effectiveMetalness = override?.metalness ?? part.metalness;
  if (
    effectiveMetalness >= 0.68 ||
    /titanium|steel|aluminum|alloy|copper|gold|chrome|iron|brass|nickel|bolt|nut|screw|gear|brake|engine|turbine|coil|heatsink|reactor|strut/.test(
      hay
    )
  ) {
    return 'metal';
  }

  return 'plastic';
}

/**
 * Maps a colliding pair of acoustic materials into a distinct physical sound class.
 */
export function resolveCollisionSoundClass(
  materialA: AcousticMaterialType,
  materialB: AcousticMaterialType
): CollisionSoundClass {
  const pair = [materialA, materialB];
  const has = (m: AcousticMaterialType) => pair.includes(m);
  const both = (m: AcousticMaterialType) => materialA === m && materialB === m;

  if (both('metal')) return 'metallic_clink';
  if (both('glass') || (has('glass') && has('metal'))) return 'glass_chime';
  if (both('carbon') || (has('carbon') && (has('metal') || has('glass')))) {
    return 'carbon_clack';
  }
  if (both('plastic') || (has('plastic') && has('pcb')) || both('pcb')) {
    return 'plastic_thud';
  }
  if (has('carbon') && (has('plastic') || has('pcb'))) {
    return 'carbon_clack';
  }
  // Mixed metal + plastic/pcb or glass + plastic -> hybrid damped knock
  return 'composite_knock';
}

/**
 * Synthesizes deterministic modal Web Audio parameters (oscillator partials, pitch glide,
 * decay time, and bandpass impact transient noise) tailored to the colliding material pair,
 * relative impact velocity, and part masses.
 */
export function computeCollisionSoundRecipe(params: {
  materialA: AcousticMaterialType;
  materialB: AcousticMaterialType;
  impactSpeed: number;
  massA?: number;
  massB?: number;
}): CollisionSoundRecipe {
  const { materialA, materialB } = params;
  const intensity = clamp(params.impactSpeed / 2.6, 0.16, 1.0);
  const avgMass = clamp(((params.massA ?? 1.2) + (params.massB ?? 1.2)) * 0.5, 0.45, 3.8);
  // Lighter parts (e.g. bolts/screws) resonate higher; heavy chassis/blocks resonate deeper
  const massPitchScale = clamp(1.22 - (avgMass - 0.5) * 0.16, 0.7, 1.24);
  const soundClass = resolveCollisionSoundClass(materialA, materialB);

  switch (soundClass) {
    case 'metallic_clink': {
      // Crisp high-Q inharmonic metallic clink with bright ringing overtones
      const fundamentalHz = Number(((1080 + intensity * 380) * massPitchScale).toFixed(1));
      return {
        soundClass,
        materialA,
        materialB,
        intensity,
        fundamentalHz,
        pitchDropRatio: 0.985,
        partials: [
          { ratio: 1.0, gain: 0.036 * intensity, decaySec: 0.19, waveform: 'triangle' },
          { ratio: 2.756, gain: 0.024 * intensity, decaySec: 0.14, waveform: 'sine' },
          { ratio: 5.404, gain: 0.013 * intensity, decaySec: 0.085, waveform: 'sine' },
        ],
        noiseBurst: {
          gain: 0.024 * intensity,
          filterFreqHz: 3400,
          filterQ: 4.5,
          durationSec: 0.012,
        },
        ringDurationSec: 0.21,
      };
    }

    case 'glass_chime': {
      // Pure bright crystalline glass ping/chime
      const fundamentalHz = Number(((1820 + intensity * 460) * massPitchScale).toFixed(1));
      return {
        soundClass,
        materialA,
        materialB,
        intensity,
        fundamentalHz,
        pitchDropRatio: 0.995,
        partials: [
          { ratio: 1.0, gain: 0.032 * intensity, decaySec: 0.22, waveform: 'sine' },
          { ratio: 2.32, gain: 0.02 * intensity, decaySec: 0.15, waveform: 'sine' },
          { ratio: 4.18, gain: 0.01 * intensity, decaySec: 0.09, waveform: 'sine' },
        ],
        noiseBurst: {
          gain: 0.018 * intensity,
          filterFreqHz: 4800,
          filterQ: 6.0,
          durationSec: 0.009,
        },
        ringDurationSec: 0.23,
      };
    }

    case 'carbon_clack': {
      // Dry, stiff, hollow woven-carbon fiber composite clack
      const fundamentalHz = Number(((680 + intensity * 220) * massPitchScale).toFixed(1));
      return {
        soundClass,
        materialA,
        materialB,
        intensity,
        fundamentalHz,
        pitchDropRatio: 0.86,
        partials: [
          { ratio: 1.0, gain: 0.038 * intensity, decaySec: 0.068, waveform: 'triangle' },
          { ratio: 1.58, gain: 0.022 * intensity, decaySec: 0.048, waveform: 'sine' },
          { ratio: 2.94, gain: 0.011 * intensity, decaySec: 0.032, waveform: 'sine' },
        ],
        noiseBurst: {
          gain: 0.042 * intensity,
          filterFreqHz: 1850,
          filterQ: 4.8,
          durationSec: 0.018,
        },
        ringDurationSec: 0.085,
      };
    }

    case 'plastic_thud': {
      // Damped low-mid polymer/plastic thud with rapid pitch drop & muted noise
      const fundamentalHz = Number(((235 + intensity * 75) * massPitchScale).toFixed(1));
      return {
        soundClass,
        materialA,
        materialB,
        intensity,
        fundamentalHz,
        pitchDropRatio: 0.46,
        partials: [
          { ratio: 1.0, gain: 0.056 * intensity, decaySec: 0.065, waveform: 'sine' },
          { ratio: 1.44, gain: 0.022 * intensity, decaySec: 0.038, waveform: 'triangle' },
        ],
        noiseBurst: {
          gain: 0.048 * intensity,
          filterFreqHz: 520,
          filterQ: 1.4,
          durationSec: 0.028,
        },
        ringDurationSec: 0.078,
      };
    }

    case 'composite_knock': {
      // Muffled hybrid knock when rigid metal meets damped plastic/PCB
      const fundamentalHz = Number(((460 + intensity * 145) * massPitchScale).toFixed(1));
      return {
        soundClass,
        materialA,
        materialB,
        intensity,
        fundamentalHz,
        pitchDropRatio: 0.68,
        partials: [
          { ratio: 1.0, gain: 0.044 * intensity, decaySec: 0.088, waveform: 'triangle' },
          { ratio: 2.15, gain: 0.02 * intensity, decaySec: 0.055, waveform: 'sine' },
        ],
        noiseBurst: {
          gain: 0.035 * intensity,
          filterFreqHz: 1120,
          filterQ: 2.4,
          durationSec: 0.022,
        },
        ringDurationSec: 0.1,
      };
    }
  }
}
