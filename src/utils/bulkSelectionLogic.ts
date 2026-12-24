import type {
  BlueprintModel,
  BlueprintPart,
  MaterialFinishId,
  PartOverride,
  Vec3Tuple,
} from '../types/hololab';

export interface SelectionOptions {
  additive?: boolean;
  validPartIds?: string[];
}

export interface BulkSelectionSummary {
  count: number;
  isMulti: boolean;
  averageScalePercent: number;
  sharedFinish: MaterialFinishId | null;
  sharedColor: string | null;
  selectedParts: BlueprintPart[];
}

export interface RenderAuditIssue {
  id: string;
  partId: string;
  partName: string;
  severity: 'warning' | 'error';
  message: string;
  fixable: boolean;
}

export interface RenderAuditReport {
  issueCount: number;
  fixableCount: number;
  issues: RenderAuditIssue[];
}

/**
 * Pure selection state reducer supporting single click and Shift-click additive toggling.
 */
export function applyPartSelection(
  currentIds: string[],
  partId: string | null,
  options: SelectionOptions = {}
): string[] {
  const { additive = false, validPartIds } = options;
  const validSet = validPartIds ? new Set(validPartIds) : null;
  const cleanedCurrent = validSet
    ? currentIds.filter((id) => validSet.has(id))
    : [...currentIds];

  if (partId === null) {
    // Shift-clicking empty viewport background keeps an active multi-selection intact
    return additive ? cleanedCurrent : [];
  }

  if (validSet && !validSet.has(partId)) {
    return cleanedCurrent;
  }

  if (!additive) {
    return [partId];
  }

  const exists = cleanedCurrent.includes(partId);
  if (exists) {
    return cleanedCurrent.filter((id) => id !== partId);
  }
  return [...cleanedCurrent, partId];
}

/**
 * Selects all parts if fewer than all are selected; otherwise clears selection.
 */
export function toggleSelectAllParts(
  currentIds: string[],
  allPartIds: string[]
): string[] {
  if (allPartIds.length === 0) return [];
  const currentSet = new Set(currentIds);
  const allSelected = allPartIds.every((id) => currentSet.has(id));
  return allSelected ? [] : [...allPartIds];
}

/**
 * Selects all parts sharing the same category as the given reference part.
 */
export function selectPartsByCategory(
  parts: BlueprintPart[],
  referencePartId: string
): string[] {
  const ref = parts.find((p) => p.id === referencePartId);
  if (!ref) return [];
  const targetCat = ref.category.toLowerCase();
  return parts
    .filter((p) => p.category.toLowerCase() === targetCat)
    .map((p) => p.id);
}

/**
 * Checks whether two selection ID arrays contain the exact same set of IDs.
 */
export function haveSameSelectionSet(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  if (a.length === 0) return true;
  const setA = new Set(a);
  for (const id of b) {
    if (!setA.has(id)) return false;
  }
  return true;
}

/**
 * Applies a material, color, scale, or transform patch simultaneously to every part in targetPartIds.
 */
export function applyBulkOverridePatch(
  prevOverrides: Record<string, PartOverride>,
  targetPartIds: string[],
  patch: Partial<PartOverride>
): Record<string, PartOverride> {
  if (targetPartIds.length === 0) return prevOverrides;

  const next: Record<string, PartOverride> = { ...prevOverrides };
  for (const partId of targetPartIds) {
    const existing = next[partId] ?? {};
    next[partId] = {
      ...existing,
      ...patch,
      scaleMultiplier: patch.scaleMultiplier
        ? ([...patch.scaleMultiplier] as Vec3Tuple)
        : existing.scaleMultiplier,
      customOffset: patch.customOffset
        ? ([...patch.customOffset] as Vec3Tuple)
        : existing.customOffset,
      customRotation: patch.customRotation
        ? ([...patch.customRotation] as Vec3Tuple)
        : existing.customRotation,
    };
  }
  return next;
}

/**
 * Clears overrides for every part in targetPartIds in a single atomic update.
 */
export function resetBulkOverrides(
  prevOverrides: Record<string, PartOverride>,
  targetPartIds: string[]
): Record<string, PartOverride> {
  if (targetPartIds.length === 0) return prevOverrides;
  const next: Record<string, PartOverride> = { ...prevOverrides };
  let changed = false;
  for (const partId of targetPartIds) {
    if (partId in next) {
      delete next[partId];
      changed = true;
    }
  }
  return changed ? next : prevOverrides;
}

/**
 * Summarizes the active single or multi-part selection for the Inspector tab UI.
 */
export function computeBulkSelectionSummary(
  parts: BlueprintPart[],
  selectedPartIds: string[],
  overrides: Record<string, PartOverride>
): BulkSelectionSummary {
  const idSet = new Set(selectedPartIds);
  const selectedParts = parts.filter((p) => idSet.has(p.id));
  const count = selectedParts.length;

  if (count === 0) {
    return {
      count: 0,
      isMulti: false,
      averageScalePercent: 100,
      sharedFinish: null,
      sharedColor: null,
      selectedParts: [],
    };
  }

  let scaleSum = 0;
  let firstFinish: MaterialFinishId | undefined | null = undefined;
  let finishMatches = true;
  let firstColor: string | undefined | null = undefined;
  let colorMatches = true;

  for (const part of selectedParts) {
    const ov = overrides[part.id];
    const s = ov?.scaleMultiplier?.[0] ?? 1;
    scaleSum += s;

    const finish = ov?.finish ?? null;
    if (firstFinish === undefined) {
      firstFinish = finish;
    } else if (finish !== firstFinish) {
      finishMatches = false;
    }

    const color = ov?.color ?? null;
    if (firstColor === undefined) {
      firstColor = color;
    } else if (color !== firstColor) {
      colorMatches = false;
    }
  }

  return {
    count,
    isMulti: count > 1,
    averageScalePercent: Math.round((scaleSum / count) * 100),
    sharedFinish: finishMatches ? (firstFinish ?? null) : null,
    sharedColor: colorMatches ? (firstColor ?? null) : null,
    selectedParts,
  };
}

