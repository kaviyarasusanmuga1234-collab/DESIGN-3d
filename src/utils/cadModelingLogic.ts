import type { BlueprintModel, BlueprintPart, PartShapeType, Vec3Tuple } from '../types/hololab';

export interface CadComponentTemplate {
  id: string;
  label: string;
  category: string;
  shape: PartShapeType;
  scale: Vec3Tuple;
  color: string;
  metalness: number;
  roughness: number;
  specs: string;
  emissive?: string;
  emissiveIntensity?: number;
  textureType?: BlueprintPart['textureType'];
  actionBehavior?: BlueprintPart['actionBehavior'];
}

export const CAD_COMPONENT_TEMPLATES: readonly CadComponentTemplate[] = [
  {
    id: 'tactile-button',
    label: 'Button',
    category: 'Controls',
    shape: 'tactileButton',
    scale: [0.16, 0.28, 0.14],
    color: '#cbd5e1',
    metalness: 0.92,
    roughness: 0.2,
    specs: 'CNC Tactile Switch · 0.6N Actuation',
    actionBehavior: 'recoil',
  },
  {
    id: 'usb-port',
    label: 'USB-C Port',
    category: 'I/O',
    shape: 'usbPort',
    scale: [0.28, 0.12, 0.22],
    color: '#94a3b8',
    metalness: 0.9,
    roughness: 0.24,
    specs: 'USB 3.2 Gen2 100W PD Receptacle',
    actionBehavior: 'none',
  },
  {
    id: 'ic-chip',
    label: 'IC Chip',
    category: 'Silicon',
    shape: 'icChip',
    scale: [0.42, 0.42, 0.14],
    color: '#1e293b',
    metalness: 0.72,
    roughness: 0.28,
    specs: '4nm Octa-Core SoC · BGA Package',
    emissive: '#0284c7',
    emissiveIntensity: 0.22,
    actionBehavior: 'pulseGlow',
  },
  {
    id: 'camera-lens',
    label: 'Camera',
    category: 'Optics',
    shape: 'cameraArray',
    scale: [0.44, 0.44, 0.22],
    color: '#1e293b',
    metalness: 0.78,
    roughness: 0.18,
    specs: '108MP OIS Multi-Element Optical Module',
    actionBehavior: 'floatPulse',
  },
  {
    id: 'heatsink',
    label: 'Heatsink',
    category: 'Thermal',
    shape: 'heatsink',
    scale: [0.55, 0.36, 0.24],
    color: '#b45309',
    metalness: 0.94,
    roughness: 0.24,
    specs: 'Skived Copper Vapor-Chamber Heatsink',
    actionBehavior: 'none',
  },
  {
    id: 'speaker',
    label: 'Speaker',
    category: 'Audio',
    shape: 'speakerModule',
    scale: [0.42, 0.24, 0.18],
    color: '#334155',
    metalness: 0.6,
    roughness: 0.42,
    specs: 'Dual-Coil Neodymium Acoustic Driver',
    actionBehavior: 'pulseGlow',
  },
  {
    id: 'screw',
    label: 'M2 Screw',
    category: 'Fastener',
    shape: 'screw',
    scale: [0.16, 0.16, 0.16],
    color: '#cbd5e1',
    metalness: 0.94,
    roughness: 0.22,
    specs: 'M2x4 Torx T5 Titanium Screw',
    actionBehavior: 'spinY',
  },
  {
    id: 'bolt',
    label: 'Hex Bolt',
    category: 'Fastener',
    shape: 'bolt',
    scale: [0.18, 0.18, 0.18],
    color: '#94a3b8',
    metalness: 0.95,
    roughness: 0.2,
    specs: 'M10 Grade-5 Hex Flange Bolt',
    actionBehavior: 'spinY',
  },
  {
    id: 'spoiler',
    label: 'Aero Wing',
    category: 'Aero',
    shape: 'spoiler',
    scale: [0.55, 0.42, 1.15],
    color: '#1e2430',
    metalness: 0.35,
    roughness: 0.45,
    specs: 'Autoclave Carbon-Fiber Rear Wing',
    textureType: 'carbon',
    actionBehavior: 'none',
  },
  {
    id: 'gear',
    label: 'Spur Gear',
    category: 'Drivetrain',
    shape: 'gear',
    scale: [0.42, 0.42, 0.18],
    color: '#d4a24c',
    metalness: 0.92,
    roughness: 0.24,
    specs: 'Hardened CNC Helical Gear (12T)',
    actionBehavior: 'spinZ',
  },
  {
    id: 'display-screen',
    label: 'OLED Display',
    category: 'Display',
    shape: 'displayScreen',
    scale: [0.95, 0.52, 0.08],
    color: '#0f172a',
    metalness: 0.45,
    roughness: 0.14,
    specs: 'AMOLED Holographic Cockpit & HUD Display',
    emissive: '#38bdf8',
    emissiveIntensity: 0.72,
    textureType: 'oledScreen',
    actionBehavior: 'pulseGlow',
  },
  {
    id: 'tv-panel',
    label: 'Wide Monitor',
    category: 'Display',
    shape: 'tvPanel',
    scale: [1.25, 0.7, 0.09],
    color: '#0b1120',
    metalness: 0.4,
    roughness: 0.16,
    specs: 'Ultra-Thin 4K Panoramic Monitor Panel',
    emissive: '#0ea5e9',
    emissiveIntensity: 0.65,
    textureType: 'tvScreen',
    actionBehavior: 'pulseGlow',
  },
  {
    id: 'headlight',
    label: 'LED Light Bar',
    category: 'Lighting',
    shape: 'headlight',
    scale: [0.36, 0.16, 0.22],
    color: '#e0f2fe',
    metalness: 0.35,
    roughness: 0.12,
    specs: 'Matrix Adaptive Laser Headlight Module',
    emissive: '#38bdf8',
    emissiveIntensity: 1.15,
    actionBehavior: 'pulseGlow',
  },
  {
    id: 'wheel',
    label: 'Alloy Wheel',
    category: 'Mobility',
    shape: 'wheel',
    scale: [0.58, 0.58, 0.34],
    color: '#1e293b',
    metalness: 0.72,
    roughness: 0.38,
    specs: 'Forged Multi-Spoke Performance Wheel',
    actionBehavior: 'spinZ',
  },
  {
    id: 'engine',
    label: 'Turbo Engine',
    category: 'Propulsion',
    shape: 'engineBlock',
    scale: [0.76, 0.58, 0.68],
    color: '#64748b',
    metalness: 0.9,
    roughness: 0.28,
    specs: 'Twin-Turbo V8 Alloy Powerplant Module',
    emissive: '#f59e0b',
    emissiveIntensity: 0.24,
    actionBehavior: 'floatPulse',
  },
  {
    id: 'battery',
    label: 'Power Battery',
    category: 'Power',
    shape: 'batteryPack',
    scale: [0.64, 0.24, 0.46],
    color: '#1e293b',
    metalness: 0.55,
    roughness: 0.32,
    specs: 'Solid-State High-Density Cell Pack',
    emissive: '#10b981',
    emissiveIntensity: 0.35,
    actionBehavior: 'pulseGlow',
  },
  {
    id: 'turbine-fan',
    label: 'Turbine Fan',
    category: 'Propulsion',
    shape: 'turbineFan',
    scale: [0.62, 0.62, 0.26],
    color: '#94a3b8',
    metalness: 0.92,
    roughness: 0.2,
    specs: 'Titanium High-RPM Impeller Assembly',
    emissive: '#38bdf8',
    emissiveIntensity: 0.28,
    actionBehavior: 'spinZ',
  },
  {
    id: 'exhaust-pipe',
    label: 'Exhaust Pipe',
    category: 'Exhaust',
    shape: 'pipe',
    scale: [0.22, 0.62, 0.22],
    color: '#cbd5e1',
    metalness: 0.94,
    roughness: 0.2,
    specs: 'Titanium Flanged Performance Exhaust Conduit',
    emissive: '#f97316',
    emissiveIntensity: 0.25,
    actionBehavior: 'none',
  },
  {
    id: 'radar-sensor',
    label: 'LiDAR Radar Pod',
    category: 'Sensors',
    shape: 'bevelHex',
    scale: [0.46, 0.22, 0.46],
    color: '#334155',
    metalness: 0.78,
    roughness: 0.22,
    specs: '360° Solid-State LiDAR & Telemetry Dome',
    emissive: '#22d3ee',
    emissiveIntensity: 0.75,
    actionBehavior: 'spinY',
  },
  {
    id: 'solar-panel',
    label: 'Solar Array',
    category: 'Power',
    shape: 'roundedPlate',
    scale: [1.1, 0.08, 0.72],
    color: '#0f294a',
    metalness: 0.62,
    roughness: 0.16,
    specs: 'Photovoltaic Monocrystalline Solar Matrix',
    emissive: '#0284c7',
    emissiveIntensity: 0.32,
    textureType: 'pcb',
    actionBehavior: 'pulseGlow',
  },
  {
    id: 'window-glass',
    label: 'HUD Glass',
    category: 'Optics',
    shape: 'windowGlass',
    scale: [0.85, 0.52, 0.08],
    color: '#bae6fd',
    metalness: 0.12,
    roughness: 0.08,
    specs: 'Laminated AR Head-Up Display Glass',
    emissive: '#38bdf8',
    emissiveIntensity: 0.25,
    actionBehavior: 'none',
  },
  {
    id: 'door-handle',
    label: 'Grip Handle',
    category: 'Hardware',
    shape: 'doorHandle',
    scale: [0.34, 0.14, 0.18],
    color: '#cbd5e1',
    metalness: 0.92,
    roughness: 0.2,
    specs: 'Flush Smart Biometric Lever Handle',
    actionBehavior: 'none',
  },
  {
    id: 'arc-core',
    label: 'Arc Energy Core',
    category: 'Power',
    shape: 'ring',
    scale: [0.52, 0.52, 0.2],
    color: '#38bdf8',
    metalness: 0.65,
    roughness: 0.16,
    specs: 'Miniaturized Palladium Plasma Core',
    emissive: '#38bdf8',
    emissiveIntensity: 1.35,
    actionBehavior: 'pulseGlow',
  },
  {
    id: 'custom-module',
    label: 'Custom Module',
    category: 'Custom',
    shape: 'box',
    scale: [0.58, 0.38, 0.42],
    color: '#38bdf8',
    metalness: 0.72,
    roughness: 0.24,
    specs: 'Instant Custom Engineered Attachment Module',
    emissive: '#0ea5e9',
    emissiveIntensity: 0.35,
    actionBehavior: 'floatPulse',
  },
];

