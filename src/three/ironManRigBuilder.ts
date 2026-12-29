import * as THREE from 'three';
import type { HumanoidActionMode } from '../utils/rigAndPipelineLogic';
import { attachSharpEdgeLines } from './precisionVehiclesAndHouse';

export interface RigJointRefs {
  root: THREE.Group;
  hips: THREE.Group;
  spine: THREE.Group;
  chest: THREE.Group;
  head: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  skeletonHelper: THREE.Group;
  baseY: number;
  arcLightMat?: THREE.MeshStandardMaterial;
  leftThrusterGlow?: THREE.Mesh;
  rightThrusterGlow?: THREE.Mesh;
  handLeftGlow?: THREE.Mesh;
  handRightGlow?: THREE.Mesh;
}

const RIG_DATA_KEY = '__holoRigJoints';

function makeArmorMat(
  color: string | number,
  metalness: number,
  roughness: number,
  wireframe: boolean,
  emissive?: string | number,
  emissiveIntensity = 0
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness,
    roughness,
    clearcoat: metalness > 0.7 ? 0.9 : 0.25,
    clearcoatRoughness: 0.14,
    wireframe,
    ...(emissive !== undefined
      ? { emissive: new THREE.Color(emissive), emissiveIntensity }
      : {}),
  });
}

function buildBoneLine(
  p1: [number, number, number],
  p2: [number, number, number],
  color = 0x38bdf8
): THREE.Line {
  const geo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(...p1),
    new THREE.Vector3(...p2),
  ]);
  const mat = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0.92,
    depthTest: false,
  });
  const line = new THREE.Line(geo, mat);
  line.renderOrder = 99;
  return line;
}

function buildJointNode(pos: [number, number, number], r = 0.038): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(r, 12, 10),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      depthTest: false,
      transparent: true,
      opacity: 0.95,
    })
  );
  mesh.position.set(...pos);
  mesh.renderOrder = 100;
  return mesh;
}

function buildTriangularArcReactor(
  cyanMat: THREE.MeshStandardMaterial,
  bezelMat: THREE.Material,
  drawnId: string
): THREE.Group {
  const g = new THREE.Group();
  // Inverted triangle bezel (Mark VI signature!)
  const outerShape = new THREE.Shape();
  outerShape.moveTo(-0.115, 0.072);
  outerShape.lineTo(0.115, 0.072);
  outerShape.lineTo(0.0, -0.095);
  outerShape.closePath();

  const outerGeo = new THREE.ExtrudeGeometry(outerShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  outerGeo.center();
  const bezel = new THREE.Mesh(outerGeo, bezelMat);
  bezel.userData = { drawnId };
  g.add(bezel);

  // Glowing inverted triangle core
  const innerShape = new THREE.Shape();
  innerShape.moveTo(-0.08, 0.048);
  innerShape.lineTo(0.08, 0.048);
  innerShape.lineTo(0.0, -0.068);
  innerShape.closePath();

  const innerGeo = new THREE.ExtrudeGeometry(innerShape, {
    depth: 0.018,
    bevelEnabled: false,
  });
  innerGeo.center();
  const core = new THREE.Mesh(innerGeo, cyanMat);
  core.position.z = 0.018;
  core.userData = { drawnId };
  g.add(core);

  // Soft outer halo triangle ring
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
  });
  const halo = new THREE.Mesh(new THREE.ShapeGeometry(outerShape), haloMat);
  halo.scale.set(1.16, 1.16, 1);
  halo.position.z = 0.025;
  halo.userData = { drawnId };
  g.add(halo);

  return g;
}

/**
 * Builds an articulated, museum-grade Iron Man Mark VI 3D character matching the
 * attached reference image (crimson & gold sculpted plates, silver mechanical joints,
 * cyan glowing eyes, and signature inverted triangular Arc Reactor).
 */
