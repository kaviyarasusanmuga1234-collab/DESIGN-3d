import * as THREE from 'three';
import type {
  CornerDeformTuple,
  DrawnObject3D,
  DrawnPrimitiveChild,
  HandDrawFinishType,
  HandDrawHoloShaderId,
  HandDrawMaterialPresetId,
  HandDrawPlaneAxis,
  HandDrawPrimitiveType,
  MeasurementUnit,
  PcbBoardVariant,
  ScreenPoint2D,
  SelectedObjectScreenBounds,
  SmartActionState,
  Vec3Tuple,
} from '../types/hololab';
import {
  clampCoordGridShadowIntensity,
  computeCoordGridShadowOcclusion,
  computeHudFadeEase,
  computeObjectMeasurements,
  computeObjectSpatialMarkerData,
  stepCoordGridFade,
} from '../utils/handDrawLogic';
import {
  deformVertexByCorners,
  hasActiveCornerDeforms,
} from '../utils/cornerDeformLogic';
import { disposeObject3D } from './geometryBuilder';
import { applyPbrSurfaceSpecToMaterialParams } from './pbrTextureGenerator';
import { attachExtendedProceduralShape } from './proceduralShapeFactory';
import {
  buildExternalModelGroup,
  buildImageTo3DMeshGroup,
} from './imageTo3dMeshBuilder';
import { bendPointByDegrees } from '../utils/electronicsLabLogic';
import { buildRealEceComponentGroup, buildRealPcbBoardGroup } from './realPcbGeometry';
import { attachProTopologyOverlay } from './proMeshBuilder';
import {
  buildDetailedCarTireGroup,
  buildIronManMarkVIRig,
  updateSkeletalRigsInGroup,
} from './ironManRigBuilder';
import {
  buildPrecisionHouseGroup,
  buildPrecisionLorryGroup,
  buildPrecisionSportsCarGroup,
  updatePrecisionAssembliesInGroup,
} from './precisionVehiclesAndHouse';

const _plane = new THREE.Plane();
const _planeNormal = new THREE.Vector3();
const _planePoint = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _hit = new THREE.Vector3();

interface HandDrawTexturePack {
  carbonAlbedo: THREE.CanvasTexture;
  carbonBump: THREE.CanvasTexture;
  titaniumAlbedo: THREE.CanvasTexture;
  titaniumBump: THREE.CanvasTexture;
  neonAlbedo: THREE.CanvasTexture;
  neonEmissive: THREE.CanvasTexture;
  holoGridAlbedo: THREE.CanvasTexture;
  holoGridEmissive: THREE.CanvasTexture;
  goldAlbedo: THREE.CanvasTexture;
  crystalAlbedo: THREE.CanvasTexture;
  dispose: () => void;
}

function makeRepeatingTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createCarbonFiberTextures(maxAnisotropy: number): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 256;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  ctx.fillStyle = '#0c121e';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#383838';
  bctx.fillRect(0, 0, size, size);

  const cell = 16;
  const cols = size / cell;
  for (let row = 0; row < cols; row++) {
    for (let col = 0; col < cols; col++) {
      // Classic 2x2 diagonal twill pattern
      const phase = (col + row) % 4;
      const isWarp = phase < 2;
      const x = col * cell;
      const y = row * cell;

      if (isWarp) {
        const g = ctx.createLinearGradient(x, y, x + cell, y);
        g.addColorStop(0, '#141c2c');
        g.addColorStop(0.45, '#475569');
        g.addColorStop(0.55, '#64748b');
        g.addColorStop(1, '#111827');
        ctx.fillStyle = g;
        ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);

        const bg = bctx.createLinearGradient(x, y, x + cell, y);
        bg.addColorStop(0, '#444444');
        bg.addColorStop(0.5, '#e8e8e8');
        bg.addColorStop(1, '#444444');
        bctx.fillStyle = bg;
        bctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
      } else {
        const g = ctx.createLinearGradient(x, y, x, y + cell);
        g.addColorStop(0, '#0f172a');
        g.addColorStop(0.45, '#334155');
        g.addColorStop(0.55, '#4b5563');
        g.addColorStop(1, '#0b1120');
        ctx.fillStyle = g;
        ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);

        const bg = bctx.createLinearGradient(x, y, x, y + cell);
        bg.addColorStop(0, '#363636');
        bg.addColorStop(0.5, '#b8b8b8');
        bg.addColorStop(1, '#363636');
        bctx.fillStyle = bg;
        bctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
      }
    }
  }

  // Subtle cyan holographic sheen thread across the weave
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.lineWidth = 1;
  for (let i = -size; i < size * 2; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
  }

  return {
    albedo: makeRepeatingTexture(albedoCanvas, true, 2.5, 2.5, maxAnisotropy),
    bump: makeRepeatingTexture(bumpCanvas, false, 2.5, 2.5, maxAnisotropy),
  };
}

function createBrushedMetalTextures(
  baseStops: [string, string, string, string],
  maxAnisotropy: number,
  includeBump: boolean
): { albedo: THREE.CanvasTexture; bump?: THREE.CanvasTexture } {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, baseStops[0]);
  grad.addColorStop(0.35, baseStops[1]);
  grad.addColorStop(0.68, baseStops[2]);
  grad.addColorStop(1, baseStops[3]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  let bctx: CanvasRenderingContext2D | null = null;
  let bumpCanvas: HTMLCanvasElement | null = null;
  if (includeBump) {
    bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    bctx = bumpCanvas.getContext('2d')!;
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, size, size);
  }

  // Deterministic brushed grain streaks
  for (let i = 0; i < 420; i++) {
    const y = (i * 19.37) % size;
    const x = (i * 53.11) % size;
    const len = 36 + ((i * 29) % 140);
    const bright = i % 2 === 0;
    const alpha = 0.08 + ((i * 13) % 10) * 0.015;
    ctx.fillStyle = bright
      ? `rgba(255, 255, 255, ${alpha.toFixed(3)})`
      : `rgba(15, 23, 42, ${(alpha * 0.85).toFixed(3)})`;
    ctx.fillRect(x, y, len, 1.2);
    if (x + len > size) {
      ctx.fillRect(0, y, x + len - size, 1.2);
    }

    if (bctx) {
      const shade = bright ? 165 + ((i * 7) % 60) : 70 + ((i * 11) % 45);
      bctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      bctx.fillRect(x, y, len, 1.2);
      if (x + len > size) {
        bctx.fillRect(0, y, x + len - size, 1.2);
      }
    }
  }

  // Subtle machined seam lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 64.5);
  ctx.lineTo(size, 64.5);
  ctx.moveTo(0, 192.5);
  ctx.lineTo(size, 192.5);
  ctx.stroke();

  return {
    albedo: makeRepeatingTexture(canvas, true, 2, 2, maxAnisotropy),
    bump: bumpCanvas
      ? makeRepeatingTexture(bumpCanvas, false, 2, 2, maxAnisotropy)
      : undefined,
  };
}

function createGlowingNeonTextures(maxAnisotropy: number): {
  albedo: THREE.CanvasTexture;
  emissive: THREE.CanvasTexture;
} {
  const size = 256;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d')!;

  const emCanvas = document.createElement('canvas');
  emCanvas.width = size;
  emCanvas.height = size;
  const ectx = emCanvas.getContext('2d')!;

  // Deep cyber base with vibrant neon energy veins
  const bg = ctx.createLinearGradient(0, 0, size, size);
  bg.addColorStop(0, '#082f49');
  bg.addColorStop(0.5, '#1e1b4b');
  bg.addColorStop(1, '#083344');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  ectx.fillStyle = '#061426';
  ectx.fillRect(0, 0, size, size);

  // Horizontal holographic energy pulse bands
  const bands = [32, 96, 160, 224];
  for (let i = 0; i < bands.length; i++) {
    const y = bands[i];
    const isCyan = i % 2 === 0;
    const coreColor = isCyan ? '#67e8f9' : '#d8b4fe';
    const glowColor = isCyan ? 'rgba(34, 211, 238, 0.55)' : 'rgba(168, 85, 247, 0.55)';

    const bandGrad = ctx.createLinearGradient(0, y - 16, 0, y + 16);
    bandGrad.addColorStop(0, 'rgba(0,0,0,0)');
    bandGrad.addColorStop(0.4, glowColor);
    bandGrad.addColorStop(0.5, coreColor);
    bandGrad.addColorStop(0.6, glowColor);
    bandGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bandGrad;
    ctx.fillRect(0, y - 16, size, 32);

    const emGrad = ectx.createLinearGradient(0, y - 18, 0, y + 18);
    emGrad.addColorStop(0, 'rgba(0,0,0,0)');
    emGrad.addColorStop(0.35, glowColor);
    emGrad.addColorStop(0.5, '#ffffff');
    emGrad.addColorStop(0.65, glowColor);
    emGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ectx.fillStyle = emGrad;
    ectx.fillRect(0, y - 18, size, 36);
  }

  // Fine holographic scanlines + diagonal circuit conduits
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.42)';
  ctx.lineWidth = 2;
  ectx.strokeStyle = '#38bdf8';
  ectx.lineWidth = 2;
  for (let x = 16; x < size; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 24, 128);
    ctx.lineTo(x, size);
    ctx.stroke();

    ectx.beginPath();
    ectx.moveTo(x, 0);
    ectx.lineTo(x + 24, 128);
    ectx.lineTo(x, size);
    ectx.stroke();
  }

  return {
    albedo: makeRepeatingTexture(albedoCanvas, true, 2, 2, maxAnisotropy),
    emissive: makeRepeatingTexture(emCanvas, true, 2, 2, maxAnisotropy),
  };
}

function createHoloGridTextures(maxAnisotropy: number): {
  albedo: THREE.CanvasTexture;
  emissive: THREE.CanvasTexture;
} {
  const size = 256;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d')!;

  const emCanvas = document.createElement('canvas');
  emCanvas.width = size;
  emCanvas.height = size;
  const ectx = emCanvas.getContext('2d')!;

  ctx.fillStyle = '#061c33';
  ctx.fillRect(0, 0, size, size);
  ectx.fillStyle = '#041222';
  ectx.fillRect(0, 0, size, size);

  // Crisp Stark hex/circuit lattice
  const r = 24;
  const dx = r * 1.5;
  const dy = r * Math.sqrt(3);

  const drawHex = (
    target: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number
  ) => {
    target.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i;
      const px = cx + radius * Math.cos(a);
      const py = cy + radius * Math.sin(a);
      if (i === 0) target.moveTo(px, py);
      else target.lineTo(px, py);
    }
    target.closePath();
    target.stroke();
  };

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ectx.strokeStyle = '#7dd3fc';
  ectx.lineWidth = 2.2;

  for (let col = -1; col < 10; col++) {
    for (let row = -1; row < 10; row++) {
      const cx = col * dx;
      const cy = row * dy + (col % 2 === 0 ? 0 : dy * 0.5);
      drawHex(ctx, cx, cy, r - 2);
      drawHex(ectx, cx, cy, r - 2);

      // Glowing circuit node dots at alternating vertices
      if ((col + row) % 2 === 0) {
        ctx.fillStyle = '#bae6fd';
        ctx.beginPath();
        ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
        ctx.fill();

        ectx.fillStyle = '#ffffff';
        ectx.beginPath();
        ectx.arc(cx, cy, 3.2, 0, Math.PI * 2);
        ectx.fill();
      }
    }
  }

  // Subtle horizontal scanlines
  ctx.fillStyle = 'rgba(125, 211, 252, 0.08)';
  for (let y = 0; y < size; y += 8) {
    ctx.fillRect(0, y, size, 2);
  }

  return {
    albedo: makeRepeatingTexture(albedoCanvas, true, 2, 2, maxAnisotropy),
    emissive: makeRepeatingTexture(emCanvas, true, 2, 2, maxAnisotropy),
  };
}

function createHoloCrystalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const base = ctx.createLinearGradient(0, 0, size, size);
  base.addColorStop(0, '#cffafe');
  base.addColorStop(0.35, '#38bdf8');
  base.addColorStop(0.68, '#818cf8');
  base.addColorStop(1, '#67e8f9');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // Geometric prismatic facets
  const step = 64;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      ctx.fillStyle =
        (x / step + y / step) % 2 === 0
          ? 'rgba(255, 255, 255, 0.24)'
          : 'rgba(14, 165, 233, 0.2)';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + step, y);
      ctx.lineTo(x + step * 0.5, y + step * 0.5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(165, 180, 252, 0.22)';
      ctx.beginPath();
      ctx.moveTo(x, y + step);
      ctx.lineTo(x + step, y + step);
      ctx.lineTo(x + step * 0.5, y + step * 0.5);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + step, y + step);
      ctx.moveTo(x + step, y);
      ctx.lineTo(x, y + step);
      ctx.stroke();
    }
  }

  return makeRepeatingTexture(canvas, true, 1.5, 1.5, maxAnisotropy);
}

function createHandDrawTexturePack(maxAnisotropy: number): HandDrawTexturePack {
  const carbon = createCarbonFiberTextures(maxAnisotropy);
  const titanium = createBrushedMetalTextures(
    ['#64748b', '#cbd5e1', '#94a3b8', '#e2e8f0'],
    maxAnisotropy,
    true
  );
  const neon = createGlowingNeonTextures(maxAnisotropy);
  const holoGrid = createHoloGridTextures(maxAnisotropy);
  const gold = createBrushedMetalTextures(
    ['#92400e', '#fcd34d', '#d97706', '#fde68a'],
    maxAnisotropy,
    false
  );
  const crystalAlbedo = createHoloCrystalTexture(maxAnisotropy);

  return {
    carbonAlbedo: carbon.albedo,
    carbonBump: carbon.bump,
    titaniumAlbedo: titanium.albedo,
    titaniumBump: titanium.bump!,
    neonAlbedo: neon.albedo,
    neonEmissive: neon.emissive,
    holoGridAlbedo: holoGrid.albedo,
    holoGridEmissive: holoGrid.emissive,
    goldAlbedo: gold.albedo,
    crystalAlbedo,
    dispose: () => {
      carbon.albedo.dispose();
      carbon.bump.dispose();
      titanium.albedo.dispose();
      titanium.bump?.dispose();
      neon.albedo.dispose();
      neon.emissive.dispose();
      holoGrid.albedo.dispose();
      holoGrid.emissive.dispose();
      gold.albedo.dispose();
      crystalAlbedo.dispose();
    },
  };
}

