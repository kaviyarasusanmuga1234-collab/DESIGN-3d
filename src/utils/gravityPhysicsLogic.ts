import type { TwoHandGestureSnapshot, Vec3Tuple } from '../types/hololab';

export type ForceFieldMode = 'push' | 'pull';

export interface HandForceEmitter {
  position: Vec3Tuple;
  mode: ForceFieldMode;
  strength: number;
  radius: number;
}

export interface GravityPartBody {
  id: string;
  position: Vec3Tuple;
  velocity: Vec3Tuple;
  angularVelocity: Vec3Tuple;
  rotationOffset: Vec3Tuple;
  halfExtents: Vec3Tuple;
  boundingRadius: number;
  restitution: number;
  mass: number;
  phase: number;
}

export interface CollisionContactEvent {
  partAId: string;
  partBId: string;
  contactPoint: Vec3Tuple;
  normal: Vec3Tuple;
  impactSpeed: number;
  impulse: number;
}

export interface GravityStepMetrics {
  avgSpeed: number;
  maxDisplacement: number;
  activeEmitters: number;
  collisions: CollisionContactEvent[];
}

const WORKSPACE_MAX_RADIUS = 7.4;
const WORKSPACE_MIN_Y = -1.3;
const WORKSPACE_MAX_Y = 5.4;
const MAX_SPEED = 5.2;
const DEFAULT_RESTITUTION = 0.78;
const PENETRATION_SLOP = 0.003;

/**
 * Maps live TwoHandTrackerService snapshots into 3D force emitters:
 * - Open palm emits a repulsive PUSH field to sweep exploded parts away.
 * - Pinch emits a focused magnetic PULL beam to draw components toward the hand.
 * - Closed fist emits a wide PULL gravity well to gather scattered parts.
 */
export function extractHandForceEmitters(
  snapshot: TwoHandGestureSnapshot | null
): HandForceEmitter[] {
  if (!snapshot || snapshot.handCount === 0) return [];

  const emitters: HandForceEmitter[] = [];
  for (const hand of snapshot.hands) {
    // Mirror X to match webcam overlay coordinates and HoloSceneEngine hand orbs
    const x = (0.5 - hand.palmCenter.x) * 4.4;
    const y = (0.5 - hand.palmCenter.y) * 3.0 + 0.35;
    // Map hand spread slightly into Z depth so pushing hand closer increases depth reach
    const z = Math.max(-0.6, Math.min(1.4, 0.9 - hand.pinchDistance * 1.4));

    if (hand.isFist) {
      emitters.push({
        position: [x, y, z],
        mode: 'pull',
        strength: 6.2,
        radius: 3.4,
      });
    } else if (hand.isPinching) {
      emitters.push({
        position: [x, y, z],
        mode: 'pull',
        strength: 4.8,
        radius: 2.8,
      });
    } else {
      emitters.push({
        position: [x, y, z],
        mode: 'push',
        strength: 5.4,
        radius: 2.7,
      });
    }
  }
  return emitters;
}

/**
 * Initializes a zero-gravity rigid body for an exploded part with accurate 3D collision bounds
 * and mass proportional to part volume (so small bolts/nuts ricochet faster than heavy chassis).
 */
