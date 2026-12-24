import type {
  DrawnObject3D,
  DrawnPrimitiveChild,
  SemanticMergeMode,
  SmartActionMode,
  SmartActionState,
  StudioBackgroundConfig,
  StudioBackgroundPreset,
  Vec3Tuple,
} from '../types/hololab';

export interface OpenSource3DModelItem {
  id: string;
  name: string;
  category: string;
  source: string;
  license: string;
  format: 'glb';
  url: string;
  keywords: string;
}

export const STUDIO_BACKGROUND_PRESETS: readonly StudioBackgroundConfig[] = [
  {
    preset: 'stark_lab',
    label: 'Stark Holo Lab',
    skyTop: '#060c1a',
    skyBottom: '#0c1b33',
    accentColor: '#38bdf8',
    sceneKind: 'lab',
  },
  {
    preset: 'live_camera',
    label: 'Live Real-Time Camera',
    skyTop: '#000000',
    skyBottom: '#000000',
    accentColor: '#34d399',
    sceneKind: 'lab',
  },
  {
    preset: 'highway_traffic',
    label: 'Highway Road & Traffic',
    skyTop: '#0b132b',
    skyBottom: '#1c2541',
    accentColor: '#f59e0b',
    sceneKind: 'highway_traffic',
    trafficSpeed: 1.0,
  },
  {
    preset: 'indoor_room',
    label: 'Indoor Room Studio',
    skyTop: '#1e293b',
    skyBottom: '#334155',
    accentColor: '#fbbf24',
    sceneKind: 'indoor_room',
  },
  {
    preset: 'city_showroom',
    label: 'Auto Showroom Stage',
    skyTop: '#0f172a',
    skyBottom: '#1e293b',
    accentColor: '#60a5fa',
    sceneKind: 'showroom',
  },
  {
    preset: 'deep_space',
    label: 'Deep Space Orbit',
    skyTop: '#02040a',
    skyBottom: '#0a1026',
    accentColor: '#a78bfa',
    sceneKind: 'space',
  },
  {
    preset: 'ocean_horizon',
    label: 'Ocean Wave Horizon',
    skyTop: '#0c4a6e',
    skyBottom: '#075985',
    accentColor: '#22d3ee',
    sceneKind: 'ocean',
  },
  {
    preset: 'desert_road',
    label: 'Sunset Desert Highway',
    skyTop: '#451a03',
    skyBottom: '#9a3412',
    accentColor: '#fb923c',
    sceneKind: 'desert_road',
    trafficSpeed: 1.15,
  },
] as const;

export const STUDIO_BACKGROUND_OPTIONS: ReadonlyArray<{
  id: StudioBackgroundPreset;
  label: string;
  description: string;
}> = [
  { id: 'live_camera', label: 'Live Real-Time Camera', description: 'Live AR webcam feed behind 3D design' },
  { id: 'highway_traffic', label: 'Highway Road & Traffic', description: 'Moving highway lanes & animated traffic cars' },
  { id: 'indoor_room', label: 'Indoor Room Studio', description: 'Architectural walls, floor & ceiling light' },
  { id: 'city_showroom', label: 'Auto Showroom Stage', description: 'Turntable spotlights & reflective floor' },
  { id: 'deep_space', label: 'Deep Space Orbit', description: '3D starfield & glowing orbital nebula' },
  { id: 'ocean_horizon', label: 'Ocean Wave Horizon', description: 'Animated turquoise ocean waves & sky' },
  { id: 'desert_road', label: 'Sunset Desert Highway', description: 'Warm dusk road & desert canyon dunes' },
  { id: 'stark_lab', label: 'Stark Holo Lab (Default)', description: 'Clean dark engineering grid backdrop' },
];

export function getStudioBackgroundPreset(
  preset: StudioBackgroundPreset
): StudioBackgroundConfig {
  return (
    STUDIO_BACKGROUND_PRESETS.find((b) => b.preset === preset) ??
    STUDIO_BACKGROUND_PRESETS[0]
  );
}

