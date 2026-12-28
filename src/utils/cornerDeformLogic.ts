import type {
  CornerDeform,
  CornerDeformTuple,
  MeasurementUnit,
  Vec3Tuple,
} from '../types/hololab';

export type CornerIndex = 0 | 1 | 2 | 3;

export const CORNER_LABELS: readonly [string, string, string, string] = [
  'Top-Left (P1)',
  'Top-Right (P2)',
  'Bottom-Right (P3)',
  'Bottom-Left (P4)',
];

// Quadrant sign multipliers in local XY space: TL(-,+), TR(+,+), BR(+,-), BL(-,-)
export const CORNER_QUADRANT_SIGNS: readonly [
  [number, number],
  [number, number],
  [number, number],
  [number, number],
] = [
  [-1, 1],
  [1, 1],
  [1, -1],
  [-1, -1],
];

export function createZeroCornerDeform(): CornerDeform {
  return { dx: 0, dy: 0, dz: 0, bendDeg: 0, chamfer: 0, roundness: 0 };
}

export function createDefaultCornerDeforms(): CornerDeformTuple {
  return [
    createZeroCornerDeform(),
    createZeroCornerDeform(),
    createZeroCornerDeform(),
    createZeroCornerDeform(),
  ];
}

export function normalizeCornerDeforms(
  input?: CornerDeformTuple | null
): CornerDeformTuple {
  if (!input || !Array.isArray(input) || input.length !== 4) {
    return createDefaultCornerDeforms();
  }
  return [
    { ...createZeroCornerDeform(), ...input[0] },
    { ...createZeroCornerDeform(), ...input[1] },
    { ...createZeroCornerDeform(), ...input[2] },
    { ...createZeroCornerDeform(), ...input[3] },
  ];
}

export function hasActiveCornerDeforms(
  input?: CornerDeformTuple | null
): boolean {
  if (!input) return false;
  return input.some(
    (c) =>
      Math.abs(c.dx) > 0.002 ||
      Math.abs(c.dy) > 0.002 ||
      Math.abs(c.dz) > 0.002 ||
      Math.abs(c.bendDeg) > 0.4 ||
      Math.abs(c.chamfer) > 0.002 ||
      Math.abs(c.roundness ?? 0) > 0.002
  );
}

export function updateSingleCornerDeform(
  current: CornerDeformTuple | undefined,
  cornerIndex: CornerIndex,
  patch: Partial<CornerDeform>
): CornerDeformTuple {
  const next = normalizeCornerDeforms(current);
  const clampNum = (v: number | undefined, fallback: number, min: number, max: number) =>
    typeof v === 'number' && Number.isFinite(v)
      ? Math.max(min, Math.min(max, Math.round(v * 1000) / 1000))
      : fallback;

  const prev = next[cornerIndex];
  next[cornerIndex] = {
    dx: clampNum(patch.dx, prev.dx, -1.2, 1.2),
    dy: clampNum(patch.dy, prev.dy, -1.2, 1.2),
    dz: clampNum(patch.dz, prev.dz, -1.2, 1.2),
    bendDeg: clampNum(patch.bendDeg, prev.bendDeg, -140, 140),
    chamfer: clampNum(patch.chamfer, prev.chamfer, 0, 0.75),
    roundness: clampNum(patch.roundness, prev.roundness ?? 0, 0, 1),
  };
  return next;
}

export function resetSingleCornerDeform(
  current: CornerDeformTuple | undefined,
  cornerIndex: CornerIndex
): CornerDeformTuple {
  const next = normalizeCornerDeforms(current);
  next[cornerIndex] = createZeroCornerDeform();
  return next;
}

/**
 * Smoothly deforms ONLY the target corner quadrant of a 3D mesh vertex using bilinear weights.
 * Leaving opposite corners pinned at 0 displacement/bend!
 */
