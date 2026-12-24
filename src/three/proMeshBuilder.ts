import * as THREE from 'three';
import type { CameraScanCandidate, DrawnObject3D, DrawnPrimitiveChild, Vec3Tuple } from '../types/hololab';

/**
 * Adds a crisp CAD/game-engine quad-edge & wireframe topology overlay over a 3D mesh group
 * so scanned & pro objects exhibit fine structural polygon grid lines without washing out PBR shading.
 */
export function attachProTopologyOverlay(group: THREE.Group, accentHex = '#38bdf8'): void {
  const accentColor = new THREE.Color(accentHex);
  const toAttach: THREE.LineSegments[] = [];

  group.traverse((node) => {
    if (
      node instanceof THREE.Mesh &&
      !node.userData?.isEdgeOverlay &&
      !node.userData?.isSurfaceTextDecal &&
      node.geometry instanceof THREE.BufferGeometry
    ) {
      const edges = new THREE.EdgesGeometry(node.geometry, 12);
      const lineMat = new THREE.LineBasicMaterial({
        color: accentColor,
        transparent: true,
        opacity: 0.48,
        depthTest: true,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });
      const segs = new THREE.LineSegments(edges, lineMat);
      segs.position.copy(node.position);
      segs.rotation.copy(node.rotation);
      segs.scale.copy(node.scale);
      segs.userData = { isEdgeOverlay: true, isProGridOverlay: true };
      toAttach.push(segs);
    }
  });

  for (const s of toAttach) {
    group.add(s);
  }
}

/**
 * Builds a richly detailed, pro multi-part + wireframe-grid DrawnObject3D from a selected
 * CameraScanCandidate (e.g. articulated Hand, Mobile Phone with camera array & OLED, or arbitrary scanned prop).
 */
