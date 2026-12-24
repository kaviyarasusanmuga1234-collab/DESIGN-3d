import type {
  DrawnObject3D,
  ImageTo3DData,
  ImageTo3DMode,
  Vec3Tuple,
} from '../types/hololab';

export interface ImageTo3DModeSpec {
  id: ImageTo3DMode;
  label: string;
  shortLabel: string;
  description: string;
  defaultDepth: number;
  defaultRemoveBg: boolean;
}

export const IMAGE_TO_3D_MODES: readonly ImageTo3DModeSpec[] = [
  {
    id: 'sculpted_relief',
    label: '3D Sculpted Relief',
    shortLabel: 'Relief 3D',
    description: 'Solid watertight 3D relief plaque with depth-sculpted surface & PBR normal map',
    defaultDepth: 0.36,
    defaultRemoveBg: false,
  },
  {
    id: 'double_sided_3d',
    label: '3D Inflated Sculpture',
    shortLabel: 'Inflate 3D',
    description: 'Full front & back symmetrical 3D inflated form with automatic silhouette cutout',
    defaultDepth: 0.44,
    defaultRemoveBg: true,
  },
  {
    id: 'extruded_cutout',
    label: '3D Logo / Object Cutout',
    shortLabel: 'Cutout 3D',
    description: 'Removes background & extrudes crisp 3D silhouette with raised surface detail',
    defaultDepth: 0.32,
    defaultRemoveBg: true,
  },
  {
    id: 'voxel_blocks',
    label: '3D Voxel Relief Matrix',
    shortLabel: 'Voxel 3D',
    description: 'Transforms image pixels into stepped 3D full-color extruded voxel columns',
    defaultDepth: 0.42,
    defaultRemoveBg: true,
  },
  {
    id: 'lithophane',
    label: 'Holo Lithophane',
    shortLabel: 'Lithophane',
    description: 'Inverted optical depth sculpt with glowing holographic light-transmission finish',
    defaultDepth: 0.28,
    defaultRemoveBg: false,
  },
] as const;

export interface ImageTo3DSampleSpec {
  id: 'helmet_crest' | 'sports_car' | 'arc_emblem' | 'mountain_terrain';
  label: string;
  category: string;
  recommendedMode: ImageTo3DMode;
  promptHint: string;
}

export const IMAGE_TO_3D_PRESET_SAMPLES: readonly ImageTo3DSampleSpec[] = [
  {
    id: 'helmet_crest',
    label: 'Iron Helmet Crest',
    category: 'Armor',
    recommendedMode: 'double_sided_3d',
    promptHint: 'Futuristic armored cyber helmet crest with glowing visor',
  },
  {
    id: 'sports_car',
    label: 'GT Sports Car',
    category: 'Vehicle',
    recommendedMode: 'extruded_cutout',
    promptHint: 'Aerodynamic GT sports car side profile',
  },
  {
    id: 'arc_emblem',
    label: 'Arc Reactor Emblem',
    category: 'Tech',
    recommendedMode: 'sculpted_relief',
    promptHint: 'Triangular glowing energy reactor core emblem',
  },
  {
    id: 'mountain_terrain',
    label: 'Alpine Peak Terrain',
    category: 'Terrain',
    recommendedMode: 'sculpted_relief',
    promptHint: '3D topographic alpine mountain peaks and valley relief',
  },
] as const;

export interface HeightFieldOptions {
  targetCols: number;
  targetRows: number;
  invertDepth?: boolean;
  removeBackground?: boolean;
  bgThreshold?: number;
  smoothing?: number;
  mode?: ImageTo3DMode;
}

export interface ExtractedHeightField {
  cols: number;
  rows: number;
  heights: number[];
  mask: number[];
  colorsRgb: number[];
  coverageRatio: number;
  dominantColor: string;
}