/**
 * Resolves any English or Tamil natural-language simulation background prompt
 * (e.g. "car driving on road with traffic", "கார் போற ரோடு டிராபிக்", "indoor house room")
 * into a rich procedural 3D environment configuration.
 */
export function resolveStudioBackgroundFromPrompt(prompt: string): StudioBackgroundConfig {
  const q = prompt.trim().toLowerCase();
  if (!q) return STUDIO_BACKGROUND_PRESETS[0];

  if (/(live\s*cam|camera|webcam|கேமரா|ரியல்\s*டைம்\s*கேமரா|real\s*time\s*cam)/.test(q)) {
    return {
      ...getStudioBackgroundPreset('live_camera'),
      customPrompt: prompt.trim(),
    };
  }
  if (/(desert|sunset|canyon|பாலைவனம்|சூரிய)/.test(q)) {
    return {
      ...getStudioBackgroundPreset('desert_road'),
      preset: 'custom_ai',
      label: `AI: ${prompt.trim().slice(0, 26)}`,
      customPrompt: prompt.trim(),
    };
  }
  if (/(road|highway|traffic|street|car|drive|driving|lane|ரோடு|டிராபிக்|சாலை|கார்)/.test(q)) {
    return {
      ...getStudioBackgroundPreset('highway_traffic'),
      preset: 'custom_ai',
      label: `AI: ${prompt.trim().slice(0, 26)}`,
      customPrompt: prompt.trim(),
      trafficSpeed: /(fast|race|racing|speed|வேகம்)/.test(q) ? 1.85 : 1.0,
    };
  }
  if (/(room|house|home|ceiling|living|indoor|hall|bedroom|ஹவுஸ்|வீடு|ரூம்)/.test(q)) {
    return {
      ...getStudioBackgroundPreset('indoor_room'),
      preset: 'custom_ai',
      label: `AI: ${prompt.trim().slice(0, 26)}`,
      customPrompt: prompt.trim(),
    };
  }
  if (/(ocean|sea|water|beach|wave|கடல்|தண்ணீர்)/.test(q)) {
    return {
      ...getStudioBackgroundPreset('ocean_horizon'),
      preset: 'custom_ai',
      label: `AI: ${prompt.trim().slice(0, 26)}`,
      customPrompt: prompt.trim(),
    };
  }
  if (/(space|star|orbit|galaxy|planet|moon|விண்வெளி|நட்சத்திரம்)/.test(q)) {
    return {
      ...getStudioBackgroundPreset('deep_space'),
      preset: 'custom_ai',
      label: `AI: ${prompt.trim().slice(0, 26)}`,
      customPrompt: prompt.trim(),
    };
  }
  if (/(showroom|stage|studio|garage|gallery|ஷோரூம்)/.test(q)) {
    return {
      ...getStudioBackgroundPreset('city_showroom'),
      preset: 'custom_ai',
      label: `AI: ${prompt.trim().slice(0, 26)}`,
      customPrompt: prompt.trim(),
    };
  }

  return {
    ...getStudioBackgroundPreset('city_showroom'),
    preset: 'custom_ai',
    label: `AI: ${prompt.trim().slice(0, 26)}`,
    customPrompt: prompt.trim(),
  };
}

export interface SmartActionResolution extends SmartActionState {
  recommendedBackground?: StudioBackgroundPreset;
}

/**
 * Resolves context-aware object actions from English or Tamil user prompts.
 * Examples:
 *  - Fan -> Spin fan blades
 *  - Phone -> Live Reels scroll / Live Gaming display
 *  - Car -> Drive wheels + Highway traffic background
 *  - Motor / Engine -> Rev motor shaft & pistons
 */
