import type { MaterialFinishId, PartOverride, Vec3Tuple, VoiceToolCommand } from '../types/hololab';

const FINISH_PRESET_PROPERTIES: Record<
  MaterialFinishId,
  { color: string; metalness: number; roughness: number; emissive?: string; emissiveIntensity?: number }
> = {
  titanium: { color: '#9aa4b2', metalness: 0.88, roughness: 0.24 },
  starkGold: { color: '#eab308', metalness: 0.94, roughness: 0.18, emissive: '#b45309', emissiveIntensity: 0.12 },
  crimsonAlloy: { color: '#b91c1c', metalness: 0.82, roughness: 0.24, emissive: '#7f1d1d', emissiveIntensity: 0.1 },
  matteCarbon: { color: '#272b33', metalness: 0.32, roughness: 0.68 },
  opticalGlass: { color: '#bae6fd', metalness: 0.12, roughness: 0.06 },
  copperCoil: { color: '#d97706', metalness: 0.92, roughness: 0.22 },
  pcbEmerald: { color: '#047857', metalness: 0.42, roughness: 0.44 },
  obsidianGlass: { color: '#111827', metalness: 0.28, roughness: 0.12 },
  holoCyan: { color: '#38bdf8', metalness: 0.45, roughness: 0.18, emissive: '#0284c7', emissiveIntensity: 0.55 },
};

const COLOR_NAME_MAP: Record<string, string> = {
  red: '#dc2626',
  crimson: '#b91c1c',
  blue: '#2563eb',
  cyan: '#06b6d4',
  aqua: '#22d3ee',
  gold: '#eab308',
  yellow: '#facc15',
  orange: '#f97316',
  green: '#10b981',
  emerald: '#059669',
  purple: '#9333ea',
  violet: '#7c3aed',
  silver: '#cbd5e1',
  titanium: '#94a3b8',
  white: '#f8fafc',
  black: '#18181b',
  matteblack: '#1f2937',
  copper: '#c87533',
  bronze: '#b45309',
};

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

export function resolveMaterialFinishFromText(raw?: unknown): MaterialFinishId | undefined {
  if (typeof raw !== 'string') return undefined;
  const q = raw.trim().toLowerCase();
  if (!q) return undefined;

  if (q in FINISH_PRESET_PROPERTIES) return q as MaterialFinishId;
  if (/gold|starkgold|golden|தங்கம்|கோல்டு/.test(q)) return 'starkGold';
  if (/crimson|red|ruby|சிவப்பு|ரெட்/.test(q)) return 'crimsonAlloy';
  if (/carbon|matte|fibre|fiber|கார்பன்/.test(q)) return 'matteCarbon';
  if (/copper|coil|bronze|செம்பு|காப்பர்/.test(q)) return 'copperCoil';
  if (/obsidian|dark glass|black glass/.test(q)) return 'obsidianGlass';
  if (/glass|crystal|transparent|clear|கண்ணாடி/.test(q)) return 'opticalGlass';
  if (/pcb|emerald|circuit|board|பச்சை/.test(q)) return 'pcbEmerald';
  if (/holo|cyan|neon|glow|ஹாலோ|சயான்/.test(q)) return 'holoCyan';
  if (/titanium|steel|silver|metal|chrome|டைட்டானியம்|ஸ்டீல்/.test(q)) return 'titanium';
  return undefined;
}

export function resolveHexColorFromText(raw?: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toLowerCase();
  const normalized = trimmed.toLowerCase().replace(/[\s_-]+/g, '');
  if (COLOR_NAME_MAP[normalized]) return COLOR_NAME_MAP[normalized];
  for (const [name, hex] of Object.entries(COLOR_NAME_MAP)) {
    if (normalized.includes(name)) return hex;
  }
  return undefined;
}

export interface ResolvedVoiceEditAction {
  operation: 'patch' | 'clone' | 'mirror' | 'delete' | 'reset';
  partQuery: string;
  overridePatch?: Partial<PartOverride>;
  summary: string;
}