export function resolveTemplateByQuery(query: string): CadComponentTemplate {
  const q = query.trim().toLowerCase();
  const byId = (id: string) =>
    CAD_COMPONENT_TEMPLATES.find((t) => t.id === id) ?? CAD_COMPONENT_TEMPLATES[0];

  if (/display|screen|monitor|dashboard|infotainment|hud|டிஸ்ப்ளே|டிஸ்பிளே|ஸ்க்ரீன்|திரை/.test(q)) {
    return /tv|wide|panoramic|டிவி/.test(q) ? byId('tv-panel') : byId('display-screen');
  }
  if (/headlight|light|lamp|led|beam|laser|லைட்|விளக்கு/.test(q)) return byId('headlight');
  if (/wheel|tire|tyre|rim|டயர்|சக்கரம்|வீல்/.test(q)) return byId('wheel');
  if (/engine|motor|v8|powerplant|இன்ஜின்|எஞ்சின்|மோட்டார்/.test(q)) return byId('engine');
  if (/battery|cell|power\s*pack|பேட்டரி/.test(q)) return byId('battery');
  if (/turbine|thruster|jet|propeller|blade|fan|டர்பைன்|ஃபேன்|பேன்/.test(q)) {
    return byId('turbine-fan');
  }
  if (/exhaust|pipe|tube|muffler|cannon|பைப்|குழாய்/.test(q)) return byId('exhaust-pipe');
  if (/radar|lidar|antenna|sensor|scanner|projector|hologram|ரேடார்|சென்சார்|ஆண்டெனா/.test(q)) {
    return byId('radar-sensor');
  }
  if (/solar|roof\s*rack|carrier|panel|சோலார்|பேனல்/.test(q)) return byId('solar-panel');
  if (/window|windshield|glass|visor|விண்டோ|கண்ணாடி/.test(q)) return byId('window-glass');
  if (/handle|lever|knob|grip|கைப்பிடி|ஹேண்டில்/.test(q)) return byId('door-handle');
  if (/arc|core|reactor|ring|shield|கோர்|ரியாக்டர்/.test(q)) return byId('arc-core');
  if (/button|switch|பட்டன்/.test(q)) return byId('tactile-button');
  if (/usb|port|hdmi|type-c|போர்ட்/.test(q)) return byId('usb-port');
  if (/chip|soc|cpu|processor|board|pcb|சிப்/.test(q)) return byId('ic-chip');
  if (/camera|lens|கேமரா/.test(q)) return byId('camera-lens');
  if (/heat|cool|radiator/.test(q)) return byId('heatsink');
  if (/speaker|audio|mic|subwoofer|ஸ்பீக்கர்/.test(q)) return byId('speaker');
  if (/screw|ஸ்க்ரூ/.test(q)) return byId('screw');
  if (/bolt|nut|போல்ட்/.test(q)) return byId('bolt');
  if (/wing|spoiler|aero|ஸ்பாய்லர்/.test(q)) return byId('spoiler');
  if (/gear|கியர்/.test(q)) return byId('gear');

  return (
    CAD_COMPONENT_TEMPLATES.find((t) => t.id === q || t.label.toLowerCase() === q) ??
    byId('custom-module')
  );
}