export function resolveSmartObjectAction(
  prompt: string,
  activeModelName = ''
): SmartActionResolution {
  const q = prompt.trim().toLowerCase();
  const modelQ = activeModelName.toLowerCase();

  if (/(stop|pause|off|none|நிறுத்து|ஸ்டாப்)/.test(q)) {
    return { mode: 'none', speed: 1, label: 'Action Stopped', prompt };
  }

  const speed = /(fast|turbo|max|high|வேகம்|வேகமா|வேகமாக|ஸ்பீட்)/.test(q)
    ? 2.0
    : /(slow|gentle|மெதுவா|மெதுவாக)/.test(q)
      ? 0.55
      : 1.0;

  if (/(game|gaming|play|arcade|race\s*game|கேமிங்|கேம்)/.test(q)) {
    return {
      mode: 'phone_gaming',
      speed,
      label: 'Live Phone Gaming Display',
      prompt,
    };
  }

  if (/(reel|reels|scroll|video|feed|shorts|instagram|youtube|tiktok|ரீல்ஸ்|ஸ்க்ரோல்|வீடியோ)/.test(q)) {
    return {
      mode: 'phone_reels',
      speed,
      label: 'Live Phone Reels Scroll',
      prompt,
    };
  }

  if (/(fan|blade|propeller|turbine|ஃபேன்|விசிறி|பிளேடு)/.test(q)) {
    return {
      mode: 'fan_spin',
      speed,
      label: 'Fan Blades Spinning',
      prompt,
    };
  }

  if (/(car|drive|driving|wheel|road|traffic|கார்|ஓட்டு|ரோடு)/.test(q)) {
    return {
      mode: 'car_drive',
      speed,
      label: 'Car Driving on Highway',
      prompt,
      recommendedBackground: 'highway_traffic',
    };
  }

  if (/(motor|engine|piston|rpm|rev|மோட்டார்|என்ஜின்)/.test(q)) {
    return {
      mode: 'motor_rev',
      speed,
      label: 'Motor High-RPM Rev',
      prompt,
    };
  }

  if (/(door|open|close|hinge|swing|கதவு|திற)/.test(q)) {
    return {
      mode: 'door_swing',
      speed,
      label: 'Door Hinge Open / Close',
      prompt,
    };
  }

  if (/(hover|float|fly|levitate|பற)/.test(q)) {
    return {
      mode: 'hover_float',
      speed,
      label: 'Anti-Gravity Hover',
      prompt,
    };
  }

  if (/(pulse|glow|neon|energy|லைட்|ஒளி)/.test(q)) {
    return {
      mode: 'pulse_glow',
      speed,
      label: 'Energy Core Pulse',
      prompt,
    };
  }

  if (/(360|rotate|spin|turn|சுத்து|ரொட்டேட்)/.test(q)) {
    if (/(fan|turbine|propeller)/.test(modelQ)) {
      return { mode: 'fan_spin', speed, label: 'Fan Blades Spinning', prompt };
    }
    return { mode: 'orbit_360', speed, label: '360° Showcase Rotation', prompt };
  }

  // Context fallback based on active model name
  if (/(phone|mobile|iphone|smartphone|display)/.test(modelQ)) {
    return { mode: 'phone_reels', speed, label: 'Live Phone Reels Scroll', prompt };
  }
  if (/(fan|turbine)/.test(modelQ)) {
    return { mode: 'fan_spin', speed, label: 'Fan Blades Spinning', prompt };
  }
  if (/(car|vehicle|truck|buggy)/.test(modelQ)) {
    return {
      mode: 'car_drive',
      speed,
      label: 'Car Driving on Highway',
      prompt,
      recommendedBackground: 'highway_traffic',
    };
  }

  return { mode: 'orbit_360', speed, label: '360° Live Action', prompt };
}

export interface SuggestedActionChip {
  mode: SmartActionMode;
  label: string;
  recommendedBackground?: StudioBackgroundPreset;
}

