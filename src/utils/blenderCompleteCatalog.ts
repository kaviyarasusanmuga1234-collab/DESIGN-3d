import type {
  BlenderToolId,
  DrawnObject3D,
  DrawnPrimitiveChild,
  HandDrawFinishType,
  HandDrawPrimitiveType,
  RenderMode,
  Vec3Tuple,
} from '../types/hololab';

export type BlenderInteractionMode =
  | 'object'
  | 'edit'
  | 'sculpt'
  | 'texture_paint'
  | 'pose';

export type BlenderEditSelectMode = 'vertex' | 'edge' | 'face';

export type BlenderWorkspaceId =
  | 'layout'
  | 'modeling'
  | 'sculpting'
  | 'uv_editing'
  | 'texture_paint'
  | 'shading'
  | 'animation'
  | 'rendering'
  | 'compositing'
  | 'geometry_nodes'
  | 'scripting'
  | '2d_animation'
  | 'vfx'
  | 'video_editing';

export type BlenderCatalogActionKind =
  | { type: 'spawn_object'; creationId: BlenderObjectCreationId }
  | { type: 'blender_tool'; toolId: BlenderToolId }
  | { type: 'modifier'; modifierId: BlenderModifierId }
  | { type: 'workspace'; workspaceId: BlenderWorkspaceId }
  | { type: 'mode'; mode: BlenderInteractionMode }
  | { type: 'select_mode'; selectMode: BlenderEditSelectMode }
  | { type: 'transform'; transformId: string }
  | { type: 'mesh_edit'; editId: string }
  | { type: 'cleanup'; cleanupId: string }
  | { type: 'render_mode'; renderMode: RenderMode }
  | { type: 'toggle_wireframe' }
  | { type: 'toggle_xray' }
  | { type: 'toggle_grid' }
  | { type: 'toggle_rig' }
  | { type: 'toggle_animate' }
  | { type: 'toggle_measure' }
  | { type: 'duplicate' }
  | { type: 'delete' }
  | { type: 'join' }
  | { type: 'separate' }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'open_tab'; tab: 'az' | 'workspaces' | 'object' | 'edit' | 'modifiers' | 'python' }
  | { type: 'log_only' };

export interface BlenderAZItem {
  id: string;
  letter: string;
  name: string;
  purpose: string;
  category:
    | 'Modeling'
    | 'Object'
    | 'Editing'
    | 'Modifiers'
    | 'Sculpting'
    | 'Shading & Materials'
    | 'Rendering & VFX'
    | 'Animation & Rigging'
    | 'Physics & Sim'
    | 'Nodes & Scripting'
    | 'Viewport & UI'
    | 'Video & Audio'
    | 'Files & Data';
  shortcut?: string;
  bpy: string;
  action: BlenderCatalogActionKind;
}

export interface BlenderWorkspaceSpec {
  id: BlenderWorkspaceId;
  name: string;
  description: string;
  renderMode: RenderMode;
  interactionMode: BlenderInteractionMode;
  showGrid: boolean;
  showWireframe: boolean;
  showRig: boolean;
  bpy: string;
}

export type BlenderObjectCreationId =
  | 'mesh'
  | 'cube'
  | 'uv_sphere'
  | 'icosphere'
  | 'cylinder'
  | 'cone'
  | 'torus'
  | 'plane'
  | 'circle'
  | 'grid'
  | 'monkey'
  | 'curve'
  | 'bezier_curve'
  | 'nurbs_curve'
  | 'text'
  | 'metaball'
  | 'empty'
  | 'armature'
  | 'light'
  | 'camera'
  | 'speaker'
  | 'grease_pencil';

export interface BlenderObjectCreationSpec {
  id: BlenderObjectCreationId;
  name: string;
  group: 'Mesh' | 'Curves & Text' | 'Rig & Scene' | 'Organic & Draw';
  description: string;
  shortcut?: string;
  bpy: string;
}

export interface BlenderToolEntry {
  id: string;
  name: string;
  purpose: string;
  shortcut?: string;
  bpy: string;
  action: BlenderCatalogActionKind;
}

export type BlenderModifierId =
  | 'array'
  | 'bevel'
  | 'boolean'
  | 'build'
  | 'decimate'
  | 'edge_split'
  | 'geometry_nodes'
  | 'mirror'
  | 'multiresolution'
  | 'remesh'
  | 'screw'
  | 'skin'
  | 'solidify'
  | 'subdivision_surface'
  | 'triangulate'
  | 'weld'
  | 'wireframe'
  | 'displace'
  | 'shrinkwrap'
  | 'lattice';

export interface BlenderModifierSpec {
  id: BlenderModifierId;
  name: string;
  category: 'Generate' | 'Deform' | 'Modify' | 'Nodes';
  description: string;
  defaultStrength: number;
  strengthLabel: string;
  min: number;
  max: number;
  step: number;
  bpy: string;
}

export interface BlenderAppliedModifier {
  uid: string;
  modifierId: BlenderModifierId;
  name: string;
  enabled: boolean;
  strength: number;
  count?: number;
  axis?: 'X' | 'Y' | 'Z';
}

export interface BlenderPropertySpec {
  id: string;
  name: string;
  description: string;
  bpy: string;
}

export interface BlenderWorkflowStep {
  step: number;
  title: string;
  description: string;
  actionLabel: string;
  action: BlenderCatalogActionKind;
}

export interface BlenderOfficialResource {
  id: string;
  title: string;
  url: string;
  description: string;
}

export interface BlenderScriptLogEntry {
  id: string;
  timestamp: string;
  label: string;
  code: string;
}

export const BLENDER_ALPHABET: readonly string[] = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export const BLENDER_WORKSPACES: readonly BlenderWorkspaceSpec[] = [
  {
    id: 'layout',
    name: 'Layout',
    description: 'Arrange scene objects, cameras, lights, and overall staging.',
    renderMode: 'realistic',
    interactionMode: 'object',
    showGrid: true,
    showWireframe: false,
    showRig: false,
    bpy: "bpy.context.window.workspace = bpy.data.workspaces['Layout']",
  },
  {
    id: 'modeling',
    name: 'Modeling',
    description: 'Edit vertices, edges, faces, and build clean mesh topology.',
    renderMode: 'realistic',
    interactionMode: 'edit',
    showGrid: true,
    showWireframe: true,
    showRig: false,
    bpy: "bpy.context.window.workspace = bpy.data.workspaces['Modeling']",
  },
  {
    id: 'sculpting',
    name: 'Sculpting',
    description: 'Shape organic forms with dynamic clay and smooth brushes.',
    renderMode: 'realistic',
    interactionMode: 'sculpt',
    showGrid: false,
    showWireframe: false,
    showRig: false,
    bpy: "bpy.context.window.workspace = bpy.data.workspaces['Sculpting']",
  },
  {
    id: 'uv_editing',
    name: 'UV Editing',
    description: 'Unwrap 3D surfaces onto 2D texture coordinates.',
    renderMode: 'hologram',
    interactionMode: 'edit',
    showGrid: true,
    showWireframe: true,
    showRig: false,
    bpy: "bpy.context.window.workspace = bpy.data.workspaces['UV Editing']",
  },
  {
    id: 'texture_paint',
    name: 'Texture Paint',
    description: 'Paint albedo, roughness, and surface details directly on 3D meshes.',
    renderMode: 'realistic',
    interactionMode: 'texture_paint',
    showGrid: false,
    showWireframe: false,
    showRig: false,
    bpy: "bpy.context.window.workspace = bpy.data.workspaces['Texture Paint']",
  },
  {
    id: 'shading',
    name: 'Shading',
    description: 'Design PBR materials, metalness, roughness, and node graphs.',
    renderMode: 'realistic',
    interactionMode: 'object',
    showGrid: true,
    showWireframe: false,
    showRig: false,
    bpy: "bpy.context.window.workspace = bpy.data.workspaces['Shading']",
  },
  {
    id: 'animation',
    name: 'Animation',
    description: 'Animate objects, rigs, keyframes, and motion curves.',
    renderMode: 'realistic',
    interactionMode: 'pose',
    showGrid: true,
    showWireframe: false,
    showRig: true,
    bpy: "bpy.context.window.workspace = bpy.data.workspaces['Animation']",
  },
  {
    id: 'rendering',
    name: 'Rendering',
    description: 'Configure lighting, exposure, and final frame render output.',
    renderMode: 'realistic',
    interactionMode: 'object',
    showGrid: false,
    showWireframe: false,
    showRig: false,
    bpy: "bpy.context.window.workspace = bpy.data.workspaces['Rendering']",
  },
  {
    id: 'compositing',
    name: 'Compositing',
    description: 'Layer color grading, glow, glare, and post-processing effects.',
    renderMode: 'hologram',
    interactionMode: 'object',
    showGrid: false,
    showWireframe: false,
    showRig: false,
    bpy: "bpy.context.window.workspace = bpy.data.workspaces['Compositing']",
  },
  {
    id: 'geometry_nodes',
    name: 'Geometry Nodes',
    description: 'Create procedural geometry, arrays, and parametric generators.',
    renderMode: 'hologram',
    interactionMode: 'object',
    showGrid: true,
    showWireframe: true,
    showRig: false,
    bpy: "bpy.context.window.workspace = bpy.data.workspaces['Geometry Nodes']",
  },
  {
    id: 'scripting',
    name: 'Scripting',
    description: 'Automate Blender tasks and object creation using Python (bpy).',
    renderMode: 'realistic',
    interactionMode: 'object',
    showGrid: true,
    showWireframe: false,
    showRig: false,
    bpy: "bpy.context.window.workspace = bpy.data.workspaces['Scripting']",
  },
  {
    id: '2d_animation',
    name: '2D Animation',
    description: 'Draw 2D/3D Grease Pencil strokes, annotations, and storyboards.',
    renderMode: 'hologram',
    interactionMode: 'object',
    showGrid: true,
    showWireframe: false,
    showRig: false,
    bpy: "bpy.context.window.workspace = bpy.data.workspaces['2D Animation']",
  },
  {
    id: 'vfx',
    name: 'VFX',
    description: 'Motion tracking, camera solve, and holographic masking.',
    renderMode: 'hologram',
    interactionMode: 'object',
    showGrid: true,
    showWireframe: false,
    showRig: false,
    bpy: "bpy.context.window.workspace = bpy.data.workspaces['VFX']",
  },
  {
    id: 'video_editing',
    name: 'Video Editing',
    description: 'Sequence clips, audio tracks, fades, and timeline transitions.',
    renderMode: 'realistic',
    interactionMode: 'object',
    showGrid: false,
    showWireframe: false,
    showRig: false,
    bpy: "bpy.context.window.workspace = bpy.data.workspaces['Video Editing']",
  },
] as const;

export const BLENDER_OBJECT_CREATIONS: readonly BlenderObjectCreationSpec[] = [
  { id: 'mesh', name: 'Mesh', group: 'Mesh', description: 'Base polygonal mesh primitive container', shortcut: 'Shift+A', bpy: 'bpy.ops.mesh.primitive_cube_add(size=1)' },
  { id: 'cube', name: 'Cube', group: 'Mesh', description: 'Six-faced box primitive for hard-surface modeling', shortcut: 'Shift+A → M → C', bpy: 'bpy.ops.mesh.primitive_cube_add(size=2, location=(0, 0, 0))' },
  { id: 'uv_sphere', name: 'UV Sphere', group: 'Mesh', description: 'Latitude/longitude segmented smooth sphere', bpy: 'bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=32, ring_count=16)' },
  { id: 'icosphere', name: 'Icosphere', group: 'Mesh', description: 'Uniformly triangulated geodesic icosphere', bpy: 'bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1)' },
  { id: 'cylinder', name: 'Cylinder', group: 'Mesh', description: 'Extruded circular drum or column mesh', bpy: 'bpy.ops.mesh.primitive_cylinder_add(radius=0.8, depth=2)' },
  { id: 'cone', name: 'Cone', group: 'Mesh', description: 'Tapered circular apex mesh', bpy: 'bpy.ops.mesh.primitive_cone_add(radius1=1, depth=2)' },
  { id: 'torus', name: 'Torus', group: 'Mesh', description: 'Revolved donut ring geometry', bpy: 'bpy.ops.mesh.primitive_torus_add(major_radius=1, minor_radius=0.28)' },
  { id: 'plane', name: 'Plane', group: 'Mesh', description: 'Flat 2D quadrilateral ground or reference plane', bpy: 'bpy.ops.mesh.primitive_plane_add(size=2)' },
  { id: 'circle', name: 'Circle', group: 'Mesh', description: 'Flat circular loop or disc ring', bpy: 'bpy.ops.mesh.primitive_circle_add(radius=1, vertices=32)' },
  { id: 'grid', name: 'Grid', group: 'Mesh', description: 'Subdivided lattice mesh grid for terrain or cloth', bpy: 'bpy.ops.mesh.primitive_grid_add(x_subdivisions=6, y_subdivisions=6, size=2)' },
  { id: 'monkey', name: 'Monkey (Suzanne)', group: 'Mesh', description: 'Classic Blender Suzanne test mascot head mesh', bpy: 'bpy.ops.mesh.primitive_monkey_add(size=1.5)' },
  { id: 'curve', name: 'Curve', group: 'Curves & Text', description: 'Smooth 3D spline path curve object', bpy: 'bpy.ops.curve.primitive_bezier_curve_add()' },
  { id: 'bezier_curve', name: 'Bezier Curve', group: 'Curves & Text', description: 'Handle-controlled parametric Bezier spline', bpy: 'bpy.ops.curve.primitive_bezier_curve_add(location=(0, 0, 0))' },
  { id: 'nurbs_curve', name: 'NURBS Curve', group: 'Curves & Text', description: 'Smooth weighted NURBS curve for industrial contours', bpy: 'bpy.ops.curve.primitive_nurbs_curve_add(location=(0, 0, 0))' },
  { id: 'text', name: 'Text', group: 'Curves & Text', description: '3D extruded typographic text mesh object', bpy: 'bpy.ops.object.text_add(location=(0, 0, 0))' },
  { id: 'metaball', name: 'Metaball', group: 'Organic & Draw', description: 'Blended implicit organic blob cluster', bpy: 'bpy.ops.object.metaball_add(type="BALL")' },
  { id: 'empty', name: 'Empty', group: 'Rig & Scene', description: 'Non-rendering XYZ axis helper & parent pivot', bpy: 'bpy.ops.object.empty_add(type="ARROWS")' },
  { id: 'armature', name: 'Armature', group: 'Rig & Scene', description: 'Hierarchical bone rig skeleton for animation', bpy: 'bpy.ops.object.armature_add(location=(0, 0, 0))' },
  { id: 'light', name: 'Light', group: 'Rig & Scene', description: 'Scene illumination lamp rig object', bpy: 'bpy.ops.object.light_add(type="POINT", location=(0, 2, 0))' },
  { id: 'camera', name: 'Camera', group: 'Rig & Scene', description: 'Viewport & render capture camera rig', bpy: 'bpy.ops.object.camera_add(location=(0, -3, 1.5))' },
  { id: 'speaker', name: 'Speaker', group: 'Rig & Scene', description: 'Spatial 3D audio source speaker enclosure', bpy: 'bpy.ops.object.speaker_add(location=(0, 0, 0))' },
  { id: 'grease_pencil', name: 'Grease Pencil', group: 'Organic & Draw', description: '3D viewport freehand annotation & stroke layer', bpy: 'bpy.ops.object.gpencil_add(type="EMPTY")' },
] as const;

