import type {
  AssemblyBuildStatus,
  BlenderToolId,
  BlueprintModel,
  BlueprintPart,
  ModularAssemblyKind,
  PartAnimationSpec,
  PartAnimationType,
  PartOverride,
  Vec3Tuple,
} from '../types/hololab';
import { mirrorPartAcrossX } from './cadModelingLogic';

export interface BlenderToolDescriptor {
  id: BlenderToolId;
  label: string;
  shortcut: string;
  category: 'Transform' | 'Mesh' | 'Modifiers' | 'Shading' | 'Rig & Anim';
  description: string;
}

export const BLENDER_TOOLS_CATALOG: readonly BlenderToolDescriptor[] = [
  {
    id: 'extrude',
    label: 'Extrude',
    shortcut: 'E',
    category: 'Mesh',
    description: 'Extend selected mesh along primary axis for deeper profile',
  },
  {
    id: 'bevel',
    label: 'Bevel',
    shortcut: 'Ctrl+B',
    category: 'Mesh',
    description: 'Chamfer sharp edges and polish metallic highlights',
  },
  {
    id: 'subdivide',
    label: 'Subdivide',
    shortcut: 'Ctrl+2',
    category: 'Mesh',
    description: 'Subdivide surface geometry for smoother curved shading',
  },
  {
    id: 'array',
    label: 'Array',
    shortcut: 'Shift+D',
    category: 'Modifiers',
    description: 'Generate patterned linear or radial component copies',
  },
  {
    id: 'mirror',
    label: 'Mirror X',
    shortcut: 'Ctrl+M',
    category: 'Modifiers',
    description: 'Symmetrically mirror selected component across X axis',
  },
  {
    id: 'scale',
    label: 'Scale +',
    shortcut: 'S',
    category: 'Transform',
    description: 'Scale selected mesh uniformly by +15%',
  },
  {
    id: 'rotate',
    label: 'Rotate 30°',
    shortcut: 'R',
    category: 'Transform',
    description: 'Rotate selected component 30 degrees around Y axis',
  },
  {
    id: 'move',
    label: 'Grab/Move',
    shortcut: 'G',
    category: 'Transform',
    description: 'Nudge selected component upward along Z/Y axis',
  },
  {
    id: 'wireframe',
    label: 'Wireframe',
    shortcut: 'Z',
    category: 'Shading',
    description: 'Toggle Blender wireframe mesh cage shading on selected parts',
  },
  {
    id: 'shade_smooth',
    label: 'Shade Smooth',
    shortcut: 'W',
    category: 'Shading',
    description: 'Smooth surface normals and refine PBR clearcoat finish',
  },
  {
    id: 'separate',
    label: 'Separate',
    shortcut: 'P',
    category: 'Mesh',
    description: 'Separate all sub-components into individual inspectable parts',
  },
  {
    id: 'join_snap',
    label: 'Snap Join',
    shortcut: 'Ctrl+J',
    category: 'Mesh',
    description: 'Snap and assemble all separated parts together into final form',
  },
  {
    id: 'armature',
    label: 'Armature',
    shortcut: 'Shift+A',
    category: 'Rig & Anim',
    description: 'Toggle 3D skeletal rig joints and bone hierarchy',
  },
  {
    id: 'animate',
    label: 'Auto-Anim',
    shortcut: 'Space',
    category: 'Rig & Anim',
    description: 'Attach smart motion animation matching the active model',
  },
] as const;

export const INITIAL_ASSEMBLY_BUILD_STATUS: AssemblyBuildStatus = {
  active: false,
  phase: 'idle',
  createdCount: 0,
  totalCount: 0,
  currentPartName: '',
  activeTool: 'select',
  progress: 0,
};

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

function makeUniquePartId(base: string, existing: BlueprintPart[]): string {
  const taken = new Set(existing.map((p) => p.id));
  if (!taken.has(base)) return base;
  let i = 2;
  while (taken.has(`${base}-${i}`)) i += 1;
  return `${base}-${i}`;
}

/**
 * Matches user voice/text prompts (English or Tamil) to our instant, hyper-detailed
 * part-by-part Blender assembly blueprints when they ask for a Car, Fan, Door, or House.
 * Specific brand teardowns (e.g., Redmi Note 13, Samsung TV, Audi R8) still flow through
 * the real-time web BOM research pipeline unless explicitly requested as modular assembly.
 */
export function matchInstantAssemblyKind(prompt: string): ModularAssemblyKind | null {
  const q = prompt.trim().toLowerCase();
  if (!q) return null;

  // Skip instant generic car if the user asked for a specific brand/model BOM teardown
  const hasSpecificBrand =
    /redmi|samsung|iphone|macbook|ps5|xbox|nvidia|rtx|tesla|ferrari|lamborghini|bugatti|porsche|bmw|audi|mercedes|honda|toyota|ducati|boeing|airbus/i.test(
      q
    );

  if (/(ceiling\s*fan|table\s*fan|stand\s*fan|\bfan\b|ஃபேன்|ஃபேன|மின்விசிறி)/i.test(q) && !/turbine|jet/i.test(q)) {
    return 'fan';
  }
  if (/(wooden\s*door|front\s*door|smart\s*door|\bdoor\b|கதவு|கதவ|டோர்|டோர)/i.test(q) && !/(car|house|வீடு|வீட்ட|ஹவுஸ்|கார்|கார)/i.test(q)) {
    return 'door';
  }
  if (/(modern\s*house|villa|bungalow|cottage|\bhouse\b|\bhome\b|ஹவுஸ்|ஹவுஸ|வீடு|வீட்ட)/i.test(q)) {
    return 'house';
  }
  if (!hasSpecificBrand && /(sports\s*car|sedan|coupe|\bcar\b|கார்|காரை|காரோட)/i.test(q)) {
    return 'car';
  }
  return null;
}

/**
 * Builds a complete, multi-part Blender-grade BlueprintModel where every real-world
 * sub-component is an individual part (e.g., 4 separate car tires, separate windshield &
 * side windows, separate left/right doors, engine block, chassis; or 4 separate fan blades,
 * hub, motor, grille, rod; or door frame, leaf, 3 hinges, handle; or house foundation,
 * 4 walls, 2 roof slopes, front door, 3 framed windows, chimney).
 */