export function resolveVoiceEditOperation(
  args: Record<string, unknown>,
  currentOverride?: PartOverride
): ResolvedVoiceEditAction {
  const partQuery =
    typeof args.partQuery === 'string' && args.partQuery.trim()
      ? args.partQuery.trim()
      : 'selected';

  const rawOp = typeof args.operation === 'string' ? args.operation.trim().toLowerCase() : 'patch';

  if (rawOp === 'clone' || rawOp === 'duplicate') {
    return { operation: 'clone', partQuery, summary: `Duplicated ${partQuery}` };
  }
  if (rawOp === 'mirror' || rawOp === 'flip') {
    return { operation: 'mirror', partQuery, summary: `Mirrored ${partQuery}` };
  }
  if (rawOp === 'delete' || rawOp === 'remove') {
    return { operation: 'delete', partQuery, summary: `Removed ${partQuery}` };
  }
  if (rawOp === 'reset' || rawOp === 'restore') {
    return { operation: 'reset', partQuery, summary: `Reset overrides on ${partQuery}` };
  }

  const patch: Partial<PartOverride> = {};
  const changes: string[] = [];

  const finish = resolveMaterialFinishFromText(args.finish ?? args.material);
  if (finish) {
    const preset = FINISH_PRESET_PROPERTIES[finish];
    patch.finish = finish;
    patch.color = preset.color;
    patch.metalness = preset.metalness;
    patch.roughness = preset.roughness;
    if (preset.emissive) {
      patch.emissive = preset.emissive;
      patch.emissiveIntensity = preset.emissiveIntensity ?? 0.2;
    }
    changes.push(`finish ${finish}`);
  }

  const explicitColor = resolveHexColorFromText(args.color);
  if (explicitColor) {
    patch.color = explicitColor;
    changes.push(`color ${explicitColor}`);
  }

  if (typeof args.scalePercent === 'number' && Number.isFinite(args.scalePercent)) {
    const pct = Math.round(clamp(args.scalePercent, 55, 165));
    const factor = Number((pct / 100).toFixed(3));
    patch.scaleMultiplier = [factor, factor, factor];
    changes.push(`scale ${pct}%`);
  }

  const ox = typeof args.offsetX === 'number' && Number.isFinite(args.offsetX) ? args.offsetX : 0;
  const oy = typeof args.offsetY === 'number' && Number.isFinite(args.offsetY) ? args.offsetY : 0;
  const oz = typeof args.offsetZ === 'number' && Number.isFinite(args.offsetZ) ? args.offsetZ : 0;
  if (ox !== 0 || oy !== 0 || oz !== 0) {
    const base = currentOverride?.customOffset ?? [0, 0, 0];
    const nextOffset: Vec3Tuple = [
      Number(clamp(base[0] + ox, -2.5, 2.5).toFixed(2)),
      Number(clamp(base[1] + oy, -2.5, 2.5).toFixed(2)),
      Number(clamp(base[2] + oz, -2.5, 2.5).toFixed(2)),
    ];
    patch.customOffset = nextOffset;
    changes.push(`move [${nextOffset.join(', ')}]`);
  }

  if (typeof args.rotateYDeg === 'number' && Number.isFinite(args.rotateYDeg)) {
    const deg = clamp(args.rotateYDeg, -180, 180);
    const rad = Number(((deg * Math.PI) / 180).toFixed(3));
    const baseRot = currentOverride?.customRotation ?? [0, 0, 0];
    patch.customRotation = [baseRot[0], Number((baseRot[1] + rad).toFixed(3)), baseRot[2]];
    changes.push(`rotate Y ${Math.round(deg)}°`);
  }

  return {
    operation: 'patch',
    partQuery,
    overridePatch: patch,
    summary: changes.length > 0 ? `Updated ${partQuery}: ${changes.join(', ')}` : `Inspected ${partQuery}`,
  };
}

const VALID_VOICE_TOOLS = new Set<VoiceToolCommand['name']>([
  'createObject',
  'setExplodeLevel',
  'selectOrRemovePart',
  'redesignPart',
  'triggerAction',
  'toggleWearMode',
  'setRenderMode',
  'switchPresetObject',
  'runSimulation',
  'addComponentToModel',
  'toggleThermalAnalysis',
  'voiceEditPart',
  'voiceLabAction',
  'runBlenderTool',
  'buildAndAssembleObject',
  'addPartAnimation',
  'handDrawAction',
]);

export function normalizeVoiceCommandResponse(raw: unknown): {
  commands: VoiceToolCommand[];
  confirmation: string;
} {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const rawCommands = Array.isArray(obj.commands) ? obj.commands : [];
  const commands: VoiceToolCommand[] = [];

  for (const item of rawCommands) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const name = rec.name as VoiceToolCommand['name'];
    if (!VALID_VOICE_TOOLS.has(name)) continue;
    const args =
      rec.args && typeof rec.args === 'object' && !Array.isArray(rec.args)
        ? (rec.args as Record<string, unknown>)
        : {};
    commands.push({ name, args });
  }

  const confirmation =
    typeof obj.confirmation === 'string' && obj.confirmation.trim()
      ? obj.confirmation.trim()
      : commands.length > 0
        ? `Executed ${commands.length} voice command${commands.length === 1 ? '' : 's'}.`
        : 'No actionable CAD command detected.';

  return { commands, confirmation };
}
