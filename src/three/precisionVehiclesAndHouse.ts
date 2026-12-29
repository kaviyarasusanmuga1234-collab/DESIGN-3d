import * as THREE from 'three';

const PRECISION_META_KEY = '__precisionAssemblyMeta';

export interface PrecisionAssemblyMeta {
  kind: 'car' | 'lorry' | 'house';
  roofGroup?: THREE.Group;
  roofBaseY?: number;
  fanBladeGroup?: THREE.Group;
  wheelMeshes?: THREE.Object3D[];
}

function makePaintedMat(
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
    clearcoat: metalness > 0.4 ? 0.92 : 0.18,
    clearcoatRoughness: 0.12,
    wireframe,
    ...(emissive !== undefined
      ? { emissive: new THREE.Color(emissive), emissiveIntensity }
      : {}),
  });
}

export function attachSharpEdgeLines(
  root: THREE.Object3D,
  colorHex: string | number = 0x0f172a,
  thresholdDeg = 28,
  opacity = 0.52
): void {
  const lineMat = new THREE.LineBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity,
  });
  const toAttach: Array<{ mesh: THREE.Mesh; edges: THREE.LineSegments }> = [];
  root.traverse((node) => {
    if (
      node instanceof THREE.Mesh &&
      node.geometry instanceof THREE.BufferGeometry &&
      !node.userData?.isEdgeOverlay &&
      !node.userData?.skipSharpEdge
    ) {
      const eg = new THREE.EdgesGeometry(node.geometry, thresholdDeg);
      const lines = new THREE.LineSegments(eg, lineMat);
      lines.userData = { isEdgeOverlay: true };
      lines.renderOrder = 2;
      toAttach.push({ mesh: node, edges: lines });
    }
  });
  for (const item of toAttach) {
    item.mesh.add(item.edges);
  }
}

function buildFlushedWheel(
  radius: number,
  width: number,
  rimColor: number,
  wireframe: boolean,
  drawnId: string
): THREE.Group {
  const g = new THREE.Group();
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x15171c,
    roughness: 0.92,
    metalness: 0.06,
    wireframe,
  });
  const rimMat = makePaintedMat(rimColor, 0.94, 0.18, wireframe);
  const discMat = makePaintedMat(0x64748b, 0.88, 0.34, wireframe);

  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, width, 28),
    rubberMat
  );
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  tire.userData = { drawnId };
  g.add(tire);

  const outerBevel = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.84, radius * 0.13, 12, 24),
    rubberMat
  );
  outerBevel.rotation.y = Math.PI / 2;
  outerBevel.position.x = width * 0.38;
  outerBevel.userData = { drawnId, skipSharpEdge: true };
  g.add(outerBevel);

  const outerBevel2 = outerBevel.clone();
  outerBevel2.position.x = -width * 0.38;
  g.add(outerBevel2);

  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width * 1.03, 20),
    rimMat
  );
  rim.rotation.z = Math.PI / 2;
  rim.userData = { drawnId };
  g.add(rim);

  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.42, radius * 0.42, width * 1.06, 14),
    discMat
  );
  disc.rotation.z = Math.PI / 2;
  disc.userData = { drawnId, skipSharpEdge: true };
  g.add(disc);

  // 5 crisp metallic spokes
  for (let s = 0; s < 5; s++) {
    const ang = (s / 5) * Math.PI * 2;
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(width * 1.08, radius * 0.11, radius * 0.56),
      rimMat
    );
    spoke.rotation.x = ang;
    spoke.userData = { drawnId, skipSharpEdge: true };
    g.add(spoke);
  }

  return g;
}

/**
 * Tightly-connected, sharp-edged Sports Car / Coupe built with beveled ExtrudeGeometry
 * so cabin, hood, bumpers, lights, spoiler, and all 4 wheels share exact contact seams.
 */