export function buildModularPresetModel(kind: ModularAssemblyKind): BlueprintModel {
  const stamp = Date.now().toString(36);
  switch (kind) {
    case 'car':
      return {
        id: `blender-car-${stamp}`,
        name: 'Modular Sports Car Assembly',
        tamilName: 'மாடுலர் ஸ்போர்ட்ஸ் கார் அசெம்பிளி',
        category: 'Vehicle · Blender Multi-Part',
        summary:
          'Complete modular sports car built part-by-part: sculpted chassis, 4 independent tires, front & rear windows, side doors, V8 engine, headlights, brakes, and rear wing.',
        tamilSummary:
          'டயர்கள், விண்டோஸ், கதவுகள், என்ஜின் மற்றும் பாடி ஷெல் தனித்தனியாக உருவாக்கப்பட்டு அசெம்பிள் செய்யப்பட்ட கார்.',
        wearAnchor: 'workbench',
        defaultScale: 0.92,
        isAiGenerated: true,
        parts: [
          {
            id: 'car-chassis-body',
            name: 'Sculpted Chassis Body',
            tamilName: 'கார் சேஸிஸ் பாடி',
            category: 'Chassis',
            description: 'Aerodynamic aluminum-carbon monocoque lower body shell and hood.',
            tamilDescription: 'ஏரோடைனமிக் அலுமினியம்-கார்பன் கார் பாடி ஷெல்.',
            specs: '6061-T6 Monocoque · Cd 0.28',
            shape: 'carChassis',
            position: [0, 0.14, 0],
            rotation: [0, 0, 0],
            scale: [1.55, 0.48, 0.95],
            explodeOffset: [0, -0.35, 0],
            color: '#dc2626',
            metalness: 0.84,
            roughness: 0.22,
            textureType: 'brushedMetal',
            actionBehavior: 'none',
          },
          {
            id: 'car-engine-v8',
            name: 'Twin-Turbo V8 Engine Block',
            tamilName: 'V8 என்ஜின் பிளாக்',
            category: 'Powertrain',
            description: 'Cast aluminum V8 cylinder block with intake manifold and ignition rails.',
            tamilDescription: 'அலுமினியம் V8 சிலிண்டர் என்ஜின் பிளாக்.',
            specs: '4.0L V8 · 640 HP · Forged Crank',
            shape: 'engineBlock',
            position: [0.68, 0.28, 0],
            rotation: [0, 0, 0],
            scale: [0.46, 0.34, 0.44],
            explodeOffset: [0.55, 0.85, 0],
            color: '#94a3b8',
            metalness: 0.92,
            roughness: 0.26,
            textureType: 'brushedMetal',
            actionBehavior: 'floatPulse',
          },
          {
            id: 'car-tire-fl',
            name: 'Front-Left Alloy Tire',
            tamilName: 'முன் இடது டயர்',
            category: 'Wheel & Tire',
            description: '20-inch forged split-spoke wheel wrapped in performance radial tire.',
            tamilDescription: '20 இன்ச் அலாய் வீல் மற்றும் ரேடியல் டயர் (முன் இடது).',
            specs: '265/35 ZR20 · Forged Alloy',
            shape: 'wheel',
            position: [0.92, -0.22, 0.72],
            rotation: [0, 0, 0],
            scale: [0.56, 0.56, 0.28],
            explodeOffset: [0.42, -0.32, 0.92],
            color: '#1e293b',
            metalness: 0.35,
            roughness: 0.68,
            actionBehavior: 'spinZ',
          },
          {
            id: 'car-tire-fr',
            name: 'Front-Right Alloy Tire',
            tamilName: 'முன் வலது டயர்',
            category: 'Wheel & Tire',
            description: '20-inch forged split-spoke wheel wrapped in performance radial tire.',
            tamilDescription: '20 இன்ச் அலாய் வீல் மற்றும் ரேடியல் டயர் (முன் வலது).',
            specs: '265/35 ZR20 · Forged Alloy',
            shape: 'wheel',
            position: [0.92, -0.22, -0.72],
            rotation: [0, 0, 0],
            scale: [0.56, 0.56, 0.28],
            explodeOffset: [0.42, -0.32, -0.92],
            color: '#1e293b',
            metalness: 0.35,
            roughness: 0.68,
            actionBehavior: 'spinZ',
          },
          {
            id: 'car-tire-rl',
            name: 'Rear-Left Alloy Tire',
            tamilName: 'பின் இடது டயர்',
            category: 'Wheel & Tire',
            description: '21-inch wide rear forged wheel with high-grip track tire.',
            tamilDescription: '21 இன்ச் பின்புற அலாய் வீல் மற்றும் டயர் (பின் இடது).',
            specs: '305/30 ZR21 · High-Grip Compound',
            shape: 'wheel',
            position: [-0.94, -0.22, 0.74],
            rotation: [0, 0, 0],
            scale: [0.58, 0.58, 0.3],
            explodeOffset: [-0.46, -0.32, 0.94],
            color: '#1e293b',
            metalness: 0.35,
            roughness: 0.68,
            actionBehavior: 'spinZ',
          },
          {
            id: 'car-tire-rr',
            name: 'Rear-Right Alloy Tire',
            tamilName: 'பின் வலது டயர்',
            category: 'Wheel & Tire',
            description: '21-inch wide rear forged wheel with high-grip track tire.',
            tamilDescription: '21 இன்ச் பின்புற அலாய் வீல் மற்றும் டயர் (பின் வலது).',
            specs: '305/30 ZR21 · High-Grip Compound',
            shape: 'wheel',
            position: [-0.94, -0.22, -0.74],
            rotation: [0, 0, 0],
            scale: [0.58, 0.58, 0.3],
            explodeOffset: [-0.46, -0.32, -0.94],
            color: '#1e293b',
            metalness: 0.35,
            roughness: 0.68,
            actionBehavior: 'spinZ',
          },
          {
            id: 'car-brake-front',
            name: 'Carbon-Ceramic Brake Rotor',
            tamilName: 'கார்பன் பிரேக் டிஸ்க்',
            category: 'Brakes',
            description: 'Cross-drilled ventilated front brake rotor with 6-piston caliper.',
            tamilDescription: 'வென்டிலேட்டட் கார்பன்-செராமிக் பிரேக் ரோட்டார்.',
            specs: '390mm Carbon-Ceramic · 6-Piston',
            shape: 'brakeDisc',
            position: [0.92, -0.22, 0.52],
            rotation: [0, 0, 0],
            scale: [0.38, 0.38, 0.14],
            explodeOffset: [0.42, -0.18, 0.56],
            color: '#cbd5e1',
            metalness: 0.9,
            roughness: 0.25,
            actionBehavior: 'spinZ',
          },
          {
            id: 'car-windshield',
            name: 'Front Windshield Window',
            tamilName: 'முன் விண்ட்ஷீல்ட் கண்ணாடி',
            category: 'Glass & Windows',
            description: 'Laminated acoustic safety windshield angled for low aerodynamic drag.',
            tamilDescription: 'லாமினேட்டட் முன் விண்ட்ஷீல்ட் விண்டோ கண்ணாடி.',
            specs: '5.2mm Laminated UV Acoustic Glass',
            shape: 'windowGlass',
            position: [0.48, 0.62, 0],
            rotation: [0, Math.PI / 2, -0.58],
            scale: [1.08, 0.54, 0.08],
            explodeOffset: [0.55, 0.95, 0],
            color: '#7dd3fc',
            metalness: 0.15,
            roughness: 0.06,
            opacity: 0.62,
            actionBehavior: 'none',
          },
          {
            id: 'car-window-rear',
            name: 'Rear Louvered Window',
            tamilName: 'பின்புற விண்டோ கண்ணாடி',
            category: 'Glass & Windows',
            description: 'Tempered tinted rear glass hatch over the engine bay.',
            tamilDescription: 'டெம்பர்டு டின்டட் பின்புற விண்டோ கண்ணாடி.',
            specs: 'Tempered Tinted Glass · Defrost Grid',
            shape: 'windowGlass',
            position: [-0.66, 0.61, 0],
            rotation: [0, Math.PI / 2, 0.52],
            scale: [1.02, 0.52, 0.08],
            explodeOffset: [-0.55, 0.92, 0],
            color: '#38bdf8',
            metalness: 0.16,
            roughness: 0.08,
            opacity: 0.6,
            actionBehavior: 'none',
          },
          {
            id: 'car-door-left',
            name: 'Left Gullwing Door Panel',
            tamilName: 'இடது கார் கதவு',
            category: 'Body & Doors',
            description: 'Sculpted left-side aluminum door panel with integrated side window line.',
            tamilDescription: 'இடது பக்க அலுமினியம் கார் கதவு.',
            specs: 'Stamped 6061 Aluminum · Side Impact Beam',
            shape: 'doorPanel',
            position: [-0.04, 0.28, 0.68],
            rotation: [0, 0, 0],
            scale: [0.92, 0.56, 0.1],
            explodeOffset: [0, 0.25, 0.95],
            color: '#b91c1c',
            metalness: 0.84,
            roughness: 0.22,
            actionBehavior: 'hingeOpen',
          },
          {
            id: 'car-door-right',
            name: 'Right Gullwing Door Panel',
            tamilName: 'வலது கார் கதவு',
            category: 'Body & Doors',
            description: 'Sculpted right-side aluminum door panel with flush aero handle.',
            tamilDescription: 'வலது பக்க அலுமினியம் கார் கதவு.',
            specs: 'Stamped 6061 Aluminum · Side Impact Beam',
            shape: 'doorPanel',
            position: [-0.04, 0.28, -0.68],
            rotation: [0, Math.PI, 0],
            scale: [0.92, 0.56, 0.1],
            explodeOffset: [0, 0.25, -0.95],
            color: '#b91c1c',
            metalness: 0.84,
            roughness: 0.22,
            actionBehavior: 'hingeOpen',
          },
          {
            id: 'car-window-left',
            name: 'Left Side Window Glass',
            tamilName: 'இடது பக்க விண்டோ',
            category: 'Glass & Windows',
            description: 'Frameless retractable tempered side window pane.',
            tamilDescription: 'இடது பக்க ஜன்னல் கண்ணாடி.',
            specs: '4.5mm Frameless Tempered Glass',
            shape: 'windowGlass',
            position: [-0.04, 0.58, 0.62],
            rotation: [0.16, 0, 0],
            scale: [0.84, 0.34, 0.06],
            explodeOffset: [0, 0.72, 0.85],
            color: '#bae6fd',
            metalness: 0.14,
            roughness: 0.06,
            opacity: 0.58,
            actionBehavior: 'none',
          },
          {
            id: 'car-headlight-left',
            name: 'Matrix LED Headlights',
            tamilName: 'மேட்ரிக்ஸ் LED ஹெட்லைட்',
            category: 'Lighting',
            description: 'Dual adaptive laser-matrix front headlamp pods.',
            tamilDescription: 'முன்புற அடாப்டிவ் லேசர்-LED ஹெட்லைட்கள்.',
            specs: '6000K Adaptive Laser Matrix LED',
            shape: 'headlight',
            position: [1.46, 0.18, 0],
            rotation: [0, 0, 0],
            scale: [0.24, 0.18, 1.05],
            explodeOffset: [0.95, 0.15, 0],
            color: '#e0f2fe',
            metalness: 0.25,
            roughness: 0.12,
            emissive: '#38bdf8',
            emissiveIntensity: 0.85,
            actionBehavior: 'pulseGlow',
          },
          {
            id: 'car-spoiler',
            name: 'Carbon Rear GT Wing',
            tamilName: 'கார்பன் ரியர் ஸ்பாய்லர்',
            category: 'Aerodynamics',
            description: 'Active carbon-fiber rear wing generating high-speed downforce.',
            tamilDescription: 'ஹை-ஸ்பீட் டவுன்ஃபோர்ஸ் தரும் கார்பன் ரியர் ஸ்பாய்லர்.',
            specs: 'Dry Carbon Fiber · +280 kgf Downforce',
            shape: 'spoiler',
            position: [-1.42, 0.56, 0],
            rotation: [0, 0, 0],
            scale: [0.36, 0.26, 1.24],
            explodeOffset: [-0.95, 0.68, 0],
            color: '#1e293b',
            metalness: 0.38,
            roughness: 0.42,
            textureType: 'carbon',
            actionBehavior: 'none',
          },
        ],
      };

    case 'fan':
      return {
        id: `blender-fan-${stamp}`,
        name: 'Modular BLDC Ceiling Fan Assembly',
        tamilName: 'மாடுலர் BLDC சீலிங் ஃபேன் அசெம்பிளி',
        category: 'Appliance · Blender Multi-Part',
        summary:
          'Part-by-part ceiling fan built with Blender tools: canopy mount, downrod shaft, BLDC stator motor, copper winding, 4 separate aerodynamic blades, nose hub, safety ring, and mounting bolts.',
        tamilSummary:
          'கனோபி, ராட், மோட்டார் ஹவுசிங், காப்பர் காயில் மற்றும் 4 தனித்தனி ஏரோடைனமிக் பிளேடுகளுடன் உருவாக்கப்பட்ட ஃபேன்.',
        wearAnchor: 'workbench',
        defaultScale: 1.0,
        isAiGenerated: true,
        parts: [
          {
            id: 'fan-canopy-mount',
            name: 'Ceiling Canopy Mount',
            tamilName: 'சீலிங் கனோபி மவுண்ட்',
            category: 'Mount',
            description: 'Powder-coated steel ceiling bell canopy housing wiring terminals.',
            tamilDescription: 'சீலிங்கில் பொருத்தும் ஸ்டீல் கனோபி மவுண்ட்.',
            specs: 'Cold-Rolled Steel · Anti-Vibration Gasket',
            shape: 'cone',
            position: [0, 1.28, 0],
            rotation: [0, 0, 0],
            scale: [0.46, 0.26, 0.46],
            explodeOffset: [0, 0.95, 0],
            color: '#cbd5e1',
            metalness: 0.85,
            roughness: 0.24,
            actionBehavior: 'none',
          },
          {
            id: 'fan-downrod',
            name: 'Steel Suspension Downrod',
            tamilName: 'சஸ்பென்ஷன் டவுன்ராட்',
            category: 'Structure',
            description: 'Tubular chrome-steel drop shaft with internal power conduit.',
            tamilDescription: 'உள்ளே வயர் செல்லும் ஸ்டீல் டவுன்ராட் தண்டு.',
            specs: '22mm Seamless Steel Tube · 300mm',
            shape: 'cylinder',
            position: [0, 0.72, 0],
            rotation: [0, 0, 0],
            scale: [0.14, 0.92, 0.14],
            explodeOffset: [0, 0.55, 0],
            color: '#94a3b8',
            metalness: 0.92,
            roughness: 0.18,
            actionBehavior: 'none',
          },
          {
            id: 'fan-copper-stator',
            name: 'BLDC Copper Stator Coil',
            tamilName: 'BLDC காப்பர் ஸ்டேட்டர் காயில்',
            category: 'Motor Core',
            description: 'High-efficiency brushless DC copper electromagnet winding.',
            tamilDescription: 'அதிக திறன் கொண்ட பிரஷ்லெஸ் காப்பர் மோட்டார் காயில்.',
            specs: '28W BLDC · 99.9% Pure Copper Winding',
            shape: 'copperCoil',
            position: [0, 0.18, 0],
            rotation: [0, 0, 0],
            scale: [0.56, 0.24, 0.56],
            explodeOffset: [0, 0.32, 0],
            color: '#d97706',
            metalness: 0.94,
            roughness: 0.2,
            actionBehavior: 'pulseGlow',
          },
          {
            id: 'fan-motor-housing',
            name: 'Die-Cast Motor Housing',
            tamilName: 'மோட்டார் ஹவுசிங்',
            category: 'Housing',
            description: 'Precision ventilated aluminum motor casing with brushed chamfer rim.',
            tamilDescription: 'வென்டிலேஷன் கொண்ட அலுமினியம் மோட்டார் ஹவுசிங்.',
            specs: 'ADC12 Die-Cast Aluminum · 360° Vents',
            shape: 'cylinder',
            position: [0, 0.12, 0],
            rotation: [0, 0, 0],
            scale: [0.76, 0.3, 0.76],
            explodeOffset: [0, 0.08, 0],
            color: '#1e293b',
            metalness: 0.78,
            roughness: 0.28,
            textureType: 'brushedMetal',
            actionBehavior: 'spinY',
          },
          {
            id: 'fan-blade-1',
            name: 'Aerodynamic Fan Blade 1 (0°)',
            tamilName: 'ஃபேன் பிளேடு 1 (0°)',
            category: 'Blades',
            description: 'Swept-pitch airfoil aluminum blade balanced for silent high CMM airflow.',
            tamilDescription: 'காற்றை வேகமாக தள்ளும் ஏரோடைனமிக் பிளேடு 1.',
            specs: '12° Airfoil Pitch · 520mm Span',
            shape: 'fanBlade',
            position: [0.98, 0.12, 0],
            rotation: [0, 0, 0],
            scale: [1.18, 0.08, 0.34],
            explodeOffset: [1.1, 0, 0],
            color: '#e2e8f0',
            metalness: 0.82,
            roughness: 0.22,
            actionBehavior: 'spinY',
          },
          {
            id: 'fan-blade-2',
            name: 'Aerodynamic Fan Blade 2 (90°)',
            tamilName: 'ஃபேன் பிளேடு 2 (90°)',
            category: 'Blades',
            description: 'Swept-pitch airfoil aluminum blade dynamically paired opposite Blade 4.',
            tamilDescription: 'ஏரோடைனமிக் ஃபேன் பிளேடு 2.',
            specs: '12° Airfoil Pitch · 520mm Span',
            shape: 'fanBlade',
            position: [0, 0.12, 0.98],
            rotation: [0, -Math.PI / 2, 0],
            scale: [1.18, 0.08, 0.34],
            explodeOffset: [0, 0, 1.1],
            color: '#e2e8f0',
            metalness: 0.82,
            roughness: 0.22,
            actionBehavior: 'spinY',
          },
          {
            id: 'fan-blade-3',
            name: 'Aerodynamic Fan Blade 3 (180°)',
            tamilName: 'ஃபேன் பிளேடு 3 (180°)',
            category: 'Blades',
            description: 'Swept-pitch airfoil aluminum blade dynamically paired opposite Blade 1.',
            tamilDescription: 'ஏரோடைனமிக் ஃபேன் பிளேடு 3.',
            specs: '12° Airfoil Pitch · 520mm Span',
            shape: 'fanBlade',
            position: [-0.98, 0.12, 0],
            rotation: [0, Math.PI, 0],
            scale: [1.18, 0.08, 0.34],
            explodeOffset: [-1.1, 0, 0],
            color: '#e2e8f0',
            metalness: 0.82,
            roughness: 0.22,
            actionBehavior: 'spinY',
          },
          {
            id: 'fan-blade-4',
            name: 'Aerodynamic Fan Blade 4 (270°)',
            tamilName: 'ஃபேன் பிளேடு 4 (270°)',
            category: 'Blades',
            description: 'Swept-pitch airfoil aluminum blade dynamically paired opposite Blade 2.',
            tamilDescription: 'ஏரோடைனமிக் ஃபேன் பிளேடு 4.',
            specs: '12° Airfoil Pitch · 520mm Span',
            shape: 'fanBlade',
            position: [0, 0.12, -0.98],
            rotation: [0, Math.PI / 2, 0],
            scale: [1.18, 0.08, 0.34],
            explodeOffset: [0, 0, -1.1],
            color: '#e2e8f0',
            metalness: 0.82,
            roughness: 0.22,
            actionBehavior: 'spinY',
          },
          {
            id: 'fan-led-hub',
            name: 'LED Under-Hub Diffuser Cap',
            tamilName: 'LED ஹப் கேப்',
            category: 'Lighting',
            description: 'Flush ambient ring-LED diffuser cap with remote IR sensor.',
            tamilDescription: 'ரிமோட் சென்சார் மற்றும் LED லைட் கொண்ட கீழ் ஹப் கேப்.',
            specs: '12W Warm/Cool Dimmable LED Ring',
            shape: 'ring',
            position: [0, -0.08, 0],
            rotation: [Math.PI / 2, 0, 0],
            scale: [0.54, 0.54, 0.16],
            explodeOffset: [0, -0.68, 0],
            color: '#38bdf8',
            metalness: 0.25,
            roughness: 0.12,
            emissive: '#38bdf8',
            emissiveIntensity: 0.72,
            actionBehavior: 'pulseGlow',
          },
          {
            id: 'fan-trim-ring',
            name: 'Gold Decorative Motor Trim Ring',
            tamilName: 'கோல்டு மோட்டார் டிரிம் ரிங்',
            category: 'Trim',
            description: 'Anodized brushed gold accent ring circling the BLDC rotor casing.',
            tamilDescription: 'அனோடைஸ்டு கோல்டு டிரிம் வளையம்.',
            specs: 'CNC Anodized Gold Trim',
            shape: 'torus',
            position: [0, 0.12, 0],
            rotation: [Math.PI / 2, 0, 0],
            scale: [0.8, 0.8, 0.22],
            explodeOffset: [0, -0.32, 0],
            color: '#eab308',
            metalness: 0.94,
            roughness: 0.18,
            actionBehavior: 'spinY',
          },
          {
            id: 'fan-mount-bolts',
            name: 'M6 Blade Locking Bolts',
            tamilName: 'M6 பிளேடு லாக்கிங் போல்டுகள்',
            category: 'Fasteners',
            description: 'High-tensile stainless hex bolts anchoring blades to rotor hub.',
            tamilDescription: 'பிளேடுகளை மோட்டாருடன் இணைக்கும் ஸ்டெயின்லெஸ் போல்டுகள்.',
            specs: 'M6 × 14mm Grade 304 Stainless',
            shape: 'bolt',
            position: [0.38, 0.24, 0],
            rotation: [0, 0, 0],
            scale: [0.14, 0.16, 0.14],
            explodeOffset: [0.65, 0.52, 0.35],
            color: '#cbd5e1',
            metalness: 0.94,
            roughness: 0.18,
            actionBehavior: 'none',
          },
        ],
      };

    case 'door':
      return {
        id: `blender-door-${stamp}`,
        name: 'Architectural Smart Door Assembly',
        tamilName: 'ஆர்கிடெக்சரல் ஸ்மார்ட் கதவு அசெம்பிளி',
        category: 'Architecture · Blender Multi-Part',
        summary:
          'Full modular door assembly crafted part-by-part: perimeter jamb frame, sculpted recessed door leaf, laminated glass vision insert, 3 steel barrel hinges, ergonomic lever handle, smart lockplate, and sill.',
        tamilSummary:
          'ஃபிரேம், கதவு பேனல், கண்ணாடி ஜன்னல், 3 ஹிஞ்ச் கீல்கள், ஹேண்டில் மற்றும் லாக் செட் தனித்தனியாக உருவாக்கப்பட்ட கதவு.',
        wearAnchor: 'workbench',
        defaultScale: 0.92,
        isAiGenerated: true,
        parts: [
          {
            id: 'door-outer-frame',
            name: 'Perimeter Door Frame Jamb',
            tamilName: 'கதவு நிலை ஃபிரேம்',
            category: 'Frame',
            description: 'Solid seasoned teakwood & steel-reinforced perimeter jamb and header frame.',
            tamilDescription: 'வலுவான தேக்கு மர கதவு நிலை ஃபிரேம்.',
            specs: '120mm Solid Jamb · Weatherstripped',
            shape: 'doorFrame',
            position: [0, 0.08, 0],
            rotation: [0, 0, 0],
            scale: [1.56, 2.38, 0.26],
            explodeOffset: [0, 0.12, -0.85],
            color: '#5c3a21',
            metalness: 0.12,
            roughness: 0.62,
            actionBehavior: 'none',
          },
          {
            id: 'door-threshold-sill',
            name: 'Aluminum Threshold Sill Plate',
            tamilName: 'அலுமினியம் வாசல் பிளேட்',
            category: 'Frame',
            description: 'Anti-slip brushed aluminum bottom threshold sill with acoustic seal.',
            tamilDescription: 'கீழ் வாசல் அலுமினியம் சில் பிளேட்.',
            specs: 'Extruded 6063 Aluminum · EPDM Seal',
            shape: 'roundedPlate',
            position: [0, -1.08, 0],
            rotation: [0, 0, 0],
            scale: [1.62, 0.09, 0.3],
            explodeOffset: [0, -0.75, 0],
            color: '#94a3b8',
            metalness: 0.88,
            roughness: 0.26,
            actionBehavior: 'none',
          },
          {
            id: 'door-main-leaf',
            name: 'Sculpted Teak Door Panel',
            tamilName: 'முதன்மை கதவு பேனல்',
            category: 'Door Leaf',
            description: 'Solid-core architectural door leaf with chamfered recessed molding panels.',
            tamilDescription: 'அழகிய செதுக்கப்பட்ட முதன்மை கதவு பேனல்.',
            specs: '45mm Solid Core · Acoustic 38 dB',
            shape: 'doorPanel',
            position: [0, 0.04, 0.02],
            rotation: [0, 0, 0],
            scale: [1.32, 2.16, 0.12],
            explodeOffset: [0, 0, 0.82],
            color: '#92400e',
            metalness: 0.16,
            roughness: 0.54,
            actionBehavior: 'hingeOpen',
          },
          {
            id: 'door-vision-glass',
            name: 'Frosted Vision Glass Insert',
            tamilName: 'கண்ணாடி ஜன்னல் இன்செர்ட்',
            category: 'Glass & Windows',
            description: 'Double-glazed tempered privacy glass window embedded in upper door leaf.',
            tamilDescription: 'கதவின் மேல் பகுதியில் உள்ள டெம்பர்டு கண்ணாடி.',
            specs: '8mm Tempered Frosted Glazing',
            shape: 'windowGlass',
            position: [0, 0.56, 0.04],
            rotation: [0, 0, 0],
            scale: [0.76, 0.62, 0.08],
            explodeOffset: [0, 0.22, 1.28],
            color: '#bae6fd',
            metalness: 0.14,
            roughness: 0.08,
            opacity: 0.62,
            actionBehavior: 'hingeOpen',
          },
          {
            id: 'door-hinge-top',
            name: 'Top Steel Barrel Hinge',
            tamilName: 'மேல் ஸ்டீல் கீல் (Hinge)',
            category: 'Hardware',
            description: 'Heavy-duty ball-bearing stainless barrel hinge supporting upper door load.',
            tamilDescription: 'கதவின் மேல் பகுதி ஸ்டெயின்லெஸ் பால்-பியரிங் கீல்.',
            specs: 'SS304 Ball-Bearing · 120kg Rated',
            shape: 'doorHinge',
            position: [-0.67, 0.78, 0.05],
            rotation: [0, 0, 0],
            scale: [0.16, 0.24, 0.12],
            explodeOffset: [-0.95, 0.35, 0.25],
            color: '#cbd5e1',
            metalness: 0.94,
            roughness: 0.18,
            actionBehavior: 'none',
          },
          {
            id: 'door-hinge-mid',
            name: 'Center Steel Barrel Hinge',
            tamilName: 'நடு ஸ்டீல் கீல் (Hinge)',
            category: 'Hardware',
            description: 'Central anti-sag ball-bearing barrel hinge keeping vertical alignment.',
            tamilDescription: 'நடுப்பகுதி ஸ்டெயின்லெஸ் கீல்.',
            specs: 'SS304 Ball-Bearing · Precision Pin',
            shape: 'doorHinge',
            position: [-0.67, 0.04, 0.05],
            rotation: [0, 0, 0],
            scale: [0.16, 0.24, 0.12],
            explodeOffset: [-0.95, 0, 0.25],
            color: '#cbd5e1',
            metalness: 0.94,
            roughness: 0.18,
            actionBehavior: 'none',
          },
          {
            id: 'door-hinge-bottom',
            name: 'Bottom Steel Barrel Hinge',
            tamilName: 'கீழ் ஸ்டீல் கீல் (Hinge)',
            category: 'Hardware',
            description: 'Lower steel barrel hinge anchoring base pivot torque.',
            tamilDescription: 'கீழ்ப்பகுதி ஸ்டெயின்லெஸ் கீல்.',
            specs: 'SS304 Ball-Bearing · 120kg Rated',
            shape: 'doorHinge',
            position: [-0.67, -0.72, 0.05],
            rotation: [0, 0, 0],
            scale: [0.16, 0.24, 0.12],
            explodeOffset: [-0.95, -0.35, 0.25],
            color: '#cbd5e1',
            metalness: 0.94,
            roughness: 0.18,
            actionBehavior: 'none',
          },
          {
            id: 'door-lever-handle',
            name: 'Brushed Brass Lever Handle & Lock',
            tamilName: 'பித்தளை ஹேண்டில் & லாக்',
            category: 'Hardware',
            description: 'Ergonomic forged brass lever handle with biometric mortise escutcheon.',
            tamilDescription: 'ஸ்மார்ட் லாக் மற்றும் பிரஷ்டு பித்தளை கைப்பிடி.',
            specs: 'PVD Satin Brass · Mortise Smart Lock',
            shape: 'doorHandle',
            position: [0.46, -0.02, 0.1],
            rotation: [0, 0, 0],
            scale: [0.34, 0.42, 0.24],
            explodeOffset: [0.85, 0, 1.1],
            color: '#eab308',
            metalness: 0.94,
            roughness: 0.18,
            actionBehavior: 'hingeOpen',
          },
          {
            id: 'door-smart-keypad',
            name: 'Biometric Smart Keypad Module',
            tamilName: 'பயோமெட்ரிக் ஸ்மார்ட் கீபேட்',
            category: 'Electronics',
            description: 'Capacitive touch keypad with glowing cyan NFC/fingerprint unlock ring.',
            tamilDescription: 'கைரேகை மற்றும் NFC ஸ்மார்ட் லாக் கீபேட்.',
            specs: 'NFC + Fingerprint · IP65 Weatherproof',
            shape: 'tactileButton',
            position: [0.46, 0.24, 0.1],
            rotation: [0, 0, 0],
            scale: [0.16, 0.2, 0.09],
            explodeOffset: [0.85, 0.35, 1.2],
            color: '#1e293b',
            metalness: 0.45,
            roughness: 0.24,
            emissive: '#38bdf8',
            emissiveIntensity: 0.72,
            actionBehavior: 'pulseGlow',
          },
        ],
      };

    case 'house':
    default:
      return {
        id: `blender-house-${stamp}`,
        name: 'Modular Modern House Assembly',
        tamilName: 'மாடுலர் மாடர்ன் ஹவுஸ் அசெம்பிளி',
        category: 'Architecture · Blender Multi-Part',
        summary:
          'Complete architectural house built piece-by-piece: concrete foundation, 4 independent walls, dual pitched roof slopes, ridge beam, front door & frame, 3 framed windows, porch deck, and chimney.',
        tamilSummary:
          'அடித்தளம், 4 தனித்தனி சுவர்கள், கூரை, முன்புற கதவு, 3 ஜன்னல்கள் மற்றும் சிம்னியுடன் பார்ட் பார்ட்டாக உருவாக்கப்பட்ட வீடு.',
        wearAnchor: 'workbench',
        defaultScale: 0.85,
        isAiGenerated: true,
        parts: [
          {
            id: 'house-foundation',
            name: 'Reinforced Concrete Foundation',
            tamilName: 'கான்கிரீட் அடித்தளம்',
            category: 'Foundation',
            description: 'Steel-reinforced concrete plinth slab and perimeter footing pad.',
            tamilDescription: 'வலுவான கான்கிரீட் வீட்டு அடித்தளம்.',
            specs: 'M30 RCC Slab · 220mm Depth',
            shape: 'roundedPlate',
            position: [0, -0.82, 0],
            rotation: [0, 0, 0],
            scale: [2.75, 0.22, 2.25],
            explodeOffset: [0, -0.85, 0],
            color: '#64748b',
            metalness: 0.14,
            roughness: 0.78,
            actionBehavior: 'none',
          },
          {
            id: 'house-wall-front',
            name: 'Front Facade Wall Panel',
            tamilName: 'முன்புற சுவர் பேனல்',
            category: 'Walls',
            description: 'Insulated stucco front facade wall panel with architectural trim.',
            tamilDescription: 'வீட்டின் முன்புற வெளிப்புற சுவர்.',
            specs: '200mm AAC Thermal Block Wall',
            shape: 'wallPanel',
            position: [0, -0.02, 0.92],
            rotation: [0, 0, 0],
            scale: [2.36, 1.38, 0.14],
            explodeOffset: [0, 0, 1.05],
            color: '#e2e8f0',
            metalness: 0.08,
            roughness: 0.72,
            actionBehavior: 'none',
          },
          {
            id: 'house-wall-back',
            name: 'Rear Structural Wall Panel',
            tamilName: 'பின்புற சுவர் பேனல்',
            category: 'Walls',
            description: 'Load-bearing rear wall panel with baseboard and cornice molding.',
            tamilDescription: 'வீட்டின் பின்புற சுவர்.',
            specs: '200mm Load-Bearing Wall',
            shape: 'wallPanel',
            position: [0, -0.02, -0.92],
            rotation: [0, Math.PI, 0],
            scale: [2.36, 1.38, 0.14],
            explodeOffset: [0, 0, -1.05],
            color: '#cbd5e1',
            metalness: 0.08,
            roughness: 0.72,
            actionBehavior: 'none',
          },
          {
            id: 'house-wall-left',
            name: 'Left Side Wall Panel',
            tamilName: 'இடது பக்க சுவர்',
            category: 'Walls',
            description: 'Left-wing structural wall supporting roof rafters and side glazing.',
            tamilDescription: 'வீட்டின் இடது பக்க சுவர்.',
            specs: '200mm Insulated Side Wall',
            shape: 'wallPanel',
            position: [-1.14, -0.02, 0],
            rotation: [0, -Math.PI / 2, 0],
            scale: [1.84, 1.38, 0.14],
            explodeOffset: [-1.05, 0, 0],
            color: '#dbeafe',
            metalness: 0.08,
            roughness: 0.72,
            actionBehavior: 'none',
          },
          {
            id: 'house-wall-right',
            name: 'Right Side Wall Panel',
            tamilName: 'வலது பக்க சுவர்',
            category: 'Walls',
            description: 'Right-wing structural wall with thermal exterior cladding.',
            tamilDescription: 'வீட்டின் வலது பக்க சுவர்.',
            specs: '200mm Insulated Side Wall',
            shape: 'wallPanel',
            position: [1.14, -0.02, 0],
            rotation: [0, Math.PI / 2, 0],
            scale: [1.84, 1.38, 0.14],
            explodeOffset: [1.05, 0, 0],
            color: '#dbeafe',
            metalness: 0.08,
            roughness: 0.72,
            actionBehavior: 'none',
          },
          {
            id: 'house-front-door-frame',
            name: 'Entrance Door Frame',
            tamilName: 'நுழைவு கதவு நிலை',
            category: 'Door & Entry',
            description: 'Weather-sealed hardwood entrance frame mounted into the front facade.',
            tamilDescription: 'முன்புற நுழைவு கதவு ஃபிரேம்.',
            specs: 'Teakwood Entry Jamb',
            shape: 'doorFrame',
            position: [0, -0.22, 1.01],
            rotation: [0, 0, 0],
            scale: [0.56, 0.96, 0.12],
            explodeOffset: [0, -0.1, 1.35],
            color: '#5c3a21',
            metalness: 0.14,
            roughness: 0.6,
            actionBehavior: 'none',
          },
          {
            id: 'house-front-door',
            name: 'Front Entrance Door Leaf',
            tamilName: 'முன்புற நுழைவு கதவு',
            category: 'Door & Entry',
            description: 'Hinged mahogany front entrance door that swings open and closed.',
            tamilDescription: 'திறந்து மூடும் முன்புற நுழைவு கதவு.',
            specs: 'Solid Mahogany Leaf · Brass Hardware',
            shape: 'doorPanel',
            position: [0, -0.24, 1.03],
            rotation: [0, 0, 0],
            scale: [0.46, 0.88, 0.07],
            explodeOffset: [0, -0.05, 1.65],
            color: '#b45309',
            metalness: 0.18,
            roughness: 0.5,
            actionBehavior: 'hingeOpen',
          },
          {
            id: 'house-window-front-left',
            name: 'Front-Left Living Window',
            tamilName: 'முன்புற இடது ஜன்னல்',
            category: 'Glass & Windows',
            description: 'Double-pane aluminum casement window overlooking the front lawn.',
            tamilDescription: 'முன்புற இடது பக்க ஜன்னல் கண்ணாடி.',
            specs: 'Low-E Double Glazed Casement',
            shape: 'windowGlass',
            position: [-0.68, 0.08, 1.02],
            rotation: [0, 0, 0],
            scale: [0.56, 0.52, 0.08],
            explodeOffset: [-0.45, 0.15, 1.48],
            color: '#7dd3fc',
            metalness: 0.18,
            roughness: 0.08,
            opacity: 0.65,
            actionBehavior: 'none',
          },
          {
            id: 'house-window-front-right',
            name: 'Front-Right Living Window',
            tamilName: 'முன்புற வலது ஜன்னல்',
            category: 'Glass & Windows',
            description: 'Double-pane aluminum casement window balancing the front elevation.',
            tamilDescription: 'முன்புற வலது பக்க ஜன்னல் கண்ணாடி.',
            specs: 'Low-E Double Glazed Casement',
            shape: 'windowGlass',
            position: [0.68, 0.08, 1.02],
            rotation: [0, 0, 0],
            scale: [0.56, 0.52, 0.08],
            explodeOffset: [0.45, 0.15, 1.48],
            color: '#7dd3fc',
            metalness: 0.18,
            roughness: 0.08,
            opacity: 0.65,
            actionBehavior: 'none',
          },
          {
            id: 'house-window-side',
            name: 'Side Panoramic Window',
            tamilName: 'பக்கவாட்டு பெரிய ஜன்னல்',
            category: 'Glass & Windows',
            description: 'Wide panoramic architectural window panel on the right wall.',
            tamilDescription: 'வலது சுவரில் உள்ள அகலமான ஜன்னல்.',
            specs: 'Tempered Thermal Glazing',
            shape: 'windowGlass',
            position: [1.22, 0.08, 0],
            rotation: [0, Math.PI / 2, 0],
            scale: [0.92, 0.52, 0.08],
            explodeOffset: [1.55, 0.15, 0],
            color: '#38bdf8',
            metalness: 0.18,
            roughness: 0.08,
            opacity: 0.65,
            actionBehavior: 'none',
          },
          {
            id: 'house-roof-front',
            name: 'Front Pitched Roof Slope',
            tamilName: 'முன்புற சாய்வு கூரை',
            category: 'Roof',
            description: 'Standing-seam terracotta-slate pitched roof panel with overhang eaves.',
            tamilDescription: 'முன்புற சாய்வு கூரை பேனல்.',
            specs: 'Standing-Seam Slate · 32° Pitch',
            shape: 'roofSlope',
            position: [0, 1.04, 0.62],
            rotation: [0.56, 0, 0],
            scale: [2.72, 0.14, 1.48],
            explodeOffset: [0, 1.05, 0.65],
            color: '#991b1b',
            metalness: 0.34,
            roughness: 0.48,
            actionBehavior: 'none',
          },
          {
            id: 'house-roof-back',
            name: 'Rear Pitched Roof Slope',
            tamilName: 'பின்புற சாய்வு கூரை',
            category: 'Roof',
            description: 'Matching rear standing-seam pitched roof panel meeting the center ridge.',
            tamilDescription: 'பின்புற சாய்வு கூரை பேனல்.',
            specs: 'Standing-Seam Slate · 32° Pitch',
            shape: 'roofSlope',
            position: [0, 1.04, -0.62],
            rotation: [-0.56, 0, 0],
            scale: [2.72, 0.14, 1.48],
            explodeOffset: [0, 1.05, -0.65],
            color: '#7f1d1d',
            metalness: 0.34,
            roughness: 0.48,
            actionBehavior: 'none',
          },
          {
            id: 'house-chimney',
            name: 'Brick & Steel Exhaust Chimney',
            tamilName: 'கூரை சிம்னி புகைபோக்கி',
            category: 'Roof',
            description: 'Insulated architectural flue stack with rain cap rising through rear roof.',
            tamilDescription: 'கூரையில் பொருத்தப்பட்ட சிம்னி.',
            specs: 'Refractory Brick + Steel Rain Cap',
            shape: 'box',
            position: [0.76, 1.38, -0.44],
            rotation: [0, 0, 0],
            scale: [0.3, 0.68, 0.3],
            explodeOffset: [0.55, 1.45, -0.45],
            color: '#7c2d12',
            metalness: 0.2,
            roughness: 0.72,
            actionBehavior: 'none',
          },
        ],
      };
  }
}

