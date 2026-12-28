import type { HandDrawPrimitiveType } from '../types/hololab';
import type { BlenderCatalogActionKind } from './blenderCompleteCatalog';

export interface BlenderCategoryTool {
  id: string;
  name: string;
  shortcut?: string;
  fn: string;
  action?: BlenderCatalogActionKind;
  bpy?: string;
}

export interface BlenderToolCategorySpec {
  id: string;
  number: number;
  title: string;
  tools: readonly BlenderCategoryTool[];
}

export interface UnifiedCreateItem {
  id: string;
  name: string;
  group: 'Meshes' | 'Lines & Curves' | 'Scene Objects';
  shape: HandDrawPrimitiveType;
  shortcut?: string;
}

export interface AiEcosystemRepoSpec {
  id: string;
  category: string;
  name: string;
  repoUrl: string;
  role: string;
  hardwareTier: 'Local CPU' | 'Small Local / Cloud' | 'Cloud GPU Recommended' | 'Optional Local';
}

export interface CrewAgentSpec {
  id: string;
  name: string;
  focus: string;
}

/**
 * Unified creation list combining 3D Meshes, Lines/Curves, and Scene Helpers
 * so object creation and line creation live side-by-side with identical layer behavior.
 */
export const UNIFIED_CREATE_ITEMS: readonly UnifiedCreateItem[] = [
  // Meshes
  { id: 'cube', name: 'Cube', group: 'Meshes', shape: 'box', shortcut: 'Shift+A' },
  { id: 'uv_sphere', name: 'UV Sphere', group: 'Meshes', shape: 'sphere' },
  { id: 'cylinder', name: 'Cylinder', group: 'Meshes', shape: 'cylinder' },
  { id: 'cone', name: 'Cone', group: 'Meshes', shape: 'cone' },
  { id: 'torus', name: 'Torus', group: 'Meshes', shape: 'torus' },
  { id: 'plane', name: 'Plane', group: 'Meshes', shape: 'slottedPlate' },
  { id: 'circle', name: 'Circle', group: 'Meshes', shape: 'circleLine' },
  { id: 'pyramid', name: 'Pyramid', group: 'Meshes', shape: 'pyramid' },
  // Lines & Curves (unified right alongside objects!)
  { id: 'line_straight', name: 'Line Segment', group: 'Lines & Curves', shape: 'line3d', shortcut: 'D' },
  { id: 'freehand_line', name: 'Freehand 3D Line', group: 'Lines & Curves', shape: 'sCurvePipe', shortcut: 'L' },
  { id: 'arrow_line', name: 'Arrow Vector', group: 'Lines & Curves', shape: 'arrow3d' },
  { id: 'curve_ring', name: 'Curve Ring', group: 'Lines & Curves', shape: 'circleLine' },
  // Scene Objects
  { id: 'camera_obj', name: 'Camera Rig', group: 'Scene Objects', shape: 'pyramid' },
  { id: 'light_obj', name: 'Point Light', group: 'Scene Objects', shape: 'sphere' },
  { id: 'empty_obj', name: 'Empty Pivot', group: 'Scene Objects', shape: 'box' },
  { id: 'text_plate', name: '3D Text Plate', group: 'Scene Objects', shape: 'slottedPlate' },
];