export interface ParsedInstantJoinAttachCommand {
  hostQuery?: string;
  componentQuery: string;
  customName: string;
}

const HOST_OBJECT_PATTERNS: ReadonlyArray<[RegExp, string]> = [
  [/கார்(ல|ில்|ுடன்|ோட|க்கு)?|\bcar\b|\bvehicle\b|\bsedan\b|\bsuv\b|\baudi\b|\btesla\b|\bbmw\b/i, 'car'],
  [/ஃபேன்(ல|ில்|ோட|க்கு)?|பேன்(ல|ில்)?|\bfan\b/i, 'fan'],
  [/டோர்(ல|ில்|ோட|க்கு)?|கதவு|\bdoor\b/i, 'door'],
  [/ஹவுஸ்(ல|ில்)?|வீடு|வீட்ல|\bhouse\b|\bhome\b/i, 'house'],
  [/போன்(ல|ில்)?|ஸ்மார்ட்போன்|\bsmartphone\b|\bphone\b|\bmobile\b/i, 'smartphone'],
  [/ஹெல்மெட்(ல|ில்)?|\bhelmet\b/i, 'helmet'],
  [/கான்ட்லெட்(ல|ில்)?|கையுறை|\bgauntlet\b/i, 'gauntlet'],
  [/டர்பைன்(ல|ில்)?|\bturbine\b/i, 'turbine'],
  [/ஆர்க்\s*ரியாக்டர்|\barc\s*reactor\b|\breactor\b/i, 'reactor'],
];