export function createGravityBodyFromPart(
  id: string,
  position: Vec3Tuple,
  scale: Vec3Tuple,
  index: number,
  targetAnchor?: Vec3Tuple,
  measuredHalfExtents?: Vec3Tuple
): GravityPartBody {
  const hx = Math.max(0.06, measuredHalfExtents ? measuredHalfExtents[0] : Math.abs(scale[0]) * 0.5);
  const hy = Math.max(0.06, measuredHalfExtents ? measuredHalfExtents[1] : Math.abs(scale[1]) * 0.5);
  const hz = Math.max(0.06, measuredHalfExtents ? measuredHalfExtents[2] : Math.abs(scale[2]) * 0.5);
  const boundingRadius = Math.hypot(hx, hy, hz);

  const volume = Math.max(0.015, hx * hy * hz * 8);
  const mass = Math.max(0.45, Math.min(3.8, Math.cbrt(volume) * 1.65));

  const tx = targetAnchor ? targetAnchor[0] - position[0] : position[0];
  const ty = targetAnchor ? targetAnchor[1] - position[1] : position[1];
  const tz = targetAnchor ? targetAnchor[2] - position[2] : position[2];
  const distToTarget = Math.hypot(tx, ty, tz);

  let vx: number;
  let vy: number;
  let vz: number;

  if (targetAnchor && distToTarget > 0.08) {
    // Immediate smooth burst outward toward the exploded constellation
    vx = tx * 2.4 + Math.sin(index * 2.1) * 0.14;
    vy = ty * 2.4 + 0.08;
    vz = tz * 2.4 + Math.cos(index * 1.9) * 0.14;
  } else {
    const dirX = distToTarget > 0.05 ? tx / distToTarget : Math.cos(index * 1.7);
    const dirY = distToTarget > 0.05 ? ty / distToTarget : 0.35;
    const dirZ = distToTarget > 0.05 ? tz / distToTarget : Math.sin(index * 1.7);
    const initialKick = 0.48 / Math.sqrt(mass);
    vx = dirX * initialKick + Math.sin(index * 2.1) * 0.14;
    vy = dirY * initialKick + 0.08;
    vz = dirZ * initialKick + Math.cos(index * 1.9) * 0.14;
  }

  const sign = index % 2 === 0 ? 1 : -1;

  return {
    id,
    position: [position[0], position[1], position[2]],
    velocity: [vx, vy, vz],
    angularVelocity: [
      (0.38 * sign) / Math.sqrt(mass),
      (0.48 * -sign) / Math.sqrt(mass),
      (0.28 * sign) / Math.sqrt(mass),
    ],
    rotationOffset: [0, 0, 0],
    halfExtents: [hx, hy, hz],
    boundingRadius,
    restitution: DEFAULT_RESTITUTION,
    mass,
    phase: index * 1.37,
  };
}

/**
 * Computes conservative axis-aligned half-extents accounting for a body's current tumble rotation
 * so rotated flat plates, wheels, and chassis bounce accurately without corner clipping.
 */
function computeEffectiveHalfExtents(body: GravityPartBody): [number, number, number] {
  const [hx, hy, hz] = body.halfExtents;
  const rx = body.rotationOffset[0];
  const ry = body.rotationOffset[1];
  const rz = body.rotationOffset[2];
  if (Math.abs(rx) < 0.02 && Math.abs(ry) < 0.02 && Math.abs(rz) < 0.02) {
    return [hx, hy, hz];
  }

  // Fast absolute XYZ Euler rotation matrix projection of local AABB half-extents
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);

  const m00 = Math.abs(cy * cz);
  const m01 = Math.abs(sx * sy * cz - cx * sz);
  const m02 = Math.abs(cx * sy * cz + sx * sz);

  const m10 = Math.abs(cy * sz);
  const m11 = Math.abs(sx * sy * sz + cx * cz);
  const m12 = Math.abs(cx * sy * sz - sx * cz);

  const m20 = Math.abs(-sy);
  const m21 = Math.abs(sx * cy);
  const m22 = Math.abs(cx * cy);

  return [
    m00 * hx + m01 * hy + m02 * hz,
    m10 * hx + m11 * hy + m12 * hz,
    m20 * hx + m21 * hy + m22 * hz,
  ];
}

/**
 * Broad-phase bounding sphere + narrow-phase 3D AABB SAT collision detection
 * with Newtonian elastic impulse bounce, momentum conservation, positional depenetration,
 * and tangential impact spin torque.
 */
