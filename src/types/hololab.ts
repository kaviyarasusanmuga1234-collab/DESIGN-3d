export type PartShapeType =
  | 'box'
  | 'roundedPlate'
  | 'cylinder'
  | 'torus'
  | 'sphere'
  | 'cone'
  | 'capsule'
  | 'ring'
  | 'bevelHex'
  | 'phoneFrame'
  | 'cameraArray'
  | 'circuitBoard'
  | 'batteryPack'
  | 'copperCoil'
  | 'turbineFan'
  | 'faceplate'
  | 'helmetCrown'
  | 'gauntletShell'
  | 'pipe'
  | 'carChassis'
  | 'wheel'
  | 'engineBlock'
  | 'bolt'
  | 'nut'
  | 'screw'
  | 'gear'
  | 'brakeDisc'
  | 'spoiler'
  | 'headlight'
  | 'tvPanel'
  | 'displayScreen'
  | 'icChip'
  | 'tactileButton'
  | 'usbPort'
  | 'heatsink'
  | 'speakerModule'
  | 'suspensionStrut'
  | 'windowGlass'
  | 'doorPanel'
  | 'doorFrame'
  | 'doorHinge'
  | 'doorHandle'
  | 'fanBlade'
  | 'wallPanel'
  | 'roofSlope';

export type ModularAssemblyKind = 'car' | 'fan' | 'door' | 'house';

export type BlenderToolId =
  | 'select'
  | 'move'
  | 'rotate'
  | 'scale'
  | 'extrude'
  | 'bevel'
  | 'subdivide'
  | 'mirror'
  | 'array'
  | 'join_snap'
  | 'separate'
  | 'wireframe'
  | 'shade_smooth'
  | 'armature'
  | 'animate';

export type PartAnimationType =
  | 'none'
  | 'spinY'
  | 'spinZ'
  | 'spinX'
  | 'wheelRoll'
  | 'hingeOpen'
  | 'slideX'
  | 'slideY'
  | 'bounce'
  | 'oscillate'
  | 'orbit'
  | 'pulseGlow';

export interface PartAnimationSpec {
  partId: string;
  type: PartAnimationType;
  speed: number;
  amplitude: number;
  active: boolean;
  label: string;
}

export interface AssemblyBuildStatus {
  active: boolean;
  phase: 'idle' | 'creating' | 'assembling' | 'complete';
  createdCount: number;
  totalCount: number;
  currentPartName: string;
  activeTool: BlenderToolId;
  progress: number;
}

export type MaterialFinishId =
  | 'titanium'
  | 'starkGold'
  | 'crimsonAlloy'
  | 'matteCarbon'
  | 'opticalGlass'
  | 'copperCoil'
  | 'pcbEmerald'
  | 'obsidianGlass'
  | 'holoCyan';

export type ObjectActionType = 'idle' | 'activate' | 'scan' | 'assembly';

export type SimulationMode =
  | 'none'
  | 'city_drive'
  | 'airflow'
  | 'damage_test'
  | 'chip_test';

export interface SimulationConfig {
  mode: SimulationMode;
  speedKmh: number;
  stressLevel: number;
  circuitLoad: number;
  thermalOverlay?: boolean;
}

export type RenderMode = 'realistic' | 'hologram';

export type WearAnchorType = 'hand' | 'chest' | 'forearm' | 'head' | 'workbench';

export type Vec3Tuple = [number, number, number];

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface ReferenceImageInput {
  mimeType: string;
  data: string;
  previewUrl?: string;
  fileName?: string;
}

export interface BlueprintPart {
  id: string;
  name: string;
  tamilName: string;
  category: string;
  description: string;
  tamilDescription: string;
  specs: string;
  shape: PartShapeType;
  position: Vec3Tuple;
  rotation: Vec3Tuple;
  scale: Vec3Tuple;
  explodeOffset: Vec3Tuple;
  color: string;
  metalness: number;
  roughness: number;
  emissive?: string;
  emissiveIntensity?: number;
  opacity?: number;
  isUserAdded?: boolean;
  textureType?: 'none' | 'brushedMetal' | 'oledScreen' | 'tvScreen' | 'pcb' | 'carbon';
  actionBehavior?:
    | 'none'
    | 'spinY'
    | 'spinZ'
    | 'pulseGlow'
    | 'hingeOpen'
    | 'floatPulse'
    | 'recoil';
}

export interface BlueprintModel {
  id: string;
  name: string;
  tamilName: string;
  category: string;
  summary: string;
  tamilSummary: string;
  wearAnchor: WearAnchorType;
  defaultScale?: number;
  isAiGenerated?: boolean;
  researchSummary?: string;
  sources?: GroundingSource[];
  parts: BlueprintPart[];
}