export const BLENDER_OBJECT_TRANSFORMS: readonly BlenderToolEntry[] = [
  { id: 'move', name: 'Move / Grab', purpose: 'Translate object along XYZ axes', shortcut: 'G', bpy: 'bpy.ops.transform.translate(value=(0.5, 0, 0))', action: { type: 'transform', transformId: 'move_x_pos' } },
  { id: 'rotate', name: 'Rotate', purpose: 'Rotate object around center or pivot', shortcut: 'R', bpy: 'bpy.ops.transform.rotate(value=0.5236, orient_axis="Y")', action: { type: 'transform', transformId: 'rotate_y_30' } },
  { id: 'scale', name: 'Scale', purpose: 'Uniformly or axially resize object', shortcut: 'S', bpy: 'bpy.ops.transform.resize(value=(1.15, 1.15, 1.15))', action: { type: 'transform', transformId: 'scale_up' } },
  { id: 'duplicate', name: 'Duplicate Object', purpose: 'Create an independent copy of selected object', shortcut: 'Shift+D', bpy: 'bpy.ops.object.duplicate_move()', action: { type: 'duplicate' } },
  { id: 'delete', name: 'Delete Object', purpose: 'Remove selected object from scene', shortcut: 'X', bpy: 'bpy.ops.object.delete(use_global=False)', action: { type: 'delete' } },
  { id: 'apply_transform', name: 'Apply Transform', purpose: 'Bake current location/rotation/scale into mesh data', shortcut: 'Ctrl+A', bpy: 'bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)', action: { type: 'transform', transformId: 'apply_transform' } },
  { id: 'clear_location', name: 'Clear Location', purpose: 'Reset object position back to origin (0, 0, 0)', shortcut: 'Alt+G', bpy: 'bpy.ops.object.location_clear()', action: { type: 'transform', transformId: 'clear_location' } },
  { id: 'clear_rotation', name: 'Clear Rotation', purpose: 'Reset object rotation angles to zero', shortcut: 'Alt+R', bpy: 'bpy.ops.object.rotation_clear()', action: { type: 'transform', transformId: 'clear_rotation' } },
  { id: 'clear_scale', name: 'Clear Scale', purpose: 'Reset object scale back to 1.0', shortcut: 'Alt+S', bpy: 'bpy.ops.object.scale_clear()', action: { type: 'transform', transformId: 'clear_scale' } },
  { id: 'mirror', name: 'Mirror', purpose: 'Flip or mirror object symmetrically across axis', shortcut: 'Ctrl+M', bpy: 'bpy.ops.transform.mirror(constraint_axis=(True, False, False))', action: { type: 'blender_tool', toolId: 'mirror' } },
  { id: 'join', name: 'Join Objects', purpose: 'Combine multiple selected objects into one', shortcut: 'Ctrl+J', bpy: 'bpy.ops.object.join()', action: { type: 'join' } },
  { id: 'separate', name: 'Separate Objects', purpose: 'Split parts into independent objects', shortcut: 'P', bpy: 'bpy.ops.mesh.separate(type="LOOSE")', action: { type: 'separate' } },
  { id: 'parent', name: 'Parent Object', purpose: 'Attach selected child to active parent object', shortcut: 'Ctrl+P', bpy: 'bpy.ops.object.parent_set(type="OBJECT")', action: { type: 'transform', transformId: 'parent' } },
  { id: 'unparent', name: 'Clear Parent', purpose: 'Detach selected object from its parent', shortcut: 'Alt+P', bpy: 'bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")', action: { type: 'transform', transformId: 'unparent' } },
  { id: 'set_origin', name: 'Set Origin', purpose: 'Center pivot point to geometry bounds', shortcut: 'Object Menu', bpy: 'bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="MEDIAN")', action: { type: 'transform', transformId: 'set_origin' } },
] as const;

export const BLENDER_OBJECT_MANAGEMENT: readonly BlenderToolEntry[] = [
  { id: 'outliner', name: 'Outliner', purpose: 'Hierarchical tree of all scene objects', bpy: 'bpy.data.objects', action: { type: 'open_tab', tab: 'object' } },
  { id: 'collections', name: 'Collections', purpose: 'Organize scene assets into nested folders', bpy: 'bpy.data.collections.new("Collection")', action: { type: 'log_only' } },
  { id: 'object_properties', name: 'Object Properties', purpose: 'Inspect transform, dimensions, and shading', bpy: 'bpy.context.object', action: { type: 'open_tab', tab: 'modifiers' } },
  { id: 'object_constraints', name: 'Object Constraints', purpose: 'Link track-to, limit, and copy transforms', bpy: 'obj.constraints.new("TRACK_TO")', action: { type: 'open_tab', tab: 'modifiers' } },
  { id: 'parent_child', name: 'Parent / Child Objects', purpose: 'Drive child transforms via parent hierarchy', bpy: 'child.parent = parent', action: { type: 'transform', transformId: 'parent' } },
  { id: 'visibility', name: 'Visibility Control', purpose: 'Show or hide objects in viewport/render', bpy: 'obj.hide_viewport = not obj.hide_viewport', action: { type: 'transform', transformId: 'toggle_visibility' } },
  { id: 'viewport_display', name: 'Viewport Display', purpose: 'Switch wireframe cage, X-Ray, or solid shading', bpy: 'obj.display_type = "WIRE"', action: { type: 'toggle_wireframe' } },
  { id: 'object_relations', name: 'Object Relations', purpose: 'Manage parent links and tracking targets', bpy: 'bpy.ops.object.relations_make()', action: { type: 'open_tab', tab: 'modifiers' } },
  { id: 'object_linking', name: 'Object Linking', purpose: 'Share mesh or material data blocks across objects', bpy: 'bpy.ops.object.make_links_data(type="MATERIAL")', action: { type: 'log_only' } },
  { id: 'object_duplication', name: 'Object Duplication', purpose: 'Clone selected object cleanly in scene', bpy: 'bpy.ops.object.duplicate()', action: { type: 'duplicate' } },
  { id: 'object_instancing', name: 'Object Instancing', purpose: 'Create lightweight linked array instances', bpy: 'bpy.ops.object.duplicate(linked=True)', action: { type: 'modifier', modifierId: 'array' } },
  { id: 'object_naming', name: 'Object Naming', purpose: 'Rename selected scene objects clearly', bpy: 'bpy.context.object.name = "RenamedObject"', action: { type: 'open_tab', tab: 'modifiers' } },
  { id: 'object_selection', name: 'Object Selection', purpose: 'Select or focus active 3D object in Outliner', bpy: 'obj.select_set(True)', action: { type: 'open_tab', tab: 'object' } },
  { id: 'object_grouping', name: 'Object Grouping', purpose: 'Group & merge selected objects into one unit', bpy: 'bpy.ops.object.join()', action: { type: 'join' } },
] as const;

export const BLENDER_EDIT_SELECTIONS: readonly BlenderToolEntry[] = [
  { id: 'vertex_select', name: 'Vertex Select', purpose: 'Select individual mesh corner points', shortcut: '1', bpy: 'bpy.context.tool_settings.mesh_select_mode = (True, False, False)', action: { type: 'select_mode', selectMode: 'vertex' } },
  { id: 'edge_select', name: 'Edge Select', purpose: 'Select connecting lines between vertices', shortcut: '2', bpy: 'bpy.context.tool_settings.mesh_select_mode = (False, True, False)', action: { type: 'select_mode', selectMode: 'edge' } },
  { id: 'face_select', name: 'Face Select', purpose: 'Select polygonal surface faces', shortcut: '3', bpy: 'bpy.context.tool_settings.mesh_select_mode = (False, False, True)', action: { type: 'select_mode', selectMode: 'face' } },
  { id: 'select_all', name: 'Select All', purpose: 'Select every element in active mesh', shortcut: 'A', bpy: 'bpy.ops.mesh.select_all(action="SELECT")', action: { type: 'transform', transformId: 'select_all' } },
  { id: 'deselect_all', name: 'Deselect All', purpose: 'Clear current selection cleanly', shortcut: 'Alt+A', bpy: 'bpy.ops.mesh.select_all(action="DESELECT")', action: { type: 'transform', transformId: 'deselect_all' } },
  { id: 'box_select', name: 'Box Select', purpose: 'Drag rectangular marquee to select elements', shortcut: 'B', bpy: 'bpy.ops.view3d.select_box()', action: { type: 'mode', mode: 'edit' } },
  { id: 'circle_select', name: 'Circle Select', purpose: 'Paint selection with circular brush radius', shortcut: 'C', bpy: 'bpy.ops.view3d.select_circle()', action: { type: 'mode', mode: 'edit' } },
  { id: 'lasso_select', name: 'Lasso Select', purpose: 'Draw freehand lasso boundary for selection', shortcut: 'Ctrl+Right Click', bpy: 'bpy.ops.view3d.select_lasso()', action: { type: 'mode', mode: 'edit' } },
  { id: 'invert_selection', name: 'Invert Selection', purpose: 'Swap selected and unselected elements', shortcut: 'Ctrl+I', bpy: 'bpy.ops.mesh.select_all(action="INVERT")', action: { type: 'log_only' } },
  { id: 'select_linked', name: 'Select Linked', purpose: 'Select all connected geometry islands', shortcut: 'L', bpy: 'bpy.ops.mesh.select_linked()', action: { type: 'log_only' } },
  { id: 'select_similar', name: 'Select Similar', purpose: 'Match elements with similar area/normal/angle', shortcut: 'Shift+G', bpy: 'bpy.ops.mesh.select_similar(type="NORMAL")', action: { type: 'log_only' } },
  { id: 'select_loops', name: 'Select Loops', purpose: 'Select continuous ring or loop of edges', shortcut: 'Alt+Click', bpy: 'bpy.ops.mesh.loop_multi_select(ring=False)', action: { type: 'log_only' } },
] as const;

export const BLENDER_MESH_EDIT_TOOLS: readonly BlenderToolEntry[] = [
  { id: 'extrude', name: 'Extrude', purpose: 'Extend faces, edges, or vertices outward', shortcut: 'E', bpy: 'bpy.ops.mesh.extrude_region_move()', action: { type: 'blender_tool', toolId: 'extrude' } },
  { id: 'inset_faces', name: 'Inset Faces', purpose: 'Create inner bordered faces inside selection', shortcut: 'I', bpy: 'bpy.ops.mesh.inset(thickness=0.08)', action: { type: 'mesh_edit', editId: 'inset' } },
  { id: 'bevel', name: 'Bevel', purpose: 'Chamfer sharp edges for realistic highlights', shortcut: 'Ctrl+B', bpy: 'bpy.ops.mesh.bevel(offset=0.08, segments=3)', action: { type: 'blender_tool', toolId: 'bevel' } },
  { id: 'loop_cut', name: 'Loop Cut', purpose: 'Insert continuous ring of edge segments', shortcut: 'Ctrl+R', bpy: 'bpy.ops.mesh.loopcut_slide(MESH_OT_loopcut={"number_cuts": 2})', action: { type: 'blender_tool', toolId: 'subdivide' } },
  { id: 'knife', name: 'Knife Tool', purpose: 'Slice custom edge cuts across mesh faces', shortcut: 'K', bpy: 'bpy.ops.mesh.knife_tool()', action: { type: 'mesh_edit', editId: 'knife' } },
  { id: 'bridge_loops', name: 'Bridge Edge Loops', purpose: 'Connect two open loops with bridging faces', shortcut: 'F3', bpy: 'bpy.ops.mesh.bridge_edge_loops()', action: { type: 'join' } },
  { id: 'merge_vertices', name: 'Merge Vertices', purpose: 'Collapse selected vertices into a single point', shortcut: 'M', bpy: 'bpy.ops.mesh.merge(type="CENTER")', action: { type: 'join' } },
  { id: 'dissolve', name: 'Dissolve', purpose: 'Remove geometry without leaving open holes', shortcut: 'X', bpy: 'bpy.ops.mesh.dissolve_mode()', action: { type: 'mesh_edit', editId: 'dissolve' } },
  { id: 'fill', name: 'Fill', purpose: 'Create a new face bridging selected edges', shortcut: 'F', bpy: 'bpy.ops.mesh.edge_face_add()', action: { type: 'mesh_edit', editId: 'fill' } },
  { id: 'grid_fill', name: 'Grid Fill', purpose: 'Fill closed edge loop with neat quad grid', shortcut: 'Ctrl+F', bpy: 'bpy.ops.mesh.fill_grid()', action: { type: 'mesh_edit', editId: 'grid_fill' } },
  { id: 'subdivide', name: 'Subdivide', purpose: 'Split faces into denser smooth quad geometry', shortcut: 'Edge Menu', bpy: 'bpy.ops.mesh.subdivide(number_cuts=2)', action: { type: 'blender_tool', toolId: 'subdivide' } },
  { id: 'separate', name: 'Separate', purpose: 'Break selection out into its own object', shortcut: 'P', bpy: 'bpy.ops.mesh.separate(type="SELECTED")', action: { type: 'separate' } },
  { id: 'rip', name: 'Rip', purpose: 'Tear vertices/edges apart to open a seam', shortcut: 'V', bpy: 'bpy.ops.mesh.rip_move()', action: { type: 'separate' } },
  { id: 'edge_slide', name: 'Edge Slide', purpose: 'Slide edge loop smoothly along neighboring faces', shortcut: 'G G', bpy: 'bpy.ops.transform.edge_slide(value=0.25)', action: { type: 'mesh_edit', editId: 'edge_slide' } },
  { id: 'vertex_slide', name: 'Vertex Slide', purpose: 'Slide vertex cleanly along connected edge', shortcut: 'Shift+V', bpy: 'bpy.ops.transform.vert_slide(value=0.25)', action: { type: 'mesh_edit', editId: 'vertex_slide' } },
  { id: 'spin', name: 'Spin', purpose: 'Revolve geometry radially around cursor axis', shortcut: 'Mesh Tool', bpy: 'bpy.ops.mesh.spin(steps=12, angle=6.28319)', action: { type: 'transform', transformId: 'rotate_y_30' } },
  { id: 'screw', name: 'Screw', purpose: 'Sweep profile in a helical spiral pattern', shortcut: 'Mesh Menu', bpy: 'bpy.ops.mesh.screw(steps=16, turns=2)', action: { type: 'modifier', modifierId: 'screw' } },
  { id: 'shrink_fatten', name: 'Shrink / Fatten', purpose: 'Push faces inward/outward along normals', shortcut: 'Alt+S', bpy: 'bpy.ops.transform.shrink_fatten(value=0.08)', action: { type: 'mesh_edit', editId: 'fatten' } },
  { id: 'shear', name: 'Shear', purpose: 'Slant geometry along selected axis plane', shortcut: 'Shift+Ctrl+Alt+S', bpy: 'bpy.ops.transform.shear(value=0.25)', action: { type: 'mesh_edit', editId: 'shear' } },
  { id: 'bisect', name: 'Bisect', purpose: 'Slice a mesh cleanly along a cutting plane', shortcut: 'Mesh Menu', bpy: 'bpy.ops.mesh.bisect()', action: { type: 'mesh_edit', editId: 'bisect' } },
] as const;