export interface GeneratedMeshBuffers {
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  indices: Uint32Array;
  vertexCount: number;
  triangleCount: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function round3(v: number): number {
  return Math.round(v * 1000) / 1000;
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Pure deterministic heightmap, background cutout mask, and color grid extractor
 * from raw RGBA pixel buffers (e.g. HTML5 Canvas ImageData).
 */
export function extractImage3DHeightField(
  rgba: Uint8ClampedArray | Uint8Array,
  srcWidth: number,
  srcHeight: number,
  options: HeightFieldOptions
): ExtractedHeightField {
  const cols = clamp(Math.round(options.targetCols), 8, 128);
  const rows = clamp(Math.round(options.targetRows), 8, 128);
  const invertDepth = Boolean(options.invertDepth || options.mode === 'lithophane');
  const removeBackground = Boolean(options.removeBackground);
  const bgThreshold = clamp(options.bgThreshold ?? 0.18, 0.03, 0.6);
  const smoothing = clamp(Math.round(options.smoothing ?? 1), 0, 4);

  const safeW = Math.max(1, Math.floor(srcWidth));
  const safeH = Math.max(1, Math.floor(srcHeight));

  const sampleRgba = (sx: number, sy: number): [number, number, number, number] => {
    const x = clamp(Math.floor(sx), 0, safeW - 1);
    const y = clamp(Math.floor(sy), 0, safeH - 1);
    const idx = (y * safeW + x) * 4;
    return [
      rgba[idx] ?? 0,
      rgba[idx + 1] ?? 0,
      rgba[idx + 2] ?? 0,
      rgba[idx + 3] ?? 255,
    ];
  };

  // Estimate corner background color from 4 corners for auto background cutout
  const corners = [
    sampleRgba(0, 0),
    sampleRgba(safeW - 1, 0),
    sampleRgba(0, safeH - 1),
    sampleRgba(safeW - 1, safeH - 1),
  ];
  const cornerTransparentCount = corners.filter((c) => c[3] < 120).length;
  const useAlphaBg = cornerTransparentCount >= 2;
  let bgR = 0;
  let bgG = 0;
  let bgB = 0;
  for (const c of corners) {
    bgR += c[0];
    bgG += c[1];
    bgB += c[2];
  }
  bgR /= 4;
  bgG /= 4;
  bgB /= 4;

  const total = cols * rows;
  const rawHeights = new Float32Array(total);
  const mask = new Array<number>(total).fill(1);
  const colorsRgb = new Array<number>(total * 3).fill(0);

  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let fgCount = 0;

  for (let row = 0; row < rows; row++) {
    const v = rows > 1 ? row / (rows - 1) : 0.5;
    const sy = v * (safeH - 1);
    for (let col = 0; col < cols; col++) {
      const u = cols > 1 ? col / (cols - 1) : 0.5;
      const sx = u * (safeW - 1);
      const [r, g, b, a] = sampleRgba(sx, sy);
      const i = row * cols + col;
      colorsRgb[i * 3] = r;
      colorsRgb[i * 3 + 1] = g;
      colorsRgb[i * 3 + 2] = b;

      let active = 1;
      if (a < 70) {
        active = 0;
      } else if (removeBackground && !useAlphaBg) {
        const dr = (r - bgR) / 255;
        const dg = (g - bgG) / 255;
        const db = (b - bgB) / 255;
        const colorDist = Math.sqrt((dr * dr + dg * dg + db * db) / 3);
        if (colorDist < bgThreshold) {
          active = 0;
        }
      }
      mask[i] = active;

      // Perceptual luminance + mild chromatic presence so vivid midtones still sculpt boldly
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      const maxC = Math.max(r, g, b) / 255;
      const minC = Math.min(r, g, b) / 255;
      const sat = maxC - minC;
      let hVal = clamp(lum * 0.85 + sat * 0.25, 0, 1);
      if (invertDepth) {
        hVal = 1 - hVal;
      }

      if (active) {
        sumR += r;
        sumG += g;
        sumB += b;
        fgCount++;
        rawHeights[i] = hVal;
      } else {
        rawHeights[i] = 0;
      }
    }
  }

  // Fallback: if background removal stripped almost everything (< 4%), restore full mask
  if (fgCount < Math.max(4, Math.floor(total * 0.04))) {
    fgCount = total;
    for (let i = 0; i < total; i++) {
      mask[i] = 1;
      const r = colorsRgb[i * 3];
      const g = colorsRgb[i * 3 + 1];
      const b = colorsRgb[i * 3 + 2];
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      rawHeights[i] = invertDepth ? 1 - lum : lum;
    }
  }

  // Normalize contrast across foreground pixels so low-contrast photos still pop in 3D
  let minH = 1;
  let maxH = 0;
  for (let i = 0; i < total; i++) {
    if (!mask[i]) continue;
    if (rawHeights[i] < minH) minH = rawHeights[i];
    if (rawHeights[i] > maxH) maxH = rawHeights[i];
  }
  const spanH = Math.max(0.08, maxH - minH);
  for (let i = 0; i < total; i++) {
    if (!mask[i]) {
      rawHeights[i] = 0;
      continue;
    }
    const norm = clamp((rawHeights[i] - minH) / spanH, 0, 1);
    rawHeights[i] = 0.12 + norm * 0.88;
  }

  // Apply gentle distance-from-edge dome inflation for double_sided_3d so silhouettes look pillowed/sculpted
  if (options.mode === 'double_sided_3d') {
    for (let row = 0; row < rows; row++) {
      const ny = (row / Math.max(1, rows - 1)) * 2 - 1;
      for (let col = 0; col < cols; col++) {
        const nx = (col / Math.max(1, cols - 1)) * 2 - 1;
        const i = row * cols + col;
        if (!mask[i]) continue;
        const radial = Math.max(0, 1 - (nx * nx + ny * ny) * 0.52);
        rawHeights[i] = clamp(rawHeights[i] * 0.65 + Math.sqrt(radial) * 0.45, 0.12, 1);
      }
    }
  }

  // Separable weighted smoothing passes (foreground-aware)
  let current = rawHeights;
  for (let pass = 0; pass < smoothing; pass++) {
    const next = new Float32Array(total);
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const idx = row * cols + col;
        if (!mask[idx]) {
          next[idx] = 0;
          continue;
        }
        let acc = 0;
        let wSum = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const rr = clamp(row + dy, 0, rows - 1);
          for (let dx = -1; dx <= 1; dx++) {
            const cc = clamp(col + dx, 0, cols - 1);
            const nIdx = rr * cols + cc;
            if (!mask[nIdx]) continue;
            const w = dx === 0 && dy === 0 ? 4 : dx === 0 || dy === 0 ? 2 : 1;
            acc += current[nIdx] * w;
            wSum += w;
          }
        }
        next[idx] = wSum > 0 ? acc / wSum : current[idx];
      }
    }
    current = next;
  }

  const heights = new Array<number>(total);
  for (let i = 0; i < total; i++) {
    heights[i] = round3(clamp(current[i], 0, 1));
  }

  const dominantColor =
    fgCount > 0
      ? rgbToHex(sumR / fgCount, sumG / fgCount, sumB / fgCount)
      : '#38bdf8';

  return {
    cols,
    rows,
    heights,
    mask,
    colorsRgb,
    coverageRatio: round3(fgCount / total),
    dominantColor,
  };
}

