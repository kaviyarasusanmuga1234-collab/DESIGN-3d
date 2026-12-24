import * as THREE from 'three';

export interface ProceduralTexturePack {
  brushedBump: THREE.CanvasTexture;
  carbonBump: THREE.CanvasTexture;
  oledDisplay: THREE.CanvasTexture;
  tvDisplay: THREE.CanvasTexture;
  pcbAlbedo: THREE.CanvasTexture;
  floorReticle: THREE.CanvasTexture;
  labGrid: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export function createProceduralTexturePack(maxAnisotropy: number): ProceduralTexturePack {
  // 1. Brushed titanium / aluminum micro-grain bump texture
  const [brushedCanvas, bCtx] = makeCanvas(256, 256);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const lum = 112 + Math.floor(Math.sin(y * 1.7) * 14 + ((y * 37) % 29) - 14);
    bCtx.fillStyle = `rgb(${lum},${lum},${lum})`;
    bCtx.fillRect(0, y, 256, 1);
  }
  const brushedBump = new THREE.CanvasTexture(brushedCanvas);
  brushedBump.wrapS = THREE.RepeatWrapping;
  brushedBump.wrapT = THREE.RepeatWrapping;
  brushedBump.repeat.set(2, 2);
  brushedBump.anisotropy = maxAnisotropy;

  // 2. Carbon fiber weave bump texture
  const [carbonCanvas, cCtx] = makeCanvas(128, 128);
  cCtx.fillStyle = '#202020';
  cCtx.fillRect(0, 0, 128, 128);
  const cell = 16;
  for (let y = 0; y < 128; y += cell) {
    for (let x = 0; x < 128; x += cell) {
      const even = ((x + y) / cell) % 2 === 0;
      const grad = cCtx.createLinearGradient(x, y, x + cell, y + cell);
      if (even) {
        grad.addColorStop(0, '#444');
        grad.addColorStop(0.5, '#999');
        grad.addColorStop(1, '#333');
      } else {
        grad.addColorStop(0, '#222');
        grad.addColorStop(0.5, '#666');
        grad.addColorStop(1, '#1a1a1a');
      }
      cCtx.fillStyle = grad;
      cCtx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
    }
  }
  const carbonBump = new THREE.CanvasTexture(carbonCanvas);
  carbonBump.wrapS = THREE.RepeatWrapping;
  carbonBump.wrapT = THREE.RepeatWrapping;
  carbonBump.repeat.set(4, 4);
  carbonBump.anisotropy = maxAnisotropy;

  // 3. OLED Flagship Smartphone Display UI Texture
  const [oledCanvas, oCtx] = makeCanvas(512, 1024);
  const bgGrad = oCtx.createLinearGradient(0, 0, 512, 1024);
  bgGrad.addColorStop(0, '#041226');
  bgGrad.addColorStop(0.45, '#0b2a4a');
  bgGrad.addColorStop(0.8, '#0c1c36');
  bgGrad.addColorStop(1, '#020814');
  oCtx.fillStyle = bgGrad;
  oCtx.fillRect(0, 0, 512, 1024);

