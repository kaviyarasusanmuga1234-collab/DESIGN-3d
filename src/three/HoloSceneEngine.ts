import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import type {
  AssemblyBuildStatus,
  BlueprintModel,
  BlueprintPart,
  DrawnObject3D,
  HandDrawPlaneAxis,
  HandDrawPrimitiveType,
  MeasurementUnit,
  ObjectActionType,
  PartAnimationSpec,
  PartOverride,
  RenderMode,
  SimulationConfig,
  SmartActionState,
  StudioBackgroundConfig,
  TwoHandGestureSnapshot,
  Vec3Tuple,
} from '../types/hololab';
import {
  evaluateTwoFingerTapGesture,
  simplify3DStrokePoints,
  snapPointToPrimaryAxis,
} from '../utils/handDrawLogic';
import { HandDrawSceneManager } from './handDrawVisuals';
import {
  LivePhoneScreenAnimator,
  StudioEnvironmentManager,
} from './studioEnvironments';
import {
  stepGameDrivePose,
  type GameDriveInput,
  type GameDrivePose,
} from '../utils/electronicsLabLogic';
import {
  computeOverallAssemblyStatus,
  computePartAssemblyPose,
} from '../utils/blenderAssemblyLogic';
import {
  computePartEffectiveScale,
  computePartTargetPosition,
} from '../utils/blueprintLogic';
import {
  createGravityBodyFromPart,
  extractHandForceEmitters,
  stepGravityBodies,
  type CollisionContactEvent,
  type GravityPartBody,
} from '../utils/gravityPhysicsLogic';
import {
  computeSimulationTelemetry,
  DEFAULT_SIMULATION_CONFIG,
} from '../utils/simulationLogic';
import {
  computeComponentStressAnalysis,
  DEFAULT_COMPONENT_STRESS_CONFIG,
  type ComponentStressConfig,
} from '../utils/componentStressLogic';
import {
  classifyPartAcousticMaterial,
  resolveCollisionSoundClass,
  type AcousticMaterialType,
  type CollisionSoundClass,
} from '../utils/collisionAudioLogic';
import {
  createCollisionMetricsTracker,
  EMPTY_COLLISION_METRICS,
  recordCollisionSample,
  resetCollisionMetricsTracker,
  stepCollisionMetrics,
  type CollisionImpactMetrics,
  type CollisionMetricsTracker,
} from '../utils/collisionMetricsLogic';
import { haveSameSelectionSet } from '../utils/bulkSelectionLogic';
import { shouldShowExplodedHoverLabel } from '../utils/partLabelLogic';
import { createProceduralTexturePack, type ProceduralTexturePack } from './proceduralTextures';
import { buildPartGroup, disposeObject3D } from './geometryBuilder';
import { HoloSimulationVisuals } from './simulationVisuals';
import { StressHeatmapVisuals } from './stressHeatmapVisuals';
import { computeThermalAnalysis } from '../utils/thermalAnalysisLogic';
import {
  createThermalShaderMaterial,
  ThermalHotspotAuraVisuals,
  type ThermalHotspotVisualInput,
  type ThermalShaderUniforms,
} from './thermalShader';
import { logLabError } from '../utils/labErrorLogger';
import {
  applyTwoFingerRotationToEuler,
  clampVec3Offset,
  computeCameraPlaneDragDelta,
  computeTwoFingerTouchDelta,
  computeTwoFingerWheelAction,
  resolveMouseToolCanvasMode,
  resolveTwoFingerSwipeTarget,
  resolveUnifiedDragTarget,
  type TouchPoint2D,
} from '../utils/unifiedViewportControlsLogic';
import {
  applyScaleStepClamped,
  computeHandScaleFromDrag,
  computeSideRotateStepEuler,
  type HandSubMode,
  type RotateSideDirection,
} from '../utils/handAndGizmoLogic';

export interface HoverAnchorProjection {
  partId: string;
  x: number;
  y: number;
  visible: boolean;
  dynamicExplode: number;
}

export interface PartCollisionDetail {
  partAId: string;
  partBId: string;
  materialA: AcousticMaterialType;
  materialB: AcousticMaterialType;
  soundClass: CollisionSoundClass;
  impactSpeed: number;
  impulse: number;
  forceN: number;
  massA: number;
  massB: number;
  totalCollisions: number;
}

export interface HoloSceneCallbacks {
  onSelectPart: (partId: string | null, additive?: boolean) => void;
  onSelectDrawnObject?: (drawnId: string | null, additive?: boolean) => void;
  onCenterDrawnObject?: (drawnId: string) => void;
  onDragMovePart?: (partId: string, customOffset: Vec3Tuple, isFinal?: boolean) => void;
  onDragMoveDrawnObject?: (drawnId: string, position: Vec3Tuple, isFinal?: boolean) => void;
  onRotatePart?: (partId: string, customRotation: Vec3Tuple, isFinal?: boolean) => void;
  onRotateDrawnObject?: (drawnId: string, rotation: Vec3Tuple, isFinal?: boolean) => void;
  onScalePart?: (partId: string, scaleMultiplier: Vec3Tuple, isFinal?: boolean) => void;
  onScaleDrawnObject?: (drawnId: string, uniformScale: number, isFinal?: boolean) => void;
  onToggleDetachPartByMouse?: (partId: string) => void;
  onApplyCanvasToolClick?: (
    tool: string,
    hitDrawnId: string | null,
    hitPartId: string | null
  ) => void;
  onCommitDrawnLine?: (points: Vec3Tuple[]) => void;
  onCommitDrawnShapeSpan?: (
    shape: Exclude<HandDrawPrimitiveType, 'line3d'>,
    start: Vec3Tuple,
    end: Vec3Tuple
  ) => void;
  onHoverPart?: (partId: string | null) => void;
  onHoverAnchorUpdate?: (projection: HoverAnchorProjection | null) => void;
  onSelectedBoundsProject?: (bounds: import('../types/hololab').SelectedObjectScreenBounds | null) => void;
  onPartCollision?: (detail: PartCollisionDetail) => void;
  onCollisionMetrics?: (metrics: CollisionImpactMetrics) => void;
  onAssemblyBuildStatus?: (status: AssemblyBuildStatus) => void;
  onEngineError?: (message: string) => void;
}

interface CollisionImpactRing {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  age: number;
  maxAge: number;
  active: boolean;
}

interface PartRuntimeEntry {
  partId: string;
  part: BlueprintPart;
  group: THREE.Group;
  currentPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  baseRot: THREE.Euler;
  currentScale: THREE.Vector3;
  targetScale: THREE.Vector3;
}