/**
 * Generates a linear tangent-space Sobel normal map RGBA Uint8Array from the extracted heightfield.
 */
export function buildSobelNormalMapRgba(
  heights: readonly number[],
  cols: number,
  rows: number,
  strength = 2.8
): Uint8Array {
  const out = new Uint8Array(cols * rows * 4);
  const sample = (c: number, r: number) => {
    const cc = clamp(c, 0, cols - 1);
    const rr = clamp(r, 0, rows - 1);
    return heights[rr * cols + cc] ?? 0;
  };
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const tl = sample(c - 1, r - 1);
      const t = sample(c, r - 1);
      const tr = sample(c + 1, r - 1);
      const l = sample(c - 1, r);
      const ri = sample(c + 1, r);
      const bl = sample(c - 1, r + 1);
      const b = sample(c, r + 1);
      const br = sample(c + 1, r + 1);

      const gx = (tr + 2 * ri + br) - (tl + 2 * l + bl);
      const gy = (bl + 2 * b + br) - (tl + 2 * t + tr);

      let nx = -gx * strength;
      let ny = gy * strength;
      let nz = 1.0;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;

      const o = (r * cols + c) * 4;
      out[o] = Math.round((nx * 0.5 + 0.5) * 255);
      out[o + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      out[o + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      out[o + 3] = 255;
    }
  }
  return out;
}

/**
 * Builds watertight indexed 3D mesh buffers (front sculpted relief, back flat or mirrored inflated surface,
 * and boundary silhouette skirts) ready for THREE.BufferGeometry.
 */