export function deformVertexByCorners(
  x: number,
  y: number,
  z: number,
  halfExtents: Vec3Tuple,
  corners: CornerDeformTuple
): Vec3Tuple {
  const hx = Math.max(0.08, halfExtents[0]);
  const hy = Math.max(0.08, halfExtents[1]);
  const nx = Math.max(-1, Math.min(1, x / hx));
  const ny = Math.max(-1, Math.min(1, y / hy));

  let ox = x;
  let oy = y;
  let oz = z;

  for (let i = 0; i < 4; i++) {
    const c = corners[i];
    const roundness = Math.max(0, Math.min(1, c.roundness ?? 0));
    if (
      Math.abs(c.dx) <= 0.0005 &&
      Math.abs(c.dy) <= 0.0005 &&
      Math.abs(c.dz) <= 0.0005 &&
      Math.abs(c.bendDeg) <= 0.25 &&
      Math.abs(c.chamfer) <= 0.0005 &&
      roundness <= 0.0005
    ) {
      continue;
    }

    const [sx, sy] = CORNER_QUADRANT_SIGNS[i];
    const wx = Math.max(0, Math.min(1, (sx * nx + 1) * 0.5));
    const wy = Math.max(0, Math.min(1, (sy * ny + 1) * 0.5));
    // Smooth quadratic falloff so opposing edges remain untouched while the selected corner curves cleanly
    const w = wx * wx * (wy * wy);

    ox += c.dx * w;
    oy += c.dy * w;
    oz += c.dz * w;

    // Chamfer pulls the corner smoothly inward toward the object centroid
    if (c.chamfer > 0.001) {
      const pull = c.chamfer * Math.pow(wx * wy, 1.4);
      ox -= sx * hx * pull;
      oy -= sy * hy * pull;
    }

    // Smooth radial fillet rounding for the selected corner (0..1)
    if (roundness > 0.001) {
      const filletRadius = 0.45 * roundness;
      const ax = Math.max(0, sx * nx - (1 - filletRadius));
      const ay = Math.max(0, sy * ny - (1 - filletRadius));
      if (ax > 0 && ay > 0) {
        const dist = Math.hypot(ax, ay);
        if (dist > filletRadius) {
          const clampedScale = filletRadius / Math.max(1e-5, dist);
          const targetNx = sx * (1 - filletRadius + ax * clampedScale);
          const targetNy = sy * (1 - filletRadius + ay * clampedScale);
          ox += (targetNx - nx) * hx * 0.92;
          oy += (targetNy - ny) * hy * 0.92;
        }
      }
      // Subtle Z-edge bevel soften near the rounded corner
      const edgeWeight = Math.pow(wx * wy, 1.8) * roundness * 0.16;
      oz *= 1 - edgeWeight;
    }

    // Localized corner bend rotates/arcs this quadrant smoothly out along Z/Y
    if (Math.abs(c.bendDeg) > 0.25) {
      const rad = (c.bendDeg * Math.PI) / 180;
      const lever = Math.pow(wx * wy, 1.25);
      const localArc = rad * lever;
      const dist = Math.hypot(x - sx * hx * 0.2, y - sy * hy * 0.2);
      oz += Math.sin(localArc) * Math.max(0.18, dist) * 0.68;
      oy += (1 - Math.cos(localArc)) * (-sy * 0.22);
      ox += (1 - Math.cos(localArc)) * (-sx * 0.22);
    }
  }

  return [
    Math.round(ox * 10000) / 10000,
    Math.round(oy * 10000) / 10000,
    Math.round(oz * 10000) / 10000,
  ];
}

/**
 * Converts a user-typed measurement value (e.g. 83.0 cm) back into meters
 * so editing 82.0 cm -> 83.0 cm resizes the exact 3D axis dimension accurately.
 */
export function measurementUnitValueToMeters(
  value: number,
  unit: MeasurementUnit
): number {
  if (!Number.isFinite(value) || value <= 0) return 0.1;
  switch (unit) {
    case 'mm':
      return value / 1000;
    case 'cm':
      return value / 100;
    case 'in':
      return value * 0.0254;
    case 'm':
    default:
      return value;
  }
}

export function metersToMeasurementUnitValue(
  meters: number,
  unit: MeasurementUnit
): number {
  if (!Number.isFinite(meters) || meters <= 0) return 0;
  switch (unit) {
    case 'mm':
      return Math.round(meters * 10000) / 10;
    case 'cm':
      return Math.round(meters * 1000) / 10;
    case 'in':
      return Math.round((meters / 0.0254) * 100) / 100;
    case 'm':
    default:
      return Math.round(meters * 1000) / 1000;
  }
}

/**
 * Computes new scale tuple after dragging one of the 4 corner crop handles in screen space.
 */
export function computeCornerCropScalePatch(params: {
  currentScale: Vec3Tuple;
  cornerIndex: CornerIndex;
  dragDeltaPxX: number;
  dragDeltaPxY: number;
  boxWidthPx: number;
  boxHeightPx: number;
}): Vec3Tuple {
  const [sxSign, sySign] = CORNER_QUADRANT_SIGNS[params.cornerIndex];
  const baseW = Math.max(48, params.boxWidthPx);
  const baseH = Math.max(48, params.boxHeightPx);
  // Screen Y points down while 3D +Y points up
  const dxFrac = (params.dragDeltaPxX * sxSign) / baseW;
  const dyFrac = (-params.dragDeltaPxY * sySign) / baseH;

  const clampAxis = (v: number) =>
    Math.max(0.18, Math.min(5.0, Math.round(v * 1000) / 1000));

  const nextX = clampAxis(params.currentScale[0] * (1 + dxFrac * 0.9));
  const nextY = clampAxis(params.currentScale[1] * (1 + dyFrac * 0.9));
  return [nextX, nextY, params.currentScale[2]];
}