export interface PartAssemblyPose {
  visible: boolean;
  stage: 'pending' | 'creating' | 'snapping' | 'assembled';
  buildProgress: number; // 0..1 pop-in scale progress during creation
  snapProgress: number; // 0..1 flight from exploded staging to assembled position
  highlightGlow: number; // 0..1 cyan Blender tool build flash
  activeTool: BlenderToolId;
}

const BUILD_SEQUENCE_TOOLS: readonly BlenderToolId[] = [
  'extrude',
  'bevel',
  'subdivide',
  'mirror',
  'array',
  'shade_smooth',
];

/**
 * Pure deterministic choreography evaluator for part-by-part creation & snap-assembly.
 * Phase 1 ('creating'): parts spawn sequentially one by one in staged outer positions
 * with Blender tool operations (Extrude -> Bevel -> Subdivide -> Array -> Smooth).
 * Phase 2 ('assembling'): once all parts are created, each part smoothly glides inward
 * and snaps cleanly into its assembled position.
 */
export function computePartAssemblyPose(
  partIndex: number,
  totalParts: number,
  elapsedSec: number,
  options?: { revealStepSec?: number; snapDurationSec?: number }
): PartAssemblyPose {
  const safeTotal = Math.max(1, totalParts);
  const revealStepSec = options?.revealStepSec ?? 0.22;
  const snapDurationSec = options?.snapDurationSec ?? 0.72;
  const createTotalSec = safeTotal * revealStepSec + 0.22;

  const partSpawnStart = partIndex * revealStepSec;
  const activeTool = BUILD_SEQUENCE_TOOLS[partIndex % BUILD_SEQUENCE_TOOLS.length];

  if (elapsedSec < partSpawnStart) {
    return {
      visible: false,
      stage: 'pending',
      buildProgress: 0,
      snapProgress: 0,
      highlightGlow: 0,
      activeTool,
    };
  }

  const localCreateT = clamp((elapsedSec - partSpawnStart) / Math.max(0.12, revealStepSec * 1.15), 0, 1);
  // Smooth ease-out back-pop
  const buildProgress = 1 - Math.pow(1 - localCreateT, 3);

  if (elapsedSec < createTotalSec) {
    const highlightGlow = Math.sin(localCreateT * Math.PI);
    return {
      visible: true,
      stage: 'creating',
      buildProgress,
      snapProgress: 0,
      highlightGlow,
      activeTool,
    };
  }

  // Phase 2: Staggered snap-together inward assembly
  const snapStagger = (partIndex / safeTotal) * 0.35;
  const localSnapT = clamp(
    (elapsedSec - createTotalSec - snapStagger) / snapDurationSec,
    0,
    1
  );
  // Smooth cubic ease-in-out
  const snapProgress =
    localSnapT < 0.5
      ? 4 * localSnapT * localSnapT * localSnapT
      : 1 - Math.pow(-2 * localSnapT + 2, 3) / 2;

  const isDone = localSnapT >= 1;
  return {
    visible: true,
    stage: isDone ? 'assembled' : 'snapping',
    buildProgress: 1,
    snapProgress,
    highlightGlow: isDone ? 0 : Math.sin(localSnapT * Math.PI) * 0.65,
    activeTool: isDone ? 'select' : 'join_snap',
  };
}

