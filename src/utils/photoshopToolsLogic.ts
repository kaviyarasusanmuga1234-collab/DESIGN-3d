import type { DrawnObject3D, Vec3Tuple } from '../types/hololab';
import { SHAPE_CATALOG_BY_ID } from '../data/handDrawShapesCatalog';

export type PhotoshopToolId =
  | 'move'
  | 'marquee'
  | 'lasso'
  | 'magic_wand'
  | 'crop'
  | 'eyedropper'
  | 'spot_heal'
  | 'brush'
  | 'clone_stamp'
  | 'eraser'
  | 'paint_bucket'
  | 'blur_glow'
  | 'dodge'
  | 'burn'
  | 'pen'
  | 'type_label'
  | 'transform'
  | 'shapes'
  | 'ruler'
  | 'hand_pan'
  | 'zoom';

export interface PhotoshopToolSpec {
  id: PhotoshopToolId;
  label: string;
  shortcut: string;
  group: 'select' | 'retouch' | 'paint' | 'vector' | 'navigate';
  description: string;
}

export const PHOTOSHOP_TOOLS: readonly PhotoshopToolSpec[] = [
  { id: 'move', label: 'Move Tool', shortcut: 'V', group: 'select', description: 'Select and drag 3D objects in workspace' },
  { id: 'marquee', label: 'Marquee Select All', shortcut: 'M', group: 'select', description: 'Select all drawn objects for batch transform' },
  { id: 'lasso', label: 'Lasso Freehand 3D', shortcut: 'L', group: 'select', description: 'Draw freehand 3D spline strokes on canvas' },
  { id: 'magic_wand', label: 'Magic Wand Select', shortcut: 'W', group: 'select', description: 'Auto-select all objects matching color or shape family' },
  { id: 'crop', label: 'Crop / Solo Frame', shortcut: 'C', group: 'select', description: 'Toggle Solo Canvas focus mode around drawn parts' },
  { id: 'eyedropper', label: 'Eyedropper Sample', shortcut: 'I', group: 'retouch', description: 'Sample color and finish from the selected 3D object' },
  { id: 'spot_heal', label: 'Spot Heal / Align', shortcut: 'J', group: 'retouch', description: 'Auto-center and level tilt of selected 3D object' },
  { id: 'brush', label: '3D Draw Tool', shortcut: 'D', group: 'paint', description: 'Draw directly in 3D space with mouse or hand (Press D or B)' },
  { id: 'clone_stamp', label: 'Clone Stamp', shortcut: 'S', group: 'paint', description: 'Stamp an instant offset clone of selected 3D object' },
  { id: 'eraser', label: 'Eraser Delete', shortcut: 'E', group: 'paint', description: 'Erase the currently selected 3D object' },
  { id: 'paint_bucket', label: 'Paint Bucket Fill', shortcut: 'K', group: 'paint', description: 'Fill selected object with foreground swatch color' },
  { id: 'blur_glow', label: 'Blur / Holo Glow', shortcut: 'F', group: 'paint', description: 'Soften and boost holographic emissive glow on selected object' },
  { id: 'dodge', label: 'Dodge Brighten', shortcut: 'O', group: 'retouch', description: 'Lighten selected object surface color luminance (+15%)' },
  { id: 'burn', label: 'Burn Darken', shortcut: 'N', group: 'retouch', description: 'Deepen selected object surface color luminance (-15%)' },
  { id: 'pen', label: 'Pen Vector Path', shortcut: 'P', group: 'vector', description: 'Arm precision Axis-Snapped 3D line/vector path' },
  { id: 'type_label', label: 'Type / Rename Label', shortcut: 'T', group: 'vector', description: 'Edit the name label of the selected 3D object' },
  { id: 'transform', label: 'Free Transform', shortcut: 'Ctrl+T', group: 'vector', description: 'Open precision Any-Degree Rotation and Size Handling' },
  { id: 'shapes', label: '120+ Custom Shapes', shortcut: 'U', group: 'vector', description: 'Browse and spawn from 120+ 3D parametric shapes' },
  { id: 'ruler', label: '3D Measure Ruler', shortcut: 'Shift+M', group: 'navigate', description: 'Toggle 3D CAD W/H/D size caliper measurements' },
  { id: 'hand_pan', label: 'Hand Tool (Move · Size · Rotate)', shortcut: 'H', group: 'navigate', description: 'Press H to move, decrease/increase size, and rotate any 3D object' },
  { id: 'zoom', label: 'Zoom / Reset View', shortcut: 'Z', group: 'navigate', description: 'Reset camera and coordinate origin cleanly to (0,0,0)' },
] as const;

