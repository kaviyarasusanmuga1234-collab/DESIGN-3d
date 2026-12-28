import type {
  DrawnObject3D,
  HandDrawFinishType,
  HandDrawPrimitiveType,
  PartAnimationType,
  Vec3Tuple,
} from '../types/hololab';
import type { BlenderModifierId } from './blenderCompleteCatalog';

export type BpyLayerType =
  | 'mesh'
  | 'curve'
  | 'line'
  | 'light'
  | 'camera'
  | 'empty'
  | 'material'
  | 'modifier'
  | 'animation'
  | 'transform'
  | 'world';

export interface BpyAnalyzedLayer {
  id: string;
  name: string;
  layerType: BpyLayerType;
  lineNumber: number;
  rawCode: string;
  shape?: HandDrawPrimitiveType;
  position?: Vec3Tuple;
  rotation?: Vec3Tuple;
  scale?: Vec3Tuple;
  colorHex?: string;
  finish?: HandDrawFinishType;
  metalness?: number;
  roughness?: number;
  modifierId?: BlenderModifierId;
  animationType?: PartAnimationType;
  parentName?: string;
  linePoints?: Vec3Tuple[];
  notes?: string;
}

export interface BpyScriptObjectInstruction {
  layerId: string;
  object: DrawnObject3D;
  modifiers: BlenderModifierId[];
  animation?: PartAnimationType;
}

export interface BpyScriptAnalysisResult {
  layers: BpyAnalyzedLayer[];
  objects: BpyScriptObjectInstruction[];
  worldColorHex?: string;
  warnings: string[];
  summary: string;
  counts: {
    meshes: number;
    linesAndCurves: number;
    materials: number;
    modifiers: number;
    animations: number;
    lightsAndCameras: number;
  };
}

export interface BpyScriptTemplate {
  id: string;
  title: string;
  description: string;
  code: string;
}

