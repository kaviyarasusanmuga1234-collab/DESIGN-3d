import * as THREE from 'three';
import type { HandDrawPrimitiveType } from '../types/hololab';

export type AttachShapeMeshFn = (
  geo: THREE.BufferGeometry,
  pos?: [number, number, number],
  rot?: [number, number, number]
) => void;

function createPolygonShape(sides: number, radius: number, rotOffset = 0): THREE.Shape {
  const s = new THREE.Shape();
  for (let i = 0; i < sides; i++) {
    const a = rotOffset + (i / sides) * Math.PI * 2;
    const x = Math.cos(a) * radius;
    const y = Math.sin(a) * radius;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

function createPolygonHole(sides: number, radius: number, rotOffset = 0): THREE.Path {
  const p = new THREE.Path();
  for (let i = sides - 1; i >= 0; i--) {
    const a = rotOffset + (i / sides) * Math.PI * 2;
    const x = Math.cos(a) * radius;
    const y = Math.sin(a) * radius;
    if (i === sides - 1) p.moveTo(x, y);
    else p.lineTo(x, y);
  }
  p.closePath();
  return p;
}

function extrudeCentered(
  shape: THREE.Shape,
  depth: number,
  bevel = 0.02
): THREE.ExtrudeGeometry {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 2,
    curveSegments: 20,
  });
  geo.center();
  return geo;
}

function createStarShape(points: number, outerR: number, innerR: number): THREE.Shape {
  const s = new THREE.Shape();
  const total = points * 2;
  for (let i = 0; i < total; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / total) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

function createGearShape(
  teeth: number,
  outerR: number,
  rootR: number,
  boreR: number
): THREE.Shape {
  const s = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.18;
    const a2 = a0 + step * 0.34;
    const a3 = a0 + step * 0.62;
    const a4 = a0 + step * 0.78;
    const pts: [number, number][] = [
      [Math.cos(a0) * rootR, Math.sin(a0) * rootR],
      [Math.cos(a1) * rootR, Math.sin(a1) * rootR],
      [Math.cos(a2) * outerR, Math.sin(a2) * outerR],
      [Math.cos(a3) * outerR, Math.sin(a3) * outerR],
      [Math.cos(a4) * rootR, Math.sin(a4) * rootR],
    ];
    for (let j = 0; j < pts.length; j++) {
      if (i === 0 && j === 0) s.moveTo(pts[j][0], pts[j][1]);
      else s.lineTo(pts[j][0], pts[j][1]);
    }
  }
  s.closePath();
  if (boreR > 0.02) {
    const hole = new THREE.Path();
    hole.absarc(0, 0, boreR, 0, Math.PI * 2, true);
    s.holes.push(hole);
  }
  return s;
}

function createHelixTubeGeometry(
  radius: number,
  height: number,
  turns: number,
  tubeRadius: number,
  segments = 72
): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const a = t * turns * Math.PI * 2;
    pts.push(
      new THREE.Vector3(
        Math.cos(a) * radius,
        (t - 0.5) * height,
        Math.sin(a) * radius
      )
    );
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, segments, tubeRadius, 12, false);
}

/**
 * Builds genuine, distinct 3D procedural geometry for all 100 extended library shapes.
 * Returns true if the shape was constructed here, false if handled by the core 20 builders.
 */
