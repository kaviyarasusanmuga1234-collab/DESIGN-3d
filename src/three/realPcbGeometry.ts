import * as THREE from 'three';
import type { PcbBoardVariant } from '../types/hololab';

function createPcbSilkscreenTexture(variant: PcbBoardVariant): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  const palette: Record<
    PcbBoardVariant,
    { solderMask: string; trace: string; title: string; subtitle: string }
  > = {
    esp32: {
      solderMask: '#122238',
      trace: '#1e3a5f',
      title: 'ESP32-WROOM-32',
      subtitle: 'Wi-Fi + BLE 5.0 · 3V3 · GPIO0..39',
    },
    arduino: {
      solderMask: '#0b4f6c',
      trace: '#157a9e',
      title: 'ARDUINO UNO R3',
      subtitle: 'ATmega328P · 5V · D0-D13 · A0-A5',
    },
    rpi5: {
      solderMask: '#14532d',
      trace: '#22c55e',
      title: 'RASPBERRY PI 5',
      subtitle: 'BCM2712 2.4GHz · PCIe · 40-PIN GPIO',
    },
    stm32: {
      solderMask: '#1e3a8a',
      trace: '#3b82f6',
      title: 'STM32F103 BLUEPILL',
      subtitle: 'ARM Cortex-M3 · 72MHz · SWD',
    },
    custom: {
      solderMask: '#155e37',
      trace: '#22c55e',
      title: 'FR-4 PRO PCB REV2',
      subtitle: '2-LAYER 1.6MM · ENIG GOLD',
    },
  };

  const p = palette[variant];
  ctx.fillStyle = p.solderMask;
  ctx.fillRect(0, 0, 512, 384);

  // Authentic angled copper trace routing
  ctx.strokeStyle = p.trace;
  ctx.lineWidth = 3;
  for (let i = 0; i < 16; i++) {
    const y = 52 + i * 18;
    ctx.beginPath();
    ctx.moveTo(46, y);
    ctx.lineTo(148 + (i % 4) * 18, y);
    ctx.lineTo(188 + (i % 4) * 18, y + (i % 2 === 0 ? 14 : -14));
    ctx.lineTo(466, y + (i % 2 === 0 ? 14 : -14));
    ctx.stroke();
  }

  // Gold ENIG via pads
  ctx.fillStyle = '#eab308';
  for (let i = 0; i < 15; i++) {
    const x = 44 + i * 30;
    ctx.beginPath();
    ctx.arc(x, 26, 7, 0, Math.PI * 2);
    ctx.arc(x, 358, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#070b12';
    ctx.beginPath();
    ctx.arc(x, 26, 3, 0, Math.PI * 2);
    ctx.arc(x, 358, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#eab308';
  }

  // White silkscreen border & IC labels
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 12, 476, 360);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 26px ui-monospace, Menlo, monospace';
  ctx.fillText(p.title, 38, 185);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 15px ui-monospace, Menlo, monospace';
  ctx.fillText(p.subtitle, 38, 212);

  // Pinout silkscreen legends
  ctx.font = 'bold 11px ui-monospace, Menlo, monospace';
  ctx.fillStyle = '#f8fafc';
  const pins = ['3V3', 'EN', 'VP', 'VN', 'D34', 'D35', 'D32', 'D33', 'D25', 'D26', 'D27', 'D14', 'GND', 'VIN', 'TX'];
  pins.forEach((pin, idx) => {
    ctx.fillText(pin, 35 + idx * 30, 48);
    ctx.fillText(`G${idx + 2}`, 35 + idx * 30, 344);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildRealPcbBoardGroup(spec: {
  variant: PcbBoardVariant;
  drawnId: string;
  wireframe?: boolean;
  isSelected?: boolean;
  accentColor?: string;
}): THREE.Group {
  const { variant, drawnId, wireframe = false, isSelected = false } = spec;
  const group = new THREE.Group();
  group.userData = { drawnId, pcbVariant: variant };

  const tex = createPcbSilkscreenTexture(variant);
  const boardGeo = new THREE.BoxGeometry(1.18, 0.065, 0.84, 4, 1, 4);
  const boardMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: tex,
    roughness: 0.34,
    metalness: 0.12,
    clearcoat: 0.6,
    emissive: new THREE.Color(isSelected ? 0xf59e0b : 0x0f172a),
    emissiveIntensity: isSelected ? 0.25 : 0.05,
    wireframe,
  });
  const boardMesh = new THREE.Mesh(boardGeo, boardMat);
  boardMesh.userData = { drawnId };
  group.add(boardMesh);

  // Dual-row gold 2.54mm pin headers using InstancedMesh
  const pinCount = variant === 'rpi5' ? 40 : 30;
  const pinGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.17, 6);
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    metalness: 0.94,
    roughness: 0.18,
    wireframe,
  });
  const pinInst = new THREE.InstancedMesh(pinGeo, goldMat, pinCount);
  const dummy = new THREE.Object3D();
  const cols = pinCount / 2;
  for (let i = 0; i < cols; i++) {
    const x = -0.48 + (i / (cols - 1)) * 0.96;
    dummy.position.set(x, -0.04, -0.35);
    dummy.updateMatrix();
    pinInst.setMatrixAt(i * 2, dummy.matrix);
    dummy.position.set(x, -0.04, 0.35);
    dummy.updateMatrix();
    pinInst.setMatrixAt(i * 2 + 1, dummy.matrix);
  }
  pinInst.instanceMatrix.needsUpdate = true;
  pinInst.userData = { drawnId };
  group.add(pinInst);

  // Black header plastic shrouds
  const shroudMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.72,
    metalness: 0.08,
    wireframe,
  });
  for (const zPos of [-0.35, 0.35]) {
    const shroud = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.045, 0.06), shroudMat);
    shroud.position.set(0, 0.048, zPos);
    shroud.userData = { drawnId };
    group.add(shroud);
  }

  // USB-C / Type-B / HDMI Ports
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    metalness: 0.92,
    roughness: 0.2,
    wireframe,
  });
  const usbShell = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.075, 0.22), chromeMat);
  usbShell.position.set(-0.56, 0.068, 0);
  usbShell.userData = { drawnId };
  group.add(usbShell);

  // MCU Shield / SoC IC package
  if (variant === 'esp32' || variant === 'custom') {
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.072, 0.38), chromeMat);
    shield.position.set(0.32, 0.068, 0);
    shield.userData = { drawnId };
    group.add(shield);

    // Gold RF PCB antenna trace
    const antennaArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.012, 0.32), goldMat);
    antennaArm.position.set(0.54, 0.036, 0);
    antennaArm.userData = { drawnId };
    group.add(antennaArm);
  } else if (variant === 'rpi5') {
    const socMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.28, wireframe });
    const soc = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.045, 0.28), socMat);
    soc.position.set(-0.08, 0.055, 0);
    soc.userData = { drawnId };
    group.add(soc);

    // Ethernet + Dual USB Stack
    const eth = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.24), chromeMat);
    eth.position.set(0.45, 0.13, -0.18);
    eth.userData = { drawnId };
    const usbDual = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.22), chromeMat);
    usbDual.position.set(0.45, 0.13, 0.16);
    usbDual.userData = { drawnId };
    group.add(eth, usbDual);
  } else {
    // ATmega / STM32 IC chip
    const ic = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.05, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45, metalness: 0.2, wireframe })
    );
    ic.position.set(0.1, 0.058, 0);
    ic.userData = { drawnId };
    group.add(ic);
  }

  // Voltage regulator + Status Power LED + Reset/Boot Tactile buttons
  const ledMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.045, 0.028, 0.035),
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: new THREE.Color(0xef4444),
      emissiveIntensity: 1.5,
      wireframe,
    })
  );
  ledMesh.position.set(-0.34, 0.046, 0.16);
  ledMesh.userData = { drawnId };
  group.add(ledMesh);

  for (const zOff of [-0.14, 0.14]) {
    const swBase = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.025, 0.065), shroudMat);
    swBase.position.set(-0.42, 0.045, zOff);
    swBase.userData = { drawnId };
    const swCap = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.025, 10), chromeMat);
    swCap.position.set(-0.42, 0.062, zOff);
    swCap.userData = { drawnId };
    group.add(swBase, swCap);
  }

  if (isSelected && !wireframe) {
    const edges = new THREE.EdgesGeometry(boardGeo, 20);
    const lines = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.85 })
    );
    lines.userData = { isEdgeOverlay: true };
    group.add(lines);
  }

  return group;
}

function createBreadboardTopTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, 512, 256);

  // Red & Blue power rail stripes
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(16, 12, 480, 5);
  ctx.fillRect(16, 214, 480, 5);
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(16, 40, 480, 5);
  ctx.fillRect(16, 240, 480, 5);

  // Center DIP ravine
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 121, 512, 14);

  // Grid of dark tie-point holes
  ctx.fillStyle = '#0f172a';
  for (let col = 0; col < 30; col++) {
    const x = 24 + col * 16;
    // Top & bottom power rails
    for (const ry of [24, 34, 224, 234]) {
      ctx.fillRect(x - 2, ry - 2, 4, 4);
    }
    // Main terminal strips (5 rows top, 5 rows bottom)
    for (let r = 0; r < 5; r++) {
      ctx.fillRect(x - 2, 56 + r * 12, 4, 4);
      ctx.fillRect(x - 2, 146 + r * 12, 4, 4);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createOledScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#020617';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 18px ui-monospace, monospace';
  ctx.fillText('I2C SSD1306 128x64', 18, 26);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 20px ui-monospace, monospace';
  ctx.fillText('TEMP: 26.4 C', 18, 62);
  ctx.fillText('HUMI: 58.0 %', 18, 88);
  ctx.fillStyle = '#22d3ee';
  ctx.fillRect(18, 102, 165, 10);
  ctx.strokeStyle = '#38bdf8';
  ctx.strokeRect(18, 102, 220, 10);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Returns a distinct, realistic multi-part 3D hardware group when the object
 * name matches a known real-world ECE sensor, module, display, or actuator.
 */
export function buildRealEceComponentGroup(spec: {
  objectName?: string;
  drawnId: string;
  wireframe?: boolean;
  isSelected?: boolean;
}): THREE.Group | null {
  const n = (spec.objectName || '').toLowerCase();
  const { drawnId, wireframe = false, isSelected = false } = spec;

  const isBreadboard = n.includes('breadboard');
  const isUltrasonic = n.includes('hc-sr04') || n.includes('ultrasonic');
  const isDht = n.includes('dht11') || n.includes('dht22') || n.includes('am2302');
  const isPir = n.includes('pir') || n.includes('hc-sr501');
  const isMq = n.includes('mq-2') || n.includes('mq2') || n.includes('mq-135') || n.includes('mq135') || n.includes('gas');
  const isServo = n.includes('servo') || n.includes('sg90');
  const isRelay = n.includes('relay');
  const isOled = n.includes('oled') || n.includes('ssd1306');
  const isSoil = n.includes('soil') && n.includes('moisture');

  if (!isBreadboard && !isUltrasonic && !isDht && !isPir && !isMq && !isServo && !isRelay && !isOled && !isSoil) {
    return null;
  }

  const group = new THREE.Group();
  group.userData = { drawnId };
  const tag = (mesh: THREE.Mesh, pos: [number, number, number] = [0, 0, 0], rot?: [number, number, number]) => {
    mesh.position.set(pos[0], pos[1], pos[2]);
    if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
    mesh.userData = { drawnId };
    group.add(mesh);
    return mesh;
  };
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.94, roughness: 0.2, wireframe });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, metalness: 0.92, roughness: 0.2, wireframe });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65, metalness: 0.15, wireframe });
  let primaryGeo: THREE.BufferGeometry | null = null;

  if (isBreadboard) {
    primaryGeo = new THREE.BoxGeometry(1.18, 0.14, 0.62);
    const tex = createBreadboardTopTexture();
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex, roughness: 0.45, metalness: 0.05, wireframe });
    tag(new THREE.Mesh(primaryGeo, mat));
  } else if (isUltrasonic) {
    primaryGeo = new THREE.BoxGeometry(1.06, 0.44, 0.06);
    tag(new THREE.Mesh(primaryGeo, new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.35, metalness: 0.2, wireframe })));
    // Dual silver metallic ultrasonic transducer cans
    const canGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.24, 24);
    const meshGeo = new THREE.CylinderGeometry(0.145, 0.145, 0.25, 20);
    for (const sx of [-0.28, 0.28]) {
      tag(new THREE.Mesh(canGeo, chromeMat), [sx, 0.02, 0.14], [Math.PI / 2, 0, 0]);
      tag(new THREE.Mesh(meshGeo, darkMat), [sx, 0.02, 0.15], [Math.PI / 2, 0, 0]);
    }
    // Silver crystal oscillator oval between drums
    tag(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.08), chromeMat), [0, -0.1, 0.06]);
    // 4 gold VCC/Trig/Echo/GND pins
    for (let i = 0; i < 4; i++) {
      tag(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 8), goldMat), [-0.15 + i * 0.1, -0.32, 0]);
    }
  } else if (isDht) {
    const isBlue = n.includes('dht11');
    primaryGeo = new THREE.BoxGeometry(0.62, 0.78, 0.28);
    const shellMat = new THREE.MeshStandardMaterial({
      color: isBlue ? 0x0284c7 : 0xf1f5f9,
      roughness: 0.42,
      metalness: 0.08,
      wireframe,
    });
    tag(new THREE.Mesh(primaryGeo, shellMat));
    // Vent grid slats on front
    for (let r = 0; r < 4; r++) {
      tag(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.04), darkMat), [0, -0.16 + r * 0.12, 0.14]);
    }
    // Top mounting tab
    tag(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.08), shellMat), [0, 0.46, -0.1]);
    // 4 silver leads
    for (let i = 0; i < 4; i++) {
      tag(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.26, 8), chromeMat), [-0.18 + i * 0.12, -0.52, 0]);
    }
  } else if (isPir) {
    primaryGeo = new THREE.BoxGeometry(0.76, 0.06, 0.76);
    tag(new THREE.Mesh(primaryGeo, new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.4, metalness: 0.15, wireframe })));
    // Faceted translucent white Fresnel dome
    const domeGeo = new THREE.SphereGeometry(0.28, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const domeMat = new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      roughness: 0.3,
      transmission: 0.35,
      flatShading: true,
      wireframe,
    });
    tag(new THREE.Mesh(domeGeo, domeMat), [0, 0.03, 0]);
    // Twin orange potentiometers
    const potMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5, wireframe });
    tag(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.14), potMat), [-0.24, -0.06, 0.24]);
    tag(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.14), potMat), [0.24, -0.06, 0.24]);
  } else if (isMq) {
    primaryGeo = new THREE.BoxGeometry(0.84, 0.07, 0.58);
    tag(new THREE.Mesh(primaryGeo, new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.4, wireframe })));
    // Black bakelite sensor collar + steel mesh dome
    tag(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.23, 0.1, 20), darkMat), [0, 0.08, 0]);
    tag(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.26, 20), chromeMat), [0, 0.24, 0]);
    tag(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.018, 10, 24), darkMat), [0, 0.37, 0], [Math.PI / 2, 0, 0]);
    // Potentiometer trim block
    tag(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.14), new THREE.MeshStandardMaterial({ color: 0x0284c7, wireframe })), [-0.28, 0.09, 0.14]);
  } else if (isServo) {
    const servoBlue = new THREE.MeshPhysicalMaterial({
      color: 0x1d4ed8,
      roughness: 0.25,
      metalness: 0.1,
      clearcoat: 0.7,
      wireframe,
    });
    primaryGeo = new THREE.BoxGeometry(0.76, 0.62, 0.38);
    tag(new THREE.Mesh(primaryGeo, servoBlue));
    // Side mounting ears
    tag(new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.07, 0.38), servoBlue), [0, 0.18, 0]);
    // Gearbox turret & white rotary horn arm
    tag(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.16, 20), servoBlue), [0.18, 0.36, 0]);
    const hornMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, wireframe });
    tag(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 16), hornMat), [0.18, 0.46, 0]);
    tag(new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.06, 0.12), hornMat), [0.36, 0.47, 0]);
  } else if (isRelay) {
    primaryGeo = new THREE.BoxGeometry(0.96, 0.06, 0.68);
    tag(new THREE.Mesh(primaryGeo, new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, wireframe })));
    // Glossy royal blue Songle relay cube
    tag(
      new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.42, 0.44),
        new THREE.MeshPhysicalMaterial({ color: 0x2563eb, roughness: 0.2, clearcoat: 0.9, wireframe })
      ),
      [0.08, 0.24, 0]
    );
    // Green 3-pin screw terminal block
    tag(
      new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.26, 0.5),
        new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.45, wireframe })
      ),
      [0.42, 0.16, 0]
    );
    // Status LEDs (red + green)
    tag(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.05), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.5, wireframe })), [-0.28, 0.05, -0.14]);
    tag(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.05), new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.5, wireframe })), [-0.28, 0.05, 0.02]);
    // 4 gold header pins
    for (let i = 0; i < 4; i++) {
      tag(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 8), goldMat), [-0.52, 0.06, -0.16 + i * 0.11], [0, 0, Math.PI / 2]);
    }
  } else if (isOled) {
    primaryGeo = new THREE.BoxGeometry(0.92, 0.72, 0.05);
    tag(new THREE.Mesh(primaryGeo, new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.35, wireframe })));
    const oledTex = createOledScreenTexture();
    tag(new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.46, 0.06), new THREE.MeshBasicMaterial({ map: oledTex, wireframe })), [0, -0.02, 0.04]);
    for (let i = 0; i < 4; i++) {
      tag(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.2, 8), goldMat), [-0.18 + i * 0.12, 0.38, -0.04]);
    }
  } else if (isSoil) {
    primaryGeo = new THREE.BoxGeometry(0.46, 0.04, 0.32);
    tag(new THREE.Mesh(primaryGeo, darkMat), [0, 0, -0.42]);
    // Twin gold-plated forked moisture prongs
    const prongGeo = new THREE.BoxGeometry(0.14, 0.032, 0.88);
    tag(new THREE.Mesh(prongGeo, goldMat), [-0.14, 0, 0.14]);
    tag(new THREE.Mesh(prongGeo, goldMat), [0.14, 0, 0.14]);
  }

  if (isSelected && !wireframe && primaryGeo) {
    const edges = new THREE.EdgesGeometry(primaryGeo, 20);
    const lines = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.85 })
    );
    lines.userData = { isEdgeOverlay: true };
    group.add(lines);
  }

  return group;
}