export interface PartOverride {
  pbrTextureId?: string;
  color?: string;
  finish?: MaterialFinishId;
  metalness?: number;
  roughness?: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  anisotropy?: number;
  anisotropyRotation?: number;
  bumpScale?: number;
  ior?: number;
  transmission?: number;
  iridescence?: number;
  sheen?: number;
  sheenColor?: string;
  opacity?: number;
  scaleMultiplier?: Vec3Tuple;
  emissive?: string;
  emissiveIntensity?: number;
  shape?: PartShapeType;
  removed?: boolean;
  customOffset?: Vec3Tuple;
  customRotation?: Vec3Tuple;
  bevelAmount?: number;
  subdivideLevel?: number;
  wireframe?: boolean;
  notes?: string;
}

export interface HandLandmark2D {
  x: number;
  y: number;
  z: number;
}

export type HandSignType =
  | 'open_palm'
  | 'point'
  | 'pinch'
  | 'peace'
  | 'fist'
  | 'thumbs_down'
  | 'three_fingers'
  | 'unknown';

export interface HandExtendedFingers {
  thumb: boolean;
  index: boolean;
  middle: boolean;
  ring: boolean;
  pinky: boolean;
}

export interface TrackedHand {
  handedness: 'Left' | 'Right';
  landmarks: HandLandmark2D[];
  palmCenter: { x: number; y: number };
  indexTip: { x: number; y: number };
  thumbTip: { x: number; y: number };
  pinchDistance: number;
  isPinching: boolean;
  isFist: boolean;
  sign?: HandSignType;
  extendedFingers?: HandExtendedFingers;
}

export interface TwoHandGestureSnapshot {
  handCount: number;
  hands: TrackedHand[];
  twoHandDistance: number | null;
  bothPinching: boolean;
  gestureLabel: string;
  tamilGestureLabel: string;
  sculptProgress: number;
}

export type LiveVoiceStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export interface VoiceToolCommand {
  name:
    | 'createObject'
    | 'setExplodeLevel'
    | 'selectOrRemovePart'
    | 'redesignPart'
    | 'triggerAction'
    | 'toggleWearMode'
    | 'setRenderMode'
    | 'switchPresetObject'
    | 'runSimulation'
    | 'addComponentToModel'
    | 'toggleThermalAnalysis'
    | 'voiceEditPart'
    | 'voiceLabAction'
    | 'runBlenderTool'
    | 'buildAndAssembleObject'
    | 'addPartAnimation'
    | 'handDrawAction';
  args: Record<string, unknown>;
}

export type HandDrawShapeFamily =
  | 'pipes'
  | 'circle'
  | 'rectangle'
  | 'triangle'
  | 'polyhedra'
  | 'mechanical'
  | 'architecture'
  | 'aerospace'
  | 'electronics'
  | 'symbols';

export type MeasurementUnit = 'cm' | 'mm' | 'm' | 'in';

export type HandDrawPrimitiveType =
  // 1. Pipes & Tubes (14)
  | 'line3d'
  | 'pipe3d'
  | 'elbowPipe'
  | 'tPipe'
  | 'crossPipe'
  | 'uBendPipe'
  | 'yJunctionPipe'
  | 'sCurvePipe'
  | 'flangedReducer'
  | 'manifoldPipe'
  | 'coilPipe'
  | 'ventDuct'
  | 'hexPipe'
  | 'octPipe'
  // 2. Circle & Curves (12)
  | 'circlePipe'
  | 'circleLine'
  | 'cylinder'
  | 'sphere'
  | 'torus'
  | 'capsule'
  | 'cone'
  | 'hemisphere'
  | 'ellipsoid'
  | 'frustum'
  | 'discRing'
  | 'torusKnot'
  // 3. Rectangle & Structural (12)
  | 'box'
  | 'square'
  | 'rectPipe'
  | 'rectBeam'
  | 'rectFrame'
  | 'chamferCube'
  | 'lBracket'
  | 'uChannel'
  | 'tBeam'
  | 'cPurlin'
  | 'trussBar'
  | 'slottedPlate'
  // 4. Triangle & Prisms (12)
  | 'triPrism'
  | 'triPipe'
  | 'pyramid'
  | 'tetrahedron'
  | 'hexPrism'
  | 'wedgeRamp'
  | 'pentPrism'
  | 'octPrism'
  | 'decPrism'
  | 'pentPyramid'
  | 'hexPyramid'
  | 'bipyramid'
  // 5. Polyhedra & Stars (12)
  | 'octahedron'
  | 'dodecahedron'
  | 'icosahedron'
  | 'geodesicDome'
  | 'rhombicPrism'
  | 'crystalSpire'
  | 'star4'
  | 'star5'
  | 'star6'
  | 'star8'
  | 'diamondGem'
  | 'twistedPrism'
  // 6. Mechanical & Gears (14)
  | 'spurGear'
  | 'bevelGear'
  | 'internalRingGear'
  | 'hexBolt'
  | 'hexNut'
  | 'flatWasher'
  | 'ballBearing'
  | 'coilSpring'
  | 'pistonHead'
  | 'camLobe'
  | 'pulleyWheel'
  | 'flywheel'
  | 'turbineRotor'
  | 'threadedShaft'
  // 7. Architecture & Civil (12)
  | 'archway'
  | 'gothicArch'
  | 'romanColumn'
  | 'staircase'
  | 'spiralStairs'
  | 'domeRoof'
  | 'gableRoof'
  | 'bridgeDeck'
  | 'balustrade'
  | 'windowFrame'
  | 'parapetWall'
  | 'obelisk'
  // 8. Aerospace & Vehicles (12)
  | 'airfoilWing'
  | 'rocketNose'
  | 'thrusterNozzle'
  | 'fuselageTube'
  | 'tailFin'
  | 'propellerBlade'
  | 'radarDish'
  | 'solarPanel'
  | 'alloyWheel'
  | 'spoilerWing'
  | 'rollCage'
  | 'chassisFrame'
  // 9. Electronics & Tech (10)
  | 'microchipIc'
  | 'heatsinkFin'
  | 'capacitorCan'
  | 'ledDiode'
  | 'pcbBoard'
  | 'inductorCoil'
  | 'usbConnector'
  | 'batteryCell'
  | 'antennaMast'
  | 'sensorLens'
  // 10. Symbols & Organic (10)
  | 'heart3d'
  | 'arrow3d'
  | 'plusCross'
  | 'chevron3d'
  | 'crescentMoon'
  | 'shieldCrest'
  | 'hourglass'
  | 'mobiusLoop'
  | 'waveRibbon'
  | 'helixDouble';