export function buildPrecisionSportsCarGroup(spec: {
  drawnId: string;
  color: string;
  wireframe: boolean;
  isSelected: boolean;
  sharpEdges?: boolean;
}): THREE.Group {
  const { drawnId, color, wireframe } = spec;
  const tag = <T extends THREE.Object3D>(o: T): T => {
    o.userData = { ...(o.userData || {}), drawnId };
    return o;
  };

  const root = tag(new THREE.Group());
  root.name = 'PrecisionSportsCar';

  const bodyPaint = makePaintedMat(color || '#dc2626', 0.78, 0.2, wireframe);
  const carbon = makePaintedMat('#111827', 0.45, 0.42, wireframe);
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    metalness: 0.2,
    roughness: 0.08,
    transmission: 0.45,
    ior: 1.5,
    transparent: true,
    opacity: 0.84,
    wireframe,
  });
  const headlightMat = makePaintedMat('#e0f2fe', 0.1, 0.08, wireframe, '#7dd3fc', 2.4);
  const taillightMat = makePaintedMat('#ef4444', 0.15, 0.12, wireframe, '#ef4444', 2.1);
  const chrome = makePaintedMat('#cbd5e1', 0.96, 0.14, wireframe);

  // Side silhouette extruded across width X — single cohesive sharp-edged monocoque!
  const profile = new THREE.Shape();
  profile.moveTo(-1.32, 0.22); // rear bumper bottom
  profile.lineTo(-1.36, 0.56); // rear tail edge
  profile.lineTo(-1.26, 0.68); // rear deck
  profile.lineTo(-0.82, 0.70); // rear spoiler base
  profile.lineTo(-0.46, 0.98); // rear glass slope
  profile.lineTo(0.24, 0.99);  // roof line
  profile.lineTo(0.68, 0.68);  // windshield slope
  profile.lineTo(1.26, 0.56);  // sculpted hood
  profile.lineTo(1.38, 0.36);  // front nose
  profile.lineTo(1.34, 0.20);  // front splitter edge
  profile.lineTo(-1.32, 0.22);
  profile.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(profile, {
    depth: 1.18,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  // Rotate so length is along +Z (facing forward) and width along X
  bodyGeo.translate(0, 0, -0.59);
  bodyGeo.rotateY(-Math.PI / 2);
  const bodyMesh = tag(new THREE.Mesh(bodyGeo, bodyPaint));
  bodyMesh.castShadow = true;
  root.add(bodyMesh);

  // Underbody flat floorpan connecting front & rear axles
  const underbody = tag(new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.09, 2.66), carbon));
  underbody.position.set(0, 0.20, 0.0);
  root.add(underbody);

  // Front aggressive splitter + side skirts flush against lower body
  const splitter = tag(new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.05, 0.26), carbon));
  splitter.position.set(0, 0.19, 1.32);
  root.add(splitter);

  for (const s of [-1, 1]) {
    const skirt = tag(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 1.56), carbon));
    skirt.position.set(s * 0.63, 0.21, 0.0);
    root.add(skirt);
  }

  // Windshield & rear glass inset cleanly onto cabin slopes
  const windshield = tag(new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.04, 0.56), glass));
  windshield.position.set(0, 0.85, 0.48);
  windshield.rotation.x = 0.62;
  root.add(windshield);

  const rearGlass = tag(new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.04, 0.48), glass));
  rearGlass.position.set(0, 0.86, -0.64);
  rearGlass.rotation.x = -0.68;
  root.add(rearGlass);

  // Side windows flush on cabin flanks
  for (const s of [-1, 1]) {
    const sideWin = tag(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.23, 0.88), glass));
    sideWin.position.set(s * 0.635, 0.80, -0.08);
    root.add(sideWin);

    // Connected side mirror on stalk
    const stalk = tag(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.04, 0.04), carbon));
    stalk.position.set(s * 0.67, 0.72, 0.34);
    root.add(stalk);
    const mirrorCap = tag(new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.065, 0.09), bodyPaint));
    mirrorCap.position.set(s * 0.73, 0.74, 0.34);
    root.add(mirrorCap);
  }

  // Front grille + sharp LED headlights
  const grille = tag(new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.06), carbon));
  grille.position.set(0, 0.34, 1.37);
  root.add(grille);

  for (const s of [-1, 1]) {
    const hl = tag(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.075, 0.06), headlightMat));
    hl.position.set(s * 0.44, 0.46, 1.35);
    hl.rotation.z = s * -0.14;
    root.add(hl);
  }

  // Rear diffuser + twin chrome exhausts + full-width LED tail light bar
  const diffuser = tag(new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 0.10), carbon));
  diffuser.position.set(0, 0.26, -1.35);
  root.add(diffuser);

  const tailBar = tag(new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.065, 0.05), taillightMat));
  tailBar.position.set(0, 0.56, -1.36);
  root.add(tailBar);

  for (const s of [-1, 1]) {
    const exhaust = tag(
      new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.12, 16), chrome)
    );
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(s * 0.28, 0.26, -1.39);
    root.add(exhaust);
  }

  // GT Rear Wing anchored by twin uprights flush to rear deck
  for (const s of [-1, 1]) {
    const pylon = tag(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.20, 0.10), carbon));
    pylon.position.set(s * 0.38, 0.78, -1.14);
    root.add(pylon);
  }
  const wing = tag(new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.04, 0.24), carbon));
  wing.position.set(0, 0.89, -1.16);
  wing.rotation.x = -0.14;
  root.add(wing);

  // Connected wheel axles + 4 flush-seated wheels touching ground plane y=0
  const wheelR = 0.26;
  const wheelCoords: Array<[number, number]> = [
    [-0.64, 0.82],
    [0.64, 0.82],
    [-0.64, -0.82],
    [0.64, -0.82],
  ];
  const axleMat = carbon;
  for (const az of [0.82, -0.82]) {
    const axle = tag(new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 1.32, 10), axleMat));
    axle.rotation.z = Math.PI / 2;
    axle.position.set(0, wheelR, az);
    root.add(axle);
  }
  const wheelMeshes: THREE.Object3D[] = [];
  for (const [wx, wz] of wheelCoords) {
    const wheel = buildFlushedWheel(wheelR, 0.20, 0xe2e8f0, wireframe, drawnId);
    wheel.position.set(wx, wheelR, wz);
    root.add(wheel);
    wheelMeshes.push(wheel);
  }

  if (spec.sharpEdges !== false && !wireframe) {
    attachSharpEdgeLines(root, 0x0b1220, 32, 0.42);
  }

  root.userData[PRECISION_META_KEY] = { kind: 'car', wheelMeshes } satisfies PrecisionAssemblyMeta;
  return root;
}