export function buildIronManMarkVIRig(spec: {
  drawnId: string;
  wireframe: boolean;
  isSelected: boolean;
  showSkeleton?: boolean;
  rigAction?: HumanoidActionMode;
}): THREE.Group {
  const { drawnId, wireframe } = spec;

  const crimson = makeArmorMat('#b91c1c', 0.88, 0.22, wireframe, '#450a0a', 0.08);
  const crimsonDark = makeArmorMat('#7f1d1d', 0.82, 0.28, wireframe);
  const gold = makeArmorMat('#facc15', 0.94, 0.19, wireframe, '#713f12', 0.08);
  const silver = makeArmorMat('#94a3b8', 0.9, 0.26, wireframe);
  const darkMetal = makeArmorMat('#334155', 0.78, 0.38, wireframe);
  const arcGlowMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: new THREE.Color(0x22d3ee),
    emissiveIntensity: 2.8,
    metalness: 0.1,
    roughness: 0.1,
    wireframe,
  });
  const eyeGlowMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: new THREE.Color(0x67e8f9),
    emissiveIntensity: 3.1,
    roughness: 0.05,
    wireframe,
  });
  const thrusterMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
  });

  const tagMesh = <T extends THREE.Object3D>(obj: T): T => {
    obj.userData = { ...(obj.userData || {}), drawnId };
    return obj;
  };

  const root = new THREE.Group();
  root.name = 'IronManMarkVI_Rig';
  tagMesh(root);

  const hips = new THREE.Group();
  hips.position.set(0, 0.96, 0);
  root.add(hips);

  // Pelvis / Hip armor block (crimson + silver mechanical side hinges)
  const pelvis = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.16, 0.24), crimson));
  pelvis.position.y = 0.02;
  hips.add(pelvis);

  const beltPlate = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.10, 0.26), crimsonDark));
  beltPlate.position.set(0, 0.06, 0.02);
  hips.add(beltPlate);

  const codPiece = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.17, 0.22), crimson));
  codPiece.position.set(0, -0.04, 0.04);
  hips.add(codPiece);

  for (const side of [-1, 1]) {
    const hipPlate = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.20, 0.22), crimson));
    hipPlate.position.set(side * 0.21, 0.04, 0.0);
    hipPlate.rotation.z = side * -0.18;
    hips.add(hipPlate);

    const hipHinge = tagMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 16), silver)
    );
    hipHinge.rotation.z = Math.PI / 2;
    hipHinge.position.set(side * 0.22, -0.01, 0.0);
    hips.add(hipHinge);
  }

  // Spine + segmented abs (crimson with silver vertical flank vents)
  const spine = new THREE.Group();
  spine.position.set(0, 0.10, 0);
  hips.add(spine);

  const abdomenCore = tagMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.30, 12), crimsonDark));
  abdomenCore.position.set(0, 0.15, 0);
  abdomenCore.scale.set(1.1, 1, 0.72);
  spine.add(abdomenCore);

  // 4 layered crimson abdominal chevron segments + silver vertical accent strips
  for (let i = 0; i < 4; i++) {
    const w = 0.21 + i * 0.022;
    const seg = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(w, 0.062, 0.16), crimson));
    seg.position.set(0, 0.045 + i * 0.068, 0.072 + i * 0.006);
    spine.add(seg);

    const silverRib = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.032, 0.02), silver));
    silverRib.position.set(0, 0.045 + i * 0.068, 0.156 + i * 0.006);
    spine.add(silverRib);
  }

  for (const side of [-1, 1]) {
    const flankVent = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.24, 0.15), silver));
    flankVent.position.set(side * 0.175, 0.16, 0.01);
    flankVent.rotation.z = side * -0.14;
    spine.add(flankVent);
  }

  // Chest
  const chest = new THREE.Group();
  chest.position.set(0, 0.29, 0);
  spine.add(chest);

  const chestMain = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.31, 0.28), crimson));
  chestMain.position.set(0, 0.15, 0.02);
  chest.add(chestMain);

  // Sculpted pectoral armor plates angled toward center triangle
  for (const side of [-1, 1]) {
    const pec = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.20, 0.12), crimson));
    pec.position.set(side * 0.135, 0.16, 0.135);
    pec.rotation.y = side * -0.22;
    pec.rotation.z = side * -0.08;
    chest.add(pec);

    const trap = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.20), crimsonDark));
    trap.position.set(side * 0.15, 0.30, -0.01);
    trap.rotation.z = side * -0.26;
    chest.add(trap);

    // Back thruster stabilizer pods
    const backPod = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.24, 0.10), crimsonDark));
    backPod.position.set(side * 0.11, 0.16, -0.14);
    chest.add(backPod);
  }

  // SIGNATURE MARK VI INVERTED TRIANGLE ARC REACTOR + live cyan point light glow
  const arcCollar = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.055, 0.08), crimsonDark));
  arcCollar.position.set(0, 0.305, 0.145);
  chest.add(arcCollar);

  const arcReactor = buildTriangularArcReactor(arcGlowMat, silver, drawnId);
  arcReactor.position.set(0, 0.175, 0.19);
  chest.add(arcReactor);

  const arcPointLight = new THREE.PointLight(0x22d3ee, 1.35, 3.4, 1.8);
  arcPointLight.position.set(0, 0.18, 0.32);
  chest.add(arcPointLight);

  // Subtle sculpted upper-back flight stabilizer winglet flaps
  for (const side of [-1, 1]) {
    const winglet = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.024), crimson));
    winglet.position.set(side * 0.20, 0.24, -0.19);
    winglet.rotation.y = side * 0.42;
    winglet.rotation.z = side * -0.18;
    chest.add(winglet);

    const wingTip = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.02), silver));
    wingTip.position.set(side * 0.23, 0.22, -0.21);
    wingTip.rotation.y = side * 0.48;
    chest.add(wingTip);

    // Shoulder collarbone gold-trimmed actuator bolt
    const bolt = tagMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.03, 10), gold));
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(side * 0.19, 0.265, 0.145);
    chest.add(bolt);
  }

  // Subtle warm studio rim light to make crimson/gold clearcoat pop in dark viewport
  const heroRimLight = new THREE.PointLight(0xfde68a, 0.85, 4.8, 2);
  heroRimLight.position.set(1.15, 0.85, -1.25);
  chest.add(heroRimLight);

  // Cool sky fill light from opposite angle for crisp silhouette separation
  const heroFillLight = new THREE.PointLight(0x38bdf8, 0.65, 4.5, 2);
  heroFillLight.position.set(-1.25, 0.45, 1.15);
  chest.add(heroFillLight);

  // Neck + Sculpted Helmet
  const head = new THREE.Group();
  head.position.set(0, 0.33, 0.02);
  chest.add(head);

  const neck = tagMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.105, 0.12, 12), crimsonDark));
  neck.position.set(0, 0.04, 0);
  head.add(neck);

  // Cranium dome (crimson)
  const helmet = tagMesh(new THREE.Mesh(new THREE.CapsuleGeometry(0.118, 0.09, 10, 18), crimson));
  helmet.position.set(0, 0.20, 0.0);
  helmet.scale.set(0.96, 1.08, 1.08);
  head.add(helmet);

  // Crest ridge (crimson)
  const crest = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.045, 0.22), crimsonDark));
  crest.position.set(0, 0.34, 0.01);
  head.add(crest);

  // Sculpted Gold Faceplate
  const faceplate = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.20, 0.09), gold));
  faceplate.position.set(0, 0.185, 0.092);
  head.add(faceplate);

  // Forehead brow cutout (gold center plate flanked by crimson)
  const brow = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.055, 0.08), gold));
  brow.position.set(0, 0.295, 0.085);
  head.add(brow);

  // Gold chin/jawplate
  const jaw = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.055, 0.10), crimson));
  jaw.position.set(0, 0.092, 0.086);
  head.add(jaw);

  const chinGold = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.032, 0.05), gold));
  chinGold.position.set(0, 0.088, 0.125);
  head.add(chinGold);

  // Glowing Cyan Rectangular Eyes
  for (const side of [-1, 1]) {
    const eye = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.020, 0.02), eyeGlowMat));
    eye.position.set(side * 0.046, 0.222, 0.138);
    eye.rotation.z = side * -0.09;
    head.add(eye);
  }

  // Ear discs (silver)
  for (const side of [-1, 1]) {
    const ear = tagMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.025, 14), silver));
    ear.rotation.z = Math.PI / 2;
    ear.position.set(side * 0.118, 0.195, 0.01);
    head.add(ear);
  }

  // Helper to build articulated arms (gold biceps, silver shoulder/elbow joints, crimson pauldrons & gauntlets)
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.31, 0.24, 0.0);
    chest.add(shoulder);

    // Silver shoulder ball joint
    const sJoint = tagMesh(new THREE.Mesh(new THREE.SphereGeometry(0.082, 16, 12), silver));
    shoulder.add(sJoint);

    // Layered crimson shoulder pauldron
    const pauldron = tagMesh(new THREE.Mesh(new THREE.SphereGeometry(0.115, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.65), crimson));
    pauldron.position.set(side * 0.025, 0.04, 0);
    pauldron.rotation.z = side * -0.45;
    shoulder.add(pauldron);

    const pauldronRim = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.05, 0.17), crimsonDark));
    pauldronRim.position.set(side * 0.07, -0.02, 0);
    pauldronRim.rotation.z = side * -0.35;
    shoulder.add(pauldronRim);

    // Gold upper bicep armor
    const bicep = tagMesh(new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.18, 8, 14), gold));
    bicep.position.set(side * 0.025, -0.17, 0);
    shoulder.add(bicep);

    // Silver inner elbow band
    const bicepBand = tagMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.045, 14), silver));
    bicepBand.position.set(side * 0.025, -0.22, 0);
    shoulder.add(bicepBand);

    // Elbow joint
    const elbow = new THREE.Group();
    elbow.position.set(side * 0.025, -0.31, 0);
    shoulder.add(elbow);

    const eJoint = tagMesh(new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), silver));
    elbow.add(eJoint);

    // Crimson forearm gauntlet
    const forearm = tagMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.086, 0.25, 14), crimson));
    forearm.position.set(0, -0.145, 0);
    elbow.add(forearm);

    const forearmFin = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.20, 0.095), crimsonDark));
    forearmFin.position.set(side * 0.055, -0.135, -0.02);
    elbow.add(forearmFin);

    // Articulated armored fist / gauntlet
    const fist = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.115, 0.098), crimson));
    fist.position.set(0, -0.305, 0.01);
    elbow.add(fist);

    const knuckleGuard = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.036, 0.03), gold));
    knuckleGuard.position.set(0, -0.31, 0.055);
    elbow.add(knuckleGuard);

    // Repulsor palm disc + flight thruster cone
    const palmGlow = tagMesh(new THREE.Mesh(new THREE.CircleGeometry(0.034, 16), arcGlowMat));
    palmGlow.rotation.x = Math.PI / 2;
    palmGlow.position.set(0, -0.365, 0.01);
    elbow.add(palmGlow);

    const handBlast = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.28, 12, 1, true), thrusterMat.clone());
    handBlast.position.set(0, -0.50, 0.01);
    handBlast.rotation.x = Math.PI;
    elbow.add(handBlast);

    return { shoulder, elbow, handBlast };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Helper to build articulated legs (gold sculpted thighs, silver knees, crimson greaves & boots)
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.155, -0.05, 0);
    hips.add(hip);

    // Gold sculpted thigh armor
    const thigh = tagMesh(new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.28, 10, 16), gold));
    thigh.position.set(0, -0.22, 0.01);
    thigh.scale.set(0.96, 1.0, 1.08);
    hip.add(thigh);

    // Side silver mechanical knee-thigh trim
    const thighTrim = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.10), silver));
    thighTrim.position.set(side * 0.088, -0.31, 0.01);
    hip.add(thighTrim);

    // Knee joint
    const knee = new THREE.Group();
    knee.position.set(0, -0.45, 0);
    hip.add(knee);

    const kJoint = tagMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.12, 14), silver));
    kJoint.rotation.z = Math.PI / 2;
    knee.add(kJoint);

    const kneeGuard = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, 0.08), crimson));
    kneeGuard.position.set(0, 0.01, 0.078);
    knee.add(kneeGuard);

    // Crimson lower greave / shin armor
    const shin = tagMesh(new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.074, 0.36, 14), crimson));
    shin.position.set(0, -0.20, -0.005);
    knee.add(shin);

    const shinPlate = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.30, 0.07), crimson));
    shinPlate.position.set(0, -0.19, 0.068);
    shinPlate.rotation.x = -0.06;
    knee.add(shinPlate);

    const calfPod = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.24, 0.08), darkMetal));
    calfPod.position.set(0, -0.18, -0.075);
    knee.add(calfPod);

    // Armored Boot
    const ankle = tagMesh(new THREE.Mesh(new THREE.SphereGeometry(0.066, 12, 10), silver));
    ankle.position.set(0, -0.39, 0);
    knee.add(ankle);

    const bootMain = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.095, 0.28), crimson));
    bootMain.position.set(0, -0.435, 0.055);
    knee.add(bootMain);

    const bootToe = tagMesh(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.062, 0.09), crimsonDark));
    bootToe.position.set(0, -0.452, 0.185);
    knee.add(bootToe);

    // Boot Thruster Cone (visible when flying / jumping)
    const bootBlast = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.42, 14, 1, true), thrusterMat.clone());
    bootBlast.position.set(0, -0.68, 0.02);
    bootBlast.rotation.x = Math.PI;
    knee.add(bootBlast);

    return { hip, knee, bootBlast };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Toggleable Visible Skeleton Rig Bones Helper
  const skeletonHelper = new THREE.Group();
  skeletonHelper.name = 'IronManSkeletonOverlay';
  skeletonHelper.visible = Boolean(spec.showSkeleton);

  skeletonHelper.add(
    buildBoneLine([0, 0.96, 0], [0, 1.35, 0], 0x38bdf8), // spine
    buildBoneLine([0, 1.35, 0], [0, 1.72, 0.02], 0x38bdf8), // chest->head
    buildBoneLine([0, 1.56, 0], [-0.31, 1.56, 0], 0x22d3ee), // L clavicle
    buildBoneLine([-0.31, 1.56, 0], [-0.34, 1.25, 0], 0x22d3ee), // L upper arm
    buildBoneLine([-0.34, 1.25, 0], [-0.34, 0.94, 0], 0x22d3ee), // L forearm
    buildBoneLine([0, 1.56, 0], [0.31, 1.56, 0], 0x22d3ee), // R clavicle
    buildBoneLine([0.31, 1.56, 0], [0.34, 1.25, 0], 0x22d3ee), // R upper arm
    buildBoneLine([0.34, 1.25, 0], [0.34, 0.94, 0], 0x22d3ee), // R forearm
    buildBoneLine([0, 0.96, 0], [-0.155, 0.91, 0], 0x34d399), // L hip
    buildBoneLine([-0.155, 0.91, 0], [-0.155, 0.46, 0], 0x34d399), // L thigh
    buildBoneLine([-0.155, 0.46, 0], [-0.155, 0.03, 0], 0x34d399), // L shin
    buildBoneLine([0, 0.96, 0], [0.155, 0.91, 0], 0x34d399), // R hip
    buildBoneLine([0.155, 0.91, 0], [0.155, 0.46, 0], 0x34d399), // R thigh
    buildBoneLine([0.155, 0.46, 0], [0.155, 0.03, 0], 0x34d399) // R shin
  );
  const jointCoords: [number, number, number][] = [
    [0, 0.96, 0],
    [0, 1.35, 0],
    [0, 1.72, 0.02],
    [-0.31, 1.56, 0],
    [-0.34, 1.25, 0],
    [-0.34, 0.94, 0],
    [0.31, 1.56, 0],
    [0.34, 1.25, 0],
    [0.34, 0.94, 0],
    [-0.155, 0.91, 0],
    [-0.155, 0.46, 0],
    [-0.155, 0.03, 0],
    [0.155, 0.91, 0],
    [0.155, 0.46, 0],
    [0.155, 0.03, 0],
  ];
  for (const pt of jointCoords) {
    skeletonHelper.add(buildJointNode(pt));
  }
  root.add(skeletonHelper);

  // Center vertically so base stands nicely on floor (y ~ 0)
  root.position.y = -0.82;

  const joints: RigJointRefs = {
    root,
    hips,
    spine,
    chest,
    head,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    skeletonHelper,
    baseY: 0.96,
    arcLightMat: arcGlowMat,
    leftThrusterGlow: leftLeg.bootBlast,
    rightThrusterGlow: rightLeg.bootBlast,
    handLeftGlow: leftArm.handBlast,
    handRightGlow: rightArm.handBlast,
  };

  root.userData[RIG_DATA_KEY] = joints;

  // Add razor-sharp armor crease lines matching reference silhouette
  if (!wireframe) {
    attachSharpEdgeLines(root, 0x0b0f1a, 34, 0.36);
  }

  // Apply initial heroic A-pose or requested action immediately
  applyHumanoidActionPose(joints, spec.rigAction ?? 'idle', 0);

  return root;
}