export const BLENDER_TRANSFORM_EDITING: readonly BlenderToolEntry[] = [
  { id: 'move_vertex', name: 'Move Vertex', purpose: 'Translate selected vertex point', bpy: 'bpy.ops.transform.translate()', action: { type: 'transform', transformId: 'move_y_pos' } },
  { id: 'move_edge', name: 'Move Edge', purpose: 'Shift edge segment in 3D space', bpy: 'bpy.ops.transform.translate()', action: { type: 'transform', transformId: 'move_x_pos' } },
  { id: 'move_face', name: 'Move Face', purpose: 'Offset face along plane or normal', bpy: 'bpy.ops.transform.translate()', action: { type: 'transform', transformId: 'move_z_pos' } },
  { id: 'rotate_vertex', name: 'Rotate Vertex', purpose: 'Orbit vertices around active pivot', bpy: 'bpy.ops.transform.rotate()', action: { type: 'transform', transformId: 'rotate_y_30' } },
  { id: 'rotate_edge', name: 'Rotate Edge', purpose: 'Angle selected edge segment', bpy: 'bpy.ops.transform.rotate()', action: { type: 'transform', transformId: 'rotate_x_15' } },
  { id: 'rotate_face', name: 'Rotate Face', purpose: 'Tilt face orientation cleanly', bpy: 'bpy.ops.transform.rotate()', action: { type: 'transform', transformId: 'rotate_z_15' } },
  { id: 'scale_vertex', name: 'Scale Vertex', purpose: 'Spread or pinch vertices relative to center', bpy: 'bpy.ops.transform.resize()', action: { type: 'transform', transformId: 'scale_up' } },
  { id: 'scale_edge', name: 'Scale Edge', purpose: 'Lengthen or shorten selected edge', bpy: 'bpy.ops.transform.resize()', action: { type: 'transform', transformId: 'scale_up' } },
  { id: 'scale_face', name: 'Scale Face', purpose: 'Grow or shrink selected face area', bpy: 'bpy.ops.transform.resize()', action: { type: 'transform', transformId: 'scale_down' } },
  { id: 'normal_transform', name: 'Normal Transform', purpose: 'Transform geometry along surface normal', bpy: 'bpy.ops.transform.translate(orient_type="NORMAL")', action: { type: 'mesh_edit', editId: 'fatten' } },
  { id: 'proportional_editing', name: 'Proportional Editing', purpose: 'Soft falloff deformation across neighbors', shortcut: 'O', bpy: 'bpy.context.tool_settings.use_proportional_edit = True', action: { type: 'log_only' } },
  { id: 'snap_tools', name: 'Snap Tools', purpose: 'Snap vertices/objects precisely to grid', shortcut: 'Shift+Tab', bpy: 'bpy.context.tool_settings.use_snap = True', action: { type: 'toggle_grid' } },
  { id: 'pivot_point', name: 'Pivot Point', purpose: 'Set rotation/scale center to cursor or median', shortcut: '.', bpy: 'bpy.context.scene.tool_settings.transform_pivot_point = "MEDIAN_POINT"', action: { type: 'transform', transformId: 'set_origin' } },
  { id: 'transform_orientation', name: 'Transform Orientation', purpose: 'Switch between Global, Local, and Normal axes', shortcut: ',', bpy: 'bpy.context.scene.transform_orientation_slots[0].type = "GLOBAL"', action: { type: 'log_only' } },
  { id: 'axis_constraints', name: 'Axis Constraints (X/Y/Z)', purpose: 'Lock transforms cleanly to X, Y, or Z axis', shortcut: 'X / Y / Z', bpy: 'bpy.ops.transform.translate(constraint_axis=(True, False, False))', action: { type: 'toggle_grid' } },
] as const;

export const BLENDER_MESH_CLEANUP: readonly BlenderToolEntry[] = [
  { id: 'merge_by_distance', name: 'Merge by Distance', purpose: 'Weld overlapping duplicate vertices automatically', bpy: 'bpy.ops.mesh.remove_doubles(threshold=0.001)', action: { type: 'cleanup', cleanupId: 'merge_by_distance' } },
  { id: 'recalc_normals', name: 'Recalculate Normals', purpose: 'Point all face normals consistently outward', bpy: 'bpy.ops.mesh.normals_make_consistent(inside=False)', action: { type: 'cleanup', cleanupId: 'recalc_normals' } },
  { id: 'delete_loose', name: 'Delete Loose', purpose: 'Remove orphaned vertices and stray edges', bpy: 'bpy.ops.mesh.delete_loose()', action: { type: 'cleanup', cleanupId: 'delete_loose' } },
  { id: 'degenerate_dissolve', name: 'Degenerate Dissolve', purpose: 'Collapse zero-area faces and zero-length edges', bpy: 'bpy.ops.mesh.dissolve_degenerate()', action: { type: 'cleanup', cleanupId: 'degenerate_dissolve' } },
  { id: 'limited_dissolve', name: 'Limited Dissolve', purpose: 'Simplify flat coplanar faces cleanly', bpy: 'bpy.ops.mesh.dissolve_limited(angle_limit=0.087)', action: { type: 'cleanup', cleanupId: 'limited_dissolve' } },
  { id: 'clean_up', name: 'Clean Up Menu', purpose: 'Run non-manifold and stray topology checks', bpy: 'bpy.ops.mesh.select_non_manifold()', action: { type: 'cleanup', cleanupId: 'clean_up' } },
  { id: 'fill_holes', name: 'Fill Holes', purpose: 'Close open boundary loops automatically', bpy: 'bpy.ops.mesh.fill_holes(sides=0)', action: { type: 'cleanup', cleanupId: 'fill_holes' } },
  { id: 'split_edges', name: 'Split Edges', purpose: 'Detach shared edges for crisp hard creases', bpy: 'bpy.ops.mesh.edge_split()', action: { type: 'modifier', modifierId: 'edge_split' } },
  { id: 'smooth_vertices', name: 'Smooth Vertices', purpose: 'Relax jagged vertex positions smoothly', bpy: 'bpy.ops.mesh.vertices_smooth(factor=0.5)', action: { type: 'blender_tool', toolId: 'shade_smooth' } },
  { id: 'weld_edges', name: 'Weld Edges', purpose: 'Snap and merge nearby open edges seamlessly', bpy: 'bpy.ops.object.modifier_add(type="WELD")', action: { type: 'modifier', modifierId: 'weld' } },
] as const;

export const BLENDER_MODIFIERS_CATALOG: readonly BlenderModifierSpec[] = [
  { id: 'array', name: 'Array', category: 'Generate', description: 'Repeat object in a linear or patterned array', defaultStrength: 3, strengthLabel: 'Count', min: 2, max: 6, step: 1, bpy: 'obj.modifiers.new("Array", type="ARRAY").count = 3' },
  { id: 'bevel', name: 'Bevel', category: 'Generate', description: 'Round or chamfer sharp geometric edges', defaultStrength: 0.08, strengthLabel: 'Width', min: 0.01, max: 0.4, step: 0.01, bpy: 'obj.modifiers.new("Bevel", type="BEVEL").width = 0.08' },
  { id: 'boolean', name: 'Boolean', category: 'Generate', description: 'Union, intersect, or carve geometry cuts', defaultStrength: 0.5, strengthLabel: 'Threshold', min: 0.1, max: 1.0, step: 0.05, bpy: 'obj.modifiers.new("Boolean", type="BOOLEAN")' },
  { id: 'build', name: 'Build', category: 'Generate', description: 'Animate progressive face-by-face construction', defaultStrength: 1.0, strengthLabel: 'Progress', min: 0.1, max: 1.0, step: 0.05, bpy: 'obj.modifiers.new("Build", type="BUILD")' },
  { id: 'decimate', name: 'Decimate', category: 'Generate', description: 'Reduce polygon count while keeping silhouette', defaultStrength: 0.5, strengthLabel: 'Ratio', min: 0.1, max: 1.0, step: 0.05, bpy: 'obj.modifiers.new("Decimate", type="DECIMATE").ratio = 0.5' },
  { id: 'edge_split', name: 'Edge Split', category: 'Generate', description: 'Split sharp edges to retain crisp angles', defaultStrength: 30, strengthLabel: 'Angle°', min: 5, max: 90, step: 5, bpy: 'obj.modifiers.new("EdgeSplit", type="EDGE_SPLIT")' },
  { id: 'geometry_nodes', name: 'Geometry Nodes', category: 'Nodes', description: 'Drive procedural geometry via node network', defaultStrength: 1.0, strengthLabel: 'Factor', min: 0.1, max: 2.0, step: 0.1, bpy: 'obj.modifiers.new("GeometryNodes", type="NODES")' },
  { id: 'mirror', name: 'Mirror', category: 'Generate', description: 'Create live X/Y/Z symmetrical geometry mirror', defaultStrength: 1.0, strengthLabel: 'Offset', min: 0.0, max: 2.5, step: 0.1, bpy: 'obj.modifiers.new("Mirror", type="MIRROR")' },
  { id: 'multiresolution', name: 'Multiresolution', category: 'Generate', description: 'Multi-level sculpting subdivision stack', defaultStrength: 2, strengthLabel: 'Levels', min: 1, max: 4, step: 1, bpy: 'obj.modifiers.new("Multires", type="MULTIRES")' },
  { id: 'remesh', name: 'Remesh', category: 'Generate', description: 'Rebuild uniform quad or voxel topology', defaultStrength: 0.15, strengthLabel: 'Voxel', min: 0.05, max: 0.5, step: 0.05, bpy: 'obj.modifiers.new("Remesh", type="REMESH")' },
  { id: 'screw', name: 'Screw', category: 'Generate', description: 'Revolve or spiral geometry around axis', defaultStrength: 2, strengthLabel: 'Turns', min: 1, max: 5, step: 1, bpy: 'obj.modifiers.new("Screw", type="SCREW")' },
  { id: 'skin', name: 'Skin', category: 'Generate', description: 'Wrap tubular thickness around edge skeletons', defaultStrength: 0.25, strengthLabel: 'Radius', min: 0.05, max: 0.8, step: 0.05, bpy: 'obj.modifiers.new("Skin", type="SKIN")' },
  { id: 'solidify', name: 'Solidify', category: 'Generate', description: 'Add real physical wall thickness to flat surfaces', defaultStrength: 0.12, strengthLabel: 'Thickness', min: 0.02, max: 0.6, step: 0.02, bpy: 'obj.modifiers.new("Solidify", type="SOLIDIFY").thickness = 0.12' },
  { id: 'subdivision_surface', name: 'Subdivision Surface', category: 'Generate', description: 'Smooth and subdivide mesh curvature', defaultStrength: 2, strengthLabel: 'Levels', min: 1, max: 4, step: 1, bpy: 'obj.modifiers.new("Subsurf", type="SUBSURF").levels = 2' },
  { id: 'triangulate', name: 'Triangulate', category: 'Generate', description: 'Convert quads/n-gons into clean triangles', defaultStrength: 1.0, strengthLabel: 'Mode', min: 1, max: 3, step: 1, bpy: 'obj.modifiers.new("Triangulate", type="TRIANGULATE")' },
  { id: 'weld', name: 'Weld', category: 'Generate', description: 'Merge nearby vertices within tolerance threshold', defaultStrength: 0.02, strengthLabel: 'Distance', min: 0.005, max: 0.2, step: 0.005, bpy: 'obj.modifiers.new("Weld", type="WELD")' },
  { id: 'wireframe', name: 'Wireframe', category: 'Generate', description: 'Display or convert edges into wireframe cage', defaultStrength: 0.04, strengthLabel: 'Thickness', min: 0.01, max: 0.2, step: 0.01, bpy: 'obj.modifiers.new("Wireframe", type="WIREFRAME")' },
  { id: 'displace', name: 'Displace', category: 'Deform', description: 'Push mesh surface outward via procedural bend/wave', defaultStrength: 0.35, strengthLabel: 'Strength', min: -1.0, max: 1.0, step: 0.05, bpy: 'obj.modifiers.new("Displace", type="DISPLACE")' },
  { id: 'shrinkwrap', name: 'Shrinkwrap', category: 'Deform', description: 'Project vertices onto a target surface shell', defaultStrength: 0.1, strengthLabel: 'Offset', min: 0.0, max: 0.5, step: 0.05, bpy: 'obj.modifiers.new("Shrinkwrap", type="SHRINKWRAP")' },
  { id: 'lattice', name: 'Lattice', category: 'Deform', description: 'Bend and warp object via 3D control cage', defaultStrength: 30, strengthLabel: 'Bend°', min: -120, max: 120, step: 5, bpy: 'obj.modifiers.new("Lattice", type="LATTICE")' },
] as const;

