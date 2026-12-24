import type { VoiceToolCommand } from '../types/hololab';

export type VoiceCommandCategory =
  | 'Model Creation'
  | 'Part Modification'
  | 'Lab Control';

export interface VoiceCommandEntry {
  id: string;
  category: VoiceCommandCategory;
  title: string;
  tamilPhrase: string;
  transliteration: string;
  englishPhrase: string;
  toolName: VoiceToolCommand['name'];
  sampleCommand: VoiceToolCommand;
}

export interface VoiceCommandGroup {
  category: VoiceCommandCategory;
  items: VoiceCommandEntry[];
}

export const VOICE_COMMAND_CATEGORIES: readonly VoiceCommandCategory[] = [
  'Model Creation',
  'Part Modification',
  'Lab Control',
] as const;

export const VOICE_COMMAND_CATALOG: readonly VoiceCommandEntry[] = [
  // Model Creation
  {
    id: 'create-audi-car',
    category: 'Model Creation',
    title: 'Generate Detailed Vehicle',
    tamilPhrase: 'ஆடி கார் உருவாக்கு, நட்டு போல்டு ஸ்க்ரூ உட்பட',
    transliteration: 'Audi car uruvakku, nuttu boltu screw udpada',
    englishPhrase: 'Create an Audi sports car with engine, wheels, bolts, nuts, and screws',
    toolName: 'createObject',
    sampleCommand: {
      name: 'createObject',
      args: {
        prompt:
          'Audi R8 sports car with aluminum chassis, V10 engine block, four wheels, brake discs, headlights, rear spoiler, lug bolts, lock nuts, and Torx screws',
      },
    },
  },
  {
    id: 'create-redmi-note-13',
    category: 'Model Creation',
    title: 'Research Real Smartphone BOM',
    tamilPhrase: 'ரெட்மி நோட் 13 5G ஒரிஜினல் பார்ட்ஸோட உருவாக்கு',
    transliteration: 'Redmi Note 13 5G original partsoada uruvakku',
    englishPhrase: 'Research real Redmi Note 13 5G specs online and assemble original parts & screws',
    toolName: 'createObject',
    sampleCommand: {
      name: 'createObject',
      args: {
        prompt:
          'Redmi Note 13 5G smartphone with authentic real-life teardown components: 6.67-inch AMOLED display, MediaTek Dimensity 6080 SoC motherboard, 108MP dual-ring camera module, 5000mAh battery, copper heatsink, USB-C port, side buttons, and M1.4 Phillips screws',
      },
    },
  },
  {
    id: 'create-samsung-tv',
    category: 'Model Creation',
    title: 'Research Real Samsung 4K TV',
    tamilPhrase: 'சாம்சங் 4K டிவி பார்ட்ஸ் அண்ட் ஸ்க்ரூஸோட உருவாக்கு',
    transliteration: 'Samsung 4K TV parts and screwsoada uruvakku',
    englishPhrase: 'Build an inch-by-inch Samsung QLED 4K TV with T-Con board, LED array, stand & screws',
    toolName: 'createObject',
    sampleCommand: {
      name: 'createObject',
      args: {
        prompt:
          'Samsung Neo QLED 4K Smart TV with ultra-slim bezel display panel, Quantum Processor mainboard, T-Con board, power supply PCB, Mini-LED diffuser array, stereo speaker modules, center stand, and VESA M8 mounting screws',
      },
    },
  },
  {
    id: 'preset-arc-reactor',
    category: 'Model Creation',
    title: 'Load Arc Reactor Preset',
    tamilPhrase: 'ஆர்க் ரியாக்டர் காமி',
    transliteration: 'Arc Reactor kaami',
    englishPhrase: 'Switch to the Stark Arc Reactor preset model',
    toolName: 'switchPresetObject',
    sampleCommand: {
      name: 'switchPresetObject',
      args: { presetId: 'arc-reactor' },
    },
  },
  {
    id: 'preset-gauntlet',
    category: 'Model Creation',
    title: 'Load Iron Man Gauntlet',
    tamilPhrase: 'அயன் மேன் கையுறை திற',
    transliteration: 'Iron Man kaiyurai thira',
    englishPhrase: 'Switch to the Iron Man Repulsor Gauntlet preset',
    toolName: 'switchPresetObject',
    sampleCommand: {
      name: 'switchPresetObject',
      args: { presetId: 'gauntlet' },
    },
  },
  {
    id: 'assemble-car-parts',
    category: 'Model Creation',
    title: 'Build & Assemble Car Part-by-Part',
    tamilPhrase: 'காரை பார்ட் பார்ட்டா டயர் விண்டோ கதவோட அசெம்பிள் பண்ணு',
    transliteration: 'Carai part partaa tire window kathavoda assemble pannu',
    englishPhrase: 'Create car tires, windows, doors, engine, and chassis separately and auto-assemble',
    toolName: 'buildAndAssembleObject',
    sampleCommand: {
      name: 'buildAndAssembleObject',
      args: { kind: 'car', autoAnimate: false },
    },
  },
  {
    id: 'assemble-fan-parts',
    category: 'Model Creation',
    title: 'Build & Assemble Ceiling Fan',
    tamilPhrase: 'ஃபேனை பிளேடு மோட்டாரோட தனித்தனியா கிரியேட் பண்ணி அசெம்பிள் பண்ணு',
    transliteration: 'Fanai blade motoroda thanithaniya create panni assemble pannu',
    englishPhrase: 'Build BLDC fan blades, copper stator, downrod, and hub individually then attach',
    toolName: 'buildAndAssembleObject',
    sampleCommand: {
      name: 'buildAndAssembleObject',
      args: { kind: 'fan', autoAnimate: true },
    },
  },
  {
    id: 'assemble-door-parts',
    category: 'Model Creation',
    title: 'Build & Assemble Smart Door',
    tamilPhrase: 'கதவை ஃபிரேம் கீல் ஹேண்டிலோட தனித்தனியா உருவாக்கி சேர்த்து வை',
    transliteration: 'Kathavai frame keel handleoda thanithaniya uruvakki serthu vai',
    englishPhrase: 'Build door frame, sculpted leaf, 3 barrel hinges, glass & lever handle then assemble',
    toolName: 'buildAndAssembleObject',
    sampleCommand: {
      name: 'buildAndAssembleObject',
      args: { kind: 'door', autoAnimate: false },
    },
  },
  {
    id: 'assemble-house-parts',
    category: 'Model Creation',
    title: 'Build & Assemble Modern House',
    tamilPhrase: 'வீட்டை சுவர் கூரை ஜன்னல் கதவோட பார்ட் பார்ட்டா அசெம்பிள் பண்ணு',
    transliteration: 'Veettai suvar koorai jannal kathavoda part partaa assemble pannu',
    englishPhrase: 'Construct house foundation, 4 walls, pitched roof, windows & front door step-by-step',
    toolName: 'buildAndAssembleObject',
    sampleCommand: {
      name: 'buildAndAssembleObject',
      args: { kind: 'house', autoAnimate: false },
    },
  },

  // Part Modification
  {
    id: 'explode-full',
    category: 'Part Modification',
    title: 'Explode All Parts',
    tamilPhrase: 'பார்ட்ஸ் எல்லாத்தையும் தனித்தனியா பிரிச்சு காமி',
    transliteration: 'Parts ellathaiyum thanithaniya pirichu kaami',
    englishPhrase: 'Separate all internal components into an exploded teardown view',
    toolName: 'setExplodeLevel',
    sampleCommand: {
      name: 'setExplodeLevel',
      args: { level: 1 },
    },
  },
  {
    id: 'assemble-parts',
    category: 'Part Modification',
    title: 'Reassemble Model',
    tamilPhrase: 'எல்லா பார்ட்ஸையும் திரும்ப சேர்த்து வை',
    transliteration: 'Ella partsuiyum thirumba serthu vai',
    englishPhrase: 'Reassemble all separated components back into the main frame',
    toolName: 'setExplodeLevel',
    sampleCommand: {
      name: 'setExplodeLevel',
      args: { level: 0 },
    },
  },
  {
    id: 'pull-battery',
    category: 'Part Modification',
    title: 'Remove Specific Part',
    tamilPhrase: 'பேட்டரியை மட்டும் வெளியே எடு',
    transliteration: 'Batteriyai mattum veliye edu',
    englishPhrase: 'Pull out the battery component for isolated inspection',
    toolName: 'selectOrRemovePart',
    sampleCommand: {
      name: 'selectOrRemovePart',
      args: { partQuery: 'battery', remove: true },
    },
  },
  {
    id: 'reattach-part',
    category: 'Part Modification',
    title: 'Re-Attach Part',
    tamilPhrase: 'பேட்டரியை திரும்ப பொருத்து',
    transliteration: 'Batteriyai thirumba poruthu',
    englishPhrase: 'Snap the detached battery back into place',
    toolName: 'selectOrRemovePart',
    sampleCommand: {
      name: 'selectOrRemovePart',
      args: { partQuery: 'battery', remove: false },
    },
  },
  {
    id: 'redesign-gold',
    category: 'Part Modification',
    title: 'Redesign Part Finish',
    tamilPhrase: 'இந்த பார்ட்டை கோல்டு கலர்ல ரீடிசைன் பண்ணு',
    transliteration: 'Intha parttai gold colorla redesign pannu',
    englishPhrase: 'Redesign the selected component in glowing Stark Gold alloy',
    toolName: 'redesignPart',
    sampleCommand: {
      name: 'redesignPart',
      args: {
        partQuery: 'selected',
        instructions: 'Brushed Stark Gold alloy with subtle warm metallic glow',
      },
    },
  },
  {
    id: 'add-frame-button',
    category: 'Part Modification',
    title: 'Add Tactile Button to Frame',
    tamilPhrase: 'ஃபிரேம்ல ஒரு பட்டன் ஆட் பண்ணு',
    transliteration: 'Framela oru button add pannu',
    englishPhrase: 'Add a CNC tactile action button directly onto the frame edge',
    toolName: 'addComponentToModel',
    sampleCommand: {
      name: 'addComponentToModel',
      args: {
        componentType: 'tactile-button',
        targetPartQuery: 'frame',
        label: 'Custom Action Button',
      },
    },
  },
  {
    id: 'voice-edit-copper',
    category: 'Part Modification',
    title: 'Voice Edit Material & Scale',
    tamilPhrase: 'இந்த பார்ட்டை காப்பர் மெட்டீரியலா மாத்தி 125% பெருசாக்கு',
    transliteration: 'Intha parttai copper materiala maathi 125% perusakku',
    englishPhrase: 'Change the selected part to Copper Coil finish and scale to 125%',
    toolName: 'voiceEditPart',
    sampleCommand: {
      name: 'voiceEditPart',
      args: {
        partQuery: 'selected',
        operation: 'material',
        finish: 'copperCoil',
        scalePercent: 125,
      },
    },
  },
  {
    id: 'voice-edit-clone',
    category: 'Part Modification',
    title: 'Voice Duplicate Component',
    tamilPhrase: 'செலக்ட் பண்ண பார்ட்டை டூப்ளிகேட் பண்ணு',
    transliteration: 'Select panna parttai duplicate pannu',
    englishPhrase: 'Clone the currently selected part into a duplicate component',
    toolName: 'voiceEditPart',
    sampleCommand: {
      name: 'voiceEditPart',
      args: {
        partQuery: 'selected',
        operation: 'clone',
      },
    },
  },
  {
    id: 'blender-extrude-bevel',
    category: 'Part Modification',
    title: 'Blender Extrude & Bevel Tool',
    tamilPhrase: 'பிளெண்டர் எக்ஸ்ட்ரூட் அண்ட் பெவல் டூல் ரன் பண்ணு',
    transliteration: 'Blender extrude and bevel tool run pannu',
    englishPhrase: 'Run Blender Extrude (E) modifier on the selected mesh component',
    toolName: 'runBlenderTool',
    sampleCommand: {
      name: 'runBlenderTool',
      args: { tool: 'extrude', partQuery: 'selected' },
    },
  },
  {
    id: 'blender-array-modifier',
    category: 'Part Modification',
    title: 'Blender Array Pattern Modifier',
    tamilPhrase: 'செலக்ட் பண்ண பார்ட்டுக்கு அர்ரே மாடிஃபையர் போடு',
    transliteration: 'Select panna parttukku array modifier podu',
    englishPhrase: 'Run Blender Array modifier to generate patterned copies of the selected part',
    toolName: 'runBlenderTool',
    sampleCommand: {
      name: 'runBlenderTool',
      args: { tool: 'array', partQuery: 'selected', arrayCount: 2 },
    },
  },
  {
    id: 'blender-wireframe-shading',
    category: 'Part Modification',
    title: 'Blender Wireframe Mesh Cage',
    tamilPhrase: 'வயர்ஃபிரேம் ஷேடிங் ஆன் பண்ணு',
    transliteration: 'Wireframe shading on pannu',
    englishPhrase: 'Toggle Blender Wireframe (Z) cage visualization on selected components',
    toolName: 'runBlenderTool',
    sampleCommand: {
      name: 'runBlenderTool',
      args: { tool: 'wireframe', partQuery: 'selected' },
    },
  },

  // Lab Control
  {
    id: 'action-activate',
    category: 'Lab Control',
    title: 'Activate Mechanism',
    tamilPhrase: 'இதை ஆக்டிவேட் பண்ணு',
    transliteration: 'Ithai activate pannu',
    englishPhrase: 'Power up the model (spin rotors, pulse core, or open faceplate)',
    toolName: 'triggerAction',
    sampleCommand: {
      name: 'triggerAction',
      args: { action: 'activate' },
    },
  },
  {
    id: 'action-scan',
    category: 'Lab Control',
    title: 'Run Diagnostic Scan',
    tamilPhrase: 'டயக்னாஸ்டிக் ஸ்கேன் ஓட்டு',
    transliteration: 'Diagnostic scan oattu',
    englishPhrase: 'Sweep the holographic laser diagnostic plane across the model',
    toolName: 'triggerAction',
    sampleCommand: {
      name: 'triggerAction',
      args: { action: 'scan' },
    },
  },
  {
    id: 'action-cycle',
    category: 'Lab Control',
    title: 'Assembly Cycle Animation',
    tamilPhrase: 'அசெம்பிளி சைக்கிள் ஆன் பண்ணு',
    transliteration: 'Assembly cycle on pannu',
    englishPhrase: 'Continuously animate separating and reassembling all layers',
    toolName: 'triggerAction',
    sampleCommand: {
      name: 'triggerAction',
      args: { action: 'assembly' },
    },
  },
  {
    id: 'render-hologram',
    category: 'Lab Control',
    title: 'Hologram Wireframe Mode',
    tamilPhrase: 'ஹாலோகிராம் மோட் ஆன் பண்ணு',
    transliteration: 'Hologram mode on pannu',
    englishPhrase: 'Switch display to translucent Stark cyan hologram mode',
    toolName: 'setRenderMode',
    sampleCommand: {
      name: 'setRenderMode',
      args: { mode: 'hologram' },
    },
  },
  {
    id: 'wear-hud-on',
    category: 'Lab Control',
    title: 'Toggle Iron Man Wear HUD',
    tamilPhrase: 'அயன் மேன் ஹட் போட்டுக் காமி',
    transliteration: 'Iron Man HUD pottu kaami',
    englishPhrase: 'Enable Iron Man HUD try-on perspective overlay',
    toolName: 'toggleWearMode',
    sampleCommand: {
      name: 'toggleWearMode',
      args: { enabled: true },
    },
  },
  {
    id: 'sim-city-drive',
    category: 'Lab Control',
    title: 'City Drive Simulation',
    tamilPhrase: 'இந்த கார் சிட்டில ஓடுற மாதிரி காமி',
    transliteration: 'Intha car cityla odura maathiri kaami',
    englishPhrase: 'Run real-time city highway drive simulation with spinning wheels and speed telemetry',
    toolName: 'runSimulation',
    sampleCommand: {
      name: 'runSimulation',
      args: { mode: 'city_drive', speedKmh: 140 },
    },
  },
  {
    id: 'sim-airflow-cfd',
    category: 'Lab Control',
    title: 'Aerodynamic Airflow Test',
    tamilPhrase: 'ஏர் ஃப்ளோ சிமுலேஷன் போடு',
    transliteration: 'Airflow simulation podu',
    englishPhrase: 'Visualize 3D wind-tunnel airflow streamlines, drag coefficient, and downforce',
    toolName: 'runSimulation',
    sampleCommand: {
      name: 'runSimulation',
      args: { mode: 'airflow', speedKmh: 220 },
    },
  },
  {
    id: 'sim-high-speed-damage',
    category: 'Lab Control',
    title: 'High-Speed Damage Test',
    tamilPhrase: 'ஹை ஸ்பீட்ல போனா என்ன டேமேஜ் வருதுன்னு காமி',
    transliteration: 'High speedla pona enna damage varuthunu kaami',
    englishPhrase: 'Run high-speed structural stress & thermal failure simulation at 320 km/h',
    toolName: 'runSimulation',
    sampleCommand: {
      name: 'runSimulation',
      args: { mode: 'damage_test', speedKmh: 320 },
    },
  },
  {
    id: 'sim-thermal-analysis',
    category: 'Lab Control',
    title: 'Thermal Analysis Shader Overlay',
    tamilPhrase: 'ஹை ஸ்பீட் தெர்மல் அனாலிசிஸ் ஹீட் மேப் ஆன் பண்ணு',
    transliteration: 'High speed thermal analysis heat map on pannu',
    englishPhrase: 'Activate High-Speed mode with glowing FLIR Thermal Analysis heat dissipation shader',
    toolName: 'toggleThermalAnalysis',
    sampleCommand: {
      name: 'toggleThermalAnalysis',
      args: { enabled: true, speedKmh: 320 },
    },
  },
  {
    id: 'sim-chip-circuit',
    category: 'Lab Control',
    title: 'Chip & Circuit Flow Test',
    tamilPhrase: 'சிப் எப்படி ஒர்க் ஆகுதுன்னு டெஸ்ட் பண்ணு',
    transliteration: 'Chip eppadi work aaguthunu test pannu',
    englishPhrase: 'Test internal processor, power rails, and live 3D circuit signal pulses',
    toolName: 'runSimulation',
    sampleCommand: {
      name: 'runSimulation',
      args: { mode: 'chip_test' },
    },
  },
  {
    id: 'voice-action-gravity',
    category: 'Lab Control',
    title: 'Voice Gravity Impact Drop',
    tamilPhrase: 'கிராவிட்டி பிசிக்ஸ் ஆன் பண்ணி இம்பாக்ட் செக் பண்ணு',
    transliteration: 'Gravity physics on panni impact check pannu',
    englishPhrase: 'Start gravity-physics collision test with material acoustics and impact counter',
    toolName: 'voiceLabAction',
    sampleCommand: {
      name: 'voiceLabAction',
      args: { action: 'start_gravity' },
    },
  },
  {
    id: 'voice-anim-fan-spin',
    category: 'Lab Control',
    title: 'Voice Animate Fan Blades Spin',
    tamilPhrase: 'ஃபேன் பிளேட் வேகமா சுத்துற மாதிரி அனிமேஷன் ஆட் பண்ணு',
    transliteration: 'Fan blade vegama suthura maathiri animation add pannu',
    englishPhrase: 'Attach high-speed continuous rotation animation to all fan blades',
    toolName: 'addPartAnimation',
    sampleCommand: {
      name: 'addPartAnimation',
      args: {
        instruction: 'Spin fan blades fast',
        partQuery: 'blade',
        animationType: 'spinY',
        speed: 2.2,
      },
    },
  },
  {
    id: 'voice-anim-door-hinge',
    category: 'Lab Control',
    title: 'Voice Animate Door Open & Close',
    tamilPhrase: 'கதவு திறந்து மூடுற மாதிரி அனிமேஷன் போடு',
    transliteration: 'Kathavu thiranthu moodura maathiri animation podu',
    englishPhrase: 'Add smooth hinged open-and-close swing animation to door panels',
    toolName: 'addPartAnimation',
    sampleCommand: {
      name: 'addPartAnimation',
      args: {
        instruction: 'Animate door opening and closing',
        partQuery: 'door',
        animationType: 'hingeOpen',
        speed: 1.0,
      },
    },
  },
  {
    id: 'voice-anim-car-wheels',
    category: 'Lab Control',
    title: 'Voice Animate Car Tires Rolling',
    tamilPhrase: 'கார் டயர் எல்லாமே சுத்துற மாதிரி அனிமேஷன் ஆட் பண்ணு',
    transliteration: 'Car tire ellame suthura maathiri animation add pannu',
    englishPhrase: 'Animate all four car tires and brake rotors rolling smoothly',
    toolName: 'addPartAnimation',
    sampleCommand: {
      name: 'addPartAnimation',
      args: {
        instruction: 'Roll all car tires',
        partQuery: 'tire',
        animationType: 'wheelRoll',
        speed: 1.8,
      },
    },
  },
  {
    id: 'hand-draw-box',
    category: 'Model Creation',
    title: 'Hand Draw 3D Box & Axes',
    tamilPhrase: 'ஹேண்ட் ட்ராயிங்ல ஒரு கோல்டு பாக்ஸ் கிரியேட் பண்ணு',
    transliteration: 'Hand drawingla oru gold box create pannu',
    englishPhrase: 'Open Hand Draw 3D axes and spawn a sculpted gold 3D Box',
    toolName: 'handDrawAction',
    sampleCommand: {
      name: 'handDrawAction',
      args: { action: 'add_shape', shape: 'box', color: '#f59e0b' },
    },
  },
  {
    id: 'hand-draw-3d-line',
    category: 'Model Creation',
    title: 'Draw 3D Blender Tube Line',
    tamilPhrase: '3D லைன் வரையு',
    transliteration: '3D line varaiyu',
    englishPhrase: 'Activate 3D Line stylus mode and draw a Blender-style 3D tube stroke',
    toolName: 'handDrawAction',
    sampleCommand: {
      name: 'handDrawAction',
      args: { action: 'add_line3d', shape: 'line3d', color: '#38bdf8' },
    },
  },
  {
    id: 'hand-draw-snap-objects',
    category: 'Part Modification',
    title: 'Snap & Align Two 3D Objects ("Snap this")',
    tamilPhrase: 'இதை ஸ்னாப் பண்ணு',
    transliteration: 'Idhai snap pannu',
    englishPhrase: 'Say "Snap this" to snap-align two selected 3D objects cleanly together',
    toolName: 'handDrawAction',
    sampleCommand: {
      name: 'handDrawAction',
      args: { action: 'snap_match' },
    },
  },
  {
    id: 'hand-draw-merge-objects',
    category: 'Part Modification',
    title: 'Match & Merge Two Drawn Objects',
    tamilPhrase: 'கிரியேட் பண்ண ரெண்டு ஆப்ஜெக்டையும் மேட்ச் பண்ணி சேர்த்து வை',
    transliteration: 'Create panna rendu objectaiyum match panni serthu vai',
    englishPhrase: 'Snap-match and merge two drawn 3D objects into a single composite model',
    toolName: 'handDrawAction',
    sampleCommand: {
      name: 'handDrawAction',
      args: { action: 'merge_objects' },
    },
  },
  {
    id: 'hand-draw-save-local',
    category: 'Lab Control',
    title: 'Save All Models Locally',
    tamilPhrase: 'நான் கிரியேட் பண்ண மாடலை லோக்கல்ல சேவ் பண்ணு',
    transliteration: 'Naan create panna modelai localla save pannu',
    englishPhrase: 'Save your drawn 3D objects and active model into Local Storage vault',
    toolName: 'handDrawAction',
    sampleCommand: {
      name: 'handDrawAction',
      args: { action: 'save_local', includeLabModel: true },
    },
  },
];