export function attachExtendedProceduralShape(
  shape: HandDrawPrimitiveType,
  attachMesh: AttachShapeMeshFn
): boolean {
  switch (shape) {
    // =========================================================================
    // 1. EXTENDED PIPES & TUBES
    // =========================================================================
    case 'tPipe': {
      attachMesh(new THREE.CylinderGeometry(0.18, 0.18, 1.0, 20), [0, 0, 0], [0, 0, Math.PI / 2]);
      attachMesh(new THREE.CylinderGeometry(0.17, 0.17, 0.55, 20), [0, 0.26, 0]);
      const collar = new THREE.TorusGeometry(0.2, 0.045, 10, 24);
      attachMesh(collar, [-0.48, 0, 0], [0, Math.PI / 2, 0]);
      attachMesh(collar.clone(), [0.48, 0, 0], [0, Math.PI / 2, 0]);
      attachMesh(collar.clone(), [0, 0.52, 0], [Math.PI / 2, 0, 0]);
      return true;
    }
    case 'crossPipe': {
      attachMesh(new THREE.CylinderGeometry(0.17, 0.17, 1.0, 20), [0, 0, 0], [0, 0, Math.PI / 2]);
      attachMesh(new THREE.CylinderGeometry(0.17, 0.17, 1.0, 20));
      const collar = new THREE.TorusGeometry(0.19, 0.042, 10, 24);
      attachMesh(collar, [-0.48, 0, 0], [0, Math.PI / 2, 0]);
      attachMesh(collar.clone(), [0.48, 0, 0], [0, Math.PI / 2, 0]);
      attachMesh(collar.clone(), [0, 0.48, 0], [Math.PI / 2, 0, 0]);
      attachMesh(collar.clone(), [0, -0.48, 0], [Math.PI / 2, 0, 0]);
      return true;
    }
    case 'uBendPipe': {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 24; i++) {
        const t = i / 24;
        if (t < 0.22) {
          pts.push(new THREE.Vector3(-0.34, -0.46 + (t / 0.22) * 0.48, 0));
        } else if (t <= 0.78) {
          const a = Math.PI - ((t - 0.22) / 0.56) * Math.PI;
          pts.push(new THREE.Vector3(Math.cos(a) * 0.34, 0.02 + Math.sin(a) * 0.34, 0));
        } else {
          pts.push(new THREE.Vector3(0.34, 0.02 - ((t - 0.78) / 0.22) * 0.48, 0));
        }
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      attachMesh(new THREE.TubeGeometry(curve, 36, 0.13, 16, false));
      const collar = new THREE.TorusGeometry(0.15, 0.036, 10, 20);
      attachMesh(collar, [-0.34, -0.46, 0], [Math.PI / 2, 0, 0]);
      attachMesh(collar.clone(), [0.34, -0.46, 0], [Math.PI / 2, 0, 0]);
      return true;
    }
    case 'yJunctionPipe': {
      attachMesh(new THREE.CylinderGeometry(0.15, 0.16, 0.54, 20), [0, -0.25, 0]);
      attachMesh(new THREE.CylinderGeometry(0.13, 0.14, 0.58, 18), [-0.21, 0.22, 0], [0, 0, 0.52]);
      attachMesh(new THREE.CylinderGeometry(0.13, 0.14, 0.58, 18), [0.21, 0.22, 0], [0, 0, -0.52]);
      attachMesh(new THREE.SphereGeometry(0.18, 16, 14), [0, 0, 0]);
      return true;
    }
    case 'sCurvePipe': {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.46, -0.42, 0),
        new THREE.Vector3(-0.08, -0.34, 0),
        new THREE.Vector3(0.08, 0.34, 0),
        new THREE.Vector3(0.46, 0.42, 0),
      ]);
      attachMesh(new THREE.TubeGeometry(curve, 32, 0.13, 16, false));
      const collar = new THREE.TorusGeometry(0.15, 0.035, 10, 20);
      attachMesh(collar, [-0.46, -0.42, 0], [0, Math.PI / 2, 0]);
      attachMesh(collar.clone(), [0.46, 0.42, 0], [0, Math.PI / 2, 0]);
      return true;
    }
    case 'flangedReducer': {
      attachMesh(new THREE.CylinderGeometry(0.22, 0.4, 0.78, 24));
      attachMesh(new THREE.CylinderGeometry(0.48, 0.48, 0.1, 24), [0, -0.4, 0]);
      attachMesh(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 24), [0, 0.4, 0]);
      return true;
    }
    case 'manifoldPipe': {
      attachMesh(new THREE.BoxGeometry(0.96, 0.3, 0.36), [0, -0.1, 0]);
      for (let i = 0; i < 4; i++) {
        const x = -0.33 + i * 0.22;
        attachMesh(new THREE.CylinderGeometry(0.075, 0.075, 0.42, 16), [x, 0.22, 0]);
        attachMesh(new THREE.TorusGeometry(0.088, 0.02, 8, 16), [x, 0.42, 0], [Math.PI / 2, 0, 0]);
      }
      return true;
    }
    case 'coilPipe': {
      attachMesh(createHelixTubeGeometry(0.36, 0.88, 4.5, 0.068, 84));
      return true;
    }
    case 'ventDuct': {
      const outer = new THREE.Shape();
      outer.moveTo(-0.46, -0.32);
      outer.lineTo(0.46, -0.32);
      outer.lineTo(0.46, 0.32);
      outer.lineTo(-0.46, 0.32);
      outer.closePath();
      const hole = new THREE.Path();
      hole.moveTo(-0.38, -0.24);
      hole.lineTo(0.38, -0.24);
      hole.lineTo(0.38, 0.24);
      hole.lineTo(-0.38, 0.24);
      hole.closePath();
      outer.holes.push(hole);
      attachMesh(extrudeCentered(outer, 0.84, 0.015));
      for (let i = -1; i <= 1; i++) {
        attachMesh(new THREE.BoxGeometry(0.74, 0.035, 0.09), [0, i * 0.12, 0.4], [0.35, 0, 0]);
      }
      return true;
    }
    case 'hexPipe': {
      const outer = createPolygonShape(6, 0.48);
      outer.holes.push(createPolygonHole(6, 0.33));
      attachMesh(extrudeCentered(outer, 0.92, 0.018));
      return true;
    }
    case 'octPipe': {
      const outer = createPolygonShape(8, 0.48, Math.PI / 8);
      outer.holes.push(createPolygonHole(8, 0.34, Math.PI / 8));
      attachMesh(extrudeCentered(outer, 0.92, 0.018));
      return true;
    }

    // =========================================================================
    // 2. EXTENDED CIRCLE & CURVES
    // =========================================================================
    case 'hemisphere': {
      const dome = new THREE.SphereGeometry(0.5, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2);
      dome.translate(0, -0.2, 0);
      attachMesh(dome);
      attachMesh(new THREE.CircleGeometry(0.5, 28), [0, -0.2, 0], [Math.PI / 2, 0, 0]);
      return true;
    }
    case 'ellipsoid': {
      const egg = new THREE.SphereGeometry(0.48, 28, 22);
      egg.scale(0.82, 1.16, 0.82);
      attachMesh(egg);
      return true;
    }
    case 'frustum': {
      attachMesh(new THREE.CylinderGeometry(0.24, 0.5, 0.94, 32));
      return true;
    }
    case 'discRing': {
      const outer = new THREE.Shape();
      outer.absarc(0, 0, 0.5, 0, Math.PI * 2, false);
      const hole = new THREE.Path();
      hole.absarc(0, 0, 0.22, 0, Math.PI * 2, true);
      outer.holes.push(hole);
      const geo = extrudeCentered(outer, 0.12, 0.015);
      geo.rotateX(Math.PI / 2);
      attachMesh(geo);
      return true;
    }
    case 'torusKnot': {
      attachMesh(new THREE.TorusKnotGeometry(0.32, 0.1, 72, 14, 2, 3));
      return true;
    }

    // =========================================================================
    // 3. EXTENDED RECTANGLE & STRUCTURAL
    // =========================================================================
    case 'chamferCube': {
      const s = createPolygonShape(8, 0.52, Math.PI / 8);
      attachMesh(extrudeCentered(s, 0.72, 0.09));
      return true;
    }
    case 'lBracket': {
      const s = new THREE.Shape();
      s.moveTo(-0.44, -0.44);
      s.lineTo(0.44, -0.44);
      s.lineTo(0.44, -0.24);
      s.lineTo(-0.22, -0.24);
      s.lineTo(-0.22, 0.44);
      s.lineTo(-0.44, 0.44);
      s.closePath();
      attachMesh(extrudeCentered(s, 0.56, 0.02));
      return true;
    }
    case 'uChannel': {
      const s = new THREE.Shape();
      s.moveTo(-0.44, -0.34);
      s.lineTo(0.44, -0.34);
      s.lineTo(0.44, 0.34);
      s.lineTo(0.28, 0.34);
      s.lineTo(0.28, -0.18);
      s.lineTo(-0.28, -0.18);
      s.lineTo(-0.28, 0.34);
      s.lineTo(-0.44, 0.34);
      s.closePath();
      attachMesh(extrudeCentered(s, 0.94, 0.018));
      return true;
    }
    case 'tBeam': {
      const s = new THREE.Shape();
      s.moveTo(-0.45, 0.38);
      s.lineTo(0.45, 0.38);
      s.lineTo(0.45, 0.22);
      s.lineTo(0.1, 0.22);
      s.lineTo(0.1, -0.4);
      s.lineTo(-0.1, -0.4);
      s.lineTo(-0.1, 0.22);
      s.lineTo(-0.45, 0.22);
      s.closePath();
      attachMesh(extrudeCentered(s, 0.94, 0.018));
      return true;
    }
    case 'cPurlin': {
      const s = new THREE.Shape();
      s.moveTo(-0.4, -0.36);
      s.lineTo(0.4, -0.36);
      s.lineTo(0.4, -0.16);
      s.lineTo(0.28, -0.16);
      s.lineTo(0.28, -0.24);
      s.lineTo(-0.26, -0.24);
      s.lineTo(-0.26, 0.24);
      s.lineTo(0.28, 0.24);
      s.lineTo(0.28, 0.16);
      s.lineTo(0.4, 0.16);
      s.lineTo(0.4, 0.36);
      s.lineTo(-0.4, 0.36);
      s.closePath();
      attachMesh(extrudeCentered(s, 0.94, 0.014));
      return true;
    }
    case 'trussBar': {
      const r = 0.045;
      const hw = 0.24;
      const len = 0.96;
      const corners: [number, number][] = [
        [-hw, -hw],
        [hw, -hw],
        [hw, hw],
        [-hw, hw],
      ];
      for (const [cx, cy] of corners) {
        attachMesh(new THREE.CylinderGeometry(r, r, len, 10), [cx, cy, 0], [Math.PI / 2, 0, 0]);
      }
      for (let z = -0.36; z <= 0.37; z += 0.36) {
        attachMesh(new THREE.BoxGeometry(hw * 2, 0.04, 0.04), [0, hw, z]);
        attachMesh(new THREE.BoxGeometry(hw * 2, 0.04, 0.04), [0, -hw, z]);
        attachMesh(new THREE.BoxGeometry(0.04, hw * 2, 0.04), [hw, 0, z]);
        attachMesh(new THREE.BoxGeometry(0.04, hw * 2, 0.04), [-hw, 0, z]);
      }
      // Diagonal cross braces
      attachMesh(new THREE.CylinderGeometry(0.025, 0.025, 0.56, 8), [hw, 0, 0], [0.78, 0, 0]);
      attachMesh(new THREE.CylinderGeometry(0.025, 0.025, 0.56, 8), [-hw, 0, 0], [-0.78, 0, 0]);
      return true;
    }
    case 'slottedPlate': {
      const outer = new THREE.Shape();
      outer.moveTo(-0.48, -0.34);
      outer.lineTo(0.48, -0.34);
      outer.lineTo(0.48, 0.34);
      outer.lineTo(-0.48, 0.34);
      outer.closePath();
      for (const sx of [-0.26, 0.26]) {
        const slot = new THREE.Path();
        slot.absarc(sx, 0, 0.08, 0, Math.PI * 2, true);
        outer.holes.push(slot);
      }
      const centerSlot = new THREE.Path();
      centerSlot.moveTo(-0.08, -0.18);
      centerSlot.lineTo(0.08, -0.18);
      centerSlot.lineTo(0.08, 0.18);
      centerSlot.lineTo(-0.08, 0.18);
      centerSlot.closePath();
      outer.holes.push(centerSlot);
      const geo = extrudeCentered(outer, 0.1, 0.015);
      geo.rotateX(Math.PI / 2);
      attachMesh(geo);
      return true;
    }

    // =========================================================================
    // 4. EXTENDED TRIANGLES & PRISMS
    // =========================================================================
    case 'wedgeRamp': {
      const s = new THREE.Shape();
      s.moveTo(-0.48, -0.36);
      s.lineTo(0.48, -0.36);
      s.lineTo(-0.48, 0.36);
      s.closePath();
      attachMesh(extrudeCentered(s, 0.8, 0.022));
      return true;
    }
    case 'pentPrism': {
      attachMesh(new THREE.CylinderGeometry(0.48, 0.48, 0.92, 5));
      return true;
    }
    case 'octPrism': {
      attachMesh(new THREE.CylinderGeometry(0.48, 0.48, 0.92, 8));
      return true;
    }
    case 'decPrism': {
      attachMesh(new THREE.CylinderGeometry(0.48, 0.48, 0.92, 10));
      return true;
    }
    case 'pentPyramid': {
      attachMesh(new THREE.ConeGeometry(0.52, 0.98, 5));
      return true;
    }
    case 'hexPyramid': {
      attachMesh(new THREE.ConeGeometry(0.52, 0.98, 6));
      return true;
    }
    case 'bipyramid': {
      const top = new THREE.ConeGeometry(0.42, 0.52, 6);
      top.translate(0, 0.26, 0);
      attachMesh(top);
      const bot = new THREE.ConeGeometry(0.42, 0.52, 6);
      bot.rotateX(Math.PI);
      bot.translate(0, -0.26, 0);
      attachMesh(bot);
      return true;
    }

    // =========================================================================
    // 5. POLYHEDRA & STARS
    // =========================================================================
    case 'octahedron': {
      attachMesh(new THREE.OctahedronGeometry(0.54, 0));
      return true;
    }
    case 'dodecahedron': {
      attachMesh(new THREE.DodecahedronGeometry(0.52, 0));
      return true;
    }
    case 'icosahedron': {
      attachMesh(new THREE.IcosahedronGeometry(0.52, 0));
      return true;
    }
    case 'geodesicDome': {
      const ico = new THREE.IcosahedronGeometry(0.52, 1);
      const pos = ico.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        if (pos.getY(i) < 0) pos.setY(i, 0);
      }
      ico.computeVertexNormals();
      ico.translate(0, -0.18, 0);
      attachMesh(ico);
      return true;
    }
    case 'rhombicPrism': {
      const s = new THREE.Shape();
      s.moveTo(0, 0.52);
      s.lineTo(0.36, 0);
      s.lineTo(0, -0.52);
      s.lineTo(-0.36, 0);
      s.closePath();
      attachMesh(extrudeCentered(s, 0.72, 0.03));
      return true;
    }
    case 'crystalSpire': {
      attachMesh(new THREE.CylinderGeometry(0.24, 0.28, 0.64, 6), [0, -0.1, 0]);
      attachMesh(new THREE.ConeGeometry(0.24, 0.34, 6), [0, 0.39, 0]);
      attachMesh(new THREE.ConeGeometry(0.28, 0.22, 6), [0, -0.52, 0], [Math.PI, 0, 0]);
      return true;
    }
    case 'star4': {
      attachMesh(extrudeCentered(createStarShape(4, 0.52, 0.19), 0.2, 0.025));
      return true;
    }
    case 'star5': {
      attachMesh(extrudeCentered(createStarShape(5, 0.52, 0.22), 0.2, 0.025));
      return true;
    }
    case 'star6': {
      attachMesh(extrudeCentered(createStarShape(6, 0.52, 0.26), 0.2, 0.025));
      return true;
    }
    case 'star8': {
      attachMesh(extrudeCentered(createStarShape(8, 0.52, 0.28), 0.2, 0.022));
      return true;
    }
    case 'diamondGem': {
      // Crown + girdle + pavilion
      const crown = new THREE.CylinderGeometry(0.3, 0.48, 0.22, 8);
      crown.translate(0, 0.21, 0);
      attachMesh(crown);
      const pavilion = new THREE.ConeGeometry(0.48, 0.52, 8);
      pavilion.rotateX(Math.PI);
      pavilion.translate(0, -0.16, 0);
      attachMesh(pavilion);
      return true;
    }
    case 'twistedPrism': {
      const geo = new THREE.BoxGeometry(0.48, 0.96, 0.48, 2, 18, 2);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        const angle = (y + 0.48) * 1.45;
        const x = pos.getX(i);
        const z = pos.getZ(i);
        pos.setX(i, x * Math.cos(angle) - z * Math.sin(angle));
        pos.setZ(i, x * Math.sin(angle) + z * Math.cos(angle));
      }
      geo.computeVertexNormals();
      attachMesh(geo);
      return true;
    }

    // =========================================================================
    // 6. MECHANICAL & GEARS
    // =========================================================================
    case 'spurGear': {
      const gear = createGearShape(12, 0.5, 0.39, 0.14);
      attachMesh(extrudeCentered(gear, 0.22, 0.015));
      return true;
    }
    case 'bevelGear': {
      attachMesh(new THREE.CylinderGeometry(0.26, 0.46, 0.3, 24));
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        attachMesh(
          new THREE.BoxGeometry(0.08, 0.28, 0.14),
          [Math.cos(a) * 0.37, 0.02, Math.sin(a) * 0.37],
          [0, -a, 0.38]
        );
      }
      return true;
    }
    case 'internalRingGear': {
      const outer = new THREE.Shape();
      outer.absarc(0, 0, 0.52, 0, Math.PI * 2, false);
      const hole = new THREE.Path();
      const teeth = 14;
      const step = (Math.PI * 2) / teeth;
      for (let i = teeth - 1; i >= 0; i--) {
        const a0 = i * step;
        const a1 = a0 + step * 0.45;
        const p0x = Math.cos(a0) * 0.38;
        const p0y = Math.sin(a0) * 0.38;
        const p1x = Math.cos(a1) * 0.3;
        const p1y = Math.sin(a1) * 0.3;
        if (i === teeth - 1) hole.moveTo(p0x, p0y);
        else hole.lineTo(p0x, p0y);
        hole.lineTo(p1x, p1y);
      }
      hole.closePath();
      outer.holes.push(hole);
      attachMesh(extrudeCentered(outer, 0.22, 0.012));
      return true;
    }
    case 'hexBolt': {
      attachMesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 6), [0, 0.36, 0]);
      attachMesh(new THREE.CylinderGeometry(0.15, 0.15, 0.72, 18), [0, -0.08, 0]);
      for (let i = 0; i < 5; i++) {
        attachMesh(
          new THREE.TorusGeometry(0.155, 0.022, 8, 18),
          [0, -0.36 + i * 0.1, 0],
          [Math.PI / 2, 0, 0]
        );
      }
      return true;
    }
    case 'hexNut': {
      const outer = createPolygonShape(6, 0.48);
      const hole = new THREE.Path();
      hole.absarc(0, 0, 0.22, 0, Math.PI * 2, true);
      outer.holes.push(hole);
      const geo = extrudeCentered(outer, 0.3, 0.025);
      geo.rotateX(Math.PI / 2);
      attachMesh(geo);
      return true;
    }
    case 'flatWasher': {
      const outer = new THREE.Shape();
      outer.absarc(0, 0, 0.5, 0, Math.PI * 2, false);
      const hole = new THREE.Path();
      hole.absarc(0, 0, 0.26, 0, Math.PI * 2, true);
      outer.holes.push(hole);
      const geo = extrudeCentered(outer, 0.09, 0.01);
      geo.rotateX(Math.PI / 2);
      attachMesh(geo);
      return true;
    }
    case 'ballBearing': {
      const outer = new THREE.Shape();
      outer.absarc(0, 0, 0.5, 0, Math.PI * 2, false);
      const outerHole = new THREE.Path();
      outerHole.absarc(0, 0, 0.38, 0, Math.PI * 2, true);
      outer.holes.push(outerHole);
      attachMesh(extrudeCentered(outer, 0.24, 0.014));

      const inner = new THREE.Shape();
      inner.absarc(0, 0, 0.25, 0, Math.PI * 2, false);
      const innerHole = new THREE.Path();
      innerHole.absarc(0, 0, 0.15, 0, Math.PI * 2, true);
      inner.holes.push(innerHole);
      attachMesh(extrudeCentered(inner, 0.24, 0.014));

      const ballGeo = new THREE.SphereGeometry(0.068, 12, 10);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        attachMesh(ballGeo.clone(), [Math.cos(a) * 0.315, Math.sin(a) * 0.315, 0]);
      }
      return true;
    }
    case 'coilSpring': {
      attachMesh(createHelixTubeGeometry(0.32, 0.88, 6, 0.052, 96));
      return true;
    }
    case 'pistonHead': {
      attachMesh(new THREE.CylinderGeometry(0.4, 0.4, 0.42, 24), [0, 0.22, 0]);
      attachMesh(new THREE.TorusGeometry(0.405, 0.022, 8, 24), [0, 0.34, 0], [Math.PI / 2, 0, 0]);
      attachMesh(new THREE.TorusGeometry(0.405, 0.022, 8, 24), [0, 0.24, 0], [Math.PI / 2, 0, 0]);
      attachMesh(new THREE.BoxGeometry(0.14, 0.54, 0.14), [0, -0.18, 0]);
      attachMesh(new THREE.TorusGeometry(0.16, 0.055, 10, 20), [0, -0.42, 0]);
      return true;
    }
    case 'camLobe': {
      const s = new THREE.Shape();
      s.absarc(0, -0.1, 0.32, Math.PI, Math.PI * 2, false);
      s.quadraticCurveTo(0.32, 0.22, 0.12, 0.46);
      s.absarc(0, 0.36, 0.14, 0, Math.PI, false);
      s.quadraticCurveTo(-0.32, 0.22, -0.32, -0.1);
      const hole = new THREE.Path();
      hole.absarc(0, -0.1, 0.12, 0, Math.PI * 2, true);
      s.holes.push(hole);
      attachMesh(extrudeCentered(s, 0.24, 0.018));
      return true;
    }
    case 'pulleyWheel': {
      const pts = [
        new THREE.Vector2(0.12, -0.2),
        new THREE.Vector2(0.48, -0.2),
        new THREE.Vector2(0.48, -0.1),
        new THREE.Vector2(0.36, 0),
        new THREE.Vector2(0.48, 0.1),
        new THREE.Vector2(0.48, 0.2),
        new THREE.Vector2(0.12, 0.2),
      ];
      attachMesh(new THREE.LatheGeometry(pts, 32));
      return true;
    }
    case 'flywheel': {
      attachMesh(new THREE.TorusGeometry(0.42, 0.095, 14, 32), [0, 0, 0], [Math.PI / 2, 0, 0]);
      attachMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.22, 20));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        attachMesh(
          new THREE.BoxGeometry(0.38, 0.08, 0.075),
          [Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22],
          [0, -a, 0]
        );
      }
      return true;
    }
    case 'turbineRotor': {
      attachMesh(new THREE.ConeGeometry(0.18, 0.32, 20), [0, 0.12, 0]);
      attachMesh(new THREE.CylinderGeometry(0.18, 0.18, 0.2, 20), [0, -0.1, 0]);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        attachMesh(
          new THREE.BoxGeometry(0.36, 0.18, 0.04),
          [Math.cos(a) * 0.3, -0.06, Math.sin(a) * 0.3],
          [0.42, -a, 0]
        );
      }
      return true;
    }
    case 'threadedShaft': {
      attachMesh(new THREE.CylinderGeometry(0.16, 0.16, 0.96, 18));
      for (let i = 0; i < 9; i++) {
        attachMesh(
          new THREE.TorusGeometry(0.18, 0.028, 8, 20),
          [0, -0.4 + i * 0.1, 0],
          [Math.PI / 2, 0, 0]
        );
      }
      return true;
    }

    // =========================================================================
    // 7. ARCHITECTURE & CIVIL
    // =========================================================================
    case 'archway': {
      const s = new THREE.Shape();
      s.moveTo(-0.48, -0.48);
      s.lineTo(-0.24, -0.48);
      s.lineTo(-0.24, 0.06);
      s.absarc(0, 0.06, 0.24, Math.PI, 0, true);
      s.lineTo(0.24, -0.48);
      s.lineTo(0.48, -0.48);
      s.lineTo(0.48, 0.48);
      s.lineTo(-0.48, 0.48);
      s.closePath();
      attachMesh(extrudeCentered(s, 0.34, 0.02));
      return true;
    }
    case 'gothicArch': {
      const s = new THREE.Shape();
      s.moveTo(-0.46, -0.48);
      s.lineTo(-0.24, -0.48);
      s.lineTo(-0.24, -0.02);
      s.quadraticCurveTo(-0.22, 0.24, 0, 0.36);
      s.quadraticCurveTo(0.22, 0.24, 0.24, -0.02);
      s.lineTo(0.24, -0.48);
      s.lineTo(0.46, -0.48);
      s.lineTo(0.46, 0.48);
      s.lineTo(-0.46, 0.48);
      s.closePath();
      attachMesh(extrudeCentered(s, 0.32, 0.02));
      return true;
    }
    case 'romanColumn': {
      attachMesh(new THREE.BoxGeometry(0.56, 0.12, 0.56), [0, -0.44, 0]);
      attachMesh(new THREE.CylinderGeometry(0.23, 0.25, 0.09, 20), [0, -0.34, 0]);
      attachMesh(new THREE.CylinderGeometry(0.17, 0.2, 0.68, 12), [0, 0, 0]);
      attachMesh(new THREE.CylinderGeometry(0.26, 0.18, 0.1, 20), [0, 0.37, 0]);
      attachMesh(new THREE.BoxGeometry(0.58, 0.1, 0.58), [0, 0.45, 0]);
      return true;
    }
    case 'staircase': {
      const steps = 6;
      for (let i = 0; i < steps; i++) {
        const h = ((i + 1) / steps) * 0.86;
        const z = -0.42 + (i + 0.5) * (0.84 / steps);
        attachMesh(
          new THREE.BoxGeometry(0.84, h, 0.84 / steps),
          [0, -0.43 + h * 0.5, z]
        );
      }
      return true;
    }
    case 'spiralStairs': {
      attachMesh(new THREE.CylinderGeometry(0.1, 0.1, 0.96, 16));
      const steps = 10;
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 1.85;
        const y = -0.42 + (i / (steps - 1)) * 0.84;
        attachMesh(
          new THREE.BoxGeometry(0.38, 0.06, 0.18),
          [Math.cos(a) * 0.24, y, Math.sin(a) * 0.24],
          [0, -a, 0]
        );
      }
      return true;
    }
    case 'domeRoof': {
      const pts = [
        new THREE.Vector2(0.48, -0.32),
        new THREE.Vector2(0.48, -0.14),
        new THREE.Vector2(0.45, 0.02),
        new THREE.Vector2(0.36, 0.2),
        new THREE.Vector2(0.2, 0.34),
        new THREE.Vector2(0.08, 0.4),
        new THREE.Vector2(0.08, 0.48),
        new THREE.Vector2(0.01, 0.52),
      ];
      attachMesh(new THREE.LatheGeometry(pts, 28));
      return true;
    }
    case 'gableRoof': {
      const s = new THREE.Shape();
      s.moveTo(-0.5, -0.22);
      s.lineTo(0, 0.32);
      s.lineTo(0.5, -0.22);
      s.lineTo(0.38, -0.28);
      s.lineTo(0, 0.14);
      s.lineTo(-0.38, -0.28);
      s.closePath();
      attachMesh(extrudeCentered(s, 0.9, 0.02));
      return true;
    }
    case 'bridgeDeck': {
      attachMesh(new THREE.BoxGeometry(0.98, 0.12, 0.46), [0, 0.24, 0]);
      attachMesh(new THREE.BoxGeometry(0.14, 0.52, 0.44), [-0.42, -0.06, 0]);
      attachMesh(new THREE.BoxGeometry(0.14, 0.52, 0.44), [0.42, -0.06, 0]);
      attachMesh(new THREE.TorusGeometry(0.36, 0.06, 10, 24, Math.PI), [0, -0.18, 0.16]);
      attachMesh(new THREE.TorusGeometry(0.36, 0.06, 10, 24, Math.PI), [0, -0.18, -0.16]);
      return true;
    }
    case 'balustrade': {
      attachMesh(new THREE.BoxGeometry(0.96, 0.09, 0.18), [0, 0.32, 0]);
      attachMesh(new THREE.BoxGeometry(0.96, 0.11, 0.2), [0, -0.32, 0]);
      for (let i = 0; i < 6; i++) {
        const x = -0.4 + i * 0.16;
        attachMesh(new THREE.CylinderGeometry(0.036, 0.044, 0.56, 10), [x, 0, 0]);
      }
      return true;
    }
    case 'windowFrame': {
      const outer = new THREE.Shape();
      outer.moveTo(-0.46, -0.48);
      outer.lineTo(0.46, -0.48);
      outer.lineTo(0.46, 0.48);
      outer.lineTo(-0.46, 0.48);
      outer.closePath();
      const hole = new THREE.Path();
      hole.moveTo(-0.36, -0.38);
      hole.lineTo(0.36, -0.38);
      hole.lineTo(0.36, 0.38);
      hole.lineTo(-0.36, 0.38);
      hole.closePath();
      outer.holes.push(hole);
      attachMesh(extrudeCentered(outer, 0.16, 0.015));
      attachMesh(new THREE.BoxGeometry(0.76, 0.05, 0.12), [0, 0, 0]);
      attachMesh(new THREE.BoxGeometry(0.05, 0.8, 0.12), [0, 0, 0]);
      return true;
    }
    case 'parapetWall': {
      attachMesh(new THREE.BoxGeometry(0.96, 0.46, 0.26), [0, -0.16, 0]);
      for (let i = 0; i < 4; i++) {
        const x = -0.36 + i * 0.24;
        attachMesh(new THREE.BoxGeometry(0.14, 0.22, 0.26), [x, 0.18, 0]);
      }
      return true;
    }
    case 'obelisk': {
      attachMesh(new THREE.BoxGeometry(0.44, 0.12, 0.44), [0, -0.44, 0]);
      attachMesh(new THREE.CylinderGeometry(0.11, 0.19, 0.68, 4), [0, -0.04, 0], [0, Math.PI / 4, 0]);
      attachMesh(new THREE.ConeGeometry(0.11, 0.22, 4), [0, 0.41, 0], [0, Math.PI / 4, 0]);
      return true;
    }

    // =========================================================================
    // 8. AEROSPACE & VEHICLES
    // =========================================================================
    case 'airfoilWing': {
      const s = new THREE.Shape();
      s.moveTo(-0.46, 0);
      s.bezierCurveTo(-0.42, 0.19, -0.05, 0.22, 0.48, 0.01);
      s.bezierCurveTo(0.08, -0.08, -0.36, -0.12, -0.46, 0);
      const geo = extrudeCentered(s, 0.92, 0.012);
      geo.rotateY(Math.PI / 2);
      attachMesh(geo);
      return true;
    }
    case 'rocketNose': {
      const pts: THREE.Vector2[] = [];
      for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        const r = Math.sin(t * Math.PI * 0.5) * 0.38;
        pts.push(new THREE.Vector2(Math.max(0.005, r), 0.48 - t * 0.96));
      }
      attachMesh(new THREE.LatheGeometry(pts, 28));
      return true;
    }
    case 'thrusterNozzle': {
      const pts = [
        new THREE.Vector2(0.24, 0.46),
        new THREE.Vector2(0.16, 0.22),
        new THREE.Vector2(0.24, 0.04),
        new THREE.Vector2(0.38, -0.22),
        new THREE.Vector2(0.46, -0.46),
        new THREE.Vector2(0.4, -0.46),
        new THREE.Vector2(0.32, -0.22),
        new THREE.Vector2(0.18, 0.06),
        new THREE.Vector2(0.12, 0.22),
        new THREE.Vector2(0.18, 0.46),
      ];
      attachMesh(new THREE.LatheGeometry(pts, 28));
      return true;
    }
    case 'fuselageTube': {
      const pts = [
        new THREE.Vector2(0.01, -0.5),
        new THREE.Vector2(0.24, -0.34),
        new THREE.Vector2(0.3, -0.1),
        new THREE.Vector2(0.3, 0.22),
        new THREE.Vector2(0.2, 0.4),
        new THREE.Vector2(0.01, 0.5),
      ];
      const geo = new THREE.LatheGeometry(pts, 24);
      geo.rotateX(Math.PI / 2);
      attachMesh(geo);
      return true;
    }
    case 'tailFin': {
      const s = new THREE.Shape();
      s.moveTo(-0.44, -0.44);
      s.lineTo(0.44, -0.44);
      s.lineTo(0.26, 0.46);
      s.lineTo(-0.08, 0.46);
      s.closePath();
      const geo = extrudeCentered(s, 0.1, 0.015);
      geo.rotateY(Math.PI / 2);
      attachMesh(geo);
      return true;
    }
    case 'propellerBlade': {
      attachMesh(new THREE.CylinderGeometry(0.13, 0.14, 0.16, 18));
      attachMesh(new THREE.ConeGeometry(0.13, 0.14, 18), [0, 0.14, 0]);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        attachMesh(
          new THREE.BoxGeometry(0.42, 0.032, 0.12),
          [Math.cos(a) * 0.28, 0, Math.sin(a) * 0.28],
          [0.26, -a, 0]
        );
      }
      return true;
    }
    case 'radarDish': {
      const pts: THREE.Vector2[] = [];
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        const r = t * 0.48;
        pts.push(new THREE.Vector2(Math.max(0.01, r), -0.18 + t * t * 0.34));
      }
      for (let i = 12; i >= 0; i--) {
        const t = i / 12;
        const r = t * 0.48;
        pts.push(new THREE.Vector2(Math.max(0.01, r), -0.23 + t * t * 0.34));
      }
      attachMesh(new THREE.LatheGeometry(pts, 28));
      attachMesh(new THREE.CylinderGeometry(0.025, 0.025, 0.36, 10), [0, 0.04, 0]);
      attachMesh(new THREE.SphereGeometry(0.06, 12, 10), [0, 0.24, 0]);
      return true;
    }
    case 'solarPanel': {
      attachMesh(new THREE.BoxGeometry(0.96, 0.07, 0.62));
      for (let x = -0.32; x <= 0.33; x += 0.32) {
        attachMesh(new THREE.BoxGeometry(0.03, 0.09, 0.62), [x, 0, 0]);
      }
      attachMesh(new THREE.BoxGeometry(0.96, 0.09, 0.03), [0, 0, 0]);
      return true;
    }
    case 'alloyWheel': {
      attachMesh(new THREE.TorusGeometry(0.38, 0.11, 14, 32));
      attachMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 16), [0, 0, 0], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        attachMesh(
          new THREE.BoxGeometry(0.32, 0.075, 0.08),
          [Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0],
          [0, 0, a]
        );
      }
      return true;
    }
    case 'spoilerWing': {
      attachMesh(new THREE.BoxGeometry(0.98, 0.07, 0.34), [0, 0.22, 0], [-0.14, 0, 0]);
      attachMesh(new THREE.BoxGeometry(0.05, 0.26, 0.38), [-0.48, 0.2, 0]);
      attachMesh(new THREE.BoxGeometry(0.05, 0.26, 0.38), [0.48, 0.2, 0]);
      attachMesh(new THREE.BoxGeometry(0.07, 0.38, 0.18), [-0.26, 0.02, 0.02], [0.22, 0, 0]);
      attachMesh(new THREE.BoxGeometry(0.07, 0.38, 0.18), [0.26, 0.02, 0.02], [0.22, 0, 0]);
      return true;
    }
    case 'rollCage': {
      const r = 0.04;
      attachMesh(new THREE.TorusGeometry(0.36, r, 10, 24, Math.PI), [0, -0.04, -0.32]);
      attachMesh(new THREE.TorusGeometry(0.36, r, 10, 24, Math.PI), [0, -0.04, 0.32]);
      attachMesh(new THREE.CylinderGeometry(r, r, 0.68, 10), [-0.36, -0.04, 0], [Math.PI / 2, 0, 0]);
      attachMesh(new THREE.CylinderGeometry(r, r, 0.68, 10), [0.36, -0.04, 0], [Math.PI / 2, 0, 0]);
      attachMesh(new THREE.CylinderGeometry(r, r, 0.68, 10), [0, 0.32, 0], [Math.PI / 2, 0, 0]);
      return true;
    }
    case 'chassisFrame': {
      attachMesh(new THREE.BoxGeometry(0.11, 0.12, 0.96), [-0.34, 0, 0]);
      attachMesh(new THREE.BoxGeometry(0.11, 0.12, 0.96), [0.34, 0, 0]);
      for (const z of [-0.42, -0.14, 0.14, 0.42]) {
        attachMesh(new THREE.BoxGeometry(0.76, 0.09, 0.09), [0, 0, z]);
      }
      return true;
    }

    // =========================================================================
    // 9. ELECTRONICS & TECH
    // =========================================================================
    case 'microchipIc': {
      attachMesh(new THREE.BoxGeometry(0.68, 0.16, 0.68));
      for (let i = 0; i < 4; i++) {
        const offset = -0.21 + i * 0.14;
        attachMesh(new THREE.BoxGeometry(0.12, 0.05, 0.045), [-0.4, -0.03, offset]);
        attachMesh(new THREE.BoxGeometry(0.12, 0.05, 0.045), [0.4, -0.03, offset]);
        attachMesh(new THREE.BoxGeometry(0.045, 0.05, 0.12), [offset, -0.03, -0.4]);
        attachMesh(new THREE.BoxGeometry(0.045, 0.05, 0.12), [offset, -0.03, 0.4]);
      }
      return true;
    }
    case 'heatsinkFin': {
      attachMesh(new THREE.BoxGeometry(0.94, 0.14, 0.84), [0, -0.34, 0]);
      for (let i = 0; i < 7; i++) {
        const x = -0.42 + i * 0.14;
        attachMesh(new THREE.BoxGeometry(0.05, 0.68, 0.84), [x, 0.06, 0]);
      }
      return true;
    }
    case 'capacitorCan': {
      attachMesh(new THREE.CylinderGeometry(0.32, 0.32, 0.66, 24), [0, 0.1, 0]);
      attachMesh(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 10), [-0.11, -0.36, 0]);
      attachMesh(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 10), [0.11, -0.36, 0]);
      return true;
    }
    case 'ledDiode': {
      attachMesh(new THREE.SphereGeometry(0.28, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), [0, 0.24, 0]);
      attachMesh(new THREE.CylinderGeometry(0.28, 0.28, 0.32, 20), [0, 0.08, 0]);
      attachMesh(new THREE.CylinderGeometry(0.33, 0.33, 0.08, 20), [0, -0.1, 0]);
      attachMesh(new THREE.CylinderGeometry(0.03, 0.03, 0.36, 8), [-0.1, -0.3, 0]);
      attachMesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 8), [0.1, -0.33, 0]);
      return true;
    }
    case 'pcbBoard': {
      attachMesh(new THREE.BoxGeometry(0.96, 0.08, 0.7));
      attachMesh(new THREE.BoxGeometry(0.26, 0.09, 0.26), [-0.14, 0.08, 0]);
      attachMesh(new THREE.CylinderGeometry(0.08, 0.08, 0.14, 14), [0.26, 0.11, -0.16]);
      attachMesh(new THREE.BoxGeometry(0.18, 0.08, 0.32), [0.3, 0.08, 0.16]);
      return true;
    }
    case 'inductorCoil': {
      attachMesh(new THREE.TorusGeometry(0.34, 0.11, 14, 28));
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        attachMesh(
          new THREE.TorusGeometry(0.135, 0.022, 8, 14),
          [Math.cos(a) * 0.34, Math.sin(a) * 0.34, 0],
          [Math.PI / 2, a, 0]
        );
      }
      return true;
    }
    case 'usbConnector': {
      const outer = new THREE.Shape();
      outer.absarc(-0.24, 0, 0.18, Math.PI / 2, (Math.PI * 3) / 2, false);
      outer.lineTo(0.24, -0.18);
      outer.absarc(0.24, 0, 0.18, -Math.PI / 2, Math.PI / 2, false);
      outer.closePath();
      const hole = new THREE.Path();
      hole.absarc(-0.22, 0, 0.11, Math.PI / 2, (Math.PI * 3) / 2, false);
      hole.lineTo(0.22, -0.11);
      hole.absarc(0.22, 0, 0.11, -Math.PI / 2, Math.PI / 2, false);
      hole.closePath();
      outer.holes.push(hole);
      attachMesh(extrudeCentered(outer, 0.84, 0.015));
      attachMesh(new THREE.BoxGeometry(0.34, 0.05, 0.65));
      return true;
    }
    case 'batteryCell': {
      attachMesh(new THREE.CylinderGeometry(0.28, 0.28, 0.86, 24), [0, -0.04, 0]);
      attachMesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 18), [0, 0.44, 0]);
      return true;
    }
    case 'antennaMast': {
      attachMesh(new THREE.CylinderGeometry(0.18, 0.24, 0.12, 16), [0, -0.44, 0]);
      attachMesh(new THREE.CylinderGeometry(0.038, 0.06, 0.84, 12), [0, 0, 0]);
      attachMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.72, 10), [0, 0.24, 0], [0, 0, Math.PI / 2]);
      attachMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.5, 10), [0, 0.04, 0], [0, 0, Math.PI / 2]);
      attachMesh(new THREE.SphereGeometry(0.065, 12, 10), [0, 0.44, 0]);
      return true;
    }
    case 'sensorLens': {
      const pts = [
        new THREE.Vector2(0.46, -0.36),
        new THREE.Vector2(0.46, 0.08),
        new THREE.Vector2(0.38, 0.12),
        new THREE.Vector2(0.38, 0.36),
        new THREE.Vector2(0.28, 0.36),
        new THREE.Vector2(0.26, 0.2),
        new THREE.Vector2(0.01, 0.24),
      ];
      const geo = new THREE.LatheGeometry(pts, 28);
      geo.rotateX(Math.PI / 2);
      attachMesh(geo);
      return true;
    }

    // =========================================================================
    // 10. SYMBOLS & ORGANIC
    // =========================================================================
    case 'heart3d': {
      const s = new THREE.Shape();
      s.moveTo(0, -0.42);
      s.bezierCurveTo(-0.56, -0.05, -0.52, 0.48, -0.18, 0.44);
      s.bezierCurveTo(-0.04, 0.42, 0, 0.26, 0, 0.22);
      s.bezierCurveTo(0, 0.26, 0.04, 0.42, 0.18, 0.44);
      s.bezierCurveTo(0.52, 0.48, 0.56, -0.05, 0, -0.42);
      attachMesh(extrudeCentered(s, 0.22, 0.04));
      return true;
    }
    case 'arrow3d': {
      const s = new THREE.Shape();
      s.moveTo(-0.48, -0.15);
      s.lineTo(0.06, -0.15);
      s.lineTo(0.06, -0.38);
      s.lineTo(0.5, 0);
      s.lineTo(0.06, 0.38);
      s.lineTo(0.06, 0.15);
      s.lineTo(-0.48, 0.15);
      s.closePath();
      attachMesh(extrudeCentered(s, 0.2, 0.025));
      return true;
    }
    case 'plusCross': {
      const s = new THREE.Shape();
      const a = 0.16;
      const b = 0.48;
      s.moveTo(-a, -b);
      s.lineTo(a, -b);
      s.lineTo(a, -a);
      s.lineTo(b, -a);
      s.lineTo(b, a);
      s.lineTo(a, a);
      s.lineTo(a, b);
      s.lineTo(-a, b);
      s.lineTo(-a, a);
      s.lineTo(-b, a);
      s.lineTo(-b, -a);
      s.lineTo(-a, -a);
      s.closePath();
      attachMesh(extrudeCentered(s, 0.24, 0.025));
      return true;
    }
    case 'chevron3d': {
      const s = new THREE.Shape();
      s.moveTo(-0.48, -0.34);
      s.lineTo(0, 0.38);
      s.lineTo(0.48, -0.34);
      s.lineTo(0.24, -0.34);
      s.lineTo(0, 0.04);
      s.lineTo(-0.24, -0.34);
      s.closePath();
      attachMesh(extrudeCentered(s, 0.2, 0.025));
      return true;
    }
    case 'crescentMoon': {
      const s = new THREE.Shape();
      s.absarc(0, 0, 0.48, Math.PI * 0.22, Math.PI * 1.78, false);
      s.quadraticCurveTo(-0.08, -0.16, -0.08, 0);
      s.quadraticCurveTo(-0.08, 0.16, Math.cos(Math.PI * 0.22) * 0.48, Math.sin(Math.PI * 0.22) * 0.48);
      attachMesh(extrudeCentered(s, 0.2, 0.03));
      return true;
    }
    case 'shieldCrest': {
      const s = new THREE.Shape();
      s.moveTo(-0.42, 0.44);
      s.lineTo(0.42, 0.44);
      s.lineTo(0.42, -0.02);
      s.quadraticCurveTo(0.36, -0.36, 0, -0.5);
      s.quadraticCurveTo(-0.36, -0.36, -0.42, -0.02);
      s.closePath();
      attachMesh(extrudeCentered(s, 0.18, 0.035));
      return true;
    }
    case 'hourglass': {
      const pts: THREE.Vector2[] = [];
      for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        const y = (t - 0.5) * 0.94;
        const r = 0.09 + Math.pow(Math.abs(t - 0.5) * 2, 1.45) * 0.36;
        pts.push(new THREE.Vector2(r, y));
      }
      attachMesh(new THREE.LatheGeometry(pts, 28));
      return true;
    }
    case 'mobiusLoop': {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 48; i++) {
        const t = (i / 48) * Math.PI * 2;
        const x = (0.36 + 0.12 * Math.cos(t * 2)) * Math.cos(t);
        const z = (0.36 + 0.12 * Math.cos(t * 2)) * Math.sin(t);
        const y = 0.15 * Math.sin(t * 2);
        pts.push(new THREE.Vector3(x, y, z));
      }
      const curve = new THREE.CatmullRomCurve3(pts, true);
      attachMesh(new THREE.TubeGeometry(curve, 64, 0.075, 12, true));
      return true;
    }
    case 'waveRibbon': {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 32; i++) {
        const t = i / 32;
        const x = (t - 0.5) * 0.96;
        const y = Math.sin(t * Math.PI * 3) * 0.24;
        const z = Math.cos(t * Math.PI * 2) * 0.1;
        pts.push(new THREE.Vector3(x, y, z));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      attachMesh(new THREE.TubeGeometry(curve, 48, 0.085, 14, false));
      return true;
    }
    case 'helixDouble': {
      attachMesh(createHelixTubeGeometry(0.28, 0.92, 2.5, 0.048, 56));
      const strand2 = createHelixTubeGeometry(0.28, 0.92, 2.5, 0.048, 56);
      strand2.rotateY(Math.PI);
      attachMesh(strand2);
      for (let i = 0; i < 7; i++) {
        const t = (i + 0.5) / 7;
        const a = t * 2.5 * Math.PI * 2;
        const y = (t - 0.5) * 0.92;
        attachMesh(
          new THREE.CylinderGeometry(0.025, 0.025, 0.54, 8),
          [0, y, 0],
          [0, -a, Math.PI / 2]
        );
      }
      return true;
    }

    default:
      return false;
  }
}