export const BLENDER_14_CATEGORIES: readonly BlenderToolCategorySpec[] = [
  {
    id: 'object_mode',
    number: 1,
    title: 'Object Mode Tools',
    tools: [
      { id: 'obj_box', name: 'Select Box', shortcut: 'B', fn: 'Select objects', action: { type: 'blender_tool', toolId: 'select' } },
      { id: 'obj_circle', name: 'Select Circle', shortcut: 'C', fn: 'Circle selection', action: { type: 'blender_tool', toolId: 'select' } },
      { id: 'obj_lasso', name: 'Select Lasso', fn: 'Freeform selection', action: { type: 'blender_tool', toolId: 'select' } },
      { id: 'obj_move', name: 'Move', shortcut: 'G', fn: 'Move object', action: { type: 'blender_tool', toolId: 'move' } },
      { id: 'obj_rotate', name: 'Rotate', shortcut: 'R', fn: 'Rotate object', action: { type: 'blender_tool', toolId: 'rotate' } },
      { id: 'obj_scale', name: 'Scale', shortcut: 'S', fn: 'Resize object', action: { type: 'blender_tool', toolId: 'scale' } },
      { id: 'obj_transform', name: 'Transform', fn: 'Transform object', action: { type: 'blender_tool', toolId: 'move' } },
      { id: 'obj_dup', name: 'Duplicate', shortcut: 'Shift+D', fn: 'Duplicate object', action: { type: 'duplicate' } },
      { id: 'obj_del', name: 'Delete', shortcut: 'X', fn: 'Delete object', action: { type: 'delete' } },
      { id: 'obj_join', name: 'Join', shortcut: 'Ctrl+J', fn: 'Join objects', action: { type: 'join' } },
      { id: 'obj_origin', name: 'Set Origin', fn: 'Change origin', action: { type: 'transform', transformId: 'set_origin' } },
      { id: 'obj_parent', name: 'Parent', shortcut: 'Ctrl+P', fn: 'Parent objects', action: { type: 'transform', transformId: 'parent' } },
      { id: 'obj_clear_parent', name: 'Clear Parent', shortcut: 'Alt+P', fn: 'Remove parent', action: { type: 'transform', transformId: 'clear_parent' } },
      { id: 'obj_apply', name: 'Apply Transform', shortcut: 'Ctrl+A', fn: 'Apply transformations', action: { type: 'transform', transformId: 'apply_transform' } },
      { id: 'obj_mirror', name: 'Mirror', shortcut: 'Ctrl+M', fn: 'Mirror object', action: { type: 'blender_tool', toolId: 'mirror' } },
    ],
  },
  {
    id: 'edit_mesh',
    number: 2,
    title: 'Edit Mode – Mesh Tools',
    tools: [
      { id: 'em_extrude', name: 'Extrude', shortcut: 'E', fn: 'Extend geometry', action: { type: 'mesh_edit', editId: 'extrude' } },
      { id: 'em_inset', name: 'Inset', shortcut: 'I', fn: 'Create inner faces', action: { type: 'mesh_edit', editId: 'inset' } },
      { id: 'em_bevel', name: 'Bevel', shortcut: 'Ctrl+B', fn: 'Round edges', action: { type: 'modifier', modifierId: 'bevel' } },
      { id: 'em_loop_cut', name: 'Loop Cut', shortcut: 'Ctrl+R', fn: 'Add edge loops', action: { type: 'mesh_edit', editId: 'loop_cut' } },
      { id: 'em_knife', name: 'Knife', shortcut: 'K', fn: 'Cut mesh', action: { type: 'blender_tool', toolId: 'subdivide' } },
      { id: 'em_bisect', name: 'Bisect', shortcut: 'F3', fn: 'Cut mesh using a plane', action: { type: 'blender_tool', toolId: 'separate' } },
      { id: 'em_spin', name: 'Spin', shortcut: 'F3', fn: 'Rotate geometry', action: { type: 'mesh_edit', editId: 'spin' } },
      { id: 'em_screw', name: 'Screw', shortcut: 'F3', fn: 'Create rotational geometry', action: { type: 'modifier', modifierId: 'screw' } },
      { id: 'em_subdivide', name: 'Subdivide', shortcut: 'RMB', fn: 'Divide geometry', action: { type: 'blender_tool', toolId: 'subdivide' } },
      { id: 'em_merge', name: 'Merge', shortcut: 'M', fn: 'Merge vertices', action: { type: 'join' } },
      { id: 'em_fill', name: 'Fill', shortcut: 'F', fn: 'Create faces', action: { type: 'mesh_edit', editId: 'fill' } },
      { id: 'em_grid_fill', name: 'Grid Fill', shortcut: 'F3', fn: 'Fill openings', action: { type: 'mesh_edit', editId: 'grid_fill' } },
      { id: 'em_bridge', name: 'Bridge Edge Loops', shortcut: 'F3', fn: 'Connect edge loops', action: { type: 'mesh_edit', editId: 'bridge' } },
      { id: 'em_rip', name: 'Rip', shortcut: 'V', fn: 'Split geometry', action: { type: 'separate' } },
      { id: 'em_edge_slide', name: 'Edge Slide', shortcut: 'G G', fn: 'Slide edges', action: { type: 'blender_tool', toolId: 'move' } },
      { id: 'em_vert_slide', name: 'Vertex Slide', shortcut: 'Shift+V', fn: 'Slide vertices', action: { type: 'blender_tool', toolId: 'move' } },
      { id: 'em_shrink', name: 'Shrink/Fatten', shortcut: 'Alt+S', fn: 'Move along normals', action: { type: 'mesh_edit', editId: 'shrink_fatten' } },
      { id: 'em_shear', name: 'Shear', shortcut: 'F3', fn: 'Shear geometry', action: { type: 'mesh_edit', editId: 'shear' } },
      { id: 'em_separate', name: 'Separate', shortcut: 'P', fn: 'Separate mesh parts', action: { type: 'separate' } },
      { id: 'em_dissolve', name: 'Dissolve', shortcut: 'X', fn: 'Remove geometry', action: { type: 'delete' } },
      { id: 'em_delete', name: 'Delete', shortcut: 'X', fn: 'Delete geometry', action: { type: 'delete' } },
      { id: 'em_ext_norm', name: 'Extrude Along Normals', shortcut: 'Alt+E', fn: 'Extrude along normals', action: { type: 'mesh_edit', editId: 'extrude' } },
      { id: 'em_smooth', name: 'Smooth Vertices', shortcut: 'F3', fn: 'Smooth geometry', action: { type: 'cleanup', cleanupId: 'smooth' } },
      { id: 'em_merge_dist', name: 'Merge by Distance', shortcut: 'F3', fn: 'Remove overlapping vertices', action: { type: 'cleanup', cleanupId: 'merge_by_distance' } },
      { id: 'em_recalc', name: 'Recalculate Normals', shortcut: 'Shift+N', fn: 'Correct normals', action: { type: 'cleanup', cleanupId: 'recalculate_normals' } },
    ],
  },
  {
    id: 'transform_tools',
    number: 3,
    title: 'Transform Tools',
    tools: [
      'Move', 'Rotate', 'Scale', 'Trackball', 'Mirror', 'Shear', 'Bend', 'Push/Pull',
      'Shrink/Fatten', 'To Sphere', 'Align', 'Transform Pivot', 'Proportional Editing',
      'Snap', 'Normal Transform',
    ].map((name, i) => ({
      id: `xf_${i}`,
      name,
      fn: `Apply ${name} transform`,
      action: (name === 'Rotate'
        ? { type: 'blender_tool', toolId: 'rotate' }
        : name === 'Scale'
          ? { type: 'blender_tool', toolId: 'scale' }
          : name === 'Mirror'
            ? { type: 'blender_tool', toolId: 'mirror' }
            : { type: 'blender_tool', toolId: 'move' }) as BlenderCatalogActionKind,
    })),
  },
  {
    id: 'sculpt_mode',
    number: 4,
    title: 'Sculpt Mode Tools',
    tools: [
      ['Draw', 'Add sculpt volume'], ['Draw Sharp', 'Create sharp details'], ['Clay', 'Build clay-like surfaces'],
      ['Clay Strips', 'Add surface volume'], ['Clay Thumb', 'Push clay'], ['Clay Rotate', 'Rotate clay'],
      ['Crease', 'Create grooves'], ['Blob', 'Create rounded forms'], ['Inflate', 'Inflate surfaces'],
      ['Grab', 'Move surface areas'], ['Elastic Deform', 'Deform surfaces'], ['Snake Hook', 'Pull geometry'],
      ['Smooth', 'Smooth surfaces'], ['Flatten', 'Flatten surfaces'], ['Scrape', 'Scrape surfaces'],
      ['Fill', 'Fill depressions'], ['Pinch', 'Pinch geometry'], ['Nudge', 'Move surface details'],
      ['Mask', 'Protect selected areas'], ['Pose', 'Pose sculpted geometry'], ['Boundary', 'Modify mesh boundaries'],
      ['Simplify', 'Simplify geometry'],
    ].map(([name, fn], i) => ({
      id: `sc_${i}`,
      name,
      fn,
      action: (name === 'Simplify'
        ? { type: 'modifier', modifierId: 'decimate' }
        : { type: 'workspace', workspaceId: 'sculpting' }) as BlenderCatalogActionKind,
    })),
  },
  {
    id: 'modeling_tools',
    number: 5,
    title: 'Modeling Tools',
    tools: [
      'Extrude', 'Inset', 'Bevel', 'Loop Cut', 'Knife', 'Bridge', 'Spin', 'Screw',
      'Subdivide', 'Remesh', 'Smooth', 'Merge', 'Weld', 'Bisect', 'Boolean', 'Solidify',
      'Mirror', 'Array', 'Decimate', 'Shrinkwrap', 'Skin', 'Lattice', 'Wireframe',
    ].map((name, i) => ({
      id: `md_${i}`,
      name,
      fn: `Model with ${name}`,
      action: (name === 'Bevel'
        ? { type: 'modifier', modifierId: 'bevel' }
        : name === 'Array'
          ? { type: 'modifier', modifierId: 'array' }
          : name === 'Mirror'
            ? { type: 'modifier', modifierId: 'mirror' }
            : name === 'Boolean'
              ? { type: 'modifier', modifierId: 'boolean' }
              : name === 'Solidify'
                ? { type: 'modifier', modifierId: 'solidify' }
                : name === 'Wireframe'
                  ? { type: 'modifier', modifierId: 'wireframe' }
                  : name === 'Decimate'
                    ? { type: 'modifier', modifierId: 'decimate' }
                    : name === 'Remesh'
                      ? { type: 'modifier', modifierId: 'remesh' }
                      : { type: 'blender_tool', toolId: 'subdivide' }) as BlenderCatalogActionKind,
    })),
  },
  {
    id: 'curve_tools',
    number: 6,
    title: 'Curve Tools',
    tools: [
      ['Extrude Curve', 'Extend curves'], ['Subdivide Curve', 'Divide curves'], ['Tilt', 'Rotate curve orientation'],
      ['Radius', 'Change curve thickness'], ['Set Handle Type', 'Change curve handles'], ['Smooth Curve', 'Smooth curves'],
      ['Switch Direction', 'Reverse curve direction'], ['Curve Pen', 'Draw curves'], ['Handle Control', 'Control curve shape'],
    ].map(([name, fn], i) => ({
      id: `cv_${i}`,
      name,
      fn,
      action: { type: 'workspace', workspaceId: 'modeling' } as BlenderCatalogActionKind,
    })),
  },
  {
    id: 'uv_tools',
    number: 7,
    title: 'UV Editing Tools',
    tools: [
      'Unwrap', 'Smart UV Project', 'Lightmap Pack', 'Cube Projection', 'Cylinder Projection',
      'Sphere Projection', 'Project from View', 'Mark Seam', 'Clear Seam', 'Pin', 'Unpin',
      'Stitch', 'Weld', 'Pack Islands', 'Average Islands Scale', 'Minimize Stretch',
    ].map((name, i) => ({
      id: `uv_${i}`,
      name,
      fn: `UV operation: ${name}`,
      action: { type: 'workspace', workspaceId: 'uv_editing' } as BlenderCatalogActionKind,
    })),
  },
  {
    id: 'animation_tools',
    number: 8,
    title: 'Animation Tools',
    tools: [
      'Insert Keyframe', 'Delete Keyframe', 'Move Keyframe', 'Duplicate Keyframe',
      'Graph Editor', 'Dope Sheet', 'NLA Editor', 'Motion Paths', 'Pose Mode',
      'Auto Keying', 'Timeline', 'Interpolation', 'Animation Drivers', 'Shape Keys', 'Constraints',
    ].map((name, i) => ({
      id: `an_${i}`,
      name,
      fn: `Animation tool: ${name}`,
      action: { type: 'workspace', workspaceId: 'animation' } as BlenderCatalogActionKind,
    })),
  },
  {
    id: 'render_lighting',
    number: 9,
    title: 'Rendering & Lighting Tools',
    tools: [
      'Camera', 'Point Light', 'Sun Light', 'Spot Light', 'Area Light', 'World Lighting',
      'HDRI', 'Cycles', 'EEVEE', 'Render Image', 'Render Animation', 'Denoising',
      'Ambient Occlusion', 'Motion Blur', 'Depth of Field', 'Shadow Settings',
    ].map((name, i) => ({
      id: `rl_${i}`,
      name,
      fn: `Render / Light: ${name}`,
      action: { type: 'workspace', workspaceId: 'rendering' } as BlenderCatalogActionKind,
    })),
  },
  {
    id: 'material_texture',
    number: 10,
    title: 'Material & Texture Tools',
    tools: [
      'Material Properties', 'Shader Editor', 'Principled BSDF', 'Image Texture',
      'Noise Texture', 'Voronoi Texture', 'Wave Texture', 'Gradient Texture',
      'Color Ramp', 'Bump', 'Normal Map', 'Displacement', 'UV Mapping', 'Texture Paint', 'Vertex Paint',
    ].map((name, i) => ({
      id: `mt_${i}`,
      name,
      fn: `Material tool: ${name}`,
      action: { type: 'workspace', workspaceId: 'shading' } as BlenderCatalogActionKind,
    })),
  },
  {
    id: 'physics_sim',
    number: 11,
    title: 'Physics & Simulation Tools',
    tools: [
      'Rigid Body', 'Soft Body', 'Cloth', 'Fluid', 'Smoke', 'Fire', 'Particles',
      'Hair', 'Dynamic Paint', 'Collision', 'Force Field', 'Wind', 'Turbulence', 'Gravity', 'Simulation Nodes',
    ].map((name, i) => ({
      id: `ph_${i}`,
      name,
      fn: `Simulate: ${name}`,
      action: { type: 'workspace', workspaceId: 'geometry_nodes' } as BlenderCatalogActionKind,
    })),
  },
  {
    id: 'video_editing',
    number: 12,
    title: 'Video Editing Tools',
    tools: [
      'Video Sequencer', 'Add Movie', 'Add Image', 'Add Sound', 'Cut', 'Split',
      'Trim', 'Transform', 'Speed Control', 'Crossfade', 'Gamma Cross', 'Color Balance',
      'Text Strip', 'Adjustment Layer', 'Audio Mixing',
    ].map((name, i) => ({
      id: `vd_${i}`,
      name,
      fn: `Sequencer: ${name}`,
      action: { type: 'workspace', workspaceId: 'video_editing' } as BlenderCatalogActionKind,
    })),
  },
  {
    id: 'advanced_tools',
    number: 13,
    title: 'Advanced Tools',
    tools: [
      'Geometry Nodes', 'Compositor Nodes', 'Shader Nodes', 'Python Console',
      'Scripting Editor', 'Asset Browser', 'Motion Tracking', 'Camera Tracking',
      'Object Tracking', 'Video Stabilization', 'Grease Pencil', 'Rigify', 'Retopology', 'Remesh',
    ].map((name, i) => ({
      id: `av_${i}`,
      name,
      fn: `Advanced: ${name}`,
      action: (name === 'Remesh'
        ? { type: 'modifier', modifierId: 'remesh' }
        : { type: 'workspace', workspaceId: 'scripting' }) as BlenderCatalogActionKind,
    })),
  },
  {
    id: 'ai_categories',
    number: 14,
    title: 'AI Integration Categories',
    tools: [
      ['Object Creation', 'Create cube, sphere, cylinder'], ['Object Editing', 'Move, rotate, scale'],
      ['Mesh Editing', 'Extrude, bevel, inset'], ['Sculpting', 'Draw, grab, smooth'],
      ['Modeling', 'Mirror, array, Boolean'], ['Material Editing', 'Change color, texture'],
      ['Lighting', 'Add lights, change intensity'], ['Camera', 'Position, rotate, zoom'],
      ['Animation', 'Animate, keyframe'], ['Rigging', 'Create skeleton, control bones'],
      ['Rendering', 'Render image, animation'], ['Physics', 'Simulate cloth, fluid'],
      ['UV Editing', 'Unwrap, pack UV'], ['Geometry Nodes', 'Procedural modeling'],
      ['Video Editing', 'Cut, trim, add effects'], ['Scripting', 'Execute Blender Python'],
    ].map(([name, fn], i) => ({
      id: `ai_${i}`,
      name,
      fn,
      action: { type: 'workspace', workspaceId: name === 'Scripting' ? 'scripting' : 'layout' } as BlenderCatalogActionKind,
    })),
  },
];