export function computeOverallAssemblyStatus(
  parts: readonly BlueprintPart[],
  elapsedSec: number,
  options?: { revealStepSec?: number; snapDurationSec?: number }
): AssemblyBuildStatus {
  const totalCount = parts.length;
  if (totalCount === 0) return { ...INITIAL_ASSEMBLY_BUILD_STATUS };

  const revealStepSec = options?.revealStepSec ?? 0.22;
  const snapDurationSec = options?.snapDurationSec ?? 0.72;
  const createTotalSec = totalCount * revealStepSec + 0.22;
  const totalDurationSec = createTotalSec + snapDurationSec + 0.4;

  let createdCount = 0;
  let currentIndex = 0;
  for (let i = 0; i < totalCount; i++) {
    const pose = computePartAssemblyPose(i, totalCount, elapsedSec, options);
    if (pose.visible) {
      createdCount += 1;
      currentIndex = i;
    }
  }

  if (elapsedSec >= totalDurationSec) {
    return {
      active: false,
      phase: 'complete',
      createdCount: totalCount,
      totalCount,
      currentPartName: parts[totalCount - 1]?.name ?? '',
      activeTool: 'select',
      progress: 1,
    };
  }

  const inAssemblyPhase = elapsedSec >= createTotalSec;
  const currentPart = parts[Math.min(currentIndex, totalCount - 1)];
  const activeTool: BlenderToolId = inAssemblyPhase
    ? 'join_snap'
    : BUILD_SEQUENCE_TOOLS[currentIndex % BUILD_SEQUENCE_TOOLS.length];

  return {
    active: true,
    phase: inAssemblyPhase ? 'assembling' : 'creating',
    createdCount,
    totalCount,
    currentPartName: currentPart?.name ?? '',
    activeTool,
    progress: clamp(elapsedSec / totalDurationSec, 0, 0.99),
  };
}