export function getSuggestedActionsForContext(modelName: string): SuggestedActionChip[] {
  const m = modelName.toLowerCase();
  const base: SuggestedActionChip[] = [
    { mode: 'fan_spin', label: 'Fan Spin' },
    { mode: 'phone_reels', label: 'Phone Reels' },
    { mode: 'phone_gaming', label: 'Phone Gaming' },
    { mode: 'car_drive', label: 'Car Drive + Road', recommendedBackground: 'highway_traffic' },
    { mode: 'motor_rev', label: 'Motor Rev' },
    { mode: 'door_swing', label: 'Door Swing' },
    { mode: 'hover_float', label: 'Hover Float' },
    { mode: 'orbit_360', label: '360° Spin' },
  ];

  // Prioritize context-matching actions first
  const score = (chip: SuggestedActionChip): number => {
    if (/(phone|mobile|iphone)/.test(m) && (chip.mode === 'phone_reels' || chip.mode === 'phone_gaming')) return 10;
    if (/(fan|turbine)/.test(m) && chip.mode === 'fan_spin') return 10;
    if (/(car|vehicle|suv|sedan)/.test(m) && (chip.mode === 'car_drive' || chip.mode === 'motor_rev')) return 10;
    if (/(engine|motor)/.test(m) && chip.mode === 'motor_rev') return 10;
    if (/(door|house)/.test(m) && (chip.mode === 'door_swing' || chip.mode === 'fan_spin')) return 10;
    return 0;
  };
  return [...base].sort((a, b) => score(b) - score(a));
}

/**
 * Semantic Architectural / Mechanical Smart Merge Engine:
 * Places a guest object realistically INSIDE or ON a host object:
 *  - Fan inside House -> mounted flush to interior house ceiling + cutaway visibility
 *  - Motor/Engine inside Car -> seated cleanly inside front hood engine bay + cutaway hood
 *  - Display/Screen inside Car -> mounted on interior dashboard cockpit
 *  - Generic Insert Inside / Stack Top / Side-by-Side
 */
export interface SemanticMergeResult {
  mergedObject: DrawnObject3D;
  resolvedMode: Exclude<SemanticMergeMode, 'auto_smart'>;
  summary: string;
}

function round3(v: number): number {
  return Math.round(v * 1000) / 1000;
}

function getEffectiveHalfExtents(obj: DrawnObject3D): Vec3Tuple {
  const u = typeof obj.uniformScale === 'number' && Number.isFinite(obj.uniformScale)
    ? Math.max(0.25, Math.min(3, obj.uniformScale))
    : 1;
  return [
    Math.max(0.2, Math.abs(obj.scale[0]) * u * 0.5),
    Math.max(0.2, Math.abs(obj.scale[1]) * u * 0.5),
    Math.max(0.2, Math.abs(obj.scale[2]) * u * 0.5),
  ];
}

function toChildEntries(
  obj: DrawnObject3D,
  offsetPos: Vec3Tuple,
  scaleMult: number,
  translucentCutaway = false
): DrawnPrimitiveChild[] {
  const u = typeof obj.uniformScale === 'number' && Number.isFinite(obj.uniformScale)
    ? Math.max(0.25, Math.min(3, obj.uniformScale))
    : 1;

  if (obj.shape === 'merged' && obj.children && obj.children.length > 0) {
    return obj.children.map((ch, idx) => ({
      ...ch,
      id: `${ch.id}-sm${idx}`,
      position: [
        round3(offsetPos[0] + ch.position[0] * obj.scale[0] * u * scaleMult),
        round3(offsetPos[1] + ch.position[1] * obj.scale[1] * u * scaleMult),
        round3(offsetPos[2] + ch.position[2] * obj.scale[2] * u * scaleMult),
      ],
      rotation: [
        round3(obj.rotation[0] + ch.rotation[0]),
        round3(obj.rotation[1] + ch.rotation[1]),
        round3(obj.rotation[2] + ch.rotation[2]),
      ],
      scale: [
        round3(ch.scale[0] * obj.scale[0] * u * scaleMult),
        round3(ch.scale[1] * obj.scale[1] * u * scaleMult),
        round3(ch.scale[2] * obj.scale[2] * u * scaleMult),
      ],
      translucentCutaway: ch.translucentCutaway || translucentCutaway,
    }));
  }

  return [
    {
      id: `${obj.id}-sub`,
      shape: obj.shape === 'merged' ? 'box' : obj.shape,
      position: offsetPos,
      rotation: [...obj.rotation] as Vec3Tuple,
      scale: [
        round3(obj.scale[0] * u * scaleMult),
        round3(obj.scale[1] * u * scaleMult),
        round3(obj.scale[2] * u * scaleMult),
      ],
      color: obj.color,
      finish: obj.finish,
      materialPreset: obj.materialPreset,
      holoShader: obj.holoShader,
      emissiveIntensity: obj.emissiveIntensity,
      wireframe: obj.wireframe,
      linePoints: obj.linePoints?.map((p) => [...p] as Vec3Tuple),
      lineRadius: obj.lineRadius,
      image3d: obj.image3d,
      externalModel: obj.externalModel,
      translucentCutaway,
    },
  ];
}