/**
 * Dreamloom-inspired render-file audit: inspects the active 3D assembly and overrides
 * for invalid scale bounds, degenerate material PBR ranges, overlapping part centroids,
 * or detached parts that would produce broken GLB/OBJ exports.
 */
export function auditRenderAssembly(
  model: BlueprintModel,
  overrides: Record<string, PartOverride>
): RenderAuditReport {
  const issues: RenderAuditIssue[] = [];
  const seenCoords = new Map<string, string>();

  for (const part of model.parts) {
    const ov = overrides[part.id];
    const scaleMult = ov?.scaleMultiplier ?? [1, 1, 1];
    const minScale = Math.min(scaleMult[0], scaleMult[1], scaleMult[2]);
    const maxScale = Math.max(scaleMult[0], scaleMult[1], scaleMult[2]);

    if (minScale < 0.25 || maxScale > 2.2) {
      issues.push({
        id: `scale-${part.id}`,
        partId: part.id,
        partName: part.name,
        severity: 'error',
        message: `Scale multiplier out of safe render bounds (${Math.round(minScale * 100)}–${Math.round(maxScale * 100)}%)`,
        fixable: true,
      });
    }

    const metalness = ov?.metalness ?? part.metalness;
    const roughness = ov?.roughness ?? part.roughness;
    if (metalness < 0 || metalness > 1 || roughness < 0.04 || roughness > 1) {
      issues.push({
        id: `pbr-${part.id}`,
        partId: part.id,
        partName: part.name,
        severity: 'warning',
        message: 'PBR metalness/roughness outside physical [0.04..1.0] range',
        fixable: true,
      });
    }

    if (ov?.removed) {
      issues.push({
        id: `removed-${part.id}`,
        partId: part.id,
        partName: part.name,
        severity: 'warning',
        message: 'Part is detached far from assembly origin',
        fixable: true,
      });
    }

    const off = ov?.customOffset ?? [0, 0, 0];
    const key = [
      Math.round((part.position[0] + off[0]) * 50),
      Math.round((part.position[1] + off[1]) * 50),
      Math.round((part.position[2] + off[2]) * 50),
    ].join(':');
    const prior = seenCoords.get(key);
    if (prior) {
      issues.push({
        id: `overlap-${part.id}`,
        partId: part.id,
        partName: part.name,
        severity: 'warning',
        message: `Z-fighting overlap detected with ${prior}`,
        fixable: true,
      });
    } else {
      seenCoords.set(key, part.name);
    }
  }

  return {
    issueCount: issues.length,
    fixableCount: issues.filter((i) => i.fixable).length,
    issues,
  };
}

/**
 * Automatically fixes detected Dreamloom render-file issues by clamping scales,
 * normalizing PBR parameters, re-attaching detached parts, and nudging overlapping centroids.
 */
export function autoFixRenderAssemblyOverrides(
  model: BlueprintModel,
  overrides: Record<string, PartOverride>
): { nextOverrides: Record<string, PartOverride>; fixedCount: number } {
  const report = auditRenderAssembly(model, overrides);
  if (report.fixableCount === 0) {
    return { nextOverrides: overrides, fixedCount: 0 };
  }

  const next: Record<string, PartOverride> = { ...overrides };
  let fixedCount = 0;

  for (const issue of report.issues) {
    const part = model.parts.find((p) => p.id === issue.partId);
    if (!part) continue;
    const cur = { ...(next[part.id] ?? {}) };

    if (issue.id.startsWith('scale-')) {
      const s = cur.scaleMultiplier ?? [1, 1, 1];
      cur.scaleMultiplier = [
        Math.max(0.55, Math.min(1.65, s[0])),
        Math.max(0.55, Math.min(1.65, s[1])),
        Math.max(0.55, Math.min(1.65, s[2])),
      ];
      fixedCount += 1;
    } else if (issue.id.startsWith('pbr-')) {
      cur.metalness = Math.max(0, Math.min(1, cur.metalness ?? part.metalness));
      cur.roughness = Math.max(0.05, Math.min(1, cur.roughness ?? part.roughness));
      fixedCount += 1;
    } else if (issue.id.startsWith('removed-')) {
      cur.removed = false;
      fixedCount += 1;
    } else if (issue.id.startsWith('overlap-')) {
      const off = cur.customOffset ?? [0, 0, 0];
      cur.customOffset = [
        Number((off[0] + 0.06).toFixed(3)),
        off[1],
        Number((off[2] + 0.04).toFixed(3)),
      ];
      fixedCount += 1;
    }

    next[part.id] = cur;
  }

  return { nextOverrides: next, fixedCount };
}