export function resolvePartCollisions(
  bodies: GravityPartBody[],
  iterations = 2
): CollisionContactEvent[] {
  const events: CollisionContactEvent[] = [];
  const reportedPairs = new Set<string>();
  const count = bodies.length;
  if (count < 2) return events;

  for (let iter = 0; iter < iterations; iter++) {
    // Recompute rotation-adjusted extents once per iteration
    const effExtents: [number, number, number][] = bodies.map(computeEffectiveHalfExtents);

    for (let i = 0; i < count; i++) {
      const a = bodies[i];
      const extA = effExtents[i];
      const invMassA = 1 / Math.max(0.1, a.mass);

      for (let j = i + 1; j < count; j++) {
        const b = bodies[j];
        const extB = effExtents[j];

        const dx = b.position[0] - a.position[0];
        const dy = b.position[1] - a.position[1];
        const dz = b.position[2] - a.position[2];

        // 1. Broad-phase bounding sphere rejection
        const maxBroadDist = a.boundingRadius + b.boundingRadius;
        const distSq = dx * dx + dy * dy + dz * dz;
        if (distSq > maxBroadDist * maxBroadDist) continue;

        // 2. Narrow-phase 3D AABB overlap test (SAT on X, Y, Z)
        const ox = extA[0] + extB[0] - Math.abs(dx);
        if (ox <= 0) continue;
        const oy = extA[1] + extB[1] - Math.abs(dy);
        if (oy <= 0) continue;
        const oz = extA[2] + extB[2] - Math.abs(dz);
        if (oz <= 0) continue;

        // 3. Minimum Translation Vector (contact normal points from A -> B)
        let nx = 0;
        let ny = 0;
        let nz = 0;
        let pen = ox;

        if (ox <= oy && ox <= oz) {
          nx = dx >= 0 ? 1 : -1;
          pen = ox;
        } else if (oy <= ox && oy <= oz) {
          ny = dy >= 0 ? 1 : -1;
          pen = oy;
        } else {
          nz = dz >= 0 ? 1 : -1;
          pen = oz;
        }

        // Handle coincident centers gracefully using deterministic separation axis
        if (distSq < 1e-8) {
          const angle = (i * 1.618 + j * 2.399) % (Math.PI * 2);
          nx = Math.cos(angle);
          ny = 0.25;
          nz = Math.sin(angle);
          const nLen = Math.hypot(nx, ny, nz);
          nx /= nLen;
          ny /= nLen;
          nz /= nLen;
        }

        const invMassB = 1 / Math.max(0.1, b.mass);
        const invMassSum = invMassA + invMassB;

        // 4. Positional depenetration (prevents parts intersecting or sticking)
        const correction = Math.max(0, pen - PENETRATION_SLOP) * 0.85;
        if (correction > 0) {
          const corrA = (correction * invMassA) / invMassSum;
          const corrB = (correction * invMassB) / invMassSum;
          a.position[0] -= nx * corrA;
          a.position[1] -= ny * corrA;
          a.position[2] -= nz * corrA;
          b.position[0] += nx * corrB;
          b.position[1] += ny * corrB;
          b.position[2] += nz * corrB;
        }

        // 5. Newtonian elastic impulse resolution along contact normal
        const rvx = b.velocity[0] - a.velocity[0];
        const rvy = b.velocity[1] - a.velocity[1];
        const rvz = b.velocity[2] - a.velocity[2];
        const velAlongNormal = rvx * nx + rvy * ny + rvz * nz;

        // Only apply bounce impulse if bodies are moving toward each other
        if (velAlongNormal >= 0) continue;

        const restitution = Math.min(a.restitution, b.restitution);
        const impulseMag = (-(1 + restitution) * velAlongNormal) / invMassSum;

        const ix = impulseMag * nx;
        const iy = impulseMag * ny;
        const iz = impulseMag * nz;

        a.velocity[0] -= ix * invMassA;
        a.velocity[1] -= iy * invMassA;
        a.velocity[2] -= iz * invMassA;

        b.velocity[0] += ix * invMassB;
        b.velocity[1] += iy * invMassB;
        b.velocity[2] += iz * invMassB;

        // 6. Tangential friction + spin tumble impulse on glancing contacts
        const tx = rvx - velAlongNormal * nx;
        const ty = rvy - velAlongNormal * ny;
        const tz = rvz - velAlongNormal * nz;
        const tLen = Math.hypot(tx, ty, tz);
        if (tLen > 0.02) {
          const utx = tx / tLen;
          const uty = ty / tLen;
          const utz = tz / tLen;
          const frictionImpulse = Math.min(impulseMag * 0.22, tLen / invMassSum);

          a.velocity[0] += utx * frictionImpulse * invMassA;
          a.velocity[1] += uty * frictionImpulse * invMassA;
          a.velocity[2] += utz * frictionImpulse * invMassA;
          b.velocity[0] -= utx * frictionImpulse * invMassB;
          b.velocity[1] -= uty * frictionImpulse * invMassB;
          b.velocity[2] -= utz * frictionImpulse * invMassB;

          // Cross product (normal x tangent) imparts natural rigid-body tumble spin
          const spinX = ny * utz - nz * uty;
          const spinY = nz * utx - nx * utz;
          const spinZ = nx * uty - ny * utx;
          const spinScale = Math.min(2.2, impulseMag * 0.55);

          a.angularVelocity[0] += spinX * spinScale * invMassA;
          a.angularVelocity[1] += spinY * spinScale * invMassA;
          a.angularVelocity[2] += spinZ * spinScale * invMassA;

          b.angularVelocity[0] -= spinX * spinScale * invMassB;
          b.angularVelocity[1] -= spinY * spinScale * invMassB;
          b.angularVelocity[2] -= spinZ * spinScale * invMassB;
        } else {
          // Even direct hits add slight asymmetric rotational recoil
          const kick = Math.min(1.1, impulseMag * 0.28);
          a.angularVelocity[0] += (ny + nz) * kick * invMassA;
          a.angularVelocity[1] -= (nx + nz) * kick * invMassA;
          b.angularVelocity[0] -= (ny + nz) * kick * invMassB;
          b.angularVelocity[1] += (nx + nz) * kick * invMassB;
        }

        const impactSpeed = -velAlongNormal;
        const pairKey = `${a.id}|${b.id}`;
        if (impactSpeed > 0.16 && !reportedPairs.has(pairKey)) {
          reportedPairs.add(pairKey);
          const weightA = extA[0] + extA[1] + extA[2];
          const weightB = extB[0] + extB[1] + extB[2];
          const frac = weightA / Math.max(0.01, weightA + weightB);
          events.push({
            partAId: a.id,
            partBId: b.id,
            contactPoint: [
              a.position[0] + (b.position[0] - a.position[0]) * frac,
              a.position[1] + (b.position[1] - a.position[1]) * frac,
              a.position[2] + (b.position[2] - a.position[2]) * frac,
            ],
            normal: [nx, ny, nz],
            impactSpeed,
            impulse: impulseMag,
          });
        }
      }
    }
  }

  return events;
}