const KNOWN_COMPONENT_LABEL_PATTERNS: ReadonlyArray<[RegExp, string]> = [
  [/டிஸ்ப்ளே|டிஸ்பிளே|\bdisplay\b|\bscreen\b|\bmonitor\b|\binfotainment\b|\bhud\b/i, 'Display Screen'],
  [/ஸ்பாய்லர்|\bspoiler\b|\baero\s*wing\b/i, 'Aero Spoiler'],
  [/கேமரா|\bcamera\b|\blens\b/i, 'Camera Module'],
  [/ஹெட்லைட்|லைட்|\bheadlight\b|\blight\s*bar\b|\bled\s*light\b/i, 'LED Headlight'],
  [/சோலார்\s*பேனல்|சோலார்|\bsolar\s*panel\b|\bsolar\s*array\b/i, 'Solar Panel'],
  [/ரேடார்|லிடார்|சென்சார்|\bradar\b|\blidar\b|\bsensor\b|\bantenna\b/i, 'LiDAR Radar Pod'],
  [/ஸ்பீக்கர்|\bspeaker\b|\bsubwoofer\b/i, 'Speaker Module'],
  [/பேட்டரி|\bbattery\b/i, 'Power Battery'],
  [/இன்ஜின்|எஞ்சின்|\bengine\b|\bturbo\b/i, 'Turbo Engine'],
  [/டர்பைன்|த்ரஸ்டர்|\bturbine\b|\bthruster\b/i, 'Jet Thruster'],
  [/பட்டன்|\bbutton\b|\bswitch\b/i, 'Tactile Button'],
  [/யூஎஸ்பி|போர்ட்|\busb\b|\bport\b/i, 'USB-C Port'],
  [/டயர்|வீல்|\bwheel\b|\btire\b/i, 'Alloy Wheel'],
  [/எக்ஸாஸ்ட்|பைப்|\bexhaust\b|\bpipe\b/i, 'Exhaust Pipe'],
  [/ஹீட்சிங்க்|\bheatsink\b|\bcooler\b/i, 'Copper Heatsink'],
  [/கியர்|\bgear\b/i, 'Spur Gear'],
  [/சிப்|\bchip\b|\bprocessor\b/i, 'IC Chip'],
  [/விண்டோ|கண்ணாடி|\bwindow\b|\bwindshield\b/i, 'HUD Glass'],
  [/ஹேண்டில்|கைப்பிடி|\bhandle\b/i, 'Grip Handle'],
  [/ரியாக்டர்|ஆர்க்\s*கோர்|\barc\s*core\b/i, 'Arc Energy Core'],
];