export function filterVoiceCommands(
  commands: readonly VoiceCommandEntry[],
  options: {
    category?: VoiceCommandCategory | 'All';
    query?: string;
  }
): VoiceCommandEntry[] {
  const activeCategory = options.category ?? 'All';
  const normalizedQuery = (options.query ?? '').trim().toLowerCase();

  return commands.filter((entry) => {
    if (activeCategory !== 'All' && entry.category !== activeCategory) {
      return false;
    }
    if (!normalizedQuery) return true;

    const haystack = [
      entry.title,
      entry.category,
      entry.tamilPhrase,
      entry.transliteration,
      entry.englishPhrase,
      entry.toolName,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });
}

export function groupVoiceCommandsByCategory(
  commands: readonly VoiceCommandEntry[]
): VoiceCommandGroup[] {
  const byCategory = new Map<VoiceCommandCategory, VoiceCommandEntry[]>();
  for (const cat of VOICE_COMMAND_CATEGORIES) {
    byCategory.set(cat, []);
  }
  for (const item of commands) {
    const bucket = byCategory.get(item.category);
    if (bucket) {
      bucket.push(item);
    }
  }

  const groups: VoiceCommandGroup[] = [];
  for (const cat of VOICE_COMMAND_CATEGORIES) {
    const items = byCategory.get(cat) ?? [];
    if (items.length > 0) {
      groups.push({ category: cat, items });
    }
  }
  return groups;
}
