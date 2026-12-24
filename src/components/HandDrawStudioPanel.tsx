import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Box,
  Check,
  ClipboardCopy,
  ClipboardPaste,
  Combine,
  Cpu,
  Crosshair,
  Download,
  FolderOpen,
  Globe,
  Grid3X3,
  GripVertical,
  Image as ImageIcon,
  Layers,
  Loader2,
  Magnet,
  Minus,
  MousePointer2,
  Pencil,
  PenTool,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Ruler,
  Save,
  Search,
  Sparkles,
  Square,
  Sun,
  Trash2,
  Undo2,
  Upload,
  Volume2,
  VolumeX,
  Waves,
  X,
} from 'lucide-react';
import type {
  BlueprintModel,
  DrawnObject3D,
  HandDrawFinishType,
  HandDrawHoloShaderId,
  HandDrawMaterialPresetId,
  HandDrawPlaneAxis,
  HandDrawPrimitiveType,
  HandDrawShapeFamily,
  ImageTo3DData,
  ImageTo3DMode,
  LocalSavedModelEntry,
  MeasurementUnit,
  PartOverride,
  ReferenceImageInput,
  SemanticMergeMode,
  SmartActionMode,
  SmartActionState,
} from '../types/hololab';
import {
  filterPbrSurfaceTextures,
  getPbrSurfaceTextureById,
  isValidPbrSurfaceTextureId,
  PBR_SURFACE_TEXTURE_CATALOG,
  PBR_TEXTURE_CATEGORIES,
  type PbrTextureCategory,
} from '../utils/pbrSurfaceTextureCatalog';
import {
  adjustObjectAxisSizeMeters,
  adjustUniformScaleStep,
  computeObjectMeasurements,
  getHandDrawHoloShader,
  getHandDrawMaterialPreset,
  HAND_DRAW_COLORS,
  HAND_DRAW_HOLO_SHADERS,
  HAND_DRAW_MATERIAL_PRESETS,
  HAND_DRAW_SHAPE_FAMILIES,
  HAND_DRAW_SHAPES,
  isValidHoloShaderId,
  nudgeObjectRotationDegrees,
  searchHandDrawShapes,
  setObjectRotationAxisDegrees,
} from '../utils/handDrawLogic';
import {
  extractImage3DHeightField,
  IMAGE_TO_3D_MODES,
  IMAGE_TO_3D_PRESET_SAMPLES,
  renderProceduralSampleImageDataUrl,
  type ImageTo3DSampleSpec,
} from '../utils/imageTo3dLogic';
import {
  getSuggestedActionsForContext,
  OPEN_SOURCE_3D_CATALOG,
  searchOpenSource3DModels,
  type OpenSource3DModelItem,
} from '../utils/unifiedStudioLogic';
import type { EceComponentItem } from '../utils/eceLibraryCatalog';
import type { OnlineEceComponentItem } from '../utils/customComponentLibrary';
import {
  measurementUnitValueToMeters,
  metersToMeasurementUnitValue,
} from '../utils/cornerDeformLogic';
import type { DesignUpgradeProposal } from '../utils/electronicsLabLogic';
import { ElectronicsPcbTab } from './ElectronicsPcbTab';
import { useDraggablePopup } from './useDraggablePopup';

export type StudioDrawerTab = 'draw' | 'image3d' | 'ai3d' | 'ece' | 'materials' | 'vault';

interface HandDrawStudioPanelProps {
  open: boolean;
  onToggleOpen: () => void;
  soloCanvas: boolean;
  onToggleSoloCanvas: () => void;
  liveCameraBg: boolean;
  onToggleLiveCameraBg: () => void;
  handCameraActive: boolean;
  handDrawTrackingActive: boolean;
  onToggleHandDrawTracking: () => void;
  twoHandJoinProgress: number;
  pointerDrawArmed: boolean;
  onTogglePointerDrawArmed: (armed: boolean) => void;
  activeTool: HandDrawPrimitiveType;
  onSelectTool: (tool: HandDrawPrimitiveType, spawnImmediate?: boolean) => void;
  drawColor: string;
  onDrawColorChange: (hex: string) => void;
  drawFinish: HandDrawFinishType;
  onDrawFinishChange: (finish: HandDrawFinishType) => void;
  drawMaterialPreset: HandDrawMaterialPresetId;
  onApplyMaterialPreset: (presetId: HandDrawMaterialPresetId) => void;
  drawHoloShader: HandDrawHoloShaderId;
  onApplyHoloShader: (shaderId: HandDrawHoloShaderId, targetId?: string) => void;
  coordGridVisible: boolean;
  onToggleCoordGrid: () => void;
  coordGridShadowIntensity: number;
  onCoordGridShadowIntensityChange: (intensity: number) => void;
  sizeMeasureVisible: boolean;
  onToggleSizeMeasure: () => void;
  measurementUnit: MeasurementUnit;
  onMeasurementUnitChange: (unit: MeasurementUnit) => void;
  onResetAxisOrigin: () => void;
  draggingShaderId: Exclude<HandDrawHoloShaderId, 'none'> | null;
  onDraggingShaderChange: (shaderId: Exclude<HandDrawHoloShaderId, 'none'> | null) => void;
  drawEmissiveIntensity: number;
  onDrawEmissiveIntensityChange: (intensity: number) => void;
  drawWireframe: boolean;
  onToggleRenderWireframe: (wireframe: boolean) => void;
  lineRadius: number;
  onLineRadiusChange: (r: number) => void;
  planeAxis: HandDrawPlaneAxis;
  onPlaneAxisChange: (axis: HandDrawPlaneAxis) => void;
  planeDepth: number;
  onPlaneDepthChange: (depth: number) => void;
  axisSnapEnabled: boolean;
  onToggleAxisSnap: () => void;
  drawnObjects: DrawnObject3D[];
  selectedDrawnIds: string[];
  hoveredDrawnId: string | null;
  onHoverDrawnObject: (id: string | null) => void;
  onSelectDrawnObject: (id: string, additive?: boolean) => void;
  onUpdateDrawnObject: (
    id: string,
    patch: Partial<
      Pick<
        DrawnObject3D,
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
        | 'image3d'
      >
    >
  ) => void;
  onCopySelected: () => void;
  onPasteClipboard: () => void;
  clipboardCount: number;
  onSnapMatchSelected: () => void;
  onMergeSelected: () => void;
  onSemanticSmartMerge: (mode: SemanticMergeMode, instruction?: string) => void;
  onRenameDrawnObject: (id: string, name: string) => void;
  onCenterDrawnObject: (id: string) => void;
  onDeleteDrawnIds: (ids: string[]) => void;
  canDeleteSelectedAny: boolean;
  selectedDeleteLabel: string | null;
  onDeleteSelectedAny: () => void;
  onInstantJoinAttach: (instruction: string) => void;
  onUndoCommon: () => void;
  onRedoCommon: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onClearAllDrawn: () => void;
  isAnalyzingAiShape: boolean;
  onAnalyzeAiShape: (prompt: string) => void;
  activeLabModelName: string;
  activeModel: BlueprintModel;
  savedModels: LocalSavedModelEntry[];
  onSaveLocalModel: (name: string, includeLabModel: boolean) => void;
  onLoadLocalModel: (entry: LocalSavedModelEntry) => void;
  onDeleteLocalModel: (id: string) => void;
  onExportLocalJson: () => void;
  onImportLocalJson: (file: File) => void;
  onExportDrawnGlb: () => void;
  renameRequestNonce?: number;
  requestedTab?: StudioDrawerTab | null;
  requestedTabNonce?: number;
  // Unified Transform, Image-to-3D, Open-Source 3D, Smart Actions, ECE/PCB
  onNudgeActiveModelTransform: (patch: { deltaY?: number; deltaRotYDeg?: number; scaleMult?: number }) => void;
  onResetActiveModelTransform: () => void;
  onSpawnImageTo3D: (image3d: ImageTo3DData, title: string, color: string) => void;
  onAiImageToBlueprint: (prompt: string, refImage: ReferenceImageInput) => void;
  smartAction: SmartActionState;
  onRunSmartActionMode: (mode: SmartActionMode, label?: string) => void;
  onRunSmartActionPrompt: (prompt: string) => void;
  isLoadingOpenSource3D: boolean;
  onOpenOpenSource3DModel: (item: OpenSource3DModelItem) => void;
  onImportLocal3DModelFile: (file: File) => void;
  onSpawnCircuitObjects: (objects: DrawnObject3D[], label: string) => void;
  onSpawnSingleEcePart: (item: EceComponentItem) => void;
  onSetElectronicsPinStates: (pinStates: Record<string, boolean>) => void;
  onAutoFixBug: (fixId: string) => void;
  onApplyUpgradeProposal: (proposal: DesignUpgradeProposal) => void;
  customLibrary?: OnlineEceComponentItem[];
  onDownloadOnlineComponent?: (item: OnlineEceComponentItem) => Promise<void> | void;
  onSpawnLibraryItem?: (item: OnlineEceComponentItem) => void;
  onSaveSelectedObjectToLibrary?: () => void;
  gestureVoiceFeedbackEnabled?: boolean;
  onToggleGestureVoiceFeedback?: () => void;
  onTestGestureFeedback?: (event: 'part_attached' | 'part_detached') => void;
  hudSettingsOpen?: boolean;
  onToggleHudSettings?: (next?: boolean) => void;
  activePbrTextureId?: string;
  draggingPbrTextureId?: string | null;
  onDraggingPbrTextureChange?: (textureId: string | null) => void;
  onApplyPbrTexture?: (
    textureId: string,
    target?: { kind: 'part' | 'drawn'; id: string }
  ) => void;
  partOverrides?: Record<string, PartOverride>;
  selectedPartId?: string | null;
  onSelectPart?: (partId: string) => void;
}

const FINISH_OPTIONS: { id: HandDrawFinishType; label: string }[] = [
  { id: 'glossy', label: 'Gloss' },
  { id: 'matte', label: 'Matte' },
  { id: 'metallic', label: 'Metal' },
  { id: 'neon', label: 'Neon' },
];

