import type { TripoPartSpec3D } from './rigAndPipelineLogic';
import type { Vec3Tuple } from '../types/hololab';

export type AiModelProviderId =
  | 'gemini'
  | 'ollama_qwen'
  | 'ollama_llama'
  | 'ollama_deepseek'
  | 'qwen_local';

export interface AiModelProviderSpec {
  id: AiModelProviderId;
  label: string;
  shortLabel: string;
  engineModel: string;
  localEndpoint?: string;
  description: string;
}

export const AI_MODEL_PROVIDERS: readonly AiModelProviderSpec[] = [
  {
    id: 'gemini',
    label: 'Gemini Helium (Cloud Auto-Heal)',
    shortLabel: 'Gemini',
    engineModel: 'gemini-helium',
    description: 'Fast multimodal 3D planner with automatic error diagnosis & rebuild.',
  },
  {
    id: 'ollama_qwen',
    label: 'Local Ollama · Qwen 2.5 Coder',
    shortLabel: 'Qwen Ollama',
    engineModel: 'qwen2.5-coder:7b',
    localEndpoint: 'http://localhost:11434',
    description: 'Runs Qwen 2.5 locally via Ollama (auto-falls back to Gemini if offline).',
  },
  {
    id: 'ollama_llama',
    label: 'Local Ollama · Llama 3.2',
    shortLabel: 'Llama Ollama',
    engineModel: 'llama3.2:latest',
    localEndpoint: 'http://localhost:11434',
    description: 'Runs Llama 3.2 locally via Ollama for CAD JSON blueprints.',
  },
  {
    id: 'ollama_deepseek',
    label: 'Local Ollama · DeepSeek R1',
    shortLabel: 'DeepSeek',
    engineModel: 'deepseek-r1:7b',
    localEndpoint: 'http://localhost:11434',
    description: 'Local reasoning model via Ollama for multi-part spatial planning.',
  },
  {
    id: 'qwen_local',
    label: 'Qwen 2.5 OpenAI-Compatible Local',
    shortLabel: 'Qwen Local',
    engineModel: 'qwen2.5:7b',
    localEndpoint: 'http://localhost:11434',
    description: 'Direct Qwen local endpoint for private 3D scene synthesis.',
  },
] as const;

export type ReconstructionEngineId =
  | 'tripo_sr'
  | 'instant_mesh'
  | 'trellis'
  | 'hunyuan3d'
  | 'meshy'
  | 'edge_cad'
  | 'zero123'
  | 'shap_e';

export interface ReconstructionEngineSpec {
  id: ReconstructionEngineId;
  label: string;
  strength: string;
}

export const RECONSTRUCTION_ENGINES: readonly ReconstructionEngineSpec[] = [
  { id: 'tripo_sr', label: 'TripoSR / Tripo3D', strength: 'Fast multi-part solid reconstruction' },
  { id: 'edge_cad', label: 'Sharp-Edge CAD Contour', strength: 'Sobel edge & corner-pinned sharp relief' },
  { id: 'instant_mesh', label: 'InstantMesh Normals', strength: 'Crisp multi-view surface normals' },
  { id: 'trellis', label: 'TRELLIS Structured 3D', strength: 'Structured voxel-to-mesh fidelity' },
  { id: 'hunyuan3d', label: 'Hunyuan3D 2.0', strength: 'High-detail mechanical & vehicle parts' },
  { id: 'meshy', label: 'Meshy PBR Pro', strength: 'Clearcoated metallic & painted finishes' },
  { id: 'zero123', label: 'Zero123++ Multi-View', strength: '360-degree silhouette completion' },
  { id: 'shap_e', label: 'Shap-E Latent Mesh', strength: 'Smooth organic & concept forms' },
] as const;

export interface SharpCornerPoint {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  strength: number; // 0..1
}

export interface EdgeCornerAnalysis {
  width: number;
  height: number;
  edgeMagnitudes: Float32Array; // normalized 0..1 length width*height
  corners: SharpCornerPoint[];
  edgePixelRatio: number;
}

/**
 * Pure grayscale + Sobel edge detection + local gradient-response corner pinning.
 * Preserves sharp mechanical edges, chamfers, and silhouette corners for 3D reconstruction.
 */
