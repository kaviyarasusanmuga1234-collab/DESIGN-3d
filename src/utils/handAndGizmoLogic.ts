import type { SelectedObjectScreenBounds, Vec3Tuple } from '../types/hololab';

export type HandSubMode = 'move' | 'size' | 'rotate';

export type RotateSideDirection = 'top' | 'bottom' | 'left' | 'right';

export interface FourSideButtonPositions {
  top: { x: number; y: number };
  bottom: { x: number; y: number };
  left: { x: number; y: number };
  right: { x: number; y: number };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function wrapRadians(rad: number): number {
  const twoPi = Math.PI * 2;
  let v = (((rad + Math.PI) % twoPi) + twoPi) % twoPi - Math.PI;
  if (Math.abs(v) < 0.0001) v = 0;
  return Number(v.toFixed(4));
}

/**
 * Computes screen-space CSS pixel coordinates for the 4 rotating gizmo buttons
 * positioned cleanly outside the Top, Bottom, Left, and Right edges of a projected
 * 3D object's bounding box, clamped safely inside the unobstructed canvas viewport.
 */
export function computeFourSideRotateButtonPositions(input: {
  bounds: Pick<SelectedObjectScreenBounds, 'corners' | 'center'>;
  viewportWidth: number;
  viewportHeight: number;
  safeLeftPx?: number;
  safeRightPx?: number;
  safeTopPx?: number;
  safeBottomPx?: number;
  offsetPx?: number;
}): FourSideButtonPositions {
  const {
    bounds,
    viewportWidth,
    viewportHeight,
    safeLeftPx = 28,
    safeRightPx = 28,
    safeTopPx = 28,
    safeBottomPx = 76,
    offsetPx = 26,
  } = input;

  const xs = bounds.corners.map((c) => c.x);
  const ys = bounds.corners.map((c) => c.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const cx = Number.isFinite(bounds.center.x) ? bounds.center.x : (minX + maxX) * 0.5;
  const cy = Number.isFinite(bounds.center.y) ? bounds.center.y : (minY + maxY) * 0.5;

  const maxAllowedX = Math.max(safeLeftPx, viewportWidth - safeRightPx);
  const maxAllowedY = Math.max(safeTopPx, viewportHeight - safeBottomPx);

  const clampedCx = clamp(cx, safeLeftPx, maxAllowedX);
  const clampedCy = clamp(cy, safeTopPx, maxAllowedY);

  return {
    top: {
      x: Math.round(clampedCx),
      y: Math.round(clamp(minY - offsetPx, safeTopPx, maxAllowedY)),
    },
    bottom: {
      x: Math.round(clampedCx),
      y: Math.round(clamp(maxY + offsetPx, safeTopPx, maxAllowedY)),
    },
    left: {
      x: Math.round(clamp(minX - offsetPx, safeLeftPx, maxAllowedX)),
      y: Math.round(clampedCy),
    },
    right: {
      x: Math.round(clamp(maxX + offsetPx, safeLeftPx, maxAllowedX)),
      y: Math.round(clampedCy),
    },
  };
}

/**
 * Computes the next Euler rotation [rx, ry, rz] (radians) when clicking or holding
 * one of the 4 side rotate buttons around a 3D object.
 */
export function computeSideRotateStepEuler(
  current: Vec3Tuple,
  side: RotateSideDirection,
  stepDeg = 18
): Vec3Tuple {
  const stepRad = (stepDeg * Math.PI) / 180;
  let rx = current[0];
  let ry = current[1];
  const rz = current[2];

  switch (side) {
    case 'left':
      ry = wrapRadians(ry - stepRad);
      break;
    case 'right':
      ry = wrapRadians(ry + stepRad);
      break;
    case 'top':
      rx = wrapRadians(rx - stepRad);
      break;
    case 'bottom':
      rx = wrapRadians(rx + stepRad);
      break;
  }

  return [rx, ry, rz];
}

/**
 * Computes a clamped scale multiplier from a Hand-tool size drag delta.
 * Dragging UP or RIGHT increases size; dragging DOWN or LEFT decreases size.
 */
export function computeHandScaleFromDrag(
  initialScale: number,
  deltaPxX: number,
  deltaPxY: number,
  minScale = 0.2,
  maxScale = 3.5
): number {
  const safeInit = Number.isFinite(initialScale) && initialScale > 0 ? initialScale : 1;
  // Combine horizontal (+right) and vertical (+up, i.e. -deltaPxY) into intuitive scale drive
  const directionalPx = deltaPxX * 0.65 - deltaPxY * 0.85;
  const multiplier = Math.exp(directionalPx * 0.0055);
  return Number(clamp(safeInit * multiplier, minScale, maxScale).toFixed(3));
}

/**
 * Applies a discrete scale step factor (e.g., 0.85 for decrease, 1.15 for increase)
 * with clean clamping.
 */
export function applyScaleStepClamped(
  currentScale: number,
  factor: number,
  minScale = 0.2,
  maxScale = 3.5
): number {
  const safeCur = Number.isFinite(currentScale) && currentScale > 0 ? currentScale : 1;
  const safeFactor = Number.isFinite(factor) && factor > 0 ? factor : 1;
  return Number(clamp(safeCur * safeFactor, minScale, maxScale).toFixed(3));
}

/**
 * Determines whether the 4-side directional rotate buttons should be rendered.
 * Must stay hidden by default; only shown when explicitly enabled in Tools or via AI
 * AND the user has actively clicked/selected a 3D object or part.
 */
export function shouldShowFourSideRotateOverlay(input: {
  enabledInTools: boolean;
  hasClickedDrawnObject: boolean;
  hasClickedModelPart: boolean;
  hasActiveBounds: boolean;
  blockedByModalOrCrop?: boolean;
}): boolean {
  if (!input.enabledInTools) return false;
  if (input.blockedByModalOrCrop) return false;
  if (!input.hasActiveBounds) return false;
  return input.hasClickedDrawnObject || input.hasClickedModelPart;
}

