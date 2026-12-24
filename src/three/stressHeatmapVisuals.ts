import * as THREE from 'three';
import type {
  ComponentStressConfig,
  ComponentStressReport,
  StressLoadType,
} from '../utils/componentStressLogic';

interface WeakPointMarkerSlot {
  group: THREE.Group;
  outerRing: THREE.Mesh;
  innerRing: THREE.Mesh;
  beaconPin: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  pinMat: THREE.MeshBasicMaterial;
}

const _worldPos = new THREE.Vector3();

/**
 * Zero-GC 3D FEA Structural Weak-Point Marker & Applied Load Vector Visualizer.
 * Renders pulsing concentric hotspot reticles on critical/warning components and
 * directional force arrows showing the active physical load mode (Bending, Compression,
 * Torsion, Thermal, Impact).
 */
export class StressHeatmapVisuals {
  public readonly rootGroup = new THREE.Group();

  private markerSlots: WeakPointMarkerSlot[] = [];
  private forceVectorsGroup = new THREE.Group();
  private forceArrows: THREE.Group[] = [];
  private currentLoadVisual: StressLoadType | null = null;

  constructor() {
    this.buildWeakPointPool(3);
    this.buildForceArrows(4);
    this.rootGroup.add(this.forceVectorsGroup);
    this.rootGroup.visible = false;
  }