export interface StudioShortcutKeyInput {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  isTypingInput?: boolean;
}

export type StudioShortcutAction =
  | { type: 'copy_selected' }
  | { type: 'paste_clipboard' }
  | { type: 'cut_selected' }
  | { type: 'duplicate_selected' }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'select_all' }
  | { type: 'delete_selected' }
  | { type: 'deselect_all' }
  | { type: 'size_increase' }
  | { type: 'size_decrease' }
  | { type: 'rotate_cw_15' }
  | { type: 'rotate_ccw_15' }
  | { type: 'toggle_coord_grid' }
  | { type: 'toggle_size_measure' }
  | { type: 'swap_colors' }
  | { type: 'select_ps_tool'; tool: PhotoshopToolId };

export function resolveStudioShortcut(
  input: StudioShortcutKeyInput
): StudioShortcutAction | null {
  const key = input.key;
  const lower = key.toLowerCase();
  const mod = Boolean(input.ctrlKey || input.metaKey);

  if (lower === 'escape') {
    return { type: 'deselect_all' };
  }

  // Never intercept typing inside text inputs, search bars, or number fields
  if (input.isTypingInput) {
    return null;
  }

  if (mod && !input.altKey) {
    if (lower === 'c') return { type: 'copy_selected' };
    // User explicitly requested Ctrl+P for paste (and also support standard Ctrl+V)
    if (lower === 'p' || lower === 'v') return { type: 'paste_clipboard' };
    if (lower === 'x') return { type: 'cut_selected' };
    if (lower === 'd' || lower === 'j') return { type: 'duplicate_selected' };
    if (lower === 'a') return { type: 'select_all' };
    if (lower === 't') return { type: 'select_ps_tool', tool: 'transform' };
    if (lower === 'z') {
      return input.shiftKey ? { type: 'redo' } : { type: 'undo' };
    }
    if (lower === 'y') return { type: 'redo' };
    return null;
  }

  if (input.altKey) return null;

  if (key === 'Delete' || key === 'Backspace') {
    return { type: 'delete_selected' };
  }
  if (key === ']' || key === '+' || key === '=') return { type: 'size_increase' };
  if (key === '[' || key === '-' || key === '_') return { type: 'size_decrease' };
  if (lower === 'r') {
    return input.shiftKey ? { type: 'rotate_ccw_15' } : { type: 'rotate_cw_15' };
  }
  if (lower === 'x') return { type: 'swap_colors' };
  if (lower === 'g') return { type: 'toggle_coord_grid' };
  if (lower === 'm' && input.shiftKey) return { type: 'toggle_size_measure' };

  // Single-key Photoshop tool shortcuts
  switch (lower) {
    case 'v':
      return { type: 'select_ps_tool', tool: 'move' };
    case 'm':
      return { type: 'select_ps_tool', tool: 'marquee' };
    case 'l':
      return { type: 'select_ps_tool', tool: 'lasso' };
    case 'w':
      return { type: 'select_ps_tool', tool: 'magic_wand' };
    case 'c':
      return { type: 'select_ps_tool', tool: 'crop' };
    case 'i':
      return { type: 'select_ps_tool', tool: 'eyedropper' };
    case 'j':
      return { type: 'select_ps_tool', tool: 'spot_heal' };
    case 'd':
    case 'b':
      return { type: 'select_ps_tool', tool: 'brush' };
    case 's':
      return { type: 'select_ps_tool', tool: 'clone_stamp' };
    case 'e':
      return { type: 'select_ps_tool', tool: 'eraser' };
    case 'k':
      return { type: 'select_ps_tool', tool: 'paint_bucket' };
    case 'f':
      return { type: 'select_ps_tool', tool: 'blur_glow' };
    case 'o':
      return { type: 'select_ps_tool', tool: 'dodge' };
    case 'n':
      return { type: 'select_ps_tool', tool: 'burn' };
    case 'p':
      return { type: 'select_ps_tool', tool: 'pen' };
    case 't':
      return { type: 'select_ps_tool', tool: 'type_label' };
    case 'u':
      return { type: 'select_ps_tool', tool: 'shapes' };
    case 'h':
      return { type: 'select_ps_tool', tool: 'hand_pan' };
    case 'z':
      return { type: 'select_ps_tool', tool: 'zoom' };
    default:
      return null;
  }
}