export function analyzeSharpEdgesAndCorners(
  rgba: Uint8ClampedArray | number[],
  width: number,
  height: number,
  cornerThreshold = 0.34,
  maxCorners = 48
): EdgeCornerAnalysis {
  const total = width * height;
  const gray = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const o = i * 4;
    gray[i] = (0.299 * rgba[o]! + 0.587 * rgba[o + 1]! + 0.114 * rgba[o + 2]!) / 255;
  }

  const gxArr = new Float32Array(total);
  const gyArr = new Float32Array(total);
  const edgeMag = new Float32Array(total);
  let maxMag = 0.0001;

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      const tl = gray[(y - 1) * width + (x - 1)]!;
      const tc = gray[(y - 1) * width + x]!;
      const tr = gray[(y - 1) * width + (x + 1)]!;
      const ml = gray[y * width + (x - 1)]!;
      const mr = gray[y * width + (x + 1)]!;
      const bl = gray[(y + 1) * width + (x - 1)]!;
      const bc = gray[(y + 1) * width + x]!;
      const br = gray[(y + 1) * width + (x + 1)]!;

      const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
      const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
      gxArr[idx] = gx;
      gyArr[idx] = gy;
      const mag = Math.hypot(gx, gy);
      edgeMag[idx] = mag;
      if (mag > maxMag) maxMag = mag;
    }
  }

  let strongEdges = 0;
  for (let i = 0; i < total; i++) {
    const norm = edgeMag[i]! / maxMag;
    edgeMag[i] = norm;
    if (norm > 0.22) strongEdges++;
  }

  // Simplified Shi-Tomasi / Harris cornerness via 3x3 structure tensor determinant / trace
  const cornerCandidates: Array<{ x: number; y: number; r: number }> = [];
  let maxResp = 0.00001;
  const stride = Math.max(1, Math.floor(Math.min(width, height) / 48));

  for (let y = 2; y < height - 2; y += stride) {
    for (let x = 2; x < width - 2; x += stride) {
      let sxx = 0;
      let syy = 0;
      let sxy = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const idx = (y + dy) * width + (x + dx);
          const gx = gxArr[idx]!;
          const gy = gyArr[idx]!;
          sxx += gx * gx;
          syy += gy * gy;
          sxy += gx * gy;
        }
      }
      const det = sxx * syy - sxy * sxy;
      const trace = sxx + syy;
      const r = trace > 0.001 ? det / trace : 0;
      if (r > maxResp) maxResp = r;
      if (r > 0.04) {
        cornerCandidates.push({ x, y, r });
      }
    }
  }

  cornerCandidates.sort((a, b) => b.r - a.r);

  const selected: SharpCornerPoint[] = [];
  const minDistSq = Math.pow(Math.min(width, height) * 0.055, 2);

  for (const c of cornerCandidates) {
    const normStrength = c.r / maxResp;
    if (normStrength < cornerThreshold) break;
    let tooClose = false;
    for (const s of selected) {
      const dx = s.x * width - c.x;
      const dy = s.y * height - c.y;
      if (dx * dx + dy * dy < minDistSq) {
        tooClose = true;
        break;
      }
    }
    if (!tooClose) {
      selected.push({
        x: Math.round((c.x / Math.max(1, width - 1)) * 1000) / 1000,
        y: Math.round((c.y / Math.max(1, height - 1)) * 1000) / 1000,
        strength: Math.round(normStrength * 1000) / 1000,
      });
      if (selected.length >= maxCorners) break;
    }
  }

  return {
    width,
    height,
    edgeMagnitudes: edgeMag,
    corners: selected,
    edgePixelRatio: Math.round((strongEdges / Math.max(1, total)) * 1000) / 1000,
  };
}

function getBoxBounds(p: TripoPartSpec3D): {
  cx: number;
  cy: number;
  cz: number;
  hx: number;
  hy: number;
  hz: number;
} {
  const pos = p.position ?? [0, 0, 0];
  const rot = p.rotation ?? [0, 0, 0];
  const scl = p.scale ?? [0.4, 0.4, 0.4];
  const sx = Math.max(0.04, Math.abs(Number.isFinite(scl[0]) ? scl[0] : 0.4) * 0.5);
  const sy = Math.max(0.04, Math.abs(Number.isFinite(scl[1]) ? scl[1] : 0.4) * 0.5);
  const sz = Math.max(0.04, Math.abs(Number.isFinite(scl[2]) ? scl[2] : 0.4) * 0.5);

  const rx = Number.isFinite(rot[0]) ? rot[0] : 0;
  const ry = Number.isFinite(rot[1]) ? rot[1] : 0;
  const rz = Number.isFinite(rot[2]) ? rot[2] : 0;

  // Rotation-aware AABB half-extents (Euler XYZ abs rotation matrix trick)
  // Prevents rotated cylinders/wheels/limbs from assembling sideways with gaps or sinking.
  let hx = sx;
  let hy = sy;
  let hz = sz;
  if (Math.abs(rx) > 0.001 || Math.abs(ry) > 0.001 || Math.abs(rz) > 0.001) {
    const cx = Math.cos(rx), sxr = Math.sin(rx);
    const cy = Math.cos(ry), syr = Math.sin(ry);
    const cz = Math.cos(rz), szr = Math.sin(rz);
    const m00 = Math.abs(cy * cz);
    const m01 = Math.abs(sxr * syr * cz - cx * szr);
    const m02 = Math.abs(cx * syr * cz + sxr * szr);
    const m10 = Math.abs(cy * szr);
    const m11 = Math.abs(sxr * syr * szr + cx * cz);
    const m12 = Math.abs(cx * syr * szr - sxr * cz);
    const m20 = Math.abs(-syr);
    const m21 = Math.abs(sxr * cy);
    const m22 = Math.abs(cx * cy);
    hx = m00 * sx + m01 * sy + m02 * sz;
    hy = m10 * sx + m11 * sy + m12 * sz;
    hz = m20 * sx + m21 * sy + m22 * sz;
  }

  return {
    cx: Number.isFinite(pos[0]) ? pos[0] : 0,
    cy: Number.isFinite(pos[1]) ? pos[1] : 0,
    cz: Number.isFinite(pos[2]) ? pos[2] : 0,
    hx: Math.max(0.04, hx),
    hy: Math.max(0.04, hy),
    hz: Math.max(0.04, hz),
  };
}

