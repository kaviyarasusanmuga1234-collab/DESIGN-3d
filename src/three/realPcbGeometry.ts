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