export const AI_ECOSYSTEM_REPOS: readonly AiEcosystemRepoSpec[] = [
  { id: 'langchain', category: 'Agent', name: 'LangChain', repoUrl: 'https://github.com/langchain-ai/langchain.git', role: 'Tool calling & multi-step workflow orchestration', hardwareTier: 'Local CPU' },
  { id: 'autogpt', category: 'Agent', name: 'AutoGPT', repoUrl: 'https://github.com/Significant-Gravitas/AutoGPT.git', role: 'Autonomous task execution with user approval', hardwareTier: 'Small Local / Cloud' },
  { id: 'llava', category: 'Vision', name: 'LLaVA', repoUrl: 'https://github.com/haotian-liu/LLaVA.git', role: 'Reference image & screenshot understanding', hardwareTier: 'Small Local / Cloud' },
  { id: 'piper', category: 'Voice', name: 'Piper TTS', repoUrl: 'https://github.com/rhasspy/piper.git', role: 'Offline multilingual Tamil/English voice synthesis', hardwareTier: 'Local CPU' },
  { id: 'qwen_code', category: 'Coding', name: 'Qwen-Code', repoUrl: 'https://github.com/QwenLM/qwen-code.git', role: 'Blender Python script generation & debugging', hardwareTier: 'Small Local / Cloud' },
  { id: 'qwen3_coder', category: 'Coding', name: 'Qwen3-Coder', repoUrl: 'https://github.com/QwenLM/Qwen3-Coder.git', role: 'Procedural geometry & Geometry Nodes scripting', hardwareTier: 'Small Local / Cloud' },
  { id: 'qwen_vl', category: 'Vision', name: 'Qwen-VL', repoUrl: 'https://github.com/QwenLM/Qwen-VL.git', role: 'Visual reasoning & reference-based modeling', hardwareTier: 'Small Local / Cloud' },
  { id: 'open_sora', category: 'Video', name: 'Open-Sora', repoUrl: 'https://github.com/hpcaitech/Open-Sora.git', role: 'Text-to-video & cinematic 3D previews', hardwareTier: 'Cloud GPU Recommended' },
  { id: 'cogvideo', category: 'Video', name: 'CogVideo', repoUrl: 'https://github.com/zai-org/CogVideo.git', role: 'Image-to-video motion sequences', hardwareTier: 'Cloud GPU Recommended' },
  { id: 'deepseek_harness', category: 'Reasoning', name: 'DeepSeek Harness', repoUrl: 'https://github.com/deepseek-ai/deepseek-harness.git', role: 'Multi-step engineering reasoning harness', hardwareTier: 'Small Local / Cloud' },
  { id: 'deepseek_r1', category: 'Reasoning', name: 'DeepSeek-R1', repoUrl: 'https://github.com/deepseek-ai/DeepSeek-R1.git', role: 'Complex task planning & technical analysis', hardwareTier: 'Small Local / Cloud' },
  { id: 'llama3', category: 'Chat', name: 'Llama 3', repoUrl: 'https://github.com/meta-llama/llama3.git', role: 'Natural-language chat assistant & suggestions', hardwareTier: 'Small Local / Cloud' },
  { id: 'crewai', category: 'Multi-Agent', name: 'CrewAI', repoUrl: 'https://github.com/crewAIInc/crewAI.git', role: '10-agent coordination & task delegation', hardwareTier: 'Local CPU' },
  { id: 'faster_rcnn', category: 'Detection', name: 'FasterRCNN', repoUrl: 'https://github.com/trzy/FasterRCNN.git', role: 'Object detection on reference frames', hardwareTier: 'Optional Local' },
  { id: 'yolov8', category: 'Detection', name: 'YOLOv8', repoUrl: 'https://github.com/ultralytics/yolov8.git', role: 'Real-time camera object identification', hardwareTier: 'Local CPU' },
  { id: 'pentestgpt', category: 'Security', name: 'PentestGPT', repoUrl: 'https://github.com/GreyDGL/PentestGPT.git', role: 'Authorized-only project security auditing', hardwareTier: 'Small Local / Cloud' },
  { id: 'qgis', category: 'GIS', name: 'QGIS', repoUrl: 'https://github.com/qgis/QGIS.git', role: 'Terrain, map & 3D GIS environment import', hardwareTier: 'Local CPU' },
  { id: 'freecad', category: 'CAD', name: 'FreeCAD', repoUrl: 'https://github.com/FreeCAD/FreeCAD.git', role: 'Parametric CAD & mechanical drawings', hardwareTier: 'Local CPU' },
  { id: 'maya_usd', category: '3D Format', name: 'Autodesk maya-usd', repoUrl: 'https://github.com/Autodesk/maya-usd.git', role: 'USD scene interchange & asset conversion', hardwareTier: 'Optional Local' },
  { id: 'shap_e', category: '3D Gen', name: 'OpenAI Shap-E', repoUrl: 'https://github.com/openai/shap-e.git', role: 'Text-to-3D mesh generation', hardwareTier: 'Cloud GPU Recommended' },
  { id: 'triposr', category: '3D Gen', name: 'TripoSR', repoUrl: 'https://github.com/VAST-AI-Research/TripoSR.git', role: 'Fast single-image-to-3D reconstruction', hardwareTier: 'Cloud GPU Recommended' },
  { id: 'chroma', category: 'Memory', name: 'ChromaDB', repoUrl: 'https://github.com/chroma-core/chroma.git', role: 'Vector memory & semantic asset search', hardwareTier: 'Optional Local' },
];

export const CREW_AI_AGENTS: readonly CrewAgentSpec[] = [
  { id: 'modeling', name: 'Modeling Agent', focus: 'Meshes, curves & topology' },
  { id: 'sculpting', name: 'Sculpting Agent', focus: 'Brushes, clay & dynamic detail' },
  { id: 'animation', name: 'Animation Agent', focus: 'Keyframes, rigging & motion' },
  { id: 'rendering', name: 'Rendering Agent', focus: 'Lighting, camera & EEVEE/Cycles' },
  { id: 'material', name: 'Material Agent', focus: 'PBR shaders & textures' },
  { id: 'vision', name: 'Vision Agent', focus: 'Reference image analysis' },
  { id: 'coding', name: 'Coding Agent', focus: 'Safe bpy scripts & automation' },
  { id: 'engineering', name: 'Engineering Agent', focus: 'CAD dimensions & PCB fit' },
  { id: 'research', name: 'Research Agent', focus: 'Technical plans & references' },
  { id: 'pm', name: 'Project Manager', focus: 'Delegation & step tracking' },
];
