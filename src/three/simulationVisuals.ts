import * as THREE from 'three';
import type { SimulationConfig } from '../types/hololab';
import type { CircuitBusLink, SimulationTelemetry } from '../utils/simulationLogic';

interface StreamlineEntry {
  line: THREE.Line;
  points: THREE.Vector3[];
  tracer: THREE.Mesh;
  phase: number;
  speedFactor: number;
}

interface CircuitTraceEntry {
  line: THREE.Line;
  pulseA: THREE.Mesh;
  pulseB: THREE.Mesh;
  fromPos: THREE.Vector3;
  midPos: THREE.Vector3;
  toPos: THREE.Vector3;
  speed: number;
  phase: number;
}

const _tmpVecA = new THREE.Vector3();
const _tmpVecB = new THREE.Vector3();
const _tmpColor = new THREE.Color();

/**
 * Self-contained 3D simulation visualizers for Stark HoloLab:
 * 1. City Highway Drive (scrolling asphalt lanes, streetlights, architectural towers)
 * 2. Aerodynamic CFD Wind Tunnel (color-graded laminar/turbulent streamlines & tracers)
 * 3. Chip / Circuit Signal Flow (3D bus traces & animated signal pulses between parts)
 */
export class HoloSimulationVisuals {
  public readonly rootGroup = new THREE.Group();

  private cityGroup = new THREE.Group();
  private roadDashes: THREE.Mesh[] = [];
  private cityBuildings: THREE.Mesh[] = [];
  private streetLamps: THREE.Group[] = [];

  private airflowGroup = new THREE.Group();
  private streamlines: StreamlineEntry[] = [];

  private circuitGroup = new THREE.Group();
  private circuitTraces: CircuitTraceEntry[] = [];
  private lastCircuitSignature = '';

  constructor(floorY: number) {
    this.buildCityDriveScene(floorY);
    this.buildAirflowTunnel();
    this.cityGroup.visible = false;
    this.airflowGroup.visible = false;
    this.circuitGroup.visible = false;
    this.rootGroup.add(this.cityGroup, this.airflowGroup, this.circuitGroup);
  }