const HOLO_STANDARD_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vLocalPos;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vLocalPos = position;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const HOLO_GLASS_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vLocalPos;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    float ripple =
      sin(position.x * 8.5 + uTime * 2.4) *
      cos(position.y * 8.5 - uTime * 2.1) *
      0.018 +
      sin(position.z * 10.0 + uTime * 3.0) * 0.01;
    vec3 displaced = position + normal * ripple;
    vLocalPos = displaced;
    vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
    vWorldPos = worldPos.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const HOLO_FRAGMENT_SHADERS: Record<Exclude<HandDrawHoloShaderId, 'none'>, string> = {
  energy_field: /* glsl */ `
    uniform float uTime;
    uniform vec3 uBaseColor;
    uniform float uEmissive;
    uniform float uSelected;
    varying vec3 vWorldPos;
    varying vec3 vWorldNormal;
    varying vec3 vLocalPos;
    varying vec2 vUv;

    float hexEdge(vec2 p) {
      p *= 7.5;
      vec2 r = vec2(1.0, 1.7320508);
      vec2 h = r * 0.5;
      vec2 a = mod(p, r) - h;
      vec2 b = mod(p - h, r) - h;
      vec2 gv = dot(a, a) < dot(b, b) ? a : b;
      float d = max(abs(gv.x), dot(abs(gv), normalize(r)));
      return smoothstep(0.41, 0.49, d);
    }

    void main() {
      vec3 N = normalize(vWorldNormal);
      vec3 V = normalize(cameraPosition - vWorldPos);
      float fresnel = pow(1.0 - abs(dot(N, V)), 2.1);

      float hexA = hexEdge(vWorldPos.xy + vec2(0.0, uTime * 0.08));
      float hexB = hexEdge(vWorldPos.zy + vec2(uTime * 0.06, 0.0));
      float hexPattern = mix(hexA, hexB, abs(N.x));

      float wave = 0.5 + 0.5 * sin(vWorldPos.y * 9.0 - uTime * 4.0 + vWorldPos.x * 3.0);
      float pulseBand = smoothstep(0.72, 0.99, wave);

      vec3 coreCol = mix(uBaseColor * 0.42, vec3(0.55, 0.95, 1.0), hexPattern * 0.8 + fresnel * 0.7);
      vec3 glowCol = coreCol * (0.75 + uEmissive * 0.65) + vec3(0.4, 0.92, 1.0) * pulseBand * 0.55;
      glowCol += vec3(0.98, 0.74, 0.14) * fresnel * uSelected * 0.45;

      float alpha = clamp(0.24 + fresnel * 0.64 + hexPattern * 0.34 + pulseBand * 0.18, 0.22, 0.94);
      gl_FragColor = vec4(glowCol, alpha);
    }
  `,
  pulsing_neon: /* glsl */ `
    uniform float uTime;
    uniform vec3 uBaseColor;
    uniform float uEmissive;
    uniform float uSelected;
    varying vec3 vWorldPos;
    varying vec3 vWorldNormal;
    varying vec3 vLocalPos;
    varying vec2 vUv;

    void main() {
      vec3 N = normalize(vWorldNormal);
      vec3 V = normalize(cameraPosition - vWorldPos);
      float fresnel = pow(1.0 - abs(dot(N, V)), 2.2);

      float heartbeat = 0.65 + 0.35 * sin(uTime * 4.4);
      float stripes = smoothstep(0.68, 0.96, 0.5 + 0.5 * sin(vLocalPos.y * 20.0 - uTime * 5.2 + sin(vLocalPos.x * 8.0) * 1.4));
      float crossBand = smoothstep(0.78, 0.98, 0.5 + 0.5 * cos(vLocalPos.x * 16.0 + uTime * 3.6));

      vec3 neonA = uBaseColor;
      vec3 neonB = vec3(0.93, 0.28, 0.76);
      vec3 veinCol = mix(neonA, neonB, 0.5 + 0.5 * sin(uTime * 1.8 + vLocalPos.y * 4.0));

      vec3 darkBody = vec3(0.04, 0.06, 0.14) + neonA * 0.14;
      vec3 col = darkBody + veinCol * (stripes * 0.95 + crossBand * 0.55 + fresnel * 0.85) * heartbeat * (0.65 + uEmissive * 0.5);
      col += vec3(0.98, 0.74, 0.14) * fresnel * uSelected * 0.45;

      gl_FragColor = vec4(col, 0.96);
    }
  `,
  distorted_glass: /* glsl */ `
    uniform float uTime;
    uniform vec3 uBaseColor;
    uniform float uEmissive;
    uniform float uSelected;
    varying vec3 vWorldPos;
    varying vec3 vWorldNormal;
    varying vec3 vLocalPos;
    varying vec2 vUv;

    void main() {
      vec3 N = normalize(vWorldNormal);
      vec3 V = normalize(cameraPosition - vWorldPos);
      float ndv = abs(dot(N, V));
      float fresnel = pow(1.0 - ndv, 2.4);

      float distort = sin(vWorldPos.x * 12.0 + uTime * 2.5) * cos(vWorldPos.y * 11.0 - uTime * 2.1);
      float caustic = pow(max(0.0, 0.5 + 0.5 * sin(vWorldPos.x * 15.0 + vWorldPos.z * 14.0 + uTime * 2.8)), 4.0);

      // Chromatic refraction split
      vec3 prism = vec3(
        pow(1.0 - clamp(ndv + distort * 0.12, 0.0, 1.0), 2.0),
        pow(1.0 - clamp(ndv + distort * 0.04, 0.0, 1.0), 2.1),
        pow(1.0 - clamp(ndv - distort * 0.12, 0.0, 1.0), 1.8)
      );

      vec3 specDir = normalize(vec3(0.45, 0.8, 0.55));
      float spec = pow(max(dot(reflect(-specDir, N), V), 0.0), 28.0);

      vec3 glassCol = mix(uBaseColor * 0.55, vec3(0.88, 0.97, 1.0), fresnel * 0.75)
        + prism * vec3(0.38, 0.82, 1.0) * (0.55 + uEmissive * 0.42)
        + vec3(0.75, 0.92, 1.0) * (caustic * 0.35 + spec * 0.9);
      glassCol += vec3(0.98, 0.74, 0.14) * fresnel * uSelected * 0.4;

      float alpha = clamp(0.26 + fresnel * 0.56 + spec * 0.25 + caustic * 0.12, 0.24, 0.88);
      gl_FragColor = vec4(glassCol, alpha);
    }
  `,
  quantum_plasma: /* glsl */ `
    uniform float uTime;
    uniform vec3 uBaseColor;
    uniform float uEmissive;
    uniform float uSelected;
    varying vec3 vWorldPos;
    varying vec3 vWorldNormal;
    varying vec3 vLocalPos;
    varying vec2 vUv;

    void main() {
      vec3 N = normalize(vWorldNormal);
      vec3 V = normalize(cameraPosition - vWorldPos);
      float fresnel = pow(1.0 - abs(dot(N, V)), 1.9);

      vec3 p = vLocalPos * 4.8;
      float f1 = sin(p.x * 1.4 + uTime * 2.2) * cos(p.y * 1.5 - uTime * 1.8);
      float f2 = sin(p.y * 2.2 - p.z * 1.9 + uTime * 3.1);
      float f3 = cos(p.z * 2.7 + p.x * 2.1 - uTime * 2.6);
      float plasma = clamp(0.5 + 0.5 * (f1 * 0.45 + f2 * 0.35 + f3 * 0.2), 0.0, 1.0);
      float filament = smoothstep(0.66, 0.94, plasma);

      vec3 deepCol = vec3(0.16, 0.05, 0.02);
      vec3 hotCol = vec3(1.0, 0.96, 0.72);
      vec3 col = mix(deepCol, uBaseColor, plasma) * (0.65 + uEmissive * 0.48);
      col = mix(col, hotCol, filament * 0.78 + fresnel * 0.35);
      col += vec3(0.98, 0.74, 0.14) * fresnel * uSelected * 0.35;

      gl_FragColor = vec4(col, 0.96);
    }
  `,
  prism_hologram: /* glsl */ `
    uniform float uTime;
    uniform vec3 uBaseColor;
    uniform float uEmissive;
    uniform float uSelected;
    varying vec3 vWorldPos;
    varying vec3 vWorldNormal;
    varying vec3 vLocalPos;
    varying vec2 vUv;

    void main() {
      vec3 N = normalize(vWorldNormal);
      vec3 V = normalize(cameraPosition - vWorldPos);
      float ndv = abs(dot(N, V));
      float fresnel = pow(1.0 - ndv, 2.0);

      float phase = ndv * 1.8 + vLocalPos.y * 0.7 + vLocalPos.x * 0.4 + uTime * 0.35;
      vec3 rainbow = 0.52 + 0.48 * cos(6.28318 * (phase + vec3(0.0, 0.33, 0.67)));

      vec3 col = mix(uBaseColor * 0.55, rainbow, 0.78) * (0.72 + uEmissive * 0.45) + vec3(1.0) * fresnel * 0.42;
      col += vec3(0.98, 0.74, 0.14) * fresnel * uSelected * 0.35;

      gl_FragColor = vec4(col, clamp(0.68 + fresnel * 0.28, 0.68, 0.96));
    }
  `,
  cyber_scanline: /* glsl */ `
    uniform float uTime;
    uniform vec3 uBaseColor;
    uniform float uEmissive;
    uniform float uSelected;
    varying vec3 vWorldPos;
    varying vec3 vWorldNormal;
    varying vec3 vLocalPos;
    varying vec2 vUv;

    void main() {
      vec3 N = normalize(vWorldNormal);
      vec3 V = normalize(cameraPosition - vWorldPos);
      float fresnel = pow(1.0 - abs(dot(N, V)), 2.0);

      float scan = 0.5 + 0.5 * sin(vWorldPos.y * 42.0 - uTime * 6.5);
      float scanLine = smoothstep(0.35, 0.85, scan);
      float sweep = smoothstep(0.84, 1.0, 0.5 + 0.5 * sin(vWorldPos.y * 2.8 - uTime * 2.4));

      vec3 col = uBaseColor * (0.35 + scanLine * 0.55 + fresnel * 0.85) * (0.65 + uEmissive * 0.52);
      col += vec3(0.75, 1.0, 0.92) * sweep * 0.75;
      col += vec3(0.98, 0.74, 0.14) * fresnel * uSelected * 0.45;

      float alpha = clamp(0.24 + scanLine * 0.28 + fresnel * 0.46 + sweep * 0.22, 0.22, 0.92);
      gl_FragColor = vec4(col, alpha);
    }
  `,
};

function createHoloShaderMaterial(
  shaderId: Exclude<HandDrawHoloShaderId, 'none'>,
  colorHex: string,
  emissiveIntensity: number,
  wireframe: boolean,
  isSelected: boolean
): THREE.ShaderMaterial {
  const isTranslucent =
    shaderId === 'energy_field' ||
    shaderId === 'distorted_glass' ||
    shaderId === 'prism_hologram' ||
    shaderId === 'cyber_scanline';

  return new THREE.ShaderMaterial({
    vertexShader:
      shaderId === 'distorted_glass'
        ? HOLO_GLASS_VERTEX_SHADER
        : HOLO_STANDARD_VERTEX_SHADER,
    fragmentShader: HOLO_FRAGMENT_SHADERS[shaderId],
    uniforms: {
      uTime: { value: 0 },
      uBaseColor: { value: new THREE.Color(colorHex) },
      uEmissive: { value: Math.max(0.1, Math.min(3.0, emissiveIntensity)) },
      uSelected: { value: isSelected ? 1.0 : 0.0 },
    },
    transparent: isTranslucent,
    depthWrite: !isTranslucent,
    side: THREE.DoubleSide,
    wireframe,
  });
}