export const BLENDER_OBJECT_PROPERTIES: readonly BlenderPropertySpec[] = [
  { id: 'transform', name: 'Transform Properties', description: 'Exact XYZ location, rotation (degrees), and scale multipliers.', bpy: 'obj.location, obj.rotation_euler, obj.scale' },
  { id: 'dimensions', name: 'Dimensions Properties', description: 'Real-world bounding width, height, and depth measurements.', bpy: 'obj.dimensions' },
  { id: 'origin', name: 'Origin Properties', description: 'Center pivot point used for rotation and scaling.', bpy: 'bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY")' },
  { id: 'geometry', name: 'Geometry Properties', description: 'Primitive shape type, bend angle, wireframe, and subdivision state.', bpy: 'obj.data.vertices, obj.data.polygons' },
  { id: 'materials', name: 'Material Properties', description: 'Base albedo color, PBR finish (matte/glossy/metallic/neon), and glow.', bpy: 'obj.active_material.node_tree' },
  { id: 'modifiers', name: 'Modifier Properties', description: 'Non-destructive modifier stack applied in sequential order.', bpy: 'obj.modifiers' },
  { id: 'constraints', name: 'Constraint Properties', description: 'Motion limits, axis locks, and follow-target relations.', bpy: 'obj.constraints' },
  { id: 'visibility', name: 'Visibility Properties', description: 'Viewport visibility, X-Ray transparency, and render inclusion.', bpy: 'obj.hide_viewport, obj.hide_render' },
  { id: 'relations', name: 'Relations Properties', description: 'Parent object links, collection membership, and group hierarchy.', bpy: 'obj.parent, obj.users_collection' },
  { id: 'animation', name: 'Animation Properties', description: 'Keyframes, auto-rotation, and per-part motion tracks.', bpy: 'obj.animation_data' },
  { id: 'custom_properties', name: 'Custom Properties', description: 'User-defined key/value metadata stored directly on the object.', bpy: 'obj["custom_key"] = "value"' },
] as const;

export const BLENDER_WORKFLOW_STEPS: readonly BlenderWorkflowStep[] = [
  { step: 1, title: 'Open Blender (Object Mode)', description: 'Start in Layout workspace in Object Mode.', actionLabel: 'Layout', action: { type: 'workspace', workspaceId: 'layout' } },
  { step: 2, title: 'Create Object (Add Menu)', description: 'Spawn a Cube, Sphere, Monkey, or primitive mesh.', actionLabel: 'Add Cube', action: { type: 'spawn_object', creationId: 'cube' } },
  { step: 3, title: 'Move, Rotate & Scale', description: 'Position, orient, and resize the object in 3D space.', actionLabel: 'Move +X', action: { type: 'transform', transformId: 'move_x_pos' } },
  { step: 4, title: 'Enter Edit Mode', description: 'Switch to Edit Mode (Tab) to refine topology.', actionLabel: 'Edit Mode', action: { type: 'mode', mode: 'edit' } },
  { step: 5, title: 'Select Vertices / Edges / Faces', description: 'Choose Vertex (1), Edge (2), or Face (3) select mode.', actionLabel: 'Faces (3)', action: { type: 'select_mode', selectMode: 'face' } },
  { step: 6, title: 'Edit Mesh (Extrude, Bevel, Cut)', description: 'Shape the model with Extrude, Bevel, and Loop Cut.', actionLabel: 'Extrude', action: { type: 'blender_tool', toolId: 'extrude' } },
  { step: 7, title: 'Clean Up Mesh', description: 'Merge by distance, recalculate normals, remove loose parts.', actionLabel: 'Clean Up', action: { type: 'cleanup', cleanupId: 'merge_by_distance' } },
  { step: 8, title: 'Return to Object Mode', description: 'Step back to Object Mode for non-destructive staging.', actionLabel: 'Object Mode', action: { type: 'mode', mode: 'object' } },
  { step: 9, title: 'Apply Modifiers', description: 'Stack Bevel, Mirror, Array, or Subdivision Surface.', actionLabel: '+ Bevel', action: { type: 'modifier', modifierId: 'bevel' } },
  { step: 10, title: 'Assign Materials', description: 'Switch to Shading workspace and set PBR color & finish.', actionLabel: 'Shading', action: { type: 'workspace', workspaceId: 'shading' } },
  { step: 11, title: 'Add Lights & Camera', description: 'Place a studio light fixture and render camera rig.', actionLabel: 'Add Light', action: { type: 'spawn_object', creationId: 'light' } },
  { step: 12, title: 'Animate Object (Optional)', description: 'Enter Animation workspace and play motion tracks.', actionLabel: 'Animate', action: { type: 'toggle_animate' } },
  { step: 13, title: 'Render Final Scene', description: 'Switch to Rendering workspace for clean studio output.', actionLabel: 'Render', action: { type: 'workspace', workspaceId: 'rendering' } },
] as const;

export const BLENDER_OFFICIAL_RESOURCES: readonly BlenderOfficialResource[] = [
  { id: 'home', title: 'Official Blender Website', url: 'https://www.blender.org/', description: 'Downloads, release notes, news, and community showcase.' },
  { id: 'manual', title: 'Blender Documentation Manual', url: 'https://docs.blender.org/manual/en/latest/', description: 'Comprehensive official user guide covering every feature.' },
  { id: 'python_api', title: 'Blender Python API (bpy)', url: 'https://docs.blender.org/api/current/', description: 'Complete reference for automating Blender with Python.' },
  { id: 'tutorials', title: 'Official Blender Tutorials', url: 'https://www.blender.org/support/tutorials/', description: 'Step-by-step modeling, shading, rigging, and VFX training.' },
  { id: 'object_edit_manual', title: 'Object & Editing Manual', url: 'https://docs.blender.org/manual/en/latest/scene_layout/object/index.html', description: 'Deep guide to Object Mode, transforms, and mesh editing.' },
] as const;