export const BPY_SCRIPT_TEMPLATES: readonly BpyScriptTemplate[] = [
  {
    id: 'mobile_stand',
    title: 'Mobile Phone & Stand',
    description: 'Smartphone body, cyan OLED screen, camera bump, and angled desk stand',
    code: `# AI Blender Studio — Mobile Phone & Stand
import bpy

# World background
bpy.data.worlds["World"].color = (0.04, 0.06, 0.12)

# Phone chassis
bpy.ops.mesh.primitive_cube_add(location=(0, 0.65, 0), scale=(0.46, 0.92, 0.06))
phone = bpy.context.active_object
phone.name = "Smartphone_Frame"
mat_frame = bpy.data.materials.new("Titanium_Frame")
mat_frame.inputs["Base Color"] = (0.18, 0.22, 0.30, 1.0)
mat_frame.inputs["Metallic"] = 0.9
mat_frame.inputs["Roughness"] = 0.25
bpy.ops.object.modifier_add(type="BEVEL")

# Screen panel
bpy.ops.mesh.primitive_cube_add(location=(0, 0.65, 0.065), scale=(0.40, 0.84, 0.015))
screen = bpy.context.active_object
screen.name = "OLED_Display"
mat_scr = bpy.data.materials.new("Cyan_OLED")
mat_scr.inputs["Base Color"] = (0.10, 0.72, 0.98, 1.0)
mat_scr.inputs["Roughness"] = 0.12

# Angled base stand
bpy.ops.mesh.primitive_cube_add(location=(0, 0.0, -0.35), scale=(0.55, 0.06, 0.45))
stand = bpy.context.active_object
stand.name = "Desk_Stand_Base"
mat_stand = bpy.data.materials.new("Matte_Charcoal")
mat_stand.inputs["Base Color"] = (0.12, 0.14, 0.19, 1.0)
`,
  },
  {
    id: 'table_chair',
    title: 'Wooden Table & Chair',
    description: 'Tabletop, 4 legs, chair seat, backrest, and wood shader',
    code: `# AI Blender Studio — Wooden Table & Chair
import bpy

# Tabletop
bpy.ops.mesh.primitive_cube_add(location=(0, 0.85, 0), scale=(1.1, 0.07, 0.65))
top = bpy.context.active_object
top.name = "Table_Top"
mat_wood = bpy.data.materials.new("Oak_Wood")
mat_wood.inputs["Base Color"] = (0.58, 0.36, 0.18, 1.0)
mat_wood.inputs["Roughness"] = 0.58
bpy.ops.object.modifier_add(type="BEVEL")

# 4 Table Legs
bpy.ops.mesh.primitive_cylinder_add(location=(-0.92, 0.42, -0.50), scale=(0.07, 0.42, 0.07))
leg1 = bpy.context.active_object
leg1.name = "Leg_FL"
leg1.color = "#6b4226"

bpy.ops.mesh.primitive_cylinder_add(location=(0.92, 0.42, -0.50), scale=(0.07, 0.42, 0.07))
leg2 = bpy.context.active_object
leg2.name = "Leg_FR"
leg2.color = "#6b4226"

bpy.ops.mesh.primitive_cylinder_add(location=(-0.92, 0.42, 0.50), scale=(0.07, 0.42, 0.07))
leg3 = bpy.context.active_object
leg3.name = "Leg_BL"
leg3.color = "#6b4226"

bpy.ops.mesh.primitive_cylinder_add(location=(0.92, 0.42, 0.50), scale=(0.07, 0.42, 0.07))
leg4 = bpy.context.active_object
leg4.name = "Leg_BR"
leg4.color = "#6b4226"

# Chair seat & backrest
bpy.ops.mesh.primitive_cube_add(location=(0, 0.46, 0.95), scale=(0.36, 0.05, 0.34))
seat = bpy.context.active_object
seat.name = "Chair_Seat"
seat.color = "#8b5a2b"

bpy.ops.mesh.primitive_cube_add(location=(0, 0.80, 1.24), scale=(0.36, 0.34, 0.05))
back = bpy.context.active_object
back.name = "Chair_Backrest"
back.color = "#8b5a2b"
`,
  },
  {
    id: 'neon_ring_line',
    title: 'Neon Ring + Line Hybrid',
    description: 'Combines 3D torus, glowing core sphere, and curved beam line',
    code: `# AI Blender Studio — Unified Mesh + Line Sculpture
import bpy

# Glowing Core
bpy.ops.mesh.primitive_uv_sphere_add(location=(0, 0.9, 0), scale=(0.38, 0.38, 0.38))
core = bpy.context.active_object
core.name = "Energy_Core"
core.color = "#38bdf8"
core.keyframe_insert(data_path="rotation_euler")

# Outer Torus Ring
bpy.ops.mesh.primitive_torus_add(location=(0, 0.9, 0), scale=(0.82, 0.82, 0.82))
ring = bpy.context.active_object
ring.name = "Reactor_Ring"
ring.color = "#a855f7"
bpy.ops.object.modifier_add(type="SOLIDIFY")

# Connecting Beam Line (unified curve layer!)
bpy.ops.curve.primitive_bezier_curve_add(location=(-1.2, 0.9, 0), scale=(2.4, 0.1, 0.1))
beam = bpy.context.active_object
beam.name = "Laser_Beam_Line"
beam.color = "#22d3ee"

# Pillar Base
bpy.ops.mesh.primitive_cylinder_add(location=(0, 0.25, 0), scale=(0.62, 0.25, 0.62))
base = bpy.context.active_object
base.name = "Pedestal_Base"
base.color = "#1e293b"
`,
  },
  {
    id: 'robot_car',
    title: 'Concept Car Chassis',
    description: 'Aerodynamic body, cabin canopy, 4 wheels, and rear wing spoiler',
    code: `# AI Blender Studio — Concept Car
import bpy

bpy.ops.mesh.primitive_cube_add(location=(0, 0.32, 0), scale=(1.15, 0.22, 0.56))
body = bpy.context.active_object
body.name = "Car_Body"
body.color = "#ef4444"
bpy.ops.object.modifier_add(type="BEVEL")

bpy.ops.mesh.primitive_cube_add(location=(-0.12, 0.60, 0), scale=(0.56, 0.18, 0.44))
cabin = bpy.context.active_object
cabin.name = "Glass_Canopy"
cabin.color = "#0ea5e9"

bpy.ops.mesh.primitive_cylinder_add(location=(-0.68, 0.18, 0.60), rotation=(1.57, 0, 0), scale=(0.24, 0.10, 0.24))
w1 = bpy.context.active_object
w1.name = "Wheel_FL"
w1.color = "#1f2937"

bpy.ops.mesh.primitive_cylinder_add(location=(0.68, 0.18, 0.60), rotation=(1.57, 0, 0), scale=(0.24, 0.10, 0.24))
w2 = bpy.context.active_object
w2.name = "Wheel_FR"
w2.color = "#1f2937"

bpy.ops.mesh.primitive_cylinder_add(location=(-0.68, 0.18, -0.60), rotation=(1.57, 0, 0), scale=(0.24, 0.10, 0.24))
w3 = bpy.context.active_object
w3.name = "Wheel_RL"
w3.color = "#1f2937"

bpy.ops.mesh.primitive_cylinder_add(location=(0.68, 0.18, -0.60), rotation=(1.57, 0, 0), scale=(0.24, 0.10, 0.24))
w4 = bpy.context.active_object
w4.name = "Wheel_RR"
w4.color = "#1f2937"

bpy.ops.mesh.primitive_cube_add(location=(1.05, 0.68, 0), scale=(0.14, 0.04, 0.56))
wing = bpy.context.active_object
wing.name = "Rear_Spoiler"
wing.color = "#111827"
`,
  },
  {
    id: 'city_towers',
    title: 'Skyscraper Trio',
    description: 'Layered architectural glass towers with antenna lines',
    code: `# AI Blender Studio — Skyscraper Trio
import bpy

bpy.ops.mesh.primitive_cube_add(location=(0, 1.0, 0), scale=(0.36, 1.0, 0.36))
t1 = bpy.context.active_object
t1.name = "Tower_Center"
t1.color = "#38bdf8"

bpy.ops.mesh.primitive_cube_add(location=(-0.78, 0.65, 0.1), scale=(0.28, 0.65, 0.28))
t2 = bpy.context.active_object
t2.name = "Tower_West"
t2.color = "#6366f1"

bpy.ops.mesh.primitive_cube_add(location=(0.78, 0.80, -0.1), scale=(0.28, 0.80, 0.28))
t3 = bpy.context.active_object
t3.name = "Tower_East"
t3.color = "#14b8a6"

bpy.ops.curve.primitive_bezier_curve_add(location=(0, 2.3, 0), scale=(0.04, 0.55, 0.04))
spire = bpy.context.active_object
spire.name = "Spire_Antenna"
spire.color = "#f8fafc"
`,
  },
];