export function buildImageTo3DMeshData(params: {
  cols: number;
  rows: number;
  heights: readonly number[];
  mask: readonly number[];
  depthScale: number;
  aspectRatio: number;
  mode: ImageTo3DMode;
}): GeneratedMeshBuffers {
  const { cols, rows, heights, mask, mode } = params;
  const depthScale = clamp(params.depthScale, 0.06, 1.2);
  const aspect = clamp(params.aspectRatio || 1, 0.4, 2.5);
  const width = aspect >= 1 ? 1.0 : aspect;
  const height = aspect >= 1 ? 1.0 / aspect : 1.0;
  const baseThick = Math.max(0.05, depthScale * 0.24);
  const doubleSidedInflate = mode === 'double_sided_3d';
  const isCutout = mode === 'extruded_cutout';

  const gridCount = cols * rows;
  // Front vertices: [0..gridCount-1], Back vertices: [gridCount..2*gridCount-1]
  const posList: number[] = new Array(gridCount * 2 * 3);
  const uvList: number[] = new Array(gridCount * 2 * 2);

  for (let r = 0; r < rows; r++) {
    const v = rows > 1 ? r / (rows - 1) : 0.5;
    const py = (0.5 - v) * height;
    const uvV = 1 - v;
    for (let c = 0; c < cols; c++) {
      const u = cols > 1 ? c / (cols - 1) : 0.5;
      const px = (u - 0.5) * width;
      const i = r * cols + c;
      const h = heights[i] ?? 0;

      let zFront: number;
      let zBack: number;
      if (doubleSidedInflate) {
        const half = baseThick * 0.4 + h * depthScale * 0.65;
        zFront = half;
        zBack = -half;
      } else if (isCutout) {
        zFront = baseThick * 0.65 + h * depthScale * 0.45;
        zBack = -baseThick * 0.65;
      } else {
        zFront = baseThick * 0.35 + h * depthScale;
        zBack = -baseThick * 0.65;
      }

      const f3 = i * 3;
      posList[f3] = px;
      posList[f3 + 1] = py;
      posList[f3 + 2] = zFront;

      const b3 = (gridCount + i) * 3;
      posList[b3] = px;
      posList[b3 + 1] = py;
      posList[b3 + 2] = zBack;

      const f2 = i * 2;
      uvList[f2] = u;
      uvList[f2 + 1] = uvV;

      const b2 = (gridCount + i) * 2;
      uvList[b2] = u;
      uvList[b2 + 1] = uvV;
    }
  }

  const indices: number[] = [];
  const cellActive = new Uint8Array((cols - 1) * (rows - 1));

  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const i00 = r * cols + c;
      const i10 = i00 + 1;
      const i01 = i00 + cols;
      const i11 = i01 + 1;
      const activeCount = (mask[i00] ? 1 : 0) + (mask[i10] ? 1 : 0) + (mask[i01] ? 1 : 0) + (mask[i11] ? 1 : 0);
      if (activeCount < 3) continue;

      cellActive[r * (cols - 1) + c] = 1;

      // Front face (CCW facing +Z)
      indices.push(i00, i01, i10);
      indices.push(i10, i01, i11);

      // Back face (CCW facing -Z)
      const b00 = gridCount + i00;
      const b10 = gridCount + i10;
      const b01 = gridCount + i01;
      const b11 = gridCount + i11;
      indices.push(b00, b10, b01);
      indices.push(b10, b11, b01);
    }
  }

  // Stitch clean perimeter / cutout silhouette side walls wherever an active cell borders an empty cell or edge
  const isCellOn = (c: number, r: number): boolean => {
    if (c < 0 || r < 0 || c >= cols - 1 || r >= rows - 1) return false;
    return cellActive[r * (cols - 1) + c] === 1;
  };

  const addSideQuad = (fA: number, fB: number) => {
    const bA = gridCount + fA;
    const bB = gridCount + fB;
    // Duplicate side vertices for crisp hard bevel normals along the wall
    const baseIdx = posList.length / 3;
    const pushVert = (src: number) => {
      posList.push(posList[src * 3], posList[src * 3 + 1], posList[src * 3 + 2]);
      uvList.push(uvList[src * 2], uvList[src * 2 + 1]);
    };
    pushVert(fA);
    pushVert(fB);
    pushVert(bA);
    pushVert(bB);
    indices.push(baseIdx, baseIdx + 1, baseIdx + 2);
    indices.push(baseIdx + 1, baseIdx + 3, baseIdx + 2);
  };

  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      if (!isCellOn(c, r)) continue;
      const i00 = r * cols + c;
      const i10 = i00 + 1;
      const i01 = i00 + cols;
      const i11 = i01 + 1;

      // Top edge (normal +Y)
      if (!isCellOn(c, r - 1)) addSideQuad(i00, i10);
      // Bottom edge (normal -Y)
      if (!isCellOn(c, r + 1)) addSideQuad(i11, i01);
      // Left edge (normal -X)
      if (!isCellOn(c - 1, r)) addSideQuad(i01, i00);
      // Right edge (normal +X)
      if (!isCellOn(c + 1, r)) addSideQuad(i10, i11);
    }
  }

  const positions = new Float32Array(posList);
  const uvs = new Float32Array(uvList);
  const indexArr = new Uint32Array(indices);
  const normals = new Float32Array(positions.length);

  // Compute smooth vertex normals deterministically (works in Node tests too)
  for (let t = 0; t < indexArr.length; t += 3) {
    const ia = indexArr[t] * 3;
    const ib = indexArr[t + 1] * 3;
    const ic = indexArr[t + 2] * 3;
    const ax = positions[ia];
    const ay = positions[ia + 1];
    const az = positions[ia + 2];
    const abx = positions[ib] - ax;
    const aby = positions[ib + 1] - ay;
    const abz = positions[ib + 2] - az;
    const acx = positions[ic] - ax;
    const acy = positions[ic + 1] - ay;
    const acz = positions[ic + 2] - az;
    const nx = aby * acz - abz * acy;
    const ny = abz * acx - abx * acz;
    const nz = abx * acy - aby * acx;
    normals[ia] += nx;
    normals[ia + 1] += ny;
    normals[ia + 2] += nz;
    normals[ib] += nx;
    normals[ib + 1] += ny;
    normals[ib + 2] += nz;
    normals[ic] += nx;
    normals[ic + 1] += ny;
    normals[ic + 2] += nz;
  }
  for (let i = 0; i < normals.length; i += 3) {
    const len = Math.sqrt(
      normals[i] * normals[i] +
        normals[i + 1] * normals[i + 1] +
        normals[i + 2] * normals[i + 2]
    );
    if (len > 1e-6) {
      normals[i] /= len;
      normals[i + 1] /= len;
      normals[i + 2] /= len;
    } else {
      normals[i + 2] = 1;
    }
  }

  return {
    positions,
    normals,
    uvs,
    indices: indexArr,
    vertexCount: positions.length / 3,
    triangleCount: indexArr.length / 3,
  };
}