export interface BlenderToolExecutionResult {
  tool: BlenderToolId;
  nextModel: BlueprintModel;
  nextOverrides: Record<string, PartOverride>;
  nextSelectedIds: string[];
  explodeLevelPatch?: number;
  rigSkeletonPatch?: boolean;
  triggerAssemblyReplay?: boolean;
  triggerAutoAnimate?: boolean;
  summary: string;
}

export function normalizeBlenderToolId(raw?: unknown): BlenderToolId {
  if (typeof raw !== 'string') return 'extrude';
  const q = raw.trim().toLowerCase().replace(/[\s-]+/g, '_');
  const map: Record<string, BlenderToolId> = {
    select: 'select',
    move: 'move',
    grab: 'move',
    translate: 'move',
    rotate: 'rotate',
    spin: 'rotate',
    scale: 'scale',
    resize: 'scale',
    extrude: 'extrude',
    bevel: 'bevel',
    chamfer: 'bevel',
    subdivide: 'subdivide',
    subsurf: 'subdivide',
    smooth: 'shade_smooth',
    shade_smooth: 'shade_smooth',
    mirror: 'mirror',
    symmetrize: 'mirror',
    array: 'array',
    duplicate_array: 'array',
    join: 'join_snap',
    join_snap: 'join_snap',
    assemble: 'join_snap',
    snap: 'join_snap',
    separate: 'separate',
    explode: 'separate',
    split: 'separate',
    wireframe: 'wireframe',
    wire: 'wireframe',
    armature: 'armature',
    rig: 'armature',
    skeleton: 'armature',
    animate: 'animate',
    animation: 'animate',
  };
  return map[q] ?? 'extrude';
}

