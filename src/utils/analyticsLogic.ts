import type { BlueprintModel, BlueprintPart, PartOverride } from '../types/hololab';
import { computeModelComplexity, type ComplexityTier } from './ambienceLogic';

export interface ModelComplexityDatum {
  id: string;
  name: string;
  shortName: string;
  score: number; // 0..100
  tier: ComplexityTier;
  partCount: number;
  fastenerCount: number;
  activeSubsystemCount: number;
  isAiGenerated: boolean;
  isActive: boolean;
}

export interface CategorySliceDatum {
  category: string;
  count: number;
  percentage: number;
}

export interface TierBucketDatum {
  tier: ComplexityTier;
  label: string;
  count: number;
}

export type StructuralIntegrityStatus =
  | 'nominal'
  | 'modified'
  | 'custom'
  | 'strained';

export interface StructuralIntegrityMetrics {
  scorePct: number; // 0..100 overall structural integrity score
  status: StructuralIntegrityStatus;
  statusLabel: string;
  totalParts: number;
  originalPresetCount: number;
  customDesignedCount: number;
  redesignedCount: number;
  detachedCount: number;
  originalPresetPct: number; // 0..100
  customDesignedPct: number; // 0..100
  modifiedPartNames: string[];
}

export interface LabAnalyticsSnapshot {
  models: ModelComplexityDatum[];
  generatedModels: ModelComplexityDatum[];
  tierBuckets: TierBucketDatum[];
  activeCategories: CategorySliceDatum[];
  structuralIntegrity: StructuralIntegrityMetrics;
  summary: {
    totalModels: number;
    generatedCount: number;
    avgComplexity: number;
    maxComplexity: number;
    activePartCount: number;
    activeFastenerCount: number;
    detachedCount: number;
    modifiedCount: number;
    assemblyIntegrityPct: number;
    explodePct: number;
    galleryCount: number;
  };
}

const FASTENER_SHAPES = new Set(['bolt', 'nut', 'screw']);
const FASTENER_REGEX = /\b(bolt|nut|screw|lug|washer|rivet|fastener|pin|torx)\b/i;

export function isFastenerPart(part: BlueprintPart): boolean {
  if (FASTENER_SHAPES.has(part.shape)) return true;
  return FASTENER_REGEX.test(`${part.id} ${part.name} ${part.category}`);
}

export function isPartRedesigned(
  part: BlueprintPart,
  override?: PartOverride
): boolean {
  if (!override) return false;
  if (override.finish) return true;
  if (
    override.color &&
    override.color.trim().toLowerCase() !== part.color.trim().toLowerCase()
  ) {
    return true;
  }
  if (override.shape && override.shape !== part.shape) return true;
  if (
    override.metalness !== undefined &&
    Math.abs(override.metalness - part.metalness) > 0.005
  ) {
    return true;
  }
  if (
    override.roughness !== undefined &&
    Math.abs(override.roughness - part.roughness) > 0.005
  ) {
    return true;
  }
  if (
    override.emissive &&
    override.emissive.trim().toLowerCase() !==
      (part.emissive ?? '').trim().toLowerCase()
  ) {
    return true;
  }
  if (
    override.scaleMultiplier &&
    (Math.abs(override.scaleMultiplier[0] - 1) > 0.005 ||
      Math.abs(override.scaleMultiplier[1] - 1) > 0.005 ||
      Math.abs(override.scaleMultiplier[2] - 1) > 0.005)
  ) {
    return true;
  }
  if (override.notes && override.notes.trim().length > 0) return true;
  return false;
}

export function computeStructuralIntegrity(
  activeModel: BlueprintModel,
  partOverrides: Record<string, PartOverride>
): StructuralIntegrityMetrics {
  const parts = activeModel.parts;
  const totalParts = parts.length;
  const safeTotal = Math.max(1, totalParts);
  const isAiModel = Boolean(activeModel.isAiGenerated);

  let originalPresetCount = 0;
  let customDesignedCount = 0;
  let redesignedCount = 0;
  let detachedCount = 0;
  let factorSum = 0;
  const modifiedPartNames: string[] = [];

  for (const part of parts) {
    const ov = partOverrides?.[part.id];
    const redesigned = isPartRedesigned(part, ov);
    const removed = Boolean(ov?.removed);

    if (redesigned) {
      redesignedCount += 1;
      modifiedPartNames.push(part.name);
    }

    if (isAiModel || redesigned) {
      customDesignedCount += 1;
    } else {
      originalPresetCount += 1;
    }

    if (removed) {
      detachedCount += 1;
      // Detached component contributes zero structural load support
      factorSum += 0;
    } else if (redesigned) {
      const avgScale = ov?.scaleMultiplier
        ? (ov.scaleMultiplier[0] +
            ov.scaleMultiplier[1] +
            ov.scaleMultiplier[2]) /
          3
        : 1;
      const scalePenalty = Math.min(0.28, Math.abs(avgScale - 1) * 0.45);
      const shapePenalty = ov?.shape && ov.shape !== part.shape ? 0.12 : 0;
      const partIntegrity = Math.max(0.35, 0.78 - scalePenalty - shapePenalty);
      factorSum += partIntegrity;
    } else if (isAiModel) {
      factorSum += 0.85;
    } else {
      factorSum += 1.0;
    }
  }

  const scorePct = Math.max(
    0,
    Math.min(100, Math.round((factorSum / safeTotal) * 100))
  );
  const customDesignedPct =
    totalParts > 0 ? Math.round((customDesignedCount / totalParts) * 100) : 0;
  const originalPresetPct = totalParts > 0 ? 100 - customDesignedPct : 100;

  let status: StructuralIntegrityStatus;
  let statusLabel: string;
  if ((detachedCount > 0 && scorePct < 75) || scorePct < 70) {
    status = 'strained';
    statusLabel = 'Strained';
  } else if (customDesignedCount === 0 && detachedCount === 0) {
    status = 'nominal';
    statusLabel = 'Nominal';
  } else if (customDesignedPct >= 50) {
    status = 'custom';
    statusLabel = 'Custom Spec';
  } else {
    status = 'modified';
    statusLabel = 'Modified';
  }

  return {
    scorePct,
    status,
    statusLabel,
    totalParts,
    originalPresetCount,
    customDesignedCount,
    redesignedCount,
    detachedCount,
    originalPresetPct,
    customDesignedPct,
    modifiedPartNames,
  };
}

