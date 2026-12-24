import type { BlueprintModel, BlueprintPart, PartOverride } from '../types/hololab';
import { normalizeBlueprintModel } from '../utils/blueprintLogic';
import type { ArSyncSessionPayload } from '../utils/arSyncLogic';

export interface GenerateBlueprintOptions {
  referenceImage?: { mimeType: string; data: string };
  useWebResearch?: boolean;
}

export async function generateObjectBlueprint(
  prompt: string,
  options?: GenerateBlueprintOptions
): Promise<BlueprintModel> {
  const response = await fetch('/api/objects/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt,
      useWebResearch: options?.useWebResearch ?? true,
      ...(options?.referenceImage ? { referenceImage: options.referenceImage } : {}),
    }),
  });

  const data = (await response.json().catch(() => ({}))) as {
    model?: unknown;
    error?: string;
  };

  if (!response.ok || !data.model) {
    throw new Error(data.error || 'Failed to synthesize 3D object blueprint.');
  }

  return normalizeBlueprintModel(data.model);
}

export async function redesignPartWithAi(params: {
  modelName: string;
  part: BlueprintPart;
  instructions: string;
}): Promise<PartOverride & { summaryTamil?: string }> {
  const response = await fetch('/api/parts/redesign', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = (await response.json().catch(() => ({}))) as {
    redesign?: PartOverride & { summaryTamil?: string };
    error?: string;
  };

  if (!response.ok || !data.redesign) {
    throw new Error(data.error || 'Failed to redesign part.');
  }

  return data.redesign;
}

export interface CreatedArSession {
  sessionId: string;
  arUrl: string;
  expiresAt: number;
}

export async function createArSyncSession(
  payload: ArSyncSessionPayload
): Promise<CreatedArSession> {
  const response = await fetch('/api/ar-sessions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<CreatedArSession> & {
    error?: string;
  };

  if (!response.ok || !data.sessionId || !data.arUrl) {
    throw new Error(data.error || 'Failed to create AR sync link.');
  }

  return {
    sessionId: data.sessionId,
    arUrl: data.arUrl,
    expiresAt: data.expiresAt ?? Date.now() + 7200000,
  };
}

export async function fetchArSyncSession(
  sessionId: string
): Promise<ArSyncSessionPayload | null> {
  const response = await fetch(`/api/ar-sessions/${encodeURIComponent(sessionId)}`);
  if (!response.ok) return null;
  const data = (await response.json().catch(() => ({}))) as {
    payload?: ArSyncSessionPayload;
  };
  return data.payload ?? null;
}

export interface VoiceCommandExecutionResult {
  commands: import('../types/hololab').VoiceToolCommand[];
  confirmation: string;
  modelUsed?: string;
}

export async function executeVoiceCommandPrompt(params: {
  instruction: string;
  modelName: string;
  selectedPartName: string;
  selectedPartIds: string[];
  partNames: string[];
}): Promise<VoiceCommandExecutionResult> {
  const response = await fetch('/api/voice/command', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<VoiceCommandExecutionResult> & {
    error?: string;
  };

  if (!response.ok) {
    throw new Error(data.error || 'Voice command interpretation failed.');
  }

  return {
    commands: Array.isArray(data.commands) ? data.commands : [],
    confirmation: data.confirmation || 'Voice command processed.',
    modelUsed: data.modelUsed,
  };
}

export interface AnalyzedHandDrawShapeResult {
  shapeSpec: {
    name?: string;
    summary?: string;
    parts?: Array<{
      shape?: string;
      position?: unknown;
      rotation?: unknown;
      scale?: unknown;
      color?: string;
      finish?: string;
      materialPreset?: string;
      emissiveIntensity?: number;
    }>;
  };
  sources: import('../types/hololab').GroundingSource[];
  researchSummary?: string;
}

export async function analyzeHandDrawShapeWithSearch(
  prompt: string
): Promise<AnalyzedHandDrawShapeResult> {
  const response = await fetch('/api/hand-draw/analyze-shape', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt }),
  });

  const data = (await response.json().catch(() => ({}))) as Partial<AnalyzedHandDrawShapeResult> & {
    error?: string;
  };

  if (!response.ok || !data.shapeSpec) {
    throw new Error(data.error || 'Failed to analyze 3D shape with Google Search.');
  }

  return {
    shapeSpec: data.shapeSpec,
    sources: Array.isArray(data.sources) ? data.sources : [],
    researchSummary: data.researchSummary,
  };
}