/**
 * Pure Blender Tool execution engine operating on model parts & overrides.
 * Supports Extrude, Bevel, Subdivide, Array (linear/radial), Mirror, Scale, Rotate,
 * Move, Wireframe, Shade Smooth, Separate, Join/Snap, Armature, and Auto-Animate.
 */
export function applyBlenderToolToModel(params: {
  tool: BlenderToolId;
  model: BlueprintModel;
  overrides: Record<string, PartOverride>;
  targetPartIds: string[];
  amount?: number;
  arrayCount?: number;
}): BlenderToolExecutionResult {
  const { tool, model, overrides, amount = 1, arrayCount = 3 } = params;
  const validTargets =
    params.targetPartIds.length > 0
      ? model.parts.filter((p) => params.targetPartIds.includes(p.id))
      : model.parts.slice(0, 1);

  const nextOverrides: Record<string, PartOverride> = { ...overrides };
  let nextParts = [...model.parts];
  let nextSelectedIds = validTargets.map((p) => p.id);

  switch (tool) {
    case 'extrude': {
      for (const part of validTargets) {
        const cur = nextOverrides[part.id] ?? {};
        const prevScale: Vec3Tuple = cur.scaleMultiplier ?? [1, 1, 1];
        const factor = clamp(1.22 * amount, 1.08, 1.55);
        nextOverrides[part.id] = {
          ...cur,
          scaleMultiplier: [
            Number(clamp(prevScale[0], 0.4, 2.6).toFixed(3)),
            Number(clamp(prevScale[1] * factor, 0.4, 2.6).toFixed(3)),
            Number(clamp(prevScale[2] * 1.06, 0.4, 2.6).toFixed(3)),
          ],
        };
      }
      return {
        tool,
        nextModel: model,
        nextOverrides,
        nextSelectedIds,
        summary: `Blender Extrude (E) applied to ${validTargets.length} part(s).`,
      };
    }

    case 'bevel': {
      for (const part of validTargets) {
        const cur = nextOverrides[part.id] ?? {};
        const nextBevel = clamp((cur.bevelAmount ?? 0) + 0.35 * amount, 0.2, 1);
        nextOverrides[part.id] = {
          ...cur,
          bevelAmount: Number(nextBevel.toFixed(2)),
          roughness: Number(clamp((cur.roughness ?? part.roughness) * 0.82, 0.08, 0.9).toFixed(2)),
          metalness: Number(clamp((cur.metalness ?? part.metalness) + 0.08, 0.1, 0.98).toFixed(2)),
        };
      }
      return {
        tool,
        nextModel: model,
        nextOverrides,
        nextSelectedIds,
        summary: `Blender Bevel (Ctrl+B) chamfered edges on ${validTargets.length} part(s).`,
      };
    }

    case 'subdivide': {
      for (const part of validTargets) {
        const cur = nextOverrides[part.id] ?? {};
        const nextLevel = Math.min(3, (cur.subdivideLevel ?? 0) + 1);
        nextOverrides[part.id] = {
          ...cur,
          subdivideLevel: nextLevel,
          roughness: Number(clamp((cur.roughness ?? part.roughness) * 0.85, 0.06, 0.9).toFixed(2)),
        };
      }
      return {
        tool,
        nextModel: model,
        nextOverrides,
        nextSelectedIds,
        summary: `Blender Subdivide (Ctrl+2) smoothed mesh density on ${validTargets.length} part(s).`,
      };
    }

    case 'wireframe': {
      const anyWire = validTargets.some((p) => nextOverrides[p.id]?.wireframe);
      const nextWire = !anyWire;
      for (const part of validTargets) {
        const cur = nextOverrides[part.id] ?? {};
        nextOverrides[part.id] = {
          ...cur,
          wireframe: nextWire,
        };
      }
      return {
        tool,
        nextModel: model,
        nextOverrides,
        nextSelectedIds,
        summary: `Blender Wireframe Shading ${nextWire ? 'ON' : 'OFF'} for ${validTargets.length} part(s).`,
      };
    }

    case 'shade_smooth': {
      for (const part of validTargets) {
        const cur = nextOverrides[part.id] ?? {};
        nextOverrides[part.id] = {
          ...cur,
          subdivideLevel: Math.max(2, cur.subdivideLevel ?? 0),
          wireframe: false,
          roughness: Number(clamp((cur.roughness ?? part.roughness) * 0.72, 0.08, 0.5).toFixed(2)),
        };
      }
      return {
        tool,
        nextModel: model,
        nextOverrides,
        nextSelectedIds,
        summary: `Blender Shade Smooth polished ${validTargets.length} part(s).`,
      };
    }

    case 'scale': {
      for (const part of validTargets) {
        const cur = nextOverrides[part.id] ?? {};
        const prev = cur.scaleMultiplier ?? [1, 1, 1];
        const mult = clamp(1.15 * amount, 0.65, 1.45);
        nextOverrides[part.id] = {
          ...cur,
          scaleMultiplier: [
            Number(clamp(prev[0] * mult, 0.4, 2.4).toFixed(3)),
            Number(clamp(prev[1] * mult, 0.4, 2.4).toFixed(3)),
            Number(clamp(prev[2] * mult, 0.4, 2.4).toFixed(3)),
          ],
        };
      }
      return {
        tool,
        nextModel: model,
        nextOverrides,
        nextSelectedIds,
        summary: `Blender Scale (S) resized ${validTargets.length} part(s).`,
      };
    }

    case 'rotate': {
      const deltaRad = (Math.PI / 6) * amount;
      for (const part of validTargets) {
        const cur = nextOverrides[part.id] ?? {};
        const prevRot = cur.customRotation ?? [0, 0, 0];
        nextOverrides[part.id] = {
          ...cur,
          customRotation: [
            prevRot[0],
            Number((prevRot[1] + deltaRad).toFixed(3)),
            prevRot[2],
          ],
        };
      }
      return {
        tool,
        nextModel: model,
        nextOverrides,
        nextSelectedIds,
        summary: `Blender Rotate (R) turned ${validTargets.length} part(s) by 30°.`,
      };
    }

    case 'move': {
      const dy = 0.24 * amount;
      for (const part of validTargets) {
        const cur = nextOverrides[part.id] ?? {};
        const prevOff = cur.customOffset ?? [0, 0, 0];
        nextOverrides[part.id] = {
          ...cur,
          customOffset: [
            prevOff[0],
            Number(clamp(prevOff[1] + dy, -2.5, 2.5).toFixed(2)),
            prevOff[2],
          ],
        };
      }
      return {
        tool,
        nextModel: model,
        nextOverrides,
        nextSelectedIds,
        summary: `Blender Grab/Move (G) offset ${validTargets.length} part(s).`,
      };
    }

    case 'mirror': {
      const added: BlueprintPart[] = [];
      for (const part of validTargets) {
        const mirrored = mirrorPartAcrossX(part, [...nextParts, ...added]);
        added.push(mirrored);
      }
      nextParts = [...nextParts, ...added];
      nextSelectedIds = added.map((p) => p.id);
      return {
        tool,
        nextModel: { ...model, parts: nextParts },
        nextOverrides,
        nextSelectedIds,
        summary: `Blender Mirror Modifier added ${added.length} symmetrical part(s).`,
      };
    }

    case 'array': {
      const source = validTargets[0];
      if (!source) {
        return {
          tool,
          nextModel: model,
          nextOverrides,
          nextSelectedIds,
          summary: 'Select a part to run Array Modifier.',
        };
      }
      const count = Math.max(1, Math.min(4, Math.round(arrayCount)));
      const stepX = Math.max(0.32, Math.abs(source.scale[0]) * 0.95);
      const added: BlueprintPart[] = [];
      for (let i = 1; i <= count; i++) {
        const id = makeUniquePartId(`${source.id}-arr`, [...nextParts, ...added]);
        added.push({
          ...source,
          id,
          name: `${source.name} [Array ${i}]`,
          tamilName: `${source.tamilName} (வரிசை ${i})`,
          position: [
            Number((source.position[0] + stepX * i).toFixed(3)),
            source.position[1],
            source.position[2],
          ],
          explodeOffset: [
            Number((source.explodeOffset[0] + 0.25 * i).toFixed(3)),
            source.explodeOffset[1],
            source.explodeOffset[2],
          ],
          isUserAdded: true,
        });
      }
      nextParts = [...nextParts, ...added];
      nextSelectedIds = [source.id, ...added.map((p) => p.id)];
      return {
        tool,
        nextModel: { ...model, parts: nextParts },
        nextOverrides,
        nextSelectedIds,
        summary: `Blender Array Modifier generated ${added.length} patterned copies of ${source.name}.`,
      };
    }

    case 'separate':
      return {
        tool,
        nextModel: model,
        nextOverrides,
        nextSelectedIds,
        explodeLevelPatch: 0.95,
        summary: `Blender Separate (P) split ${model.parts.length} components for individual inspection.`,
      };

    case 'join_snap':
      return {
        tool,
        nextModel: model,
        nextOverrides,
        nextSelectedIds,
        explodeLevelPatch: 0,
        triggerAssemblyReplay: true,
        summary: `Blender Snap Join (Ctrl+J) assembling all ${model.parts.length} parts together.`,
      };

    case 'armature':
      return {
        tool,
        nextModel: model,
        nextOverrides,
        nextSelectedIds,
        rigSkeletonPatch: true,
        summary: 'Blender Auto-Rig Armature skeleton toggled.',
      };

    case 'animate':
      return {
        tool,
        nextModel: model,
        nextOverrides,
        nextSelectedIds,
        triggerAutoAnimate: true,
        summary: `Blender Animation Rig attached to ${model.name}.`,
      };

    case 'select':
    default:
      return {
        tool: 'select',
        nextModel: model,
        nextOverrides,
        nextSelectedIds,
        summary: 'Blender Select Tool active.',
      };
  }
}