  private buildCityDriveScene(floorY: number): void {
    const roadY = floorY + 0.04;

    // Wide high-tech city asphalt highway along X axis
    const roadGeo = new THREE.PlaneGeometry(58, 5.4);
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x0b1220,
      metalness: 0.25,
      roughness: 0.78,
    });
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, roadY, 0);
    this.cityGroup.add(road);

    // Glowing cyan road shoulder guard rails
    const railGeo = new THREE.BoxGeometry(58, 0.06, 0.08);
    const railMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.72,
    });
    const railL = new THREE.Mesh(railGeo, railMat);
    railL.position.set(0, roadY + 0.04, -2.55);
    const railR = railL.clone();
    railR.position.z = 2.55;
    this.cityGroup.add(railL, railR);

    // Scrolling dashed center highway markings
    const dashGeo = new THREE.PlaneGeometry(1.4, 0.12);
    const dashMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    for (let i = 0; i < 18; i++) {
      const dash = new THREE.Mesh(dashGeo, dashMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(-27 + i * 3.2, roadY + 0.02, 0);
      this.roadDashes.push(dash);
      this.cityGroup.add(dash);
    }

    // Sleek cyber-urban skyline towers along the far background boulevard (-Z) so foreground camera sightline is 100% clear
    const bldgMatA = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.65,
      roughness: 0.35,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.16,
    });
    const bldgMatB = new THREE.MeshStandardMaterial({
      color: 0x111827,
      metalness: 0.6,
      roughness: 0.4,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.22,
    });
    const roofTrimMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const windowStripMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.65,
    });

    for (let i = 0; i < 20; i++) {
      const isBackRow = i % 2 === 1;
      const h = isBackRow
        ? 4.2 + ((i * 19) % 6) * 1.25
        : 2.0 + ((i * 17) % 5) * 0.85;
      const w = 1.7 + ((i * 7) % 3) * 0.65;
      const d = 1.8 + ((i * 11) % 3) * 0.55;
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        i % 3 === 0 ? bldgMatA : bldgMatB
      );
      const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.06, d + 0.04), roofTrimMat);
      trim.position.y = h * 0.5 + 0.03;
      mesh.add(trim);

      const strip = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.08, 0.04), windowStripMat);
      strip.position.set(0, h * 0.18, d * 0.5 + 0.02);
      mesh.add(strip);

      const col = Math.floor(i / 2);
      const xPos = -26 + col * 5.6 + (isBackRow ? 2.4 : 0);
      const zPos = isBackRow
        ? -(9.2 + ((i * 13) % 3) * 1.4)
        : -(5.6 + ((i * 11) % 2) * 1.1);
      mesh.position.set(xPos, floorY + h * 0.5, zPos);
      this.cityBuildings.push(mesh);
      this.cityGroup.add(mesh);
    }

    // Roadside glowing streetlights streaming past along the far curb (-Z)
    const poleMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.85,
      roughness: 0.25,
    });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
    for (let i = 0; i < 8; i++) {
      const lamp = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 3.1, 8), poleMat);
      pole.position.y = 1.55;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.75), poleMat);
      arm.position.set(0, 3.05, 0.35);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.16), bulbMat);
      bulb.position.set(0, 3.0, 0.68);
      lamp.add(pole, arm, bulb);
      lamp.position.set(-25 + i * 7.4, floorY, -3.05);
      this.streetLamps.push(lamp);
      this.cityGroup.add(lamp);
    }
  }

  private buildAirflowTunnel(): void {
    const tracerGeo = new THREE.SphereGeometry(0.048, 10, 10);
    const zOffsets = [-0.95, -0.58, -0.22, 0.22, 0.58, 0.95];
    const yLayers = [0.05, 0.58, 1.15];

    let idx = 0;
    for (const yBase of yLayers) {
      for (const zBase of zOffsets) {
        const segs = 28;
        const points: THREE.Vector3[] = [];
        const positions = new Float32Array(segs * 3);
        const colors = new Float32Array(segs * 3);

        for (let s = 0; s < segs; s++) {
          const t = s / (segs - 1); // 0 (front +X) -> 1 (rear -X wake)
          const x = 3.4 - t * 6.8;
          // Smooth aerodynamic deflection arching over the model crest around x=0
          const crestBell = Math.exp(-x * x * 0.42);
          const lateralBell = Math.exp(-zBase * zBase * 0.95);
          const liftY = yBase + crestBell * lateralBell * (yBase < 0.35 ? 0.42 : 0.72);
          // Slight wake vortex curl behind the vehicle (x < -1.1)
          const wakeFactor = x < -1.0 ? Math.min(1, (-1.0 - x) / 2.2) : 0;
          const wakeSwirlY = wakeFactor * Math.sin(t * 14 + idx) * 0.16;
          const wakeSwirlZ = zBase * (1 + crestBell * 0.22) + wakeFactor * Math.cos(t * 12 + idx) * 0.14;

          const p = new THREE.Vector3(x, liftY + wakeSwirlY, wakeSwirlZ);
          points.push(p);
          positions[s * 3] = p.x;
          positions[s * 3 + 1] = p.y;
          positions[s * 3 + 2] = p.z;

          // Color grade: laminar cyan inflow -> high-speed amber crest -> turbulent red wake
          if (t < 0.36) {
            _tmpColor.setHex(0x38bdf8);
          } else if (t < 0.68) {
            _tmpColor.setHex(0xf59e0b);
          } else {
            _tmpColor.setHex(0xf43f5e);
          }
          colors[s * 3] = _tmpColor.r;
          colors[s * 3 + 1] = _tmpColor.g;
          colors[s * 3 + 2] = _tmpColor.b;
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        const mat = new THREE.LineBasicMaterial({
          vertexColors: true,
          transparent: true,
          opacity: 0.78,
        });
        const line = new THREE.Line(geo, mat);
        this.airflowGroup.add(line);

        const tracerMat = new THREE.MeshBasicMaterial({
          color: idx % 3 === 0 ? 0x7dd3fc : idx % 3 === 1 ? 0xfbbf24 : 0x38bdf8,
        });
        const tracer = new THREE.Mesh(tracerGeo, tracerMat);
        tracer.position.copy(points[0]);
        this.airflowGroup.add(tracer);

        this.streamlines.push({
          line,
          points,
          tracer,
          phase: (idx * 0.19) % 1,
          speedFactor: 0.85 + (idx % 4) * 0.12,
        });
        idx++;
      }
    }
  }

  private rebuildCircuitVisuals(
    links: CircuitBusLink[],
    getWorldPos: (partId: string, out: THREE.Vector3) => boolean
  ): void {
    // Clear existing circuit meshes cleanly
    while (this.circuitGroup.children.length > 0) {
      const child = this.circuitGroup.children[0];
      this.circuitGroup.remove(child);
      if (child instanceof THREE.Line || child instanceof THREE.Mesh) {
        child.geometry.dispose();
        if (Array.isArray(child.material)) {
          child.material.forEach((m) => m.dispose());
        } else {
          child.material.dispose();
        }
      }
    }
    this.circuitTraces = [];

    const pulseGeo = new THREE.SphereGeometry(0.055, 10, 10);

    links.forEach((link, idx) => {
      const fromPos = new THREE.Vector3();
      const toPos = new THREE.Vector3();
      if (!getWorldPos(link.fromPartId, fromPos) || !getWorldPos(link.toPartId, toPos)) {
        return;
      }

      // Clean angled 3D PCB bus routing midpoint
      const midPos = new THREE.Vector3(
        (fromPos.x + toPos.x) * 0.5,
        Math.max(fromPos.y, toPos.y) + 0.18 + (idx % 3) * 0.08,
        (fromPos.z + toPos.z) * 0.5 + 0.14
      );

      const lineGeo = new THREE.BufferGeometry().setFromPoints([fromPos, midPos, toPos]);
      const lineMat = new THREE.LineBasicMaterial({
        color: new THREE.Color(link.color),
        transparent: true,
        opacity: 0.88,
      });
      const line = new THREE.Line(lineGeo, lineMat);
      this.circuitGroup.add(line);

      const pulseMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(link.color),
      });
      const pulseA = new THREE.Mesh(pulseGeo, pulseMat);
      const pulseB = new THREE.Mesh(pulseGeo, pulseMat.clone());
      pulseB.scale.setScalar(0.72);
      this.circuitGroup.add(pulseA, pulseB);

      this.circuitTraces.push({
        line,
        pulseA,
        pulseB,
        fromPos,
        midPos,
        toPos,
        speed: 0.75 + (idx % 3) * 0.28,
        phase: (idx * 0.23) % 1,
      });
    });
  }

  private samplePolyline(
    from: THREE.Vector3,
    mid: THREE.Vector3,
    to: THREE.Vector3,
    t: number,
    out: THREE.Vector3
  ): void {
    if (t < 0.5) {
      out.lerpVectors(from, mid, t * 2);
    } else {
      out.lerpVectors(mid, to, (t - 0.5) * 2);
    }
  }

  public update(params: {
    config: SimulationConfig;
    telemetry: SimulationTelemetry;
    dt: number;
    elapsed: number;
    getPartWorldPosition: (partId: string, out: THREE.Vector3) => boolean;
  }): void {
    const { config, telemetry, dt, elapsed, getPartWorldPosition } = params;
    const mode = config.mode;

    this.cityGroup.visible = mode === 'city_drive';
    this.airflowGroup.visible = mode === 'airflow';
    this.circuitGroup.visible = mode === 'chip_test';

    // 1. Animate scrolling City Drive highway & towers
    if (mode === 'city_drive') {
      const roadSpeed = Math.max(1.5, (config.speedKmh / 36) * 2.4);
      const dx = roadSpeed * dt;

      for (const dash of this.roadDashes) {
        dash.position.x -= dx;
        if (dash.position.x < -28) dash.position.x += 57.6;
      }
      for (const bldg of this.cityBuildings) {
        bldg.position.x -= dx * 0.72;
        if (bldg.position.x < -28) bldg.position.x += 56;
      }
      for (const lamp of this.streetLamps) {
        lamp.position.x -= dx;
        if (lamp.position.x < -26) lamp.position.x += 50.4;
      }
    }

    // 2. Animate CFD Aerodynamic Wind Tunnel streamlines & glowing tracers
    if (mode === 'airflow') {
      const flowSpeed = 0.45 + (config.speedKmh / 240) * 1.45;
      for (const s of this.streamlines) {
        const t = (elapsed * flowSpeed * s.speedFactor + s.phase) % 1;
        const idxFloat = t * (s.points.length - 1);
        const i0 = Math.floor(idxFloat);
        const i1 = Math.min(s.points.length - 1, i0 + 1);
        const frac = idxFloat - i0;
        s.tracer.position.lerpVectors(s.points[i0], s.points[i1], frac);
      }
    }

    // 3. Animate Chip / Circuit Bus Signal Pulses
    if (mode === 'chip_test') {
      const sig = telemetry.circuitLinks
        .map((l) => `${l.fromPartId}>${l.toPartId}`)
        .join('|');
      if (sig !== this.lastCircuitSignature || this.circuitTraces.length !== telemetry.circuitLinks.length) {
        this.lastCircuitSignature = sig;
        this.rebuildCircuitVisuals(telemetry.circuitLinks, getPartWorldPosition);
      }

      const loadSpeed = 0.6 + config.circuitLoad * 1.6;
      for (let i = 0; i < this.circuitTraces.length; i++) {
        const tr = this.circuitTraces[i];
        const link = telemetry.circuitLinks[i];
        if (
          link &&
          getPartWorldPosition(link.fromPartId, _tmpVecA) &&
          getPartWorldPosition(link.toPartId, _tmpVecB)
        ) {
          tr.fromPos.copy(_tmpVecA);
          tr.toPos.copy(_tmpVecB);
          tr.midPos.set(
            (_tmpVecA.x + _tmpVecB.x) * 0.5,
            Math.max(_tmpVecA.y, _tmpVecB.y) + 0.2 + (i % 3) * 0.08,
            (_tmpVecA.z + _tmpVecB.z) * 0.5 + 0.16
          );
          const posAttr = tr.line.geometry.getAttribute('position') as THREE.BufferAttribute;
          posAttr.setXYZ(0, tr.fromPos.x, tr.fromPos.y, tr.fromPos.z);
          posAttr.setXYZ(1, tr.midPos.x, tr.midPos.y, tr.midPos.z);
          posAttr.setXYZ(2, tr.toPos.x, tr.toPos.y, tr.toPos.z);
          posAttr.needsUpdate = true;
        }

        const tA = (elapsed * tr.speed * loadSpeed + tr.phase) % 1;
        const tB = (tA + 0.5) % 1;
        this.samplePolyline(tr.fromPos, tr.midPos, tr.toPos, tA, tr.pulseA.position);
        this.samplePolyline(tr.fromPos, tr.midPos, tr.toPos, tB, tr.pulseB.position);
      }
    }
  }
}