export function detectSemanticMergeRelationship(
  objA: DrawnObject3D,
  objB: DrawnObject3D,
  requestedMode: SemanticMergeMode = 'auto_smart',
  instruction = ''
): {
  host: DrawnObject3D;
  guest: DrawnObject3D;
  resolvedMode: Exclude<SemanticMergeMode, 'auto_smart'>;
} {
  const aName = `${objA.name} ${objA.shape}`.toLowerCase();
  const bName = `${objB.name} ${objB.shape}`.toLowerCase();
  const q = instruction.toLowerCase();

  const isHouse = (s: string) => /(house|home|room|building|gable|roof|arch|ஹவுஸ்|வீடு)/.test(s);
  const isFan = (s: string) => /(fan|turbine|propeller|blade|ஃபேன்|விசிறி)/.test(s);
  const isCar = (s: string) => /(car|vehicle|chassis|truck|sedan|suv|buggy|கார்)/.test(s);
  const isMotor = (s: string) => /(motor|engine|piston|gear|coil|turbo|மோட்டார்|என்ஜின்)/.test(s);
  const isDisplay = (s: string) => /(display|screen|monitor|phone|tv|tablet|hud|டிஸ்ப்ளே)/.test(s);

  // Determine host vs guest semantically so larger/enclosing object is always host
  let host = objA;
  let guest = objB;
  if (
    (isHouse(bName) && !isHouse(aName)) ||
    (isCar(bName) && (isMotor(aName) || isDisplay(aName)))
  ) {
    host = objB;
    guest = objA;
  }

  if (requestedMode !== 'auto_smart') {
    return { host, guest, resolvedMode: requestedMode };
  }

  const hostText = `${host.name} ${host.shape}`.toLowerCase();
  const guestText = `${guest.name} ${guest.shape}`.toLowerCase();

  if (
    /(ceiling|fan.*house|house.*fan|ஹவுஸ்குள்ள.*ஃபேன்|வீட்டுக்குள்ள.*ஃபேன்)/.test(q) ||
    (isHouse(hostText) && isFan(guestText))
  ) {
    return { host, guest, resolvedMode: 'inside_ceiling' };
  }

  if (
    /(engine\s*bay|hood|motor.*car|car.*motor|engine.*car|காருக்குள்ள.*மோட்டார்)/.test(q) ||
    (isCar(hostText) && isMotor(guestText))
  ) {
    return { host, guest, resolvedMode: 'inside_engine_bay' };
  }

  if (
    /(dashboard|cockpit|display.*car|car.*display|கார்.*டிஸ்ப்ளே)/.test(q) ||
    (isCar(hostText) && isDisplay(guestText))
  ) {
    return { host, guest, resolvedMode: 'inside_cockpit' };
  }

  if (/(inside|insert|inner|interior|உள்ள|குள்ள)/.test(q)) {
    return { host, guest, resolvedMode: 'insert_inside' };
  }

  if (/(side|next\s*to|beside|பக்கத்துல)/.test(q)) {
    return { host, guest, resolvedMode: 'side_by_side' };
  }

  return { host, guest, resolvedMode: 'snap_top' };
}