/**
 * Heavy Cargo Lorry / Truck with continuous steel chassis rails, forward angled cab,
 * ribbed cargo box connected directly onto the rails, and 6 flush-mounted heavy wheels on 3 axles.
 */
export function buildPrecisionLorryGroup(spec: {
  drawnId: string;
  color: string;
  wireframe: boolean;
  isSelected: boolean;
  sharpEdges?: boolean;
}): THREE.Group {
  const { drawnId, color, wireframe } = spec;
  const tag = <T extends THREE.Object3D>(o: T): T => {
    o.userData = { ...(o.userData || {}), drawnId };
    return o;
  };

  const root = tag(new THREE.Group());
  root.name = 'PrecisionLorry';

  const cabPaint = makePaintedMat(color || '#f59e0b', 0.65, 0.26, wireframe);
  const cargoMat = makePaintedMat('#e2e8f0', 0.42, 0.36, wireframe);
  const steelMat = makePaintedMat('#1e293b', 0.72, 0.44, wireframe);
  const chrome = makePaintedMat('#cbd5e1', 0.96, 0.14, wireframe);
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    metalness: 0.2,
    roughness: 0.1,
    transparent: true,
    opacity: 0.85,
    wireframe,
  });
  const headlightMat = makePaintedMat('#fef9c3', 0.1, 0.1, wireframe, '#fde047', 2.2);
  const taillightMat = makePaintedMat('#ef4444', 0.15, 0.12, wireframe, '#ef4444', 1.9);

  // Continuous twin steel chassis rails connecting cab and cargo container seamlessly
  for (const s of [-1, 1]) {
    const rail = tag(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 3.62), steelMat));
    rail.position.set(s * 0.42, 0.38, -0.05);
    root.add(rail);
  }
  const deckPlate = tag(new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.08, 3.55), steelMat));
  deckPlate.position.set(0, 0.46, -0.05);
  root.add(deckPlate);

  // Forward Truck Cab with crisp angled roof & windshield
  const cabBody = tag(new THREE.Mesh(new THREE.BoxGeometry(1.24, 1.06, 0.98), cabPaint));
  cabBody.position.set(0, 1.02, 1.24);
  root.add(cabBody);

  const cabNose = tag(new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.56, 0.32), cabPaint));
  cabNose.position.set(0, 0.77, 1.84);
  root.add(cabNose);

  const bumper = tag(new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.20, 0.18), chrome));
  bumper.position.set(0, 0.42, 1.94);
  root.add(bumper);

  const grille = tag(new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.40, 0.06), chrome));
  grille.position.set(0, 0.76, 2.00);
  root.add(grille);

  for (const s of [-1, 1]) {
    const hl = tag(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.05), headlightMat));
    hl.position.set(s * 0.48, 0.62, 2.00);
    root.add(hl);

    // Chrome exhaust stacks bolted behind cab
    const exhaust = tag(
      new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.38, 12), chrome)
    );
    exhaust.position.set(s * 0.64, 1.26, 0.74);
    root.add(exhaust);

    // Side mirrors mounted on door brackets
    const stalk = tag(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.03), steelMat));
    stalk.position.set(s * 0.69, 1.22, 1.56);
    root.add(stalk);
    const mirror = tag(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.08), steelMat));
    mirror.position.set(s * 0.76, 1.18, 1.56);
    root.add(mirror);
  }

  const windshield = tag(new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.38, 0.05), glass));
  windshield.position.set(0, 1.24, 1.74);
  root.add(windshield);

  // Connected heavy Cargo Container Box seated flush on chassis rails
  const cargoBox = tag(new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.38, 2.52), cargoMat));
  cargoBox.position.set(0, 1.19, -0.58);
  root.add(cargoBox);

  // Vertical reinforcement ribs along cargo sides
  for (let i = -3; i <= 3; i++) {
    for (const s of [-1, 1]) {
      const rib = tag(new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.32, 0.05), chrome));
      rib.position.set(s * 0.688, 1.19, -0.58 + i * 0.35);
      root.add(rib);
    }
  }

  // Rear cargo door center seam + tail lights
  const doorSeam = tag(new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.30, 0.04), steelMat));
  doorSeam.position.set(0, 1.19, -1.85);
  root.add(doorSeam);

  for (const s of [-1, 1]) {
    const tl = tag(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.05), taillightMat));
    tl.position.set(s * 0.48, 0.42, -1.87);
    root.add(tl);

    // Fuel tanks under cargo frame
    const tank = tag(
      new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.56, 14), chrome)
    );
    tank.rotation.x = Math.PI / 2;
    tank.position.set(s * 0.58, 0.34, 0.35);
    root.add(tank);
  }

  // 3 steel axles + 6 flush-mounted heavy wheels grounded at y = 0
  const wheelR = 0.30;
  const axleZs = [1.38, -0.78, -1.46];
  const wheelMeshes: THREE.Object3D[] = [];
  for (const az of axleZs) {
    const axle = tag(new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 1.36, 12), steelMat));
    axle.rotation.z = Math.PI / 2;
    axle.position.set(0, wheelR, az);
    root.add(axle);

    for (const s of [-1, 1]) {
      const wheel = buildFlushedWheel(wheelR, 0.22, 0x94a3b8, wireframe, drawnId);
      wheel.position.set(s * 0.64, wheelR, az);
      root.add(wheel);
      wheelMeshes.push(wheel);
    }
  }

  if (spec.sharpEdges !== false && !wireframe) {
    attachSharpEdgeLines(root, 0x0f172a, 30, 0.46);
  }

  root.userData[PRECISION_META_KEY] = { kind: 'lorry', wheelMeshes } satisfies PrecisionAssemblyMeta;
  return root;
}

