import type {
  CameraScanCandidate,
  DrawnObject3D,
  ImageTo3DData,
  ImageTo3DMode,
} from '../types/hololab';
import { extractImage3DHeightField } from './imageTo3dLogic';

export type ScanRelativeImageMode = 'depth_relief' | 'camera_crop' | 'blueprint_shaded';

export interface RelativeImageRgbaResult {
  width: number;
  height: number;
  rgba: Uint8ClampedArray;
  aspectRatio: number;
}

export interface CropBoundingBoxPixels {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function parseHexRgb(hex: string | undefined, fallback: [number, number, number]): [number, number, number] {
  if (!hex || typeof hex !== 'string') return fallback;
  const cleaned = hex.trim().replace(/^#/, '');
  if (cleaned.length === 3) {
    const r = parseInt(cleaned[0] + cleaned[0], 16);
    const g = parseInt(cleaned[1] + cleaned[1], 16);
    const b = parseInt(cleaned[2] + cleaned[2], 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return [r, g, b];
    }
  } else if (cleaned.length === 6) {
    const r = parseInt(cleaned.slice(0, 2), 16);
    const g = parseInt(cleaned.slice(2, 4), 16);
    const b = parseInt(cleaned.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return [r, g, b];
    }
  }
  return fallback;
}

function lerpChannel(a: number, b: number, t: number): number {
  return Math.round(clamp(a + (b - a) * clamp(t, 0, 1), 0, 255));
}

/**
 * Computes safe pixel crop coordinates from a candidate's normalized [x, y, w, h] bounding box.
 */
export function computeCandidateCropPixels(
  bboxNormalized: readonly number[] | undefined,
  frameWidth: number,
  frameHeight: number
): CropBoundingBoxPixels {
  const safeW = Math.max(16, Math.floor(frameWidth));
  const safeH = Math.max(16, Math.floor(frameHeight));
  const nx = clamp(Number(bboxNormalized?.[0] ?? 0.1), 0, 0.9);
  const ny = clamp(Number(bboxNormalized?.[1] ?? 0.1), 0, 0.9);
  const nw = clamp(Number(bboxNormalized?.[2] ?? 0.8), 0.1, 1 - nx);
  const nh = clamp(Number(bboxNormalized?.[3] ?? 0.8), 0.1, 1 - ny);

  return {
    sx: Math.floor(nx * safeW),
    sy: Math.floor(ny * safeH),
    sw: Math.max(8, Math.floor(nw * safeW)),
    sh: Math.max(8, Math.floor(nh * safeH)),
  };
}

/**
 * Synthesizes a high-contrast, depth-shaded RGBA relative reference image buffer for any analyzed
 * CameraScanCandidate so it can be previewed as an image and converted directly into a 3D mesh
 * via extractImage3DHeightField.
 */
export function generateCandidateRelativeImageRgba(
  candidate: CameraScanCandidate,
  size = 128,
  style: ScanRelativeImageMode = 'depth_relief'
): RelativeImageRgbaResult {
  const dim = clamp(Math.round(size), 24, 384);
  const rgba = new Uint8ClampedArray(dim * dim * 4);

  const primary = parseHexRgb(candidate.primaryColor, [56, 189, 248]);
  const secondary = parseHexRgb(candidate.secondaryColor, [15, 23, 42]);
  const category = `${candidate.category || ''} ${candidate.label || ''}`.toLowerCase();

  const ratioX = clamp(Number(candidate.aspectRatio3D?.[0] ?? 1), 0.35, 2.2);
  const ratioY = clamp(Number(candidate.aspectRatio3D?.[1] ?? 1), 0.35, 2.2);
  const aspectRatio = clamp(ratioX / Math.max(0.25, ratioY), 0.5, 2.0);

  const isHand = /(hand|palm|finger|கை)/.test(category);
  const isPhone = /(phone|mobile|smartphone|iphone|samsung|போன்|மொபைல்)/.test(category);
  const isPcb = /(pcb|circuit|arduino|esp32|board|sensor|ic|chip)/.test(category);
  const isMugOrBottle = /(mug|cup|bottle|glass|jar)/.test(category);
  const isCar = /(car|vehicle|audi|auto|truck)/.test(category);

  const setPixel = (x: number, y: number, r: number, g: number, b: number, a = 255) => {
    if (x < 0 || x >= dim || y < 0 || y >= dim) return;
    const idx = (y * dim + x) * 4;
    rgba[idx] = clamp(Math.round(r), 0, 255);
    rgba[idx + 1] = clamp(Math.round(g), 0, 255);
    rgba[idx + 2] = clamp(Math.round(b), 0, 255);
    rgba[idx + 3] = clamp(Math.round(a), 0, 255);
  };

  for (let y = 0; y < dim; y++) {
    const ny = (y / (dim - 1)) * 2 - 1; // -1..1 top to bottom
    for (let x = 0; x < dim; x++) {
      const nx = (x / (dim - 1)) * 2 - 1; // -1..1 left to right

      let inside = false;
      let elevation = 0; // 0..1 depth relief
      let tone: [number, number, number] = primary;

      if (isHand) {
        // Palm rounded box + 4 vertical fingers + angled thumb
        const inPalm = Math.abs(nx) <= 0.42 && ny >= -0.05 && ny <= 0.65;
        const fingerCenters = [-0.31, -0.1, 0.11, 0.31];
        const fingerTops = [-0.72, -0.82, -0.76, -0.62];
        let inFinger = false;
        let fingerDist = 1;
        for (let f = 0; f < 4; f++) {
          const dx = Math.abs(nx - fingerCenters[f]);
          if (dx <= 0.085 && ny >= fingerTops[f] && ny <= 0.02) {
            inFinger = true;
            fingerDist = dx / 0.085;
            break;
          }
        }
        // Thumb on left side
        const tx = nx + 0.46 - (ny - 0.25) * 0.42;
        const inThumb = Math.abs(tx) <= 0.095 && ny >= -0.18 && ny <= 0.42;
        // Wrist base
        const inWrist = Math.abs(nx) <= 0.28 && ny > 0.62 && ny <= 0.86;

        if (inPalm || inFinger || inThumb || inWrist) {
          inside = true;
          if (inPalm) {
            const radial = Math.hypot(nx / 0.42, (ny - 0.28) / 0.38);
            elevation = clamp(0.92 - radial * 0.45, 0.35, 0.98);
          } else if (inFinger) {
            elevation = clamp(0.88 - fingerDist * 0.4, 0.4, 0.95);
          } else if (inThumb) {
            elevation = 0.78;
          } else {
            elevation = 0.65;
            tone = secondary;
          }
        }
      } else if (isPhone) {
        // Smartphone body with rounded corners, raised bezel, OLED screen & rear camera island
        const halfW = 0.46;
        const halfH = 0.82;
        const dx = Math.max(0, Math.abs(nx) - (halfW - 0.1));
        const dy = Math.max(0, Math.abs(ny) - (halfH - 0.1));
        const cornerDist = Math.hypot(dx, dy);
        if (Math.abs(nx) <= halfW && Math.abs(ny) <= halfH && cornerDist <= 0.1) {
          inside = true;
          const inScreen = Math.abs(nx) <= 0.4 && Math.abs(ny) <= 0.73;
          const inCameraIsland = nx >= -0.36 && nx <= -0.04 && ny >= -0.7 && ny <= -0.34;
          const lens1 = Math.hypot(nx + 0.25, ny + 0.59) <= 0.065;
          const lens2 = Math.hypot(nx + 0.13, ny + 0.44) <= 0.065;

          if (lens1 || lens2) {
            elevation = 0.98;
            tone = [125, 211, 252];
          } else if (inCameraIsland) {
            elevation = 0.86;
            tone = secondary;
          } else if (inScreen) {
            const wave = 0.5 + 0.5 * Math.cos((nx * 3.5 + ny * 2.5) * Math.PI);
            elevation = 0.58 + wave * 0.22;
            tone = [
              lerpChannel(primary[0], 240, wave * 0.55),
              lerpChannel(primary[1], 248, wave * 0.55),
              lerpChannel(primary[2], 255, wave * 0.55),
            ];
          } else {
            // Titanium outer bezel frame
            elevation = 0.76;
            tone = primary;
          }
        }
      } else if (isPcb) {
        // Electronic PCB board with central IC chip, pins & mounting holes
        if (Math.abs(nx) <= 0.72 && Math.abs(ny) <= 0.54) {
          inside = true;
          elevation = 0.52;
          tone = primary;
          const inChip = Math.abs(nx) <= 0.26 && Math.abs(ny) <= 0.22;
          const inHeaderTop = Math.abs(nx) <= 0.62 && Math.abs(ny + 0.44) <= 0.055;
          const inHeaderBot = Math.abs(nx) <= 0.62 && Math.abs(ny - 0.44) <= 0.055;
          if (inChip) {
            elevation = 0.92;
            tone = [226, 232, 240];
          } else if (inHeaderTop || inHeaderBot) {
            const pinStripe = Math.sin(nx * 36) > 0;
            elevation = pinStripe ? 0.96 : 0.64;
            tone = pinStripe ? [250, 204, 21] : secondary;
          }
        }
      } else if (isMugOrBottle) {
        // Cylindrical vessel with sculpted handle
        const bodyW = 0.42;
        const inBody = Math.abs(nx) <= bodyW && Math.abs(ny) <= 0.68;
        const handleDist = Math.hypot(nx - 0.42, ny * 0.85);
        const inHandle = nx > 0.38 && handleDist <= 0.32 && handleDist >= 0.18;
        if (inBody || inHandle) {
          inside = true;
          if (inBody) {
            const cyl = Math.sqrt(Math.max(0, 1 - Math.pow(nx / bodyW, 2)));
            elevation = clamp(0.45 + cyl * 0.52, 0.4, 0.98);
          } else {
            elevation = 0.72;
            tone = secondary;
          }
        }
      } else if (isCar) {
        // Sports car side silhouette with wheels and cabin
        const inLower = Math.abs(nx) <= 0.82 && ny >= 0.04 && ny <= 0.42;
        const inCabin = Math.abs(nx + 0.05) <= 0.46 && ny >= -0.32 && ny <= 0.08;
        const w1 = Math.hypot(nx + 0.48, ny - 0.42);
        const w2 = Math.hypot(nx - 0.48, ny - 0.42);
        if (inLower || inCabin || w1 <= 0.2 || w2 <= 0.2) {
          inside = true;
          if (w1 <= 0.2 || w2 <= 0.2) {
            const rim = w1 <= 0.11 || w2 <= 0.11;
            elevation = rim ? 0.94 : 0.62;
            tone = rim ? [226, 232, 240] : secondary;
          } else if (inCabin) {
            elevation = 0.84;
          } else {
            elevation = 0.78 - Math.abs(ny - 0.2) * 0.4;
          }
        }
      } else {
        // Universal sculpted 3D object silhouette scaled by aspectRatio3D
        const halfW = clamp(0.56 * Math.sqrt(aspectRatio), 0.34, 0.82);
        const halfH = clamp(0.56 / Math.sqrt(aspectRatio), 0.34, 0.82);
        const rx = nx / halfW;
        const ry = ny / halfH;
        const superEllipse = Math.pow(Math.abs(rx), 2.6) + Math.pow(Math.abs(ry), 2.6);
        if (superEllipse <= 1.0) {
          inside = true;
          const dome = Math.sqrt(Math.max(0, 1 - Math.min(1, superEllipse)));
          const ringRidge = Math.abs(Math.hypot(rx, ry) - 0.55) < 0.08 ? 0.14 : 0;
          elevation = clamp(0.42 + dome * 0.52 + ringRidge, 0.35, 0.99);
          if (ringRidge > 0) {
            tone = [
              lerpChannel(primary[0], 255, 0.35),
              lerpChannel(primary[1], 255, 0.35),
              lerpChannel(primary[2], 255, 0.35),
            ];
          }
        }
      }

      if (!inside) {
        // Transparent background so extractImage3DHeightField auto-cuts out the 3D silhouette cleanly
        setPixel(x, y, 0, 0, 0, 0);
        continue;
      }

      if (style === 'blueprint_shaded') {
        const gridLine = x % 8 === 0 || y % 8 === 0 ? 0.18 : 0;
        const e = clamp(elevation + gridLine, 0.2, 1);
        setPixel(
          x,
          y,
          lerpChannel(12, 125, e),
          lerpChannel(35, 225, e),
          lerpChannel(68, 255, e),
          255
        );
      } else {
        // Directional studio key light from top-left (-0.35, -0.45) + depth luminance for 3D heightmap
        const lightBias = clamp(1 - Math.hypot(nx + 0.28, ny + 0.32) * 0.38, 0.55, 1.12);
        const shade = clamp(elevation * lightBias, 0.22, 1);
        const r = lerpChannel(secondary[0] * 0.4, Math.min(255, tone[0] * 1.18 + 38), shade);
        const g = lerpChannel(secondary[1] * 0.4, Math.min(255, tone[1] * 1.18 + 38), shade);
        const b = lerpChannel(secondary[2] * 0.4, Math.min(255, tone[2] * 1.18 + 38), shade);
        setPixel(x, y, r, g, b, 255);
      }
    }
  }

  return {
    width: dim,
    height: dim,
    rgba,
    aspectRatio,
  };
}

/**
 * Builds a complete ImageTo3DData + DrawnObject3D from an analyzed CameraScanCandidate
 * and its relative image RGBA buffer (either synthesized depth-shaded image or cropped camera frame).
 */
export function build3DObjectFromCandidateRelativeImage(
  candidate: CameraScanCandidate,
  imageInput: {
    rgba: Uint8ClampedArray | Uint8Array;
    width: number;
    height: number;
    imageDataUrl: string;
  },
  options?: {
    mode?: ImageTo3DMode;
    depthScale?: number;
    removeBackground?: boolean;
    smoothing?: number;
    idSuffix?: number;
  }
): DrawnObject3D {
  const mode: ImageTo3DMode = options?.mode ?? 'double_sided_3d';
  const depthScale = clamp(options?.depthScale ?? 0.44, 0.12, 0.95);
  const removeBackground = options?.removeBackground ?? true;
  const smoothing = clamp(options?.smoothing ?? 2, 0, 4);
  const idSuffix = options?.idSuffix ?? Date.now();

  const sampleRes = mode === 'voxel_blocks' ? 40 : 56;
  const rawAspect =
    imageInput.width > 0 && imageInput.height > 0
      ? imageInput.width / imageInput.height
      : (candidate.aspectRatio3D?.[0] ?? 1) / Math.max(0.25, candidate.aspectRatio3D?.[1] ?? 1);
  const aspect = clamp(rawAspect, 0.45, 2.2);

  const cols = aspect >= 1 ? sampleRes : Math.max(24, Math.round(sampleRes * aspect));
  const rows = aspect >= 1 ? Math.max(24, Math.round(sampleRes / aspect)) : sampleRes;

  const extracted = extractImage3DHeightField(
    imageInput.rgba,
    imageInput.width,
    imageInput.height,
    {
      targetCols: cols,
      targetRows: rows,
      invertDepth: mode === 'lithophane',
      removeBackground,
      smoothing,
      mode,
    }
  );

  const title = (candidate.label || candidate.name || 'Scanned Object').trim();
  const image3d: ImageTo3DData = {
    mode,
    sourceName: `${title} · Relative Image`,
    imageDataUrl: imageInput.imageDataUrl,
    resolution: sampleRes,
    bgThreshold: 0.18,
    gridCols: extracted.cols,
    gridRows: extracted.rows,
    heights: extracted.heights,
    mask: extracted.mask,
    colorsRgb: extracted.colorsRgb,
    depthScale,
    invertDepth: mode === 'lithophane',
    removeBackground,
    smoothing,
    aspectRatio: aspect,
  };

  return {
    id: `scan-img3d-${idSuffix}`,
    name: `${title} (Image 3D)`,
    shape: 'image3d',
    position: [0, 0.55, 0.25],
    rotation: [0, 0, 0],
    scale: [2.1, Number((2.1 / aspect).toFixed(3)), depthScale],
    uniformScale: 1,
    color: candidate.primaryColor || extracted.dominantColor || '#38bdf8',
    finish: candidate.finish || 'glossy',
    materialPreset: 'none',
    holoShader: 'none',
    emissiveIntensity: 0.26,
    wireframe: false,
    showProGrid: true,
    image3d,
    createdAt: idSuffix,
  };
}