export const ANIMATION_TYPE_LABELS: Record<PartAnimationType, string> = {
  none: 'None',
  spinY: 'Spin (Y-Axis)',
  spinZ: 'Spin (Z-Axis)',
  spinX: 'Spin (X-Axis)',
  wheelRoll: 'Roll Wheels',
  hingeOpen: 'Door Hinge Open/Close',
  slideX: 'Slide Horizontal',
  slideY: 'Slide Vertical',
  bounce: 'Bounce / Float',
  oscillate: 'Oscillate / Wave',
  orbit: 'Orbit Spin',
  pulseGlow: 'Pulse Glow',
};

/**
 * Resolves Tamil or English voice animation instructions into concrete per-part
 * PartAnimationSpec entries targeting the exact matching sub-parts (blades, tires,
 * doors, windows, roof, or selected parts).
 */
export function resolveAnimationFromText(params: {
  instruction: string;
  model: BlueprintModel;
  selectedPartIds: string[];
  partQuery?: string;
  animationType?: string;
  speed?: number;
}): {
  specs: PartAnimationSpec[];
  clearAll: boolean;
  summary: string;
} {
  const { instruction, model, selectedPartIds } = params;
  const text = `${instruction} ${params.partQuery ?? ''} ${params.animationType ?? ''}`
    .trim()
    .toLowerCase();

  if (/stop|clear|off|reset|நிறுத்து|ஆஃப்/.test(text) && !/open|spin|roll|bounce|slide/.test(text)) {
    return {
      specs: [],
      clearAll: true,
      summary: 'Cleared all custom part animations.',
    };
  }

  // Determine animation type
  let type: PartAnimationType = 'spinY';
  const explicit = (params.animationType ?? '').trim();
  if (explicit && explicit in ANIMATION_TYPE_LABELS && explicit !== 'none') {
    type = explicit as PartAnimationType;
  } else if (/hinge|open|close|swing|திற|மூடு|கதவு|door/.test(text)) {
    type = 'hingeOpen';
  } else if (/wheel|tire|tyre|roll|டயர்|சக்கரம்/.test(text)) {
    type = 'wheelRoll';
  } else if (/slide\s*up|slide\s*y|lift|raise|மேலே|கீழே|window|விண்டோ|ஜன்னல்/.test(text)) {
    type = 'slideY';
  } else if (/slide|shift|நகுர்த்து|ஸ்லைடு/.test(text)) {
    type = 'slideX';
  } else if (/bounce|jump|float|துள்ளு|மித/.test(text)) {
    type = 'bounce';
  } else if (/oscillate|wave|sway|shake|ஆடு/.test(text)) {
    type = 'oscillate';
  } else if (/orbit|சுற்றி/.test(text)) {
    type = 'orbit';
  } else if (/glow|pulse|flash|light|ஒளி|லைட்/.test(text)) {
    type = 'pulseGlow';
  } else if (/spin\s*z|propeller|turbine/.test(text)) {
    type = 'spinZ';
  } else if (/spin|rotate|fan|blade|சுத்து|சுழ|ஃபேன்|பிளேடு/.test(text)) {
    type = 'spinY';
  }

  // Determine speed (fast/slow keywords in Tamil & English)
  let speed = typeof params.speed === 'number' && Number.isFinite(params.speed) ? params.speed : 1.0;
  if (/fast|high|rapid|turbo|வேகமா|வேகம்|ஸ்பீடு/.test(text)) {
    speed = Math.max(speed, 2.2);
  } else if (/slow|gentle|soft|மெதுவா/.test(text)) {
    speed = Math.min(speed, 0.55);
  }
  speed = Number(clamp(speed, 0.25, 4.0).toFixed(2));

  // Determine target parts by semantic match (multi-part aware: all 4 tires, all 4 blades, all doors, etc.)
  let targets: BlueprintPart[] = [];
  const q = (params.partQuery ?? '').trim().toLowerCase();

  const matchesKeyword = (rx: RegExp) => rx.test(text) || (q.length > 0 && rx.test(q));

  if (matchesKeyword(/all|entire|whole|எல்லா/)) {
    targets = model.parts;
  } else if (matchesKeyword(/blade|fan|propeller|rotor|பிளேடு|இறக்கை|ஃபேன்/)) {
    targets = model.parts.filter(
      (p) =>
        p.shape === 'fanBlade' ||
        p.shape === 'turbineFan' ||
        /blade|rotor|hub|motor|trim/i.test(`${p.name} ${p.category}`)
    );
  } else if (matchesKeyword(/tire|tyre|wheel|brake|டயர்|சக்கரம்|வீல்/)) {
    targets = model.parts.filter(
      (p) => p.shape === 'wheel' || p.shape === 'brakeDisc' || /tire|wheel/i.test(p.name)
    );
  } else if (matchesKeyword(/door|leaf|கதவு|டோர்/)) {
    targets = model.parts.filter(
      (p) =>
        p.shape === 'doorPanel' ||
        /door\s*leaf|door\s*panel|gullwing|entrance\s*door/i.test(p.name)
    );
  } else if (matchesKeyword(/window|glass|windshield|விண்டோ|ஜன்னல்|கண்ணாடி/)) {
    targets = model.parts.filter(
      (p) => p.shape === 'windowGlass' || /window|windshield|glass/i.test(p.name)
    );
  } else if (matchesKeyword(/roof|கூரை|ரூஃப்/)) {
    targets = model.parts.filter(
      (p) => p.shape === 'roofSlope' || /roof/i.test(p.name)
    );
  } else if (matchesKeyword(/headlight|light|led|லைட்|ஒளி/)) {
    targets = model.parts.filter(
      (p) => p.shape === 'headlight' || /led|light|glow|core|reactor/i.test(p.name)
    );
  }

  // Fallback to selected parts, then smart model-aware default parts
  if (targets.length === 0 && selectedPartIds.length > 0) {
    targets = model.parts.filter((p) => selectedPartIds.includes(p.id));
  }
  if (targets.length === 0) {
    // Smart auto-target by model composition
    const blades = model.parts.filter((p) => p.shape === 'fanBlade' || p.shape === 'turbineFan');
    const wheels = model.parts.filter((p) => p.shape === 'wheel');
    const doors = model.parts.filter((p) => p.shape === 'doorPanel');
    if (blades.length > 0) {
      targets = blades;
      type = 'spinY';
    } else if (wheels.length > 0 && type === 'wheelRoll') {
      targets = wheels;
    } else if (doors.length > 0 && type === 'hingeOpen') {
      targets = doors;
    } else if (doors.length > 0) {
      targets = doors;
      type = 'hingeOpen';
    } else if (wheels.length > 0) {
      targets = wheels;
      type = 'wheelRoll';
    } else {
      targets = model.parts.slice(0, Math.min(2, model.parts.length));
    }
  }

  const label = ANIMATION_TYPE_LABELS[type];
  const specs: PartAnimationSpec[] = targets.map((p) => ({
    partId: p.id,
    type,
    speed,
    amplitude: 1.0,
    active: true,
    label,
  }));

  return {
    specs,
    clearAll: false,
    summary: `Added "${label}" animation (${speed}x) to ${specs.length} part${specs.length === 1 ? '' : 's'}.`,
  };
}