/**
 * Architectural Connected House with hollow interior walls, framed door & windows,
 * SEPARABLE / LIFTABLE Pitched Roof, and optional spinning Interior Ceiling Fan!
 */
export function buildPrecisionHouseGroup(spec: {
  drawnId: string;
  color: string;
  wireframe: boolean;
  isSelected: boolean;
  hasInteriorFan?: boolean;
  roofSeparated?: boolean;
  sharpEdges?: boolean;
}): THREE.Group {
  const { drawnId, color, wireframe } = spec;
  const tag = <T extends THREE.Object3D>(o: T): T => {
    o.userData = { ...(o.userData || {}), drawnId };
    return o;
  };

  const root = tag(new THREE.Group());
  root.name = 'PrecisionHouse';

  const wallMat = makePaintedMat(color || '#e2e8f0', 0.08, 0.72, wireframe);
  const stoneMat = makePaintedMat('#475569', 0.14, 0.85, wireframe);
  const roofMat = makePaintedMat('#991b1b', 0.22, 0.56, wireframe);
  const woodMat = makePaintedMat('#78350f', 0.12, 0.68, wireframe);
  const winGlowMat = makePaintedMat('#fef3c7', 0.08, 0.12, wireframe, '#fde68a', 0.9);
  const metalMat = makePaintedMat('#cbd5e1', 0.88, 0.24, wireframe);

  // Foundation slab
  const foundation = tag(new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 2.0), stoneMat));
  foundation.position.set(0, 0.08, 0);
  root.add(foundation);

  // Interior wooden floor
  const floor = tag(new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.05, 1.76), woodMat));
  floor.position.set(0, 0.185, 0);
  root.add(floor);

  const wallH = 1.25;
  const wallY = 0.16 + wallH / 2;
  const thick = 0.12;

  // 4 Separate perimeter walls leaving the interior open & inspectable when roof lifts!
  const backWall = tag(new THREE.Mesh(new THREE.BoxGeometry(2.24, wallH, thick), wallMat));
  backWall.position.set(0, wallY, -0.86);
  root.add(backWall);

  const leftWall = tag(new THREE.Mesh(new THREE.BoxGeometry(thick, wallH, 1.84), wallMat));
  leftWall.position.set(-1.06, wallY, 0);
  root.add(leftWall);

  const rightWall = tag(new THREE.Mesh(new THREE.BoxGeometry(thick, wallH, 1.84), wallMat));
  rightWall.position.set(1.06, wallY, 0);
  root.add(rightWall);

  // Front wall split around centered doorway opening
  const fwLeft = tag(new THREE.Mesh(new THREE.BoxGeometry(0.84, wallH, thick), wallMat));
  fwLeft.position.set(-0.70, wallY, 0.86);
  root.add(fwLeft);

  const fwRight = tag(new THREE.Mesh(new THREE.BoxGeometry(0.84, wallH, thick), wallMat));
  fwRight.position.set(0.70, wallY, 0.86);
  root.add(fwRight);

  const fwTop = tag(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, thick), wallMat));
  fwTop.position.set(0, wallY + wallH / 2 - 0.17, 0.86);
  root.add(fwTop);

  // Wooden Front Door
  const door = tag(new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.88, 0.06), woodMat));
  door.position.set(0, 0.60, 0.87);
  root.add(door);

  const doorKnob = tag(new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), metalMat));
  doorKnob.position.set(0.18, 0.58, 0.92);
  root.add(doorKnob);

  // Framed windows
  for (const s of [-1, 1]) {
    const frame = tag(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.06), woodMat));
    frame.position.set(s * 0.68, 0.84, 0.91);
    root.add(frame);
    const pane = tag(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.07), winGlowMat));
    pane.position.set(s * 0.68, 0.84, 0.91);
    root.add(pane);
  }

  // Interior Ceiling Fan (mounted cleanly inside house ceiling!)
  let fanBladeGroup: THREE.Group | undefined;
  if (spec.hasInteriorFan !== false) {
    const fanRoot = tag(new THREE.Group());
    fanRoot.position.set(0, 1.24, 0);
    const downRod = tag(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.24, 12), metalMat));
    downRod.position.y = 0.08;
    fanRoot.add(downRod);

    const mountCap = tag(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.05, 14), metalMat));
    mountCap.position.y = 0.19;
    fanRoot.add(mountCap);

    fanBladeGroup = tag(new THREE.Group());
    const motorHub = tag(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 16), makePaintedMat('#0f172a', 0.8, 0.25, wireframe)));
    fanBladeGroup.add(motorHub);

    for (let b = 0; b < 4; b++) {
      const arm = tag(new THREE.Group());
      arm.rotation.y = (b * Math.PI) / 2;
      const blade = tag(
        new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.018, 0.11), makePaintedMat('#38bdf8', 0.65, 0.28, wireframe))
      );
      blade.position.set(0.30, 0, 0);
      blade.rotation.x = 0.12;
      arm.add(blade);
      fanBladeGroup.add(arm);
    }
    fanRoot.add(fanBladeGroup);
    root.add(fanRoot);
  }

  // Separable Pitched Roof Group
  const roofGroup = tag(new THREE.Group());
  const roofBaseY = 1.42;
  roofGroup.position.set(0, roofBaseY + (spec.roofSeparated ? 1.15 : 0), 0);

  const gableShape = new THREE.Shape();
  gableShape.moveTo(-1.32, 0);
  gableShape.lineTo(1.32, 0);
  gableShape.lineTo(0, 0.78);
  gableShape.closePath();

  const gableGeo = new THREE.ExtrudeGeometry(gableShape, {
    depth: 2.18,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  gableGeo.translate(0, 0, -1.09);
  const roofMesh = tag(new THREE.Mesh(gableGeo, roofMat));
  roofMesh.castShadow = true;
  roofGroup.add(roofMesh);

  // Chimney bolted onto roof slope
  const chimney = tag(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.48, 0.24), stoneMat));
  chimney.position.set(0.62, 0.56, -0.45);
  roofGroup.add(chimney);

  root.add(roofGroup);

  if (spec.sharpEdges !== false && !wireframe) {
    attachSharpEdgeLines(root, 0x0f172a, 30, 0.4);
  }

  root.userData[PRECISION_META_KEY] = {
    kind: 'house',
    roofGroup,
    roofBaseY,
    fanBladeGroup,
  } satisfies PrecisionAssemblyMeta;

  return root;
}