/**
 * Creates a DrawnObject3D representing a real sculpted Image-to-3D object.
 */
export function createImageTo3DDrawnObject(params: {
  image3d: ImageTo3DData;
  existing: readonly DrawnObject3D[];
  name?: string;
  color?: string;
  position?: Vec3Tuple;
}): DrawnObject3D {
  const { image3d, existing, name, color = '#e2e8f0', position } = params;
  const count = existing.filter((o) => o.shape === 'image3d').length + 1;
  const cleanTitle = (name || image3d.sourceName || `Image 3D ${count}`)
    .replace(/\.[a-z0-9]+$/i, '')
    .trim()
    .slice(0, 44);

  const aspect = clamp(image3d.aspectRatio || 1, 0.4, 2.5);
  const sx = round3(aspect >= 1 ? 1.85 : 1.85 * aspect);
  const sy = round3(aspect >= 1 ? 1.85 / aspect : 1.85);

  const offsetIndex = existing.length;
  const defaultPos: Vec3Tuple =
    offsetIndex === 0
      ? [0, 0.25, 0]
      : [round3(((offsetIndex % 3) - 1) * 1.45), 0.25, round3(Math.floor(offsetIndex / 3) * -0.9)];

  return {
    id: `img3d-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: cleanTitle || `Image 3D ${count}`,
    shape: 'image3d',
    position: position ?? defaultPos,
    rotation: [0, 0, 0],
    scale: [sx, sy, 1.0],
    uniformScale: 1,
    color,
    finish: image3d.mode === 'lithophane' ? 'neon' : 'glossy',
    materialPreset: 'none',
    holoShader: 'none',
    emissiveIntensity: image3d.mode === 'lithophane' ? 0.65 : 0.18,
    wireframe: false,
    image3d,
    createdAt: Date.now(),
  };
}

/**
 * Generates a crisp zero-404 procedural canvas image Data URL for the 4 built-in Image-to-3D samples.
 * Runs in browser DOM canvas.
 */
export function renderProceduralSampleImageDataUrl(
  sampleId: ImageTo3DSampleSpec['id'],
  size = 384
): string {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const s = size;

  if (sampleId === 'helmet_crest') {
    ctx.clearRect(0, 0, s, s);
    // Transparent backdrop for instant cutout & inflation!
    // Metallic crimson outer helmet silhouette
    const helmGrad = ctx.createRadialGradient(s * 0.5, s * 0.36, s * 0.08, s * 0.5, s * 0.5, s * 0.44);
    helmGrad.addColorStop(0, '#fca5a5');
    helmGrad.addColorStop(0.45, '#dc2626');
    helmGrad.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = helmGrad;
    ctx.beginPath();
    ctx.moveTo(s * 0.5, s * 0.08);
    ctx.bezierCurveTo(s * 0.82, s * 0.09, s * 0.88, s * 0.35, s * 0.82, s * 0.62);
    ctx.lineTo(s * 0.72, s * 0.86);
    ctx.lineTo(s * 0.5, s * 0.93);
    ctx.lineTo(s * 0.28, s * 0.86);
    ctx.lineTo(s * 0.18, s * 0.62);
    ctx.bezierCurveTo(s * 0.12, s * 0.35, s * 0.18, s * 0.09, s * 0.5, s * 0.08);
    ctx.closePath();
    ctx.fill();

    // Sculpted gold faceplate mask (high luminance = pops forward in 3D!)
    const goldGrad = ctx.createLinearGradient(s * 0.28, s * 0.2, s * 0.72, s * 0.84);
    goldGrad.addColorStop(0, '#fef08a');
    goldGrad.addColorStop(0.5, '#f59e0b');
    goldGrad.addColorStop(1, '#b45309');
    ctx.fillStyle = goldGrad;
    ctx.beginPath();
    ctx.moveTo(s * 0.32, s * 0.26);
    ctx.lineTo(s * 0.42, s * 0.22);
    ctx.lineTo(s * 0.45, s * 0.36);
    ctx.lineTo(s * 0.55, s * 0.36);
    ctx.lineTo(s * 0.58, s * 0.22);
    ctx.lineTo(s * 0.68, s * 0.26);
    ctx.lineTo(s * 0.74, s * 0.54);
    ctx.lineTo(s * 0.64, s * 0.8);
    ctx.lineTo(s * 0.5, s * 0.86);
    ctx.lineTo(s * 0.36, s * 0.8);
    ctx.lineTo(s * 0.26, s * 0.54);
    ctx.closePath();
    ctx.fill();

    // Glowing cyan visor eyes
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.moveTo(s * 0.31, s * 0.47);
    ctx.lineTo(s * 0.46, s * 0.5);
    ctx.lineTo(s * 0.44, s * 0.54);
    ctx.lineTo(s * 0.32, s * 0.52);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(s * 0.69, s * 0.47);
    ctx.lineTo(s * 0.54, s * 0.5);
    ctx.lineTo(s * 0.56, s * 0.54);
    ctx.lineTo(s * 0.68, s * 0.52);
    ctx.closePath();
    ctx.fill();

    // Chin ridge highlight
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = s * 0.018;
    ctx.beginPath();
    ctx.moveTo(s * 0.37, s * 0.71);
    ctx.lineTo(s * 0.63, s * 0.71);
    ctx.stroke();
  } else if (sampleId === 'sports_car') {
    ctx.clearRect(0, 0, s, s);
    // Sleek metallic cyan/silver GT car profile
    const bodyGrad = ctx.createLinearGradient(0, s * 0.28, 0, s * 0.72);
    bodyGrad.addColorStop(0, '#f8fafc');
    bodyGrad.addColorStop(0.45, '#38bdf8');
    bodyGrad.addColorStop(1, '#0369a1');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(s * 0.08, s * 0.64);
    ctx.lineTo(s * 0.12, s * 0.5);
    ctx.quadraticCurveTo(s * 0.24, s * 0.44, s * 0.34, s * 0.34);
    ctx.quadraticCurveTo(s * 0.52, s * 0.25, s * 0.72, s * 0.37);
    ctx.lineTo(s * 0.88, s * 0.46);
    ctx.lineTo(s * 0.94, s * 0.58);
    ctx.lineTo(s * 0.91, s * 0.68);
    ctx.lineTo(s * 0.09, s * 0.68);
    ctx.closePath();
    ctx.fill();

    // Cockpit glass
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(s * 0.34, s * 0.46);
    ctx.quadraticCurveTo(s * 0.5, s * 0.31, s * 0.68, s * 0.41);
    ctx.lineTo(s * 0.66, s * 0.47);
    ctx.closePath();
    ctx.fill();

    // Wheels
    for (const wx of [0.27, 0.75]) {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(s * wx, s * 0.68, s * 0.11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(s * wx, s * 0.68, s * 0.065, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(s * wx, s * 0.68, s * 0.025, 0, Math.PI * 2);
      ctx.fill();
    }

    // Headlight & tail flare
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(s * 0.85, s * 0.52, s * 0.07, s * 0.035);
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(s * 0.09, s * 0.53, s * 0.05, s * 0.035);
  } else if (sampleId === 'arc_emblem') {
    const bg = ctx.createRadialGradient(s * 0.5, s * 0.5, s * 0.04, s * 0.5, s * 0.5, s * 0.5);
    bg.addColorStop(0, '#0ea5e9');
    bg.addColorStop(0.6, '#0c192c');
    bg.addColorStop(1, '#020617');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, s, s);

    // Outer metallic ring
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = s * 0.06;
    ctx.beginPath();
    ctx.arc(s * 0.5, s * 0.5, s * 0.39, 0, Math.PI * 2);
    ctx.stroke();

    // Glowing copper/cyan coils around ring
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.save();
      ctx.translate(s * 0.5 + Math.cos(a) * s * 0.37, s * 0.5 + Math.sin(a) * s * 0.37);
      ctx.rotate(a);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-s * 0.035, -s * 0.02, s * 0.07, s * 0.04);
      ctx.restore();
    }

    // Bright inverted triangle energy core
    const coreGrad = ctx.createRadialGradient(s * 0.5, s * 0.48, s * 0.02, s * 0.5, s * 0.48, s * 0.25);
    coreGrad.addColorStop(0, '#ffffff');
    coreGrad.addColorStop(0.5, '#7dd3fc');
    coreGrad.addColorStop(1, '#0284c7');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.moveTo(s * 0.24, s * 0.33);
    ctx.lineTo(s * 0.76, s * 0.33);
    ctx.lineTo(s * 0.5, s * 0.77);
    ctx.closePath();
    ctx.fill();
  } else {
    // Alpine mountain topographic relief
    const sky = ctx.createLinearGradient(0, 0, 0, s);
    sky.addColorStop(0, '#0f172a');
    sky.addColorStop(0.5, '#1e3a5f');
    sky.addColorStop(1, '#0b2538');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, s, s);

    // Sculpted layered radial peaks
    const peaks = [
      { x: 0.34, y: 0.46, r: 0.34, col: '#e2e8f0' },
      { x: 0.64, y: 0.42, r: 0.38, col: '#ffffff' },
      { x: 0.5, y: 0.64, r: 0.32, col: '#cbd5e1' },
      { x: 0.22, y: 0.68, r: 0.24, col: '#94a3b8' },
      { x: 0.78, y: 0.68, r: 0.25, col: '#94a3b8' },
    ];
    for (const p of peaks) {
      const g = ctx.createRadialGradient(s * p.x, s * p.y, s * 0.02, s * p.x, s * p.y, s * p.r);
      g.addColorStop(0, p.col);
      g.addColorStop(0.55, '#38bdf8');
      g.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(s * p.x, s * p.y, s * p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return canvas.toDataURL('image/png');
}
