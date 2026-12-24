import * as THREE from 'three';
import {
  getPbrSurfaceTextureById,
  type PbrSurfaceTextureSpec,
} from '../utils/pbrSurfaceTextureCatalog';

interface CachedPbrTextures {
  albedoMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

const pbrTextureCache = new Map<string, CachedPbrTextures>();

function create2dCanvas(size = 128): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function drawProceduralPattern(
  spec: PbrSurfaceTextureSpec,
  albedoCtx: CanvasRenderingContext2D,
  bumpCtx: CanvasRenderingContext2D,
  size: number
): void {
  albedoCtx.fillStyle = spec.color;
  albedoCtx.fillRect(0, 0, size, size);

  bumpCtx.fillStyle = '#808080';
  bumpCtx.fillRect(0, 0, size, size);

  switch (spec.patternKind) {
    case 'brushed': {
      for (let y = 0; y < size; y++) {
        const wave = Math.sin(y * 1.9) * 18 + ((y * 43) % 31) - 15;
        const lum = Math.max(25, Math.min(235, 128 + Math.round(wave)));
        bumpCtx.fillStyle = `rgb(${lum},${lum},${lum})`;
        bumpCtx.fillRect(0, y, size, 1);

        if (y % 2 === 0) {
          albedoCtx.fillStyle = y % 4 === 0 ? spec.secondaryColor : spec.color;
          albedoCtx.globalAlpha = 0.24;
          albedoCtx.fillRect(0, y, size, 1);
        }
      }
      albedoCtx.globalAlpha = 1;
      break;
    }

    case 'carbon_twill': {
      const cell = 16;
      for (let y = 0; y < size; y += cell) {
        for (let x = 0; x < size; x += cell) {
          const even = ((x + y) / cell) % 2 === 0;
          albedoCtx.fillStyle = even ? spec.color : spec.secondaryColor;
          albedoCtx.fillRect(x, y, cell, cell);
          albedoCtx.strokeStyle = 'rgba(255,255,255,0.12)';
          albedoCtx.strokeRect(x + 0.5, y + 0.5, cell - 1, cell - 1);

          const bGrad = bumpCtx.createLinearGradient(x, y, x + cell, y + cell);
          if (even) {
            bGrad.addColorStop(0, '#454545');
            bGrad.addColorStop(0.5, '#d4d4d4');
            bGrad.addColorStop(1, '#3a3a3a');
          } else {
            bGrad.addColorStop(0, '#262626');
            bGrad.addColorStop(0.5, '#8c8c8c');
            bGrad.addColorStop(1, '#1c1c1c');
          }
          bumpCtx.fillStyle = bGrad;
          bumpCtx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
        }
      }
      break;
    }

    case 'forged_carbon': {
      for (let i = 0; i < 42; i++) {
        const cx = (i * 37) % size;
        const cy = (i * 61) % size;
        const w = 14 + (i % 18);
        const h = 8 + ((i * 7) % 14);
        const angle = ((i * 29) % 360) * (Math.PI / 180);

        albedoCtx.save();
        albedoCtx.translate(cx, cy);
        albedoCtx.rotate(angle);
        albedoCtx.fillStyle = i % 2 === 0 ? spec.secondaryColor : spec.color;
        albedoCtx.globalAlpha = 0.65;
        albedoCtx.fillRect(-w / 2, -h / 2, w, h);
        albedoCtx.restore();

        bumpCtx.save();
        bumpCtx.translate(cx, cy);
        bumpCtx.rotate(angle);
        const lum = 75 + ((i * 23) % 110);
        bumpCtx.fillStyle = `rgb(${lum},${lum},${lum})`;
        bumpCtx.fillRect(-w / 2, -h / 2, w, h);
        bumpCtx.restore();
      }
      albedoCtx.globalAlpha = 1;
      break;
    }

    case 'rust_patina': {
      for (let i = 0; i < 65; i++) {
        const cx = (i * 29 + 11) % size;
        const cy = (i * 53 + 7) % size;
        const r = 6 + (i % 18);
        const aGrad = albedoCtx.createRadialGradient(cx, cy, 1, cx, cy, r);
        aGrad.addColorStop(0, i % 3 === 0 ? spec.secondaryColor : spec.color);
        aGrad.addColorStop(1, 'rgba(0,0,0,0)');
        albedoCtx.fillStyle = aGrad;
        albedoCtx.beginPath();
        albedoCtx.arc(cx, cy, r, 0, Math.PI * 2);
        albedoCtx.fill();

        const bLum = i % 2 === 0 ? 45 + (i % 40) : 170 + (i % 65);
        const bGrad = bumpCtx.createRadialGradient(cx, cy, 1, cx, cy, r);
        bGrad.addColorStop(0, `rgb(${bLum},${bLum},${bLum})`);
        bGrad.addColorStop(1, 'rgba(128,128,128,0)');
        bumpCtx.fillStyle = bGrad;
        bumpCtx.beginPath();
        bumpCtx.arc(cx, cy, r, 0, Math.PI * 2);
        bumpCtx.fill();
      }
      break;
    }

    case 'knurled':
    case 'diamond_plate': {
      const step = 16;
      albedoCtx.strokeStyle = spec.secondaryColor;
      albedoCtx.lineWidth = 2;
      bumpCtx.strokeStyle = '#e5e5e5';
      bumpCtx.lineWidth = 2.5;
      for (let i = -size; i < size * 2; i += step) {
        albedoCtx.beginPath();
        albedoCtx.moveTo(i, 0);
        albedoCtx.lineTo(i + size, size);
        albedoCtx.moveTo(i + size, 0);
        albedoCtx.lineTo(i, size);
        albedoCtx.stroke();

        bumpCtx.beginPath();
        bumpCtx.moveTo(i, 0);
        bumpCtx.lineTo(i + size, size);
        bumpCtx.moveTo(i + size, 0);
        bumpCtx.lineTo(i, size);
        bumpCtx.stroke();
      }
      break;
    }

    case 'hex_honeycomb': {
      const r = 14;
      albedoCtx.strokeStyle = spec.secondaryColor;
      albedoCtx.lineWidth = 2;
      bumpCtx.strokeStyle = '#dcdcdc';
      bumpCtx.lineWidth = 2.5;
      for (let y = 0; y < size + r; y += r * 1.5) {
        for (let x = 0; x < size + r; x += r * 1.732) {
          const ox = x + (Math.round(y / (r * 1.5)) % 2 === 0 ? 0 : r * 0.866);
          const drawHex = (ctx: CanvasRenderingContext2D) => {
            ctx.beginPath();
            for (let k = 0; k < 6; k++) {
              const ang = (k * Math.PI) / 3;
              const px = ox + Math.cos(ang) * (r * 0.82);
              const py = y + Math.sin(ang) * (r * 0.82);
              if (k === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.stroke();
          };
          drawHex(albedoCtx);
          drawHex(bumpCtx);
        }
      }
      break;
    }

    case 'circuit_traces': {
      albedoCtx.strokeStyle = spec.secondaryColor;
      albedoCtx.lineWidth = 2;
      bumpCtx.strokeStyle = '#d4d4d4';
      bumpCtx.lineWidth = 2;
      for (let i = 0; i < 14; i++) {
        const sx = 8 + ((i * 23) % (size - 24));
        const sy = 8 + ((i * 37) % (size - 24));
        const drawTrace = (ctx: CanvasRenderingContext2D) => {
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + 22, sy);
          ctx.lineTo(sx + 32, sy + 10);
          ctx.lineTo(sx + 32, sy + 28);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(sx, sy, 3, 0, Math.PI * 2);
          ctx.fill();
        };
        albedoCtx.fillStyle = spec.secondaryColor;
        bumpCtx.fillStyle = '#f0f0f0';
        drawTrace(albedoCtx);
        drawTrace(bumpCtx);
      }
      break;
    }

    case 'wood_grain':
    case 'stone_vein': {
      for (let y = 0; y < size; y += 2) {
        albedoCtx.strokeStyle = y % 6 === 0 ? spec.secondaryColor : spec.color;
        albedoCtx.globalAlpha = 0.45;
        albedoCtx.lineWidth = 2;
        albedoCtx.beginPath();
        for (let x = 0; x <= size; x += 8) {
          const wy = y + Math.sin(x * 0.08 + y * 0.05) * 6;
          if (x === 0) albedoCtx.moveTo(x, wy);
          else albedoCtx.lineTo(x, wy);
        }
        albedoCtx.stroke();

        bumpCtx.strokeStyle = y % 6 === 0 ? '#a8a8a8' : '#666666';
        bumpCtx.lineWidth = 2;
        bumpCtx.beginPath();
        for (let x = 0; x <= size; x += 8) {
          const wy = y + Math.sin(x * 0.08 + y * 0.05) * 6;
          if (x === 0) bumpCtx.moveTo(x, wy);
          else bumpCtx.lineTo(x, wy);
        }
        bumpCtx.stroke();
      }
      albedoCtx.globalAlpha = 1;
      break;
    }

    case 'micro_noise':
    case 'iridescent_sheen':
    default: {
      const grad = albedoCtx.createLinearGradient(0, 0, size, size);
      grad.addColorStop(0, spec.color);
      grad.addColorStop(0.5, spec.secondaryColor);
      grad.addColorStop(1, spec.color);
      albedoCtx.fillStyle = grad;
      albedoCtx.fillRect(0, 0, size, size);

      for (let i = 0; i < 160; i++) {
        const nx = (i * 31) % size;
        const ny = (i * 47) % size;
        const lum = 100 + ((i * 19) % 56);
        bumpCtx.fillStyle = `rgb(${lum},${lum},${lum})`;
        bumpCtx.fillRect(nx, ny, 3, 3);
      }
      break;
    }
  }
}

export function getOrCreatePbrSurfaceMaps(
  textureId: string
): CachedPbrTextures | null {
  if (typeof document === 'undefined') return null;
  const spec = getPbrSurfaceTextureById(textureId);
  if (!spec) return null;

  const existing = pbrTextureCache.get(spec.id);
  if (existing) return existing;

  const size = 128;
  const [albedoCanvas, albedoCtx] = create2dCanvas(size);
  const [bumpCanvas, bumpCtx] = create2dCanvas(size);

  drawProceduralPattern(spec, albedoCtx, bumpCtx, size);

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.RepeatWrapping;
  albedoMap.repeat.set(spec.repeatScale, spec.repeatScale);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(spec.repeatScale, spec.repeatScale);

  const entry = { albedoMap, bumpMap };
  pbrTextureCache.set(spec.id, entry);
  return entry;
}

export function applyPbrSurfaceSpecToMaterialParams(
  matParams: THREE.MeshPhysicalMaterialParameters,
  textureId: string,
  isSoftwareGl = false
): boolean {
  const spec = getPbrSurfaceTextureById(textureId);
  if (!spec) return false;

  const maps = getOrCreatePbrSurfaceMaps(spec.id);
  if (maps) {
    matParams.map = maps.albedoMap;
    matParams.bumpMap = maps.bumpMap;
    matParams.bumpScale = spec.bumpScale;
  }

  matParams.color = new THREE.Color('#ffffff');
  matParams.metalness = spec.metalness;
  matParams.roughness = spec.roughness;
  matParams.clearcoat = spec.clearcoat;
  matParams.clearcoatRoughness = spec.clearcoatRoughness;
  matParams.anisotropy = spec.anisotropy;
  matParams.anisotropyRotation = spec.anisotropyRotation;
  matParams.ior = spec.ior;
  matParams.iridescence = spec.iridescence;
  matParams.sheen = spec.sheen;
  matParams.sheenColor = new THREE.Color(spec.sheenColor);

  if (spec.emissiveIntensity > 0) {
    matParams.emissive = new THREE.Color(spec.emissive);
    matParams.emissiveIntensity = spec.emissiveIntensity;
  }

  if (spec.opacity < 0.95 || spec.transmission > 0.1) {
    matParams.transparent = true;
    matParams.opacity = isSoftwareGl ? Math.max(0.38, spec.opacity) : spec.opacity;
    matParams.transmission = isSoftwareGl ? 0 : spec.transmission;
    matParams.depthWrite = false;
  }

  return true;
}