export function performSemanticSmartMerge(
  objA: DrawnObject3D,
  objB: DrawnObject3D,
  requestedMode: SemanticMergeMode = 'auto_smart',
  instruction = ''
): SemanticMergeResult {
  const { host, guest, resolvedMode } = detectSemanticMergeRelationship(
    objA,
    objB,
    requestedMode,
    instruction
  );

  const [hx, hy, hz] = getEffectiveHalfExtents(host);
  const [gx, gy, gz] = getEffectiveHalfExtents(guest);

  let guestOffset: Vec3Tuple = [0, 0, 0];
  let guestScaleMult = 1;
  let cutawayHost = false;
  let summary = `Merged ${guest.name} with ${host.name}`;

  if (resolvedMode === 'inside_ceiling') {
    // Mount fan/fixture cleanly under the interior ceiling of a house/room
    const targetSpan = hx * 0.72;
    guestScaleMult = Math.min(1, Math.max(0.28, targetSpan / Math.max(0.25, gx * 2)));
    const scaledGy = gy * guestScaleMult;
    guestOffset = [0, round3(hy * 0.42 - scaledGy * 0.45), 0];
    cutawayHost = true;
    summary = `Mounted ${guest.name} flush to the interior ceiling inside ${host.name} (cutaway glass shell active)`;
  } else if (resolvedMode === 'inside_engine_bay') {
    // Seat motor/engine inside front hood bay of the car
    const targetSpan = Math.min(hx, hz) * 0.68;
    guestScaleMult = Math.min(1, Math.max(0.26, targetSpan / Math.max(0.25, Math.max(gx, gz) * 2)));
    guestOffset = [0, round3(-hy * 0.08), round3(hz * 0.42)];
    cutawayHost = true;
    summary = `Installed ${guest.name} inside the front engine bay of ${host.name} (translucent cutaway hood)`;
  } else if (resolvedMode === 'inside_cockpit') {
    // Mount display/screen on interior car dashboard
    const targetSpan = hx * 0.46;
    guestScaleMult = Math.min(0.85, Math.max(0.22, targetSpan / Math.max(0.25, gx * 2)));
    guestOffset = [0, round3(hy * 0.14), round3(hz * 0.16)];
    cutawayHost = true;
    summary = `Mounted ${guest.name} inside the cockpit dashboard of ${host.name}`;
  } else if (resolvedMode === 'insert_inside') {
    const hostMin = Math.min(hx, hy, hz);
    const guestMax = Math.max(gx, gy, gz);
    guestScaleMult = Math.min(0.95, Math.max(0.3, (hostMin * 0.72) / Math.max(0.2, guestMax)));
    guestOffset = [0, 0, 0];
    cutawayHost = true;
    summary = `Inserted ${guest.name} cleanly inside ${host.name} with cutaway visibility`;
  } else if (resolvedMode === 'side_by_side') {
    guestOffset = [round3(hx + gx - 0.04), 0, 0];
    summary = `Joined ${guest.name} flush beside ${host.name}`;
  } else {
    // snap_top
    guestOffset = [0, round3(hy + gy - 0.04), 0];
    summary = `Snapped & welded ${guest.name} onto top of ${host.name}`;
  }

  const hostChildren = toChildEntries(host, [0, 0, 0], 1, cutawayHost);
  const guestChildren = toChildEntries(guest, guestOffset, guestScaleMult, false);

  const mergedObject: DrawnObject3D = {
    id: `merged-smart-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: `${host.name} + ${guest.name}`.slice(0, 48),
    shape: 'merged',
    position: [...host.position] as Vec3Tuple,
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    uniformScale: 1,
    color: host.color,
    finish: host.finish,
    materialPreset: host.materialPreset ?? 'none',
    holoShader: host.holoShader ?? 'none',
    emissiveIntensity: host.emissiveIntensity ?? 0.35,
    wireframe: false,
    children: [...hostChildren, ...guestChildren],
    createdAt: Date.now(),
  };

  return { mergedObject, resolvedMode, summary };
}

/**
 * Curated Open-Source CC0 / Khronos Group glTF-Sample-Assets 3D models
 * hosted directly on GitHub for one-click download & import into Stark Studio.
 */
export const OPEN_SOURCE_3D_CATALOG: readonly OpenSource3DModelItem[] = [
  {
    id: 'damaged_helmet',
    name: 'Sci-Fi Damaged Helmet',
    category: 'Armor',
    source: 'Khronos glTF-Sample-Assets (GitHub)',
    license: 'CC-BY 4.0',
    format: 'glb',
    url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/DamagedHelmet/glTF-Binary/DamagedHelmet.glb',
    keywords: 'helmet sci-fi armor visor cyberpunk iron',
  },
  {
    id: 'toy_car',
    name: 'Classic Toy Car',
    category: 'Vehicle',
    source: 'Khronos glTF-Sample-Assets (GitHub)',
    license: 'CC0',
    format: 'glb',
    url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/ToyCar/glTF-Binary/ToyCar.glb',
    keywords: 'car vehicle auto wheels drive',
  },
  {
    id: 'cesium_milk_truck',
    name: 'Delivery Truck',
    category: 'Vehicle',
    source: 'Khronos glTF-Sample-Assets (GitHub)',
    license: 'CC-BY 4.0',
    format: 'glb',
    url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/CesiumMilkTruck/glTF-Binary/CesiumMilkTruck.glb',
    keywords: 'truck car vehicle wheels transport',
  },
  {
    id: 'boombox',
    name: 'Retro BoomBox Speaker',
    category: 'Electronics',
    source: 'Khronos glTF-Sample-Assets (GitHub)',
    license: 'CC0',
    format: 'glb',
    url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/BoomBox/glTF-Binary/BoomBox.glb',
    keywords: 'speaker audio music radio electronics boombox',
  },
  {
    id: 'antique_camera',
    name: 'Vintage Reflex Camera',
    category: 'Electronics',
    source: 'Khronos glTF-Sample-Assets (GitHub)',
    license: 'CC0',
    format: 'glb',
    url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/AntiqueCamera/glTF-Binary/AntiqueCamera.glb',
    keywords: 'camera lens photo optics vintage',
  },
  {
    id: 'lantern',
    name: 'Brass Field Lantern',
    category: 'Architecture',
    source: 'Khronos glTF-Sample-Assets (GitHub)',
    license: 'CC0',
    format: 'glb',
    url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/Lantern/glTF-Binary/Lantern.glb',
    keywords: 'lamp lantern light fixture house room',
  },
  {
    id: 'sheen_chair',
    name: 'Modern Lounge Chair',
    category: 'Architecture',
    source: 'Khronos glTF-Sample-Assets (GitHub)',
    license: 'CC0',
    format: 'glb',
    url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/SheenChair/glTF-Binary/SheenChair.glb',
    keywords: 'chair furniture house room interior seat',
  },
  {
    id: 'water_bottle',
    name: 'Insulated Bottle',
    category: 'Product',
    source: 'Khronos glTF-Sample-Assets (GitHub)',
    license: 'CC0',
    format: 'glb',
    url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/WaterBottle/glTF-Binary/WaterBottle.glb',
    keywords: 'bottle cylinder product flask drink',
  },
  {
    id: 'duck',
    name: 'Classic Rubber Duck',
    category: 'Organic',
    source: 'Khronos glTF-Sample-Assets (GitHub)',
    license: 'SCEA / Open',
    format: 'glb',
    url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/Duck/glTF-Binary/Duck.glb',
    keywords: 'duck toy animal yellow organic',
  },
  {
    id: 'avocado',
    name: 'Organic Avocado',
    category: 'Organic',
    source: 'Khronos glTF-Sample-Assets (GitHub)',
    license: 'CC0',
    format: 'glb',
    url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/Avocado/glTF-Binary/Avocado.glb',
    keywords: 'avocado fruit organic food nature',
  },
] as const;

export function searchOpenSource3DModels(query: string): OpenSource3DModelItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...OPEN_SOURCE_3D_CATALOG];
  return OPEN_SOURCE_3D_CATALOG.filter(
    (item) =>
      item.name.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.keywords.toLowerCase().includes(q)
  );
}

export function isAllowedOpenSource3DUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const allowedHosts = new Set([
      'raw.githubusercontent.com',
      'cdn.jsdelivr.net',
      'github.com',
      'objects.githubusercontent.com',
    ]);
    return allowedHosts.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}
