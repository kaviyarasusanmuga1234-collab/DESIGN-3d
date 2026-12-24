import * as THREE from 'three';
import type { BlueprintPart, PartOverride, PartShapeType, RenderMode } from '../types/hololab';
import type { ProceduralTexturePack } from './proceduralTextures';
import { MATERIAL_FINISH_PRESETS } from '../utils/blueprintLogic';
import { applyPbrSurfaceSpecToMaterialParams } from './pbrTextureGenerator';

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  const w = width / 2;
  const h = height / 2;
  const r = Math.min(radius, w * 0.45, h * 0.45);
  s.moveTo(-w + r, -h);
  s.lineTo(w - r, -h);
  s.quadraticCurveTo(w, -h, w, -h + r);
  s.lineTo(w, h - r);
  s.quadraticCurveTo(w, h, w - r, h);
  s.lineTo(-w + r, h);
  s.quadraticCurveTo(-w, h, -w, h - r);
  s.lineTo(-w, -h + r);
  s.quadraticCurveTo(-w, -h, -w + r, -h);
  return s;
}

function createMaterialForPart(
  part: BlueprintPart,
  override: PartOverride | undefined,
  textures: ProceduralTexturePack,
  renderMode: RenderMode,
  isSelected: boolean,
  isHovered: boolean,
  isSoftwareGl: boolean
): THREE.MeshPhysicalMaterial {
  const finishPreset = override?.finish ? MATERIAL_FINISH_PRESETS[override.finish] : null;
  const baseColor = override?.color ?? finishPreset?.color ?? part.color;
  const metalness = override?.metalness ?? finishPreset?.metalness ?? part.metalness;
  const roughness = override?.roughness ?? finishPreset?.roughness ?? part.roughness;
  const emissive = override?.emissive ?? finishPreset?.emissive ?? part.emissive ?? '#000000';
  const emissiveIntensity =
    override?.emissiveIntensity ?? finishPreset?.emissiveIntensity ?? part.emissiveIntensity ?? 0;
  const opacity = finishPreset?.opacity ?? part.opacity ?? 1;

  if (renderMode === 'hologram') {
    const holoColor = isSelected ? '#f59e0b' : isHovered ? '#7dd3fc' : '#38bdf8';
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(holoColor),
      emissive: new THREE.Color(isSelected ? '#f59e0b' : '#0284c7'),
      emissiveIntensity: isSelected ? 0.95 : isHovered ? 0.72 : 0.48,
      metalness: 0.25,
      roughness: 0.18,
      transparent: true,
      opacity: isSelected ? 0.56 : 0.34,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  }

  const isGlass = opacity < 0.85;
  const hasCustomSurface = Boolean(override?.finish || override?.color);
  const bevelBoost = override?.bevelAmount ?? 0;
  const subsurfLevel = override?.subdivideLevel ?? 0;
  const effectiveRoughness = Math.max(
    0.05,
    roughness * (1 - subsurfLevel * 0.08 - bevelBoost * 0.06)
  );
  const matParams: THREE.MeshPhysicalMaterialParameters = {
    color: new THREE.Color(baseColor),
    metalness: isGlass ? 0.08 : metalness,
    roughness: effectiveRoughness,
    emissive: new THREE.Color(
      isSelected ? (hasCustomSurface ? baseColor : '#0ea5e9') : emissive
    ),
    emissiveIntensity: isSelected
      ? hasCustomSurface
        ? Math.max(emissiveIntensity + 0.14, 0.18)
        : Math.max(emissiveIntensity + 0.24, 0.28)
      : isHovered
        ? Math.max(emissiveIntensity + 0.14, 0.16)
        : emissiveIntensity,
    clearcoat:
      metalness > 0.75 || isGlass || bevelBoost > 0 || subsurfLevel > 0
        ? Math.min(1, 0.65 + bevelBoost * 0.25 + subsurfLevel * 0.1)
        : 0.15,
    clearcoatRoughness: isGlass ? 0.08 : Math.max(0.06, 0.22 - bevelBoost * 0.1),
    wireframe: Boolean(override?.wireframe),
  };

  if (isGlass && !override?.wireframe) {
    matParams.transparent = true;
    matParams.opacity = isSoftwareGl ? Math.max(0.32, opacity) : opacity;
    matParams.depthWrite = false;
  }

  if (override?.pbrTextureId) {
    applyPbrSurfaceSpecToMaterialParams(matParams, override.pbrTextureId, isSoftwareGl);
  } else if (part.textureType === 'brushedMetal') {
    matParams.bumpMap = textures.brushedBump;
    matParams.bumpScale = 0.008;
  } else if (part.textureType === 'carbon') {
    matParams.bumpMap = textures.carbonBump;
    matParams.bumpScale = 0.015;
  } else if (part.textureType === 'pcb' && !override?.finish && !override?.color) {
    matParams.map = textures.pcbAlbedo;
    matParams.color = new THREE.Color('#ffffff');
  }

  return new THREE.MeshPhysicalMaterial(matParams);
}

function addHologramEdges(mesh: THREE.Mesh, colorHex: number, opacity: number): void {
  const edgesGeo = new THREE.EdgesGeometry(mesh.geometry, 24);
  const edgesMat = new THREE.LineBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity,
  });
  const line = new THREE.LineSegments(edgesGeo, edgesMat);
  line.userData.isEdgeOverlay = true;
  line.userData.partId = mesh.userData.partId;
  line.raycast = () => {};
  mesh.add(line);
}

/**
 * Builds a rich multi-element composite THREE.Group for a BlueprintPart.
 * Every part uses real bevels, cutouts, lenses, coils, or stacked engineering sub-details.
 */