// Reusable scratch objects outside render loop (zero GC allocation per frame)
const _rayMouse = new THREE.Vector2();
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _box3 = new THREE.Box3();
const _boxSize = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 0, 1);
const _impactNormal = new THREE.Vector3();
const _stressColor = new THREE.Color();
const _thermalHotspotPos = [
  new THREE.Vector3(),
  new THREE.Vector3(),
  new THREE.Vector3(),
  new THREE.Vector3(),
];
const _thermalHotspotIntensities = [0, 0, 0, 0];
const _projBox = new THREE.Box3();
const _projCorners = [
  new THREE.Vector3(),
  new THREE.Vector3(),
  new THREE.Vector3(),
  new THREE.Vector3(),
  new THREE.Vector3(),
  new THREE.Vector3(),
  new THREE.Vector3(),
  new THREE.Vector3(),
];

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class HoloSceneEngine {
  private container: HTMLElement;
  private callbacks: HoloSceneCallbacks;
  private isSoftwareGl: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private textures: ProceduralTexturePack;
  private raycaster = new THREE.Raycaster();
  private lastTickTime = performance.now();
  private startTime = performance.now();

  private modelRoot = new THREE.Group();
  private workbenchGroup = new THREE.Group();
  private wearRigGroup = new THREE.Group();
  private handEnergyGroup = new THREE.Group();
  private scanPlaneMesh: THREE.Mesh;
  private outerHoloRing!: THREE.Mesh;
  private innerHoloRing!: THREE.Mesh;
  private handLeftOrb!: THREE.Mesh;
  private handRightOrb!: THREE.Mesh;
  private handBeamLine!: THREE.Line;
  private particlePoints!: THREE.Points;

  private currentModel: BlueprintModel | null = null;
  private partLookup = new Map<string, BlueprintPart>();
  private partOverrides: Record<string, PartOverride> = {};
  private partEntries = new Map<string, PartRuntimeEntry>();
  private interactableMeshes: THREE.Object3D[] = [];

  private explodeLevel = 0;
  private selectedPartId: string | null = null;
  private selectedPartIds: string[] = [];
  private selectedPartIdSet = new Set<string>();
  private hoveredPartId: string | null = null;
  private activeAction: ObjectActionType = 'idle';
  private renderMode: RenderMode = 'realistic';
  private autoRotateEnabled = true;
  private designLocked = false;
  private multiTouchPrev: { cx: number; cy: number; spread: number; angle: number; count: number } | null = null;
  private lastProjectedBoundsKey = '';
  private wearMode = false;
  private gravityPhysics = false;
  private showRigSkeleton = false;
  private cameraTransparentBg = false;
  private handOrbitVelX = 0;
  private handOrbitVelY = 0;
  private latestHandSnapshot: TwoHandGestureSnapshot | null = null;
  private gravityBodies = new Map<string, GravityPartBody>();
  private gravityAnchors = new Map<string, [number, number, number]>();
  private collisionImpactGroup = new THREE.Group();
  private collisionImpactPool: CollisionImpactRing[] = [];
  private collisionCount = 0;
  private collisionTracker: CollisionMetricsTracker = createCollisionMetricsTracker();
  private lastMetricsEmitTime = 0;
  private lastEmittedMetricsKey = '';
  private rigSkeletonGroup = new THREE.Group();
  private rigJointMeshes: THREE.Mesh[] = [];
  private rigBoneLines: THREE.LineSegments | null = null;
  private simulationVisuals!: HoloSimulationVisuals;
  private simulationConfig: SimulationConfig = { ...DEFAULT_SIMULATION_CONFIG };
  private stressVisuals!: StressHeatmapVisuals;
  private thermalAuraVisuals!: ThermalHotspotAuraVisuals;
  private thermalShaderActive = false;
  private thermalMaterials = new Map<string, THREE.ShaderMaterial>();
  private componentStressConfig: ComponentStressConfig = {
    ...DEFAULT_COMPONENT_STRESS_CONFIG,
  };
  private lastDamageSparkTime = 0;

  private frameId = 0;
  private disposed = false;
  private contextLost = false;
  private consecutiveTickErrors = 0;
  private lastHoverRaycast = 0;
  private lastHoverAnchorActive = false;
  private pointerDownPos = { x: 0, y: 0 };
  private actionElapsed = 0;
  private customAnimations: Record<string, PartAnimationSpec> = {};
  private animationsPlaying = true;
  private assemblyBuild = {
    active: false,
    startedAtMs: 0,
    revealStepSec: 0.14,
    snapDurationSec: 0.55,
    lastEmittedKey: '',
  };

  // Hand Draw 3D Studio State
  private handDrawManager!: HandDrawSceneManager;
  private studioEnvironment!: StudioEnvironmentManager;
  private phoneScreenAnimator!: LivePhoneScreenAnimator;
  private smartActionState: SmartActionState = { mode: 'none', speed: 1, label: '' };
  private studioBackgroundKind: StudioBackgroundConfig['sceneKind'] = 'lab';
  private modelUserOffset = new THREE.Vector3(0, 0, 0);
  private modelUserRotation = new THREE.Euler(0, 0, 0);
  private modelUserScale = 1.0;
  private gameDriveActive = false;
  private gameDriveInput: GameDriveInput = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    boost: false,
  };
  private gameDrivePose: GameDrivePose = {
    x: 0,
    y: 0,
    z: 0,
    yawRad: 0,
    speed: 0,
    wheelSpinRad: 0,
  };
  private screenOriginalMaps = new Map<THREE.Mesh, THREE.Texture | null>();
  private handDrawConfig: {
    open: boolean;
    pointerDrawArmed: boolean;
    activeTool: HandDrawPrimitiveType;
    drawColor: string;
    lineRadius: number;
    planeAxis: HandDrawPlaneAxis;
    planeDepth: number;
    axisSnapEnabled: boolean;
  } = {
    open: false,
    pointerDrawArmed: false,
    activeTool: 'line3d',
    drawColor: '#38bdf8',
    lineRadius: 0.055,
    planeAxis: 'xy',
    planeDepth: 0.6,
    axisSnapEnabled: false,
  };
  private activeStrokePoints: Vec3Tuple[] = [];
  private secondaryStrokePoints: Vec3Tuple[] = [];
  private activeShapeStart: Vec3Tuple | null = null;
  private activeTwoHandSpan: [Vec3Tuple, Vec3Tuple] | null = null;
  private isPointerDrawing = false;
  private isHandDrawing = false;
  private isDualHandDrawing = false;
  private activeTouchStarts = new Map<number, { x: number; y: number; time: number }>();
  private twoFingerTapCandidate: {
    active: boolean;
    startedAt: number;
    maxMovePx: number;
    points: Array<{ x: number; y: number }>;
  } | null = null;
  private activeTouchPointers = new Map<number, { x: number; y: number; time: number }>();
  private pointerTwoFingerCandidate: {
    active: boolean;
    startedAt: number;
    maxMovePx: number;
    points: Array<{ x: number; y: number }>;
  } | null = null;
  private lastTwoFingerCenterAt = 0;
  private rightButtonDownAt = 0;
  private suppressNextContextMenu = false;
  private liveCameraBackground = false;
  private selectedDrawnIds: string[] = [];
  private activeMouseTool = 'move';
  private handSubMode: HandSubMode = 'move';
  private unifiedDragState:
    | {
        pointerId: number;
        mode: 'move' | 'rotate' | 'scale' | 'orbit';
        kind: 'drawn' | 'part' | 'model' | 'scene';
        targetId: string | null;
        startClientX: number;
        startClientY: number;
        lastClientX: number;
        lastClientY: number;
        moved: boolean;
        distanceToTarget: number;
        currentOffset: Vec3Tuple;
        currentRotation: Vec3Tuple;
        initialScale: number;
        currentScale: number;
      }
    | null = null;
  private rightDragOrbitState:
    | {
        pointerId: number;
        lastClientX: number;
        lastClientY: number;
        moved: boolean;
      }
    | null = null;
  private twoFingerTouchPrev: [TouchPoint2D, TouchPoint2D] | null = null;

  constructor(container: HTMLElement, callbacks: HoloSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050a14);
    this.scene.fog = new THREE.FogExp2(0x050a14, 0.015);

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 180);
    this.camera.position.set(4.4, 2.35, 5.9);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    // Studio PBR Environment Reflections (on every device so metallics stay luminous)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.textures = createProceduralTexturePack(
      this.renderer.capabilities.getMaxAnisotropy()
    );

    // Unified Viewport Controls:
    // - 1-finger touch / left-click drag moves the grabbed/selected object, part, or active model.
    // - 2-finger scroll (wheel) or 2-finger touch drag rotates (orbits) the 3D camera.
    // Lock OrbitControls built-in 1-finger/wheel gestures so our unified controller owns all input.
    this.renderer.domElement.style.touchAction = 'none';
    this.renderer.domElement.dataset.controlMode = 'unified';
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.enableRotate = false;
    this.controls.enableZoom = false;
    this.controls.enablePan = false;
    this.controls.minDistance = 1.6;
    this.controls.maxDistance = 32.0;
    this.controls.maxPolarAngle = Math.PI * 0.495;
    this.controls.target.set(-0.35, 0.25, 0);
    this.syncCanvasTelemetryAttrs();

    // Setup Lights, Expanded Workbench Arena, Simulations, Wear Rig, Scan Plane, and Hand Cursors
    this.setupLighting();
    this.setupWorkbench();
    this.simulationVisuals = new HoloSimulationVisuals(-1.75);
    this.scene.add(this.simulationVisuals.rootGroup);
    this.setupWearRig();
    this.setupHandEnergyVisuals();

    // Holographic vertical diagnostic scan plane
    const scanGeo = new THREE.RingGeometry(0.15, 3.2, 56);
    const scanMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.scanPlaneMesh = new THREE.Mesh(scanGeo, scanMat);
    this.scanPlaneMesh.rotation.x = -Math.PI / 2;
    this.scanPlaneMesh.visible = false;
    this.scene.add(this.scanPlaneMesh);

    this.modelRoot.position.set(0, 0.58, 0);
    this.scene.add(this.modelRoot);
    this.setupCollisionImpactPool();
    this.modelRoot.add(this.collisionImpactGroup);
    this.rigSkeletonGroup.visible = false;
    this.modelRoot.add(this.rigSkeletonGroup);
    this.stressVisuals = new StressHeatmapVisuals();
    this.scene.add(this.stressVisuals.rootGroup);
    this.thermalAuraVisuals = new ThermalHotspotAuraVisuals(4);
    this.scene.add(this.thermalAuraVisuals.group);
    this.handDrawManager = new HandDrawSceneManager(
      this.renderer.capabilities.getMaxAnisotropy()
    );
    this.scene.add(this.handDrawManager.rootGroup);
    this.studioEnvironment = new StudioEnvironmentManager();
    this.scene.add(this.studioEnvironment.rootGroup);
    this.phoneScreenAnimator = new LivePhoneScreenAnimator();

    this.bindEvents();
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.tick();
  }

  private setupLighting(): void {
    // Cool sky / deep obsidian ground hemisphere fill
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.95);
    this.scene.add(hemi);

    // Warm key directional light for crisp metallic contrast
    const key = new THREE.DirectionalLight(0xfff1d6, 2.3);
    key.position.set(4.5, 6.5, 5.0);
    if (!this.isSoftwareGl) {
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.near = 1;
      key.shadow.camera.far = 20;
      key.shadow.camera.left = -4;
      key.shadow.camera.right = 4;
      key.shadow.camera.top = 4;
      key.shadow.camera.bottom = -4;
      key.shadow.bias = -0.0005;
      key.shadow.normalBias = 0.02;
    }
    this.scene.add(key);

    // Stark cyan holographic rim backlight
    const rim = new THREE.DirectionalLight(0x38bdf8, 1.35);
    rim.position.set(-4.5, 2.5, -4.5);
    this.scene.add(rim);

    // Warm gold accent fill from opposite flank
    const goldFill = new THREE.PointLight(0xf59e0b, 1.6, 12);
    goldFill.position.set(3.2, -0.5, -2.5);
    this.scene.add(goldFill);

    // Subtle holographic under-projection light from workbench
    const holoUp = new THREE.PointLight(0x0ea5e9, 1.8, 8);
    holoUp.position.set(0, -1.65, 0);
    this.scene.add(holoUp);
  }

  private setupWorkbench(): void {
    const floorY = -1.75;

    // Keep detached dummy ring references so the render loop can update rotation safely without rendering a round floor surface
    this.outerHoloRing = new THREE.Mesh();
    this.outerHoloRing.visible = false;
    this.innerHoloRing = new THREE.Mesh();
    this.innerHoloRing.visible = false;

    // Wide ambient holographic dust particles across the expanded 14m lab volume
    const count = 160;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 2.4 + Math.random() * 12.5;
      const theta = Math.random() * Math.PI * 2;
      positions[i * 3] = Math.cos(theta) * r;
      positions[i * 3 + 1] = floorY + 0.4 + Math.random() * 7.2;
      positions[i * 3 + 2] = Math.sin(theta) * r;
    }
    const ptGeo = new THREE.BufferGeometry();
    ptGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const ptMat = new THREE.PointsMaterial({
      color: 0x7dd3fc,
      size: 0.04,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    this.particlePoints = new THREE.Points(ptGeo, ptMat);
    this.workbenchGroup.add(this.particlePoints);

    this.scene.add(this.workbenchGroup);
  }

  private setupWearRig(): void {
    // Translucent holographic Iron Man calibration harness shown in Wear Mode
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.34,
      wireframe: true,
    });
    const torsoRing = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.02, 8, 36), ringMat);
    torsoRing.position.set(0, 0.25, -0.35);
    this.wearRigGroup.add(torsoRing);

    const targetArc = new THREE.Mesh(
      new THREE.TorusGeometry(1.92, 0.014, 8, 48, Math.PI * 1.4),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.46,
      })
    );
    targetArc.position.set(0, 0.25, -0.35);
    this.wearRigGroup.add(targetArc);

    this.wearRigGroup.visible = false;
    this.scene.add(this.wearRigGroup);
  }

  private setupHandEnergyVisuals(): void {
    const orbGeo = new THREE.SphereGeometry(0.11, 16, 16);
    const orbMatL = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.78,
    });
    const orbMatR = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.78,
    });
    this.handLeftOrb = new THREE.Mesh(orbGeo, orbMatL);
    this.handRightOrb = new THREE.Mesh(orbGeo, orbMatR);
    this.handLeftOrb.visible = false;
    this.handRightOrb.visible = false;

    const beamGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-1, 0, 0),
      new THREE.Vector3(1, 0, 0),
    ]);
    const beamMat = new THREE.LineBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.85,
    });
    this.handBeamLine = new THREE.Line(beamGeo, beamMat);
    this.handBeamLine.visible = false;

    this.handEnergyGroup.add(this.handLeftOrb, this.handRightOrb, this.handBeamLine);
    this.scene.add(this.handEnergyGroup);
  }

  private setupCollisionImpactPool(): void {
    const ringGeo = new THREE.RingGeometry(0.14, 0.21, 24);
    for (let i = 0; i < 10; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x38bdf8 : 0xf59e0b,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.visible = false;
      this.collisionImpactGroup.add(mesh);
      this.collisionImpactPool.push({
        mesh,
        material: mat,
        age: 0,
        maxAge: 0.34,
        active: false,
      });
    }
  }

  private getSoundClassRingColor(soundClass: CollisionSoundClass): number {
    switch (soundClass) {
      case 'metallic_clink':
        return 0x7dd3fc;
      case 'glass_chime':
        return 0xe0f2fe;
      case 'carbon_clack':
        return 0xf59e0b;
      case 'plastic_thud':
        return 0x94a3b8;
      case 'composite_knock':
        return 0x38bdf8;
    }
  }

  private spawnCollisionImpact(
    event: CollisionContactEvent,
    colorHex = 0x38bdf8
  ): void {
    let slot = this.collisionImpactPool.find((r) => !r.active);
    if (!slot) {
      slot = this.collisionImpactPool.reduce((oldest, cur) =>
        cur.age > oldest.age ? cur : oldest
      );
    }
    slot.active = true;
    slot.age = 0;
    slot.maxAge = 0.32;
    slot.mesh.visible = true;
    slot.mesh.position.set(
      event.contactPoint[0],
      event.contactPoint[1],
      event.contactPoint[2]
    );
    _impactNormal.set(event.normal[0], event.normal[1], event.normal[2]).normalize();
    slot.mesh.quaternion.setFromUnitVectors(_upAxis, _impactNormal);
    slot.mesh.scale.setScalar(0.35);
    slot.material.color.setHex(colorHex);
    slot.material.opacity = Math.min(0.95, 0.45 + event.impactSpeed * 0.28);
  }

  private updateCollisionImpacts(dt: number): void {
    for (const ring of this.collisionImpactPool) {
      if (!ring.active) continue;
      ring.age += dt;
      const t = ring.age / ring.maxAge;
      if (t >= 1) {
        ring.active = false;
        ring.mesh.visible = false;
        ring.material.opacity = 0;
        continue;
      }
      const easeOut = 1 - (1 - t) * (1 - t);
      ring.mesh.scale.setScalar(0.35 + easeOut * 1.45);
      ring.material.opacity = (1 - t) * 0.85;
    }
  }

  private findCurrentPart(partId: string): BlueprintPart | undefined {
    return this.partLookup.get(partId);
  }

  private emitCollisionMetrics(
    metrics: CollisionImpactMetrics,
    nowMs: number,
    forceEmit = false
  ): void {
    const key = `${metrics.impactIntensity}|${Math.round(metrics.rollingForceN)}|${metrics.frequencyHz.toFixed(1)}|${metrics.totalCollisions}|${metrics.peakIntensity}|${metrics.intensityHistory[metrics.intensityHistory.length - 1] ?? 0}`;
    if (!forceEmit) {
      if (nowMs - this.lastMetricsEmitTime < 110) return;
      if (key === this.lastEmittedMetricsKey && metrics.impactIntensity === 0) return;
    }
    this.lastMetricsEmitTime = nowMs;
    this.lastEmittedMetricsKey = key;
    this.callbacks.onCollisionMetrics?.(metrics);
  }

  public resetCollisionMetrics(): void {
    this.collisionCount = 0;
    resetCollisionMetricsTracker(this.collisionTracker);
    this.emitCollisionMetrics(EMPTY_COLLISION_METRICS, performance.now(), true);
  }

  /**
   * Injects a controlled converging + rotational velocity impulse across active drifting parts
   * so exploded parts collide and ricochet immediately for real-time impact force testing.
   */
  public triggerCollisionPulse(): void {
    if (!this.currentModel || !this.gravityPhysics) return;
    if (this.gravityBodies.size !== this.currentModel.parts.length) {
      this.initializeGravityBodies();
    }
    const bodies = Array.from(this.gravityBodies.values());
    if (bodies.length < 2) return;

    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (const b of bodies) {
      cx += b.position[0];
      cy += b.position[1];
      cz += b.position[2];
    }
    cx /= bodies.length;
    cy /= bodies.length;
    cz /= bodies.length;

    bodies.forEach((b, idx) => {
      const dx = cx - b.position[0];
      const dy = cy - b.position[1];
      const dz = cz - b.position[2];
      const dist = Math.hypot(dx, dy, dz);
      const speed = 2.6 + (idx % 3) * 0.45;
      if (dist > 0.04) {
        b.velocity[0] = (dx / dist) * speed + Math.sin(idx * 2.1) * 0.35;
        b.velocity[1] = (dy / dist) * speed + Math.cos(idx * 1.7) * 0.25;
        b.velocity[2] = (dz / dist) * speed + Math.cos(idx * 2.3) * 0.35;
      } else {
        const angle = idx * 1.9;
        b.velocity[0] = Math.cos(angle) * 2.1;
        b.velocity[1] = 0.6 * (idx % 2 === 0 ? 1 : -1);
        b.velocity[2] = Math.sin(angle) * 2.1;
      }
    });
  }

  private syncSelectionIds(
    selectedPartId: string | null,
    selectedPartIds?: string[]
  ): void {
    const resolved =
      selectedPartIds && selectedPartIds.length > 0
        ? [...selectedPartIds]
        : selectedPartId
          ? [selectedPartId]
          : [];
    this.selectedPartIds = resolved;
    this.selectedPartIdSet = new Set(resolved);
    this.selectedPartId =
      selectedPartId ?? (resolved.length > 0 ? resolved[resolved.length - 1] : null);
  }

  public setModel(
    model: BlueprintModel,
    overrides: Record<string, PartOverride>,
    explodeLevel: number,
    selectedPartId: string | null,
    renderMode: RenderMode,
    selectedPartIds?: string[]
  ): void {
    this.currentModel = model;
    this.partLookup.clear();
    for (const part of model.parts) {
      this.partLookup.set(part.id, part);
    }
    this.partOverrides = overrides;
    this.explodeLevel = explodeLevel;
    this.syncSelectionIds(selectedPartId, selectedPartIds);
    this.hoveredPartId = null;
    this.clearHoverAnchor();
    this.callbacks.onHoverPart?.(null);
    this.renderMode = renderMode;
    this.collisionCount = 0;
    resetCollisionMetricsTracker(this.collisionTracker);
    this.emitCollisionMetrics(EMPTY_COLLISION_METRICS, performance.now(), true);
    this.rebuildModelMeshes();
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  public updateVisualState(params: {
    overrides: Record<string, PartOverride>;
    explodeLevel: number;
    selectedPartId: string | null;
    selectedPartIds?: string[];
    renderMode: RenderMode;
    action: ObjectActionType;
    simulation?: SimulationConfig;
    componentStress?: ComponentStressConfig;
    wearMode: boolean;
    gravityPhysics?: boolean;
    showRigSkeleton?: boolean;
    cameraTransparentBg: boolean;
    rebuildMaterials?: boolean;
  }): void {
    const prevRenderMode = this.renderMode;
    const prevSelectedIds = this.selectedPartIds;
    const prevGravity = this.gravityPhysics;
    const prevRigSkeleton = this.showRigSkeleton;
    const prevSimMode = this.simulationConfig.mode;
    const prevThermalOverlay = this.isThermalOverlayActive();
    const prevHeatmapOverlay =
      this.componentStressConfig.enabled && this.componentStressConfig.showHeatmapOverlay;
    this.partOverrides = params.overrides;
    this.explodeLevel = params.explodeLevel;
    this.syncSelectionIds(params.selectedPartId, params.selectedPartIds);
    this.renderMode = params.renderMode;
    if (this.activeAction !== params.action) {
      this.activeAction = params.action;
      this.actionElapsed = 0;
    }
    if (params.simulation) {
      this.simulationConfig = { ...params.simulation };
    }
    if (params.componentStress) {
      this.componentStressConfig = { ...params.componentStress };
    }
    this.wearMode = params.wearMode;
    this.gravityPhysics = Boolean(params.gravityPhysics);
    if (params.showRigSkeleton !== undefined) {
      this.showRigSkeleton = params.showRigSkeleton;
    }
    this.rigSkeletonGroup.visible = this.showRigSkeleton;
    this.cameraTransparentBg = params.cameraTransparentBg;

    if (this.gravityPhysics && !prevGravity) {
      this.collisionCount = 0;
      resetCollisionMetricsTracker(this.collisionTracker);
      this.emitCollisionMetrics(EMPTY_COLLISION_METRICS, performance.now(), true);
      this.initializeGravityBodies();
    } else if (!this.gravityPhysics && prevGravity) {
      // Hand off drifted positions smoothly back to exponential damping
      this.gravityBodies.forEach((body, id) => {
        const entry = this.partEntries.get(id);
        if (entry) {
          entry.currentPos.set(body.position[0], body.position[1], body.position[2]);
        }
      });
      this.gravityBodies.clear();
      this.collisionCount = 0;
      resetCollisionMetricsTracker(this.collisionTracker);
      this.emitCollisionMetrics(EMPTY_COLLISION_METRICS, performance.now(), true);
      for (const ring of this.collisionImpactPool) {
        ring.active = false;
        ring.mesh.visible = false;
      }
    }

    // Toggle transparent AR camera canvas background when wearing over live webcam or in Live Camera BG passthrough mode
    if (this.liveCameraBackground) {
      this.scene.background = null;
      this.scene.fog = null;
      this.renderer.setClearColor(0x000000, 0);
      this.workbenchGroup.visible = false;
      this.simulationVisuals.rootGroup.visible = false;
      this.wearRigGroup.visible = false;
      this.scanPlaneMesh.visible = false;
      this.handDrawManager.setPassthroughMode(true);
    } else if (this.cameraTransparentBg && this.wearMode) {
      this.scene.background = null;
      this.scene.fog = null;
      this.workbenchGroup.visible = false;
      this.wearRigGroup.visible = this.wearMode;
      this.scanPlaneMesh.visible = this.activeAction === 'scan';
    } else {
      this.scene.background = new THREE.Color(0x050a14);
      this.scene.fog = new THREE.FogExp2(0x050a14, 0.015);
      this.renderer.setClearColor(0x050a14, 1);
      this.workbenchGroup.visible = this.simulationConfig.mode !== 'city_drive';
      this.simulationVisuals.rootGroup.visible = this.simulationConfig.mode !== 'none';
      this.wearRigGroup.visible = this.wearMode;
      this.scanPlaneMesh.visible = this.activeAction === 'scan';
    }

    const nextHeatmapOverlay =
      this.componentStressConfig.enabled && this.componentStressConfig.showHeatmapOverlay;
    const nextThermalOverlay = this.isThermalOverlayActive();
    const exitedDamageOrChip =
      (prevSimMode === 'damage_test' || prevSimMode === 'chip_test') &&
      this.simulationConfig.mode !== prevSimMode;
    const exitedHeatmapOverlay = prevHeatmapOverlay && !nextHeatmapOverlay;
    const exitedThermalOverlay = prevThermalOverlay && !nextThermalOverlay;
    const selectionChanged = !haveSameSelectionSet(prevSelectedIds, this.selectedPartIds);

    if (
      params.rebuildMaterials ||
      prevRenderMode !== this.renderMode ||
      selectionChanged ||
      exitedDamageOrChip ||
      exitedHeatmapOverlay ||
      exitedThermalOverlay
    ) {
      this.rebuildModelMeshes(true);
      this.updateRigSkeleton();
      this.renderer.render(this.scene, this.camera);
    } else {
      this.refreshPartTargets();
      if (nextThermalOverlay && !this.thermalShaderActive) {
        this.applyThermalShaderMaterials();
        this.renderer.render(this.scene, this.camera);
      } else if (this.showRigSkeleton && prevRigSkeleton !== this.showRigSkeleton) {
        this.updateRigSkeleton();
        this.renderer.render(this.scene, this.camera);
      } else if (prevRigSkeleton !== this.showRigSkeleton) {
        this.renderer.render(this.scene, this.camera);
      }
    }
  }

  private isThermalOverlayActive(): boolean {
    return (
      this.simulationConfig.mode === 'damage_test' &&
      Boolean(this.simulationConfig.thermalOverlay)
    );
  }

  private clearThermalShaderMaterials(): void {
    this.thermalMaterials.forEach((mat) => mat.dispose());
    this.thermalMaterials.clear();
    this.thermalShaderActive = false;
    this.thermalAuraVisuals?.hide();
  }

  private applyThermalShaderMaterials(): void {
    this.clearThermalShaderMaterials();
    if (!this.currentModel) return;

    for (const part of this.currentModel.parts) {
      const entry = this.partEntries.get(part.id);
      if (!entry) continue;
      const shaderMat = createThermalShaderMaterial();
      this.thermalMaterials.set(part.id, shaderMat);

      entry.group.traverse((obj) => {
        if (obj instanceof THREE.Mesh && !obj.userData.isEdgeOverlay) {
          const prevMat = obj.material;
          if (Array.isArray(prevMat)) {
            prevMat.forEach((m) => m.dispose());
          } else if (prevMat) {
            prevMat.dispose();
          }
          obj.material = shaderMat;
        }
      });
    }
    this.thermalShaderActive = true;
  }

  public updateHandGestures(snapshot: TwoHandGestureSnapshot | null): void {
    this.latestHandSnapshot = snapshot;

    if (!snapshot || snapshot.handCount === 0) {
      this.handLeftOrb.visible = false;
      this.handRightOrb.visible = false;
      this.handBeamLine.visible = false;
      this.handOrbitVelX = 0;
      this.handOrbitVelY = 0;
      return;
    }

    const left = snapshot.hands[0];
    const right = snapshot.hands[1];

    if (left) {
      this.handLeftOrb.visible = true;
      // Map mirrored normalized screen coords to 3D space around hologram
      const lx = (0.5 - left.palmCenter.x) * 4.4;
      const ly = (0.5 - left.palmCenter.y) * 3.0 + 0.35;
      const lz = this.gravityPhysics
        ? Math.max(-0.5, Math.min(1.4, 0.9 - left.pinchDistance * 1.4))
        : 1.25;
      this.handLeftOrb.position.set(lx, ly, lz);
      this.handLeftOrb.scale.setScalar(
        left.isFist ? 1.7 : left.isPinching ? 1.45 : this.gravityPhysics ? 1.25 : 1.0
      );
      const leftMat = this.handLeftOrb.material as THREE.MeshBasicMaterial;
      leftMat.color.setHex(
        this.gravityPhysics && (left.isPinching || left.isFist) ? 0xf59e0b : 0x38bdf8
      );

      // Single open palm smoothly rotates the hologram (unless gravity push/pull mode is active)
      if (!this.gravityPhysics && snapshot.handCount === 1 && !left.isPinching && !left.isFist) {
        this.handOrbitVelY = (0.5 - left.palmCenter.x) * 2.2;
        this.handOrbitVelX = (0.5 - left.palmCenter.y) * 1.1;
      } else {
        this.handOrbitVelX = 0;
        this.handOrbitVelY = 0;
      }
    }

    if (right) {
      this.handRightOrb.visible = true;
      const rx = (0.5 - right.palmCenter.x) * 4.4;
      const ry = (0.5 - right.palmCenter.y) * 3.0 + 0.35;
      const rz = this.gravityPhysics
        ? Math.max(-0.5, Math.min(1.4, 0.9 - right.pinchDistance * 1.4))
        : 1.25;
      this.handRightOrb.position.set(rx, ry, rz);
      this.handRightOrb.scale.setScalar(
        right.isFist ? 1.7 : right.isPinching ? 1.45 : this.gravityPhysics ? 1.25 : 1.0
      );
      const rightMat = this.handRightOrb.material as THREE.MeshBasicMaterial;
      rightMat.color.setHex(
        this.gravityPhysics && !(right.isPinching || right.isFist) ? 0x38bdf8 : 0xf59e0b
      );

      // Draw holographic energy tether between both palms
      this.handBeamLine.visible = true;
      const posAttr = this.handBeamLine.geometry.getAttribute(
        'position'
      ) as THREE.BufferAttribute;
      posAttr.setXYZ(
        0,
        this.handLeftOrb.position.x,
        this.handLeftOrb.position.y,
        this.handLeftOrb.position.z
      );
      posAttr.setXYZ(
        1,
        this.handRightOrb.position.x,
        this.handRightOrb.position.y,
        this.handRightOrb.position.z
      );
      posAttr.needsUpdate = true;
    } else {
      this.handRightOrb.visible = false;
      this.handBeamLine.visible = false;
    }
  }

  public pickPartAtNormalizedCoords(nx: number, ny: number): string | null {
    // nx, ny in [0..1] screen coords (mirrored x for webcam)
    _rayMouse.set((1 - nx) * 2 - 1, -(ny * 2 - 1));
    this.raycaster.setFromCamera(_rayMouse, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactableMeshes, true);
    if (hits.length > 0) {
      return (hits[0].object.userData.partId as string) ?? null;
    }
    return null;
  }

  public getCameraPose(): {
    position: [number, number, number];
    target: [number, number, number];
    modelRotation: [number, number, number];
  } {
    return {
      position: [
        Number(this.camera.position.x.toFixed(3)),
        Number(this.camera.position.y.toFixed(3)),
        Number(this.camera.position.z.toFixed(3)),
      ],
      target: [
        Number(this.controls.target.x.toFixed(3)),
        Number(this.controls.target.y.toFixed(3)),
        Number(this.controls.target.z.toFixed(3)),
      ],
      modelRotation: [
        Number(this.modelRoot.rotation.x.toFixed(3)),
        Number(this.modelRoot.rotation.y.toFixed(3)),
        Number(this.modelRoot.rotation.z.toFixed(3)),
      ],
    };
  }

  public applyCameraPose(pose: {
    position: [number, number, number];
    target: [number, number, number];
    modelRotation: [number, number, number];
  }): void {
    this.camera.position.set(pose.position[0], pose.position[1], pose.position[2]);
    this.controls.target.set(pose.target[0], pose.target[1], pose.target[2]);
    this.modelRoot.rotation.set(
      pose.modelRotation[0],
      pose.modelRotation[1],
      pose.modelRotation[2]
    );
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  public captureSnapshot(): string {
    // Render immediately before toDataURL so the drawing buffer is guaranteed populated
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  public getModelRoot(): THREE.Group {
    return this.modelRoot;
  }

  public resetCamera(): void {
    this.camera.position.set(4.4, 2.35, 5.9);
    this.controls.target.set(-0.35, 0.25, 0);
    this.modelRoot.rotation.set(0, 0, 0);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  public resetCoordinateAxisOrigin(): Vec3Tuple {
    this.camera.position.set(4.5, 3.0, 5.8);
    this.controls.target.set(0, 0, 0);
    this.camera.lookAt(0, 0, 0);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    return [0, 0, 0];
  }

  public getControlsTarget(): Vec3Tuple {
    return [
      Number(this.controls.target.x.toFixed(3)),
      Number(this.controls.target.y.toFixed(3)),
      Number(this.controls.target.z.toFixed(3)),
    ];
  }

  public setCustomAnimations(
    animations: Record<string, PartAnimationSpec>,
    playing: boolean
  ): void {
    this.customAnimations = { ...animations };
    this.animationsPlaying = playing;
  }

  public startAssemblyBuildSequence(): void {
    if (!this.currentModel || this.currentModel.parts.length === 0) return;
    this.assemblyBuild.active = true;
    this.assemblyBuild.startedAtMs = performance.now();
    this.assemblyBuild.lastEmittedKey = '';
    // Stage every part at its exploded outer coordinate initially and hide until its build step
    for (const part of this.currentModel.parts) {
      const entry = this.partEntries.get(part.id);
      if (!entry) continue;
      const staged = computePartTargetPosition(part, 1.0, this.partOverrides[part.id]);
      entry.currentPos.set(staged[0], staged[1], staged[2]);
      entry.group.position.copy(entry.currentPos);
      entry.group.visible = false;
    }
    const status = computeOverallAssemblyStatus(this.currentModel.parts, 0, {
      revealStepSec: this.assemblyBuild.revealStepSec,
      snapDurationSec: this.assemblyBuild.snapDurationSec,
    });
    this.callbacks.onAssemblyBuildStatus?.(status);
  }

  private rebuildModelMeshes(preservePositions = false): void {
    this.clearThermalShaderMaterials();
    const savedPositions = new Map<string, THREE.Vector3>();
    if (preservePositions) {
      this.partEntries.forEach((entry, id) => {
        savedPositions.set(id, entry.currentPos.clone());
      });
    }

    // Dispose old part meshes cleanly (preserve collisionImpactGroup & rigSkeletonGroup)
    const toRemove = this.modelRoot.children.filter(
      (c) => c !== this.collisionImpactGroup && c !== this.rigSkeletonGroup
    );
    for (const child of toRemove) {
      this.modelRoot.remove(child);
      disposeObject3D(child);
    }
    this.partEntries.clear();
    this.interactableMeshes = [];

    if (!this.currentModel) return;

    const modelScale = this.currentModel.defaultScale ?? 1;
    this.modelRoot.scale.setScalar(modelScale);

    for (const part of this.currentModel.parts) {
      const ov = this.partOverrides[part.id];
      const group = buildPartGroup(
        part,
        ov,
        this.textures,
        this.renderMode,
        this.selectedPartIdSet.has(part.id),
        part.id === this.hoveredPartId,
        this.isSoftwareGl
      );

      const targetPosTuple = computePartTargetPosition(part, this.explodeLevel, ov);
      const targetScaleTuple = computePartEffectiveScale(part, ov);

      const initialPos =
        savedPositions.get(part.id) ??
        new THREE.Vector3(targetPosTuple[0], targetPosTuple[1], targetPosTuple[2]);

      group.position.copy(initialPos);
      group.rotation.set(part.rotation[0], part.rotation[1], part.rotation[2]);
      group.scale.set(targetScaleTuple[0], targetScaleTuple[1], targetScaleTuple[2]);

      this.modelRoot.add(group);
      this.interactableMeshes.push(group);

      this.partEntries.set(part.id, {
        partId: part.id,
        part,
        group,
        currentPos: initialPos.clone(),
        targetPos: new THREE.Vector3(
          targetPosTuple[0],
          targetPosTuple[1],
          targetPosTuple[2]
        ),
        baseRot: new THREE.Euler(part.rotation[0], part.rotation[1], part.rotation[2]),
        currentScale: new THREE.Vector3(
          targetScaleTuple[0],
          targetScaleTuple[1],
          targetScaleTuple[2]
        ),
        targetScale: new THREE.Vector3(
          targetScaleTuple[0],
          targetScaleTuple[1],
          targetScaleTuple[2]
        ),
      });
    }

    this.rebuildRigSkeleton();

    if (this.isThermalOverlayActive()) {
      this.applyThermalShaderMaterials();
    }

    if (this.gravityPhysics) {
      this.initializeGravityBodies();
    } else {
      this.gravityBodies.clear();
    }
  }

  private rebuildRigSkeleton(): void {
    while (this.rigSkeletonGroup.children.length > 0) {
      const child = this.rigSkeletonGroup.children[0];
      this.rigSkeletonGroup.remove(child);
      disposeObject3D(child);
    }
    this.rigJointMeshes = [];
    this.rigBoneLines = null;

    if (!this.currentModel || this.currentModel.parts.length === 0) return;

    // Central spine root joint (gold) + per-part articulated child joints (cyan / amber if selected)
    const rootGeo = new THREE.OctahedronGeometry(0.14, 1);
    const rootMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      wireframe: true,
      transparent: true,
      opacity: 0.98,
      depthTest: false,
    });
    const rootJoint = new THREE.Mesh(rootGeo, rootMat);
    rootJoint.renderOrder = 20;
    this.rigSkeletonGroup.add(rootJoint);

    for (const part of this.currentModel.parts) {
      const isSel = this.selectedPartIdSet.has(part.id);
      const jointGeo = new THREE.SphereGeometry(isSel ? 0.1 : 0.08, 12, 10);
      const jointMat = new THREE.MeshBasicMaterial({
        color: isSel ? 0xf59e0b : 0x38bdf8,
        transparent: true,
        opacity: 0.95,
        depthTest: false,
      });
      const mesh = new THREE.Mesh(jointGeo, jointMat);
      mesh.renderOrder = 20;
      mesh.userData = { partId: part.id };
      this.rigSkeletonGroup.add(mesh);
      this.rigJointMeshes.push(mesh);
    }

    const partCount = this.currentModel.parts.length;
    const bonePositions = new Float32Array(partCount * 2 * 3);
    const boneGeo = new THREE.BufferGeometry();
    boneGeo.setAttribute('position', new THREE.BufferAttribute(bonePositions, 3));
    const boneMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.92,
      depthTest: false,
    });
    const lines = new THREE.LineSegments(boneGeo, boneMat);
    lines.renderOrder = 19;
    this.rigSkeletonGroup.add(lines);
    this.rigBoneLines = lines;
    this.rigSkeletonGroup.visible = this.showRigSkeleton;
    this.updateRigSkeleton();
  }

  private updateRigSkeleton(): void {
    if (!this.showRigSkeleton || !this.currentModel || !this.rigBoneLines) return;
    const posAttr = this.rigBoneLines.geometry.getAttribute(
      'position'
    ) as THREE.BufferAttribute;
    const parts = this.currentModel.parts;
    for (let i = 0; i < parts.length; i++) {
      const entry = this.partEntries.get(parts[i].id);
      const joint = this.rigJointMeshes[i];
      if (!entry || !joint) continue;
      joint.position.copy(entry.group.position);
      posAttr.setXYZ(i * 2, 0, 0, 0);
      posAttr.setXYZ(
        i * 2 + 1,
        entry.group.position.x,
        entry.group.position.y,
        entry.group.position.z
      );
    }
    posAttr.needsUpdate = true;
  }

  private initializeGravityBodies(): void {
    if (!this.currentModel) return;
    this.gravityBodies.clear();
    const effectiveExplode = Math.max(0.65, this.explodeLevel);
    const invModelScale = 1 / Math.max(0.1, this.currentModel.defaultScale ?? 1);
    this.modelRoot.updateMatrixWorld(true);

    this.currentModel.parts.forEach((part, idx) => {
      const entry = this.partEntries.get(part.id);
      const ov = this.partOverrides[part.id];
      const scale = computePartEffectiveScale(part, ov);
      const targetAnchor = computePartTargetPosition(part, effectiveExplode, ov);
      const pos: [number, number, number] = entry
        ? [entry.currentPos.x, entry.currentPos.y, entry.currentPos.z]
        : targetAnchor;

      // Measure actual Three.js mesh bounds for accurate rigid-body collision detection
      let measuredHalfExtents: [number, number, number] | undefined;
      if (entry) {
        _box3.setFromObject(entry.group);
        if (!_box3.isEmpty()) {
          _box3.getSize(_boxSize);
          measuredHalfExtents = [
            Math.max(0.07, (_boxSize.x * invModelScale) * 0.46),
            Math.max(0.07, (_boxSize.y * invModelScale) * 0.46),
            Math.max(0.07, (_boxSize.z * invModelScale) * 0.46),
          ];
        }
      }

      this.gravityBodies.set(
        part.id,
        createGravityBodyFromPart(part.id, pos, scale, idx, targetAnchor, measuredHalfExtents)
      );
    });
  }

  private refreshPartTargets(): void {
    if (!this.currentModel) return;
    for (const part of this.currentModel.parts) {
      const entry = this.partEntries.get(part.id);
      if (!entry) continue;
      const ov = this.partOverrides[part.id];
      const tp = computePartTargetPosition(part, this.explodeLevel, ov);
      const ts = computePartEffectiveScale(part, ov);
      entry.targetPos.set(tp[0], tp[1], tp[2]);
      entry.targetScale.set(ts[0], ts[1], ts[2]);
    }
  }

  private syncCanvasTelemetryAttrs(): void {
    const el = this.renderer?.domElement;
    if (!el) return;
    el.dataset.cameraPos = `${this.camera.position.x.toFixed(3)},${this.camera.position.y.toFixed(3)},${this.camera.position.z.toFixed(3)}`;
    el.dataset.modelOffset = `${this.modelUserOffset.x.toFixed(3)},${this.modelUserOffset.y.toFixed(3)},${this.modelUserOffset.z.toFixed(3)}`;
    el.dataset.modelScale = this.modelUserScale.toFixed(3);
    el.dataset.rotatedModelEuler = `${this.modelUserRotation.x.toFixed(3)},${this.modelUserRotation.y.toFixed(3)},${this.modelUserRotation.z.toFixed(3)}`;
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', this.handlePointerDown);
    el.addEventListener('pointerup', this.handlePointerUp);
    el.addEventListener('pointermove', this.handlePointerMove);
    el.addEventListener('pointercancel', this.handlePointerCancel);
    el.addEventListener('pointerleave', this.handlePointerLeave);
    el.addEventListener('wheel', this.handleWheel, { passive: false });
    el.addEventListener('dblclick', this.handleDoubleClick);
    el.addEventListener('touchstart', this.handleTouchStart, { passive: true });
    el.addEventListener('touchmove', this.handleTouchMove, { passive: false });
    el.addEventListener('touchend', this.handleTouchEnd, { passive: false });
    el.addEventListener('touchcancel', this.handleTouchCancel, { passive: true });
    el.addEventListener('contextmenu', this.handleContextMenu);
    el.addEventListener('webglcontextlost', this.handleContextLost);
    el.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    logLabError('webgl_engine', 'WebGL context lost — pausing frame loop for recovery', {
      context: 'webglcontextlost',
    });
  };

  private handleContextRestored = (): void => {
    if (this.disposed) return;
    this.contextLost = false;
    this.consecutiveTickErrors = 0;
    try {
      this.rebuildModelMeshes(true);
      this.renderer.render(this.scene, this.camera);
    } catch (err) {
      logLabError('webgl_engine', err, { context: 'webglcontextrestored' });
    }
    this.tick();
  };

  private handleResize = (): void => {
    if (this.disposed || this.contextLost) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.render(this.scene, this.camera);
  };

  public setHandDrawConfig(config: {
    open: boolean;
    pointerDrawArmed: boolean;
    activeTool: HandDrawPrimitiveType;
    drawColor: string;
    lineRadius: number;
    planeAxis: HandDrawPlaneAxis;
    planeDepth: number;
    axisSnapEnabled?: boolean;
  }): void {
    this.handDrawConfig = {
      ...config,
      axisSnapEnabled: Boolean(config.axisSnapEnabled),
    };
    this.handDrawManager.setStudioGuideConfig(
      config.open,
      config.planeAxis,
      config.planeDepth
    );
    if (!config.pointerDrawArmed) {
      this.isPointerDrawing = false;
      this.controls.enabled = true;
      if (!this.isHandDrawing && !this.isDualHandDrawing) {
        this.handDrawManager.setCursorWorldPosition(null, false);
      }
    }
    this.updateCanvasCursorForTool();
  }

  public setActiveMouseTool(tool: string): void {
    this.activeMouseTool = tool;
    this.renderer.domElement.dataset.activeTool = tool;
    this.updateCanvasCursorForTool();
  }

  public setHandSubMode(mode: HandSubMode): void {
    this.handSubMode = mode;
    this.renderer.domElement.dataset.handSubMode = mode;
    this.updateCanvasCursorForTool();
  }

  private updateCanvasCursorForTool(): void {
    const mode = resolveMouseToolCanvasMode({
      activeTool: this.activeMouseTool,
      pointerDrawArmed: this.handDrawConfig.pointerDrawArmed,
      handSubMode: this.handSubMode,
    });
    if (mode === 'draw') {
      this.renderer.domElement.style.cursor = 'crosshair';
    } else if (mode === 'scale_target') {
      this.renderer.domElement.style.cursor = 'ns-resize';
    } else if (mode === 'rotate_target' || mode === 'orbit_scene') {
      this.renderer.domElement.style.cursor = 'grab';
    } else if (mode === 'click_tool') {
      this.renderer.domElement.style.cursor = 'pointer';
    } else {
      this.renderer.domElement.style.cursor = this.hoveredPartId ? 'pointer' : 'grab';
    }
  }

  public rotateCameraByHand(deltaYaw: number, deltaPitch: number): void {
    const offset = this.camera.position.clone().sub(this.controls.target);
    const spherical = new THREE.Spherical().setFromVector3(offset);
    spherical.theta += deltaYaw;
    spherical.phi = Math.max(0.22, Math.min(Math.PI - 0.22, spherical.phi + deltaPitch));
    offset.setFromSpherical(spherical);
    this.camera.position.copy(this.controls.target).add(offset);
    this.camera.lookAt(this.controls.target);
    this.controls.update();
    this.syncCanvasTelemetryAttrs();
    this.renderer.render(this.scene, this.camera);
  }

  public setBaseModelVisible(visible: boolean): void {
    this.modelRoot.visible = visible;
    this.renderer.render(this.scene, this.camera);
  }

  public setLiveCameraBackground(enabled: boolean): void {
    this.liveCameraBackground = enabled;
    if (enabled) {
      this.scene.background = null;
      this.scene.fog = null;
      this.renderer.setClearColor(0x000000, 0);
      this.workbenchGroup.visible = false;
      this.simulationVisuals.rootGroup.visible = false;
      this.wearRigGroup.visible = false;
      this.scanPlaneMesh.visible = false;
      this.handDrawManager.setPassthroughMode(true);
    } else {
      this.scene.background = new THREE.Color(0x050a14);
      this.scene.fog = new THREE.FogExp2(0x050a14, 0.015);
      this.renderer.setClearColor(0x050a14, 1);
      this.workbenchGroup.visible = this.simulationConfig.mode !== 'city_drive';
      this.simulationVisuals.rootGroup.visible = this.simulationConfig.mode !== 'none';
      this.handDrawManager.setPassthroughMode(false);
    }
    this.renderer.render(this.scene, this.camera);
  }

  public syncDrawnObjects(
    objects: readonly DrawnObject3D[],
    selectedIds: readonly string[]
  ): void {
    this.selectedDrawnIds = [...selectedIds];
    this.handDrawManager.syncObjects(objects, selectedIds);
    this.renderer.render(this.scene, this.camera);
    this.emitSelectedBoundsIfChanged();
  }

  private projectObject3DScreenBounds(
    obj: THREE.Object3D,
    targetType: 'part' | 'model',
    targetId: string,
    name: string,
    viewportWidth: number,
    viewportHeight: number
  ): import('../types/hololab').SelectedObjectScreenBounds | null {
    if (viewportWidth < 10 || viewportHeight < 10 || !obj.visible) return null;
    obj.updateWorldMatrix(true, true);
    _projBox.setFromObject(obj);
    if (_projBox.isEmpty()) return null;

    _projCorners[0].set(_projBox.min.x, _projBox.min.y, _projBox.min.z);
    _projCorners[1].set(_projBox.min.x, _projBox.min.y, _projBox.max.z);
    _projCorners[2].set(_projBox.min.x, _projBox.max.y, _projBox.min.z);
    _projCorners[3].set(_projBox.min.x, _projBox.max.y, _projBox.max.z);
    _projCorners[4].set(_projBox.max.x, _projBox.min.y, _projBox.min.z);
    _projCorners[5].set(_projBox.max.x, _projBox.min.y, _projBox.max.z);
    _projCorners[6].set(_projBox.max.x, _projBox.max.y, _projBox.min.z);
    _projCorners[7].set(_projBox.max.x, _projBox.max.y, _projBox.max.z);

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let visible = false;

    for (let i = 0; i < 8; i += 1) {
      const p = _projCorners[i];
      p.project(this.camera);
      if (p.z >= -1 && p.z <= 1) visible = true;
      const sx = (p.x * 0.5 + 0.5) * viewportWidth;
      const sy = (-p.y * 0.5 + 0.5) * viewportHeight;
      if (sx < minX) minX = sx;
      if (sx > maxX) maxX = sx;
      if (sy < minY) minY = sy;
      if (sy > maxY) maxY = sy;
    }

    if (!visible || !Number.isFinite(minX) || !Number.isFinite(maxX)) return null;

    const pad = 12;
    const left = Math.max(8, minX - pad);
    const top = Math.max(48, minY - pad);
    const right = Math.min(viewportWidth - 8, maxX + pad);
    const bottom = Math.min(viewportHeight - 8, maxY + pad);
    if (right - left < 24 || bottom - top < 24) return null;

    return {
      targetType,
      targetId,
      name,
      visible: true,
      corners: [
        { x: left, y: top },
        { x: right, y: top },
        { x: right, y: bottom },
        { x: left, y: bottom },
      ],
      center: { x: (left + right) * 0.5, y: (top + bottom) * 0.5 },
      widthPx: right - left,
      heightPx: bottom - top,
    };
  }

  private emitSelectedBoundsIfChanged(): void {
    if (!this.callbacks.onSelectedBoundsProject) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    let bounds = this.handDrawManager.getPrimarySelectedScreenBounds(this.camera, w, h);
    if (!bounds && this.selectedPartId && this.modelRoot.visible) {
      const entry = this.partEntries.get(this.selectedPartId);
      if (entry && entry.group.visible) {
        bounds = this.projectObject3DScreenBounds(
          entry.group,
          'part',
          entry.partId,
          entry.part.name,
          w,
          h
        );
      }
    }
    if (!bounds && this.currentModel && this.modelRoot.visible && this.partEntries.size > 0) {
      bounds = this.projectObject3DScreenBounds(
        this.modelRoot,
        'model',
        this.currentModel.id,
        this.currentModel.name,
        w,
        h
      );
    }
    const key = bounds
      ? `${bounds.targetType}:${bounds.targetId}:${Math.round(bounds.corners[0].x)},${Math.round(bounds.corners[0].y)},${Math.round(bounds.widthPx)},${Math.round(bounds.heightPx)}`
      : 'none';
    if (key !== this.lastProjectedBoundsKey) {
      this.lastProjectedBoundsKey = key;
      this.callbacks.onSelectedBoundsProject(bounds);
    }
  }

  public setHoveredDrawnObjectId(id: string | null): void {
    this.handDrawManager.setHoveredObjectId(id);
    this.renderer.render(this.scene, this.camera);
  }

  public setCoordinateGridVisible(visible: boolean): void {
    this.handDrawManager.setCoordinateGridVisible(visible);
    this.renderer.render(this.scene, this.camera);
  }

  public setCoordinateGridShadowIntensity(intensity: number): void {
    this.handDrawManager.setCoordinateGridShadowIntensity(intensity);
    this.renderer.render(this.scene, this.camera);
  }

  public setSizeMeasureConfig(visible: boolean, unit: MeasurementUnit): void {
    this.handDrawManager.setSizeMeasureConfig(visible, unit);
    this.renderer.render(this.scene, this.camera);
  }

  public setStudioBackground(config: StudioBackgroundConfig): void {
    if (config.preset === 'live_camera') {
      this.studioBackgroundKind = 'lab';
      this.studioEnvironment.applyBackground({ ...config, sceneKind: 'lab' });
      this.setLiveCameraBackground(true);
      return;
    }

    if (this.liveCameraBackground) {
      this.setLiveCameraBackground(false);
    }

    this.studioBackgroundKind = config.sceneKind;
    this.studioEnvironment.applyBackground(config);

    const bgHex = new THREE.Color(config.skyTop || '#050a14');
    this.scene.background = bgHex;
    this.scene.fog = new THREE.FogExp2(
      bgHex.getHex(),
      config.sceneKind === 'space' ? 0.008 : config.sceneKind === 'indoor_room' ? 0.01 : 0.014
    );
    this.renderer.setClearColor(bgHex, 1);

    // Hide lab workbench deck when a rich simulation world is active so roads/floors sit cleanly
    this.workbenchGroup.visible =
      config.sceneKind === 'lab' && this.simulationConfig.mode !== 'city_drive';
    this.renderer.render(this.scene, this.camera);
  }

  public setSmartAction(action: SmartActionState): void {
    const prevMode = this.smartActionState.mode;
    this.smartActionState = action;

    // Restore original screen maps when exiting live phone reels / gaming mode
    if (
      (prevMode === 'phone_reels' || prevMode === 'phone_gaming') &&
      action.mode !== 'phone_reels' &&
      action.mode !== 'phone_gaming'
    ) {
      for (const [mesh, origMap] of this.screenOriginalMaps.entries()) {
        const mat = mesh.material;
        if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial) {
          mat.map = origMap;
          mat.emissiveMap = null;
          mat.needsUpdate = true;
        }
      }
      this.screenOriginalMaps.clear();
    }

    if (action.mode === 'phone_reels' || action.mode === 'phone_gaming') {
      this.phoneScreenAnimator.update(action.mode, 0.05, action.speed || 1);
      this.applyLivePhoneScreenTexture();
    }
    this.renderer.render(this.scene, this.camera);
  }

  private getPartSpec(partId: string) {
    return this.currentModel?.parts.find((p) => p.id === partId) ?? null;
  }

  private applyLivePhoneScreenTexture(): void {
    this.partEntries.forEach((entry) => {
      const part = this.getPartSpec(entry.partId);
      const n = `${part?.name ?? ''} ${part?.shape ?? ''}`.toLowerCase();
      if (/(screen|display|oled|tvpanel|monitor|panel)/.test(n)) {
        entry.group.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            const mat = child.material;
            if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial) {
              if (!this.screenOriginalMaps.has(child)) {
                this.screenOriginalMaps.set(child, mat.map ?? null);
              }
              mat.map = this.phoneScreenAnimator.texture;
              mat.emissiveMap = this.phoneScreenAnimator.texture;
              mat.emissive = new THREE.Color('#ffffff');
              mat.emissiveIntensity = 0.85;
              mat.color = new THREE.Color('#ffffff');
              mat.needsUpdate = true;
            }
          }
        });
      }
    });
  }

  public setAutoRotateEnabled(enabled: boolean): void {
    this.autoRotateEnabled = enabled;
    if (!enabled && this.smartActionState.mode === 'orbit_360') {
      this.smartActionState = { mode: 'none', label: 'Rotation Stopped', speed: 0 };
    }
  }

  public setDesignLocked(locked: boolean): void {
    this.designLocked = locked;
    if (locked) {
      this.unifiedDragState = null;
      this.handOrbitVelX = 0;
      this.handOrbitVelY = 0;
      this.multiTouchPrev = null;
    }
    this.controls.enabled = !locked;
  }

  public setElectronicsPinStates(pinStates: Record<string, boolean>): void {
    this.handDrawManager.setElectronicsPinStates(pinStates);
    this.renderer.render(this.scene, this.camera);
  }

  public setGameDriveActive(active: boolean): void {
    this.gameDriveActive = active;
    if (!active) {
      this.gameDriveInput = {
        forward: false,
        backward: false,
        left: false,
        right: false,
        boost: false,
      };
    }
  }

  public setGameDriveInput(patch: Partial<GameDriveInput>): void {
    this.gameDriveInput = { ...this.gameDriveInput, ...patch };
  }

  public resetGameDrivePose(): void {
    this.gameDrivePose = { x: 0, y: 0, z: 0, yawRad: 0, speed: 0, wheelSpinRad: 0 };
    this.modelRoot.position.set(
      this.modelUserOffset.x,
      0.58 + this.modelUserOffset.y,
      this.modelUserOffset.z
    );
    this.modelRoot.rotation.copy(this.modelUserRotation);
    this.renderer.render(this.scene, this.camera);
  }

  public nudgeActiveModelTransform(delta: {
    dx?: number;
    dy?: number;
    dz?: number;
    rotXDeg?: number;
    rotYDeg?: number;
    rotZDeg?: number;
    scaleDelta?: number;
  }): void {
    if (typeof delta.dx === 'number') this.modelUserOffset.x = Math.max(-6, Math.min(6, this.modelUserOffset.x + delta.dx));
    if (typeof delta.dy === 'number') this.modelUserOffset.y = Math.max(-2.5, Math.min(4.5, this.modelUserOffset.y + delta.dy));
    if (typeof delta.dz === 'number') this.modelUserOffset.z = Math.max(-6, Math.min(6, this.modelUserOffset.z + delta.dz));
    if (typeof delta.rotXDeg === 'number') this.modelUserRotation.x += (delta.rotXDeg * Math.PI) / 180;
    if (typeof delta.rotYDeg === 'number') this.modelUserRotation.y += (delta.rotYDeg * Math.PI) / 180;
    if (typeof delta.rotZDeg === 'number') this.modelUserRotation.z += (delta.rotZDeg * Math.PI) / 180;
    if (typeof delta.scaleDelta === 'number') {
      this.modelUserScale = Math.max(0.3, Math.min(2.8, this.modelUserScale + delta.scaleDelta));
    }
    this.modelRoot.position.set(
      this.modelUserOffset.x + this.gameDrivePose.x,
      0.58 + this.modelUserOffset.y + this.gameDrivePose.y,
      this.modelUserOffset.z + this.gameDrivePose.z
    );
    this.modelRoot.rotation.set(
      this.modelUserRotation.x,
      this.modelUserRotation.y + this.gameDrivePose.yawRad,
      this.modelUserRotation.z
    );
    this.modelRoot.scale.setScalar(this.modelUserScale);
    this.syncCanvasTelemetryAttrs();
    this.emitSelectedBoundsIfChanged();
    this.renderer.render(this.scene, this.camera);
  }

  public rotateActiveTargetBySide(side: RotateSideDirection, stepDeg = 18): void {
    const selectedDrawnId =
      this.selectedDrawnIds.length > 0
        ? this.selectedDrawnIds[this.selectedDrawnIds.length - 1]
        : null;
    if (selectedDrawnId) {
      const curRot = this.handDrawManager.getObjectRotation(selectedDrawnId) ?? [0, 0, 0];
      const nextRot = computeSideRotateStepEuler(curRot, side, stepDeg);
      this.handDrawManager.setObjectRotationImmediate(selectedDrawnId, nextRot);
      this.renderer.domElement.dataset.rotatedDrawnEuler = `${selectedDrawnId}:${nextRot[0].toFixed(3)},${nextRot[1].toFixed(3)},${nextRot[2].toFixed(3)}`;
      this.callbacks.onRotateDrawnObject?.(selectedDrawnId, nextRot, true);
      this.emitSelectedBoundsIfChanged();
      this.renderer.render(this.scene, this.camera);
      return;
    }
    if (this.selectedPartId && this.modelRoot.visible) {
      const prevOv = this.partOverrides[this.selectedPartId] ?? {};
      const curRot: Vec3Tuple = prevOv.customRotation ?? [0, 0, 0];
      const nextRot = computeSideRotateStepEuler(curRot, side, stepDeg);
      this.partOverrides = {
        ...this.partOverrides,
        [this.selectedPartId]: { ...prevOv, customRotation: nextRot },
      };
      const entry = this.partEntries.get(this.selectedPartId);
      if (entry) {
        entry.group.rotation.set(
          entry.baseRot.x + nextRot[0],
          entry.baseRot.y + nextRot[1],
          entry.baseRot.z + nextRot[2]
        );
      }
      this.renderer.domElement.dataset.rotatedPartEuler = `${this.selectedPartId}:${nextRot[0].toFixed(3)},${nextRot[1].toFixed(3)},${nextRot[2].toFixed(3)}`;
      this.callbacks.onRotatePart?.(this.selectedPartId, nextRot, true);
      this.emitSelectedBoundsIfChanged();
      this.renderer.render(this.scene, this.camera);
      return;
    }
    if (this.currentModel && this.modelRoot.visible) {
      const curRot: Vec3Tuple = [
        this.modelUserRotation.x,
        this.modelUserRotation.y,
        this.modelUserRotation.z,
      ];
      const nextRot = computeSideRotateStepEuler(curRot, side, stepDeg);
      this.modelUserRotation.set(nextRot[0], nextRot[1], nextRot[2]);
      this.modelRoot.rotation.set(
        this.modelUserRotation.x,
        this.modelUserRotation.y + this.gameDrivePose.yawRad,
        this.modelUserRotation.z
      );
      this.syncCanvasTelemetryAttrs();
      this.emitSelectedBoundsIfChanged();
      this.renderer.render(this.scene, this.camera);
    }
  }

  public rotateActiveTargetByDelta(
    deltaYawRad: number,
    deltaPitchRad: number,
    isFinal = false
  ): void {
    const selectedDrawnId =
      this.selectedDrawnIds.length > 0
        ? this.selectedDrawnIds[this.selectedDrawnIds.length - 1]
        : null;
    if (selectedDrawnId) {
      const curRot = this.handDrawManager.getObjectRotation(selectedDrawnId) ?? [0, 0, 0];
      const nextRot = applyTwoFingerRotationToEuler(curRot, deltaYawRad, deltaPitchRad, 1.0);
      this.handDrawManager.setObjectRotationImmediate(selectedDrawnId, nextRot);
      this.renderer.domElement.dataset.rotatedDrawnEuler = `${selectedDrawnId}:${nextRot[0].toFixed(3)},${nextRot[1].toFixed(3)},${nextRot[2].toFixed(3)}`;
      this.callbacks.onRotateDrawnObject?.(selectedDrawnId, nextRot, isFinal);
      this.emitSelectedBoundsIfChanged();
      this.renderer.render(this.scene, this.camera);
      return;
    }
    if (this.selectedPartId && this.modelRoot.visible) {
      const prevOv = this.partOverrides[this.selectedPartId] ?? {};
      const curRot: Vec3Tuple = prevOv.customRotation ?? [0, 0, 0];
      const nextRot = applyTwoFingerRotationToEuler(curRot, deltaYawRad, deltaPitchRad, 1.0);
      this.partOverrides = {
        ...this.partOverrides,
        [this.selectedPartId]: { ...prevOv, customRotation: nextRot },
      };
      const entry = this.partEntries.get(this.selectedPartId);
      if (entry) {
        entry.group.rotation.set(
          entry.baseRot.x + nextRot[0],
          entry.baseRot.y + nextRot[1],
          entry.baseRot.z + nextRot[2]
        );
      }
      this.renderer.domElement.dataset.rotatedPartEuler = `${this.selectedPartId}:${nextRot[0].toFixed(3)},${nextRot[1].toFixed(3)},${nextRot[2].toFixed(3)}`;
      this.callbacks.onRotatePart?.(this.selectedPartId, nextRot, isFinal);
      this.emitSelectedBoundsIfChanged();
      this.renderer.render(this.scene, this.camera);
      return;
    }
    if (this.currentModel && this.modelRoot.visible) {
      const curRot: Vec3Tuple = [
        this.modelUserRotation.x,
        this.modelUserRotation.y,
        this.modelUserRotation.z,
      ];
      const nextRot = applyTwoFingerRotationToEuler(curRot, deltaYawRad, deltaPitchRad, 1.0);
      this.modelUserRotation.set(nextRot[0], nextRot[1], nextRot[2]);
      this.modelRoot.rotation.set(
        this.modelUserRotation.x,
        this.modelUserRotation.y + this.gameDrivePose.yawRad,
        this.modelUserRotation.z
      );
      this.syncCanvasTelemetryAttrs();
      this.emitSelectedBoundsIfChanged();
      this.renderer.render(this.scene, this.camera);
    }
  }

  public scaleActiveTargetByFactor(factor: number): number | null {
    const selectedDrawnId =
      this.selectedDrawnIds.length > 0
        ? this.selectedDrawnIds[this.selectedDrawnIds.length - 1]
        : null;
    if (selectedDrawnId) {
      const cur = this.handDrawManager.getObjectUniformScale(selectedDrawnId) ?? 1;
      const next = applyScaleStepClamped(cur, factor, 0.25, 3.0);
      this.handDrawManager.setObjectUniformScaleImmediate(selectedDrawnId, next);
      this.renderer.domElement.dataset.scaledDrawn = `${selectedDrawnId}:${next.toFixed(3)}`;
      this.callbacks.onScaleDrawnObject?.(selectedDrawnId, next, true);
      this.emitSelectedBoundsIfChanged();
      this.renderer.render(this.scene, this.camera);
      return next;
    }
    if (this.selectedPartId && this.modelRoot.visible) {
      const prevOv = this.partOverrides[this.selectedPartId] ?? {};
      const prevMult = prevOv.scaleMultiplier ?? [1, 1, 1];
      const avg = (prevMult[0] + prevMult[1] + prevMult[2]) / 3;
      const nextScalar = applyScaleStepClamped(avg, factor, 0.25, 3.0);
      const nextMult: Vec3Tuple = [nextScalar, nextScalar, nextScalar];
      this.partOverrides = {
        ...this.partOverrides,
        [this.selectedPartId]: { ...prevOv, scaleMultiplier: nextMult },
      };
      const entry = this.partEntries.get(this.selectedPartId);
      if (entry) {
        const ts = computePartEffectiveScale(entry.part, this.partOverrides[this.selectedPartId]);
        entry.targetScale.set(ts[0], ts[1], ts[2]);
        entry.currentScale.set(ts[0], ts[1], ts[2]);
        entry.group.scale.set(ts[0], ts[1], ts[2]);
      }
      this.renderer.domElement.dataset.scaledPart = `${this.selectedPartId}:${nextScalar.toFixed(3)}`;
      this.callbacks.onScalePart?.(this.selectedPartId, nextMult, true);
      this.emitSelectedBoundsIfChanged();
      this.renderer.render(this.scene, this.camera);
      return nextScalar;
    }
    if (this.currentModel && this.modelRoot.visible) {
      this.modelUserScale = applyScaleStepClamped(this.modelUserScale, factor, 0.25, 3.0);
      this.modelRoot.scale.setScalar(this.modelUserScale);
      this.syncCanvasTelemetryAttrs();
      this.emitSelectedBoundsIfChanged();
      this.renderer.render(this.scene, this.camera);
      return this.modelUserScale;
    }
    return null;
  }

  public resetActiveModelTransform(): void {
    this.modelUserOffset.set(0, 0, 0);
    this.modelUserRotation.set(0, 0, 0);
    this.modelUserScale = 1.0;
    this.gameDrivePose = { x: 0, y: 0, z: 0, yawRad: 0, speed: 0, wheelSpinRad: 0 };
    this.modelRoot.position.set(0, 0.58, 0);
    this.modelRoot.rotation.set(0, 0, 0);
    this.modelRoot.scale.setScalar(1);
    this.syncCanvasTelemetryAttrs();
    this.emitSelectedBoundsIfChanged();
    this.renderer.render(this.scene, this.camera);
  }

  public zoomCameraByFactor(factor: number): void {
    const clamped = Math.max(0.7, Math.min(1.4, factor));
    const offset = this.camera.position.clone().sub(this.controls.target);
    const nextLen = Math.max(2.0, Math.min(22.0, offset.length() * clamped));
    offset.setLength(nextLen);
    this.camera.position.copy(this.controls.target).add(offset);
    this.controls.update();
    this.syncCanvasTelemetryAttrs();
    this.renderer.render(this.scene, this.camera);
  }

  public getCanvasElement(): HTMLCanvasElement {
    return this.renderer.domElement;
  }

  public exportCombinedSceneGlbBlob(): Promise<Blob> {
    return new Promise((resolve, reject) => {
      const exportGroup = new THREE.Group();
      exportGroup.name = this.currentModel?.name ?? 'StarkStudioModel';
      if (this.modelRoot.visible) {
        exportGroup.add(this.modelRoot.clone(true));
      }
      const drawnRoot = this.handDrawManager.getObjectsRoot();
      if (drawnRoot.children.length > 0) {
        exportGroup.add(drawnRoot.clone(true));
      }
      const exporter = new GLTFExporter();
      exporter.parse(
        exportGroup,
        (result) => {
          if (result instanceof ArrayBuffer) {
            resolve(new Blob([result], { type: 'model/gltf-binary' }));
          } else {
            resolve(new Blob([JSON.stringify(result)], { type: 'model/gltf+json' }));
          }
        },
        (err) => reject(err),
        { binary: true }
      );
    });
  }

  public pickDrawnObjectAtClientPoint(clientX: number, clientY: number): string | null {
    return this.raycastDrawnObjectAtClientPoint(clientX, clientY);
  }

  public pickPartAtClientPoint(clientX: number, clientY: number): string | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    _rayMouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _rayMouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(_rayMouse, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactableMeshes, true);
    return this.resolveHitPartId(hits);
  }

  public getDrawnObjectsRoot(): THREE.Group {
    return this.handDrawManager.getObjectsRoot();
  }

  public getMeshTopologyStats(): {
    meshes: number;
    vertices: number;
    triangles: number;
    edges: number;
    faces: number;
  } {
    let meshes = 0;
    let vertices = 0;
    let triangles = 0;
    const countRoot = (root: THREE.Object3D) => {
      if (!root.visible) return;
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.visible && !obj.userData.isEdgeOverlay) {
          const geom = obj.geometry;
          const posAttr = geom?.getAttribute?.('position');
          if (!posAttr) return;
          meshes += 1;
          vertices += posAttr.count;
          triangles += geom.index ? geom.index.count / 3 : posAttr.count / 3;
        }
      });
    };
    countRoot(this.modelRoot);
    countRoot(this.handDrawManager.getObjectsRoot());
    const tris = Math.round(triangles);
    return {
      meshes,
      vertices: Math.round(vertices),
      triangles: tris,
      edges: Math.round(tris * 1.5),
      faces: tris,
    };
  }

  public projectNormalizedToDrawPlane(nx: number, ny: number): Vec3Tuple | null {
    return this.normalizedCameraToWorld(nx, ny);
  }

  /**
   * Projects a screen point onto the closest 3D component/object surface (offset slightly outward
   * along the surface normal so Pen Tool ink sits crisply on top of components), falling back
   * to the active 3D drawing plane when hovering empty background or live camera feed.
   */
  public pickSurfaceOrPlaneWorldPoint(clientX: number, clientY: number): Vec3Tuple | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    _rayMouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _rayMouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(_rayMouse, this.camera);

    const targets: THREE.Object3D[] = [
      ...this.handDrawManager.getInteractableMeshes(),
      ...this.interactableMeshes,
    ];
    if (targets.length > 0) {
      const hits = this.raycaster.intersectObjects(targets, true);
      const validHit = hits.find((h) => !h.object.userData?.isEdgeOverlay);
      if (validHit) {
        const pt = validHit.point.clone();
        if (validHit.face?.normal) {
          const worldNormal = validHit.face.normal
            .clone()
            .transformDirection(validHit.object.matrixWorld)
            .normalize();
          pt.addScaledVector(worldNormal, 0.032);
        }
        return [pt.x, pt.y, pt.z];
      }
    }
    return this.handDrawManager.projectNdcToDrawPlane(_rayMouse.x, _rayMouse.y, this.camera);
  }

  public pickDrawnObjectAtNormalized(nx: number, ny: number): string | null {
    const ndcX = (1 - nx) * 2 - 1;
    const ndcY = -(ny * 2 - 1);
    return this.handDrawManager.pickObjectAtNdc(ndcX, ndcY, this.camera);
  }

  private normalizedCameraToWorld(nx: number, ny: number): Vec3Tuple | null {
    // MediaPipe camera X is mirrored relative to screen view
    const ndcX = (1 - nx) * 2 - 1;
    const ndcY = -(ny * 2 - 1);
    return this.handDrawManager.projectNdcToDrawPlane(ndcX, ndcY, this.camera);
  }

  public handleHandDrawCursor(nx: number, ny: number, isPinching: boolean): void {
    if (!this.handDrawConfig.open) return;
    const worldPt = this.normalizedCameraToWorld(nx, ny);
    this.handDrawManager.setCursorWorldPosition(
      worldPt,
      isPinching,
      this.handDrawConfig.drawColor
    );
  }

  public handleHandDrawStart(nx: number, ny: number): void {
    if (!this.handDrawConfig.open) return;
    const worldPt = this.normalizedCameraToWorld(nx, ny);
    if (!worldPt) return;
    this.isHandDrawing = true;
    this.beginDrawStrokeAt(worldPt);
  }

  public handleHandDrawMove(nx: number, ny: number): void {
    if (!this.handDrawConfig.open || !this.isHandDrawing) return;
    const worldPt = this.normalizedCameraToWorld(nx, ny);
    if (!worldPt) return;
    this.continueDrawStrokeAt(worldPt);
  }

  public handleHandDrawEnd(): void {
    if (!this.isHandDrawing) return;
    this.isHandDrawing = false;
    this.finishDrawStroke();
  }

  public handleDualHandDrawStart(
    nx1: number,
    ny1: number,
    nx2: number,
    ny2: number
  ): void {
    if (!this.handDrawConfig.open) return;
    const pt1 = this.normalizedCameraToWorld(nx1, ny1);
    const pt2 = this.normalizedCameraToWorld(nx2, ny2);
    if (!pt1 || !pt2) return;
    this.isDualHandDrawing = true;
    if (this.handDrawConfig.activeTool === 'line3d') {
      this.activeStrokePoints = [pt1];
      this.secondaryStrokePoints = [pt2];
      this.activeTwoHandSpan = null;
    } else {
      this.activeTwoHandSpan = [pt1, pt2];
      this.handDrawManager.updateLiveShapePreview(
        this.handDrawConfig.activeTool,
        pt1,
        pt2,
        this.handDrawConfig.drawColor
      );
      this.renderer.render(this.scene, this.camera);
    }
  }

  public handleDualHandDrawMove(
    nx1: number,
    ny1: number,
    nx2: number,
    ny2: number
  ): void {
    if (!this.handDrawConfig.open || !this.isDualHandDrawing) return;
    const pt1Raw = this.normalizedCameraToWorld(nx1, ny1);
    const pt2Raw = this.normalizedCameraToWorld(nx2, ny2);
    if (!pt1Raw || !pt2Raw) return;

    const tool = this.handDrawConfig.activeTool;
    if (tool === 'line3d') {
      const origin1 = this.activeStrokePoints[0] ?? pt1Raw;
      const origin2 = this.secondaryStrokePoints[0] ?? pt2Raw;
      const snap1 = snapPointToPrimaryAxis(
        origin1,
        pt1Raw,
        this.handDrawConfig.axisSnapEnabled
      );
      const snap2 = snapPointToPrimaryAxis(
        origin2,
        pt2Raw,
        this.handDrawConfig.axisSnapEnabled
      );
      const last1 = this.activeStrokePoints[this.activeStrokePoints.length - 1];
      const last2 = this.secondaryStrokePoints[this.secondaryStrokePoints.length - 1];
      if (
        !last1 ||
        Math.hypot(
          snap1.point[0] - last1[0],
          snap1.point[1] - last1[1],
          snap1.point[2] - last1[2]
        ) >= 0.045
      ) {
        this.activeStrokePoints.push(snap1.point);
        if (this.activeStrokePoints.length >= 2) {
          this.handDrawManager.updateLiveStrokePreview(
            this.activeStrokePoints,
            this.handDrawConfig.drawColor,
            this.handDrawConfig.lineRadius,
            snap1.lockedAxis
          );
        }
      }
      if (
        !last2 ||
        Math.hypot(
          snap2.point[0] - last2[0],
          snap2.point[1] - last2[1],
          snap2.point[2] - last2[2]
        ) >= 0.045
      ) {
        this.secondaryStrokePoints.push(snap2.point);
        if (this.secondaryStrokePoints.length >= 2) {
          this.handDrawManager.updateSecondaryStrokePreview(
            this.secondaryStrokePoints,
            this.handDrawConfig.drawColor,
            this.handDrawConfig.lineRadius,
            snap2.lockedAxis
          );
        }
      }
      this.renderer.render(this.scene, this.camera);
    } else {
      const snap2 = snapPointToPrimaryAxis(
        pt1Raw,
        pt2Raw,
        this.handDrawConfig.axisSnapEnabled
      );
      this.activeTwoHandSpan = [pt1Raw, snap2.point];
      this.handDrawManager.updateLiveShapePreview(
        tool,
        pt1Raw,
        snap2.point,
        this.handDrawConfig.drawColor,
        snap2.lockedAxis
      );
      this.renderer.render(this.scene, this.camera);
    }
  }

  public handleDualHandDrawEnd(): void {
    if (!this.isDualHandDrawing) return;
    this.isDualHandDrawing = false;
    const tool = this.handDrawConfig.activeTool;
    this.handDrawManager.clearPreview();
    this.handDrawManager.clearSecondaryPreview();

    if (tool === 'line3d') {
      if (this.activeStrokePoints.length >= 2) {
        const s1 = simplify3DStrokePoints(this.activeStrokePoints, 0.05, 96);
        if (s1.length >= 2) this.callbacks.onCommitDrawnLine?.(s1);
      }
      if (this.secondaryStrokePoints.length >= 2) {
        const s2 = simplify3DStrokePoints(this.secondaryStrokePoints, 0.05, 96);
        if (s2.length >= 2) this.callbacks.onCommitDrawnLine?.(s2);
      }
    } else if (this.activeTwoHandSpan) {
      const [start, end] = this.activeTwoHandSpan;
      const dist = Math.hypot(
        end[0] - start[0],
        end[1] - start[1],
        end[2] - start[2]
      );
      if (dist >= 0.14) {
        this.callbacks.onCommitDrawnShapeSpan?.(tool, start, end);
      }
    }

    this.activeStrokePoints = [];
    this.secondaryStrokePoints = [];
    this.activeTwoHandSpan = null;
    this.renderer.render(this.scene, this.camera);
  }

  private beginDrawStrokeAt(worldPt: Vec3Tuple): void {
    this.activeStrokePoints = [worldPt];
    this.activeShapeStart = worldPt;
    this.handDrawManager.setCursorWorldPosition(
      worldPt,
      true,
      this.handDrawConfig.drawColor
    );
  }

  private continueDrawStrokeAt(worldPt: Vec3Tuple): void {
    const anchor = this.activeShapeStart ?? this.activeStrokePoints[0] ?? worldPt;
    const snapped = snapPointToPrimaryAxis(
      anchor,
      worldPt,
      this.handDrawConfig.axisSnapEnabled
    );
    const effectivePt = snapped.point;

    this.handDrawManager.setCursorWorldPosition(
      effectivePt,
      true,
      this.handDrawConfig.drawColor
    );
    const tool = this.handDrawConfig.activeTool;
    if (tool === 'line3d') {
      if (this.handDrawConfig.axisSnapEnabled && this.activeShapeStart) {
        // Strict primary-axis line from start to snapped cursor position
        this.activeStrokePoints = [this.activeShapeStart, effectivePt];
        this.handDrawManager.updateLiveStrokePreview(
          this.activeStrokePoints,
          this.handDrawConfig.drawColor,
          this.handDrawConfig.lineRadius,
          snapped.lockedAxis
        );
        this.renderer.render(this.scene, this.camera);
      } else {
        const last = this.activeStrokePoints[this.activeStrokePoints.length - 1];
        if (
          !last ||
          Math.hypot(
            effectivePt[0] - last[0],
            effectivePt[1] - last[1],
            effectivePt[2] - last[2]
          ) >= 0.045
        ) {
          this.activeStrokePoints.push(effectivePt);
          if (this.activeStrokePoints.length >= 2) {
            this.handDrawManager.updateLiveStrokePreview(
              this.activeStrokePoints,
              this.handDrawConfig.drawColor,
              this.handDrawConfig.lineRadius,
              snapped.lockedAxis
            );
            this.renderer.render(this.scene, this.camera);
          }
        }
      }
    } else if (this.activeShapeStart) {
      this.activeStrokePoints = [this.activeShapeStart, effectivePt];
      this.handDrawManager.updateLiveShapePreview(
        tool,
        this.activeShapeStart,
        effectivePt,
        this.handDrawConfig.drawColor,
        snapped.lockedAxis
      );
      this.renderer.render(this.scene, this.camera);
    }
  }

  private finishDrawStroke(): void {
    const tool = this.handDrawConfig.activeTool;
    this.handDrawManager.clearPreview();
    if (tool === 'line3d') {
      if (this.activeStrokePoints.length >= 2) {
        const simplified = simplify3DStrokePoints(this.activeStrokePoints, 0.05, 96);
        if (simplified.length >= 2) {
          this.callbacks.onCommitDrawnLine?.(simplified);
        }
      }
    } else if (this.activeShapeStart && this.activeStrokePoints.length >= 2) {
      const endPt = this.activeStrokePoints[this.activeStrokePoints.length - 1];
      const dist = Math.hypot(
        endPt[0] - this.activeShapeStart[0],
        endPt[1] - this.activeShapeStart[1],
        endPt[2] - this.activeShapeStart[2]
      );
      if (dist >= 0.12) {
        this.callbacks.onCommitDrawnShapeSpan?.(tool, this.activeShapeStart, endPt);
      }
    }
    this.activeStrokePoints = [];
    this.activeShapeStart = null;
  }

  private resolveHitDrawnId(hits: THREE.Intersection[]): string | null {
    for (const hit of hits) {
      if (hit.object.userData?.isEdgeOverlay) continue;
      let cur: THREE.Object3D | null = hit.object;
      while (cur) {
        if (typeof cur.userData?.drawnId === 'string') {
          return cur.userData.drawnId;
        }
        cur = cur.parent;
      }
    }
    return null;
  }

  private raycastDrawnObjectAtClientPoint(clientX: number, clientY: number): string | null {
    const drawnMeshes = this.handDrawManager.getInteractableMeshes();
    if (drawnMeshes.length === 0) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    _rayMouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _rayMouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(_rayMouse, this.camera);
    const drawnHits = this.raycaster.intersectObjects(drawnMeshes, true);
    return this.resolveHitDrawnId(drawnHits);
  }

  private tryCenterDrawnAtPoints(points: ReadonlyArray<{ x: number; y: number }>): boolean {
    if (points.length === 0) return false;
    const now = performance.now();
    if (now - this.lastTwoFingerCenterAt < 180) return false;

    const candidates: Array<{ x: number; y: number }> = [];
    if (points.length >= 2) {
      candidates.push({
        x: (points[0].x + points[1].x) * 0.5,
        y: (points[0].y + points[1].y) * 0.5,
      });
    }
    for (const pt of points) {
      candidates.push(pt);
    }

    for (const pt of candidates) {
      const drawnId = this.raycastDrawnObjectAtClientPoint(pt.x, pt.y);
      if (drawnId) {
        this.lastTwoFingerCenterAt = now;
        this.callbacks.onCenterDrawnObject?.(drawnId);
        return true;
      }
    }
    return false;
  }

  private raycastPartAtClientPoint(clientX: number, clientY: number): string | null {
    if (this.interactableMeshes.length === 0) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    _rayMouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _rayMouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(_rayMouse, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactableMeshes, true);
    return this.resolveHitPartId(hits);
  }

  private getCameraRightAndUp(): { camRight: Vec3Tuple; camUp: Vec3Tuple } {
    this.camera.updateMatrixWorld();
    const m = this.camera.matrixWorld.elements;
    const rightLen = Math.hypot(m[0], m[1], m[2]) || 1;
    const upLen = Math.hypot(m[4], m[5], m[6]) || 1;
    return {
      camRight: [m[0] / rightLen, m[1] / rightLen, m[2] / rightLen],
      camUp: [m[4] / upLen, m[5] / upLen, m[6] / upLen],
    };
  }

  private applyTwoFingerSwipeRotation(deltaYawRad: number, deltaPitchRad: number): void {
    const selectedDrawnId =
      this.selectedDrawnIds.length > 0
        ? this.selectedDrawnIds[this.selectedDrawnIds.length - 1]
        : null;
    const target = resolveTwoFingerSwipeTarget({
      selectedDrawnId,
      selectedPartId: this.selectedPartId,
    });

    if (target.kind === 'drawn') {
      const curRot = this.handDrawManager.getObjectRotation(target.id) ?? [0, 0, 0];
      const nextRot = applyTwoFingerRotationToEuler(curRot, deltaYawRad, deltaPitchRad, 1.8);
      this.handDrawManager.setObjectRotationImmediate(target.id, nextRot);
      this.renderer.domElement.dataset.rotatedDrawnEuler = `${target.id}:${nextRot[0].toFixed(3)},${nextRot[1].toFixed(3)},${nextRot[2].toFixed(3)}`;
      this.callbacks.onRotateDrawnObject?.(target.id, nextRot, true);
      this.renderer.render(this.scene, this.camera);
      return;
    }

    if (target.kind === 'part') {
      const prevOv = this.partOverrides[target.id] ?? {};
      const curRot: Vec3Tuple = prevOv.customRotation ?? [0, 0, 0];
      const nextRot = applyTwoFingerRotationToEuler(curRot, deltaYawRad, deltaPitchRad, 1.8);
      this.partOverrides = {
        ...this.partOverrides,
        [target.id]: {
          ...prevOv,
          customRotation: nextRot,
        },
      };
      const entry = this.partEntries.get(target.id);
      if (entry) {
        entry.group.rotation.set(
          entry.baseRot.x + nextRot[0],
          entry.baseRot.y + nextRot[1],
          entry.baseRot.z + nextRot[2]
        );
      }
      this.renderer.domElement.dataset.rotatedPartEuler = `${target.id}:${nextRot[0].toFixed(3)},${nextRot[1].toFixed(3)},${nextRot[2].toFixed(3)}`;
      this.callbacks.onRotatePart?.(target.id, nextRot, true);
      this.renderer.render(this.scene, this.camera);
      return;
    }

    // Background selected (no specific object/part selected): rotate the total 3D design/scene
    this.rotateCameraByHand(deltaYawRad, deltaPitchRad);
  }

  private handleWheel = (e: WheelEvent): void => {
    e.preventDefault();
    const action = computeTwoFingerWheelAction({
      deltaX: e.deltaX,
      deltaY: e.deltaY,
      ctrlKey: e.ctrlKey,
      metaKey: e.metaKey,
      deltaMode: e.deltaMode,
    });
    if (action.kind === 'zoom') {
      this.zoomCameraByFactor(action.zoomFactor);
    } else {
      this.applyTwoFingerSwipeRotation(action.deltaYawRad, action.deltaPitchRad);
    }
  };

  private handleDoubleClick = (e: MouseEvent): void => {
    const mode = resolveMouseToolCanvasMode({
      activeTool: this.activeMouseTool,
      pointerDrawArmed: this.handDrawConfig.pointerDrawArmed,
    });
    if (mode === 'draw') return;
    const hitPartId = this.raycastPartAtClientPoint(e.clientX, e.clientY);
    if (hitPartId) {
      this.callbacks.onToggleDetachPartByMouse?.(hitPartId);
    }
  };

  private handleTouchStart = (e: TouchEvent): void => {
    const now = performance.now();
    for (let i = 0; i < e.changedTouches.length; i += 1) {
      const t = e.changedTouches[i];
      this.activeTouchStarts.set(t.identifier, {
        x: t.clientX,
        y: t.clientY,
        time: now,
      });
    }

    if (e.touches.length === 2) {
      const t0 = e.touches[0];
      const t1 = e.touches[1];
      const start0 = this.activeTouchStarts.get(t0.identifier)?.time ?? now;
      const start1 = this.activeTouchStarts.get(t1.identifier)?.time ?? now;
      this.twoFingerTouchPrev = [
        { x: t0.clientX, y: t0.clientY },
        { x: t1.clientX, y: t1.clientY },
      ];
      this.twoFingerTapCandidate = {
        active: true,
        startedAt: Math.min(start0, start1),
        maxMovePx: 0,
        points: [
          { x: t0.clientX, y: t0.clientY },
          { x: t1.clientX, y: t1.clientY },
        ],
      };
      // Cancel any in-progress 1-finger drag or draw when second finger lands
      this.unifiedDragState = null;
      if (this.isPointerDrawing) {
        this.isPointerDrawing = false;
        this.controls.enabled = true;
        this.activeStrokePoints = [];
        this.activeShapeStart = null;
        this.handDrawManager.clearPreview();
      }
    } else if (e.touches.length > 2) {
      this.twoFingerTapCandidate = null;
      this.twoFingerTouchPrev = null;
      let cx = 0;
      let cy = 0;
      const n = Math.min(10, e.touches.length);
      for (let i = 0; i < n; i += 1) {
        cx += e.touches[i].clientX;
        cy += e.touches[i].clientY;
      }
      cx /= n;
      cy /= n;
      let spread = 0;
      for (let i = 0; i < n; i += 1) {
        spread += Math.hypot(e.touches[i].clientX - cx, e.touches[i].clientY - cy);
      }
      spread /= n;
      const angle = Math.atan2(e.touches[1].clientY - e.touches[0].clientY, e.touches[1].clientX - e.touches[0].clientX);
      this.multiTouchPrev = { cx, cy, spread: Math.max(12, spread), angle, count: n };
    }
  };

  private handleTouchMove = (e: TouchEvent): void => {
    if (this.designLocked) return;

    if (e.touches.length >= 3) {
      if (e.cancelable) e.preventDefault();
      const n = Math.min(10, e.touches.length);
      let cx = 0;
      let cy = 0;
      for (let i = 0; i < n; i += 1) {
        cx += e.touches[i].clientX;
        cy += e.touches[i].clientY;
      }
      cx /= n;
      cy /= n;
      let spread = 0;
      for (let i = 0; i < n; i += 1) {
        spread += Math.hypot(e.touches[i].clientX - cx, e.touches[i].clientY - cy);
      }
      spread /= n;
      const angle = Math.atan2(e.touches[1].clientY - e.touches[0].clientY, e.touches[1].clientX - e.touches[0].clientX);
      if (this.multiTouchPrev && this.multiTouchPrev.count === n) {
        const dx = cx - this.multiTouchPrev.cx;
        const dy = cy - this.multiTouchPrev.cy;
        const yawDelta = dx * 0.0085;
        const pitchDelta = dy * 0.0065;
        const dAngle = angle - this.multiTouchPrev.angle;
        if (Math.abs(yawDelta) > 0.0005 || Math.abs(pitchDelta) > 0.0005 || Math.abs(dAngle) > 0.001) {
          this.applyTwoFingerSwipeRotation(yawDelta + dAngle * 0.65, pitchDelta);
        }
        const zoomFactor = spread / Math.max(12, this.multiTouchPrev.spread);
        if (Math.abs(zoomFactor - 1) > 0.004 && zoomFactor > 0.6 && zoomFactor < 1.5) {
          this.zoomCameraByFactor(zoomFactor);
        }
      }
      this.multiTouchPrev = { cx, cy, spread: Math.max(12, spread), angle, count: n };
      return;
    }

    if (e.touches.length === 2) {
      if (e.cancelable) e.preventDefault();
      const nextP0: TouchPoint2D = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      const nextP1: TouchPoint2D = { x: e.touches[1].clientX, y: e.touches[1].clientY };

      if (this.twoFingerTouchPrev) {
        const delta = computeTwoFingerTouchDelta(
          this.twoFingerTouchPrev[0],
          this.twoFingerTouchPrev[1],
          nextP0,
          nextP1
        );
        if (Math.abs(delta.deltaYawRad) > 0.0001 || Math.abs(delta.deltaPitchRad) > 0.0001) {
          this.applyTwoFingerSwipeRotation(delta.deltaYawRad, delta.deltaPitchRad);
        }
        if (Math.abs(delta.zoomFactor - 1) > 0.002) {
          this.zoomCameraByFactor(delta.zoomFactor);
        }
      }
      this.twoFingerTouchPrev = [nextP0, nextP1];
    }

    if (!this.twoFingerTapCandidate?.active) return;
    for (let i = 0; i < e.touches.length; i += 1) {
      const t = e.touches[i];
      const origin = this.activeTouchStarts.get(t.identifier);
      if (origin) {
        const dist = Math.hypot(t.clientX - origin.x, t.clientY - origin.y);
        if (dist > this.twoFingerTapCandidate.maxMovePx) {
          this.twoFingerTapCandidate.maxMovePx = dist;
        }
      }
    }
    if (e.touches.length === 2) {
      this.twoFingerTapCandidate.points = [
        { x: e.touches[0].clientX, y: e.touches[0].clientY },
        { x: e.touches[1].clientX, y: e.touches[1].clientY },
      ];
    }
  };

  private handleTouchEnd = (e: TouchEvent): void => {
    const now = performance.now();
    for (let i = 0; i < e.changedTouches.length; i += 1) {
      this.activeTouchStarts.delete(e.changedTouches[i].identifier);
    }

    if (e.touches.length < 2) {
      this.twoFingerTouchPrev = null;
    }
    if (e.touches.length < 3) {
      this.multiTouchPrev = null;
    }

    if (e.touches.length === 0 && this.twoFingerTapCandidate?.active) {
      const candidate = this.twoFingerTapCandidate;
      this.twoFingerTapCandidate = null;
      const isQuickTwoFingerTap = evaluateTwoFingerTapGesture({
        touchCount: candidate.points.length,
        durationMs: now - candidate.startedAt,
        maxMovementPx: candidate.maxMovePx,
      });
      if (isQuickTwoFingerTap && this.tryCenterDrawnAtPoints(candidate.points)) {
        if (e.cancelable) e.preventDefault();
      }
    }
  };

  private handleTouchCancel = (): void => {
    this.activeTouchStarts.clear();
    this.twoFingerTapCandidate = null;
    this.twoFingerTouchPrev = null;
  };

  private handleContextMenu = (e: MouseEvent): void => {
    if (this.suppressNextContextMenu) {
      this.suppressNextContextMenu = false;
      e.preventDefault();
      return;
    }
    // Suppress browser context menu on 3D canvas so right-click tap/drag works smoothly
    if (
      this.raycastDrawnObjectAtClientPoint(e.clientX, e.clientY) ||
      this.raycastPartAtClientPoint(e.clientX, e.clientY)
    ) {
      e.preventDefault();
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };

    if (e.button === 2) {
      this.rightButtonDownAt = performance.now();
      this.rightDragOrbitState = {
        pointerId: e.pointerId,
        lastClientX: e.clientX,
        lastClientY: e.clientY,
        moved: false,
      };
      return;
    }

    // Track simultaneous touch PointerEvents for multi-touch two-finger orbit/tap
    if (e.pointerType === 'touch') {
      const now = performance.now();
      this.activeTouchPointers.set(e.pointerId, { x: e.clientX, y: e.clientY, time: now });
      if (this.activeTouchPointers.size === 2) {
        const entries = Array.from(this.activeTouchPointers.values());
        this.pointerTwoFingerCandidate = {
          active: true,
          startedAt: Math.min(entries[0].time, entries[1].time),
          maxMovePx: 0,
          points: entries.map((pt) => ({ x: pt.x, y: pt.y })),
        };
        this.unifiedDragState = null;
        if (this.isPointerDrawing) {
          this.isPointerDrawing = false;
          this.controls.enabled = true;
          this.activeStrokePoints = [];
          this.activeShapeStart = null;
          this.handDrawManager.clearPreview();
        }
        return;
      } else if (this.activeTouchPointers.size > 2) {
        this.pointerTwoFingerCandidate = null;
        this.unifiedDragState = null;
        return;
      }
    }

    if (e.button !== 0 && e.pointerType !== 'touch') return;

    const hitDrawnId = this.raycastDrawnObjectAtClientPoint(e.clientX, e.clientY);
    const hitPartId = hitDrawnId ? null : this.raycastPartAtClientPoint(e.clientX, e.clientY);
    const selectedDrawnId =
      this.selectedDrawnIds.length > 0
        ? this.selectedDrawnIds[this.selectedDrawnIds.length - 1]
        : null;

    const effectiveHandSubMode: HandSubMode =
      this.activeMouseTool === 'hand_pan'
        ? e.shiftKey
          ? 'size'
          : e.altKey
            ? 'rotate'
            : this.handSubMode
        : this.handSubMode;

    const toolMode = resolveMouseToolCanvasMode({
      activeTool: this.activeMouseTool,
      pointerDrawArmed: this.handDrawConfig.pointerDrawArmed,
      handSubMode: effectiveHandSubMode,
    });

    // Click-apply Photoshop edit tools (eraser, paint bucket, eyedropper, dodge, burn, clone, spot heal, zoom)
    if (toolMode === 'click_tool') {
      return;
    }

    // Hand Orbit tool: left-click drag rotates the entire 3D scene directly with the mouse
    if (toolMode === 'orbit_scene') {
      this.unifiedDragState = {
        pointerId: e.pointerId,
        mode: 'orbit',
        kind: 'scene',
        targetId: null,
        startClientX: e.clientX,
        startClientY: e.clientY,
        lastClientX: e.clientX,
        lastClientY: e.clientY,
        moved: false,
        distanceToTarget: this.camera.position.distanceTo(this.controls.target),
        currentOffset: [0, 0, 0],
        currentRotation: [0, 0, 0],
        initialScale: 1,
        currentScale: 1,
      };
      return;
    }

    const effectiveHitPartId = this.activeMouseTool === 'hand_pan' ? null : hitPartId;

    // Hand Size mode: left-click drag scales the hit/selected drawn object, selected part, or whole active 3D model
    if (toolMode === 'scale_target') {
      const target = resolveUnifiedDragTarget({
        hitDrawnId,
        hitPartId: effectiveHitPartId,
        selectedDrawnId,
        selectedPartId: this.selectedPartId,
        hasActiveModel: Boolean(this.currentModel && this.modelRoot.visible),
        pointerDrawArmed: false,
      });
      if (target.kind === 'drawn') {
        const curScale = this.handDrawManager.getObjectUniformScale(target.id) ?? 1;
        this.unifiedDragState = {
          pointerId: e.pointerId,
          mode: 'scale',
          kind: 'drawn',
          targetId: target.id,
          startClientX: e.clientX,
          startClientY: e.clientY,
          lastClientX: e.clientX,
          lastClientY: e.clientY,
          moved: false,
          distanceToTarget: 5,
          currentOffset: [0, 0, 0],
          currentRotation: [0, 0, 0],
          initialScale: curScale,
          currentScale: curScale,
        };
        return;
      }
      if (target.kind === 'part') {
        const prevMult = this.partOverrides[target.id]?.scaleMultiplier ?? [1, 1, 1];
        const curScale = (prevMult[0] + prevMult[1] + prevMult[2]) / 3;
        this.unifiedDragState = {
          pointerId: e.pointerId,
          mode: 'scale',
          kind: 'part',
          targetId: target.id,
          startClientX: e.clientX,
          startClientY: e.clientY,
          lastClientX: e.clientX,
          lastClientY: e.clientY,
          moved: false,
          distanceToTarget: 5,
          currentOffset: [0, 0, 0],
          currentRotation: [0, 0, 0],
          initialScale: curScale,
          currentScale: curScale,
        };
        return;
      }
      if (target.kind === 'model') {
        this.unifiedDragState = {
          pointerId: e.pointerId,
          mode: 'scale',
          kind: 'model',
          targetId: null,
          startClientX: e.clientX,
          startClientY: e.clientY,
          lastClientX: e.clientX,
          lastClientY: e.clientY,
          moved: false,
          distanceToTarget: 5,
          currentOffset: [0, 0, 0],
          currentRotation: [0, 0, 0],
          initialScale: this.modelUserScale,
          currentScale: this.modelUserScale,
        };
        return;
      }
    }

    // Transform / Rotate tool (or Hand Rotate sub-mode): left-click drag rotates hit/selected object, part, or active model
    if (toolMode === 'rotate_target') {
      const target = resolveUnifiedDragTarget({
        hitDrawnId,
        hitPartId: effectiveHitPartId,
        selectedDrawnId,
        selectedPartId: this.selectedPartId,
        hasActiveModel: Boolean(this.currentModel && this.modelRoot.visible),
        pointerDrawArmed: false,
      });
      if (target.kind === 'drawn') {
        const curRot = this.handDrawManager.getObjectRotation(target.id) ?? [0, 0, 0];
        this.unifiedDragState = {
          pointerId: e.pointerId,
          mode: 'rotate',
          kind: 'drawn',
          targetId: target.id,
          startClientX: e.clientX,
          startClientY: e.clientY,
          lastClientX: e.clientX,
          lastClientY: e.clientY,
          moved: false,
          distanceToTarget: 5,
          currentOffset: [0, 0, 0],
          currentRotation: [...curRot] as Vec3Tuple,
          initialScale: 1,
          currentScale: 1,
        };
        return;
      }
      if (target.kind === 'part') {
        const curRot: Vec3Tuple = this.partOverrides[target.id]?.customRotation ?? [0, 0, 0];
        this.unifiedDragState = {
          pointerId: e.pointerId,
          mode: 'rotate',
          kind: 'part',
          targetId: target.id,
          startClientX: e.clientX,
          startClientY: e.clientY,
          lastClientX: e.clientX,
          lastClientY: e.clientY,
          moved: false,
          distanceToTarget: 5,
          currentOffset: [0, 0, 0],
          currentRotation: [curRot[0], curRot[1], curRot[2]],
          initialScale: 1,
          currentScale: 1,
        };
        return;
      }
      this.unifiedDragState = {
        pointerId: e.pointerId,
        mode: 'rotate',
        kind: 'model',
        targetId: null,
        startClientX: e.clientX,
        startClientY: e.clientY,
        lastClientX: e.clientX,
        lastClientY: e.clientY,
        moved: false,
        distanceToTarget: 5,
        currentOffset: [0, 0, 0],
        currentRotation: [
          this.modelUserRotation.x,
          this.modelUserRotation.y,
          this.modelUserRotation.z,
        ],
        initialScale: 1,
        currentScale: 1,
      };
      return;
    }

    const target = resolveUnifiedDragTarget({
      hitDrawnId,
      hitPartId: effectiveHitPartId,
      selectedDrawnId,
      selectedPartId: this.selectedPartId,
      hasActiveModel: Boolean(this.currentModel && this.modelRoot.visible),
      pointerDrawArmed: toolMode === 'draw',
    });

    if (target.kind === 'draw') {
      const worldPt = this.pickSurfaceOrPlaneWorldPoint(e.clientX, e.clientY);
      if (worldPt) {
        this.isPointerDrawing = true;
        this.controls.enabled = false;
        this.beginDrawStrokeAt(worldPt);
      }
      return;
    }

    if (this.designLocked) {
      return;
    }

    if (target.kind === 'drawn') {
      const startPos = this.handDrawManager.getObjectPosition(target.id) ?? [0, 0, 0];
      _vA.set(startPos[0], startPos[1], startPos[2]);
      const dist = Math.max(1.0, this.camera.position.distanceTo(_vA));
      this.unifiedDragState = {
        pointerId: e.pointerId,
        mode: 'move',
        kind: 'drawn',
        targetId: target.id,
        startClientX: e.clientX,
        startClientY: e.clientY,
        lastClientX: e.clientX,
        lastClientY: e.clientY,
        moved: false,
        distanceToTarget: dist,
        currentOffset: [...startPos] as Vec3Tuple,
        currentRotation: [0, 0, 0],
        initialScale: 1,
        currentScale: 1,
      };
      return;
    }

    if (target.kind === 'part') {
      const prevOffset = this.partOverrides[target.id]?.customOffset ?? [0, 0, 0];
      const entry = this.partEntries.get(target.id);
      let dist = this.camera.position.distanceTo(this.controls.target);
      if (entry) {
        entry.group.getWorldPosition(_vA);
        dist = Math.max(1.0, this.camera.position.distanceTo(_vA));
      }
      this.unifiedDragState = {
        pointerId: e.pointerId,
        mode: 'move',
        kind: 'part',
        targetId: target.id,
        startClientX: e.clientX,
        startClientY: e.clientY,
        lastClientX: e.clientX,
        lastClientY: e.clientY,
        moved: false,
        distanceToTarget: dist,
        currentOffset: [prevOffset[0], prevOffset[1], prevOffset[2]],
        currentRotation: [0, 0, 0],
        initialScale: 1,
        currentScale: 1,
      };
      return;
    }

    if (target.kind === 'model') {
      const dist = Math.max(1.2, this.camera.position.distanceTo(this.modelRoot.position));
      this.unifiedDragState = {
        pointerId: e.pointerId,
        mode: 'move',
        kind: 'model',
        targetId: null,
        startClientX: e.clientX,
        startClientY: e.clientY,
        lastClientX: e.clientX,
        lastClientY: e.clientY,
        moved: false,
        distanceToTarget: dist,
        currentOffset: [
          this.modelUserOffset.x,
          this.modelUserOffset.y,
          this.modelUserOffset.z,
        ],
        currentRotation: [0, 0, 0],
        initialScale: 1,
        currentScale: 1,
      };
    }
  };

  private handlePointerCancel = (e: PointerEvent): void => {
    if (this.unifiedDragState?.pointerId === e.pointerId) {
      this.unifiedDragState = null;
    }
    if (this.rightDragOrbitState?.pointerId === e.pointerId) {
      this.rightDragOrbitState = null;
    }
    if (e.pointerType === 'touch') {
      this.activeTouchPointers.delete(e.pointerId);
      if (this.activeTouchPointers.size === 0) {
        this.pointerTwoFingerCandidate = null;
      }
    }
  };

  private resolveHitPartId(hits: THREE.Intersection[]): string | null {
    for (const hit of hits) {
      if (hit.object.userData?.isEdgeOverlay) continue;
      let cur: THREE.Object3D | null = hit.object;
      while (cur) {
        if (typeof cur.userData?.partId === 'string') {
          return cur.userData.partId;
        }
        cur = cur.parent;
      }
    }
    return null;
  }

  private handlePointerUp = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') {
      const now = performance.now();
      this.activeTouchPointers.delete(e.pointerId);
      if (this.activeTouchPointers.size === 0 && this.pointerTwoFingerCandidate?.active) {
        const candidate = this.pointerTwoFingerCandidate;
        this.pointerTwoFingerCandidate = null;
        if (
          evaluateTwoFingerTapGesture({
            touchCount: candidate.points.length,
            durationMs: now - candidate.startedAt,
            maxMovementPx: candidate.maxMovePx,
          }) &&
          this.tryCenterDrawnAtPoints(candidate.points)
        ) {
          return;
        }
      }
    }

    if (this.isPointerDrawing) {
      this.isPointerDrawing = false;
      this.controls.enabled = true;
      this.finishDrawStroke();
      return;
    }

    const moveDist = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y
    );

    // Right-click drag orbits; quick right-click tap centers drawn object or detaches/re-attaches 3D part
    if (e.button === 2) {
      const wasRightDragMoved = Boolean(this.rightDragOrbitState?.moved);
      this.rightDragOrbitState = null;
      if (wasRightDragMoved) {
        this.suppressNextContextMenu = true;
        return;
      }
      const durationMs = performance.now() - this.rightButtonDownAt;
      if (moveDist <= 8 && durationMs <= 340) {
        const hitDrawnId = this.raycastDrawnObjectAtClientPoint(e.clientX, e.clientY);
        if (hitDrawnId) {
          this.suppressNextContextMenu = true;
          this.lastTwoFingerCenterAt = performance.now();
          this.callbacks.onCenterDrawnObject?.(hitDrawnId);
          return;
        }
        const hitPartId = this.raycastPartAtClientPoint(e.clientX, e.clientY);
        if (hitPartId) {
          this.suppressNextContextMenu = true;
          this.callbacks.onToggleDetachPartByMouse?.(hitPartId);
          return;
        }
      }
      return;
    }

    // Complete 1-finger / left-click unified move, rotate, or orbit drag
    if (this.unifiedDragState && this.unifiedDragState.pointerId === e.pointerId) {
      const drag = this.unifiedDragState;
      this.unifiedDragState = null;
      this.updateCanvasCursorForTool();
      if (drag.moved) {
        if (drag.mode === 'move') {
          if (drag.kind === 'drawn' && drag.targetId) {
            this.callbacks.onDragMoveDrawnObject?.(drag.targetId, drag.currentOffset, true);
            this.callbacks.onSelectDrawnObject?.(drag.targetId, false);
          } else if (drag.kind === 'part' && drag.targetId) {
            this.callbacks.onDragMovePart?.(drag.targetId, drag.currentOffset, true);
            this.callbacks.onSelectPart(drag.targetId, false);
          }
        } else if (drag.mode === 'rotate') {
          if (drag.kind === 'drawn' && drag.targetId) {
            this.callbacks.onRotateDrawnObject?.(drag.targetId, drag.currentRotation, true);
            this.callbacks.onSelectDrawnObject?.(drag.targetId, false);
          } else if (drag.kind === 'part' && drag.targetId) {
            this.callbacks.onRotatePart?.(drag.targetId, drag.currentRotation, true);
            this.callbacks.onSelectPart(drag.targetId, false);
          }
        } else if (drag.mode === 'scale') {
          if (drag.kind === 'drawn' && drag.targetId) {
            this.callbacks.onScaleDrawnObject?.(drag.targetId, drag.currentScale, true);
            this.callbacks.onSelectDrawnObject?.(drag.targetId, false);
          } else if (drag.kind === 'part' && drag.targetId) {
            const s = drag.currentScale;
            this.callbacks.onScalePart?.(drag.targetId, [s, s, s], true);
            this.callbacks.onSelectPart(drag.targetId, false);
          }
        }
        return;
      }
    }

    // Only treat as a click if user did not drag
    if (moveDist > 6) return;

    // Ignore trailing single-pointer click immediately after a 2-finger tap center
    if (performance.now() - this.lastTwoFingerCenterAt < 220) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    _rayMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _rayMouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(_rayMouse, this.camera);

    const drawnMeshes = this.handDrawManager.getInteractableMeshes();
    let hitDrawnId: string | null = null;
    if (drawnMeshes.length > 0) {
      const drawnHits = this.raycaster.intersectObjects(drawnMeshes, true);
      hitDrawnId = this.resolveHitDrawnId(drawnHits);
    }
    const hits = hitDrawnId
      ? []
      : this.raycaster.intersectObjects(this.interactableMeshes, true);
    const hitPartId = hitDrawnId ? null : this.resolveHitPartId(hits);

    const toolMode = resolveMouseToolCanvasMode({
      activeTool: this.activeMouseTool,
      pointerDrawArmed: this.handDrawConfig.pointerDrawArmed,
      handSubMode: this.handSubMode,
    });
    if (toolMode === 'click_tool') {
      this.callbacks.onApplyCanvasToolClick?.(this.activeMouseTool, hitDrawnId, hitPartId);
      return;
    }

    if (hitDrawnId) {
      this.callbacks.onSelectDrawnObject?.(
        hitDrawnId,
        e.shiftKey || e.metaKey || e.ctrlKey
      );
      return;
    }

    if (!hitPartId && !(e.shiftKey || e.metaKey || e.ctrlKey)) {
      this.selectedPartId = null;
      this.selectedPartIds = [];
      this.selectedDrawnIds = [];
    }
    this.callbacks.onSelectPart(hitPartId, e.shiftKey || e.metaKey || e.ctrlKey);
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (e.pointerType === 'touch' && this.pointerTwoFingerCandidate?.active) {
      const origin = this.activeTouchPointers.get(e.pointerId);
      if (origin) {
        const dist = Math.hypot(e.clientX - origin.x, e.clientY - origin.y);
        if (dist > this.pointerTwoFingerCandidate.maxMovePx) {
          this.pointerTwoFingerCandidate.maxMovePx = dist;
        }
      }
    }

    // Right-button mouse drag orbits camera
    if (this.rightDragOrbitState && e.pointerId === this.rightDragOrbitState.pointerId) {
      const dx = e.clientX - this.rightDragOrbitState.lastClientX;
      const dy = e.clientY - this.rightDragOrbitState.lastClientY;
      this.rightDragOrbitState.lastClientX = e.clientX;
      this.rightDragOrbitState.lastClientY = e.clientY;
      if (Math.hypot(dx, dy) > 0.5) {
        this.rightDragOrbitState.moved = true;
        this.rotateCameraByHand(-dx * 0.0065, -dy * 0.0065);
      }
      return;
    }

    // Unified 1-finger / left-click drag moves grabbed/selected drawn object, model part, or whole model
    if (
      this.unifiedDragState &&
      e.pointerId === this.unifiedDragState.pointerId &&
      this.activeTouchPointers.size <= 1
    ) {
      const drag = this.unifiedDragState;
      const totalDist = Math.hypot(
        e.clientX - drag.startClientX,
        e.clientY - drag.startClientY
      );
      const stepDx = e.clientX - drag.lastClientX;
      const stepDy = e.clientY - drag.lastClientY;
      drag.lastClientX = e.clientX;
      drag.lastClientY = e.clientY;

      if (!drag.moved && totalDist < 3) {
        return;
      }
      drag.moved = true;
      this.renderer.domElement.style.cursor = 'grabbing';

      // Hand Orbit tool: drag orbits total scene
      if (drag.mode === 'orbit') {
        this.rotateCameraByHand(-stepDx * 0.007, -stepDy * 0.007);
        return;
      }

      // Hand Size mode: drag down/left decreases size, up/right increases size
      if (drag.mode === 'scale') {
        this.renderer.domElement.style.cursor = 'ns-resize';
        const nextScale = computeHandScaleFromDrag(
          drag.initialScale,
          e.clientX - drag.startClientX,
          e.clientY - drag.startClientY,
          0.25,
          3.0
        );
        drag.currentScale = nextScale;
        if (drag.kind === 'drawn' && drag.targetId) {
          this.handDrawManager.setObjectUniformScaleImmediate(drag.targetId, nextScale);
          this.renderer.domElement.dataset.scaledDrawn = `${drag.targetId}:${nextScale.toFixed(3)}`;
          this.callbacks.onScaleDrawnObject?.(drag.targetId, nextScale, false);
          this.emitSelectedBoundsIfChanged();
          this.renderer.render(this.scene, this.camera);
          return;
        }
        if (drag.kind === 'part' && drag.targetId) {
          const prevOv = this.partOverrides[drag.targetId] ?? {};
          const nextMult: Vec3Tuple = [nextScale, nextScale, nextScale];
          this.partOverrides = {
            ...this.partOverrides,
            [drag.targetId]: {
              ...prevOv,
              scaleMultiplier: nextMult,
            },
          };
          const entry = this.partEntries.get(drag.targetId);
          if (entry) {
            const ts = computePartEffectiveScale(entry.part, this.partOverrides[drag.targetId]);
            entry.targetScale.set(ts[0], ts[1], ts[2]);
            entry.currentScale.set(ts[0], ts[1], ts[2]);
            entry.group.scale.set(ts[0], ts[1], ts[2]);
          }
          this.renderer.domElement.dataset.scaledPart = `${drag.targetId}:${nextScale.toFixed(3)}`;
          this.callbacks.onScalePart?.(drag.targetId, nextMult, false);
          this.emitSelectedBoundsIfChanged();
          this.renderer.render(this.scene, this.camera);
          return;
        }
        this.modelUserScale = nextScale;
        this.modelRoot.scale.setScalar(this.modelUserScale);
        this.syncCanvasTelemetryAttrs();
        this.emitSelectedBoundsIfChanged();
        this.renderer.render(this.scene, this.camera);
        return;
      }

      // Free Transform / Rotate tool: drag rotates target object, part, or whole model with mouse
      if (drag.mode === 'rotate') {
        const dYaw = -stepDx * 0.01;
        const dPitch = -stepDy * 0.01;
        const nextRot = applyTwoFingerRotationToEuler(drag.currentRotation, dYaw, dPitch, 1.0);
        drag.currentRotation = nextRot;
        if (drag.kind === 'drawn' && drag.targetId) {
          this.handDrawManager.setObjectRotationImmediate(drag.targetId, nextRot);
          this.renderer.domElement.dataset.rotatedDrawnEuler = `${drag.targetId}:${nextRot[0].toFixed(3)},${nextRot[1].toFixed(3)},${nextRot[2].toFixed(3)}`;
          this.callbacks.onRotateDrawnObject?.(drag.targetId, nextRot, false);
          this.renderer.render(this.scene, this.camera);
          return;
        }
        if (drag.kind === 'part' && drag.targetId) {
          const prevOv = this.partOverrides[drag.targetId] ?? {};
          this.partOverrides = {
            ...this.partOverrides,
            [drag.targetId]: {
              ...prevOv,
              customRotation: nextRot,
            },
          };
          const entry = this.partEntries.get(drag.targetId);
          if (entry) {
            entry.group.rotation.set(
              entry.baseRot.x + nextRot[0],
              entry.baseRot.y + nextRot[1],
              entry.baseRot.z + nextRot[2]
            );
          }
          this.renderer.domElement.dataset.rotatedPartEuler = `${drag.targetId}:${nextRot[0].toFixed(3)},${nextRot[1].toFixed(3)},${nextRot[2].toFixed(3)}`;
          this.callbacks.onRotatePart?.(drag.targetId, nextRot, false);
          this.renderer.render(this.scene, this.camera);
          return;
        }
        this.modelUserRotation.set(nextRot[0], nextRot[1], nextRot[2]);
        this.modelRoot.rotation.set(
          this.modelUserRotation.x,
          this.modelUserRotation.y + this.gameDrivePose.yawRad,
          this.modelUserRotation.z
        );
        this.renderer.domElement.dataset.rotatedModelEuler = `${nextRot[0].toFixed(3)},${nextRot[1].toFixed(3)},${nextRot[2].toFixed(3)}`;
        this.renderer.render(this.scene, this.camera);
        return;
      }

      const rect = this.renderer.domElement.getBoundingClientRect();
      const { camRight, camUp } = this.getCameraRightAndUp();
      const worldDelta = computeCameraPlaneDragDelta({
        deltaPxX: stepDx,
        deltaPxY: stepDy,
        viewportHeight: Math.max(1, rect.height),
        fovDeg: this.camera.fov,
        distanceToTarget: drag.distanceToTarget,
        camRight,
        camUp,
      });

      if (drag.kind === 'drawn' && drag.targetId) {
        const nextPos = clampVec3Offset(
          [
            drag.currentOffset[0] + worldDelta[0],
            drag.currentOffset[1] + worldDelta[1],
            drag.currentOffset[2] + worldDelta[2],
          ],
          9.0
        );
        drag.currentOffset = nextPos;
        this.handDrawManager.setObjectPositionImmediate(drag.targetId, nextPos);
        this.callbacks.onDragMoveDrawnObject?.(drag.targetId, nextPos, false);
        this.renderer.render(this.scene, this.camera);
        return;
      }

      if (drag.kind === 'part' && drag.targetId) {
        _vA.set(worldDelta[0], worldDelta[1], worldDelta[2]);
        const invQuat = this.modelRoot.quaternion.clone().invert();
        _vA.applyQuaternion(invQuat);
        const invScale = 1 / Math.max(0.1, this.modelUserScale);
        _vA.multiplyScalar(invScale);

        const nextOffset = clampVec3Offset(
          [
            drag.currentOffset[0] + _vA.x,
            drag.currentOffset[1] + _vA.y,
            drag.currentOffset[2] + _vA.z,
          ],
          7.5
        );
        drag.currentOffset = nextOffset;
        const prevOv = this.partOverrides[drag.targetId] ?? {};
        this.partOverrides = {
          ...this.partOverrides,
          [drag.targetId]: {
            ...prevOv,
            customOffset: nextOffset,
          },
        };
        const entry = this.partEntries.get(drag.targetId);
        if (entry) {
          const tp = computePartTargetPosition(
            entry.part,
            this.explodeLevel,
            this.partOverrides[drag.targetId]
          );
          entry.targetPos.set(tp[0], tp[1], tp[2]);
          entry.currentPos.set(tp[0], tp[1], tp[2]);
          entry.group.position.set(tp[0], tp[1], tp[2]);
        }
        this.renderer.domElement.dataset.draggedPartOffset = `${drag.targetId}:${nextOffset[0].toFixed(3)},${nextOffset[1].toFixed(3)},${nextOffset[2].toFixed(3)}`;
        this.callbacks.onDragMovePart?.(drag.targetId, nextOffset, false);
        this.renderer.render(this.scene, this.camera);
        return;
      }

      if (drag.kind === 'model') {
        const nextOffset = clampVec3Offset(
          [
            drag.currentOffset[0] + worldDelta[0],
            drag.currentOffset[1] + worldDelta[1],
            drag.currentOffset[2] + worldDelta[2],
          ],
          6.0
        );
        drag.currentOffset = nextOffset;
        this.modelUserOffset.set(nextOffset[0], nextOffset[1], nextOffset[2]);
        this.modelRoot.position.set(
          this.modelUserOffset.x + this.gameDrivePose.x,
          0.58 + this.modelUserOffset.y + this.gameDrivePose.y,
          this.modelUserOffset.z + this.gameDrivePose.z
        );
        this.syncCanvasTelemetryAttrs();
        this.renderer.render(this.scene, this.camera);
        return;
      }
    }

    const rect = this.renderer.domElement.getBoundingClientRect();
    _rayMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _rayMouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    if (this.isPointerDrawing) {
      const worldPt = this.pickSurfaceOrPlaneWorldPoint(e.clientX, e.clientY);
      if (worldPt) {
        this.continueDrawStrokeAt(worldPt);
      }
      return;
    }

    const hoverToolMode = resolveMouseToolCanvasMode({
      activeTool: this.activeMouseTool,
      pointerDrawArmed: this.handDrawConfig.pointerDrawArmed,
      handSubMode: this.handSubMode,
    });
    if (hoverToolMode === 'draw') {
      const worldPt = this.handDrawManager.projectNdcToDrawPlane(
        _rayMouse.x,
        _rayMouse.y,
        this.camera
      );
      this.handDrawManager.setCursorWorldPosition(
        worldPt,
        false,
        this.handDrawConfig.drawColor
      );
      return;
    }

    const now = performance.now();
    if (now - this.lastHoverRaycast < 65) return;
    this.lastHoverRaycast = now;

    this.raycaster.setFromCamera(_rayMouse, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactableMeshes, true);
    const hitId = this.resolveHitPartId(hits);
    if (hitId !== this.hoveredPartId) {
      this.hoveredPartId = hitId;
      this.renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
      this.callbacks.onHoverPart?.(hitId);
      if (hitId) {
        this.emitHoverLabelAnchor(this.explodeLevel);
      } else {
        this.clearHoverAnchor();
      }
    }
  };

  private handlePointerLeave = (): void => {
    if (this.unifiedDragState) {
      const drag = this.unifiedDragState;
      this.unifiedDragState = null;
      if (drag.moved) {
        if (drag.mode === 'move') {
          if (drag.kind === 'drawn' && drag.targetId) {
            this.callbacks.onDragMoveDrawnObject?.(drag.targetId, drag.currentOffset, true);
          } else if (drag.kind === 'part' && drag.targetId) {
            this.callbacks.onDragMovePart?.(drag.targetId, drag.currentOffset, true);
          }
        } else if (drag.mode === 'rotate') {
          if (drag.kind === 'drawn' && drag.targetId) {
            this.callbacks.onRotateDrawnObject?.(drag.targetId, drag.currentRotation, true);
          } else if (drag.kind === 'part' && drag.targetId) {
            this.callbacks.onRotatePart?.(drag.targetId, drag.currentRotation, true);
          }
        } else if (drag.mode === 'scale') {
          if (drag.kind === 'drawn' && drag.targetId) {
            this.callbacks.onScaleDrawnObject?.(drag.targetId, drag.currentScale, true);
          } else if (drag.kind === 'part' && drag.targetId) {
            const s = drag.currentScale;
            this.callbacks.onScalePart?.(drag.targetId, [s, s, s], true);
          }
        }
      }
    }
    this.rightDragOrbitState = null;
    if (this.isPointerDrawing) {
      this.isPointerDrawing = false;
      this.controls.enabled = true;
      this.finishDrawStroke();
    }
    if (this.hoveredPartId !== null) {
      this.hoveredPartId = null;
      this.renderer.domElement.style.cursor = 'grab';
      this.callbacks.onHoverPart?.(null);
    }
    this.clearHoverAnchor();
  };

  private clearHoverAnchor(): void {
    if (this.lastHoverAnchorActive) {
      this.lastHoverAnchorActive = false;
      this.callbacks.onHoverAnchorUpdate?.(null);
    }
  }

  private emitHoverLabelAnchor(dynamicExplode: number): void {
    if (!this.hoveredPartId || !this.currentModel) {
      this.clearHoverAnchor();
      return;
    }

    const entry = this.partEntries.get(this.hoveredPartId);
    if (!entry) {
      this.clearHoverAnchor();
      return;
    }

    const isPartRemoved = Boolean(this.partOverrides[this.hoveredPartId]?.removed);
    const shouldShow = shouldShowExplodedHoverLabel({
      explodeLevel: this.explodeLevel,
      dynamicExplode,
      gravityPhysics: this.gravityPhysics,
      isPartRemoved,
    });

    if (!shouldShow) {
      this.clearHoverAnchor();
      return;
    }

    entry.group.updateWorldMatrix(true, false);
    _box3.setFromObject(entry.group);
    if (_box3.isEmpty()) {
      entry.group.getWorldPosition(_vA);
    } else {
      _box3.getCenter(_vA);
      _box3.getSize(_boxSize);
      _vA.y += _boxSize.y * 0.22;
    }

    _vA.project(this.camera);
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const x = (_vA.x * 0.5 + 0.5) * width;
    const y = (-_vA.y * 0.5 + 0.5) * height;
    const inFront = _vA.z >= -1 && _vA.z <= 1;
    const visible =
      inFront && x >= -40 && x <= width + 40 && y >= -40 && y <= height + 40;

    this.lastHoverAnchorActive = true;
    this.callbacks.onHoverAnchorUpdate?.({
      partId: this.hoveredPartId,
      x,
      y,
      visible,
      dynamicExplode,
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed || this.contextLost) return;
    try {
      const now = performance.now();
      const rawDt = (now - this.lastTickTime) / 1000;
      this.lastTickTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.08);
      const elapsed = (now - this.startTime) / 1000;
      this.actionElapsed += dt;

    // Smooth workbench ring & dust animation
    this.outerHoloRing.rotation.z = elapsed * 0.25;
    this.innerHoloRing.rotation.z = -elapsed * 0.42;
    this.particlePoints.rotation.y = elapsed * 0.05;

    // Gentle floating breath + hand-tracking orbit rotation (aligned forward during City Drive / Airflow)
    const simMode = this.simulationConfig.mode;
    if (simMode === 'city_drive') {
      const roadBounce =
        Math.sin(elapsed * (6 + this.simulationConfig.speedKmh * 0.09)) * 0.028;
      this.modelRoot.position.y = -0.78 + roadBounce;
      this.modelRoot.rotation.y = THREE.MathUtils.damp(this.modelRoot.rotation.y, 0, 6, dt);
      this.modelRoot.rotation.x = THREE.MathUtils.damp(this.modelRoot.rotation.x, 0, 6, dt);
    } else if (simMode === 'airflow') {
      this.modelRoot.position.y = 0.42 + Math.sin(elapsed * 2.1) * 0.025;
      this.modelRoot.rotation.y = THREE.MathUtils.damp(this.modelRoot.rotation.y, 0, 6, dt);
      this.modelRoot.rotation.x = THREE.MathUtils.damp(this.modelRoot.rotation.x, 0, 6, dt);
    } else {
      this.modelRoot.position.x = this.modelUserOffset.x + this.gameDrivePose.x;
      this.modelRoot.position.y =
        0.58 + this.modelUserOffset.y + this.gameDrivePose.y + Math.sin(elapsed * 1.4) * 0.04;
      this.modelRoot.position.z = this.modelUserOffset.z + this.gameDrivePose.z;
      if (Math.abs(this.handOrbitVelY) > 0.05 || Math.abs(this.handOrbitVelX) > 0.05) {
        this.modelRoot.rotation.y += this.handOrbitVelY * dt;
        this.modelRoot.rotation.x = THREE.MathUtils.clamp(
          this.modelRoot.rotation.x + this.handOrbitVelX * dt * 0.5,
          -0.65,
          0.65
        );
      } else if (
        this.autoRotateEnabled &&
        !this.designLocked &&
        !this.unifiedDragState &&
        this.activeAction === 'idle' &&
        this.selectedPartIdSet.size === 0 &&
        simMode === 'none'
      ) {
        this.modelRoot.rotation.y += dt * 0.18;
      }
    }

    // Diagnostic scan plane motion
    if (this.activeAction === 'scan') {
      this.scanPlaneMesh.visible = true;
      this.scanPlaneMesh.position.y = 0.25 + Math.sin(elapsed * 2.1) * 1.45;
      this.scanPlaneMesh.rotation.z = elapsed * 1.2;
    } else {
      this.scanPlaneMesh.visible = false;
    }

    // Assembly cinematic explode-and-reassemble wave (or gentle inspection spread in Chip Test)
    let dynamicExplode = this.explodeLevel;
    if (this.activeAction === 'assembly') {
      dynamicExplode = 0.5 - 0.5 * Math.cos(this.actionElapsed * 1.4);
    } else if (simMode === 'chip_test') {
      dynamicExplode = Math.max(dynamicExplode, 0.34);
    }

    const simTelemetry =
      this.currentModel && simMode !== 'none'
        ? computeSimulationTelemetry(this.currentModel, this.simulationConfig, elapsed)
        : null;

    const stressReport =
      this.currentModel && this.componentStressConfig.enabled
        ? computeComponentStressAnalysis(
            this.currentModel,
            this.partOverrides,
            this.componentStressConfig,
            elapsed
          )
        : null;

    // Update each part: either zero-G drift + hand force-field physics OR damped blueprint tracking
    if (this.currentModel) {
      if (this.gravityPhysics) {
        if (this.gravityBodies.size !== this.currentModel.parts.length) {
          this.initializeGravityBodies();
        }
        this.gravityAnchors.clear();
        const activeBodies: GravityPartBody[] = [];
        for (const part of this.currentModel.parts) {
          const ov = this.partOverrides[part.id];
          const anchor = computePartTargetPosition(part, Math.max(0.45, dynamicExplode), ov);
          this.gravityAnchors.set(part.id, anchor);
          const body = this.gravityBodies.get(part.id);
          if (body) activeBodies.push(body);
        }

        const emitters = extractHandForceEmitters(this.latestHandSnapshot);
        const stepResult = stepGravityBodies(
          activeBodies,
          this.gravityAnchors,
          emitters,
          dt,
          elapsed
        );

        if (stepResult.collisions.length > 0) {
          let strongestCollision: CollisionContactEvent | null = null;
          let strongestMatA: AcousticMaterialType = 'metal';
          let strongestMatB: AcousticMaterialType = 'metal';
          let strongestSoundClass: CollisionSoundClass = 'metallic_clink';
          let strongestForceN = 0;
          let maxImpact = 0;

          for (const collision of stepResult.collisions) {
            this.collisionCount += 1;
            const partA = this.findCurrentPart(collision.partAId);
            const partB = this.findCurrentPart(collision.partBId);
            const matA: AcousticMaterialType = partA
              ? classifyPartAcousticMaterial(partA, this.partOverrides[partA.id])
              : 'metal';
            const matB: AcousticMaterialType = partB
              ? classifyPartAcousticMaterial(partB, this.partOverrides[partB.id])
              : 'metal';
            const soundClass = resolveCollisionSoundClass(matA, matB);
            const forceN = recordCollisionSample(this.collisionTracker, {
              timestampSec: elapsed,
              impulse: collision.impulse,
              impactSpeed: collision.impactSpeed,
              partAId: collision.partAId,
              partBId: collision.partBId,
              materialA: matA,
              materialB: matB,
            });

            if (collision.impactSpeed > maxImpact) {
              maxImpact = collision.impactSpeed;
              strongestCollision = collision;
              strongestMatA = matA;
              strongestMatB = matB;
              strongestSoundClass = soundClass;
              strongestForceN = forceN;
            }
            if (collision.impactSpeed > 0.2) {
              this.spawnCollisionImpact(
                collision,
                this.getSoundClassRingColor(soundClass)
              );
            }
          }

          if (strongestCollision && maxImpact > 0.16) {
            const bodyA = this.gravityBodies.get(strongestCollision.partAId);
            const bodyB = this.gravityBodies.get(strongestCollision.partBId);
            this.callbacks.onPartCollision?.({
              partAId: strongestCollision.partAId,
              partBId: strongestCollision.partBId,
              materialA: strongestMatA,
              materialB: strongestMatB,
              soundClass: strongestSoundClass,
              impactSpeed: maxImpact,
              impulse: strongestCollision.impulse,
              forceN: strongestForceN,
              massA: bodyA?.mass ?? 1.2,
              massB: bodyB?.mass ?? 1.2,
              totalCollisions: this.collisionCount,
            });
          }
        }

        const liveMetrics = stepCollisionMetrics(this.collisionTracker, elapsed, dt);
        this.emitCollisionMetrics(
          liveMetrics,
          now,
          stepResult.collisions.length > 0 && now - this.lastMetricsEmitTime >= 75
        );

        const dampFactor = 1 - Math.exp(-8.5 * dt);
        for (const part of this.currentModel.parts) {
          const entry = this.partEntries.get(part.id);
          const body = this.gravityBodies.get(part.id);
          if (!entry || !body) continue;

          entry.currentPos.set(body.position[0], body.position[1], body.position[2]);
          entry.currentScale.lerp(entry.targetScale, dampFactor);

          entry.group.position.copy(entry.currentPos);
          entry.group.scale.copy(entry.currentScale);
          entry.group.rotation.set(
            entry.baseRot.x + body.rotationOffset[0],
            entry.baseRot.y + body.rotationOffset[1],
            entry.baseRot.z + body.rotationOffset[2]
          );
        }
      } else {
        // Step part-by-part Blender Auto-Assembly build sequence using real wall-clock time
        let buildActive = this.assemblyBuild.active && this.currentModel.parts.length > 0;
        const buildElapsedSec = buildActive
          ? Math.max(0, (now - this.assemblyBuild.startedAtMs) / 1000)
          : 0;
        if (buildActive) {
          const status = computeOverallAssemblyStatus(
            this.currentModel.parts,
            buildElapsedSec,
            {
              revealStepSec: this.assemblyBuild.revealStepSec,
              snapDurationSec: this.assemblyBuild.snapDurationSec,
            }
          );
          const emitKey = `${status.phase}:${status.createdCount}:${status.activeTool}:${Math.round(status.progress * 20)}`;
          if (emitKey !== this.assemblyBuild.lastEmittedKey) {
            this.assemblyBuild.lastEmittedKey = emitKey;
            this.callbacks.onAssemblyBuildStatus?.(status);
          }
          if (!status.active) {
            this.assemblyBuild.active = false;
            buildActive = false;
          }
        }

        const totalPartsCount = this.currentModel.parts.length;
        for (let partIdx = 0; partIdx < totalPartsCount; partIdx++) {
          const part = this.currentModel.parts[partIdx];
          const entry = this.partEntries.get(part.id);
          if (!entry) continue;
          const ov = this.partOverrides[part.id];

          const tp = computePartTargetPosition(part, dynamicExplode, ov);
          entry.targetPos.set(tp[0], tp[1], tp[2]);

          const dampFactor = 1 - Math.exp(-8.5 * dt);
          entry.currentPos.lerp(entry.targetPos, dampFactor);
          entry.currentScale.lerp(entry.targetScale, dampFactor);

          _vA.copy(entry.currentPos);
          _vB.copy(entry.currentScale);

          // Override position/scale/visibility during Part-by-Part Build & Snap-Assembly
          if (buildActive) {
            const pose = computePartAssemblyPose(
              partIdx,
              totalPartsCount,
              buildElapsedSec,
              {
                revealStepSec: this.assemblyBuild.revealStepSec,
                snapDurationSec: this.assemblyBuild.snapDurationSec,
              }
            );
            entry.group.visible = pose.visible;
            if (!pose.visible) {
              continue;
            }
            const staged = computePartTargetPosition(part, 1.0, ov);
            const tSnap = pose.snapProgress;
            _vA.set(
              staged[0] + (tp[0] - staged[0]) * tSnap,
              staged[1] + (tp[1] - staged[1]) * tSnap + Math.sin(tSnap * Math.PI) * 0.16,
              staged[2] + (tp[2] - staged[2]) * tSnap
            );
            entry.currentPos.copy(_vA);
            const popScale = Math.max(0.06, pose.buildProgress);
            _vB.multiplyScalar(popScale);
          } else if (!entry.group.visible) {
            entry.group.visible = true;
          }

          // Reset rotation to base + Blender CAD customRotation override
          const cr = ov?.customRotation;
          entry.group.rotation.set(
            entry.baseRot.x + (cr ? cr[0] : 0),
            entry.baseRot.y + (cr ? cr[1] : 0),
            entry.baseRot.z + (cr ? cr[2] : 0)
          );

          // Removed parts gently hover & slowly rotate for inspection
          if (ov?.removed) {
            _vA.y += Math.sin(elapsed * 2.6) * 0.06;
            entry.group.rotation.y += Math.sin(elapsed * 1.2) * 0.32;
          }

          // Active Object Actions choreography
          if (this.activeAction === 'activate') {
            switch (part.actionBehavior) {
              case 'spinZ':
                entry.group.rotation.z += elapsed * 6.5;
                break;
              case 'spinY':
                if (part.shape === 'fanBlade') {
                  const angle = elapsed * 5.2;
                  const cosA = Math.cos(angle);
                  const sinA = Math.sin(angle);
                  const rx = _vA.x * cosA - _vA.z * sinA;
                  const rz = _vA.x * sinA + _vA.z * cosA;
                  _vA.x = rx;
                  _vA.z = rz;
                  entry.group.rotation.y -= angle;
                } else {
                  entry.group.rotation.y += elapsed * 5.0;
                }
                break;
              case 'hingeOpen':
                if (part.shape === 'doorPanel') {
                  const swing = (0.5 - 0.5 * Math.cos(elapsed * 1.8)) * 1.15;
                  const halfW = _vB.x * 0.5;
                  const hingeX = _vA.x - halfW;
                  _vA.x = hingeX + Math.cos(swing) * halfW;
                  _vA.z += Math.sin(swing) * halfW;
                  entry.group.rotation.y -= swing;
                } else {
                  entry.group.rotation.x -= 0.55 + Math.sin(elapsed * 2.2) * 0.15;
                  _vA.y += 0.34;
                  _vA.z += 0.12;
                }
                break;
              case 'pulseGlow':
                _vB.multiplyScalar(1 + Math.sin(elapsed * 6.0) * 0.045);
                break;
              case 'recoil':
                _vA.z += Math.sin(elapsed * 12) * 0.02;
                break;
              case 'floatPulse':
                _vA.y += Math.sin(elapsed * 3.5) * 0.04;
                break;
              default:
                break;
            }
          }

          // Voice-Driven Custom Per-Part Animations (Blender Animation Studio)
          const customAnim = this.customAnimations[part.id];
          if (this.animationsPlaying && customAnim && customAnim.active && customAnim.type !== 'none') {
            const spd = customAnim.speed;
            const amp = customAnim.amplitude;
            switch (customAnim.type) {
              case 'spinY': {
                const angle = elapsed * 3.4 * spd;
                const radDist = Math.hypot(_vA.x, _vA.z);
                if (part.shape === 'fanBlade' || radDist > 0.35) {
                  // Revolve radially around central Y shaft (ideal for multi-blade fans)
                  const cosA = Math.cos(angle);
                  const sinA = Math.sin(angle);
                  const rx = _vA.x * cosA - _vA.z * sinA;
                  const rz = _vA.x * sinA + _vA.z * cosA;
                  _vA.x = rx;
                  _vA.z = rz;
                  entry.group.rotation.y -= angle;
                } else {
                  entry.group.rotation.y += angle;
                }
                break;
              }
              case 'spinZ':
                entry.group.rotation.z += elapsed * 4.2 * spd;
                break;
              case 'spinX':
                entry.group.rotation.x += elapsed * 3.8 * spd;
                break;
              case 'wheelRoll':
                entry.group.rotation.z -= elapsed * 5.2 * spd;
                break;
              case 'hingeOpen': {
                const swing = (0.5 - 0.5 * Math.cos(elapsed * 2.1 * spd)) * 1.18 * amp;
                const halfW = _vB.x * 0.5;
                const hingeX = _vA.x - halfW;
                _vA.x = hingeX + Math.cos(swing) * halfW;
                _vA.z += Math.sin(swing) * halfW;
                entry.group.rotation.y -= swing;
                break;
              }
              case 'slideX':
                _vA.x += Math.sin(elapsed * 2.2 * spd) * 0.42 * amp;
                break;
              case 'slideY':
                _vA.y += (0.5 - 0.5 * Math.cos(elapsed * 2.2 * spd)) * 0.36 * amp;
                break;
              case 'bounce':
                _vA.y += Math.abs(Math.sin(elapsed * 3.4 * spd)) * 0.28 * amp;
                break;
              case 'oscillate':
                entry.group.rotation.z += Math.sin(elapsed * 3.2 * spd) * 0.26 * amp;
                _vA.y += Math.sin(elapsed * 2.4 * spd) * 0.08 * amp;
                break;
              case 'orbit': {
                const orbitA = elapsed * 2.0 * spd;
                const cosO = Math.cos(orbitA);
                const sinO = Math.sin(orbitA);
                const ox = _vA.x * cosO - _vA.z * sinO;
                const oz = _vA.x * sinO + _vA.z * cosO;
                _vA.x = ox;
                _vA.z = oz;
                entry.group.rotation.y -= orbitA;
                break;
              }
              case 'pulseGlow': {
                const pulse = 0.5 + 0.5 * Math.sin(elapsed * 5.2 * spd);
                _vB.multiplyScalar(1 + pulse * 0.06 * amp);
                entry.group.traverse((obj) => {
                  if (obj instanceof THREE.Mesh && !obj.userData.isScreenPanel) {
                    const mat = obj.material as THREE.MeshStandardMaterial;
                    if (mat && 'emissive' in mat && mat.emissive) {
                      mat.emissiveIntensity = 0.25 + pulse * 0.9;
                    }
                  }
                });
                break;
              }
              default:
                break;
            }
          }

          // Real-Time Simulation Kinematics & Thermal/Circuit Effects
          if (simMode === 'city_drive') {
            const wheelAngular = (this.simulationConfig.speedKmh / 18) * elapsed;
            if (part.shape === 'wheel' || part.shape === 'brakeDisc' || part.shape === 'gear') {
              entry.group.rotation.z -= wheelAngular;
            } else if (part.shape === 'turbineFan') {
              entry.group.rotation.y += wheelAngular * 1.6;
            }
          } else if (simMode === 'damage_test' && simTelemetry) {
            const st = simTelemetry.partStressMap[part.id];
            if (st) {
              if (st.stress > 0.35) {
                const amp = (st.stress - 0.35) * 0.055;
                _vA.x += Math.sin(elapsed * 42 + part.position[0] * 7) * amp;
                _vA.y += Math.cos(elapsed * 38 + part.position[1] * 9) * amp;
                _vA.z += Math.sin(elapsed * 46 + part.position[2] * 5) * amp;
              }
              if (st.fractured) {
                // Fractured outer parts shear slightly away from chassis under extreme speed
                _vA.x += part.explodeOffset[0] * 0.38;
                _vA.y += part.explodeOffset[1] * 0.38 + 0.08;
                _vA.z += part.explodeOffset[2] * 0.38;
                entry.group.rotation.z += Math.sin(elapsed * 18) * 0.14;
              }
              // When the dedicated Thermal Analysis GLSL shader is active, let the shader own all surface glow
              if (!this.isThermalOverlayActive()) {
                if (st.stress > 0.72) {
                  _stressColor.setHex(0xef4444);
                } else if (st.stress > 0.42) {
                  _stressColor.setHex(0xf59e0b);
                } else {
                  _stressColor.setHex(0x0ea5e9);
                }
                const heatGlow =
                  st.stress * (st.fractured ? 0.95 + Math.sin(elapsed * 14) * 0.25 : 0.72);
                entry.group.traverse((obj) => {
                  if (obj instanceof THREE.Mesh && !obj.userData.isScreenPanel) {
                    const mat = obj.material as THREE.MeshStandardMaterial;
                    if (mat && 'emissive' in mat && mat.emissive) {
                      mat.emissive.copy(_stressColor);
                      mat.emissiveIntensity = heatGlow;
                    }
                  }
                });
              }
            }
          } else if (simMode === 'chip_test') {
            const isCore =
              part.shape === 'icChip' ||
              part.shape === 'circuitBoard' ||
              part.shape === 'batteryPack';
            if (isCore) {
              const pulse = 0.4 + Math.abs(Math.sin(elapsed * (3 + this.simulationConfig.circuitLoad * 5))) * 0.65;
              _stressColor.setHex(part.shape === 'batteryPack' ? 0xf59e0b : 0x38bdf8);
              entry.group.traverse((obj) => {
                if (obj instanceof THREE.Mesh && !obj.userData.isScreenPanel) {
                  const mat = obj.material as THREE.MeshStandardMaterial;
                  if (mat && 'emissive' in mat && mat.emissive) {
                    mat.emissive.copy(_stressColor);
                    mat.emissiveIntensity = pulse;
                  }
                }
              });
            }
          }

          // Component Stress FEA Real-Time Heat-Map Overlay & Elastic Micro-Strain Deflection
          if (stressReport) {
            const pStress = stressReport.partMap[part.id];
            if (pStress) {
              const strain = pStress.microStrain;
              const cycle = 0.72 + Math.sin(elapsed * 3.4) * 0.28;
              const defl = strain * 0.16 * cycle;
              switch (this.componentStressConfig.loadType) {
                case 'compression':
                  _vB.y *= 1 - defl * 0.36;
                  _vB.x *= 1 + defl * 0.14;
                  _vB.z *= 1 + defl * 0.14;
                  break;
                case 'bending':
                  _vA.y -= Math.abs(part.position[0]) * defl * 0.45;
                  entry.group.rotation.z -= part.position[0] * defl * 0.32;
                  break;
                case 'torsion':
                  entry.group.rotation.y += (part.position[1] >= 0 ? 1 : -1) * defl * 0.42;
                  break;
                case 'thermal':
                  _vB.multiplyScalar(1 + defl * 0.22);
                  break;
                case 'impact':
                  _vA.z -= defl * 0.55;
                  if (pStress.severity === 'critical') {
                    _vA.x += Math.sin(elapsed * 36 + part.position[1] * 8) * 0.014;
                    _vA.y += Math.cos(elapsed * 32 + part.position[0] * 6) * 0.014;
                  }
                  break;
              }

              if (this.componentStressConfig.showHeatmapOverlay) {
                const [hr, hg, hb] = pStress.heatmapRgb;
                _stressColor.setRGB(hr, hg, hb);
                const pulseBoost =
                  pStress.severity === 'critical'
                    ? 0.44 + Math.sin(elapsed * 7.5) * 0.14
                    : pStress.severity === 'warning'
                      ? 0.34 + Math.sin(elapsed * 4.5) * 0.08
                      : 0.18 + pStress.heatNormalized * 0.2;

                entry.group.traverse((obj) => {
                  if (obj instanceof THREE.Mesh) {
                    const mat = obj.material as THREE.MeshStandardMaterial;
                    if (!mat) return;
                    if (obj.userData.isScreenPanel) {
                      if ('emissive' in mat && mat.emissive) {
                        mat.emissive.copy(_stressColor);
                        mat.emissiveIntensity = 0.2 + pStress.heatNormalized * 0.42;
                      }
                      return;
                    }
                    if ('color' in mat && mat.color) {
                      mat.color.lerp(_stressColor, 0.72);
                    }
                    if ('emissive' in mat && mat.emissive) {
                      mat.emissive.copy(_stressColor);
                      mat.emissiveIntensity = pulseBoost;
                    }
                  }
                });
              }
            }
          }

          entry.group.position.copy(_vA);
          entry.group.scale.copy(_vB);
        }
      }
    }

    // Update 3D Simulation Visualizers (City Highway, CFD Streamlines, Chip Signal Pulses)
    if (simTelemetry) {
      if (
        simMode === 'damage_test' &&
        simTelemetry.fracturedPartIds.length > 0 &&
        elapsed - this.lastDamageSparkTime > 0.45
      ) {
        this.lastDamageSparkTime = elapsed;
        const targetId =
          simTelemetry.fracturedPartIds[
            Math.floor(elapsed * 3) % simTelemetry.fracturedPartIds.length
          ];
        const entry = this.partEntries.get(targetId);
        if (entry) {
          this.spawnCollisionImpact({
            partAId: targetId,
            partBId: targetId,
            contactPoint: [entry.group.position.x, entry.group.position.y, entry.group.position.z],
            normal: [0, 1, 0],
            impactSpeed: 2.2,
            impulse: 1.5,
          });
        }
      }

      this.modelRoot.updateMatrixWorld(true);
      this.simulationVisuals.update({
        config: this.simulationConfig,
        telemetry: simTelemetry,
        dt,
        elapsed,
        getPartWorldPosition: (partId, out) => {
          const entry = this.partEntries.get(partId);
          if (!entry) return false;
          entry.group.getWorldPosition(out);
          return true;
        },
      });
    } else {
      this.simulationVisuals.rootGroup.children.forEach((c) => {
        c.visible = false;
      });
    }

    // Update 3D FEA Weak-Point Hotspot Markers & Applied Load Vectors
    if (stressReport) {
      this.modelRoot.updateMatrixWorld(true);
      this.stressVisuals.update({
        config: this.componentStressConfig,
        report: stressReport,
        camera: this.camera,
        elapsed,
        getPartWorldPosition: (partId, out) => {
          const entry = this.partEntries.get(partId);
          if (!entry) return false;
          entry.group.getWorldPosition(out);
          return true;
        },
      });
    } else {
      this.stressVisuals.rootGroup.visible = false;
    }

    // Update Glowing FLIR Thermal Analysis GLSL Shader Uniforms & 3D Hotspot Auras
    if (this.isThermalOverlayActive() && this.currentModel) {
      if (!this.thermalShaderActive) {
        this.applyThermalShaderMaterials();
      }
      this.modelRoot.updateMatrixWorld(true);
      const thermalReport = computeThermalAnalysis(
        this.currentModel,
        this.partOverrides,
        this.simulationConfig,
        elapsed
      );

      let hotspotCount = 0;
      const auraInputs: ThermalHotspotVisualInput[] = [];
      for (let i = 0; i < Math.min(4, thermalReport.hotspots.length); i++) {
        const spot = thermalReport.hotspots[i];
        const entry = this.partEntries.get(spot.partId);
        if (!entry) continue;
        entry.group.getWorldPosition(_thermalHotspotPos[hotspotCount]);
        _thermalHotspotIntensities[hotspotCount] = spot.heat;
        auraInputs.push({
          worldPosition: _thermalHotspotPos[hotspotCount],
          heat: spot.heat,
          radius: 0.75 + spot.heat * 0.65,
        });
        hotspotCount += 1;
      }

      const speedFactor = Math.min(1, Math.max(0.1, this.simulationConfig.speedKmh / 340));
      for (const part of this.currentModel.parts) {
        const mat = this.thermalMaterials.get(part.id);
        const state = thermalReport.parts[part.id];
        if (!mat || !state) continue;
        const uniforms = mat.uniforms as ThermalShaderUniforms;
        uniforms.uTime.value = elapsed;
        uniforms.uBaseHeat.value = state.heat;
        uniforms.uConductivity.value = state.conductivity;
        uniforms.uDissipationRate.value = state.dissipationRate;
        uniforms.uSpeedFactor.value = speedFactor;
        uniforms.uHotspotCount.value = hotspotCount;
        for (let i = 0; i < 4; i++) {
          if (i < hotspotCount) {
            uniforms.uHotspotPos.value[i].copy(_thermalHotspotPos[i]);
            uniforms.uHotspotIntensity.value[i] = _thermalHotspotIntensities[i];
          } else {
            uniforms.uHotspotIntensity.value[i] = 0;
          }
        }
      }

      this.thermalAuraVisuals.update(auraInputs, this.camera, elapsed);
    } else {
      this.thermalAuraVisuals.hide();
    }

    this.updateCollisionImpacts(dt);
    this.updateRigSkeleton();
    const hudDt = Math.min(Math.max(rawDt, 0.001), 0.22);
    this.handDrawManager.update(this.camera, dt, hudDt);
    this.handDrawManager.updateSmartAction(this.smartActionState, dt);

    // Update animated 3D simulation environment (Highway traffic, Ocean waves, Space ring)
    const driveBoost =
      this.gameDriveActive && Math.abs(this.gameDrivePose.speed) > 0.1
        ? Math.max(0.4, Math.abs(this.gameDrivePose.speed) * 0.45)
        : this.smartActionState.mode === 'car_drive'
          ? 1.45 * (this.smartActionState.speed || 1)
          : 1.0;
    this.studioEnvironment.update(dt, driveBoost);

    // Update WASD / Game Controller driving kinematics on active model
    if (this.gameDriveActive) {
      this.gameDrivePose = stepGameDrivePose(this.gameDrivePose, this.gameDriveInput, dt);
      this.modelRoot.position.set(
        this.modelUserOffset.x + this.gameDrivePose.x,
        0.58 + this.modelUserOffset.y + this.gameDrivePose.y,
        this.modelUserOffset.z + this.gameDrivePose.z
      );
      this.modelRoot.rotation.set(
        this.modelUserRotation.x,
        this.modelUserRotation.y + this.gameDrivePose.yawRad,
        this.modelUserRotation.z
      );
      if (Math.abs(this.gameDrivePose.speed) > 0.05) {
        this.partEntries.forEach((entry) => {
          const part = this.getPartSpec(entry.partId);
          const n = `${part?.name ?? ''} ${part?.shape ?? ''}`.toLowerCase();
          if (/(wheel|tire|rim|brake)/.test(n)) {
            entry.group.rotation.x = this.gameDrivePose.wheelSpinRad;
          }
        });
      }
    }

    // Update context-aware Smart Object Actions on active Hologram model
    if (this.smartActionState.mode !== 'none') {
      const spd = Math.max(0.25, this.smartActionState.speed || 1);
      const sm = this.smartActionState.mode;
      if (sm === 'phone_reels' || sm === 'phone_gaming') {
        this.phoneScreenAnimator.update(sm, dt, spd);
        if (this.screenOriginalMaps.size === 0) {
          this.applyLivePhoneScreenTexture();
        }
      } else if (sm === 'fan_spin') {
        this.partEntries.forEach((entry) => {
          const part = this.getPartSpec(entry.partId);
          const n = `${part?.name ?? ''} ${part?.shape ?? ''}`.toLowerCase();
          if (/(blade|fan|rotor|propeller|turbine)/.test(n)) {
            entry.group.rotation.y += dt * 9.0 * spd;
          }
        });
      } else if (sm === 'car_drive') {
        this.partEntries.forEach((entry) => {
          const part = this.getPartSpec(entry.partId);
          const n = `${part?.name ?? ''} ${part?.shape ?? ''}`.toLowerCase();
          if (/(wheel|tire|rim|brake)/.test(n)) {
            entry.group.rotation.x += dt * 11.5 * spd;
          }
        });
        this.modelRoot.position.y =
          0.58 + this.modelUserOffset.y + Math.sin(elapsed * 18) * 0.024;
      } else if (sm === 'car_door_open' || sm === 'door_swing') {
        const swing = (Math.sin(elapsed * 1.9 * spd) * 0.5 + 0.5) * 0.92;
        this.partEntries.forEach((entry) => {
          const part = this.getPartSpec(entry.partId);
          const n = `${part?.name ?? ''} ${part?.shape ?? ''}`.toLowerCase();
          if (/(door|panel|hatch|hood)/.test(n)) {
            const side = (part?.position[0] ?? 0) < 0 ? -1 : 1;
            entry.group.rotation.y = side * swing;
          }
        });
      } else if (sm === 'car_lights_blink' || sm === 'phone_lights_blink') {
        const blinkOn = Math.sin(elapsed * 8.5 * spd) > 0;
        this.partEntries.forEach((entry) => {
          const part = this.getPartSpec(entry.partId);
          const n = `${part?.name ?? ''} ${part?.shape ?? ''}`.toLowerCase();
          if (
            sm === 'car_lights_blink'
              ? /(light|headlight|lamp|signal|tail|led)/.test(n)
              : /(camera|flash|led|light|screen|ring|lens)/.test(n)
          ) {
            entry.group.traverse((ch) => {
              if (ch instanceof THREE.Mesh) {
                const m = ch.material;
                if (m instanceof THREE.MeshStandardMaterial || m instanceof THREE.MeshPhysicalMaterial) {
                  m.emissive = new THREE.Color(sm === 'car_lights_blink' ? '#fbbf24' : '#38bdf8');
                  m.emissiveIntensity = blinkOn ? 2.4 : 0.08;
                }
              }
            });
          }
        });
      } else if (sm === 'motor_rev') {
        this.partEntries.forEach((entry) => {
          const part = this.getPartSpec(entry.partId);
          const n = `${part?.name ?? ''} ${part?.shape ?? ''}`.toLowerCase();
          if (/(piston|shaft|gear|rotor|crank|motor|engine|coil)/.test(n)) {
            entry.group.rotation.z += dt * 13.0 * spd;
          }
        });
        this.modelRoot.position.x =
          this.modelUserOffset.x + this.gameDrivePose.x + Math.sin(elapsed * 42) * 0.012;
      } else if (sm === 'hover_float') {
        this.modelRoot.position.y =
          0.58 + this.modelUserOffset.y + Math.sin(elapsed * 2.4 * spd) * 0.26;
      } else if (sm === 'orbit_360') {
        this.modelRoot.rotation.y += dt * 1.2 * spd;
      } else if (sm === 'pulse_glow') {
        const glow = 0.25 + (Math.sin(elapsed * 5.0 * spd) * 0.5 + 0.5) * 1.3;
        this.partEntries.forEach((entry) => {
          entry.group.traverse((ch) => {
            if (ch instanceof THREE.Mesh) {
              const m = ch.material;
              if (m instanceof THREE.MeshStandardMaterial || m instanceof THREE.MeshPhysicalMaterial) {
                m.emissiveIntensity = glow;
              }
            }
          });
        });
      }
    }

      this.controls.update();
      this.emitHoverLabelAnchor(dynamicExplode);
      this.emitSelectedBoundsIfChanged();
      this.renderer.render(this.scene, this.camera);
      this.consecutiveTickErrors = 0;

      if (this.isSoftwareGl) {
        this.afterDraw(this.tick);
      } else {
        this.frameId = requestAnimationFrame(this.tick);
      }
    } catch (err) {
      this.consecutiveTickErrors += 1;
      const entry = logLabError('webgl_engine', err, { context: 'HoloSceneEngine.tick' });
      if (this.consecutiveTickErrors >= 5) {
        this.callbacks.onEngineError?.(
          `3D engine paused after repeated frame errors: ${entry.message}`
        );
        return;
      }
      if (!this.disposed && !this.contextLost) {
        this.frameId = window.setTimeout(this.tick, 180);
      }
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    const el = this.renderer.domElement;
    el.removeEventListener('pointerdown', this.handlePointerDown);
    el.removeEventListener('pointerup', this.handlePointerUp);
    el.removeEventListener('pointermove', this.handlePointerMove);
    el.removeEventListener('pointercancel', this.handlePointerCancel);
    el.removeEventListener('pointerleave', this.handlePointerLeave);
    el.removeEventListener('wheel', this.handleWheel);
    el.removeEventListener('dblclick', this.handleDoubleClick);
    el.removeEventListener('touchstart', this.handleTouchStart);
    el.removeEventListener('touchmove', this.handleTouchMove);
    el.removeEventListener('touchend', this.handleTouchEnd);
    el.removeEventListener('touchcancel', this.handleTouchCancel);
    el.removeEventListener('contextmenu', this.handleContextMenu);
    el.removeEventListener('webglcontextlost', this.handleContextLost);
    el.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.clearThermalShaderMaterials();
    this.thermalAuraVisuals.dispose();
    this.handDrawManager.dispose();
    this.studioEnvironment.dispose();
    this.phoneScreenAnimator.dispose();
    this.controls.dispose();
    this.textures.dispose();
    disposeObject3D(this.scene);
    this.renderer.dispose();
    if (el.parentElement) {
      el.parentElement.removeChild(el);
    }
  }
}