const PRIMITIVE_OP_MAP: Array<{ pattern: RegExp; shape: HandDrawPrimitiveType; defaultName: string; layerType: BpyLayerType }> = [
  { pattern: /primitive_cube_add|add_cube/i, shape: 'box', defaultName: 'Cube', layerType: 'mesh' },
  { pattern: /primitive_uv_sphere_add|primitive_ico_sphere_add|add_sphere/i, shape: 'sphere', defaultName: 'Sphere', layerType: 'mesh' },
  { pattern: /primitive_cylinder_add|add_cylinder/i, shape: 'cylinder', defaultName: 'Cylinder', layerType: 'mesh' },
  { pattern: /primitive_cone_add|add_cone/i, shape: 'cone', defaultName: 'Cone', layerType: 'mesh' },
  { pattern: /primitive_torus_add|add_torus/i, shape: 'torus', defaultName: 'Torus', layerType: 'mesh' },
  { pattern: /primitive_plane_add|primitive_grid_add|add_plane/i, shape: 'slottedPlate', defaultName: 'Plane', layerType: 'mesh' },
  { pattern: /primitive_circle_add|add_circle/i, shape: 'circleLine', defaultName: 'Circle', layerType: 'mesh' },
  { pattern: /primitive_monkey_add/i, shape: 'sphere', defaultName: 'Suzanne', layerType: 'mesh' },
  { pattern: /curve\.primitive_bezier_curve_add|curve\.primitive_nurbs|curve\.primitive_path|add_line|add_curve/i, shape: 'line3d', defaultName: 'Curve_Line', layerType: 'line' },
  { pattern: /curve\.primitive_bezier_circle_add/i, shape: 'circleLine', defaultName: 'Curve_Circle', layerType: 'curve' },
  { pattern: /object\.text_add/i, shape: 'slottedPlate', defaultName: 'Text_Object', layerType: 'mesh' },
  { pattern: /object\.light_add/i, shape: 'sphere', defaultName: 'Studio_Light', layerType: 'light' },
  { pattern: /object\.camera_add/i, shape: 'pyramid', defaultName: 'Camera', layerType: 'camera' },
  { pattern: /object\.empty_add/i, shape: 'box', defaultName: 'Empty_Pivot', layerType: 'empty' },
];