export function buildPartGroup(
  part: BlueprintPart,
  override: PartOverride | undefined,
  textures: ProceduralTexturePack,
  renderMode: RenderMode,
  isSelected: boolean,
  isHovered: boolean,
  isSoftwareGl: boolean
): THREE.Group {
  const group = new THREE.Group();
  group.name = part.id;
  group.userData.partId = part.id;

  const shape: PartShapeType = override?.shape ?? part.shape;
  const primaryMat = createMaterialForPart(
    part,
    override,
    textures,
    renderMode,
    isSelected,
    isHovered,
    isSoftwareGl
  );

  const accentMetalMat = new THREE.MeshStandardMaterial({
    color: renderMode === 'hologram' ? '#7dd3fc' : '#cbd5e1',
    metalness: 0.92,
    roughness: 0.22,
    emissive: renderMode === 'hologram' ? '#0284c7' : '#000000',
    emissiveIntensity: renderMode === 'hologram' ? 0.55 : 0,
    transparent: renderMode === 'hologram',
    opacity: renderMode === 'hologram' ? 0.5 : 1,
  });

  const lensMat = new THREE.MeshPhysicalMaterial({
    color: renderMode === 'hologram' ? '#38bdf8' : '#082f49',
    metalness: 0.15,
    roughness: 0.05,
    clearcoat: 1,
    emissive: '#0ea5e9',
    emissiveIntensity: renderMode === 'hologram' ? 0.9 : 0.35,
    transparent: true,
    opacity: renderMode === 'hologram' ? 0.6 : 0.88,
  });

  const registerMesh = (mesh: THREE.Mesh, addEdges = true) => {
    mesh.castShadow = !isSoftwareGl && renderMode === 'realistic';
    mesh.receiveShadow = !isSoftwareGl && renderMode === 'realistic';
    mesh.userData.partId = part.id;
    if (renderMode === 'hologram' && addEdges) {
      addHologramEdges(mesh, isSelected ? 0xf59e0b : 0x38bdf8, isSelected ? 0.95 : 0.58);
    } else if (isSelected && addEdges) {
      addHologramEdges(mesh, 0x38bdf8, 0.82);
    }
    group.add(mesh);
  };

  switch (shape) {
    case 'roundedPlate': {
      const rShape = createRoundedRectShape(1, 1, 0.14);
      const geo = new THREE.ExtrudeGeometry(rShape, {
        depth: 0.85,
        bevelEnabled: true,
        bevelThickness: 0.075,
        bevelSize: 0.025,
        bevelSegments: 3,
      });
      geo.center();
      const mesh = new THREE.Mesh(geo, primaryMat);
      registerMesh(mesh);

      // If this is an OLED display in realistic mode, add the crisp illuminated UI panel on front face
      if (part.textureType === 'oledScreen' && renderMode === 'realistic') {
        const screenGeo = new THREE.PlaneGeometry(0.92, 0.94);
        const screenMat = new THREE.MeshStandardMaterial({
          map: textures.oledDisplay,
          emissiveMap: textures.oledDisplay,
          emissive: new THREE.Color('#ffffff'),
          emissiveIntensity: 0.72,
          roughness: 0.12,
          metalness: 0.05,
        });
        const screenMesh = new THREE.Mesh(screenGeo, screenMat);
        screenMesh.position.z = 0.51;
        screenMesh.userData.partId = part.id;
        screenMesh.userData.isScreenPanel = true;
        group.add(screenMesh);
      }
      break;
    }

    case 'phoneFrame': {
      // Hollow rounded perimeter titanium chassis with side volume/power buttons
      const outer = createRoundedRectShape(1, 1, 0.15);
      const hole = createRoundedRectShape(0.89, 0.94, 0.1);
      outer.holes.push(hole);
      const frameGeo = new THREE.ExtrudeGeometry(outer, {
        depth: 0.86,
        bevelEnabled: true,
        bevelThickness: 0.07,
        bevelSize: 0.018,
        bevelSegments: 3,
      });
      frameGeo.center();
      registerMesh(new THREE.Mesh(frameGeo, primaryMat));

      // Internal midplate structural rib
      const midGeo = new THREE.BoxGeometry(0.86, 0.9, 0.14);
      const midMat = accentMetalMat.clone();
      midMat.color.set(renderMode === 'hologram' ? '#38bdf8' : '#334155');
      registerMesh(new THREE.Mesh(midGeo, midMat), false);

      // Tactile side buttons (Power + Volume Up/Down + Action)
      const btnGeo = new THREE.BoxGeometry(0.035, 0.1, 0.34);
      const powerBtn = new THREE.Mesh(btnGeo, accentMetalMat);
      powerBtn.position.set(0.515, 0.14, 0);
      registerMesh(powerBtn, false);

      const volUp = new THREE.Mesh(btnGeo, accentMetalMat);
      volUp.position.set(-0.515, 0.2, 0);
      registerMesh(volUp, false);

      const volDn = new THREE.Mesh(btnGeo, accentMetalMat);
      volDn.position.set(-0.515, 0.06, 0);
      registerMesh(volDn, false);
      break;
    }

    case 'cameraArray': {
      // Rounded square camera plateau with 3 sapphire optical lenses, True Tone flash & LiDAR
      const baseShape = createRoundedRectShape(1, 1, 0.22);
      const baseGeo = new THREE.ExtrudeGeometry(baseShape, {
        depth: 0.42,
        bevelEnabled: true,
        bevelThickness: 0.08,
        bevelSize: 0.04,
        bevelSegments: 3,
      });
      baseGeo.center();
      registerMesh(new THREE.Mesh(baseGeo, primaryMat));

      const lensCoords: [number, number][] = [
        [-0.22, 0.23],
        [-0.22, -0.23],
        [0.24, 0.0],
      ];
      const bezelGeo = new THREE.CylinderGeometry(0.2, 0.21, 0.34, 24);
      const glassGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.38, 24);

      for (const [lx, ly] of lensCoords) {
        const bezel = new THREE.Mesh(bezelGeo, accentMetalMat);
        bezel.rotation.x = Math.PI / 2;
        bezel.position.set(lx, ly, -0.24);
        registerMesh(bezel, false);

        const optic = new THREE.Mesh(glassGeo, lensMat);
        optic.rotation.x = Math.PI / 2;
        optic.position.set(lx, ly, -0.26);
        registerMesh(optic, false);
      }

      // Flash + LiDAR scanner dots
      const flashGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.18, 16);
      const flashMat = new THREE.MeshStandardMaterial({
        color: '#fef3c7',
        emissive: '#fbbf24',
        emissiveIntensity: 0.55,
      });
      const flash = new THREE.Mesh(flashGeo, flashMat);
      flash.rotation.x = Math.PI / 2;
      flash.position.set(0.24, 0.3, -0.22);
      registerMesh(flash, false);

      const lidar = new THREE.Mesh(flashGeo, lensMat);
      lidar.rotation.x = Math.PI / 2;
      lidar.position.set(0.24, -0.3, -0.22);
      registerMesh(lidar, false);
      break;
    }

    case 'circuitBoard': {
      // Multi-layer PCB with raised SoC silicon shield, gold micro-connectors, and capacitors
      const pcbGeo = new THREE.BoxGeometry(1, 1, 0.35);
      registerMesh(new THREE.Mesh(pcbGeo, primaryMat));

      const socGeo = new THREE.BoxGeometry(0.48, 0.34, 0.32);
      const socMat = new THREE.MeshStandardMaterial({
        color: renderMode === 'hologram' ? '#f59e0b' : '#111827',
        metalness: 0.85,
        roughness: 0.22,
        emissive: renderMode === 'hologram' ? '#f59e0b' : '#0284c7',
        emissiveIntensity: renderMode === 'hologram' ? 0.6 : 0.18,
      });
      const soc = new THREE.Mesh(socGeo, socMat);
      soc.position.set(0, 0.12, 0.28);
      registerMesh(soc, false);

      const shieldGeo = new THREE.BoxGeometry(0.68, 0.28, 0.22);
      const shield = new THREE.Mesh(shieldGeo, accentMetalMat);
      shield.position.set(0, -0.28, 0.22);
      registerMesh(shield, false);
      break;
    }

    case 'batteryPack': {
      // Authentic L-shaped smartphone lithium-ion battery with terminal flex connector
      const lShape = new THREE.Shape();
      lShape.moveTo(-0.5, -0.5);
      lShape.lineTo(0.5, -0.5);
      lShape.lineTo(0.5, -0.05);
      lShape.lineTo(0.15, -0.05);
      lShape.lineTo(0.15, 0.5);
      lShape.lineTo(-0.5, 0.5);
      lShape.closePath();

      const batGeo = new THREE.ExtrudeGeometry(lShape, {
        depth: 0.78,
        bevelEnabled: true,
        bevelThickness: 0.08,
        bevelSize: 0.03,
        bevelSegments: 2,
      });
      batGeo.center();
      registerMesh(new THREE.Mesh(batGeo, primaryMat));

      // Gold BMS protection strip along top edge
      const bmsGeo = new THREE.BoxGeometry(0.56, 0.08, 0.52);
      const bmsMat = new THREE.MeshStandardMaterial({
        color: '#d4a24c',
        metalness: 0.9,
        roughness: 0.25,
      });
      const bms = new THREE.Mesh(bmsGeo, bmsMat);
      bms.position.set(-0.18, 0.52, 0);
      registerMesh(bms, false);
      break;
    }

    case 'copperCoil': {
      // Concentric multi-turn wound copper induction coils + alignment magnet segments
      const radii = [0.46, 0.38, 0.3, 0.22];
      for (const r of radii) {
        const torusGeo = new THREE.TorusGeometry(r, 0.034, 12, 36);
        registerMesh(new THREE.Mesh(torusGeo, primaryMat), r === 0.46);
      }
      // Radial magnet clamps / windings
      const clampGeo = new THREE.BoxGeometry(0.08, 0.14, 0.12);
      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * Math.PI * 2;
        const clamp = new THREE.Mesh(clampGeo, accentMetalMat);
        clamp.position.set(Math.cos(angle) * 0.46, Math.sin(angle) * 0.46, 0);
        clamp.rotation.z = angle + Math.PI / 2;
        registerMesh(clamp, false);
      }
      break;
    }

    case 'turbineFan': {
      // Central hub + 12 angled aerodynamic fan blades
      const hubGeo = new THREE.CylinderGeometry(0.24, 0.26, 0.72, 20);
      registerMesh(new THREE.Mesh(hubGeo, primaryMat));

      const bladeGeo = new THREE.BoxGeometry(0.42, 0.08, 0.16);
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        const blade = new THREE.Mesh(bladeGeo, accentMetalMat);
        blade.position.set(Math.cos(angle) * 0.34, 0, Math.sin(angle) * 0.34);
        blade.rotation.y = -angle;
        blade.rotation.x = 0.48;
        registerMesh(blade, false);
      }
      break;
    }

    case 'helmetCrown': {
      // Sculpted aerodynamic dome + side brow ridges
      const domeGeo = new THREE.SphereGeometry(0.55, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.68);
      const dome = new THREE.Mesh(domeGeo, primaryMat);
      dome.scale.set(0.92, 1.08, 1.02);
      registerMesh(dome);

      const crestGeo = new THREE.BoxGeometry(0.22, 0.14, 0.85);
      const crest = new THREE.Mesh(crestGeo, accentMetalMat);
      crest.position.set(0, 0.48, -0.05);
      registerMesh(crest, false);

      const cheekGeo = new THREE.BoxGeometry(0.88, 0.46, 0.62);
      const cheek = new THREE.Mesh(cheekGeo, primaryMat);
      cheek.position.set(0, -0.22, -0.1);
      registerMesh(cheek, false);
      break;
    }

    case 'faceplate': {
      // Iconic angular beveled Iron Man faceplate silhouette
      const fpShape = new THREE.Shape();
      fpShape.moveTo(-0.42, 0.48);
      fpShape.lineTo(-0.18, 0.56);
      fpShape.lineTo(0.18, 0.56);
      fpShape.lineTo(0.42, 0.48);
      fpShape.lineTo(0.5, 0.12);
      fpShape.lineTo(0.38, -0.34);
      fpShape.lineTo(0.16, -0.54);
      fpShape.lineTo(-0.16, -0.54);
      fpShape.lineTo(-0.38, -0.34);
      fpShape.lineTo(-0.5, 0.12);
      fpShape.closePath();

      const fpGeo = new THREE.ExtrudeGeometry(fpShape, {
        depth: 0.45,
        bevelEnabled: true,
        bevelThickness: 0.16,
        bevelSize: 0.06,
        bevelSegments: 3,
      });
      fpGeo.center();
      registerMesh(new THREE.Mesh(fpGeo, primaryMat));

      // Jaw slit line accent
      const jawGeo = new THREE.BoxGeometry(0.42, 0.05, 0.18);
      const jaw = new THREE.Mesh(jawGeo, accentMetalMat);
      jaw.position.set(0, -0.32, 0.34);
      registerMesh(jaw, false);
      break;
    }

    case 'gauntletShell': {
      // Tapered armored forearm cylinder with dorsal armor ridge & vents
      const armGeo = new THREE.CylinderGeometry(0.42, 0.54, 1, 12);
      registerMesh(new THREE.Mesh(armGeo, primaryMat));

      const ridgeGeo = new THREE.BoxGeometry(0.26, 0.88, 0.24);
      const ridge = new THREE.Mesh(ridgeGeo, accentMetalMat);
      ridge.position.set(0, 0.02, -0.44);
      registerMesh(ridge, false);
      break;
    }

    case 'torus': {
      const geo = new THREE.TorusGeometry(0.42, 0.13, 18, 40);
      registerMesh(new THREE.Mesh(geo, primaryMat));
      break;
    }

    case 'ring': {
      const geo = new THREE.TorusGeometry(0.44, 0.06, 14, 40);
      registerMesh(new THREE.Mesh(geo, primaryMat));
      break;
    }

    case 'cylinder': {
      const geo = new THREE.CylinderGeometry(0.48, 0.48, 1, 28);
      registerMesh(new THREE.Mesh(geo, primaryMat));
      break;
    }

    case 'sphere': {
      const geo = new THREE.SphereGeometry(0.5, 28, 22);
      registerMesh(new THREE.Mesh(geo, primaryMat));
      break;
    }

    case 'cone': {
      const geo = new THREE.ConeGeometry(0.5, 1, 24);
      registerMesh(new THREE.Mesh(geo, primaryMat));
      break;
    }

    case 'capsule': {
      const geo = new THREE.CapsuleGeometry(0.32, 0.55, 10, 20);
      registerMesh(new THREE.Mesh(geo, primaryMat));
      break;
    }

    case 'bevelHex': {
      const hex = new THREE.Shape();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const x = Math.cos(a) * 0.5;
        const y = Math.sin(a) * 0.5;
        if (i === 0) hex.moveTo(x, y);
        else hex.lineTo(x, y);
      }
      hex.closePath();
      const geo = new THREE.ExtrudeGeometry(hex, {
        depth: 0.72,
        bevelEnabled: true,
        bevelThickness: 0.12,
        bevelSize: 0.05,
        bevelSegments: 2,
      });
      geo.center();
      geo.rotateX(Math.PI / 2);
      registerMesh(new THREE.Mesh(geo, primaryMat));
      break;
    }

    case 'pipe': {
      const pipeGeo = new THREE.CylinderGeometry(0.28, 0.28, 1, 16);
      registerMesh(new THREE.Mesh(pipeGeo, primaryMat));
      const collarGeo = new THREE.TorusGeometry(0.34, 0.07, 10, 20);
      const c1 = new THREE.Mesh(collarGeo, accentMetalMat);
      c1.rotation.x = Math.PI / 2;
      c1.position.y = 0.34;
      registerMesh(c1, false);
      const c2 = c1.clone();
      c2.position.y = -0.34;
      registerMesh(c2, false);
      break;
    }

    case 'carChassis': {
      // Sculpted aerodynamic coupe/sedan unibody with smooth curves, wheel-arch cutouts, raked greenhouse, mirrors & diffuser
      const bodyProfile = new THREE.Shape();
      bodyProfile.moveTo(-0.5, -0.18);
      bodyProfile.lineTo(-0.37, -0.18);
      // Rear wheel arch cutout
      bodyProfile.absarc(-0.27, -0.18, 0.1, Math.PI, 0, true);
      bodyProfile.lineTo(0.17, -0.18);
      // Front wheel arch cutout
      bodyProfile.absarc(0.27, -0.18, 0.1, Math.PI, 0, true);
      bodyProfile.lineTo(0.49, -0.17);
      // Front splitter & nose slope
      bodyProfile.quadraticCurveTo(0.53, -0.08, 0.48, 0.01);
      // Sculpted hood line
      bodyProfile.quadraticCurveTo(0.35, 0.09, 0.21, 0.13);
      // Raked windshield up to roof apex
      bodyProfile.quadraticCurveTo(0.11, 0.28, 0.01, 0.31);
      // Fastback roofline tapering to rear deck
      bodyProfile.quadraticCurveTo(-0.19, 0.31, -0.37, 0.15);
      // Rear haunch & tail
      bodyProfile.quadraticCurveTo(-0.48, 0.12, -0.5, 0.02);
      bodyProfile.closePath();

      const bodyGeo = new THREE.ExtrudeGeometry(bodyProfile, {
        depth: 0.78,
        bevelEnabled: true,
        bevelThickness: 0.085,
        bevelSize: 0.045,
        bevelSegments: 4,
      });
      bodyGeo.center();
      registerMesh(new THREE.Mesh(bodyGeo, primaryMat));

      // Tinted curved panoramic cabin greenhouse glass
      const glassProfile = new THREE.Shape();
      glassProfile.moveTo(-0.3, 0.08);
      glassProfile.lineTo(0.2, 0.08);
      glassProfile.quadraticCurveTo(0.09, 0.24, -0.01, 0.26);
      glassProfile.quadraticCurveTo(-0.18, 0.26, -0.3, 0.08);
      const glassGeo = new THREE.ExtrudeGeometry(glassProfile, {
        depth: 0.7,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.02,
        bevelSegments: 2,
      });
      glassGeo.center();
      const cabin = new THREE.Mesh(glassGeo, lensMat);
      cabin.position.set(-0.04, 0.15, 0);
      registerMesh(cabin, false);

      // Carbon front splitter & rear aerodynamic diffuser
      const aeroMat = new THREE.MeshStandardMaterial({
        color: '#0f172a',
        metalness: 0.55,
        roughness: 0.45,
      });
      const splitter = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.86), aeroMat);
      splitter.position.set(0.45, -0.21, 0);
      registerMesh(splitter, false);

      const diffuser = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.82), aeroMat);
      diffuser.position.set(-0.47, -0.17, 0);
      registerMesh(diffuser, false);

      // Front wide honeycomb intake grille
      const grille = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.54), aeroMat);
      grille.position.set(0.505, -0.08, 0);
      registerMesh(grille, false);

      // Sculpted aerodynamic side wing mirrors
      const mirrorGeo = new THREE.BoxGeometry(0.08, 0.045, 0.11);
      const mirrorL = new THREE.Mesh(mirrorGeo, primaryMat);
      mirrorL.position.set(0.14, 0.12, -0.46);
      registerMesh(mirrorL, false);
      const mirrorR = mirrorL.clone();
      mirrorR.position.z = 0.46;
      registerMesh(mirrorR, false);

      // Twin brushed-steel rear exhaust tailpipes & full-width LED taillight bar
      const tailpipeGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.1, 14);
      tailpipeGeo.rotateZ(Math.PI / 2);
      const exL = new THREE.Mesh(tailpipeGeo, accentMetalMat);
      exL.position.set(-0.52, -0.16, -0.24);
      registerMesh(exL, false);
      const exR = exL.clone();
      exR.position.z = 0.24;
      registerMesh(exR, false);

      const tailLightMat = new THREE.MeshStandardMaterial({
        color: '#ef4444',
        emissive: '#dc2626',
        emissiveIntensity: 1.35,
      });
      const tailBar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.72), tailLightMat);
      tailBar.position.set(-0.51, 0.01, 0);
      registerMesh(tailBar, false);
      break;
    }

    case 'wheel': {
      // Tire rubber outer torus + deep multi-spoke alloy rim + hub cap + 5 lug bolts
      const tireGeo = new THREE.TorusGeometry(0.38, 0.14, 16, 36);
      const tireMat = new THREE.MeshStandardMaterial({
        color: renderMode === 'hologram' ? '#38bdf8' : '#18181b',
        metalness: 0.12,
        roughness: 0.85,
        transparent: renderMode === 'hologram',
        opacity: renderMode === 'hologram' ? 0.36 : 1,
      });
      registerMesh(new THREE.Mesh(tireGeo, tireMat));

      const rimGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 24);
      rimGeo.rotateX(Math.PI / 2);
      registerMesh(new THREE.Mesh(rimGeo, primaryMat), false);

      // 5 twin alloy spokes
      const spokeGeo = new THREE.BoxGeometry(0.055, 0.56, 0.08);
      for (let i = 0; i < 5; i++) {
        const spoke = new THREE.Mesh(spokeGeo, accentMetalMat);
        spoke.rotation.z = (i / 5) * Math.PI;
        spoke.position.z = 0.08;
        registerMesh(spoke, false);
      }

      // 5 precision lug bolts around center hub
      const lugGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.14, 6);
      lugGeo.rotateX(Math.PI / 2);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const lug = new THREE.Mesh(lugGeo, accentMetalMat);
        lug.position.set(Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.12);
        registerMesh(lug, false);
      }
      break;
    }

    case 'engineBlock': {
      // Twin-bank V-engine crankcase + angled cylinder heads + intake plenum + timing pulleys
      const blockGeo = new THREE.BoxGeometry(0.92, 0.42, 0.54);
      registerMesh(new THREE.Mesh(blockGeo, primaryMat));

      const headGeo = new THREE.BoxGeometry(0.86, 0.22, 0.28);
      const leftBank = new THREE.Mesh(headGeo, accentMetalMat);
      leftBank.position.set(0, 0.26, -0.2);
      leftBank.rotation.x = 0.42;
      registerMesh(leftBank, false);

      const rightBank = new THREE.Mesh(headGeo, accentMetalMat);
      rightBank.position.set(0, 0.26, 0.2);
      rightBank.rotation.x = -0.42;
      registerMesh(rightBank, false);

      // 5 pairs of intake manifold runners
      const runnerGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.34, 10);
      for (let i = 0; i < 5; i++) {
        const rx = -0.32 + i * 0.16;
        const rL = new THREE.Mesh(runnerGeo, primaryMat);
        rL.position.set(rx, 0.38, -0.07);
        rL.rotation.x = -0.35;
        registerMesh(rL, false);

        const rR = new THREE.Mesh(runnerGeo, primaryMat);
        rR.position.set(rx, 0.38, 0.07);
        rR.rotation.x = 0.35;
        registerMesh(rR, false);
      }
      break;
    }

    case 'bolt': {
      // Precision hex-head fastener bolt with washer flange and threaded cylindrical shank
      const headGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.22, 6);
      const head = new THREE.Mesh(headGeo, primaryMat);
      head.position.y = 0.36;
      registerMesh(head);

      const washerGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.06, 20);
      const washer = new THREE.Mesh(washerGeo, accentMetalMat);
      washer.position.y = 0.22;
      registerMesh(washer, false);

      const shankGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.72, 16);
      const shank = new THREE.Mesh(shankGeo, primaryMat);
      shank.position.y = -0.15;
      registerMesh(shank, false);

      // Helical thread ridges
      const threadGeo = new THREE.TorusGeometry(0.195, 0.022, 6, 16);
      for (let i = 0; i < 5; i++) {
        const ring = new THREE.Mesh(threadGeo, accentMetalMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = -0.05 - i * 0.1;
        registerMesh(ring, false);
      }
      break;
    }

    case 'nut': {
      // Hollow hexagonal lock nut with circular threaded bore
      const hex = new THREE.Shape();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const x = Math.cos(a) * 0.48;
        const y = Math.sin(a) * 0.48;
        if (i === 0) hex.moveTo(x, y);
        else hex.lineTo(x, y);
      }
      hex.closePath();

      const bore = new THREE.Path();
      bore.absarc(0, 0, 0.24, 0, Math.PI * 2, true);
      hex.holes.push(bore);

      const nutGeo = new THREE.ExtrudeGeometry(hex, {
        depth: 0.42,
        bevelEnabled: true,
        bevelThickness: 0.06,
        bevelSize: 0.04,
        bevelSegments: 2,
      });
      nutGeo.center();
      nutGeo.rotateX(Math.PI / 2);
      registerMesh(new THREE.Mesh(nutGeo, primaryMat));
      break;
    }

    case 'screw': {
      // Pan-head precision machine screw with cross-drive slot & tapered threaded shaft
      const capGeo = new THREE.CylinderGeometry(0.36, 0.24, 0.18, 20);
      const cap = new THREE.Mesh(capGeo, primaryMat);
      cap.position.y = 0.38;
      registerMesh(cap);

      const slotA = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.06), accentMetalMat);
      slotA.position.y = 0.47;
      registerMesh(slotA, false);
      const slotB = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.34), accentMetalMat);
      slotB.position.y = 0.47;
      registerMesh(slotB, false);

      const shaftGeo = new THREE.CylinderGeometry(0.15, 0.06, 0.78, 14);
      const shaft = new THREE.Mesh(shaftGeo, primaryMat);
      shaft.position.y = -0.1;
      registerMesh(shaft, false);

      const ridgeGeo = new THREE.TorusGeometry(0.145, 0.02, 6, 14);
      for (let i = 0; i < 6; i++) {
        const ridge = new THREE.Mesh(ridgeGeo, accentMetalMat);
        ridge.rotation.x = Math.PI / 2;
        ridge.position.y = 0.15 - i * 0.1;
        ridge.scale.setScalar(1 - i * 0.08);
        registerMesh(ridge, false);
      }
      break;
    }

    case 'gear': {
      // Toothed mechanical spur gear with hollow central axle bore
      const discGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.28, 24);
      discGeo.rotateX(Math.PI / 2);
      registerMesh(new THREE.Mesh(discGeo, primaryMat));

      const toothGeo = new THREE.BoxGeometry(0.11, 0.16, 0.26);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const tooth = new THREE.Mesh(toothGeo, primaryMat);
        tooth.position.set(Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0);
        tooth.rotation.z = a + Math.PI / 2;
        registerMesh(tooth, false);
      }

      const hubGeo = new THREE.TorusGeometry(0.16, 0.055, 10, 20);
      registerMesh(new THREE.Mesh(hubGeo, accentMetalMat), false);
      break;
    }

    case 'brakeDisc': {
      // Cross-drilled ceramic/steel rotor disc with painted multi-piston brake caliper
      const rotorGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.12, 32);
      rotorGeo.rotateX(Math.PI / 2);
      registerMesh(new THREE.Mesh(rotorGeo, accentMetalMat));

      const caliperGeo = new THREE.BoxGeometry(0.24, 0.44, 0.24);
      const caliper = new THREE.Mesh(caliperGeo, primaryMat);
      caliper.position.set(0.32, 0.08, 0);
      registerMesh(caliper);
      break;
    }

    case 'spoiler': {
      // Carbon rear wing airfoil + endplates + twin vertical mounts
      const wingGeo = new THREE.BoxGeometry(0.28, 0.08, 0.98);
      const wing = new THREE.Mesh(wingGeo, primaryMat);
      wing.position.y = 0.28;
      wing.rotation.z = -0.14;
      registerMesh(wing);

      const endGeo = new THREE.BoxGeometry(0.34, 0.22, 0.05);
      const endL = new THREE.Mesh(endGeo, accentMetalMat);
      endL.position.set(0, 0.26, -0.49);
      registerMesh(endL, false);
      const endR = endL.clone();
      endR.position.z = 0.49;
      registerMesh(endR, false);

      const strutGeo = new THREE.BoxGeometry(0.12, 0.42, 0.05);
      const sL = new THREE.Mesh(strutGeo, accentMetalMat);
      sL.position.set(-0.02, 0.04, -0.24);
      registerMesh(sL, false);
      const sR = sL.clone();
      sR.position.z = 0.24;
      registerMesh(sR, false);
      break;
    }

    case 'headlight': {
      // Angular matrix LED headlamp module with luminous DRL signature bar
      const housingGeo = new THREE.BoxGeometry(0.32, 0.22, 0.78);
      registerMesh(new THREE.Mesh(housingGeo, lensMat));

      const drlGeo = new THREE.BoxGeometry(0.36, 0.06, 0.72);
      const drlMat = new THREE.MeshStandardMaterial({
        color: '#e0f2fe',
        emissive: '#38bdf8',
        emissiveIntensity: 1.4,
      });
      const drl = new THREE.Mesh(drlGeo, drlMat);
      drl.position.set(0.02, -0.05, 0);
      registerMesh(drl, false);
      break;
    }

    case 'tvPanel': {
      // Ultra-slim 4K QLED Smart TV bezel + illuminated HDR screen + rear VESA bosses
      const bezelGeo = new THREE.BoxGeometry(1.0, 0.98, 0.34);
      registerMesh(new THREE.Mesh(bezelGeo, primaryMat));

      if (renderMode === 'realistic') {
        const screenGeo = new THREE.PlaneGeometry(0.96, 0.93);
        const screenMat = new THREE.MeshStandardMaterial({
          map: textures.tvDisplay,
          emissiveMap: textures.tvDisplay,
          emissive: new THREE.Color('#ffffff'),
          emissiveIntensity: 0.78,
          roughness: 0.08,
          metalness: 0.08,
        });
        const screenMesh = new THREE.Mesh(screenGeo, screenMat);
        screenMesh.position.z = 0.185;
        screenMesh.userData.partId = part.id;
        screenMesh.userData.isScreenPanel = true;
        group.add(screenMesh);
      }

      // Rear brushed VESA 200x200 mounting bosses
      const bossGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.12, 12);
      bossGeo.rotateX(Math.PI / 2);
      const bossOffsets: [number, number][] = [
        [-0.22, 0.18],
        [0.22, 0.18],
        [-0.22, -0.18],
        [0.22, -0.18],
      ];
      for (const [bx, by] of bossOffsets) {
        const boss = new THREE.Mesh(bossGeo, accentMetalMat);
        boss.position.set(bx, by, -0.2);
        registerMesh(boss, false);
      }
      break;
    }

    case 'displayScreen': {
      // Edge-to-edge smartphone/device AMOLED glass display panel with punch-hole front lens
      const rShape = createRoundedRectShape(0.98, 0.98, 0.12);
      const geo = new THREE.ExtrudeGeometry(rShape, {
        depth: 0.32,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.015,
        bevelSegments: 2,
      });
      geo.center();
      registerMesh(new THREE.Mesh(geo, primaryMat));

      if (renderMode === 'realistic') {
        const screenGeo = new THREE.PlaneGeometry(0.93, 0.94);
        const screenMat = new THREE.MeshStandardMaterial({
          map: part.textureType === 'tvScreen' ? textures.tvDisplay : textures.oledDisplay,
          emissiveMap: part.textureType === 'tvScreen' ? textures.tvDisplay : textures.oledDisplay,
          emissive: new THREE.Color('#ffffff'),
          emissiveIntensity: 0.74,
          roughness: 0.1,
          metalness: 0.05,
        });
        const screenMesh = new THREE.Mesh(screenGeo, screenMat);
        screenMesh.position.z = 0.215;
        screenMesh.userData.partId = part.id;
        screenMesh.userData.isScreenPanel = true;
        group.add(screenMesh);
      }
      break;
    }

    case 'icChip': {
      // Precision BGA/QFP silicon processor package with substrate, nickel IHS heatspreader & gold pin array
      const subGeo = new THREE.BoxGeometry(0.98, 0.98, 0.32);
      const subMat = new THREE.MeshStandardMaterial({
        color: renderMode === 'hologram' ? '#38bdf8' : '#0f3d2e',
        metalness: 0.35,
        roughness: 0.45,
        transparent: renderMode === 'hologram',
        opacity: renderMode === 'hologram' ? 0.42 : 1,
      });
      registerMesh(new THREE.Mesh(subGeo, subMat));

      const dieGeo = new THREE.BoxGeometry(0.72, 0.72, 0.38);
      const die = new THREE.Mesh(dieGeo, primaryMat);
      die.position.z = 0.14;
      registerMesh(die);

      const ihsGeo = new THREE.BoxGeometry(0.46, 0.46, 0.12);
      const ihs = new THREE.Mesh(ihsGeo, accentMetalMat);
      ihs.position.z = 0.36;
      registerMesh(ihs, false);

      // Gold perimeter QFP pin leads
      const pinMat = new THREE.MeshStandardMaterial({
        color: '#eab308',
        metalness: 0.95,
        roughness: 0.2,
      });
      const pinGeoH = new THREE.BoxGeometry(0.05, 0.12, 0.08);
      const pinGeoV = new THREE.BoxGeometry(0.12, 0.05, 0.08);
      for (let i = -3; i <= 3; i++) {
        const offset = i * 0.12;
        const pTop = new THREE.Mesh(pinGeoH, pinMat);
        pTop.position.set(offset, 0.52, -0.02);
        registerMesh(pTop, false);
        const pBot = pTop.clone();
        pBot.position.y = -0.52;
        registerMesh(pBot, false);

        const pL = new THREE.Mesh(pinGeoV, pinMat);
        pL.position.set(-0.52, offset, -0.02);
        registerMesh(pL, false);
        const pR = pL.clone();
        pR.position.x = 0.52;
        registerMesh(pR, false);
      }
      break;
    }

    case 'tactileButton': {
      // Precision CNC machined side button cap + micro-switch housing + copper dome contacts
      const capShape = createRoundedRectShape(0.84, 0.94, 0.24);
      const capGeo = new THREE.ExtrudeGeometry(capShape, {
        depth: 0.48,
        bevelEnabled: true,
        bevelThickness: 0.1,
        bevelSize: 0.06,
        bevelSegments: 3,
      });
      capGeo.center();
      const cap = new THREE.Mesh(capGeo, primaryMat);
      cap.position.x = 0.12;
      registerMesh(cap);

      const baseGeo = new THREE.BoxGeometry(0.42, 0.72, 0.62);
      const base = new THREE.Mesh(baseGeo, accentMetalMat);
      base.position.x = -0.26;
      registerMesh(base, false);

      const pinMat = new THREE.MeshStandardMaterial({
        color: '#d97706',
        metalness: 0.92,
        roughness: 0.24,
      });
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.22, 16), pinMat);
      stem.rotation.z = Math.PI / 2;
      stem.position.x = -0.48;
      registerMesh(stem, false);
      break;
    }

    case 'usbPort': {
      // Recessed USB-C / HDMI stainless shield + dark tongue wafer + gold pins
      const outer = createRoundedRectShape(1.0, 0.56, 0.24);
      const hole = createRoundedRectShape(0.84, 0.4, 0.16);
      outer.holes.push(hole);
      const shellGeo = new THREE.ExtrudeGeometry(outer, {
        depth: 0.85,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.02,
        bevelSegments: 2,
      });
      shellGeo.center();
      registerMesh(new THREE.Mesh(shellGeo, primaryMat));

      const tongue = new THREE.Mesh(
        new THREE.BoxGeometry(0.66, 0.08, 0.68),
        new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.3, roughness: 0.5 })
      );
      registerMesh(tongue, false);

      const goldMat = new THREE.MeshStandardMaterial({
        color: '#eab308',
        metalness: 0.95,
        roughness: 0.18,
      });
      const contacts = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.11, 0.35), goldMat);
      contacts.position.z = 0.12;
      registerMesh(contacts, false);
      break;
    }

    case 'heatsink': {
      // Vapor-chamber copper/aluminum baseplate + 9 skived cooling fins + twin copper heatpipes
      const plateGeo = new THREE.BoxGeometry(0.98, 0.16, 0.94);
      const plate = new THREE.Mesh(plateGeo, primaryMat);
      plate.position.y = -0.36;
      registerMesh(plate);

      const finGeo = new THREE.BoxGeometry(0.05, 0.68, 0.9);
      for (let i = -4; i <= 4; i++) {
        const fin = new THREE.Mesh(finGeo, accentMetalMat);
        fin.position.set(i * 0.11, 0.04, 0);
        registerMesh(fin, false);
      }

      const pipeGeo = new THREE.CylinderGeometry(0.06, 0.06, 1.04, 14);
      pipeGeo.rotateZ(Math.PI / 2);
      const hp1 = new THREE.Mesh(pipeGeo, primaryMat);
      hp1.position.set(0, -0.24, -0.22);
      registerMesh(hp1, false);
      const hp2 = hp1.clone();
      hp2.position.z = 0.22;
      registerMesh(hp2, false);
      break;
    }

    case 'speakerModule': {
      // Acoustic chamber enclosure + circular neodymium driver cone + brass mesh ring
      const boxGeo = new THREE.BoxGeometry(0.96, 0.72, 0.52);
      registerMesh(new THREE.Mesh(boxGeo, primaryMat));

      const coneRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.045, 12, 28),
        accentMetalMat
      );
      coneRing.position.set(-0.14, 0, 0.27);
      registerMesh(coneRing, false);

      const dustCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
        new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.4, roughness: 0.35 })
      );
      dustCap.rotation.x = Math.PI / 2;
      dustCap.position.set(-0.14, 0, 0.24);
      registerMesh(dustCap, false);

      const portVent = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.38, 0.08), accentMetalMat);
      portVent.position.set(0.28, 0, 0.25);
      registerMesh(portVent, false);
      break;
    }

    case 'suspensionStrut': {
      // Automotive coilover shock absorber with hydraulic piston shaft + coiled spring rings + mounts
      const damper = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.96, 18),
        accentMetalMat
      );
      registerMesh(damper);

      const springGeo = new THREE.TorusGeometry(0.28, 0.045, 10, 24);
      for (let i = -3; i <= 3; i++) {
        const coil = new THREE.Mesh(springGeo, primaryMat);
        coil.rotation.x = Math.PI / 2 + 0.14;
        coil.position.y = i * 0.11;
        registerMesh(coil, false);
      }

      const capGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.08, 18);
      const topCap = new THREE.Mesh(capGeo, accentMetalMat);
      topCap.position.y = 0.44;
      registerMesh(topCap, false);
      const botCap = topCap.clone();
      botCap.position.y = -0.44;
      registerMesh(botCap, false);
      break;
    }

    case 'windowGlass': {
      // Perimeter aluminum/sash window frame + cross mullions + translucent optical glass pane
      const sashOuter = createRoundedRectShape(1.0, 1.0, 0.05);
      const sashHole = createRoundedRectShape(0.84, 0.84, 0.02);
      sashOuter.holes.push(sashHole);
      const sashGeo = new THREE.ExtrudeGeometry(sashOuter, {
        depth: 0.72,
        bevelEnabled: true,
        bevelThickness: 0.06,
        bevelSize: 0.025,
        bevelSegments: 2,
      });
      sashGeo.center();
      const sashMat = new THREE.MeshStandardMaterial({
        color: renderMode === 'hologram' ? '#38bdf8' : '#334155',
        metalness: 0.78,
        roughness: 0.28,
        wireframe: Boolean(override?.wireframe),
      });
      registerMesh(new THREE.Mesh(sashGeo, sashMat));

      // Center vertical & horizontal mullion bars
      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.86, 0.42), sashMat);
      registerMesh(vBar, false);
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.045, 0.42), sashMat);
      registerMesh(hBar, false);

      // Glazed optical window pane
      const glassPane = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.86, 0.16), primaryMat);
      registerMesh(glassPane, false);
      break;
    }

    case 'doorFrame': {
      // Hollow architectural U-shaped door jamb (left post, right post, top header, inner stop trim)
      const leftJamb = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.0, 0.96), primaryMat);
      leftJamb.position.x = -0.445;
      registerMesh(leftJamb);

      const rightJamb = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.0, 0.96), primaryMat);
      rightJamb.position.x = 0.445;
      registerMesh(rightJamb);

      const header = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.11, 0.98), primaryMat);
      header.position.y = 0.445;
      registerMesh(header);

      const topCasing = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.05, 1.06), accentMetalMat);
      topCasing.position.y = 0.5;
      registerMesh(topCasing, false);
      break;
    }

    case 'doorPanel': {
      // Beveled architectural / car door leaf with upper & lower recessed rail-and-stile panels
      const bevelAmt = 0.04 + (override?.bevelAmount ?? 0) * 0.04;
      const leafShape = createRoundedRectShape(0.98, 0.98, 0.04);
      const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
        depth: 0.72,
        bevelEnabled: true,
        bevelThickness: bevelAmt,
        bevelSize: 0.025,
        bevelSegments: Math.min(4, 2 + (override?.subdivideLevel ?? 0)),
      });
      leafGeo.center();
      registerMesh(new THREE.Mesh(leafGeo, primaryMat));

      // Recessed decorative molding frames on front & back faces
      const trimMat = new THREE.MeshStandardMaterial({
        color: renderMode === 'hologram' ? '#7dd3fc' : '#451a03',
        metalness: 0.25,
        roughness: 0.48,
        wireframe: Boolean(override?.wireframe),
      });
      const upperInset = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.32, 0.84), trimMat);
      upperInset.position.y = 0.22;
      registerMesh(upperInset, false);

      const lowerInset = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.34, 0.84), trimMat);
      lowerInset.position.y = -0.22;
      registerMesh(lowerInset, false);
      break;
    }

    case 'doorHinge': {
      // Heavy-duty ball-bearing barrel pin + twin leaf mounting plates + screw heads
      const barrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.16, 0.96, 16),
        primaryMat
      );
      registerMesh(barrel);

      const pinCapTop = new THREE.Mesh(
        new THREE.SphereGeometry(0.17, 14, 10),
        accentMetalMat
      );
      pinCapTop.position.y = 0.48;
      registerMesh(pinCapTop, false);

      const leftLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.84, 0.14), primaryMat);
      leftLeaf.position.set(-0.24, 0, -0.05);
      registerMesh(leftLeaf, false);

      const rightLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.84, 0.14), primaryMat);
      rightLeaf.position.set(0.24, 0, -0.05);
      registerMesh(rightLeaf, false);
      break;
    }

    case 'doorHandle': {
      // Escutcheon backplate + cylindrical rose spindle + sculpted horizontal ergonomic lever + keyhole
      const plateShape = createRoundedRectShape(0.36, 0.96, 0.12);
      const plateGeo = new THREE.ExtrudeGeometry(plateShape, {
        depth: 0.14,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.02,
        bevelSegments: 2,
      });
      plateGeo.center();
      const plate = new THREE.Mesh(plateGeo, primaryMat);
      plate.position.z = -0.25;
      registerMesh(plate);

      const spindle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.12, 0.36, 16),
        primaryMat
      );
      spindle.rotation.x = Math.PI / 2;
      spindle.position.set(0, 0.14, 0.02);
      registerMesh(spindle, false);

      const lever = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.085, 0.56, 8, 14),
        primaryMat
      );
      lever.rotation.z = Math.PI / 2;
      lever.position.set(-0.28, 0.14, 0.2);
      registerMesh(lever);

      const lockCylinder = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.09, 0.2, 16),
        accentMetalMat
      );
      lockCylinder.rotation.x = Math.PI / 2;
      lockCylinder.position.set(0, -0.22, -0.14);
      registerMesh(lockCylinder, false);
      break;
    }

    case 'fanBlade': {
      // Aerodynamic twisted swept airfoil blade + riveted steel mounting shank
      const bladeShape = new THREE.Shape();
      bladeShape.moveTo(-0.48, -0.18);
      bladeShape.lineTo(0.42, -0.44);
      bladeShape.quadraticCurveTo(0.5, -0.42, 0.5, 0);
      bladeShape.quadraticCurveTo(0.5, 0.42, 0.42, 0.44);
      bladeShape.lineTo(-0.48, 0.2);
      bladeShape.closePath();

      const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
        depth: 0.42,
        bevelEnabled: true,
        bevelThickness: 0.09 + (override?.bevelAmount ?? 0) * 0.06,
        bevelSize: 0.03,
        bevelSegments: Math.min(4, 2 + (override?.subdivideLevel ?? 0)),
      });
      bladeGeo.center();
      bladeGeo.rotateX(Math.PI / 2);
      const bladeMesh = new THREE.Mesh(bladeGeo, primaryMat);
      // Aerodynamic 12° pitch twist for realistic airflow scoop
      bladeMesh.rotation.x = 0.2;
      registerMesh(bladeMesh);

      const shank = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.55, 0.42), accentMetalMat);
      shank.position.set(-0.44, 0.05, 0);
      registerMesh(shank, false);
      break;
    }

    case 'wallPanel': {
      // Architectural insulated wall slab with lower baseboard skirting & top cornice molding
      const slab = new THREE.Mesh(new THREE.BoxGeometry(0.99, 0.96, 0.82), primaryMat);
      registerMesh(slab);

      const trimMat = new THREE.MeshStandardMaterial({
        color: renderMode === 'hologram' ? '#7dd3fc' : '#475569',
        metalness: 0.35,
        roughness: 0.45,
        wireframe: Boolean(override?.wireframe),
      });
      const baseboard = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.08, 0.96), trimMat);
      baseboard.position.y = -0.46;
      registerMesh(baseboard, false);

      const cornice = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.07, 1.0), trimMat);
      cornice.position.y = 0.47;
      registerMesh(cornice, false);
      break;
    }

    case 'roofSlope': {
      // Architectural standing-seam pitched roof deck with raised metal ribs & fascia trim
      const deck = new THREE.Mesh(new THREE.BoxGeometry(0.99, 0.66, 0.98), primaryMat);
      registerMesh(deck);

      const seamGeo = new THREE.BoxGeometry(0.025, 0.38, 0.99);
      for (let i = -4; i <= 4; i++) {
        const seam = new THREE.Mesh(seamGeo, accentMetalMat);
        seam.position.set(i * 0.11, 0.32, 0);
        registerMesh(seam, false);
      }

      const fascia = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.78, 0.08), accentMetalMat);
      fascia.position.z = 0.48;
      registerMesh(fascia, false);
      break;
    }

    case 'box':
    default: {
      const boxShape = createRoundedRectShape(0.96, 0.96, 0.08 + (override?.bevelAmount ?? 0) * 0.08);
      const geo = new THREE.ExtrudeGeometry(boxShape, {
        depth: 0.84,
        bevelEnabled: true,
        bevelThickness: 0.08 + (override?.bevelAmount ?? 0) * 0.05,
        bevelSize: 0.03 + (override?.bevelAmount ?? 0) * 0.02,
        bevelSegments: Math.min(4, 2 + (override?.subdivideLevel ?? 0)),
      });
      geo.center();
      registerMesh(new THREE.Mesh(geo, primaryMat));
      break;
    }
  }

  return group;
}

export function disposeObject3D(obj: THREE.Object3D): void {
  const disposeMat = (m: THREE.Material) => {
    const owned = m.userData?.ownedTextures as THREE.Texture[] | undefined;
    if (Array.isArray(owned)) {
      for (const tex of owned) {
        tex?.dispose();
      }
    }
    m.dispose();
  };
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.LineSegments || child instanceof THREE.Points) {
      child.geometry?.dispose();
      if (Array.isArray(child.material)) {
        child.material.forEach(disposeMat);
      } else if (child.material) {
        disposeMat(child.material);
      }
    }
  });
}