function makeAZ(
  letter: string,
  name: string,
  purpose: string,
  category: BlenderAZItem['category'],
  bpy: string,
  action: BlenderCatalogActionKind,
  shortcut?: string
): BlenderAZItem {
  return {
    id: `az-${letter.toLowerCase()}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    letter,
    name,
    purpose,
    category,
    shortcut,
    bpy,
    action,
  };
}

export const BLENDER_AZ_CATALOG: readonly BlenderAZItem[] = [
  // A
  makeAZ('A', 'Add Object', 'Add objects to a scene', 'Object', 'bpy.ops.mesh.primitive_cube_add()', { type: 'spawn_object', creationId: 'cube' }, 'Shift+A'),
  makeAZ('A', 'Add Modifier', 'Add effects to geometry', 'Modifiers', 'obj.modifiers.new("Bevel", type="BEVEL")', { type: 'open_tab', tab: 'modifiers' }),
  makeAZ('A', 'Align Tools', 'Align objects cleanly on axes', 'Object', 'bpy.ops.object.align()', { type: 'transform', transformId: 'clear_location' }),
  makeAZ('A', 'Animation Editor', 'Manage keyframes and animations', 'Animation & Rigging', 'bpy.context.window.workspace = bpy.data.workspaces["Animation"]', { type: 'workspace', workspaceId: 'animation' }),
  makeAZ('A', 'Armature', 'Create skeletons for rigging', 'Animation & Rigging', 'bpy.ops.object.armature_add()', { type: 'spawn_object', creationId: 'armature' }),
  makeAZ('A', 'Array Modifier', 'Duplicate objects in a pattern', 'Modifiers', 'obj.modifiers.new("Array", type="ARRAY")', { type: 'modifier', modifierId: 'array' }),
  makeAZ('A', 'Asset Browser', 'Manage reusable 3D assets', 'Files & Data', 'bpy.ops.wm.asset_library_open()', { type: 'open_tab', tab: 'object' }),
  makeAZ('A', 'Ambient Occlusion', 'Improve lighting contact depth', 'Rendering & VFX', 'bpy.context.scene.eevee.use_gtao = True', { type: 'render_mode', renderMode: 'realistic' }),
  makeAZ('A', 'Apply Transform', 'Apply object scale & rotation', 'Object', 'bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)', { type: 'transform', transformId: 'apply_transform' }, 'Ctrl+A'),
  makeAZ('A', 'Annotation Tool', 'Draw viewport 3D notes', 'Viewport & UI', 'bpy.ops.object.gpencil_add(type="EMPTY")', { type: 'spawn_object', creationId: 'grease_pencil' }),

  // B
  makeAZ('B', 'Bevel Tool', 'Create rounded chamfered edges', 'Editing', 'bpy.ops.mesh.bevel(offset=0.08, segments=3)', { type: 'blender_tool', toolId: 'bevel' }, 'Ctrl+B'),
  makeAZ('B', 'Boolean Modifier', 'Combine or cut objects', 'Modifiers', 'obj.modifiers.new("Boolean", type="BOOLEAN")', { type: 'modifier', modifierId: 'boolean' }),
  makeAZ('B', 'Brush Tools', 'Sculpt organic mesh surfaces', 'Sculpting', 'bpy.ops.object.mode_set(mode="SCULPT")', { type: 'workspace', workspaceId: 'sculpting' }),
  makeAZ('B', 'Bone Constraints', 'Control armature bone motion', 'Animation & Rigging', 'bone.constraints.new("IK")', { type: 'toggle_rig' }),
  makeAZ('B', 'Bone Collections', 'Organize skeleton bones', 'Animation & Rigging', 'armature.collections.new("Main")', { type: 'toggle_rig' }),
  makeAZ('B', 'Bezier Curves', 'Create smooth spline curves', 'Modeling', 'bpy.ops.curve.primitive_bezier_curve_add()', { type: 'spawn_object', creationId: 'bezier_curve' }),
  makeAZ('B', 'Build Modifier', 'Animate object construction', 'Modifiers', 'obj.modifiers.new("Build", type="BUILD")', { type: 'modifier', modifierId: 'build' }),
  makeAZ('B', 'Background Images', 'Reference blueprint imagery', 'Viewport & UI', 'bpy.ops.object.load_reference_image()', { type: 'log_only' }),
  makeAZ('B', 'Box Select', 'Select objects or geometry in box', 'Editing', 'bpy.ops.view3d.select_box()', { type: 'mode', mode: 'edit' }, 'B'),
  makeAZ('B', 'Bake', 'Precalculate lighting and textures', 'Rendering & VFX', 'bpy.ops.object.bake(type="DIFFUSE")', { type: 'workspace', workspaceId: 'rendering' }),

  // C
  makeAZ('C', 'Camera', 'Control scene render view', 'Object', 'bpy.ops.object.camera_add()', { type: 'spawn_object', creationId: 'camera' }),
  makeAZ('C', 'Camera Tracking', 'Track real camera movement for VFX', 'Rendering & VFX', 'bpy.context.window.workspace = bpy.data.workspaces["VFX"]', { type: 'workspace', workspaceId: 'vfx' }),
  makeAZ('C', 'Cloth Simulation', 'Simulate realistic fabric', 'Physics & Sim', 'obj.modifiers.new("Cloth", type="CLOTH")', { type: 'toggle_animate' }),
  makeAZ('C', 'Color Management', 'Manage rendered color transforms', 'Rendering & VFX', 'bpy.context.scene.view_settings.view_transform = "AgX"', { type: 'workspace', workspaceId: 'rendering' }),
  makeAZ('C', 'Compositor', 'Node-based post-processing', 'Rendering & VFX', 'bpy.context.scene.use_nodes = True', { type: 'workspace', workspaceId: 'compositing' }),
  makeAZ('C', 'Constraints', 'Control object relationships', 'Object', 'obj.constraints.new("TRACK_TO")', { type: 'open_tab', tab: 'modifiers' }),
  makeAZ('C', 'Collections', 'Group and organize scene objects', 'Files & Data', 'bpy.data.collections.new("Group")', { type: 'open_tab', tab: 'object' }),
  makeAZ('C', 'Curve Modifier', 'Deform mesh along a curve path', 'Modifiers', 'obj.modifiers.new("Curve", type="CURVE")', { type: 'modifier', modifierId: 'displace' }),
  makeAZ('C', 'Knife / Cut', 'Cut custom edges across faces', 'Editing', 'bpy.ops.mesh.knife_tool()', { type: 'mesh_edit', editId: 'knife' }, 'K'),

  // D
  makeAZ('D', 'Decimate Modifier', 'Reduce polygon count cleanly', 'Modifiers', 'obj.modifiers.new("Decimate", type="DECIMATE")', { type: 'modifier', modifierId: 'decimate' }),
  makeAZ('D', 'Deform Tools', 'Bend, twist, and stretch meshes', 'Editing', 'bpy.ops.transform.shear()', { type: 'mesh_edit', editId: 'shear' }),
  makeAZ('D', 'Depth of Field', 'Blur camera background optically', 'Rendering & VFX', 'cam.data.dof.use_dof = True', { type: 'workspace', workspaceId: 'rendering' }),
  makeAZ('D', 'Displace Modifier', 'Push geometry using texture/noise', 'Modifiers', 'obj.modifiers.new("Displace", type="DISPLACE")', { type: 'modifier', modifierId: 'displace' }),
  makeAZ('D', 'Dope Sheet', 'Overview and time keyframes', 'Animation & Rigging', 'bpy.context.window.workspace = bpy.data.workspaces["Animation"]', { type: 'workspace', workspaceId: 'animation' }),
  makeAZ('D', 'Duplicate', 'Clone selected object', 'Object', 'bpy.ops.object.duplicate_move()', { type: 'duplicate' }, 'Shift+D'),
  makeAZ('D', 'Drivers', 'Link properties with expressions', 'Animation & Rigging', 'obj.driver_add("rotation_euler", 2)', { type: 'toggle_animate' }),
  makeAZ('D', 'Dynamic Paint', 'Paint simulation waves onto meshes', 'Physics & Sim', 'obj.modifiers.new("DynamicPaint", type="DYNAMIC_PAINT")', { type: 'workspace', workspaceId: 'texture_paint' }),

  // E
  makeAZ('E', 'Edit Mode', 'Modify mesh vertices, edges, faces', 'Editing', 'bpy.ops.object.mode_set(mode="EDIT")', { type: 'mode', mode: 'edit' }, 'Tab'),
  makeAZ('E', 'Edge Loop', 'Select continuous edge ring', 'Editing', 'bpy.ops.mesh.loop_multi_select()', { type: 'select_mode', selectMode: 'edge' }, 'Alt+Click'),
  makeAZ('E', 'Edge Slide', 'Slide edge cleanly along faces', 'Editing', 'bpy.ops.transform.edge_slide()', { type: 'mesh_edit', editId: 'edge_slide' }, 'G G'),
  makeAZ('E', 'Edge Split Modifier', 'Split hard sharp creases', 'Modifiers', 'obj.modifiers.new("EdgeSplit", type="EDGE_SPLIT")', { type: 'modifier', modifierId: 'edge_split' }),
  makeAZ('E', 'EEVEE', 'Real-time PBR rendering engine', 'Rendering & VFX', 'bpy.context.scene.render.engine = "BLENDER_EEVEE_NEXT"', { type: 'render_mode', renderMode: 'realistic' }),
  makeAZ('E', 'Emission Shader', 'Make surfaces emit light glow', 'Shading & Materials', 'bsdf.inputs["Emission Strength"].default_value = 2.0', { type: 'workspace', workspaceId: 'shading' }),
  makeAZ('E', 'Empty Object', 'Invisible axis pivot helper', 'Object', 'bpy.ops.object.empty_add(type="ARROWS")', { type: 'spawn_object', creationId: 'empty' }),
  makeAZ('E', 'Environment Texture', 'HDRI spherical world lighting', 'Shading & Materials', 'world.use_nodes = True', { type: 'workspace', workspaceId: 'shading' }),
  makeAZ('E', 'Extrude', 'Extend selected geometry outward', 'Editing', 'bpy.ops.mesh.extrude_region_move()', { type: 'blender_tool', toolId: 'extrude' }, 'E'),
  makeAZ('E', 'Export (GLB/FBX/OBJ)', 'Export 3D models to external files', 'Files & Data', 'bpy.ops.export_scene.gltf(filepath="scene.glb")', { type: 'log_only' }),

  // F
  makeAZ('F', 'Face Select', 'Select polygonal mesh faces', 'Editing', 'bpy.context.tool_settings.mesh_select_mode = (False, False, True)', { type: 'select_mode', selectMode: 'face' }, '3'),
  makeAZ('F', 'Fill', 'Bridge edges to create a new face', 'Editing', 'bpy.ops.mesh.edge_face_add()', { type: 'mesh_edit', editId: 'fill' }, 'F'),
  makeAZ('F', 'Fluid Simulation', 'Simulate liquid and smoke flow', 'Physics & Sim', 'obj.modifiers.new("Fluid", type="FLUID")', { type: 'toggle_animate' }),
  makeAZ('F', 'Force Fields', 'Apply wind, gravity, and vortex forces', 'Physics & Sim', 'bpy.ops.object.effector_add(type="FORCE")', { type: 'toggle_animate' }),
  makeAZ('F', 'Frame Range', 'Set animation start/end timeline frames', 'Animation & Rigging', 'bpy.context.scene.frame_end = 250', { type: 'workspace', workspaceId: 'animation' }),
  makeAZ('F', 'Fresnel Node', 'View-angle reflective falloff shader', 'Shading & Materials', 'nodes.new("ShaderNodeFresnel")', { type: 'render_mode', renderMode: 'hologram' }),

  // G
  makeAZ('G', 'Geometry Nodes', 'Procedural node-based modeling', 'Nodes & Scripting', 'obj.modifiers.new("GeometryNodes", type="NODES")', { type: 'modifier', modifierId: 'geometry_nodes' }),
  makeAZ('G', 'Gizmo', 'Interactive 3D transform handles', 'Viewport & UI', 'space.show_gizmo = True', { type: 'toggle_grid' }),
  makeAZ('G', 'Grab / Move', 'Move objects or mesh components', 'Object', 'bpy.ops.transform.translate()', { type: 'transform', transformId: 'move_x_pos' }, 'G'),
  makeAZ('G', 'Graph Editor', 'Fine-tune animation bezier curves', 'Animation & Rigging', 'bpy.context.window.workspace = bpy.data.workspaces["Animation"]', { type: 'workspace', workspaceId: 'animation' }),
  makeAZ('G', 'Grease Pencil', '2D/3D freehand sketching & animation', 'Modeling', 'bpy.ops.object.gpencil_add(type="EMPTY")', { type: 'spawn_object', creationId: 'grease_pencil' }),
  makeAZ('G', 'Grid', 'Create subdivided flat grid mesh', 'Modeling', 'bpy.ops.mesh.primitive_grid_add()', { type: 'spawn_object', creationId: 'grid' }),
  makeAZ('G', 'Grid Fill', 'Fill edge loop with uniform quads', 'Editing', 'bpy.ops.mesh.fill_grid()', { type: 'mesh_edit', editId: 'grid_fill' }, 'Ctrl+F'),

  // H
  makeAZ('H', 'Hair System', 'Generate procedural hair curves', 'Modeling', 'bpy.ops.object.curves_empty_hair_add()', { type: 'spawn_object', creationId: 'curve' }),
  makeAZ('H', 'HDRI Lighting', 'High-dynamic-range environment illumination', 'Rendering & VFX', 'world.node_tree.nodes.new("ShaderNodeTexEnvironment")', { type: 'workspace', workspaceId: 'shading' }),
  makeAZ('H', 'Hide / Unhide', 'Toggle object visibility in viewport', 'Viewport & UI', 'obj.hide_viewport = not obj.hide_viewport', { type: 'transform', transformId: 'toggle_visibility' }, 'H'),
  makeAZ('H', 'Hook Modifier', 'Tie vertices to control empty object', 'Modifiers', 'obj.modifiers.new("Hook", type="HOOK")', { type: 'spawn_object', creationId: 'empty' }),
  makeAZ('H', 'Hull / Convex Hull', 'Wrap tight outer shell around points', 'Modeling', 'bpy.ops.mesh.convex_hull()', { type: 'join' }),

  // I
  makeAZ('I', 'Icosphere', 'Triangulated geodesic sphere primitive', 'Modeling', 'bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2)', { type: 'spawn_object', creationId: 'icosphere' }),
  makeAZ('I', 'Image Texture', 'Map bitmap textures onto UV surfaces', 'Shading & Materials', 'nodes.new("ShaderNodeTexImage")', { type: 'workspace', workspaceId: 'uv_editing' }),
  makeAZ('I', 'Import (GLB/OBJ/STL)', 'Load external 3D asset files', 'Files & Data', 'bpy.ops.import_scene.gltf(filepath="model.glb")', { type: 'log_only' }),
  makeAZ('I', 'Inset Faces', 'Offset inner face boundary cleanly', 'Editing', 'bpy.ops.mesh.inset(thickness=0.08)', { type: 'mesh_edit', editId: 'inset' }, 'I'),
  makeAZ('I', 'Instancing', 'Memory-efficient repeated object clones', 'Object', 'bpy.ops.object.duplicate(linked=True)', { type: 'modifier', modifierId: 'array' }),
  makeAZ('I', 'Inverse Kinematics (IK)', 'Natural limb bone chain rigging', 'Animation & Rigging', 'pose_bone.constraints.new("IK")', { type: 'toggle_rig' }),
  makeAZ('I', 'Invert Selection', 'Reverse currently selected elements', 'Editing', 'bpy.ops.mesh.select_all(action="INVERT")', { type: 'log_only' }, 'Ctrl+I'),

  // J
  makeAZ('J', 'Join Objects', 'Merge multiple selected objects into one', 'Object', 'bpy.ops.object.join()', { type: 'join' }, 'Ctrl+J'),
  makeAZ('J', 'Joints / Bones', 'Articulated skeletal pivot joints', 'Animation & Rigging', 'bpy.ops.object.armature_add()', { type: 'spawn_object', creationId: 'armature' }),
  makeAZ('J', 'Jitter / Randomize', 'Add organic surface vertex variation', 'Editing', 'bpy.ops.transform.vertex_random(offset=0.05)', { type: 'modifier', modifierId: 'displace' }),

  // K
  makeAZ('K', 'Keyframe', 'Record animated value at timeline frame', 'Animation & Rigging', 'obj.keyframe_insert(data_path="location")', { type: 'toggle_animate' }, 'I'),
  makeAZ('K', 'Knife Tool', 'Draw precise manual cuts across faces', 'Editing', 'bpy.ops.mesh.knife_tool()', { type: 'mesh_edit', editId: 'knife' }, 'K'),
  makeAZ('K', 'Keying Set', 'Group animated properties together', 'Animation & Rigging', 'bpy.context.scene.keying_sets.new(name="LocRot")', { type: 'workspace', workspaceId: 'animation' }),

  // L
  makeAZ('L', 'Lattice Modifier', 'Deform mesh with 3D control cage', 'Modifiers', 'obj.modifiers.new("Lattice", type="LATTICE")', { type: 'modifier', modifierId: 'lattice' }),
  makeAZ('L', 'Layers / Collections', 'Organize visibility groups', 'Files & Data', 'bpy.data.collections.new("Layer")', { type: 'open_tab', tab: 'object' }),
  makeAZ('L', 'Lighting', 'Add Point, Sun, Spot, or Area lights', 'Rendering & VFX', 'bpy.ops.object.light_add(type="AREA")', { type: 'spawn_object', creationId: 'light' }),
  makeAZ('L', 'Limited Dissolve', 'Simplify coplanar flat mesh faces', 'Editing', 'bpy.ops.mesh.dissolve_limited()', { type: 'cleanup', cleanupId: 'limited_dissolve' }),
  makeAZ('L', 'Loop Cut', 'Insert edge loops evenly across quads', 'Editing', 'bpy.ops.mesh.loopcut_slide()', { type: 'blender_tool', toolId: 'subdivide' }, 'Ctrl+R'),
  makeAZ('L', 'Linked Select', 'Select connected mesh islands', 'Editing', 'bpy.ops.mesh.select_linked()', { type: 'log_only' }, 'L'),

  // M
  makeAZ('M', 'Mask Tool', 'Protect sculpted areas from brushes', 'Sculpting', 'bpy.ops.sculpt.mask_filter()', { type: 'workspace', workspaceId: 'sculpting' }),
  makeAZ('M', 'Materials', 'Define PBR albedo, metal, roughness', 'Shading & Materials', 'mat = bpy.data.materials.new("Material")', { type: 'workspace', workspaceId: 'shading' }),
  makeAZ('M', 'Merge Vertices', 'Combine selected vertices cleanly', 'Editing', 'bpy.ops.mesh.merge(type="CENTER")', { type: 'cleanup', cleanupId: 'merge_by_distance' }, 'M'),
  makeAZ('M', 'Mesh', 'Polygonal 3D vertex/edge/face object', 'Modeling', 'bpy.ops.mesh.primitive_cube_add()', { type: 'spawn_object', creationId: 'mesh' }),
  makeAZ('M', 'Metaball', 'Soft self-merging organic volumes', 'Modeling', 'bpy.ops.object.metaball_add()', { type: 'spawn_object', creationId: 'metaball' }),
  makeAZ('M', 'Mirror Modifier', 'Symmetrical real-time axis mirroring', 'Modifiers', 'obj.modifiers.new("Mirror", type="MIRROR")', { type: 'modifier', modifierId: 'mirror' }),
  makeAZ('M', 'Monkey (Suzanne)', 'Classic Blender reference head mesh', 'Modeling', 'bpy.ops.mesh.primitive_monkey_add()', { type: 'spawn_object', creationId: 'monkey' }),
  makeAZ('M', 'Motion Tracking', 'Match 3D camera to live video footage', 'Rendering & VFX', 'bpy.context.window.workspace = bpy.data.workspaces["VFX"]', { type: 'workspace', workspaceId: 'vfx' }),
  makeAZ('M', 'Multiresolution', 'High-detail multi-level sculpt subdivision', 'Modifiers', 'obj.modifiers.new("Multires", type="MULTIRES")', { type: 'modifier', modifierId: 'multiresolution' }),

  // N
  makeAZ('N', 'N-Panel (Sidebar)', 'Toggle right-side transform & tool panel', 'Viewport & UI', 'space.show_region_ui = True', { type: 'open_tab', tab: 'modifiers' }, 'N'),
  makeAZ('N', 'NLA Editor', 'Non-linear animation strip layering', 'Animation & Rigging', 'bpy.context.window.workspace = bpy.data.workspaces["Animation"]', { type: 'workspace', workspaceId: 'animation' }),
  makeAZ('N', 'Node Editor', 'Connect shader, compositor, or geo nodes', 'Nodes & Scripting', 'bpy.context.window.workspace = bpy.data.workspaces["Geometry Nodes"]', { type: 'workspace', workspaceId: 'geometry_nodes' }),
  makeAZ('N', 'Normals', 'Surface orientation vectors for shading', 'Editing', 'bpy.ops.mesh.normals_make_consistent()', { type: 'cleanup', cleanupId: 'recalc_normals' }),
  makeAZ('N', 'Noise Texture', 'Procedural organic bump/color noise', 'Shading & Materials', 'nodes.new("ShaderNodeTexNoise")', { type: 'workspace', workspaceId: 'shading' }),
  makeAZ('N', 'NURBS Curve', 'Smooth weighted CAD spline curves', 'Modeling', 'bpy.ops.curve.primitive_nurbs_curve_add()', { type: 'spawn_object', creationId: 'nurbs_curve' }),

  // O
  makeAZ('O', 'Object Mode', 'Transform whole scene objects', 'Object', 'bpy.ops.object.mode_set(mode="OBJECT")', { type: 'mode', mode: 'object' }, 'Tab'),
  makeAZ('O', 'Object Constraints', 'Limit or drive object motion links', 'Object', 'obj.constraints.new("COPY_LOCATION")', { type: 'open_tab', tab: 'modifiers' }),
  makeAZ('O', 'Object Properties', 'Transform, origin, display, relations', 'Object', 'bpy.context.object', { type: 'open_tab', tab: 'modifiers' }),
  makeAZ('O', 'Ocean Modifier', 'Generate animated ocean wave surfaces', 'Physics & Sim', 'obj.modifiers.new("Ocean", type="OCEAN")', { type: 'modifier', modifierId: 'displace' }),
  makeAZ('O', 'Origin Point', 'Pivot reference coordinate for object', 'Object', 'bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY")', { type: 'transform', transformId: 'set_origin' }),
  makeAZ('O', 'Orthographic View', 'Parallel projection without perspective', 'Viewport & UI', 'cam.data.type = "ORTHO"', { type: 'render_mode', renderMode: 'hologram' }, 'Numpad 5'),
  makeAZ('O', 'Outliner', 'Scene tree hierarchy & visibility toggles', 'Files & Data', 'bpy.data.objects', { type: 'open_tab', tab: 'object' }),

  // P
  makeAZ('P', 'Parenting', 'Link child transforms to parent object', 'Object', 'bpy.ops.object.parent_set(type="OBJECT")', { type: 'transform', transformId: 'parent' }, 'Ctrl+P'),
  makeAZ('P', 'Particle System', 'Emit sparks, rain, debris, or hair', 'Physics & Sim', 'obj.modifiers.new("Particles", type="PARTICLE_SYSTEM")', { type: 'toggle_animate' }),
  makeAZ('P', 'Physics Engine', 'Rigid body, cloth, soft body, fluids', 'Physics & Sim', 'bpy.ops.rigidbody.object_add()', { type: 'toggle_animate' }),
  makeAZ('P', 'Pivot Point', 'Define active transform anchor point', 'Viewport & UI', 'scene.tool_settings.transform_pivot_point = "MEDIAN_POINT"', { type: 'transform', transformId: 'set_origin' }, '.'),
  makeAZ('P', 'Plane', 'Flat quadrilateral surface primitive', 'Modeling', 'bpy.ops.mesh.primitive_plane_add()', { type: 'spawn_object', creationId: 'plane' }),
  makeAZ('P', 'Pose Mode', 'Animate bones inside an armature', 'Animation & Rigging', 'bpy.ops.object.mode_set(mode="POSE")', { type: 'mode', mode: 'pose' }),
  makeAZ('P', 'Principled BSDF', 'All-in-one physically based shader node', 'Shading & Materials', 'nodes.new("ShaderNodeBsdfPrincipled")', { type: 'workspace', workspaceId: 'shading' }),
  makeAZ('P', 'Proportional Editing', 'Deform neighbors with smooth falloff', 'Editing', 'scene.tool_settings.use_proportional_edit = True', { type: 'log_only' }, 'O'),
  makeAZ('P', 'Python API (bpy)', 'Script & automate everything in Blender', 'Nodes & Scripting', 'import bpy', { type: 'open_tab', tab: 'python' }),

  // Q
  makeAZ('Q', 'Quad Remesh / Topology', 'Evenly distributed 4-sided polygons', 'Modeling', 'obj.modifiers.new("Remesh", type="REMESH")', { type: 'modifier', modifierId: 'remesh' }),
  makeAZ('Q', 'Quick Favorites', 'Pin frequently used tools to Q popup', 'Viewport & UI', 'bpy.ops.wm.call_menu(name="SCREEN_MT_user_menu")', { type: 'open_tab', tab: 'object' }, 'Q'),
  makeAZ('Q', 'Quaternion Rotation', 'Gimbal-lock-free 4D rotation mode', 'Animation & Rigging', 'obj.rotation_mode = "QUATERNION"', { type: 'transform', transformId: 'rotate_y_30' }),

  // R
  makeAZ('R', 'Remesh Modifier', 'Rebuild clean voxel or sharp topology', 'Modifiers', 'obj.modifiers.new("Remesh", type="REMESH")', { type: 'modifier', modifierId: 'remesh' }),
  makeAZ('R', 'Render Engine', 'Cycles ray-tracing & EEVEE real-time', 'Rendering & VFX', 'bpy.ops.render.render(write_still=True)', { type: 'workspace', workspaceId: 'rendering' }),
  makeAZ('R', 'Retopology', 'Build clean animation-ready low-poly mesh', 'Modeling', 'obj.modifiers.new("Shrinkwrap", type="SHRINKWRAP")', { type: 'modifier', modifierId: 'shrinkwrap' }),
  makeAZ('R', 'Rigging', 'Build bones, controls, and IK rigs', 'Animation & Rigging', 'bpy.ops.object.armature_add()', { type: 'toggle_rig' }),
  makeAZ('R', 'Rigid Body Physics', 'Simulate solid collisions and gravity', 'Physics & Sim', 'bpy.ops.rigidbody.object_add()', { type: 'toggle_animate' }),
  makeAZ('R', 'Rip Tool', 'Tear connected vertices/edges apart', 'Editing', 'bpy.ops.mesh.rip_move()', { type: 'separate' }, 'V'),
  makeAZ('R', 'Rotate', 'Rotate objects or mesh elements', 'Object', 'bpy.ops.transform.rotate(value=0.5236)', { type: 'transform', transformId: 'rotate_y_30' }, 'R'),

  // S
  makeAZ('S', 'Scale', 'Resize objects uniformly or per axis', 'Object', 'bpy.ops.transform.resize(value=(1.15, 1.15, 1.15))', { type: 'transform', transformId: 'scale_up' }, 'S'),
  makeAZ('S', 'Screw Modifier', 'Helical lathe and spiral sweep modifier', 'Modifiers', 'obj.modifiers.new("Screw", type="SCREW")', { type: 'modifier', modifierId: 'screw' }),
  makeAZ('S', 'Sculpt Mode', 'Organic digital clay sculpting tools', 'Sculpting', 'bpy.ops.object.mode_set(mode="SCULPT")', { type: 'workspace', workspaceId: 'sculpting' }),
  makeAZ('S', 'Separate', 'Split mesh parts into separate objects', 'Editing', 'bpy.ops.mesh.separate(type="LOOSE")', { type: 'separate' }, 'P'),
  makeAZ('S', 'Shade Smooth', 'Smooth surface normals across faces', 'Shading & Materials', 'bpy.ops.object.shade_smooth()', { type: 'blender_tool', toolId: 'shade_smooth' }),
  makeAZ('S', 'Shader Editor', 'Visual node-based material author', 'Shading & Materials', 'bpy.context.window.workspace = bpy.data.workspaces["Shading"]', { type: 'workspace', workspaceId: 'shading' }),
  makeAZ('S', 'Shape Keys', 'Blend facial expressions & morph targets', 'Animation & Rigging', 'obj.shape_key_add(name="Basis")', { type: 'workspace', workspaceId: 'animation' }),
  makeAZ('S', 'Shrink / Fatten', 'Inflate or deflate faces along normals', 'Editing', 'bpy.ops.transform.shrink_fatten()', { type: 'mesh_edit', editId: 'fatten' }, 'Alt+S'),
  makeAZ('S', 'Shrinkwrap Modifier', 'Wrap geometry onto target surface', 'Modifiers', 'obj.modifiers.new("Shrinkwrap", type="SHRINKWRAP")', { type: 'modifier', modifierId: 'shrinkwrap' }),
  makeAZ('S', 'Skin Modifier', 'Generate organic tubes around edges', 'Modifiers', 'obj.modifiers.new("Skin", type="SKIN")', { type: 'modifier', modifierId: 'skin' }),
  makeAZ('S', 'Snap Tools', 'Precise alignment to grid or vertices', 'Viewport & UI', 'scene.tool_settings.use_snap = True', { type: 'toggle_grid' }, 'Shift+Tab'),
  makeAZ('S', 'Solidify Modifier', 'Give wall thickness to single planes', 'Modifiers', 'obj.modifiers.new("Solidify", type="SOLIDIFY")', { type: 'modifier', modifierId: 'solidify' }),
  makeAZ('S', 'Speaker Object', 'Spatial 3D audio emitter source', 'Video & Audio', 'bpy.ops.object.speaker_add()', { type: 'spawn_object', creationId: 'speaker' }),
  makeAZ('S', 'Subdivision Surface', 'Smooth curvature by subdividing quads', 'Modifiers', 'obj.modifiers.new("Subsurf", type="SUBSURF")', { type: 'modifier', modifierId: 'subdivision_surface' }, 'Ctrl+2'),
  makeAZ('S', 'Scripting Workspace', 'Interactive Python console & text editor', 'Nodes & Scripting', 'bpy.context.window.workspace = bpy.data.workspaces["Scripting"]', { type: 'workspace', workspaceId: 'scripting' }),

  // T
  makeAZ('T', 'Text Object', '3D extruded typographic lettering', 'Modeling', 'bpy.ops.object.text_add()', { type: 'spawn_object', creationId: 'text' }),
  makeAZ('T', 'Texture Paint', 'Brush paint colors directly on 3D mesh', 'Shading & Materials', 'bpy.ops.object.mode_set(mode="TEXTURE_PAINT")', { type: 'workspace', workspaceId: 'texture_paint' }),
  makeAZ('T', 'Timeline', 'Scrub playback frames and keyframes', 'Animation & Rigging', 'bpy.ops.screen.animation_play()', { type: 'toggle_animate' }),
  makeAZ('T', 'Tool Shelf (T-Panel)', 'Toggle left viewport tool dock', 'Viewport & UI', 'space.show_region_toolbar = True', { type: 'open_tab', tab: 'object' }, 'T'),
  makeAZ('T', 'Topology Cleanup', 'Fix non-manifold, loose, & duplicate mesh', 'Editing', 'bpy.ops.mesh.remove_doubles()', { type: 'cleanup', cleanupId: 'merge_by_distance' }),
  makeAZ('T', 'Torus', 'Smooth circular donut mesh primitive', 'Modeling', 'bpy.ops.mesh.primitive_torus_add()', { type: 'spawn_object', creationId: 'torus' }),
  makeAZ('T', 'Transform Tools', 'Combined Move, Rotate, Scale controls', 'Object', 'bpy.ops.transform.translate()', { type: 'open_tab', tab: 'object' }),
  makeAZ('T', 'Triangulate Modifier', 'Convert faces cleanly into triangles', 'Modifiers', 'obj.modifiers.new("Triangulate", type="TRIANGULATE")', { type: 'modifier', modifierId: 'triangulate' }),

  // U
  makeAZ('U', 'Undo / Redo', 'Step backward or forward through edits', 'Viewport & UI', 'bpy.ops.ed.undo()', { type: 'undo' }, 'Ctrl+Z'),
  makeAZ('U', 'UV Editing Workspace', 'Interactive 3D seam & 2D UV layout', 'Shading & Materials', 'bpy.context.window.workspace = bpy.data.workspaces["UV Editing"]', { type: 'workspace', workspaceId: 'uv_editing' }),
  makeAZ('U', 'UV Sphere', 'Segmented spherical mesh primitive', 'Modeling', 'bpy.ops.mesh.primitive_uv_sphere_add()', { type: 'spawn_object', creationId: 'uv_sphere' }),
  makeAZ('U', 'UV Unwrap', 'Flatten 3D surface for 2D texturing', 'Shading & Materials', 'bpy.ops.uv.unwrap()', { type: 'workspace', workspaceId: 'uv_editing' }, 'U'),

  // V
  makeAZ('V', 'Vertex Select', 'Select individual corner vertices', 'Editing', 'bpy.context.tool_settings.mesh_select_mode = (True, False, False)', { type: 'select_mode', selectMode: 'vertex' }, '1'),
  makeAZ('V', 'Vertex Groups', 'Assign vertex weights for rigging/mods', 'Animation & Rigging', 'obj.vertex_groups.new(name="Group")', { type: 'toggle_rig' }),
  makeAZ('V', 'Vertex Slide', 'Slide vertex smoothly along edge', 'Editing', 'bpy.ops.transform.vert_slide()', { type: 'mesh_edit', editId: 'vertex_slide' }, 'Shift+V'),
  makeAZ('V', 'VFX Workspace', 'Tracking, solving & visual effects', 'Rendering & VFX', 'bpy.context.window.workspace = bpy.data.workspaces["VFX"]', { type: 'workspace', workspaceId: 'vfx' }),
  makeAZ('V', 'Video Sequence Editor', 'Edit multi-track video & audio timelines', 'Video & Audio', 'bpy.context.window.workspace = bpy.data.workspaces["Video Editing"]', { type: 'workspace', workspaceId: 'video_editing' }),
  makeAZ('V', 'Viewport Shading', 'Wireframe, Solid, Material, Rendered views', 'Viewport & UI', 'shading.type = "SOLID"', { type: 'toggle_wireframe' }, 'Z'),
  makeAZ('V', 'Volumetrics', 'Render fog, clouds, smoke, and light rays', 'Rendering & VFX', 'nodes.new("ShaderNodeVolumePrincipled")', { type: 'render_mode', renderMode: 'hologram' }),

  // W
  makeAZ('W', 'Weight Paint', 'Paint bone influence weights on mesh', 'Animation & Rigging', 'bpy.ops.object.mode_set(mode="WEIGHT_PAINT")', { type: 'toggle_rig' }),
  makeAZ('W', 'Weld Modifier', 'Merge vertices inside distance tolerance', 'Modifiers', 'obj.modifiers.new("Weld", type="WELD")', { type: 'modifier', modifierId: 'weld' }),
  makeAZ('W', 'Wireframe Modifier', 'Display or thicken mesh wireframe cage', 'Modifiers', 'obj.modifiers.new("Wireframe", type="WIREFRAME")', { type: 'modifier', modifierId: 'wireframe' }),
  makeAZ('W', 'Workspaces', 'Switch between 14 focused tool layouts', 'Viewport & UI', 'bpy.context.window.workspace', { type: 'open_tab', tab: 'workspaces' }),
  makeAZ('W', 'World Shader', 'Configure ambient sky, background & HDRI', 'Shading & Materials', 'bpy.context.scene.world', { type: 'workspace', workspaceId: 'shading' }),

  // X
  makeAZ('X', 'X-Axis Constraint', 'Lock transforms or mirror on X axis', 'Object', 'bpy.ops.transform.translate(constraint_axis=(True, False, False))', { type: 'transform', transformId: 'move_x_pos' }, 'X'),
  makeAZ('X', 'X-Ray Mode', 'See through geometry in viewport', 'Viewport & UI', 'space.shading.show_xray = not space.shading.show_xray', { type: 'toggle_xray' }, 'Alt+Z'),
  makeAZ('X', 'X-Delete', 'Remove selected object or geometry', 'Object', 'bpy.ops.object.delete()', { type: 'delete' }, 'X'),

  // Y
  makeAZ('Y', 'Y-Axis Constraint', 'Lock transforms along vertical/Y axis', 'Object', 'bpy.ops.transform.translate(constraint_axis=(False, True, False))', { type: 'transform', transformId: 'move_y_pos' }, 'Y'),
  makeAZ('Y', 'Y-Split (Separate)', 'Detach selection from connected mesh', 'Editing', 'bpy.ops.mesh.split()', { type: 'separate' }, 'Y'),

  // Z
  makeAZ('Z', 'Z-Axis Constraint', 'Lock transforms along Z depth axis', 'Object', 'bpy.ops.transform.translate(constraint_axis=(False, False, True))', { type: 'transform', transformId: 'move_z_pos' }, 'Z'),
  makeAZ('Z', 'Z-Pie Shading Menu', 'Toggle wireframe, solid, and rendered modes', 'Viewport & UI', 'bpy.ops.wm.call_menu_pie(name="VIEW3D_MT_shading_ex_pie")', { type: 'toggle_wireframe' }, 'Z'),
  makeAZ('Z', 'Zoom / Measure Bounds', 'Inspect real-world object size & rulers', 'Viewport & UI', 'bpy.ops.view3d.view_selected()', { type: 'toggle_measure' }, 'Numpad .'),
] as const;

function nextPos(existing: readonly DrawnObject3D[]): Vec3Tuple {
  const idx = existing.length;
  if (idx === 0) return [0, 0.35, 0];
  const angle = (idx * 2.39996) % (Math.PI * 2);
  const r = Math.min(2.6, 0.9 + Math.floor(idx / 5) * 0.75);
  return [
    Number((Math.cos(angle) * r).toFixed(2)),
    0.35,
    Number((Math.sin(angle) * r * 0.85).toFixed(2)),
  ];
}

function makeChild(
  id: string,
  shape: HandDrawPrimitiveType,
  position: Vec3Tuple,
  scale: Vec3Tuple,
  color: string,
  finish: HandDrawFinishType = 'matte',
  rotation: Vec3Tuple = [0, 0, 0]
): DrawnPrimitiveChild {
  return {
    id,
    shape,
    position,
    rotation,
    scale,
    color,
    finish,
  };
}

/**
 * Generates real 3D DrawnObject3D meshes for all 22 Blender Object Creation primitives
 * (including multi-part Monkey/Suzanne, Empty axis gizmo, Armature rig, Light fixture,
 * Camera rig, Speaker cabinet, Metaball cluster, and Grease Pencil stroke).
 */
export function buildBlenderObject3D(
  creationId: BlenderObjectCreationId,
  existing: readonly DrawnObject3D[],
  options?: { color?: string; position?: Vec3Tuple }
): DrawnObject3D {
  const now = Date.now();
  const suffix = Math.random().toString(36).slice(2, 6);
  const position = options?.position ?? nextPos(existing);
  const baseColor = options?.color ?? '#94a3b8';

  const makeSimple = (
    name: string,
    shape: HandDrawPrimitiveType,
    scale: Vec3Tuple,
    color = baseColor,
    finish: HandDrawFinishType = 'glossy',
    extra?: Partial<DrawnObject3D>
  ): DrawnObject3D => ({
    id: `blender-${creationId}-${now}-${suffix}`,
    name: `${name} ${existing.length + 1}`,
    shape,
    position,
    rotation: [0, 0, 0],
    scale,
    uniformScale: 1,
    color,
    finish,
    emissiveIntensity: finish === 'neon' ? 1.15 : 0.2,
    wireframe: false,
    createdAt: now,
    ...extra,
  });

  switch (creationId) {
    case 'cube':
    case 'mesh':
      return makeSimple(creationId === 'cube' ? 'Cube' : 'Mesh', 'box', [0.9, 0.9, 0.9], options?.color ?? '#cbd5e1', 'glossy');
    case 'uv_sphere':
      return makeSimple('UV Sphere', 'sphere', [0.9, 0.9, 0.9], options?.color ?? '#7dd3fc', 'glossy');
    case 'icosphere':
      return makeSimple('Icosphere', 'icosahedron', [0.95, 0.95, 0.95], options?.color ?? '#a78bfa', 'metallic');
    case 'cylinder':
      return makeSimple('Cylinder', 'cylinder', [0.75, 1.2, 0.75], options?.color ?? '#94a3b8', 'metallic');
    case 'cone':
      return makeSimple('Cone', 'cone', [0.85, 1.25, 0.85], options?.color ?? '#fbbf24', 'glossy');
    case 'torus':
      return makeSimple('Torus', 'torus', [0.95, 0.95, 0.95], options?.color ?? '#38bdf8', 'glossy');
    case 'plane':
      return makeSimple('Plane', 'square', [1.8, 0.04, 1.8], options?.color ?? '#64748b', 'matte');
    case 'circle':
      return makeSimple('Circle', 'circleLine', [1.05, 1.05, 1.05], options?.color ?? '#38bdf8', 'neon');
    case 'grid':
      return makeSimple('Grid', 'square', [2.0, 0.04, 2.0], options?.color ?? '#38bdf8', 'matte', { wireframe: true, showProGrid: true });
    case 'curve':
    case 'bezier_curve':
      return makeSimple(creationId === 'bezier_curve' ? 'Bezier Curve' : 'Curve', 'line3d', [1, 1, 1], options?.color ?? '#f59e0b', 'neon', {
        linePoints: [
          [-0.95, -0.2, 0.0],
          [-0.45, 0.55, 0.25],
          [0.05, 0.1, -0.35],
          [0.55, 0.6, 0.15],
          [0.95, -0.15, 0.0],
        ],
        lineRadius: 0.055,
      });
    case 'nurbs_curve':
      return makeSimple('NURBS Curve', 'line3d', [1, 1, 1], options?.color ?? '#22d3ee', 'neon', {
        linePoints: [
          [-1.0, 0.0, 0.2],
          [-0.5, 0.45, -0.25],
          [0.0, -0.35, -0.1],
          [0.5, 0.5, 0.3],
          [1.0, 0.0, -0.2],
        ],
        lineRadius: 0.045,
      });
    case 'text':
      return makeSimple('3D Text', 'box', [1.45, 0.45, 0.14], options?.color ?? '#1e293b', 'glossy', {
        surfaceText: 'BLENDER',
        surfaceTextColor: '#38bdf8',
        surfaceTextScale: 1,
      });
    case 'grease_pencil':
      return makeSimple('Grease Pencil', 'line3d', [1, 1, 1], options?.color ?? '#e879f9', 'neon', {
        linePoints: [
          [-0.8, 0.3, 0],
          [-0.35, 0.65, 0.18],
          [0.05, -0.1, 0.05],
          [0.45, 0.45, -0.18],
          [0.85, 0.15, 0.12],
        ],
        lineRadius: 0.04,
      });
    case 'monkey':
      return {
        id: `blender-monkey-${now}-${suffix}`,
        name: `Suzanne Monkey ${existing.length + 1}`,
        shape: 'merged',
        position,
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        uniformScale: 1,
        color: options?.color ?? '#cbd5e1',
        finish: 'metallic',
        createdAt: now,
        children: [
          makeChild('cranium', 'sphere', [0, 0.08, 0], [0.78, 0.72, 0.74], options?.color ?? '#cbd5e1', 'metallic'),
          makeChild('snout', 'sphere', [0, -0.14, 0.34], [0.5, 0.38, 0.38], options?.color ?? '#b8c4d4', 'matte'),
          makeChild('ear-l', 'cylinder', [-0.52, 0.08, -0.02], [0.3, 0.11, 0.32], options?.color ?? '#94a3b8', 'metallic', [0, 0, Math.PI / 2]),
          makeChild('ear-r', 'cylinder', [0.52, 0.08, -0.02], [0.3, 0.11, 0.32], options?.color ?? '#94a3b8', 'metallic', [0, 0, Math.PI / 2]),
          makeChild('brow-l', 'box', [-0.17, 0.22, 0.31], [0.22, 0.1, 0.14], options?.color ?? '#94a3b8', 'matte'),
          makeChild('brow-r', 'box', [0.17, 0.22, 0.31], [0.22, 0.1, 0.14], options?.color ?? '#94a3b8', 'matte'),
          makeChild('eye-l', 'sphere', [-0.16, 0.09, 0.36], [0.14, 0.14, 0.12], '#0f172a', 'glossy'),
          makeChild('eye-r', 'sphere', [0.16, 0.09, 0.36], [0.14, 0.14, 0.12], '#0f172a', 'glossy'),
          makeChild('chin', 'box', [0, -0.32, 0.24], [0.32, 0.14, 0.24], options?.color ?? '#94a3b8', 'matte'),
        ],
      };
    case 'metaball':
      return {
        id: `blender-metaball-${now}-${suffix}`,
        name: `Metaball ${existing.length + 1}`,
        shape: 'merged',
        position,
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        uniformScale: 1,
        color: options?.color ?? '#38bdf8',
        finish: 'glossy',
        createdAt: now,
        children: [
          makeChild('mb-center', 'sphere', [0, 0, 0], [0.7, 0.7, 0.7], options?.color ?? '#38bdf8', 'glossy'),
          makeChild('mb-a', 'sphere', [0.34, 0.24, 0.12], [0.46, 0.46, 0.46], options?.color ?? '#7dd3fc', 'glossy'),
          makeChild('mb-b', 'sphere', [-0.3, -0.18, 0.2], [0.42, 0.42, 0.42], options?.color ?? '#0284c7', 'glossy'),
        ],
      };
    case 'empty':
      return {
        id: `blender-empty-${now}-${suffix}`,
        name: `Empty Axes ${existing.length + 1}`,
        shape: 'merged',
        position,
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        uniformScale: 1,
        color: '#f59e0b',
        finish: 'neon',
        createdAt: now,
        children: [
          makeChild('axis-x', 'cylinder', [0.35, 0, 0], [0.05, 0.7, 0.05], '#ef4444', 'neon', [0, 0, Math.PI / 2]),
          makeChild('axis-y', 'cylinder', [0, 0.35, 0], [0.05, 0.7, 0.05], '#22c55e', 'neon'),
          makeChild('axis-z', 'cylinder', [0, 0, 0.35], [0.05, 0.7, 0.05], '#3b82f6', 'neon', [Math.PI / 2, 0, 0]),
          makeChild('origin-dot', 'sphere', [0, 0, 0], [0.12, 0.12, 0.12], '#f8fafc', 'glossy'),
        ],
      };
    case 'armature':
      return {
        id: `blender-armature-${now}-${suffix}`,
        name: `Armature Rig ${existing.length + 1}`,
        shape: 'merged',
        position,
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        uniformScale: 1,
        color: '#f59e0b',
        finish: 'metallic',
        createdAt: now,
        children: [
          makeChild('joint-root', 'sphere', [0, -0.55, 0], [0.16, 0.16, 0.16], '#f59e0b', 'metallic'),
          makeChild('bone-spine', 'octahedron', [0, -0.1, 0], [0.22, 0.68, 0.22], '#e2e8f0', 'metallic'),
          makeChild('joint-mid', 'sphere', [0, 0.32, 0], [0.14, 0.14, 0.14], '#f59e0b', 'metallic'),
          makeChild('bone-upper', 'octahedron', [0, 0.68, 0], [0.18, 0.56, 0.18], '#e2e8f0', 'metallic'),
          makeChild('joint-tip', 'sphere', [0, 1.0, 0], [0.12, 0.12, 0.12], '#38bdf8', 'neon'),
        ],
      };
    case 'light':
      return {
        id: `blender-light-${now}-${suffix}`,
        name: `Studio Light ${existing.length + 1}`,
        shape: 'merged',
        position: [position[0], Math.max(position[1], 1.1), position[2]],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        uniformScale: 1,
        color: '#fef08a',
        finish: 'neon',
        emissiveIntensity: 1.4,
        createdAt: now,
        children: [
          makeChild('lamp-hood', 'cone', [0, 0.18, 0], [0.5, 0.42, 0.5], '#334155', 'metallic'),
          makeChild('lamp-bulb', 'sphere', [0, -0.05, 0], [0.3, 0.3, 0.3], '#fef08a', 'neon'),
          makeChild('lamp-ring', 'torus', [0, -0.02, 0], [0.46, 0.46, 0.15], '#fde047', 'neon', [Math.PI / 2, 0, 0]),
        ],
      };
    case 'camera':
      return {
        id: `blender-camera-${now}-${suffix}`,
        name: `Camera Rig ${existing.length + 1}`,
        shape: 'merged',
        position,
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        uniformScale: 1,
        color: '#475569',
        finish: 'metallic',
        createdAt: now,
        children: [
          makeChild('cam-body', 'box', [0, 0, -0.18], [0.56, 0.4, 0.52], '#1e293b', 'matte'),
          makeChild('cam-lens', 'cone', [0, 0, 0.25], [0.42, 0.45, 0.42], '#475569', 'metallic', [-Math.PI / 2, 0, 0]),
          makeChild('cam-glass', 'cylinder', [0, 0, 0.46], [0.28, 0.08, 0.28], '#38bdf8', 'glossy', [Math.PI / 2, 0, 0]),
          makeChild('cam-viewfinder', 'box', [0, 0.3, -0.2], [0.2, 0.16, 0.32], '#64748b', 'metallic'),
        ],
      };
    case 'speaker':
      return {
        id: `blender-speaker-${now}-${suffix}`,
        name: `Speaker ${existing.length + 1}`,
        shape: 'merged',
        position,
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        uniformScale: 1,
        color: '#1e293b',
        finish: 'matte',
        createdAt: now,
        children: [
          makeChild('spk-cabinet', 'box', [0, 0, 0], [0.68, 1.05, 0.56], '#1e293b', 'matte'),
          makeChild('spk-woofer', 'cylinder', [0, -0.18, 0.28], [0.44, 0.08, 0.44], '#475569', 'metallic', [Math.PI / 2, 0, 0]),
          makeChild('spk-woofer-cap', 'sphere', [0, -0.18, 0.31], [0.16, 0.16, 0.1], '#0f172a', 'glossy'),
          makeChild('spk-tweeter', 'cylinder', [0, 0.28, 0.28], [0.22, 0.08, 0.22], '#94a3b8', 'metallic', [Math.PI / 2, 0, 0]),
        ],
      };
  }
}

export function buildBlenderTableObject(
  existing: readonly DrawnObject3D[],
  options?: { color?: string; position?: Vec3Tuple }
): DrawnObject3D {
  const now = Date.now();
  const topColor = options?.color ?? '#92400e';
  const legColor = '#334155';
  const position = options?.position ?? [0, 0.45, 0];
  return {
    id: `blender-table-${now}-${Math.random().toString(36).slice(2, 6)}`,
    name: `3D Table ${existing.length + 1}`,
    shape: 'merged',
    position,
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    uniformScale: 1,
    color: topColor,
    finish: 'matte',
    createdAt: now,
    children: [
      makeChild('table-top', 'box', [0, 0.36, 0], [1.9, 0.1, 1.1], topColor, 'matte'),
      makeChild('leg-fl', 'box', [-0.78, -0.1, 0.42], [0.1, 0.86, 0.1], legColor, 'metallic'),
      makeChild('leg-fr', 'box', [0.78, -0.1, 0.42], [0.1, 0.86, 0.1], legColor, 'metallic'),
      makeChild('leg-rl', 'box', [-0.78, -0.1, -0.42], [0.1, 0.86, 0.1], legColor, 'metallic'),
      makeChild('leg-rr', 'box', [0.78, -0.1, -0.42], [0.1, 0.86, 0.1], legColor, 'metallic'),
      makeChild('apron-front', 'box', [0, 0.25, 0.4], [1.52, 0.12, 0.06], legColor, 'metallic'),
      makeChild('apron-back', 'box', [0, 0.25, -0.4], [1.52, 0.12, 0.06], legColor, 'metallic'),
    ],
  };
}

export function buildBlenderChairObject(
  existing: readonly DrawnObject3D[],
  options?: { color?: string; position?: Vec3Tuple }
): DrawnObject3D {
  const now = Date.now();
  const seatColor = options?.color ?? '#b45309';
  const frameColor = '#475569';
  const position = options?.position ?? nextPos(existing);
  return {
    id: `blender-chair-${now}-${Math.random().toString(36).slice(2, 6)}`,
    name: `3D Chair ${existing.length + 1}`,
    shape: 'merged',
    position,
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    uniformScale: 1,
    color: seatColor,
    finish: 'matte',
    createdAt: now,
    children: [
      makeChild('chair-seat', 'box', [0, 0.08, 0], [0.92, 0.1, 0.9], seatColor, 'matte'),
      makeChild('chair-back', 'box', [0, 0.62, -0.4], [0.92, 0.98, 0.09], seatColor, 'matte'),
      makeChild('cleg-fl', 'cylinder', [-0.36, -0.32, 0.34], [0.09, 0.72, 0.09], frameColor, 'metallic'),
      makeChild('cleg-fr', 'cylinder', [0.36, -0.32, 0.34], [0.09, 0.72, 0.09], frameColor, 'metallic'),
      makeChild('cleg-rl', 'cylinder', [-0.36, -0.32, -0.34], [0.09, 0.72, 0.09], frameColor, 'metallic'),
      makeChild('cleg-rr', 'cylinder', [0.36, -0.32, -0.34], [0.09, 0.72, 0.09], frameColor, 'metallic'),
    ],
  };
}

export function buildBlenderPythonScript(
  entries: readonly BlenderScriptLogEntry[],
  headerNote = 'Generated by Stark HoloLab Blender A-Z Automation Bridge'
): string {
  const lines: string[] = [
    `# ${headerNote}`,
    'import bpy',
    'import math',
    '',
    'obj = bpy.context.active_object',
    '',
  ];
  if (entries.length === 0) {
    lines.push('# Run any tool, object creation, or modifier in Blender A-Z Studio');
    lines.push('# to record runnable bpy commands here.');
  } else {
    for (const entry of entries) {
      lines.push(`# [${entry.timestamp}] ${entry.label}`);
      lines.push(entry.code);
      lines.push('');
    }
  }
  return lines.join('\n');
}