const MODIFIER_ID_MAP: Record<string, BlenderModifierId> = {
  ARRAY: 'array',
  BEVEL: 'bevel',
  BOOLEAN: 'boolean',
  BUILD: 'build',
  DECIMATE: 'decimate',
  EDGE_SPLIT: 'edge_split',
  MIRROR: 'mirror',
  MULTIRES: 'multiresolution',
  REMESH: 'remesh',
  SCREW: 'screw',
  SKIN: 'skin',
  SOLIDIFY: 'solidify',
  SUBSURF: 'subdivision_surface',
  TRIANGULATE: 'triangulate',
  WELD: 'weld',
  WIREFRAME: 'wireframe',
  DISPLACE: 'displace',
  SHRINKWRAP: 'shrinkwrap',
  LATTICE: 'lattice',
  NODES: 'geometry_nodes',
  SMOOTH: 'bevel',
};

const NAMED_COLORS: Record<string, string> = {
  red: '#ef4444',
  blue: '#3b82f6',
  cyan: '#22d3ee',
  green: '#22c55e',
  yellow: '#eab308',
  gold: '#f59e0b',
  orange: '#f97316',
  purple: '#a855f7',
  violet: '#8b5cf6',
  pink: '#ec4899',
  white: '#f8fafc',
  black: '#111827',
  silver: '#cbd5e1',
  gray: '#64748b',
  grey: '#64748b',
  wood: '#8b5a2b',
  brown: '#78350f',
  titanium: '#64748b',
  copper: '#b45309',
  teal: '#14b8a6',
};

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function rgbFloatTupleToHex(r: number, g: number, b: number): string {
  const toByte = (v: number) =>
    Math.round(clamp(v > 1 ? v : v * 255, 0, 255))
      .toString(16)
      .padStart(2, '0');
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
}

function parseTuple3(raw: string): Vec3Tuple | undefined {
  const m = raw.match(/\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)(?:\s*,\s*-?\d+(?:\.\d+)?)?\s*\)/);
  if (!m) return undefined;
  return [parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3])];
}

function parseNamedTuple3(args: string, key: string): Vec3Tuple | undefined {
  const rx = new RegExp(`${key}\\s*=\\s*(\\([^)]*\\))`);
  const m = args.match(rx);
  if (!m) return undefined;
  return parseTuple3(m[1]);
}

function parseScalarArg(args: string, key: string): number | undefined {
  const rx = new RegExp(`${key}\\s*=\\s*(-?\\d+(?:\\.\\d+)?)`);
  const m = args.match(rx);
  if (!m) return undefined;
  const n = parseFloat(m[1]);
  return Number.isFinite(n) ? n : undefined;
}

function parseColorFromLine(raw: string): string | undefined {
  const hexMatch = raw.match(/#([0-9a-fA-F]{6})/);
  if (hexMatch) return `#${hexMatch[1].toLowerCase()}`;
  const tupleMatch = raw.match(/\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)(?:\s*,\s*\d+(?:\.\d+)?)?\s*\)/);
  if (tupleMatch) {
    return rgbFloatTupleToHex(
      parseFloat(tupleMatch[1]),
      parseFloat(tupleMatch[2]),
      parseFloat(tupleMatch[3])
    );
  }
  const lower = raw.toLowerCase();
  for (const [k, hex] of Object.entries(NAMED_COLORS)) {
    if (new RegExp(`\\b${k}\\b`).test(lower)) return hex;
  }
  return undefined;
}

