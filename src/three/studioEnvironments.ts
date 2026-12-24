import * as THREE from 'three';
import type { StudioBackgroundConfig } from '../types/hololab';
import { disposeObject3D } from './geometryBuilder';

interface TrafficCarUnit {
  group: THREE.Group;
  laneX: number;
  speed: number;
  direction: 1 | -1;
}

/**
 * Procedural 3D Simulation Background Engine for Stark Studio.
 * Supports:
 *  - Highway Road & Moving Traffic (animated lane markers, streetlights, multi-lane moving cars)
 *  - Indoor Room Studio (floor, architectural walls, ceiling beam reference for interior fans/furniture)
 *  - Auto Showroom Stage (turntable halo, softbox light towers)
 *  - Deep Space Orbit (3D instanced starfield + neon orbital ring)
 *  - Ocean Wave Horizon (animated sunlit wave grid)
 *  - Sunset Desert Highway (warm canyon road + traffic dashes + desert mesas)
 */
export class StudioEnvironmentManager {
  public readonly rootGroup = new THREE.Group();
  private activeKind: StudioBackgroundConfig['sceneKind'] = 'lab';
  private trafficCars: TrafficCarUnit[] = [];
  private laneDashes: THREE.Mesh[] = [];
  private oceanPlane: THREE.Mesh | null = null;
  private oceanBaseZ: Float32Array | null = null;
  private spaceRing: THREE.Mesh | null = null;
  private elapsed = 0;
  private trafficSpeedMultiplier = 1.0;

  constructor() {
    this.rootGroup.name = 'StudioEnvironmentRoot';
  }

  public applyBackground(config: StudioBackgroundConfig): void {
    this.trafficSpeedMultiplier = config.trafficSpeed ?? 1.0;
    if (this.activeKind === config.sceneKind) {
      return;
    }
    this.clearCurrent();
    this.activeKind = config.sceneKind;

    if (config.sceneKind === 'highway_traffic' || config.sceneKind === 'desert_road') {
      this.buildHighwayTraffic(config.sceneKind === 'desert_road');
    } else if (config.sceneKind === 'indoor_room') {
      this.buildIndoorRoom();
    } else if (config.sceneKind === 'showroom') {
      this.buildShowroomStage();
    } else if (config.sceneKind === 'space') {
      this.buildDeepSpace();
    } else if (config.sceneKind === 'ocean') {
      this.buildOceanHorizon();
    }
  }

  private clearCurrent(): void {
    while (this.rootGroup.children.length > 0) {
      const ch = this.rootGroup.children[0];
      this.rootGroup.remove(ch);
      disposeObject3D(ch);
    }
    this.trafficCars = [];
    this.laneDashes = [];
    this.oceanPlane = null;
    this.oceanBaseZ = null;
    this.spaceRing = null;
  }