/**
 * Advances all drifting parts by dt seconds under micro-gravity drift,
 * hand push/pull fields, rigid-body collision detection & elastic bounce, and workspace containment.
 */
export function stepGravityBodies(
  bodies: GravityPartBody[],
  anchors: ReadonlyMap<string, Vec3Tuple>,
  emitters: HandForceEmitter[],
  dt: number,
  elapsed: number
): GravityStepMetrics {
  const safeDt = Math.min(Math.max(dt, 0.001), 0.05);
  const linearDamping = Math.exp(-0.78 * safeDt);
  const angularDamping = Math.exp(-0.28 * safeDt);

  // 1. Apply ambient zero-G drift, soft exploded-constellation leash, and hand push/pull forces
  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i];
    const anchor = anchors.get(b.id) ?? b.position;

    // Gentle 3D micro-gravity buoyancy currents so exploded parts visibly float & drift
    let fx = Math.sin(elapsed * 0.85 + b.phase) * 0.45;
    let fy = Math.cos(elapsed * 0.72 + b.phase * 1.3) * 0.38;
    let fz = Math.sin(elapsed * 0.64 + b.phase * 0.85) * 0.45;

    // Soft elastic leash toward exploded anchor so assembled parts expand outward cleanly
    const dxA = anchor[0] - b.position[0];
    const dyA = anchor[1] - b.position[1];
    const dzA = anchor[2] - b.position[2];
    const distA = Math.hypot(dxA, dyA, dzA);
    if (distA > 0.32) {
      const leash = (distA - 0.32) * 1.1;
      fx += (dxA / distA) * leash;
      fy += (dyA / distA) * leash;
      fz += (dzA / distA) * leash;
    }

    // Hand gesture force emitters (Push = repel, Pull = attract)
    for (const emitter of emitters) {
      const dx = b.position[0] - emitter.position[0];
      const dy = b.position[1] - emitter.position[1];
      const dz = b.position[2] - emitter.position[2];
      const dist = Math.hypot(dx, dy, dz);

      if (dist < emitter.radius && dist > 0.001) {
        const falloff = 1 - dist / emitter.radius;
        const nx = dx / dist;
        const ny = dy / dist;
        const nz = dz / dist;

        if (emitter.mode === 'push') {
          const mag = emitter.strength * falloff * falloff * 2.1;
          fx += nx * mag;
          fy += ny * mag;
          fz += nz * mag;
          b.angularVelocity[0] += ny * falloff * 0.35 * safeDt;
          b.angularVelocity[1] -= nx * falloff * 0.35 * safeDt;
        } else {
          const closeDamp = dist < 0.35 ? dist / 0.35 : 1;
          const mag = emitter.strength * falloff * closeDamp * 1.65;
          fx -= nx * mag;
          fy -= ny * mag;
          fz -= nz * mag;
        }
      }
    }

    // Integrate linear velocity
    b.velocity[0] = (b.velocity[0] + (fx / b.mass) * safeDt) * linearDamping;
    b.velocity[1] = (b.velocity[1] + (fy / b.mass) * safeDt) * linearDamping;
    b.velocity[2] = (b.velocity[2] + (fz / b.mass) * safeDt) * linearDamping;

    // Clamp max linear velocity
    const speed = Math.hypot(b.velocity[0], b.velocity[1], b.velocity[2]);
    if (speed > MAX_SPEED) {
      const scale = MAX_SPEED / speed;
      b.velocity[0] *= scale;
      b.velocity[1] *= scale;
      b.velocity[2] *= scale;
    }

    // Integrate position
    b.position[0] += b.velocity[0] * safeDt;
    b.position[1] += b.velocity[1] * safeDt;
    b.position[2] += b.velocity[2] * safeDt;
  }

  // 2. Rigid-body inter-part collision detection & elastic bounce resolution
  const collisions = resolvePartCollisions(bodies, 2);

  // 3. Workspace boundary containment, angular tumble & step metrics
  let speedSum = 0;
  let maxDisplacement = 0;

  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i];
    const anchor = anchors.get(b.id) ?? b.position;

    if (b.position[1] < WORKSPACE_MIN_Y) {
      b.position[1] = WORKSPACE_MIN_Y;
      if (b.velocity[1] < 0) b.velocity[1] *= -0.68;
    } else if (b.position[1] > WORKSPACE_MAX_Y) {
      b.position[1] = WORKSPACE_MAX_Y;
      if (b.velocity[1] > 0) b.velocity[1] *= -0.68;
    }

    const r = Math.hypot(b.position[0], b.position[1], b.position[2]);
    if (r > WORKSPACE_MAX_RADIUS) {
      const nx = b.position[0] / r;
      const ny = b.position[1] / r;
      const nz = b.position[2] / r;
      b.position[0] = nx * WORKSPACE_MAX_RADIUS;
      b.position[1] = ny * WORKSPACE_MAX_RADIUS;
      b.position[2] = nz * WORKSPACE_MAX_RADIUS;
      const dot = b.velocity[0] * nx + b.velocity[1] * ny + b.velocity[2] * nz;
      if (dot > 0) {
        b.velocity[0] -= 1.65 * dot * nx;
        b.velocity[1] -= 1.65 * dot * ny;
        b.velocity[2] -= 1.65 * dot * nz;
      }
    }

    // Clamp angular speed & advance zero-G tumble
    b.angularVelocity[0] = Math.max(
      -4.5,
      Math.min(
        4.5,
        b.angularVelocity[0] * angularDamping + Math.sin(elapsed * 0.4 + b.phase) * 0.015 * safeDt
      )
    );
    b.angularVelocity[1] = Math.max(
      -4.5,
      Math.min(
        4.5,
        b.angularVelocity[1] * angularDamping + Math.cos(elapsed * 0.35 + b.phase) * 0.015 * safeDt
      )
    );
    b.angularVelocity[2] = Math.max(-4.5, Math.min(4.5, b.angularVelocity[2] * angularDamping));

    b.rotationOffset[0] += b.angularVelocity[0] * safeDt;
    b.rotationOffset[1] += b.angularVelocity[1] * safeDt;
    b.rotationOffset[2] += b.angularVelocity[2] * safeDt;

    const finalSpeed = Math.hypot(b.velocity[0], b.velocity[1], b.velocity[2]);
    speedSum += Math.min(finalSpeed, MAX_SPEED);
    const disp = Math.hypot(
      b.position[0] - anchor[0],
      b.position[1] - anchor[1],
      b.position[2] - anchor[2]
    );
    if (disp > maxDisplacement) maxDisplacement = disp;
  }

  return {
    avgSpeed: bodies.length > 0 ? speedSum / bodies.length : 0,
    maxDisplacement,
    activeEmitters: emitters.length,
    collisions,
  };
}
