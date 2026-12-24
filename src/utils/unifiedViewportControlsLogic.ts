import type { Vec3Tuple } from '../types/hololab';

export type UnifiedDragTarget =
  | { kind: 'draw' }
  | { kind: 'drawn'; id: string }
  | { kind: 'part'; id: string }
  | { kind: 'model' }
  | { kind: 'none' };

export interface ResolveUnifiedDragTargetInput {
  hitDrawnId: string | null;
  hitPartId: string | null;
  selectedDrawnId: string | null;
  selectedPartId: string | null;
  hasActiveModel: boolean;
  pointerDrawArmed: boolean;
}

/**
 * Single unified target resolver for the entire 3D application.
 * - Direct pointer hits take immediate priority so touching any drawn object
 *   or any 3D model part lets the user drag/move it directly.
 * - Dragging on empty space moves whichever target is currently selected
 *   (drawn object -> model part -> whole active 3D model).
 * - Only enters freehand draw stroke when pointerDrawArmed is explicitly active
 *   and the user did not grab an existing object.
 */
export function resolveUnifiedDragTarget(
  input: ResolveUnifiedDragTargetInput
): UnifiedDragTarget {
  if (input.pointerDrawArmed) {
    return { kind: 'draw' };
  }
  if (input.hitDrawnId) {
    return { kind: 'drawn', id: input.hitDrawnId };
  }
  if (input.hitPartId) {
    return { kind: 'part', id: input.hitPartId };
  }
  if (input.selectedDrawnId) {
    return { kind: 'drawn', id: input.selectedDrawnId };
  }
  if (input.selectedPartId) {
    return { kind: 'part', id: input.selectedPartId };
  }
  if (input.hasActiveModel) {
    return { kind: 'model' };
  }
  return { kind: 'none' };
}

export type TwoFingerWheelAction =
  | { kind: 'zoom'; zoomFactor: number }
  | { kind: 'orbit'; deltaYawRad: number; deltaPitchRad: number };

export interface TwoFingerWheelInput {
  deltaX: number;
  deltaY: number;
  ctrlKey: boolean;
  metaKey: boolean;
  deltaMode?: number;
}

const WHEEL_ORBIT_RAD_PER_PX = 0.0046;
const MAX_ORBIT_STEP_RAD = 0.35;