function titleCaseLabel(raw: string): string {
  return raw
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

/**
 * Deterministic Tamil / Tanglish / English parser for instant object-to-object creation & attachment.
 * Handles e.g. "கார்ல டிஸ்ப்ளே ஜாயிண்ட் ஆட் பண்ணு", "Add display to car", "Attach solar panel to house",
 * or arbitrary custom objects like "Attach hologram projector to car".
 */
export function parseInstantJoinAttachCommand(
  instruction: string
): ParsedInstantJoinAttachCommand | null {
  const raw = instruction.trim();
  if (!raw) return null;
  const q = raw.toLowerCase();

  // Do not hijack two-drawn-object snap/merge commands
  if (
    /(two|ரெண்டு|இரண்டு).*(object|ஆப்ஜெக்ட்|shape|ஷேப்|part|பார்ட்)/i.test(q) ||
    /^\s*snap\s*(this|these|them|it|match)?\s*$/i.test(q)
  ) {
    return null;
  }

  const hasAttachVerb =
    /(ஜாயிண்ட்|ஜாயின்|அட்டாச்|ஆட்\s*பண்ணு|சேர்|பொருத்து|வை|attach|join|mount|install|add\b)/i.test(
      q
    );
  if (!hasAttachVerb) return null;

  // Detect optional host object ("கார்ல ...", "... to car", "... on the door", "... with helmet")
  let hostQuery: string | undefined;
  let hostRegexMatched: RegExp | null = null;
  for (const [rx, canonicalHost] of HOST_OBJECT_PATTERNS) {
    // Check explicit English target phrasing ("to/on/with/onto <host>") or Tamil locative ("கார்ல", "டோர்ல")
    const isTamilLocative = new RegExp(`(${rx.source})`, 'i').test(q);
    if (isTamilLocative) {
      hostQuery = canonicalHost;
      hostRegexMatched = rx;
      break;
    }
  }

  // English structured pattern: "add/attach/join/mount/install <COMPONENT> to/on/onto/with/in <HOST>"
  const enMatch = raw.match(
    /(?:add|attach|join|mount|install|put|place)\s+(?:a\s+|an\s+|the\s+)?(.+?)\s+(?:to|on|onto|with|into|in)\s+(?:a\s+|an\s+|the\s+)?(.+?)(?:\s*please|\s*now|\s*instantly)?[.!?]*$/i
  );
  if (enMatch) {
    const compRaw = enMatch[1].trim();
    const hostRaw = enMatch[2].trim();
    // Ignore if component is just a generic drawn shape phrase like "these two shapes"
    if (compRaw && !/^(these|those|them|two|both|it)$/i.test(compRaw)) {
      const resolvedHost =
        HOST_OBJECT_PATTERNS.find(([rx]) => rx.test(hostRaw))?.[1] ?? hostRaw;
      const knownLabel = KNOWN_COMPONENT_LABEL_PATTERNS.find(([rx]) => rx.test(compRaw))?.[1];
      return {
        hostQuery: resolvedHost,
        componentQuery: compRaw,
        customName: knownLabel ?? titleCaseLabel(compRaw),
      };
    }
  }

  // Check known component keywords (works great for Tamil/Tanglish like "கார்ல டிஸ்ப்ளே ஜாயிண்ட் ஆட் பண்ணு")
  for (const [rx, label] of KNOWN_COMPONENT_LABEL_PATTERNS) {
    if (rx.test(q)) {
      // Avoid matching when the component word is actually the host itself (e.g., "car" vs "car")
      if (hostQuery && label.toLowerCase().includes(hostQuery.toLowerCase())) continue;
      return {
        hostQuery,
        componentQuery: label,
        customName: label,
      };
    }
  }

  // Fallback for arbitrary custom object names with explicit host or attach verb:
  // Strip host token and attach verbs to extract the requested part name!
  let cleaned = raw;
  if (hostRegexMatched) {
    cleaned = cleaned.replace(hostRegexMatched, ' ');
  }
  cleaned = cleaned
    .replace(
      /\b(please|now|instantly|create|and|add|attach|join|mount|install|put|place|a|an|the|to|on|onto|with|into|in|object|part|component)\b/gi,
      ' '
    )
    .replace(
      /(ஜாயிண்ட்|ஜாயின்|அட்டாச்|ஆட்|பண்ணு|பண்ணுங்க|சேர்|பொருத்து|இன்ஸ்டன்ட்டா|கிரியேட்|பண்ணி|ஒரு|இதுல|கூட)/g,
      ' '
    )
    .replace(/[.,!?]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length >= 2 && !/^(box|square|sphere|cylinder|cone|pyramid|torus|line|pipe|3d)$/i.test(cleaned)) {
    return {
      hostQuery,
      componentQuery: cleaned,
      customName: titleCaseLabel(cleaned),
    };
  }

  return null;
}

/**
 * Creates a brand-new Blender-style CAD component snapped cleanly to either
 * the currently selected anchor part's edge/surface or the active model's outer rail.
 */
export function createCustomPartForModel(params: {
  templateIdOrQuery: string;
  model: BlueprintModel;
  anchorPart?: BlueprintPart | null;
  customName?: string;
  now?: number;
}): BlueprintPart {
  const template = resolveTemplateByQuery(params.templateIdOrQuery);
  const existingCount = params.model.parts.filter(
    (p) => p.shape === template.shape
  ).length;
  const suffix = existingCount + 1;
  const stamp = (params.now ?? Date.now()).toString(36).slice(-4);
  const id = `cad-${template.id}-${suffix}-${stamp}`;

  const anchor = params.anchorPart ?? params.model.parts[0] ?? null;
  let pos: Vec3Tuple = [0, 0.55, 0.35];
  let rot: Vec3Tuple = [0, 0, 0];
  let explodeOffset: Vec3Tuple = [0, 1.25, 0.55];

  if (anchor) {
    const ax = anchor.position[0];
    const ay = anchor.position[1];
    const az = anchor.position[2];
    const sx = Math.abs(anchor.scale[0]);
    const sy = Math.abs(anchor.scale[1]);
    const sz = Math.abs(anchor.scale[2]);
    const isCarHost = /car|vehicle|sedan|suv|chassis/i.test(
      `${params.model.id} ${params.model.name} ${anchor.name} ${anchor.shape}`
    );

    if (template.shape === 'displayScreen' || template.shape === 'tvPanel') {
      if (isCarHost) {
        // Mount OLED cockpit / roof display visibly centered on the car cabin/dashboard
        pos = [
          Number((ax + sx * 0.08).toFixed(3)),
          Number((ay + sy * 0.58 + template.scale[1] * 0.45).toFixed(3)),
          Number((az + sz * 0.16).toFixed(3)),
        ];
        rot = [-0.14, 0, 0];
        explodeOffset = [0, 1.45, 0.75];
      } else {
        pos = [
          Number(ax.toFixed(3)),
          Number((ay + sy * 0.12).toFixed(3)),
          Number((az + sz * 0.5 + template.scale[2] * 0.65 + 0.06).toFixed(3)),
        ];
        explodeOffset = [0, 0.45, 1.45];
      }
    } else if (template.shape === 'headlight') {
      pos = [
        Number((ax + sx * 0.5 + template.scale[0] * 0.35).toFixed(3)),
        Number((ay + sy * 0.05).toFixed(3)),
        Number((az + (existingCount % 2 === 0 ? 0.36 : -0.36)).toFixed(3)),
      ];
      explodeOffset = [1.4, 0.25, existingCount % 2 === 0 ? 0.6 : -0.6];
    } else if (template.shape === 'spoiler' || template.shape === 'pipe') {
      pos = [
        Number((ax - sx * 0.5 - template.scale[0] * 0.25).toFixed(3)),
        Number((ay + (template.shape === 'spoiler' ? sy * 0.55 : -sy * 0.15)).toFixed(3)),
        Number(az.toFixed(3)),
      ];
      explodeOffset = [-1.45, template.shape === 'spoiler' ? 0.85 : -0.35, 0.2];
    } else if (template.shape === 'bevelHex' || template.id === 'solar-panel') {
      // Top-mounted radar/LiDAR dome or solar array
      pos = [
        Number(ax.toFixed(3)),
        Number((ay + sy * 0.5 + template.scale[1] * 0.55 + 0.08).toFixed(3)),
        Number(az.toFixed(3)),
      ];
      explodeOffset = [0, 1.55, 0.25];
    } else if (template.shape === 'wheel') {
      const side = existingCount % 2 === 0 ? 1 : -1;
      pos = [
        Number((ax + (existingCount < 2 ? 0.65 : -0.65)).toFixed(3)),
        Number((ay - sy * 0.42).toFixed(3)),
        Number((az + side * (sz * 0.52 + template.scale[2] * 0.4)).toFixed(3)),
      ];
      explodeOffset = [0.4, -0.45, side * 1.35];
    } else if (template.shape === 'tactileButton') {
      const sideX = ax + sx * 0.52 + template.scale[0] * 0.4;
      const offsetY = ay + (existingCount % 3) * 0.24 - 0.1;
      pos = [
        Number(sideX.toFixed(3)),
        Number(offsetY.toFixed(3)),
        Number(az.toFixed(3)),
      ];
      explodeOffset = [1.35, 0.25, 0.15];
    } else if (template.shape === 'usbPort') {
      const botY = ay - sy * 0.5;
      pos = [Number(ax.toFixed(3)), Number(botY.toFixed(3)), Number(az.toFixed(3))];
      explodeOffset = [0, -1.35, 0.25];
    } else {
      const angle = (params.model.parts.length * 1.1) % (Math.PI * 2);
      const r = Math.max(0.42, sx * 0.42);
      pos = [
        Number((ax + Math.cos(angle) * r * 0.55).toFixed(3)),
        Number((ay + sy * 0.35 + Math.sin(angle) * 0.18).toFixed(3)),
        Number((az + sz * 0.5 + template.scale[2] * 0.45 + 0.08).toFixed(3)),
      ];
      explodeOffset = [
        Number((Math.cos(angle) * 1.25).toFixed(3)),
        Number((Math.sin(angle) * 0.85 + 0.35).toFixed(3)),
        1.15,
      ];
    }
  }

  const finalLabel =
    params.customName?.trim() ||
    (template.id === 'custom-module' && params.templateIdOrQuery.trim()
      ? titleCaseLabel(params.templateIdOrQuery)
      : `${template.label} ${suffix}`);

  return {
    id,
    name: finalLabel,
    tamilName: finalLabel,
    category: template.category,
    description: `Instant attached ${finalLabel} engineered onto ${params.model.name}.`,
    tamilDescription: `${params.model.name}-இல் இணைக்கப்பட்ட ${finalLabel} பாகம்.`,
    specs: template.specs,
    shape: template.shape,
    position: pos,
    rotation: rot,
    scale: [...template.scale],
    explodeOffset,
    color: template.color,
    metalness: template.metalness,
    roughness: template.roughness,
    emissive: template.emissive ?? '#000000',
    emissiveIntensity: template.emissiveIntensity ?? 0,
    opacity: template.shape === 'windowGlass' ? 0.55 : 1,
    isUserAdded: true,
    textureType: template.textureType ?? 'brushedMetal',
    actionBehavior: template.actionBehavior ?? 'floatPulse',
  };
}

/**
 * Duplicates a part with a small clean CAD offset so the copy is immediately visible.
 */
export function duplicatePartInModel(
  source: BlueprintPart,
  existingParts: BlueprintPart[],
  now = Date.now()
): BlueprintPart {
  const stamp = now.toString(36).slice(-4);
  const copyIdx = existingParts.length + 1;
  return {
    ...source,
    id: `${source.id}-copy-${copyIdx}-${stamp}`,
    name: `${source.name} Copy`,
    tamilName: `${source.tamilName} நகல்`,
    position: [
      Number((source.position[0] + 0.22).toFixed(3)),
      Number((source.position[1] + 0.12).toFixed(3)),
      Number((source.position[2] + 0.08).toFixed(3)),
    ],
    rotation: [...source.rotation],
    scale: [...source.scale],
    explodeOffset: [
      Number((source.explodeOffset[0] + 0.35).toFixed(3)),
      Number((source.explodeOffset[1] + 0.15).toFixed(3)),
      Number(source.explodeOffset[2].toFixed(3)),
    ],
    isUserAdded: true,
  };
}

/**
 * Mirrors a part symmetrically across the X=0 plane (Blender Mirror Modifier behavior).
 */
export function mirrorPartAcrossX(
  source: BlueprintPart,
  existingParts: BlueprintPart[],
  now = Date.now()
): BlueprintPart {
  const stamp = now.toString(36).slice(-4);
  const mirrorX = Math.abs(source.position[0]) < 0.04 ? -0.45 : -source.position[0];
  return {
    ...source,
    id: `${source.id}-mirror-${existingParts.length + 1}-${stamp}`,
    name: `${source.name} (Mirror X)`,
    tamilName: `${source.tamilName} (மிரர்)`,
    position: [
      Number(mirrorX.toFixed(3)),
      source.position[1],
      source.position[2],
    ],
    rotation: [source.rotation[0], -source.rotation[1], -source.rotation[2]],
    scale: [...source.scale],
    explodeOffset: [
      Number((-source.explodeOffset[0] || -1.1).toFixed(3)),
      source.explodeOffset[1],
      source.explodeOffset[2],
    ],
    isUserAdded: true,
  };
}