function createDrawnMaterial(
  colorHex: string,
  finish: HandDrawFinishType,
  wireframe: boolean,
  isSelected: boolean,
  materialPreset: HandDrawMaterialPresetId | undefined,
  emissiveIntensityInput: number | undefined,
  textures?: HandDrawTexturePack,
  holoShader?: HandDrawHoloShaderId,
  shaderCollector?: THREE.ShaderMaterial[],
  pbrTextureId?: string
): THREE.Material {
  const userGlow =
    typeof emissiveIntensityInput === 'number' && Number.isFinite(emissiveIntensityInput)
      ? Math.max(0, Math.min(3, emissiveIntensityInput))
      : undefined;

  if (holoShader && holoShader !== 'none') {
    const shaderMat = createHoloShaderMaterial(
      holoShader,
      colorHex,
      userGlow ?? 1.25,
      wireframe,
      isSelected
    );
    shaderCollector?.push(shaderMat);
    return shaderMat;
  }

  if (pbrTextureId) {
    const matParams: THREE.MeshPhysicalMaterialParameters = {
      color: new THREE.Color(colorHex),
      wireframe,
    };
    if (applyPbrSurfaceSpecToMaterialParams(matParams, pbrTextureId)) {
      if (isSelected && (!matParams.emissiveIntensity || matParams.emissiveIntensity < 0.14)) {
        matParams.emissive = new THREE.Color(0xf59e0b);
        matParams.emissiveIntensity = 0.14;
      }
      return new THREE.MeshPhysicalMaterial(matParams);
    }
  }

  const preset = materialPreset && materialPreset !== 'none' ? materialPreset : null;

  if (preset && textures) {
    const selBoost = isSelected ? 0.14 : 0;

    switch (preset) {
      case 'carbon_fiber': {
        const glow = userGlow !== undefined ? userGlow : selBoost;
        return new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          map: textures.carbonAlbedo,
          bumpMap: textures.carbonBump,
          bumpScale: 0.032,
          metalness: 0.34,
          roughness: 0.24,
          clearcoat: 0.92,
          clearcoatRoughness: 0.12,
          emissive: new THREE.Color(glow > 0.25 ? 0x38bdf8 : isSelected ? 0xf59e0b : 0x38bdf8),
          emissiveIntensity: glow,
          wireframe,
        });
      }
      case 'brushed_titanium': {
        const glow = userGlow !== undefined ? userGlow : selBoost;
        return new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          map: textures.titaniumAlbedo,
          bumpMap: textures.titaniumBump,
          bumpScale: 0.02,
          metalness: 0.92,
          roughness: 0.22,
          clearcoat: 0.38,
          clearcoatRoughness: 0.2,
          emissive: new THREE.Color(glow > 0.25 ? 0x7dd3fc : isSelected ? 0xf59e0b : 0x94a3b8),
          emissiveIntensity: glow,
          wireframe,
        });
      }
      case 'glowing_neon':
        return new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          map: textures.neonAlbedo,
          emissive: new THREE.Color(0x38bdf8),
          emissiveMap: textures.neonEmissive,
          emissiveIntensity: userGlow !== undefined ? userGlow : 1.5,
          metalness: 0.12,
          roughness: 0.18,
          clearcoat: 0.9,
          clearcoatRoughness: 0.12,
          wireframe,
        });
      case 'holo_grid':
        return new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          map: textures.holoGridAlbedo,
          emissive: new THREE.Color(0x38bdf8),
          emissiveMap: textures.holoGridEmissive,
          emissiveIntensity: userGlow !== undefined ? userGlow : 1.25,
          metalness: 0.24,
          roughness: 0.16,
          clearcoat: 0.85,
          transparent: true,
          opacity: 0.84,
          wireframe,
        });
      case 'stark_gold': {
        const glow = userGlow !== undefined ? userGlow : selBoost;
        return new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          map: textures.goldAlbedo,
          bumpMap: textures.titaniumBump,
          bumpScale: 0.018,
          metalness: 0.94,
          roughness: 0.19,
          clearcoat: 0.55,
          clearcoatRoughness: 0.14,
          emissive: new THREE.Color(0xf59e0b),
          emissiveIntensity: glow,
          wireframe,
        });
      }
      case 'holo_crystal':
        return new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          map: textures.crystalAlbedo,
          emissive: new THREE.Color(isSelected && (userGlow ?? 0.45) < 0.3 ? 0xf59e0b : 0x38bdf8),
          emissiveIntensity: userGlow !== undefined ? userGlow : isSelected ? 0.38 : 0.3,
          metalness: 0.12,
          roughness: 0.08,
          clearcoat: 1.0,
          clearcoatRoughness: 0.05,
          ior: 1.48,
          reflectivity: 0.95,
          transparent: true,
          opacity: 0.78,
          wireframe,
        });
    }
  }

  const color = new THREE.Color(colorHex);
  let metalness = 0.28;
  let roughness = 0.25;
  let clearcoat = 0.45;
  let emissive = color.clone();
  let emissiveIntensity = userGlow !== undefined ? userGlow : 0.25;

  switch (finish) {
    case 'matte':
      metalness = 0.08;
      roughness = 0.78;
      clearcoat = 0.05;
      emissiveIntensity = userGlow !== undefined ? userGlow : 0.1;
      break;
    case 'metallic':
      metalness = 0.9;
      roughness = 0.18;
      clearcoat = 0.6;
      emissiveIntensity = userGlow !== undefined ? userGlow : 0.18;
      break;
    case 'neon':
      metalness = 0.15;
      roughness = 0.22;
      clearcoat = 0.8;
      emissive = color.clone();
      emissiveIntensity = userGlow !== undefined ? userGlow : 1.0;
      break;
    case 'glossy':
    default:
      metalness = 0.28;
      roughness = 0.22;
      clearcoat = 0.72;
      emissiveIntensity = userGlow !== undefined ? userGlow : 0.25;
      break;
  }

  if (isSelected && emissiveIntensity < 0.2 && finish !== 'neon') {
    emissive = new THREE.Color(0xf59e0b);
    emissiveIntensity = Math.max(emissiveIntensity, 0.18);
  }

  return new THREE.MeshPhysicalMaterial({
    color,
    metalness,
    roughness,
    clearcoat,
    clearcoatRoughness: 0.18,
    emissive,
    emissiveIntensity,
    wireframe,
  });
}

function createHollowExtrudeGeometry(
  outerPath: THREE.Shape,
  holePath: THREE.Path,
  depth: number,
  bevelSize = 0.025
): THREE.BufferGeometry {
  outerPath.holes.push(holePath);
  const geo = new THREE.ExtrudeGeometry(outerPath, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 3,
    curveSegments: 32,
  });
  geo.center();
  return geo;
}

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const cr = Math.min(r, hw * 0.45, hh * 0.45);
  const s = new THREE.Shape();
  s.moveTo(-hw + cr, -hh);
  s.lineTo(hw - cr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  s.lineTo(hw, hh - cr);
  s.quadraticCurveTo(hw, hh, hw - cr, hh);
  s.lineTo(-hw + cr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  s.lineTo(-hw, -hh + cr);
  s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return s;
}

function createEquilateralTriangleShape(radius: number): THREE.Shape {
  const s = new THREE.Shape();
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + (i * Math.PI * 2) / 3;
    const x = Math.cos(a) * radius;
    const y = Math.sin(a) * radius;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

function createEquilateralTriangleHole(radius: number): THREE.Path {
  const p = new THREE.Path();
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + (i * Math.PI * 2) / 3;
    const x = Math.cos(a) * radius;
    const y = Math.sin(a) * radius;
    if (i === 0) p.moveTo(x, y);
    else p.lineTo(x, y);
  }
  p.closePath();
  return p;
}

function createSurfaceTextDecalMesh(
  text: string,
  textColor: string,
  textScale = 1,
  bboxSize: THREE.Vector3,
  bboxCenter: THREE.Vector3,
  drawnId: string
): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = 'rgba(7, 14, 28, 0.72)';
  ctx.strokeStyle = textColor || '#38bdf8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(14, 14, 484, 132, 18);
  ctx.fill();
  ctx.stroke();

  const fontPx = Math.max(26, Math.min(62, Math.round(54 - text.length * 1.1)));
  ctx.font = `800 ${fontPx}px ui-sans-serif, system-ui, sans-serif`;
  ctx.fillStyle = textColor || '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.slice(0, 28), 256, 82);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  const w = Math.max(0.45, Math.min(1.6, bboxSize.x * 0.84 * textScale));
  const h = w * (160 / 512);
  const geo = new THREE.PlaneGeometry(w, h);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const decal = new THREE.Mesh(geo, mat);
  decal.position.set(bboxCenter.x, bboxCenter.y, bboxCenter.z + bboxSize.z * 0.5 + 0.03);
  decal.userData = { drawnId, isSurfaceTextDecal: true };
  decal.renderOrder = 18;
  return decal;
}

function inferPcbVariantFromName(name: string | undefined, explicit?: PcbBoardVariant): PcbBoardVariant {
  if (explicit) return explicit;
  const n = (name || '').toLowerCase();
  if (n.includes('esp32') || n.includes('esp8266')) return 'esp32';
  if (n.includes('raspberry') || n.includes('rpi')) return 'rpi5';
  if (n.includes('arduino') || n.includes('uno')) return 'arduino';
  if (n.includes('stm32') || n.includes('bluepill')) return 'stm32';
  return 'custom';
}

