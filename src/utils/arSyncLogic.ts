import type {
  BlueprintModel,
  PartOverride,
  RenderMode,
} from '../types/hololab';

export interface ArSyncSessionPayload {
  model: BlueprintModel;
  partOverrides: Record<string, PartOverride>;
  explodeLevel: number;
  renderMode: RenderMode;
  selectedPartId: string | null;
  partName?: string;
}

export interface ParsedArPreviewParams {
  isArMode: boolean;
  sessionId: string | null;
  modelId: string | null;
  explodeLevel: number;
  renderMode: RenderMode;
  partId: string | null;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Resolves the public HTTPS origin for QR codes so mobile devices can open the WebXR scene.
 * Prefers a configured public APP_URL when valid, falling back to the current origin.
 */
export function resolveArBaseUrl(
  configuredAppUrl: string | undefined,
  fallbackOrigin: string
): string {
  const candidate = (configuredAppUrl ?? '').trim().replace(/\/+$/, '');
  if (
    candidate &&
    candidate !== 'MY_APP_URL' &&
    /^https?:\/\/[^/\s]+/i.test(candidate)
  ) {
    return candidate;
  }
  return fallbackOrigin.trim().replace(/\/+$/, '');
}

/**
 * Builds a compact, QR-friendly URL pointing directly to the Mobile WebXR preview route.
 * Includes preset fallback parameters so preset models still open even if an ephemeral session expires.
 */
export function buildArPreviewUrl(
  baseUrl: string,
  params: {
    sessionId?: string;
    modelId: string;
    explodeLevel: number;
    renderMode: RenderMode;
    partId?: string | null;
  }
): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const query = new URLSearchParams();
  query.set('ar', params.sessionId || 'direct');
  query.set('m', params.modelId);
  query.set('e', String(Math.round(clamp(params.explodeLevel, 0, 1) * 100)));
  query.set('r', params.renderMode === 'hologram' ? 'h' : 'p');
  if (params.partId) {
    query.set('p', params.partId);
  }
  return `${cleanBase}/?${query.toString()}`;
}

/**
 * Parses URL search parameters to detect and configure Mobile WebXR preview mode.
 */
export function parseArPreviewParams(search: string): ParsedArPreviewParams {
  const query = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const arParam = query.get('ar');
  if (!arParam) {
    return {
      isArMode: false,
      sessionId: null,
      modelId: null,
      explodeLevel: 0,
      renderMode: 'realistic',
      partId: null,
    };
  }

  const rawExplode = Number(query.get('e') ?? '0');
  const explodeLevel = Number.isFinite(rawExplode)
    ? clamp(rawExplode / 100, 0, 1)
    : 0;
  const renderMode: RenderMode = query.get('r') === 'h' ? 'hologram' : 'realistic';

  return {
    isArMode: true,
    sessionId: arParam === 'direct' ? null : arParam,
    modelId: query.get('m') || null,
    explodeLevel,
    renderMode,
    partId: query.get('p') || null,
  };
}

/**
 * Deep-clones and sanitizes an AR sync payload before sending to /api/ar-sessions.
 */
export function createArSyncPayload(
  input: ArSyncSessionPayload
): ArSyncSessionPayload {
  const clonedOverrides: Record<string, PartOverride> = {};
  for (const [key, ov] of Object.entries(input.partOverrides ?? {})) {
    clonedOverrides[key] = {
      ...ov,
      scaleMultiplier: ov.scaleMultiplier ? [...ov.scaleMultiplier] : undefined,
      customOffset: ov.customOffset ? [...ov.customOffset] : undefined,
    };
  }

  return {
    model: {
      ...input.model,
      parts: input.model.parts.map((part) => ({
        ...part,
        position: [...part.position],
        rotation: [...part.rotation],
        scale: [...part.scale],
        explodeOffset: [...part.explodeOffset],
      })),
    },
    partOverrides: clonedOverrides,
    explodeLevel: clamp(input.explodeLevel, 0, 1),
    renderMode: input.renderMode === 'hologram' ? 'hologram' : 'realistic',
    selectedPartId: input.selectedPartId ?? null,
    partName: input.partName,
  };
}