/**
 * Generates an automatic signature animation preset for any active model
 * (e.g., Fan -> spin blades, Car -> roll all 4 tires, Door -> swing hinge open/close,
 * House -> swing front entrance door).
 */
export function buildDefaultAutoAnimationsForModel(model: BlueprintModel): PartAnimationSpec[] {
  const blades = model.parts.filter(
    (p) => p.shape === 'fanBlade' || p.shape === 'turbineFan'
  );
  if (blades.length > 0) {
    return blades.map((p) => ({
      partId: p.id,
      type: p.shape === 'turbineFan' ? 'spinZ' : 'spinY',
      speed: 2.0,
      amplitude: 1,
      active: true,
      label: 'Spin Blades',
    }));
  }

  const wheels = model.parts.filter((p) => p.shape === 'wheel' || p.shape === 'brakeDisc');
  if (wheels.length > 0) {
    return wheels.map((p) => ({
      partId: p.id,
      type: 'wheelRoll',
      speed: 1.8,
      amplitude: 1,
      active: true,
      label: 'Roll Wheels',
    }));
  }

  const doors = model.parts.filter((p) => p.shape === 'doorPanel');
  if (doors.length > 0) {
    return doors.map((p) => ({
      partId: p.id,
      type: 'hingeOpen',
      speed: 1.0,
      amplitude: 1,
      active: true,
      label: 'Door Hinge Open/Close',
    }));
  }

  const primary = model.parts[0];
  if (!primary) return [];
  return [
    {
      partId: primary.id,
      type: 'oscillate',
      speed: 1.0,
      amplitude: 1,
      active: true,
      label: 'Oscillate',
    },
  ];
}