export const BLENDER_COLOR_HEX_MAP: Record<string, string> = {
  red: '#ef4444',
  crimson: '#dc2626',
  blue: '#3b82f6',
  sky: '#38bdf8',
  cyan: '#06b6d4',
  green: '#22c55e',
  emerald: '#10b981',
  yellow: '#eab308',
  gold: '#f59e0b',
  orange: '#f97316',
  purple: '#a855f7',
  violet: '#8b5cf6',
  pink: '#ec4899',
  white: '#f8fafc',
  black: '#0f172a',
  silver: '#cbd5e1',
  grey: '#64748b',
  gray: '#64748b',
  copper: '#d97706',
  brown: '#92400e',
  titanium: '#cbd5e1',
  'சிவப்பு': '#ef4444',
  'நீலம்': '#3b82f6',
  'பச்சை': '#22c55e',
  'மஞ்சள்': '#eab308',
  'வெள்ளை': '#f8fafc',
  'கருப்பு': '#0f172a',
};

export interface ParsedBlenderVoiceCommand {
  kind:
    | 'open_studio'
    | 'close_studio'
    | 'spawn_object'
    | 'spawn_chair'
    | 'convert_to_table'
    | 'move_axis'
    | 'rotate_degrees'
    | 'scale_factor'
    | 'apply_modifier'
    | 'duplicate'
    | 'delete'
    | 'join'
    | 'clear_transform'
    | 'set_material_color'
    | 'switch_mode'
    | 'switch_workspace'
    | 'toggle_xray';
  creationId?: BlenderObjectCreationId;
  axis?: 'x' | 'y' | 'z';
  value?: number;
  modifierId?: BlenderModifierId;
  colorHex?: string;
  colorName?: string;
  mode?: BlenderInteractionMode;
  workspaceId?: BlenderWorkspaceId;
  confirmation: string;
  bpy: string;
}