function shortenModelLabel(name: string): string {
  const clean = name.replace(/^Stark\s+/i, '').replace(/^Mark\s+LXXXV\s+/i, '').trim();
  if (clean.length <= 14) return clean;
  return `${clean.slice(0, 13)}…`;
}

export function computeLabAnalytics(params: {
  presets: BlueprintModel[];
  customModels: BlueprintModel[];
  activeModel: BlueprintModel;
  partOverrides: Record<string, PartOverride>;
  explodeLevel: number;
  galleryCount: number;
}): LabAnalyticsSnapshot {
  // Deduplicate models by ID, placing AI-generated models first for prominence
  const seen = new Set<string>();
  const combined: BlueprintModel[] = [];

  for (const m of [...params.customModels, ...params.presets]) {
    if (!seen.has(m.id)) {
      seen.add(m.id);
      combined.push(m);
    }
  }
  if (!seen.has(params.activeModel.id)) {
    combined.unshift(params.activeModel);
  }

  const models: ModelComplexityDatum[] = combined.map((model) => {
    const metrics = computeModelComplexity(model);
    const fastenerCount = model.parts.filter(isFastenerPart).length;
    return {
      id: model.id,
      name: model.name,
      shortName: shortenModelLabel(model.name),
      score: Math.round(metrics.score * 100),
      tier: metrics.tier,
      partCount: metrics.partCount,
      fastenerCount,
      activeSubsystemCount: metrics.activeSubsystemCount,
      isAiGenerated: Boolean(model.isAiGenerated),
      isActive: model.id === params.activeModel.id,
    };
  });

  const generatedModels = models.filter((m) => m.isAiGenerated);

  // Tier histogram across all models
  const tierCounts: Record<ComplexityTier, number> = {
    minimal: 0,
    moderate: 0,
    complex: 0,
    dense: 0,
  };
  for (const m of models) {
    tierCounts[m.tier] += 1;
  }
  const tierBuckets: TierBucketDatum[] = [
    { tier: 'minimal', label: 'Min', count: tierCounts.minimal },
    { tier: 'moderate', label: 'Mod', count: tierCounts.moderate },
    { tier: 'complex', label: 'High', count: tierCounts.complex },
    { tier: 'dense', label: 'Dense', count: tierCounts.dense },
  ];

  // Active model assembly category breakdown
  const catMap = new Map<string, number>();
  for (const part of params.activeModel.parts) {
    const label = isFastenerPart(part)
      ? 'Fasteners'
      : (part.category || 'Module').trim();
    catMap.set(label, (catMap.get(label) ?? 0) + 1);
  }

  const totalActiveParts = Math.max(1, params.activeModel.parts.length);
  const activeCategories: CategorySliceDatum[] = Array.from(catMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([category, count]) => ({
      category,
      count,
      percentage: Math.round((count / totalActiveParts) * 100),
    }));

  const avgComplexity =
    models.length > 0
      ? Math.round(models.reduce((acc, m) => acc + m.score, 0) / models.length)
      : 0;
  const maxComplexity =
    models.length > 0 ? Math.max(...models.map((m) => m.score)) : 0;

  const structuralIntegrity = computeStructuralIntegrity(
    params.activeModel,
    params.partOverrides ?? {}
  );
  const detachedCount = structuralIntegrity.detachedCount;
  const modifiedCount = structuralIntegrity.redesignedCount;
  const activeFastenerCount = params.activeModel.parts.filter(isFastenerPart).length;
  const assemblyIntegrityPct = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        ((params.activeModel.parts.length - detachedCount) / totalActiveParts) * 100
      )
    )
  );

  return {
    models,
    generatedModels,
    tierBuckets,
    activeCategories,
    structuralIntegrity,
    summary: {
      totalModels: models.length,
      generatedCount: generatedModels.length,
      avgComplexity,
      maxComplexity,
      activePartCount: params.activeModel.parts.length,
      activeFastenerCount,
      detachedCount,
      modifiedCount,
      assemblyIntegrityPct,
      explodePct: Math.round(Math.max(0, Math.min(1, params.explodeLevel)) * 100),
      galleryCount: params.galleryCount,
    },
  };
}