export type HandDrawFinishType = 'glossy' | 'matte' | 'metallic' | 'neon';

export type HandDrawMaterialPresetId =
  | 'none'
  | 'carbon_fiber'
  | 'brushed_titanium'
  | 'glowing_neon'
  | 'holo_grid'
  | 'stark_gold'
  | 'holo_crystal';

export type HandDrawHoloShaderId =
  | 'none'
  | 'energy_field'
  | 'pulsing_neon'
  | 'distorted_glass'
  | 'quantum_plasma'
  | 'prism_hologram'
  | 'cyber_scanline';

export type HandDrawPlaneAxis = 'xy' | 'xz' | 'yz';

export type ImageTo3DMode =
  | 'sculpted_relief'
  | 'double_sided_3d'
  | 'extruded_cutout'
  | 'voxel_blocks'
  | 'lithophane';

export interface ImageTo3DData {
  imageDataUrl: string;
  sourceName: string;
  mode: ImageTo3DMode;
  depthScale: number;
  resolution: number;
  invertDepth: boolean;
  removeBackground: boolean;
  bgThreshold: number;
  smoothing: number;
  aspectRatio: number;
  gridCols: number;
  gridRows: number;
  heights: number[];
  mask: number[];
  colorsRgb?: number[];
}

export interface ExternalModelData {
  format: 'glb' | 'gltf' | 'obj' | 'stl';
  fileName: string;
  sourceUrl?: string;
  dataUrl: string;
}

export type StudioBackgroundPreset =
  | 'stark_lab'
  | 'live_camera'
  | 'highway_traffic'
  | 'city_showroom'
  | 'indoor_room'
  | 'deep_space'
  | 'ocean_horizon'
  | 'desert_road'
  | 'custom_ai';

export interface StudioBackgroundConfig {
  preset: StudioBackgroundPreset;
  label: string;
  customPrompt?: string;
  skyTop: string;
  skyBottom: string;
  accentColor: string;
  sceneKind: 'lab' | 'highway_traffic' | 'indoor_room' | 'showroom' | 'space' | 'ocean' | 'desert_road';
  trafficSpeed?: number;
}

export type SmartActionMode =
  | 'none'
  | 'fan_spin'
  | 'phone_reels'
  | 'phone_gaming'
  | 'phone_lights_blink'
  | 'car_drive'
  | 'car_door_open'
  | 'car_lights_blink'
  | 'motor_rev'
  | 'door_swing'
  | 'hover_float'
  | 'orbit_360'
  | 'pulse_glow';

export interface SmartActionState {
  mode: SmartActionMode;
  speed: number;
  label: string;
  prompt?: string;
}

export type SemanticMergeMode =
  | 'auto_smart'
  | 'inside_ceiling'
  | 'inside_engine_bay'
  | 'inside_cockpit'
  | 'insert_inside'
  | 'snap_top'
  | 'side_by_side';

export interface CornerDeform {
  dx: number;
  dy: number;
  dz: number;
  bendDeg: number;
  chamfer: number;
  roundness?: number;
}

