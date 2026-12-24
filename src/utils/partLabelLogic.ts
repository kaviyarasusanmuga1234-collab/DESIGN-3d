import type { BlueprintPart, PartOverride } from '../types/hololab';
import { MATERIAL_FINISH_PRESETS } from './blueprintLogic';
import { isPartRedesigned } from './analyticsLogic';

export interface ResolvedPartMaterialSpec {
  partId: string;
  partName: string;
  category: string;
  technicalSpecs: string;
  materialLabel: string;
  color: string;
  metalnessPct: number;
  roughnessPct: number;
  opacityPct: number;
  scalePct: number;
  isCustomRedesigned: boolean;
  isDetached: boolean;
}

export interface FloatingLabelLayoutInput {
  anchorX: number;
  anchorY: number;
  viewportWidth: number;
  viewportHeight: number;
  safeLeftPx: number;
  cardWidth: number;
  cardHeight: number;
}

export interface FloatingLabelLayout {
  cardX: number;
  cardY: number;
  elbowX: number;
  elbowY: number;
  attachX: number;
  attachY: number;
  placement: 'right' | 'left';
}

export function shouldShowExplodedHoverLabel(params: {
  explodeLevel: number;
  dynamicExplode?: number;
  gravityPhysics: boolean;
  isPartRemoved: boolean;
}): boolean {
  if (params.gravityPhysics) return true;
  if (params.isPartRemoved) return true;
  const effectiveExplode = Math.max(
    params.explodeLevel,
    params.dynamicExplode ?? 0
  );
  return effectiveExplode > 0.05;
}

function inferMaterialLabelFromPart(
  part: BlueprintPart,
  metalness: number,
  roughness: number,
  opacity: number,
  emissiveIntensity: number
): string {
  if (emissiveIntensity >= 0.45) {
    return 'Holographic Emitter';
  }
  if (part.textureType === 'oledScreen') {
    return 'OLED Optical Glass';
  }
  if (part.textureType === 'pcb') {
    return 'Circuit Silicon PCB';
  }
  if (part.textureType === 'carbon') {
    return 'Woven Carbon Composite';
  }
  if (opacity < 0.72) {
    return 'Optical Sapphire Glass';
  }
  if (part.shape === 'copperCoil') {
    return 'Oxygen-Free Copper';
  }
  if (part.textureType === 'brushedMetal') {
    return metalness >= 0.85 ? 'Brushed Alloy Metal' : 'Anodized Alloy';
  }
  if (metalness >= 0.88) {
    return roughness <= 0.25 ? 'Polished Titanium Alloy' : 'Machined Steel Alloy';
  }
  if (metalness >= 0.55) {
    return roughness <= 0.35 ? 'Satin Metallic Alloy' : 'Cast Industrial Alloy';
  }
  if (roughness <= 0.25) {
    return 'Tempered Ceramic Glass';
  }
  return 'Engineered Polymer';
}

export function resolvePartMaterialSpec(
  part: BlueprintPart,
  override?: PartOverride
): ResolvedPartMaterialSpec {
  const finishPreset = override?.finish
    ? MATERIAL_FINISH_PRESETS[override.finish]
    : undefined;

  const color = override?.color ?? finishPreset?.color ?? part.color;
  const metalness =
    override?.metalness ?? finishPreset?.metalness ?? part.metalness;
  const roughness =
    override?.roughness ?? finishPreset?.roughness ?? part.roughness;
  const opacity = finishPreset?.opacity ?? part.opacity ?? 1;
  const emissiveIntensity =
    override?.emissiveIntensity ??
    finishPreset?.emissiveIntensity ??
    part.emissiveIntensity ??
    0;

  const materialLabel = finishPreset
    ? finishPreset.label
    : inferMaterialLabelFromPart(
        part,
        metalness,
        roughness,
        opacity,
        emissiveIntensity
      );

  const scaleTuple = override?.scaleMultiplier ?? [1, 1, 1];
  const avgScale = (scaleTuple[0] + scaleTuple[1] + scaleTuple[2]) / 3;

  return {
    partId: part.id,
    partName: part.name,
    category: part.category || 'Component',
    technicalSpecs: part.specs || part.description,
    materialLabel,
    color,
    metalnessPct: Math.round(Math.max(0, Math.min(1, metalness)) * 100),
    roughnessPct: Math.round(Math.max(0, Math.min(1, roughness)) * 100),
    opacityPct: Math.round(Math.max(0, Math.min(1, opacity)) * 100),
    scalePct: Math.round(avgScale * 100),
    isCustomRedesigned: isPartRedesigned(part, override),
    isDetached: Boolean(override?.removed),
  };
}

export function computeFloatingLabelLayout(
  input: FloatingLabelLayoutInput
): FloatingLabelLayout {
  const margin = 14;
  const horizontalLead = 68;
  const verticalLead = 42;

  const minX = Math.max(margin, input.safeLeftPx);
  const maxX = Math.max(minX, input.viewportWidth - input.cardWidth - margin);
  const minY = margin;
  const maxY = Math.max(minY, input.viewportHeight - input.cardHeight - margin);

  const fitsRight =
    input.anchorX + horizontalLead + input.cardWidth <=
    input.viewportWidth - margin;
  const fitsLeft = input.anchorX - horizontalLead - input.cardWidth >= minX;

  const placement: 'right' | 'left' =
    fitsRight || !fitsLeft ? 'right' : 'left';

  const rawCardX =
    placement === 'right'
      ? input.anchorX + horizontalLead
      : input.anchorX - horizontalLead - input.cardWidth;
  const cardX = Math.max(minX, Math.min(maxX, rawCardX));

  const prefersAbove = input.anchorY - verticalLead - input.cardHeight >= minY;
  const rawCardY = prefersAbove
    ? input.anchorY - verticalLead - input.cardHeight * 0.6
    : input.anchorY + verticalLead - input.cardHeight * 0.2;
  const cardY = Math.max(minY, Math.min(maxY, rawCardY));

  const attachX = placement === 'right' ? cardX : cardX + input.cardWidth;
  const attachY = Math.max(
    cardY + 14,
    Math.min(cardY + input.cardHeight - 14, cardY + 22)
  );

  const elbowX =
    placement === 'right'
      ? Math.max(input.anchorX + 20, attachX - 24)
      : Math.min(input.anchorX - 20, attachX + 24);
  const elbowY = attachY;

  return {
    cardX: Math.round(cardX),
    cardY: Math.round(cardY),
    elbowX: Math.round(elbowX),
    elbowY: Math.round(elbowY),
    attachX: Math.round(attachX),
    attachY: Math.round(attachY),
    placement,
  };
}
