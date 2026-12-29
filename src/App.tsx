import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PRESET_MODELS, getPresetModelById } from './data/presetModels';
import type {
  AssemblyBuildStatus,
  BlenderToolId,
  BlueprintModel,
  DrawnObject3D,
  GallerySnapshot,
  HandDrawFinishType,
  HandDrawHoloShaderId,
  HandDrawMaterialPresetId,
  HandDrawPlaneAxis,
  HandDrawPrimitiveType,
  ImageTo3DData,
  LiveVoiceStatus,
  LocalSavedModelEntry,
  MeasurementUnit,
  ModularAssemblyKind,
  ObjectActionType,
  PartAnimationSpec,
  PartAnimationType,
  PartOverride,
  ReferenceImageInput,
  RenderMode,
  SelectedObjectScreenBounds,
  SemanticMergeMode,
  SimulationConfig,
  SimulationMode,
  SmartActionMode,
  SmartActionState,
  StudioBackgroundConfig,
  StudioBackgroundPreset,
  TwoHandGestureSnapshot,
  Vec3Tuple,
  VoiceToolCommand,
} from './types/hololab';
import {
  adjustObjectAxisSizeMeters,
  adjustUniformScaleStep,
  advanceProximityMergeTimer,
  AXIS_ORIGIN_RESET_POSE,
  buildDrawnObjectFromAiAnalysis,
  buildHoloShaderPatch,
  buildMaterialPresetPatch,
  centerDrawnObjectOnPlane,
  clampCoordGridShadowIntensity,
  clampEmissiveIntensity,
  createDrawnShapeObject,
  createLocalSavedModelEntry,
  createShapeFromDragSpan,
  deleteDrawnObjectsByIds,
  nudgeObjectRotationDegrees,
  evaluateTwoHandJoinGesture,
  findClosestDrawnPairInProximity,
  getHandDrawHoloShader,
  getHandDrawMaterialPreset,
  HAND_DRAW_STORAGE_KEY,
  INITIAL_PROXIMITY_MERGE_STATE,
  isValidHoloShaderId,
  mergeTwoDrawnObjects,
  parseLocalHandDrawVoiceCommand,
  parseStoredDrawnObjects,
  parseStoredLocalSavedModels,
  renameDrawnObjectById,
  SAVED_LOCAL_MODELS_STORAGE_KEY,
  snapMatchTwoObjects,
  updateDrawnObjectById,
  type ProximityMergeTimerState,
} from './utils/handDrawLogic';
import {
  applyBlenderToolToModel,
  buildDefaultAutoAnimationsForModel,
  buildModularPresetModel,
  INITIAL_ASSEMBLY_BUILD_STATUS,
  matchInstantAssemblyKind,
  normalizeBlenderToolId,
  resolveAnimationFromText,
} from './utils/blenderAssemblyLogic';
import {
  createGallerySnapshotRecord,
  findPartByQuery,
  parseStoredGallerySnapshots,
} from './utils/blueprintLogic';
import {
  computeModelComplexity,
  shouldTriggerDetentClick,
  type AmbienceAcousticProfile,
} from './utils/ambienceLogic';
import type { CollisionSoundClass } from './utils/collisionAudioLogic';
import {
  EMPTY_COLLISION_METRICS,
  type CollisionImpactMetrics,
} from './utils/collisionMetricsLogic';
import {
  createArSyncPayload,
  parseArPreviewParams,
  type ArSyncSessionPayload,
} from './utils/arSyncLogic';
import {
  resolvePartMaterialSpec,
  shouldShowExplodedHoverLabel,
} from './utils/partLabelLogic';
import { DEFAULT_SIMULATION_CONFIG } from './utils/simulationLogic';
import { computeThermalAnalysis } from './utils/thermalAnalysisLogic';
import { resolveVoiceEditOperation } from './utils/voiceActionLogic';
import {
  computeComponentStressAnalysis,
  DEFAULT_COMPONENT_STRESS_CONFIG,
  type ComponentStressConfig,
} from './utils/componentStressLogic';
import {
  createCustomPartForModel,
  duplicatePartInModel,
  mirrorPartAcrossX,
  parseInstantJoinAttachCommand,
} from './utils/cadModelingLogic';
import {
  applyBulkOverridePatch,
  applyPartSelection,
  autoFixRenderAssemblyOverrides,
  resetBulkOverrides,
  toggleSelectAllParts,
} from './utils/bulkSelectionLogic';
import {
  HoloSceneEngine,
  type HoverAnchorProjection,
} from './three/HoloSceneEngine';
import { exportModelToGlb, exportModelToObj } from './three/exportModel';
import { TwoHandTrackerService } from './services/handTracker';
import { GeminiLiveVoiceClient } from './services/liveVoiceClient';
import {
  HoloAmbienceEngine,
  type AmbienceRuntimeState,
} from './services/ambienceEngine';
import {
  analyzeHandDrawShapeWithSearch,
  createArSyncSession,
  executeVoiceCommandPrompt,
  fetchArSyncSession,
  generateObjectBlueprint,
  redesignPartWithAi,
} from './services/holoApi';
import { IronManHudOverlay } from './components/IronManHudOverlay';
import { LeftMenuBox, type MenuTab } from './components/LeftMenuBox';
import { ArSyncModal } from './components/ArSyncModal';
import { MobileWebXrView } from './components/MobileWebXrView';
import {
  FloatingPartLabel,
  type FloatingPartLabelHandle,
} from './components/FloatingPartLabel';
import { VoiceCommandReferenceModal } from './components/VoiceCommandReferenceModal';
import { HandDrawStudioPanel, type StudioDrawerTab } from './components/HandDrawStudioPanel';
import { StudioMenuBar } from './components/StudioMenuBar';
import { BlenderCompleteStudioPanel } from './components/BlenderCompleteStudioPanel';
import { BlenderScriptingPanel } from './components/BlenderScriptingPanel';
import {
  ObjectQuickEditBar,
  type ObjectQuickEditTarget,
} from './components/ObjectQuickEditBar';
import {
  BPY_SCRIPT_TEMPLATES,
  exportSceneToBpyScript,
  type BpyScriptAnalysisResult,
} from './utils/bpyScriptEngine';
import { CanvaTopBar, type CanvaBackgroundOptionId } from './components/CanvaTopBar';
import { CanvaBottomBar } from './components/CanvaBottomBar';
import { CanvaRulerGuidesOverlay } from './components/CanvaRulerGuidesOverlay';
import { CanvaTextLayer } from './components/CanvaTextLayer';
import { CanvaSidebar } from './components/CanvaSidebar';
import { YoloTripoPipelineModal } from './components/YoloTripoPipelineModal';
import { ReferenceVerifyModal } from './components/ReferenceVerifyModal';
import { FloatingRigActionBar } from './components/FloatingRigActionBar';
import { DustbinDropZone } from './components/DustbinDropZone';
import { BlenderPipelineModal } from './components/BlenderPipelineModal';
import { HandToolOverlayBar, type HandToolMode } from './components/HandToolOverlayBar';
import {
  acquireCameraStream,
  forceStopAllCameras,
  getCameraHubSnapshot,
  getSharedCameraStream,
  probeCameraPermission,
  releaseCameraStream,
  releaseOtherCameraOwners,
  subscribeCameraHub,
  type CameraHubSnapshot,
} from './services/cameraAccessHub';
import { useFirebase } from './firebase/FirebaseProvider';
import {
  deleteCloudProjectTab,
  fetchUserCloudProjects,
  saveCloudProjectTab,
  signInWithGoogleCloud,
  signOutFromCloud,
} from './firebase/cloudProjectsService';
import {
  groundAndCenterAssembly,
  snapPartsToConnectedAssembly,
} from './utils/edgeContour3d';
import {
  buildTripoMultiPartDrawnObject,
  computeArrowMovePosition,
  createDetailedCarTireDrawnObject,
  createHouseDrawnObject,
  createIronManMarkVIDrawnObject,
  createLorryDrawnObject,
  createSportsCarDrawnObject,
  createTextSquareDrawnObject,
  isDrawnObjectRiggable,
  parseQuickVoiceIntent,
  splitMergedDrawnObject,
  type HumanoidActionMode,
  type ReferenceVerifyPayload,
  type TripoAnalysisResult,
} from './utils/rigAndPipelineLogic';
import {
  DEFAULT_CANVA_IMAGE_GRADE,
  DEFAULT_CANVA_TEXT_STYLE,
  buildCanvaCanvasFilterCss,
  type CanvaAspectPresetId,
  type CanvaImageGradeState,
  type CanvaSidebarId,
  type CanvaTextStyleState,
} from './utils/canvaStudioCatalog';
import {
  MEGA_ECE_CATALOG,
  MEGA_SOCIAL_CATALOG,
  blendTwoHexColors,
  buildAiPcbBoard,
  computeUniqueSpawnPosition,
  parseComponentCodeInput,
  reorderLayerArray,
  type AiPcbBuildOutput,
  type LayerReorderAction,
  type MegaAnimationPreset,
  type MegaCatalogItem,
} from './utils/megaStudioCatalogs';
import {
  BLENDER_MODIFIERS_CATALOG,
  BLENDER_OBJECT_CREATIONS,
  BLENDER_WORKSPACES,
  buildBlenderChairObject,
  buildBlenderObject3D,
  buildBlenderTableObject,
  parseBlenderVoiceCommand,
  type BlenderAppliedModifier,
  type BlenderCatalogActionKind,
  type BlenderEditSelectMode,
  type BlenderInteractionMode,
  type BlenderModifierId,
  type BlenderObjectCreationId,
  type BlenderScriptLogEntry,
  type BlenderWorkspaceId,
} from './utils/blenderCompleteCatalog';
import { PhotoshopToolsDock } from './components/PhotoshopToolsDock';
import { ProjectTabBar, type ProjectTabSummary } from './components/ProjectTabBar';
import { QrDownloadModal } from './components/QrDownloadModal';
import { GameControllerHud } from './components/GameControllerHud';
import { AiMcpHubPopup, type AiHubTabId } from './components/AiMcpHubPopup';
import {
  adjustHexLuminance,
  cloneDrawnObjectsForClipboard,
  findMagicWandSimilarObjectIds,
  pasteDrawnObjectsFromClipboard,
  resolveStudioShortcut,
  type PhotoshopToolId,
} from './utils/photoshopToolsLogic';
import {
  getStudioBackgroundPreset,
  performSemanticSmartMerge,
  resolveSmartObjectAction,
  resolveStudioBackgroundFromPrompt,
  type OpenSource3DModelItem,
} from './utils/unifiedStudioLogic';
import {
  buildElectronicsCircuitScene,
  ELECTRONICS_COMPONENTS_CATALOG,
  parseUniversalVoiceCommand,
  type DesignUpgradeProposal,
  type GameDriveInput,
} from './utils/electronicsLabLogic';
import {
  buildAutomatedAssemblyAnimationPlan,
  TAMIL_GESTURE_VOICE_FEEDBACK,
  type EceComponentItem,
  type SpatialGestureFeedbackEvent,
} from './utils/eceLibraryCatalog';
import { LabErrorBoundary } from './components/LabErrorBoundary';
import { ObjectCropBendOverlay } from './components/ObjectCropBendOverlay';
import { ObjectFourSideRotateOverlay } from './components/ObjectFourSideRotateOverlay';
import { HandToolBar } from './components/HandToolBar';
import { CameraScannerModal } from './components/CameraScannerModal';
import { Live3DCreatorModal } from './components/Live3DCreatorModal';
import {
  shouldShowFourSideRotateOverlay,
  type HandSubMode,
} from './utils/handAndGizmoLogic';
import { logLabError } from './utils/labErrorLogger';
import { measurementUnitValueToMeters } from './utils/cornerDeformLogic';
import {
  createCustomMcpConnection,
  loadMcpConnections,
  mergeMcpHandshakeResult,
  persistMcpConnections,
  type McpConnectionEntry,
  type McpProviderKind,
} from './utils/mcpManagerLogic';
import {
  convertDrawnObjectToLibraryItem,
  convertLibraryItemToDrawnObject,
  findComponentByNameInLibraries,
  loadCustomComponentLibrary,
  persistCustomComponentLibrary,
  upsertCustomComponentInLibrary,
  type OnlineEceComponentItem,
} from './utils/customComponentLibrary';
import { SemanticSceneInspector } from './components/SemanticSceneInspector';
import {
  applyLogicalAssemblyMerge,
  createDefaultCarDrawnObject,
  createDefaultMotorDrawnObject,
  type LogicalAssemblySuggestion,
} from './utils/semanticSceneInspectorLogic';
import { createEmptyWorkspaceBlueprintModel } from './utils/draggablePopupLogic';
import {
  buildDrawnObjectPatchFromPbrTexture,
  buildPartOverrideFromPbrTexture,
  getPbrSurfaceTextureById,
  isValidPbrSurfaceTextureId,
} from './utils/pbrSurfaceTextureCatalog';
import {
  buildLocalConversationalVoiceAnswer,
  cancelAllBrowserSpeech,
  isGeminiLiveVoiceActive,
  speakVoiceReply,
} from './utils/voiceReplySpeaker';

const GALLERY_STORAGE_KEY = 'stark-hololab-gallery-v1';
const CUSTOM_MODELS_STORAGE_KEY = 'stark-hololab-custom-models-v1';

function parseStoredCustomModels(raw: string | null): Record<string, BlueprintModel> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    const result: Record<string, BlueprintModel> = {};
    for (const [id, entry] of Object.entries(parsed as Record<string, unknown>)) {
      if (
        entry &&
        typeof entry === 'object' &&
        Array.isArray((entry as BlueprintModel).parts) &&
        (entry as BlueprintModel).parts.length > 0
      ) {
        result[id] = entry as BlueprintModel;
      }
    }
    return result;
  } catch {
    return {};
  }
}

const SCULPT_PROMPTS = [
  'Carbon-fiber camera quadcopter drone with glowing battery and rotor blades',
  'Titanium luxury smartwatch with mechanical gears and holographic dial',
  'Bionic robotic exoskeleton arm with hydraulic pistons and energy core',
];

function DesktopHoloLab() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const liveBgVideoRef = useRef<HTMLVideoElement | null>(null);
  const liveBgStreamRef = useRef<MediaStream | null>(null);
  const handOverlayCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const engineRef = useRef<HoloSceneEngine | null>(null);
  const handTrackerRef = useRef<TwoHandTrackerService | null>(null);
  const voiceClientRef = useRef<GeminiLiveVoiceClient | null>(null);
  const ambienceRef = useRef<HoloAmbienceEngine | null>(null);
  const floatingLabelRef = useRef<FloatingPartLabelHandle | null>(null);
  const lastHoverProjectionRef = useRef<HoverAnchorProjection | null>(null);

  // Core Lab State
  const [activeModel, setActiveModel] = useState<BlueprintModel>(PRESET_MODELS[0]);
  const [customModels, setCustomModels] = useState<Record<string, BlueprintModel>>(() => {
    try {
      return parseStoredCustomModels(
        window.localStorage.getItem(CUSTOM_MODELS_STORAGE_KEY)
      );
    } catch {
      return {};
    }
  });
  const [partOverrides, setPartOverrides] = useState<Record<string, PartOverride>>({});
  const [explodeLevel, setExplodeLevel] = useState<number>(0);
  const [selectedPartIds, setSelectedPartIds] = useState<string[]>([]);
  const [bulkSelectMode, setBulkSelectMode] = useState<boolean>(false);
  const [rigSkeletonEnabled, setRigSkeletonEnabled] = useState<boolean>(false);
  const selectedPartId =
    selectedPartIds.length > 0 ? selectedPartIds[selectedPartIds.length - 1] : null;
  const setSelectedPartId = useCallback((id: string | null) => {
    setSelectedPartIds(id ? [id] : []);
  }, []);
  const [hoveredPartId, setHoveredPartId] = useState<string | null>(null);
  const [activeAction, setActiveAction] = useState<ObjectActionType>('idle');
  const [renderMode, setRenderMode] = useState<RenderMode>('realistic');
  const [wearMode, setWearMode] = useState<boolean>(false);
  const [gravityPhysics, setGravityPhysics] = useState<boolean>(false);
  const [collisionCount, setCollisionCount] = useState<number>(0);
  const [collisionMetrics, setCollisionMetrics] = useState<CollisionImpactMetrics>(
    EMPTY_COLLISION_METRICS
  );
  const [lastCollisionSound, setLastCollisionSound] = useState<{
    soundClass: CollisionSoundClass;
    materials: string;
  } | null>(null);
  const [simulationConfig, setSimulationConfig] = useState<SimulationConfig>(() => ({
    ...DEFAULT_SIMULATION_CONFIG,
  }));
  const [componentStress, setComponentStress] = useState<ComponentStressConfig>(() => ({
    ...DEFAULT_COMPONENT_STRESS_CONFIG,
  }));
  const [activeBlenderTool, setActiveBlenderTool] = useState<BlenderToolId>('select');
  const [blenderCompleteOpen, setBlenderCompleteOpen] = useState<boolean>(false);
  // Canva-style Editor Shell State
  const [canvaSection, setCanvaSection] = useState<CanvaSidebarId>('design');
  const [canvaDrawerOpen, setCanvaDrawerOpen] = useState<boolean>(true);
  const [canvaAspectPreset, setCanvaAspectPreset] = useState<CanvaAspectPresetId>('full');
  const [canvaShowRulers, setCanvaShowRulers] = useState<boolean>(false);
  const [canvaShowGuides, setCanvaShowGuides] = useState<boolean>(false);
  const [canvaPresentMode, setCanvaPresentMode] = useState<boolean>(false);
  const [canvaZoomPercent, setCanvaZoomPercent] = useState<number>(100);
  const [canvaTextStyle, setCanvaTextStyle] = useState<CanvaTextStyleState>(() => ({
    ...DEFAULT_CANVA_TEXT_STYLE,
  }));
  const [canvaTextOverlayVisible, setCanvaTextOverlayVisible] = useState<boolean>(false);
  const [canvaImageGrade, setCanvaImageGrade] = useState<CanvaImageGradeState>(() => ({
    ...DEFAULT_CANVA_IMAGE_GRADE,
  }));
  const [canvaLockedIds, setCanvaLockedIds] = useState<Set<string>>(() => new Set());
  const [classicLabOpen, setClassicLabOpen] = useState<boolean>(false);
  // Right-Click Side Object Edit Bar & Blender Python Scripting Panel State
  const [quickEditOpen, setQuickEditOpen] = useState<boolean>(false);
  const [quickEditTarget, setQuickEditTarget] = useState<ObjectQuickEditTarget | null>(null);
  const [modelQuickScale, setModelQuickScale] = useState<number>(1);
  const [modelQuickBendDeg, setModelQuickBendDeg] = useState<number>(0);
  const [modelQuickCorners, setModelQuickCorners] = useState<[
    { dx: number; dy: number; dz: number; bendDeg: number; chamfer: number; roundness?: number },
    { dx: number; dy: number; dz: number; bendDeg: number; chamfer: number; roundness?: number },
    { dx: number; dy: number; dz: number; bendDeg: number; chamfer: number; roundness?: number },
    { dx: number; dy: number; dz: number; bendDeg: number; chamfer: number; roundness?: number },
  ]>([
    { dx: 0, dy: 0, dz: 0, bendDeg: 0, chamfer: 0, roundness: 0 },
    { dx: 0, dy: 0, dz: 0, bendDeg: 0, chamfer: 0, roundness: 0 },
    { dx: 0, dy: 0, dz: 0, bendDeg: 0, chamfer: 0, roundness: 0 },
    { dx: 0, dy: 0, dz: 0, bendDeg: 0, chamfer: 0, roundness: 0 },
  ]);
  const [modelQuickRotDeg, setModelQuickRotDeg] = useState<Vec3Tuple>([0, 0, 0]);
  const [modelQuickPos, setModelQuickPos] = useState<Vec3Tuple>([0, 0, 0]);
  const [scriptingOpen, setScriptingOpen] = useState<boolean>(false);
  const [bpyScriptText, setBpyScriptText] = useState<string>(BPY_SCRIPT_TEMPLATES[0].code);
  useEffect(() => {
    if (!canvaPresentMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCanvaPresentMode(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [canvaPresentMode]);
  const [blenderWorkspace, setBlenderWorkspace] = useState<BlenderWorkspaceId>('layout');
  const [blenderMode, setBlenderMode] = useState<BlenderInteractionMode>('object');
  const [blenderSelectMode, setBlenderSelectMode] = useState<BlenderEditSelectMode>('vertex');
  const [blenderXrayEnabled, setBlenderXrayEnabled] = useState<boolean>(false);
  const [blenderAppliedModifiers, setBlenderAppliedModifiers] = useState<
    Record<string, BlenderAppliedModifier[]>
  >({});
  const [blenderHiddenObjectIds, setBlenderHiddenObjectIds] = useState<Set<string>>(
    () => new Set()
  );
  const [blenderCustomPropsByObj, setBlenderCustomPropsByObj] = useState<
    Record<string, Array<{ key: string; value: string }>>
  >({});
  const [blenderScriptLog, setBlenderScriptLog] = useState<BlenderScriptLogEntry[]>([]);
  const [assemblyStatus, setAssemblyStatus] = useState<AssemblyBuildStatus>(
    INITIAL_ASSEMBLY_BUILD_STATUS
  );
  const [customAnimations, setCustomAnimations] = useState<Record<string, PartAnimationSpec>>(
    {}
  );
  const [animationsPlaying, setAnimationsPlaying] = useState<boolean>(true);
  const pendingAssemblyReplayRef = useRef<boolean>(false);

  // Hand Draw 3D Lines, Shapes & Local Saved Models Vault State
  const [handDrawOpen, setHandDrawOpen] = useState<boolean>(false);
  const [soloDrawCanvas, setSoloDrawCanvas] = useState<boolean>(false);
  const [liveCameraBg, setLiveCameraBg] = useState<boolean>(false);
  const [handDrawTrackingActive, setHandDrawTrackingActive] = useState<boolean>(false);
  const [twoHandJoinProgress, setTwoHandJoinProgress] = useState<number>(0);
  const [pointerDrawArmed, setPointerDrawArmed] = useState<boolean>(false);
  const [activeDrawTool, setActiveDrawTool] = useState<HandDrawPrimitiveType>('line3d');
  const [drawColor, setDrawColor] = useState<string>('#38bdf8');
  const [drawFinish, setDrawFinish] = useState<HandDrawFinishType>('glossy');
  const [drawMaterialPreset, setDrawMaterialPreset] =
    useState<HandDrawMaterialPresetId>('none');
  const [drawHoloShader, setDrawHoloShader] = useState<HandDrawHoloShaderId>('none');
  const [coordGridVisible, setCoordGridVisible] = useState<boolean>(false);
  const [coordGridShadowIntensity, setCoordGridShadowIntensity] = useState<number>(0.55);
  const [sizeMeasureVisible, setSizeMeasureVisible] = useState<boolean>(true);
  const [measurementUnit, setMeasurementUnit] = useState<MeasurementUnit>('cm');
  const [activePsTool, setActivePsTool] = useState<PhotoshopToolId>('move');
  const [handSubMode, setHandSubMode] = useState<HandSubMode>('move');
  const [fourSideRotateEnabled, setFourSideRotateEnabled] = useState<boolean>(false);
  const [designLocked, setDesignLocked] = useState<boolean>(false);
  const [penToolActive, setPenToolActive] = useState<boolean>(false);
  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1440,
    h: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));
  const [psDockVisible, setPsDockVisible] = useState<boolean>(true);
  const [drawBgColor, setDrawBgColor] = useState<string>('#0f172a');
  const [copiedDrawnObjects, setCopiedDrawnObjects] = useState<DrawnObject3D[]>([]);
  const copiedDrawnRef = useRef<DrawnObject3D[]>([]);
  copiedDrawnRef.current = copiedDrawnObjects;
  const pasteIterationRef = useRef<number>(0);
  const [renameRequestNonce, setRenameRequestNonce] = useState<number>(0);
  const [axisOriginTarget, setAxisOriginTarget] = useState<Vec3Tuple>([-0.35, 0.25, 0]);
  const [draggingShaderId, setDraggingShaderId] = useState<
    Exclude<HandDrawHoloShaderId, 'none'> | null
  >(null);
  const [activePbrTextureId, setActivePbrTextureId] = useState<string>('brushed_metal');
  const [draggingPbrTextureId, setDraggingPbrTextureId] = useState<string | null>(null);
  const [voiceAutoSpeakEnabled, setVoiceAutoSpeakEnabled] = useState<boolean>(true);
  const voiceAutoSpeakEnabledRef = useRef<boolean>(voiceAutoSpeakEnabled);
  voiceAutoSpeakEnabledRef.current = voiceAutoSpeakEnabled;
  const [lastVoiceReplyText, setLastVoiceReplyText] = useState<string>(
    'Stark HoloLab Voice Assistant ready. Ask any question or command below and click Replay Answer anytime.'
  );
  const lastVoiceReplyTextRef = useRef<string>(lastVoiceReplyText);
  lastVoiceReplyTextRef.current = lastVoiceReplyText;
  const [viewportDragOver, setViewportDragOver] = useState<boolean>(false);
  const [drawEmissiveIntensity, setDrawEmissiveIntensity] = useState<number>(0.45);
  const [drawWireframe, setDrawWireframe] = useState<boolean>(false);
  const [lineRadius, setLineRadius] = useState<number>(0.055);
  const [planeAxis, setPlaneAxis] = useState<HandDrawPlaneAxis>('xy');
  const [planeDepth, setPlaneDepth] = useState<number>(0.6);
  const planeAxisRef = useRef<HandDrawPlaneAxis>(planeAxis);
  const planeDepthRef = useRef<number>(planeDepth);
  planeAxisRef.current = planeAxis;
  planeDepthRef.current = planeDepth;
  const [axisSnapEnabled, setAxisSnapEnabled] = useState<boolean>(false);
  const [proximityMerge, setProximityMerge] = useState<ProximityMergeTimerState>(
    INITIAL_PROXIMITY_MERGE_STATE
  );
  const proximityMergeRef = useRef<ProximityMergeTimerState>(INITIAL_PROXIMITY_MERGE_STATE);
  const singleHandDraggedDrawnIdRef = useRef<string | null>(null);
  const lastVoiceAttachAtRef = useRef<number>(0);
  const handleCenterDrawnObjectRef = useRef<(id: string) => void>(() => {});
  const handleDragMovePartRef = useRef<
    (partId: string, customOffset: Vec3Tuple, isFinal?: boolean) => void
  >(() => {});
  const handleDragMoveDrawnObjectRef = useRef<
    (drawnId: string, position: Vec3Tuple, isFinal?: boolean) => void
  >(() => {});
  const handleToggleDetachPartByMouseRef = useRef<(partId: string) => void>(() => {});
  const handleRotatePartRef = useRef<
    (partId: string, customRotation: Vec3Tuple, isFinal?: boolean) => void
  >(() => {});
  const handleRotateDrawnObjectRef = useRef<
    (drawnId: string, rotation: Vec3Tuple, isFinal?: boolean) => void
  >(() => {});
  const handleScalePartRef = useRef<
    (partId: string, scaleMultiplier: Vec3Tuple, isFinal?: boolean) => void
  >(() => {});
  const handleScaleDrawnObjectRef = useRef<
    (drawnId: string, uniformScale: number, isFinal?: boolean) => void
  >(() => {});
  const handleApplyCanvasToolClickRef = useRef<
    (tool: string, hitDrawnId: string | null, hitPartId: string | null) => void
  >(() => {});
  const [drawnObjects, setDrawnObjects] = useState<DrawnObject3D[]>(() => {
    try {
      const parsed = parseStoredDrawnObjects(window.localStorage.getItem(HAND_DRAW_STORAGE_KEY));
      if (parsed.length > 0) return parsed;
    } catch {
      // fall through to default Iron Man Mark VI showcase
    }
    return [createIronManMarkVIDrawnObject([0, 0.12, 0])];
  });
  const [yoloTripoOpen, setYoloTripoOpen] = useState<boolean>(false);
  const [refVerifyOpen, setRefVerifyOpen] = useState<boolean>(false);
  const [refVerifyQuery, setRefVerifyQuery] = useState<string>('car tire');
  type CommonHistoryEntry =
    | { kind: 'drawn'; drawnObjects: DrawnObject3D[] }
    | { kind: 'overrides'; partOverrides: Record<string, PartOverride> };
  const [commonUndoStack, setCommonUndoStack] = useState<CommonHistoryEntry[]>([]);
  const [commonRedoStack, setCommonRedoStack] = useState<CommonHistoryEntry[]>([]);
  const commonUndoStackRef = useRef<CommonHistoryEntry[]>(commonUndoStack);
  const commonRedoStackRef = useRef<CommonHistoryEntry[]>(commonRedoStack);
  commonUndoStackRef.current = commonUndoStack;
  commonRedoStackRef.current = commonRedoStack;
  const [isAnalyzingAiShape, setIsAnalyzingAiShape] = useState<boolean>(false);
  const [selectedDrawnIds, setSelectedDrawnIds] = useState<string[]>([]);
  const [hoveredDrawnId, setHoveredDrawnId] = useState<string | null>(null);
  const [savedLocalModels, setSavedLocalModels] = useState<LocalSavedModelEntry[]>(() => {
    try {
      return parseStoredLocalSavedModels(
        window.localStorage.getItem(SAVED_LOCAL_MODELS_STORAGE_KEY)
      );
    } catch {
      return [];
    }
  });

  // Left Menu Box & Gallery State (auto-collapsed on narrow/mobile screens so 3D viewport stays clear)
  const [menuCollapsed, setMenuCollapsed] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [webglError, setWebglError] = useState<string | null>(null);
  const [engineMountNonce, setEngineMountNonce] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<MenuTab>('models');
  const [voiceRefOpen, setVoiceRefOpen] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isRedesigning, setIsRedesigning] = useState<boolean>(false);
  const [sculptMode, setSculptMode] = useState<boolean>(false);
  const [gallery, setGallery] = useState<GallerySnapshot[]>(() => {
    try {
      return parseStoredGallerySnapshots<GallerySnapshot>(
        window.localStorage.getItem(GALLERY_STORAGE_KEY)
      );
    } catch {
      return [];
    }
  });

  // Two-Hand Camera Tracking State
  const [handCameraActive, setHandCameraActive] = useState<boolean>(false);
  const [gestureSnapshot, setGestureSnapshot] = useState<TwoHandGestureSnapshot | null>(null);

  // Live Voice & Voice Command State
  const [voiceStatus, setVoiceStatus] = useState<LiveVoiceStatus>('disconnected');
  const [voiceSpeaking, setVoiceSpeaking] = useState<boolean>(false);
  const [userTranscript, setUserTranscript] = useState<string>('');
  const [assistantTranscript, setAssistantTranscript] = useState<string>('');
  const [isRunningVoiceCommand, setIsRunningVoiceCommand] = useState<boolean>(false);
  const [lastVoiceCommandSummary, setLastVoiceCommandSummary] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<{
    kind: 'info' | 'error';
    text: string;
  } | null>(null);

  // Tactile & Collision SFX Audio Runtime State (background ambient drone removed)
  const [ambienceState, setAmbienceState] = useState<AmbienceRuntimeState>('idle');
  const [ambienceMode, setAmbienceMode] =
    useState<AmbienceAcousticProfile['modeKey']>('idle');

  // Sync to AR Modal & Inline WebXR Preview State
  const [arModalOpen, setArModalOpen] = useState<boolean>(false);
  const [arSyncLoading, setArSyncLoading] = useState<boolean>(false);
  const [arSyncError, setArSyncError] = useState<string | null>(null);
  const [arSyncUrl, setArSyncUrl] = useState<string | null>(null);
  const [arSyncPayload, setArSyncPayload] = useState<ArSyncSessionPayload | null>(null);
  const [inlineArPreview, setInlineArPreview] = useState<ArSyncSessionPayload | null>(null);

  // Unified Studio Backgrounds, Smart Actions, Drawer Routing, AI+MCP Hub, QR Download, Game Drive & Video Recorder
  const [studioBackground, setStudioBackground] = useState<StudioBackgroundConfig>(() =>
    getStudioBackgroundPreset('stark_lab')
  );
  const [smartAction, setSmartAction] = useState<SmartActionState>({
    mode: 'none',
    speed: 1,
    label: 'Idle',
  });
  const [requestedDrawerTab, setRequestedDrawerTab] = useState<StudioDrawerTab | null>(null);
  const [requestedDrawerTabNonce, setRequestedDrawerTabNonce] = useState<number>(0);
  const [isLoadingOpenSource3D, setIsLoadingOpenSource3D] = useState<boolean>(false);
  const [aiMcpHubOpen, setAiMcpHubOpen] = useState<boolean>(false);
  const [hudSettingsOpen, setHudSettingsOpen] = useState<boolean>(false);
  const [aiMcpHubTab, setAiMcpHubTab] = useState<AiHubTabId>('chat');
  const [aiMcpHubTabNonce, setAiMcpHubTabNonce] = useState<number>(0);
  const [mcpConnections, setMcpConnections] = useState<McpConnectionEntry[]>(() =>
    loadMcpConnections()
  );
  const mcpConnectionsRef = useRef<McpConnectionEntry[]>(mcpConnections);
  mcpConnectionsRef.current = mcpConnections;
  const [gestureVoiceFeedbackEnabled, setGestureVoiceFeedbackEnabled] = useState<boolean>(true);
  const gestureVoiceFeedbackEnabledRef = useRef<boolean>(true);
  gestureVoiceFeedbackEnabledRef.current = gestureVoiceFeedbackEnabled;
  const [gestureFeedbackToast, setGestureFeedbackToast] = useState<{
    tamil: string;
    english: string;
  } | null>(null);
  const gestureFeedbackTimerRef = useRef<number | null>(null);
  const lastGestureSpokenAtRef = useRef<number>(0);
  const lastHandUiClickAtRef = useRef<number>(0);
  const lastTwoHandSpanRef = useRef<number | null>(null);
  const [autoRotateEnabled, setAutoRotateEnabled] = useState<boolean>(true);
  const [cameraScannerOpen, setCameraScannerOpen] = useState<boolean>(false);
  const [live3DCreatorOpen, setLive3DCreatorOpen] = useState<boolean>(false);
  const [semanticInspectorOpen, setSemanticInspectorOpen] = useState<boolean>(false);
  const [lastSemanticMergeSummary, setLastSemanticMergeSummary] = useState<string | null>(null);
  const [selectedScreenBounds, setSelectedScreenBounds] =
    useState<SelectedObjectScreenBounds | null>(null);
  const selectedScreenBoundsRef = useRef<SelectedObjectScreenBounds | null>(null);
  selectedScreenBoundsRef.current = selectedScreenBounds;
  const [customComponentLibrary, setCustomComponentLibrary] = useState<OnlineEceComponentItem[]>(
    () => loadCustomComponentLibrary()
  );
  const customLibraryRef = useRef<OnlineEceComponentItem[]>(customComponentLibrary);
  customLibraryRef.current = customComponentLibrary;
  const handHoveredUiElRef = useRef<HTMLElement | null>(null);

  // Mobile QR 3D Object Download Modal State
  const [qrModalOpen, setQrModalOpen] = useState<boolean>(false);
  const [qrLoading, setQrLoading] = useState<boolean>(false);
  const [qrError, setQrError] = useState<string | null>(null);
  const [qrTitle, setQrTitle] = useState<string>('Stark 3D Design');
  const [qrFileName, setQrFileName] = useState<string | null>(null);
  const [qrSizeBytes, setQrSizeBytes] = useState<number | null>(null);
  const [qrPageUrl, setQrPageUrl] = useState<string | null>(null);
  const [qrDownloadUrl, setQrDownloadUrl] = useState<string | null>(null);

  // Game Mode (WASD Drive) & Live Simulation Video Recorder State
  const [gameDriveActive, setGameDriveActive] = useState<boolean>(false);
  const [isRecordingVideo, setIsRecordingVideo] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [lastRecordedVideoUrl, setLastRecordedVideoUrl] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const local3dImportInputRef = useRef<HTMLInputElement | null>(null);

  // Multi-Tab 3D Project Workspace State
  interface ProjectTabRecord {
    id: string;
    title: string;
    activeModel: BlueprintModel;
    partOverrides: Record<string, PartOverride>;
    drawnObjects: DrawnObject3D[];
    customAnimations: Record<string, PartAnimationSpec>;
    studioBackground: StudioBackgroundConfig;
  }
  const [projectTabs, setProjectTabs] = useState<ProjectTabRecord[]>([
    {
      id: 'proj-1',
      title: 'Project 1 · Studio',
      activeModel: PRESET_MODELS[0],
      partOverrides: {},
      drawnObjects: [],
      customAnimations: {},
      studioBackground: getStudioBackgroundPreset('stark_lab'),
    },
  ]);
  const [activeProjectTabId, setActiveProjectTabId] = useState<string>('proj-1');
  const projectTabsRef = useRef<ProjectTabRecord[]>(projectTabs);
  projectTabsRef.current = projectTabs;
  const gravityPhysicsRef = useRef<boolean>(gravityPhysics);
  gravityPhysicsRef.current = gravityPhysics;
  const coordGridVisibleRef = useRef<boolean>(coordGridVisible);
  coordGridVisibleRef.current = coordGridVisible;
  const handleCreateProjectTabRef = useRef<() => void>(() => {});
  const { user: cloudUser, authReady: cloudAuthReady } = useFirebase();
  const [cloudSyncStatus, setCloudSyncStatus] = useState<
    'idle' | 'loading' | 'saving' | 'saved' | 'error'
  >('idle');
  const cloudHydratedRef = useRef<boolean>(false);
  const knownCloudIdsRef = useRef<Set<string>>(new Set());
  const lastSavedCloudSigRef = useRef<string>('');
  const cloudSaveTimerRef = useRef<number | null>(null);
  const studioBackgroundRef = useRef<StudioBackgroundConfig>(studioBackground);
  studioBackgroundRef.current = studioBackground;
  const dustbinZoneRef = useRef<HTMLDivElement | null>(null);
  const [dustbinHot, setDustbinHot] = useState<boolean>(false);
  const dustbinHotRef = useRef<boolean>(false);
  dustbinHotRef.current = dustbinHot;
  const handleDeleteDrawnIdsRef = useRef<(ids: string[]) => void>(() => {});
  const [handToolActive, setHandToolActive] = useState<boolean>(false);
  const handToolActiveRef = useRef<boolean>(false);
  handToolActiveRef.current = handToolActive;
  const [handToolMode, setHandToolMode] = useState<HandToolMode>('move');
  const handToolModeRef = useRef<HandToolMode>('move');
  handToolModeRef.current = handToolMode;
  const handEdgeGrabModeRef = useRef<boolean>(false);
  const handAutoEnabledBgRef = useRef<boolean>(false);
  const handCameraStartingRef = useRef<boolean>(false);
  const [cameraHubSnapshot, setCameraHubSnapshot] = useState<CameraHubSnapshot>(() =>
    getCameraHubSnapshot()
  );
  const [virtualHandMode, setVirtualHandMode] = useState<boolean>(false);
  const virtualHandPosRef = useRef<{ x: number; y: number; down: boolean }>({
    x: 0.5,
    y: 0.55,
    down: false,
  });
  const [blenderPipelineOpen, setBlenderPipelineOpen] = useState<boolean>(false);

  // Stable refs for callbacks inside Three.js, HandTracker, and WebSocket
  const activeModelRef = useRef(activeModel);
  const selectedPartIdRef = useRef(selectedPartId);
  const selectedPartIdsRef = useRef(selectedPartIds);
  const bulkSelectModeRef = useRef(bulkSelectMode);
  const partOverridesRef = useRef(partOverrides);
  const explodeLevelRef = useRef(explodeLevel);
  const simulationConfigRef = useRef(simulationConfig);
  const grabbedPartIdRef = useRef<string | null>(null);
  const sculptIndexRef = useRef(0);
  const drawnObjectsRef = useRef(drawnObjects);
  const selectedDrawnIdsRef = useRef(selectedDrawnIds);
  const drawColorRef = useRef(drawColor);
  const drawFinishRef = useRef(drawFinish);
  const drawMaterialPresetRef = useRef(drawMaterialPreset);
  const drawHoloShaderRef = useRef(drawHoloShader);
  const drawEmissiveIntensityRef = useRef(drawEmissiveIntensity);
  const drawWireframeRef = useRef(drawWireframe);
  const lineRadiusRef = useRef(lineRadius);
  const handDrawOpenRef = useRef(handDrawOpen);
  const handDrawTrackingActiveRef = useRef(handDrawTrackingActive);
  const liveCameraBgRef = useRef(liveCameraBg);
  const twoHandHeldIdsRef = useRef<[string | null, string | null]>([null, null]);
  const lastTwoHandMergeAtRef = useRef<number>(0);
  const lastVoiceSnapAtRef = useRef<number>(0);

  activeModelRef.current = activeModel;
  selectedPartIdRef.current = selectedPartId;
  selectedPartIdsRef.current = selectedPartIds;
  bulkSelectModeRef.current = bulkSelectMode;
  partOverridesRef.current = partOverrides;
  explodeLevelRef.current = explodeLevel;
  simulationConfigRef.current = simulationConfig;
  drawnObjectsRef.current = drawnObjects;
  selectedDrawnIdsRef.current = selectedDrawnIds;
  drawColorRef.current = drawColor;
  drawFinishRef.current = drawFinish;
  drawMaterialPresetRef.current = drawMaterialPreset;
  drawHoloShaderRef.current = drawHoloShader;
  drawEmissiveIntensityRef.current = drawEmissiveIntensity;
  drawWireframeRef.current = drawWireframe;
  lineRadiusRef.current = lineRadius;
  handDrawOpenRef.current = handDrawOpen;
  handDrawTrackingActiveRef.current = handDrawTrackingActive;
  liveCameraBgRef.current = liveCameraBg;

  const pushDrawnUndoSnapshot = useCallback((prevList: DrawnObject3D[]) => {
    setCommonUndoStack((h) => [...h.slice(-29), { kind: 'drawn', drawnObjects: prevList }]);
    setCommonRedoStack([]);
  }, []);

  const pushOverridesUndoSnapshot = useCallback((prevOverrides: Record<string, PartOverride>) => {
    setCommonUndoStack((h) => [
      ...h.slice(-29),
      { kind: 'overrides', partOverrides: prevOverrides },
    ]);
    setCommonRedoStack([]);
  }, []);

  const selectedPart = useMemo(
    () => activeModel.parts.find((p) => p.id === selectedPartId) ?? null,
    [activeModel, selectedPartId]
  );

  const hoveredPartSpec = useMemo(() => {
    if (!hoveredPartId) return null;
    const part = activeModel.parts.find((p) => p.id === hoveredPartId);
    if (!part) return null;
    const ov = partOverrides[part.id];
    const shouldShow = shouldShowExplodedHoverLabel({
      explodeLevel,
      dynamicExplode: activeAction === 'assembly' ? 0.5 : 0,
      gravityPhysics,
      isPartRemoved: Boolean(ov?.removed),
    });
    if (!shouldShow) return null;
    return resolvePartMaterialSpec(part, ov);
  }, [
    hoveredPartId,
    activeModel,
    partOverrides,
    explodeLevel,
    activeAction,
    gravityPhysics,
  ]);

  // Sync latest 3D anchor projection immediately when FloatingPartLabel mounts or menu width changes
  useEffect(() => {
    const latest = lastHoverProjectionRef.current;
    if (hoveredPartSpec && latest && latest.partId === hoveredPartSpec.partId) {
      floatingLabelRef.current?.updateProjection(latest);
    }
  }, [hoveredPartSpec, menuCollapsed]);

  const modelComplexity = useMemo(
    () => computeModelComplexity(activeModel),
    [activeModel]
  );

  const activeStressReport = useMemo(
    () =>
      componentStress.enabled
        ? computeComponentStressAnalysis(activeModel, partOverrides, componentStress)
        : null,
    [activeModel, partOverrides, componentStress]
  );

  const activeThermalReport = useMemo(
    () => computeThermalAnalysis(activeModel, partOverrides, simulationConfig),
    [activeModel, partOverrides, simulationConfig]
  );

  const removedPartCount = useMemo(
    () => Object.values(partOverrides).filter((ov) => ov.removed).length,
    [partOverrides]
  );

  const getPartIndex = useCallback((partId: string | null) => {
    if (!partId) return 0;
    const idx = activeModelRef.current.parts.findIndex((p) => p.id === partId);
    return idx >= 0 ? idx : 0;
  }, []);

  // Persist gallery snapshots in localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(GALLERY_STORAGE_KEY, JSON.stringify(gallery));
    } catch {
      // ignore storage quota errors
    }
  }, [gallery]);

  // Persist user AI-generated models in localStorage (up to 12 most recent)
  useEffect(() => {
    try {
      const entries = Object.entries(customModels).slice(-12);
      window.localStorage.setItem(
        CUSTOM_MODELS_STORAGE_KEY,
        JSON.stringify(Object.fromEntries(entries))
      );
    } catch {
      // ignore storage quota errors
    }
  }, [customModels]);

  const customModelList = useMemo(
    () => Object.values(customModels).reverse(),
    [customModels]
  );

  const showNotice = useCallback((kind: 'info' | 'error', text: string) => {
    setStatusBanner({ kind, text });
  }, []);

  // Capture unhandled runtime errors & rejected promises globally without crashing the HUD
  useEffect(() => {
    const onWinError = (event: ErrorEvent) => {
      logLabError('window_error', event.error ?? event.message, {
        context: event.filename ? `${event.filename}:${event.lineno}` : 'window.onerror',
      });
    };
    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      logLabError('unhandled_rejection', event.reason, {
        context: 'window.onunhandledrejection',
      });
    };
    window.addEventListener('error', onWinError);
    window.addEventListener('unhandledrejection', onUnhandledRejection);
    return () => {
      window.removeEventListener('error', onWinError);
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
    };
  }, []);

  // Visual + Tamil Verbal Spatial Gesture Feedback (e.g., "பகுதி இணைக்கப்பட்டது")
  const speakGestureFeedback = useCallback((event: SpatialGestureFeedbackEvent) => {
    const entry = TAMIL_GESTURE_VOICE_FEEDBACK[event];
    if (!entry) return;
    setGestureFeedbackToast(entry);
    if (gestureFeedbackTimerRef.current !== null) {
      window.clearTimeout(gestureFeedbackTimerRef.current);
    }
    gestureFeedbackTimerRef.current = window.setTimeout(() => {
      setGestureFeedbackToast(null);
    }, 2400);

    if (!gestureVoiceFeedbackEnabledRef.current) return;
    const now = Date.now();
    if (now - lastGestureSpokenAtRef.current < 400) return;
    lastGestureSpokenAtRef.current = now;

    // SINGLE VOICE RULE: Route exclusively to Gemini Live voice when connected (never double-speak!)
    if (isGeminiLiveVoiceActive()) {
      cancelAllBrowserSpeech();
      if (event === 'part_attached' || event === 'part_detached') {
        voiceClientRef.current?.sendContextUpdate?.(
          `Confirm briefly in Tamil: ${entry.tamil}`
        );
      }
      return;
    }

    speakVoiceReply(entry.tamil, { enabled: true });
  }, []);

  const handleToggleGestureVoiceFeedback = useCallback(() => {
    const next = !gestureVoiceFeedbackEnabledRef.current;
    gestureVoiceFeedbackEnabledRef.current = next;
    setGestureVoiceFeedbackEnabled(next);
    showNotice(
      'info',
      next
        ? 'Tamil Gesture-to-Voice Feedback ON (பகுதி இணைக்கப்பட்டது)'
        : 'Tamil Gesture-to-Voice Feedback Muted'
    );
  }, [showNotice]);

  // Persist MCP connections & sync built-in Stark Studio MCP capabilities cleanly
  useEffect(() => {
    persistMcpConnections(mcpConnections);
  }, [mcpConnections]);

  const handleConnectMcpServer = useCallback(
    async (id: string, endpointOverride?: string, bearerToken?: string) => {
      const target = mcpConnectionsRef.current.find((c) => c.id === id);
      if (!target) return;
      const endpointUrl = (endpointOverride ?? target.endpointUrl).trim();
      setMcpConnections((prev) =>
        prev.map((c) =>
          c.id === id
            ? { ...c, endpointUrl, status: 'connecting', errorMessage: undefined }
            : c
        )
      );
      try {
        const resp = await fetch('/api/mcp/connect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            endpointUrl,
            action: 'handshake',
            bearerToken,
          }),
        });
        const data = (await resp.json()) as {
          ok: boolean;
          serverInfo?: { name?: string; version?: string };
          protocolVersion?: string;
          tools?: Array<{ name: string; description: string; inputSchema?: Record<string, unknown> }>;
          resources?: Array<{ uri: string; name: string; description?: string; mimeType?: string }>;
          latencyMs?: number;
          error?: string;
        };
        setMcpConnections((prev) =>
          prev.map((c) =>
            c.id === id ? mergeMcpHandshakeResult({ ...c, endpointUrl }, data) : c
          )
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'MCP connection failed.';
        setMcpConnections((prev) =>
          prev.map((c) =>
            c.id === id
              ? mergeMcpHandshakeResult({ ...c, endpointUrl }, { ok: false, error: msg })
              : c
          )
        );
      }
    },
    []
  );

  const handleSyncAllMcpServers = useCallback(async () => {
    const list = mcpConnectionsRef.current;
    await Promise.all(list.map((c) => handleConnectMcpServer(c.id, c.endpointUrl)));
  }, [handleConnectMcpServer]);

  const handleAddMcpConnection = useCallback(
    (name: string, provider: McpProviderKind, endpointUrl: string) => {
      const created = createCustomMcpConnection(name, provider, endpointUrl);
      setMcpConnections((prev) => [...prev, created]);
      return { ok: true, created };
    },
    []
  );

  const handleRemoveMcpConnection = useCallback((id: string) => {
    setMcpConnections((prev) => prev.filter((c) => c.id !== id || c.builtIn));
  }, []);

  const handleUpdateMcpEndpoint = useCallback((id: string, endpointUrl: string) => {
    setMcpConnections((prev) =>
      prev.map((c) => (c.id === id ? { ...c, endpointUrl } : c))
    );
  }, []);

  const handleFetchMcpToolOrResource = useCallback(
    async (
      id: string,
      kind: 'tools/call' | 'resources/read',
      target: string,
      toolArgs?: Record<string, unknown>,
      bearerToken?: string
    ) => {
      const conn = mcpConnectionsRef.current.find((c) => c.id === id);
      if (!conn) return;
      try {
        const resp = await fetch('/api/mcp/connect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            endpointUrl: conn.endpointUrl,
            action: kind,
            toolName: kind === 'tools/call' ? target : undefined,
            toolArgs: kind === 'tools/call' ? toolArgs ?? {} : undefined,
            resourceUri: kind === 'resources/read' ? target : undefined,
            bearerToken,
          }),
        });
        const data = (await resp.json()) as {
          ok: boolean;
          latencyMs?: number;
          response?: unknown;
          error?: string;
        };
        const preview = data.ok
          ? JSON.stringify(data.response ?? data, null, 2)
          : data.error || 'Real-time fetch failed.';
        setMcpConnections((prev) =>
          prev.map((c) =>
            c.id === id
              ? {
                  ...c,
                  lastFetch: {
                    timestamp: new Date().toISOString(),
                    kind: kind === 'tools/call' ? 'tool' : 'resource',
                    target,
                    ok: Boolean(data.ok),
                    latencyMs: data.latencyMs,
                    dataPreview: preview,
                  },
                }
              : c
          )
        );
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : 'Request failed.';
        setMcpConnections((prev) =>
          prev.map((c) =>
            c.id === id
              ? {
                  ...c,
                  lastFetch: {
                    timestamp: new Date().toISOString(),
                    kind: kind === 'tools/call' ? 'tool' : 'resource',
                    target,
                    ok: false,
                    dataPreview: errMsg,
                  },
                }
              : c
          )
        );
      }
    },
    []
  );

  // Sync built-in Stark Studio MCP capabilities once at startup so Lab Hub displays live tools
  useEffect(() => {
    void handleConnectMcpServer('mcp-stark-local', '/api/mcp');
  }, [handleConnectMcpServer]);

  // Mount Procedural High-Tech Ambience Engine once & unlock seamlessly on first user gesture
  useEffect(() => {
    const engine = new HoloAmbienceEngine((nextState) => {
      setAmbienceState(nextState);
    });
    ambienceRef.current = engine;

    const unlockOnGesture = () => {
      engine.unlock();
    };
    window.addEventListener('pointerdown', unlockOnGesture, { passive: true });
    window.addEventListener('keydown', unlockOnGesture, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
      engine.dispose();
      ambienceRef.current = null;
    };
  }, []);

  // Continuously adapt ambience hum & shimmer to model complexity, action, explode state & voice ducking
  useEffect(() => {
    const profile = ambienceRef.current?.updateState({
      complexityScore: modelComplexity.score,
      action: activeAction,
      explodeLevel,
      renderMode,
      wearMode,
      removedPartCount,
      isGenerating,
      isRedesigning,
      voiceActive: voiceStatus === 'connected',
    });
    if (profile) {
      setAmbienceMode(profile.modeKey);
    }
  }, [
    modelComplexity.score,
    activeAction,
    explodeLevel,
    renderMode,
    wearMode,
    removedPartCount,
    isGenerating,
    isRedesigning,
    voiceStatus,
  ]);

  // Mount Three.js WebGL engine ONCE in isolated ref container (safely degraded if WebGL is unavailable)
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    let engine: HoloSceneEngine | null = null;
    try {
      engine = new HoloSceneEngine(mountEl, {
        onSelectPart: (partId, additive = false) => {
          const useAdditive = Boolean(additive || bulkSelectModeRef.current);
          const validIds = activeModelRef.current.parts.map((p) => p.id);
          if (!useAdditive) {
            setSelectedDrawnIds([]);
          }
          setSelectedPartIds((prev) =>
            applyPartSelection(prev, partId, {
              additive: useAdditive,
              validPartIds: validIds,
            })
          );
          if (partId) {
            ambienceRef.current?.playPartSelect(
              getPartIndex(partId),
              activeModelRef.current.parts.length
            );
          }
        },
        onHoverPart: (partId) => {
          setHoveredPartId(partId);
          if (partId) {
            ambienceRef.current?.playPartHover(
              getPartIndex(partId),
              activeModelRef.current.parts.length
            );
          }
        },
        onHoverAnchorUpdate: (projection) => {
          lastHoverProjectionRef.current = projection;
          floatingLabelRef.current?.updateProjection(projection);
        },
        onPartCollision: (detail) => {
          setCollisionCount(detail.totalCollisions);
          setLastCollisionSound({
            soundClass: detail.soundClass,
            materials: `${detail.materialA}-${detail.materialB}`,
          });
          ambienceRef.current?.playPartCollision(detail);
        },
        onCollisionMetrics: (metrics) => {
          setCollisionMetrics(metrics);
        },
        onAssemblyBuildStatus: (status) => {
          setAssemblyStatus(status);
          if (status.active) {
            setActiveBlenderTool(status.activeTool);
          }
        },
        onSelectDrawnObject: (drawnId, additive = false) => {
          if (!drawnId) {
            if (!additive) {
              setSelectedDrawnIds([]);
            }
            return;
          }
          if (!additive) {
            setSelectedPartIds([]);
          }
          setSelectedDrawnIds((prev) => {
            if (additive) {
              return prev.includes(drawnId)
                ? prev.filter((id) => id !== drawnId)
                : [...prev, drawnId];
            }
            return [drawnId];
          });
          ambienceRef.current?.playPartSelect(0, 6);
        },
        onCenterDrawnObject: (drawnId) => {
          handleCenterDrawnObjectRef.current(drawnId);
        },
        onDragMovePart: (partId, customOffset, isFinal) => {
          handleDragMovePartRef.current(partId, customOffset, isFinal);
        },
        onDragMoveDrawnObject: (drawnId, position, isFinal) => {
          handleDragMoveDrawnObjectRef.current(drawnId, position, isFinal);
        },
        onRotatePart: (partId, customRotation, isFinal) => {
          handleRotatePartRef.current(partId, customRotation, isFinal);
        },
        onRotateDrawnObject: (drawnId, rotation, isFinal) => {
          handleRotateDrawnObjectRef.current(drawnId, rotation, isFinal);
        },
        onScalePart: (partId, scaleMultiplier, isFinal) => {
          handleScalePartRef.current(partId, scaleMultiplier, isFinal);
        },
        onScaleDrawnObject: (drawnId, uniformScale, isFinal) => {
          handleScaleDrawnObjectRef.current(drawnId, uniformScale, isFinal);
        },
        onApplyCanvasToolClick: (tool, hitDrawnId, hitPartId) => {
          handleApplyCanvasToolClickRef.current(tool, hitDrawnId, hitPartId);
        },
        onToggleDetachPartByMouse: (partId) => {
          handleToggleDetachPartByMouseRef.current(partId);
        },
        onCommitDrawnLine: (points: Vec3Tuple[]) => {
          const prevList = drawnObjectsRef.current;
          const created = createDrawnShapeObject({
            shape: 'line3d',
            existing: prevList,
            linePoints: points,
            color: drawColorRef.current,
            finish: drawFinishRef.current,
            materialPreset: drawMaterialPresetRef.current,
            holoShader: drawHoloShaderRef.current,
            emissiveIntensity: drawEmissiveIntensityRef.current,
            wireframe: drawWireframeRef.current,
            lineRadius: lineRadiusRef.current,
          });
          pushDrawnUndoSnapshot(prevList);
          setDrawnObjects([...prevList, created]);
          setSelectedDrawnIds([created.id]);
          ambienceRef.current?.playMaterialEdit(prevList.length, prevList.length + 1);
        },
        onCommitDrawnShapeSpan: (shape, start, end) => {
          const prevList = drawnObjectsRef.current;
          const created = createShapeFromDragSpan({
            shape,
            start,
            end,
            existing: prevList,
            color: drawColorRef.current,
            finish: drawFinishRef.current,
            materialPreset: drawMaterialPresetRef.current,
            holoShader: drawHoloShaderRef.current,
            emissiveIntensity: drawEmissiveIntensityRef.current,
            wireframe: drawWireframeRef.current,
          });
          pushDrawnUndoSnapshot(prevList);
          setDrawnObjects([...prevList, created]);
          setSelectedDrawnIds([created.id]);
          ambienceRef.current?.playMaterialEdit(prevList.length, prevList.length + 1);
        },
        onSelectedBoundsProject: (bounds) => {
          setSelectedScreenBounds(bounds);
        },
        onEngineError: (msg) => {
          showNotice('error', msg);
        },
      });
      engineRef.current = engine;
      engine.setModel(PRESET_MODELS[0], {}, 0, null, 'realistic', []);
      setWebglError(null);
    } catch (err) {
      logLabError('webgl_engine', err, { context: 'mount HoloSceneEngine' });
      const msg =
        err instanceof Error
          ? err.message
          : 'WebGL 3D context could not be initialized on this device.';
      setWebglError(msg);
      showNotice('error', '3D WebGL viewport unavailable — Studio HUD & tools remain active.');
    }

    return () => {
      engine?.dispose();
      engineRef.current = null;
    };
  }, [getPartIndex, pushDrawnUndoSnapshot, showNotice, engineMountNonce]);

  // Persist Custom + Downloaded Online ECE Component Library
  useEffect(() => {
    persistCustomComponentLibrary(customComponentLibrary);
  }, [customComponentLibrary]);

  // Sync Auto-Rotation ON/OFF toggle into Three.js Engine
  useEffect(() => {
    engineRef.current?.setAutoRotateEnabled(autoRotateEnabled);
  }, [autoRotateEnabled]);

  // Sync Design Lock (stiff freeze vs free rotation/drag/10-finger touch) into Three.js Engine
  useEffect(() => {
    engineRef.current?.setDesignLocked(designLocked);
  }, [designLocked]);

  // Sync Active Photoshop / Mouse Tool into Three.js Engine so ALL tools work directly with the mouse
  useEffect(() => {
    engineRef.current?.setActiveMouseTool(activePsTool);
  }, [activePsTool]);

  // Sync Hand Tool sub-mode (Move · Size · Rotate) into Three.js Engine
  useEffect(() => {
    engineRef.current?.setHandSubMode(handSubMode);
  }, [handSubMode]);

  // Track viewport size for clamping the 4-side object rotate gizmo safely inside the viewport
  useEffect(() => {
    const onResize = () => {
      setViewportSize({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Persist drawn 3D objects & saved local models in localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(HAND_DRAW_STORAGE_KEY, JSON.stringify(drawnObjects));
    } catch {
      // ignore storage quota errors
    }
    const visibleObjects =
      blenderHiddenObjectIds.size === 0
        ? drawnObjects
        : drawnObjects.filter((o) => !blenderHiddenObjectIds.has(o.id));
    engineRef.current?.syncDrawnObjects(visibleObjects, selectedDrawnIds);
  }, [drawnObjects, selectedDrawnIds, blenderHiddenObjectIds]);

  // Sync temporary wireframe hover highlight from HandDrawStudioPanel objects list to Three.js canvas
  useEffect(() => {
    const validHoverId =
      handDrawOpen && hoveredDrawnId && drawnObjects.some((o) => o.id === hoveredDrawnId)
        ? hoveredDrawnId
        : null;
    if (hoveredDrawnId && !validHoverId) {
      setHoveredDrawnId(null);
    }
    engineRef.current?.setHoveredDrawnObjectId(validHoverId);
  }, [hoveredDrawnId, handDrawOpen, drawnObjects]);

  // Sync 3D Coordinate Grid & dynamic XYZ spatial markers into Three.js engine
  useEffect(() => {
    engineRef.current?.setCoordinateGridVisible(coordGridVisible);
  }, [coordGridVisible]);

  // Sync Coordinate Grid depth-based shadow occlusion intensity into Three.js engine
  useEffect(() => {
    engineRef.current?.setCoordinateGridShadowIntensity(coordGridShadowIntensity);
  }, [coordGridShadowIntensity]);

  // Sync 3D CAD Size Measure caliper visibility & unit into Three.js engine
  useEffect(() => {
    engineRef.current?.setSizeMeasureConfig(sizeMeasureVisible, measurementUnit);
  }, [sizeMeasureVisible, measurementUnit]);

  // Sync Multi-Type Simulation Background, Smart Actions & Game Drive Mode into Three.js engine
  useEffect(() => {
    engineRef.current?.setStudioBackground(studioBackground);
  }, [studioBackground]);

  useEffect(() => {
    engineRef.current?.setSmartAction(smartAction);
  }, [smartAction]);

  useEffect(() => {
    engineRef.current?.setGameDriveActive(gameDriveActive);
    if (!gameDriveActive) return;

    const mapKey = (key: string): keyof GameDriveInput | null => {
      const k = key.toLowerCase();
      if (k === 'w' || k === 'arrowup') return 'forward';
      if (k === 's' || k === 'arrowdown') return 'backward';
      if (k === 'a' || k === 'arrowleft') return 'left';
      if (k === 'd' || k === 'arrowright') return 'right';
      if (k === 'shift') return 'boost';
      return null;
    };

    const onDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      const field = mapKey(e.key);
      if (field) {
        engineRef.current?.setGameDriveInput({ [field]: true });
      }
    };
    const onUp = (e: KeyboardEvent) => {
      const field = mapKey(e.key);
      if (field) {
        engineRef.current?.setGameDriveInput({ [field]: false });
      }
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      engineRef.current?.setGameDriveInput({
        forward: false,
        backward: false,
        left: false,
        right: false,
        boost: false,
      });
    };
  }, [gameDriveActive]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        SAVED_LOCAL_MODELS_STORAGE_KEY,
        JSON.stringify(savedLocalModels)
      );
    } catch {
      // ignore storage quota errors
    }
  }, [savedLocalModels]);

  // Sync Hand Draw 3D axes/plane, global Axis Snap & pointer draw config into Three.js engine
  useEffect(() => {
    engineRef.current?.setHandDrawConfig({
      open: handDrawOpen,
      pointerDrawArmed,
      activeTool: activeDrawTool,
      drawColor,
      lineRadius,
      planeAxis,
      planeDepth,
      axisSnapEnabled,
    });
    engineRef.current?.setBaseModelVisible(!(handDrawOpen && soloDrawCanvas));
  }, [
    handDrawOpen,
    soloDrawCanvas,
    pointerDrawArmed,
    activeDrawTool,
    drawColor,
    lineRadius,
    planeAxis,
    planeDepth,
    axisSnapEnabled,
  ]);

  // Proximity detector for manual Merge button ONLY (automatic 3-second auto-merge disabled!)
  useEffect(() => {
    if (drawnObjects.length < 2) {
      if (proximityMergeRef.current.phase !== 'idle') {
        proximityMergeRef.current = INITIAL_PROXIMITY_MERGE_STATE;
        setProximityMerge(INITIAL_PROXIMITY_MERGE_STATE);
      }
      return;
    }

    const tick = () => {
      const currentList = drawnObjectsRef.current;
      const candidate = findClosestDrawnPairInProximity(currentList, 0.55);
      const prev = proximityMergeRef.current;

      if (!candidate) {
        if (prev.phase !== 'idle') {
          proximityMergeRef.current = INITIAL_PROXIMITY_MERGE_STATE;
          setProximityMerge(INITIAL_PROXIMITY_MERGE_STATE);
        }
        return;
      }

      if (prev.dismissedPairKey === candidate.pairKey) return;

      if (prev.phase !== 'loading' || prev.pairKey !== candidate.pairKey) {
        const nextState: ProximityMergeTimerState = {
          phase: 'loading',
          pairKey: candidate.pairKey,
          idA: candidate.idA,
          idB: candidate.idB,
          nameA: candidate.nameA,
          nameB: candidate.nameB,
          startedAt: Date.now(),
          progress: 0,
          remainingSeconds: 0,
          dismissedPairKey: null,
        };
        proximityMergeRef.current = nextState;
        setProximityMerge(nextState);
      }
    };

    tick();
    const timerId = window.setInterval(tick, 220);
    return () => window.clearInterval(timerId);
  }, [drawnObjects.length]);

  // Rebuild 3D geometry only when activeModel changes
  useEffect(() => {
    engineRef.current?.setModel(
      activeModel,
      partOverridesRef.current,
      explodeLevel,
      selectedPartIdRef.current,
      renderMode,
      selectedPartIdsRef.current
    );
    if (pendingAssemblyReplayRef.current) {
      pendingAssemblyReplayRef.current = false;
      engineRef.current?.startAssemblyBuildSequence();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeModel]);

  // Sync voice/manual custom part animations to Three.js engine
  useEffect(() => {
    engineRef.current?.setCustomAnimations(customAnimations, animationsPlaying);
  }, [customAnimations, animationsPlaying]);

  // Smoothly update visual state without tearing down WebGL
  useEffect(() => {
    engineRef.current?.updateVisualState({
      overrides: partOverrides,
      explodeLevel,
      selectedPartId,
      selectedPartIds,
      renderMode,
      action: activeAction,
      wearMode,
      gravityPhysics,
      showRigSkeleton: rigSkeletonEnabled,
      simulation: simulationConfig,
      componentStress,
      cameraTransparentBg: handCameraActive && wearMode,
    });
  }, [
    partOverrides,
    explodeLevel,
    selectedPartId,
    selectedPartIds,
    renderMode,
    activeAction,
    wearMode,
    gravityPhysics,
    rigSkeletonEnabled,
    simulationConfig,
    componentStress,
    handCameraActive,
  ]);

  // Keyboard shortcut 'H' toggles Left Menu Box
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setMenuCollapsed((prev) => !prev);
      } else if (e.key === '?') {
        setVoiceRefOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSelectModelById = useCallback(
    (modelId: string) => {
      const found = getPresetModelById(modelId) ?? customModels[modelId];
      if (!found) return;
      setActiveModel(found);
      setPartOverrides({});
      setSelectedPartId(null);
      setExplodeLevel(0);
      setActiveAction('idle');
      setGravityPhysics(false);
      setCollisionCount(0);
      setCollisionMetrics(EMPTY_COLLISION_METRICS);
      setLastCollisionSound(null);
      setSimulationConfig({ ...DEFAULT_SIMULATION_CONFIG });
      setComponentStress((prev) => ({ ...prev, enabled: false }));
      setCustomAnimations({});
      setAssemblyStatus(INITIAL_ASSEMBLY_BUILD_STATUS);
      setActiveBlenderTool('select');
      setStatusBanner(null);
      ambienceRef.current?.playModelSwitch(computeModelComplexity(found).score);
    },
    [customModels]
  );

  const handleSelectPreset = useCallback(
    (presetId: string) => {
      handleSelectModelById(presetId);
    },
    [handleSelectModelById]
  );

  const handleExplodeChange = useCallback((nextLevel: number) => {
    const clamped = Math.max(0, Math.min(1, nextLevel));
    const prev = explodeLevelRef.current;
    if (Math.abs(clamped - prev) >= 0.45) {
      ambienceRef.current?.playActionTransition('assembly');
    } else if (shouldTriggerDetentClick(prev, clamped, 0.04)) {
      ambienceRef.current?.playPartMoveClick(
        Math.round(clamped * 7),
        8
      );
    }
    setExplodeLevel(clamped);
  }, []);

  const handleActionChange = useCallback((action: ObjectActionType) => {
    setActiveAction(action);
    ambienceRef.current?.playActionTransition(action);
  }, []);

  const handleToggleGravityPhysics = useCallback(() => {
    const next = !gravityPhysicsRef.current;
    setGravityPhysics(next);
    setCollisionCount(0);
    setCollisionMetrics(EMPTY_COLLISION_METRICS);
    setLastCollisionSound(null);
    if (next && explodeLevelRef.current < 0.35) {
      setExplodeLevel(0.65);
    }
    ambienceRef.current?.playActionTransition(next ? 'assembly' : 'idle');
    showNotice(
      'info',
      next
        ? 'Gravity physics active — exploded parts drifting and bouncing in 3D.'
        : 'Gravity physics off — restoring assembly.'
    );
  }, [showNotice]);

  const handleTriggerCollisionPulse = useCallback(() => {
    ambienceRef.current?.unlock();
    if (!gravityPhysics) {
      setCollisionCount(0);
      setCollisionMetrics(EMPTY_COLLISION_METRICS);
      setLastCollisionSound(null);
      if (explodeLevelRef.current < 0.35) {
        setExplodeLevel(0.65);
      }
      setGravityPhysics(true);
      ambienceRef.current?.playActionTransition('assembly');
      window.setTimeout(() => {
        engineRef.current?.triggerCollisionPulse();
      }, 90);
      showNotice('info', 'Gravity physics active — collision impact pulse triggered.');
      return;
    }
    engineRef.current?.triggerCollisionPulse();
  }, [gravityPhysics, showNotice]);

  const handleResetCollisionMetrics = useCallback(() => {
    setCollisionCount(0);
    setCollisionMetrics(EMPTY_COLLISION_METRICS);
    setLastCollisionSound(null);
    engineRef.current?.resetCollisionMetrics();
  }, []);

  const handleSelectPartWithSound = useCallback(
    (partId: string | null, additive = false) => {
      const validIds = activeModelRef.current.parts.map((p) => p.id);
      setSelectedPartIds((prev) =>
        applyPartSelection(prev, partId, {
          additive,
          validPartIds: validIds,
        })
      );
      if (partId) {
        ambienceRef.current?.playPartSelect(
          getPartIndex(partId),
          activeModelRef.current.parts.length
        );
      }
    },
    [getPartIndex]
  );

  const handleToggleBulkSelectMode = useCallback(() => {
    setBulkSelectMode((prev) => {
      const next = !prev;
      showNotice(
        'info',
        next
          ? 'Multi-Select active — click parts in the 3D viewport to build a group.'
          : 'Multi-Select off — hold Shift+Click in 3D to select multiple parts.'
      );
      return next;
    });
  }, [showNotice]);

  const handleToggleSelectAllParts = useCallback(() => {
    const allIds = activeModelRef.current.parts.map((p) => p.id);
    setSelectedPartIds((prev) => toggleSelectAllParts(prev, allIds));
    ambienceRef.current?.playPartSelect(0, allIds.length);
  }, []);

  const handleSelectPartsByIds = useCallback((partIds: string[]) => {
    const validSet = new Set(activeModelRef.current.parts.map((p) => p.id));
    setSelectedPartIds(partIds.filter((id) => validSet.has(id)));
    if (partIds.length > 0) {
      ambienceRef.current?.playPartSelect(0, activeModelRef.current.parts.length);
    }
  }, []);

  const handleToggleRigSkeleton = useCallback(() => {
    setRigSkeletonEnabled((prev) => {
      const next = !prev;
      ambienceRef.current?.playActionTransition(next ? 'scan' : 'idle');
      showNotice(
        'info',
        next
          ? 'Unirig auto-skeleton active — joint hierarchy mapped across model parts.'
          : 'Unirig skeleton overlay hidden.'
      );
      return next;
    });
  }, [showNotice]);

  const handleAutoFixRenderIssues = useCallback(() => {
    const model = activeModelRef.current;
    const { nextOverrides, fixedCount } = autoFixRenderAssemblyOverrides(
      model,
      partOverridesRef.current
    );
    if (fixedCount === 0) {
      showNotice('info', 'Dreamloom check passed — 0 render file mistakes detected.');
      return;
    }
    setPartOverrides(nextOverrides);
    engineRef.current?.updateVisualState({
      overrides: nextOverrides,
      explodeLevel: explodeLevelRef.current,
      selectedPartId: selectedPartIdRef.current,
      selectedPartIds: selectedPartIdsRef.current,
      renderMode,
      action: activeAction,
      wearMode,
      gravityPhysics,
      showRigSkeleton: rigSkeletonEnabled,
      cameraTransparentBg: handCameraActive && wearMode,
      rebuildMaterials: true,
    });
    ambienceRef.current?.playMaterialEdit(0, model.parts.length);
    showNotice(
      'info',
      `Dreamloom fixed ${fixedCount} render issue${fixedCount === 1 ? '' : 's'} for clean export.`
    );
  }, [
    renderMode,
    activeAction,
    wearMode,
    gravityPhysics,
    rigSkeletonEnabled,
    handCameraActive,
    showNotice,
  ]);

  const handleUpdateSimulation = useCallback(
    (patch: Partial<SimulationConfig>) => {
      setSimulationConfig((prev) => {
        const next: SimulationConfig = {
          ...prev,
          ...patch,
          speedKmh:
            patch.speedKmh !== undefined
              ? Math.max(0, Math.min(380, patch.speedKmh))
              : prev.speedKmh,
          stressLevel:
            patch.stressLevel !== undefined
              ? Math.max(0.1, Math.min(1, patch.stressLevel))
              : prev.stressLevel,
          circuitLoad:
            patch.circuitLoad !== undefined
              ? Math.max(0.1, Math.min(1, patch.circuitLoad))
              : prev.circuitLoad,
          thermalOverlay:
            patch.mode === 'none'
              ? false
              : patch.thermalOverlay !== undefined
                ? patch.thermalOverlay
                : prev.thermalOverlay,
        };

        if (next.thermalOverlay && next.mode !== 'damage_test') {
          next.mode = 'damage_test';
          next.speedKmh = Math.max(next.speedKmh, 310);
          next.stressLevel = Math.max(next.stressLevel, 0.85);
        }

        if (next.mode !== prev.mode) {
          if (next.mode !== 'none') {
            setGravityPhysics(false);
            setActiveAction('idle');
            if (next.mode === 'damage_test' || next.mode === 'chip_test') {
              setComponentStress((prevStress) =>
                prevStress.enabled ? { ...prevStress, enabled: false } : prevStress
              );
            }
            ambienceRef.current?.playActionTransition(
              next.mode === 'chip_test' ? 'scan' : 'activate'
            );
            const labelMap: Record<SimulationMode, string> = {
              none: 'Simulation stopped.',
              city_drive: `City Drive active at ${Math.round(next.speedKmh)} km/h.`,
              airflow: `CFD Airflow wind tunnel active at ${Math.round(next.speedKmh)} km/h.`,
              damage_test: next.thermalOverlay
                ? `High-Speed Thermal Analysis shader active at ${Math.round(next.speedKmh)} km/h.`
                : `High-speed structural damage test active at ${Math.round(next.speedKmh)} km/h.`,
              chip_test: 'Chip & circuit bus functional test active.',
            };
            showNotice('info', labelMap[next.mode]);
          } else {
            ambienceRef.current?.playActionTransition('idle');
            showNotice('info', 'Simulation stopped.');
          }
        } else if (
          patch.thermalOverlay !== undefined &&
          patch.thermalOverlay !== prev.thermalOverlay
        ) {
          ambienceRef.current?.playActionTransition(
            patch.thermalOverlay ? 'scan' : 'idle'
          );
          showNotice(
            'info',
            patch.thermalOverlay
              ? `Thermal Analysis heat dissipation shader active (${Math.round(next.speedKmh)} km/h).`
              : 'Thermal Analysis shader overlay off.'
          );
        }
        return next;
      });
    },
    [showNotice]
  );

  const handleUpdateComponentStress = useCallback(
    (patch: Partial<ComponentStressConfig>) => {
      setComponentStress((prev) => {
        const next: ComponentStressConfig = {
          ...prev,
          ...patch,
          loadForceKn:
            patch.loadForceKn !== undefined
              ? Math.max(5, Math.min(250, patch.loadForceKn))
              : prev.loadForceKn,
        };
        if (patch.enabled !== undefined && patch.enabled !== prev.enabled) {
          if (patch.enabled) {
            setGravityPhysics(false);
            setSimulationConfig((prevSim) =>
              prevSim.mode === 'damage_test' || prevSim.mode === 'chip_test'
                ? { ...prevSim, mode: 'none' }
                : prevSim
            );
            ambienceRef.current?.playActionTransition('scan');
            showNotice(
              'info',
              `Component Stress FEA active (${next.loadType} · ${Math.round(next.loadForceKn)} kN).`
            );
          } else {
            ambienceRef.current?.playActionTransition('idle');
            showNotice('info', 'Component Stress FEA heat-map off.');
          }
        }
        return next;
      });
    },
    [showNotice]
  );

  const commitActiveModelMutation = useCallback(
    (mutator: (model: BlueprintModel) => BlueprintModel) => {
      setActiveModel((prev) => {
        const updated = mutator(prev);
        setCustomModels((prevCustom) =>
          prevCustom[updated.id] ? { ...prevCustom, [updated.id]: updated } : prevCustom
        );
        return updated;
      });
    },
    []
  );

  const handleAddComponent = useCallback(
    (
      templateIdOrQuery: string,
      targetPartQuery?: string,
      customName?: string,
      hostObjectQuery?: string
    ) => {
      let model = activeModelRef.current;
      let switchedHost = false;

      // If the user requested joining a part onto a specific host object (e.g. "Add display to car"),
      // switch/build that host model immediately if it is not already loaded!
      if (hostObjectQuery && hostObjectQuery.trim()) {
        const hq = hostObjectQuery.trim().toLowerCase();
        const alreadyMatches =
          model.id.toLowerCase().includes(hq) ||
          model.name.toLowerCase().includes(hq) ||
          model.category.toLowerCase().includes(hq);
        if (!alreadyMatches) {
          const modularKind = matchInstantAssemblyKind(hq);
          if (modularKind) {
            model = buildModularPresetModel(modularKind);
            switchedHost = true;
          } else {
            const preset = PRESET_MODELS.find(
              (m) =>
                m.id.toLowerCase().includes(hq) ||
                m.name.toLowerCase().includes(hq) ||
                m.category.toLowerCase().includes(hq)
            );
            if (preset) {
              model = preset;
              switchedHost = true;
            }
          }
        }
      }

      let anchorPart = targetPartQuery
        ? findPartByQuery(model.parts, targetPartQuery)
        : null;
      if (!anchorPart && !switchedHost && selectedPartIdRef.current) {
        anchorPart =
          model.parts.find((p) => p.id === selectedPartIdRef.current) ?? null;
      }
      if (!anchorPart) {
        anchorPart =
          model.parts.find((p) =>
            /chassis|cabin|frame|body|shell|wall|door|panel/i.test(
              `${p.name} ${p.shape}`
            )
          ) ??
          model.parts[0] ??
          null;
      }

      const newPart = createCustomPartForModel({
        templateIdOrQuery,
        model,
        anchorPart,
        customName,
      });

      const updatedModel: BlueprintModel = {
        ...model,
        parts: [...model.parts, newPart],
      };

      activeModelRef.current = updatedModel;
      selectedPartIdRef.current = newPart.id;
      if (soloDrawCanvas) {
        setSoloDrawCanvas(false);
      }
      if (switchedHost) {
        setPartOverrides({});
        setExplodeLevel(0);
        setActiveAction('idle');
        setCustomModels((prev) => ({ ...prev, [updatedModel.id]: updatedModel }));
        setActiveModel(updatedModel);
      } else {
        commitActiveModelMutation((prev) => ({
          ...prev,
          parts: [...prev.parts, newPart],
        }));
      }
      setSelectedPartId(newPart.id);
      ambienceRef.current?.playMaterialEdit(model.parts.length, updatedModel.parts.length);
      showNotice(
        'info',
        switchedHost
          ? `Created ${model.name} & joined "${newPart.name}" instantly.`
          : `Instantly created & joined "${newPart.name}" to ${model.name}.`
      );
    },
    [commitActiveModelMutation, showNotice, soloDrawCanvas]
  );

  const handleInstantCreateAndJoin = useCallback(
    (instruction: string) => {
      const trimmed = instruction.trim();
      if (!trimmed) return;
      const parsed = parseInstantJoinAttachCommand(trimmed);
      if (parsed) {
        handleAddComponent(
          parsed.componentQuery,
          undefined,
          parsed.customName,
          parsed.hostQuery
        );
        setLastVoiceCommandSummary(
          `Joined "${parsed.customName}" onto ${parsed.hostQuery ?? activeModelRef.current.name}`
        );
        speakGestureFeedback('part_attached');
        return;
      }
      // Direct fallback: treat the entire prompt as an instant object to create & attach to active model
      handleAddComponent(trimmed, undefined, trimmed);
      setLastVoiceCommandSummary(
        `Joined "${trimmed}" onto ${activeModelRef.current.name}`
      );
      speakGestureFeedback('part_attached');
    },
    [handleAddComponent, speakGestureFeedback]
  );

  const handleDuplicatePart = useCallback(
    (partId: string) => {
      const model = activeModelRef.current;
      const source = model.parts.find((p) => p.id === partId);
      if (!source) return;
      const copy = duplicatePartInModel(source, model.parts);
      selectedPartIdRef.current = copy.id;
      commitActiveModelMutation((prev) => ({
        ...prev,
        parts: [...prev.parts, copy],
      }));
      setSelectedPartId(copy.id);
      ambienceRef.current?.playMaterialEdit(model.parts.length, model.parts.length + 1);
      showNotice('info', `Duplicated "${source.name}".`);
    },
    [commitActiveModelMutation, showNotice]
  );

  const handleMirrorPart = useCallback(
    (partId: string) => {
      const model = activeModelRef.current;
      const source = model.parts.find((p) => p.id === partId);
      if (!source) return;
      const mirrored = mirrorPartAcrossX(source, model.parts);
      selectedPartIdRef.current = mirrored.id;
      commitActiveModelMutation((prev) => ({
        ...prev,
        parts: [...prev.parts, mirrored],
      }));
      setSelectedPartId(mirrored.id);
      ambienceRef.current?.playMaterialEdit(model.parts.length, model.parts.length + 1);
      showNotice('info', `Mirrored "${source.name}" across X-axis.`);
    },
    [commitActiveModelMutation, showNotice]
  );

  const handleDeletePart = useCallback(
    (partId: string) => {
      const model = activeModelRef.current;
      if (model.parts.length <= 1) return;
      const target = model.parts.find((p) => p.id === partId);
      if (!target) return;
      selectedPartIdRef.current = null;
      setSelectedPartId(null);
      setPartOverrides((prev) => {
        if (!prev[partId]) return prev;
        const next = { ...prev };
        delete next[partId];
        return next;
      });
      commitActiveModelMutation((prev) => ({
        ...prev,
        parts: prev.parts.filter((p) => p.id !== partId),
      }));
      ambienceRef.current?.playPartDetach(true, 0, model.parts.length);
      showNotice('info', `Deleted "${target.name}".`);
    },
    [commitActiveModelMutation, showNotice]
  );

  const handleExportModel = useCallback(
    async (format: 'glb' | 'obj') => {
      const root = engineRef.current?.getModelRoot();
      if (!root) return;
      const name = activeModelRef.current.name;
      try {
        if (format === 'glb') {
          await exportModelToGlb(root, name);
        } else {
          exportModelToObj(root, name);
        }
        ambienceRef.current?.playCaptureShutter();
        showNotice('info', `Exported "${name}" as .${format.toUpperCase()} for Blender.`);
      } catch (err) {
        showNotice(
          'error',
          err instanceof Error ? err.message : `Failed to export .${format.toUpperCase()}.`
        );
      }
    },
    [showNotice]
  );

  const handleBuildModularObject = useCallback(
    (kind: ModularAssemblyKind, autoAnimate = false) => {
      const model = buildModularPresetModel(kind);
      pendingAssemblyReplayRef.current = true;
      setCustomModels((prev) => ({ ...prev, [model.id]: model }));
      setActiveModel(model);
      setPartOverrides({});
      setSelectedPartId(null);
      setExplodeLevel(0);
      setActiveAction('idle');
      setGravityPhysics(false);
      setSimulationConfig({ ...DEFAULT_SIMULATION_CONFIG });
      setComponentStress((prev) => ({ ...prev, enabled: false }));
      setActiveBlenderTool('extrude');
      if (autoAnimate) {
        const specs = buildDefaultAutoAnimationsForModel(model);
        const animMap: Record<string, PartAnimationSpec> = {};
        for (const s of specs) animMap[s.partId] = s;
        setCustomAnimations(animMap);
        setAnimationsPlaying(true);
      } else {
        setCustomAnimations({});
      }
      ambienceRef.current?.playModelSwitch(computeModelComplexity(model).score);
      const partList = model.parts.map((p) => p.name).join(', ');
      voiceClientRef.current?.sendContextUpdate(
        `Built & assembling ${model.name} part-by-part (${model.parts.length} separate parts): ${partList}.`
      );
      showNotice(
        'info',
        `Building ${model.name} (${model.parts.length} separate parts) & auto-assembling...`
      );
    },
    [setSelectedPartId, showNotice]
  );

  const handleReplayAssembly = useCallback(() => {
    setGravityPhysics(false);
    setExplodeLevel(0);
    setActiveAction('idle');
    ambienceRef.current?.playActionTransition('assembly');
    engineRef.current?.startAssemblyBuildSequence();
    showNotice('info', `Replaying part-by-part Blender assembly for ${activeModelRef.current.name}.`);
  }, [showNotice]);

  // Automated Part-by-Part Cinematic Assembly Animation Button Handler
  const handleTriggerAutoAssemblyAnimation = useCallback(() => {
    const model = activeModelRef.current;
    const plan = buildAutomatedAssemblyAnimationPlan(model);
    setGravityPhysics(false);
    setExplodeLevel(0);
    setActiveAction('idle');
    setCustomAnimations(plan);
    setAnimationsPlaying(true);
    setActiveBlenderTool('animate');
    ambienceRef.current?.playActionTransition('assembly');
    engineRef.current?.startAssemblyBuildSequence();
    speakGestureFeedback('assembly_started');
    showNotice(
      'info',
      `Automated Assembly Animation running for ${model.name} (${Object.keys(plan).length} animated parts).`
    );
  }, [showNotice, speakGestureFeedback]);

  const handleApplyAnimationPreset = useCallback(
    (type: PartAnimationType, speed = 1.5, partQuery?: string, instruction?: string) => {
      const model = activeModelRef.current;
      const resolved = resolveAnimationFromText({
        instruction: instruction ?? type,
        model,
        selectedPartIds: selectedPartIdsRef.current,
        partQuery,
        animationType: type,
        speed,
      });
      if (resolved.clearAll) {
        setCustomAnimations({});
        showNotice('info', resolved.summary);
        return;
      }
      setCustomAnimations((prev) => {
        const next = { ...prev };
        for (const spec of resolved.specs) {
          next[spec.partId] = spec;
        }
        return next;
      });
      setAnimationsPlaying(true);
      setActiveBlenderTool('animate');
      ambienceRef.current?.playActionTransition('activate');
      setLastVoiceCommandSummary(resolved.summary);
      showNotice('info', resolved.summary);
    },
    [showNotice]
  );

  const handleRunBlenderTool = useCallback(
    (
      rawTool: BlenderToolId,
      options?: { partQuery?: string; arrayCount?: number }
    ) => {
      const model = activeModelRef.current;
      let targetIds: string[] = [];
      const q = (options?.partQuery ?? '').trim().toLowerCase();
      if (q === 'all' || q === 'everything') {
        targetIds = model.parts.map((p) => p.id);
      } else if (q && q !== 'selected' && q !== 'current') {
        const match = findPartByQuery(model.parts, q);
        if (match) targetIds = [match.id];
      }
      if (targetIds.length === 0) {
        targetIds =
          selectedPartIdsRef.current.length > 0
            ? [...selectedPartIdsRef.current]
            : model.parts[0]
              ? [model.parts[0].id]
              : [];
      }

      const result = applyBlenderToolToModel({
        tool: rawTool,
        model,
        overrides: partOverridesRef.current,
        targetPartIds: targetIds,
        arrayCount: options?.arrayCount ?? 2,
      });

      setActiveBlenderTool(result.tool);
      if (result.nextModel !== model) {
        commitActiveModelMutation(() => result.nextModel);
      }
      setPartOverrides(result.nextOverrides);
      if (result.nextSelectedIds.length > 0) {
        setSelectedPartIds(result.nextSelectedIds);
      }
      if (result.explodeLevelPatch !== undefined) {
        setExplodeLevel(result.explodeLevelPatch);
      }
      if (result.rigSkeletonPatch) {
        setRigSkeletonEnabled((prev) => !prev);
      }
      if (result.triggerAssemblyReplay) {
        window.setTimeout(() => {
          engineRef.current?.startAssemblyBuildSequence();
        }, 40);
      }
      if (result.triggerAutoAnimate) {
        const specs = buildDefaultAutoAnimationsForModel(result.nextModel);
        const animMap: Record<string, PartAnimationSpec> = {};
        for (const s of specs) animMap[s.partId] = s;
        setCustomAnimations(animMap);
        setAnimationsPlaying(true);
      }

      const needsRebuild =
        rawTool === 'bevel' ||
        rawTool === 'subdivide' ||
        rawTool === 'wireframe' ||
        rawTool === 'shade_smooth';
      if (needsRebuild) {
        engineRef.current?.updateVisualState({
          overrides: result.nextOverrides,
          explodeLevel: result.explodeLevelPatch ?? explodeLevelRef.current,
          selectedPartId: result.nextSelectedIds[0] ?? selectedPartIdRef.current,
          selectedPartIds: result.nextSelectedIds,
          renderMode,
          action: activeAction,
          wearMode,
          gravityPhysics,
          showRigSkeleton: rigSkeletonEnabled,
          cameraTransparentBg: handCameraActive && wearMode,
          rebuildMaterials: true,
        });
      }

      ambienceRef.current?.playMaterialEdit(0, result.nextModel.parts.length);
      setLastVoiceCommandSummary(result.summary);
      showNotice('info', result.summary);
    },
    [
      commitActiveModelMutation,
      renderMode,
      activeAction,
      wearMode,
      gravityPhysics,
      rigSkeletonEnabled,
      handCameraActive,
      showNotice,
    ]
  );

  const handleToggleAnimationsPlaying = useCallback(() => {
    setAnimationsPlaying((prev) => !prev);
  }, []);

  const handleRemovePartAnimation = useCallback((partId: string) => {
    setCustomAnimations((prev) => {
      const next = { ...prev };
      delete next[partId];
      return next;
    });
  }, []);

  const handleClearAllAnimations = useCallback(() => {
    setCustomAnimations({});
    showNotice('info', 'Cleared all custom part animations.');
  }, [showNotice]);

  const handleGenerateObject = useCallback(
    async (
      prompt: string,
      options?: { referenceImage?: ReferenceImageInput; useWebResearch?: boolean }
    ) => {
      if (!prompt.trim() && !options?.referenceImage) return;

      // Instant deterministic part-by-part Blender build for Car, Fan, Door, House (unless photo reference is attached)
      if (!options?.referenceImage) {
        const instantKind = matchInstantAssemblyKind(prompt);
        if (instantKind) {
          handleBuildModularObject(instantKind, /animate|spin|open|சுத்து|திற/i.test(prompt));
          return;
        }
      }

      setIsGenerating(true);
      const isLens = Boolean(options?.referenceImage);
      const isWeb = options?.useWebResearch ?? true;
      showNotice(
        'info',
        isLens
          ? `Analyzing Visual Lens reference & researching BOM for "${prompt}"...`
          : isWeb
            ? `Researching real-world BOM & building "${prompt}"...`
            : `Creating "${prompt}"...`
      );
      try {
        const model = await generateObjectBlueprint(prompt, {
          referenceImage: options?.referenceImage
            ? {
                mimeType: options.referenceImage.mimeType,
                data: options.referenceImage.data,
              }
            : undefined,
          useWebResearch: isWeb,
        });
        pendingAssemblyReplayRef.current = true;
        setCustomModels((prev) => ({ ...prev, [model.id]: model }));
        setActiveModel(model);
        setPartOverrides({});
        setSelectedPartId(null);
        setCustomAnimations({});
        setExplodeLevel(0);
        setActiveAction('idle');
        setGravityPhysics(false);
        setSimulationConfig({ ...DEFAULT_SIMULATION_CONFIG });
        ambienceRef.current?.playModelSwitch(computeModelComplexity(model).score);
        const partList = model.parts.map((p) => p.name).join(', ');
        voiceClientRef.current?.sendContextUpdate(
          `Created new 3D model: ${model.name} (${model.parts.length} parts). Parts available: ${partList}.`
        );
        const srcTag =
          model.sources && model.sources.length > 0
            ? ` · ${model.sources.length} web sources`
            : '';
        showNotice('info', `Created & assembling ${model.name} (${model.parts.length} parts${srcTag}).`);
      } catch (err) {
        showNotice(
          'error',
          err instanceof Error ? err.message : 'Object generation failed.'
        );
      } finally {
        setIsGenerating(false);
      }
    },
    [handleBuildModularObject, setSelectedPartId, showNotice]
  );

  const handleUpdatePartOverride = useCallback(
    (partId: string, patch: Partial<PartOverride>) => {
      const prev = partOverridesRef.current;
      if (patch.color || patch.finish || patch.shape || patch.removed !== undefined) {
        pushOverridesUndoSnapshot(prev);
      }
      const prevScale = prev[partId]?.scaleMultiplier?.[0] ?? 1;
      const nextScale = patch.scaleMultiplier?.[0];
      if (
        nextScale !== undefined &&
        shouldTriggerDetentClick(prevScale, nextScale, 0.05)
      ) {
        ambienceRef.current?.playPartMoveClick(
          getPartIndex(partId),
          activeModelRef.current.parts.length
        );
      } else if (patch.color || patch.finish || patch.shape) {
        ambienceRef.current?.playMaterialEdit(
          getPartIndex(partId),
          activeModelRef.current.parts.length
        );
      }

      const next: Record<string, PartOverride> = {
        ...prev,
        [partId]: {
          ...prev[partId],
          ...patch,
        },
      };
      partOverridesRef.current = next;
      setPartOverrides(next);

      const needsRebuild = Boolean(
        patch.color ||
          patch.finish ||
          patch.pbrTextureId !== undefined ||
          patch.metalness !== undefined ||
          patch.roughness !== undefined ||
          patch.shape ||
          patch.emissive
      );
      if (needsRebuild) {
        engineRef.current?.updateVisualState({
          overrides: next,
          explodeLevel,
          selectedPartId: partId,
          selectedPartIds: selectedPartIdsRef.current,
          renderMode,
          action: activeAction,
          wearMode,
          gravityPhysics,
          showRigSkeleton: rigSkeletonEnabled,
          cameraTransparentBg: handCameraActive && wearMode,
          rebuildMaterials: true,
        });
      }
    },
    [
      explodeLevel,
      renderMode,
      activeAction,
      wearMode,
      gravityPhysics,
      rigSkeletonEnabled,
      handCameraActive,
      getPartIndex,
      pushOverridesUndoSnapshot,
    ]
  );

  const handleUpdateBulkPartOverride = useCallback(
    (partIds: string[], patch: Partial<PartOverride>) => {
      if (partIds.length === 0) return;
      const prev = partOverridesRef.current;
      if (patch.color || patch.finish || patch.shape || patch.removed !== undefined) {
        pushOverridesUndoSnapshot(prev);
      }
      const firstId = partIds[0];
      const prevScale = prev[firstId]?.scaleMultiplier?.[0] ?? 1;
      const nextScale = patch.scaleMultiplier?.[0];
      if (
        nextScale !== undefined &&
        shouldTriggerDetentClick(prevScale, nextScale, 0.05)
      ) {
        ambienceRef.current?.playPartMoveClick(
          getPartIndex(firstId),
          activeModelRef.current.parts.length
        );
      } else if (patch.color || patch.finish || patch.shape) {
        ambienceRef.current?.playMaterialEdit(
          getPartIndex(firstId),
          activeModelRef.current.parts.length
        );
      }

      const next = applyBulkOverridePatch(prev, partIds, patch);
      partOverridesRef.current = next;
      setPartOverrides(next);

      const needsRebuild = Boolean(
        patch.color ||
          patch.finish ||
          patch.metalness !== undefined ||
          patch.roughness !== undefined ||
          patch.shape ||
          patch.emissive
      );
      if (needsRebuild) {
        engineRef.current?.updateVisualState({
          overrides: next,
          explodeLevel,
          selectedPartId: selectedPartIdRef.current,
          selectedPartIds: selectedPartIdsRef.current,
          renderMode,
          action: activeAction,
          wearMode,
          gravityPhysics,
          showRigSkeleton: rigSkeletonEnabled,
          cameraTransparentBg: handCameraActive && wearMode,
          rebuildMaterials: true,
        });
      }
    },
    [
      explodeLevel,
      renderMode,
      activeAction,
      wearMode,
      gravityPhysics,
      rigSkeletonEnabled,
      handCameraActive,
      getPartIndex,
      pushOverridesUndoSnapshot,
    ]
  );

  const handleToggleRemovePart = useCallback(
    (partId: string) => {
      const prev = partOverridesRef.current;
      const currentlyRemoved = Boolean(prev[partId]?.removed);
      ambienceRef.current?.playPartDetach(
        !currentlyRemoved,
        getPartIndex(partId),
        activeModelRef.current.parts.length
      );
      const next: Record<string, PartOverride> = {
        ...prev,
        [partId]: {
          ...prev[partId],
          removed: !currentlyRemoved,
          customOffset: !currentlyRemoved ? prev[partId]?.customOffset : undefined,
        },
      };
      partOverridesRef.current = next;
      setPartOverrides(next);
      speakGestureFeedback(currentlyRemoved ? 'part_attached' : 'part_detached');
    },
    [getPartIndex, speakGestureFeedback]
  );

  handleDragMovePartRef.current = (partId, customOffset, isFinal) => {
    const prev = partOverridesRef.current;
    if (isFinal) {
      pushOverridesUndoSnapshot(prev);
    }
    const next: Record<string, PartOverride> = {
      ...prev,
      [partId]: {
        ...prev[partId],
        customOffset,
      },
    };
    partOverridesRef.current = next;
    setPartOverrides(next);
  };
  handleToggleDetachPartByMouseRef.current = handleToggleRemovePart;
  handleRotatePartRef.current = (partId, customRotation, isFinal) => {
    const prev = partOverridesRef.current;
    if (isFinal) {
      pushOverridesUndoSnapshot(prev);
    }
    const next: Record<string, PartOverride> = {
      ...prev,
      [partId]: {
        ...prev[partId],
        customRotation,
      },
    };
    partOverridesRef.current = next;
    setPartOverrides(next);
  };
  handleScalePartRef.current = (partId, scaleMultiplier, isFinal) => {
    const prev = partOverridesRef.current;
    if (isFinal) {
      pushOverridesUndoSnapshot(prev);
    }
    const next: Record<string, PartOverride> = {
      ...prev,
      [partId]: {
        ...prev[partId],
        scaleMultiplier,
      },
    };
    partOverridesRef.current = next;
    setPartOverrides(next);
  };

  const handleResetPartOverride = useCallback(
    (partId: string) => {
      const next = { ...partOverridesRef.current };
      delete next[partId];
      partOverridesRef.current = next;
      setPartOverrides(next);
      engineRef.current?.updateVisualState({
        overrides: next,
        explodeLevel,
        selectedPartId: partId,
        selectedPartIds: selectedPartIdsRef.current,
        renderMode,
        action: activeAction,
        wearMode,
        gravityPhysics,
        showRigSkeleton: rigSkeletonEnabled,
        cameraTransparentBg: handCameraActive && wearMode,
        rebuildMaterials: true,
      });
    },
    [
      explodeLevel,
      renderMode,
      activeAction,
      wearMode,
      gravityPhysics,
      rigSkeletonEnabled,
      handCameraActive,
    ]
  );

  const handleResetBulkPartOverrides = useCallback(
    (partIds: string[]) => {
      if (partIds.length === 0) return;
      const next = resetBulkOverrides(partOverridesRef.current, partIds);
      partOverridesRef.current = next;
      setPartOverrides(next);
      engineRef.current?.updateVisualState({
        overrides: next,
        explodeLevel,
        selectedPartId: selectedPartIdRef.current,
        selectedPartIds: selectedPartIdsRef.current,
        renderMode,
        action: activeAction,
        wearMode,
        gravityPhysics,
        showRigSkeleton: rigSkeletonEnabled,
        cameraTransparentBg: handCameraActive && wearMode,
        rebuildMaterials: true,
      });
      ambienceRef.current?.playPartDetach(false, 0, activeModelRef.current.parts.length);
      showNotice(
        'info',
        `Reset overrides on ${partIds.length} selected part${partIds.length === 1 ? '' : 's'}.`
      );
    },
    [
      explodeLevel,
      renderMode,
      activeAction,
      wearMode,
      gravityPhysics,
      rigSkeletonEnabled,
      handCameraActive,
      showNotice,
    ]
  );

  const handleResetAllParts = useCallback(() => {
    setPartOverrides({});
    setExplodeLevel(0);
    setSelectedPartId(null);
    setActiveAction('idle');
    setGravityPhysics(false);
    setSimulationConfig({ ...DEFAULT_SIMULATION_CONFIG });
    setComponentStress({ ...DEFAULT_COMPONENT_STRESS_CONFIG });
    engineRef.current?.updateVisualState({
      overrides: {},
      explodeLevel: 0,
      selectedPartId: null,
      renderMode,
      action: 'idle',
      wearMode,
      gravityPhysics: false,
      simulation: { ...DEFAULT_SIMULATION_CONFIG },
      componentStress: { ...DEFAULT_COMPONENT_STRESS_CONFIG },
      cameraTransparentBg: handCameraActive && wearMode,
      rebuildMaterials: true,
    });
  }, [renderMode, wearMode, handCameraActive]);

  const handleAiRedesignPart = useCallback(
    async (partId: string, instructions: string) => {
      const model = activeModelRef.current;
      const part = model.parts.find((p) => p.id === partId);
      if (!part) return;
      setIsRedesigning(true);
      showNotice('info', `Editing ${part.name}...`);
      try {
        const redesign = await redesignPartWithAi({
          modelName: model.name,
          part,
          instructions,
        });
        handleUpdatePartOverride(partId, {
          color: redesign.color,
          finish: redesign.finish,
          metalness: redesign.metalness,
          roughness: redesign.roughness,
          scaleMultiplier: redesign.scaleMultiplier,
          emissive: redesign.emissive,
          emissiveIntensity: redesign.emissiveIntensity,
          shape: redesign.shape,
          notes: redesign.notes,
        });
        showNotice('info', redesign.notes || `Updated ${part.name}.`);
      } catch (err) {
        showNotice(
          'error',
          err instanceof Error ? err.message : 'Part edit failed.'
        );
      } finally {
        setIsRedesigning(false);
      }
    },
    [handleUpdatePartOverride, showNotice]
  );

  // Capture View: saves 3D image, camera orientation, exploded state & material overrides to Lab Gallery
  const handleCaptureView = useCallback(() => {
    const engine = engineRef.current;
    const part = selectedPart;
    if (!engine || !part) return;

    const imageDataUrl = engine.captureSnapshot();
    const cameraPose = engine.getCameraPose();
    const record = createGallerySnapshotRecord({
      imageDataUrl,
      model: activeModel,
      part,
      explodeLevel,
      renderMode,
      partOverrides,
      cameraPose,
    });

    setGallery((prev) => [record, ...prev].slice(0, 24));
    ambienceRef.current?.playCaptureShutter();
    showNotice('info', `Saved "${part.name}" to Gallery.`);
  }, [activeModel, selectedPart, explodeLevel, renderMode, partOverrides, showNotice]);

  // Restore exact 3D state (model, orientation, explode, material overrides, selected part) from Gallery
  const handleRestoreSnapshot = useCallback(
    (snap: GallerySnapshot) => {
      const targetModel =
        getPresetModelById(snap.modelId) ?? customModels[snap.modelId];

      const restoredOverrides: Record<string, PartOverride> = {};
      for (const [k, v] of Object.entries(snap.partOverrides)) {
        restoredOverrides[k] = {
          ...v,
          scaleMultiplier: v.scaleMultiplier ? [...v.scaleMultiplier] : undefined,
          customOffset: v.customOffset ? [...v.customOffset] : undefined,
        };
      }

      if (targetModel && targetModel.id !== activeModel.id) {
        partOverridesRef.current = restoredOverrides;
        selectedPartIdRef.current = snap.partId;
        setActiveModel(targetModel);
      }

      setPartOverrides(restoredOverrides);
      setExplodeLevel(snap.explodeLevel);
      setRenderMode(snap.renderMode);
      setSelectedPartId(snap.partId);
      setActiveAction('idle');

      // Apply exact camera orientation and rebuild materials right away
      window.setTimeout(() => {
        engineRef.current?.updateVisualState({
          overrides: restoredOverrides,
          explodeLevel: snap.explodeLevel,
          selectedPartId: snap.partId,
          renderMode: snap.renderMode,
          action: 'idle',
          wearMode,
          cameraTransparentBg: handCameraActive && wearMode,
          rebuildMaterials: true,
        });
        engineRef.current?.applyCameraPose(snap.cameraPose);
      }, 30);

      showNotice('info', `Restored "${snap.partName}" view.`);
    },
    [activeModel.id, customModels, wearMode, handCameraActive, showNotice]
  );

  const handleDeleteSnapshot = useCallback((id: string) => {
    setGallery((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Two-Hand Camera Tracking toggle routed through the unified Camera Access Hub
  const handleToggleHandCamera = useCallback(async () => {
    if (handCameraStartingRef.current) return;
    if (handCameraActive || handTrackerRef.current) {
      handTrackerRef.current?.stop();
      handTrackerRef.current = null;
      grabbedPartIdRef.current = null;
      engineRef.current?.updateHandGestures(null);
      setGestureSnapshot(null);
      setHandCameraActive(false);
      return;
    }

    if (!videoRef.current || !handOverlayCanvasRef.current) return;
    handCameraStartingRef.current = true;
    showNotice('info', 'Connecting unified camera hub...');

    const tracker = new TwoHandTrackerService(
      videoRef.current,
      handOverlayCanvasRef.current,
      {
        onSnapshot: (snap) => {
          setGestureSnapshot(snap);
          engineRef.current?.updateHandGestures(snap);
        },
        onTwoHandExplode: (lvl) => {
          if (!handToolActiveRef.current) return;
          handleExplodeChange(lvl);
        },
        onTwoHandSculptComplete: () => {
          if (!handToolActiveRef.current) return;
          const nextPrompt =
            SCULPT_PROMPTS[sculptIndexRef.current % SCULPT_PROMPTS.length];
          sculptIndexRef.current += 1;
          speakGestureFeedback('part_attached');
          void handleGenerateObject(nextPrompt);
        },
        onHandHover: (nx, ny) => {
          // MediaPipe X is mirrored relative to the screen view so match visual skeleton (1 - nx)
          const px = (1 - nx) * window.innerWidth;
          const py = ny * window.innerHeight;
          const dustRect = dustbinZoneRef.current?.getBoundingClientRect();
          const overDustbin = Boolean(
            dustRect &&
              px >= dustRect.left - 24 &&
              px <= dustRect.right + 24 &&
              py >= dustRect.top - 24 &&
              py <= dustRect.bottom + 24
          );
          if (overDustbin !== dustbinHotRef.current) {
            setDustbinHot(
              overDustbin &&
                Boolean(singleHandDraggedDrawnIdRef.current || grabbedPartIdRef.current)
            );
          }
          const el = document.elementFromPoint(px, py) as HTMLElement | null;
          const interactive = el?.closest(
            'button, [role="button"], [role="tab"], [role="menuitem"], [role="menuitemcheckbox"], a, input, select'
          ) as HTMLElement | null;
          if (handHoveredUiElRef.current && handHoveredUiElRef.current !== interactive) {
            handHoveredUiElRef.current.style.outline = '';
            handHoveredUiElRef.current.style.outlineOffset = '';
          }
          if (interactive) {
            interactive.style.outline = '2px solid #22d3ee';
            interactive.style.outlineOffset = '1px';
            handHoveredUiElRef.current = interactive;
          } else {
            handHoveredUiElRef.current = null;
          }
        },
        onHandUiPinchAttempt: (nx, ny) => {
          const px = (1 - nx) * window.innerWidth;
          const py = ny * window.innerHeight;
          const el = document.elementFromPoint(px, py) as HTMLElement | null;
          const clickableBtn = el?.closest(
            'button, [role="tab"], [role="menuitem"], [role="menuitemcheckbox"], label, input'
          ) as HTMLElement | null;
          if (clickableBtn && Date.now() - lastHandUiClickAtRef.current > 450) {
            lastHandUiClickAtRef.current = Date.now();
            clickableBtn.click();
            if (clickableBtn.tagName === 'INPUT') {
              clickableBtn.focus();
            }
            speakGestureFeedback('button_clicked');
            return true;
          }
          return false;
        },
        onHandOrbit: (deltaYaw, deltaPitch) => {
          if (!handToolActiveRef.current) return;
          engineRef.current?.rotateCameraByHand(deltaYaw, deltaPitch);
        },
        onHandPinchStart: (nx, ny) => {
          // 1. Hand-click any UI button directly under the user's mirrored hand pointer
          const px = (1 - nx) * window.innerWidth;
          const py = ny * window.innerHeight;
          const el = document.elementFromPoint(px, py) as HTMLElement | null;
          const clickableBtn = el?.closest(
            'button, [role="tab"], [role="menuitem"], [role="menuitemcheckbox"], label, input'
          ) as HTMLElement | null;
          if (clickableBtn && Date.now() - lastHandUiClickAtRef.current > 450) {
            lastHandUiClickAtRef.current = Date.now();
            clickableBtn.click();
            speakGestureFeedback('button_clicked');
            return;
          }

          // Require Hand Tool button ON before hand tracking manipulates/moves/resizes 3D models
          if (!handToolActiveRef.current) return;
          handEdgeGrabModeRef.current = false;
          const activeMode = handToolModeRef.current;

          // Helper: check if mirrored pointer (px, py) is near any outer edge of the projected bounding box
          const isNearObjectEdge = (): boolean => {
            const bounds = selectedScreenBoundsRef.current;
            if (!bounds || !bounds.visible || !bounds.corners?.length) return false;
            const xs = bounds.corners.map((c) => c.x);
            const ys = bounds.corners.map((c) => c.y);
            const minX = Math.min(...xs);
            const maxX = Math.max(...xs);
            const minY = Math.min(...ys);
            const maxY = Math.max(...ys);
            const insidePadded =
              px >= minX - 36 && px <= maxX + 36 && py >= minY - 36 && py <= maxY + 36;
            if (!insidePadded) return false;
            return (
              Math.abs(px - minX) <= 32 ||
              Math.abs(px - maxX) <= 32 ||
              Math.abs(py - minY) <= 32 ||
              Math.abs(py - maxY) <= 32
            );
          };

          // 2. Check if hand is touching a specific Drawn 3D object first
          const pickedDrawn = engineRef.current?.pickDrawnObjectAtNormalized(nx, ny);
          const fallbackSelectedId =
            !pickedDrawn && activeMode !== 'move' && selectedDrawnIdsRef.current.length > 0
              ? selectedDrawnIdsRef.current[0]
              : null;
          const targetDrawnId = pickedDrawn ?? fallbackSelectedId;
          if (targetDrawnId) {
            singleHandDraggedDrawnIdRef.current = targetDrawnId;
            if (!selectedDrawnIdsRef.current.includes(targetDrawnId)) {
              setSelectedDrawnIds([targetDrawnId]);
            }
            if (activeMode === 'crop' || (pickedDrawn && isNearObjectEdge())) {
              handEdgeGrabModeRef.current = true;
              speakGestureFeedback('object_scaled');
            } else {
              speakGestureFeedback('object_moved');
            }
            return;
          }

          // 3. Otherwise pick the exact model part under hand
          const pickedId = engineRef.current?.pickPartAtNormalizedCoords(nx, ny);
          if (pickedId) {
            grabbedPartIdRef.current = pickedId;
            setSelectedPartId(pickedId);
            if (activeMode === 'crop' || isNearObjectEdge()) {
              handEdgeGrabModeRef.current = true;
              speakGestureFeedback('object_scaled');
              return;
            }
            ambienceRef.current?.playPartDetach(
              true,
              getPartIndex(pickedId),
              activeModelRef.current.parts.length
            );
            setPartOverrides((prev) => ({
              ...prev,
              [pickedId]: {
                ...prev[pickedId],
                removed: true,
              },
            }));
            speakGestureFeedback('part_detached');
          }
        },
        onHandPinchDrag: (dx, dy, dz = 0, nx, ny) => {
          if (!handToolActiveRef.current) return;
          const activeMode = handToolModeRef.current;

          if (activeMode === 'explode') {
            handleExplodeChange(
              Math.max(0, Math.min(1, explodeLevelRef.current + (dx + dy) * 0.6))
            );
            return;
          }

          const drawnDraggedId = singleHandDraggedDrawnIdRef.current;
          if (drawnDraggedId) {
            if (handEdgeGrabModeRef.current || activeMode === 'crop') {
              // Edge-grab or Crop mode smoothly crops/resizes along pulled axes
              setDrawnObjects((prev) => {
                const target = prev.find((o) => o.id === drawnDraggedId);
                if (!target) return prev;
                const sx = Math.max(0.25, Math.min(3.5, target.scale[0] + dx * 2.8));
                const sy = Math.max(0.25, Math.min(3.5, target.scale[1] + dy * 2.8));
                const sz = Math.max(0.25, Math.min(3.5, target.scale[2] + dz * 0.4));
                return updateDrawnObjectById(prev, drawnDraggedId, {
                  scale: [sx, sy, sz],
                });
              });
              return;
            }

            if (activeMode === 'layer') {
              // Layer Z mode moves object Forward (+Z) / Backward (-Z)
              setDrawnObjects((prev) => {
                const target = prev.find((o) => o.id === drawnDraggedId);
                if (!target) return prev;
                const nextZ = Math.max(
                  -3.5,
                  Math.min(3.5, target.position[2] + dy * 2.2 + dz * 0.85)
                );
                return updateDrawnObjectById(prev, drawnDraggedId, {
                  position: [target.position[0], target.position[1], nextZ],
                });
              });
              return;
            }

            // Move mode: 1:1 tracking right under the pinching hand with push/pull Z-depth
            const worldPt =
              nx !== undefined && ny !== undefined
                ? engineRef.current?.projectNormalizedToDrawPlane(nx, ny)
                : null;
            setDrawnObjects((prev) => {
              const target = prev.find((o) => o.id === drawnDraggedId);
              if (!target) return prev;
              const nextZ = Math.max(
                -3.5,
                Math.min(3.5, target.position[2] + dz * 0.35)
              );
              if (worldPt) {
                return updateDrawnObjectById(prev, drawnDraggedId, {
                  position: [worldPt[0], worldPt[1], nextZ],
                });
              }
              return updateDrawnObjectById(prev, drawnDraggedId, {
                position: [
                  target.position[0] + dx * 2.2,
                  target.position[1] + dy * 2.2,
                  nextZ,
                ],
              });
            });
            return;
          }

          const grabbedId = grabbedPartIdRef.current;
          if (!grabbedId) return;
          if (Math.hypot(dx, dy) > 0.015) {
            ambienceRef.current?.playPartMoveClick(
              getPartIndex(grabbedId),
              activeModelRef.current.parts.length
            );
          }
          setPartOverrides((prev) => {
            const existing = prev[grabbedId];
            if (handEdgeGrabModeRef.current || activeMode === 'crop') {
              const curScale = existing?.scaleMultiplier ?? [1, 1, 1];
              return {
                ...prev,
                [grabbedId]: {
                  ...existing,
                  scaleMultiplier: [
                    Math.max(0.25, Math.min(3.5, curScale[0] + dx * 1.4)),
                    Math.max(0.25, Math.min(3.5, curScale[1] + dy * 1.4)),
                    Math.max(0.25, Math.min(3.5, curScale[2] + dz * 0.3)),
                  ],
                },
              };
            }
            const cur = existing?.customOffset ?? [0, 0, 0];
            if (activeMode === 'layer') {
              return {
                ...prev,
                [grabbedId]: {
                  ...existing,
                  removed: true,
                  customOffset: [
                    cur[0],
                    cur[1],
                    Math.max(-3.5, Math.min(3.5, cur[2] + dy * 1.8 + dz * 0.7)),
                  ],
                },
              };
            }
            return {
              ...prev,
              [grabbedId]: {
                ...existing,
                removed: true,
                customOffset: [cur[0] + dx, cur[1] + dy, cur[2] + dz * 0.3],
              },
            };
          });
        },
        onHandPinchEnd: () => {
          const draggedDrawnId = singleHandDraggedDrawnIdRef.current;
          const grabbedPart = grabbedPartIdRef.current;
          if (dustbinHotRef.current) {
            if (draggedDrawnId) {
              handleDeleteDrawnIdsRef.current([draggedDrawnId]);
              speakGestureFeedback('part_detached');
            } else if (grabbedPart) {
              setPartOverrides((prev) => ({
                ...prev,
                [grabbedPart]: { ...prev[grabbedPart], removed: true },
              }));
              speakGestureFeedback('part_detached');
            }
          }
          setDustbinHot(false);
          handEdgeGrabModeRef.current = false;
          grabbedPartIdRef.current = null;
          singleHandDraggedDrawnIdRef.current = null;
        },
        onHandSignRemovePart: () => {
          const targetPartId = selectedPartIdRef.current;
          if (targetPartId) {
            const curRemoved = Boolean(partOverridesRef.current[targetPartId]?.removed);
            setPartOverrides((prev) => ({
              ...prev,
              [targetPartId]: {
                ...prev[targetPartId],
                removed: !curRemoved,
              },
            }));
            speakGestureFeedback(curRemoved ? 'part_attached' : 'part_detached');
            showNotice(
              'info',
              curRemoved ? 'Peace sign re-attached part.' : 'Peace sign detached part.'
            );
          } else if (selectedDrawnIdsRef.current.length > 0) {
            const ids = selectedDrawnIdsRef.current;
            const prevList = drawnObjectsRef.current;
            pushDrawnUndoSnapshot(prevList);
            setDrawnObjects(deleteDrawnObjectsByIds(prevList, ids));
            setSelectedDrawnIds([]);
            speakGestureFeedback('object_deleted');
            showNotice('info', 'Peace sign removed selected drawn 3D object.');
          }
        },
        onHandSignDeleteSelected: () => {
          const drawnSel = selectedDrawnIdsRef.current;
          if (drawnSel.length > 0) {
            const prevList = drawnObjectsRef.current;
            pushDrawnUndoSnapshot(prevList);
            setDrawnObjects(deleteDrawnObjectsByIds(prevList, drawnSel));
            setSelectedDrawnIds([]);
            speakGestureFeedback('object_deleted');
            showNotice('info', 'Hand gesture deleted selected 3D drawn object.');
            return;
          }
          const partId = selectedPartIdRef.current;
          if (partId && activeModelRef.current.parts.length > 1) {
            handleDeletePart(partId);
            speakGestureFeedback('object_deleted');
          }
        },
        onHandDrawCursor: (nx, ny, isDrawing) => {
          engineRef.current?.handleHandDrawCursor(nx, ny, isDrawing);
        },
        onHandDrawStart: (nx, ny) => {
          engineRef.current?.handleHandDrawStart(nx, ny);
        },
        onHandDrawMove: (nx, ny) => {
          engineRef.current?.handleHandDrawMove(nx, ny);
        },
        onHandDrawEnd: () => {
          engineRef.current?.handleHandDrawEnd();
          speakGestureFeedback('shape_drawn');
        },
        onHandDragDrawnStart: (nx, ny) => {
          // Move ONLY the specific object the user's hand touches!
          const picked = engineRef.current?.pickDrawnObjectAtNormalized(nx, ny);
          singleHandDraggedDrawnIdRef.current = picked ?? null;
          if (picked) {
            setSelectedDrawnIds([picked]);
            speakGestureFeedback('object_moved');
          }
        },
        onHandDragDrawnMove: (nx, ny) => {
          const id = singleHandDraggedDrawnIdRef.current;
          if (!id) return;
          const worldPt = engineRef.current?.projectNormalizedToDrawPlane(nx, ny);
          if (!worldPt) return;
          setDrawnObjects((prev) => updateDrawnObjectById(prev, id, { position: worldPt }));
        },
        onHandDragDrawnEnd: () => {
          singleHandDraggedDrawnIdRef.current = null;
        },
        onDualHandDrawStart: (nx1, ny1, nx2, ny2) => {
          engineRef.current?.handleDualHandDrawStart(nx1, ny1, nx2, ny2);
        },
        onDualHandDrawMove: (nx1, ny1, nx2, ny2) => {
          engineRef.current?.handleDualHandDrawMove(nx1, ny1, nx2, ny2);
        },
        onDualHandDrawEnd: () => {
          engineRef.current?.handleDualHandDrawEnd();
        },
        onTwoHandDrawUpdate: (hands) => {
          if (!handToolActiveRef.current) return;
          const ev = evaluateTwoHandJoinGesture(hands);
          setTwoHandJoinProgress(ev.joinProgress);

          if (!ev.bothPinching || hands.length < 2) {
            twoHandHeldIdsRef.current = [null, null];
            lastTwoHandSpanRef.current = null;
            return;
          }

          const currentList = drawnObjectsRef.current;
          const span = Math.hypot(
            hands[0].indexTip.x - hands[1].indexTip.x,
            hands[0].indexTip.y - hands[1].indexTip.y
          );

          // If only 1 object is selected/present (or both hands zoom-spread), smoothly scale size up/down!
          if (currentList.length === 1 || selectedDrawnIdsRef.current.length === 1) {
            const targetId = selectedDrawnIdsRef.current[0] ?? currentList[0]?.id;
            if (targetId && lastTwoHandSpanRef.current !== null) {
              const deltaSpan = span - lastTwoHandSpanRef.current;
              if (Math.abs(deltaSpan) > 0.008) {
                setDrawnObjects((prev) => {
                  const obj = prev.find((o) => o.id === targetId);
                  if (!obj) return prev;
                  const nextScale = Math.max(
                    0.25,
                    Math.min(3.5, (obj.uniformScale ?? 1) + deltaSpan * 2.4)
                  );
                  return updateDrawnObjectById(prev, targetId, { uniformScale: nextScale });
                });
                speakGestureFeedback('object_scaled');
              }
            }
            lastTwoHandSpanRef.current = span;
            if (currentList.length < 2) return;
          } else if (currentList.length === 0 && lastTwoHandSpanRef.current !== null) {
            const deltaSpan = span - lastTwoHandSpanRef.current;
            if (Math.abs(deltaSpan) > 0.01) {
              engineRef.current?.nudgeActiveModelTransform({
                scaleDelta: deltaSpan * 1.4,
              });
              speakGestureFeedback('camera_zoomed');
            }
            lastTwoHandSpanRef.current = span;
            return;
          }
          lastTwoHandSpanRef.current = span;

          if (currentList.length < 2) return;

          // Resolve one distinct drawn object per pinching hand
          let [idA, idB] = twoHandHeldIdsRef.current;
          const validIds = new Set(currentList.map((o) => o.id));
          if (!idA || !validIds.has(idA)) {
            const pickedA = engineRef.current?.pickDrawnObjectAtNormalized(
              hands[0].indexTip.x,
              hands[0].indexTip.y
            );
            idA =
              pickedA && pickedA !== idB
                ? pickedA
                : selectedDrawnIdsRef.current[0] && selectedDrawnIdsRef.current[0] !== idB
                  ? selectedDrawnIdsRef.current[0]
                  : currentList[currentList.length - 2].id;
          }
          if (!idB || !validIds.has(idB) || idB === idA) {
            const pickedB = engineRef.current?.pickDrawnObjectAtNormalized(
              hands[1].indexTip.x,
              hands[1].indexTip.y
            );
            idB =
              pickedB && pickedB !== idA
                ? pickedB
                : currentList.find((o) => o.id !== idA)?.id ?? null;
          }
          twoHandHeldIdsRef.current = [idA, idB];
          if (!idA || !idB || idA === idB) return;

          const worldA = engineRef.current?.projectNormalizedToDrawPlane(
            hands[0].indexTip.x,
            hands[0].indexTip.y
          );
          const worldB = engineRef.current?.projectNormalizedToDrawPlane(
            hands[1].indexTip.x,
            hands[1].indexTip.y
          );

          // Move both held objects smoothly — holding them close triggers the 3-second merge popup!
          if (worldA || worldB) {
            setDrawnObjects((prev) => {
              let next = prev;
              if (worldA) next = updateDrawnObjectById(next, idA!, { position: worldA });
              if (worldB) next = updateDrawnObjectById(next, idB!, { position: worldB });
              return next;
            });
          }
        },
        onFistActionTrigger: () => {
          setActiveAction((prev) => {
            const next =
              prev === 'idle' ? 'activate' : prev === 'activate' ? 'scan' : 'idle';
            ambienceRef.current?.playActionTransition(next);
            return next;
          });
        },
        onError: (msg) => {
          setHandCameraActive(false);
          handTrackerRef.current = null;
          // Show inline unified banner inside Hand Tool HUD instead of scary red Access Denied toast
          if (!handToolActiveRef.current) {
            showNotice('info', msg);
          }
        },
      }
    );

    tracker.setSensitivity(1.8);
    tracker.setSculptMode(sculptMode);
    tracker.setGravityPhysicsMode(gravityPhysics);
    tracker.setDrawMode(handDrawOpenRef.current && handDrawTrackingActiveRef.current);
    tracker.setActiveHandModeLabel(
      handToolActiveRef.current ? handToolModeRef.current.toUpperCase() : null
    );
    handTrackerRef.current = tracker;
    try {
      const ok = await tracker.start();
      if (ok) {
        setVirtualHandMode(false);
        setHandCameraActive(true);
        const stream = tracker.getStream();
        if (liveCameraBgRef.current && liveBgVideoRef.current && stream) {
          liveBgVideoRef.current.srcObject = stream;
          void liveBgVideoRef.current.play().catch(() => {});
        }
        showNotice('info', 'Hand tracking active in live camera background.');
      } else {
        handTrackerRef.current = null;
        if (handAutoEnabledBgRef.current) {
          handAutoEnabledBgRef.current = false;
          setLiveCameraBg(false);
          liveCameraBgRef.current = false;
          engineRef.current?.setLiveCameraBackground(false);
          if (studioBackgroundRef.current.preset === 'live_camera') {
            setStudioBackground(getStudioBackgroundPreset('stark_lab'));
          }
        }
      }
    } finally {
      handCameraStartingRef.current = false;
    }
  }, [
    handCameraActive,
    sculptMode,
    gravityPhysics,
    handleGenerateObject,
    handleExplodeChange,
    handleDeletePart,
    getPartIndex,
    pushDrawnUndoSnapshot,
    showNotice,
  ]);

  useEffect(() => {
    handTrackerRef.current?.setSculptMode(sculptMode);
  }, [sculptMode]);

  useEffect(() => {
    handTrackerRef.current?.setGravityPhysicsMode(gravityPhysics);
  }, [gravityPhysics]);

  useEffect(() => {
    handTrackerRef.current?.setActiveHandModeLabel(
      handToolActive ? handToolMode.toUpperCase() : null
    );
  }, [handToolActive, handToolMode]);

  const handleHandLayerStep = useCallback(
    (dir: 'forward' | 'backward') => {
      const selDrawnId = selectedDrawnIdsRef.current[0];
      const deltaZ = dir === 'forward' ? 0.35 : -0.35;
      if (selDrawnId) {
        setDrawnObjects((prev) => {
          const idx = prev.findIndex((o) => o.id === selDrawnId);
          if (idx === -1) return prev;
          const target = prev[idx];
          const nextZ = Math.max(-3.5, Math.min(3.5, target.position[2] + deltaZ));
          const updated: DrawnObject3D = {
            ...target,
            position: [target.position[0], target.position[1], nextZ],
          };
          const arr = [...prev];
          arr.splice(idx, 1);
          const nextIdx =
            dir === 'forward'
              ? Math.min(arr.length, idx + 1)
              : Math.max(0, idx - 1);
          arr.splice(nextIdx, 0, updated);
          return arr;
        });
        showNotice(
          'info',
          dir === 'forward' ? 'Moved Forward (+Z layer).' : 'Moved Backward (-Z layer).'
        );
        return;
      }
      const partId = selectedPartIdRef.current;
      if (partId) {
        setPartOverrides((prev) => {
          const cur = prev[partId]?.customOffset ?? [0, 0, 0];
          const nextZ = Math.max(-3.5, Math.min(3.5, cur[2] + deltaZ));
          return {
            ...prev,
            [partId]: {
              ...prev[partId],
              customOffset: [cur[0], cur[1], nextZ],
            },
          };
        });
        showNotice(
          'info',
          dir === 'forward' ? 'Part Moved Forward (+Z).' : 'Part Moved Backward (-Z).'
        );
      } else {
        showNotice('info', 'Select an object first to move its layer Forward or Backward.');
      }
    },
    [showNotice]
  );

  const handleHandScaleStep = useCallback(
    (dir: 'up' | 'down') => {
      const mult = dir === 'up' ? 1.15 : 0.87;
      const selDrawnId = selectedDrawnIdsRef.current[0];
      if (selDrawnId) {
        setDrawnObjects((prev) => {
          const target = prev.find((o) => o.id === selDrawnId);
          if (!target) return prev;
          const nextUniform = Math.max(
            0.25,
            Math.min(4.0, (target.uniformScale ?? 1) * mult)
          );
          return updateDrawnObjectById(prev, selDrawnId, {
            uniformScale: nextUniform,
          });
        });
        showNotice(
          'info',
          dir === 'up' ? 'Increased object size.' : 'Decreased object size.'
        );
        return;
      }
      const partId = selectedPartIdRef.current;
      if (partId) {
        setPartOverrides((prev) => {
          const cur = prev[partId]?.scaleMultiplier ?? [1, 1, 1];
          return {
            ...prev,
            [partId]: {
              ...prev[partId],
              scaleMultiplier: [
                Math.max(0.25, Math.min(4.0, cur[0] * mult)),
                Math.max(0.25, Math.min(4.0, cur[1] * mult)),
                Math.max(0.25, Math.min(4.0, cur[2] * mult)),
              ],
            },
          };
        });
        showNotice(
          'info',
          dir === 'up' ? 'Increased part size.' : 'Decreased part size.'
        );
      } else {
        engineRef.current?.nudgeActiveModelTransform({
          scaleDelta: dir === 'up' ? 0.14 : -0.14,
        });
        showNotice(
          'info',
          dir === 'up' ? 'Increased model size.' : 'Decreased model size.'
        );
      }
    },
    [showNotice]
  );

  useEffect(() => {
    handTrackerRef.current?.setDrawMode(handDrawOpen && handDrawTrackingActive);
  }, [handDrawOpen, handDrawTrackingActive]);

  useEffect(() => {
    const unsub = subscribeCameraHub((snap) => setCameraHubSnapshot(snap));
    void probeCameraPermission();
    return unsub;
  }, []);

  // Optional Virtual Mouse Hand Skeleton renderer so Hand Tool works even when camera permission is blocked
  useEffect(() => {
    if (!handToolActive || !virtualHandMode) return;
    const canvas = handOverlayCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawVirtualHand = (cx: number, cy: number, pinching: boolean) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const palmX = cx * w;
      const palmY = cy * h + 46;
      const s = 1;
      const pts: Array<[number, number]> = [
        [palmX, palmY + 26 * s], // 0 wrist
        [palmX - 24 * s, palmY + 12 * s], [palmX - 38 * s, palmY - 8 * s], [palmX - 42 * s, palmY - 26 * s], [pinching ? cx * w - 4 : palmX - 30 * s, pinching ? cy * h + 4 : palmY - 40 * s], // thumb 1..4
        [palmX - 20 * s, palmY - 12 * s], [palmX - 18 * s, palmY - 34 * s], [palmX - 12 * s, palmY - 48 * s], [cx * w, cy * h], // index 5..8
        [palmX - 2 * s, palmY - 16 * s], [palmX - 2 * s, palmY - 42 * s], [palmX - 2 * s, palmY - 62 * s], [palmX - 2 * s, palmY - 78 * s], // middle 9..12
        [palmX + 16 * s, palmY - 12 * s], [palmX + 18 * s, palmY - 38 * s], [palmX + 20 * s, palmY - 56 * s], [palmX + 22 * s, palmY - 70 * s], // ring 13..16
        [palmX + 30 * s, palmY - 4 * s], [palmX + 36 * s, palmY - 24 * s], [palmX + 40 * s, palmY - 40 * s], [palmX + 44 * s, palmY - 52 * s], // pinky 17..20
      ];
      const bones: Array<[number, number]> = [
        [0, 1], [1, 2], [2, 3], [3, 4],
        [0, 5], [5, 6], [6, 7], [7, 8],
        [5, 9], [9, 10], [10, 11], [11, 12],
        [9, 13], [13, 14], [14, 15], [15, 16],
        [13, 17], [17, 18], [18, 19], [19, 20],
        [0, 17],
      ];
      ctx.save();
      ctx.fillStyle = pinching ? 'rgba(16, 185, 129, 0.22)' : 'rgba(56, 189, 248, 0.16)';
      ctx.beginPath();
      [0, 1, 5, 9, 13, 17].forEach((idx, i) => {
        if (i === 0) ctx.moveTo(pts[idx][0], pts[idx][1]);
        else ctx.lineTo(pts[idx][0], pts[idx][1]);
      });
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = pinching ? 'rgba(52, 211, 153, 0.45)' : 'rgba(34, 211, 238, 0.4)';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      for (const [a, b] of bones) {
        ctx.beginPath();
        ctx.moveTo(pts[a][0], pts[a][1]);
        ctx.lineTo(pts[b][0], pts[b][1]);
        ctx.stroke();
      }
      ctx.strokeStyle = pinching ? '#6ee7b7' : '#38bdf8';
      ctx.lineWidth = 2.2;
      for (const [a, b] of bones) {
        ctx.beginPath();
        ctx.moveTo(pts[a][0], pts[a][1]);
        ctx.lineTo(pts[b][0], pts[b][1]);
        ctx.stroke();
      }
      pts.forEach(([x, y], i) => {
        ctx.beginPath();
        ctx.arc(x, y, i === 0 ? 6 : i % 4 === 0 ? 5 : 3.5, 0, Math.PI * 2);
        ctx.fillStyle = i === 0 ? '#3b82f6' : i % 4 === 0 ? (pinching ? '#34d399' : '#fbbf24') : '#e0f2fe';
        ctx.fill();
      });
      ctx.strokeStyle = pinching ? '#34d399' : '#22d3ee';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx * w, cy * h, pinching ? 13 : 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(10, 16, 28, 0.85)';
      ctx.fillRect(palmX - 52, palmY - 104, 104, 20);
      ctx.fillStyle = pinching ? '#6ee7b7' : '#7dd3fc';
      ctx.font = 'bold 10px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`MOUSE · ${handToolModeRef.current.toUpperCase()}`, palmX, palmY - 90);
      ctx.restore();
    };

    const onMove = (e: PointerEvent) => {
      const nx = e.clientX / Math.max(1, window.innerWidth);
      const ny = e.clientY / Math.max(1, window.innerHeight);
      const prev = virtualHandPosRef.current;
      const dx = (nx - prev.x) * 4.5;
      const dy = (prev.y - ny) * 3.5;
      virtualHandPosRef.current = { ...prev, x: nx, y: ny };
      drawVirtualHand(nx, ny, prev.down);

      if (prev.down && selectedDrawnIdsRef.current[0]) {
        const targetId = selectedDrawnIdsRef.current[0];
        const activeMode = handToolModeRef.current;
        if (activeMode === 'crop') {
          setDrawnObjects((list) => {
            const obj = list.find((o) => o.id === targetId);
            if (!obj) return list;
            return updateDrawnObjectById(list, targetId, {
              scale: [
                Math.max(0.25, Math.min(3.5, obj.scale[0] + dx * 0.65)),
                Math.max(0.25, Math.min(3.5, obj.scale[1] + dy * 0.65)),
                obj.scale[2],
              ],
            });
          });
        } else if (activeMode === 'layer') {
          setDrawnObjects((list) => {
            const obj = list.find((o) => o.id === targetId);
            if (!obj) return list;
            return updateDrawnObjectById(list, targetId, {
              position: [
                obj.position[0],
                obj.position[1],
                Math.max(-3.5, Math.min(3.5, obj.position[2] + dy * 0.6)),
              ],
            });
          });
        } else if (activeMode === 'explode') {
          handleExplodeChange(Math.max(0, Math.min(1, explodeLevelRef.current + (dx + dy) * 0.12)));
        } else {
          const wp = engineRef.current?.projectNormalizedToDrawPlane(1 - nx, ny);
          if (wp) {
            setDrawnObjects((list) => {
              const obj = list.find((o) => o.id === targetId);
              if (!obj) return list;
              return updateDrawnObjectById(list, targetId, {
                position: [wp[0], wp[1], obj.position[2]],
              });
            });
          }
        }
      }
    };
    const onDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement | null)?.closest('button, [role="dialog"], input, select')) return;
      const nx = e.clientX / Math.max(1, window.innerWidth);
      const ny = e.clientY / Math.max(1, window.innerHeight);
      virtualHandPosRef.current = { x: nx, y: ny, down: true };
      const picked = engineRef.current?.pickDrawnObjectAtNormalized(1 - nx, ny);
      if (picked && !selectedDrawnIdsRef.current.includes(picked)) {
        setSelectedDrawnIds([picked]);
      }
      drawVirtualHand(nx, ny, true);
    };
    const onUp = () => {
      virtualHandPosRef.current.down = false;
      drawVirtualHand(virtualHandPosRef.current.x, virtualHandPosRef.current.y, false);
    };

    drawVirtualHand(virtualHandPosRef.current.x, virtualHandPosRef.current.y, false);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    };
  }, [handToolActive, virtualHandMode, handleExplodeChange]);

  // Live Background Camera AR Mode routed through the unified Camera Access Hub
  const stopLiveBgOwnStream = useCallback(() => {
    liveBgStreamRef.current = null;
    if (liveBgVideoRef.current) {
      liveBgVideoRef.current.srcObject = null;
    }
    releaseCameraStream('live_bg');
  }, []);

  const handleToggleLiveCameraBg = useCallback(
    async (forceState?: boolean, options?: { keepHandTool?: boolean }) => {
      const next = forceState !== undefined ? forceState : !liveCameraBgRef.current;
      const keepHandTool = Boolean(options?.keepHandTool);
      setLiveCameraBg(next);
      liveCameraBgRef.current = next;
      engineRef.current?.setLiveCameraBackground(next);

      if (!next) {
        stopLiveBgOwnStream();
        if (!keepHandTool) {
          setHandToolActive(false);
          handToolActiveRef.current = false;
          setVirtualHandMode(false);
          handAutoEnabledBgRef.current = false;
          if (handTrackerRef.current) {
            handTrackerRef.current.stop();
            handTrackerRef.current = null;
            grabbedPartIdRef.current = null;
            engineRef.current?.updateHandGestures(null);
            setGestureSnapshot(null);
            setHandCameraActive(false);
          }
          forceStopAllCameras();
          if (studioBackgroundRef.current.preset === 'live_camera') {
            setStudioBackground(getStudioBackgroundPreset('stark_lab'));
          }
          showNotice('info', 'Live Camera & Hand Tracking off — Lab Workbench restored.');
        } else {
          if (studioBackgroundRef.current.preset === 'live_camera') {
            setStudioBackground(getStudioBackgroundPreset('stark_lab'));
          }
          showNotice('info', 'Background camera hidden — Hand Tracking stays active.');
        }
        return;
      }

      // Close any other background camera tools/modals so ONLY Live Camera + Hand Tracking runs
      setCameraScannerOpen(false);
      setLive3DCreatorOpen(false);
      releaseOtherCameraOwners(['hand_tracker', 'live_bg']);

      // Automatically activate Hand Tracking Tool whenever Live Camera background is enabled
      setHandToolActive(true);
      handToolActiveRef.current = true;
      handAutoEnabledBgRef.current = true;

      const existingStream = getSharedCameraStream() ?? handTrackerRef.current?.getStream();
      if (existingStream && liveBgVideoRef.current) {
        liveBgVideoRef.current.srcObject = existingStream;
        void liveBgVideoRef.current.play().catch(() => {});
      }

      // Start the unified Hand Tracker (which acquires ONE shared webcam stream for BOTH background & hand tracking)
      if (!handTrackerRef.current && !handCameraStartingRef.current) {
        await handleToggleHandCamera();
        if (handTrackerRef.current) {
          showNotice(
            'info',
            'Live Camera + Hand Tracking active — pinch to move, crop edges, or layer Forward/Backward.'
          );
        }
        return;
      }

      if (existingStream) {
        try {
          await acquireCameraStream('live_bg', { facingMode: 'user' });
        } catch {
          // reuse already-live handle
        }
        if (liveBgVideoRef.current) {
          liveBgVideoRef.current.srcObject = existingStream;
          void liveBgVideoRef.current.play().catch(() => {});
        }
        showNotice('info', 'Live Camera + Hand Tracking active.');
        return;
      }

      try {
        const stream = await acquireCameraStream('live_bg', {
          facingMode: 'user',
          width: 1280,
          height: 720,
        });
        if (!liveCameraBgRef.current) {
          releaseCameraStream('live_bg');
          return;
        }
        liveBgStreamRef.current = stream;
        if (liveBgVideoRef.current) {
          liveBgVideoRef.current.srcObject = stream;
          await liveBgVideoRef.current.play().catch(() => {});
        }
        showNotice('info', 'Live Camera + Hand Tracking active.');
      } catch (err) {
        const msg =
          err && typeof err === 'object' && 'message' in err
            ? String((err as { message: string }).message)
            : 'Live AR passthrough active — allow camera access to display live video.';
        showNotice('info', msg);
      }
    },
    [stopLiveBgOwnStream, handleToggleHandCamera, showNotice]
  );

  // Hand Draw 3D Studio Handlers
  const handleToggleHandDrawTracking = useCallback(() => {
    if (handDrawTrackingActive && handCameraActive) {
      setHandDrawTrackingActive(false);
      setTwoHandJoinProgress(0);
      twoHandHeldIdsRef.current = [null, null];
      showNotice('info', 'Hand Draw camera tracking paused.');
      return;
    }
    setHandDrawOpen(true);
    setHandDrawTrackingActive(true);
    if (!handCameraActive) {
      void handleToggleHandCamera();
    } else {
      showNotice(
        'info',
        'Hand Draw tracking active — pinch 1 hand to draw, or pinch BOTH hands on 2 parts & bring together to merge.'
      );
    }
  }, [handDrawTrackingActive, handCameraActive, handleToggleHandCamera, showNotice]);

  const handleSelectDrawTool = useCallback(
    (tool: HandDrawPrimitiveType, spawnImmediate = false, overrideColor?: string) => {
      setHandDrawOpen(true);
      setActiveDrawTool(tool);
      if (overrideColor) setDrawColor(overrideColor);

      if (spawnImmediate) {
        const prevList = drawnObjectsRef.current;
        const created = createDrawnShapeObject({
          shape: tool,
          existing: prevList,
          color: overrideColor ?? drawColorRef.current,
          finish: drawFinishRef.current,
          materialPreset: overrideColor ? 'none' : drawMaterialPresetRef.current,
          holoShader: overrideColor ? 'none' : drawHoloShaderRef.current,
          emissiveIntensity: drawEmissiveIntensityRef.current,
          wireframe: drawWireframeRef.current,
          lineRadius: lineRadiusRef.current,
        });
        pushDrawnUndoSnapshot(prevList);
        setDrawnObjects([...prevList, created]);
        setSelectedDrawnIds([created.id]);
        setPointerDrawArmed(false);
        ambienceRef.current?.playMaterialEdit(prevList.length, prevList.length + 1);
        showNotice('info', `Created 3D ${created.name} on the 3D axes.`);
      } else {
        setPointerDrawArmed(true);
        showNotice(
          'info',
          tool === 'line3d'
            ? '3D Line tool armed — drag on canvas or pinch with hand camera to draw in 3D.'
            : `Drag on canvas or pinch with hand camera to draw ${tool}.`
        );
      }
    },
    [pushDrawnUndoSnapshot, showNotice]
  );

  const handleSelectDrawnObject = useCallback((id: string, additive = false) => {
    setSelectedDrawnIds((prev) => {
      if (additive) {
        return prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      }
      return [id];
    });
  }, []);

  const handleUpdateDrawnObject = useCallback(
    (
      id: string,
      patch: Partial<
        Pick<
          DrawnObject3D,
          | 'name'
          | 'position'
          | 'rotation'
          | 'scale'
          | 'uniformScale'
          | 'color'
          | 'finish'
          | 'materialPreset'
          | 'holoShader'
          | 'emissiveIntensity'
          | 'wireframe'
          | 'lineRadius'
          | 'bendAngleDeg'
          | 'bendAxis'
          | 'cornerDeforms'
          | 'surfaceText'
          | 'surfaceTextColor'
          | 'surfaceTextScale'
          | 'showProGrid'
          | 'pcbVariant'
          | 'image3d'
        >
      >
    ) => {
      setDrawnObjects((prev) => updateDrawnObjectById(prev, id, patch));
    },
    []
  );

  const handleRenameDrawnObject = useCallback(
    (id: string, rawName: string) => {
      const prevList = drawnObjectsRef.current;
      const existing = prevList.find((o) => o.id === id);
      if (!existing) return;
      const nextList = renameDrawnObjectById(prevList, id, rawName);
      const renamed = nextList.find((o) => o.id === id);
      if (!renamed || renamed.name === existing.name) return;
      pushDrawnUndoSnapshot(prevList);
      setDrawnObjects(nextList);
      showNotice('info', `Renamed "${existing.name}" to "${renamed.name}".`);
    },
    [pushDrawnUndoSnapshot, showNotice]
  );

  const handleCenterDrawnObject = useCallback(
    (id: string) => {
      const prevList = drawnObjectsRef.current;
      const result = centerDrawnObjectOnPlane(
        prevList,
        id,
        planeAxisRef.current,
        planeDepthRef.current
      );
      if (!result) return;
      pushDrawnUndoSnapshot(prevList);
      setDrawnObjects(result.nextObjects);
      setSelectedDrawnIds([id]);
      ambienceRef.current?.playActionTransition('assembly');
      const [cx, cy, cz] = result.center;
      showNotice(
        'info',
        `Centered "${result.centeredObject.name}" on ${planeAxisRef.current.toUpperCase()} plane (${cx.toFixed(1)}, ${cy.toFixed(1)}, ${cz.toFixed(1)}).`
      );
    },
    [pushDrawnUndoSnapshot, showNotice]
  );
  handleCenterDrawnObjectRef.current = handleCenterDrawnObject;
  handleDragMoveDrawnObjectRef.current = (drawnId, position, isFinal) => {
    if (isFinal) {
      pushDrawnUndoSnapshot(drawnObjectsRef.current);
    }
    handleUpdateDrawnObject(drawnId, { position });
  };
  handleRotateDrawnObjectRef.current = (drawnId, rotation, isFinal) => {
    if (isFinal) {
      pushDrawnUndoSnapshot(drawnObjectsRef.current);
    }
    handleUpdateDrawnObject(drawnId, { rotation });
  };
  handleScaleDrawnObjectRef.current = (drawnId, uniformScale, isFinal) => {
    if (isFinal) {
      pushDrawnUndoSnapshot(drawnObjectsRef.current);
    }
    handleUpdateDrawnObject(drawnId, { uniformScale });
  };

  const handleDrawEmissiveIntensityChange = useCallback((intensity: number) => {
    const clamped = clampEmissiveIntensity(intensity, 0.45);
    setDrawEmissiveIntensity(clamped);
    const prevList = drawnObjectsRef.current;
    const targetIds =
      selectedDrawnIdsRef.current.length > 0
        ? selectedDrawnIdsRef.current
        : prevList.length > 0
          ? [prevList[prevList.length - 1].id]
          : [];
    if (targetIds.length > 0) {
      setDrawnObjects((prev) => {
        let next = prev;
        for (const id of targetIds) {
          next = updateDrawnObjectById(next, id, { emissiveIntensity: clamped });
        }
        return next;
      });
    }
  }, []);

  const handleToggleRenderWireframe = useCallback(
    (wireframe: boolean) => {
      setDrawWireframe(wireframe);
      const prevList = drawnObjectsRef.current;
      const targetIds =
        selectedDrawnIdsRef.current.length > 0
          ? selectedDrawnIdsRef.current
          : prevList.length > 0
            ? [prevList[prevList.length - 1].id]
            : [];
      if (targetIds.length > 0) {
        pushDrawnUndoSnapshot(prevList);
        let next = prevList;
        for (const id of targetIds) {
          next = updateDrawnObjectById(next, id, { wireframe });
        }
        setDrawnObjects(next);
        if (selectedDrawnIdsRef.current.length === 0) {
          setSelectedDrawnIds(targetIds);
        }
        ambienceRef.current?.playPartMoveClick(wireframe ? 6 : 2, 8);
        showNotice(
          'info',
          wireframe
            ? 'Switched selected 3D shape to Wireframe rendering mode.'
            : 'Switched selected 3D shape to Solid rendering mode.'
        );
      }
    },
    [pushDrawnUndoSnapshot, showNotice]
  );

  const handleApplyMaterialPreset = useCallback(
    (presetId: HandDrawMaterialPresetId) => {
      setDrawMaterialPreset(presetId);
      if (presetId !== 'none') {
        setDrawHoloShader('none');
      }
      const spec = getHandDrawMaterialPreset(presetId);
      if (spec) {
        setDrawColor(spec.color);
        setDrawFinish(spec.finish);
        setDrawEmissiveIntensity(spec.defaultEmissiveIntensity);
      }

      const patch = buildMaterialPresetPatch(presetId);
      const prevList = drawnObjectsRef.current;
      const targetIds =
        selectedDrawnIdsRef.current.length > 0
          ? selectedDrawnIdsRef.current
          : prevList.length > 0
            ? [prevList[prevList.length - 1].id]
            : [];

      if (targetIds.length > 0) {
        pushDrawnUndoSnapshot(prevList);
        let nextList = prevList;
        for (const id of targetIds) {
          nextList = updateDrawnObjectById(nextList, id, patch);
        }
        setDrawnObjects(nextList);
        if (selectedDrawnIdsRef.current.length === 0) {
          setSelectedDrawnIds(targetIds);
        }
        ambienceRef.current?.playMaterialEdit(0, Math.max(1, nextList.length));
        showNotice(
          'info',
          spec
            ? `Applied ${spec.label} holographic texture to ${targetIds.length} shape${targetIds.length === 1 ? '' : 's'}.`
            : 'Cleared holographic material preset.'
        );
      } else {
        showNotice(
          'info',
          spec
            ? `Material preset set to ${spec.label} for upcoming 3D shapes.`
            : 'Material preset reset to plain color.'
        );
      }
    },
    [pushDrawnUndoSnapshot, showNotice]
  );

  const handleApplyHoloShader = useCallback(
    (shaderId: HandDrawHoloShaderId, explicitTargetId?: string) => {
      setDrawHoloShader(shaderId);
      if (shaderId !== 'none') {
        setDrawMaterialPreset('none');
      }
      const spec = getHandDrawHoloShader(shaderId);
      if (spec) {
        setDrawColor(spec.defaultColor);
        setDrawEmissiveIntensity(spec.defaultEmissiveIntensity);
      }

      const patch = buildHoloShaderPatch(shaderId);
      const prevList = drawnObjectsRef.current;
      const targetIds = explicitTargetId
        ? [explicitTargetId]
        : selectedDrawnIdsRef.current.length > 0
          ? selectedDrawnIdsRef.current
          : prevList.length > 0
            ? [prevList[prevList.length - 1].id]
            : [];

      if (targetIds.length > 0) {
        pushDrawnUndoSnapshot(prevList);
        let nextList = prevList;
        for (const id of targetIds) {
          nextList = updateDrawnObjectById(nextList, id, patch);
        }
        setDrawnObjects(nextList);
        if (explicitTargetId || selectedDrawnIdsRef.current.length === 0) {
          setSelectedDrawnIds(targetIds);
        }
        ambienceRef.current?.playMaterialEdit(0, Math.max(1, nextList.length));
        const targetName =
          targetIds.length === 1
            ? nextList.find((o) => o.id === targetIds[0])?.name ?? 'shape'
            : `${targetIds.length} shapes`;
        showNotice(
          'info',
          spec
            ? `Applied ${spec.label} holographic shader to ${targetName}.`
            : `Cleared holographic shader on ${targetName}.`
        );
      } else {
        showNotice(
          'info',
          spec
            ? `${spec.label} shader armed for upcoming 3D shapes.`
            : 'Holographic shader cleared.'
        );
      }
    },
    [pushDrawnUndoSnapshot, showNotice]
  );

  const handleApplyPbrSurfaceTexture = useCallback(
    (
      textureId: string,
      explicitTarget?: { kind: 'part' | 'drawn'; id: string }
    ) => {
      const spec = getPbrSurfaceTextureById(textureId);
      if (!spec) return;
      setActivePbrTextureId(spec.id);
      setDrawColor(spec.color);
      setDrawMaterialPreset('none');
      setDrawHoloShader('none');

      // 1. Explicit Drawn 3D Object target
      if (explicitTarget?.kind === 'drawn') {
        const prevList = drawnObjectsRef.current;
        const patch = buildDrawnObjectPatchFromPbrTexture(spec);
        pushDrawnUndoSnapshot(prevList);
        const nextList = updateDrawnObjectById(prevList, explicitTarget.id, patch);
        setDrawnObjects(nextList);
        setSelectedDrawnIds([explicitTarget.id]);
        ambienceRef.current?.playMaterialEdit(0, Math.max(1, nextList.length));
        const objName =
          nextList.find((o) => o.id === explicitTarget.id)?.name ?? '3D Object';
        const msg = `Applied "${spec.name}" PBR surface texture to ${objName}.`;
        setLastVoiceReplyText(msg);
        showNotice('info', msg);
        return;
      }

      // 2. Explicit 3D Model Part target
      if (explicitTarget?.kind === 'part') {
        const overridePatch = buildPartOverrideFromPbrTexture(spec);
        handleUpdatePartOverride(explicitTarget.id, overridePatch);
        setSelectedPartId(explicitTarget.id);
        const partName =
          activeModelRef.current.parts.find((p) => p.id === explicitTarget.id)?.name ??
          explicitTarget.id;
        const msg = `Applied "${spec.name}" PBR surface texture to ${partName} (Metalness ${Math.round(spec.metalness * 100)}%, Roughness ${Math.round(spec.roughness * 100)}%).`;
        setLastVoiceReplyText(msg);
        showNotice('info', msg);
        return;
      }

      // 3. No explicit target: apply to selected drawn objects first, or selected/first 3D model part
      const prevDrawn = drawnObjectsRef.current;
      if (selectedDrawnIdsRef.current.length > 0) {
        const patch = buildDrawnObjectPatchFromPbrTexture(spec);
        pushDrawnUndoSnapshot(prevDrawn);
        let nextList = prevDrawn;
        for (const id of selectedDrawnIdsRef.current) {
          nextList = updateDrawnObjectById(nextList, id, patch);
        }
        setDrawnObjects(nextList);
        ambienceRef.current?.playMaterialEdit(0, Math.max(1, nextList.length));
        const msg = `Applied "${spec.name}" PBR texture to ${selectedDrawnIdsRef.current.length} selected drawn object${selectedDrawnIdsRef.current.length === 1 ? '' : 's'}.`;
        setLastVoiceReplyText(msg);
        showNotice('info', msg);
        return;
      }

      const modelParts = activeModelRef.current.parts;
      const targetPartId =
        selectedPartIdRef.current ?? (modelParts.length > 0 ? modelParts[0].id : null);
      if (targetPartId) {
        const overridePatch = buildPartOverrideFromPbrTexture(spec);
        handleUpdatePartOverride(targetPartId, overridePatch);
        setSelectedPartId(targetPartId);
        const partName =
          modelParts.find((p) => p.id === targetPartId)?.name ?? targetPartId;
        const msg = `Applied "${spec.name}" PBR surface texture to ${partName}.`;
        setLastVoiceReplyText(msg);
        showNotice('info', msg);
        return;
      }

      if (prevDrawn.length > 0) {
        const lastDrawn = prevDrawn[prevDrawn.length - 1];
        const patch = buildDrawnObjectPatchFromPbrTexture(spec);
        pushDrawnUndoSnapshot(prevDrawn);
        const nextList = updateDrawnObjectById(prevDrawn, lastDrawn.id, patch);
        setDrawnObjects(nextList);
        setSelectedDrawnIds([lastDrawn.id]);
        const msg = `Applied "${spec.name}" PBR surface texture to ${lastDrawn.name}.`;
        setLastVoiceReplyText(msg);
        showNotice('info', msg);
        return;
      }

      showNotice('info', `Selected "${spec.name}" PBR surface texture.`);
    },
    [handleUpdatePartOverride, pushDrawnUndoSnapshot, setSelectedPartId, showNotice]
  );

  const handleResetAxisOrigin = useCallback(() => {
    const centeredTarget =
      engineRef.current?.resetCoordinateAxisOrigin() ?? AXIS_ORIGIN_RESET_POSE.cameraTarget;
    setAxisOriginTarget(centeredTarget);
    setPlaneAxis(AXIS_ORIGIN_RESET_POSE.planeAxis);
    setPlaneDepth(AXIS_ORIGIN_RESET_POSE.planeDepth);
    setCoordGridVisible(true);
    ambienceRef.current?.playPartSelect(0, 4);
    showNotice('info', 'Coordinate grid origin (0, 0, 0) centered in viewport.');
  }, [showNotice]);

  const handleAnalyzeAiShape = useCallback(
    async (prompt: string) => {
      const trimmed = prompt.trim();
      if (!trimmed) return;
      setHandDrawOpen(true);
      setIsAnalyzingAiShape(true);
      showNotice('info', `Searching Google & analyzing 3D geometry for "${trimmed}"...`);
      try {
        const result = await analyzeHandDrawShapeWithSearch(trimmed);
        const prevList = drawnObjectsRef.current;
        const created = buildDrawnObjectFromAiAnalysis({
          name: result.shapeSpec.name || trimmed,
          parts: result.shapeSpec.parts ?? [],
          existing: prevList,
          sources: result.sources,
          defaultMaterialPreset: drawMaterialPresetRef.current,
          defaultEmissiveIntensity: drawEmissiveIntensityRef.current,
        });
        pushDrawnUndoSnapshot(prevList);
        setDrawnObjects([...prevList, created]);
        setSelectedDrawnIds([created.id]);
        ambienceRef.current?.playActionTransition('assembly');
        const srcTag =
          result.sources.length > 0 ? ` · ${result.sources.length} Google sources` : '';
        showNotice(
          'info',
          `Created "${created.name}" (${created.children?.length ?? 1} parts${srcTag}).`
        );
      } catch (err) {
        showNotice(
          'error',
          err instanceof Error ? err.message : 'Google Search 3D shape analysis failed.'
        );
      } finally {
        setIsAnalyzingAiShape(false);
      }
    },
    [pushDrawnUndoSnapshot, showNotice]
  );

  const resolveMatchPairIds = useCallback((): [string, string] | null => {
    const sel = selectedDrawnIdsRef.current;
    const all = drawnObjectsRef.current;
    if (sel.length >= 2) {
      return [sel[sel.length - 2], sel[sel.length - 1]];
    }
    if (all.length >= 2) {
      return [all[all.length - 2].id, all[all.length - 1].id];
    }
    return null;
  }, []);

  const handleSnapMatchDrawn = useCallback(() => {
    const pair = resolveMatchPairIds();
    if (!pair) {
      showNotice('info', 'Create or select at least 2 drawn objects to snap-match.');
      return;
    }
    const prevList = drawnObjectsRef.current;
    const result = snapMatchTwoObjects(prevList, pair[0], pair[1], {
      stackOnTop: true,
      snapAxis: 'nearest',
      matchColor: false,
    });
    if (!result) return;
    pushDrawnUndoSnapshot(prevList);
    setDrawnObjects(result.nextObjects);
    setSelectedDrawnIds(result.matchedIds);
    ambienceRef.current?.playPartDetach(false, 0, result.nextObjects.length);
    speakGestureFeedback('part_attached');
    showNotice('info', 'Matched and contact-snapped the two 3D objects at exact boundary.');
  }, [resolveMatchPairIds, pushDrawnUndoSnapshot, showNotice, speakGestureFeedback]);

  const handleMergeDrawn = useCallback(() => {
    const pair = resolveMatchPairIds();
    if (!pair) {
      showNotice('info', 'Create or select at least 2 drawn objects to match & merge.');
      return;
    }
    const prevList = drawnObjectsRef.current;
    const result = mergeTwoDrawnObjects(prevList, pair[0], pair[1], {
      autoSnapFirst: true,
      snapAxis: 'nearest',
    });
    if (!result) return;
    pushDrawnUndoSnapshot(prevList);
    setDrawnObjects(result.nextObjects);
    setSelectedDrawnIds([result.mergedObject.id]);
    ambienceRef.current?.playActionTransition('assembly');
    speakGestureFeedback('object_merged');
    showNotice('info', `Matched & merged into "${result.mergedObject.name}".`);
  }, [resolveMatchPairIds, pushDrawnUndoSnapshot, showNotice, speakGestureFeedback]);

  const handleSplitMergedObject = useCallback(
    (mergedId: string) => {
      const prevList = drawnObjectsRef.current;
      const result = splitMergedDrawnObject(prevList, mergedId);
      if (!result) {
        showNotice('info', 'This object is not merged — select a merged group to split.');
        return;
      }
      pushDrawnUndoSnapshot(prevList);
      setDrawnObjects(result.nextObjects);
      setSelectedDrawnIds(result.restoredIds);
      ambienceRef.current?.playPartDetach(false, 0, result.nextObjects.length);
      showNotice('info', `Split merged object back into ${result.restoredIds.length} separate parts.`);
    },
    [pushDrawnUndoSnapshot, showNotice]
  );

  const handleResetFrameView = useCallback(() => {
    engineRef.current?.resetCamera();
    showNotice('info', 'Frame reset directly to front center view.');
  }, [showNotice]);

  const handleChangeRigAction = useCallback(
    (id: string, action: HumanoidActionMode) => {
      setDrawnObjects((prev) =>
        prev.map((o) => (o.id === id ? { ...o, rigAction: action } : o))
      );
      showNotice('info', `Skeleton animation set to "${action.toUpperCase()}".`);
    },
    [showNotice]
  );

  const handleToggleShowSkeleton = useCallback((id: string) => {
    setDrawnObjects((prev) =>
      prev.map((o) => (o.id === id ? { ...o, showSkeleton: !o.showSkeleton } : o))
    );
  }, []);

  const clearDefaultSmartphoneIfActive = useCallback(() => {
    if (activeModelRef.current.id === 'smartphone' || activeModelRef.current.id === 'flagship_smartphone') {
      const blank = createEmptyWorkspaceBlueprintModel();
      activeModelRef.current = blank;
      setActiveModel(blank);
      setPartOverrides({});
      setSelectedPartId(null);
    }
  }, [setSelectedPartId]);

  const handleSpawnIronManMarkVI = useCallback(() => {
    clearDefaultSmartphoneIfActive();
    const prevList = drawnObjectsRef.current;
    const im = createIronManMarkVIDrawnObject(computeUniqueSpawnPosition(prevList.length));
    pushDrawnUndoSnapshot(prevList);
    setDrawnObjects([...prevList, im]);
    setSelectedDrawnIds([im.id]);
    engineRef.current?.resetCamera();
    showNotice('info', 'Spawned Iron Man Mark VI with articulated skeletal rig.');
  }, [clearDefaultSmartphoneIfActive, pushDrawnUndoSnapshot, showNotice]);

  const handleSpawnFromYoloTripo = useCallback(
    (analysis: TripoAnalysisResult, enableAutoRig: boolean) => {
      clearDefaultSmartphoneIfActive();
      const prevList = drawnObjectsRef.current;
      const spawnPos: Vec3Tuple =
        analysis.archetype === 'iron_man'
          ? [0, 0.12, 0]
          : computeUniqueSpawnPosition(prevList.length);
      const created = buildTripoMultiPartDrawnObject(analysis, spawnPos, enableAutoRig);
      pushDrawnUndoSnapshot(prevList);
      setDrawnObjects([...prevList, created]);
      setSelectedDrawnIds([created.id]);
      const partCount = created.children?.length ?? analysis.detections.length;
      showNotice(
        'info',
        `Tripo assembled multi-part "${created.name}" (${partCount} parts — right-click to Split).`
      );
    },
    [clearDefaultSmartphoneIfActive, pushDrawnUndoSnapshot, showNotice]
  );

  const handleSpawnFromReferenceVerify = useCallback(
    (payload: ReferenceVerifyPayload) => {
      clearDefaultSmartphoneIfActive();
      const prevList = drawnObjectsRef.current;
      let created: DrawnObject3D;
      if (payload.recommendedArchetype === 'iron_man') {
        created = createIronManMarkVIDrawnObject([0, 0.12, 0]);
      } else if (
        payload.recommendedArchetype === 'tire' &&
        (!payload.parts3d || payload.parts3d.length < 4)
      ) {
        created = createDetailedCarTireDrawnObject(computeUniqueSpawnPosition(prevList.length));
      } else if (Array.isArray(payload.parts3d) && payload.parts3d.length >= 2) {
        created = buildTripoMultiPartDrawnObject(
          {
            objectName: payload.name || payload.query,
            archetype: payload.recommendedArchetype,
            riggable: payload.recommendedArchetype === 'humanoid',
            summary: payload.summary,
            colors: payload.colors,
            detections: [],
            parts: payload.parts3d,
          },
          computeUniqueSpawnPosition(prevList.length),
          payload.recommendedArchetype === 'humanoid'
        );
        created.sources = payload.sources.map((s) => ({ title: s.title, uri: s.url }));
      } else {
        created = {
          id: `ref-${Date.now().toString(36)}`,
          name: payload.name || payload.query,
          shape: payload.recommendedArchetype === 'humanoid' ? 'capsule' : 'cylinder',
          position: computeUniqueSpawnPosition(prevList.length),
          rotation: [0, 0, 0],
          scale: [1, 1, 1],
          uniformScale: 1,
          color: payload.colors[0] || '#38bdf8',
          finish: 'metallic',
          archetype: payload.recommendedArchetype,
          sources: payload.sources.map((s) => ({ title: s.title, uri: s.url })),
          createdAt: Date.now(),
        };
      }
      pushDrawnUndoSnapshot(prevList);
      setDrawnObjects([...prevList, created]);
      setSelectedDrawnIds([created.id]);
      const partCount = created.children?.length ?? 1;
      showNotice(
        'info',
        `Verified & spawned "${created.name}" (${partCount} 3D part${partCount === 1 ? '' : 's'}).`
      );
    },
    [clearDefaultSmartphoneIfActive, pushDrawnUndoSnapshot, showNotice]
  );

  const handleSpawnPrecisionCar = useCallback(() => {
    clearDefaultSmartphoneIfActive();
    const prevList = drawnObjectsRef.current;
    const car = createSportsCarDrawnObject(computeUniqueSpawnPosition(prevList.length));
    pushDrawnUndoSnapshot(prevList);
    setDrawnObjects([...prevList, car]);
    setSelectedDrawnIds([car.id]);
    showNotice('info', 'Spawned sharp-edged Connected Sports Car.');
  }, [clearDefaultSmartphoneIfActive, pushDrawnUndoSnapshot, showNotice]);

  const handleSpawnPrecisionLorry = useCallback(() => {
    clearDefaultSmartphoneIfActive();
    const prevList = drawnObjectsRef.current;
    const lorry = createLorryDrawnObject(computeUniqueSpawnPosition(prevList.length));
    pushDrawnUndoSnapshot(prevList);
    setDrawnObjects([...prevList, lorry]);
    setSelectedDrawnIds([lorry.id]);
    showNotice('info', 'Spawned 6-Wheel Heavy Cargo Lorry.');
  }, [clearDefaultSmartphoneIfActive, pushDrawnUndoSnapshot, showNotice]);

  const handleSpawnPrecisionHouse = useCallback(() => {
    clearDefaultSmartphoneIfActive();
    const prevList = drawnObjectsRef.current;
    const house = createHouseDrawnObject(computeUniqueSpawnPosition(prevList.length));
    pushDrawnUndoSnapshot(prevList);
    setDrawnObjects([...prevList, house]);
    setSelectedDrawnIds([house.id]);
    showNotice('info', 'Spawned Connected House with detachable roof & interior spinning fan.');
  }, [clearDefaultSmartphoneIfActive, pushDrawnUndoSnapshot, showNotice]);

  const handleToggleHouseRoof = useCallback(
    (forceSeparated?: boolean) => {
      const list = drawnObjectsRef.current;
      const target =
        list.find((o) => selectedDrawnIdsRef.current.includes(o.id) && o.archetype === 'house') ||
        list.find((o) => o.archetype === 'house');
      if (!target) {
        clearDefaultSmartphoneIfActive();
        const house = createHouseDrawnObject([0, 0, 0]);
        house.roofSeparated = forceSeparated ?? true;
        pushDrawnUndoSnapshot(list);
        setDrawnObjects([...list, house]);
        setSelectedDrawnIds([house.id]);
        showNotice('info', 'Created House with roof separated so you can inspect inside.');
        return;
      }
      const nextSep = forceSeparated ?? !target.roofSeparated;
      setDrawnObjects((prev) =>
        prev.map((o) => (o.id === target.id ? { ...o, roofSeparated: nextSep } : o))
      );
      setSelectedDrawnIds([target.id]);
      showNotice('info', nextSep ? 'House roof separated cleanly!' : 'House roof closed back flush.');
    },
    [clearDefaultSmartphoneIfActive, pushDrawnUndoSnapshot, showNotice]
  );

  const handleAddFanInsideHouse = useCallback(() => {
    const list = drawnObjectsRef.current;
    const target =
      list.find((o) => selectedDrawnIdsRef.current.includes(o.id) && o.archetype === 'house') ||
      list.find((o) => o.archetype === 'house');
    if (!target) {
      clearDefaultSmartphoneIfActive();
      const house = createHouseDrawnObject([0, 0, 0], '#e2e8f0', true);
      house.roofSeparated = true;
      pushDrawnUndoSnapshot(list);
      setDrawnObjects([...list, house]);
      setSelectedDrawnIds([house.id]);
      showNotice('info', 'Created House with spinning ceiling fan mounted inside.');
      return;
    }
    setDrawnObjects((prev) =>
      prev.map((o) =>
        o.id === target.id
          ? { ...o, hasInteriorFan: true, fanSpinSpeed: 6.5, roofSeparated: true }
          : o
      )
    );
    setSelectedDrawnIds([target.id]);
    showNotice('info', 'Mounted spinning ceiling fan inside the house and lifted roof!');
  }, [clearDefaultSmartphoneIfActive, pushDrawnUndoSnapshot, showNotice]);

  const handleSpawnTextSquare = useCallback(
    (text = 'DESIGN X') => {
      clearDefaultSmartphoneIfActive();
      const prevList = drawnObjectsRef.current;
      const sq = createTextSquareDrawnObject(computeUniqueSpawnPosition(prevList.length), text);
      pushDrawnUndoSnapshot(prevList);
      setDrawnObjects([...prevList, sq]);
      setSelectedDrawnIds([sq.id]);
      showNotice('info', `Spawned sharp square with text "${text}".`);
    },
    [clearDefaultSmartphoneIfActive, pushDrawnUndoSnapshot, showNotice]
  );

  const handleRunAutoConnectSelected = useCallback(() => {
    const selId = selectedDrawnIdsRef.current[0];
    const target = drawnObjectsRef.current.find((o) => o.id === selId);
    if (!target || !Array.isArray(target.children) || target.children.length < 2) {
      showNotice('info', 'Select a multi-part object to snap floating joints flush.');
      return;
    }
    const pseudoParts = target.children.map((c) => ({
      name: c.name || 'Part',
      shape: (['box', 'sphere', 'cylinder', 'cone', 'torus', 'capsule', 'pyramid'].includes(c.shape)
        ? c.shape
        : 'box') as 'box' | 'sphere' | 'cylinder' | 'cone' | 'torus' | 'capsule' | 'pyramid',
      colorHex: c.color,
      material: c.finish,
      position: c.position,
      rotation: c.rotation,
      scale: c.scale,
    }));
    const snapped = snapPartsToConnectedAssembly(pseudoParts, 0.03);
    setDrawnObjects((prev) =>
      prev.map((o) =>
        o.id === target.id
          ? {
              ...o,
              children: o.children?.map((c, idx) => ({
                ...c,
                position: snapped.parts[idx]?.position ?? c.position,
              })),
            }
          : o
      )
    );
    showNotice('info', `Auto-connected ${snapped.snappedCount} floating joint${snapped.snappedCount === 1 ? '' : 's'}!`);
  }, [showNotice]);

  const handleAiBuildAny3D = useCallback(
    async (promptText: string) => {
      clearDefaultSmartphoneIfActive();
      showNotice('info', `AI building connected sharp-edged 3D "${promptText}"...`);
      try {
        const resp = await fetch('/api/ai-build-3d', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: promptText, provider: 'gemini' }),
        });
        const payload = (await resp.json()) as TripoAnalysisResult & {
          error?: string;
          providerUsed?: string;
          snappedCount?: number;
        };
        if (!resp.ok) throw new Error(payload.error || 'AI build failed.');
        const prevList = drawnObjectsRef.current;
        const created = buildTripoMultiPartDrawnObject(
          payload,
          computeUniqueSpawnPosition(prevList.length),
          Boolean(payload.riggable)
        );
        pushDrawnUndoSnapshot(prevList);
        setDrawnObjects([...prevList, created]);
        setSelectedDrawnIds([created.id]);
        showNotice(
          'info',
          `Built "${created.name}" via ${payload.providerUsed ?? 'Gemini'} (${payload.parts.length} connected parts).`
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Build error';
        // Automatic AI Self-Heal on any failure!
        try {
          const healResp = await fetch('/api/ai-self-heal', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ errorMessage: msg, userPrompt: promptText }),
          });
          const healed = (await healResp.json()) as TripoAnalysisResult & { fixApplied?: string };
          if (!healResp.ok) throw new Error('Self-heal failed');
          const prevList = drawnObjectsRef.current;
          const created = buildTripoMultiPartDrawnObject(
            healed,
            computeUniqueSpawnPosition(prevList.length),
            false
          );
          pushDrawnUndoSnapshot(prevList);
          setDrawnObjects([...prevList, created]);
          setSelectedDrawnIds([created.id]);
          showNotice('info', `Auto-Healed & built "${created.name}": ${healed.fixApplied ?? 'fixed connectivity.'}`);
        } catch {
          showNotice('error', `Could not build "${promptText}": ${msg}`);
        }
      }
    },
    [clearDefaultSmartphoneIfActive, pushDrawnUndoSnapshot, showNotice]
  );

  const handleRunAiSelfHealRebuild = useCallback(async () => {
    const selId = selectedDrawnIdsRef.current[0];
    const target = drawnObjectsRef.current.find((o) => o.id === selId);
    const targetName = target?.name ?? 'Iron Man Mark VI';
    showNotice('info', `AI Self-Heal scanning & rebuilding "${targetName}"...`);
    try {
      const resp = await fetch('/api/ai-self-heal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          errorMessage: 'Verify geometry integrity, sharpen edges, and snap all disconnected parts',
          userPrompt: targetName,
          parts: target?.children ?? [],
        }),
      });
      const healed = (await resp.json()) as TripoAnalysisResult & {
        error?: string;
        fixApplied?: string;
      };
      if (!resp.ok) throw new Error(healed.error || 'Self-heal error.');
      const prevList = drawnObjectsRef.current;
      const rebuilt = buildTripoMultiPartDrawnObject(
        healed,
        target?.position ?? computeUniqueSpawnPosition(prevList.length),
        Boolean(healed.riggable)
      );
      pushDrawnUndoSnapshot(prevList);
      setDrawnObjects(
        target ? prevList.map((o) => (o.id === target.id ? rebuilt : o)) : [...prevList, rebuilt]
      );
      setSelectedDrawnIds([rebuilt.id]);
      showNotice('info', `Self-Healed "${rebuilt.name}": ${healed.fixApplied ?? 'Rebuilt cleanly.'}`);
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Self-heal unavailable right now.');
    }
  }, [pushDrawnUndoSnapshot, showNotice]);

  const handleRunQuickVoiceIntent = useCallback(
    (transcript: string): string | null => {
      const intent = parseQuickVoiceIntent(transcript);
      if (!intent) return null;
      if (intent.type === 'spawn_car') {
        handleSpawnPrecisionCar();
        return 'Spawned sharp-edged Connected Sports Car with 4 flush wheels.';
      }
      if (intent.type === 'spawn_lorry') {
        handleSpawnPrecisionLorry();
        return 'Spawned 6-Wheel Heavy Cargo Lorry with connected steel chassis.';
      }
      if (intent.type === 'spawn_house') {
        handleSpawnPrecisionHouse();
        return 'Spawned Connected House with detachable roof and interior ceiling fan.';
      }
      if (intent.type === 'toggle_house_roof') {
        handleToggleHouseRoof(intent.separated);
        return intent.separated ? 'Separated house roof to inspect inside.' : 'Closed house roof back flush.';
      }
      if (intent.type === 'add_house_fan') {
        handleAddFanInsideHouse();
        return 'Mounted a spinning ceiling fan right inside the house!';
      }
      if (intent.type === 'spawn_square') {
        handleSpawnTextSquare(intent.text ?? 'DESIGN X');
        return `Created sharp square block${intent.text ? ` with "${intent.text}"` : ''}.`;
      }
      if (intent.type === 'write_text') {
        const list = drawnObjectsRef.current;
        const target =
          list.find((o) => selectedDrawnIdsRef.current.includes(o.id)) || list[list.length - 1];
        if (!target) {
          handleSpawnTextSquare(intent.text);
          return `Created a square block with "${intent.text}" written on it.`;
        }
        setDrawnObjects((prev) =>
          prev.map((o) =>
            o.id === target.id
              ? { ...o, surfaceText: intent.text, surfaceTextColor: '#f8fafc', surfaceTextScale: 1 }
              : o
          )
        );
        setSelectedDrawnIds([target.id]);
        return `Wrote "${intent.text}" onto ${target.name}.`;
      }
      if (intent.type === 'change_color') {
        const list = drawnObjectsRef.current;
        const target =
          list.find((o) => selectedDrawnIdsRef.current.includes(o.id)) || list[list.length - 1];
        if (!target) return 'Select an object first to change its color.';
        setDrawnObjects((prev) =>
          prev.map((o) => (o.id === target.id ? { ...o, color: intent.colorHex } : o))
        );
        return `Changed ${target.name} color to ${intent.colorName}.`;
      }
      if (intent.type === 'smart_action') {
        const list = drawnObjectsRef.current;
        const target =
          list.find((o) => selectedDrawnIdsRef.current.includes(o.id)) || list[list.length - 1];
        if (!target) return 'Select an object first to attach an action.';
        setDrawnObjects((prev) =>
          prev.map((o) =>
            o.id === target.id
              ? { ...o, smartAction: { mode: intent.mode, speed: 1.2, label: intent.label } }
              : o
          )
        );
        return `Applied "${intent.label}" action to ${target.name}.`;
      }
      if (intent.type === 'delete_selected') {
        const ids = selectedDrawnIdsRef.current;
        if (ids.length === 0) return 'Select an object first to move to Dustbin.';
        handleDeleteDrawnIdsRef.current(ids);
        return 'Moved selected object to the Dustbin and deleted it.';
      }
      if (intent.type === 'self_heal_rebuild') {
        void handleRunAiSelfHealRebuild();
        return 'Running Gemini AI Self-Heal to diagnose, reconnect, and rebuild the 3D model.';
      }
      if (intent.type === 'create_any_3d') {
        void handleAiBuildAny3D(intent.prompt);
        return `Building connected multi-part 3D "${intent.prompt}" with auto-heal protection.`;
      }
      if (intent.type === 'rig_action') {
        const list = drawnObjectsRef.current;
        const target =
          list.find((o) => selectedDrawnIdsRef.current.includes(o.id)) ||
          list.find((o) => o.archetype === 'iron_man' || /iron\s*man/i.test(o.name)) ||
          list[0];
        if (!target) return 'Spawn Iron Man Mark VI first to animate.';
        setDrawnObjects((prev) =>
          prev.map((o) => (o.id === target.id ? { ...o, rigAction: intent.action } : o))
        );
        setSelectedDrawnIds([target.id]);
        return `${target.name} is now performing "${intent.action.toUpperCase()}".`;
      }
      if (intent.type === 'toggle_grid') {
        setCoordGridVisible(intent.visible);
        return `Background grid turned ${intent.visible ? 'ON' : 'OFF'}.`;
      }
      if (intent.type === 'reset_frame') {
        handleResetFrameView();
        return 'Frame reset straight to front center view.';
      }
      if (intent.type === 'new_tab') {
        handleCreateProjectTabRef.current();
        return 'Opened a brand new blank project tab.';
      }
      if (intent.type === 'merge') {
        handleMergeDrawn();
        return 'Merged selected objects together.';
      }
      if (intent.type === 'split') {
        const targetId = selectedDrawnIdsRef.current[0];
        if (!targetId) return 'Select a merged object first to split it.';
        handleSplitMergedObject(targetId);
        return 'Split merged object back into original parts.';
      }
      if (intent.type === 'move_arrow') {
        const selId = selectedDrawnIdsRef.current[0];
        const obj = drawnObjectsRef.current.find((o) => o.id === selId);
        if (!obj) return 'Select a 3D object to move with arrows.';
        const nextPos = computeArrowMovePosition(obj.position, intent.key, false, 0.35);
        if (nextPos) {
          setDrawnObjects((prev) =>
            prev.map((o) => (o.id === obj.id ? { ...o, position: nextPos } : o))
          );
        }
        return `Moved ${obj.name} ${intent.key.replace('Arrow', '').toLowerCase()}.`;
      }
      if (intent.type === 'open_yolo_tripo') {
        setYoloTripoOpen(true);
        return 'Opened YOLO + Tripo 3D reconstruction panel.';
      }
      if (intent.type === 'spawn_iron_man') {
        handleSpawnIronManMarkVI();
        return 'Spawned Iron Man Mark VI with triangular Arc Reactor and skeleton rig.';
      }
      if (intent.type === 'reference_search') {
        setRefVerifyQuery(intent.query);
        setRefVerifyOpen(true);
        return `Searching Google references for "${intent.query}".`;
      }
      return null;
    },
    [
      handleAddFanInsideHouse,
      handleAiBuildAny3D,
      handleMergeDrawn,
      handleResetFrameView,
      handleRunAiSelfHealRebuild,
      handleSpawnIronManMarkVI,
      handleSpawnPrecisionCar,
      handleSpawnPrecisionHouse,
      handleSpawnPrecisionLorry,
      handleSpawnTextSquare,
      handleSplitMergedObject,
      handleToggleHouseRoof,
    ]
  );

  const handleDeleteDrawnIds = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      const prevList = drawnObjectsRef.current;
      const next = deleteDrawnObjectsByIds(prevList, ids);
      pushDrawnUndoSnapshot(prevList);
      setDrawnObjects(next);
      setSelectedDrawnIds((prev) => prev.filter((id) => !ids.includes(id)));
      ambienceRef.current?.playPartDetach(true, 0, Math.max(1, prevList.length));
      showNotice('info', `Deleted ${ids.length} drawn 3D object${ids.length === 1 ? '' : 's'}.`);
    },
    [pushDrawnUndoSnapshot, showNotice]
  );
  handleDeleteDrawnIdsRef.current = handleDeleteDrawnIds;

  const handleUndoCommon = useCallback(() => {
    const stack = commonUndoStackRef.current;
    if (stack.length === 0) return;
    const entry = stack[stack.length - 1];
    setCommonUndoStack(stack.slice(0, -1));
    if (entry.kind === 'drawn') {
      const currentDrawn = drawnObjectsRef.current;
      setCommonRedoStack((r) => [...r.slice(-29), { kind: 'drawn', drawnObjects: currentDrawn }]);
      setDrawnObjects(entry.drawnObjects);
      setSelectedDrawnIds(
        entry.drawnObjects.length > 0
          ? [entry.drawnObjects[entry.drawnObjects.length - 1].id]
          : []
      );
      ambienceRef.current?.playPartMoveClick(2, 8);
      showNotice('info', 'Undid last 3D drawing edit.');
    } else {
      const currentOverrides = partOverridesRef.current;
      setCommonRedoStack((r) => [
        ...r.slice(-29),
        { kind: 'overrides', partOverrides: currentOverrides },
      ]);
      partOverridesRef.current = entry.partOverrides;
      setPartOverrides(entry.partOverrides);
      ambienceRef.current?.playPartMoveClick(2, 8);
      showNotice('info', 'Undid last model part edit.');
    }
  }, [showNotice]);

  const handleRedoCommon = useCallback(() => {
    const stack = commonRedoStackRef.current;
    if (stack.length === 0) return;
    const entry = stack[stack.length - 1];
    setCommonRedoStack(stack.slice(0, -1));
    if (entry.kind === 'drawn') {
      const currentDrawn = drawnObjectsRef.current;
      setCommonUndoStack((u) => [...u.slice(-29), { kind: 'drawn', drawnObjects: currentDrawn }]);
      setDrawnObjects(entry.drawnObjects);
      setSelectedDrawnIds(
        entry.drawnObjects.length > 0
          ? [entry.drawnObjects[entry.drawnObjects.length - 1].id]
          : []
      );
      ambienceRef.current?.playPartMoveClick(5, 8);
      showNotice('info', 'Redid 3D drawing edit.');
    } else {
      const currentOverrides = partOverridesRef.current;
      setCommonUndoStack((u) => [
        ...u.slice(-29),
        { kind: 'overrides', partOverrides: currentOverrides },
      ]);
      partOverridesRef.current = entry.partOverrides;
      setPartOverrides(entry.partOverrides);
      ambienceRef.current?.playPartMoveClick(5, 8);
      showNotice('info', 'Redid model part edit.');
    }
  }, [showNotice]);

  const handleCopySelectedDrawn = useCallback(() => {
    const cloned = cloneDrawnObjectsForClipboard(
      drawnObjectsRef.current,
      selectedDrawnIdsRef.current
    );
    if (cloned.length === 0) {
      showNotice('info', 'Select a 3D shape first, then press Ctrl+C to copy.');
      return;
    }
    setCopiedDrawnObjects(cloned);
    pasteIterationRef.current = 0;
    const label =
      cloned.length === 1 ? `"${cloned[0].name}"` : `${cloned.length} objects`;
    showNotice('info', `Copied ${label}. Press Ctrl+P (or Ctrl+V) to paste.`);
  }, [showNotice]);

  const handlePasteCopiedDrawn = useCallback(() => {
    const clip = copiedDrawnRef.current;
    if (clip.length === 0) {
      showNotice('info', 'Clipboard is empty — copy a 3D object first with Ctrl+C.');
      return;
    }
    pasteIterationRef.current += 1;
    const pasted = pasteDrawnObjectsFromClipboard(clip, pasteIterationRef.current);
    pushDrawnUndoSnapshot(drawnObjectsRef.current);
    setDrawnObjects((prev) => [...prev, ...pasted]);
    setSelectedDrawnIds(pasted.map((o) => o.id));
    setHandDrawOpen(true);
    ambienceRef.current?.playPartMoveClick(6, 10);
    const label =
      pasted.length === 1 ? `"${pasted[0].name}"` : `${pasted.length} objects`;
    showNotice('info', `Pasted ${label} into 3D scene.`);
  }, [pushDrawnUndoSnapshot, showNotice]);

  const handleCutSelectedDrawn = useCallback(() => {
    const cloned = cloneDrawnObjectsForClipboard(
      drawnObjectsRef.current,
      selectedDrawnIdsRef.current
    );
    if (cloned.length === 0) {
      showNotice('info', 'Select a 3D shape first to cut (Ctrl+X).');
      return;
    }
    setCopiedDrawnObjects(cloned);
    pasteIterationRef.current = 0;
    const cutIds = cloned.map((o) => o.id);
    pushDrawnUndoSnapshot(drawnObjectsRef.current);
    setDrawnObjects((prev) => deleteDrawnObjectsByIds(prev, cutIds));
    setSelectedDrawnIds([]);
    showNotice('info', `Cut ${cloned.length === 1 ? `"${cloned[0].name}"` : `${cloned.length} objects`}. Press Ctrl+P to paste.`);
  }, [pushDrawnUndoSnapshot, showNotice]);

  const handleDuplicateSelectedDrawn = useCallback(() => {
    const cloned = cloneDrawnObjectsForClipboard(
      drawnObjectsRef.current,
      selectedDrawnIdsRef.current
    );
    if (cloned.length === 0) {
      showNotice('info', 'Select a 3D shape first to duplicate (Ctrl+D).');
      return;
    }
    const pasted = pasteDrawnObjectsFromClipboard(cloned, 1);
    pushDrawnUndoSnapshot(drawnObjectsRef.current);
    setDrawnObjects((prev) => [...prev, ...pasted]);
    setSelectedDrawnIds(pasted.map((o) => o.id));
    setHandDrawOpen(true);
    showNotice('info', `Cloned ${pasted.length === 1 ? `"${pasted[0].name}"` : `${pasted.length} objects`}.`);
  }, [pushDrawnUndoSnapshot, showNotice]);

  const handleSelectAllDrawn = useCallback(() => {
    const allIds = drawnObjectsRef.current.map((o) => o.id);
    if (allIds.length === 0) return;
    setSelectedDrawnIds(allIds);
    showNotice('info', `Selected all ${allIds.length} drawn 3D objects.`);
  }, [showNotice]);

  const handleRotateSelectedByDeg = useCallback(
    (deg: number) => {
      const selDrawnId =
        selectedDrawnIdsRef.current[selectedDrawnIdsRef.current.length - 1] ?? null;
      if (selDrawnId) {
        const obj = drawnObjectsRef.current.find((o) => o.id === selDrawnId);
        if (obj) {
          handleUpdateDrawnObject(selDrawnId, {
            rotation: nudgeObjectRotationDegrees(obj.rotation, 1, deg),
          });
          return;
        }
      }
      const selPartId = selectedPartIdRef.current;
      if (selPartId) {
        const prevRot = partOverridesRef.current[selPartId]?.customRotation ?? [0, 0, 0];
        handleUpdatePartOverride(selPartId, {
          customRotation: nudgeObjectRotationDegrees(prevRot, 1, deg),
        });
        return;
      }
      engineRef.current?.nudgeActiveModelTransform({ rotYDeg: deg });
    },
    [handleUpdateDrawnObject, handleUpdatePartOverride]
  );

  const handleScaleSelectedByDelta = useCallback(
    (delta: number) => {
      const selDrawnId =
        selectedDrawnIdsRef.current[selectedDrawnIdsRef.current.length - 1] ?? null;
      if (selDrawnId) {
        const obj = drawnObjectsRef.current.find((o) => o.id === selDrawnId);
        if (obj) {
          handleUpdateDrawnObject(selDrawnId, {
            uniformScale: adjustUniformScaleStep(obj.uniformScale, delta),
          });
          return;
        }
      }
      const selPartId = selectedPartIdRef.current;
      if (selPartId) {
        const prevScale = partOverridesRef.current[selPartId]?.scaleMultiplier ?? [1, 1, 1];
        const nextUniform = adjustUniformScaleStep(prevScale[0], delta);
        handleUpdatePartOverride(selPartId, {
          scaleMultiplier: [nextUniform, nextUniform, nextUniform],
        });
        return;
      }
      engineRef.current?.nudgeActiveModelTransform({ scaleDelta: delta });
    },
    [handleUpdateDrawnObject, handleUpdatePartOverride]
  );

  const handleSwapFgBgColors = useCallback(() => {
    const prevFg = drawColor;
    const prevBg = drawBgColor;
    setDrawColor(prevBg);
    setDrawBgColor(prevFg);
    showNotice('info', `Swapped Foreground (${prevBg}) & Background (${prevFg}) swatches.`);
  }, [drawColor, drawBgColor, showNotice]);

  const handleSelectPhotoshopTool = useCallback(
    (tool: PhotoshopToolId) => {
      setActivePsTool(tool);
      const selId =
        selectedDrawnIdsRef.current[selectedDrawnIdsRef.current.length - 1] ?? null;
      const selObj = selId
        ? drawnObjectsRef.current.find((o) => o.id === selId) ?? null
        : null;
      const selPartId = selectedPartIdRef.current;
      const selPart = selPartId
        ? activeModelRef.current.parts.find((p) => p.id === selPartId) ?? null
        : null;
      const selPartOverride = selPartId ? partOverridesRef.current[selPartId] : undefined;

      switch (tool) {
        case 'move':
          setPointerDrawArmed(false);
          showNotice('info', 'Move Tool (V) — Click any 3D object or part to select or adjust.');
          break;
        case 'marquee':
          setPointerDrawArmed(false);
          handleSelectAllDrawn();
          break;
        case 'lasso':
          setHandDrawOpen(true);
          setActiveDrawTool('line3d');
          setPointerDrawArmed(true);
          showNotice('info', 'Lasso Freehand 3D (L) — Drag on canvas to draw freehand 3D lines.');
          break;
        case 'magic_wand': {
          const matched = findMagicWandSimilarObjectIds(
            drawnObjectsRef.current,
            selId
          );
          if (matched.length > 0) {
            setSelectedDrawnIds(matched);
            showNotice('info', `Magic Wand (W) selected ${matched.length} matching object(s).`);
          } else {
            showNotice('info', 'Magic Wand (W) — Spawn a 3D shape first to match similar objects.');
          }
          break;
        }
        case 'crop':
          if (selObj) {
            setHandDrawOpen(true);
            setSizeMeasureVisible(true);
            showNotice(
              'info',
              `Crop & Corner Bend active on "${selObj.name}" — drag corners or click ⋮ on any corner point.`
            );
          } else {
            setSoloDrawCanvas((prev) => !prev);
            showNotice('info', 'Crop / Solo Focus toggled.');
          }
          break;
        case 'eyedropper':
          if (selObj) {
            setDrawColor(selObj.color);
            setDrawFinish(selObj.finish);
            if (selObj.materialPreset) setDrawMaterialPreset(selObj.materialPreset);
            showNotice('info', `Eyedropper (I) sampled ${selObj.color} from "${selObj.name}".`);
          } else if (selPart) {
            const c = selPartOverride?.color ?? selPart.color;
            setDrawColor(c);
            showNotice('info', `Eyedropper (I) sampled ${c} from part "${selPart.name}".`);
          } else {
            showNotice('info', 'Eyedropper (I) — Select a 3D object or part to sample color.');
          }
          break;
        case 'spot_heal':
          if (selObj) {
            handleCenterDrawnObject(selObj.id);
            handleUpdateDrawnObject(selObj.id, { rotation: [0, 0, 0] });
            showNotice('info', `Spot Heal (J) centered & leveled "${selObj.name}".`);
          } else if (selPartId) {
            handleUpdatePartOverride(selPartId, { removed: false, customOffset: [0, 0, 0] });
            showNotice('info', `Spot Heal (J) reset part "${selPart?.name ?? selPartId}".`);
          } else {
            showNotice('info', 'Spot Heal (J) — Select a 3D object or part to level & repair.');
          }
          break;
        case 'brush':
          setPointerDrawArmed(true);
          showNotice('info', '3D Draw Tool (D) active — Drag on canvas to draw directly in 3D.');
          break;
        case 'clone_stamp':
          if (selObj) {
            handleDuplicateSelectedDrawn();
          } else if (selPartId) {
            handleDuplicatePart(selPartId);
          }
          break;
        case 'eraser':
          if (selId) {
            handleDeleteDrawnIds([selId]);
          } else if (selPartId && activeModelRef.current.parts.length > 1) {
            handleDeletePart(selPartId);
          } else {
            showNotice('info', 'Eraser (E) — Select any 3D object or part to erase.');
          }
          break;
        case 'paint_bucket':
          if (selObj) {
            handleUpdateDrawnObject(selObj.id, {
              color: drawColor,
              finish: drawFinish,
              materialPreset: 'none',
            });
            showNotice('info', `Paint Bucket (K) filled "${selObj.name}" with ${drawColor}.`);
          } else if (selPartId) {
            handleUpdatePartOverride(selPartId, {
              color: drawColor,
              finish:
                drawFinish === 'neon'
                  ? 'holoCyan'
                  : drawFinish === 'metallic'
                    ? 'titanium'
                    : drawFinish === 'glossy'
                      ? 'opticalGlass'
                      : 'matteCarbon',
            });
            showNotice(
              'info',
              `Paint Bucket (K) painted "${selPart?.name ?? selPartId}" with ${drawColor}.`
            );
          } else {
            showNotice('info', 'Paint Bucket (K) — Select any 3D object or part to paint.');
          }
          break;
        case 'blur_glow':
          if (selObj) {
            const nextGlow = clampEmissiveIntensity((selObj.emissiveIntensity ?? 0.45) + 0.45);
            handleUpdateDrawnObject(selObj.id, {
              finish: 'neon',
              emissiveIntensity: nextGlow,
            });
            showNotice('info', `Glow Soften (F) boosted "${selObj.name}" luminance to ${nextGlow.toFixed(2)}×.`);
          } else if (selPartId) {
            handleUpdatePartOverride(selPartId, {
              finish: 'holoCyan',
              emissive: drawColor,
              emissiveIntensity: 1.35,
            });
            showNotice('info', `Glow Soften (F) boosted "${selPart?.name ?? selPartId}" glow.`);
          } else {
            showNotice('info', 'Glow Soften (F) — Select any 3D object or part to glow.');
          }
          break;
        case 'dodge':
          if (selObj) {
            const brighter = adjustHexLuminance(selObj.color, 0.22);
            handleUpdateDrawnObject(selObj.id, { color: brighter });
            showNotice('info', `Dodge (O) brightened "${selObj.name}" to ${brighter}.`);
          } else if (selPart && selPartId) {
            const baseHex = selPartOverride?.color ?? selPart.color;
            const brighter = adjustHexLuminance(baseHex, 0.22);
            handleUpdatePartOverride(selPartId, { color: brighter });
            showNotice('info', `Dodge (O) brightened "${selPart.name}" to ${brighter}.`);
          }
          break;
        case 'burn':
          if (selObj) {
            const darker = adjustHexLuminance(selObj.color, -0.22);
            handleUpdateDrawnObject(selObj.id, { color: darker });
            showNotice('info', `Burn (N) darkened "${selObj.name}" to ${darker}.`);
          } else if (selPart && selPartId) {
            const baseHex = selPartOverride?.color ?? selPart.color;
            const darker = adjustHexLuminance(baseHex, -0.22);
            handleUpdatePartOverride(selPartId, { color: darker });
            showNotice('info', `Burn (N) darkened "${selPart.name}" to ${darker}.`);
          }
          break;
        case 'pen':
          setActiveDrawTool('line3d');
          setAxisSnapEnabled(true);
          setPointerDrawArmed(true);
          showNotice('info', 'Pen Vector Path (P) — Drag with mouse on canvas to draw axis-snapped 3D paths.');
          break;
        case 'type_label':
          setHandDrawOpen(true);
          if (selObj) {
            setRenameRequestNonce((n) => n + 1);
            showNotice('info', `Type Tool (T) ready — edit name or 3D Surface Text for "${selObj.name}".`);
          } else {
            showNotice('info', 'Type Tool (T) — Select a 3D object to write surface text or rename.');
          }
          break;
        case 'transform':
          setPointerDrawArmed(false);
          setSizeMeasureVisible(true);
          showNotice('info', 'Rotate / Transform (Ctrl+T) — Drag with mouse on canvas to rotate selected object or part.');
          break;
        case 'shapes':
          if (activeDrawTool === 'line3d') {
            setActiveDrawTool('box');
          }
          setPointerDrawArmed(true);
          showNotice('info', '3D Shapes Tool (U) — Drag with mouse on canvas to create 3D shapes, or pick shape in Studio.');
          break;
        case 'ruler':
          setPointerDrawArmed(false);
          setSizeMeasureVisible((prev) => !prev);
          showNotice('info', 'Toggled 3D CAD Size Measure Ruler.');
          break;
        case 'hand_pan':
          setPointerDrawArmed(false);
          showNotice(
            'info',
            'Hand Tool (H) active — Use Move, Size, or Rotate below (Shift+drag = Size, Alt+drag = Rotate).'
          );
          break;
        case 'zoom':
          setPointerDrawArmed(false);
          engineRef.current?.zoomCameraByFactor(0.86);
          showNotice('info', 'Zoom Tool (Z) — Click canvas to zoom in or scroll to adjust zoom.');
          break;
      }
      if (
        tool === 'eyedropper' ||
        tool === 'spot_heal' ||
        tool === 'clone_stamp' ||
        tool === 'eraser' ||
        tool === 'paint_bucket' ||
        tool === 'blur_glow' ||
        tool === 'dodge' ||
        tool === 'burn'
      ) {
        setPointerDrawArmed(false);
      }
    },
    [
      activeDrawTool,
      drawColor,
      drawFinish,
      handleCenterDrawnObject,
      handleDeleteDrawnIds,
      handleDeletePart,
      handleDuplicatePart,
      handleDuplicateSelectedDrawn,
      handleSelectAllDrawn,
      handleUpdateDrawnObject,
      handleUpdatePartOverride,
      showNotice,
    ]
  );

  handleApplyCanvasToolClickRef.current = (tool, hitDrawnId, hitPartId) => {
    const hitObj = hitDrawnId
      ? drawnObjectsRef.current.find((o) => o.id === hitDrawnId) ?? null
      : null;
    const hitPart = hitPartId
      ? activeModelRef.current.parts.find((p) => p.id === hitPartId) ?? null
      : null;
    const hitPartOv = hitPartId ? partOverridesRef.current[hitPartId] : undefined;

    if (tool === 'zoom') {
      engineRef.current?.zoomCameraByFactor(0.86);
      return;
    }
    if (!hitObj && !hitPart) {
      setSelectedPartIds([]);
      setSelectedDrawnIds([]);
      return;
    }
    if (hitObj) {
      setSelectedPartIds([]);
      setSelectedDrawnIds([hitObj.id]);
    } else if (hitPartId) {
      setSelectedDrawnIds([]);
      setSelectedPartIds([hitPartId]);
    }

    switch (tool) {
      case 'eraser':
        if (hitObj) {
          handleDeleteDrawnIds([hitObj.id]);
          showNotice('info', `Erased "${hitObj.name}" with mouse.`);
        } else if (hitPartId) {
          if (activeModelRef.current.parts.length > 1) {
            handleToggleRemovePart(hitPartId);
            showNotice('info', `Detached "${hitPart?.name ?? hitPartId}" with Eraser.`);
          }
        }
        break;
      case 'paint_bucket':
        if (hitObj) {
          handleUpdateDrawnObject(hitObj.id, {
            color: drawColor,
            finish: drawFinish,
            materialPreset: 'none',
          });
          showNotice('info', `Painted "${hitObj.name}" with ${drawColor}.`);
        } else if (hitPartId) {
          handleUpdatePartOverride(hitPartId, {
            color: drawColor,
            finish:
              drawFinish === 'neon'
                ? 'holoCyan'
                : drawFinish === 'metallic'
                  ? 'titanium'
                  : drawFinish === 'glossy'
                    ? 'opticalGlass'
                    : 'matteCarbon',
          });
          showNotice('info', `Painted "${hitPart?.name ?? hitPartId}" with ${drawColor}.`);
        }
        break;
      case 'eyedropper':
        if (hitObj) {
          setDrawColor(hitObj.color);
          setDrawFinish(hitObj.finish);
          showNotice('info', `Sampled ${hitObj.color} from "${hitObj.name}".`);
        } else if (hitPart) {
          const c = hitPartOv?.color ?? hitPart.color;
          setDrawColor(c);
          showNotice('info', `Sampled ${c} from "${hitPart.name}".`);
        }
        break;
      case 'blur_glow':
        if (hitObj) {
          const nextGlow = clampEmissiveIntensity((hitObj.emissiveIntensity ?? 0.45) + 0.45);
          handleUpdateDrawnObject(hitObj.id, { finish: 'neon', emissiveIntensity: nextGlow });
          showNotice('info', `Boosted glow on "${hitObj.name}".`);
        } else if (hitPartId) {
          handleUpdatePartOverride(hitPartId, {
            finish: 'holoCyan',
            emissive: drawColor,
            emissiveIntensity: 1.35,
          });
          showNotice('info', `Boosted glow on "${hitPart?.name ?? hitPartId}".`);
        }
        break;
      case 'dodge':
        if (hitObj) {
          handleUpdateDrawnObject(hitObj.id, { color: adjustHexLuminance(hitObj.color, 0.22) });
        } else if (hitPart && hitPartId) {
          handleUpdatePartOverride(hitPartId, {
            color: adjustHexLuminance(hitPartOv?.color ?? hitPart.color, 0.22),
          });
        }
        break;
      case 'burn':
        if (hitObj) {
          handleUpdateDrawnObject(hitObj.id, { color: adjustHexLuminance(hitObj.color, -0.22) });
        } else if (hitPart && hitPartId) {
          handleUpdatePartOverride(hitPartId, {
            color: adjustHexLuminance(hitPartOv?.color ?? hitPart.color, -0.22),
          });
        }
        break;
      case 'clone_stamp':
        if (hitObj) {
          selectedDrawnIdsRef.current = [hitObj.id];
          handleDuplicateSelectedDrawn();
        } else if (hitPartId) {
          handleDuplicatePart(hitPartId);
        }
        break;
      case 'spot_heal':
        if (hitObj) {
          handleCenterDrawnObject(hitObj.id);
          handleUpdateDrawnObject(hitObj.id, { rotation: [0, 0, 0] });
        } else if (hitPartId) {
          handleUpdatePartOverride(hitPartId, {
            removed: false,
            customOffset: [0, 0, 0],
            customRotation: [0, 0, 0],
          });
        }
        break;
      default:
        break;
    }
  };

  // Unified Global Studio & Photoshop Keyboard Shortcuts (Ctrl+C, Ctrl+P/V, Ctrl+X, Ctrl+D, Ctrl+Z/Y, Del, [, ], R, G, Photoshop single-keys)
  useEffect(() => {
    const onStudioKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTypingInput = Boolean(
        target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable)
      );

      // Keyboard Arrow Controls: move selected 3D element smoothly (Shift+Up/Down = Z depth)
      if (!isTypingInput && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        const selId = selectedDrawnIdsRef.current[0];
        if (selId) {
          const obj = drawnObjectsRef.current.find((o) => o.id === selId);
          if (obj) {
            const nextPos = computeArrowMovePosition(obj.position, e.key, e.shiftKey, 0.24);
            if (nextPos) {
              e.preventDefault();
              setDrawnObjects((prev) =>
                prev.map((o) => (o.id === selId ? { ...o, position: nextPos } : o))
              );
              return;
            }
          }
        } else if (selectedPartIdRef.current) {
          const pid = selectedPartIdRef.current;
          const curOffset: Vec3Tuple = partOverridesRef.current[pid]?.customOffset ?? [0, 0, 0];
          const nextPos = computeArrowMovePosition(curOffset, e.key, e.shiftKey, 0.18);
          if (nextPos) {
            e.preventDefault();
            handleUpdatePartOverride(pid, { customOffset: nextPos });
            return;
          }
        }
      }

      const action = resolveStudioShortcut({
        key: e.key,
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
        shiftKey: e.shiftKey,
        altKey: e.altKey,
        isTypingInput,
      });
      if (!action) return;

      switch (action.type) {
        case 'copy_selected':
          e.preventDefault();
          handleCopySelectedDrawn();
          break;
        case 'paste_clipboard':
          e.preventDefault();
          handlePasteCopiedDrawn();
          break;
        case 'cut_selected':
          e.preventDefault();
          handleCutSelectedDrawn();
          break;
        case 'duplicate_selected':
          e.preventDefault();
          handleDuplicateSelectedDrawn();
          break;
        case 'undo':
          e.preventDefault();
          handleUndoCommon();
          break;
        case 'redo':
          e.preventDefault();
          handleRedoCommon();
          break;
        case 'select_all':
          e.preventDefault();
          handleSelectAllDrawn();
          break;
        case 'delete_selected':
          if (selectedDrawnIdsRef.current.length > 0) {
            e.preventDefault();
            handleDeleteDrawnIds(selectedDrawnIdsRef.current);
          }
          break;
        case 'deselect_all':
          setPointerDrawArmed(false);
          break;
        case 'size_increase':
          e.preventDefault();
          handleScaleSelectedByDelta(0.1);
          break;
        case 'size_decrease':
          e.preventDefault();
          handleScaleSelectedByDelta(-0.1);
          break;
        case 'rotate_cw_15':
          e.preventDefault();
          handleRotateSelectedByDeg(15);
          break;
        case 'rotate_ccw_15':
          e.preventDefault();
          handleRotateSelectedByDeg(-15);
          break;
        case 'toggle_coord_grid':
          e.preventDefault();
          setCoordGridVisible((prev) => !prev);
          break;
        case 'toggle_size_measure':
          e.preventDefault();
          setSizeMeasureVisible((prev) => !prev);
          break;
        case 'swap_colors':
          e.preventDefault();
          handleSwapFgBgColors();
          break;
        case 'select_ps_tool':
          e.preventDefault();
          handleSelectPhotoshopTool(action.tool);
          break;
      }
    };
    window.addEventListener('keydown', onStudioKeyDown);
    return () => window.removeEventListener('keydown', onStudioKeyDown);
  }, [
    handleCopySelectedDrawn,
    handleCutSelectedDrawn,
    handleDeleteDrawnIds,
    handleDuplicateSelectedDrawn,
    handlePasteCopiedDrawn,
    handleRedoCommon,
    handleRotateSelectedByDeg,
    handleScaleSelectedByDelta,
    handleSelectAllDrawn,
    handleSelectPhotoshopTool,
    handleSwapFgBgColors,
    handleUndoCommon,
  ]);

  const handleClearAllDrawn = useCallback(() => {
    if (drawnObjectsRef.current.length === 0) return;
    pushDrawnUndoSnapshot(drawnObjectsRef.current);
    setDrawnObjects([]);
    setSelectedDrawnIds([]);
    showNotice('info', 'Cleared all drawn 3D shapes & lines.');
  }, [pushDrawnUndoSnapshot, showNotice]);

  const handleSaveLocalModel = useCallback(
    (name: string, includeLabModel: boolean) => {
      const entry = createLocalSavedModelEntry({
        name,
        drawnObjects: drawnObjectsRef.current,
        blueprintModel: includeLabModel ? activeModelRef.current : undefined,
        partOverrides: includeLabModel ? partOverridesRef.current : undefined,
        includeLabModel,
      });
      setSavedLocalModels((prev) => [entry, ...prev].slice(0, 40));
      ambienceRef.current?.playCaptureShutter();
      showNotice('info', `Saved "${entry.name}" locally in browser vault.`);
    },
    [showNotice]
  );

  const handleLoadLocalModel = useCallback(
    (entry: LocalSavedModelEntry) => {
      pushDrawnUndoSnapshot(drawnObjectsRef.current);
      setDrawnObjects(entry.drawnObjects);
      setSelectedDrawnIds(
        entry.drawnObjects.length > 0
          ? [entry.drawnObjects[entry.drawnObjects.length - 1].id]
          : []
      );
      if (entry.blueprintModel) {
        const bm = entry.blueprintModel;
        setCustomModels((prev) => ({ ...prev, [bm.id]: bm }));
        setActiveModel(bm);
        setPartOverrides(entry.partOverrides ?? {});
      }
      setHandDrawOpen(true);
      ambienceRef.current?.playModelSwitch(6);
      showNotice('info', `Loaded "${entry.name}" from local vault.`);
    },
    [pushDrawnUndoSnapshot, showNotice]
  );

  const handleDeleteLocalModel = useCallback(
    (id: string) => {
      setSavedLocalModels((prev) => prev.filter((item) => item.id !== id));
      showNotice('info', 'Deleted saved model from local vault.');
    },
    [showNotice]
  );

  const handleExportLocalJson = useCallback(() => {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      activeModel: activeModelRef.current,
      partOverrides: partOverridesRef.current,
      drawnObjects: drawnObjectsRef.current,
      savedLocalModels,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hololab-models-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showNotice('info', 'Exported local 3D models backup (.JSON).');
  }, [savedLocalModels, showNotice]);

  const handleImportLocalJson = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result ?? '')) as {
            drawnObjects?: DrawnObject3D[];
            activeModel?: BlueprintModel;
            partOverrides?: Record<string, PartOverride>;
            savedLocalModels?: LocalSavedModelEntry[];
          };
          if (Array.isArray(parsed.drawnObjects)) {
            setDrawnObjects(parsed.drawnObjects);
          }
          if (parsed.activeModel && Array.isArray(parsed.activeModel.parts)) {
            setCustomModels((prev) => ({
              ...prev,
              [parsed.activeModel!.id]: parsed.activeModel!,
            }));
            setActiveModel(parsed.activeModel);
            if (parsed.partOverrides) setPartOverrides(parsed.partOverrides);
          }
          if (Array.isArray(parsed.savedLocalModels)) {
            setSavedLocalModels((prev) => {
              const existingIds = new Set(prev.map((p) => p.id));
              const incoming = parsed.savedLocalModels!.filter(
                (item) => !existingIds.has(item.id)
              );
              return [...incoming, ...prev].slice(0, 40);
            });
          }
          setHandDrawOpen(true);
          showNotice('info', `Imported 3D models from ${file.name}.`);
        } catch {
          showNotice('error', 'Invalid JSON model file.');
        }
      };
      reader.readAsText(file);
    },
    [showNotice]
  );

  const handleExportDrawnGlb = useCallback(async () => {
    const root = engineRef.current?.getDrawnObjectsRoot();
    if (!root || drawnObjectsRef.current.length === 0) return;
    try {
      await exportModelToGlb(root, 'Hand-Drawn-3D-Model');
      ambienceRef.current?.playCaptureShutter();
      showNotice('info', 'Exported hand-drawn 3D shapes as .GLB for Blender.');
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Failed to export drawn .GLB.'
      );
    }
  }, [showNotice]);

  // Execute live tool calls from Gemini Live Voice Assistant
  const handleVoiceToolCommand = useCallback(
    (cmd: VoiceToolCommand) => {
      const args = cmd.args ?? {};
      switch (cmd.name) {
        case 'createObject': {
          const prompt = typeof args.prompt === 'string' ? args.prompt : '';
          if (prompt) void handleGenerateObject(prompt);
          break;
        }
        case 'switchPresetObject': {
          const presetId = typeof args.presetId === 'string' ? args.presetId : '';
          if (presetId) handleSelectPreset(presetId);
          break;
        }
        case 'setExplodeLevel': {
          const level = Number(args.level ?? 0);
          setExplodeLevel(Math.max(0, Math.min(1, level)));
          setActiveTab('parts');
          break;
        }
        case 'selectOrRemovePart': {
          const query = typeof args.partQuery === 'string' ? args.partQuery : '';
          const remove = Boolean(args.remove ?? true);
          const match = findPartByQuery(activeModelRef.current.parts, query);
          if (match) {
            setSelectedPartId(match.id);
            setPartOverrides((prev) => ({
              ...prev,
              [match.id]: { ...prev[match.id], removed: remove },
            }));
          }
          break;
        }
        case 'redesignPart': {
          const query = typeof args.partQuery === 'string' ? args.partQuery : '';
          const instructions =
            typeof args.instructions === 'string' ? args.instructions : '';
          const match =
            query === 'selected' && selectedPartIdRef.current
              ? activeModelRef.current.parts.find(
                  (p) => p.id === selectedPartIdRef.current
                )
              : findPartByQuery(activeModelRef.current.parts, query) ??
                activeModelRef.current.parts[0];
          if (match && instructions) {
            setSelectedPartId(match.id);
            setActiveTab('edit');
            void handleAiRedesignPart(match.id, instructions);
          }
          break;
        }
        case 'triggerAction': {
          const act = args.action as ObjectActionType;
          if (
            act === 'idle' ||
            act === 'activate' ||
            act === 'scan' ||
            act === 'assembly'
          ) {
            setActiveAction(act);
          }
          break;
        }
        case 'toggleWearMode': {
          setWearMode(Boolean(args.enabled));
          break;
        }
        case 'setRenderMode': {
          if (args.mode === 'hologram' || args.mode === 'realistic') {
            setRenderMode(args.mode);
          }
          break;
        }
        case 'runSimulation': {
          const mode = args.mode as SimulationMode;
          if (
            mode === 'none' ||
            mode === 'city_drive' ||
            mode === 'airflow' ||
            mode === 'damage_test' ||
            mode === 'chip_test'
          ) {
            const speedKmh =
              args.speedKmh !== undefined && Number.isFinite(Number(args.speedKmh))
                ? Number(args.speedKmh)
                : mode === 'damage_test'
                  ? 320
                  : mode === 'city_drive'
                    ? 140
                    : simulationConfigRef.current.speedKmh;
            const stressLevel =
              mode === 'damage_test' ? 0.88 : simulationConfigRef.current.stressLevel;
            handleUpdateSimulation({ mode, speedKmh, stressLevel });
            setActiveTab('actions');
          }
          break;
        }
        case 'addComponentToModel': {
          const componentType =
            typeof args.componentType === 'string' ? args.componentType : 'tactile-button';
          const targetPartQuery =
            typeof args.targetPartQuery === 'string' ? args.targetPartQuery : undefined;
          const hostObjectQuery =
            typeof args.hostObjectQuery === 'string' ? args.hostObjectQuery : undefined;
          const customName =
            typeof args.label === 'string'
              ? args.label
              : typeof args.customName === 'string'
                ? args.customName
                : undefined;
          handleAddComponent(componentType, targetPartQuery, customName, hostObjectQuery);
          setLastVoiceCommandSummary(
            `Joined ${customName || componentType}${hostObjectQuery ? ` onto ${hostObjectQuery}` : ''}`
          );
          setActiveTab('edit');
          break;
        }
        case 'toggleThermalAnalysis': {
          const enabled = args.enabled !== false;
          const requestedSpeed =
            args.speedKmh !== undefined && Number.isFinite(Number(args.speedKmh))
              ? Number(args.speedKmh)
              : Math.max(simulationConfigRef.current.speedKmh, 320);
          handleUpdateSimulation({
            thermalOverlay: enabled,
            ...(enabled
              ? {
                  mode: 'damage_test',
                  speedKmh: requestedSpeed,
                  stressLevel: Math.max(simulationConfigRef.current.stressLevel, 0.85),
                }
              : {}),
          });
          setLastVoiceCommandSummary(
            enabled
              ? `Thermal Analysis ON (${Math.round(requestedSpeed)} km/h)`
              : 'Thermal Analysis OFF'
          );
          setActiveTab('actions');
          break;
        }
        case 'voiceEditPart': {
          const model = activeModelRef.current;
          const rawQuery =
            typeof args.partQuery === 'string' && args.partQuery.trim()
              ? args.partQuery.trim()
              : 'selected';
          const qLower = rawQuery.toLowerCase();

          let targetIds: string[] = [];
          if (qLower === 'all' || qLower === 'everything') {
            targetIds = model.parts.map((p) => p.id);
          } else if (qLower === 'selected' || qLower === 'current' || qLower === 'this') {
            if (selectedPartIdsRef.current.length > 0) {
              targetIds = [...selectedPartIdsRef.current];
            } else if (selectedPartIdRef.current) {
              targetIds = [selectedPartIdRef.current];
            } else if (model.parts[0]) {
              targetIds = [model.parts[0].id];
            }
          } else {
            const matched = findPartByQuery(model.parts, rawQuery) ?? model.parts[0];
            if (matched) targetIds = [matched.id];
          }

          if (targetIds.length === 0) break;
          const primaryId = targetIds[0];
          const primaryPart = model.parts.find((p) => p.id === primaryId);
          const resolved = resolveVoiceEditOperation(
            args,
            partOverridesRef.current[primaryId]
          );

          if (targetIds.length === 1) {
            setSelectedPartId(primaryId);
          } else {
            setSelectedPartIds(targetIds);
          }
          setActiveTab('edit');

          if (resolved.operation === 'clone') {
            handleDuplicatePart(primaryId);
          } else if (resolved.operation === 'mirror') {
            handleMirrorPart(primaryId);
          } else if (resolved.operation === 'delete') {
            handleDeletePart(primaryId);
          } else if (resolved.operation === 'reset') {
            handleResetBulkPartOverrides(targetIds);
          } else if (resolved.overridePatch && Object.keys(resolved.overridePatch).length > 0) {
            handleUpdateBulkPartOverride(targetIds, resolved.overridePatch);
            const targetLabel =
              targetIds.length > 1
                ? `${targetIds.length} parts`
                : primaryPart?.name ?? primaryId;
            showNotice('info', `Voice edit applied to ${targetLabel}.`);
          }
          setLastVoiceCommandSummary(resolved.summary);
          break;
        }
        case 'voiceLabAction': {
          const action = typeof args.action === 'string' ? args.action.trim().toLowerCase() : '';
          switch (action) {
            case 'start_gravity':
              if (!gravityPhysics) handleToggleGravityPhysics();
              setLastVoiceCommandSummary('Gravity physics started');
              break;
            case 'stop_gravity':
              if (gravityPhysics) handleToggleGravityPhysics();
              setLastVoiceCommandSummary('Gravity physics stopped');
              break;
            case 'pulse_impact':
              handleTriggerCollisionPulse();
              setActiveTab('edit');
              setLastVoiceCommandSummary('Collision impact pulse triggered');
              break;
            case 'reset_impacts':
              handleResetCollisionMetrics();
              setLastVoiceCommandSummary('Impact counter reset');
              break;
            case 'toggle_stress_heatmap':
              handleUpdateComponentStress({ enabled: !componentStress.enabled });
              setActiveTab('actions');
              setLastVoiceCommandSummary(
                !componentStress.enabled ? 'Stress FEA heat-map ON' : 'Stress FEA heat-map OFF'
              );
              break;
            case 'toggle_rig_skeleton':
              handleToggleRigSkeleton();
              setLastVoiceCommandSummary('Toggled Unirig auto-skeleton');
              break;
            case 'auto_fix_render':
              handleAutoFixRenderIssues();
              setLastVoiceCommandSummary('Dreamloom render check run');
              break;
            case 'capture_view':
              handleCaptureView();
              setLastVoiceCommandSummary('Captured snapshot to Vault');
              break;
            case 'reset_camera':
              engineRef.current?.resetCamera();
              setLastVoiceCommandSummary('Camera reset');
              break;
            case 'reset_all':
              handleResetAllParts();
              setLastVoiceCommandSummary('Reset assembly & overrides');
              break;
          }
          break;
        }
        case 'buildAndAssembleObject': {
          const rawKind = typeof args.kind === 'string' ? args.kind.trim().toLowerCase() : 'car';
          const kind: ModularAssemblyKind =
            rawKind === 'fan' || rawKind === 'door' || rawKind === 'house' ? rawKind : 'car';
          const autoAnimate = Boolean(args.autoAnimate);
          handleBuildModularObject(kind, autoAnimate);
          setActiveTab('edit');
          setLastVoiceCommandSummary(`Built & assembling ${kind} part-by-part`);
          break;
        }
        case 'runBlenderTool': {
          const tool = normalizeBlenderToolId(args.tool);
          const partQuery = typeof args.partQuery === 'string' ? args.partQuery : undefined;
          const arrayCount =
            args.arrayCount !== undefined && Number.isFinite(Number(args.arrayCount))
              ? Number(args.arrayCount)
              : undefined;
          handleRunBlenderTool(tool, { partQuery, arrayCount });
          setActiveTab('edit');
          break;
        }
        case 'addPartAnimation': {
          const instruction =
            typeof args.instruction === 'string' ? args.instruction : 'Animate model';
          const partQuery = typeof args.partQuery === 'string' ? args.partQuery : undefined;
          const animationType =
            typeof args.animationType === 'string' ? args.animationType : undefined;
          const speed =
            args.speed !== undefined && Number.isFinite(Number(args.speed))
              ? Number(args.speed)
              : undefined;
          const resolved = resolveAnimationFromText({
            instruction,
            model: activeModelRef.current,
            selectedPartIds: selectedPartIdsRef.current,
            partQuery,
            animationType,
            speed,
          });
          if (resolved.clearAll) {
            setCustomAnimations({});
          } else {
            setCustomAnimations((prev) => {
              const next = { ...prev };
              for (const spec of resolved.specs) {
                next[spec.partId] = spec;
              }
              return next;
            });
            setAnimationsPlaying(true);
            setActiveBlenderTool('animate');
          }
          setActiveTab('edit');
          setLastVoiceCommandSummary(resolved.summary);
          showNotice('info', resolved.summary);
          break;
        }
        case 'handDrawAction': {
          const action =
            typeof args.action === 'string' ? args.action.trim().toLowerCase() : 'open_studio';
          const shape =
            typeof args.shape === 'string'
              ? (args.shape as HandDrawPrimitiveType)
              : 'box';
          const color = typeof args.color === 'string' ? args.color : undefined;

          if (action === 'close_studio') {
            setHandDrawOpen(false);
            setLastVoiceCommandSummary('Closed Hand Draw 3D Studio');
            showNotice('info', 'Closed Hand Draw 3D Studio.');
          } else if (action === 'open_studio') {
            setHandDrawOpen(true);
            if (args.enableHandCamera) {
              setHandDrawTrackingActive(true);
              if (!handCameraActive) void handleToggleHandCamera();
            }
            setLastVoiceCommandSummary('Opened Hand Draw 3D Studio with XYZ axes');
            showNotice('info', 'Opened Hand Draw 3D Studio with 3D XYZ axes.');
          } else if (action === 'add_line3d') {
            handleSelectDrawTool('line3d', true, color);
            setLastVoiceCommandSummary('Created 3D Blender Tube Line');
          } else if (action === 'add_shape') {
            handleSelectDrawTool(shape, true, color);
            setLastVoiceCommandSummary(`Created 3D ${shape}`);
          } else if (action === 'apply_material_preset') {
            setHandDrawOpen(true);
            const presetId =
              typeof args.materialPreset === 'string'
                ? (args.materialPreset as HandDrawMaterialPresetId)
                : 'carbon_fiber';
            handleApplyMaterialPreset(presetId);
            const spec = getHandDrawMaterialPreset(presetId);
            setLastVoiceCommandSummary(
              spec
                ? `Applied ${spec.label} material preset`
                : 'Reset material preset'
            );
          } else if (action === 'color_selected' && color) {
            setHandDrawOpen(true);
            setDrawColor(color);
            setDrawMaterialPreset('none');
            const targetId =
              selectedDrawnIdsRef.current[selectedDrawnIdsRef.current.length - 1] ??
              drawnObjectsRef.current[drawnObjectsRef.current.length - 1]?.id;
            if (targetId) {
              handleUpdateDrawnObject(targetId, { color, materialPreset: 'none' });
              setLastVoiceCommandSummary(`Recolored drawn 3D shape to ${color}`);
              showNotice('info', `Updated 3D shape color to ${color}.`);
            }
          } else if (action === 'adjust_selected') {
            setHandDrawOpen(true);
            const targetId =
              selectedDrawnIdsRef.current[selectedDrawnIdsRef.current.length - 1] ??
              drawnObjectsRef.current[drawnObjectsRef.current.length - 1]?.id;
            const current = drawnObjectsRef.current.find((o) => o.id === targetId);
            if (current) {
              const sf =
                typeof args.scaleFactor === 'number' && Number.isFinite(args.scaleFactor)
                  ? args.scaleFactor
                  : 1;
              const ox =
                typeof args.offsetX === 'number' && Number.isFinite(args.offsetX)
                  ? args.offsetX
                  : 0;
              const oy =
                typeof args.offsetY === 'number' && Number.isFinite(args.offsetY)
                  ? args.offsetY
                  : 0;
              const ry =
                typeof args.rotateY === 'number' && Number.isFinite(args.rotateY)
                  ? args.rotateY
                  : 0;
              handleUpdateDrawnObject(current.id, {
                position: [
                  current.position[0] + ox,
                  current.position[1] + oy,
                  current.position[2],
                ],
                scale: [
                  Math.max(0.2, current.scale[0] * sf),
                  Math.max(0.06, current.scale[1] * sf),
                  Math.max(0.2, current.scale[2] * sf),
                ],
                rotation: [
                  current.rotation[0],
                  current.rotation[1] + ry,
                  current.rotation[2],
                ],
              });
              setLastVoiceCommandSummary(`Adjusted ${current.name}`);
              showNotice('info', `Adjusted ${current.name}.`);
            }
          } else if (action === 'snap_match') {
            if (Date.now() - lastVoiceSnapAtRef.current < 1600) break;
            lastVoiceSnapAtRef.current = Date.now();
            setHandDrawOpen(true);
            handleSnapMatchDrawn();
            setLastVoiceCommandSummary('Snapped & aligned two 3D objects');
          } else if (action === 'merge_objects') {
            setHandDrawOpen(true);
            handleMergeDrawn();
            setLastVoiceCommandSummary('Matched & merged two 3D objects');
          } else if (action === 'delete_selected') {
            const targetIds =
              selectedDrawnIdsRef.current.length > 0
                ? selectedDrawnIdsRef.current
                : drawnObjectsRef.current.length > 0
                  ? [drawnObjectsRef.current[drawnObjectsRef.current.length - 1].id]
                  : [];
            handleDeleteDrawnIds(targetIds);
            setLastVoiceCommandSummary('Deleted drawn 3D object');
          } else if (action === 'clear_all') {
            handleClearAllDrawn();
            setLastVoiceCommandSummary('Cleared all drawn 3D objects');
          } else if (action === 'toggle_live_camera_bg') {
            const targetState =
              typeof args.enabled === 'boolean' ? args.enabled : !liveCameraBgRef.current;
            void handleToggleLiveCameraBg(targetState);
            setLastVoiceCommandSummary(
              targetState ? 'Live Background Camera ON' : 'Live Background Camera OFF'
            );
          } else if (action === 'undo') {
            handleUndoCommon();
            setLastVoiceCommandSummary('Undid last action');
          } else if (action === 'redo') {
            handleRedoCommon();
            setLastVoiceCommandSummary('Redid last action');
          } else if (action === 'set_wireframe') {
            setHandDrawOpen(true);
            const wf = Boolean(args.wireframe);
            handleToggleRenderWireframe(wf);
            setLastVoiceCommandSummary(wf ? 'Switched to Wireframe mode' : 'Switched to Solid mode');
          } else if (action === 'toggle_axis_snap') {
            setHandDrawOpen(true);
            const nextEnabled =
              typeof args.enabled === 'boolean' ? args.enabled : !axisSnapEnabled;
            setAxisSnapEnabled(nextEnabled);
            setLastVoiceCommandSummary(
              nextEnabled ? 'Axis Snap (X/Y/Z) enabled' : 'Axis Snap disabled'
            );
            showNotice(
              'info',
              nextEnabled
                ? 'Axis Snap ON — drawn lines and shapes align to nearest X, Y, or Z axis.'
                : 'Axis Snap OFF — freeform 3D drawing active.'
            );
          } else if (action === 'set_emissive_intensity') {
            setHandDrawOpen(true);
            const val =
              typeof args.emissiveIntensity === 'number' ? args.emissiveIntensity : 1.8;
            handleDrawEmissiveIntensityChange(val);
            setLastVoiceCommandSummary(`Emissive glow set to ${clampEmissiveIntensity(val).toFixed(2)}×`);
          } else if (action === 'ai_analyze_shape') {
            const p = typeof args.prompt === 'string' ? args.prompt : '';
            if (p) void handleAnalyzeAiShape(p);
            setLastVoiceCommandSummary(`Searching & building 3D "${p}"`);
          } else if (action === 'save_local') {
            setHandDrawOpen(true);
            const includeLab = Boolean(args.includeLabModel) || drawnObjectsRef.current.length === 0;
            const saveName =
              typeof args.saveName === 'string' && args.saveName.trim()
                ? args.saveName.trim()
                : `${activeModelRef.current.name} Local Save`;
            handleSaveLocalModel(saveName, includeLab);
            setLastVoiceCommandSummary(`Saved "${saveName}" locally`);
          }
          break;
        }
      }
    },
    [
      handleGenerateObject,
      handleBuildModularObject,
      handleRunBlenderTool,
      handleSelectPreset,
      handleAiRedesignPart,
      handleUpdateSimulation,
      handleAddComponent,
      handleDuplicatePart,
      handleMirrorPart,
      handleDeletePart,
      handleResetBulkPartOverrides,
      handleUpdateBulkPartOverride,
      handleToggleGravityPhysics,
      handleTriggerCollisionPulse,
      handleResetCollisionMetrics,
      handleUpdateComponentStress,
      handleToggleRigSkeleton,
      handleAutoFixRenderIssues,
      handleCaptureView,
      handleResetAllParts,
      handleToggleHandCamera,
      handleToggleLiveCameraBg,
      handleSelectDrawTool,
      handleUpdateDrawnObject,
      handleDrawEmissiveIntensityChange,
      handleToggleRenderWireframe,
      handleApplyMaterialPreset,
      handleAnalyzeAiShape,
      handleUndoCommon,
      handleRedoCommon,
      handleSnapMatchDrawn,
      handleMergeDrawn,
      handleDeleteDrawnIds,
      handleClearAllDrawn,
      handleSaveLocalModel,
      handCameraActive,
      axisSnapEnabled,
      gravityPhysics,
      componentStress.enabled,
      showNotice,
    ]
  );

  // ---- Unified Backgrounds, Smart Actions, Semantic Merge, Image-to-3D, Open-Source 3D, ECE/PCB, Game Mode, QR Download & Project Tabs ----

  const openDrawerToTab = useCallback((tab: StudioDrawerTab) => {
    setHandDrawOpen(true);
    setRequestedDrawerTab(tab);
    setRequestedDrawerTabNonce((n) => n + 1);
  }, []);

  const handleSelectBackgroundPreset = useCallback(
    (preset: StudioBackgroundPreset) => {
      const cfg = getStudioBackgroundPreset(preset);
      setStudioBackground(cfg);
      setCoordGridVisible(false);
      if (preset === 'live_camera') {
        void handleToggleLiveCameraBg(true);
      } else {
        if (liveCameraBgRef.current) {
          void handleToggleLiveCameraBg(false);
        }
        showNotice('info', `3D Simulation Background: ${cfg.label}`);
      }
    },
    [handleToggleLiveCameraBg, showNotice]
  );

  const handleSelectBackgroundOption = useCallback(
    (option: CanvaBackgroundOptionId) => {
      const stopCam = () => {
        if (liveCameraBgRef.current) {
          void handleToggleLiveCameraBg(false);
        }
      };
      switch (option) {
        case 'clean_void':
          stopCam();
          setCoordGridVisible(false);
          setStudioBackground({
            preset: 'stark_lab',
            label: 'Clean Void',
            skyTop: '#060c1a',
            skyBottom: '#0b1224',
            accentColor: '#38bdf8',
            sceneKind: 'lab',
          });
          showNotice('info', 'Background: Clean Void (no grid).');
          break;
        case 'live_camera':
          setCoordGridVisible(false);
          setStudioBackground(getStudioBackgroundPreset('live_camera'));
          void handleToggleLiveCameraBg(true);
          break;
        case 'grid_blender':
          stopCam();
          setStudioBackground({
            preset: 'stark_lab',
            label: 'Blender Grid',
            skyTop: '#1b1d24',
            skyBottom: '#232630',
            accentColor: '#94a3b8',
            sceneKind: 'lab',
          });
          setCoordGridVisible(true);
          showNotice('info', 'Background: Blender Grid enabled.');
          break;
        case 'grid_cyber':
          stopCam();
          setStudioBackground({
            preset: 'stark_lab',
            label: 'Cyber Neon Grid',
            skyTop: '#031326',
            skyBottom: '#062040',
            accentColor: '#22d3ee',
            sceneKind: 'lab',
          });
          setCoordGridVisible(true);
          showNotice('info', 'Background: Cyber Neon Grid enabled.');
          break;
        case 'space_orbit':
          stopCam();
          setCoordGridVisible(false);
          setStudioBackground(getStudioBackgroundPreset('deep_space'));
          showNotice('info', 'Background: Deep Space Orbit.');
          break;
        case 'space_nebula':
          stopCam();
          setCoordGridVisible(false);
          setStudioBackground({
            preset: 'deep_space',
            label: 'Nebula Void',
            skyTop: '#15082e',
            skyBottom: '#3b0764',
            accentColor: '#f472b6',
            sceneKind: 'space',
          });
          showNotice('info', 'Background: Nebula Void Space.');
          break;
        case 'studio_charcoal':
          stopCam();
          setCoordGridVisible(false);
          setStudioBackground({
            preset: 'stark_lab',
            label: 'Studio Charcoal',
            skyTop: '#14171f',
            skyBottom: '#1e222e',
            accentColor: '#a78bfa',
            sceneKind: 'lab',
          });
          showNotice('info', 'Background: Studio Charcoal.');
          break;
        default:
          stopCam();
          setCoordGridVisible(false);
          setStudioBackground(getStudioBackgroundPreset(option));
          showNotice('info', `Background: ${getStudioBackgroundPreset(option).label}.`);
      }
    },
    [handleToggleLiveCameraBg, showNotice]
  );

  const handleApplyCustomBackgroundPrompt = useCallback(
    (prompt: string) => {
      const cfg = resolveStudioBackgroundFromPrompt(prompt);
      setStudioBackground(cfg);
      if (cfg.preset === 'live_camera') {
        void handleToggleLiveCameraBg(true);
      } else {
        if (liveCameraBgRef.current) {
          void handleToggleLiveCameraBg(false);
        }
        showNotice('info', `Created 3D simulation background: ${cfg.label}`);
      }
    },
    [handleToggleLiveCameraBg, showNotice]
  );

  const handleRunSmartActionMode = useCallback(
    (mode: SmartActionMode, label?: string) => {
      const resolvedLabel =
        label ??
        (mode === 'none'
          ? 'Idle'
          : mode.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()));
      setSmartAction({ mode, speed: 1, label: resolvedLabel });
      if (mode === 'car_drive' && studioBackground.preset === 'stark_lab') {
        const roadBg = getStudioBackgroundPreset('highway_traffic');
        setStudioBackground(roadBg);
      }
      if (mode !== 'none') {
        ambienceRef.current?.playActionTransition('activate');
        showNotice('info', `Live 3D Action active: ${resolvedLabel}`);
      } else {
        showNotice('info', 'Stopped 3D object action.');
      }
    },
    [showNotice, studioBackground.preset]
  );

  const handleRunSmartActionPrompt = useCallback(
    (prompt: string) => {
      const resolved = resolveSmartObjectAction(prompt, activeModelRef.current.name);
      setSmartAction(resolved);
      if (resolved.recommendedBackground) {
        const bg = getStudioBackgroundPreset(resolved.recommendedBackground);
        setStudioBackground(bg);
        if (liveCameraBgRef.current) void handleToggleLiveCameraBg(false);
      }
      ambienceRef.current?.playActionTransition(resolved.mode === 'none' ? 'idle' : 'activate');
      showNotice('info', `Live Action: ${resolved.label}`);
    },
    [handleToggleLiveCameraBg, showNotice]
  );

  const handleSemanticSmartMerge = useCallback(
    (mode: SemanticMergeMode, instruction = '') => {
      const list = drawnObjectsRef.current;
      let idA: string | null = null;
      let idB: string | null = null;
      if (selectedDrawnIdsRef.current.length >= 2) {
        idA = selectedDrawnIdsRef.current[selectedDrawnIdsRef.current.length - 2];
        idB = selectedDrawnIdsRef.current[selectedDrawnIdsRef.current.length - 1];
      } else if (list.length >= 2) {
        idA = list[list.length - 2].id;
        idB = list[list.length - 1].id;
      }
      const objA = list.find((o) => o.id === idA);
      const objB = list.find((o) => o.id === idB);
      if (!objA || !objB) {
        showNotice('info', 'Add or select at least 2 3D objects to run Semantic Smart Merge.');
        return;
      }
      const result = performSemanticSmartMerge(objA, objB, mode, instruction);
      pushDrawnUndoSnapshot(list);
      const nextList = list
        .filter((o) => o.id !== objA.id && o.id !== objB.id)
        .concat(result.mergedObject);
      setDrawnObjects(nextList);
      setSelectedDrawnIds([result.mergedObject.id]);
      ambienceRef.current?.playActionTransition('assembly');
      speakGestureFeedback('object_merged');
      showNotice('info', result.summary);
    },
    [pushDrawnUndoSnapshot, showNotice, speakGestureFeedback]
  );

  const handleExecuteLogicalAssemblyMerge = useCallback(
    (suggestion: LogicalAssemblySuggestion) => {
      const prevList = drawnObjectsRef.current;
      pushDrawnUndoSnapshot(prevList);
      const result = applyLogicalAssemblyMerge({
        suggestion,
        drawnObjects: prevList,
      });
      setDrawnObjects(result.updatedDrawnObjects);
      setSelectedDrawnIds([result.mergedObject.id]);
      setLastSemanticMergeSummary(result.announcementEnglish);
      ambienceRef.current?.playActionTransition('assembly');
      speakGestureFeedback('object_merged');
      showNotice('info', result.announcementEnglish);
    },
    [pushDrawnUndoSnapshot, showNotice, speakGestureFeedback]
  );

  const handleStageCarAndMotorPair = useCallback(() => {
    const prevList = drawnObjectsRef.current;
    pushDrawnUndoSnapshot(prevList);
    const car = createDefaultCarDrawnObject([-0.75, 0.35, 0]);
    const motor = createDefaultMotorDrawnObject([1.25, 0.35, 0.45]);
    const nextList = [...prevList, car, motor];
    setDrawnObjects(nextList);
    setSelectedDrawnIds([car.id]);
    setLastSemanticMergeSummary(null);
    ambienceRef.current?.playActionTransition('scan');
    showNotice(
      'info',
      'Staged Sports Car Chassis and High-Torque Brushless Motor (2.05m offset) for Semantic Scene Inspection.'
    );
  }, [pushDrawnUndoSnapshot, showNotice]);

  const handleStagePcbAndSensorPair = useCallback(() => {
    const prevList = drawnObjectsRef.current;
    pushDrawnUndoSnapshot(prevList);
    const now = Date.now();
    const pcb: DrawnObject3D = {
      id: `drawn-esp32-pcb-${now}`,
      name: 'ESP32 Wi-Fi Controller PCB',
      shape: 'pcbBoard',
      pcbVariant: 'esp32',
      position: [-0.85, 0.35, 0.2],
      rotation: [0, 0, 0],
      scale: [1.1, 0.14, 0.78],
      uniformScale: 1,
      color: '#10b981',
      finish: 'metallic',
      materialPreset: 'none',
      emissiveIntensity: 0.25,
      createdAt: now,
    };
    const sensor: DrawnObject3D = {
      id: `drawn-ultrasonic-sensor-${now + 1}`,
      name: 'Ultrasonic Sensor HC-SR04',
      shape: 'sensorLens',
      position: [0.55, 0.48, 0.35],
      rotation: [0, 0, 0],
      scale: [0.55, 0.32, 0.28],
      uniformScale: 1,
      color: '#38bdf8',
      finish: 'glossy',
      materialPreset: 'none',
      emissiveIntensity: 0.3,
      createdAt: now + 1,
    };
    const nextList = [...prevList, pcb, sensor];
    setDrawnObjects(nextList);
    setSelectedDrawnIds([pcb.id, sensor.id]);
    setLastSemanticMergeSummary(null);
    ambienceRef.current?.playActionTransition('scan');
    showNotice(
      'info',
      'Staged ESP32 Wi-Fi Controller PCB and Ultrasonic Sensor for Semantic Scene Inspection.'
    );
  }, [pushDrawnUndoSnapshot, showNotice]);

  const handleSpawnImageTo3D = useCallback(
    (image3d: ImageTo3DData, title: string, color: string) => {
      const prevList = drawnObjectsRef.current;
      const now = Date.now();
      const created: DrawnObject3D = {
        id: `img3d-${now}-${Math.random().toString(36).slice(2, 6)}`,
        name: title.slice(0, 40) || 'Image 3D Sculpture',
        shape: 'image3d',
        position: [0, 0.45, 0],
        rotation: [0, 0, 0],
        scale: [2.2, 2.2 / Math.max(0.4, Math.min(2.5, image3d.aspectRatio || 1)), 0.42],
        uniformScale: 1,
        color,
        finish: 'glossy',
        materialPreset: 'none',
        holoShader: 'none',
        emissiveIntensity: 0.25,
        wireframe: false,
        image3d,
        createdAt: now,
      };
      pushDrawnUndoSnapshot(prevList);
      setDrawnObjects([...prevList, created]);
      setSelectedDrawnIds([created.id]);
      ambienceRef.current?.playActionTransition('assembly');
      speakGestureFeedback('shape_drawn');
      showNotice('info', `Converted "${created.name}" into 3D mesh on the unified stage.`);
    },
    [pushDrawnUndoSnapshot, showNotice, speakGestureFeedback]
  );

  const handleOpenOpenSource3DModel = useCallback(
    async (item: OpenSource3DModelItem) => {
      setIsLoadingOpenSource3D(true);
      showNotice('info', `Fetching open-source 3D model "${item.name}" from GitHub...`);
      try {
        const res = await fetch(
          `/api/opensource-3d/fetch?url=${encodeURIComponent(item.url)}`
        );
        if (!res.ok) {
          throw new Error(`Open-source download failed (HTTP ${res.status})`);
        }
        const blob = await res.blob();
        const blobUrl = URL.createObjectURL(blob);
        const prevList = drawnObjectsRef.current;
        const now = Date.now();
        const created: DrawnObject3D = {
          id: `oss3d-${now}-${item.id}`,
          name: item.name,
          shape: 'externalModel',
          position: [0, 0.3, 0],
          rotation: [0, 0, 0],
          scale: [1.5, 1.5, 1.5],
          uniformScale: 1,
          color: '#38bdf8',
          finish: 'glossy',
          materialPreset: 'none',
          holoShader: 'none',
          emissiveIntensity: 0.2,
          wireframe: false,
          externalModel: {
            dataUrl: blobUrl,
            format: 'glb',
            fileName: `${item.id}.glb`,
            sourceUrl: item.url,
          },
          createdAt: now,
        };
        pushDrawnUndoSnapshot(prevList);
        setDrawnObjects([...prevList, created]);
        setSelectedDrawnIds([created.id]);
        ambienceRef.current?.playActionTransition('assembly');
        showNotice('info', `Loaded open-source 3D "${item.name}" into unified workspace.`);
      } catch (err) {
        showNotice(
          'error',
          err instanceof Error ? err.message : 'Unable to load open-source 3D model.'
        );
      } finally {
        setIsLoadingOpenSource3D(false);
      }
    },
    [pushDrawnUndoSnapshot, showNotice]
  );

  const handleImportLocal3DModelFile = useCallback(
    (file: File) => {
      const lower = file.name.toLowerCase();
      const format: 'glb' | 'gltf' | 'obj' | 'stl' = lower.endsWith('.obj')
        ? 'obj'
        : lower.endsWith('.stl')
          ? 'stl'
          : lower.endsWith('.gltf')
            ? 'gltf'
            : 'glb';
      const blobUrl = URL.createObjectURL(file);
      const prevList = drawnObjectsRef.current;
      const now = Date.now();
      const created: DrawnObject3D = {
        id: `local3d-${now}`,
        name: file.name.replace(/\.[^.]+$/, '').slice(0, 42) || 'Imported 3D Model',
        shape: 'externalModel',
        position: [0, 0.35, 0],
        rotation: [0, 0, 0],
        scale: [1.5, 1.5, 1.5],
        uniformScale: 1,
        color: '#38bdf8',
        finish: 'glossy',
        materialPreset: 'none',
        holoShader: 'none',
        emissiveIntensity: 0.2,
        wireframe: false,
        externalModel: {
          dataUrl: blobUrl,
          format,
          fileName: file.name,
        },
        createdAt: now,
      };
      pushDrawnUndoSnapshot(prevList);
      setDrawnObjects([...prevList, created]);
      setSelectedDrawnIds([created.id]);
      ambienceRef.current?.playActionTransition('assembly');
      showNotice('info', `Imported "${file.name}" (${format.toUpperCase()}) into 3D canvas.`);
    },
    [pushDrawnUndoSnapshot, showNotice]
  );

  const handleSpawnCircuitObjects = useCallback(
    (objects: DrawnObject3D[], label: string) => {
      const prevList = drawnObjectsRef.current;
      pushDrawnUndoSnapshot(prevList);
      setDrawnObjects([...prevList, ...objects]);
      setSelectedDrawnIds(objects.map((o) => o.id));
      ambienceRef.current?.playActionTransition('assembly');
      showNotice('info', `Built 3D Electronics PCB: ${label} (${objects.length} parts).`);
    },
    [pushDrawnUndoSnapshot, showNotice]
  );

  const handleToggleDesignLock = useCallback(
    (explicit?: boolean) => {
      setDesignLocked((prev) => {
        const next = typeof explicit === 'boolean' ? explicit : !prev;
        showNotice(
          'info',
          next
            ? 'Design locked — elements held stiff in place.'
            : 'Design unlocked — freely rotate, move & use up to 10 fingers.'
        );
        return next;
      });
    },
    [showNotice]
  );

  const handleTogglePenTool = useCallback(
    (explicit?: boolean) => {
      setPenToolActive((prev) => {
        const next = typeof explicit === 'boolean' ? explicit : !prev;
        if (next) {
          setActivePsTool('brush');
          setActiveDrawTool('line3d');
          setPointerDrawArmed(true);
          showNotice('info', 'Pen Tool ON — draw directly over 3D components or Live Camera.');
        } else {
          setActivePsTool('move');
          setPointerDrawArmed(false);
          showNotice('info', 'Pen Tool OFF.');
        }
        return next;
      });
    },
    [showNotice]
  );

  const handleSpawnMegaItem = useCallback(
    (item: MegaCatalogItem, dropWorldPos?: Vec3Tuple | null) => {
      const prevList = drawnObjectsRef.current;
      const now = Date.now();
      const pos: Vec3Tuple = dropWorldPos
        ? [dropWorldPos[0], dropWorldPos[1], dropWorldPos[2]]
        : computeUniqueSpawnPosition(prevList.length);
      const created: DrawnObject3D = {
        id: `mega-${item.id}-${now.toString(36)}`,
        name: item.name,
        shape: item.shape,
        pcbVariant: item.pcbVariant,
        position: pos,
        rotation: item.rotation ? [...item.rotation] : [0, 0, 0],
        scale: [...item.scale],
        uniformScale: 1,
        color: item.color,
        finish: item.finish,
        materialPreset: 'none',
        holoShader: 'none',
        emissiveIntensity: item.finish === 'neon' ? 0.95 : 0.2,
        wireframe: false,
        bendAngleDeg: item.bendAngleDeg,
        cornerDeforms: item.cornerDeforms,
        surfaceText: item.surfaceText,
        surfaceTextColor: item.surfaceText ? '#ffffff' : undefined,
        linePoints:
          item.shape === 'line3d' || item.shape === 'sCurvePipe'
            ? [
                [-0.65, 0, 0],
                [-0.2, 0.16 + ((item.seed ?? 0) % 5) * 0.04, 0.08],
                [0.25, -0.1 - ((item.seed ?? 0) % 4) * 0.03, -0.06],
                [0.65, 0.08, 0],
              ]
            : undefined,
        lineRadius: item.shape === 'line3d' || item.shape === 'sCurvePipe' ? 0.04 : undefined,
        createdAt: now,
      };
      pushDrawnUndoSnapshot(prevList);
      setDrawnObjects([...prevList, created]);
      setSelectedDrawnIds([created.id]);
      // Intentionally do NOT open quickEditOpen on click/drop!
      ambienceRef.current?.playActionTransition('assembly');
      showNotice('info', `Added "${item.name}" at unique position. Drag corner/edge dots to crop, right-click dot to shape.`);
    },
    [pushDrawnUndoSnapshot, showNotice]
  );

  const handleReorderDrawnLayer = useCallback(
    (targetId: string, action: LayerReorderAction) => {
      const prevList = drawnObjectsRef.current;
      const reordered = reorderLayerArray(prevList, targetId, action);
      // Adjust Z positions gently so visual front/back depth matches layer order
      const zStep = 0.22;
      const targetIdx = reordered.findIndex((o) => o.id === targetId);
      const updated = reordered.map((obj, idx) =>
        idx === targetIdx
          ? {
              ...obj,
              position: [
                obj.position[0],
                obj.position[1],
                Number(
                  Math.max(
                    -2.5,
                    Math.min(
                      2.5,
                      action === 'front'
                        ? Math.max(obj.position[2] + zStep * 2, 0.9)
                        : action === 'back'
                          ? Math.min(obj.position[2] - zStep * 2, -0.9)
                          : action === 'forward'
                            ? obj.position[2] + zStep
                            : obj.position[2] - zStep
                    )
                  ).toFixed(2)
                ),
              ] as Vec3Tuple,
            }
          : obj
      );
      pushDrawnUndoSnapshot(prevList);
      setDrawnObjects(updated);
      showNotice('info', `Layer moved ${action === 'front' ? 'to Front' : action === 'back' ? 'to Back' : action === 'forward' ? 'Forward' : 'Backward'}.`);
    },
    [pushDrawnUndoSnapshot, showNotice]
  );

  const handleApplyMegaColor = useCallback(
    (hex: string, label: string, hitDrawnId?: string | null, hitPartId?: string | null) => {
      setDrawColor(hex);
      setDrawMaterialPreset('none');
      const targetDrawn =
        hitDrawnId ?? selectedDrawnIdsRef.current[selectedDrawnIdsRef.current.length - 1] ?? null;
      if (targetDrawn) {
        handleUpdateDrawnObject(targetDrawn, { color: hex });
        showNotice('info', `Applied color ${label} (${hex}).`);
        return;
      }
      const targetPart = hitPartId ?? selectedPartIdRef.current;
      if (targetPart) {
        handleUpdatePartOverride(targetPart, { color: hex });
        showNotice('info', `Painted part with ${label} (${hex}).`);
        return;
      }
      activeModelRef.current.parts.forEach((p) => {
        handleUpdatePartOverride(p.id, { color: hex });
      });
      showNotice('info', `Applied ${label} (${hex}) to active design.`);
    },
    [handleUpdateDrawnObject, handleUpdatePartOverride, showNotice]
  );

  const handleApplyMegaColorMerge = useCallback(
    (
      hexA: string,
      hexB: string,
      ratio: number,
      label: string,
      hitDrawnId?: string | null,
      hitPartId?: string | null
    ) => {
      const merged = blendTwoHexColors(hexA, hexB, ratio);
      setDrawColor(merged);
      setDrawMaterialPreset('none');
      const targetDrawn =
        hitDrawnId ?? selectedDrawnIdsRef.current[selectedDrawnIdsRef.current.length - 1] ?? null;
      if (targetDrawn) {
        handleUpdateDrawnObject(targetDrawn, {
          color: merged,
          finish: 'glossy',
          emissiveIntensity: 0.45,
        });
        showNotice('info', `Merged ${label} (${hexA} + ${hexB} → ${merged}).`);
        return;
      }
      const targetPart = hitPartId ?? selectedPartIdRef.current;
      if (targetPart) {
        handleUpdatePartOverride(targetPart, {
          color: merged,
          emissive: hexB,
          emissiveIntensity: 0.55,
        });
        showNotice('info', `Merged ${label} onto part (${merged}).`);
        return;
      }
      activeModelRef.current.parts.forEach((p, idx) => {
        const partMix = blendTwoHexColors(hexA, hexB, idx / Math.max(1, activeModelRef.current.parts.length - 1));
        handleUpdatePartOverride(p.id, { color: partMix });
      });
      showNotice('info', `Merged gradient ${label} (${hexA} → ${hexB}) across model.`);
    },
    [handleUpdateDrawnObject, handleUpdatePartOverride, showNotice]
  );

  const handleApplyMegaAnimation = useCallback(
    (preset: MegaAnimationPreset, hitPartId?: string | null) => {
      const targetParts = hitPartId
        ? activeModelRef.current.parts.filter((p) => p.id === hitPartId)
        : selectedPartIdRef.current
          ? activeModelRef.current.parts.filter((p) => p.id === selectedPartIdRef.current)
          : activeModelRef.current.parts.slice(0, Math.min(4, activeModelRef.current.parts.length));
      setCustomAnimations((prev) => {
        const next = { ...prev };
        targetParts.forEach((p) => {
          next[p.id] = {
            partId: p.id,
            type: preset.animType,
            speed: preset.speed,
            amplitude: preset.amplitude,
            active: true,
            label: preset.name,
          };
        });
        return next;
      });
      if (designLocked) setDesignLocked(false);
      setAnimationsPlaying(true);
      showNotice('info', `Playing "${preset.name}" (${preset.speed.toFixed(1)}x ${preset.loopMode}).`);
    },
    [designLocked, showNotice]
  );

  const handleRunMegaCodeBuild = useCallback(
    (rawCode: string) => {
      const parsed = parseComponentCodeInput(rawCode);
      if (parsed.objects.length > 0) {
        const prevList = drawnObjectsRef.current;
        pushDrawnUndoSnapshot(prevList);
        setDrawnObjects([...prevList, ...parsed.objects]);
        setSelectedDrawnIds(parsed.objects.map((o) => o.id));
      }
      if (parsed.colorsMerged) {
        handleApplyMegaColorMerge(parsed.colorsMerged[0], parsed.colorsMerged[1], 0.5, 'Code Merge');
      }
      if (parsed.animType) {
        const firstPart = activeModelRef.current.parts[0];
        if (firstPart) {
          setCustomAnimations((prev) => ({
            ...prev,
            [firstPart.id]: {
              partId: firstPart.id,
              type: parsed.animType!,
              speed: 1.2,
              amplitude: 0.35,
              active: true,
              label: 'Code Anim',
            },
          }));
          setAnimationsPlaying(true);
        }
      }
      ambienceRef.current?.playActionTransition('assembly');
      showNotice(
        'info',
        parsed.logs[0] ?? `Executed code builder (${parsed.objects.length} objects created).`
      );
    },
    [handleApplyMegaColorMerge, pushDrawnUndoSnapshot, showNotice]
  );

  const handleBuildAiPcb = useCallback(
    (built: AiPcbBuildOutput) => {
      const prevList = drawnObjectsRef.current;
      pushDrawnUndoSnapshot(prevList);
      setDrawnObjects([...prevList, ...built.objects]);
      setSelectedDrawnIds(built.objects.map((o) => o.id));
      ambienceRef.current?.playActionTransition('assembly');
      showNotice('info', `AI PCB Built: ${built.title} (${built.objects.length} parts).`);
    },
    [pushDrawnUndoSnapshot, showNotice]
  );

  const handleSpawnSingleEcePart = useCallback(
    (item: EceComponentItem) => {
      const prevList = drawnObjectsRef.current;
      const now = Date.now();
      const offsetX = ((prevList.length % 5) - 2) * 0.55;
      const offsetZ = (Math.floor(prevList.length / 5) % 3) * 0.55;
      const created: DrawnObject3D = {
        id: `ece-${now}-${item.id}`,
        name: `${item.partNumber} [${item.pins[0] ?? 'GPIO2'}]`,
        shape: item.shape3d,
        position: [offsetX, 0.42, offsetZ],
        rotation: [0, 0, 0],
        scale: [...item.scale] as Vec3Tuple,
        uniformScale: 1,
        color: item.color,
        finish: item.shape3d === 'ledDiode' ? 'neon' : 'metallic',
        materialPreset: 'none',
        holoShader: 'none',
        emissiveIntensity: item.shape3d === 'ledDiode' ? 1.4 : 0.3,
        wireframe: false,
        createdAt: now,
      };
      pushDrawnUndoSnapshot(prevList);
      setDrawnObjects([...prevList, created]);
      setSelectedDrawnIds([created.id]);
      ambienceRef.current?.playMaterialEdit(prevList.length, prevList.length + 1);
      showNotice('info', `Added ${item.partNumber} (${item.subCategory}) to 3D PCB.`);
    },
    [pushDrawnUndoSnapshot, showNotice]
  );

  const handleSetElectronicsPinStates = useCallback((pinStates: Record<string, boolean>) => {
    engineRef.current?.setElectronicsPinStates(pinStates);
  }, []);

  const handleAutoFixBug = useCallback(
    (fixId: string) => {
      const prevList = drawnObjectsRef.current;
      if (fixId === 'fix_zero_scale') {
        pushDrawnUndoSnapshot(prevList);
        const fixed = prevList.map((o) => ({
          ...o,
          scale: [
            Math.max(0.15, o.scale[0]),
            Math.max(0.15, o.scale[1]),
            Math.max(0.15, o.scale[2]),
          ] as Vec3Tuple,
        }));
        setDrawnObjects(fixed);
        showNotice('info', 'Auto-Fixed degenerate 3D object scales across the scene.');
        return;
      }
      if (fixId === 'add_resistor' || fixId === 'add_capacitor') {
        const spec = ELECTRONICS_COMPONENTS_CATALOG.find(
          (c) => c.id === (fixId === 'add_resistor' ? 'resistor_220' : 'capacitor_100uf')
        );
        if (spec) {
          const now = Date.now();
          const created: DrawnObject3D = {
            id: `autofix-${now}`,
            name: `${spec.shortName} (Auto-Fix)`,
            shape: spec.shape3d,
            position: [0.45, 0.35, 0.25],
            rotation: [0, 0, 0],
            scale: [...spec.scale] as Vec3Tuple,
            uniformScale: 1,
            color: spec.color,
            finish: 'metallic',
            materialPreset: 'none',
            holoShader: 'none',
            emissiveIntensity: 0.25,
            wireframe: false,
            createdAt: now,
          };
          pushDrawnUndoSnapshot(prevList);
          setDrawnObjects([...prevList, created]);
          showNotice('info', `Auto-Fixed circuit by adding ${spec.name}.`);
          return;
        }
      }
      handleAutoFixRenderIssues();
    },
    [handleAutoFixRenderIssues, pushDrawnUndoSnapshot, showNotice]
  );

  const handleApplyUpgradeProposal = useCallback(
    (proposal: DesignUpgradeProposal) => {
      const prevList = drawnObjectsRef.current;
      const now = Date.now();
      const added: DrawnObject3D[] = proposal.componentsToAdd.map((cid, idx) => {
        const spec = ELECTRONICS_COMPONENTS_CATALOG.find((c) => c.id === cid);
        return {
          id: `upgrade-${now}-${idx}-${cid}`,
          name: spec?.name ?? cid,
          shape: spec?.shape3d ?? 'microchipIc',
          position: [0.75 + idx * 0.45, 0.45, -0.45],
          rotation: [0, 0, 0],
          scale: spec ? ([...spec.scale] as Vec3Tuple) : [0.5, 0.3, 0.5],
          uniformScale: 1,
          color: spec?.color ?? '#38bdf8',
          finish: 'metallic',
          materialPreset: 'none',
          holoShader: 'none',
          emissiveIntensity: 0.35,
          wireframe: false,
          createdAt: now + idx,
        };
      });
      if (added.length > 0) {
        pushDrawnUndoSnapshot(prevList);
        setDrawnObjects([...prevList, ...added]);
      }
      showNotice('info', `Applied AI Upgrade: ${proposal.title}`);
    },
    [pushDrawnUndoSnapshot, showNotice]
  );

  // Persistent Online ECE Store & User Saved 3D Library Handlers
  const handleSpawnLibraryItem = useCallback(
    (item: OnlineEceComponentItem) => {
      const prevList = drawnObjectsRef.current;
      const obj = convertLibraryItemToDrawnObject(item, prevList.length);
      pushDrawnUndoSnapshot(prevList);
      setDrawnObjects([...prevList, obj]);
      setSelectedDrawnIds([obj.id]);
      ambienceRef.current?.playActionTransition('assembly');
      showNotice('info', `Loaded "${item.name}" from Saved Library into 3D space.`);
    },
    [pushDrawnUndoSnapshot, showNotice]
  );

  const handleDownloadOnlineComponent = useCallback(
    async (item: OnlineEceComponentItem) => {
      try {
        const res = await fetch('/api/ece-online/download', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: item.id, item }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          item?: OnlineEceComponentItem;
        };
        const downloaded = json.item ?? item;
        setCustomComponentLibrary((prev) =>
          upsertCustomComponentInLibrary(prev, downloaded)
        );
        handleSpawnLibraryItem(downloaded);
        showNotice(
          'info',
          `Downloaded "${downloaded.name}" & saved to your persistent library!`
        );
      } catch {
        setCustomComponentLibrary((prev) => upsertCustomComponentInLibrary(prev, item));
        handleSpawnLibraryItem(item);
      }
    },
    [handleSpawnLibraryItem, showNotice]
  );

  const handleSaveSelectedObjectToLibrary = useCallback(
    (explicitObj?: DrawnObject3D) => {
      const selId = selectedDrawnIdsRef.current[selectedDrawnIdsRef.current.length - 1];
      const target =
        explicitObj ??
        drawnObjectsRef.current.find((o) => o.id === selId) ??
        drawnObjectsRef.current[drawnObjectsRef.current.length - 1];
      if (!target) {
        showNotice('info', 'Select or create a 3D object first to save it into Library.');
        return;
      }
      const libItem = convertDrawnObjectToLibraryItem(target);
      setCustomComponentLibrary((prev) => upsertCustomComponentInLibrary(prev, libItem));
      showNotice('info', `Saved "${target.name}" into your persistent 3D Library.`);
    },
    [showNotice]
  );

  const handleSpawnScannedObject = useCallback(
    (obj: DrawnObject3D) => {
      const prevList = drawnObjectsRef.current;
      pushDrawnUndoSnapshot(prevList);
      setDrawnObjects([...prevList, obj]);
      setSelectedDrawnIds([obj.id]);
      setHandDrawOpen(true);
      const libItem = convertDrawnObjectToLibraryItem(obj);
      setCustomComponentLibrary((prev) => upsertCustomComponentInLibrary(prev, libItem));
      ambienceRef.current?.playActionTransition('assembly');
      speakGestureFeedback('shape_drawn');
      showNotice(
        'info',
        `3D Scanned "${obj.name}" printed in multi-grid wireframe & saved to library!`
      );
    },
    [pushDrawnUndoSnapshot, showNotice, speakGestureFeedback]
  );

  const handleCreateLive3DModel = useCallback(
    (model: BlueprintModel, animateBuild = true) => {
      pendingAssemblyReplayRef.current = animateBuild;
      setCustomModels((prev) => ({ ...prev, [model.id]: model }));
      setActiveModel(model);
      setPartOverrides({});
      setSelectedPartIds([]);
      setSelectedDrawnIds([]);
      setExplodeLevel(0);
      setActiveAction('idle');
      setGravityPhysics(false);
      setSimulationConfig({ ...DEFAULT_SIMULATION_CONFIG });
      setComponentStress((prev) => ({ ...prev, enabled: false }));
      setCustomAnimations({});
      ambienceRef.current?.playModelSwitch(computeModelComplexity(model).score);
      speakGestureFeedback('shape_drawn');
      voiceClientRef.current?.sendContextUpdate(
        `Created Live 3D model "${model.name}" from camera capture (${model.parts.length} parts).`
      );
      showNotice(
        'info',
        `Live 3D created "${model.name}" (${model.parts.length} parts) in your 3D workspace!`
      );
    },
    [showNotice, speakGestureFeedback]
  );

  // Mobile QR 3D Object Download Handler
  const handleOpenQrDownload = useCallback(async () => {
    setQrModalOpen(true);
    setQrLoading(true);
    setQrError(null);
    const title = activeModelRef.current.name || 'Stark 3D Design';
    setQrTitle(title);

    try {
      const engine = engineRef.current;
      if (!engine) throw new Error('3D viewport not ready yet.');
      const glbBlob = await engine.exportCombinedSceneGlbBlob();
      const reader = new FileReader();
      const dataUrl = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to encode 3D GLB file.'));
        reader.readAsDataURL(glbBlob);
      });

      const res = await fetch('/api/share-model', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ glbBase64: dataUrl, title }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        fileName?: string;
        sizeBytes?: number;
        pageUrl?: string;
        downloadUrl?: string;
        error?: string;
      };
      if (!res.ok || !json.pageUrl) {
        throw new Error(json.error || 'Failed to package QR 3D download link.');
      }
      setQrFileName(json.fileName ?? 'stark-model.glb');
      setQrSizeBytes(json.sizeBytes ?? glbBlob.size);
      setQrPageUrl(json.pageUrl);
      setQrDownloadUrl(json.downloadUrl ?? null);
    } catch (err) {
      setQrError(err instanceof Error ? err.message : 'Unable to create mobile QR download.');
    } finally {
      setQrLoading(false);
    }
  }, []);

  // Video Generator / Canvas Stream Recorder (.WEBM)
  const handleToggleRecordVideo = useCallback(() => {
    if (isRecordingVideo) {
      mediaRecorderRef.current?.stop();
      if (recordTimerRef.current !== null) {
        window.clearInterval(recordTimerRef.current);
        recordTimerRef.current = null;
      }
      setIsRecordingVideo(false);
      showNotice('info', 'Stopped 3D simulation recording — Save .WEBM ready!');
      return;
    }

    const canvas = engineRef.current?.getCanvasElement();
    if (!canvas || typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      showNotice('error', 'Video recording requires MediaRecorder canvas support in this browser.');
      return;
    }

    try {
      const stream = canvas.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      const recorder = new MediaRecorder(stream, { mimeType });
      recordedChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        setLastRecordedVideoUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
      };
      recorder.start(250);
      mediaRecorderRef.current = recorder;
      setRecordingSeconds(0);
      setIsRecordingVideo(true);
      recordTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
      showNotice('info', 'Recording live 3D simulation video...');
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error ? err.message : 'Could not start 3D video recording.'
      );
    }
  }, [isRecordingVideo, showNotice]);

  // Multi-Tab 3D Project Workspace Handlers
  const handleSelectProjectTab = useCallback(
    (nextId: string) => {
      if (nextId === activeProjectTabId) return;
      const prevTabs = projectTabsRef.current;
      const saved = prevTabs.map((t) =>
        t.id === activeProjectTabId
          ? {
              ...t,
              title: `${t.title.split('·')[0].trim()} · ${activeModelRef.current.name.slice(0, 28)}`,
              activeModel: activeModelRef.current,
              partOverrides: partOverridesRef.current,
              drawnObjects: drawnObjectsRef.current,
              customAnimations,
              studioBackground,
            }
          : t
      );
      setProjectTabs(saved);
      const target = saved.find((t) => t.id === nextId);
      if (target) {
        partOverridesRef.current = target.partOverrides;
        setActiveModel(target.activeModel);
        setPartOverrides(target.partOverrides);
        setDrawnObjects(target.drawnObjects);
        setCustomAnimations(target.customAnimations);
        setStudioBackground(target.studioBackground);
        setSelectedDrawnIds([]);
        setSelectedPartId(null);
      }
      setActiveProjectTabId(nextId);
    },
    [activeProjectTabId, customAnimations, setSelectedPartId, studioBackground]
  );

  const handleCreateProjectTab = useCallback(() => {
    const nextIdx = projectTabs.length + 1;
    const newId = `proj-${Date.now()}`;
    const emptyModel = createEmptyWorkspaceBlueprintModel(nextIdx);
    const freshTab: ProjectTabRecord = {
      id: newId,
      title: `Project ${nextIdx} · Empty Canvas`,
      activeModel: emptyModel,
      partOverrides: {},
      drawnObjects: [],
      customAnimations: {},
      studioBackground: getStudioBackgroundPreset('stark_lab'),
    };
    setProjectTabs((prev) => [
      ...prev.map((t) =>
        t.id === activeProjectTabId
          ? {
              ...t,
              activeModel: activeModelRef.current,
              partOverrides: partOverridesRef.current,
              drawnObjects: drawnObjectsRef.current,
              customAnimations,
              studioBackground,
            }
          : t
      ),
      freshTab,
    ]);
    setActiveProjectTabId(newId);
    setActiveModel(freshTab.activeModel);
    setPartOverrides({});
    setDrawnObjects([]);
    setCustomAnimations({});
    setStudioBackground(freshTab.studioBackground);
    setSelectedDrawnIds([]);
    setSelectedPartId(null);
    if (cloudUser && cloudUser.emailVerified && cloudHydratedRef.current) {
      knownCloudIdsRef.current.add(newId);
      setCloudSyncStatus('saving');
      void saveCloudProjectTab(
        cloudUser.uid,
        {
          id: newId,
          title: freshTab.title,
          modelId: freshTab.activeModel.id,
          modelName: freshTab.activeModel.name,
          orderIndex: nextIdx - 1,
          drawnObjects: [],
          partOverrides: {},
          studioBackground: freshTab.studioBackground,
        },
        true
      )
        .then(() => setCloudSyncStatus('saved'))
        .catch(() => setCloudSyncStatus('error'));
    }
    showNotice('info', `Opened empty 3D project tab "${freshTab.title}" with 0 objects.`);
  }, [activeProjectTabId, cloudUser, customAnimations, projectTabs.length, setSelectedPartId, showNotice, studioBackground]);
  handleCreateProjectTabRef.current = handleCreateProjectTab;

  const handleCloseProjectTab = useCallback(
    (tabId: string) => {
      if (projectTabs.length <= 1) return;
      const remaining = projectTabs.filter((t) => t.id !== tabId);
      setProjectTabs(remaining);
      if (tabId === activeProjectTabId && remaining[0]) {
        const next = remaining[0];
        setActiveProjectTabId(next.id);
        setActiveModel(next.activeModel);
        setPartOverrides(next.partOverrides);
        setDrawnObjects(next.drawnObjects);
        setCustomAnimations(next.customAnimations);
        setStudioBackground(next.studioBackground);
      }
      if (cloudUser && cloudUser.emailVerified && knownCloudIdsRef.current.has(tabId)) {
        knownCloudIdsRef.current.delete(tabId);
        void deleteCloudProjectTab(cloudUser.uid, tabId).catch(() => {
          setCloudSyncStatus('error');
        });
      }
    },
    [activeProjectTabId, cloudUser, projectTabs]
  );

  // Firebase Cloud Sign-In / Out & Multi-Tab Sync
  const handleCloudSignIn = useCallback(async () => {
    try {
      await signInWithGoogleCloud();
      showNotice('info', 'Signed in to cloud project storage.');
    } catch {
      showNotice('error', 'Google sign-in was cancelled or blocked.');
    }
  }, [showNotice]);

  const handleCloudSignOut = useCallback(async () => {
    try {
      await signOutFromCloud();
      cloudHydratedRef.current = false;
      knownCloudIdsRef.current.clear();
      lastSavedCloudSigRef.current = '';
      setCloudSyncStatus('idle');
      showNotice('info', 'Signed out of cloud storage.');
    } catch {
      showNotice('error', 'Could not sign out right now.');
    }
  }, [showNotice]);

  useEffect(() => {
    if (!cloudAuthReady) return;
    if (!cloudUser || !cloudUser.emailVerified) {
      cloudHydratedRef.current = false;
      knownCloudIdsRef.current.clear();
      setCloudSyncStatus('idle');
      return;
    }
    let cancelled = false;
    setCloudSyncStatus('loading');
    void fetchUserCloudProjects(cloudUser.uid)
      .then((remoteTabs) => {
        if (cancelled) return;
        if (remoteTabs.length > 0) {
          knownCloudIdsRef.current = new Set(remoteTabs.map((r) => r.id));
          const hydrated: ProjectTabRecord[] = remoteTabs.map((r, idx) => ({
            id: r.id,
            title: r.title,
            activeModel:
              getPresetModelById(r.modelId) ??
              (r.modelId.startsWith('empty-')
                ? createEmptyWorkspaceBlueprintModel(idx + 1)
                : PRESET_MODELS[0]),
            partOverrides: r.partOverrides,
            drawnObjects: r.drawnObjects,
            customAnimations: {},
            studioBackground: r.studioBackground,
          }));
          setProjectTabs(hydrated);
          const first = hydrated[0]!;
          setActiveProjectTabId(first.id);
          partOverridesRef.current = first.partOverrides;
          setActiveModel(first.activeModel);
          setPartOverrides(first.partOverrides);
          setDrawnObjects(first.drawnObjects);
          setStudioBackground(first.studioBackground);
          setSelectedDrawnIds([]);
          setSelectedPartId(null);
          lastSavedCloudSigRef.current = JSON.stringify({
            id: first.id,
            title: first.title,
            modelId: first.activeModel.id,
            drawnObjects: first.drawnObjects,
            partOverrides: first.partOverrides,
            studioBackground: first.studioBackground,
          });
          showNotice('info', `Loaded ${hydrated.length} cloud project tab${hydrated.length === 1 ? '' : 's'}.`);
        } else {
          // First-time sign-in: seed current active tab as the user's first cloud doc
          const cur = projectTabsRef.current[0];
          if (cur) {
            knownCloudIdsRef.current.add(cur.id);
            void saveCloudProjectTab(
              cloudUser.uid,
              {
                id: cur.id,
                title: cur.title,
                modelId: activeModelRef.current.id,
                modelName: activeModelRef.current.name,
                orderIndex: 0,
                drawnObjects: drawnObjectsRef.current,
                partOverrides: partOverridesRef.current,
                studioBackground: studioBackgroundRef.current,
              },
              true
            ).catch(() => setCloudSyncStatus('error'));
          }
        }
        cloudHydratedRef.current = true;
        setCloudSyncStatus('saved');
      })
      .catch(() => {
        if (!cancelled) setCloudSyncStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [cloudAuthReady, cloudUser, setSelectedPartId, showNotice]);

  useEffect(() => {
    if (!cloudUser || !cloudUser.emailVerified || !cloudHydratedRef.current) return;
    const activeTab = projectTabs.find((t) => t.id === activeProjectTabId);
    if (!activeTab) return;
    const orderIndex = Math.max(
      0,
      projectTabs.findIndex((t) => t.id === activeProjectTabId)
    );
    const sig = JSON.stringify({
      id: activeTab.id,
      title: activeTab.title,
      modelId: activeModel.id,
      drawnObjects,
      partOverrides,
      studioBackground,
    });
    if (sig === lastSavedCloudSigRef.current) return;

    if (cloudSaveTimerRef.current !== null) {
      window.clearTimeout(cloudSaveTimerRef.current);
    }
    cloudSaveTimerRef.current = window.setTimeout(() => {
      cloudSaveTimerRef.current = null;
      const isNew = !knownCloudIdsRef.current.has(activeTab.id);
      knownCloudIdsRef.current.add(activeTab.id);
      setCloudSyncStatus('saving');
      void saveCloudProjectTab(
        cloudUser.uid,
        {
          id: activeTab.id,
          title: activeTab.title,
          modelId: activeModel.id,
          modelName: activeModel.name,
          orderIndex,
          drawnObjects,
          partOverrides,
          studioBackground,
        },
        isNew
      )
        .then(() => {
          lastSavedCloudSigRef.current = sig;
          setCloudSyncStatus('saved');
        })
        .catch(() => {
          setCloudSyncStatus('error');
        });
    }, 1600);

    return () => {
      if (cloudSaveTimerRef.current !== null) {
        window.clearTimeout(cloudSaveTimerRef.current);
        cloudSaveTimerRef.current = null;
      }
    };
  }, [
    activeModel.id,
    activeModel.name,
    activeProjectTabId,
    cloudUser,
    drawnObjects,
    partOverrides,
    projectTabs,
    studioBackground,
  ]);

  const projectTabSummaries: ProjectTabSummary[] = useMemo(
    () =>
      projectTabs.map((t) => ({
        id: t.id,
        title: t.id === activeProjectTabId ? `${t.title.split('·')[0].trim()} · ${activeModel.name.slice(0, 28)}` : t.title,
        objectCount:
          t.id === activeProjectTabId
            ? activeModel.parts.length + drawnObjects.length
            : t.activeModel.parts.length + t.drawnObjects.length,
      })),
    [projectTabs, activeProjectTabId, activeModel.name, activeModel.parts.length, drawnObjects.length]
  );

  const appendBlenderScriptLog = useCallback((label: string, code: string) => {
    const now = new Date();
    const timestamp = now.toTimeString().slice(0, 8);
    setBlenderScriptLog((prev) => [
      ...prev.slice(-39),
      {
        id: `bpy-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        timestamp,
        label,
        code,
      },
    ]);
  }, []);

  const handleBlenderSpawnObject = useCallback(
    (creationId: BlenderObjectCreationId, color?: string) => {
      const prevList = drawnObjectsRef.current;
      const obj = buildBlenderObject3D(creationId, prevList, color ? { color } : undefined);
      pushDrawnUndoSnapshot(prevList);
      setDrawnObjects([...prevList, obj]);
      setSelectedDrawnIds([obj.id]);
      const spec = BLENDER_OBJECT_CREATIONS.find((c) => c.id === creationId);
      if (spec) appendBlenderScriptLog(`Add ${spec.name}`, spec.bpy);
      showNotice('info', `Created Blender ${obj.name}.`);
      return obj;
    },
    [appendBlenderScriptLog, pushDrawnUndoSnapshot, showNotice]
  );

  const handleBlenderSpawnFurniture = useCallback(
    (kind: 'chair' | 'table') => {
      const prevList = drawnObjectsRef.current;
      const obj =
        kind === 'chair'
          ? buildBlenderChairObject(prevList)
          : buildBlenderTableObject(prevList);
      pushDrawnUndoSnapshot(prevList);
      setDrawnObjects([...prevList, obj]);
      setSelectedDrawnIds([obj.id]);
      appendBlenderScriptLog(
        kind === 'chair' ? 'Create 3D Chair' : 'Convert Cube to 3D Table',
        kind === 'chair'
          ? 'bpy.ops.mesh.primitive_cube_add(size=0.92, location=(0, 0, 0.5)) # Chair assembly'
          : 'bpy.ops.mesh.primitive_cube_add(size=1.9, location=(0, 0, 0.8)) # Table assembly'
      );
      showNotice('info', `Built ${obj.name} in the 3D scene.`);
      return obj;
    },
    [appendBlenderScriptLog, pushDrawnUndoSnapshot, showNotice]
  );

  const handleBlenderAddModifier = useCallback(
    (modifierId: BlenderModifierId) => {
      const spec = BLENDER_MODIFIERS_CATALOG.find((m) => m.id === modifierId);
      if (!spec) return;
      const targetId =
        selectedDrawnIdsRef.current[selectedDrawnIdsRef.current.length - 1] ??
        drawnObjectsRef.current[drawnObjectsRef.current.length - 1]?.id;
      if (targetId) {
        const uid = `mod-${modifierId}-${Date.now().toString(36)}`;
        setBlenderAppliedModifiers((prev) => ({
          ...prev,
          [targetId]: [
            ...(prev[targetId] ?? []),
            {
              uid,
              modifierId,
              name: spec.name,
              enabled: true,
              strength: spec.defaultStrength,
            },
          ],
        }));

        const targetObj = drawnObjectsRef.current.find((o) => o.id === targetId);
        if (targetObj) {
          if (modifierId === 'wireframe') {
            handleUpdateDrawnObject(targetId, { wireframe: !targetObj.wireframe });
          } else if (modifierId === 'bevel' || modifierId === 'subdivision_surface' || modifierId === 'multiresolution') {
            handleUpdateDrawnObject(targetId, { finish: 'glossy' });
          } else if (modifierId === 'solidify') {
            handleUpdateDrawnObject(targetId, {
              scale: [targetObj.scale[0] * 1.08, targetObj.scale[1] * 1.08, targetObj.scale[2] * 1.08],
            });
          } else if (modifierId === 'lattice' || modifierId === 'displace') {
            handleUpdateDrawnObject(targetId, {
              bendAngleDeg: (targetObj.bendAngleDeg ?? 0) + 25,
              bendAxis: 'y',
            });
          } else if (modifierId === 'array') {
            const copyOffset = 1.25;
            const prevList = drawnObjectsRef.current;
            const clone1: DrawnObject3D = {
              ...targetObj,
              id: `${targetObj.id}-arr-${Date.now().toString(36)}`,
              name: `${targetObj.name} Array`,
              position: [targetObj.position[0] + copyOffset, targetObj.position[1], targetObj.position[2]],
              createdAt: Date.now(),
            };
            pushDrawnUndoSnapshot(prevList);
            setDrawnObjects([...prevList, clone1]);
          } else if (modifierId === 'mirror') {
            const prevList = drawnObjectsRef.current;
            const mirrored: DrawnObject3D = {
              ...targetObj,
              id: `${targetObj.id}-mir-${Date.now().toString(36)}`,
              name: `${targetObj.name} Mirror`,
              position: [-targetObj.position[0] || -1.2, targetObj.position[1], targetObj.position[2]],
              rotation: [targetObj.rotation[0], -targetObj.rotation[1], targetObj.rotation[2]],
              createdAt: Date.now(),
            };
            pushDrawnUndoSnapshot(prevList);
            setDrawnObjects([...prevList, mirrored]);
          }
        }
      } else {
        // Fallback to active blueprint model modifier
        if (modifierId === 'bevel') handleRunBlenderTool('bevel');
        else if (modifierId === 'subdivision_surface') handleRunBlenderTool('subdivide');
        else if (modifierId === 'mirror') handleRunBlenderTool('mirror');
        else if (modifierId === 'array') handleRunBlenderTool('array');
        else if (modifierId === 'wireframe') handleRunBlenderTool('wireframe');
      }
      appendBlenderScriptLog(`Modifier: ${spec.name}`, spec.bpy);
      showNotice('info', `Applied ${spec.name} modifier.`);
    },
    [appendBlenderScriptLog, handleRunBlenderTool, handleUpdateDrawnObject, pushDrawnUndoSnapshot, showNotice]
  );

  const handleBlenderExecuteAction = useCallback(
    (action: BlenderCatalogActionKind, label: string, bpy: string) => {
      const targetId =
        selectedDrawnIdsRef.current[selectedDrawnIdsRef.current.length - 1] ??
        drawnObjectsRef.current[drawnObjectsRef.current.length - 1]?.id;
      const targetObj = targetId
        ? drawnObjectsRef.current.find((o) => o.id === targetId) ?? null
        : null;

      switch (action.type) {
        case 'spawn_object':
          handleBlenderSpawnObject(action.creationId);
          return;
        case 'blender_tool':
          handleRunBlenderTool(action.toolId);
          break;
        case 'modifier':
          handleBlenderAddModifier(action.modifierId);
          return;
        case 'workspace': {
          const ws = BLENDER_WORKSPACES.find((w) => w.id === action.workspaceId);
          if (ws) {
            setBlenderWorkspace(ws.id);
            setBlenderMode(ws.interactionMode);
            setRenderMode(ws.renderMode);
            setRigSkeletonEnabled(ws.showRig);
            handleToggleRenderWireframe(ws.showWireframe);
            showNotice('info', `Switched to Blender ${ws.name} workspace.`);
          }
          break;
        }
        case 'mode':
          setBlenderMode(action.mode);
          showNotice('info', `Switched to ${action.mode.replace('_', ' ')} mode.`);
          break;
        case 'select_mode':
          setBlenderMode('edit');
          setBlenderSelectMode(action.selectMode);
          showNotice('info', `Edit Mode: ${action.selectMode} select active.`);
          break;
        case 'render_mode':
          setRenderMode(action.renderMode);
          break;
        case 'toggle_wireframe':
          handleToggleRenderWireframe(!drawWireframeRef.current);
          break;
        case 'toggle_xray':
          setBlenderXrayEnabled((prev) => {
            const next = !prev;
            setRenderMode(next ? 'hologram' : 'realistic');
            showNotice('info', next ? 'X-Ray viewport ON (Hologram).' : 'X-Ray viewport OFF.');
            return next;
          });
          break;
        case 'toggle_grid':
          setCoordGridVisible((v) => !v);
          break;
        case 'toggle_rig':
          setRigSkeletonEnabled((v) => !v);
          break;
        case 'toggle_animate':
          setAnimationsPlaying((v) => !v);
          break;
        case 'toggle_measure':
          setSizeMeasureVisible((v) => !v);
          break;
        case 'duplicate':
          handleDuplicateSelectedDrawn();
          break;
        case 'delete': {
          const delIds = selectedDrawnIdsRef.current;
          if (delIds.length > 0) handleDeleteDrawnIds(delIds);
          else if (selectedPartIdRef.current) handleUpdatePartOverride(selectedPartIdRef.current, { removed: true });
          break;
        }
        case 'join':
          handleMergeDrawn();
          break;
        case 'separate':
          handleRunBlenderTool('separate');
          break;
        case 'undo':
          handleUndoCommon();
          break;
        case 'redo':
          handleRedoCommon();
          break;
        case 'transform': {
          if (action.transformId === 'select_all') {
            handleSelectAllDrawn();
          } else if (action.transformId === 'deselect_all') {
            setSelectedDrawnIds([]);
          } else if (action.transformId === 'toggle_visibility' && targetId) {
            setBlenderHiddenObjectIds((prev) => {
              const next = new Set(prev);
              if (next.has(targetId)) next.delete(targetId);
              else next.add(targetId);
              return next;
            });
          } else if (targetObj) {
            const stepRad = Math.PI / 6;
            if (action.transformId === 'move_x_pos') {
              handleUpdateDrawnObject(targetObj.id, { position: [Number((targetObj.position[0] + 0.5).toFixed(2)), targetObj.position[1], targetObj.position[2]] });
            } else if (action.transformId === 'move_y_pos') {
              handleUpdateDrawnObject(targetObj.id, { position: [targetObj.position[0], Number((targetObj.position[1] + 0.5).toFixed(2)), targetObj.position[2]] });
            } else if (action.transformId === 'move_z_pos') {
              handleUpdateDrawnObject(targetObj.id, { position: [targetObj.position[0], targetObj.position[1], Number((targetObj.position[2] + 0.5).toFixed(2))] });
            } else if (action.transformId === 'rotate_y_30') {
              handleUpdateDrawnObject(targetObj.id, { rotation: [targetObj.rotation[0], Number((targetObj.rotation[1] + stepRad).toFixed(3)), targetObj.rotation[2]] });
            } else if (action.transformId === 'rotate_x_15') {
              handleUpdateDrawnObject(targetObj.id, { rotation: [Number((targetObj.rotation[0] + stepRad / 2).toFixed(3)), targetObj.rotation[1], targetObj.rotation[2]] });
            } else if (action.transformId === 'rotate_z_15') {
              handleUpdateDrawnObject(targetObj.id, { rotation: [targetObj.rotation[0], targetObj.rotation[1], Number((targetObj.rotation[2] + stepRad / 2).toFixed(3))] });
            } else if (action.transformId === 'scale_up') {
              handleUpdateDrawnObject(targetObj.id, { uniformScale: Number(((targetObj.uniformScale ?? 1) * 1.15).toFixed(2)) });
            } else if (action.transformId === 'scale_down') {
              handleUpdateDrawnObject(targetObj.id, { uniformScale: Number(Math.max(0.2, (targetObj.uniformScale ?? 1) * 0.85).toFixed(2)) });
            } else if (action.transformId === 'clear_location' || action.transformId === 'set_origin') {
              handleUpdateDrawnObject(targetObj.id, { position: [0, 0.35, 0] });
            } else if (action.transformId === 'clear_rotation') {
              handleUpdateDrawnObject(targetObj.id, { rotation: [0, 0, 0] });
            } else if (action.transformId === 'clear_scale') {
              handleUpdateDrawnObject(targetObj.id, { uniformScale: 1 });
            } else if (action.transformId === 'apply_transform') {
              showNotice('info', `Applied transforms on ${targetObj.name}.`);
            }
          } else {
            showNotice('info', `${label} logged (select or create an object to apply live).`);
          }
          break;
        }
        case 'mesh_edit': {
          if (targetObj) {
            if (action.editId === 'fatten') {
              handleUpdateDrawnObject(targetObj.id, { uniformScale: Number(((targetObj.uniformScale ?? 1) * 1.1).toFixed(2)) });
            } else if (action.editId === 'shear') {
              handleUpdateDrawnObject(targetObj.id, { bendAngleDeg: (targetObj.bendAngleDeg ?? 0) + 18, bendAxis: 'y' });
            } else if (action.editId === 'inset') {
              handleUpdateDrawnObject(targetObj.id, { wireframe: true });
            } else {
              handleUpdateDrawnObject(targetObj.id, { finish: 'metallic' });
            }
          }
          showNotice('info', `Executed ${label}.`);
          break;
        }
        case 'cleanup':
          if (targetObj) {
            handleUpdateDrawnObject(targetObj.id, { finish: 'glossy' });
          }
          showNotice('info', `Mesh Cleanup: ${label} completed.`);
          break;
        default:
          showNotice('info', `${label} recorded to Blender Python script.`);
          break;
      }

      appendBlenderScriptLog(label, bpy);
    },
    [
      appendBlenderScriptLog,
      handleBlenderAddModifier,
      handleBlenderSpawnObject,
      handleDeleteDrawnIds,
      handleDuplicateSelectedDrawn,
      handleMergeDrawn,
      handleRedoCommon,
      handleRunBlenderTool,
      handleSelectAllDrawn,
      handleToggleRenderWireframe,
      handleUndoCommon,
      handleUpdateDrawnObject,
      handleUpdatePartOverride,
      showNotice,
    ]
  );

  const handleBlenderRunVoiceCommand = useCallback(
    (commandText: string): string => {
      const cmd = parseBlenderVoiceCommand(commandText);
      if (!cmd) {
        return `No Blender shortcut matched "${commandText}". Try "Create a cube", "Apply bevel modifier", or "Rotate 45 degrees".`;
      }
      appendBlenderScriptLog(commandText, cmd.bpy);

      switch (cmd.kind) {
        case 'open_studio':
          setBlenderCompleteOpen(true);
          break;
        case 'close_studio':
          setBlenderCompleteOpen(false);
          break;
        case 'spawn_object':
          if (cmd.creationId) handleBlenderSpawnObject(cmd.creationId);
          break;
        case 'spawn_chair':
          handleBlenderSpawnFurniture('chair');
          break;
        case 'convert_to_table':
          handleBlenderSpawnFurniture('table');
          break;
        case 'toggle_xray':
          setBlenderXrayEnabled((prev) => {
            const next = !prev;
            setRenderMode(next ? 'hologram' : 'realistic');
            return next;
          });
          break;
        case 'switch_mode':
          if (cmd.mode) setBlenderMode(cmd.mode);
          break;
        case 'switch_workspace':
          if (cmd.workspaceId) {
            const ws = BLENDER_WORKSPACES.find((w) => w.id === cmd.workspaceId);
            if (ws) {
              setBlenderWorkspace(ws.id);
              setBlenderMode(ws.interactionMode);
              setRenderMode(ws.renderMode);
              setRigSkeletonEnabled(ws.showRig);
              handleToggleRenderWireframe(ws.showWireframe);
            }
          }
          break;
        case 'apply_modifier':
          if (cmd.modifierId) handleBlenderAddModifier(cmd.modifierId);
          break;
        case 'duplicate':
          handleDuplicateSelectedDrawn();
          break;
        case 'join':
          handleMergeDrawn();
          break;
        case 'delete': {
          const delIds = selectedDrawnIdsRef.current;
          if (delIds.length > 0) handleDeleteDrawnIds(delIds);
          else if (selectedPartIdRef.current) handleUpdatePartOverride(selectedPartIdRef.current, { removed: true });
          break;
        }
        case 'move_axis': {
          const targetId =
            selectedDrawnIdsRef.current[selectedDrawnIdsRef.current.length - 1] ??
            drawnObjectsRef.current[drawnObjectsRef.current.length - 1]?.id;
          const targetObj = drawnObjectsRef.current.find((o) => o.id === targetId);
          if (targetObj && cmd.axis && typeof cmd.value === 'number') {
            const nextPos: [number, number, number] = [...targetObj.position];
            const axisIdx = cmd.axis === 'x' ? 0 : cmd.axis === 'y' ? 1 : 2;
            nextPos[axisIdx] = Number((nextPos[axisIdx] + cmd.value).toFixed(2));
            handleUpdateDrawnObject(targetObj.id, { position: nextPos });
          } else {
            return 'Create or select a 3D object first before moving it.';
          }
          break;
        }
        case 'rotate_degrees': {
          const targetId =
            selectedDrawnIdsRef.current[selectedDrawnIdsRef.current.length - 1] ??
            drawnObjectsRef.current[drawnObjectsRef.current.length - 1]?.id;
          const targetObj = drawnObjectsRef.current.find((o) => o.id === targetId);
          if (targetObj && typeof cmd.value === 'number') {
            const nextRot: [number, number, number] = [...targetObj.rotation];
            const axisIdx = cmd.axis === 'x' ? 0 : cmd.axis === 'z' ? 2 : 1;
            nextRot[axisIdx] = Number((nextRot[axisIdx] + (cmd.value * Math.PI) / 180).toFixed(3));
            handleUpdateDrawnObject(targetObj.id, { rotation: nextRot });
          } else {
            engineRef.current?.rotateActiveTargetByDelta(((cmd.value ?? 45) * Math.PI) / 180, 0, true);
          }
          break;
        }
        case 'scale_factor': {
          const targetId =
            selectedDrawnIdsRef.current[selectedDrawnIdsRef.current.length - 1] ??
            drawnObjectsRef.current[drawnObjectsRef.current.length - 1]?.id;
          if (targetId && typeof cmd.value === 'number') {
            handleUpdateDrawnObject(targetId, { uniformScale: cmd.value });
          } else if (typeof cmd.value === 'number') {
            engineRef.current?.scaleActiveTargetByFactor(cmd.value);
          }
          break;
        }
        case 'set_material_color': {
          const targetId =
            selectedDrawnIdsRef.current[selectedDrawnIdsRef.current.length - 1] ??
            drawnObjectsRef.current[drawnObjectsRef.current.length - 1]?.id;
          if (targetId && cmd.colorHex) {
            handleUpdateDrawnObject(targetId, { color: cmd.colorHex });
          } else if (selectedPartIdRef.current && cmd.colorHex) {
            handleUpdatePartOverride(selectedPartIdRef.current, { color: cmd.colorHex });
          } else {
            return 'Create or select an object first before changing its material color.';
          }
          break;
        }
        case 'clear_transform': {
          const targetId =
            selectedDrawnIdsRef.current[selectedDrawnIdsRef.current.length - 1] ??
            drawnObjectsRef.current[drawnObjectsRef.current.length - 1]?.id;
          if (targetId) {
            if (cmd.axis === 'y') handleUpdateDrawnObject(targetId, { rotation: [0, 0, 0] });
            else if (cmd.axis === 'z') handleUpdateDrawnObject(targetId, { uniformScale: 1 });
            else handleUpdateDrawnObject(targetId, { position: [0, 0.35, 0] });
          }
          break;
        }
      }

      showNotice('info', cmd.confirmation);
      return cmd.confirmation;
    },
    [
      appendBlenderScriptLog,
      handleBlenderAddModifier,
      handleBlenderSpawnFurniture,
      handleBlenderSpawnObject,
      handleDeleteDrawnIds,
      handleDuplicateSelectedDrawn,
      handleMergeDrawn,
      handleToggleRenderWireframe,
      handleUpdateDrawnObject,
      handleUpdatePartOverride,
      showNotice,
    ]
  );

  // Execute Universal Tamil/English Voice & AI Hub Commands reliably!
  const executeUniversalRoute = useCallback(
    (trimmed: string): string | null => {
      const lower = trimmed.toLowerCase();
      if (/(unlock|அன்லாக்|free rotate|unfreeze)/.test(lower)) {
        handleToggleDesignLock(false);
        return 'Design unlocked — freely rotate, drag, and use up to 10 fingers.';
      }
      if (/(^|\s)(lock|லாக்|freeze|stiff)(\s|$)/.test(lower)) {
        handleToggleDesignLock(true);
        return 'Design locked — elements are held stiff in place.';
      }
      if (/(pen tool|draw on top|draw on component|பென் டூல்|வரையணும்)/.test(lower)) {
        handleTogglePenTool(true);
        return 'Pen Tool enabled — draw directly on top of any 3D component or Live Camera.';
      }
      if (/(live camera|real camera|கேமரா பேக்ரவுண்ட்)/.test(lower)) {
        if (!liveCameraBgRef.current) void handleToggleLiveCameraBg(true);
        return 'Switched to Live Camera background with 10-finger touch control.';
      }
      if (/(red.*green|green.*red|சிகப்பு.*பச்சை|பச்சை.*சிகப்பு)/.test(lower) && /(merge|mix|blend|கலர்|color|மெர்ஜ்)/.test(lower)) {
        handleApplyMegaColorMerge('#ef4444', '#22c55e', 0.5, 'Red + Green Merge');
        return 'Merged Red + Green gradient onto your selected design.';
      }
      if (/(sync.*mcp|all mcp|mcp apps|connect all apps)/.test(lower)) {
        void handleSyncAllMcpServers();
        return 'Syncing all connected MCP server apps.';
      }
      if (/(build.*pcb|make.*pcb|create.*pcb|esp32.*pcb|raspberry.*pcb|arduino.*pcb|பிசிபி)/.test(lower)) {
        const built = buildAiPcbBoard(trimmed);
        handleBuildAiPcb(built);
        return `AI PCB Board built: ${built.title} (${built.objects.length} parts).`;
      }
      if (/(add|spawn|create|சேர்).*(esp32|raspberry|rpi|arduino|breadboard)/.test(lower)) {
        const matchKey = /raspberry|rpi/.test(lower)
          ? 'raspberry pi'
          : /arduino/.test(lower)
            ? 'arduino'
            : /breadboard/.test(lower)
              ? 'breadboard'
              : 'esp32';
        const found = MEGA_ECE_CATALOG.find((e) => e.name.toLowerCase().includes(matchKey));
        if (found) {
          handleSpawnMegaItem(found);
          return `Added ${found.name} to the 3D scene.`;
        }
      }
      if (/(add|spawn|create|சேர்).*(youtube|instagram|twitter|tiktok|facebook|whatsapp|linkedin|github|discord|telegram|spotify|snapchat|reddit|social)/.test(lower)) {
        const hitSocial = MEGA_SOCIAL_CATALOG.find((s) =>
          lower.includes(s.name.split(' ')[0]!.toLowerCase())
        ) ?? MEGA_SOCIAL_CATALOG[0];
        if (hitSocial) {
          handleSpawnMegaItem(hitSocial);
          return `Added ${hitSocial.name} icon to the 3D scene.`;
        }
      }
      if (/(bring.*front|move.*front|to front|முன்னாடி)/.test(lower)) {
        const selId = selectedDrawnIdsRef.current[selectedDrawnIdsRef.current.length - 1];
        if (selId) {
          handleReorderDrawnLayer(selId, 'front');
          return 'Brought selected object to Front.';
        }
      }
      if (/(send.*back|move.*back|to back|பின்னாடி)/.test(lower)) {
        const selId = selectedDrawnIdsRef.current[selectedDrawnIdsRef.current.length - 1];
        if (selId) {
          handleReorderDrawnLayer(selId, 'back');
          return 'Sent selected object to Back.';
        }
      }
      const blenderCmd = parseBlenderVoiceCommand(trimmed);
      if (blenderCmd) {
        return handleBlenderRunVoiceCommand(trimmed);
      }
      const route = parseUniversalVoiceCommand(trimmed);
      if (!route) return null;

      if (route.kind === 'electronics_build') {
        const idea = String(route.payload.idea || trimmed);
        const built = buildElectronicsCircuitScene(idea);
        openDrawerToTab('ece');
        handleSpawnCircuitObjects(built.objects, built.title);
        return built.summary;
      }
      if (route.kind === 'bend_shape') {
        const angleDeg = Number(route.payload.angleDeg ?? 45);
        const targetId =
          selectedDrawnIdsRef.current[selectedDrawnIdsRef.current.length - 1] ??
          drawnObjectsRef.current[drawnObjectsRef.current.length - 1]?.id;
        if (targetId) {
          handleUpdateDrawnObject(targetId, { bendAngleDeg: angleDeg, bendAxis: 'y' });
          setHandDrawOpen(true);
          return route.confirmation;
        }
        return 'Spawn or select a 3D shape or line first, then bend it.';
      }
      if (route.kind === 'smart_merge') {
        handleSemanticSmartMerge('auto_smart', String(route.payload.instruction || trimmed));
        return route.confirmation;
      }
      if (route.kind === 'smart_action') {
        const mode = route.payload.mode as SmartActionMode;
        const label = String(route.payload.label || mode);
        handleRunSmartActionMode(mode, label);
        return route.confirmation;
      }
      if (route.kind === 'background') {
        handleApplyCustomBackgroundPrompt(String(route.payload.prompt || trimmed));
        return route.confirmation;
      }
      if (route.kind === 'ui_action') {
        const btn = String(route.payload.button || '');
        if (btn === 'toggle_record_video') handleToggleRecordVideo();
        else if (btn === 'toggle_game_drive') setGameDriveActive((v) => !v);
        else if (btn === 'new_project_tab') handleCreateProjectTab();
        else if (btn === 'open_qr_download') void handleOpenQrDownload();
        else if (btn === 'open_image_to_3d') openDrawerToTab('image3d');
        else if (btn === 'auto_fix_bugs') {
          openDrawerToTab('ece');
          handleAutoFixBug('fix_zero_scale');
        } else if (btn === 'toggle_coord_grid') setCoordGridVisible((v) => !v);
        else if (btn === 'toggle_hand_cam') handleToggleHandDrawTracking();
        else if (btn === 'undo') handleUndoCommon();
        else if (btn === 'redo') handleRedoCommon();
        else if (btn === 'copy') handleCopySelectedDrawn();
        else if (btn === 'paste') handlePasteCopiedDrawn();
        else if (btn === 'scale_up') handleScaleSelectedByDelta(0.15);
        else if (btn === 'scale_down') handleScaleSelectedByDelta(-0.15);
        else if (btn === 'activate_crop') handleSelectPhotoshopTool('crop');
        else if (btn === 'open_file_menu') {
          const fileBtn = document.querySelector('[data-testid="menu-file-btn"]') as HTMLButtonElement | null;
          fileBtn?.click();
        }
        return route.confirmation;
      }
      if (route.kind === 'toggle_auto_rotate') {
        const nextVal = Boolean(route.payload.enabled);
        setAutoRotateEnabled(nextVal);
        return route.confirmation;
      }
      if (route.kind === 'toggle_four_side_rotate') {
        const nextVal = Boolean(route.payload.enabled);
        setFourSideRotateEnabled(nextVal);
        return route.confirmation;
      }
      if (route.kind === 'open_camera_scanner') {
        setCameraScannerOpen(true);
        return route.confirmation;
      }
      if (route.kind === 'set_dimension') {
        const targetId =
          selectedDrawnIdsRef.current[selectedDrawnIdsRef.current.length - 1] ??
          drawnObjectsRef.current[drawnObjectsRef.current.length - 1]?.id;
        const targetObj = drawnObjectsRef.current.find((o) => o.id === targetId);
        if (!targetObj) {
          return 'Select or spawn a 3D shape first to adjust its size.';
        }
        const axis = (Number(route.payload.axisIndex ?? route.payload.axis ?? 0) % 3) as 0 | 1 | 2;
        const val = Number(route.payload.value ?? 50);
        const unit = (String(route.payload.unit || measurementUnit) as MeasurementUnit);
        const nextMeters = measurementUnitValueToMeters(val, unit);
        const nextScale = adjustObjectAxisSizeMeters(
          targetObj.scale,
          targetObj.uniformScale,
          axis,
          nextMeters
        );
        handleUpdateDrawnObject(targetObj.id, { scale: nextScale });
        setSizeMeasureVisible(true);
        return route.confirmation;
      }
      if (route.kind === 'write_surface_text') {
        const targetId =
          selectedDrawnIdsRef.current[selectedDrawnIdsRef.current.length - 1] ??
          drawnObjectsRef.current[drawnObjectsRef.current.length - 1]?.id;
        const text = String(route.payload.text || '');
        if (!targetId) {
          return 'Select a 3D object first before writing text on its surface.';
        }
        handleUpdateDrawnObject(targetId, { surfaceText: text });
        return route.confirmation;
      }
      if (route.kind === 'library_recall') {
        const query = String(route.payload.query || trimmed);
        const match = findComponentByNameInLibraries(query, customLibraryRef.current);
        if (match) {
          setCustomComponentLibrary((prev) => upsertCustomComponentInLibrary(prev, match));
          handleSpawnLibraryItem(match);
          return `Recalled & added "${match.name}" to 3D workspace.`;
        }
        openDrawerToTab('ece');
        return `Opened Library to search "${query}".`;
      }
      if (route.kind === 'create_object') {
        const prompt = String(route.payload.prompt || trimmed);
        void handleGenerateObject(prompt);
        return route.confirmation;
      }
      return null;
    },
    [
      handleApplyCustomBackgroundPrompt,
      handleAutoFixBug,
      handleBlenderRunVoiceCommand,
      handleCopySelectedDrawn,
      handleCreateProjectTab,
      handleGenerateObject,
      handleOpenQrDownload,
      handlePasteCopiedDrawn,
      handleRedoCommon,
      handleRunSmartActionMode,
      handleScaleSelectedByDelta,
      handleSelectPhotoshopTool,
      handleSemanticSmartMerge,
      handleSpawnCircuitObjects,
      handleSpawnLibraryItem,
      handleToggleHandDrawTracking,
      handleToggleRecordVideo,
      handleUndoCommon,
      handleUpdateDrawnObject,
      measurementUnit,
      openDrawerToTab,
    ]
  );

  const deliverVoiceReply = useCallback(
    (replyText: string, forceSpeak = false) => {
      const cleaned = replyText.trim();
      if (!cleaned) return;
      lastVoiceReplyTextRef.current = cleaned;
      setLastVoiceReplyText(cleaned);
      setLastVoiceCommandSummary(cleaned);
      setAssistantTranscript(cleaned);
      // SINGLE VOICE RULE: Never play browser TTS when Gemini Live voice is already speaking!
      if (isGeminiLiveVoiceActive()) {
        cancelAllBrowserSpeech();
        return;
      }
      speakVoiceReply(cleaned, {
        enabled: forceSpeak || voiceAutoSpeakEnabledRef.current,
      });
    },
    []
  );

  const handleReplayVoiceAnswer = useCallback(() => {
    const reply =
      lastVoiceReplyTextRef.current ||
      lastVoiceCommandSummary ||
      'Stark HoloLab Voice Assistant is online and ready.';
    speakVoiceReply(reply, { enabled: true });
    showNotice('info', `Replaying voice answer: "${reply}"`);
  }, [lastVoiceCommandSummary, showNotice]);

  const handleRunVoiceCommand = useCallback(
    async (instruction: string): Promise<string | null> => {
      const trimmed = instruction.trim();
      if (!trimmed) return null;
      setUserTranscript(trimmed);

      const model = activeModelRef.current;
      const selPart = model.parts.find((p) => p.id === selectedPartIdRef.current);

      // 0. Instant Conversational Question / PBR Surface Texture Voice Matcher (speaks answer back immediately!)
      const localConvo = buildLocalConversationalVoiceAnswer(trimmed, {
        modelName: model.name,
        selectedPartName: selPart?.name ?? 'None',
        partCount: model.parts.length,
        drawnCount: drawnObjectsRef.current.length,
      });
      if (localConvo) {
        if (localConvo.pbrTextureId) {
          handleApplyPbrSurfaceTexture(localConvo.pbrTextureId);
        }
        deliverVoiceReply(localConvo.reply);
        showNotice('info', localConvo.reply);
        return localConvo.reply;
      }

      // 1. Instant deterministic Universal Tamil/English Router
      const universalResult = executeUniversalRoute(trimmed);
      if (universalResult) {
        deliverVoiceReply(universalResult);
        showNotice('info', universalResult);
        return universalResult;
      }

      // 2. Instant deterministic local matcher for Tamil/English Hand Draw 3D & Local Save commands
      const localHandDraw = parseLocalHandDrawVoiceCommand(trimmed);
      if (localHandDraw) {
        handleVoiceToolCommand(localHandDraw.command);
        deliverVoiceReply(localHandDraw.confirmation);
        return localHandDraw.confirmation;
      }

      // 3. Instant deterministic object-to-object creation & attachment
      const instantAttach = parseInstantJoinAttachCommand(trimmed);
      if (instantAttach) {
        handleAddComponent(
          instantAttach.componentQuery,
          undefined,
          instantAttach.customName,
          instantAttach.hostQuery
        );
        const msg = `Created and joined "${instantAttach.customName}" onto ${instantAttach.hostQuery ?? activeModelRef.current.name}.`;
        deliverVoiceReply(msg);
        return msg;
      }

      setIsRunningVoiceCommand(true);
      try {
        const result = await executeVoiceCommandPrompt({
          instruction: trimmed,
          modelName: model.name,
          selectedPartName: selPart?.name ?? 'None',
          selectedPartIds: selectedPartIdsRef.current,
          partNames: model.parts.map((p) => p.name),
        });
        for (const cmd of result.commands) {
          handleVoiceToolCommand(cmd);
        }
        const spokenConfirmation =
          result.confirmation?.trim() ||
          `Completed "${trimmed}" on ${model.name}.`;
        deliverVoiceReply(spokenConfirmation);
        showNotice('info', spokenConfirmation);
        return spokenConfirmation;
      } catch (err) {
        const fallbackMsg = `Stark HoloLab processed "${trimmed}" on ${model.name} (${model.parts.length} parts).`;
        deliverVoiceReply(fallbackMsg);
        showNotice(
          'info',
          err instanceof Error ? `${fallbackMsg}` : fallbackMsg
        );
        return fallbackMsg;
      } finally {
        setIsRunningVoiceCommand(false);
      }
    },
    [
      deliverVoiceReply,
      executeUniversalRoute,
      handleAddComponent,
      handleApplyPbrSurfaceTexture,
      handleVoiceToolCommand,
      showNotice,
    ]
  );

  const startArSync = useCallback(async (payload: ArSyncSessionPayload) => {
    setArSyncPayload(payload);
    setArSyncUrl(null);
    setArSyncError(null);
    setArSyncLoading(true);
    setArModalOpen(true);
    try {
      const created = await createArSyncSession(payload);
      setArSyncUrl(created.arUrl);
    } catch (err) {
      setArSyncError(
        err instanceof Error ? err.message : 'Unable to create AR sync link.'
      );
    } finally {
      setArSyncLoading(false);
    }
  }, []);

  const handleSyncCurrentToAr = useCallback(() => {
    const payload = createArSyncPayload({
      model: activeModel,
      partOverrides,
      explodeLevel,
      renderMode,
      selectedPartId,
      partName: selectedPart?.name,
    });
    void startArSync(payload);
  }, [activeModel, partOverrides, explodeLevel, renderMode, selectedPartId, selectedPart, startArSync]);

  const handleSyncSnapshotToAr = useCallback(
    (snap: GallerySnapshot) => {
      const targetModel =
        getPresetModelById(snap.modelId) ?? customModels[snap.modelId] ?? activeModel;
      const payload = createArSyncPayload({
        model: targetModel,
        partOverrides: snap.partOverrides,
        explodeLevel: snap.explodeLevel,
        renderMode: snap.renderMode,
        selectedPartId: snap.partId,
        partName: snap.partName,
      });
      void startArSync(payload);
    },
    [activeModel, customModels, startArSync]
  );

  const handleToggleVoice = useCallback(async () => {
    if (voiceStatus === 'connected' || voiceStatus === 'connecting') {
      voiceClientRef.current?.disconnect();
      voiceClientRef.current = null;
      return;
    }

    const client = new GeminiLiveVoiceClient({
      onStatusChange: (status, err) => {
        setVoiceStatus(status);
        if (status === 'error' && err) {
          showNotice('error', err);
        } else if (status === 'connected') {
          showNotice('info', 'Live voice connected.');
        }
      },
      onUserTranscript: (text) => {
        setUserTranscript(text);
        const quickReply = handleRunQuickVoiceIntent(text);
        if (quickReply) {
          deliverVoiceReply(quickReply);
          showNotice('info', quickReply);
          return;
        }
        const model = activeModelRef.current;
        const selPart = model.parts.find((p) => p.id === selectedPartIdRef.current);
        const localConvo = buildLocalConversationalVoiceAnswer(text, {
          modelName: model.name,
          selectedPartName: selPart?.name ?? 'None',
          partCount: model.parts.length,
          drawnCount: drawnObjectsRef.current.length,
        });
        if (localConvo && Date.now() - lastVoiceAttachAtRef.current >= 1400) {
          lastVoiceAttachAtRef.current = Date.now();
          if (localConvo.pbrTextureId) {
            handleApplyPbrSurfaceTexture(localConvo.pbrTextureId);
          }
          deliverVoiceReply(localConvo.reply);
          showNotice('info', localConvo.reply);
          return;
        }
        if (Date.now() - lastVoiceAttachAtRef.current >= 1600) {
          const universalConfirm = executeUniversalRoute(text);
          if (universalConfirm) {
            lastVoiceAttachAtRef.current = Date.now();
            deliverVoiceReply(universalConfirm);
            showNotice('info', universalConfirm);
            return;
          }
        }
        const parsed = parseLocalHandDrawVoiceCommand(text);
        if (
          parsed?.command.name === 'handDrawAction' &&
          parsed.command.args.action === 'snap_match' &&
          Date.now() - lastVoiceSnapAtRef.current >= 1600
        ) {
          lastVoiceSnapAtRef.current = Date.now();
          setHandDrawOpen(true);
          handleSnapMatchDrawn();
          deliverVoiceReply('Voice "Snap this" aligned two 3D objects.');
          return;
        }
        const attachParsed = parseInstantJoinAttachCommand(text);
        if (attachParsed && Date.now() - lastVoiceAttachAtRef.current >= 1800) {
          lastVoiceAttachAtRef.current = Date.now();
          handleAddComponent(
            attachParsed.componentQuery,
            undefined,
            attachParsed.customName,
            attachParsed.hostQuery
          );
          deliverVoiceReply(
            `Voice joined "${attachParsed.customName}" onto ${attachParsed.hostQuery ?? activeModelRef.current.name}.`
          );
        }
      },
      onAssistantTranscript: (text) => {
        setAssistantTranscript(text);
        if (text && text.trim()) {
          lastVoiceReplyTextRef.current = text.trim();
          setLastVoiceReplyText(text.trim());
          setLastVoiceCommandSummary(text.trim());
        }
      },
      onToolCommand: handleVoiceToolCommand,
      onSpeakingChange: (speaking) => setVoiceSpeaking(speaking),
    });

    voiceClientRef.current = client;
    const currentModel = activeModelRef.current;
    const partNames = currentModel.parts.map((p) => p.name).join(', ');
    await client.connect(
      `Current lab model: ${currentModel.name}. Parts: ${partNames}.`
    );
  }, [
    voiceStatus,
    deliverVoiceReply,
    executeUniversalRoute,
    handleAddComponent,
    handleApplyPbrSurfaceTexture,
    handleVoiceToolCommand,
    handleSnapMatchDrawn,
    showNotice,
  ]);

  useEffect(() => {
    return () => {
      handTrackerRef.current?.stop();
      voiceClientRef.current?.disconnect();
      stopLiveBgOwnStream();
    };
  }, [stopLiveBgOwnStream]);

  const primarySelectedDrawn = useMemo(() => {
    if (selectedDrawnIds.length === 0) return null;
    const lastId = selectedDrawnIds[selectedDrawnIds.length - 1];
    return drawnObjects.find((o) => o.id === lastId) ?? null;
  }, [drawnObjects, selectedDrawnIds]);

  const canDeleteSelectedAny =
    selectedDrawnIds.length > 0 ||
    (Boolean(selectedPartId) && activeModel.parts.length > 1);

  const selectedDeleteLabel = useMemo(() => {
    if (selectedDrawnIds.length > 1) {
      return `${selectedDrawnIds.length} Drawn`;
    }
    if (primarySelectedDrawn) {
      return primarySelectedDrawn.name;
    }
    if (selectedPart && activeModel.parts.length > 1) {
      return selectedPart.name;
    }
    return null;
  }, [selectedDrawnIds.length, primarySelectedDrawn, selectedPart, activeModel.parts.length]);

  const handleDeleteSelectedAny = useCallback(() => {
    if (selectedDrawnIdsRef.current.length > 0) {
      handleDeleteDrawnIds(selectedDrawnIdsRef.current);
      return;
    }
    if (selectedPartIdRef.current && activeModelRef.current.parts.length > 1) {
      handleDeletePart(selectedPartIdRef.current);
      return;
    }
    showNotice('info', 'Select a 3D shape or model part first to delete it.');
  }, [handleDeleteDrawnIds, handleDeletePart, showNotice]);

  const handleMergeProximityNow = useCallback(() => {
    const state = proximityMergeRef.current;
    if (!state.idA || !state.idB) return;
    const currentList = drawnObjectsRef.current;
    const result = mergeTwoDrawnObjects(currentList, state.idA, state.idB, {
      autoSnapFirst: true,
      snapAxis: 'nearest',
    });
    proximityMergeRef.current = INITIAL_PROXIMITY_MERGE_STATE;
    setProximityMerge(INITIAL_PROXIMITY_MERGE_STATE);
    if (result) {
      pushDrawnUndoSnapshot(currentList);
      setDrawnObjects(result.nextObjects);
      setSelectedDrawnIds([result.mergedObject.id]);
      ambienceRef.current?.playActionTransition('assembly');
      showNotice(
        'info',
        `Joined & merged "${state.nameA}" + "${state.nameB}" into "${result.mergedObject.name}".`
      );
    }
  }, [pushDrawnUndoSnapshot, showNotice]);

  const handleCancelProximityMerge = useCallback(() => {
    const pairKey = proximityMergeRef.current.pairKey;
    const dismissed: ProximityMergeTimerState = {
      ...INITIAL_PROXIMITY_MERGE_STATE,
      dismissedPairKey: pairKey,
    };
    proximityMergeRef.current = dismissed;
    setProximityMerge(dismissed);
  }, []);

  return (
    <main
      data-testid="hololab-app"
      data-model={activeModel.id}
      data-explode={Math.round(explodeLevel * 100)}
      data-render-mode={renderMode}
      data-action={activeAction}
      data-wear-mode={String(wearMode)}
      data-gallery-count={gallery.length}
      data-ambience-enabled="false"
      data-ambience-state={ambienceState}
      data-ambience-mode={ambienceMode}
      data-ambience-complexity={modelComplexity.score}
      data-custom-count={customModelList.length}
      data-gravity-physics={String(gravityPhysics)}
      data-collision-count={collisionCount}
      data-impact-intensity={collisionMetrics.impactIntensity}
      data-impact-force={Math.round(collisionMetrics.rollingForceN)}
      data-impact-peak-force={Math.round(collisionMetrics.peakForceN)}
      data-impact-frequency={collisionMetrics.frequencyHz.toFixed(2)}
      data-impact-level={collisionMetrics.intensityLevel}
      data-last-collision-sound={lastCollisionSound?.soundClass ?? 'none'}
      data-last-collision-materials={lastCollisionSound?.materials ?? ''}
      data-selected-count={selectedPartIds.length}
      data-selected-parts={selectedPartIds.join(',')}
      data-bulk-select-mode={String(bulkSelectMode)}
      data-rig-skeleton={String(rigSkeletonEnabled)}
      data-simulation={simulationConfig.mode}
      data-thermal-overlay={String(activeThermalReport.active)}
      data-thermal-peak-c={activeThermalReport.peakTempC}
      data-thermal-status={activeThermalReport.thermalStatus}
      data-component-sim={String(componentStress.enabled)}
      data-weak-point-count={activeStressReport ? activeStressReport.weakPoints.length : 0}
      data-part-count={activeModel.parts.length}
      data-blender-tool={activeBlenderTool}
      data-assembly-phase={assemblyStatus.phase}
      data-assembly-created={assemblyStatus.createdCount}
      data-animation-count={Object.keys(customAnimations).length}
      data-animations-playing={String(animationsPlaying)}
      data-hand-draw-open={String(handDrawOpen)}
      data-live-camera-bg={String(liveCameraBg)}
      data-axis-snap={String(axisSnapEnabled)}
      data-selected-uniform-scale={(primarySelectedDrawn?.uniformScale ?? 1).toFixed(2)}
      data-selected-drawn-name={primarySelectedDrawn?.name ?? ''}
      data-selected-drawn-pos={
        primarySelectedDrawn
          ? primarySelectedDrawn.position.map((v) => v.toFixed(2)).join(',')
          : ''
      }
      data-proximity-merge-phase={proximityMerge.phase}
      data-drawn-count={drawnObjects.length}
      data-drawn-selected-count={selectedDrawnIds.length}
      data-hovered-drawn-id={hoveredDrawnId ?? ''}
      data-coord-grid={String(coordGridVisible)}
      data-coord-grid-shadow={coordGridShadowIntensity.toFixed(2)}
      data-axis-origin-target={axisOriginTarget.map((v) => v.toFixed(2)).join(',')}
      data-plane-depth={planeDepth.toFixed(2)}
      data-draw-material-preset={primarySelectedDrawn?.materialPreset ?? drawMaterialPreset}
      data-draw-holo-shader={primarySelectedDrawn?.holoShader ?? drawHoloShader}
      data-draw-wireframe={String(primarySelectedDrawn?.wireframe ?? drawWireframe)}
      data-draw-emissive={(
        primarySelectedDrawn?.emissiveIntensity ?? drawEmissiveIntensity
      ).toFixed(2)}
      data-can-undo={String(commonUndoStack.length > 0)}
      data-can-redo={String(commonRedoStack.length > 0)}
      data-two-hand-join={twoHandJoinProgress.toFixed(2)}
      data-saved-models-count={savedLocalModels.length}
      className={`relative w-screen h-[100dvh] overflow-hidden ${
        liveCameraBg ? 'bg-black' : 'bg-[#050a14]'
      }`}
    >
      {/* Full-Bleed Live Background Camera AR Video Feed (Zero Lab Surfaces Mode) */}
      <video
        ref={liveBgVideoRef}
        data-testid="live-bg-camera-video"
        autoPlay
        playsInline
        muted
        className={`fixed inset-0 w-full h-full object-cover z-0 scale-x-[-1] transition-opacity duration-200 ${
          liveCameraBg ? 'opacity-100 block' : 'opacity-0 hidden pointer-events-none'
        }`}
      />

      {/* Compact Step-by-Step Blender Auto-Assembly Progress HUD */}
      {assemblyStatus.active && (
        <div
          data-testid="assembly-progress-hud"
          className="fixed top-12 left-1/2 -translate-x-1/2 z-30 w-80 max-w-[90vw] rounded-lg bg-slate-950/95 border border-sky-400/50 px-3.5 py-2.5 shadow-lg pointer-events-none"
        >
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-semibold text-sky-200 truncate">
              {assemblyStatus.phase === 'assembling'
                ? 'Snap-Assembling Components'
                : `Blender Tool: ${activeBlenderTool.toUpperCase()}`}
            </span>
            <span className="font-mono-tabular text-amber-300 shrink-0">
              {assemblyStatus.createdCount}/{assemblyStatus.totalCount}
            </span>
          </div>
          <div className="mt-1 text-[10px] text-slate-300 truncate">
            {assemblyStatus.currentPartName}
          </div>
          <div className="mt-1.5 h-1.5 w-full rounded bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-sky-400 transition-all duration-150"
              style={{ width: `${Math.round(assemblyStatus.progress * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Manual-Only Proximity Merge Button (NEVER auto-merges without clicking!) */}
      {proximityMerge.phase === 'loading' && (
        <div
          data-testid="proximity-merge-popup"
          className="fixed top-[92px] left-1/2 -translate-x-1/2 z-40 rounded-xl bg-[#0e111a]/95 border border-emerald-400/65 px-3 py-2 shadow-[0_14px_36px_rgba(16,185,129,0.28)] flex items-center gap-2.5"
        >
          <span className="text-[11px] font-medium text-slate-200 max-w-[200px] truncate">
            {proximityMerge.nameA} + {proximityMerge.nameB}
          </span>
          <button
            type="button"
            data-testid="proximity-merge-now-btn"
            onClick={handleMergeProximityNow}
            className="h-7 px-3 rounded-lg text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer whitespace-nowrap"
          >
            Merge
          </button>
          <button
            type="button"
            data-testid="proximity-merge-cancel-btn"
            aria-label="Dismiss merge prompt"
            onClick={handleCancelProximityMerge}
            className="w-6 h-6 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 inline-flex items-center justify-center cursor-pointer text-xs"
          >
            ×
          </button>
        </div>
      )}

      {/* Isolated Full-Bleed Three.js WebGL Viewport Container (supports drag-and-drop shaders & live Canva grading) */}
      <div
        ref={canvasMountRef}
        data-testid="webgl-viewport"
        style={
          (() => {
            const filterCss = buildCanvaCanvasFilterCss(canvaImageGrade);
            const hasOpacity = canvaImageGrade.opacity < 100;
            const hasFlip = canvaImageGrade.flipX || canvaImageGrade.flipY;
            if (filterCss === 'none' && !hasOpacity && !hasFlip) return undefined;
            const scaleX = canvaImageGrade.flipX ? -1 : 1;
            const scaleY = canvaImageGrade.flipY ? -1 : 1;
            return {
              filter: filterCss !== 'none' ? filterCss : undefined,
              opacity: hasOpacity ? canvaImageGrade.opacity / 100 : undefined,
              transform: hasFlip ? `scale(${scaleX}, ${scaleY})` : undefined,
              transformOrigin: 'center center',
            };
          })()
        }
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'copy';
          if (!viewportDragOver) setViewportDragOver(true);
        }}
        onDragLeave={() => {
          if (viewportDragOver) setViewportDragOver(false);
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          const hitDrawnId = engineRef.current?.pickDrawnObjectAtClientPoint(
            e.clientX,
            e.clientY
          );
          if (hitDrawnId) {
            const obj = drawnObjects.find((d) => d.id === hitDrawnId);
            handleSelectDrawnObject(hitDrawnId, false);
            setQuickEditTarget({
              kind: 'drawn',
              id: hitDrawnId,
              name: obj?.name ?? '3D Object',
            });
            setQuickEditOpen(true);
            return;
          }
          const hitPartId = engineRef.current?.pickPartAtClientPoint(
            e.clientX,
            e.clientY
          );
          if (hitPartId) {
            const part = activeModel.parts.find((p) => p.id === hitPartId);
            handleSelectPartWithSound(hitPartId, false);
            setQuickEditTarget({
              kind: 'part',
              id: hitPartId,
              name: part?.name ?? activeModel.name,
            });
            setQuickEditOpen(true);
            return;
          }
          setQuickEditTarget({
            kind: 'model',
            id: activeModel.id,
            name: activeModel.name,
          });
          setQuickEditOpen(true);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setViewportDragOver(false);

          const rawMegaItem = e.dataTransfer.getData('application/x-mega-item');
          if (rawMegaItem) {
            try {
              const parsedItem = JSON.parse(rawMegaItem) as MegaCatalogItem;
              const worldPt = engineRef.current?.pickSurfaceOrPlaneWorldPoint(
                e.clientX,
                e.clientY
              );
              handleSpawnMegaItem(parsedItem, worldPt);
              return;
            } catch {
              // ignore malformed payload
            }
          }

          const rawMegaColor = e.dataTransfer.getData('application/x-mega-color');
          if (rawMegaColor) {
            try {
              const col = JSON.parse(rawMegaColor) as {
                hex: string;
                hexB?: string;
                isMerge?: boolean;
                name: string;
              };
              const hitDrawnId = engineRef.current?.pickDrawnObjectAtClientPoint(
                e.clientX,
                e.clientY
              );
              const hitPartId = engineRef.current?.pickPartAtClientPoint(
                e.clientX,
                e.clientY
              );
              if (col.isMerge && col.hexB) {
                handleApplyMegaColorMerge(col.hex, col.hexB, 0.5, col.name, hitDrawnId, hitPartId);
              } else {
                handleApplyMegaColor(col.hex, col.name, hitDrawnId, hitPartId);
              }
              return;
            } catch {
              // ignore malformed payload
            }
          }

          const rawMegaAnim = e.dataTransfer.getData('application/x-mega-anim');
          if (rawMegaAnim) {
            try {
              const preset = JSON.parse(rawMegaAnim) as MegaAnimationPreset;
              const hitPartId = engineRef.current?.pickPartAtClientPoint(
                e.clientX,
                e.clientY
              );
              handleApplyMegaAnimation(preset, hitPartId);
              return;
            } catch {
              // ignore malformed payload
            }
          }

          const rawPbr =
            e.dataTransfer.getData('application/x-hololab-pbr-texture') ||
            (e.dataTransfer.getData('text/plain').startsWith('pbr:')
              ? e.dataTransfer.getData('text/plain').slice(4)
              : '') ||
            draggingPbrTextureId ||
            '';
          const rawShader =
            e.dataTransfer.getData('application/x-hololab-shader') ||
            e.dataTransfer.getData('text/plain') ||
            draggingShaderId ||
            '';
          setDraggingShaderId(null);
          setDraggingPbrTextureId(null);

          if (isValidPbrSurfaceTextureId(rawPbr)) {
            const hitDrawnId = engineRef.current?.pickDrawnObjectAtClientPoint(
              e.clientX,
              e.clientY
            );
            if (hitDrawnId) {
              handleApplyPbrSurfaceTexture(rawPbr, { kind: 'drawn', id: hitDrawnId });
              return;
            }
            const hitPartId = engineRef.current?.pickPartAtClientPoint(
              e.clientX,
              e.clientY
            );
            if (hitPartId) {
              handleApplyPbrSurfaceTexture(rawPbr, { kind: 'part', id: hitPartId });
              return;
            }
            handleApplyPbrSurfaceTexture(rawPbr);
            return;
          }

          // External files dragged in from outside the app (desktop/Finder/Explorer)
          const droppedFiles = e.dataTransfer.files;
          if (droppedFiles && droppedFiles.length > 0) {
            const file = droppedFiles[0];
            if (file) {
              const lower = file.name.toLowerCase();
              if (lower.endsWith('.glb') || lower.endsWith('.gltf') || lower.endsWith('.obj') || lower.endsWith('.stl')) {
                handleImportLocal3DModelFile(file);
                return;
              }
              if (file.type.startsWith('video/') || lower.endsWith('.mp4') || lower.endsWith('.webm')) {
                const videoUrl = URL.createObjectURL(file);
                setCanvaTextStyle((prev) => ({ ...prev, videoUrl, videoOnText: true, effect: 'video' }));
                setCanvaTextOverlayVisible(true);
                showNotice('info', `Dropped video "${file.name}" onto Text Layer.`);
                return;
              }
              if (file.type.startsWith('text/') || lower.endsWith('.txt') || lower.endsWith('.json')) {
                void file.text().then((content) => {
                  const trimmed = content.trim();
                  if (!trimmed) return;
                  if (lower.endsWith('.json')) {
                    handleRunMegaCodeBuild(trimmed);
                  } else {
                    setCanvaTextStyle((prev) => ({ ...prev, text: trimmed.slice(0, 140) }));
                    setCanvaTextOverlayVisible(true);
                    showNotice('info', `Dropped text from "${file.name}".`);
                  }
                });
                return;
              }
              if (file.type.startsWith('image/')) {
                const imgUrl = URL.createObjectURL(file);
                const worldPt = engineRef.current?.pickSurfaceOrPlaneWorldPoint(e.clientX, e.clientY);
                const spawnPos = worldPt ?? computeUniqueSpawnPosition(drawnObjects.length);
                const newImgObj: DrawnObject3D = {
                  id: `ext-img-${Date.now().toString(36)}`,
                  name: file.name.replace(/\.[^.]+$/, ''),
                  shape: 'rectFrame',
                  position: spawnPos,
                  rotation: [0, 0, 0],
                  scale: [1.4, 1.0, 0.12],
                  uniformScale: 1,
                  color: '#38bdf8',
                  finish: 'glossy',
                  createdAt: Date.now(),
                  surfaceText: file.name.replace(/\.[^.]+$/, '').slice(0, 20),
                };
                setDrawnObjects((prev) => [...prev, newImgObj]);
                setSelectedDrawnIds([newImgObj.id]);
                showNotice('info', `Dropped image "${file.name}" onto canvas.`);
                void imgUrl;
                return;
              }
            }
          }

          if (isValidHoloShaderId(rawShader) && rawShader !== 'none') {
            const hitDrawnId = engineRef.current?.pickDrawnObjectAtClientPoint(
              e.clientX,
              e.clientY
            );
            handleApplyHoloShader(rawShader, hitDrawnId ?? undefined);
            return;
          }

          // Plain text dragged directly from external browsers, docs, or chat apps
          const extPlainText = e.dataTransfer.getData('text/plain').trim();
          if (
            extPlainText &&
            !extPlainText.startsWith('pbr:') &&
            !isValidPbrSurfaceTextureId(extPlainText) &&
            !isValidHoloShaderId(extPlainText)
          ) {
            setCanvaTextStyle((prev) => ({ ...prev, text: extPlainText.slice(0, 140) }));
            setCanvaTextOverlayVisible(true);
            showNotice('info', `Dropped external text: "${extPlainText.slice(0, 32)}".`);
          }
        }}
        className={`fixed inset-0 w-full h-full z-10 ${
          viewportDragOver
            ? 'ring-2 ring-inset ring-cyan-400/75'
            : ''
        }`}
      />

      {/* Graceful Fallback Notice if WebGL Context Fails — keeps entire HUD & Menus functional */}
      {webglError && (
        <div
          role="status"
          data-testid="webgl-fallback-notice"
          className="fixed inset-x-4 top-24 md:left-1/2 md:-translate-x-1/2 md:w-[420px] z-20 rounded-xl bg-[#071124]/95 border border-amber-400/55 px-4 py-3 text-slate-100 shadow-2xl space-y-2"
        >
          <div className="text-xs font-bold text-amber-200">
            3D WebGL Context Unavailable
          </div>
          <p className="text-[11px] text-slate-300 leading-relaxed">
            {webglError}. All studio menus, ECE PCB simulator, AI+MCP Hub, and shape tools remain active.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="retry-webgl-btn"
              onClick={() => setEngineMountNonce((n) => n + 1)}
              className="px-2.5 py-1 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 text-[11px] font-bold cursor-pointer"
            >
              Retry 3D Viewport
            </button>
            <button
              type="button"
              onClick={() => setWebglError(null)}
              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Non-blocking Drag-and-Drop Shader Hint Banner */}
      {draggingShaderId && (
        <div
          data-testid="shader-drag-hint"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-30 px-3.5 py-1.5 rounded-lg bg-[#070e1c] border border-fuchsia-400/70 text-xs font-semibold text-fuchsia-100 shadow-xl pointer-events-none"
        >
          Drop <span className="text-fuchsia-300">{getHandDrawHoloShader(draggingShaderId)?.label}</span> onto any 3D object in the viewport
        </div>
      )}

      {/* Transparent 2D Holographic Hand Skeleton & Pointer Overlay Canvas (elevated above UI so full hand structure is always visible) */}
      <canvas
        ref={handOverlayCanvasRef}
        className={`fixed inset-0 w-full h-full z-[45] pointer-events-none ${
          handCameraActive || handToolActive ? 'block' : 'hidden'
        }`}
      />

      {/* 3D World-Anchored Floating Inspection Label for Hovered Exploded Parts */}
      <FloatingPartLabel
        ref={floatingLabelRef}
        spec={hoveredPartSpec}
        menuCollapsed={menuCollapsed}
      />

      {/* Canva-Style Editor Shell: Top Bar · Left Icon Rail & Drawer · Bottom Bar · Rulers/Guides/Text Overlay */}
      {!canvaPresentMode && (() => {
        const activeTabIdx = Math.max(
          0,
          projectTabSummaries.findIndex((t) => t.id === activeProjectTabId)
        );
        const activeTabTitle =
          projectTabSummaries[activeTabIdx]?.title ?? 'Design X · Studio';
        const leftOffsetPx = canvaDrawerOpen ? 372 : 68;

        const handleCanvaExportImage = (format: 'png' | 'jpeg' | 'svg' | 'transparent') => {
          const canvasEl = canvasMountRef.current?.querySelector('canvas');
          if (!canvasEl) {
            showNotice('info', '3D viewport canvas unavailable for image export.');
            return;
          }
          try {
            const safeName = activeTabTitle.replace(/[^a-z0-9-_]+/gi, '_').toLowerCase() || 'design-x';
            const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
            const w = canvasEl.width || 1280;
            const h = canvasEl.height || 720;
            const off = document.createElement('canvas');
            off.width = w;
            off.height = h;
            const ctx = off.getContext('2d');
            if (!ctx) return;
            if (format === 'jpeg') {
              ctx.fillStyle = '#0b0d14';
              ctx.fillRect(0, 0, w, h);
            }
            const activeFilter = buildCanvaCanvasFilterCss(canvaImageGrade);
            if (activeFilter !== 'none') ctx.filter = activeFilter;
            if (canvaImageGrade.flipX || canvaImageGrade.flipY) {
              ctx.translate(canvaImageGrade.flipX ? w : 0, canvaImageGrade.flipY ? h : 0);
              ctx.scale(canvaImageGrade.flipX ? -1 : 1, canvaImageGrade.flipY ? -1 : 1);
            }
            ctx.drawImage(canvasEl, 0, 0, w, h);
            const dataUrl = off.toDataURL(mime, format === 'jpeg' ? 0.92 : 1);
            const link = document.createElement('a');
            if (format === 'svg') {
              const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><image href="${dataUrl}" width="${w}" height="${h}" /></svg>`;
              const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
              const url = URL.createObjectURL(blob);
              link.href = url;
              link.download = `${safeName}.svg`;
              link.click();
              window.setTimeout(() => URL.revokeObjectURL(url), 1000);
            } else {
              link.href = dataUrl;
              link.download = `${safeName}.${format === 'jpeg' ? 'jpg' : 'png'}`;
              link.click();
            }
            showNotice('info', `Exported "${activeTabTitle}" as ${format.toUpperCase()}.`);
          } catch {
            showNotice('info', 'Unable to capture WebGL frame in this browser context.');
          }
        };

        return (
          <>
            <CanvaRulerGuidesOverlay
              leftOffsetPx={leftOffsetPx}
              topOffsetPx={52}
              bottomOffsetPx={40}
              showRulers={canvaShowRulers}
              showGuides={canvaShowGuides}
              aspectPreset={canvaAspectPreset}
              vignetteStrength={canvaImageGrade.vignette}
              textOverlay={{
                text: canvaTextStyle.text,
                fontFamily: canvaTextStyle.fontFamily,
                fontSize: canvaTextStyle.fontSize,
                bold: canvaTextStyle.bold,
                italic: canvaTextStyle.italic,
                underline: canvaTextStyle.underline,
                color: canvaTextStyle.color,
                align: canvaTextStyle.align,
                lineSpacing: canvaTextStyle.lineSpacing,
                letterSpacing: canvaTextStyle.letterSpacing,
                effect: 'none',
                transparency: canvaTextStyle.transparency,
                visible: false,
              }}
            />

            <CanvaTextLayer
              visible={canvaTextOverlayVisible}
              textStyle={canvaTextStyle}
            />

            <CanvaTopBar
              designName={activeTabTitle}
              onDesignNameChange={(nextName) => {
                setProjectTabs((prev) =>
                  prev.map((tab) =>
                    tab.id === activeProjectTabId ? { ...tab, title: nextName } : tab
                  )
                );
              }}
              aspectPreset={canvaAspectPreset}
              onAspectPresetChange={(preset) => {
                setCanvaAspectPreset(preset);
                showNotice('info', `Canvas resized to ${preset === 'full' ? 'Full Viewport' : preset.toUpperCase()}.`);
              }}
              canUndo={commonUndoStack.length > 0}
              canRedo={commonRedoStack.length > 0}
              onUndo={handleUndoCommon}
              onRedo={handleRedoCommon}
              showRulers={canvaShowRulers}
              onToggleRulers={() => setCanvaShowRulers((v) => !v)}
              showGuides={canvaShowGuides}
              onToggleGuides={() => setCanvaShowGuides((v) => !v)}
              onNewBlankPage={handleCreateProjectTab}
              onImport3DFile={() => local3dImportInputRef.current?.click()}
              onOpenPositionPanel={() => {
                setCanvaSection('elements');
                setCanvaDrawerOpen(true);
              }}
              onOpenLayersPanel={() => {
                setCanvaSection('projects');
                setCanvaDrawerOpen(true);
              }}
              onTogglePresent={() => {
                setCanvaPresentMode(true);
                showNotice('info', 'Presentation Mode ON — press Exit Present or Esc.');
              }}
              onShare={() => void handleOpenQrDownload()}
              onExportImage={handleCanvaExportImage}
              onExportGlb={() => void handleExportDrawnGlb()}
              onExportJson={handleExportLocalJson}
              classicLabOpen={classicLabOpen}
              onToggleClassicLab={() => setClassicLabOpen((v) => !v)}
              onOpenAiHub={() => {
                setAiMcpHubTab('chat');
                setAiMcpHubTabNonce((n) => n + 1);
                setAiMcpHubOpen(true);
              }}
              onOpenBlenderStudio={() => setBlenderCompleteOpen(true)}
              scriptingOpen={scriptingOpen}
              onOpenScripting={() => setScriptingOpen((v) => !v)}
              studioBackground={studioBackground}
              liveCameraBg={liveCameraBg}
              onToggleLiveCameraHand={() => void handleToggleLiveCameraBg()}
              coordGridVisible={coordGridVisible}
              onSelectBackgroundOption={handleSelectBackgroundOption}
              onSelectBgColor={(hex, label) => {
                if (liveCameraBgRef.current) void handleToggleLiveCameraBg(false);
                setCoordGridVisible(false);
                setStudioBackground((prev) => ({
                  ...prev,
                  preset: 'stark_lab',
                  label,
                  skyTop: hex,
                  skyBottom: hex,
                  sceneKind: 'lab',
                }));
                showNotice('info', `Background color set to ${hex}.`);
              }}
              designLocked={designLocked}
              onToggleDesignLock={() => handleToggleDesignLock()}
              penToolActive={penToolActive}
              onTogglePenTool={() => handleTogglePenTool()}
              onResetFrame={handleResetFrameView}
              onToggleCoordGrid={() => {
                const next = !coordGridVisibleRef.current;
                setCoordGridVisible(next);
                showNotice('info', `Background grid ${next ? 'ON' : 'OFF'}.`);
              }}
              onOpenYoloTripo={() => setYoloTripoOpen(true)}
              onOpenBlenderPipeline={() => setBlenderPipelineOpen(true)}
              onOpenReferenceVerify={() => {
                setRefVerifyQuery('car tire');
                setRefVerifyOpen(true);
              }}
              cloudUserEmail={cloudUser?.email ?? null}
              cloudSyncStatus={cloudSyncStatus}
              onCloudSignIn={() => void handleCloudSignIn()}
              onCloudSignOut={() => void handleCloudSignOut()}
            />

            {/* Persistent Visible Project Tabs Strip (switch between Project 1, Project 2, ...) */}
            <nav
              data-testid="visible-project-tabs-strip"
              aria-label="Project Tabs"
              className="fixed top-[52px] left-0 right-0 z-30 h-[30px] bg-[#0b0e17] border-b border-[#1f2538] px-3 flex items-center gap-1.5 overflow-x-auto select-none"
            >
              {projectTabSummaries.map((tab, idx) => {
                const isActive = tab.id === activeProjectTabId;
                return (
                  <div
                    key={tab.id}
                    className={`h-[22px] rounded-md px-2 text-[10.5px] font-medium inline-flex items-center gap-1.5 shrink-0 border transition-colors ${
                      isActive
                        ? 'bg-[#7c3aed]/25 border-[#7c3aed]/65 text-white'
                        : 'bg-[#131726] border-[#222940] text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    <button
                      type="button"
                      data-testid={`project-tab-btn-${idx + 1}`}
                      onClick={() => handleSelectProjectTab(tab.id)}
                      className="cursor-pointer whitespace-nowrap max-w-[160px] truncate"
                    >
                      {tab.title}
                    </button>
                    {projectTabSummaries.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Close ${tab.title}`}
                        onClick={() => handleCloseProjectTab(tab.id)}
                        className="text-slate-400 hover:text-rose-300 cursor-pointer leading-none"
                      >
                        ×
                      </button>
                    )}
                  </div>
                );
              })}
              <button
                type="button"
                data-testid="project-tabs-strip-add-btn"
                onClick={handleCreateProjectTab}
                className="h-[22px] px-2 rounded-md bg-[#14192a] hover:bg-[#1d243b] border border-dashed border-[#344066] text-emerald-300 text-[10.5px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer whitespace-nowrap"
              >
                + New Tab
              </button>
            </nav>

            {penToolActive && (
              <div
                data-testid="pen-tool-mini-bar"
                className="fixed top-[88px] left-1/2 -translate-x-1/2 z-40 h-9 px-2.5 rounded-lg bg-[#0e111a] border border-sky-400/50 shadow-2xl flex items-center gap-2 text-[11px] text-slate-100"
              >
                <span className="font-semibold text-sky-300 whitespace-nowrap shrink-0">Pen Draw</span>
                <div className="w-px h-4 bg-[#252b40]" />
                {(['#ef4444', '#22c55e', '#38bdf8', '#f59e0b', '#a855f7', '#ffffff'] as const).map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Pen color ${hex}`}
                    onClick={() => {
                      setDrawColor(hex);
                      setDrawMaterialPreset('none');
                    }}
                    style={{ backgroundColor: hex }}
                    className={`w-4 h-4 rounded-full border cursor-pointer ${
                      drawColor.toLowerCase() === hex ? 'border-white scale-110' : 'border-white/30'
                    }`}
                  />
                ))}
                <div className="w-px h-4 bg-[#252b40]" />
                <button
                  type="button"
                  onClick={() => {
                    setActiveDrawTool('line3d');
                    setPointerDrawArmed(true);
                  }}
                  className="h-6 px-2 rounded bg-[#1a2034] hover:bg-[#252d47] text-[10.5px] font-medium cursor-pointer"
                >
                  Line
                </button>
                <button
                  type="button"
                  onClick={handleUndoCommon}
                  className="h-6 px-2 rounded bg-[#1a2034] hover:bg-[#252d47] text-[10.5px] font-medium cursor-pointer"
                >
                  Undo
                </button>
                <button
                  type="button"
                  onClick={() => handleTogglePenTool(false)}
                  className="h-6 px-2.5 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-[10.5px] cursor-pointer"
                >
                  Done
                </button>
              </div>
            )}

            <CanvaSidebar
              activeSection={canvaSection}
              drawerOpen={canvaDrawerOpen}
              onSelectSection={(sec) => {
                if (sec === canvaSection && canvaDrawerOpen) {
                  setCanvaDrawerOpen(false);
                } else {
                  setCanvaSection(sec);
                  setCanvaDrawerOpen(true);
                }
              }}
              onCollapseDrawer={() => setCanvaDrawerOpen(false)}
              presets={PRESET_MODELS}
              activeModelId={activeModel.id}
              onSelectPreset={handleSelectPreset}
              onQuickBuildModular={(kind) => handleBuildModularObject(kind)}
              onNewBlankPage={handleCreateProjectTab}
              onSpawnShape={(shape) => handleSelectDrawTool(shape, true)}
              selectedObj={primarySelectedDrawn}
              drawnObjects={drawnObjects}
              onSelectDrawn={(id) => handleSelectDrawnObject(id, false)}
              onUpdateDrawn={(id, patch) => handleUpdateDrawnObject(id, patch)}
              onDuplicateSelected={handleDuplicateSelectedDrawn}
              onDeleteSelected={handleDeleteSelectedAny}
              onMergeSelected={handleMergeDrawn}
              onRotateSelectedByDeg={handleRotateSelectedByDeg}
              onScaleSelectedByDelta={handleScaleSelectedByDelta}
              onCenterSelected={() => {
                const selId = selectedDrawnIds[selectedDrawnIds.length - 1];
                if (selId) handleCenterDrawnObject(selId);
              }}
              textStyle={canvaTextStyle}
              textOverlayVisible={canvaTextOverlayVisible}
              onTextStyleChange={(patch) =>
                setCanvaTextStyle((prev) => ({ ...prev, ...patch }))
              }
              onToggleTextOverlayVisible={() => setCanvaTextOverlayVisible((v) => !v)}
              onApplyTextToSelected3D={() => {
                if (!primarySelectedDrawn) {
                  handleSelectDrawTool('box', true);
                  showNotice('info', 'Spawned a 3D plaque — select it to stamp text.');
                  return;
                }
                handleUpdateDrawnObject(primarySelectedDrawn.id, {
                  surfaceText: canvaTextStyle.text,
                  surfaceTextColor: canvaTextStyle.color,
                });
                showNotice('info', `Stamped "${canvaTextStyle.text}" onto ${primarySelectedDrawn.name}.`);
              }}
              onImport3DFile={() => local3dImportInputRef.current?.click()}
              onOpenImageTo3D={() => openDrawerToTab('image3d')}
              savedModels={savedLocalModels}
              onLoadSavedModel={handleLoadLocalModel}
              imageGrade={canvaImageGrade}
              onImageGradeChange={(patch) =>
                setCanvaImageGrade((prev) => ({ ...prev, ...patch }))
              }
              onResetImageGrade={() => {
                setCanvaImageGrade({ ...DEFAULT_CANVA_IMAGE_GRADE });
                showNotice('info', 'Reset image adjustments to default.');
              }}
              onActivateCrop={() => handleSelectPhotoshopTool('crop')}
              onToggleSoloCanvas={() => setSoloDrawCanvas((prev) => !prev)}
              soloCanvas={soloDrawCanvas}
              isRecordingVideo={isRecordingVideo}
              recordingSeconds={recordingSeconds}
              onToggleRecordVideo={handleToggleRecordVideo}
              animationsPlaying={animationsPlaying}
              onToggleAnimationsPlaying={handleToggleAnimationsPlaying}
              onRunAutoAnimate={handleTriggerAutoAssemblyAnimation}
              onSelectAnimationEffect={(animName) => {
                if (!animationsPlaying) handleToggleAnimationsPlaying();
                showNotice('info', `Applied "${animName}" animation preset.`);
              }}
              gestureVoiceFeedbackEnabled={gestureVoiceFeedbackEnabled}
              onToggleGestureVoiceFeedback={handleToggleGestureVoiceFeedback}
              voiceAutoSpeakEnabled={voiceAutoSpeakEnabled}
              onToggleVoiceAutoSpeak={() => setVoiceAutoSpeakEnabled((prev) => !prev)}
              voiceConnected={voiceStatus === 'connected' || voiceStatus === 'connecting'}
              onToggleVoice={() => void handleToggleVoice()}
              onReplayVoice={handleReplayVoiceAnswer}
              lastVoiceReply={lastVoiceReplyText}
              studioBackground={studioBackground}
              liveCameraBg={liveCameraBg}
              onSelectBackgroundPreset={handleSelectBackgroundPreset}
              onApplyCustomBackgroundPrompt={handleApplyCustomBackgroundPrompt}
              onToggleLiveCameraBg={() => void handleToggleLiveCameraBg()}
              drawColor={drawColor}
              onDrawColorChange={(hex) => {
                setDrawColor(hex);
                setDrawMaterialPreset('none');
              }}
              lineRadius={lineRadius}
              onLineRadiusChange={setLineRadius}
              onActivateDrawTool={() => handleSelectPhotoshopTool('brush')}
              onActivateHandTool={() => handleSelectPhotoshopTool('hand_pan')}
              onOpenHandDrawStudio={() => setHandDrawOpen(true)}
              psDockVisible={psDockVisible}
              onTogglePsDock={() => setPsDockVisible((v) => !v)}
              projectTabs={projectTabSummaries}
              activeProjectTabId={activeProjectTabId}
              onSelectProjectTab={handleSelectProjectTab}
              onCloseProjectTab={handleCloseProjectTab}
              lockedIds={canvaLockedIds}
              onToggleLockObject={(id) => {
                setCanvaLockedIds((prev) => {
                  const next = new Set(prev);
                  if (next.has(id)) next.delete(id);
                  else next.add(id);
                  return next;
                });
              }}
              onOpenBlenderStudio={() => setBlenderCompleteOpen(true)}
              onOpenScripting={() => setScriptingOpen(true)}
              onOpenQuickEdit={() => {
                setQuickEditTarget(
                  primarySelectedDrawn
                    ? { kind: 'drawn', id: primarySelectedDrawn.id, name: primarySelectedDrawn.name }
                    : selectedPart
                      ? { kind: 'part', id: selectedPart.id, name: selectedPart.name }
                      : { kind: 'model', id: activeModel.id, name: activeModel.name }
                );
                setQuickEditOpen(true);
              }}
              onOpenEceLab={() => openDrawerToTab('ece')}
              onOpenCameraScanner={() => setCameraScannerOpen(true)}
              onOpenLive3DCreator={() => setLive3DCreatorOpen(true)}
              onOpenSemanticInspector={() => setSemanticInspectorOpen((v) => !v)}
              onOpenQrDownload={() => void handleOpenQrDownload()}
              onToggleGameDrive={() => setGameDriveActive((v) => !v)}
              gameDriveActive={gameDriveActive}
              fourSideRotateEnabled={fourSideRotateEnabled}
              onToggleFourSideRotate={() => {
                const next = !fourSideRotateEnabled;
                setFourSideRotateEnabled(next);
                showNotice(
                  'info',
                  next
                    ? '4-Side Rotate Buttons enabled — click any 3D object to show them.'
                    : '4-Side Rotate Buttons turned OFF.'
                );
              }}
              onToggleClassicLab={() => setClassicLabOpen((v) => !v)}
              onRunAiPrompt={(prompt) => void handleRunVoiceCommand(prompt)}
              onOpenAiMcpHub={() => {
                setAiMcpHubTab('chat');
                setAiMcpHubTabNonce((n) => n + 1);
                setAiMcpHubOpen(true);
              }}
              onRunNotice={(msg) => showNotice('info', msg)}
              onSpawnMegaItem={(item) => handleSpawnMegaItem(item)}
              onApplyMegaColor={(hex, label) => handleApplyMegaColor(hex, label)}
              onApplyMegaColorMerge={(a, b, ratio, label) => handleApplyMegaColorMerge(a, b, ratio, label)}
              onApplyMegaAnimation={(preset) => handleApplyMegaAnimation(preset)}
              onRunMegaCodeBuild={handleRunMegaCodeBuild}
              onBuildAiPcb={handleBuildAiPcb}
              onSyncAllMcpApps={() => void handleSyncAllMcpServers()}
              onSpawnPrecisionCar={handleSpawnPrecisionCar}
              onSpawnPrecisionLorry={handleSpawnPrecisionLorry}
              onSpawnPrecisionHouse={handleSpawnPrecisionHouse}
              onToggleHouseRoof={() => handleToggleHouseRoof()}
              onAddFanInsideHouse={handleAddFanInsideHouse}
              onSpawnTextSquare={() => handleSpawnTextSquare('DESIGN X')}
              onSpawnIronManSharp={handleSpawnIronManMarkVI}
              onOpenEdgeContourPipeline={() => setYoloTripoOpen(true)}
              onRunAutoConnectSelected={handleRunAutoConnectSelected}
              onRunAiSelfHeal={() => void handleRunAiSelfHealRebuild()}
              onOpenBlenderPipeline={() => setBlenderPipelineOpen(true)}
            />

            <CanvaBottomBar
              leftOffsetPx={leftOffsetPx}
              pageIndex={activeTabIdx}
              pageCount={projectTabSummaries.length}
              onPrevPage={() => {
                const prevIdx = Math.max(0, activeTabIdx - 1);
                const target = projectTabSummaries[prevIdx];
                if (target) handleSelectProjectTab(target.id);
              }}
              onNextPage={() => {
                const nextIdx = Math.min(projectTabSummaries.length - 1, activeTabIdx + 1);
                const target = projectTabSummaries[nextIdx];
                if (target) handleSelectProjectTab(target.id);
              }}
              onAddPage={handleCreateProjectTab}
              zoomPercent={canvaZoomPercent}
              onZoomChange={(pct) => {
                const clamped = Math.max(25, Math.min(200, Math.round(pct)));
                const ratio = clamped / Math.max(25, canvaZoomPercent);
                setCanvaZoomPercent(clamped);
                if (Math.abs(ratio - 1) > 0.01) {
                  engineRef.current?.scaleActiveTargetByFactor(ratio);
                }
              }}
              onResetZoom={() => {
                setCanvaZoomPercent(100);
                engineRef.current?.resetActiveModelTransform();
              }}
              showRulers={canvaShowRulers}
              onToggleRulers={() => setCanvaShowRulers((v) => !v)}
              showGuides={canvaShowGuides}
              onToggleGuides={() => setCanvaShowGuides((v) => !v)}
              coordGridVisible={coordGridVisible}
              onToggleCoordGrid={() => {
                const next = !coordGridVisibleRef.current;
                setCoordGridVisible(next);
                showNotice(
                  'info',
                  next
                    ? '3D Coordinate Grid & dynamic XYZ object markers enabled.'
                    : '3D Coordinate Grid fading out.'
                );
              }}
              sizeMeasureVisible={sizeMeasureVisible}
              onToggleSizeMeasure={() => setSizeMeasureVisible((v) => !v)}
            />
          </>
        );
      })()}

      {/* Minimal Exit Present Control when in Fullscreen Presentation Mode */}
      {canvaPresentMode && (
        <button
          type="button"
          data-testid="canva-exit-present"
          onClick={() => setCanvaPresentMode(false)}
          className="fixed top-4 right-4 z-50 h-8 px-3 rounded-lg bg-[#0e111a] border border-[#2c334d] text-[12px] font-medium text-slate-100 hover:bg-[#1a1f30] cursor-pointer"
        >
          Exit Present
        </button>
      )}

      {/* Classic Stark HoloLab Inspector (toggled from Canva Top Bar "3D Lab" or Apps Drawer) */}
      {classicLabOpen && (
      <LabErrorBoundary
        variant="panel"
        scopeLabel="Left Lab Menu"
        containerClassName="fixed left-3 top-[60px] z-30 w-[min(368px,calc(100vw-1.5rem))] rounded-xl bg-slate-950/95 border border-rose-500/50 p-3 text-slate-100 shadow-lg space-y-2"
      >
        <LeftMenuBox
          collapsed={menuCollapsed}
          onToggleCollapsed={() => setMenuCollapsed((c) => !c)}
          autoRotateEnabled={autoRotateEnabled}
          onToggleAutoRotate={() => {
            const next = !autoRotateEnabled;
            setAutoRotateEnabled(next);
            showNotice('info', next ? 'Auto-Rotation ON' : 'Auto-Rotation OFF (Locked)');
          }}
          embeddedHeaderContent={
            <>
              <ProjectTabBar
                tabs={projectTabSummaries}
                activeTabId={activeProjectTabId}
                onSelectTab={handleSelectProjectTab}
                onCreateTab={handleCreateProjectTab}
                onCloseTab={handleCloseProjectTab}
              />
              <StudioMenuBar
                activePsTool={activePsTool}
                psDockVisible={psDockVisible}
                onTogglePsDock={() => setPsDockVisible((prev) => !prev)}
                handDrawOpen={handDrawOpen}
                onToggleHandDrawOpen={() => setHandDrawOpen((prev) => !prev)}
                soloCanvas={soloDrawCanvas}
                onToggleSoloCanvas={() => setSoloDrawCanvas((prev) => !prev)}
                liveCameraBg={liveCameraBg}
                onToggleLiveCameraBg={() => void handleToggleLiveCameraBg()}
                studioBackground={studioBackground}
                onSelectBackgroundPreset={handleSelectBackgroundPreset}
                onApplyCustomBackgroundPrompt={handleApplyCustomBackgroundPrompt}
                coordGridVisible={coordGridVisible}
                onToggleCoordGrid={() => {
                  const next = !coordGridVisibleRef.current;
                  setCoordGridVisible(next);
                  if (next) setHudSettingsOpen(true);
                  showNotice(
                    'info',
                    next
                      ? '3D Coordinate Grid & dynamic XYZ object markers enabled.'
                      : '3D Coordinate Grid fading out.'
                  );
                }}
                coordGridShadowIntensity={coordGridShadowIntensity}
                onCoordGridShadowIntensityChange={(val) =>
                  setCoordGridShadowIntensity(clampCoordGridShadowIntensity(val, 0.55))
                }
                sizeMeasureVisible={sizeMeasureVisible}
                onToggleSizeMeasure={() => setSizeMeasureVisible((prev) => !prev)}
                measurementUnit={measurementUnit}
                onMeasurementUnitChange={setMeasurementUnit}
                onResetAxisOrigin={handleResetAxisOrigin}
                canUndo={commonUndoStack.length > 0}
                canRedo={commonRedoStack.length > 0}
                onUndo={handleUndoCommon}
                onRedo={handleRedoCommon}
                hasSelectedDrawn={selectedDrawnIds.length > 0}
                canDeleteSelectedAny={canDeleteSelectedAny}
                clipboardCount={copiedDrawnObjects.length}
                drawnCount={drawnObjects.length}
                onCopySelected={handleCopySelectedDrawn}
                onCutSelected={handleCutSelectedDrawn}
                onPasteClipboard={handlePasteCopiedDrawn}
                onDuplicateSelected={handleDuplicateSelectedDrawn}
                onSelectAllDrawn={handleSelectAllDrawn}
                onDeleteSelectedAny={handleDeleteSelectedAny}
                onCenterSelected={() => {
                  const selId = selectedDrawnIds[selectedDrawnIds.length - 1];
                  if (selId) handleCenterDrawnObject(selId);
                }}
                onRotateSelectedByDeg={handleRotateSelectedByDeg}
                onScaleSelectedByDelta={handleScaleSelectedByDelta}
                onSnapMatchSelected={handleSnapMatchDrawn}
                onMergeSelected={handleMergeDrawn}
                canMatchPair={selectedDrawnIds.length >= 2 || drawnObjects.length >= 2}
                onClearAllDrawn={handleClearAllDrawn}
                onExportJson={handleExportLocalJson}
                onExportGlb={() => void handleExportDrawnGlb()}
                onImport3DModelFile={() => local3dImportInputRef.current?.click()}
                onOpenImageTo3DTab={() => openDrawerToTab('image3d')}
                onOpenEceLabTab={() => openDrawerToTab('ece')}
                onOpenAiMcpHub={() => {
                  setAiMcpHubTab('chat');
                  setAiMcpHubTabNonce((n) => n + 1);
                  setAiMcpHubOpen(true);
                }}
                onOpenQrDownload={() => void handleOpenQrDownload()}
                gameDriveActive={gameDriveActive}
                onToggleGameDrive={() => setGameDriveActive((v) => !v)}
                handDrawTrackingActive={handDrawTrackingActive}
                onToggleHandDrawTracking={handleToggleHandDrawTracking}
                gestureVoiceFeedbackEnabled={gestureVoiceFeedbackEnabled}
                onToggleGestureVoiceFeedback={handleToggleGestureVoiceFeedback}
                onTriggerAutoAssemblyAnimation={handleTriggerAutoAssemblyAnimation}
                onQuickSpawnShape={(shape) => handleSelectDrawTool(shape, true)}
                onQuickBuildModular={(kind) => handleBuildModularObject(kind)}
                autoRotateEnabled={autoRotateEnabled}
                onToggleAutoRotate={() => {
                  const next = !autoRotateEnabled;
                  setAutoRotateEnabled(next);
                  showNotice('info', next ? 'Auto-Rotation ON' : 'Auto-Rotation OFF (Locked)');
                }}
                onOpenCameraScanner={() => setCameraScannerOpen(true)}
                onOpenLive3DCreator={() => setLive3DCreatorOpen(true)}
                hudSettingsOpen={hudSettingsOpen}
                onToggleHudSettings={() => setHudSettingsOpen((prev) => !prev)}
                semanticInspectorOpen={semanticInspectorOpen}
                onToggleSemanticInspector={() => setSemanticInspectorOpen((prev) => !prev)}
                fourSideRotateEnabled={fourSideRotateEnabled}
                onToggleFourSideRotate={() => {
                  const next = !fourSideRotateEnabled;
                  setFourSideRotateEnabled(next);
                  showNotice(
                    'info',
                    next
                      ? '4-Side Rotate Buttons enabled — click any 3D object to show them.'
                      : '4-Side Rotate Buttons turned OFF.'
                  );
                }}
                blenderCompleteOpen={blenderCompleteOpen}
                onToggleBlenderComplete={() => setBlenderCompleteOpen((prev) => !prev)}
              />
              <PhotoshopToolsDock
                visible={psDockVisible}
                activeTool={activePsTool}
                onSelectTool={handleSelectPhotoshopTool}
                foregroundColor={drawColor}
                backgroundColor={drawBgColor}
                onForegroundColorChange={(hex) => {
                  setDrawColor(hex);
                  setDrawMaterialPreset('none');
                }}
                onBackgroundColorChange={setDrawBgColor}
                onSwapColors={handleSwapFgBgColors}
              />
            </>
          }
          activeTab={activeTab}
          onTabChange={setActiveTab}
          presets={PRESET_MODELS}
          customModels={customModelList}
          activeModel={activeModel}
          onSelectPreset={handleSelectPreset}
          onSelectModelById={handleSelectModelById}
          isGenerating={isGenerating}
          onGenerateObject={handleGenerateObject}
          renderMode={renderMode}
          onRenderModeChange={setRenderMode}
          voiceStatus={voiceStatus}
          onToggleVoice={handleToggleVoice}
          onOpenVoiceReference={() => setVoiceRefOpen(true)}
          isRunningVoiceCommand={isRunningVoiceCommand}
          lastVoiceCommandSummary={lastVoiceCommandSummary}
          onRunVoiceCommand={(instruction) => void handleRunVoiceCommand(instruction)}
          onQuickVoiceToolCommand={handleVoiceToolCommand}
          handCameraActive={handCameraActive}
          onToggleHandCamera={handleToggleHandCamera}
          gestureSnapshot={gestureSnapshot}
          videoRef={videoRef}
          sculptMode={sculptMode}
          onToggleSculptMode={() => {
            const next = !sculptMode;
            setSculptMode(next);
            if (next && !handCameraActive) {
              void handleToggleHandCamera();
            }
          }}
          explodeLevel={explodeLevel}
          onExplodeChange={handleExplodeChange}
          selectedPart={selectedPart}
          selectedPartId={selectedPartId}
          selectedPartIds={selectedPartIds}
          bulkSelectMode={bulkSelectMode}
          onToggleBulkSelectMode={handleToggleBulkSelectMode}
          onToggleSelectAllParts={handleToggleSelectAllParts}
          onSelectPartsByIds={handleSelectPartsByIds}
          partOverrides={partOverrides}
          onSelectPart={handleSelectPartWithSound}
          onToggleRemovePart={handleToggleRemovePart}
          onResetAllParts={handleResetAllParts}
          isRedesigning={isRedesigning}
          onUpdatePartOverride={handleUpdatePartOverride}
          onUpdateBulkPartOverride={handleUpdateBulkPartOverride}
          onAiRedesignPart={handleAiRedesignPart}
          onResetPartOverride={handleResetPartOverride}
          onResetBulkPartOverrides={handleResetBulkPartOverrides}
          onAddComponent={(templateId) => handleAddComponent(templateId)}
          onDuplicatePart={handleDuplicatePart}
          onMirrorPart={handleMirrorPart}
          onDeletePart={handleDeletePart}
          onExportModel={(format) => void handleExportModel(format)}
          rigSkeletonEnabled={rigSkeletonEnabled}
          onToggleRigSkeleton={handleToggleRigSkeleton}
          onAutoFixRenderIssues={handleAutoFixRenderIssues}
          activeAction={activeAction}
          onActionChange={handleActionChange}
          simulationConfig={simulationConfig}
          onUpdateSimulation={handleUpdateSimulation}
          componentStress={componentStress}
          onUpdateComponentStress={handleUpdateComponentStress}
          wearMode={wearMode}
          onToggleWearMode={() => setWearMode((w) => !w)}
          gravityPhysics={gravityPhysics}
          onToggleGravityPhysics={handleToggleGravityPhysics}
          collisionMetrics={collisionMetrics}
          onTriggerCollisionPulse={handleTriggerCollisionPulse}
          onResetCollisionMetrics={handleResetCollisionMetrics}
          onResetCamera={() => engineRef.current?.resetCamera()}
          gallery={gallery}
          onCaptureView={handleCaptureView}
          onRestoreSnapshot={handleRestoreSnapshot}
          onDeleteSnapshot={handleDeleteSnapshot}
          onSyncCurrentToAr={handleSyncCurrentToAr}
          onSyncSnapshotToAr={handleSyncSnapshotToAr}
          activeBlenderTool={activeBlenderTool}
          assemblyStatus={assemblyStatus}
          customAnimations={customAnimations}
          animationsPlaying={animationsPlaying}
          onBuildModularObject={(kind) => handleBuildModularObject(kind)}
          onReplayAssembly={handleReplayAssembly}
          onTriggerAutoAssemblyAnimation={handleTriggerAutoAssemblyAnimation}
          onRunBlenderTool={(tool) => handleRunBlenderTool(tool)}
          onApplyAnimationPreset={(type, speed) => handleApplyAnimationPreset(type, speed)}
          onToggleAnimationsPlaying={handleToggleAnimationsPlaying}
          onRemovePartAnimation={handleRemovePartAnimation}
          onClearAllAnimations={handleClearAllAnimations}
          onOpenBlenderComplete={() => setBlenderCompleteOpen(true)}
          psDockVisible={psDockVisible}
          gestureVoiceFeedbackEnabled={gestureVoiceFeedbackEnabled}
          onToggleGestureVoiceFeedback={handleToggleGestureVoiceFeedback}
          mcpConnections={mcpConnections}
          onSyncAllMcp={() => void handleSyncAllMcpServers()}
          onOpenMcpManager={() => {
            setAiMcpHubTab('mcp');
            setAiMcpHubTabNonce((n) => n + 1);
            setAiMcpHubOpen(true);
          }}
          lastVoiceReplyText={lastVoiceReplyText}
          onReplayVoiceAnswer={handleReplayVoiceAnswer}
          voiceAutoSpeakEnabled={voiceAutoSpeakEnabled}
          onToggleVoiceAutoSpeak={() => setVoiceAutoSpeakEnabled((prev) => !prev)}
        />
      </LabErrorBoundary>
      )}

      {/* Hidden Local 3D Model (.GLB/.GLTF/.OBJ/.STL) File Input */}
      <input
        ref={local3dImportInputRef}
        type="file"
        accept=".glb,.gltf,.obj,.stl"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleImportLocal3DModelFile(file);
          e.target.value = '';
        }}
      />

      {/* Visual Tamil Spatial Gesture-to-Voice Confirmation Pill */}
      {gestureFeedbackToast && (
        <div
          data-testid="tamil-gesture-feedback-toast"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-40 px-4 py-1.5 rounded-full bg-emerald-950/95 border border-emerald-400/70 shadow-xl flex items-center gap-2 text-xs text-emerald-100 pointer-events-none"
        >
          <span className="font-bold text-emerald-300">{gestureFeedbackToast.tamil}</span>
          <span className="text-slate-400">·</span>
          <span className="text-[11px] text-slate-200">{gestureFeedbackToast.english}</span>
        </div>
      )}

      {/* Unified Right Studio Drawer (Draw + Bend + Smart Merge, Img->3D, AI/3D + Open-Source, ECE/PCB Lab, Shaders & Local Vault) */}
      <LabErrorBoundary
        variant="panel"
        scopeLabel="Unified 3D Studio Drawer"
        containerClassName="fixed right-3 top-20 z-30 w-[min(320px,calc(100vw-1.5rem))] rounded-xl bg-slate-950/95 border border-rose-500/50 p-3 text-slate-100 shadow-lg space-y-2"
      >
        <HandDrawStudioPanel
          open={handDrawOpen}
          onToggleOpen={() => setHandDrawOpen((prev) => !prev)}
          soloCanvas={soloDrawCanvas}
          onToggleSoloCanvas={() => setSoloDrawCanvas((prev) => !prev)}
          liveCameraBg={liveCameraBg}
          onToggleLiveCameraBg={() => void handleToggleLiveCameraBg()}
          handCameraActive={handCameraActive}
          handDrawTrackingActive={handDrawTrackingActive}
          onToggleHandDrawTracking={handleToggleHandDrawTracking}
          twoHandJoinProgress={twoHandJoinProgress}
          pointerDrawArmed={pointerDrawArmed}
          onTogglePointerDrawArmed={setPointerDrawArmed}
          activeTool={activeDrawTool}
          onSelectTool={(tool, spawnImmediate) =>
            handleSelectDrawTool(tool, spawnImmediate)
          }
          drawColor={drawColor}
          onDrawColorChange={(hex) => {
            setDrawColor(hex);
            setDrawMaterialPreset('none');
          }}
          drawFinish={drawFinish}
          onDrawFinishChange={(fin) => {
            setDrawFinish(fin);
            setDrawMaterialPreset('none');
          }}
          drawMaterialPreset={drawMaterialPreset}
          onApplyMaterialPreset={handleApplyMaterialPreset}
          drawHoloShader={drawHoloShader}
          onApplyHoloShader={handleApplyHoloShader}
          coordGridVisible={coordGridVisible}
          onToggleCoordGrid={() => {
            const next = !coordGridVisibleRef.current;
            setCoordGridVisible(next);
            showNotice(
              'info',
              next
                ? '3D Coordinate Grid & dynamic XYZ object markers enabled.'
                : '3D Coordinate Grid fading out.'
            );
          }}
          coordGridShadowIntensity={coordGridShadowIntensity}
          onCoordGridShadowIntensityChange={(val) =>
            setCoordGridShadowIntensity(clampCoordGridShadowIntensity(val, 0.55))
          }
          sizeMeasureVisible={sizeMeasureVisible}
          onToggleSizeMeasure={() => setSizeMeasureVisible((prev) => !prev)}
          measurementUnit={measurementUnit}
          onMeasurementUnitChange={setMeasurementUnit}
          onResetAxisOrigin={handleResetAxisOrigin}
          draggingShaderId={draggingShaderId}
          onDraggingShaderChange={setDraggingShaderId}
          drawEmissiveIntensity={drawEmissiveIntensity}
          onDrawEmissiveIntensityChange={handleDrawEmissiveIntensityChange}
          drawWireframe={drawWireframe}
          onToggleRenderWireframe={handleToggleRenderWireframe}
          lineRadius={lineRadius}
          onLineRadiusChange={setLineRadius}
          planeAxis={planeAxis}
          onPlaneAxisChange={setPlaneAxis}
          planeDepth={planeDepth}
          onPlaneDepthChange={setPlaneDepth}
          axisSnapEnabled={axisSnapEnabled}
          onToggleAxisSnap={() => setAxisSnapEnabled((prev) => !prev)}
          drawnObjects={drawnObjects}
          selectedDrawnIds={selectedDrawnIds}
          hoveredDrawnId={hoveredDrawnId}
          onHoverDrawnObject={setHoveredDrawnId}
          onSelectDrawnObject={handleSelectDrawnObject}
          onUpdateDrawnObject={handleUpdateDrawnObject}
          onCopySelected={handleCopySelectedDrawn}
          onPasteClipboard={handlePasteCopiedDrawn}
          clipboardCount={copiedDrawnObjects.length}
          onSnapMatchSelected={handleSnapMatchDrawn}
          onMergeSelected={handleMergeDrawn}
          onSemanticSmartMerge={handleSemanticSmartMerge}
          onRenameDrawnObject={handleRenameDrawnObject}
          onCenterDrawnObject={handleCenterDrawnObject}
          onDeleteDrawnIds={handleDeleteDrawnIds}
          canDeleteSelectedAny={canDeleteSelectedAny}
          selectedDeleteLabel={selectedDeleteLabel}
          onDeleteSelectedAny={handleDeleteSelectedAny}
          onInstantJoinAttach={handleInstantCreateAndJoin}
          onUndoCommon={handleUndoCommon}
          onRedoCommon={handleRedoCommon}
          canUndo={commonUndoStack.length > 0}
          canRedo={commonRedoStack.length > 0}
          onClearAllDrawn={handleClearAllDrawn}
          isAnalyzingAiShape={isAnalyzingAiShape}
          onAnalyzeAiShape={(prompt) => void handleAnalyzeAiShape(prompt)}
          activeLabModelName={activeModel.name}
          activeModel={activeModel}
          savedModels={savedLocalModels}
          onSaveLocalModel={handleSaveLocalModel}
          onLoadLocalModel={handleLoadLocalModel}
          onDeleteLocalModel={handleDeleteLocalModel}
          onExportLocalJson={handleExportLocalJson}
          onImportLocalJson={handleImportLocalJson}
          onExportDrawnGlb={() => void handleExportDrawnGlb()}
          renameRequestNonce={renameRequestNonce}
          requestedTab={requestedDrawerTab}
          requestedTabNonce={requestedDrawerTabNonce}
          onNudgeActiveModelTransform={(patch) =>
            engineRef.current?.nudgeActiveModelTransform({
              dy: patch.deltaY,
              rotYDeg: patch.deltaRotYDeg,
              scaleDelta: patch.scaleMult ? patch.scaleMult - 1 : undefined,
            })
          }
          onResetActiveModelTransform={() =>
            engineRef.current?.resetActiveModelTransform()
          }
          onSpawnImageTo3D={handleSpawnImageTo3D}
          onAiImageToBlueprint={(prompt, refImage) =>
            void handleGenerateObject(prompt, { referenceImage: refImage, useWebResearch: false })
          }
          smartAction={smartAction}
          onRunSmartActionMode={handleRunSmartActionMode}
          onRunSmartActionPrompt={handleRunSmartActionPrompt}
          isLoadingOpenSource3D={isLoadingOpenSource3D}
          onOpenOpenSource3DModel={(item) => void handleOpenOpenSource3DModel(item)}
          onImportLocal3DModelFile={handleImportLocal3DModelFile}
          onSpawnCircuitObjects={handleSpawnCircuitObjects}
          onSpawnSingleEcePart={handleSpawnSingleEcePart}
          onSetElectronicsPinStates={handleSetElectronicsPinStates}
          onAutoFixBug={handleAutoFixBug}
          onApplyUpgradeProposal={handleApplyUpgradeProposal}
          customLibrary={customComponentLibrary}
          onDownloadOnlineComponent={handleDownloadOnlineComponent}
          onSpawnLibraryItem={handleSpawnLibraryItem}
          onSaveSelectedObjectToLibrary={() => handleSaveSelectedObjectToLibrary()}
          gestureVoiceFeedbackEnabled={gestureVoiceFeedbackEnabled}
          onToggleGestureVoiceFeedback={handleToggleGestureVoiceFeedback}
          onTestGestureFeedback={(ev) => speakGestureFeedback(ev)}
          hudSettingsOpen={hudSettingsOpen}
          onToggleHudSettings={(next) =>
            setHudSettingsOpen((prev) => (next !== undefined ? next : !prev))
          }
          activePbrTextureId={activePbrTextureId}
          draggingPbrTextureId={draggingPbrTextureId}
          onDraggingPbrTextureChange={setDraggingPbrTextureId}
          onApplyPbrTexture={handleApplyPbrSurfaceTexture}
          partOverrides={partOverrides}
          selectedPartId={selectedPartId}
          onSelectPart={(partId) => handleSelectPartWithSound(partId, false)}
        />
      </LabErrorBoundary>

      {/* Interactive 8-Dot Edge & Corner Crop Overlay (Left-drag to crop · Right-click ANY dot to edit ONLY that corner shape!) */}
      <ObjectCropBendOverlay
        selectedObj={primarySelectedDrawn}
        bounds={selectedScreenBounds}
        measurementUnit={measurementUnit}
        disabled={
          designLocked ||
          cameraScannerOpen ||
          live3DCreatorOpen ||
          qrModalOpen ||
          aiMcpHubOpen
        }
        onUpdateObject={handleUpdateDrawnObject}
        onSaveObjectToLibrary={(obj) => handleSaveSelectedObjectToLibrary(obj)}
      />

      {/* 4-Side Directional Object Rotate Buttons — OFF by default; shown ONLY when enabled (Tools/AI) AND an object is clicked */}
      <ObjectFourSideRotateOverlay
        bounds={selectedScreenBounds}
        viewportWidth={viewportSize.w}
        viewportHeight={viewportSize.h}
        safeLeftPx={menuCollapsed ? 76 : 396}
        disabled={
          !shouldShowFourSideRotateOverlay({
            enabledInTools: fourSideRotateEnabled,
            hasClickedDrawnObject: selectedDrawnIds.length > 0,
            hasClickedModelPart: selectedPartIds.length > 0,
            hasActiveBounds: Boolean(selectedScreenBounds?.visible),
            blockedByModalOrCrop:
              cameraScannerOpen ||
              live3DCreatorOpen ||
              qrModalOpen ||
              aiMcpHubOpen ||
              activePsTool === 'crop',
          })
        }
        onRotateSide={(side, stepDeg) => {
          engineRef.current?.rotateActiveTargetBySide(side, stepDeg);
        }}
        onRotateDragDelta={(deltaYawRad, deltaPitchRad, isFinal) => {
          engineRef.current?.rotateActiveTargetByDelta(deltaYawRad, deltaPitchRad, isFinal);
        }}
      />

      {/* Hand Tool (H) Control Bar: Move · Size · Rotate + Size -/+ + Reset + 3D Draw (D) */}
      <HandToolBar
        visible={
          activePsTool === 'hand_pan' &&
          !cameraScannerOpen &&
          !live3DCreatorOpen &&
          !qrModalOpen &&
          !aiMcpHubOpen
        }
        subMode={handSubMode}
        targetLabel={selectedScreenBounds?.name ?? activeModel.name}
        onChangeSubMode={(mode) => {
          setHandSubMode(mode);
          showNotice(
            'info',
            mode === 'move'
              ? 'Hand Tool · Move — Drag on canvas to move the 3D object.'
              : mode === 'size'
                ? 'Hand Tool · Size — Drag down/left to decrease size, up/right to increase.'
                : 'Hand Tool · Rotate — Drag on canvas to rotate the 3D object.'
          );
        }}
        onScaleStep={(factor) => {
          const next = engineRef.current?.scaleActiveTargetByFactor(factor);
          if (typeof next === 'number') {
            showNotice(
              'info',
              `${factor < 1 ? 'Decreased' : 'Increased'} object size to ${Math.round(next * 100)}%.`
            );
          }
        }}
        onResetTransform={() => {
          if (primarySelectedDrawn) {
            handleUpdateDrawnObject(primarySelectedDrawn.id, {
              position: [0, 0.4, 0],
              rotation: [0, 0, 0],
              uniformScale: 1,
            });
          } else if (selectedPartId) {
            handleUpdatePartOverride(selectedPartId, {
              customOffset: [0, 0, 0],
              customRotation: [0, 0, 0],
              scaleMultiplier: [1, 1, 1],
            });
          } else {
            engineRef.current?.resetActiveModelTransform();
          }
          showNotice('info', 'Reset object position, size, and rotation.');
        }}
        onSwitchToDraw={() => handleSelectPhotoshopTool('brush')}
      />

      {/* Real-Time Semantic Scene Inspector & Single-Click Logical Assembly Dock */}
      <LabErrorBoundary variant="panel" scopeLabel="Semantic Scene Inspector">
        <SemanticSceneInspector
          open={semanticInspectorOpen}
          onToggleOpen={() => setSemanticInspectorOpen((prev) => !prev)}
          activeModel={activeModel}
          drawnObjects={drawnObjects}
          onExecuteLogicalMerge={handleExecuteLogicalAssemblyMerge}
          onStageCarAndMotorPair={handleStageCarAndMotorPair}
          onStagePcbAndSensorPair={handleStagePcbAndSensorPair}
          lastMergeSummary={lastSemanticMergeSummary}
        />
      </LabErrorBoundary>

      {/* Draggable Complete Blender A–Z Studio (Workspaces, Object/Edit/Cleanup Tools, 20 Modifiers, Properties, bpy & Docs) */}
      <LabErrorBoundary variant="panel" scopeLabel="Blender A-Z Studio">
        <BlenderCompleteStudioPanel
          open={blenderCompleteOpen}
          onClose={() => setBlenderCompleteOpen(false)}
          activeWorkspace={blenderWorkspace}
          activeMode={blenderMode}
          activeSelectMode={blenderSelectMode}
          xrayEnabled={blenderXrayEnabled}
          drawnObjects={drawnObjects}
          selectedDrawnIds={selectedDrawnIds}
          appliedModifiers={blenderAppliedModifiers}
          hiddenObjectIds={blenderHiddenObjectIds}
          customPropsByObj={blenderCustomPropsByObj}
          scriptLog={blenderScriptLog}
          onExecuteAction={handleBlenderExecuteAction}
          onSpawnObject={(creationId) => handleBlenderSpawnObject(creationId)}
          onSpawnFurniture={(kind) => handleBlenderSpawnFurniture(kind)}
          onSelectObject={(id) => handleSelectDrawnObject(id, false)}
          onToggleHideObject={(id) => {
            setBlenderHiddenObjectIds((prev) => {
              const next = new Set(prev);
              if (next.has(id)) next.delete(id);
              else next.add(id);
              return next;
            });
          }}
          onDeleteObject={(id) => handleDeleteDrawnIds([id])}
          onUpdateObject={(id, patch) => handleUpdateDrawnObject(id, patch)}
          onAddModifier={handleBlenderAddModifier}
          onToggleModifier={(objectId, uid) => {
            setBlenderAppliedModifiers((prev) => ({
              ...prev,
              [objectId]: (prev[objectId] ?? []).map((m) =>
                m.uid === uid ? { ...m, enabled: !m.enabled } : m
              ),
            }));
          }}
          onUpdateModifierStrength={(objectId, uid, strength) => {
            setBlenderAppliedModifiers((prev) => ({
              ...prev,
              [objectId]: (prev[objectId] ?? []).map((m) =>
                m.uid === uid ? { ...m, strength } : m
              ),
            }));
          }}
          onRemoveModifier={(objectId, uid) => {
            setBlenderAppliedModifiers((prev) => ({
              ...prev,
              [objectId]: (prev[objectId] ?? []).filter((m) => m.uid !== uid),
            }));
          }}
          onSetCustomProp={(objectId, key, value) => {
            setBlenderCustomPropsByObj((prev) => {
              const list = (prev[objectId] ?? []).filter((p) => p.key !== key);
              return { ...prev, [objectId]: [...list, { key, value }] };
            });
          }}
          onRemoveCustomProp={(objectId, key) => {
            setBlenderCustomPropsByObj((prev) => ({
              ...prev,
              [objectId]: (prev[objectId] ?? []).filter((p) => p.key !== key),
            }));
          }}
          onRunCommand={handleBlenderRunVoiceCommand}
          onClearScriptLog={() => setBlenderScriptLog([])}
          onCopyText={(text, noticeLabel) => {
            void navigator.clipboard?.writeText(text);
            showNotice('info', noticeLabel);
          }}
          onOpenScripting={() => setScriptingOpen(true)}
        />
      </LabErrorBoundary>

      {/* Right-Click Side Object Edit Bar (Transform, Rotate, Size, Color, BG Color, 4-Side Corners, Modifiers, Animate & AI Agent) */}
      {(() => {
        const effTarget: ObjectQuickEditTarget | null =
          quickEditTarget ??
          (primarySelectedDrawn
            ? { kind: 'drawn', id: primarySelectedDrawn.id, name: primarySelectedDrawn.name }
            : selectedPart
              ? { kind: 'part', id: selectedPart.id, name: selectedPart.name }
              : { kind: 'model', id: activeModel.id, name: activeModel.name });

        const activeDrawnForBar =
          effTarget?.kind === 'drawn'
            ? drawnObjects.find((d) => d.id === effTarget.id) ?? null
            : null;
        const activePartForBar =
          effTarget?.kind === 'part'
            ? activeModel.parts.find((p) => p.id === effTarget.id) ?? null
            : null;
        const activePartOverride =
          effTarget?.kind === 'part' ? partOverrides[effTarget.id] : undefined;

        const degToRad = (d: number) => (d * Math.PI) / 180;
        const radToDeg = (r: number) => (r * 180) / Math.PI;

        const curPos: Vec3Tuple = activeDrawnForBar
          ? activeDrawnForBar.position
          : activePartOverride?.customOffset ?? modelQuickPos;
        const curRotDeg: Vec3Tuple = activeDrawnForBar
          ? [radToDeg(activeDrawnForBar.rotation[0]), radToDeg(activeDrawnForBar.rotation[1]), radToDeg(activeDrawnForBar.rotation[2])]
          : activePartOverride?.customRotation
            ? [radToDeg(activePartOverride.customRotation[0]), radToDeg(activePartOverride.customRotation[1]), radToDeg(activePartOverride.customRotation[2])]
            : modelQuickRotDeg;
        const curScale = activeDrawnForBar
          ? activeDrawnForBar.uniformScale ?? 1
          : activePartOverride?.scaleMultiplier?.[0] ?? modelQuickScale;
        const curColor = activeDrawnForBar
          ? activeDrawnForBar.color
          : activePartOverride?.color ?? activePartForBar?.color ?? '#38bdf8';
        const curFinish: HandDrawFinishType = activeDrawnForBar
          ? activeDrawnForBar.finish
          : 'metallic';
        const curWire = activeDrawnForBar
          ? Boolean(activeDrawnForBar.wireframe)
          : Boolean(activePartOverride?.wireframe);
        const curBend = activeDrawnForBar
          ? activeDrawnForBar.bendAngleDeg ?? 0
          : modelQuickBendDeg;
        const curCorners = activeDrawnForBar?.cornerDeforms ?? modelQuickCorners;

        const applyQuickColor = (hex: string) => {
          if (activeDrawnForBar) {
            handleUpdateDrawnObject(activeDrawnForBar.id, { color: hex });
          } else if (activePartForBar) {
            handleUpdatePartOverride(activePartForBar.id, { color: hex });
          } else {
            activeModel.parts.forEach((p) => {
              handleUpdatePartOverride(p.id, { color: hex });
            });
          }
          showNotice('info', `Updated color to ${hex}.`);
        };

        const applyQuickScale = (nextScale: number) => {
          const clamped = Math.max(0.2, Math.min(2.6, nextScale));
          if (activeDrawnForBar) {
            handleUpdateDrawnObject(activeDrawnForBar.id, { uniformScale: clamped });
          } else if (activePartForBar) {
            handleUpdatePartOverride(activePartForBar.id, { scaleMultiplier: [clamped, clamped, clamped] });
          } else {
            const ratio = clamped / Math.max(0.2, modelQuickScale);
            setModelQuickScale(clamped);
            engineRef.current?.scaleActiveTargetByFactor(ratio);
          }
        };

        const applyQuickRot = (nextDeg: Vec3Tuple) => {
          if (activeDrawnForBar) {
            handleUpdateDrawnObject(activeDrawnForBar.id, {
              rotation: [degToRad(nextDeg[0]), degToRad(nextDeg[1]), degToRad(nextDeg[2])],
            });
          } else if (activePartForBar) {
            handleUpdatePartOverride(activePartForBar.id, {
              customRotation: [degToRad(nextDeg[0]), degToRad(nextDeg[1]), degToRad(nextDeg[2])],
            });
          } else {
            const dy = degToRad(nextDeg[1] - modelQuickRotDeg[1]);
            const dx = degToRad(nextDeg[0] - modelQuickRotDeg[0]);
            setModelQuickRotDeg(nextDeg);
            engineRef.current?.rotateActiveTargetByDelta(dy, dx, true);
          }
        };

        const applyQuickAnim = (anim: PartAnimationType | 'explode' | 'assemble') => {
          if (anim === 'explode') {
            setExplodeLevel(0.85);
            showNotice('info', 'Exploded model parts.');
            return;
          }
          if (anim === 'assemble') {
            handleTriggerAutoAssemblyAnimation();
            return;
          }
          if (anim === 'none') {
            setCustomAnimations({});
            showNotice('info', 'Animations cleared.');
            return;
          }
          const targetParts = activePartForBar ? [activePartForBar] : activeModel.parts.slice(0, 1);
          setCustomAnimations((prev) => {
            const next = { ...prev };
            targetParts.forEach((p) => {
              next[p.id] = { partId: p.id, type: anim, speed: 1.0, amplitude: 0.3, active: true, label: anim };
            });
            return next;
          });
          setAnimationsPlaying(true);
          showNotice('info', `Playing "${anim}" animation.`);
        };

        const runObjectAi = (prompt: string): string => {
          const quickReply = handleRunQuickVoiceIntent(prompt);
          if (quickReply) return quickReply;
          const lower = prompt.toLowerCase();
          if (/(unlock|அன்லாக்|unfreeze)/.test(lower)) {
            handleToggleDesignLock(false);
            return 'Unlocked design — free rotation & 10-finger touch ON.';
          }
          if (/(^|\s)(lock|லாக்|freeze|stiff)(\s|$)/.test(lower)) {
            handleToggleDesignLock(true);
            return 'Locked design stiff in place.';
          }
          if (/(pen tool|draw on top|பென் டூல்)/.test(lower)) {
            handleTogglePenTool(true);
            return 'Pen Tool ON — draw directly on components.';
          }
          if (/(live camera|real camera|கேமரா பேக்ரவுண்ட்)/.test(lower)) {
            if (!liveCameraBgRef.current) void handleToggleLiveCameraBg(true);
            return 'Live Camera background enabled.';
          }
          if (/bg|background|பேக்ரவுண்ட்/.test(lower)) {
            const hex = /red/.test(lower) ? '#2a0c12' : /green/.test(lower) ? '#072219' : /purple|violet/.test(lower) ? '#1e1b4b' : /light|white/.test(lower) ? '#e2e8f0' : '#0b1938';
            setStudioBackground((prev) => ({ ...prev, preset: 'stark_lab', label: 'AI Backdrop', skyTop: hex, skyBottom: hex, sceneKind: 'lab' }));
            return `Changed background to ${hex}.`;
          }
          if (/(red.*green|green.*red)/.test(lower)) {
            handleApplyMegaColorMerge('#ef4444', '#22c55e', 0.5, 'Red + Green Merge', activeDrawnForBar?.id, activePartForBar?.id);
            return `Merged Red + Green onto ${effTarget?.name ?? 'object'}.`;
          }
          if (/pcb|esp32|raspberry|arduino/.test(lower) && /(build|make|create)/.test(lower)) {
            const built = buildAiPcbBoard(prompt);
            handleBuildAiPcb(built);
            return `Built AI PCB: ${built.title} (${built.objects.length} parts).`;
          }
          if (/sync.*mcp|mcp/.test(lower)) {
            void handleSyncAllMcpServers();
            return 'Syncing all MCP server apps.';
          }
          if (/color|paint|கலர்/.test(lower) || /\b(red|blue|green|cyan|gold|yellow|purple|pink|white|black|orange)\b/.test(lower)) {
            const hex = /red/.test(lower) ? '#ef4444' : /cyan/.test(lower) ? '#22d3ee' : /blue/.test(lower) ? '#3b82f6' : /green/.test(lower) ? '#22c55e' : /gold|yellow/.test(lower) ? '#f59e0b' : /purple|violet/.test(lower) ? '#8b5cf6' : /pink/.test(lower) ? '#ec4899' : /white/.test(lower) ? '#f8fafc' : /orange/.test(lower) ? '#f97316' : '#111827';
            applyQuickColor(hex);
            return `Changed ${effTarget?.name ?? 'object'} color to ${hex}.`;
          }
          if (/bigger|increase|large|பெருசா/.test(lower)) {
            applyQuickScale(curScale + 0.2);
            return `Scaled up to ${Math.round(Math.min(2.6, curScale + 0.2) * 100)}%.`;
          }
          if (/smaller|decrease|shrink|சின்னதா/.test(lower)) {
            applyQuickScale(curScale - 0.2);
            return `Scaled down to ${Math.round(Math.max(0.2, curScale - 0.2) * 100)}%.`;
          }
          if (/rotate|turn|சுத்து/.test(lower)) {
            const degMatch = lower.match(/(-?\d+)/);
            const deg = degMatch ? parseInt(degMatch[1], 10) : 45;
            applyQuickRot([curRotDeg[0], curRotDeg[1] + deg, curRotDeg[2]]);
            return `Rotated ${deg}° on Y axis.`;
          }
          if (/bevel|mirror|array|solidify|subsurf|wireframe/.test(lower)) {
            const modId = /mirror/.test(lower) ? 'mirror' : /array/.test(lower) ? 'array' : /solid/.test(lower) ? 'solidify' : /subsurf/.test(lower) ? 'subdivision_surface' : /wire/.test(lower) ? 'wireframe' : 'bevel';
            handleBlenderAddModifier(modId);
            return `Added ${modId.toUpperCase()} modifier.`;
          }
          if (/bend|corner/.test(lower)) {
            const degMatch = lower.match(/(-?\d+)/);
            const deg = degMatch ? parseInt(degMatch[1], 10) : 25;
            if (activeDrawnForBar) handleUpdateDrawnObject(activeDrawnForBar.id, { bendAngleDeg: deg });
            else setModelQuickBendDeg(deg);
            return `Bent corners by ${deg}°.`;
          }
          if (/anim|spin|pulse|float|orbit|explode/.test(lower)) {
            const animType = /explode/.test(lower) ? 'explode' : /pulse/.test(lower) ? 'pulseGlow' : /float|bounce/.test(lower) ? 'bounce' : /orbit/.test(lower) ? 'orbit' : 'spinY';
            applyQuickAnim(animType);
            return `Started ${animType} animation.`;
          }
          if (/reset/.test(lower)) {
            setModelQuickScale(1);
            setModelQuickRotDeg([0, 0, 0]);
            setModelQuickPos([0, 0, 0]);
            engineRef.current?.resetActiveModelTransform();
            return 'Reset transform.';
          }
          void handleRunVoiceCommand(prompt);
          return `Forwarded "${prompt}" to Studio AI Agent.`;
        };

        return (
          <ObjectQuickEditBar
            open={quickEditOpen}
            target={effTarget}
            onClose={() => setQuickEditOpen(false)}
            position={curPos}
            rotationDeg={curRotDeg}
            uniformScale={curScale}
            color={curColor}
            finish={curFinish}
            wireframe={curWire}
            bendAngleDeg={curBend}
            cornerDeforms={curCorners}
            studioBackground={studioBackground}
            animationsPlaying={animationsPlaying}
            drawnObj={activeDrawnForBar}
            onChangePosition={(nextPos) => {
              if (activeDrawnForBar) handleUpdateDrawnObject(activeDrawnForBar.id, { position: nextPos });
              else if (activePartForBar) handleUpdatePartOverride(activePartForBar.id, { customOffset: nextPos });
              else setModelQuickPos(nextPos);
            }}
            onChangeRotationDeg={applyQuickRot}
            onNudgeRotateDeg={(deg) => applyQuickRot([curRotDeg[0], curRotDeg[1] + deg, curRotDeg[2]])}
            onChangeUniformScale={applyQuickScale}
            onDuplicate={() => {
              if (activeDrawnForBar) handleDuplicateSelectedDrawn();
              else if (activePartForBar) handleDuplicatePart(activePartForBar.id);
              else showNotice('info', 'Select a part or object to duplicate.');
            }}
            onMirror={() => {
              if (activePartForBar) handleMirrorPart(activePartForBar.id);
              else if (activeDrawnForBar) handleUpdateDrawnObject(activeDrawnForBar.id, { rotation: [activeDrawnForBar.rotation[0], activeDrawnForBar.rotation[1] + Math.PI, activeDrawnForBar.rotation[2]] });
              else applyQuickRot([curRotDeg[0], curRotDeg[1] + 180, curRotDeg[2]]);
            }}
            onDelete={() => {
              if (activeDrawnForBar) {
                handleDeleteDrawnIds([activeDrawnForBar.id]);
                setQuickEditOpen(false);
              } else if (activePartForBar) {
                handleUpdatePartOverride(activePartForBar.id, { removed: true });
              } else {
                showNotice('info', 'Switch to a blank page to clear the active model.');
              }
            }}
            onResetTransform={() => {
              if (activeDrawnForBar) {
                handleUpdateDrawnObject(activeDrawnForBar.id, {
                  position: [0, 0.5, 0],
                  rotation: [0, 0, 0],
                  uniformScale: 1,
                  bendAngleDeg: 0,
                });
              } else if (activePartForBar) {
                handleUpdatePartOverride(activePartForBar.id, {
                  customOffset: [0, 0, 0],
                  customRotation: [0, 0, 0],
                  scaleMultiplier: [1, 1, 1],
                });
              } else {
                setModelQuickScale(1);
                setModelQuickRotDeg([0, 0, 0]);
                setModelQuickPos([0, 0, 0]);
                setModelQuickBendDeg(0);
                engineRef.current?.resetActiveModelTransform();
              }
              showNotice('info', 'Reset transform.');
            }}
            onChangeColor={applyQuickColor}
            onChangeFinish={(fin) => {
              if (activeDrawnForBar) handleUpdateDrawnObject(activeDrawnForBar.id, { finish: fin });
              else if (activePartForBar) {
                handleUpdatePartOverride(activePartForBar.id, {
                  metalness: fin === 'metallic' ? 0.9 : 0.15,
                  roughness: fin === 'glossy' ? 0.15 : fin === 'matte' ? 0.85 : 0.35,
                  emissiveIntensity: fin === 'neon' ? 1.4 : 0,
                });
              }
            }}
            onToggleWireframe={() => {
              if (activeDrawnForBar) handleUpdateDrawnObject(activeDrawnForBar.id, { wireframe: !curWire });
              else if (activePartForBar) handleUpdatePartOverride(activePartForBar.id, { wireframe: !curWire });
              else activeModel.parts.forEach((p) => handleUpdatePartOverride(p.id, { wireframe: !curWire }));
            }}
            onSelectBgColor={(hex, label) => {
              setStudioBackground((prev) => ({
                ...prev,
                preset: 'stark_lab',
                label,
                skyTop: hex,
                skyBottom: hex,
                sceneKind: 'lab',
              }));
              showNotice('info', `Background changed to ${label} (${hex}).`);
            }}
            onSelectBgPreset={handleSelectBackgroundPreset}
            onChangeBendAngle={(deg) => {
              if (activeDrawnForBar) handleUpdateDrawnObject(activeDrawnForBar.id, { bendAngleDeg: deg });
              else setModelQuickBendDeg(deg);
            }}
            onChangeGlobalRoundness={(roundness) => {
              const clamped = Math.max(0, Math.min(1, roundness));
              const nextCorners = curCorners.map((c) => ({
                ...c,
                roundness: clamped,
              })) as typeof modelQuickCorners;
              if (activeDrawnForBar) {
                handleUpdateDrawnObject(activeDrawnForBar.id, { cornerDeforms: nextCorners });
              } else {
                setModelQuickCorners(nextCorners);
                const bevelVal = Number((clamped * 0.45).toFixed(3));
                if (activePartForBar) {
                  handleUpdatePartOverride(activePartForBar.id, { bevelAmount: bevelVal });
                } else {
                  activeModel.parts.forEach((p) => {
                    handleUpdatePartOverride(p.id, { bevelAmount: bevelVal });
                  });
                }
              }
            }}
            onChangeCornerAngle={(cornerIdx, bendDeg, chamfer, roundness) => {
              const clampedRound = Math.max(0, Math.min(1, roundness));
              const nextCorners = curCorners.map((c, i) =>
                i === cornerIdx ? { ...c, bendDeg, chamfer, roundness: clampedRound } : c
              ) as typeof modelQuickCorners;
              if (activeDrawnForBar) {
                handleUpdateDrawnObject(activeDrawnForBar.id, { cornerDeforms: nextCorners });
              } else {
                setModelQuickCorners(nextCorners);
                const maxEdge = Math.max(
                  ...nextCorners.map((c) => Math.max(c.chamfer * 0.65, (c.roundness ?? 0) * 0.45))
                );
                if (activePartForBar) {
                  handleUpdatePartOverride(activePartForBar.id, { bevelAmount: Number(maxEdge.toFixed(3)) });
                } else {
                  activeModel.parts.forEach((p) => {
                    handleUpdatePartOverride(p.id, { bevelAmount: Number(maxEdge.toFixed(3)) });
                  });
                }
              }
            }}
            onOpenCornerCrop={() => handleSelectPhotoshopTool('crop')}
            onApplyModifier={(modId) => {
              if (modId === 'wireframe') {
                if (activeDrawnForBar) handleUpdateDrawnObject(activeDrawnForBar.id, { wireframe: true });
                else if (activePartForBar) handleUpdatePartOverride(activePartForBar.id, { wireframe: true });
              } else if (modId === 'bevel' && activePartForBar) {
                handleUpdatePartOverride(activePartForBar.id, { bevelAmount: 0.25 });
              }
              handleBlenderAddModifier(modId);
            }}
            onApplyAnimation={applyQuickAnim}
            onToggleAnimationsPlaying={handleToggleAnimationsPlaying}
            onRunObjectAiCommand={runObjectAi}
            onRunComponentCode={(code, label, simAnim, simColor) => {
              const targetName = effTarget?.name ?? activeModel.name;
              const lineCount = code.split(/\r?\n/).filter((l) => l.trim().length > 0).length;
              if (activeDrawnForBar) {
                handleUpdateDrawnObject(activeDrawnForBar.id, {
                  color: simColor,
                  finish: 'neon',
                  emissiveIntensity: 0.75,
                  surfaceText: label.slice(0, 18),
                  surfaceTextColor: '#ffffff',
                });
              } else if (activePartForBar) {
                handleUpdatePartOverride(activePartForBar.id, {
                  color: simColor,
                  emissive: simColor,
                  emissiveIntensity: 0.85,
                });
              }
              applyQuickAnim(simAnim);
              showNotice('info', `Flashed "${label}" (${lineCount} lines) onto ${targetName}.`);
              return `Injected ${lineCount} lines (${label}) into ${targetName}. Running ${simAnim} simulation.`;
            }}
            onToggleVoice={() => void handleToggleVoice()}
            voiceConnected={voiceStatus === 'connected' || voiceStatus === 'connecting'}
            onSendToScripting={() => {
              const exported = exportSceneToBpyScript(
                activeDrawnForBar ? [activeDrawnForBar] : drawnObjects,
                effTarget?.name ?? activeModel.name
              );
              setBpyScriptText(exported);
              setScriptingOpen(true);
            }}
            onReorderLayer={(action) => {
              if (activeDrawnForBar) {
                handleReorderDrawnLayer(activeDrawnForBar.id, action);
              } else {
                const dz =
                  action === 'front' ? 0.55 : action === 'forward' ? 0.25 : action === 'backward' ? -0.25 : -0.55;
                const nextZ = Math.max(-3.5, Math.min(3.5, curPos[2] + dz));
                if (activePartForBar) {
                  handleUpdatePartOverride(activePartForBar.id, {
                    customOffset: [curPos[0], curPos[1], nextZ],
                  });
                } else {
                  setModelQuickPos([curPos[0], curPos[1], nextZ]);
                }
                showNotice('info', `Moved Z depth ${action === 'front' || action === 'forward' ? 'forward' : 'backward'} (${nextZ.toFixed(2)}m).`);
              }
            }}
            onAlignPosition={(align) => {
              const nextX = align === 'left' ? -1.45 : align === 'right' ? 1.45 : align === 'center' ? 0 : curPos[0];
              const nextY = align === 'top' ? 1.35 : align === 'bottom' ? -0.15 : align === 'middle' ? 0.55 : curPos[1];
              const nextPos: Vec3Tuple = [nextX, nextY, curPos[2]];
              if (activeDrawnForBar) handleUpdateDrawnObject(activeDrawnForBar.id, { position: nextPos });
              else if (activePartForBar) handleUpdatePartOverride(activePartForBar.id, { customOffset: nextPos });
              else setModelQuickPos(nextPos);
              showNotice('info', `Aligned to ${align}.`);
            }}
            onSplitMerged={handleSplitMergedObject}
            onChangeRigAction={handleChangeRigAction}
            onToggleShowSkeleton={handleToggleShowSkeleton}
            onMorphShape={(id, shape) => {
              setDrawnObjects((prev) =>
                prev.map((o) =>
                  o.id === id
                    ? {
                        ...o,
                        shape,
                        archetype: o.archetype === 'iron_man' ? 'object' : o.archetype,
                      }
                    : o
                )
              );
              showNotice('info', `Morphed shape to ${shape}.`);
            }}
          />
        );
      })()}

      {/* Draggable Blender Python Scripting & Layer Analyzer Panel */}
      <LabErrorBoundary variant="panel" scopeLabel="Blender Scripting Panel">
        <BlenderScriptingPanel
          open={scriptingOpen}
          onClose={() => setScriptingOpen(false)}
          scriptText={bpyScriptText}
          onScriptTextChange={setBpyScriptText}
          drawnObjects={drawnObjects}
          activeModelName={activeModel.name}
          onExecuteAnalyzedScript={(result: BpyScriptAnalysisResult) => {
            if (result.worldColorHex) {
              const hex = result.worldColorHex;
              setStudioBackground((prev) => ({
                ...prev,
                preset: 'stark_lab',
                label: 'Script World',
                skyTop: hex,
                skyBottom: hex,
                sceneKind: 'lab',
              }));
            }
            if (result.objects.length > 0) {
              pushDrawnUndoSnapshot(drawnObjectsRef.current);
              const createdObjs = result.objects.map((entry) => entry.object);
              setDrawnObjects((prev) => [...prev, ...createdObjs]);
              setSelectedDrawnIds(createdObjs.map((o) => o.id));
              setBlenderAppliedModifiers((prev) => {
                const next = { ...prev };
                result.objects.forEach((entry) => {
                  if (entry.modifiers.length > 0) {
                    next[entry.object.id] = entry.modifiers.map((mId, i) => ({
                      uid: `bpy-mod-${entry.object.id}-${i}`,
                      modifierId: mId,
                      name: mId.toUpperCase(),
                      enabled: true,
                      strength: 0.5,
                    }));
                  }
                });
                return next;
              });
              setBlenderScriptLog((prev) => [
                {
                  id: `bpy-run-${Date.now()}`,
                  timestamp: new Date().toTimeString().slice(0, 8),
                  label: `Executed Script (${createdObjs.length} layers)`,
                  code: result.summary,
                },
                ...prev,
              ].slice(0, 60));
              showNotice('info', result.summary);
            } else {
              showNotice('info', 'Script analyzed — no new 3D object operators found.');
            }
          }}
          onCopyText={(text, noticeLabel) => {
            void navigator.clipboard?.writeText(text);
            showNotice('info', `Copied ${noticeLabel}.`);
          }}
        />
      </LabErrorBoundary>

      {/* Game Drive WASD Controller & Live .WEBM Simulation Video Recorder HUD */}
      <GameControllerHud
        open={gameDriveActive}
        onClose={() => setGameDriveActive(false)}
        onInputChange={(patch) => engineRef.current?.setGameDriveInput(patch)}
        onResetPose={() => engineRef.current?.resetGameDrivePose()}
        onBlinkLights={() =>
          handleRunSmartActionMode('car_lights_blink', 'Car Headlights & Hazards Blinking')
        }
        onOpenDoors={() =>
          handleRunSmartActionMode('car_door_open', 'Car Doors Opening / Closing')
        }
        isRecordingVideo={isRecordingVideo}
        recordingSeconds={recordingSeconds}
        onToggleRecordVideo={handleToggleRecordVideo}
        lastRecordedVideoUrl={lastRecordedVideoUrl}
      />

      {/* All-in-One AI Voice & Text Chat + MCP Server + Local App Bridges Popup */}
      <LabErrorBoundary variant="panel" scopeLabel="AI & MCP Hub">
        <AiMcpHubPopup
          open={aiMcpHubOpen}
          onClose={() => setAiMcpHubOpen(false)}
          voiceStatus={voiceStatus}
          onToggleVoice={handleToggleVoice}
          sceneContextSummary={`Active 3D Model: ${activeModel.name} (${activeModel.parts.length} parts), Drawn/PCB Objects: ${drawnObjects.length}, Background: ${studioBackground.label}`}
          onExecuteStudioCommand={handleRunVoiceCommand}
          onExportGlbForLocalApp={(appName) => {
            void handleExportDrawnGlb();
            showNotice('info', `Exported unified .GLB package ready for ${appName}.`);
          }}
          requestedTab={aiMcpHubTab}
          requestedTabNonce={aiMcpHubTabNonce}
          mcpConnections={mcpConnections}
          onConnectMcpServer={handleConnectMcpServer}
          onSyncAllMcpServers={handleSyncAllMcpServers}
          onAddMcpConnection={handleAddMcpConnection}
          onRemoveMcpConnection={handleRemoveMcpConnection}
          onUpdateMcpEndpoint={handleUpdateMcpEndpoint}
          onFetchMcpToolOrResource={handleFetchMcpToolOrResource}
        />
      </LabErrorBoundary>

      {/* Mobile QR Code Direct .GLB 3D Object Download Modal */}
      <LabErrorBoundary variant="panel" scopeLabel="QR 3D Download">
        <QrDownloadModal
          open={qrModalOpen}
          onClose={() => setQrModalOpen(false)}
          loading={qrLoading}
          error={qrError}
          title={qrTitle}
          fileName={qrFileName}
          sizeBytes={qrSizeBytes}
          pageUrl={qrPageUrl}
          downloadUrl={qrDownloadUrl}
          onRetry={() => void handleOpenQrDownload()}
        />
      </LabErrorBoundary>

      {/* Minimal Wear HUD & Voice Captions Overlay */}
      <IronManHudOverlay
        wearMode={wearMode}
        activeModel={activeModel}
        activeAction={activeAction}
        explodeLevel={explodeLevel}
        voiceStatus={voiceStatus}
        voiceSpeaking={voiceSpeaking}
        userTranscript={userTranscript}
        assistantTranscript={assistantTranscript}
        statusBanner={statusBanner}
        onDismissBanner={() => setStatusBanner(null)}
      />

      {/* Slide-in Tamil & English Gemini Live Voice Command Reference Modal */}
      <VoiceCommandReferenceModal
        open={voiceRefOpen}
        voiceStatus={voiceStatus}
        onClose={() => setVoiceRefOpen(false)}
        onToggleVoice={handleToggleVoice}
        onTryCommand={handleVoiceToolCommand}
      />

      {/* Sync to AR QR Code Modal */}
      <ArSyncModal
        open={arModalOpen}
        loading={arSyncLoading}
        error={arSyncError}
        arUrl={arSyncUrl}
        payload={arSyncPayload}
        onClose={() => setArModalOpen(false)}
        onLaunchPreview={() => {
          if (arSyncPayload) {
            setArModalOpen(false);
            setInlineArPreview(arSyncPayload);
          }
        }}
      />

      {/* Inline Mobile WebXR Preview Overlay when launched directly from Sync to AR */}
      {inlineArPreview && (
        <div className="fixed inset-0 z-50">
          <MobileWebXrView
            payload={inlineArPreview}
            onExit={() => setInlineArPreview(null)}
          />
        </div>
      )}

      {/* YOLO-style Detection + Tripo-style 6-Stage 3D Reconstruction Pipeline Modal */}
      <YoloTripoPipelineModal
        open={yoloTripoOpen}
        onClose={() => setYoloTripoOpen(false)}
        onSpawnFromAnalysis={handleSpawnFromYoloTripo}
      />

      {/* Google Search API + Gemini API Reference Verification Modal */}
      <ReferenceVerifyModal
        open={refVerifyOpen}
        initialQuery={refVerifyQuery}
        onClose={() => setRefVerifyOpen(false)}
        onConfirmSpawn={handleSpawnFromReferenceVerify}
      />

      {/* Sleek Floating Character Action Bar when a riggable hero/character is selected */}
      {(() => {
        const activeRigTarget =
          drawnObjects.find(
            (o) => selectedDrawnIds.includes(o.id) && isDrawnObjectRiggable(o)
          ) ?? null;
        if (!activeRigTarget || canvaPresentMode) return null;
        return (
          <FloatingRigActionBar
            visible
            targetName={activeRigTarget.name}
            activeAction={activeRigTarget.rigAction ?? 'idle'}
            showSkeleton={Boolean(activeRigTarget.showSkeleton)}
            onSelectAction={(act) => handleChangeRigAction(activeRigTarget.id, act)}
            onToggleSkeleton={() => handleToggleShowSkeleton(activeRigTarget.id)}
            onResetPose={() => handleChangeRigAction(activeRigTarget.id, 'tpose')}
          />
        );
      })()}

      {/* Interactive Hand & Mouse Trash / Dustbin Drop Zone */}
      <DustbinDropZone
        visible={!canvaPresentMode}
        zoneRef={dustbinZoneRef}
        isHot={dustbinHot}
        hasSelection={selectedDrawnIds.length > 0}
        selectedName={
          drawnObjects.find((o) => o.id === selectedDrawnIds[0])?.name
        }
        onDeleteSelected={() => handleDeleteDrawnIds(selectedDrawnIds)}
      />

      {/* Unified Hand Tracking & Camera Access Hub HUD */}
      <HandToolOverlayBar
        visible={handToolActive && !canvaPresentMode}
        cameraActive={handCameraActive}
        bgCameraActive={liveCameraBg}
        cameraStatus={cameraHubSnapshot.status}
        cameraError={cameraHubSnapshot.errorMessage}
        virtualHandMode={virtualHandMode}
        onRetryCamera={() => {
          setVirtualHandMode(false);
          setCameraScannerOpen(false);
          setLive3DCreatorOpen(false);
          releaseOtherCameraOwners(['hand_tracker', 'live_bg']);
          void handleToggleLiveCameraBg(true);
        }}
        onToggleVirtualHand={() => {
          setVirtualHandMode((prev) => {
            const next = !prev;
            if (next && liveCameraBgRef.current) {
              void handleToggleLiveCameraBg(false, { keepHandTool: true });
            }
            return next;
          });
        }}
        onToggleBgCamera={() => {
          handAutoEnabledBgRef.current = false;
          void handleToggleLiveCameraBg(undefined, { keepHandTool: true });
        }}
        stream={getSharedCameraStream() ?? handTrackerRef.current?.getStream() ?? null}
        mode={handToolMode}
        onChangeMode={setHandToolMode}
        onLayerStep={handleHandLayerStep}
        onScaleStep={handleHandScaleStep}
        onClose={() => {
          void handleToggleLiveCameraBg(false);
        }}
        snapshot={gestureSnapshot}
        selectedName={
          drawnObjects.find((o) => o.id === selectedDrawnIds[0])?.name ??
          activeModel.parts.find((p) => p.id === selectedPartId)?.name
        }
        selectedZ={
          drawnObjects.find((o) => o.id === selectedDrawnIds[0])?.position[2] ??
          (selectedPartId ? partOverrides[selectedPartId]?.customOffset?.[2] ?? 0 : 0)
        }
      />

      {/* 5-Phase AI-to-Blender 3D Pipeline Studio (S-S-M-P-C Prompting, Cleanup & Stats, Rig/PBR, Export) */}
      <BlenderPipelineModal
        open={blenderPipelineOpen}
        onClose={() => setBlenderPipelineOpen(false)}
        selectedName={drawnObjects.find((o) => o.id === selectedDrawnIds[0])?.name}
        getMeshStats={() =>
          engineRef.current?.getMeshTopologyStats() ?? {
            meshes: 0,
            vertices: 0,
            triangles: 0,
            edges: 0,
            faces: 0,
          }
        }
        onBuildFromOptimizedPrompt={(prompt) => void handleAiBuildAny3D(prompt)}
        onOpenTripoStudio={() => setYoloTripoOpen(true)}
        onApplyModifier={(modId) => {
          const sel = drawnObjectsRef.current.find((o) => selectedDrawnIdsRef.current.includes(o.id));
          if (modId === 'wireframe' && sel) {
            handleUpdateDrawnObject(sel.id, { wireframe: !sel.wireframe });
          }
          handleBlenderAddModifier(modId);
        }}
        onAutoConnectParts={handleRunAutoConnectSelected}
        onGroundAndCenter={() => {
          const selId = selectedDrawnIdsRef.current[0];
          const target = drawnObjectsRef.current.find((o) => o.id === selId);
          if (!target) {
            showNotice('info', 'Select a 3D object first to set origin & ground.');
            return;
          }
          if (target.children && target.children.length > 0) {
            const pseudo = target.children.map((c) => ({
              name: c.name || 'Part',
              shape: (['box', 'sphere', 'cylinder', 'cone', 'torus', 'capsule', 'pyramid'].includes(c.shape)
                ? c.shape
                : 'box') as 'box' | 'sphere' | 'cylinder' | 'cone' | 'torus' | 'capsule' | 'pyramid',
              colorHex: c.color,
              material: c.finish,
              position: c.position,
              rotation: c.rotation,
              scale: c.scale,
            }));
            const grounded = groundAndCenterAssembly(pseudo);
            setDrawnObjects((prev) =>
              prev.map((o) =>
                o.id === target.id
                  ? {
                      ...o,
                      position: [o.position[0], 0, o.position[2]],
                      children: o.children?.map((c, idx) => ({
                        ...c,
                        position: grounded[idx]?.position ?? c.position,
                      })),
                    }
                  : o
              )
            );
          } else {
            handleUpdateDrawnObject(target.id, { position: [0, 0.5, 0] });
          }
          showNotice('info', 'Centered origin & grounded object cleanly on y = 0.');
        }}
        onApplyScaleReset={() => {
          const selId = selectedDrawnIdsRef.current[0];
          if (selId) handleUpdateDrawnObject(selId, { uniformScale: 1 });
          showNotice('info', 'Applied transform scale reset (1, 1, 1).');
        }}
        onSplitParts={() => {
          const selId = selectedDrawnIdsRef.current[0];
          if (selId) handleSplitMergedObject(selId);
        }}
        onJoinSelected={() => {
          if (selectedDrawnIdsRef.current.length >= 2) {
            handleSemanticSmartMerge('auto_smart', 'join selected parts cleanly');
          } else {
            showNotice('info', 'Select 2 objects to join together.');
          }
        }}
        onToggleWireframe={() => {
          const sel = drawnObjectsRef.current.find((o) => selectedDrawnIdsRef.current.includes(o.id));
          if (sel) handleUpdateDrawnObject(sel.id, { wireframe: !sel.wireframe });
        }}
        onToggleShowSkeleton={() => {
          const selId = selectedDrawnIdsRef.current[0];
          if (selId) handleToggleShowSkeleton(selId);
        }}
        onAdjustRoughnessMetallic={(finish) => {
          const selId = selectedDrawnIdsRef.current[0];
          if (selId) handleUpdateDrawnObject(selId, { finish });
          showNotice('info', `Applied ${finish} PBR shader material.`);
        }}
        onSetThreePointLighting={() => {
          setStudioBackground((prev) => ({
            ...prev,
            preset: 'city_showroom',
            label: '3-Point Studio',
            skyTop: '#181e2c',
            skyBottom: '#0b0e16',
            sceneKind: 'lab',
          }));
          showNotice('info', 'Applied 3-Point Studio Lighting & neutral backdrop.');
        }}
        onExportGlb={() => void handleExportDrawnGlb()}
        onExportJson={handleExportLocalJson}
        onExportPng={() => {
          const canvas = canvasMountRef.current?.querySelector('canvas');
          if (!canvas) {
            showNotice('error', '3D viewport canvas unavailable for PNG render.');
            return;
          }
          const a = document.createElement('a');
          a.href = canvas.toDataURL('image/png');
          a.download = `design-x-render-${Date.now()}.png`;
          a.click();
          showNotice('info', 'Saved studio PNG render snapshot!');
        }}
      />
    </main>
  );
}

export default function App() {
  const [arRouteParams, setArRouteParams] = useState(() =>
    parseArPreviewParams(window.location.search)
  );
  const [arPayload, setArPayload] = useState<ArSyncSessionPayload | null>(null);
  const [arLoading, setArLoading] = useState<boolean>(arRouteParams.isArMode);
  const [labResetNonce, setLabResetNonce] = useState<number>(0);

  useEffect(() => {
    if (!arRouteParams.isArMode) return;
    let cancelled = false;

    const loadSession = async () => {
      setArLoading(true);
      let loaded: ArSyncSessionPayload | null = null;
      if (arRouteParams.sessionId) {
        loaded = await fetchArSyncSession(arRouteParams.sessionId).catch(() => null);
      }
      if (!loaded) {
        const fallbackModel =
          (arRouteParams.modelId
            ? getPresetModelById(arRouteParams.modelId)
            : undefined) ?? PRESET_MODELS[0];
        loaded = {
          model: fallbackModel,
          partOverrides: {},
          explodeLevel: arRouteParams.explodeLevel,
          renderMode: arRouteParams.renderMode,
          selectedPartId: arRouteParams.partId,
        };
      }
      if (!cancelled) {
        setArPayload(loaded);
        setArLoading(false);
      }
    };

    void loadSession();
    return () => {
      cancelled = true;
    };
  }, [arRouteParams]);

  const handleResetLabState = useCallback(() => {
    setLabResetNonce((n) => n + 1);
  }, []);

  if (arRouteParams.isArMode) {
    if (arLoading || !arPayload) {
      return (
        <main className="w-screen h-screen bg-[#050a14] text-sky-300 flex items-center justify-center text-xs font-mono-tabular">
          Loading Mobile WebXR Hologram...
        </main>
      );
    }

    return (
      <LabErrorBoundary
        scopeLabel="Mobile WebXR Hologram"
        onResetLabState={handleResetLabState}
      >
        <MobileWebXrView
          key={labResetNonce}
          payload={arPayload}
          onExit={() => {
            window.history.replaceState({}, '', '/');
            setArRouteParams(parseArPreviewParams(''));
          }}
        />
      </LabErrorBoundary>
    );
  }

  return (
    <LabErrorBoundary
      scopeLabel="3D Engine & HUD Workspace"
      onResetLabState={handleResetLabState}
    >
      <DesktopHoloLab key={labResetNonce} />
    </LabErrorBoundary>
  );
}