export function updatePrecisionAssembliesInGroup(
  objectsGroup: THREE.Group,
  getMeta: (drawnId: string) => {
    roofSeparated?: boolean;
    fanSpinSpeed?: number;
    smartActionMode?: string;
  } | undefined,
  elapsedSec: number
): void {
  objectsGroup.traverse((node) => {
    const pMeta = node.userData?.[PRECISION_META_KEY] as PrecisionAssemblyMeta | undefined;
    if (!pMeta) return;
    const ownerId =
      typeof node.userData?.drawnId === 'string'
        ? node.userData.drawnId
        : typeof node.parent?.userData?.drawnId === 'string'
          ? node.parent.userData.drawnId
          : '';
    const live = ownerId ? getMeta(ownerId) : undefined;

    if (pMeta.kind === 'house') {
      if (pMeta.roofGroup && pMeta.roofBaseY !== undefined) {
        const targetY = pMeta.roofBaseY + (live?.roofSeparated ? 1.18 : 0);
        pMeta.roofGroup.position.y += (targetY - pMeta.roofGroup.position.y) * 0.14;
      }
      if (pMeta.fanBladeGroup) {
        const spin = live?.fanSpinSpeed ?? 5.5;
        pMeta.fanBladeGroup.rotation.y = elapsedSec * spin;
      }
    }

    if ((pMeta.kind === 'car' || pMeta.kind === 'lorry') && pMeta.wheelMeshes) {
      const shouldRoll = live?.smartActionMode === 'car_drive';
      if (shouldRoll) {
        for (const w of pMeta.wheelMeshes) {
          w.rotation.x = elapsedSec * 6.5;
        }
      }
    }
  });
}