function buildPrimitiveMeshGroup(spec: {
  shape: HandDrawPrimitiveType;
  color: string;
  finish: HandDrawFinishType;
  pbrTextureId?: string;
  materialPreset?: HandDrawMaterialPresetId;
  holoShader?: HandDrawHoloShaderId;
  emissiveIntensity?: number;
  wireframe?: boolean;
  linePoints?: Vec3Tuple[];
  lineRadius?: number;
  isSelected: boolean;
  drawnId: string;
  objectName?: string;
  pcbVariant?: PcbBoardVariant;
  subdivideForCornerDeform?: boolean;
  textures?: HandDrawTexturePack;
  shaderCollector?: THREE.ShaderMaterial[];
}): THREE.Group {
  const realEceGroup = buildRealEceComponentGroup({
    objectName: spec.objectName,
    drawnId: spec.drawnId,
    wireframe: Boolean(spec.wireframe),
    isSelected: spec.isSelected,
  });
  if (realEceGroup) {
    return realEceGroup;
  }

  if (spec.shape === 'pcbBoard') {
    return buildRealPcbBoardGroup({
      variant: inferPcbVariantFromName(spec.objectName, spec.pcbVariant),
      drawnId: spec.drawnId,
      wireframe: Boolean(spec.wireframe),
      isSelected: spec.isSelected,
      accentColor: spec.color,
    });
  }

  const group = new THREE.Group();
  group.userData = { drawnId: spec.drawnId };
  const mat = createDrawnMaterial(
    spec.color,
    spec.finish,
    Boolean(spec.wireframe),
    spec.isSelected,
    spec.materialPreset,
    spec.emissiveIntensity,
    spec.textures,
    spec.holoShader,
    spec.shaderCollector,
    spec.pbrTextureId
  );

  const attachMesh = (geo: THREE.BufferGeometry, pos?: [number, number, number], rot?: [number, number, number]) => {
    const mesh = new THREE.Mesh(geo, mat);
    if (pos) mesh.position.set(pos[0], pos[1], pos[2]);
    if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
    mesh.userData = { drawnId: spec.drawnId };
    group.add(mesh);

    if (spec.isSelected && !spec.wireframe) {
      const edges = new THREE.EdgesGeometry(geo, 24);
      const edgeLines = new THREE.LineSegments(
        edges,
        new THREE.LineBasicMaterial({
          color: 0xfbbf24,
          transparent: true,
          opacity: 0.85,
        })
      );
      if (pos) edgeLines.position.set(pos[0], pos[1], pos[2]);
      if (rot) edgeLines.rotation.set(rot[0], rot[1], rot[2]);
      edgeLines.userData = { isEdgeOverlay: true };
      group.add(edgeLines);
    }
  };

  if (spec.shape === 'line3d') {
    const pts = (spec.linePoints && spec.linePoints.length >= 2
      ? spec.linePoints
      : [
          [-0.7, 0, 0],
          [0, 0.35, 0],
          [0.7, 0, 0],
        ]
    ).map((p) => new THREE.Vector3(p[0], p[1], p[2]));

    const radius = spec.lineRadius ?? 0.055;
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.35);
    const tubularSegments = Math.min(128, Math.max(16, pts.length * 4));
    const tubeGeo = new THREE.TubeGeometry(curve, tubularSegments, radius, 14, false);
    attachMesh(tubeGeo);

    const capGeo = new THREE.SphereGeometry(radius * 1.04, 12, 10);
    const startCap = new THREE.Mesh(capGeo, mat);
    startCap.position.copy(pts[0]);
    startCap.userData = { drawnId: spec.drawnId };
    const endCap = new THREE.Mesh(capGeo.clone(), mat);
    endCap.position.copy(pts[pts.length - 1]);
    endCap.userData = { drawnId: spec.drawnId };
    group.add(startCap, endCap);
    return group;
  }

  // Realistic Hollow Flanged 3D Industrial Pipe
  if (spec.shape === 'pipe3d') {
    const outer = new THREE.Shape();
    outer.absarc(0, 0, 0.38, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, 0.27, 0, Math.PI * 2, true);
    const bodyGeo = createHollowExtrudeGeometry(outer, hole, 0.94, 0.018);
    bodyGeo.rotateX(Math.PI / 2);
    attachMesh(bodyGeo);

    // Top & bottom machined coupling flange collars
    const flangeOuter = new THREE.Shape();
    flangeOuter.absarc(0, 0, 0.47, 0, Math.PI * 2, false);
    const flangeHole = new THREE.Path();
    flangeHole.absarc(0, 0, 0.27, 0, Math.PI * 2, true);
    const flangeGeo = createHollowExtrudeGeometry(flangeOuter, flangeHole, 0.08, 0.015);
    flangeGeo.rotateX(Math.PI / 2);
    attachMesh(flangeGeo, [0, 0.44, 0]);
    attachMesh(flangeGeo.clone(), [0, -0.44, 0]);
    return group;
  }

  // Realistic 90° Curved Flanged 3D Elbow Pipe
  if (spec.shape === 'elbowPipe') {
    const pts: THREE.Vector3[] = [];
    const bendR = 0.48;
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * (Math.PI * 0.5);
      pts.push(new THREE.Vector3(Math.cos(a) * bendR - 0.24, Math.sin(a) * bendR - 0.24, 0));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const bendGeo = new THREE.TubeGeometry(curve, 28, 0.2, 20, false);
    attachMesh(bendGeo);

    // Flanged end collars at both openings
    const collarGeo = new THREE.TorusGeometry(0.22, 0.055, 14, 28);
    attachMesh(collarGeo, [bendR - 0.24, -0.24, 0], [Math.PI / 2, 0, 0]);
    attachMesh(collarGeo.clone(), [-0.24, bendR - 0.24, 0], [0, Math.PI / 2, 0]);
    return group;
  }

  // Circle Family: Hollow Circular Pipe Ring Duct
  if (spec.shape === 'circlePipe') {
    const outer = new THREE.Shape();
    outer.absarc(0, 0, 0.52, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, 0.36, 0, Math.PI * 2, true);
    const ringPipeGeo = createHollowExtrudeGeometry(outer, hole, 0.56, 0.03);
    attachMesh(ringPipeGeo);

    // Precision outer reinforcement rib
    const ribGeo = new THREE.TorusGeometry(0.53, 0.032, 12, 36);
    attachMesh(ribGeo);
    return group;
  }

  // Circle Family: Sleek 3D Circular Line Loop
  if (spec.shape === 'circleLine') {
    const loopGeo = new THREE.TorusGeometry(0.48, 0.038, 16, 64);
    attachMesh(loopGeo);
    return group;
  }

  // Rectangle Family: Hollow Rectangular Duct Pipe
  if (spec.shape === 'rectPipe') {
    const outer = createRoundedRectShape(0.92, 0.68, 0.09);
    const hole = new THREE.Path();
    const hw = 0.34;
    const hh = 0.22;
    hole.moveTo(-hw, -hh);
    hole.lineTo(hw, -hh);
    hole.lineTo(hw, hh);
    hole.lineTo(-hw, hh);
    hole.closePath();
    const ductGeo = createHollowExtrudeGeometry(outer, hole, 0.92, 0.022);
    attachMesh(ductGeo);
    return group;
  }

  // Rectangle Family: Structural I-Beam Bar
  if (spec.shape === 'rectBeam') {
    const s = new THREE.Shape();
    s.moveTo(-0.42, -0.46);
    s.lineTo(0.42, -0.46);
    s.lineTo(0.42, -0.32);
    s.lineTo(0.11, -0.32);
    s.lineTo(0.11, 0.32);
    s.lineTo(0.42, 0.32);
    s.lineTo(0.42, 0.46);
    s.lineTo(-0.42, 0.46);
    s.lineTo(-0.42, 0.32);
    s.lineTo(-0.11, 0.32);
    s.lineTo(-0.11, -0.32);
    s.lineTo(-0.42, -0.32);
    s.closePath();
    const beamGeo = new THREE.ExtrudeGeometry(s, {
      depth: 0.96,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.018,
      bevelSegments: 2,
    });
    beamGeo.center();
    attachMesh(beamGeo);
    return group;
  }

  // Rectangle Family: Hollow 3D Rectangular Frame
  if (spec.shape === 'rectFrame') {
    const outer = createRoundedRectShape(0.98, 0.84, 0.06);
    const hole = new THREE.Path();
    hole.moveTo(-0.37, -0.3);
    hole.lineTo(0.37, -0.3);
    hole.lineTo(0.37, 0.3);
    hole.lineTo(-0.37, 0.3);
    hole.closePath();
    const frameGeo = createHollowExtrudeGeometry(outer, hole, 0.22, 0.025);
    attachMesh(frameGeo);
    return group;
  }

  // Triangle Family: Beveled Triangular Prism
  if (spec.shape === 'triPrism') {
    const tri = createEquilateralTriangleShape(0.58);
    const prismGeo = new THREE.ExtrudeGeometry(tri, {
      depth: 0.88,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.035,
      bevelSegments: 3,
    });
    prismGeo.center();
    attachMesh(prismGeo);
    return group;
  }

  // Triangle Family: Hollow Triangular Pipe Duct
  if (spec.shape === 'triPipe') {
    const outer = createEquilateralTriangleShape(0.6);
    const hole = createEquilateralTriangleHole(0.4);
    const triPipeGeo = createHollowExtrudeGeometry(outer, hole, 0.92, 0.02);
    attachMesh(triPipeGeo);
    return group;
  }

  // Extended 100+ procedural 3D shapes library
  if (attachExtendedProceduralShape(spec.shape, attachMesh)) {
    return group;
  }

  let geo: THREE.BufferGeometry;
  switch (spec.shape) {
    case 'box': {
      if (spec.subdivideForCornerDeform) {
        geo = new THREE.BoxGeometry(0.94, 0.94, 0.94, 10, 10, 10);
      } else {
        const shape2d = createRoundedRectShape(0.9, 0.9, 0.08);
        geo = new THREE.ExtrudeGeometry(shape2d, {
          depth: 0.88,
          bevelEnabled: true,
          bevelThickness: 0.055,
          bevelSize: 0.048,
          bevelSegments: 3,
        });
        geo.center();
      }
      break;
    }
    case 'square': {
      if (spec.subdivideForCornerDeform) {
        geo = new THREE.BoxGeometry(0.98, 0.96, 0.98, 12, 8, 12);
      } else {
        const sq = createRoundedRectShape(0.96, 0.96, 0.06);
        geo = new THREE.ExtrudeGeometry(sq, {
          depth: 0.88,
          bevelEnabled: true,
          bevelThickness: 0.05,
          bevelSize: 0.04,
          bevelSegments: 2,
        });
        geo.center();
        geo.rotateX(Math.PI / 2);
      }
      break;
    }
    case 'sphere':
      geo = new THREE.SphereGeometry(0.54, 32, 24);
      break;
    case 'cylinder':
      geo = new THREE.CylinderGeometry(0.46, 0.46, 1, 32);
      break;
    case 'cone':
      geo = new THREE.ConeGeometry(0.52, 1, 32);
      break;
    case 'pyramid':
      geo = new THREE.ConeGeometry(0.62, 1, 4);
      geo.rotateY(Math.PI / 4);
      break;
    case 'tetrahedron':
      geo = new THREE.TetrahedronGeometry(0.62, 0);
      break;
    case 'torus':
      geo = new THREE.TorusGeometry(0.42, 0.16, 20, 48);
      break;
    case 'capsule':
      geo = new THREE.CapsuleGeometry(0.32, 0.45, 12, 24);
      break;
    case 'hexPrism':
      geo = new THREE.CylinderGeometry(0.52, 0.52, 1, 6);
      break;
    default:
      geo = new THREE.BoxGeometry(1, 1, 1);
  }

  attachMesh(geo);
  return group;
}

function createBlenderAxisGizmo(length: number, headSize: number): THREE.Group {
  const gizmo = new THREE.Group();

  const addAxis = (dir: THREE.Vector3, colorHex: number) => {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.92,
      depthTest: false,
    });
    const shaftGeo = new THREE.CylinderGeometry(headSize * 0.2, headSize * 0.2, length, 8);
    const shaft = new THREE.Mesh(shaftGeo, mat);
    shaft.renderOrder = 25;

    const coneGeo = new THREE.ConeGeometry(headSize * 0.65, headSize * 1.9, 10);
    const cone = new THREE.Mesh(coneGeo, mat);
    cone.renderOrder = 25;

    const axisGroup = new THREE.Group();
    shaft.position.y = length * 0.5;
    cone.position.y = length + headSize * 0.9;
    axisGroup.add(shaft, cone);

    if (dir.x === 1) {
      axisGroup.rotation.z = -Math.PI / 2;
    } else if (dir.z === 1) {
      axisGroup.rotation.x = Math.PI / 2;
    }
    gizmo.add(axisGroup);
  };

  addAxis(new THREE.Vector3(1, 0, 0), 0xef4444); // X Red
  addAxis(new THREE.Vector3(0, 1, 0), 0x22c55e); // Y Green
  addAxis(new THREE.Vector3(0, 0, 1), 0x3b82f6); // Z Blue

  const centerBall = new THREE.Mesh(
    new THREE.SphereGeometry(headSize * 0.55, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc, depthTest: false })
  );
  centerBall.renderOrder = 26;
  gizmo.add(centerBall);
  return gizmo;
}

function createAxisLabelSprite(
  text: string,
  accentHex: string,
  scaleX = 0.42,
  scaleY = 0.22
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 84;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'rgba(7, 14, 28, 0.9)';
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(6, 6, 148, 72, 14);
  ctx.fill();
  ctx.stroke();

  ctx.font = '700 38px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = accentHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 80, 44);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    fog: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(scaleX, scaleY, 1);
  sprite.renderOrder = 32;
  return sprite;
}