export function buildScannedCandidateDrawnObject(
  candidate: CameraScanCandidate,
  idSuffix = Date.now()
): DrawnObject3D {
  const title = candidate.label || candidate.name || 'Scanned Object';
  const category = `${candidate.category} ${title}`.toLowerCase();
  const baseColor = candidate.primaryColor || '#38bdf8';
  const secColor = candidate.secondaryColor || '#1e293b';
  const finish = candidate.finish || 'glossy';

  const children: DrawnPrimitiveChild[] = [];

  if (/(hand|palm|finger|கை)/.test(category)) {
    // Articulated multi-segment anatomical/cybernetic 3D Hand
    children.push({
      id: `scan-palm-${idSuffix}`,
      name: 'Articulated Palm Chassis',
      shape: 'chamferCube',
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [0.95, 0.98, 0.24],
      color: baseColor,
      finish,
    });
    // 4 fingers with proximal + distal phalanx segments + knuckle spheres
    const fingerSpecs = [
      { name: 'Index', x: -0.34, len: 0.62, tilt: 0.05 },
      { name: 'Middle', x: -0.11, len: 0.72, tilt: 0 },
      { name: 'Ring', x: 0.12, len: 0.66, tilt: -0.04 },
      { name: 'Pinky', x: 0.34, len: 0.52, tilt: -0.08 },
    ];
    fingerSpecs.forEach((f, idx) => {
      children.push({
        id: `scan-knuckle-${idx}-${idSuffix}`,
        name: `${f.name} Knuckle Joint`,
        shape: 'sphere',
        position: [f.x, 0.48, 0],
        rotation: [0, 0, 0],
        scale: [0.18, 0.18, 0.18],
        color: secColor,
        finish: 'metallic',
      });
      children.push({
        id: `scan-finger-${idx}-${idSuffix}`,
        name: `${f.name} Phalanx`,
        shape: 'capsule',
        position: [f.x, 0.52 + f.len * 0.48, 0.03],
        rotation: [0.12, 0, f.tilt],
        scale: [0.18, f.len, 0.18],
        color: baseColor,
        finish,
      });
    });
    // Opposable Thumb
    children.push({
      id: `scan-thumb-${idSuffix}`,
      name: 'Thumb Assembly',
      shape: 'capsule',
      position: [-0.62, 0.05, 0.14],
      rotation: [0.25, 0, 0.68],
      scale: [0.2, 0.52, 0.2],
      color: baseColor,
      finish,
    });
    // Wrist cuff
    children.push({
      id: `scan-wrist-${idSuffix}`,
      name: 'Wrist Cuff',
      shape: 'cylinder',
      position: [0, -0.58, 0],
      rotation: [0, 0, 0],
      scale: [0.68, 0.36, 0.32],
      color: secColor,
      finish: 'metallic',
    });
  } else if (/(phone|mobile|smartphone|iphone|samsung|போன்|மொபைல்)/.test(category)) {
    // High-detail Multi-Grid Smartphone reconstruction
    children.push(
      {
        id: `scan-frame-${idSuffix}`,
        name: 'Titanium Unibody Chassis',
        shape: 'chamferCube',
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        scale: [0.88, 1.82, 0.11],
        color: baseColor,
        finish: 'metallic',
      },
      {
        id: `scan-oled-${idSuffix}`,
        name: 'OLED Edge-to-Edge Display',
        shape: 'box',
        position: [0, 0, 0.055],
        rotation: [0, 0, 0],
        scale: [0.81, 1.72, 0.02],
        color: '#0f172a',
        finish: 'glossy',
      },
      {
        id: `scan-cam-bump-${idSuffix}`,
        name: 'Rear Camera Island',
        shape: 'chamferCube',
        position: [-0.22, 0.62, -0.065],
        rotation: [0, 0, 0],
        scale: [0.34, 0.36, 0.04],
        color: secColor,
        finish: 'metallic',
      },
      {
        id: `scan-lens-1-${idSuffix}`,
        name: 'Main 50MP Sensor',
        shape: 'sensorLens',
        position: [-0.28, 0.7, -0.085],
        rotation: [Math.PI / 2, 0, 0],
        scale: [0.14, 0.08, 0.14],
        color: '#38bdf8',
        finish: 'glossy',
      },
      {
        id: `scan-lens-2-${idSuffix}`,
        name: 'Ultrawide / Telephoto Lens',
        shape: 'sensorLens',
        position: [-0.14, 0.56, -0.085],
        rotation: [Math.PI / 2, 0, 0],
        scale: [0.14, 0.08, 0.14],
        color: '#38bdf8',
        finish: 'glossy',
      },
      {
        id: `scan-usb-${idSuffix}`,
        name: 'USB-C Port',
        shape: 'usbConnector',
        position: [0, -0.88, 0],
        rotation: [0, 0, 0],
        scale: [0.18, 0.05, 0.06],
        color: '#94a3b8',
        finish: 'metallic',
      }
    );
  } else if (candidate.subParts && candidate.subParts.length > 0) {
    candidate.subParts.forEach((sp, idx) => {
      children.push({
        id: `scan-sub-${idx}-${idSuffix}`,
        name: sp.name,
        shape: sp.shape,
        position: sp.position,
        rotation: [0, 0, 0],
        scale: sp.scale,
        color: sp.color || baseColor,
        finish,
      });
    });
  } else {
    // Fallback multi-tier detailed geometric scaffold
    children.push(
      {
        id: `scan-core-${idSuffix}`,
        name: `${title} Core`,
        shape: 'box',
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        color: baseColor,
        finish,
      },
      {
        id: `scan-collar-${idSuffix}`,
        name: 'Top Structural Bevel',
        shape: 'discRing',
        position: [0, 0.54, 0],
        rotation: [Math.PI / 2, 0, 0],
        scale: [0.65, 0.65, 0.22],
        color: secColor,
        finish: 'metallic',
      }
    );
  }

  const ratio: Vec3Tuple = candidate.aspectRatio3D ?? [1, 1, 1];
  return {
    id: `scan-3d-${idSuffix}`,
    name: `${title} (3D Scan)`,
    shape: 'merged',
    position: [0, 0.72, 0.3],
    rotation: [0, 0, 0],
    scale: [
      Math.max(0.45, Math.min(2.2, ratio[0])),
      Math.max(0.45, Math.min(2.2, ratio[1])),
      Math.max(0.35, Math.min(2.2, ratio[2])),
    ],
    uniformScale: 1,
    color: baseColor,
    finish,
    materialPreset: 'none',
    holoShader: 'none',
    emissiveIntensity: 0.28,
    wireframe: false,
    showProGrid: true,
    children,
    createdAt: idSuffix,
  };
}