export function HandDrawStudioPanel({
  open,
  onToggleOpen,
  soloCanvas,
  onToggleSoloCanvas,
  liveCameraBg,
  onToggleLiveCameraBg,
  handCameraActive,
  handDrawTrackingActive,
  onToggleHandDrawTracking,
  twoHandJoinProgress,
  pointerDrawArmed,
  onTogglePointerDrawArmed,
  activeTool,
  onSelectTool,
  drawColor,
  onDrawColorChange,
  drawFinish,
  onDrawFinishChange,
  drawMaterialPreset,
  onApplyMaterialPreset,
  drawHoloShader,
  onApplyHoloShader,
  coordGridVisible,
  onToggleCoordGrid,
  coordGridShadowIntensity,
  onCoordGridShadowIntensityChange,
  sizeMeasureVisible,
  onToggleSizeMeasure,
  measurementUnit,
  onMeasurementUnitChange,
  onResetAxisOrigin,
  draggingShaderId,
  onDraggingShaderChange,
  drawEmissiveIntensity,
  onDrawEmissiveIntensityChange,
  drawWireframe,
  onToggleRenderWireframe,
  lineRadius,
  onLineRadiusChange,
  planeAxis,
  onPlaneAxisChange,
  planeDepth,
  onPlaneDepthChange,
  axisSnapEnabled,
  onToggleAxisSnap,
  drawnObjects,
  selectedDrawnIds,
  hoveredDrawnId,
  onHoverDrawnObject,
  onSelectDrawnObject,
  onUpdateDrawnObject,
  onCopySelected,
  onPasteClipboard,
  clipboardCount,
  onSnapMatchSelected,
  onMergeSelected,
  onSemanticSmartMerge,
  onRenameDrawnObject,
  onCenterDrawnObject,
  onDeleteDrawnIds,
  onInstantJoinAttach,
  onUndoCommon,
  onRedoCommon,
  canUndo,
  canRedo,
  onClearAllDrawn,
  isAnalyzingAiShape,
  onAnalyzeAiShape,
  activeLabModelName,
  activeModel,
  savedModels,
  onSaveLocalModel,
  onLoadLocalModel,
  onDeleteLocalModel,
  onExportLocalJson,
  onImportLocalJson,
  onExportDrawnGlb,
  renameRequestNonce = 0,
  requestedTab = null,
  requestedTabNonce = 0,
  onNudgeActiveModelTransform,
  onResetActiveModelTransform,
  onSpawnImageTo3D,
  onAiImageToBlueprint,
  smartAction,
  onRunSmartActionMode,
  onRunSmartActionPrompt,
  isLoadingOpenSource3D,
  onOpenOpenSource3DModel,
  onImportLocal3DModelFile,
  onSpawnCircuitObjects,
  onSpawnSingleEcePart,
  onSetElectronicsPinStates,
  onAutoFixBug,
  onApplyUpgradeProposal,
  customLibrary = [],
  onDownloadOnlineComponent,
  onSpawnLibraryItem,
  onSaveSelectedObjectToLibrary,
  gestureVoiceFeedbackEnabled = true,
  onToggleGestureVoiceFeedback,
  onTestGestureFeedback,
  hudSettingsOpen,
  onToggleHudSettings,
  activePbrTextureId = 'brushed_metal',
  draggingPbrTextureId = null,
  onDraggingPbrTextureChange,
  onApplyPbrTexture,
  partOverrides = {},
  selectedPartId = null,
  onSelectPart,
}: HandDrawStudioPanelProps) {
  const { containerRef, DragHandleBar } = useDraggablePopup<HTMLElement>('hand-draw-studio');
  const [drawerTab, setDrawerTab] = useState<StudioDrawerTab>('draw');
  const [localGridSettingsOpen, setLocalGridSettingsOpen] = useState(false);
  const isHudSettingsVisible =
    hudSettingsOpen !== undefined ? hudSettingsOpen : coordGridVisible || localGridSettingsOpen;
  const setHudSettingsVisible = (next: boolean) => {
    if (onToggleHudSettings) {
      onToggleHudSettings(next);
    } else {
      setLocalGridSettingsOpen(next);
    }
  };
  const [dragOverTargetId, setDragOverTargetId] = useState<string | null>(null);
  const [pbrCategory, setPbrCategory] = useState<PbrTextureCategory | 'all'>('all');
  const [pbrSearchQuery, setPbrSearchQuery] = useState('');
  const filteredPbrTextures = useMemo(
    () => filterPbrSurfaceTextures(pbrSearchQuery, pbrCategory),
    [pbrCategory, pbrSearchQuery]
  );
  const [shapeFamily, setShapeFamily] = useState<HandDrawShapeFamily | 'all'>('all');
  const [shapeSearchQuery, setShapeSearchQuery] = useState('');
  const [activeRotAxis, setActiveRotAxis] = useState<0 | 1 | 2>(1);
  const [aiShapePrompt, setAiShapePrompt] = useState('');
  const [instantJoinPrompt, setInstantJoinPrompt] = useState('');
  const [smartMergePrompt, setSmartMergePrompt] = useState('');
  const [saveName, setSaveName] = useState('');
  const [editingObjectId, setEditingObjectId] = useState<string | null>(null);
  const [editingNameDraft, setEditingNameDraft] = useState('');
  const cancelRenameRef = useRef<boolean>(false);
  const renameInputRef = useRef<HTMLInputElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const image3dFileRef = useRef<HTMLInputElement | null>(null);
  const local3dModelFileRef = useRef<HTMLInputElement | null>(null);

  // Image to 3D Studio State
  const [imgSourceUrl, setImgSourceUrl] = useState<string | null>(null);
  const [imgSourceName, setImgSourceName] = useState<string>('Uploaded Image');
  const [imgMode, setImgMode] = useState<ImageTo3DMode>('double_sided_3d');
  const [imgDepth, setImgDepth] = useState<number>(0.42);
  const [imgSmooth, setImgSmooth] = useState<number>(2);
  const [imgRemoveBg, setImgRemoveBg] = useState<boolean>(true);
  const [imgInvert, setImgInvert] = useState<boolean>(false);
  const [imgBuilding, setImgBuilding] = useState<boolean>(false);

  // AI Actions & Open-Source 3D Library State
  const [smartActionPrompt, setSmartActionPrompt] = useState('');
  const [openSourceQuery, setOpenSourceQuery] = useState('');

  useEffect(() => {
    if (requestedTab && requestedTabNonce > 0) {
      setDrawerTab(requestedTab);
    }
  }, [requestedTab, requestedTabNonce]);

  const openSourceModels = useMemo(
    () => (openSourceQuery.trim() ? searchOpenSource3DModels(openSourceQuery) : [...OPEN_SOURCE_3D_CATALOG]),
    [openSourceQuery]
  );

  const suggestedActions = useMemo(
    () => getSuggestedActionsForContext(activeLabModelName),
    [activeLabModelName]
  );

  const handleLoadSampleImage = (sample: ImageTo3DSampleSpec) => {
    const dataUrl = renderProceduralSampleImageDataUrl(sample.id, 384);
    setImgSourceUrl(dataUrl);
    setImgSourceName(sample.label);
    setImgMode(sample.recommendedMode);
    const modeSpec = IMAGE_TO_3D_MODES.find((m) => m.id === sample.recommendedMode);
    if (modeSpec) {
      setImgDepth(modeSpec.defaultDepth);
      setImgRemoveBg(modeSpec.defaultRemoveBg);
    }
  };

  const handleImageFileSelect = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImgSourceUrl(reader.result);
        setImgSourceName(file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleConvertImageTo3D = async () => {
    const src = imgSourceUrl ?? renderProceduralSampleImageDataUrl('helmet_crest', 384);
    if (!imgSourceUrl) {
      setImgSourceUrl(src);
      setImgSourceName('Iron Helmet Crest');
    }
    setImgBuilding(true);
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to decode image'));
        img.src = src;
      });
      const sampleRes = imgMode === 'voxel_blocks' ? 40 : 64;
      const aspect = Math.max(0.45, Math.min(2.2, (img.naturalWidth || 384) / Math.max(1, img.naturalHeight || 384)));
      const cols = aspect >= 1 ? sampleRes : Math.max(24, Math.round(sampleRes * aspect));
      const rows = aspect >= 1 ? Math.max(24, Math.round(sampleRes / aspect)) : sampleRes;
      const off = document.createElement('canvas');
      off.width = cols;
      off.height = rows;
      const ctx = off.getContext('2d')!;
      ctx.clearRect(0, 0, cols, rows);
      ctx.drawImage(img, 0, 0, cols, rows);
      const rgba = ctx.getImageData(0, 0, cols, rows).data;

      const extracted = extractImage3DHeightField(rgba, cols, rows, {
        targetCols: cols,
        targetRows: rows,
        invertDepth: imgInvert || imgMode === 'lithophane',
        removeBackground: imgRemoveBg,
        smoothing: imgSmooth,
        mode: imgMode,
      });

      const image3d: ImageTo3DData = {
        mode: imgMode,
        sourceName: imgSourceName,
        imageDataUrl: src,
        resolution: sampleRes,
        bgThreshold: 0.18,
        gridCols: extracted.cols,
        gridRows: extracted.rows,
        heights: extracted.heights,
        mask: extracted.mask,
        colorsRgb: extracted.colorsRgb,
        depthScale: imgDepth,
        invertDepth: imgInvert || imgMode === 'lithophane',
        removeBackground: imgRemoveBg,
        smoothing: imgSmooth,
        aspectRatio: aspect,
      };
      onSpawnImageTo3D(image3d, imgSourceName, extracted.dominantColor);
    } finally {
      setImgBuilding(false);
    }
  };

  useEffect(() => {
    if (coordGridVisible && hudSettingsOpen === undefined) {
      setLocalGridSettingsOpen(true);
    }
  }, [coordGridVisible, hudSettingsOpen]);

  useEffect(() => {
    if (editingObjectId && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [editingObjectId]);

  const startInlineRename = (obj: DrawnObject3D) => {
    cancelRenameRef.current = false;
    setEditingObjectId(obj.id);
    setEditingNameDraft(obj.name);
  };

  const commitInlineRename = (id: string) => {
    if (cancelRenameRef.current) {
      cancelRenameRef.current = false;
      setEditingObjectId(null);
      return;
    }
    const trimmed = editingNameDraft.trim();
    if (trimmed.length > 0) {
      onRenameDrawnObject(id, trimmed);
    }
    setEditingObjectId(null);
  };

  const cancelInlineRename = () => {
    cancelRenameRef.current = true;
    setEditingObjectId(null);
  };

  const primarySelectedId =
    selectedDrawnIds.length > 0
      ? selectedDrawnIds[selectedDrawnIds.length - 1]
      : null;
  const selectedObj = primarySelectedId
    ? drawnObjects.find((o) => o.id === primarySelectedId) ?? null
    : null;

  useEffect(() => {
    if (renameRequestNonce > 0 && selectedObj) {
      setDrawerTab('draw');
      startInlineRename(selectedObj);
    }
  }, [renameRequestNonce]);

  const selectedMeasurements = useMemo(
    () => (selectedObj ? computeObjectMeasurements(selectedObj, measurementUnit) : null),
    [selectedObj, measurementUnit]
  );

  const canMatchPair = selectedDrawnIds.length >= 2 || drawnObjects.length >= 2;
  const activeEmissive = selectedObj?.emissiveIntensity ?? drawEmissiveIntensity;
  const isWireframeActive = selectedObj ? Boolean(selectedObj.wireframe) : drawWireframe;
  const activeHoloShader: HandDrawHoloShaderId =
    selectedObj?.holoShader ?? drawHoloShader;
  const filteredShapes = useMemo(
    () => searchHandDrawShapes(shapeSearchQuery, shapeFamily),
    [shapeSearchQuery, shapeFamily]
  );

  return (
    <>

      {/* Smooth-Fading Viewport Coordinate Grid & Gesture HUD Settings Card */}
      <div
        data-testid="coord-grid-settings-card"
        data-visible={String(isHudSettingsVisible)}
        aria-hidden={!isHudSettingsVisible}
        className={`fixed top-20 z-30 w-[min(16rem,calc(100vw-1.5rem))] rounded-xl bg-[#070e1c] border border-cyan-400/45 shadow-2xl p-3 text-slate-100 transition-all duration-300 ease-out ${
          open ? 'right-3 md:right-[356px]' : 'right-3'
        } ${
          isHudSettingsVisible
            ? 'opacity-100 translate-y-0 scale-100'
            : 'opacity-0 -translate-y-2 scale-95 pointer-events-none'
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Grid3X3 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-100 truncate">
              Grid &amp; HUD Settings
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/40 text-[9.5px] font-mono-tabular text-cyan-200">
              {coordGridShadowIntensity <= 0.2
                ? 'X-Ray'
                : coordGridShadowIntensity >= 0.8
                  ? 'Occluded'
                  : 'Depth'}
            </span>
            <button
              type="button"
              aria-label="Hide Grid HUD Settings Card"
              onClick={() => setHudSettingsVisible(false)}
              className="p-0.5 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <label
              htmlFor="coord-grid-shadow-slider-hud"
              className="font-semibold text-slate-200"
            >
              Shadow Intensity
            </label>
            <span className="font-mono-tabular text-cyan-300 font-semibold">
              {Math.round(coordGridShadowIntensity * 100)}%
            </span>
          </div>
          <input
            id="coord-grid-shadow-slider-hud"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={coordGridShadowIntensity}
            aria-label="HUD Shadow Intensity"
            onChange={(e) =>
              onCoordGridShadowIntensityChange(parseFloat(e.target.value))
            }
            className="w-full h-1.5 rounded-lg accent-cyan-400 cursor-pointer"
          />
          <div className="flex items-center justify-between text-[9.5px] font-mono-tabular text-slate-400">
            <span>0% Prominent</span>
            <span>50% Depth</span>
            <span>100% Occlude</span>
          </div>
        </div>

        {/* Spatial Gesture -> Tamil Verbal Feedback Toggle */}
        <div className="mt-2.5 pt-2.5 border-t border-slate-800 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-100">
                {gestureVoiceFeedbackEnabled ? (
                  <Volume2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                )}
                <span className="truncate">Tamil Gesture Voice</span>
              </div>
              <div className="text-[9.5px] text-slate-400 truncate">
                Speaks on spatial attach / detach
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={gestureVoiceFeedbackEnabled}
              aria-label="Toggle Tamil Verbal Feedback for Spatial Gestures"
              data-testid="hud-settings-tamil-gesture-toggle"
              onClick={() => onToggleGestureVoiceFeedback?.()}
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                gestureVoiceFeedbackEnabled
                  ? 'bg-emerald-500/80 border-emerald-300'
                  : 'bg-slate-800 border-slate-600'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
                  gestureVoiceFeedbackEnabled ? 'translate-x-4' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-1.5">
            <button
              type="button"
              data-testid="hud-test-tamil-attach"
              onClick={() => onTestGestureFeedback?.('part_attached')}
              className="flex-1 py-1 px-1.5 rounded bg-emerald-500/15 border border-emerald-400/40 text-[9.5px] font-semibold text-emerald-200 hover:bg-emerald-500/25 cursor-pointer whitespace-nowrap"
            >
              பகுதி இணைப்பு
            </button>
            <button
              type="button"
              data-testid="hud-test-tamil-detach"
              onClick={() => onTestGestureFeedback?.('part_detached')}
              className="flex-1 py-1 px-1.5 rounded bg-amber-500/15 border border-amber-400/40 text-[9.5px] font-semibold text-amber-200 hover:bg-amber-500/25 cursor-pointer whitespace-nowrap"
            >
              பகுதி பிரிப்பு
            </button>
          </div>
        </div>
      </div>

      {/* Collapsible Hand Draw 3D Studio Panel */}
      {open && (
        <aside
          ref={containerRef}
          data-testid="hand-draw-studio-panel"
          aria-label="Unified 3D Studio Panel"
          className="fixed top-4 right-2 sm:right-3 z-30 w-[min(336px,calc(100vw-1rem))] max-h-[calc(100dvh-2rem)] flex flex-col rounded-xl bg-[#070e1c] border border-sky-400/40 shadow-2xl text-slate-100 overflow-hidden"
        >
          <DragHandleBar label="Drag Unified 3D Studio" />
          {/* Header & Vault Shortcut */}
          <div className="px-3 py-2 border-b border-slate-800 flex items-center justify-between gap-2 bg-[#0a1426]">
            <div className="flex items-center gap-2 min-w-0">
              <Box className="w-4 h-4 text-sky-400 shrink-0" />
              <div className="min-w-0">
                <h2 className="text-xs font-bold tracking-wide text-sky-100 truncate">
                  Unified 3D · Img3D · ECE Studio
                </h2>
                <p className="text-[10px] text-slate-400 truncate">
                  {liveCameraBg ? 'AR Live Camera' : 'All Tools Unified'} · {drawnObjects.length} obj
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                data-testid="hand-draw-hud-settings-btn"
                onClick={() => setHudSettingsVisible(!isHudSettingsVisible)}
                aria-pressed={isHudSettingsVisible}
                aria-label="Toggle Grid HUD Settings"
                className={`px-1.5 py-1 rounded text-[10px] font-semibold border cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 ${
                  isHudSettingsVisible
                    ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                }`}
              >
                <Grid3X3 className="w-3 h-3" />
                <span>HUD</span>
              </button>
              <button
                type="button"
                data-testid="hand-draw-tab-vault"
                onClick={() => setDrawerTab(drawerTab === 'vault' ? 'draw' : 'vault')}
                className={`px-1.5 py-1 rounded text-[10px] font-semibold border cursor-pointer flex items-center gap-1 ${
                  drawerTab === 'vault'
                    ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                }`}
              >
                <Save className="w-3 h-3" />
                <span>{savedModels.length}</span>
              </button>
              <button
                type="button"
                onClick={onToggleSoloCanvas}
                aria-pressed={soloCanvas}
                aria-label="Toggle Solo 3D Drawing Canvas"
                className={`px-1.5 py-1 rounded text-[10px] font-semibold border cursor-pointer ${
                  soloCanvas
                    ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                }`}
              >
                Solo
              </button>
              <button
                type="button"
                onClick={onToggleOpen}
                aria-label="Close Unified Studio panel"
                className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 5 Clean Unified Studio Tabs */}
          <div
            role="tablist"
            aria-label="Unified Studio Sections"
            className="grid grid-cols-5 border-b border-slate-800 bg-[#081122] text-[10px] font-semibold"
          >
            {(
              [
                { id: 'draw', label: 'PS·3D·Draw', icon: PenTool, activeCls: 'border-sky-400 text-sky-200 bg-sky-500/10' },
                { id: 'image3d', label: 'Img→3D', icon: ImageIcon, activeCls: 'border-fuchsia-400 text-fuchsia-200 bg-fuchsia-500/10' },
                { id: 'ai3d', label: 'AI/3D', icon: Globe, activeCls: 'border-amber-400 text-amber-200 bg-amber-500/10' },
                { id: 'ece', label: 'ECE', icon: Cpu, activeCls: 'border-emerald-400 text-emerald-200 bg-emerald-500/10' },
                { id: 'materials', label: '50+ PBR', icon: Sparkles, activeCls: 'border-cyan-400 text-cyan-200 bg-cyan-500/10' },
              ] as const
            ).map(({ id, label, icon: Icon, activeCls }) => (
              <button
                key={id}
                type="button"
                role="tab"
                data-testid={`hand-draw-tab-${id}`}
                aria-selected={drawerTab === id}
                onClick={() => setDrawerTab(id)}
                className={`py-2 flex flex-col items-center justify-center gap-0.5 border-b-2 transition-colors cursor-pointer ${
                  drawerTab === id ? activeCls : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto bg-[#070e1c] p-3 space-y-2.5 text-xs">
            {drawerTab === 'draw' ? (
              <>
                {/* Canvas Draw Toggle + Unified Hologram/Scene 360° & Elevation Controls (Hand Cam unified in Top Menu Bar) */}
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => onTogglePointerDrawArmed(!pointerDrawArmed)}
                    aria-pressed={pointerDrawArmed}
                    className={`w-full flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                      pointerDrawArmed
                        ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-sky-400/60'
                    }`}
                  >
                    {pointerDrawArmed ? (
                      <PenTool className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <MousePointer2 className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>
                      {pointerDrawArmed
                        ? 'Canvas 3D Draw ON (Drag on Viewport)'
                        : 'Select / Orbit Mode (Click to Draw)'}
                    </span>
                  </button>

                  {/* Unified Active Model / Scene 360° Rotate, Up/Down, Size +/- */}
                  <div
                    data-testid="unified-scene-transform-bar"
                    className="rounded-lg bg-slate-900/90 border border-slate-800 p-1.5 space-y-1"
                  >
                    <div className="flex items-center justify-between text-[9.5px] text-slate-400 px-0.5">
                      <span className="font-semibold text-sky-300 uppercase">Unified Model Move / 360°</span>
                      <button
                        type="button"
                        onClick={onResetActiveModelTransform}
                        className="text-slate-400 hover:text-sky-300 cursor-pointer"
                      >
                        Reset
                      </button>
                    </div>
                    <div className="grid grid-cols-6 gap-1">
                      <button type="button" title="Move Up" onClick={() => onNudgeActiveModelTransform({ deltaY: 0.25 })} className="py-1 rounded bg-slate-950 border border-slate-700 hover:border-sky-400 text-[10px] flex items-center justify-center cursor-pointer"><ArrowUp className="w-3 h-3 text-emerald-300" /></button>
                      <button type="button" title="Move Down" onClick={() => onNudgeActiveModelTransform({ deltaY: -0.25 })} className="py-1 rounded bg-slate-950 border border-slate-700 hover:border-sky-400 text-[10px] flex items-center justify-center cursor-pointer"><ArrowDown className="w-3 h-3 text-amber-300" /></button>
                      <button type="button" title="Rotate -45°" onClick={() => onNudgeActiveModelTransform({ deltaRotYDeg: -45 })} className="py-1 rounded bg-slate-950 border border-slate-700 hover:border-sky-400 text-[9.5px] font-mono-tabular text-sky-200 cursor-pointer">-45°</button>
                      <button type="button" title="Rotate +45°" onClick={() => onNudgeActiveModelTransform({ deltaRotYDeg: 45 })} className="py-1 rounded bg-slate-950 border border-slate-700 hover:border-sky-400 text-[9.5px] font-mono-tabular text-sky-200 cursor-pointer">+45°</button>
                      <button type="button" title="Size -" onClick={() => onNudgeActiveModelTransform({ scaleMult: 0.9 })} className="py-1 rounded bg-slate-950 border border-slate-700 hover:border-rose-400 text-[10px] font-bold text-rose-200 cursor-pointer">-</button>
                      <button type="button" title="Size +" onClick={() => onNudgeActiveModelTransform({ scaleMult: 1.12 })} className="py-1 rounded bg-slate-950 border border-slate-700 hover:border-emerald-400 text-[10px] font-bold text-emerald-200 cursor-pointer">+</button>
                    </div>
                  </div>
                </div>

                {/* Hand Sign Controls Legend (Single & Dual-Hand Drawing, Rotate, Remove, Delete) */}
                <div
                  data-testid="hand-sign-controls-legend"
                  className={`rounded-lg border px-2 py-1.5 space-y-1 ${
                    handDrawTrackingActive && handCameraActive
                      ? 'bg-amber-500/10 border-amber-400/45'
                      : 'bg-slate-900/80 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-semibold uppercase tracking-wider text-amber-300">
                      Hand Signs &amp; 2-Hand Draw
                    </span>
                    {handDrawTrackingActive && handCameraActive && (
                      <span className="font-mono-tabular text-amber-200">
                        Join {Math.round(twoHandJoinProgress * 100)}%
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[9.5px] text-slate-300">
                    <span>Index Point: Draw 3D</span>
                    <span>2× Point: Dual Draw</span>
                    <span>Open Palm: Rotate View</span>
                    <span>Pinch: Move / 3s Merge</span>
                    <span>Peace (2F): Remove</span>
                    <span>Fist Hold: Delete Sel.</span>
                  </div>
                  {handDrawTrackingActive && handCameraActive && twoHandJoinProgress > 0 && (
                    <div className="h-1 w-full rounded bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-amber-400 transition-all duration-100"
                        style={{ width: `${Math.round(twoHandJoinProgress * 100)}%` }}
                      />
                    </div>
                  )}
                </div>

                {/* Instant Object-to-Object Create & Join Bar */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!instantJoinPrompt.trim()) return;
                    onInstantJoinAttach(instantJoinPrompt.trim());
                    setInstantJoinPrompt('');
                  }}
                  className="rounded-lg bg-slate-900/90 border border-emerald-400/35 p-2 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="flex items-center gap-1 font-semibold uppercase tracking-wider text-emerald-300">
                      <Combine className="w-3 h-3 text-emerald-400" />
                      <span>Instant Create &amp; Join</span>
                    </span>
                    <span className="text-[9px] text-slate-400">Any Part → Any Model</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      data-testid="instant-attach-input"
                      aria-label="Describe any object to instantly create and join onto a model"
                      value={instantJoinPrompt}
                      onChange={(e) => setInstantJoinPrompt(e.target.value)}
                      placeholder="Add display to car / கார்ல டிஸ்ப்ளே ஆட் பண்ணு"
                      className="flex-1 min-w-0 px-2 py-1 rounded-md bg-slate-950 border border-slate-700 text-[11px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                    />
                    <button
                      type="submit"
                      data-testid="instant-attach-btn"
                      disabled={!instantJoinPrompt.trim()}
                      className="px-2.5 py-1 rounded-md bg-emerald-500/20 border border-emerald-400/60 text-[11px] font-semibold text-emerald-100 hover:bg-emerald-500/30 disabled:opacity-40 cursor-pointer shrink-0"
                    >
                      Join
                    </button>
                  </div>
                </form>

                {/* Google Search-Grounded AI 3D Shape Builder */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!aiShapePrompt.trim() || isAnalyzingAiShape) return;
                    onAnalyzeAiShape(aiShapePrompt.trim());
                    setAiShapePrompt('');
                  }}
                  className="rounded-lg bg-slate-900/90 border border-slate-800 p-2 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="flex items-center gap-1 font-semibold uppercase tracking-wider text-sky-300">
                      <Search className="w-3 h-3 text-sky-400" />
                      <span>AI Search Shape Builder</span>
                    </span>
                    <span className="text-[9px] text-slate-400">Google Search</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      data-testid="ai-shape-search-input"
                      aria-label="Describe any 3D shape or object to analyze with Google Search"
                      value={aiShapePrompt}
                      onChange={(e) => setAiShapePrompt(e.target.value)}
                      placeholder="T-pipe, archway, gear, dome..."
                      className="flex-1 min-w-0 px-2 py-1 rounded-md bg-slate-950 border border-slate-700 text-[11px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                    />
                    <button
                      type="submit"
                      data-testid="ai-shape-search-btn"
                      disabled={!aiShapePrompt.trim() || isAnalyzingAiShape}
                      className="px-2.5 py-1 rounded-md bg-sky-500/20 border border-sky-400/60 text-[11px] font-semibold text-sky-100 hover:bg-sky-500/30 disabled:opacity-40 cursor-pointer flex items-center gap-1 shrink-0"
                    >
                      {isAnalyzingAiShape ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <span>Build</span>
                      )}
                    </button>
                  </div>
                </form>

                {/* 120+ 3D Shapes Library (Searchable + 10 Categories) */}
                <div
                  data-testid="shape-library-section"
                  className="rounded-lg bg-slate-900/80 border border-sky-400/30 p-2 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                        3D Shapes Library
                      </span>
                      <span
                        data-testid="shape-library-count"
                        className="px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-400/40 text-[9.5px] font-mono-tabular font-bold text-sky-200"
                      >
                        {filteredShapes.length}/{HAND_DRAW_SHAPES.length}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectTool('line3d', true)}
                      className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/15 border border-sky-400/40 text-sky-200 hover:bg-sky-500/25 cursor-pointer"
                    >
                      + 3D Line
                    </button>
                  </div>

                  {/* Instant Shape Search */}
                  <div className="relative">
                    <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      data-testid="shape-library-search"
                      aria-label="Search 120+ 3D shapes"
                      value={shapeSearchQuery}
                      onChange={(e) => setShapeSearchQuery(e.target.value)}
                      placeholder={`Search ${HAND_DRAW_SHAPES.length} shapes (gear, dome, star, pipe...)`}
                      className="w-full pl-6 pr-6 py-1 rounded-md bg-slate-950 border border-slate-700 text-[11px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                    />
                    {shapeSearchQuery && (
                      <button
                        type="button"
                        aria-label="Clear shape search"
                        onClick={() => setShapeSearchQuery('')}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-100 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  {/* Category Filter Pills (All + 10 Categories) */}
                  <div
                    role="tablist"
                    aria-label="3D Shape Categories"
                    className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-thin"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={shapeFamily === 'all'}
                      data-testid="shape-family-all"
                      onClick={() => setShapeFamily('all')}
                      className={`px-2 py-1 rounded text-[10px] font-semibold border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        shapeFamily === 'all'
                          ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      All ({HAND_DRAW_SHAPES.length})
                    </button>
                    {HAND_DRAW_SHAPE_FAMILIES.map((fam) => {
                      const active = shapeFamily === fam.id;
                      return (
                        <button
                          key={fam.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          data-testid={`shape-family-${fam.id}`}
                          onClick={() => setShapeFamily(fam.id)}
                          className={`px-2 py-1 rounded text-[10px] font-semibold border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                            active
                              ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {fam.shortLabel}
                        </button>
                      );
                    })}
                  </div>

                  {/* Scrollable 2-Column 120+ Shapes Grid */}
                  <div
                    data-testid="shape-library-grid"
                    className="grid grid-cols-2 gap-1.5 max-h-52 overflow-y-auto pr-0.5"
                  >
                    {filteredShapes.length === 0 ? (
                      <div className="col-span-2 py-4 text-center text-[11px] text-slate-400">
                        No shapes match &ldquo;{shapeSearchQuery}&rdquo;
                      </div>
                    ) : (
                      filteredShapes.map((item) => {
                        const isActive = activeTool === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            data-testid={`shape-btn-${item.id}`}
                            onClick={() =>
                              onSelectTool(item.id, item.id !== 'line3d')
                            }
                            aria-label={`Create 3D ${item.label}`}
                            title={`${item.label} (${item.tamilLabel})`}
                            className={`flex items-center justify-between px-2 py-1.5 rounded-lg border text-left transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-sky-500/20 border-sky-400 text-sky-100'
                                : 'bg-slate-950/80 border-slate-800 text-slate-200 hover:border-sky-400/50 hover:bg-slate-800/80'
                            }`}
                          >
                            <span className="text-[10.5px] font-medium truncate">
                              {item.label}
                            </span>
                            <span className="text-[9px] px-1 py-0.5 rounded bg-slate-900 border border-slate-700/70 text-slate-400 font-mono-tabular shrink-0 ml-1">
                              {item.shortcut}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Solid / Wireframe Render Mode Toggle & Emissive Glow Intensity Slider */}
                <div
                  data-testid="render-emissive-controls"
                  className="rounded-lg bg-slate-900/90 border border-amber-400/35 p-2 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                      <Grid3X3 className="w-3 h-3 shrink-0" />
                      <span>Render &amp; Glow</span>
                    </span>
                    <span className="text-[9px] text-slate-400 truncate max-w-[130px]">
                      {selectedObj ? selectedObj.name : 'Default for New'}
                    </span>
                  </div>

                  {/* Solid vs Wireframe Segmented Toggle Button */}
                  <div
                    role="group"
                    aria-label="Render mode toggle"
                    className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-slate-950 border border-slate-800"
                  >
                    <button
                      type="button"
                      data-testid="render-mode-solid-btn"
                      aria-pressed={!isWireframeActive}
                      onClick={() => onToggleRenderWireframe(false)}
                      className={`flex items-center justify-center gap-1.5 py-1.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        !isWireframeActive
                          ? 'bg-sky-500/25 border border-sky-400 text-sky-100'
                          : 'border border-transparent text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Box className="w-3 h-3" />
                      <span>Solid</span>
                    </button>
                    <button
                      type="button"
                      data-testid="render-mode-wireframe-btn"
                      aria-pressed={isWireframeActive}
                      onClick={() => onToggleRenderWireframe(true)}
                      className={`flex items-center justify-center gap-1.5 py-1.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        isWireframeActive
                          ? 'bg-amber-500/25 border border-amber-400 text-amber-100'
                          : 'border border-transparent text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Grid3X3 className="w-3 h-3" />
                      <span>Wireframe</span>
                    </button>
                  </div>

                  {/* Emissive Intensity Slider */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <label
                        htmlFor="hand-draw-emissive-slider"
                        className="flex items-center gap-1 text-slate-300 font-medium"
                      >
                        <Sun className="w-3 h-3 text-amber-300" />
                        <span>Emissive Intensity</span>
                      </label>
                      <span
                        data-testid="emissive-intensity-readout"
                        className="font-mono-tabular font-semibold text-sky-200"
                      >
                        {activeEmissive.toFixed(2)}×
                      </span>
                    </div>
                    <input
                      id="hand-draw-emissive-slider"
                      data-testid="emissive-intensity-slider"
                      type="range"
                      aria-label="Adjust emissive intensity"
                      min={0}
                      max={3}
                      step={0.05}
                      value={activeEmissive}
                      onChange={(e) =>
                        onDrawEmissiveIntensityChange(Number(e.target.value))
                      }
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                    <div className="flex items-center justify-between text-[9px] text-slate-500">
                      <span>Dim (0.0)</span>
                      <span>Holo (1.5)</span>
                      <span>Max Glow (3.0)</span>
                    </div>
                  </div>
                </div>

                {/* Holographic Material Preset Selector (Single-Click Apply) */}
                <div
                  data-testid="material-preset-selector"
                  className="rounded-lg bg-slate-900/90 border border-sky-400/35 p-2 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                      <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
                      <span>Material Presets</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[9px] text-slate-400 truncate max-w-[105px]">
                        {selectedObj
                          ? `1-click: ${selectedObj.name}`
                          : 'Next & Selected'}
                      </span>
                      {(selectedObj?.materialPreset &&
                        selectedObj.materialPreset !== 'none') ||
                      drawMaterialPreset !== 'none' ? (
                        <button
                          type="button"
                          data-testid="material-preset-reset-btn"
                          onClick={() => onApplyMaterialPreset('none')}
                          aria-label="Reset material preset to plain color"
                          className="flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-950 border border-slate-700 text-[9px] text-slate-300 hover:border-amber-400/60 hover:text-amber-200 cursor-pointer"
                        >
                          <RotateCcw className="w-2.5 h-2.5" />
                          <span>Reset</span>
                        </button>
                      ) : null}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {HAND_DRAW_MATERIAL_PRESETS.map((preset) => {
                      const activePreset =
                        selectedObj?.materialPreset ?? drawMaterialPreset;
                      const isActive = activePreset === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          data-testid={`material-preset-${preset.id}`}
                          aria-pressed={isActive}
                          aria-label={`Apply ${preset.label} material preset`}
                          onClick={() => onApplyMaterialPreset(preset.id)}
                          className={`flex items-center gap-2 px-2 py-1.5 rounded-lg border text-left transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-sky-500/20 border-sky-400 text-sky-50 ring-1 ring-sky-400/60'
                              : 'bg-slate-950/90 border-slate-800 text-slate-200 hover:border-sky-400/50 hover:bg-slate-800/80'
                          }`}
                        >
                          <span
                            className="w-6 h-6 rounded-md border border-white/25 shrink-0 flex items-center justify-center shadow-inner"
                            style={{ background: preset.swatchBackground }}
                          >
                            {isActive && (
                              <Check className="w-3 h-3 text-white drop-shadow stroke-[3]" />
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[10px] font-semibold leading-tight truncate">
                              {preset.label}
                            </span>
                            <span className="block text-[9px] text-slate-400 leading-tight truncate">
                              {preset.tag}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Color & Surface Finish Palette */}
                <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-2 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                      Shape &amp; Line Color
                    </span>
                    <label className="flex items-center gap-1.5 text-[10px] text-slate-300 cursor-pointer">
                      <span>Custom</span>
                      <input
                        type="color"
                        aria-label="Custom 3D shape color"
                        value={selectedObj?.color ?? drawColor}
                        onChange={(e) => {
                          onDrawColorChange(e.target.value);
                          if (selectedObj) {
                            onUpdateDrawnObject(selectedObj.id, {
                              color: e.target.value,
                              materialPreset: 'none',
                            });
                          }
                        }}
                        className="w-5 h-5 rounded border border-slate-600 bg-transparent cursor-pointer"
                      />
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {HAND_DRAW_COLORS.map((swatch) => {
                      const currentHex = selectedObj?.color ?? drawColor;
                      const active =
                        currentHex.toLowerCase() === swatch.hex.toLowerCase();
                      return (
                        <button
                          key={swatch.hex}
                          type="button"
                          aria-label={`Set color ${swatch.name}`}
                          onClick={() => {
                            onDrawColorChange(swatch.hex);
                            if (selectedObj) {
                              onUpdateDrawnObject(selectedObj.id, {
                                color: swatch.hex,
                                materialPreset: 'none',
                              });
                            }
                          }}
                          style={{ backgroundColor: swatch.hex }}
                          className={`w-6 h-6 rounded-md border flex items-center justify-center cursor-pointer ${
                            active
                              ? 'border-white ring-2 ring-sky-400'
                              : 'border-slate-700 hover:border-slate-300'
                          }`}
                        >
                          {active && (
                            <Check className="w-3 h-3 text-slate-950 stroke-[3]" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {FINISH_OPTIONS.map((fin) => {
                      const activeFinish = selectedObj?.finish ?? drawFinish;
                      return (
                        <button
                          key={fin.id}
                          type="button"
                          onClick={() => {
                            onDrawFinishChange(fin.id);
                            if (selectedObj) {
                              onUpdateDrawnObject(selectedObj.id, {
                                finish: fin.id,
                                materialPreset: 'none',
                              });
                            }
                          }}
                          className={`py-1 rounded text-[10px] font-medium border cursor-pointer ${
                            activeFinish === fin.id
                              ? 'bg-sky-500/20 border-sky-400 text-sky-100'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {fin.label}
                        </button>
                      );
                    })}
                  </div>
                  {activeTool === 'line3d' && (
                    <label className="flex items-center gap-2 text-[10px] text-slate-400">
                      <span className="w-16">Line Width</span>
                      <input
                        type="range"
                        min={0.02}
                        max={0.16}
                        step={0.005}
                        value={selectedObj?.lineRadius ?? lineRadius}
                        onChange={(e) => {
                          const r = Number(e.target.value);
                          onLineRadiusChange(r);
                          if (selectedObj && selectedObj.shape === 'line3d') {
                            onUpdateDrawnObject(selectedObj.id, { lineRadius: r });
                          }
                        }}
                        className="flex-1 accent-sky-400"
                      />
                    </label>
                  )}
                </div>

                {/* 3D Drawing Plane Axis, Depth & Global Axis Snap */}
                <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-2 space-y-2">
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span className="font-semibold uppercase tracking-wider text-sky-300">
                      3D Draw Axis Plane
                    </span>
                    <span className="font-mono-tabular text-slate-300">
                      Depth {planeDepth.toFixed(1)}m
                    </span>
                  </div>

                  {/* Global Axis Snap (X / Y / Z) Toggle */}
                  <button
                    type="button"
                    data-testid="axis-snap-toggle"
                    aria-pressed={axisSnapEnabled}
                    aria-label="Toggle global Axis Snap to nearest X, Y, or Z grid axis"
                    onClick={onToggleAxisSnap}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                      axisSnapEnabled
                        ? 'bg-sky-500/20 border-sky-400 text-sky-100'
                        : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-sky-400/50'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <Magnet className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                      <span>Axis Snap (X / Y / Z)</span>
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-mono-tabular uppercase border ${
                        axisSnapEnabled
                          ? 'bg-sky-400 text-slate-950 border-sky-200 font-bold'
                          : 'bg-slate-900 text-slate-400 border-slate-700'
                      }`}
                    >
                      {axisSnapEnabled ? 'ON' : 'OFF'}
                    </span>
                  </button>

                  <div className="grid grid-cols-3 gap-1">
                    {(['xy', 'xz', 'yz'] as HandDrawPlaneAxis[]).map((axis) => (
                      <button
                        key={axis}
                        type="button"
                        onClick={() => onPlaneAxisChange(axis)}
                        className={`py-1 rounded text-[10px] font-semibold uppercase border cursor-pointer ${
                          planeAxis === axis
                            ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {axis === 'xy' ? 'XY Front' : axis === 'xz' ? 'XZ Floor' : 'YZ Side'}
                      </button>
                    ))}
                  </div>
                  <label className="flex items-center gap-2 text-[10px] text-slate-400">
                    <span className="w-10">Depth</span>
                    <input
                      type="range"
                      min={-2.0}
                      max={2.4}
                      step={0.1}
                      value={planeDepth}
                      onChange={(e) => onPlaneDepthChange(Number(e.target.value))}
                      className="flex-1 accent-sky-400"
                    />
                  </label>
                </div>

                {/* Selected Object Precision Shape Handling (Rotate Any Degree, Size +/-, Live Size Measure) */}
                {selectedObj && selectedMeasurements && (
                  <div
                    data-testid="selected-drawn-adjuster"
                    className="rounded-lg bg-slate-900/95 border border-amber-400/45 p-2.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[11px] font-semibold text-amber-200 truncate">
                        Handle: {selectedObj.name}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          data-testid="quick-copy-btn"
                          title="Copy Selected (Ctrl+C)"
                          aria-label="Copy selected object"
                          onClick={onCopySelected}
                          className="p-1 rounded bg-slate-950 border border-slate-700 text-sky-300 hover:border-sky-400 cursor-pointer"
                        >
                          <ClipboardCopy className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          data-testid="quick-paste-btn"
                          disabled={clipboardCount === 0}
                          title="Paste Object (Ctrl+P)"
                          aria-label="Paste copied object"
                          onClick={onPasteClipboard}
                          className="p-1 rounded bg-slate-950 border border-slate-700 text-emerald-300 hover:border-emerald-400 disabled:opacity-35 cursor-pointer"
                        >
                          <ClipboardPaste className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          data-testid="center-drawn-object-btn"
                          title="Reset position to center of 3D drawing plane"
                          aria-label={`Center ${selectedObj.name} on 3D drawing plane`}
                          onClick={() => onCenterDrawnObject(selectedObj.id)}
                          className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-500/15 hover:bg-sky-500/30 border border-sky-400/50 text-[9.5px] font-semibold text-sky-200 transition-colors cursor-pointer"
                        >
                          <Crosshair className="w-2.5 h-2.5" />
                          <span>Center</span>
                        </button>
                      </div>
                    </div>

                    {/* 1. LIVE 3D SIZE MEASURE PANEL */}
                    <div
                      data-testid="shape-size-measure-card"
                      className="rounded-md bg-slate-950/95 border border-cyan-400/35 p-2 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                          <Ruler className="w-3 h-3" />
                          <span>Size Measure</span>
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            data-testid="size-measure-toggle-btn"
                            aria-pressed={sizeMeasureVisible}
                            onClick={onToggleSizeMeasure}
                            className={`px-1.5 py-0.5 rounded text-[9px] font-semibold border cursor-pointer ${
                              sizeMeasureVisible
                                ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                                : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-slate-200'
                            }`}
                          >
                            {sizeMeasureVisible ? '3D Ruler ON' : '3D Ruler OFF'}
                          </button>
                          {(['cm', 'mm', 'm', 'in'] as MeasurementUnit[]).map((u) => (
                            <button
                              key={u}
                              type="button"
                              data-testid={`measure-unit-${u}`}
                              aria-pressed={measurementUnit === u}
                              onClick={() => onMeasurementUnitChange(u)}
                              className={`px-1 py-0.5 rounded text-[9px] font-mono-tabular cursor-pointer ${
                                measurementUnit === u
                                  ? 'bg-amber-400 text-slate-950 font-bold'
                                  : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              {u}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-1 text-center">
                        <div className="rounded bg-slate-900/90 border border-red-400/30 py-1 px-1">
                          <div className="text-[8.5px] uppercase text-red-300 font-semibold">Width X</div>
                          <div
                            data-testid="measure-width-value"
                            className="text-[10.5px] font-mono-tabular font-bold text-slate-100"
                          >
                            {selectedMeasurements.widthLabel}
                          </div>
                        </div>
                        <div className="rounded bg-slate-900/90 border border-emerald-400/30 py-1 px-1">
                          <div className="text-[8.5px] uppercase text-emerald-300 font-semibold">Height Y</div>
                          <div
                            data-testid="measure-height-value"
                            className="text-[10.5px] font-mono-tabular font-bold text-slate-100"
                          >
                            {selectedMeasurements.heightLabel}
                          </div>
                        </div>
                        <div className="rounded bg-slate-900/90 border border-blue-400/30 py-1 px-1">
                          <div className="text-[8.5px] uppercase text-blue-300 font-semibold">Depth Z</div>
                          <div
                            data-testid="measure-depth-value"
                            className="text-[10.5px] font-mono-tabular font-bold text-slate-100"
                          >
                            {selectedMeasurements.depthLabel}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[9.5px] font-mono-tabular text-slate-400 pt-0.5">
                        <span data-testid="measure-diagonal-value">
                          Diag: {selectedMeasurements.diagonalLabel}
                        </span>
                        <span data-testid="measure-volume-value">
                          Vol: {selectedMeasurements.volumeLabel}
                        </span>
                      </div>
                    </div>

                    {/* 2. SIZE INCREASE & DECREASE (Uniform Step Buttons + Slider + W/H/D Axis Sliders) */}
                    <div
                      data-testid="shape-size-controls"
                      className="rounded-md bg-slate-950/90 border border-sky-400/35 px-2 py-2 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-[10px]">
                        <label
                          htmlFor="hand-draw-uniform-scale-slider"
                          className="font-semibold text-sky-300"
                        >
                          Size Increase / Decrease
                        </label>
                        <span
                          data-testid="uniform-scale-readout"
                          className="font-mono-tabular font-semibold text-amber-200"
                        >
                          {(selectedObj.uniformScale ?? 1).toFixed(2)}×
                        </span>
                      </div>
                      <div className="grid grid-cols-5 gap-1">
                        <button
                          type="button"
                          data-testid="size-decrease-large-btn"
                          aria-label="Decrease size by 25 percent"
                          onClick={() =>
                            onUpdateDrawnObject(selectedObj.id, {
                              uniformScale: adjustUniformScaleStep(
                                selectedObj.uniformScale,
                                -0.25
                              ),
                            })
                          }
                          className="py-1 rounded bg-slate-900 border border-slate-700 text-[9.5px] font-mono-tabular text-rose-200 hover:border-rose-400 cursor-pointer"
                        >
                          -25%
                        </button>
                        <button
                          type="button"
                          data-testid="size-decrease-btn"
                          aria-label="Decrease size by 10 percent"
                          onClick={() =>
                            onUpdateDrawnObject(selectedObj.id, {
                              uniformScale: adjustUniformScaleStep(
                                selectedObj.uniformScale,
                                -0.1
                              ),
                            })
                          }
                          className="flex items-center justify-center gap-0.5 py-1 rounded bg-rose-500/15 border border-rose-400/45 text-[9.5px] font-semibold text-rose-100 hover:bg-rose-500/25 cursor-pointer"
                        >
                          <Minus className="w-2.5 h-2.5" />
                          <span>10%</span>
                        </button>
                        <button
                          type="button"
                          data-testid="uniform-scale-reset-btn"
                          aria-label="Reset uniform scale multiplier to 1x"
                          onClick={() =>
                            onUpdateDrawnObject(selectedObj.id, {
                              uniformScale: 1,
                            })
                          }
                          className="py-1 rounded bg-slate-900 border border-slate-700 text-[9.5px] font-mono-tabular text-slate-200 hover:border-sky-400 cursor-pointer"
                        >
                          1.0×
                        </button>
                        <button
                          type="button"
                          data-testid="size-increase-btn"
                          aria-label="Increase size by 10 percent"
                          onClick={() =>
                            onUpdateDrawnObject(selectedObj.id, {
                              uniformScale: adjustUniformScaleStep(
                                selectedObj.uniformScale,
                                0.1
                              ),
                            })
                          }
                          className="flex items-center justify-center gap-0.5 py-1 rounded bg-emerald-500/15 border border-emerald-400/45 text-[9.5px] font-semibold text-emerald-100 hover:bg-emerald-500/25 cursor-pointer"
                        >
                          <Plus className="w-2.5 h-2.5" />
                          <span>10%</span>
                        </button>
                        <button
                          type="button"
                          data-testid="size-increase-large-btn"
                          aria-label="Increase size by 25 percent"
                          onClick={() =>
                            onUpdateDrawnObject(selectedObj.id, {
                              uniformScale: adjustUniformScaleStep(
                                selectedObj.uniformScale,
                                0.25
                              ),
                            })
                          }
                          className="py-1 rounded bg-slate-900 border border-slate-700 text-[9.5px] font-mono-tabular text-emerald-200 hover:border-emerald-400 cursor-pointer"
                        >
                          +25%
                        </button>
                      </div>
                      <input
                        id="hand-draw-uniform-scale-slider"
                        data-testid="uniform-scale-slider"
                        type="range"
                        aria-label="Uniform scale multiplier"
                        min={0.25}
                        max={3.0}
                        step={0.05}
                        value={selectedObj.uniformScale ?? 1}
                        onChange={(e) =>
                          onUpdateDrawnObject(selectedObj.id, {
                            uniformScale: Number(e.target.value),
                          })
                        }
                        className="w-full accent-sky-400 cursor-pointer"
                      />
                      {/* Independent W / H / D Axis Dimension Sliders + Direct Editable Number Inputs */}
                      {([
                        ['W', 0, selectedMeasurements.widthMeters, 'text-red-400'],
                        ['H', 1, selectedMeasurements.heightMeters, 'text-emerald-400'],
                        ['D', 2, selectedMeasurements.depthMeters, 'text-blue-400'],
                      ] as const).map(([lbl, axisIdx, curMeters, colorCls]) => {
                        const unitVal = metersToMeasurementUnitValue(curMeters, measurementUnit);
                        return (
                          <div
                            key={lbl}
                            className="flex items-center gap-1.5 text-[10px] text-slate-300"
                          >
                            <span className={`w-5 font-mono-tabular font-bold ${colorCls}`}>
                              {lbl}
                            </span>
                            <input
                              type="range"
                              data-testid={`size-axis-${lbl.toLowerCase()}-slider`}
                              aria-label={`Adjust ${lbl} dimension`}
                              min={0.1}
                              max={4.0}
                              step={0.05}
                              value={Math.min(4.0, Math.max(0.1, curMeters))}
                              onChange={(e) =>
                                onUpdateDrawnObject(selectedObj.id, {
                                  scale: adjustObjectAxisSizeMeters(
                                    selectedObj.scale,
                                    selectedObj.uniformScale,
                                    axisIdx,
                                    Number(e.target.value)
                                  ),
                                })
                              }
                              className="flex-1 accent-sky-400"
                            />
                            <div className="flex items-center gap-0.5 shrink-0">
                              <input
                                type="number"
                                data-testid={`size-axis-${lbl.toLowerCase()}-input`}
                                aria-label={`Edit ${lbl} size in ${measurementUnit}`}
                                step="0.5"
                                min="0.5"
                                value={unitVal}
                                onChange={(e) => {
                                  const parsed = Number(e.target.value);
                                  if (!Number.isFinite(parsed) || parsed <= 0) return;
                                  const nextMeters = measurementUnitValueToMeters(
                                    parsed,
                                    measurementUnit
                                  );
                                  onUpdateDrawnObject(selectedObj.id, {
                                    scale: adjustObjectAxisSizeMeters(
                                      selectedObj.scale,
                                      selectedObj.uniformScale,
                                      axisIdx,
                                      nextMeters
                                    ),
                                  });
                                }}
                                className="w-13 px-1 py-0.5 rounded bg-slate-900 border border-slate-700 text-right font-mono-tabular text-[10px] text-sky-100 focus:outline-none focus:border-sky-400"
                              />
                              <span className="text-[9px] font-mono-tabular text-slate-400 w-5">
                                {measurementUnit}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* 3. ROTATE ANY DEGREE (X, Y, Z Sliders + Exact Degree Inputs + Quick Step Nudges) */}
                    <div
                      data-testid="shape-rotation-controls"
                      className="rounded-md bg-slate-950/90 border border-amber-400/35 px-2 py-2 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-1 text-[10px]">
                        <span className="flex items-center gap-1 font-semibold text-amber-300">
                          <RotateCw className="w-3 h-3" />
                          <span>Rotate Any Degree</span>
                        </span>
                        <div className="flex items-center gap-1">
                          {(['X', 'Y', 'Z'] as const).map((ax, idx) => (
                            <button
                              key={ax}
                              type="button"
                              data-testid={`rot-quick-axis-${ax.toLowerCase()}`}
                              onClick={() => setActiveRotAxis(idx as 0 | 1 | 2)}
                              className={`px-1.5 py-0.5 rounded text-[9px] font-mono-tabular font-bold cursor-pointer ${
                                activeRotAxis === idx
                                  ? 'bg-amber-400 text-slate-950'
                                  : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              {ax}
                            </button>
                          ))}
                          <button
                            type="button"
                            data-testid="rot-reset-all-btn"
                            aria-label="Reset rotation to 0 degrees"
                            onClick={() =>
                              onUpdateDrawnObject(selectedObj.id, {
                                rotation: [0, 0, 0],
                              })
                            }
                            className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-[9px] text-slate-300 hover:border-amber-400 hover:text-amber-200 cursor-pointer"
                          >
                            0°
                          </button>
                        </div>
                      </div>

                      {/* Quick Degree Stepper Bar for Active Axis */}
                      <div className="grid grid-cols-6 gap-1">
                        {[-90, -45, -15, 15, 45, 90].map((step) => (
                          <button
                            key={step}
                            type="button"
                            data-testid={`rot-step-${step > 0 ? `plus-${step}` : `minus-${Math.abs(step)}`}`}
                            onClick={() =>
                              onUpdateDrawnObject(selectedObj.id, {
                                rotation: nudgeObjectRotationDegrees(
                                  selectedObj.rotation,
                                  activeRotAxis,
                                  step
                                ),
                              })
                            }
                            className="py-0.5 rounded bg-slate-900 border border-slate-700 text-[9px] font-mono-tabular text-amber-200 hover:border-amber-400 hover:bg-amber-500/15 cursor-pointer"
                          >
                            {step > 0 ? `+${step}°` : `${step}°`}
                          </button>
                        ))}
                      </div>

                      {/* Exact X, Y, Z Degree Sliders + Arbitrary Number Inputs */}
                      {(['X', 'Y', 'Z'] as const).map((axis, idx) => {
                        const degVal = selectedMeasurements.rotationDeg[idx];
                        return (
                          <div
                            key={axis}
                            className="flex items-center gap-1.5 text-[10px] text-slate-300"
                          >
                            <span
                              className={`w-8 font-mono-tabular font-bold ${
                                idx === 0
                                  ? 'text-red-400'
                                  : idx === 1
                                    ? 'text-emerald-400'
                                    : 'text-blue-400'
                              }`}
                            >
                              Rot {axis}
                            </span>
                            <input
                              type="range"
                              data-testid={`rot-${axis.toLowerCase()}-slider`}
                              aria-label={`Rotate shape ${axis} in degrees`}
                              min={-180}
                              max={180}
                              step={1}
                              value={degVal}
                              onChange={(e) =>
                                onUpdateDrawnObject(selectedObj.id, {
                                  rotation: setObjectRotationAxisDegrees(
                                    selectedObj.rotation,
                                    idx as 0 | 1 | 2,
                                    Number(e.target.value)
                                  ),
                                })
                              }
                              className="flex-1 accent-amber-400 cursor-pointer"
                            />
                            <div className="flex items-center gap-0.5 shrink-0">
                              <input
                                type="number"
                                data-testid={`rot-${axis.toLowerCase()}-deg-input`}
                                aria-label={`Exact ${axis} rotation degrees`}
                                min={-360}
                                max={360}
                                step={1}
                                value={degVal}
                                onChange={(e) => {
                                  const parsed = Number(e.target.value);
                                  if (!Number.isFinite(parsed)) return;
                                  onUpdateDrawnObject(selectedObj.id, {
                                    rotation: setObjectRotationAxisDegrees(
                                      selectedObj.rotation,
                                      idx as 0 | 1 | 2,
                                      parsed
                                    ),
                                  });
                                }}
                                className="w-12 px-1 py-0.5 rounded bg-slate-900 border border-slate-700 text-right font-mono-tabular text-[10px] text-amber-100 focus:outline-none focus:border-amber-400"
                              />
                              <span className="text-[9.5px] text-slate-400">°</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* 4. 3D SHAPE & LINE BEND TOOL (-180° to +180°) */}
                    <div
                      data-testid="shape-bend-controls"
                      className="rounded-md bg-slate-950/90 border border-fuchsia-400/35 px-2 py-2 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="flex items-center gap-1 font-semibold text-fuchsia-300">
                          <Waves className="w-3 h-3" />
                          <span>Bend Shape / Line</span>
                        </span>
                        <div className="flex items-center gap-1">
                          {(['y', 'x'] as const).map((ax) => (
                            <button
                              key={ax}
                              type="button"
                              onClick={() =>
                                onUpdateDrawnObject(selectedObj.id, { bendAxis: ax })
                              }
                              className={`px-1.5 py-0.5 rounded text-[9px] font-mono-tabular uppercase cursor-pointer ${
                                (selectedObj.bendAxis ?? 'y') === ax
                                  ? 'bg-fuchsia-400 text-slate-950 font-bold'
                                  : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              {ax === 'y' ? 'L/R' : 'U/D'}
                            </button>
                          ))}
                          <span
                            data-testid="bend-angle-readout"
                            className="font-mono-tabular font-bold text-fuchsia-200 w-9 text-right"
                          >
                            {Math.round(selectedObj.bendAngleDeg ?? 0)}°
                          </span>
                        </div>
                      </div>
                      <div className="grid grid-cols-5 gap-1">
                        {[-45, -15, 0, 15, 45].map((step) => (
                          <button
                            key={step}
                            type="button"
                            data-testid={`bend-step-${step === 0 ? 'reset' : step > 0 ? `plus-${step}` : `minus-${Math.abs(step)}`}`}
                            onClick={() =>
                              onUpdateDrawnObject(selectedObj.id, {
                                bendAngleDeg:
                                  step === 0
                                    ? 0
                                    : Math.max(
                                        -180,
                                        Math.min(180, (selectedObj.bendAngleDeg ?? 0) + step)
                                      ),
                              })
                            }
                            className="py-0.5 rounded bg-slate-900 border border-slate-700 text-[9px] font-mono-tabular text-fuchsia-200 hover:border-fuchsia-400 cursor-pointer"
                          >
                            {step === 0 ? '0°' : step > 0 ? `+${step}°` : `${step}°`}
                          </button>
                        ))}
                      </div>
                      <input
                        type="range"
                        data-testid="bend-angle-slider"
                        aria-label="Bend 3D shape angle degrees"
                        min={-180}
                        max={180}
                        step={5}
                        value={Math.round(selectedObj.bendAngleDeg ?? 0)}
                        onChange={(e) =>
                          onUpdateDrawnObject(selectedObj.id, {
                            bendAngleDeg: Number(e.target.value),
                          })
                        }
                        className="w-full accent-fuchsia-400 cursor-pointer"
                      />
                    </div>

                    {/* 4B. 3D SURFACE TEXT & PRO MULTI-GRID TOPOLOGY */}
                    <div
                      data-testid="surface-text-pro-controls"
                      className="rounded-md bg-slate-950/90 border border-cyan-400/35 px-2 py-2 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-semibold text-cyan-300">
                          3D Surface Text &amp; Mesh Grid
                        </span>
                        <button
                          type="button"
                          data-testid="panel-pro-grid-toggle"
                          onClick={() =>
                            onUpdateDrawnObject(selectedObj.id, {
                              showProGrid: !selectedObj.showProGrid,
                            })
                          }
                          className={`px-1.5 py-0.5 rounded border text-[9px] font-semibold cursor-pointer ${
                            selectedObj.showProGrid
                              ? 'bg-cyan-400 text-slate-950 border-cyan-300'
                              : 'bg-slate-900 text-slate-300 border-slate-700'
                          }`}
                        >
                          {selectedObj.showProGrid ? 'Pro Grid ON' : 'Pro Grid OFF'}
                        </button>
                      </div>
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          data-testid="panel-surface-text-input"
                          value={selectedObj.surfaceText ?? ''}
                          onChange={(e) =>
                            onUpdateDrawnObject(selectedObj.id, {
                              surfaceText: e.target.value,
                            })
                          }
                          placeholder="Write text onto object surface..."
                          className="flex-1 min-w-0 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[10.5px] text-slate-100 focus:outline-none focus:border-cyan-400"
                        />
                        <input
                          type="color"
                          aria-label="3D surface text color"
                          value={selectedObj.surfaceTextColor ?? '#f8fafc'}
                          onChange={(e) =>
                            onUpdateDrawnObject(selectedObj.id, {
                              surfaceTextColor: e.target.value,
                            })
                          }
                          className="w-6 h-6 rounded border border-slate-700 bg-slate-900 cursor-pointer shrink-0"
                        />
                      </div>
                    </div>

                    {/* 5. Position X/Y/Z Sliders */}
                    {(['X', 'Y', 'Z'] as const).map((axis, idx) => (
                      <label
                        key={axis}
                        className="flex items-center gap-2 text-[10px] text-slate-300"
                      >
                        <span
                          className={`w-10 font-mono-tabular font-bold ${
                            idx === 0
                              ? 'text-red-400'
                              : idx === 1
                                ? 'text-emerald-400'
                                : 'text-blue-400'
                          }`}
                        >
                          Pos {axis}
                        </span>
                        <input
                          type="range"
                          data-testid={`drawn-pos-${axis.toLowerCase()}-slider`}
                          aria-label={`Adjust position ${axis}`}
                          min={-4.0}
                          max={4.0}
                          step={0.05}
                          value={selectedObj.position[idx]}
                          onChange={(e) => {
                            const nextPos: [number, number, number] = [
                              ...selectedObj.position,
                            ];
                            nextPos[idx] = Number(e.target.value);
                            onUpdateDrawnObject(selectedObj.id, {
                              position: nextPos,
                            });
                          }}
                          className="flex-1 accent-amber-400"
                        />
                        <span className="w-8 text-right font-mono-tabular text-slate-400">
                          {selectedObj.position[idx].toFixed(1)}
                        </span>
                      </label>
                    ))}
                  </div>
                )}

                {/* Match, Merge, Undo/Redo & Delete Actions */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span className="font-semibold uppercase tracking-wider text-sky-300">
                      Created Objects ({drawnObjects.length})
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Pick 2 or 2-Hand Join
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={!canMatchPair}
                      onClick={onSnapMatchSelected}
                      className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg border text-[11px] font-semibold bg-emerald-950/90 border-emerald-400/60 text-emerald-200 hover:bg-emerald-900 disabled:bg-slate-900 disabled:border-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <Magnet className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">Snap Match</span>
                    </button>
                    <button
                      type="button"
                      disabled={!canMatchPair}
                      onClick={onMergeSelected}
                      className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg border text-[11px] font-semibold bg-amber-950/90 border-amber-400/60 text-amber-200 hover:bg-amber-900 disabled:bg-slate-900 disabled:border-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <Combine className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">Match &amp; Merge</span>
                    </button>
                  </div>

                  {/* Semantic Smart Merge (Fan inside House, Motor inside Car, Display inside Car) */}
                  <div
                    data-testid="semantic-smart-merge-card"
                    className="rounded-lg bg-slate-900/90 border border-cyan-400/35 p-2 space-y-1.5"
                  >
                    <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                      Semantic Smart Mount / Merge
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        disabled={!canMatchPair}
                        onClick={() => onSemanticSmartMerge('inside_ceiling', 'Fix fan inside house ceiling')}
                        className="py-1 px-1.5 rounded bg-slate-950 border border-slate-700 hover:border-cyan-400 text-[9.5px] text-cyan-100 disabled:opacity-40 cursor-pointer truncate"
                      >
                        Fan → House Ceiling
                      </button>
                      <button
                        type="button"
                        disabled={!canMatchPair}
                        onClick={() => onSemanticSmartMerge('inside_engine_bay', 'Install motor inside car hood')}
                        className="py-1 px-1.5 rounded bg-slate-950 border border-slate-700 hover:border-cyan-400 text-[9.5px] text-cyan-100 disabled:opacity-40 cursor-pointer truncate"
                      >
                        Motor → Car Hood
                      </button>
                      <button
                        type="button"
                        disabled={!canMatchPair}
                        onClick={() => onSemanticSmartMerge('inside_cockpit', 'Mount display inside car')}
                        className="py-1 px-1.5 rounded bg-slate-950 border border-slate-700 hover:border-cyan-400 text-[9.5px] text-cyan-100 disabled:opacity-40 cursor-pointer truncate"
                      >
                        Display → Car Dash
                      </button>
                      <button
                        type="button"
                        disabled={!canMatchPair}
                        onClick={() => onSemanticSmartMerge('auto_smart', smartMergePrompt || 'Auto smart fit inside')}
                        className="py-1 px-1.5 rounded bg-cyan-500/20 border border-cyan-400/50 text-[9.5px] font-semibold text-cyan-100 disabled:opacity-40 cursor-pointer truncate"
                      >
                        Auto Smart Fit
                      </button>
                    </div>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!smartMergePrompt.trim() || !canMatchPair) return;
                        onSemanticSmartMerge('auto_smart', smartMergePrompt.trim());
                        setSmartMergePrompt('');
                      }}
                      className="flex gap-1"
                    >
                      <input
                        type="text"
                        value={smartMergePrompt}
                        onChange={(e) => setSmartMergePrompt(e.target.value)}
                        placeholder="e.g. Fix fan inside house / ஹவுஸ்குள்ள ஃபேன்"
                        className="flex-1 min-w-0 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-[10px] text-slate-100"
                      />
                      <button
                        type="submit"
                        disabled={!canMatchPair || !smartMergePrompt.trim()}
                        className="px-2 py-1 rounded bg-cyan-500 text-slate-950 text-[10px] font-bold disabled:opacity-40 cursor-pointer"
                      >
                        Fit
                      </button>
                    </form>
                  </div>

                  <div className="grid grid-cols-4 gap-1">
                    <button
                      type="button"
                      disabled={!canUndo}
                      onClick={onUndoCommon}
                      className="flex items-center justify-center gap-1 py-1.5 rounded-lg border border-slate-700 bg-slate-900 text-[10px] text-slate-200 hover:border-sky-400/50 disabled:opacity-40 cursor-pointer"
                    >
                      <Undo2 className="w-3 h-3" />
                      <span>Undo</span>
                    </button>
                    <button
                      type="button"
                      disabled={!canRedo}
                      onClick={onRedoCommon}
                      className="flex items-center justify-center gap-1 py-1.5 rounded-lg border border-slate-700 bg-slate-900 text-[10px] text-slate-200 hover:border-sky-400/50 disabled:opacity-40 cursor-pointer"
                    >
                      <Redo2 className="w-3 h-3" />
                      <span>Redo</span>
                    </button>
                    <button
                      type="button"
                      disabled={selectedDrawnIds.length === 0}
                      onClick={() => onDeleteDrawnIds(selectedDrawnIds)}
                      className="flex items-center justify-center gap-1 py-1.5 rounded-lg border border-red-500/40 bg-red-500/15 text-[10px] font-semibold text-red-200 hover:bg-red-500/25 disabled:opacity-40 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Del</span>
                    </button>
                    <button
                      type="button"
                      disabled={drawnObjects.length === 0}
                      onClick={onClearAllDrawn}
                      className="flex items-center justify-center gap-1 py-1.5 rounded-lg border border-slate-700 bg-slate-900 text-[10px] text-slate-300 hover:border-red-400/60 hover:text-red-200 disabled:opacity-40 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                      <span>Clear</span>
                    </button>
                  </div>

                  {/* Selectable Drawn Objects List */}
                  {drawnObjects.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-slate-700 p-3 text-center text-[11px] text-slate-400">
                      Pick any 3D Pipe or Shape above, search any object via AI, or use Hand Track Draw!
                    </div>
                  ) : (
                    <div
                      data-testid="drawn-objects-list"
                      onMouseLeave={() => onHoverDrawnObject(null)}
                      className="max-h-36 overflow-y-auto space-y-1 pr-0.5"
                    >
                      {drawnObjects.map((obj) => {
                        const isSel = selectedDrawnIds.includes(obj.id);
                        const isHovered = hoveredDrawnId === obj.id;
                        const presetSpec = getHandDrawMaterialPreset(obj.materialPreset);
                        return (
                          <div
                            key={obj.id}
                            data-testid={`drawn-object-row-${obj.id}`}
                            data-drawn-object-id={obj.id}
                            data-hovered={String(isHovered)}
                            onMouseEnter={() => onHoverDrawnObject(obj.id)}
                            onMouseLeave={() =>
                              onHoverDrawnObject(hoveredDrawnId === obj.id ? null : hoveredDrawnId)
                            }
                            onFocus={() => onHoverDrawnObject(obj.id)}
                            onBlur={() => onHoverDrawnObject(null)}
                            className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-[11px] transition-colors ${
                              isHovered
                                ? 'bg-amber-400/20 border-amber-300 text-amber-50'
                                : isSel
                                  ? 'bg-amber-500/15 border-amber-400/60 text-amber-100'
                                  : 'bg-slate-900/80 border-slate-800 text-slate-200 hover:border-amber-400/50'
                            }`}
                          >
                            <input
                              type="checkbox"
                              aria-label={`Select ${obj.name} for match or merge`}
                              checked={isSel}
                              onChange={() => onSelectDrawnObject(obj.id, true)}
                              className="accent-amber-400 cursor-pointer"
                            />
                            <span
                              className="w-3 h-3 rounded-full shrink-0 border border-white/30"
                              style={{
                                background: presetSpec
                                  ? presetSpec.swatchBackground
                                  : obj.color,
                              }}
                            />
                            {editingObjectId === obj.id ? (
                              <div className="flex-1 min-w-0 flex items-center gap-1">
                                <input
                                  ref={renameInputRef}
                                  type="text"
                                  data-testid={`drawn-object-rename-input-${obj.id}`}
                                  aria-label={`Rename ${obj.name}`}
                                  value={editingNameDraft}
                                  maxLength={48}
                                  onChange={(e) => setEditingNameDraft(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      commitInlineRename(obj.id);
                                    } else if (e.key === 'Escape') {
                                      e.preventDefault();
                                      cancelInlineRename();
                                    }
                                  }}
                                  onBlur={() => commitInlineRename(obj.id)}
                                  className="flex-1 min-w-0 px-1.5 py-0.5 rounded bg-slate-950 border border-sky-400 text-[11px] font-medium text-sky-100 focus:outline-none"
                                />
                                <button
                                  type="button"
                                  data-testid={`drawn-object-rename-save-${obj.id}`}
                                  aria-label={`Save name for ${obj.name}`}
                                  onMouseDown={(e) => {
                                    e.preventDefault();
                                    commitInlineRename(obj.id);
                                  }}
                                  className="p-0.5 rounded bg-emerald-500/20 border border-emerald-400/60 text-emerald-200 hover:bg-emerald-500/35 cursor-pointer shrink-0"
                                >
                                  <Check className="w-3 h-3" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                data-testid={`drawn-object-label-${obj.id}`}
                                title="Click label to rename"
                                onClick={() => {
                                  onSelectDrawnObject(obj.id, false);
                                  startInlineRename(obj);
                                }}
                                className="group flex-1 min-w-0 flex items-center gap-1 text-left font-medium cursor-text"
                              >
                                <span className="truncate group-hover:underline decoration-sky-400/70 underline-offset-2">
                                  {obj.name}
                                </span>
                                <Pencil className="w-2.5 h-2.5 text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                              </button>
                            )}
                            {isHovered && editingObjectId !== obj.id && (
                              <span
                                data-testid="hover-wire-badge"
                                className="px-1 py-0.5 rounded bg-amber-400/25 border border-amber-300/60 text-[9px] font-mono-tabular text-amber-200 shrink-0"
                              >
                                Highlight
                              </span>
                            )}
                            {obj.wireframe && !isHovered && editingObjectId !== obj.id && (
                              <span className="px-1 py-0.5 rounded bg-amber-500/20 text-[9px] text-amber-200 shrink-0">
                                Wire
                              </span>
                            )}
                            {presetSpec && editingObjectId !== obj.id && (
                              <span className="px-1 py-0.5 rounded bg-sky-500/20 text-[9px] text-sky-200 shrink-0">
                                {presetSpec.label.split(' ')[0]}
                              </span>
                            )}
                            {obj.holoShader &&
                              obj.holoShader !== 'none' &&
                              editingObjectId !== obj.id && (
                                <span className="px-1 py-0.5 rounded bg-fuchsia-500/20 text-[9px] text-fuchsia-200 shrink-0">
                                  {getHandDrawHoloShader(obj.holoShader)?.label.split(' ')[0] ??
                                    'Shader'}
                                </span>
                              )}
                            {obj.shape === 'merged' && editingObjectId !== obj.id && (
                              <span className="px-1 py-0.5 rounded bg-emerald-500/20 text-[9px] text-emerald-300 shrink-0">
                                Merged
                              </span>
                            )}
                            <button
                              type="button"
                              aria-label={`Delete ${obj.name}`}
                              onClick={() => {
                                if (editingObjectId === obj.id) cancelInlineRename();
                                if (hoveredDrawnId === obj.id) onHoverDrawnObject(null);
                                onDeleteDrawnIds([obj.id]);
                              }}
                              className="p-1 rounded text-slate-400 hover:text-red-300 hover:bg-red-500/15 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            ) : drawerTab === 'image3d' ? (
              /* IMAGE TO 3D STUDIO TAB */
              <div data-testid="image-to-3d-panel" className="space-y-2.5">
                <div className="rounded-lg bg-slate-900/90 border border-fuchsia-400/40 p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-fuchsia-300">
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>Image to 3D Mesh Studio</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => image3dFileRef.current?.click()}
                      className="px-2 py-0.5 rounded bg-fuchsia-500/20 border border-fuchsia-400/50 text-[10px] font-semibold text-fuchsia-100 hover:bg-fuchsia-500/35 flex items-center gap-1 cursor-pointer"
                    >
                      <Upload className="w-3 h-3" />
                      <span>Upload</span>
                    </button>
                  </div>
                  <input
                    ref={image3dFileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleImageFileSelect(f);
                      e.target.value = '';
                    }}
                  />

                  {/* Preview or Dropzone */}
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const f = e.dataTransfer.files?.[0];
                      if (f) handleImageFileSelect(f);
                    }}
                    onClick={() => image3dFileRef.current?.click()}
                    className="rounded-lg border border-dashed border-fuchsia-400/45 bg-slate-950 p-2 flex items-center gap-2.5 cursor-pointer hover:border-fuchsia-300"
                  >
                    {imgSourceUrl ? (
                      <img
                        src={imgSourceUrl}
                        alt={imgSourceName}
                        className="w-14 h-14 rounded object-contain bg-slate-900 border border-slate-700 shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0">
                        <ImageIcon className="w-5 h-5 text-fuchsia-400" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-semibold text-slate-100 truncate">
                        {imgSourceUrl ? imgSourceName : 'Drop PNG / JPG / WebP / SVG'}
                      </div>
                      <div className="text-[9.5px] text-slate-400">
                        Or click any instant sample image below to sculpt in 3D.
                      </div>
                    </div>
                  </div>

                  {/* 4 Instant Sample Images */}
                  <div className="grid grid-cols-2 gap-1">
                    {IMAGE_TO_3D_PRESET_SAMPLES.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        data-testid={`image3d-sample-${s.id}`}
                        onClick={() => handleLoadSampleImage(s)}
                        className="px-2 py-1 rounded bg-slate-950 border border-slate-800 hover:border-fuchsia-400 text-[10px] text-left text-slate-200 truncate cursor-pointer"
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>

                  {/* 5 3D Conversion Modes */}
                  <div className="grid grid-cols-3 gap-1">
                    {IMAGE_TO_3D_MODES.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        data-testid={`image3d-mode-${m.id}`}
                        onClick={() => {
                          setImgMode(m.id);
                          setImgDepth(m.defaultDepth);
                          setImgRemoveBg(m.defaultRemoveBg);
                        }}
                        className={`py-1 px-1 rounded border text-[9.5px] font-semibold cursor-pointer truncate ${
                          imgMode === m.id
                            ? 'bg-fuchsia-500/25 border-fuchsia-400 text-fuchsia-100'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {m.shortLabel}
                      </button>
                    ))}
                  </div>

                  {/* Depth, Smooth, RemoveBG, Invert */}
                  <div className="space-y-1.5 text-[10px]">
                    <label className="flex items-center justify-between gap-2">
                      <span className="text-slate-300 w-16">Depth</span>
                      <input
                        type="range"
                        min={0.1}
                        max={0.95}
                        step={0.02}
                        value={imgDepth}
                        onChange={(e) => setImgDepth(Number(e.target.value))}
                        className="flex-1 accent-fuchsia-400"
                      />
                      <span className="font-mono-tabular text-fuchsia-200 w-8 text-right">
                        {imgDepth.toFixed(2)}
                      </span>
                    </label>
                    <label className="flex items-center justify-between gap-2">
                      <span className="text-slate-300 w-16">Smooth</span>
                      <input
                        type="range"
                        min={0}
                        max={4}
                        step={1}
                        value={imgSmooth}
                        onChange={(e) => setImgSmooth(Number(e.target.value))}
                        className="flex-1 accent-fuchsia-400"
                      />
                      <span className="font-mono-tabular text-fuchsia-200 w-8 text-right">
                        {imgSmooth}×
                      </span>
                    </label>
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <label className="flex items-center gap-1.5 text-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={imgRemoveBg}
                          onChange={(e) => setImgRemoveBg(e.target.checked)}
                          className="accent-fuchsia-400"
                        />
                        <span>Cutout BG</span>
                      </label>
                      <label className="flex items-center gap-1.5 text-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={imgInvert}
                          onChange={(e) => setImgInvert(e.target.checked)}
                          className="accent-fuchsia-400"
                        />
                        <span>Invert Relief</span>
                      </label>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <button
                    type="button"
                    data-testid="convert-image-to-3d-btn"
                    disabled={imgBuilding}
                    onClick={() => void handleConvertImageTo3D()}
                    className="w-full py-2 rounded-lg bg-fuchsia-500 hover:bg-fuchsia-400 text-slate-950 font-bold text-[11px] flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    {imgBuilding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    <span>Convert Image to 3D Mesh</span>
                  </button>

                  {imgSourceUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        const commaIdx = imgSourceUrl.indexOf(',');
                        if (commaIdx === -1) return;
                        const mimeMatch = imgSourceUrl.match(/^data:(image\/[a-z+]+);base64,/i);
                        onAiImageToBlueprint(`Reconstruct ${imgSourceName} as a full multi-part 3D CAD assembly`, {
                          mimeType: mimeMatch?.[1] || 'image/png',
                          data: imgSourceUrl.slice(commaIdx + 1),
                          previewUrl: imgSourceUrl,
                          fileName: imgSourceName,
                        });
                      }}
                      className="w-full py-1.5 rounded-lg bg-slate-950 border border-sky-400/50 text-sky-200 hover:bg-sky-500/20 text-[10.5px] font-semibold cursor-pointer"
                    >
                      AI Multi-Part 3D Blueprint
                    </button>
                  )}
                </div>
              </div>
            ) : drawerTab === 'ai3d' ? (
              /* AI ACTIONS + OPEN-SOURCE 3D LIBRARY + LOCAL MODEL IMPORT TAB */
              <div data-testid="ai-actions-opensource-panel" className="space-y-3">
                {/* 1. Context-Aware Live Object Actions */}
                <div className="rounded-lg bg-slate-900/90 border border-amber-400/40 p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-amber-300">
                      <Play className="w-3.5 h-3.5" />
                      <span>Live Object Actions</span>
                    </span>
                    {smartAction.mode !== 'none' && (
                      <button
                        type="button"
                        onClick={() => onRunSmartActionMode('none', 'Action Stopped')}
                        className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-400/50 text-[9.5px] text-rose-200 flex items-center gap-1 cursor-pointer"
                      >
                        <Square className="w-2.5 h-2.5" />
                        <span>Stop</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-1">
                    {suggestedActions.map((chip) => {
                      const active = smartAction.mode === chip.mode;
                      return (
                        <button
                          key={chip.mode}
                          type="button"
                          data-testid={`smart-action-${chip.mode}`}
                          onClick={() => onRunSmartActionMode(chip.mode, chip.label)}
                          className={`px-2 py-1.5 rounded border text-[10px] font-semibold text-left truncate cursor-pointer ${
                            active
                              ? 'bg-amber-400 text-slate-950 border-amber-300'
                              : 'bg-slate-950 border-slate-800 text-slate-200 hover:border-amber-400/60'
                          }`}
                        >
                          {chip.label}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      data-testid="smart-action-car_door_open"
                      onClick={() => onRunSmartActionMode('car_door_open', 'Car Doors Open / Close')}
                      className={`px-2 py-1.5 rounded border text-[10px] font-semibold text-left truncate cursor-pointer ${
                        smartAction.mode === 'car_door_open'
                          ? 'bg-amber-400 text-slate-950 border-amber-300'
                          : 'bg-slate-950 border-slate-800 text-slate-200 hover:border-amber-400/60'
                      }`}
                    >
                      Car Doors Open
                    </button>
                    <button
                      type="button"
                      data-testid="smart-action-car_lights_blink"
                      onClick={() => onRunSmartActionMode('car_lights_blink', 'Car Lights Blink')}
                      className={`px-2 py-1.5 rounded border text-[10px] font-semibold text-left truncate cursor-pointer ${
                        smartAction.mode === 'car_lights_blink'
                          ? 'bg-amber-400 text-slate-950 border-amber-300'
                          : 'bg-slate-950 border-slate-800 text-slate-200 hover:border-amber-400/60'
                      }`}
                    >
                      Car Lights Blink
                    </button>
                    <button
                      type="button"
                      data-testid="smart-action-phone_lights_blink"
                      onClick={() => onRunSmartActionMode('phone_lights_blink', 'Phone LED Flash Blink')}
                      className={`px-2 py-1.5 rounded border text-[10px] font-semibold text-left truncate cursor-pointer ${
                        smartAction.mode === 'phone_lights_blink'
                          ? 'bg-amber-400 text-slate-950 border-amber-300'
                          : 'bg-slate-950 border-slate-800 text-slate-200 hover:border-amber-400/60'
                      }`}
                    >
                      Phone Lights Blink
                    </button>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!smartActionPrompt.trim()) return;
                      onRunSmartActionPrompt(smartActionPrompt.trim());
                      setSmartActionPrompt('');
                    }}
                    className="flex gap-1"
                  >
                    <input
                      type="text"
                      data-testid="smart-action-prompt-input"
                      value={smartActionPrompt}
                      onChange={(e) => setSmartActionPrompt(e.target.value)}
                      placeholder="Ask any live action (Reels, car drive, fan spin...)"
                      className="flex-1 min-w-0 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-[10.5px] text-slate-100"
                    />
                    <button
                      type="submit"
                      data-testid="smart-action-prompt-submit"
                      className="px-2.5 py-1 rounded bg-amber-400 text-slate-950 text-[10px] font-bold hover:bg-amber-300 cursor-pointer"
                    >
                      Run
                    </button>
                  </form>
                </div>

                {/* 2. Local 3D Model Importer (.GLB / .GLTF / .OBJ / .STL) */}
                <div className="rounded-lg bg-slate-900/90 border border-sky-400/35 p-2.5 space-y-1.5">
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-sky-300">
                    Import Local 3D File (Blender / Paint 3D)
                  </div>
                  <input
                    ref={local3dModelFileRef}
                    type="file"
                    accept=".glb,.gltf,.obj,.stl"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onImportLocal3DModelFile(f);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    data-testid="import-local-3d-file-btn"
                    onClick={() => local3dModelFileRef.current?.click()}
                    className="w-full py-1.5 rounded-lg bg-sky-500/20 border border-sky-400/50 text-sky-100 hover:bg-sky-500/30 text-[10.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Import .GLB / .GLTF / .OBJ / .STL</span>
                  </button>
                </div>

                {/* 3. Open-Source GitHub 3D Model Library (Khronos glTF-Sample-Assets) */}
                <div className="rounded-lg bg-slate-900/90 border border-emerald-400/35 p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-emerald-300">
                      <Globe className="w-3.5 h-3.5" />
                      <span>Open-Source GitHub 3D Library</span>
                    </span>
                    {isLoadingOpenSource3D && <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-300" />}
                  </div>
                  <input
                    type="text"
                    value={openSourceQuery}
                    onChange={(e) => setOpenSourceQuery(e.target.value)}
                    placeholder="Search Khronos GitHub .GLB (car, helmet, camera...)"
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 text-[10.5px] text-slate-100"
                  />
                  <div className="max-h-48 overflow-y-auto space-y-1 pr-0.5">
                    {openSourceModels.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 px-2 py-1.5 rounded bg-slate-950 border border-slate-800 hover:border-emerald-400/50"
                      >
                        <div className="min-w-0">
                          <div className="text-[10.5px] font-semibold text-slate-100 truncate">
                            {item.name}
                          </div>
                          <div className="text-[9px] text-slate-400 truncate">
                            {item.category} · {item.license} · .GLB
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={isLoadingOpenSource3D}
                          data-testid={`opensource-load-${item.id}`}
                          onClick={() => onOpenOpenSource3DModel(item)}
                          className="px-2 py-1 rounded bg-emerald-500/20 border border-emerald-400/50 text-[9.5px] font-semibold text-emerald-200 hover:bg-emerald-500/35 shrink-0 cursor-pointer"
                        >
                          Open 3D
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : drawerTab === 'ece' ? (
              /* 3,552+ ECE / PCB COMPONENTS LIBRARY, ONLINE REPO STORE & SIMULATOR TAB */
              <ElectronicsPcbTab
                drawnObjects={drawnObjects}
                activeModel={activeModel}
                onSpawnCircuitObjects={onSpawnCircuitObjects}
                onSpawnSingleEcePart={onSpawnSingleEcePart}
                onSetElectronicsPinStates={onSetElectronicsPinStates}
                onAutoFixBug={onAutoFixBug}
                onApplyUpgradeProposal={onApplyUpgradeProposal}
                customLibrary={customLibrary}
                onDownloadOnlineComponent={onDownloadOnlineComponent}
                onSpawnLibraryItem={onSpawnLibraryItem}
                onSaveSelectedObjectToLibrary={onSaveSelectedObjectToLibrary}
              />
            ) : drawerTab === 'materials' ? (
              /* Material Gallery Tab — 50+ Pre-Defined PBR Surface Textures + Holographic GLSL Shaders */
              <div data-testid="material-gallery-tab" className="space-y-3">
                {/* 50+ Pre-Defined PBR Surface Texture Library */}
                <div
                  data-testid="pbr-surface-texture-library"
                  className="rounded-lg bg-slate-900/90 border border-cyan-500/35 p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-cyan-200 flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-cyan-400" />
                        <span>50+ PBR Surface Texture Library</span>
                      </h3>
                      <p className="text-[9.5px] text-slate-400 mt-0.5">
                        Drag &amp; drop any texture onto a 3D model part in the viewport or part list below (or click to apply).
                      </p>
                    </div>
                    <span
                      data-testid="pbr-texture-count-badge"
                      className="px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/50 text-[9.5px] font-mono-tabular font-bold text-cyan-200 shrink-0"
                    >
                      {filteredPbrTextures.length}/{PBR_SURFACE_TEXTURE_CATALOG.length} PBR
                    </span>
                  </div>

                  {/* Search Input */}
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      data-testid="pbr-texture-search-input"
                      value={pbrSearchQuery}
                      onChange={(e) => setPbrSearchQuery(e.target.value)}
                      placeholder="Search 54 PBR textures (brushed metal, carbon fiber, weathered rust...)"
                      className="w-full pl-7 pr-6 py-1.5 rounded-md bg-slate-950 border border-slate-700 text-[11px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                    />
                    {pbrSearchQuery && (
                      <button
                        type="button"
                        onClick={() => setPbrSearchQuery('')}
                        aria-label="Clear PBR texture search"
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-white cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  {/* Category Filter Pills */}
                  <div className="flex flex-wrap gap-1">
                    {PBR_TEXTURE_CATEGORIES.map((cat) => {
                      const active = pbrCategory === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          data-testid={`pbr-category-${cat.id}`}
                          onClick={() => setPbrCategory(cat.id)}
                          className={`px-2 py-0.5 rounded text-[9.5px] font-semibold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-600'
                          }`}
                        >
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* 50+ Draggable PBR Texture Cards Grid */}
                  <div
                    data-testid="pbr-texture-cards-grid"
                    className="grid grid-cols-2 gap-1.5 max-h-60 overflow-y-auto pr-0.5"
                  >
                    {filteredPbrTextures.map((tex) => {
                      const isActive = activePbrTextureId === tex.id;
                      const isDraggingThis = draggingPbrTextureId === tex.id;
                      return (
                        <div
                          key={tex.id}
                          role="button"
                          tabIndex={0}
                          draggable
                          data-testid={`pbr-texture-card-${tex.id}`}
                          data-pbr-texture-id={tex.id}
                          aria-pressed={isActive}
                          title={`${tex.name} — ${tex.summary} (Metalness ${(tex.metalness * 100).toFixed(0)}%, Roughness ${(tex.roughness * 100).toFixed(0)}%). Drag onto any 3D part or click to apply.`}
                          onClick={() => onApplyPbrTexture?.(tex.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onApplyPbrTexture?.(tex.id);
                            }
                          }}
                          onDragStart={(e) => {
                            e.dataTransfer.effectAllowed = 'copy';
                            e.dataTransfer.setData('application/x-hololab-pbr-texture', tex.id);
                            e.dataTransfer.setData('text/plain', `pbr:${tex.id}`);
                            onDraggingPbrTextureChange?.(tex.id);
                          }}
                          onDragEnd={() => {
                            setDragOverTargetId(null);
                            onDraggingPbrTextureChange?.(null);
                          }}
                          className={`group rounded-lg border p-1.5 transition-all select-none cursor-grab active:cursor-grabbing ${
                            isDraggingThis
                              ? 'border-cyan-300 bg-cyan-500/25 scale-[0.98]'
                              : isActive
                                ? 'border-cyan-400 bg-cyan-500/15 shadow-[0_0_12px_rgba(34,211,238,0.25)]'
                                : 'border-slate-800 bg-slate-950/90 hover:border-cyan-400/60 hover:bg-slate-900'
                          }`}
                        >
                          <div
                            className="relative h-8 w-full rounded border border-white/20 overflow-hidden mb-1 flex items-center justify-between px-1.5"
                            style={{ background: tex.swatchCss }}
                          >
                            <span className="px-1 py-0.5 rounded bg-slate-950/80 text-[8.5px] font-mono-tabular text-cyan-100">
                              M{(tex.metalness * 100).toFixed(0)}·R{(tex.roughness * 100).toFixed(0)}
                            </span>
                            <GripVertical className="w-3 h-3 text-white/85 drop-shadow" />
                          </div>
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[10.5px] font-bold text-slate-100 truncate">
                              {tex.name}
                            </span>
                            {isActive && <Check className="w-3 h-3 text-cyan-300 shrink-0" />}
                          </div>
                          <div className="flex items-center justify-between text-[8.5px] text-slate-400 mt-0.5 font-mono-tabular">
                            <span>CC:{(tex.clearcoat * 100).toFixed(0)}%</span>
                            <span>Aniso:{(tex.anisotropy * 100).toFixed(0)}%</span>
                            <span>Bump:{(tex.bumpScale * 1000).toFixed(0)}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* 3D Model Parts Drop Targets (`activeModel.parts`) */}
                  <div
                    data-testid="pbr-part-drop-targets"
                    className="rounded-lg bg-slate-950/85 border border-slate-800 p-2 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-[9.5px] font-semibold uppercase tracking-wider text-cyan-300">
                      <span>Drop Targets · 3D Model Parts ({activeModel.parts.length})</span>
                      {draggingPbrTextureId && (
                        <span className="text-amber-300 font-mono-tabular animate-pulse">
                          Drop PBR Texture Here
                        </span>
                      )}
                    </div>
                    {activeModel.parts.length === 0 ? (
                      <div className="rounded border border-dashed border-slate-800 p-2 text-center text-[10px] text-slate-400">
                        Load a 3D model or drop textures onto drawn objects below.
                      </div>
                    ) : (
                      <div className="space-y-1 max-h-36 overflow-y-auto pr-0.5">
                        {activeModel.parts.map((part) => {
                          const ov = partOverrides[part.id];
                          const appliedSpec = getPbrSurfaceTextureById(ov?.pbrTextureId);
                          const isPartSelected = selectedPartId === part.id;
                          const dropKey = `part:${part.id}`;
                          const isDropHover = dragOverTargetId === dropKey;
                          return (
                            <div
                              key={part.id}
                              data-testid={`pbr-drop-part-${part.id}`}
                              data-active-pbr={ov?.pbrTextureId ?? 'none'}
                              onClick={() => {
                                onSelectPart?.(part.id);
                                if (activePbrTextureId) {
                                  onApplyPbrTexture?.(activePbrTextureId, {
                                    kind: 'part',
                                    id: part.id,
                                  });
                                }
                              }}
                              onDragOver={(e) => {
                                e.preventDefault();
                                e.dataTransfer.dropEffect = 'copy';
                                if (dragOverTargetId !== dropKey) {
                                  setDragOverTargetId(dropKey);
                                }
                              }}
                              onDragLeave={() => {
                                if (dragOverTargetId === dropKey) {
                                  setDragOverTargetId(null);
                                }
                              }}
                              onDrop={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                const rawPbr =
                                  e.dataTransfer.getData('application/x-hololab-pbr-texture') ||
                                  (e.dataTransfer.getData('text/plain').startsWith('pbr:')
                                    ? e.dataTransfer.getData('text/plain').slice(4)
                                    : '') ||
                                  draggingPbrTextureId ||
                                  '';
                                setDragOverTargetId(null);
                                onDraggingPbrTextureChange?.(null);
                                if (isValidPbrSurfaceTextureId(rawPbr)) {
                                  onApplyPbrTexture?.(rawPbr, { kind: 'part', id: part.id });
                                }
                              }}
                              className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded border transition-colors cursor-pointer ${
                                isDropHover
                                  ? 'bg-cyan-500/25 border-cyan-300 text-cyan-50'
                                  : isPartSelected
                                    ? 'bg-amber-500/15 border-amber-400/60 text-amber-100'
                                    : 'bg-slate-900/80 border-slate-800 text-slate-200 hover:border-cyan-400/50'
                              }`}
                            >
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span
                                  className="w-3 h-3 rounded-full shrink-0 border border-white/30"
                                  style={{
                                    background: appliedSpec
                                      ? appliedSpec.swatchCss
                                      : ov?.color || part.color,
                                  }}
                                />
                                <div className="min-w-0">
                                  <div className="text-[10.5px] font-semibold truncate">
                                    {part.name}
                                  </div>
                                  <div className="text-[9px] font-mono-tabular text-slate-400">
                                    M:{((ov?.metalness ?? part.metalness ?? 0.35) * 100).toFixed(0)}% · R:{((ov?.roughness ?? part.roughness ?? 0.35) * 100).toFixed(0)}%
                                  </div>
                                </div>
                              </div>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[8.5px] font-semibold shrink-0 ${
                                  appliedSpec
                                    ? 'bg-cyan-500/25 border border-cyan-400/50 text-cyan-200'
                                    : 'bg-slate-800 text-slate-400'
                                }`}
                              >
                                {appliedSpec ? appliedSpec.name : 'Drop PBR'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <div>
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-fuchsia-200 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-fuchsia-400" />
                      <span>Holographic Shader Gallery</span>
                    </h3>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Click to apply or drag onto any 3D object in the viewport or list below.
                    </p>
                  </div>

                  {/* Quick Gallery & Coordinate Origin Controls */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="reset-axis-btn"
                      aria-label="Reset Axis to coordinate origin (0,0,0)"
                      title="Return coordinate grid origin (0, 0, 0) to the center of the viewport"
                      onClick={onResetAxisOrigin}
                      className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-cyan-400/55 bg-cyan-500/15 hover:bg-cyan-500/25 hover:border-cyan-300 text-cyan-100 text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      <Crosshair className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                      <span>Reset Axis</span>
                      <span className="text-[9.5px] font-mono-tabular text-cyan-300/90">
                        (0,0,0)
                      </span>
                    </button>
                    <button
                      type="button"
                      data-testid="shader-card-none"
                      onClick={() => onApplyHoloShader('none')}
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold shrink-0 cursor-pointer transition-colors ${
                        activeHoloShader === 'none'
                          ? 'bg-slate-800 border-slate-600 text-slate-200'
                          : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-100 hover:border-slate-500'
                      }`}
                    >
                      Clear
                    </button>
                  </div>
                </div>

                {/* Draggable GLSL Holographic Shader Cards */}
                <div className="grid grid-cols-2 gap-2">
                  {HAND_DRAW_HOLO_SHADERS.map((shader) => {
                    const isActive = activeHoloShader === shader.id;
                    const isDraggingThis = draggingShaderId === shader.id;
                    return (
                      <div
                        key={shader.id}
                        role="button"
                        tabIndex={0}
                        draggable
                        data-testid={`shader-card-${shader.id}`}
                        data-shader-id={shader.id}
                        aria-pressed={isActive}
                        title={`${shader.label} — ${shader.description}. Click to apply or drag onto a 3D object.`}
                        onClick={() => onApplyHoloShader(shader.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onApplyHoloShader(shader.id);
                          }
                        }}
                        onDragStart={(e) => {
                          e.dataTransfer.effectAllowed = 'copy';
                          e.dataTransfer.setData('application/x-hololab-shader', shader.id);
                          e.dataTransfer.setData('text/plain', shader.id);
                          onDraggingShaderChange(shader.id);
                        }}
                        onDragEnd={() => {
                          setDragOverTargetId(null);
                          onDraggingShaderChange(null);
                        }}
                        className={`group rounded-lg border p-2 transition-all select-none cursor-grab active:cursor-grabbing ${
                          isDraggingThis
                            ? 'border-fuchsia-300 bg-fuchsia-500/20 scale-[0.98]'
                            : isActive
                              ? 'border-fuchsia-400 bg-fuchsia-500/15 shadow-[0_0_14px_rgba(217,70,239,0.22)]'
                              : 'border-slate-800 bg-slate-900/90 hover:border-fuchsia-400/60 hover:bg-slate-900'
                        }`}
                      >
                        <div
                          className="relative h-10 w-full rounded-md border border-white/20 overflow-hidden mb-1.5 flex items-center justify-between px-1.5"
                          style={{ background: shader.swatchBackground }}
                        >
                          <span className="px-1.5 py-0.5 rounded bg-slate-950/75 text-[9px] font-mono-tabular text-white/95">
                            {shader.tag}
                          </span>
                          <GripVertical className="w-3.5 h-3.5 text-white/80 drop-shadow" />
                        </div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-bold text-slate-100 truncate">
                            {shader.label}
                          </span>
                          {isActive && (
                            <Check className="w-3 h-3 text-fuchsia-300 shrink-0" />
                          )}
                        </div>
                        <p className="text-[9.5px] leading-snug text-slate-400 mt-0.5 line-clamp-2">
                          {shader.description}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Drawn 3D Objects Drop Targets inside Material Gallery (accepts both PBR Textures & Holographic Shaders) */}
                <div
                  data-testid="material-gallery-drop-targets"
                  className="rounded-lg bg-slate-900/80 border border-slate-800 p-2.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    <span>Drop Targets · Drawn Objects ({drawnObjects.length})</span>
                    {(draggingShaderId || draggingPbrTextureId) && (
                      <span className="text-fuchsia-300 font-mono-tabular">
                        Drop to Apply
                      </span>
                    )}
                  </div>
                  {drawnObjects.length === 0 ? (
                    <div className="rounded border border-dashed border-slate-700 p-3 text-center text-[10.5px] text-slate-400">
                      Spawn or draw a 3D shape in the Draw tab, then click or drag any PBR texture or shader onto it.
                    </div>
                  ) : (
                    <div className="space-y-1 max-h-44 overflow-y-auto pr-0.5">
                      {drawnObjects.map((obj) => {
                        const isSel = selectedDrawnIds.includes(obj.id);
                        const isDropHover = dragOverTargetId === obj.id;
                        const activeShaderSpec = getHandDrawHoloShader(obj.holoShader);
                        const activePbrSpec = getPbrSurfaceTextureById(obj.pbrTextureId);
                        return (
                          <div
                            key={obj.id}
                            data-testid={`shader-drop-target-${obj.id}`}
                            data-active-shader={obj.holoShader ?? 'none'}
                            data-active-pbr={obj.pbrTextureId ?? 'none'}
                            onClick={() => onSelectDrawnObject(obj.id, false)}
                            onMouseEnter={() => onHoverDrawnObject(obj.id)}
                            onMouseLeave={() => onHoverDrawnObject(null)}
                            onDragOver={(e) => {
                              e.preventDefault();
                              e.dataTransfer.dropEffect = 'copy';
                              if (dragOverTargetId !== obj.id) {
                                setDragOverTargetId(obj.id);
                              }
                            }}
                            onDragLeave={() => {
                              if (dragOverTargetId === obj.id) {
                                setDragOverTargetId(null);
                              }
                            }}
                            onDrop={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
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
                              setDragOverTargetId(null);
                              onDraggingShaderChange(null);
                              onDraggingPbrTextureChange?.(null);
                              if (isValidPbrSurfaceTextureId(rawPbr)) {
                                onApplyPbrTexture?.(rawPbr, { kind: 'drawn', id: obj.id });
                              } else if (isValidHoloShaderId(rawShader) && rawShader !== 'none') {
                                onApplyHoloShader(rawShader, obj.id);
                              }
                            }}
                            className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                              isDropHover
                                ? 'bg-fuchsia-500/25 border-fuchsia-300 text-fuchsia-50'
                                : isSel
                                  ? 'bg-amber-500/15 border-amber-400/60 text-amber-100'
                                  : 'bg-slate-950/70 border-slate-800 text-slate-200 hover:border-fuchsia-400/50'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                className="w-3 h-3 rounded-full shrink-0 border border-white/30"
                                style={{
                                  background: activePbrSpec
                                    ? activePbrSpec.swatchCss
                                    : activeShaderSpec
                                      ? activeShaderSpec.swatchBackground
                                      : obj.color,
                                }}
                              />
                              <div className="min-w-0">
                                <div className="text-[11px] font-semibold truncate">
                                  {obj.name}
                                </div>
                                <div className="text-[9.5px] font-mono-tabular text-slate-400">
                                  X:{obj.position[0].toFixed(1)} Y:{obj.position[1].toFixed(1)} Z:{obj.position[2].toFixed(1)}
                                </div>
                              </div>
                            </div>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-semibold shrink-0 ${
                                activePbrSpec
                                  ? 'bg-cyan-500/25 border border-cyan-400/50 text-cyan-200'
                                  : activeShaderSpec
                                    ? 'bg-fuchsia-500/25 border border-fuchsia-400/50 text-fuchsia-200'
                                    : 'bg-slate-800 text-slate-400'
                              }`}
                            >
                              {activePbrSpec
                                ? activePbrSpec.name
                                : activeShaderSpec
                                  ? activeShaderSpec.label
                                  : 'Drop PBR/Shader'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Local Saved Models Vault Tab */
              <div className="space-y-3">
                <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-2.5 space-y-2">
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                    Save Created Models Locally
                  </label>
                  <input
                    type="text"
                    aria-label="Local model save name"
                    value={saveName}
                    onChange={(e) => setSaveName(e.target.value)}
                    placeholder={`e.g. ${activeLabModelName} Sketch`}
                    className="w-full px-2.5 py-1.5 rounded-md bg-slate-950 border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={drawnObjects.length === 0}
                      onClick={() => {
                        onSaveLocalModel(
                          saveName.trim() || `3D Sketch ${savedModels.length + 1}`,
                          false
                        );
                        setSaveName('');
                      }}
                      className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg bg-sky-500/20 border border-sky-400/60 text-sky-100 font-semibold text-[11px] hover:bg-sky-500/30 disabled:opacity-40 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Sketch</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSaveLocalModel(
                          saveName.trim() || `${activeLabModelName} Save`,
                          true
                        );
                        setSaveName('');
                      }}
                      className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg bg-amber-500/20 border border-amber-400/60 text-amber-100 font-semibold text-[11px] hover:bg-amber-500/30 cursor-pointer"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>Save All Models</span>
                    </button>
                  </div>
                </div>

                {/* Export / Import Local Disk Files */}
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={onExportLocalJson}
                    className="flex items-center justify-center gap-1 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[10px] text-slate-200 hover:border-sky-400/60 cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    <span>JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => importInputRef.current?.click()}
                    className="flex items-center justify-center gap-1 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[10px] text-slate-200 hover:border-sky-400/60 cursor-pointer"
                  >
                    <Upload className="w-3 h-3" />
                    <span>Import</span>
                  </button>
                  <button
                    type="button"
                    disabled={drawnObjects.length === 0}
                    onClick={onExportDrawnGlb}
                    className="flex items-center justify-center gap-1 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[10px] text-slate-200 hover:border-amber-400/60 disabled:opacity-40 cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    <span>GLB 3D</span>
                  </button>
                  <input
                    ref={importInputRef}
                    type="file"
                    accept=".json,application/json"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) onImportLocalJson(file);
                      e.target.value = '';
                    }}
                  />
                </div>

                {/* Saved Local Models List */}
                <div className="space-y-1.5">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Saved in Browser Local Storage ({savedModels.length})
                  </div>
                  {savedModels.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-slate-700 p-4 text-center text-[11px] text-slate-400">
                      No locally saved models yet. Click &ldquo;Save Sketch&rdquo; or &ldquo;Save All Models&rdquo; above to keep your work permanently on this device.
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-64 overflow-y-auto pr-0.5">
                      {savedModels.map((entry) => (
                        <div
                          key={entry.id}
                          className="rounded-lg bg-slate-900/90 border border-slate-800 p-2 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-100 truncate">
                              {entry.name}
                            </div>
                            <div className="text-[10px] text-slate-400 flex items-center gap-1.5">
                              <span className="px-1 py-0.5 rounded bg-sky-500/15 text-sky-300">
                                {entry.kind === 'combined'
                                  ? 'Full Scene'
                                  : entry.kind === 'lab_model'
                                    ? 'Lab Model'
                                    : '3D Sketch'}
                              </span>
                              <span>{entry.objectCount} items</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              aria-label={`Load saved model ${entry.name}`}
                              onClick={() => onLoadLocalModel(entry)}
                              className="px-2 py-1 rounded bg-sky-500/20 border border-sky-400/50 text-sky-200 text-[10px] font-semibold hover:bg-sky-500/30 flex items-center gap-1 cursor-pointer"
                            >
                              <FolderOpen className="w-3 h-3" />
                              <span>Load</span>
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete saved model ${entry.name}`}
                              onClick={() => onDeleteLocalModel(entry.id)}
                              className="p-1 rounded text-slate-400 hover:text-red-300 hover:bg-red-500/15 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </aside>
      )}
    </>
  );
}