/**
 * Builds a high-detail automotive Performance Car Tire with tread blocks,
 * sidewall lettering ring, 5-spoke metallic alloy rim, perforated brake disc, and red caliper.
 */
export function buildDetailedCarTireGroup(spec: {
  drawnId: string;
  wireframe: boolean;
  isSelected: boolean;
}): THREE.Group {
  const { drawnId, wireframe } = spec;
  const g = new THREE.Group();
  g.name = 'PerformanceCarTire';
  g.userData = { drawnId };

  const rubberMat = new THREE.MeshStandardMaterial({
    color: '#18181b',
    roughness: 0.88,
    metalness: 0.06,
    wireframe,
  });
  const alloyMat = new THREE.MeshPhysicalMaterial({
    color: '#cbd5e1',
    roughness: 0.22,
    metalness: 0.92,
    clearcoat: 0.65,
    wireframe,
  });
  const discMat = new THREE.MeshStandardMaterial({
    color: '#64748b',
    roughness: 0.34,
    metalness: 0.88,
    wireframe,
  });
  const caliperMat = new THREE.MeshStandardMaterial({
    color: '#dc2626',
    roughness: 0.32,
    metalness: 0.45,
    wireframe,
  });

  // Main toroidal rubber tire body
  const tireBody = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.22, 20, 48), rubberMat);
  tireBody.userData = { drawnId };
  g.add(tireBody);

  // Sculpted outer circumferential tread blocks
  const blockGeo = new THREE.BoxGeometry(0.085, 0.032, 0.26);
  const treadCount = 28;
  for (let i = 0; i < treadCount; i++) {
    const angle = (i / treadCount) * Math.PI * 2;
    const block = new THREE.Mesh(blockGeo, rubberMat);
    block.position.set(Math.cos(angle) * 0.775, Math.sin(angle) * 0.775, 0);
    block.rotation.z = angle + Math.PI / 2;
    block.userData = { drawnId };
    g.add(block);
  }

  // Deep-dish metallic outer alloy rim barrel
  const rimBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.34, 32, 1, true), alloyMat);
  rimBarrel.rotation.x = Math.PI / 2;
  rimBarrel.userData = { drawnId };
  g.add(rimBarrel);

  // Dual chrome lip rings
  for (const zOff of [-0.165, 0.165]) {
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.024, 10, 36), alloyMat);
    lip.position.z = zOff;
    lip.userData = { drawnId };
    g.add(lip);
  }

  // Center hub & lug nuts
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.125, 0.16, 20), alloyMat);
  hub.rotation.x = Math.PI / 2;
  hub.position.z = 0.04;
  hub.userData = { drawnId };
  g.add(hub);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    // Split twin-spoke alloy styling
    for (const sOff of [-0.04, 0.04]) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.30, 0.045), alloyMat);
      spoke.position.set(Math.cos(a + sOff * 1.4) * 0.23, Math.sin(a + sOff * 1.4) * 0.23, 0.055);
      spoke.rotation.z = a + sOff * 1.4 - Math.PI / 2;
      spoke.userData = { drawnId };
      g.add(spoke);
    }
    const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.04, 6), discMat);
    lug.rotation.x = Math.PI / 2;
    lug.position.set(Math.cos(a) * 0.068, Math.sin(a) * 0.068, 0.125);
    lug.userData = { drawnId };
    g.add(lug);
  }

  // Ventilated brake rotor + red performance caliper
  const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.036, 28), discMat);
  rotor.rotation.x = Math.PI / 2;
  rotor.position.z = -0.025;
  rotor.userData = { drawnId };
  g.add(rotor);

  const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.19, 0.095), caliperMat);
  caliper.position.set(0.24, 0.05, 0.0);
  caliper.rotation.z = -0.2;
  caliper.userData = { drawnId };
  g.add(caliper);

  return g;
}