  private buildWeakPointPool(count: number): void {
    const outerGeo = new THREE.RingGeometry(0.145, 0.17, 28);
    const innerGeo = new THREE.RingGeometry(0.055, 0.072, 20);
    const pinGeo = new THREE.OctahedronGeometry(0.042, 0);

    for (let i = 0; i < count; i++) {
      const group = new THREE.Group();
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xef4444,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        depthTest: false,
        depthWrite: false,
      });
      const pinMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.95,
        depthTest: false,
        depthWrite: false,
      });

      const outerRing = new THREE.Mesh(outerGeo, ringMat);
      const innerRing = new THREE.Mesh(innerGeo, ringMat);
      const beaconPin = new THREE.Mesh(pinGeo, pinMat);
      outerRing.renderOrder = 30;
      innerRing.renderOrder = 30;
      beaconPin.renderOrder = 31;

      group.add(outerRing, innerRing, beaconPin);
      group.visible = false;
      this.rootGroup.add(group);
      this.markerSlots.push({
        group,
        outerRing,
        innerRing,
        beaconPin,
        ringMat,
        pinMat,
      });
    }
  }

  private buildForceArrows(count: number): void {
    const shaftGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.56, 10);
    const headGeo = new THREE.ConeGeometry(0.075, 0.22, 12);
    const arrowMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });

    for (let i = 0; i < count; i++) {
      const arrow = new THREE.Group();
      const shaft = new THREE.Mesh(shaftGeo, arrowMat);
      shaft.position.y = 0.28;
      const head = new THREE.Mesh(headGeo, arrowMat);
      head.position.y = -0.06;
      head.rotation.x = Math.PI; // points downward along -Y by default
      arrow.add(shaft, head);
      this.forceArrows.push(arrow);
      this.forceVectorsGroup.add(arrow);
    }
  }

  private positionForceArrows(loadType: StressLoadType, elapsed: number, intensity: number): void {
    const pulse = Math.sin(elapsed * 5.2) * (0.06 + intensity * 0.07);
    const scaleY = 0.85 + intensity * 0.45;

    if (this.currentLoadVisual !== loadType) {
      this.currentLoadVisual = loadType;
      const colorHex =
        loadType === 'thermal'
          ? 0xef4444
          : loadType === 'torsion'
            ? 0xa855f7
            : loadType === 'impact'
              ? 0xf43f5e
              : 0xf97316;
      this.forceArrows.forEach((arrow) => {
        arrow.traverse((c) => {
          if (c instanceof THREE.Mesh) {
            (c.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
          }
        });
      });
    }

    const [a0, a1, a2, a3] = this.forceArrows;
    if (!a0 || !a1 || !a2 || !a3) return;

    this.forceArrows.forEach((a) => {
      a.visible = true;
      a.scale.set(1, scaleY, 1);
      a.rotation.set(0, 0, 0);
    });

    switch (loadType) {
      case 'compression': {
        // Two arrows pressing down from above, two pushing up from below
        a0.position.set(-0.52, 2.25 - pulse, 0);
        a1.position.set(0.52, 2.25 - pulse, 0);
        a2.position.set(-0.52, -0.95 + pulse, 0);
        a2.rotation.z = Math.PI;
        a3.position.set(0.52, -0.95 + pulse, 0);
        a3.rotation.z = Math.PI;
        break;
      }
      case 'bending': {
        // Central downward flexural load + upward end reaction supports
        a0.position.set(0, 2.32 - pulse, 0);
        a1.position.set(0, 2.32 - pulse, 0.35);
        a2.position.set(-1.38, -0.72 + pulse, 0);
        a2.rotation.z = Math.PI;
        a3.position.set(1.38, -0.72 + pulse, 0);
        a3.rotation.z = Math.PI;
        break;
      }
      case 'torsion': {
        // Opposing tangential torque vectors orbiting around Y axis
        const spin = elapsed * 1.4;
        const radius = 1.65;
        this.forceArrows.forEach((arrow, idx) => {
          const ang = spin + (idx * Math.PI) / 2;
          const y = idx % 2 === 0 ? 1.15 : -0.05;
          arrow.position.set(Math.cos(ang) * radius, y, Math.sin(ang) * radius);
          arrow.rotation.set(0, -ang, Math.PI / 2);
        });
        break;
      }
      case 'thermal': {
        // Outward radial thermal expansion vectors
        const r = 1.55 + pulse * 1.5;
        a0.position.set(r, 0.72, 0);
        a0.rotation.z = Math.PI / 2;
        a1.position.set(-r, 0.72, 0);
        a1.rotation.z = -Math.PI / 2;
        a2.position.set(0, 0.72, r);
        a2.rotation.x = -Math.PI / 2;
        a3.position.set(0, 0.72, -r);
        a3.rotation.x = Math.PI / 2;
        break;
      }
      case 'impact': {
        // Clustered high-velocity shock vectors hitting front (+Z -> -Z)
        const z = 2.05 - pulse * 2.2;
        a0.position.set(-0.48, 0.95, z);
        a0.rotation.x = Math.PI / 2;
        a1.position.set(0.48, 0.95, z);
        a1.rotation.x = Math.PI / 2;
        a2.position.set(-0.32, 0.25, z + 0.18);
        a2.rotation.x = Math.PI / 2;
        a3.position.set(0.32, 0.25, z + 0.18);
        a3.rotation.x = Math.PI / 2;
        break;
      }
    }
  }

  public update(params: {
    config: ComponentStressConfig;
    report: ComponentStressReport | null;
    camera: THREE.Camera;
    elapsed: number;
    getPartWorldPosition: (partId: string, out: THREE.Vector3) => boolean;
  }): void {
    const { config, report, camera, elapsed, getPartWorldPosition } = params;

    if (!config.enabled || !report) {
      this.rootGroup.visible = false;
      return;
    }

    this.rootGroup.visible = true;

    // Position and animate applied-load directional force vectors
    const loadIntensity = Math.min(1, config.loadForceKn / 220);
    this.forceVectorsGroup.visible = config.showWeakPointMarkers;
    if (this.forceVectorsGroup.visible) {
      this.positionForceArrows(config.loadType, elapsed, loadIntensity);
    }

    // Update pulsing 3D billboard hotspot reticles over structural weak points
    const weakPoints = config.showWeakPointMarkers ? report.weakPoints : [];
    for (let i = 0; i < this.markerSlots.length; i++) {
      const slot = this.markerSlots[i];
      const wp = weakPoints[i];
      if (!wp || !getPartWorldPosition(wp.partId, _worldPos)) {
        slot.group.visible = false;
        continue;
      }

      slot.group.visible = true;
      slot.group.position.copy(_worldPos);
      slot.group.quaternion.copy(camera.quaternion);

      const isCritical = wp.severity === 'critical';
      const pulse = 1 + Math.sin(elapsed * (isCritical ? 7.5 : 4.2) + i * 1.4) * 0.18;
      slot.outerRing.scale.setScalar(pulse);
      slot.innerRing.scale.setScalar(1.0 / pulse);
      slot.beaconPin.rotation.z = elapsed * (isCritical ? 3.2 : 1.6);

      slot.ringMat.color.setHex(isCritical ? 0xef4444 : 0xf59e0b);
      slot.pinMat.color.setHex(isCritical ? 0xfef08a : 0xfde68a);
      slot.ringMat.opacity = isCritical ? 0.94 : 0.76;
    }
  }
}
