import type { BlueprintModel } from '../types/hololab';

export interface PopupOffset2D {
  dx: number;
  dy: number;
}

export function clampPopupOffset(
  offset: PopupOffset2D,
  maxRangePx = 1100
): PopupOffset2D {
  const limit = Math.max(120, Math.abs(maxRangePx));
  const dx = Number.isFinite(offset.dx)
    ? Math.max(-limit, Math.min(limit, Math.round(offset.dx)))
    : 0;
  const dy = Number.isFinite(offset.dy)
    ? Math.max(-limit, Math.min(limit, Math.round(offset.dy)))
    : 0;
  return { dx, dy };
}

export function computeDraggedPopupOffset(
  startOffset: PopupOffset2D,
  startPointer: { x: number; y: number },
  currentPointer: { x: number; y: number },
  maxRangePx = 1100
): PopupOffset2D {
  const rawDx = startOffset.dx + (currentPointer.x - startPointer.x);
  const rawDy = startOffset.dy + (currentPointer.y - startPointer.y);
  return clampPopupOffset({ dx: rawDx, dy: rawDy }, maxRangePx);
}

/**
 * Creates a completely empty 3D workspace BlueprintModel (zero parts, no phone model)
 * for newly created project tabs.
 */
export function createEmptyWorkspaceBlueprintModel(tabIndex = 2): BlueprintModel {
  return {
    id: `empty-canvas-${tabIndex}`,
    name: 'Empty 3D Canvas',
    tamilName: 'காலி 3D தளம்',
    category: 'Workspace',
    summary: 'Blank 3D workspace with no preloaded objects.',
    tamilSummary: 'எந்த ஒரு 3D ஆப்ஜெக்ட்டும் இல்லாத காலி பணியிடம்.',
    wearAnchor: 'workbench',
    defaultScale: 1,
    parts: [],
  };
}