  private buildHighwayTraffic(isDesert: boolean): void {
    const roadY = -1.62;
    const roadLen = 78;
    const roadWidth = 11.5;

    // Ground terrain flanks
    const groundMat = new THREE.MeshStandardMaterial({
      color: isDesert ? 0x9a4a24 : 0x0f172a,
      roughness: 0.92,
      metalness: 0.05,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(110, roadLen + 20), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, roadY - 0.04, 0);
    ground.receiveShadow = true;
    this.rootGroup.add(ground);

    // Asphalt Highway Deck
    const asphaltMat = new THREE.MeshStandardMaterial({
      color: isDesert ? 0x2a2725 : 0x1e2430,
      roughness: 0.85,
      metalness: 0.1,
    });
    const asphalt = new THREE.Mesh(new THREE.BoxGeometry(roadWidth, 0.08, roadLen), asphaltMat);
    asphalt.position.set(0, roadY, 0);
    asphalt.receiveShadow = true;
    this.rootGroup.add(asphalt);

    // Solid side shoulder lines
    const shoulderMat = new THREE.MeshBasicMaterial({ color: isDesert ? 0xfdba74 : 0x38bdf8 });
    for (const sx of [-roadWidth * 0.45, roadWidth * 0.45]) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, roadLen), shoulderMat);
      line.position.set(sx, roadY + 0.05, 0);
      this.rootGroup.add(line);
    }

    // Animated dashed lane dividers
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const dashGeo = new THREE.BoxGeometry(0.14, 0.02, 2.2);
    for (const lx of [-2.2, 2.2]) {
      for (let z = -34; z <= 34; z += 5.2) {
        const dash = new THREE.Mesh(dashGeo, dashMat);
        dash.position.set(lx, roadY + 0.05, z);
        this.rootGroup.add(dash);
        this.laneDashes.push(dash);
      }
    }

    // Guardrails & Street Lamps (or Desert Canyon Mesas)
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.4 });
    const lampMat = new THREE.MeshBasicMaterial({ color: isDesert ? 0xfb923c : 0x7dd3fc });
    for (let z = -30; z <= 30; z += 10) {
      for (const side of [-1, 1]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.4, 8), poleMat);
        pole.position.set(side * (roadWidth * 0.54), roadY + 2.2, z);
        this.rootGroup.add(pole);

        const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.08), poleMat);
        arm.position.set(side * (roadWidth * 0.54 - 0.65), roadY + 4.35, z);
        this.rootGroup.add(arm);

        const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.1, 0.18), lampMat);
        bulb.position.set(side * (roadWidth * 0.54 - 1.15), roadY + 4.28, z);
        this.rootGroup.add(bulb);
      }
    }

    if (isDesert) {
      // Sunset mesas on the sides
      const mesaMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.92 });
      const mesaPositions: Array<[number, number, number, number]> = [
        [-15, -18, 5, 4.5],
        [17, -24, 6.5, 5.2],
        [-18, 12, 4.8, 3.8],
        [15, 16, 5.2, 4.0],
      ];
      for (const [mx, mz, r, h] of mesaPositions) {
        const mesa = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.6, r, h, 7), mesaMat);
        mesa.position.set(mx, roadY + h * 0.5, mz);
        this.rootGroup.add(mesa);
      }
    } else {
      // Distant city towers along the highway horizon
      const towerMat = new THREE.MeshStandardMaterial({
        color: 0x111c33,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.14,
        roughness: 0.6,
      });
      for (let i = -5; i <= 5; i++) {
        const h = 4.5 + ((Math.abs(i * 17) % 7) * 1.4);
        const towerL = new THREE.Mesh(new THREE.BoxGeometry(2.6, h, 2.6), towerMat);
        towerL.position.set(-14 - (Math.abs(i) % 3) * 2.5, roadY + h * 0.5, i * 6.5);
        this.rootGroup.add(towerL);

        const towerR = new THREE.Mesh(new THREE.BoxGeometry(2.4, h * 0.9, 2.4), towerMat);
        towerR.position.set(14 + (Math.abs(i + 1) % 3) * 2.5, roadY + h * 0.45, i * 6.5 + 2);
        this.rootGroup.add(towerR);
      }
    }

    // Animated 3D Traffic Cars cruising in adjacent lanes (keeping center lane x=0 open for hero car!)
    const carSpecs: Array<{ laneX: number; z: number; color: number; speed: number; dir: 1 | -1 }> = [
      { laneX: -3.7, z: -18, color: 0xef4444, speed: 9.5, dir: 1 },
      { laneX: -3.7, z: 8, color: 0x3b82f6, speed: 8.8, dir: 1 },
      { laneX: 3.7, z: 16, color: 0x10b981, speed: 10.2, dir: -1 },
      { laneX: 3.7, z: -12, color: 0xf59e0b, speed: 9.2, dir: -1 },
    ];

    for (const c of carSpecs) {
      const carGroup = this.createMiniTrafficCar(c.color, c.dir);
      carGroup.position.set(c.laneX, roadY + 0.06, c.z);
      this.rootGroup.add(carGroup);
      this.trafficCars.push({
        group: carGroup,
        laneX: c.laneX,
        speed: c.speed,
        direction: c.dir,
      });
    }
  }

  private createMiniTrafficCar(bodyHex: number, direction: 1 | -1): THREE.Group {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({
      color: bodyHex,
      roughness: 0.3,
      metalness: 0.6,
    });
    const cabinMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.15,
      metalness: 0.8,
    });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.42, 2.35), bodyMat);
    chassis.position.set(0, 0.36, 0);
    g.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.36, 1.15), cabinMat);
    cabin.position.set(0, 0.72, -0.1 * direction);
    g.add(cabin);

    const wheelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.18, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const wx of [-0.58, 0.58]) {
      for (const wz of [-0.72, 0.72]) {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.position.set(wx, 0.22, wz);
        g.add(w);
      }
    }

    const headMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const tailMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    const frontZ = direction > 0 ? 1.19 : -1.19;
    const backZ = -frontZ;
    for (const lx of [-0.36, 0.36]) {
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.05), headMat);
      head.position.set(lx, 0.4, frontZ);
      g.add(head);

      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.05), tailMat);
      tail.position.set(lx, 0.4, backZ);
      g.add(tail);
    }

    return g;
  }

  private buildIndoorRoom(): void {
    const floorY = -1.62;
    const roomW = 14;
    const roomD = 14;
    const roomH = 6.8;

    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x5c4033,
      roughness: 0.65,
      metalness: 0.08,
    });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.12, roomD), floorMat);
    floor.position.set(0, floorY, 0);
    floor.receiveShadow = true;
    this.rootGroup.add(floor);

    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.85,
      metalness: 0.05,
    });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(roomW, roomH, 0.18), wallMat);
    backWall.position.set(0, floorY + roomH * 0.5, -roomD * 0.5);
    this.rootGroup.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, roomH, roomD), wallMat);
    leftWall.position.set(-roomW * 0.5, floorY + roomH * 0.5, 0);
    this.rootGroup.add(leftWall);

    const ceiling = new THREE.Mesh(
      new THREE.BoxGeometry(roomW, 0.16, roomD),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8 })
    );
    ceiling.position.set(0, floorY + roomH, 0);
    this.rootGroup.add(ceiling);

    // Warm ceiling cove light ring
    const cove = new THREE.Mesh(
      new THREE.TorusGeometry(2.6, 0.06, 8, 48),
      new THREE.MeshBasicMaterial({ color: 0xfde68a })
    );
    cove.rotation.x = Math.PI / 2;
    cove.position.set(0, floorY + roomH - 0.12, 0);
    this.rootGroup.add(cove);
  }

  private buildShowroomStage(): void {
    const baseY = -1.62;
    const deck = new THREE.Mesh(
      new THREE.CylinderGeometry(5.6, 5.9, 0.24, 64),
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.2,
        metalness: 0.78,
      })
    );
    deck.position.set(0, baseY, 0);
    deck.receiveShadow = true;
    this.rootGroup.add(deck);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(5.65, 0.07, 10, 64),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, baseY + 0.13, 0);
    this.rootGroup.add(ring);

    const archMat = new THREE.MeshBasicMaterial({ color: 0x60a5fa });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.6, 0.14), archMat);
      strip.position.set(Math.cos(a) * 7.2, baseY + 2.3, Math.sin(a) * 7.2);
      this.rootGroup.add(strip);
    }
  }

  private buildDeepSpace(): void {
    const count = 260;
    const starGeo = new THREE.OctahedronGeometry(0.08, 0);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
    const stars = new THREE.InstancedMesh(starGeo, starMat, count);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 18 + (i % 7) * 2.2;
      dummy.position.set(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi),
        r * Math.sin(phi) * Math.sin(theta)
      );
      dummy.scale.setScalar(0.5 + (i % 4) * 0.35);
      dummy.updateMatrix();
      stars.setMatrixAt(i, dummy.matrix);
    }
    stars.instanceMatrix.needsUpdate = true;
    stars.computeBoundingSphere();
    this.rootGroup.add(stars);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(9.2, 0.06, 12, 72),
      new THREE.MeshBasicMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.55 })
    );
    ring.rotation.x = Math.PI * 0.42;
    this.rootGroup.add(ring);
    this.spaceRing = ring;
  }

  private buildOceanHorizon(): void {
    const geo = new THREE.PlaneGeometry(58, 58, 36, 36);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.22,
      metalness: 0.55,
      flatShading: true,
    });
    const plane = new THREE.Mesh(geo, mat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(0, -1.68, 0);
    this.rootGroup.add(plane);
    this.oceanPlane = plane;
    const pos = geo.attributes.position;
    this.oceanBaseZ = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      this.oceanBaseZ[i] = pos.getZ(i);
    }
  }

  public update(dt: number, boostSpeed = 1): void {
    if (this.activeKind === 'lab') return;
    const step = Math.min(0.08, Math.max(0.001, dt));
    this.elapsed += step;
    const speedFactor = this.trafficSpeedMultiplier * boostSpeed;

    if (this.activeKind === 'highway_traffic' || this.activeKind === 'desert_road') {
      // Scroll lane dashes backward to create crisp driving motion
      for (const dash of this.laneDashes) {
        dash.position.z += step * 11.5 * speedFactor;
        if (dash.position.z > 35) dash.position.z -= 70;
      }
      // Move traffic cars smoothly along adjacent lanes
      for (const car of this.trafficCars) {
        car.group.position.z += car.direction * car.speed * step * speedFactor;
        if (car.group.position.z > 36) car.group.position.z = -36;
        if (car.group.position.z < -36) car.group.position.z = 36;
      }
    } else if (this.activeKind === 'space' && this.spaceRing) {
      this.spaceRing.rotation.z += step * 0.22;
    } else if (this.activeKind === 'ocean' && this.oceanPlane && this.oceanBaseZ) {
      const pos = this.oceanPlane.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const wave =
          Math.sin(x * 0.35 + this.elapsed * 2.2) * 0.14 +
          Math.cos(y * 0.28 + this.elapsed * 1.7) * 0.12;
        pos.setZ(i, this.oceanBaseZ[i] + wave);
      }
      pos.needsUpdate = true;
      this.oceanPlane.geometry.computeVertexNormals();
    }
  }

  public dispose(): void {
    this.clearCurrent();
  }
}