function setThrusterOpacity(mesh: THREE.Mesh | undefined, opacity: number, scaleY = 1): void {
  if (!mesh) return;
  const mat = mesh.material as THREE.MeshBasicMaterial;
  mat.opacity = opacity;
  mesh.visible = opacity > 0.02;
  mesh.scale.set(1, scaleY, 1);
}

export function applyHumanoidActionPose(
  j: RigJointRefs,
  action: HumanoidActionMode,
  t: number
): void {
  // Reset baseline transforms cleanly
  j.hips.position.set(0, j.baseY, 0);
  j.hips.rotation.set(0, 0, 0);
  j.spine.rotation.set(0, 0, 0);
  j.chest.rotation.set(0, 0, 0);
  j.head.rotation.set(0, 0, 0);
  j.leftShoulder.rotation.set(0, 0, 0);
  j.leftElbow.rotation.set(0, 0, 0);
  j.rightShoulder.rotation.set(0, 0, 0);
  j.rightElbow.rotation.set(0, 0, 0);
  j.leftHip.rotation.set(0, 0, 0);
  j.leftKnee.rotation.set(0, 0, 0);
  j.rightHip.rotation.set(0, 0, 0);
  j.rightKnee.rotation.set(0, 0, 0);
  setThrusterOpacity(j.leftThrusterGlow, 0);
  setThrusterOpacity(j.rightThrusterGlow, 0);
  setThrusterOpacity(j.handLeftGlow, 0);
  setThrusterOpacity(j.handRightGlow, 0);

  if (j.arcLightMat) {
    j.arcLightMat.emissiveIntensity = 2.6 + Math.sin(t * 3.8) * 0.45;
  }

  if (action === 'tpose') {
    j.leftShoulder.rotation.z = -1.35;
    j.rightShoulder.rotation.z = 1.35;
    return;
  }

  if (action === 'idle') {
    // Heroic Mark VI A-pose matching attached reference image + subtle breathing
    const breath = Math.sin(t * 2.1);
    j.hips.position.y = j.baseY + breath * 0.012;
    j.chest.rotation.x = breath * 0.025;
    j.head.rotation.y = Math.sin(t * 0.9) * 0.08;
    j.leftShoulder.rotation.z = -0.34 - breath * 0.02;
    j.leftElbow.rotation.x = -0.18;
    j.rightShoulder.rotation.z = 0.34 + breath * 0.02;
    j.rightElbow.rotation.x = -0.18;
    j.leftHip.rotation.z = -0.14;
    j.rightHip.rotation.z = 0.14;
    j.leftHip.rotation.x = -0.05;
    j.rightHip.rotation.x = 0.04;
    return;
  }

  if (action === 'run') {
    const w = t * 9.5;
    const s = Math.sin(w);
    const bounce = Math.abs(Math.cos(w)) * 0.08;
    j.hips.position.y = j.baseY + bounce;
    j.hips.rotation.y = s * 0.18;
    j.spine.rotation.x = 0.24;
    j.chest.rotation.y = -s * 0.22;
    j.head.rotation.x = -0.16;

    j.leftHip.rotation.x = s * 0.78;
    j.leftKnee.rotation.x = Math.max(0, -s * 1.15);
    j.rightHip.rotation.x = -s * 0.78;
    j.rightKnee.rotation.x = Math.max(0, s * 1.15);

    j.leftShoulder.rotation.x = -s * 0.82;
    j.leftShoulder.rotation.z = -0.14;
    j.leftElbow.rotation.x = -1.05;
    j.rightShoulder.rotation.x = s * 0.82;
    j.rightShoulder.rotation.z = 0.14;
    j.rightElbow.rotation.x = -1.05;
    return;
  }

  if (action === 'jump') {
    const phase = (t * 2.2) % (Math.PI * 2);
    const airborne = Math.max(0, Math.sin(phase));
    j.hips.position.y = j.baseY + airborne * 0.78;
    j.spine.rotation.x = airborne > 0.2 ? -0.12 : 0.22;
    j.leftShoulder.rotation.z = -0.55 - airborne * 1.85;
    j.rightShoulder.rotation.z = 0.55 + airborne * 1.85;
    j.leftElbow.rotation.x = -0.35;
    j.rightElbow.rotation.x = -0.35;
    j.leftHip.rotation.x = airborne > 0.15 ? -0.52 : -0.25;
    j.leftKnee.rotation.x = airborne > 0.15 ? 0.92 : 0.4;
    j.rightHip.rotation.x = airborne > 0.15 ? -0.38 : -0.25;
    j.rightKnee.rotation.x = airborne > 0.15 ? 0.78 : 0.4;
    setThrusterOpacity(j.leftThrusterGlow, airborne * 0.65, 0.7 + airborne * 0.6);
    setThrusterOpacity(j.rightThrusterGlow, airborne * 0.65, 0.7 + airborne * 0.6);
    return;
  }

  if (action === 'fly') {
    const hover = Math.sin(t * 3.2) * 0.12;
    const flicker = 0.75 + Math.sin(t * 28) * 0.18;
    j.hips.position.y = j.baseY + 0.55 + hover;
    j.hips.rotation.x = 0.18;
    j.spine.rotation.x = -0.12;
    j.head.rotation.x = -0.18;

    j.leftShoulder.rotation.z = -0.48;
    j.leftShoulder.rotation.x = 0.25;
    j.leftElbow.rotation.x = -0.15;
    j.rightShoulder.rotation.z = 0.48;
    j.rightShoulder.rotation.x = 0.25;
    j.rightElbow.rotation.x = -0.15;

    j.leftHip.rotation.z = -0.16;
    j.leftHip.rotation.x = 0.14;
    j.rightHip.rotation.z = 0.14;
    j.rightHip.rotation.x = 0.24;
    j.rightKnee.rotation.x = 0.28;

    setThrusterOpacity(j.leftThrusterGlow, flicker, 1.05 + Math.sin(t * 22) * 0.18);
    setThrusterOpacity(j.rightThrusterGlow, flicker, 1.05 + Math.cos(t * 22) * 0.18);
    setThrusterOpacity(j.handLeftGlow, flicker * 0.72, 0.85);
    setThrusterOpacity(j.handRightGlow, flicker * 0.72, 0.85);
    return;
  }

  if (action === 'wave') {
    const breath = Math.sin(t * 2.4);
    j.hips.position.y = j.baseY + breath * 0.014;
    j.head.rotation.y = 0.14 + Math.sin(t * 1.5) * 0.08;
    j.leftShoulder.rotation.z = -0.32;
    j.leftElbow.rotation.x = -0.2;
    j.rightShoulder.rotation.z = 2.45;
    j.rightShoulder.rotation.x = -0.15;
    j.rightElbow.rotation.z = Math.sin(t * 7.2) * 0.42;
    j.rightElbow.rotation.x = -0.35;
    j.leftHip.rotation.z = -0.12;
    j.rightHip.rotation.z = 0.12;
  }
}

export function updateSkeletalRigsInGroup(
  objectsGroup: THREE.Group,
  getMeta: (drawnId: string) => { rigAction?: HumanoidActionMode; showSkeleton?: boolean } | undefined,
  elapsedSec: number
): void {
  objectsGroup.traverse((node) => {
    const joints = node.userData?.[RIG_DATA_KEY] as RigJointRefs | undefined;
    if (!joints) return;
    const ownerId =
      typeof node.userData?.drawnId === 'string'
        ? node.userData.drawnId
        : typeof node.parent?.userData?.drawnId === 'string'
          ? node.parent.userData.drawnId
          : '';
    const meta = ownerId ? getMeta(ownerId) : undefined;
    joints.skeletonHelper.visible = Boolean(meta?.showSkeleton);
    applyHumanoidActionPose(joints, meta?.rigAction ?? 'idle', elapsedSec);
  });
}