function boxesGapDistance(
  a: ReturnType<typeof getBoxBounds>,
  b: ReturnType<typeof getBoxBounds>
): { gap: number; dx: number; dy: number; dz: number } {
  const rawDx = b.cx - a.cx;
  const rawDy = b.cy - a.cy;
  const rawDz = b.cz - a.cz;

  const gx = Math.max(0, Math.abs(rawDx) - (a.hx + b.hx));
  const gy = Math.max(0, Math.abs(rawDy) - (a.hy + b.hy));
  const gz = Math.max(0, Math.abs(rawDz) - (a.hz + b.hz));
  return {
    gap: Math.hypot(gx, gy, gz),
    dx: Math.sign(rawDx) * gx,
    dy: Math.sign(rawDy) * gy,
    dz: Math.sign(rawDz) * gz,
  };
}

/**
 * Auto-Part Connectivity Solver:
 * Prevents floating/detached sub-parts on AI-generated cars, lorries, houses, and machines.
 * Uses rotation-aware bounding boxes so rotated wheels, pipes, limbs, and wings snap flush.
 */
export function snapPartsToConnectedAssembly(
  parts: readonly TripoPartSpec3D[],
  seamOverlap = 0.025
): { parts: TripoPartSpec3D[]; snappedCount: number } {
  if (parts.length <= 1) {
    return { parts: parts.map((p) => ({ ...p })), snappedCount: 0 };
  }

  const out: TripoPartSpec3D[] = parts.map((p) => ({
    ...p,
    position: [...(p.position ?? [0, 0, 0])] as Vec3Tuple,
    rotation: [...(p.rotation ?? [0, 0, 0])] as Vec3Tuple,
    scale: [...(p.scale ?? [0.4, 0.4, 0.4])] as Vec3Tuple,
  }));

  // Largest volume part acts as root core/chassis
  let rootIdx = 0;
  let bestVol = -1;
  out.forEach((p, i) => {
    const b = getBoxBounds(p);
    const vol = b.hx * b.hy * b.hz;
    if (vol > bestVol) {
      bestVol = vol;
      rootIdx = i;
    }
  });

  const connected = new Set<number>([rootIdx]);
  let snappedCount = 0;
  const r3 = (n: number) => Math.round(n * 1000) / 1000;

  while (connected.size < out.length) {
    let bestUnconnected = -1;
    let bestAnchor = -1;
    let bestDelta = { gap: Infinity, dx: 0, dy: 0, dz: 0 };

    for (let i = 0; i < out.length; i++) {
      if (connected.has(i)) continue;
      const bi = getBoxBounds(out[i]!);
      for (const j of connected) {
        const bj = getBoxBounds(out[j]!);
        const info = boxesGapDistance(bi, bj);
        if (info.gap < bestDelta.gap) {
          bestDelta = info;
          bestUnconnected = i;
          bestAnchor = j;
        }
      }
    }

    if (bestUnconnected === -1 || bestAnchor === -1) break;

    if (bestDelta.gap > 0.008) {
      const part = out[bestUnconnected]!;
      const pos = part.position ?? [0, 0, 0];
      const pull = (d: number) => {
        if (Math.abs(d) <= 0.0001) return 0;
        return d + Math.sign(d) * Math.min(seamOverlap, Math.abs(d) * 0.2 + seamOverlap * 0.5);
      };
      part.position = [
        r3(pos[0] + pull(bestDelta.dx)),
        r3(pos[1] + pull(bestDelta.dy)),
        r3(pos[2] + pull(bestDelta.dz)),
      ];
      snappedCount++;
    }

    connected.add(bestUnconnected);
  }

  return { parts: out, snappedCount };
}

/**
 * Normalizes a multi-part blueprint so its lowest vertex rests cleanly on y = 0 (ground plane)
 * and its horizontal center sits at x = 0, z = 0.
 */
export function groundAndCenterAssembly(parts: readonly TripoPartSpec3D[]): TripoPartSpec3D[] {
  if (parts.length === 0) return [];
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  for (const p of parts) {
    const b = getBoxBounds(p);
    minX = Math.min(minX, b.cx - b.hx);
    maxX = Math.max(maxX, b.cx + b.hx);
    minY = Math.min(minY, b.cy - b.hy);
    minZ = Math.min(minZ, b.cz - b.hz);
    maxZ = Math.max(maxZ, b.cz + b.hz);
  }
  const shiftX = (minX + maxX) * 0.5;
  const shiftZ = (minZ + maxZ) * 0.5;
  const r3 = (n: number) => Math.round(n * 1000) / 1000;
  return parts.map((p) => {
    const pos = p.position ?? [0, 0, 0];
    return {
      ...p,
      position: [r3(pos[0] - shiftX), r3(pos[1] - minY), r3(pos[2] - shiftZ)],
    };
  });
}