function normalizeWheelDelta(delta: number, deltaMode = 0): number {
  if (!Number.isFinite(delta)) return 0;
  if (deltaMode === 1) return delta * 16;
  if (deltaMode === 2) return delta * 120;
  return delta;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Maps trackpad two-finger scroll (wheel event) strictly to 3D camera orbit,
 * and Ctrl/Meta + wheel (browser trackpad pinch-to-zoom) to camera zoom.
 */
export function computeTwoFingerWheelAction(
  input: TwoFingerWheelInput
): TwoFingerWheelAction {
  const dx = normalizeWheelDelta(input.deltaX, input.deltaMode ?? 0);
  const dy = normalizeWheelDelta(input.deltaY, input.deltaMode ?? 0);

  if (input.ctrlKey || input.metaKey) {
    const zoomFactor = clamp(1 + dy * 0.0025, 0.82, 1.18);
    return { kind: 'zoom', zoomFactor };
  }

  const deltaYawRad = clamp(-dx * WHEEL_ORBIT_RAD_PER_PX, -MAX_ORBIT_STEP_RAD, MAX_ORBIT_STEP_RAD);
  const deltaPitchRad = clamp(-dy * WHEEL_ORBIT_RAD_PER_PX, -MAX_ORBIT_STEP_RAD, MAX_ORBIT_STEP_RAD);
  return {
    kind: 'orbit',
    deltaYawRad,
    deltaPitchRad,
  };
}

export interface TouchPoint2D {
  x: number;
  y: number;
}

export interface TwoFingerTouchOrbitResult {
  deltaYawRad: number;
  deltaPitchRad: number;
  zoomFactor: number;
}

const TOUCH_ORBIT_RAD_PER_PX = 0.0072;

/**
 * Converts a two-finger touchmove frame into spherical orbit yaw/pitch + pinch zoom factor.
 */
export function computeTwoFingerTouchDelta(
  prevP0: TouchPoint2D,
  prevP1: TouchPoint2D,
  nextP0: TouchPoint2D,
  nextP1: TouchPoint2D
): TwoFingerTouchOrbitResult {
  const prevMidX = (prevP0.x + prevP1.x) * 0.5;
  const prevMidY = (prevP0.y + prevP1.y) * 0.5;
  const nextMidX = (nextP0.x + nextP1.x) * 0.5;
  const nextMidY = (nextP0.y + nextP1.y) * 0.5;

  const midDx = nextMidX - prevMidX;
  const midDy = nextMidY - prevMidY;

  const prevDist = Math.hypot(prevP1.x - prevP0.x, prevP1.y - prevP0.y);
  const nextDist = Math.hypot(nextP1.x - nextP0.x, nextP1.y - nextP0.y);

  let zoomFactor = 1;
  if (prevDist > 12 && nextDist > 12) {
    zoomFactor = clamp(prevDist / nextDist, 0.85, 1.15);
  }

  return {
    deltaYawRad: clamp(-midDx * TOUCH_ORBIT_RAD_PER_PX, -MAX_ORBIT_STEP_RAD, MAX_ORBIT_STEP_RAD),
    deltaPitchRad: clamp(-midDy * TOUCH_ORBIT_RAD_PER_PX, -MAX_ORBIT_STEP_RAD, MAX_ORBIT_STEP_RAD),
    zoomFactor,
  };
}

export interface CameraPlaneDragInput {
  deltaPxX: number;
  deltaPxY: number;
  viewportHeight: number;
  fovDeg: number;
  distanceToTarget: number;
  camRight: Vec3Tuple;
  camUp: Vec3Tuple;
}

/**
 * Projects a 2D pointer delta (in CSS pixels) onto the camera-aligned 3D plane
 * at `distanceToTarget`, yielding exact 1:1 world-space translation.
 */
export function computeCameraPlaneDragDelta(
  input: CameraPlaneDragInput
): Vec3Tuple {
  const safeH = Math.max(1, input.viewportHeight);
  const safeDist = Math.max(0.5, input.distanceToTarget);
  const fovRad = (clamp(input.fovDeg, 10, 120) * Math.PI) / 180;
  const worldHeight = 2 * safeDist * Math.tan(fovRad * 0.5);
  const worldPerPx = worldHeight / safeH;

  const rightScale = input.deltaPxX * worldPerPx;
  const upScale = -input.deltaPxY * worldPerPx;

  return [
    Number((input.camRight[0] * rightScale + input.camUp[0] * upScale).toFixed(4)),
    Number((input.camRight[1] * rightScale + input.camUp[1] * upScale).toFixed(4)),
    Number((input.camRight[2] * rightScale + input.camUp[2] * upScale).toFixed(4)),
  ];
}

export function clampVec3Offset(
  offset: Vec3Tuple,
  limit = 7.5
): Vec3Tuple {
  return [
    Number(clamp(offset[0], -limit, limit).toFixed(3)),
    Number(clamp(offset[1], -limit, limit).toFixed(3)),
    Number(clamp(offset[2], -limit, limit).toFixed(3)),
  ];
}

export type TwoFingerSwipeTarget =
  | { kind: 'drawn'; id: string }
  | { kind: 'part'; id: string }
  | { kind: 'scene' };

/**
 * Resolves what a two-finger swipe (wheel or two-finger touch) rotates:
 * - If a specific drawn 3D object is selected -> rotates ONLY that drawn object.
 * - Else if a specific model part is selected -> rotates ONLY that model part.
 * - Else (user clicked background / nothing specifically selected) -> rotates the entire 3D scene/design.
 */
export function resolveTwoFingerSwipeTarget(input: {
  selectedDrawnId: string | null;
  selectedPartId: string | null;
}): TwoFingerSwipeTarget {
  if (input.selectedDrawnId) {
    return { kind: 'drawn', id: input.selectedDrawnId };
  }
  if (input.selectedPartId) {
    return { kind: 'part', id: input.selectedPartId };
  }
  return { kind: 'scene' };
}

function wrapRadians(rad: number): number {
  const twoPi = Math.PI * 2;
  let v = ((rad + Math.PI) % twoPi + twoPi) % twoPi - Math.PI;
  if (Math.abs(v) < 0.0001) v = 0;
  return Number(v.toFixed(4));
}

/**
 * Applies two-finger swipe yaw & pitch radians onto an object/part Euler rotation tuple [rx, ry, rz].
 * Horizontal swipe rotates around Y (yaw); vertical swipe tilts around X (pitch).
 */
export function applyTwoFingerRotationToEuler(
  current: Vec3Tuple,
  deltaYawRad: number,
  deltaPitchRad: number,
  sensitivity = 1.65
): Vec3Tuple {
  const nextX = wrapRadians(current[0] - deltaPitchRad * sensitivity);
  const nextY = wrapRadians(current[1] - deltaYawRad * sensitivity);
  const nextZ = wrapRadians(current[2]);
  return [nextX, nextY, nextZ];
}

export type MouseToolCanvasMode =
  | 'draw'
  | 'move_target'
  | 'scale_target'
  | 'rotate_target'
  | 'orbit_scene'
  | 'click_tool';

/**
 * Resolves how a left-click / mouse drag on the 3D canvas behaves based on the active tool,
 * ensuring ALL 3D objects, shapes, drawing tools, Hand (move/size/rotate), rotate tools,
 * and edit tools work directly with the mouse.
 */
export function resolveMouseToolCanvasMode(input: {
  activeTool: string;
  pointerDrawArmed: boolean;
  handSubMode?: 'move' | 'size' | 'rotate';
}): MouseToolCanvasMode {
  if (
    input.pointerDrawArmed ||
    input.activeTool === 'brush' ||
    input.activeTool === 'lasso' ||
    input.activeTool === 'pen' ||
    input.activeTool === 'shapes'
  ) {
    return 'draw';
  }
  if (input.activeTool === 'transform') {
    return 'rotate_target';
  }
  if (input.activeTool === 'hand_pan') {
    if (input.handSubMode === 'move') return 'move_target';
    if (input.handSubMode === 'size') return 'scale_target';
    if (input.handSubMode === 'rotate') return 'rotate_target';
    return 'orbit_scene';
  }
  if (
    input.activeTool === 'eraser' ||
    input.activeTool === 'paint_bucket' ||
    input.activeTool === 'eyedropper' ||
    input.activeTool === 'blur_glow' ||
    input.activeTool === 'dodge' ||
    input.activeTool === 'burn' ||
    input.activeTool === 'clone_stamp' ||
    input.activeTool === 'spot_heal' ||
    input.activeTool === 'zoom'
  ) {
    return 'click_tool';
  }
  return 'move_target';
}