  // Subtle holographic wave wallpaper
  oCtx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  oCtx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    oCtx.beginPath();
    oCtx.ellipse(256, 560, 140 + i * 28, 220 + i * 32, 0.25 * i, 0, Math.PI * 2);
    oCtx.stroke();
  }

  // Dynamic Island pill cutout at top
  oCtx.fillStyle = '#02040a';
  oCtx.beginPath();
  oCtx.roundRect(178, 34, 156, 40, 20);
  oCtx.fill();
  oCtx.fillStyle = '#1d4ed8';
  oCtx.beginPath();
  oCtx.arc(302, 54, 7, 0, Math.PI * 2);
  oCtx.fill();

  // Crisp lockscreen time & diagnostic rings
  oCtx.fillStyle = '#e0f2fe';
  oCtx.font = '600 94px sans-serif';
  oCtx.textAlign = 'center';
  oCtx.fillText('09:41', 256, 210);

  oCtx.fillStyle = '#7dd3fc';
  oCtx.font = '500 24px sans-serif';
  oCtx.fillText('STARK OS · PRO DIAGNOSTICS', 256, 260);

  // Widget tiles
  const drawWidget = (x: number, y: number, w: number, h: number, title: string, value: string, accent: string) => {
    oCtx.fillStyle = 'rgba(8, 20, 42, 0.78)';
    oCtx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    oCtx.lineWidth = 2;
    oCtx.beginPath();
    oCtx.roundRect(x, y, w, h, 24);
    oCtx.fill();
    oCtx.stroke();
    oCtx.fillStyle = '#94a3b8';
    oCtx.font = '500 18px sans-serif';
    oCtx.textAlign = 'left';
    oCtx.fillText(title, x + 22, y + 38);
    oCtx.fillStyle = accent;
    oCtx.font = '700 34px monospace';
    oCtx.fillText(value, x + 22, y + 86);
  };

  drawWidget(42, 330, 200, 118, 'BATTERY CELL', '98%', '#38bdf8');
  drawWidget(270, 330, 200, 118, 'NEURAL SOC', '3.8 GHz', '#f59e0b');
  drawWidget(42, 472, 428, 128, 'OPTICAL LIDAR ARRAY', '48MP · 5X READY', '#7dd3fc');

  // Bottom dock icons
  oCtx.fillStyle = 'rgba(15, 23, 42, 0.75)';
  oCtx.beginPath();
  oCtx.roundRect(42, 860, 428, 108, 34);
  oCtx.fill();
  const iconColors = ['#38bdf8', '#f59e0b', '#10b981', '#6366f1'];
  for (let i = 0; i < 4; i++) {
    oCtx.fillStyle = iconColors[i];
    oCtx.beginPath();
    oCtx.roundRect(72 + i * 98, 882, 66, 64, 16);
    oCtx.fill();
  }
  // Home bar
  oCtx.fillStyle = 'rgba(226, 232, 240, 0.85)';
  oCtx.beginPath();
  oCtx.roundRect(172, 992, 168, 8, 4);
  oCtx.fill();

  const oledDisplay = new THREE.CanvasTexture(oledCanvas);
  oledDisplay.colorSpace = THREE.SRGBColorSpace;
  oledDisplay.anisotropy = maxAnisotropy;

  // 4. High-Density Logic Board PCB Texture
  const [pcbCanvas, pCtx] = makeCanvas(512, 512);
  pCtx.fillStyle = '#0d3b2e';
  pCtx.fillRect(0, 0, 512, 512);

  // Gold copper circuit traces
  pCtx.strokeStyle = '#ca8a04';
  pCtx.lineWidth = 3;
  for (let i = 0; i < 26; i++) {
    const sx = 20 + ((i * 41) % 470);
    const sy = 20 + ((i * 67) % 470);
    pCtx.beginPath();
    pCtx.moveTo(sx, sy);
    pCtx.lineTo(sx + 60, sy);
    pCtx.lineTo(sx + 85, sy + 25);
    pCtx.lineTo(sx + 85, sy + 95);
    pCtx.stroke();
    pCtx.fillStyle = '#eab308';
    pCtx.beginPath();
    pCtx.arc(sx, sy, 4, 0, Math.PI * 2);
    pCtx.fill();
  }
  // Main SoC silicon package
  pCtx.fillStyle = '#111827';
  pCtx.strokeStyle = '#d4a24c';
  pCtx.lineWidth = 5;
  pCtx.fillRect(146, 130, 220, 220);
  pCtx.strokeRect(146, 130, 220, 220);
  pCtx.fillStyle = '#94a3b8';
  pCtx.font = '700 32px monospace';
  pCtx.textAlign = 'center';
  pCtx.fillText('A-PRO', 256, 232);
  pCtx.font = '500 18px monospace';
  pCtx.fillStyle = '#38bdf8';
  pCtx.fillText('3NM NEURAL', 256, 268);

  const pcbAlbedo = new THREE.CanvasTexture(pcbCanvas);
  pcbAlbedo.colorSpace = THREE.SRGBColorSpace;
  pcbAlbedo.anisotropy = maxAnisotropy;

  // 5. Holographic Workbench Calibrated Floor Reticle Texture
  const [retCanvas, rCtx] = makeCanvas(1024, 1024);
  rCtx.clearRect(0, 0, 1024, 1024);
  const cx = 512;
  const cy = 512;

  const radGrad = rCtx.createRadialGradient(cx, cy, 40, cx, cy, 490);
  radGrad.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
  radGrad.addColorStop(0.55, 'rgba(14, 165, 233, 0.06)');
  radGrad.addColorStop(1, 'rgba(5, 10, 20, 0)');
  rCtx.fillStyle = radGrad;
  rCtx.fillRect(0, 0, 1024, 1024);

  // Concentric calibrated circles
  const ringRadii = [110, 210, 320, 420, 475];
  ringRadii.forEach((r, idx) => {
    rCtx.strokeStyle = idx === 2 ? 'rgba(245, 158, 11, 0.42)' : 'rgba(56, 189, 248, 0.34)';
    rCtx.lineWidth = idx === 4 ? 3 : 1.5;
    rCtx.setLineDash(idx % 2 === 1 ? [14, 10] : []);
    rCtx.beginPath();
    rCtx.arc(cx, cy, r, 0, Math.PI * 2);
    rCtx.stroke();
  });
  rCtx.setLineDash([]);

  // Degree tick marks around outer ring
  for (let deg = 0; deg < 360; deg += 5) {
    const rad = (deg * Math.PI) / 180;
    const inner = deg % 30 === 0 ? 430 : deg % 15 === 0 ? 446 : 458;
    const outer = 472;
    rCtx.strokeStyle = deg % 30 === 0 ? 'rgba(56, 189, 248, 0.72)' : 'rgba(56, 189, 248, 0.28)';
    rCtx.lineWidth = deg % 30 === 0 ? 2.5 : 1;
    rCtx.beginPath();
    rCtx.moveTo(cx + Math.cos(rad) * inner, cy + Math.sin(rad) * inner);
    rCtx.lineTo(cx + Math.cos(rad) * outer, cy + Math.sin(rad) * outer);
    rCtx.stroke();
  }

  // Crosshair axes
  rCtx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
  rCtx.lineWidth = 1.5;
  rCtx.beginPath();
  rCtx.moveTo(cx - 475, cy);
  rCtx.lineTo(cx + 475, cy);
  rCtx.moveTo(cx, cy - 475);
  rCtx.lineTo(cx, cy + 475);
  rCtx.stroke();

  const floorReticle = new THREE.CanvasTexture(retCanvas);
  floorReticle.colorSpace = THREE.SRGBColorSpace;
  floorReticle.anisotropy = maxAnisotropy;

  // 6. Soft Radial Contact Shadow Texture
  const [shadowCanvas, sCtx] = makeCanvas(256, 256);
  const sGrad = sCtx.createRadialGradient(128, 128, 14, 128, 128, 124);
  sGrad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
  sGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.25)');
  sGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 256, 256);
  const contactShadow = new THREE.CanvasTexture(shadowCanvas);

  // 7. 4K Smart QLED TV Display Canvas Texture
  const [tvCanvas, tvCtx] = makeCanvas(1024, 576);
  const tvGrad = tvCtx.createLinearGradient(0, 0, 1024, 576);
  tvGrad.addColorStop(0, '#020617');
  tvGrad.addColorStop(0.35, '#0c274d');
  tvGrad.addColorStop(0.7, '#1e1b4b');
  tvGrad.addColorStop(1, '#090d1f');
  tvCtx.fillStyle = tvGrad;
  tvCtx.fillRect(0, 0, 1024, 576);

  // Vivid HDR calibration ribbons
  const ribbonColors = ['#38bdf8', '#818cf8', '#f59e0b', '#10b981'];
  ribbonColors.forEach((col, i) => {
    tvCtx.strokeStyle = col;
    tvCtx.lineWidth = 6;
    tvCtx.globalAlpha = 0.55;
    tvCtx.beginPath();
    for (let x = 0; x <= 1024; x += 32) {
      const y = 260 + Math.sin(x * 0.008 + i * 0.9) * (65 + i * 18);
      if (x === 0) tvCtx.moveTo(x, y);
      else tvCtx.lineTo(x, y);
    }
    tvCtx.stroke();
  });
  tvCtx.globalAlpha = 1;
  tvCtx.fillStyle = '#f8fafc';
  tvCtx.font = '700 44px sans-serif';
  tvCtx.textAlign = 'center';
  tvCtx.fillText('NEO QLED 4K · QUANTUM HDR', 512, 240);
  tvCtx.fillStyle = '#7dd3fc';
  tvCtx.font = '500 22px monospace';
  tvCtx.fillText('3840 × 2160 · 144Hz · LOCAL DIMMING MATRIX', 512, 286);

  // Smart TV bottom launcher tiles
  for (let i = 0; i < 6; i++) {
    tvCtx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    tvCtx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    tvCtx.lineWidth = 2;
    tvCtx.beginPath();
    tvCtx.roundRect(142 + i * 126, 446, 108, 72, 12);
    tvCtx.fill();
    tvCtx.stroke();
  }
  const tvDisplay = new THREE.CanvasTexture(tvCanvas);
  tvDisplay.colorSpace = THREE.SRGBColorSpace;
  tvDisplay.anisotropy = maxAnisotropy;

  // 8. Expanded Wide-Area Engineering Lab Metric Grid Texture
  const [gridCanvas, gCtx] = makeCanvas(512, 512);
  gCtx.clearRect(0, 0, 512, 512);
  // Fine subdivision grid lines
  gCtx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
  gCtx.lineWidth = 1;
  for (let i = 0; i <= 8; i++) {
    const p = (i / 8) * 512;
    gCtx.beginPath();
    gCtx.moveTo(p, 0);
    gCtx.lineTo(p, 512);
    gCtx.moveTo(0, p);
    gCtx.lineTo(512, p);
    gCtx.stroke();
  }
  // Major 1-meter border & crosshair intersection nodes
  gCtx.strokeStyle = 'rgba(56, 189, 248, 0.34)';
  gCtx.lineWidth = 2;
  gCtx.strokeRect(1, 1, 510, 510);
  gCtx.fillStyle = 'rgba(245, 158, 11, 0.65)';
  gCtx.fillRect(0, 0, 6, 6);
  const labGrid = new THREE.CanvasTexture(gridCanvas);
  labGrid.wrapS = THREE.RepeatWrapping;
  labGrid.wrapT = THREE.RepeatWrapping;
  labGrid.repeat.set(22, 22);
  labGrid.colorSpace = THREE.SRGBColorSpace;
  labGrid.anisotropy = maxAnisotropy;

  return {
    brushedBump,
    carbonBump,
    oledDisplay,
    tvDisplay,
    pcbAlbedo,
    floorReticle,
    labGrid,
    contactShadow,
    dispose: () => {
      brushedBump.dispose();
      carbonBump.dispose();
      oledDisplay.dispose();
      tvDisplay.dispose();
      pcbAlbedo.dispose();
      floorReticle.dispose();
      labGrid.dispose();
      contactShadow.dispose();
    },
  };
}