/**
 * Live HTML5 Canvas Screen Texture Renderer for 3D Smartphones & Display Panels!
 * Supports:
 *  - 'phone_reels': Live vertical short-form Reels video feed scrolling with audio waves & floating likes
 *  - 'phone_gaming': Live interactive-looking neon arcade highway racing game running right on the 3D OLED screen
 */
export class LivePhoneScreenAnimator {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  public readonly texture: THREE.CanvasTexture;
  private elapsed = 0;
  private frameAccum = 0;

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 256;
    this.canvas.height = 448;
    this.ctx = this.canvas.getContext('2d')!;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
  }

  public update(mode: 'phone_reels' | 'phone_gaming', dt: number, speed = 1): void {
    this.elapsed += Math.min(0.08, dt) * speed;
    this.frameAccum += dt;
    // Throttle canvas repaint slightly (~24fps) to stay ultra-lightweight on software WebGL
    if (this.frameAccum < 0.04) return;
    this.frameAccum = 0;

    if (mode === 'phone_reels') {
      this.renderReelsFeed();
    } else {
      this.renderGamingScreen();
    }
    this.texture.needsUpdate = true;
  }

  private renderReelsFeed(): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const t = this.elapsed;

    // Smooth vertical scroll every 3.5 seconds
    const cycle = t * 0.36;
    const reelIdx = Math.floor(cycle);
    const frac = cycle - reelIdx;
    const slideProgress = frac > 0.78 ? (frac - 0.78) / 0.22 : 0;
    const easedSlide = slideProgress * slideProgress * (3 - 2 * slideProgress);

    const drawReelCard = (idx: number, offsetY: number) => {
      ctx.save();
      ctx.translate(0, offsetY);

      const palettes: Array<[string, string, string, string]> = [
        ['#0f172a', '#0284c7', '#38bdf8', '@stark_garage · Cyber Drift 3D'],
        ['#1e1b4b', '#9333ea', '#f472b6', '@neon_beats · Synth Wave Live'],
        ['#052e16', '#059669', '#34d399', '@aero_lab · Orbital Launch'],
        ['#450a0a', '#ea580c', '#fbbf24', '@design_pro · Holo Sculpting'],
      ];
      const [c1, c2, accent, title] = palettes[Math.abs(idx) % palettes.length];

      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, c1);
      bg.addColorStop(0.55, c2);
      bg.addColorStop(1, '#020617');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Animated central video motion graphic
      ctx.strokeStyle = accent;
      ctx.lineWidth = 4;
      for (let r = 0; r < 4; r++) {
        const radius = 26 + ((t * 55 + r * 28) % 98);
        ctx.globalAlpha = Math.max(0.1, 1 - radius / 120);
        ctx.beginPath();
        ctx.arc(w * 0.48, h * 0.42, radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Spinning geometric subject inside the Reel
      ctx.save();
      ctx.translate(w * 0.48, h * 0.42);
      ctx.rotate(t * 1.6 + idx);
      ctx.fillStyle = accent;
      ctx.fillRect(-34, -34, 68, 68);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.strokeRect(-24, -24, 48, 48);
      ctx.restore();

      // Right-hand Reels social icons (Heart + Like counter + Comment + Share)
      const likePulse = 1 + Math.sin(t * 7) * 0.14;
      ctx.save();
      ctx.translate(w - 30, h * 0.58);
      ctx.scale(likePulse, likePulse);
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(-6, -4, 7, 0, Math.PI * 2);
      ctx.arc(6, -4, 7, 0, Math.PI * 2);
      ctx.moveTo(-13, -1);
      ctx.lineTo(0, 14);
      ctx.lineTo(13, -1);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('24.8K', w - 45, h * 0.65);

      // Animated audio equalizer bars
      for (let b = 0; b < 6; b++) {
        const bh = 8 + Math.abs(Math.sin(t * 8 + b * 0.9)) * 22;
        ctx.fillStyle = accent;
        ctx.fillRect(16 + b * 9, h - 76 - bh, 5, bh);
      }

      // Caption & progress bar
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('LIVE REELS', 16, 30);
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText(title, 14, h - 42);

      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(12, h - 18, w - 24, 4);
      ctx.fillStyle = accent;
      ctx.fillRect(12, h - 18, (w - 24) * frac, 4);

      ctx.restore();
    };

    drawReelCard(reelIdx, -easedSlide * h);
    if (easedSlide > 0.001) {
      drawReelCard(reelIdx + 1, (1 - easedSlide) * h);
    }
  }

  private renderGamingScreen(): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const t = this.elapsed;

    // Cyber sky horizon
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.45);
    sky.addColorStop(0, '#090418');
    sky.addColorStop(1, '#4c1d95');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.45);

    // Neon sun
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.36, 44, 0, Math.PI * 2);
    ctx.fill();

    // Perspective racing track
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, h * 0.45, w, h * 0.55);

    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(w * 0.38, h * 0.45);
    ctx.lineTo(w * 0.62, h * 0.45);
    ctx.lineTo(w * 0.96, h);
    ctx.lineTo(w * 0.04, h);
    ctx.closePath();
    ctx.fill();

    // Scrolling speed stripes
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      const p = ((t * 2.2 + i / 7) % 1);
      const y = h * 0.45 + p * p * h * 0.55;
      const halfSpan = 28 + p * p * 105;
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - halfSpan, y);
      ctx.lineTo(w * 0.5 + halfSpan, y);
      ctx.stroke();
    }

    // Player neon sports car steering smoothly
    const carX = w * 0.5 + Math.sin(t * 2.4) * 52;
    const carY = h * 0.78;
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(carX - 24, carY - 14, 48, 28);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(carX - 15, carY - 9, 30, 12);
    // Boost nitro flames
    ctx.fillStyle = '#f97316';
    const flame = 12 + Math.abs(Math.sin(t * 20)) * 12;
    ctx.fillRect(carX - 16, carY + 14, 8, flame);
    ctx.fillRect(carX + 8, carY + 14, 8, flame);

    // HUD Score, Speed & Virtual Joysticks
    const score = Math.floor(t * 420);
    const kmh = 218 + Math.round(Math.sin(t * 3.1) * 28);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(`SCORE ${score.toString().padStart(6, '0')}`, 14, 28);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(`${kmh} KM/H`, w - 88, 28);

    // On-screen touch game controls
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(42, h - 42, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(244, 63, 94, 0.75)';
    ctx.beginPath();
    ctx.arc(w - 42, h - 42, 18, 0, Math.PI * 2);
    ctx.fill();
  }

  public dispose(): void {
    this.texture.dispose();
  }
}