function deepCloneDrawnObject(obj: DrawnObject3D): DrawnObject3D {
  return {
    ...obj,
    position: [...obj.position] as Vec3Tuple,
    rotation: [...obj.rotation] as Vec3Tuple,
    scale: [...obj.scale] as Vec3Tuple,
    linePoints: obj.linePoints
      ? obj.linePoints.map((pt) => [...pt] as Vec3Tuple)
      : undefined,
    children: obj.children
      ? obj.children.map((ch) => ({
          ...ch,
          position: [...ch.position] as Vec3Tuple,
          rotation: [...ch.rotation] as Vec3Tuple,
          scale: [...ch.scale] as Vec3Tuple,
          linePoints: ch.linePoints
            ? ch.linePoints.map((pt) => [...pt] as Vec3Tuple)
            : undefined,
        }))
      : undefined,
    sources: obj.sources ? obj.sources.map((s) => ({ ...s })) : undefined,
  };
}

export function cloneDrawnObjectsForClipboard(
  objects: readonly DrawnObject3D[],
  selectedIds: readonly string[]
): DrawnObject3D[] {
  const selSet = new Set(selectedIds);
  const targets =
    selSet.size > 0
      ? objects.filter((o) => selSet.has(o.id))
      : objects.length > 0
        ? [objects[objects.length - 1]]
        : [];
  return targets.map(deepCloneDrawnObject);
}

export function pasteDrawnObjectsFromClipboard(
  clipboard: readonly DrawnObject3D[],
  pasteIteration = 1
): DrawnObject3D[] {
  if (clipboard.length === 0) return [];
  const step = Math.max(1, pasteIteration);
  const dx = Math.round(0.45 * step * 1000) / 1000;
  const dz = Math.round(0.28 * step * 1000) / 1000;
  const now = Date.now();

  return clipboard.map((src, idx) => {
    const clone = deepCloneDrawnObject(src);
    const baseName = src.name.replace(/\s+Copy(\s+\d+)?$/i, '').trim();
    clone.id = `drawn-copy-${now}-${idx}-${Math.random().toString(36).slice(2, 6)}`;
    clone.name = step > 1 ? `${baseName} Copy ${step}` : `${baseName} Copy`;
    clone.position = [
      Math.round((src.position[0] + dx) * 1000) / 1000,
      src.position[1],
      Math.round((src.position[2] + dz) * 1000) / 1000,
    ];
    clone.createdAt = now + idx;
    return clone;
  });
}

export function findMagicWandSimilarObjectIds(
  objects: readonly DrawnObject3D[],
  seedObjectId: string | null
): string[] {
  if (objects.length === 0) return [];
  const seed =
    (seedObjectId ? objects.find((o) => o.id === seedObjectId) : null) ??
    objects[objects.length - 1];
  const seedColor = seed.color.toLowerCase();
  const seedFamily =
    seed.shape !== 'merged' && seed.shape !== 'image3d' && seed.shape !== 'externalModel'
      ? SHAPE_CATALOG_BY_ID.get(seed.shape)?.family ?? null
      : null;

  return objects
    .filter((o) => {
      if (o.id === seed.id) return true;
      if (o.color.toLowerCase() === seedColor) return true;
      if (
        seedFamily &&
        o.shape !== 'merged' &&
        o.shape !== 'image3d' &&
        o.shape !== 'externalModel'
      ) {
        const fam = SHAPE_CATALOG_BY_ID.get(o.shape)?.family ?? null;
        if (fam === seedFamily) return true;
      }
      return false;
    })
    .map((o) => o.id);
}

export function adjustHexLuminance(hex: string, delta: number): string {
  const clean = /^#[0-9a-fA-F]{6}$/.test(hex.trim()) ? hex.trim() : '#38bdf8';
  const r = parseInt(clean.slice(1, 3), 16);
  const g = parseInt(clean.slice(3, 5), 16);
  const b = parseInt(clean.slice(5, 7), 16);

  const shift = (channel: number) => {
    const next =
      delta >= 0
        ? Math.round(channel + (255 - channel) * Math.min(1, delta))
        : Math.round(channel * (1 + Math.max(-1, delta)));
    return Math.max(0, Math.min(255, next))
      .toString(16)
      .padStart(2, '0');
  };

  return `#${shift(r)}${shift(g)}${shift(b)}`;
}