export type CornerDeformTuple = [
  CornerDeform,
  CornerDeform,
  CornerDeform,
  CornerDeform,
];

export type PcbBoardVariant = 'esp32' | 'arduino' | 'rpi5' | 'stm32' | 'custom';

export interface DrawnPrimitiveChild {
  id: string;
  name?: string;
  shape: HandDrawPrimitiveType | 'image3d' | 'externalModel';
  position: Vec3Tuple;
  rotation: Vec3Tuple;
  scale: Vec3Tuple;
  color: string;
  finish: HandDrawFinishType;
  pbrTextureId?: string;
  materialPreset?: HandDrawMaterialPresetId;
  holoShader?: HandDrawHoloShaderId;
  emissiveIntensity?: number;
  wireframe?: boolean;
  linePoints?: Vec3Tuple[];
  lineRadius?: number;
  pcbVariant?: PcbBoardVariant;
  showProGrid?: boolean;
  image3d?: ImageTo3DData;
  externalModel?: ExternalModelData;
  translucentCutaway?: boolean;
}

export interface DrawnObject3D {
  id: string;
  name: string;
  shape: HandDrawPrimitiveType | 'merged' | 'image3d' | 'externalModel';
  position: Vec3Tuple;
  rotation: Vec3Tuple;
  scale: Vec3Tuple;
  uniformScale?: number;
  color: string;
  finish: HandDrawFinishType;
  pbrTextureId?: string;
  materialPreset?: HandDrawMaterialPresetId;
  holoShader?: HandDrawHoloShaderId;
  emissiveIntensity?: number;
  wireframe?: boolean;
  linePoints?: Vec3Tuple[];
  lineRadius?: number;
  bendAngleDeg?: number;
  bendAxis?: 'y' | 'x';
  cornerDeforms?: CornerDeformTuple;
  surfaceText?: string;
  surfaceTextColor?: string;
  surfaceTextScale?: number;
  showProGrid?: boolean;
  pcbVariant?: PcbBoardVariant;
  circuitPin?: string;
  image3d?: ImageTo3DData;
  externalModel?: ExternalModelData;
  children?: DrawnPrimitiveChild[];
  mergedChildren?: DrawnObject3D[];
  rigAction?: 'idle' | 'run' | 'jump' | 'fly' | 'wave' | 'tpose';
  showSkeleton?: boolean;
  archetype?:
    | 'iron_man'
    | 'humanoid'
    | 'tire'
    | 'car'
    | 'lorry'
    | 'house'
    | 'vehicle'
    | 'mechanical'
    | 'object';
  roofSeparated?: boolean;
  hasInteriorFan?: boolean;
  fanSpinSpeed?: number;
  sharpEdges?: boolean;
  smartAction?: SmartActionState;
  sources?: GroundingSource[];
  createdAt: number;
}

export interface ScreenPoint2D {
  x: number;
  y: number;
}

export interface SelectedObjectScreenBounds {
  targetType: 'drawn' | 'part' | 'model';
  targetId: string;
  name: string;
  visible: boolean;
  corners: [ScreenPoint2D, ScreenPoint2D, ScreenPoint2D, ScreenPoint2D];
  center: ScreenPoint2D;
  widthPx: number;
  heightPx: number;
}

export interface CameraScanSubPartSpec {
  name: string;
  tamilName?: string;
  shape: HandDrawPrimitiveType;
  position: Vec3Tuple;
  rotation: Vec3Tuple;
  scale: Vec3Tuple;
  color: string;
  finish: HandDrawFinishType;
}

export interface CameraScanCandidate {
  id: string;
  label: string;
  name?: string;
  tamilName?: string;
  category: string;
  confidence: number;
  bboxNormalized: [number, number, number, number];
  aspectRatio3D: Vec3Tuple;
  primaryColor: string;
  secondaryColor: string;
  finish: HandDrawFinishType;
  description: string;
  subParts?: CameraScanSubPartSpec[];
}

export interface LocalSavedModelEntry {
  id: string;
  name: string;
  kind: 'hand_draw' | 'lab_model' | 'combined';
  savedAt: number;
  objectCount: number;
  drawnObjects: DrawnObject3D[];
  blueprintModel?: BlueprintModel;
  partOverrides?: Record<string, PartOverride>;
}

export interface CameraPose {
  position: Vec3Tuple;
  target: Vec3Tuple;
  modelRotation: Vec3Tuple;
}

export interface GallerySnapshot {
  id: string;
  imageDataUrl: string;
  modelId: string;
  modelName: string;
  partId: string;
  partName: string;
  explodeLevel: number;
  renderMode: RenderMode;
  partOverrides: Record<string, PartOverride>;
  cameraPose: CameraPose;
  createdAt: number;
}