export function analyzeBpyScript(script: string): BpyScriptAnalysisResult {
  const lines = script.split(/\r?\n/);
  const layers: BpyAnalyzedLayer[] = [];
  const objects: BpyScriptObjectInstruction[] = [];
  const warnings: string[] = [];

  let worldColorHex: string | undefined;
  let lastCreatedIndex = -1;
  const varToObjIndex = new Map<string, number>();
  let activeMaterialName = '';
  let autoOffsetIndex = 0;

  const ensureObj = (varName?: string): BpyScriptObjectInstruction | null => {
    if (varName && varToObjIndex.has(varName)) {
      return objects[varToObjIndex.get(varName)!] ?? null;
    }
    return lastCreatedIndex >= 0 ? objects[lastCreatedIndex] ?? null : null;
  };

  lines.forEach((rawLine, idx) => {
    const lineNumber = idx + 1;
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('import ') || trimmed.startsWith('from ')) {
      return;
    }

    // World background color
    if (/worlds\[|world\.color/i.test(trimmed)) {
      const hex = parseColorFromLine(trimmed);
      if (hex) {
        worldColorHex = hex;
        layers.push({
          id: `bpy-world-${lineNumber}`,
          name: 'World Background',
          layerType: 'world',
          lineNumber,
          rawCode: trimmed,
          colorHex: hex,
        });
      }
      return;
    }

    // Check object/curve/light/camera creation calls
    const matchedPrim = PRIMITIVE_OP_MAP.find((entry) => entry.pattern.test(trimmed));
    if (matchedPrim) {
      const argsMatch = trimmed.match(/\((.*)\)/);
      const args = argsMatch ? argsMatch[1] : '';
      const loc = parseNamedTuple3(args, 'location');
      const rot = parseNamedTuple3(args, 'rotation');
      const scl = parseNamedTuple3(args, 'scale');
      const size = parseScalarArg(args, 'size') ?? parseScalarArg(args, 'radius');

      const position: Vec3Tuple = loc ?? [
        (autoOffsetIndex % 4) * 1.15 - 1.2,
        0.55,
        Math.floor(autoOffsetIndex / 4) * 1.15,
      ];
      if (!loc) autoOffsetIndex += 1;

      const scale: Vec3Tuple = scl
        ? [Math.max(0.03, Math.abs(scl[0])), Math.max(0.03, Math.abs(scl[1])), Math.max(0.03, Math.abs(scl[2]))]
        : size
          ? [clamp(size, 0.08, 4), clamp(size, 0.08, 4), clamp(size, 0.08, 4)]
          : matchedPrim.layerType === 'line'
            ? [1, 1, 1]
            : [0.55, 0.55, 0.55];

      const defaultHex =
        matchedPrim.layerType === 'light'
          ? '#fef08a'
          : matchedPrim.layerType === 'camera'
            ? '#94a3b8'
            : matchedPrim.layerType === 'line'
              ? '#22d3ee'
              : '#38bdf8';

      const uid = `bpy-${Date.now()}-${lineNumber}-${objects.length}`;
      const isLine = matchedPrim.shape === 'line3d';
      const lineLen = scl ? Math.max(0.6, Math.abs(scl[0])) : 1.6;
      const linePoints: Vec3Tuple[] | undefined = isLine
        ? [
            [position[0] - lineLen * 0.5, position[1], position[2]],
            [position[0] + lineLen * 0.5, position[1], position[2]],
          ]
        : undefined;

      const drawn: DrawnObject3D = {
        id: uid,
        name: `${matchedPrim.defaultName}_${objects.length + 1}`,
        shape: matchedPrim.shape,
        position: isLine ? [0, 0, 0] : position,
        rotation: rot ?? [0, 0, 0],
        scale: isLine ? [1, 1, 1] : scale,
        uniformScale: 1,
        color: defaultHex,
        finish: matchedPrim.layerType === 'light' ? 'neon' : 'metallic',
        emissiveIntensity: matchedPrim.layerType === 'light' ? 1.5 : 0,
        linePoints,
        lineRadius: isLine ? 0.045 : undefined,
        createdAt: Date.now() + lineNumber,
      };

      const layerId = `layer-${lineNumber}-${objects.length}`;
      objects.push({
        layerId,
        object: drawn,
        modifiers: [],
      });
      lastCreatedIndex = objects.length - 1;

      layers.push({
        id: layerId,
        name: drawn.name,
        layerType: matchedPrim.layerType,
        lineNumber,
        rawCode: trimmed,
        shape: matchedPrim.shape,
        position: drawn.position,
        rotation: drawn.rotation,
        scale: drawn.scale,
        colorHex: drawn.color,
        finish: drawn.finish,
        linePoints,
        notes: `${matchedPrim.layerType.toUpperCase()} · ${drawn.shape}`,
      });
      return;
    }

    // Bind active object variable: `phone = bpy.context.active_object`
    const bindMatch = trimmed.match(/^([A-Za-z_]\w*)\s*=\s*bpy\.context\.(?:active_object|object)/);
    if (bindMatch && lastCreatedIndex >= 0) {
      varToObjIndex.set(bindMatch[1], lastCreatedIndex);
      return;
    }

    // Rename object: `phone.name = "Smartphone_Frame"`
    const nameMatch = trimmed.match(/^([A-Za-z_]\w*)\.name\s*=\s*["']([^"']+)["']/);
    if (nameMatch) {
      const target = ensureObj(nameMatch[1]);
      if (target) {
        target.object.name = nameMatch[2];
        const lyr = layers.find((l) => l.id === target.layerId);
        if (lyr) lyr.name = nameMatch[2];
      }
      return;
    }

    // Set location / rotation_euler / scale on variable
    const propVecMatch = trimmed.match(/^([A-Za-z_]\w*)\.(location|rotation_euler|scale)\s*=\s*(\([^)]*\))/);
    if (propVecMatch) {
      const target = ensureObj(propVecMatch[1]);
      const vec = parseTuple3(propVecMatch[3]);
      if (target && vec) {
        if (propVecMatch[2] === 'location') target.object.position = vec;
        else if (propVecMatch[2] === 'rotation_euler') target.object.rotation = vec;
        else target.object.scale = [Math.max(0.03, Math.abs(vec[0])), Math.max(0.03, Math.abs(vec[1])), Math.max(0.03, Math.abs(vec[2]))];
        layers.push({
          id: `bpy-xform-${lineNumber}`,
          name: `${target.object.name}.${propVecMatch[2]}`,
          layerType: 'transform',
          lineNumber,
          rawCode: trimmed,
          parentName: target.object.name,
          position: propVecMatch[2] === 'location' ? vec : undefined,
          rotation: propVecMatch[2] === 'rotation_euler' ? vec : undefined,
          scale: propVecMatch[2] === 'scale' ? vec : undefined,
        });
      }
      return;
    }

    // Direct color assignment: `obj.color = "#ef4444"` or `mat.inputs["Base Color"] = (...)`
    const objColorMatch = trimmed.match(/^([A-Za-z_]\w*)\.color\s*=\s*(.+)$/);
    if (objColorMatch) {
      const target = ensureObj(objColorMatch[1]);
      const hex = parseColorFromLine(objColorMatch[2]);
      if (target && hex) {
        target.object.color = hex;
        const lyr = layers.find((l) => l.id === target.layerId);
        if (lyr) lyr.colorHex = hex;
      }
      return;
    }

    // New material declaration
    const matNewMatch = trimmed.match(/materials\.new\(\s*(?:name\s*=\s*)?["']([^"']+)["']\s*\)/);
    if (matNewMatch) {
      activeMaterialName = matNewMatch[1];
      layers.push({
        id: `bpy-mat-${lineNumber}`,
        name: activeMaterialName,
        layerType: 'material',
        lineNumber,
        rawCode: trimmed,
        parentName: ensureObj()?.object.name,
      });
      return;
    }

    // Material BSDF inputs
    if (/Base Color|diffuse_color/i.test(trimmed)) {
      const hex = parseColorFromLine(trimmed);
      const target = ensureObj();
      if (hex && target) {
        target.object.color = hex;
        const lyr = layers.find((l) => l.id === target.layerId);
        if (lyr) lyr.colorHex = hex;
        const matLyr = [...layers].reverse().find((l) => l.layerType === 'material');
        if (matLyr) matLyr.colorHex = hex;
      }
      return;
    }

    if (/Metallic/i.test(trimmed)) {
      const m = trimmed.match(/=\s*(\d+(?:\.\d+)?)/);
      const target = ensureObj();
      if (m && target && parseFloat(m[1]) >= 0.5) {
        target.object.finish = 'metallic';
      }
      return;
    }

    if (/Roughness/i.test(trimmed)) {
      const m = trimmed.match(/=\s*(\d+(?:\.\d+)?)/);
      const target = ensureObj();
      if (m && target) {
        const val = parseFloat(m[1]);
        target.object.finish = val <= 0.25 ? 'glossy' : val >= 0.7 ? 'matte' : target.object.finish;
      }
      return;
    }

    // Modifiers: `bpy.ops.object.modifier_add(type="BEVEL")`
    const modMatch = trimmed.match(/modifier_add\([^)]*type\s*=\s*["']([A-Z_]+)["']/i);
    if (modMatch) {
      const key = modMatch[1].toUpperCase();
      const modId = MODIFIER_ID_MAP[key];
      const target = ensureObj();
      if (modId && target) {
        target.modifiers.push(modId);
        if (modId === 'wireframe') target.object.wireframe = true;
        layers.push({
          id: `bpy-mod-${lineNumber}`,
          name: `${key} Modifier`,
          layerType: 'modifier',
          lineNumber,
          rawCode: trimmed,
          modifierId: modId,
          parentName: target.object.name,
        });
      } else {
        warnings.push(`Line ${lineNumber}: Unknown modifier "${key}" ignored.`);
      }
      return;
    }

    // Keyframe / animation: `obj.keyframe_insert(...)`
    if (/keyframe_insert/i.test(trimmed)) {
      const target = ensureObj();
      const animType: PartAnimationType = /scale/i.test(trimmed)
        ? 'pulseGlow'
        : /location/i.test(trimmed)
          ? 'bounce'
          : 'spinY';
      if (target) {
        target.animation = animType;
        layers.push({
          id: `bpy-anim-${lineNumber}`,
          name: `Keyframe (${animType})`,
          layerType: 'animation',
          lineNumber,
          rawCode: trimmed,
          animationType: animType,
          parentName: target.object.name,
        });
      }
      return;
    }

    // Unrecognized transform/operator statements give clean non-fatal note
    if (/bpy\.ops\.|bpy\.data\./.test(trimmed)) {
      warnings.push(`Line ${lineNumber}: Operator logged for review (${trimmed.slice(0, 48)})`);
    }
  });

  const counts = {
    meshes: layers.filter((l) => l.layerType === 'mesh').length,
    linesAndCurves: layers.filter((l) => l.layerType === 'line' || l.layerType === 'curve').length,
    materials: layers.filter((l) => l.layerType === 'material').length,
    modifiers: layers.filter((l) => l.layerType === 'modifier').length,
    animations: layers.filter((l) => l.layerType === 'animation').length,
    lightsAndCameras: layers.filter((l) => l.layerType === 'light' || l.layerType === 'camera').length,
  };

  return {
    layers,
    objects,
    worldColorHex,
    warnings,
    counts,
    summary: `Analyzed ${layers.length} layer(s): ${objects.length} 3D object(s), ${counts.linesAndCurves} line/curve(s), ${counts.modifiers} modifier(s), ${counts.materials} material(s), ${counts.animations} animation(s).`,
  };
}

export function generateBpyScriptFromPrompt(prompt: string): string {
  const lower = prompt.toLowerCase();

  if (/phone|mobile|மொபைல்|போன்/.test(lower)) {
    return BPY_SCRIPT_TEMPLATES[0].code;
  }
  if (/table|chair|desk|wood|மேசை|நாற்காலி/.test(lower)) {
    return BPY_SCRIPT_TEMPLATES[1].code;
  }
  if (/car|vehicle|sports|கார்/.test(lower)) {
    return BPY_SCRIPT_TEMPLATES[3].code;
  }
  if (/tower|city|building|house|கட்டிடம்|வீடு/.test(lower)) {
    return BPY_SCRIPT_TEMPLATES[4].code;
  }
  if (/ring|neon|reactor|laser|line|கோடு/.test(lower)) {
    return BPY_SCRIPT_TEMPLATES[2].code;
  }

  // Generic smart generator reading color, shape & count
  let shapeOp = 'bpy.ops.mesh.primitive_cube_add';
  let shapeName = 'Generated_Object';
  if (/sphere|ball|கோளம்/.test(lower)) {
    shapeOp = 'bpy.ops.mesh.primitive_uv_sphere_add';
    shapeName = 'Sphere';
  } else if (/cylinder|pillar|pipe/.test(lower)) {
    shapeOp = 'bpy.ops.mesh.primitive_cylinder_add';
    shapeName = 'Cylinder';
  } else if (/cone|pyramid/.test(lower)) {
    shapeOp = 'bpy.ops.mesh.primitive_cone_add';
    shapeName = 'Cone';
  } else if (/torus|donut|ring/.test(lower)) {
    shapeOp = 'bpy.ops.mesh.primitive_torus_add';
    shapeName = 'Torus';
  } else if (/line|curve|beam|arrow/.test(lower)) {
    shapeOp = 'bpy.ops.curve.primitive_bezier_curve_add';
    shapeName = 'Line_Curve';
  }

  const colorHex = parseColorFromLine(lower) ?? '#38bdf8';
  const countMatch = lower.match(/\b([2-6])\b/);
  const count = countMatch ? parseInt(countMatch[1], 10) : 1;
  const addBevel = /bevel|smooth|round/.test(lower);
  const addWire = /wireframe/.test(lower);
  const addAnim = /spin|rotate|animate|சுத்து/.test(lower);

  const blocks: string[] = [
    `# Generated bpy script from prompt: ${prompt.trim()}`,
    `import bpy`,
    ``,
  ];

  for (let i = 0; i < count; i++) {
    const x = count === 1 ? 0 : Number(((i - (count - 1) / 2) * 1.25).toFixed(2));
    blocks.push(`${shapeOp}(location=(${x}, 0.65, 0), scale=(0.48, 0.48, 0.48))`);
    blocks.push(`obj_${i + 1} = bpy.context.active_object`);
    blocks.push(`obj_${i + 1}.name = "${shapeName}_${i + 1}"`);
    blocks.push(`obj_${i + 1}.color = "${colorHex}"`);
    if (addBevel) blocks.push(`bpy.ops.object.modifier_add(type="BEVEL")`);
    if (addWire) blocks.push(`bpy.ops.object.modifier_add(type="WIREFRAME")`);
    if (addAnim) blocks.push(`obj_${i + 1}.keyframe_insert(data_path="rotation_euler")`);
    blocks.push(``);
  }

  return blocks.join('\n');
}

export function exportSceneToBpyScript(
  drawnObjects: readonly DrawnObject3D[],
  activeModelName?: string
): string {
  const lines: string[] = [
    `# Exported from AI Blender Studio (${activeModelName ?? 'Scene'})`,
    `import bpy`,
    ``,
  ];

  drawnObjects.forEach((obj, idx) => {
    const varName = `obj_${idx + 1}`;
    const pos = obj.position.map((n) => n.toFixed(2)).join(', ');
    const scl = obj.scale.map((n) => n.toFixed(2)).join(', ');
    const rot = obj.rotation.map((n) => n.toFixed(2)).join(', ');

    let op = 'bpy.ops.mesh.primitive_cube_add';
    if (obj.shape === 'sphere') op = 'bpy.ops.mesh.primitive_uv_sphere_add';
    else if (obj.shape === 'cylinder') op = 'bpy.ops.mesh.primitive_cylinder_add';
    else if (obj.shape === 'cone' || obj.shape === 'pyramid') op = 'bpy.ops.mesh.primitive_cone_add';
    else if (obj.shape === 'torus') op = 'bpy.ops.mesh.primitive_torus_add';
    else if (obj.shape === 'slottedPlate') op = 'bpy.ops.mesh.primitive_plane_add';
    else if (obj.shape === 'circleLine') op = 'bpy.ops.mesh.primitive_circle_add';
    else if (obj.shape === 'line3d' || obj.shape === 'sCurvePipe' || obj.shape === 'arrow3d') {
      op = 'bpy.ops.curve.primitive_bezier_curve_add';
    }

    lines.push(`${op}(location=(${pos}), rotation=(${rot}), scale=(${scl}))`);
    lines.push(`${varName} = bpy.context.active_object`);
    lines.push(`${varName}.name = "${obj.name.replace(/"/g, '')}"`);
    lines.push(`${varName}.color = "${obj.color}"`);
    if (obj.wireframe) lines.push(`bpy.ops.object.modifier_add(type="WIREFRAME")`);
    lines.push(``);
  });

  if (drawnObjects.length === 0) {
    lines.push('# No custom drawn objects yet — add a mesh or line first!');
  }

  return lines.join('\n');
}