/**
 * Parses natural English & Tamil Blender voice/text commands into concrete executable
 * actions with corresponding Blender Python (`bpy`) code.
 */
export function parseBlenderVoiceCommand(input: string): ParsedBlenderVoiceCommand | null {
  const raw = input.trim();
  const q = raw.toLowerCase();
  if (!q) return null;

  // Open / close Blender A-Z studio panel
  if (/(open|show|launch|திற).*blender|blender.*(a.?z|studio|tools|panel|list)/i.test(q)) {
    return {
      kind: 'open_studio',
      confirmation: 'Opened Blender A–Z Complete Studio panel.',
      bpy: 'bpy.context.window.workspace = bpy.data.workspaces["Layout"]',
    };
  }
  if (/(close|hide|மூடு).*blender/i.test(q)) {
    return {
      kind: 'close_studio',
      confirmation: 'Closed Blender A–Z Studio panel.',
      bpy: '# Closed Blender Studio UI overlay',
    };
  }

  // Convert cube into a table / create table
  if (/(convert|turn|make).*(table|மேசை)|create\s+(a\s+)?(3d\s+)?table|add\s+(a\s+)?table/i.test(q)) {
    return {
      kind: 'convert_to_table',
      confirmation: 'Created procedural 3D Table (top, 4 legs, and structural aprons).',
      bpy: '# Built 3D Table mesh assembly\nbpy.ops.mesh.primitive_cube_add(size=1.9, location=(0, 0, 0.8))',
    };
  }

  // Create a 3D chair
  if (/(create|add|make|build|spawn).*(chair|நாற்காலி)/i.test(q)) {
    return {
      kind: 'spawn_chair',
      confirmation: 'Created procedural 3D Chair (seat, backrest, and 4 legs).',
      bpy: '# Built 3D Chair mesh assembly\nbpy.ops.mesh.primitive_cube_add(size=0.92, location=(0, 0, 0.5))',
    };
  }

  // X-Ray mode toggle
  if (/x[\s-]?ray/i.test(q)) {
    return {
      kind: 'toggle_xray',
      confirmation: 'Toggled Blender X-Ray viewport mode.',
      bpy: 'bpy.context.space_data.shading.show_xray = not bpy.context.space_data.shading.show_xray',
    };
  }

  // Workspace switching (14 workspaces)
  if (/switch|workspace|open\s+.*workspace|go\s+to/i.test(q)) {
    for (const ws of BLENDER_WORKSPACES) {
      if (q.includes(ws.name.toLowerCase()) || q.includes(ws.id.replace('_', ' '))) {
        return {
          kind: 'switch_workspace',
          workspaceId: ws.id,
          confirmation: `Switched to Blender ${ws.name} workspace.`,
          bpy: ws.bpy,
        };
      }
    }
  }

  // Mode switching
  if (/(enter|switch\s+to|go\s+to|set)\s+edit\s+mode/i.test(q)) {
    return {
      kind: 'switch_mode',
      mode: 'edit',
      confirmation: 'Entered Blender Edit Mode (Vertex/Edge/Face tools active).',
      bpy: 'bpy.ops.object.mode_set(mode="EDIT")',
    };
  }
  if (/(enter|switch\s+to|go\s+to|set)\s+object\s+mode/i.test(q)) {
    return {
      kind: 'switch_mode',
      mode: 'object',
      confirmation: 'Entered Blender Object Mode.',
      bpy: 'bpy.ops.object.mode_set(mode="OBJECT")',
    };
  }
  if (/(enter|switch\s+to|go\s+to|set)\s+sculpt\s+mode/i.test(q)) {
    return {
      kind: 'switch_mode',
      mode: 'sculpt',
      confirmation: 'Entered Blender Sculpt Mode.',
      bpy: 'bpy.ops.object.mode_set(mode="SCULPT")',
    };
  }

  // Move on axis (e.g. "Move the object 5 units on X axis", "Move -2 on y")
  const moveMatch = q.match(
    /(?:move|grab|shift|translate).*?(-?\d+(?:\.\d+)?)\s*(?:units?|m|meters?)?\s*(?:on|along|in)?\s*(?:the\s+)?([xyz])\s*(?:axis)?/i
  );
  if (moveMatch) {
    const val = Number(moveMatch[1]);
    const axis = moveMatch[2].toLowerCase() as 'x' | 'y' | 'z';
    const vec = axis === 'x' ? `(${val}, 0, 0)` : axis === 'y' ? `(0, ${val}, 0)` : `(0, 0, ${val})`;
    return {
      kind: 'move_axis',
      axis,
      value: val,
      confirmation: `Moved selected object ${val} units on the ${axis.toUpperCase()} axis.`,
      bpy: `bpy.ops.transform.translate(value=${vec})`,
    };
  }

  // Rotate N degrees (e.g. "Rotate 45 degrees", "Rotate X 90 degrees")
  const rotMatch = q.match(
    /rotate(?:\s+(?:the\s+)?(?:object|selected|mesh))?(?:\s+(?:on|around))?(?:\s+([xyz]))?\s*(-?\d+(?:\.\d+)?)\s*(?:deg|degrees|°)/i
  );
  if (rotMatch) {
    const axis = (rotMatch[1]?.toLowerCase() as 'x' | 'y' | 'z' | undefined) ?? 'y';
    const deg = Number(rotMatch[2]);
    return {
      kind: 'rotate_degrees',
      axis,
      value: deg,
      confirmation: `Rotated selected object ${deg}° around the ${axis.toUpperCase()} axis.`,
      bpy: `bpy.ops.transform.rotate(value=math.radians(${deg}), orient_axis="${axis.toUpperCase()}")`,
    };
  }

  // Scale factor
  const scaleMatch = q.match(/scale(?:\s+(?:the\s+)?object)?\s*(?:to|by)?\s*(\d+(?:\.\d+)?)/i);
  if (scaleMatch) {
    const val = Math.max(0.1, Math.min(5, Number(scaleMatch[1])));
    return {
      kind: 'scale_factor',
      value: val,
      confirmation: `Scaled selected object by ${val}x.`,
      bpy: `bpy.ops.transform.resize(value=(${val}, ${val}, ${val}))`,
    };
  }

  // Apply / Add any of the 20 modifiers
  if (/(apply|add|enable|use).*modifier|apply\s+bevel|add\s+bevel|add\s+array|add\s+mirror|add\s+wireframe|add\s+solidify|add\s+subdiv|apply\s+subdiv/i.test(q)) {
    for (const mod of BLENDER_MODIFIERS_CATALOG) {
      const needle = mod.id.replace('_', ' ');
      if (q.includes(mod.name.toLowerCase()) || q.includes(needle) || (mod.id === 'subdivision_surface' && /subdiv|subsurf/i.test(q))) {
        return {
          kind: 'apply_modifier',
          modifierId: mod.id,
          confirmation: `Applied ${mod.name} modifier to selected object.`,
          bpy: mod.bpy,
        };
      }
    }
  }

  // Material color change (e.g. "Change object material to red")
  if (/(change|set|make|paint).*(material|color|colour)|material\s+to\s+\w+/i.test(q)) {
    for (const [colorName, hex] of Object.entries(BLENDER_COLOR_HEX_MAP)) {
      if (new RegExp(`\\b${colorName}\\b`, 'i').test(q) || q.includes(colorName)) {
        return {
          kind: 'set_material_color',
          colorHex: hex,
          colorName,
          confirmation: `Changed selected object material color to ${colorName}.`,
          bpy: `mat = obj.active_material or bpy.data.materials.new("Mat")\nmat.diffuse_color = (${hex})`,
        };
      }
    }
  }

  // Duplicate / Join / Delete / Clear transform
  if (/duplicate\s+(this\s+|the\s+|selected\s+)?object|clone\s+object/i.test(q)) {
    return {
      kind: 'duplicate',
      confirmation: 'Duplicated selected object in scene.',
      bpy: 'bpy.ops.object.duplicate_move()',
    };
  }
  if (/join\s+(all\s+|selected\s+)?objects/i.test(q)) {
    return {
      kind: 'join',
      confirmation: 'Joined selected objects into one mesh.',
      bpy: 'bpy.ops.object.join()',
    };
  }
  if (/clear\s+(location|rotation|scale)/i.test(q)) {
    const which = /rotation/i.test(q) ? 'rotation' : /scale/i.test(q) ? 'scale' : 'location';
    return {
      kind: 'clear_transform',
      axis: which === 'rotation' ? 'y' : which === 'scale' ? 'z' : 'x',
      confirmation: `Cleared object ${which}.`,
      bpy: `bpy.ops.object.${which}_clear()`,
    };
  }

  // Spawn any of the 22 Blender primitives (e.g. "Create a cube", "Add UV sphere", "Create monkey")
  if (/(create|add|spawn|make|build|உருவாக்கு|சேர்)/i.test(q)) {
    const creationMatchers: Array<{ id: BlenderObjectCreationId; rx: RegExp }> = [
      { id: 'monkey', rx: /\b(monkey|suzanne)\b/i },
      { id: 'uv_sphere', rx: /\buv\s*sphere\b|\bsphere\b/i },
      { id: 'icosphere', rx: /\bico\s*sphere\b|\bicosahedron\b/i },
      { id: 'bezier_curve', rx: /\bbezier(\s*curve)?\b/i },
      { id: 'nurbs_curve', rx: /\bnurbs(\s*curve)?\b/i },
      { id: 'grease_pencil', rx: /\bgrease\s*pencil\b/i },
      { id: 'metaball', rx: /\bmetaball\b/i },
      { id: 'armature', rx: /\barmature\b|\bskeleton\b/i },
      { id: 'speaker', rx: /\bspeaker\b/i },
      { id: 'camera', rx: /\bblender\s*camera\b|\bcamera\s*rig\b/i },
      { id: 'light', rx: /\b(studio\s*)?light\b|\blamp\b/i },
      { id: 'empty', rx: /\bempty\b|\baxes\b/i },
      { id: 'cylinder', rx: /\bcylinder\b/i },
      { id: 'cone', rx: /\bcone\b/i },
      { id: 'torus', rx: /\btorus\b|\bdonut\b/i },
      { id: 'plane', rx: /\bplane\b/i },
      { id: 'circle', rx: /\bcircle\b/i },
      { id: 'grid', rx: /\bgrid\b/i },
      { id: 'text', rx: /\b3d\s*text\b/i },
      { id: 'cube', rx: /\bcube\b|\bbox\b|கியூப்/i },
    ];
    for (const m of creationMatchers) {
      if (m.rx.test(q)) {
        const spec = BLENDER_OBJECT_CREATIONS.find((c) => c.id === m.id)!;
        return {
          kind: 'spawn_object',
          creationId: m.id,
          confirmation: `Created Blender ${spec.name} in the 3D scene.`,
          bpy: spec.bpy,
        };
      }
    }
  }

  return null;
}

export function filterBlenderAZCatalog(
  query: string,
  letter: string | 'ALL'
): BlenderAZItem[] {
  const q = query.trim().toLowerCase();
  return BLENDER_AZ_CATALOG.filter((item) => {
    if (letter !== 'ALL' && item.letter !== letter) return false;
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.purpose.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      (item.shortcut ?? '').toLowerCase().includes(q)
    );
  });
}