function createSpatialCoordBadgeSprite(
  name: string,
  coordsLabel: string,
  isSelected: boolean
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 112;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isSelected ? 'rgba(10, 18, 34, 0.96)' : 'rgba(7, 14, 28, 0.94)';
  ctx.strokeStyle = isSelected ? '#fbbf24' : '#38bdf8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(6, 6, 372, 100, 16);
  ctx.fill();
  ctx.stroke();

  // Top title row
  ctx.font = '700 24px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = isSelected ? '#fde68a' : '#e0f2fe';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const shortName = name.length > 22 ? `${name.slice(0, 21)}…` : name;
  ctx.fillText(shortName, 20, 34);

  // Axis color dots on top-right
  const dotColors = ['#ef4444', '#22c55e', '#3b82f6'];
  dotColors.forEach((hex, idx) => {
    ctx.fillStyle = hex;
    ctx.beginPath();
    ctx.arc(320 + idx * 18, 34, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Bottom live XYZ coordinates row
  ctx.font = '700 22px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = '#7dd3fc';
  ctx.fillText(coordsLabel, 20, 74);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    fog: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(1.08, 0.31, 1);
  sprite.renderOrder = 35;
  return sprite;
}

export class HandDrawSceneManager {
  public readonly rootGroup = new THREE.Group();

  private axesGuideGroup = new THREE.Group();
  private drawPlaneGrid!: THREE.GridHelper;
  private drawPlaneFrame!: THREE.LineLoop;
  private coordGridGroup = new THREE.Group();
  private spatialMarkersGroup = new THREE.Group();
  private objectsGroup = new THREE.Group();
  private selectedGizmo: THREE.Group;
  private cursorGroup = new THREE.Group();
  private cursorRing!: THREE.Mesh;
  private previewGroup = new THREE.Group();
  private secondaryPreviewGroup = new THREE.Group();
  private hoverHighlightGroup = new THREE.Group();
  private hoverWireframeMat: THREE.MeshBasicMaterial;
  private textures: HandDrawTexturePack;

  private studioOpen = false;
  private passthroughMode = false;
  private coordGridVisible = false;
  private coordGridFade = 0;
  private coordGridTargetFade = 0;
  private coordGridShadowIntensity = 0.55;
  private primaryFloorGridMats: THREE.Material[] = [];
  private primaryWallGridMats: THREE.Material[] = [];
  private primaryRailMats: THREE.LineBasicMaterial[] = [];
  private occludedGridMats: THREE.Material[] = [];
  private occludedRailMats: THREE.LineBasicMaterial[] = [];
  private occludedObjects: THREE.Object3D[] = [];
  private coordShadowPlaneMat: THREE.MeshBasicMaterial | null = null;
  private coordShadowTexture: THREE.CanvasTexture | null = null;
  private coordOriginBaseMats: { mat: THREE.Material; baseOpacity: number }[] = [];
  private coordOriginBadgeMat: THREE.SpriteMaterial | null = null;
  private hoveredObjectId: string | null = null;
  private sizeMeasureGroup = new THREE.Group();
  private sizeMeasureVisible = true;
  private measurementUnit: MeasurementUnit = 'cm';
  private planeAxis: HandDrawPlaneAxis = 'xy';
  private planeDepth = 0.6;
  private interactableMeshes: THREE.Object3D[] = [];
  private objectGroups = new Map<string, THREE.Group>();
  private animatedShaderMaterials: THREE.ShaderMaterial[] = [];
  private shaderElapsedTime = 0;
  private lastSyncedObjects: DrawnObject3D[] = [];
  private lastSelectedIds: string[] = [];

  constructor(maxAnisotropy = 4) {
    this.rootGroup.name = 'HandDrawStudioRoot';
    this.textures = createHandDrawTexturePack(maxAnisotropy);
    this.hoverWireframeMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      wireframe: true,
      transparent: true,
      opacity: 0.85,
      side: THREE.FrontSide,
      depthTest: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.hoverHighlightGroup.name = 'HandDrawHoverWireframeHighlight';
    this.coordGridGroup.name = 'HandDrawCoordinateGrid3D';
    this.spatialMarkersGroup.name = 'HandDrawSpatialXYZMarkers';
    this.sizeMeasureGroup.name = 'HandDrawSizeMeasureCalipers';
    this.setupAxesAndPlaneGuide();
    this.setupCoordinateGrid3D();
    this.setupCursorVisual();

    this.selectedGizmo = createBlenderAxisGizmo(0.82, 0.085);
    this.selectedGizmo.visible = false;

    this.rootGroup.add(
      this.axesGuideGroup,
      this.coordGridGroup,
      this.spatialMarkersGroup,
      this.sizeMeasureGroup,
      this.objectsGroup,
      this.hoverHighlightGroup,
      this.selectedGizmo,
      this.cursorGroup,
      this.previewGroup,
      this.secondaryPreviewGroup
    );
    this.axesGuideGroup.visible = false;
    this.coordGridGroup.visible = false;
    this.spatialMarkersGroup.visible = false;
    this.sizeMeasureGroup.visible = false;
    this.cursorGroup.visible = false;
  }

  private createShadowBackdropTexture(): THREE.CanvasTexture {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(
      size * 0.5,
      size * 0.5,
      size * 0.08,
      size * 0.5,
      size * 0.5,
      size * 0.5
    );
    grad.addColorStop(0, 'rgba(2, 6, 18, 0.95)');
    grad.addColorStop(0.58, 'rgba(4, 10, 24, 0.72)');
    grad.addColorStop(0.85, 'rgba(4, 10, 24, 0.22)');
    grad.addColorStop(1, 'rgba(4, 10, 24, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  private setupCoordinateGrid3D(): void {
    // Soft radial depth-shadow mat beneath the grid plane to deepen occlusion separation
    this.coordShadowTexture = this.createShadowBackdropTexture();
    this.coordShadowPlaneMat = new THREE.MeshBasicMaterial({
      map: this.coordShadowTexture,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      depthTest: true,
      fog: false,
    });
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(8.4, 8.4),
      this.coordShadowPlaneMat
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, 0.004, 0);
    shadowPlane.renderOrder = 10;
    this.coordGridGroup.add(shadowPlane);

    const configureGridMaterials = (
      grid: THREE.GridHelper,
      targetList: THREE.Material[],
      depthFunc: THREE.DepthModes,
      renderOrder: number
    ) => {
      const mat = grid.material as THREE.Material | THREE.Material[];
      const list = Array.isArray(mat) ? mat : [mat];
      list.forEach((m) => {
        m.transparent = true;
        m.opacity = 0;
        m.depthWrite = false;
        m.depthTest = true;
        m.depthFunc = depthFunc;
        targetList.push(m);
      });
      grid.renderOrder = renderOrder;
    };

    // Primary 8x8m calibrated XZ floor coordinate grid (unoccluded foreground pass)
    const floorGrid = new THREE.GridHelper(8, 16, 0x67e8f9, 0x38bdf8);
    floorGrid.position.set(0, 0.008, 0);
    configureGridMaterials(
      floorGrid,
      this.primaryFloorGridMats,
      THREE.LessEqualDepth,
      12
    );
    this.coordGridGroup.add(floorGrid);

    // Depth-occluded floor grid pass (renders behind complex 3D parts; controlled by Shadow Intensity)
    const occludedFloorGrid = new THREE.GridHelper(8, 16, 0xa5f3fc, 0x22d3ee);
    occludedFloorGrid.position.set(0, 0.008, 0);
    configureGridMaterials(
      occludedFloorGrid,
      this.occludedGridMats,
      THREE.GreaterDepth,
      20
    );
    this.occludedObjects.push(occludedFloorGrid);
    this.coordGridGroup.add(occludedFloorGrid);

    // Subtle vertical XY back wall reference grid (z = -4) + depth-occluded X-Ray pass behind tall 3D parts
    const backGrid = new THREE.GridHelper(8, 16, 0x38bdf8, 0x0284c7);
    backGrid.rotation.set(Math.PI / 2, 0, 0);
    backGrid.position.set(0, 2.0, -4.0);
    configureGridMaterials(
      backGrid,
      this.primaryWallGridMats,
      THREE.LessEqualDepth,
      11
    );
    this.coordGridGroup.add(backGrid);

    const occludedBackGrid = new THREE.GridHelper(8, 16, 0x67e8f9, 0x0ea5e9);
    occludedBackGrid.rotation.set(Math.PI / 2, 0, 0);
    occludedBackGrid.position.set(0, 2.0, -4.0);
    configureGridMaterials(
      occludedBackGrid,
      this.occludedGridMats,
      THREE.GreaterDepth,
      19
    );
    this.occludedObjects.push(occludedBackGrid);
    this.coordGridGroup.add(occludedBackGrid);

    // Subtle vertical YZ side wall reference grid (x = -4)
    const sideGrid = new THREE.GridHelper(8, 16, 0x3b82f6, 0x1d4ed8);
    sideGrid.rotation.set(0, 0, Math.PI / 2);
    sideGrid.position.set(-4.0, 2.0, 0);
    configureGridMaterials(
      sideGrid,
      this.primaryWallGridMats,
      THREE.LessEqualDepth,
      11
    );
    this.coordGridGroup.add(sideGrid);

    // Full-span X (Red), Y (Green), Z (Blue) calibrated lab axis rails (foreground + occluded pass)
    const addRail = (a: THREE.Vector3, b: THREE.Vector3, color: number, includeOccluded = true) => {
      const geo = new THREE.BufferGeometry().setFromPoints([a, b]);
      const mat = new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        depthTest: true,
        depthFunc: THREE.LessEqualDepth,
      });
      this.primaryRailMats.push(mat);
      const line = new THREE.Line(geo, mat);
      line.renderOrder = 14;
      this.coordGridGroup.add(line);

      if (includeOccluded) {
        const occGeo = new THREE.BufferGeometry().setFromPoints([a, b]);
        const occMat = new THREE.LineBasicMaterial({
          color,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          depthTest: true,
          depthFunc: THREE.GreaterDepth,
        });
        this.occludedRailMats.push(occMat);
        const occLine = new THREE.Line(occGeo, occMat);
        occLine.renderOrder = 21;
        this.occludedObjects.push(occLine);
        this.coordGridGroup.add(occLine);
      }
    };

    addRail(new THREE.Vector3(-4, 0.015, 0), new THREE.Vector3(4, 0.015, 0), 0xef4444, true);
    addRail(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 3.6, 0), 0x22c55e, true);
    addRail(new THREE.Vector3(0, 0.015, -4), new THREE.Vector3(0, 0.015, 4), 0x3b82f6, true);

    // Meter calibration tick marks along X, Y, Z axes
    for (let m = -3; m <= 3; m++) {
      if (m === 0) continue;
      addRail(new THREE.Vector3(m, 0.015, -0.1), new THREE.Vector3(m, 0.015, 0.1), 0xef4444, false);
      addRail(new THREE.Vector3(-0.1, 0.015, m), new THREE.Vector3(0.1, 0.015, m), 0x3b82f6, false);
      if (m > 0) {
        addRail(new THREE.Vector3(-0.1, m, 0), new THREE.Vector3(0.1, m, 0), 0x22c55e, false);
      }
    }

    // Crisp axis endcap badges (+X, +Y, +Z) and (0,0,0) world origin marker
    const xBadge = createAxisLabelSprite('+X (m)', '#f87171', 0.56, 0.28);
    xBadge.position.set(4.25, 0.16, 0);
    const yBadge = createAxisLabelSprite('+Y (m)', '#4ade80', 0.56, 0.28);
    yBadge.position.set(0, 3.85, 0);
    const zBadge = createAxisLabelSprite('+Z (m)', '#60a5fa', 0.56, 0.28);
    zBadge.position.set(0, 0.16, 4.25);

    const originCoreMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      fog: false,
    });
    const originCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 16, 12),
      originCoreMat
    );
    originCore.position.set(0, 0.02, 0);
    originCore.renderOrder = 26;

    const originRingMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
    });
    const originRing = new THREE.Mesh(
      new THREE.RingGeometry(0.14, 0.2, 32),
      originRingMat
    );
    originRing.rotation.x = -Math.PI / 2;
    originRing.position.set(0, 0.022, 0);
    originRing.renderOrder = 25;

    const originBadge = createAxisLabelSprite('0,0,0', '#7dd3fc', 0.44, 0.22);
    originBadge.position.set(0, -0.22, 0);
    this.coordOriginBadgeMat = originBadge.material;

    this.coordOriginBaseMats = [
      { mat: xBadge.material, baseOpacity: 0.96 },
      { mat: yBadge.material, baseOpacity: 0.96 },
      { mat: zBadge.material, baseOpacity: 0.96 },
      { mat: originCoreMat, baseOpacity: 0.98 },
      { mat: originRingMat, baseOpacity: 0.9 },
      { mat: originBadge.material, baseOpacity: 0.96 },
    ];

    this.coordGridGroup.add(
      xBadge,
      yBadge,
      zBadge,
      originCore,
      originRing,
      originBadge
    );
  }

  private applyCoordinateGridVisualState(): void {
    const eased = computeHudFadeEase(this.coordGridFade);
    const occ = computeCoordGridShadowOcclusion(this.coordGridShadowIntensity);

    // Subtle Iron Man HUD holographic projection settle as the grid fades in/out
    const hudScaleXZ = 0.965 + 0.035 * eased;
    const hudScaleY = 0.93 + 0.07 * eased;
    this.coordGridGroup.scale.set(hudScaleXZ, hudScaleY, hudScaleXZ);

    for (const m of this.primaryFloorGridMats) {
      m.opacity = occ.primaryFloorOpacity * eased;
    }
    for (const m of this.primaryWallGridMats) {
      m.opacity = occ.primaryWallOpacity * eased;
    }
    for (const m of this.primaryRailMats) {
      m.opacity = occ.primaryRailOpacity * eased;
    }

    const occGridOpacity = occ.occludedLineOpacity * eased;
    const occRailOpacity = occ.occludedRailOpacity * eased;
    for (const m of this.occludedGridMats) {
      m.opacity = occGridOpacity;
    }
    for (const m of this.occludedRailMats) {
      m.opacity = occRailOpacity;
    }
    const showOccluded = occGridOpacity > 0.004 || occRailOpacity > 0.004;
    for (const obj of this.occludedObjects) {
      obj.visible = showOccluded;
    }

    if (this.coordShadowPlaneMat) {
      this.coordShadowPlaneMat.opacity = occ.shadowFloorOpacity * eased;
    }

    if (this.coordOriginBadgeMat) {
      // Allow 0,0,0 origin badge to read through parts in X-Ray mode, but cleanly occlude behind parts at higher shadow intensity
      this.coordOriginBadgeMat.depthTest = occ.shadowIntensity >= 0.45;
    }

    for (const entry of this.coordOriginBaseMats) {
      entry.mat.opacity = entry.baseOpacity * eased;
    }

    // Apply smooth fade opacity to all dynamic XYZ spatial markers
    this.spatialMarkersGroup.traverse((node) => {
      if (
        node instanceof THREE.Line ||
        node instanceof THREE.Mesh ||
        node instanceof THREE.Sprite
      ) {
        const mat = node.material as THREE.Material;
        const baseOpacity =
          typeof node.userData?.baseOpacity === 'number'
            ? node.userData.baseOpacity
            : 0.95;
        if ('opacity' in mat) {
          mat.opacity = baseOpacity * eased;
        }
      }
    });
  }

  public setCoordinateGridVisible(visible: boolean): void {
    this.coordGridVisible = visible;
    this.coordGridTargetFade = visible ? 1 : 0;
    if (this.drawPlaneGrid) {
      this.drawPlaneGrid.visible = visible;
    }
    if (visible) {
      this.coordGridGroup.visible = true;
      this.spatialMarkersGroup.visible = true;
      if (this.spatialMarkersGroup.children.length === 0) {
        this.rebuildSpatialMarkers();
      }
      this.applyCoordinateGridVisualState();
    } else if (this.coordGridFade <= 0.001) {
      this.coordGridFade = 0;
      this.coordGridGroup.visible = false;
      this.spatialMarkersGroup.visible = false;
      this.clearSpatialMarkers();
    }
  }

  public setCoordinateGridShadowIntensity(intensity: number): void {
    this.coordGridShadowIntensity = clampCoordGridShadowIntensity(intensity, 0.55);
    this.applyCoordinateGridVisualState();
  }

  private clearSpatialMarkers(): void {
    while (this.spatialMarkersGroup.children.length > 0) {
      const ch = this.spatialMarkersGroup.children[0];
      this.spatialMarkersGroup.remove(ch);
      ch.traverse((node) => {
        if (node instanceof THREE.Sprite) {
          const sMat = node.material as THREE.SpriteMaterial;
          sMat.map?.dispose();
          sMat.dispose();
        }
      });
      disposeObject3D(ch);
    }
  }

  private rebuildSpatialMarkers(): void {
    this.clearSpatialMarkers();
    if (!this.coordGridVisible && this.coordGridFade <= 0.001) return;

    const selectedSet = new Set(this.lastSelectedIds);
    for (const obj of this.lastSyncedObjects) {
      const isSelected = selectedSet.has(obj.id);
      const marker = computeObjectSpatialMarkerData(obj);
      const [x, y, z] = marker.position;

      const markerGroup = new THREE.Group();
      markerGroup.name = `SpatialMarker_${obj.id}`;

      const addLine = (a: Vec3Tuple, b: Vec3Tuple, color: number, opacity: number) => {
        const geo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(a[0], a[1], a[2]),
          new THREE.Vector3(b[0], b[1], b[2]),
        ]);
        const mat = new THREE.LineBasicMaterial({
          color,
          transparent: true,
          opacity,
          depthWrite: false,
        });
        const line = new THREE.Line(geo, mat);
        line.renderOrder = 22;
        line.userData = { baseOpacity: opacity };
        markerGroup.add(line);
      };

      // Vertical Y-elevation drop line from object center to floor plane
      addLine([x, y, z], [x, 0.015, z], 0x22c55e, isSelected ? 0.95 : 0.72);
      // Orthogonal floor projections to X and Z primary axes
      addLine([0, 0.016, z], [x, 0.016, z], 0xef4444, isSelected ? 0.85 : 0.55);
      addLine([x, 0.016, 0], [x, 0.016, z], 0x3b82f6, isSelected ? 0.85 : 0.55);

      // Glowing floor projection reticle ring + center anchor dot
      const ringOpacity = isSelected ? 0.95 : 0.75;
      const ringGeo = new THREE.RingGeometry(0.11, 0.165, 24);
      const ringMat = new THREE.MeshBasicMaterial({
        color: isSelected ? 0xfbbf24 : 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: ringOpacity,
        depthWrite: false,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.set(x, 0.02, z);
      ringMesh.renderOrder = 23;
      ringMesh.userData = { baseOpacity: ringOpacity };
      markerGroup.add(ringMesh);

      // Small glowing anchor dot at object center
      const anchorGeo = new THREE.SphereGeometry(0.045, 10, 8);
      const anchorMat = new THREE.MeshBasicMaterial({
        color: isSelected ? 0xfbbf24 : 0x7dd3fc,
        transparent: true,
        opacity: 1,
        depthTest: false,
      });
      const anchorDot = new THREE.Mesh(anchorGeo, anchorMat);
      anchorDot.position.set(x, y, z);
      anchorDot.renderOrder = 33;
      anchorDot.userData = { baseOpacity: 1 };
      markerGroup.add(anchorDot);

      // Floating dynamic XYZ coordinate badge above object
      const uScale =
        typeof obj.uniformScale === 'number' && Number.isFinite(obj.uniformScale)
          ? Math.max(0.25, Math.min(3, obj.uniformScale))
          : 1;
      const badgeLift = Math.max(0.55, Math.abs(obj.scale[1]) * uScale * 0.65 + 0.32);
      const badgeSprite = createSpatialCoordBadgeSprite(obj.name, marker.label, isSelected);
      badgeSprite.position.set(x, y + badgeLift, z);
      badgeSprite.userData = { baseOpacity: 0.98 };
      markerGroup.add(badgeSprite);

      this.spatialMarkersGroup.add(markerGroup);
    }

    this.applyCoordinateGridVisualState();
  }

  private setupAxesAndPlaneGuide(): void {
    // World Blender-style XYZ coordinate axes (Red X, Green Y, Blue Z)
    const worldAxes = createBlenderAxisGizmo(2.6, 0.11);
    this.axesGuideGroup.add(worldAxes);

    // Translucent calibrated drawing grid plane
    this.drawPlaneGrid = new THREE.GridHelper(6.4, 16, 0x38bdf8, 0x1e3a5f);
    const gridMat = this.drawPlaneGrid.material as THREE.Material;
    if (Array.isArray(gridMat)) {
      gridMat.forEach((m) => {
        m.transparent = true;
        m.opacity = 0.34;
      });
    } else {
      gridMat.transparent = true;
      gridMat.opacity = 0.34;
    }
    this.drawPlaneGrid.visible = this.coordGridVisible;
    this.axesGuideGroup.add(this.drawPlaneGrid);

    // Subtle crisp perimeter frame for the active 3D drawing canvas
    const half = 3.2;
    const borderGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-half, 0, -half),
      new THREE.Vector3(half, 0, -half),
      new THREE.Vector3(half, 0, half),
      new THREE.Vector3(-half, 0, half),
    ]);
    this.drawPlaneFrame = new THREE.LineLoop(
      borderGeo,
      new THREE.LineBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.55,
      })
    );
    this.axesGuideGroup.add(this.drawPlaneFrame);
    this.updatePlaneGuideTransform();
  }

  private setupCursorVisual(): void {
    const ringGeo = new THREE.RingGeometry(0.08, 0.13, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95,
      depthTest: false,
    });
    this.cursorRing = new THREE.Mesh(ringGeo, ringMat);
    this.cursorRing.renderOrder = 30;

    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.04, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc, depthTest: false })
    );
    dot.renderOrder = 31;

    const miniAxes = createBlenderAxisGizmo(0.28, 0.035);
    this.cursorGroup.add(this.cursorRing, dot, miniAxes);
  }

  private updatePlaneGuideTransform(): void {
    // GridHelper naturally lies on XZ plane (y = 0)
    if (this.planeAxis === 'xy') {
      this.drawPlaneGrid.rotation.set(Math.PI / 2, 0, 0);
      this.drawPlaneGrid.position.set(0, 0.5, this.planeDepth);
      this.drawPlaneFrame.rotation.set(Math.PI / 2, 0, 0);
      this.drawPlaneFrame.position.set(0, 0.5, this.planeDepth);
    } else if (this.planeAxis === 'xz') {
      this.drawPlaneGrid.rotation.set(0, 0, 0);
      this.drawPlaneGrid.position.set(0, this.planeDepth, 0);
      this.drawPlaneFrame.rotation.set(0, 0, 0);
      this.drawPlaneFrame.position.set(0, this.planeDepth, 0);
    } else {
      // yz
      this.drawPlaneGrid.rotation.set(0, 0, Math.PI / 2);
      this.drawPlaneGrid.position.set(this.planeDepth, 0.5, 0);
      this.drawPlaneFrame.rotation.set(0, 0, Math.PI / 2);
      this.drawPlaneFrame.position.set(this.planeDepth, 0.5, 0);
    }
  }

  public setStudioGuideConfig(
    open: boolean,
    planeAxis: HandDrawPlaneAxis,
    planeDepth: number
  ): void {
    this.studioOpen = open;
    this.planeAxis = planeAxis;
    this.planeDepth = planeDepth;
    this.axesGuideGroup.visible = open && !this.passthroughMode;
    if (!open) {
      this.cursorGroup.visible = false;
      this.clearPreview();
    }
    this.updatePlaneGuideTransform();
  }

  public setPassthroughMode(enabled: boolean): void {
    this.passthroughMode = enabled;
    this.axesGuideGroup.visible = this.studioOpen && !enabled;
    if (enabled) {
      this.selectedGizmo.visible = false;
    }
  }

  public pickObjectAtNdc(
    ndcX: number,
    ndcY: number,
    camera: THREE.Camera
  ): string | null {
    if (this.interactableMeshes.length === 0) return null;
    _ndc.set(ndcX, ndcY);
    _raycaster.setFromCamera(_ndc, camera);
    const hits = _raycaster.intersectObjects(this.interactableMeshes, false);
    if (hits.length === 0) return null;
    const drawnId = hits[0].object.userData?.drawnId;
    return typeof drawnId === 'string' ? drawnId : null;
  }

  public projectNdcToDrawPlane(
    ndcX: number,
    ndcY: number,
    camera: THREE.Camera
  ): Vec3Tuple | null {
    _ndc.set(ndcX, ndcY);
    _raycaster.setFromCamera(_ndc, camera);

    if (this.planeAxis === 'xy') {
      _planeNormal.set(0, 0, 1);
      _planePoint.set(0, 0.5, this.planeDepth);
    } else if (this.planeAxis === 'xz') {
      _planeNormal.set(0, 1, 0);
      _planePoint.set(0, this.planeDepth, 0);
    } else {
      _planeNormal.set(1, 0, 0);
      _planePoint.set(this.planeDepth, 0.5, 0);
    }
    _plane.setFromNormalAndCoplanarPoint(_planeNormal, _planePoint);

    const intersected = _raycaster.ray.intersectPlane(_plane, _hit);
    if (!intersected) return null;
    // Clamp within a generous 3D studio arena
    return [
      Math.max(-5.5, Math.min(5.5, Math.round(_hit.x * 1000) / 1000)),
      Math.max(-1.6, Math.min(4.8, Math.round(_hit.y * 1000) / 1000)),
      Math.max(-5.5, Math.min(5.5, Math.round(_hit.z * 1000) / 1000)),
    ];
  }

  public setCursorWorldPosition(
    pos: Vec3Tuple | null,
    isDrawing: boolean,
    colorHex = '#38bdf8'
  ): void {
    if (!pos || !this.studioOpen) {
      this.cursorGroup.visible = false;
      return;
    }
    this.cursorGroup.visible = true;
    this.cursorGroup.position.set(pos[0], pos[1], pos[2]);
    const ringMat = this.cursorRing.material as THREE.MeshBasicMaterial;
    ringMat.color.set(isDrawing ? '#f59e0b' : colorHex);
    const scale = isDrawing ? 1.28 : 1.0;
    this.cursorRing.scale.setScalar(scale);
  }

  private addAxisSnapGuideLine(
    targetGroup: THREE.Group,
    origin: Vec3Tuple,
    lockedAxis: 'x' | 'y' | 'z' | null | undefined
  ): void {
    if (!lockedAxis) return;
    const span = 5.5;
    const p1 = new THREE.Vector3(origin[0], origin[1], origin[2]);
    const p2 = new THREE.Vector3(origin[0], origin[1], origin[2]);
    const color = lockedAxis === 'x' ? 0xef4444 : lockedAxis === 'y' ? 0x22c55e : 0x3b82f6;
    if (lockedAxis === 'x') {
      p1.x -= span;
      p2.x += span;
    } else if (lockedAxis === 'y') {
      p1.y -= span;
      p2.y += span;
    } else {
      p1.z -= span;
      p2.z += span;
    }
    const geo = new THREE.BufferGeometry().setFromPoints([p1, p2]);
    const mat = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9,
      depthTest: false,
    });
    const line = new THREE.Line(geo, mat);
    line.renderOrder = 30;
    targetGroup.add(line);
  }

  public updateLiveStrokePreview(
    points: readonly Vec3Tuple[],
    colorHex: string,
    radius = 0.055,
    lockedAxis?: 'x' | 'y' | 'z' | null
  ): void {
    this.clearPreview();
    if (points.length < 2) return;
    const vecs = points.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
    const curve = new THREE.CatmullRomCurve3(vecs);
    const segs = Math.min(96, Math.max(12, vecs.length * 3));
    const geo = new THREE.TubeGeometry(curve, segs, radius, 10, false);
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(colorHex),
      emissive: new THREE.Color(colorHex),
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.2,
    });
    this.previewGroup.add(new THREE.Mesh(geo, mat));
    this.addAxisSnapGuideLine(this.previewGroup, points[0], lockedAxis);
  }

  public updateSecondaryStrokePreview(
    points: readonly Vec3Tuple[],
    colorHex: string,
    radius = 0.055,
    lockedAxis?: 'x' | 'y' | 'z' | null
  ): void {
    this.clearSecondaryPreview();
    if (points.length < 2) return;
    const vecs = points.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
    const curve = new THREE.CatmullRomCurve3(vecs);
    const segs = Math.min(96, Math.max(12, vecs.length * 3));
    const geo = new THREE.TubeGeometry(curve, segs, radius, 10, false);
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(colorHex),
      emissive: new THREE.Color(colorHex),
      emissiveIntensity: 0.55,
      roughness: 0.22,
      metalness: 0.25,
    });
    this.secondaryPreviewGroup.add(new THREE.Mesh(geo, mat));
    this.addAxisSnapGuideLine(this.secondaryPreviewGroup, points[0], lockedAxis);
  }

  public updateLiveShapePreview(
    shape: Exclude<HandDrawPrimitiveType, 'line3d'>,
    start: Vec3Tuple,
    end: Vec3Tuple,
    colorHex: string,
    lockedAxis?: 'x' | 'y' | 'z' | null
  ): void {
    this.clearPreview();
    const cx = (start[0] + end[0]) * 0.5;
    const cy = (start[1] + end[1]) * 0.5;
    const cz = (start[2] + end[2]) * 0.5;
    const span = Math.max(
      0.28,
      Math.hypot(end[0] - start[0], end[1] - start[1], end[2] - start[2])
    );
    const meshGroup = buildPrimitiveMeshGroup({
      shape,
      color: colorHex,
      finish: 'neon',
      wireframe: true,
      isSelected: false,
      drawnId: '__preview__',
    });
    meshGroup.position.set(cx, cy, cz);
    if (shape === 'square') {
      meshGroup.scale.set(
        Math.max(0.35, Math.abs(end[0] - start[0]) || span),
        0.08,
        Math.max(0.35, Math.abs(end[1] - start[1]) || span)
      );
    } else {
      meshGroup.scale.setScalar(Math.min(3.0, span * 0.85));
    }
    this.previewGroup.add(meshGroup);
    this.addAxisSnapGuideLine(this.previewGroup, start, lockedAxis);
  }

  public clearPreview(): void {
    while (this.previewGroup.children.length > 0) {
      const ch = this.previewGroup.children[0];
      this.previewGroup.remove(ch);
      disposeObject3D(ch);
    }
  }

  public clearSecondaryPreview(): void {
    while (this.secondaryPreviewGroup.children.length > 0) {
      const ch = this.secondaryPreviewGroup.children[0];
      this.secondaryPreviewGroup.remove(ch);
      disposeObject3D(ch);
    }
  }

  public syncObjects(
    objects: readonly DrawnObject3D[],
    selectedIds: readonly string[]
  ): void {
    while (this.objectsGroup.children.length > 0) {
      const ch = this.objectsGroup.children[0];
      this.objectsGroup.remove(ch);
      disposeObject3D(ch);
    }
    this.interactableMeshes = [];
    this.objectGroups.clear();
    this.animatedShaderMaterials = [];
    this.lastSyncedObjects = [...objects];
    this.lastSelectedIds = [...selectedIds];

    const selectedSet = new Set(selectedIds);
    let primarySelectedGroup: THREE.Group | null = null;

    for (const obj of objects) {
      const isSelected = selectedSet.has(obj.id);
      const container = new THREE.Group();
      container.name = obj.name;
      const uScale =
        typeof obj.uniformScale === 'number' && Number.isFinite(obj.uniformScale)
          ? Math.max(0.25, Math.min(3, obj.uniformScale))
          : 1;
      container.userData = {
        drawnId: obj.id,
        baseScale: [obj.scale[0], obj.scale[1], obj.scale[2]] as Vec3Tuple,
        uniformScale: uScale,
      };
      container.position.set(obj.position[0], obj.position[1], obj.position[2]);
      container.rotation.set(obj.rotation[0], obj.rotation[1], obj.rotation[2]);
      container.scale.set(
        obj.scale[0] * uScale,
        obj.scale[1] * uScale,
        obj.scale[2] * uScale
      );

      const applyCutawayIfNeeded = (grp: THREE.Group, cutaway?: boolean) => {
        if (!cutaway) return;
        grp.traverse((node) => {
          if (node instanceof THREE.Mesh && !node.userData?.isEdgeOverlay) {
            const mod = (m: THREE.Material) => {
              m.transparent = true;
              m.opacity = Math.min(m.opacity, 0.3);
              m.depthWrite = false;
            };
            if (Array.isArray(node.material)) node.material.forEach(mod);
            else if (node.material) mod(node.material);
          }
        });
      };

      if (obj.shape === 'merged' && obj.children && obj.children.length > 0) {
        for (const ch of obj.children as DrawnPrimitiveChild[]) {
          let childMeshGroup: THREE.Group;
          if (ch.shape === 'image3d' && ch.image3d) {
            childMeshGroup = buildImageTo3DMeshGroup({
              image3d: ch.image3d,
              color: ch.color,
              finish: ch.finish,
              holoShader: ch.holoShader ?? obj.holoShader,
              emissiveIntensity: ch.emissiveIntensity ?? obj.emissiveIntensity,
              wireframe: ch.wireframe ?? obj.wireframe,
              isSelected,
              drawnId: obj.id,
              translucentCutaway: ch.translucentCutaway,
            });
          } else if (ch.shape === 'externalModel' && ch.externalModel) {
            childMeshGroup = buildExternalModelGroup({
              externalModel: ch.externalModel,
              color: ch.color,
              wireframe: ch.wireframe ?? obj.wireframe,
              isSelected,
              drawnId: obj.id,
              translucentCutaway: ch.translucentCutaway,
            });
          } else {
            childMeshGroup = buildPrimitiveMeshGroup({
              shape:
                ch.shape === 'image3d' || ch.shape === 'externalModel'
                  ? 'box'
                  : ch.shape,
              color: ch.color,
              finish: ch.finish,
              pbrTextureId: ch.pbrTextureId ?? obj.pbrTextureId,
              materialPreset: ch.materialPreset ?? obj.materialPreset,
              holoShader: ch.holoShader ?? obj.holoShader,
              emissiveIntensity: ch.emissiveIntensity ?? obj.emissiveIntensity,
              wireframe: ch.wireframe ?? obj.wireframe,
              linePoints: ch.linePoints,
              lineRadius: ch.lineRadius,
              isSelected,
              drawnId: obj.id,
              objectName: ch.name,
              pcbVariant: ch.pcbVariant ?? obj.pcbVariant,
              subdivideForCornerDeform: hasActiveCornerDeforms(obj.cornerDeforms),
              textures: this.textures,
              shaderCollector: this.animatedShaderMaterials,
            });
            applyCutawayIfNeeded(childMeshGroup, ch.translucentCutaway);
          }
          childMeshGroup.userData = {
            ...childMeshGroup.userData,
            childShape: ch.shape,
            childId: ch.id,
            translucentCutaway: Boolean(ch.translucentCutaway),
          };
          childMeshGroup.position.set(ch.position[0], ch.position[1], ch.position[2]);
          childMeshGroup.rotation.set(ch.rotation[0], ch.rotation[1], ch.rotation[2]);
          childMeshGroup.scale.set(ch.scale[0], ch.scale[1], ch.scale[2]);
          container.add(childMeshGroup);
        }
      } else if (obj.shape === 'image3d' && obj.image3d) {
        const imgGroup = buildImageTo3DMeshGroup({
          image3d: obj.image3d,
          color: obj.color,
          finish: obj.finish,
          holoShader: obj.holoShader,
          emissiveIntensity: obj.emissiveIntensity,
          wireframe: obj.wireframe,
          isSelected,
          drawnId: obj.id,
        });
        container.add(imgGroup);
      } else if (obj.shape === 'externalModel' && obj.externalModel) {
        const extGroup = buildExternalModelGroup({
          externalModel: obj.externalModel,
          color: obj.color,
          wireframe: obj.wireframe,
          isSelected,
          drawnId: obj.id,
        });
        container.add(extGroup);
      } else if (
        obj.archetype === 'iron_man' ||
        /iron\s*man|mark\s*(vi|6)/i.test(obj.name)
      ) {
        const imGroup = buildIronManMarkVIRig({
          drawnId: obj.id,
          wireframe: Boolean(obj.wireframe),
          isSelected,
          showSkeleton: obj.showSkeleton,
          rigAction: obj.rigAction ?? 'idle',
        });
        container.add(imGroup);
      } else if (
        obj.archetype === 'tire' ||
        /(performance\s*)?car\s*t(i|y)re/i.test(obj.name)
      ) {
        const tireGroup = buildDetailedCarTireGroup({
          drawnId: obj.id,
          wireframe: Boolean(obj.wireframe),
          isSelected,
        });
        container.add(tireGroup);
      } else if (obj.archetype === 'car') {
        const carGroup = buildPrecisionSportsCarGroup({
          drawnId: obj.id,
          color: obj.color,
          wireframe: Boolean(obj.wireframe),
          isSelected,
          sharpEdges: obj.sharpEdges,
        });
        container.add(carGroup);
      } else if (obj.archetype === 'lorry') {
        const lorryGroup = buildPrecisionLorryGroup({
          drawnId: obj.id,
          color: obj.color,
          wireframe: Boolean(obj.wireframe),
          isSelected,
          sharpEdges: obj.sharpEdges,
        });
        container.add(lorryGroup);
      } else if (obj.archetype === 'house') {
        const houseGroup = buildPrecisionHouseGroup({
          drawnId: obj.id,
          color: obj.color,
          wireframe: Boolean(obj.wireframe),
          isSelected,
          hasInteriorFan: obj.hasInteriorFan,
          roofSeparated: obj.roofSeparated,
          sharpEdges: obj.sharpEdges,
        });
        container.add(houseGroup);
      } else {
        const primitiveGroup = buildPrimitiveMeshGroup({
          shape:
            obj.shape === 'merged' ||
            obj.shape === 'image3d' ||
            obj.shape === 'externalModel'
              ? 'box'
              : obj.shape,
          color: obj.color,
          finish: obj.finish,
          pbrTextureId: obj.pbrTextureId,
          materialPreset: obj.materialPreset,
          holoShader: obj.holoShader,
          emissiveIntensity: obj.emissiveIntensity,
          wireframe: obj.wireframe,
          linePoints: obj.linePoints,
          lineRadius: obj.lineRadius,
          isSelected,
          drawnId: obj.id,
          objectName: obj.name,
          pcbVariant: obj.pcbVariant,
          subdivideForCornerDeform: hasActiveCornerDeforms(obj.cornerDeforms),
          textures: this.textures,
          shaderCollector: this.animatedShaderMaterials,
        });
        container.add(primitiveGroup);
      }

      // Apply localized Per-Corner Bend / Pull / Chamfer Deforms (only bends the edited corner!)
      if (hasActiveCornerDeforms(obj.cornerDeforms)) {
        const deforms = obj.cornerDeforms as CornerDeformTuple;
        const cBox = new THREE.Box3().setFromObject(container);
        const cSize = new THREE.Vector3();
        cBox.getSize(cSize);
        const halfSize: Vec3Tuple = [
          Math.max(0.25, cSize.x * 0.5),
          Math.max(0.25, cSize.y * 0.5),
          Math.max(0.25, cSize.z * 0.5),
        ];
        container.traverse((node) => {
          if (node instanceof THREE.Mesh && node.geometry instanceof THREE.BufferGeometry && !node.userData?.isEdgeOverlay) {
            const posAttr = node.geometry.attributes.position;
            if (!posAttr) return;
            for (let vi = 0; vi < posAttr.count; vi++) {
              const [dx, dy, dz] = deformVertexByCorners(
                posAttr.getX(vi),
                posAttr.getY(vi),
                posAttr.getZ(vi),
                halfSize,
                deforms
              );
              posAttr.setXYZ(vi, dx, dy, dz);
            }
            posAttr.needsUpdate = true;
            node.geometry.computeVertexNormals();
            node.geometry.computeBoundingSphere();
          }
        });
      }

      // Apply exact-degree 3D bend deformation (left/right or up/down) to any shape or 3D line!
      if (typeof obj.bendAngleDeg === 'number' && Math.abs(obj.bendAngleDeg) >= 0.5) {
        const bendAxis = obj.bendAxis ?? 'y';
        const bbox = new THREE.Box3().setFromObject(container);
        const sz = new THREE.Vector3();
        bbox.getSize(sz);
        const span = Math.max(0.6, bendAxis === 'y' ? sz.x : sz.y);
        container.traverse((node) => {
          if (node instanceof THREE.Mesh && node.geometry instanceof THREE.BufferGeometry) {
            const posAttr = node.geometry.attributes.position;
            if (!posAttr) return;
            for (let vi = 0; vi < posAttr.count; vi++) {
              const [bx, by, bz] = bendPointByDegrees(
                posAttr.getX(vi),
                posAttr.getY(vi),
                posAttr.getZ(vi),
                obj.bendAngleDeg!,
                span,
                bendAxis
              );
              posAttr.setXYZ(vi, bx, by, bz);
            }
            posAttr.needsUpdate = true;
            node.geometry.computeVertexNormals();
            node.geometry.computeBoundingSphere();
          }
        });
      }

      // Attach Pro Multi-Grid Wireframe Topology Overlay when enabled
      if (obj.showProGrid && !obj.wireframe) {
        attachProTopologyOverlay(container, obj.color);
      }

      // Attach 3D Surface Label Text Decal onto object face when surfaceText is present
      if (obj.surfaceText && obj.surfaceText.trim().length > 0) {
        const localBox = new THREE.Box3().setFromObject(container);
        const localSize = new THREE.Vector3();
        const localCenter = new THREE.Vector3();
        localBox.getSize(localSize);
        localBox.getCenter(localCenter);
        if (!localBox.isEmpty()) {
          const textMesh = createSurfaceTextDecalMesh(
            obj.surfaceText.trim(),
            obj.surfaceTextColor ?? '#f8fafc',
            obj.surfaceTextScale ?? 1,
            localSize,
            localCenter,
            obj.id
          );
          container.add(textMesh);
        }
      }

      if (obj.circuitPin) {
        container.userData.circuitPin = obj.circuitPin.toUpperCase();
      }

      container.traverse((node) => {
        if (node instanceof THREE.Mesh && !node.userData?.isEdgeOverlay) {
          this.interactableMeshes.push(node);
        }
      });

      this.objectsGroup.add(container);
      this.objectGroups.set(obj.id, container);

      if (selectedIds.length > 0 && obj.id === selectedIds[selectedIds.length - 1]) {
        primarySelectedGroup = container;
      }
    }

    if (primarySelectedGroup && this.studioOpen && !this.passthroughMode) {
      this.selectedGizmo.visible = true;
      this.selectedGizmo.position.copy(primarySelectedGroup.position);
    } else {
      this.selectedGizmo.visible = false;
    }

    // Initialize uTime on newly created shader materials so transitions stay smooth
    for (const mat of this.animatedShaderMaterials) {
      if (mat.uniforms.uTime) {
        mat.uniforms.uTime.value = this.shaderElapsedTime;
      }
    }

    this.rebuildHoverHighlight();
    this.rebuildSpatialMarkers();
    this.rebuildSizeMeasureOverlay();
  }

  public setSizeMeasureConfig(visible: boolean, unit: MeasurementUnit): void {
    this.sizeMeasureVisible = visible;
    this.measurementUnit = unit;
    this.rebuildSizeMeasureOverlay();
  }

  private clearSizeMeasureOverlay(): void {
    while (this.sizeMeasureGroup.children.length > 0) {
      const ch = this.sizeMeasureGroup.children[0];
      this.sizeMeasureGroup.remove(ch);
      ch.traverse((node) => {
        if (node instanceof THREE.Sprite) {
          const sMat = node.material as THREE.SpriteMaterial;
          sMat.map?.dispose();
          sMat.dispose();
        }
      });
      disposeObject3D(ch);
    }
    this.sizeMeasureGroup.visible = false;
  }

  private createDimensionBadgeSprite(
    text: string,
    accentHex: string
  ): THREE.Sprite {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 76;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = 'rgba(7, 14, 28, 0.94)';
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(6, 6, 244, 64, 14);
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 30px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = accentHex;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 39);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;

    const material = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      fog: false,
    });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(0.68, 0.2, 1);
    sprite.renderOrder = 36;
    return sprite;
  }

  private rebuildSizeMeasureOverlay(): void {
    this.clearSizeMeasureOverlay();
    if (!this.sizeMeasureVisible || this.lastSelectedIds.length === 0) {
      return;
    }

    const primaryId = this.lastSelectedIds[this.lastSelectedIds.length - 1];
    const obj = this.lastSyncedObjects.find((o) => o.id === primaryId);
    const group = this.objectGroups.get(primaryId);
    if (!obj || !group) return;

    group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(group);
    if (box.isEmpty()) return;

    const min = box.min;
    const max = box.max;
    const pad = 0.14;
    const tick = 0.065;
    const dims = computeObjectMeasurements(obj, this.measurementUnit);

    const addCaliper = (
      a: THREE.Vector3,
      b: THREE.Vector3,
      tickAxis: THREE.Vector3,
      colorHex: number,
      accentCss: string,
      label: string
    ) => {
      const mat = new THREE.LineBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.95,
        depthTest: false,
        depthWrite: false,
      });
      const mainGeo = new THREE.BufferGeometry().setFromPoints([a, b]);
      const mainLine = new THREE.Line(mainGeo, mat);
      mainLine.renderOrder = 35;
      this.sizeMeasureGroup.add(mainLine);

      const tA1 = a.clone().addScaledVector(tickAxis, -tick);
      const tA2 = a.clone().addScaledVector(tickAxis, tick);
      const tB1 = b.clone().addScaledVector(tickAxis, -tick);
      const tB2 = b.clone().addScaledVector(tickAxis, tick);
      const tickLineA = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([tA1, tA2]),
        mat
      );
      const tickLineB = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([tB1, tB2]),
        mat
      );
      tickLineA.renderOrder = 35;
      tickLineB.renderOrder = 35;
      this.sizeMeasureGroup.add(tickLineA, tickLineB);

      const mid = a.clone().lerp(b, 0.5).addScaledVector(tickAxis, 0.14);
      const badge = this.createDimensionBadgeSprite(label, accentCss);
      badge.position.copy(mid);
      this.sizeMeasureGroup.add(badge);
    };

    // Subtle wireframe bounding cage around selected shape
    const boxHelper = new THREE.Box3Helper(box, new THREE.Color(0x38bdf8));
    const bhMat = boxHelper.material as THREE.LineBasicMaterial;
    bhMat.transparent = true;
    bhMat.opacity = 0.35;
    bhMat.depthWrite = false;
    boxHelper.renderOrder = 34;
    this.sizeMeasureGroup.add(boxHelper);

    // Width (X) caliper along front-bottom edge
    addCaliper(
      new THREE.Vector3(min.x, min.y - pad, max.z + pad),
      new THREE.Vector3(max.x, min.y - pad, max.z + pad),
      new THREE.Vector3(0, -1, 0),
      0xf87171,
      '#fca5a5',
      `W ${dims.widthLabel}`
    );

    // Height (Y) caliper along right-front edge
    addCaliper(
      new THREE.Vector3(max.x + pad, min.y, max.z + pad),
      new THREE.Vector3(max.x + pad, max.y, max.z + pad),
      new THREE.Vector3(1, 0, 0),
      0x4ade80,
      '#86efac',
      `H ${dims.heightLabel}`
    );

    // Depth (Z) caliper along left-bottom edge
    addCaliper(
      new THREE.Vector3(min.x - pad, min.y - pad, min.z),
      new THREE.Vector3(min.x - pad, min.y - pad, max.z),
      new THREE.Vector3(-1, 0, 0),
      0x60a5fa,
      '#93c5fd',
      `D ${dims.depthLabel}`
    );

    this.sizeMeasureGroup.visible = true;
  }

  public setHoveredObjectId(id: string | null): void {
    if (this.hoveredObjectId === id) return;
    this.hoveredObjectId = id;
    this.rebuildHoverHighlight();
  }

  private rebuildHoverHighlight(): void {
    this.hoverHighlightGroup.clear();
    if (!this.hoveredObjectId) {
      this.hoverHighlightGroup.visible = false;
      return;
    }
    const container = this.objectGroups.get(this.hoveredObjectId);
    if (!container) {
      this.hoverHighlightGroup.visible = false;
      return;
    }

    container.updateWorldMatrix(true, true);
    const inflateMatrix = new THREE.Matrix4().makeScale(1.018, 1.018, 1.018);

    container.traverse((node) => {
      if (node instanceof THREE.Mesh && !node.userData?.isEdgeOverlay && node.geometry) {
        const wireOverlay = new THREE.Mesh(node.geometry, this.hoverWireframeMat);
        wireOverlay.matrixAutoUpdate = false;
        wireOverlay.matrix.copy(node.matrixWorld).multiply(inflateMatrix);
        wireOverlay.renderOrder = 25;
        wireOverlay.userData = { isHoverHighlight: true };
        this.hoverHighlightGroup.add(wireOverlay);
      }
    });

    this.hoverHighlightGroup.visible = this.hoverHighlightGroup.children.length > 0;
  }

  public getInteractableMeshes(): THREE.Object3D[] {
    return this.interactableMeshes;
  }

  public getObjectPosition(id: string): Vec3Tuple | null {
    const grp = this.objectGroups.get(id);
    if (!grp) return null;
    return [
      Number(grp.position.x.toFixed(3)),
      Number(grp.position.y.toFixed(3)),
      Number(grp.position.z.toFixed(3)),
    ];
  }

  public setObjectPositionImmediate(id: string, position: Vec3Tuple): boolean {
    const grp = this.objectGroups.get(id);
    if (!grp) return false;
    grp.position.set(position[0], position[1], position[2]);
    grp.updateWorldMatrix(true, true);
    return true;
  }

  public getObjectRotation(id: string): Vec3Tuple | null {
    const grp = this.objectGroups.get(id);
    if (!grp) return null;
    return [
      Number(grp.rotation.x.toFixed(4)),
      Number(grp.rotation.y.toFixed(4)),
      Number(grp.rotation.z.toFixed(4)),
    ];
  }

  public setObjectRotationImmediate(id: string, rotation: Vec3Tuple): boolean {
    const grp = this.objectGroups.get(id);
    if (!grp) return false;
    grp.rotation.set(rotation[0], rotation[1], rotation[2]);
    grp.updateWorldMatrix(true, true);
    return true;
  }

  public getObjectUniformScale(id: string): number | null {
    const grp = this.objectGroups.get(id);
    if (!grp) return null;
    const u = grp.userData?.uniformScale;
    return typeof u === 'number' && Number.isFinite(u) ? u : 1;
  }

  public setObjectUniformScaleImmediate(id: string, uniformScale: number): boolean {
    const grp = this.objectGroups.get(id);
    if (!grp) return false;
    const clamped = Math.max(0.25, Math.min(3, Number(uniformScale.toFixed(3))));
    const base = (grp.userData?.baseScale as Vec3Tuple | undefined) ?? [1, 1, 1];
    grp.userData.uniformScale = clamped;
    grp.scale.set(base[0] * clamped, base[1] * clamped, base[2] * clamped);
    grp.updateWorldMatrix(true, true);
    return true;
  }

  public getObjectsRoot(): THREE.Group {
    return this.objectsGroup;
  }

  public getPrimarySelectedScreenBounds(
    camera: THREE.Camera,
    viewportWidth: number,
    viewportHeight: number
  ): SelectedObjectScreenBounds | null {
    if (this.lastSelectedIds.length === 0 || viewportWidth < 10 || viewportHeight < 10) {
      return null;
    }
    const primaryId = this.lastSelectedIds[this.lastSelectedIds.length - 1];
    const grp = this.objectGroups.get(primaryId);
    if (!grp) return null;

    grp.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(grp);
    if (box.isEmpty()) return null;

    // Project all 8 bounding corners to screen space and derive clean 2D [TL, TR, BR, BL] bounds
    const pts = [
      new THREE.Vector3(box.min.x, box.min.y, box.min.z),
      new THREE.Vector3(box.min.x, box.min.y, box.max.z),
      new THREE.Vector3(box.min.x, box.max.y, box.min.z),
      new THREE.Vector3(box.min.x, box.max.y, box.max.z),
      new THREE.Vector3(box.max.x, box.min.y, box.min.z),
      new THREE.Vector3(box.max.x, box.min.y, box.max.z),
      new THREE.Vector3(box.max.x, box.max.y, box.min.z),
      new THREE.Vector3(box.max.x, box.max.y, box.max.z),
    ];

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let visible = false;

    for (const p of pts) {
      p.project(camera);
      if (p.z >= -1 && p.z <= 1) visible = true;
      const sx = (p.x * 0.5 + 0.5) * viewportWidth;
      const sy = (-p.y * 0.5 + 0.5) * viewportHeight;
      if (sx < minX) minX = sx;
      if (sx > maxX) maxX = sx;
      if (sy < minY) minY = sy;
      if (sy > maxY) maxY = sy;
    }

    if (!visible || !Number.isFinite(minX) || !Number.isFinite(maxX)) return null;

    const pad = 12;
    const left = Math.max(8, minX - pad);
    const top = Math.max(48, minY - pad);
    const right = Math.min(viewportWidth - 8, maxX + pad);
    const bottom = Math.min(viewportHeight - 8, maxY + pad);
    if (right - left < 24 || bottom - top < 24) return null;

    const corners: [ScreenPoint2D, ScreenPoint2D, ScreenPoint2D, ScreenPoint2D] = [
      { x: left, y: top },
      { x: right, y: top },
      { x: right, y: bottom },
      { x: left, y: bottom },
    ];

    return {
      targetType: 'drawn',
      targetId: primaryId,
      name: String(grp.userData?.objectName || 'Selected Object'),
      corners,
      center: { x: (left + right) * 0.5, y: (top + bottom) * 0.5 },
      widthPx: right - left,
      heightPx: bottom - top,
      visible: true,
    };
  }

  public update(camera: THREE.Camera, dt = 0.016, hudDt = dt): void {
    const clampedDt = Math.min(0.05, Math.max(0, dt));
    const fadeDt = Math.min(0.22, Math.max(0, hudDt));
    this.shaderElapsedTime += clampedDt;
    if (this.cursorGroup.visible) {
      this.cursorRing.lookAt(camera.position);
    }

    // Smooth Iron Man HUD fade-in / fade-out transition for 3D Coordinate Grid & XYZ markers
    if (this.coordGridFade !== this.coordGridTargetFade) {
      this.coordGridFade = stepCoordGridFade(
        this.coordGridFade,
        this.coordGridTargetFade,
        fadeDt,
        0.36
      );
      this.applyCoordinateGridVisualState();
      if (this.coordGridFade <= 0.001 && this.coordGridTargetFade === 0) {
        this.coordGridFade = 0;
        this.coordGridGroup.visible = false;
        this.spatialMarkersGroup.visible = false;
        this.clearSpatialMarkers();
      }
    }

    if (this.objectsGroup.children.length > 0) {
      this.textures.neonAlbedo.offset.y =
        (this.textures.neonAlbedo.offset.y + clampedDt * 0.22) % 1;
      this.textures.neonEmissive.offset.y = this.textures.neonAlbedo.offset.y;
      this.textures.holoGridAlbedo.offset.x =
        (this.textures.holoGridAlbedo.offset.x + clampedDt * 0.08) % 1;
      this.textures.holoGridEmissive.offset.x =
        this.textures.holoGridAlbedo.offset.x;

      for (const mat of this.animatedShaderMaterials) {
        if (mat.uniforms.uTime) {
          mat.uniforms.uTime.value = this.shaderElapsedTime;
        }
      }

      // Update articulated skeletal rigs (Iron Man Mark VI & humanoids)
      updateSkeletalRigsInGroup(
        this.objectsGroup,
        (drawnId) => {
          const found = this.lastSyncedObjects.find((o) => o.id === drawnId);
          return found
            ? { rigAction: found.rigAction, showSkeleton: found.showSkeleton }
            : undefined;
        },
        this.shaderElapsedTime
      );

      // Update precision vehicle wheels, liftable house roof & interior ceiling fan
      updatePrecisionAssembliesInGroup(
        this.objectsGroup,
        (drawnId) => {
          const found = this.lastSyncedObjects.find((o) => o.id === drawnId);
          return found
            ? {
                roofSeparated: found.roofSeparated,
                fanSpinSpeed: found.fanSpinSpeed,
                smartActionMode: found.smartAction?.mode,
              }
            : undefined;
        },
        this.shaderElapsedTime
      );
    }
  }

  public updateSmartAction(action: SmartActionState, dt: number): void {
    if (action.mode === 'none' || this.objectsGroup.children.length === 0) return;
    const step = Math.min(0.05, Math.max(0, dt)) * Math.max(0.25, action.speed || 1);
    for (const grp of this.objectsGroup.children) {
      const nameLower = (grp.name || '').toLowerCase();
      if (action.mode === 'orbit_360') {
        grp.rotation.y += step * 1.35;
      } else if (action.mode === 'hover_float') {
        const baseObj = this.lastSyncedObjects.find((o) => o.id === grp.userData?.drawnId);
        const baseY = baseObj ? baseObj.position[1] : 0;
        grp.position.y = baseY + Math.sin(this.shaderElapsedTime * 2.4) * 0.22;
      } else if (action.mode === 'fan_spin') {
        // Spin fan child inside a merged House+Fan, or spin the fan object itself
        let spunChild = false;
        for (const ch of grp.children) {
          const cs = String(ch.userData?.childShape || '').toLowerCase();
          if (cs.includes('turbine') || cs.includes('propeller') || (!ch.userData?.translucentCutaway && grp.children.length > 1 && nameLower.includes('fan'))) {
            ch.rotation.y += step * 8.5;
            spunChild = true;
          }
        }
        if (!spunChild) {
          grp.rotation.y += step * 7.5;
        }
      } else if (action.mode === 'motor_rev') {
        let revvedChild = false;
        for (const ch of grp.children) {
          if (!ch.userData?.translucentCutaway && grp.children.length > 1) {
            ch.rotation.z += step * 11.0;
            revvedChild = true;
          }
        }
        if (!revvedChild) {
          grp.rotation.z += step * 9.5;
        }
      } else if (action.mode === 'car_drive') {
        const baseObj = this.lastSyncedObjects.find((o) => o.id === grp.userData?.drawnId);
        const baseY = baseObj ? baseObj.position[1] : 0;
        grp.position.y = baseY + Math.sin(this.shaderElapsedTime * 16) * 0.025;
      }
    }
  }

  public setElectronicsPinStates(pinStates: Record<string, boolean>): void {
    for (const grp of this.objectsGroup.children) {
      const pin = grp.userData?.circuitPin as string | undefined;
      if (!pin) continue;
      const isHigh = Boolean(pinStates[pin.toUpperCase()]);
      grp.traverse((node) => {
        if (node instanceof THREE.Mesh && !node.userData?.isEdgeOverlay) {
          const mat = node.material;
          if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial) {
            mat.emissiveIntensity = isHigh ? 2.4 : 0.08;
          }
        }
      });
    }
  }

  public dispose(): void {
    this.hoverHighlightGroup.clear();
    this.hoverWireframeMat.dispose();
    this.clearSpatialMarkers();
    this.clearSizeMeasureOverlay();
    this.coordGridGroup.traverse((node) => {
      if (node instanceof THREE.Sprite) {
        const sMat = node.material as THREE.SpriteMaterial;
        sMat.map?.dispose();
        sMat.dispose();
      }
    });
    this.coordShadowTexture?.dispose();
    this.coordShadowTexture = null;
    this.coordShadowPlaneMat = null;
    this.animatedShaderMaterials = [];
    this.clearPreview();
    this.clearSecondaryPreview();
    disposeObject3D(this.rootGroup);
    this.textures.dispose();
  }
}
