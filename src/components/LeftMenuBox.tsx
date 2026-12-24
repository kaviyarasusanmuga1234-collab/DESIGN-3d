import { useMemo, useRef, useState, type ChangeEvent, type ReactNode, type RefObject } from 'react';
import { useDraggablePopup } from './useDraggablePopup';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BookOpen,
  Camera,
  Car,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  CircuitBoard,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  Eye,
  Flame,
  FlipHorizontal2,
  Gauge,
  Globe,
  Hand,
  Image as ImageIcon,
  Layers,
  Loader2,
  Mic,
  MicOff,
  Network,
  Orbit,
  Pause,
  Play,
  Plug,
  Plus,
  QrCode,
  RefreshCw,
  RotateCcw,
  RotateCw,
  ScanLine,
  Send,
  ShieldCheck,
  Square,
  Thermometer,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  Wind,
  Wrench,
  X,
} from 'lucide-react';
import type {
  AssemblyBuildStatus,
  BlenderToolId,
  BlueprintModel,
  BlueprintPart,
  GallerySnapshot,
  LiveVoiceStatus,
  MaterialFinishId,
  ModularAssemblyKind,
  ObjectActionType,
  PartAnimationSpec,
  PartAnimationType,
  PartOverride,
  ReferenceImageInput,
  RenderMode,
  SimulationConfig,
  SimulationMode,
  TwoHandGestureSnapshot,
  Vec3Tuple,
  VoiceToolCommand,
} from '../types/hololab';
import { MATERIAL_FINISH_PRESETS } from '../utils/blueprintLogic';
import { computeLabAnalytics } from '../utils/analyticsLogic';
import { CAD_COMPONENT_TEMPLATES } from '../utils/cadModelingLogic';
import { computeSimulationTelemetry } from '../utils/simulationLogic';
import { computeThermalAnalysis } from '../utils/thermalAnalysisLogic';
import {
  computeComponentStressAnalysis,
  STRESS_LOAD_OPTIONS,
  type ComponentStressConfig,
} from '../utils/componentStressLogic';
import {
  auditRenderAssembly,
  computeBulkSelectionSummary,
  selectPartsByCategory,
} from '../utils/bulkSelectionLogic';
import type { CollisionImpactMetrics } from '../utils/collisionMetricsLogic';
import { AnalyticsDashboard } from './AnalyticsDashboard';
import { ImpactIntensityPanel } from './ImpactIntensityPanel';
import { BlenderStudioPanel } from './BlenderStudioPanel';
import { summarizeMcpCapabilities, type McpConnectionEntry } from '../utils/mcpManagerLogic';

export type MenuTab = 'models' | 'parts' | 'edit' | 'actions' | 'gallery' | 'analytics';

interface LeftMenuBoxProps {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  activeTab: MenuTab;
  onTabChange: (tab: MenuTab) => void;
  // Models & Create
  presets: BlueprintModel[];
  customModels: BlueprintModel[];
  activeModel: BlueprintModel;
  onSelectPreset: (id: string) => void;
  onSelectModelById: (id: string) => void;
  isGenerating: boolean;
  onGenerateObject: (
    prompt: string,
    options?: { referenceImage?: ReferenceImageInput; useWebResearch?: boolean }
  ) => void;
  renderMode: RenderMode;
  onRenderModeChange: (mode: RenderMode) => void;
  // Voice & Hand Camera
  voiceStatus: LiveVoiceStatus;
  onToggleVoice: () => void;
  onOpenVoiceReference: () => void;
  isRunningVoiceCommand: boolean;
  lastVoiceCommandSummary: string | null;
  onRunVoiceCommand: (instruction: string) => void;
  onQuickVoiceToolCommand: (cmd: VoiceToolCommand) => void;
  handCameraActive: boolean;
  onToggleHandCamera: () => void;
  gestureSnapshot: TwoHandGestureSnapshot | null;
  videoRef: RefObject<HTMLVideoElement | null>;
  sculptMode: boolean;
  onToggleSculptMode: () => void;
  // Parts & Inspector
  explodeLevel: number;
  onExplodeChange: (level: number) => void;
  selectedPart: BlueprintPart | null;
  selectedPartId: string | null;
  selectedPartIds: string[];
  bulkSelectMode: boolean;
  onToggleBulkSelectMode: () => void;
  onToggleSelectAllParts: () => void;
  onSelectPartsByIds: (partIds: string[]) => void;
  partOverrides: Record<string, PartOverride>;
  onSelectPart: (partId: string | null, additive?: boolean) => void;
  onToggleRemovePart: (partId: string) => void;
  onResetAllParts: () => void;
  // Redesign / Edit & Blender CAD Studio
  isRedesigning: boolean;
  onUpdatePartOverride: (partId: string, patch: Partial<PartOverride>) => void;
  onUpdateBulkPartOverride: (partIds: string[], patch: Partial<PartOverride>) => void;
  onAiRedesignPart: (partId: string, instructions: string) => void;
  onResetPartOverride: (partId: string) => void;
  onResetBulkPartOverrides: (partIds: string[]) => void;
  onAddComponent: (templateId: string) => void;
  onDuplicatePart: (partId: string) => void;
  onMirrorPart: (partId: string) => void;
  onDeletePart: (partId: string) => void;
  onExportModel: (format: 'glb' | 'obj') => void;
  rigSkeletonEnabled: boolean;
  onToggleRigSkeleton: () => void;
  onAutoFixRenderIssues: () => void;
  // Actions, Simulations & Wear
  activeAction: ObjectActionType;
  onActionChange: (action: ObjectActionType) => void;
  simulationConfig: SimulationConfig;
  onUpdateSimulation: (patch: Partial<SimulationConfig>) => void;
  componentStress: ComponentStressConfig;
  onUpdateComponentStress: (patch: Partial<ComponentStressConfig>) => void;
  wearMode: boolean;
  onToggleWearMode: () => void;
  gravityPhysics: boolean;
  onToggleGravityPhysics: () => void;
  collisionMetrics: CollisionImpactMetrics;
  onTriggerCollisionPulse: () => void;
  onResetCollisionMetrics: () => void;
  onResetCamera: () => void;
  // Gallery & Capture View
  gallery: GallerySnapshot[];
  onCaptureView: () => void;
  onRestoreSnapshot: (snap: GallerySnapshot) => void;
  onDeleteSnapshot: (id: string) => void;
  onSyncCurrentToAr: () => void;
  onSyncSnapshotToAr: (snap: GallerySnapshot) => void;
  // Blender Tools, Auto-Assembly & Custom Voice Animation Studio
  activeBlenderTool: BlenderToolId;
  assemblyStatus: AssemblyBuildStatus;
  customAnimations: Record<string, PartAnimationSpec>;
  animationsPlaying: boolean;
  onBuildModularObject: (kind: ModularAssemblyKind) => void;
  onReplayAssembly: () => void;
  onTriggerAutoAssemblyAnimation?: () => void;
  onRunBlenderTool: (tool: BlenderToolId) => void;
  onApplyAnimationPreset: (type: PartAnimationType, speed: number) => void;
  onToggleAnimationsPlaying: () => void;
  onRemovePartAnimation: (partId: string) => void;
  onClearAllAnimations: () => void;
  onOpenBlenderComplete?: () => void;
  psDockVisible?: boolean;
  gestureVoiceFeedbackEnabled?: boolean;
  onToggleGestureVoiceFeedback?: () => void;
  mcpConnections?: McpConnectionEntry[];
  onSyncAllMcp?: () => void;
  onOpenMcpManager?: () => void;
  embeddedHeaderContent?: ReactNode;
  lastVoiceReplyText?: string | null;
  onReplayVoiceAnswer?: () => void;
  voiceAutoSpeakEnabled?: boolean;
  onToggleVoiceAutoSpeak?: () => void;
  autoRotateEnabled?: boolean;
  onToggleAutoRotate?: () => void;
}

const SHORT_PRESET_LABELS: Record<string, string> = {
  smartphone: 'Smartphone',
  'arc-reactor': 'Arc Reactor',
  gauntlet: 'Iron Man Gauntlet',
  helmet: 'Iron Man Helmet',
  turbine: 'Jet Turbine',
};

const FINISH_OPTIONS: { id: MaterialFinishId; label: string }[] = [
  { id: 'titanium', label: 'Titanium' },
  { id: 'starkGold', label: 'Gold' },
  { id: 'crimsonAlloy', label: 'Crimson' },
  { id: 'matteCarbon', label: 'Carbon' },
  { id: 'opticalGlass', label: 'Glass' },
  { id: 'copperCoil', label: 'Copper' },
  { id: 'holoCyan', label: 'Holo' },
];

const COLOR_SWATCHES = [
  '#9aa4b2',
  '#d4a24c',
  '#9e1c20',
  '#1e293b',
  '#38bdf8',
  '#c87544',
  '#10b981',
  '#e2e8f0',
];

export function LeftMenuBox(props: LeftMenuBoxProps) {
  const {
    collapsed,
    onToggleCollapsed,
    activeTab,
    onTabChange,
    presets,
    customModels,
    activeModel,
    onSelectPreset,
    onSelectModelById,
    isGenerating,
    onGenerateObject,
    renderMode,
    onRenderModeChange,
    voiceStatus,
    onToggleVoice,
    onOpenVoiceReference,
    isRunningVoiceCommand,
    lastVoiceCommandSummary,
    onRunVoiceCommand,
    onQuickVoiceToolCommand,
    handCameraActive,
    onToggleHandCamera,
    gestureSnapshot,
    videoRef,
    sculptMode,
    onToggleSculptMode,
    explodeLevel,
    onExplodeChange,
    selectedPart,
    selectedPartId,
    selectedPartIds,
    bulkSelectMode,
    onToggleBulkSelectMode,
    onToggleSelectAllParts,
    onSelectPartsByIds,
    partOverrides,
    onSelectPart,
    onToggleRemovePart,
    onResetAllParts,
    isRedesigning,
    onUpdatePartOverride,
    onUpdateBulkPartOverride,
    onAiRedesignPart,
    onResetPartOverride,
    onResetBulkPartOverrides,
    onAddComponent,
    onDuplicatePart,
    onMirrorPart,
    onDeletePart,
    onExportModel,
    rigSkeletonEnabled,
    onToggleRigSkeleton,
    onAutoFixRenderIssues,
    activeAction,
    onActionChange,
    simulationConfig,
    onUpdateSimulation,
    componentStress,
    onUpdateComponentStress,
    wearMode,
    onToggleWearMode,
    gravityPhysics,
    onToggleGravityPhysics,
    collisionMetrics,
    onTriggerCollisionPulse,
    onResetCollisionMetrics,
    onResetCamera,
    gallery,
    onCaptureView,
    onRestoreSnapshot,
    onDeleteSnapshot,
    onSyncCurrentToAr,
    onSyncSnapshotToAr,
    activeBlenderTool,
    assemblyStatus,
    customAnimations,
    animationsPlaying,
    onBuildModularObject,
    onReplayAssembly,
    onTriggerAutoAssemblyAnimation,
    onRunBlenderTool,
    onApplyAnimationPreset,
    onToggleAnimationsPlaying,
    onRemovePartAnimation,
    onClearAllAnimations,
    onOpenBlenderComplete,
    psDockVisible = true,
    gestureVoiceFeedbackEnabled = true,
    onToggleGestureVoiceFeedback,
    mcpConnections = [],
    onSyncAllMcp,
    onOpenMcpManager,
    embeddedHeaderContent,
    lastVoiceReplyText,
    onReplayVoiceAnswer,
    voiceAutoSpeakEnabled = true,
    onToggleVoiceAutoSpeak,
    autoRotateEnabled = true,
    onToggleAutoRotate,
  } = props;

  const { containerRef, DragHandleBar } = useDraggablePopup<HTMLElement>('stark-hololab');

  const mcpSummary = useMemo(
    () => summarizeMcpCapabilities(mcpConnections),
    [mcpConnections]
  );
  const allMcpTools = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const c of mcpConnections) {
      if (!c || !Array.isArray(c.tools)) continue;
      for (const t of c.tools) {
        if (!t || typeof t.name !== 'string') continue;
        if (!seen.has(t.name)) {
          seen.add(t.name);
          list.push(t.name);
        }
      }
    }
    return list;
  }, [mcpConnections]);

  const [createInput, setCreateInput] = useState('');
  const [redesignInput, setRedesignInput] = useState('');
  const [voiceCmdInput, setVoiceCmdInput] = useState('');
  const [quickVoiceAskInput, setQuickVoiceAskInput] = useState('');
  const [useWebResearch, setUseWebResearch] = useState(true);
  const [referenceImage, setReferenceImage] = useState<ReferenceImageInput | null>(null);
  const [showPipelineTools, setShowPipelineTools] = useState(false);
  const lensFileInputRef = useRef<HTMLInputElement | null>(null);

  const selectedIdSet = useMemo(() => new Set(selectedPartIds), [selectedPartIds]);
  const bulkSummary = useMemo(
    () => computeBulkSelectionSummary(activeModel.parts, selectedPartIds, partOverrides),
    [activeModel.parts, selectedPartIds, partOverrides]
  );
  const renderAudit = useMemo(
    () => auditRenderAssembly(activeModel, partOverrides),
    [activeModel, partOverrides]
  );

  const selectedOverride = selectedPart ? partOverrides[selectedPart.id] : undefined;
  const scaleMult = selectedOverride?.scaleMultiplier ?? [1, 1, 1];
  const activeScalePercent = bulkSummary.isMulti
    ? bulkSummary.averageScalePercent
    : Math.round(scaleMult[0] * 100);
  const customOffset: Vec3Tuple = selectedOverride?.customOffset ?? [0, 0, 0];
  const customRotYDeg = Math.round(((selectedOverride?.customRotation?.[1] ?? 0) * 180) / Math.PI);
  const isVoiceOn = voiceStatus === 'connected';
  const isVoiceConnecting = voiceStatus === 'connecting';

  const analytics = useMemo(
    () =>
      computeLabAnalytics({
        presets,
        customModels,
        activeModel,
        partOverrides,
        explodeLevel,
        galleryCount: gallery.length,
      }),
    [presets, customModels, activeModel, partOverrides, explodeLevel, gallery.length]
  );

  const simTelemetry = useMemo(
    () => computeSimulationTelemetry(activeModel, simulationConfig),
    [activeModel, simulationConfig]
  );

  const thermalReport = useMemo(
    () => computeThermalAnalysis(activeModel, partOverrides, simulationConfig),
    [activeModel, partOverrides, simulationConfig]
  );

  const stressReport = useMemo(
    () => computeComponentStressAnalysis(activeModel, partOverrides, componentStress),
    [activeModel, partOverrides, componentStress]
  );

  const handleLensFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx === -1) return;
      const base64 = dataUrl.slice(commaIdx + 1);
      setReferenceImage({
        mimeType: file.type || 'image/jpeg',
        data: base64,
        previewUrl: dataUrl,
        fileName: file.name,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = createInput.trim();
    if ((!trimmed && !referenceImage) || isGenerating) return;
    const effectivePrompt =
      trimmed || 'Exact real-world product matching uploaded Visual Lens reference photo';
    onGenerateObject(effectivePrompt, {
      referenceImage: referenceImage ?? undefined,
      useWebResearch,
    });
    setCreateInput('');
    setReferenceImage(null);
  };

  const handleRedesignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPart || !redesignInput.trim() || isRedesigning) return;
    onAiRedesignPart(selectedPart.id, redesignInput.trim());
    setRedesignInput('');
  };

  const handleVoiceCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = voiceCmdInput.trim();
    if (!trimmed || isRunningVoiceCommand) return;
    onRunVoiceCommand(trimmed);
    setVoiceCmdInput('');
  };

  const handleQuickVoiceAskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickVoiceAskInput.trim();
    if (!trimmed || isRunningVoiceCommand) return;
    onRunVoiceCommand(trimmed);
    setQuickVoiceAskInput('');
  };

  const updateOffsetAxis = (axis: 0 | 1 | 2, value: number) => {
    if (!selectedPart) return;
    const next: Vec3Tuple = [...customOffset];
    next[axis] = Number(value.toFixed(2));
    onUpdatePartOverride(selectedPart.id, { customOffset: next });
  };

  const updateRotYDeg = (deg: number) => {
    if (!selectedPart) return;
    const prev = selectedOverride?.customRotation ?? [0, 0, 0];
    const rad = Number(((deg * Math.PI) / 180).toFixed(3));
    onUpdatePartOverride(selectedPart.id, {
      customRotation: [prev[0], rad, prev[2]],
    });
  };

  return (
    <aside
      ref={containerRef}
      aria-label="Lab Menu"
      data-testid="left-menu-box"
      className={`fixed left-3 top-3 z-30 flex flex-col bg-[#090f1c]/95 backdrop-blur-xl border border-white/[0.09] rounded-2xl shadow-[0_24px_64px_rgba(0,0,0,0.65)] overflow-hidden ${
        collapsed ? 'w-12 h-14' : 'bottom-3 w-[min(368px,calc(100vw-1.5rem))]'
      }`}
    >
      <DragHandleBar label={collapsed ? '' : 'Drag Stark HoloLab'} />
      {/* Header Row inside Left Menu Box */}
      <div
        className={`flex items-center justify-between px-3.5 ${
          collapsed ? 'h-full justify-center px-0' : 'h-11 border-b border-white/[0.07] shrink-0'
        }`}
      >
        {!collapsed && (
          <span className="font-display text-[15px] font-semibold tracking-tight text-slate-100 leading-none whitespace-nowrap">
            Stark HoloLab
          </span>
        )}
        <div className="flex items-center gap-1.5">
          {!collapsed && (
            <button
              type="button"
              data-testid="voice-command-ref-trigger"
              onClick={onOpenVoiceReference}
              aria-label="Voice Command Reference"
              title="Voice Command Reference (?)"
              className="inline-flex items-center justify-center gap-1.5 h-7 px-2.5 rounded-lg text-[11.5px] font-medium leading-none text-slate-200 bg-white/[0.04] border border-white/[0.08] hover:text-white hover:bg-white/[0.09] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
              <span>Guide</span>
            </button>
          )}
          {!collapsed && onToggleAutoRotate && (
            <button
              type="button"
              data-testid="header-auto-rotate-btn"
              onClick={onToggleAutoRotate}
              aria-pressed={autoRotateEnabled}
              aria-label={autoRotateEnabled ? 'Auto Rotating Off' : 'Auto Rotating On'}
              title={
                autoRotateEnabled
                  ? 'Auto Rotating ON — Click to stop auto rotation'
                  : 'Auto Rotating OFF — Click to resume auto rotation'
              }
              className={`w-7 h-7 rounded-full inline-flex items-center justify-center border transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 ${
                autoRotateEnabled
                  ? 'bg-sky-500/18 border-sky-400/45 text-sky-300 hover:bg-sky-500/28 hover:text-white'
                  : 'bg-rose-500/18 border-rose-400/45 text-rose-300 hover:bg-rose-500/28 hover:text-white'
              }`}
            >
              {autoRotateEnabled ? (
                <RotateCw
                  className="w-3.5 h-3.5 animate-spin [animation-duration:6s]"
                  aria-hidden="true"
                />
              ) : (
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Expand menu' : 'Collapse menu'}
            className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Persistent hidden/visible video element kept mounted so camera stream never drops when switching tabs */}
      <div
        className={`${
          !collapsed && handCameraActive
            ? 'mx-3.5 mt-2.5 rounded-xl overflow-hidden border border-white/[0.1] bg-black relative aspect-video shrink-0'
            : 'fixed w-px h-px opacity-0 pointer-events-none -z-10'
        }`}
      >
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className="w-full h-full object-cover -scale-x-100"
        />
        {!collapsed && handCameraActive && (
          <div className="absolute bottom-1.5 left-2 right-2 px-2 py-1 rounded-md bg-black/75 backdrop-blur-sm text-[10.5px] font-mono-tabular text-sky-200 flex items-center justify-between">
            <span>{gestureSnapshot?.gestureLabel ?? 'Tracking'}</span>
            <span>{gestureSnapshot?.handCount ?? 0}H</span>
          </div>
        )}
      </div>

      {!collapsed && (
        <>
          {/* Primary Action Bar: Live Voice (Primary CTA) + Assemble (Secondary Action) */}
          <div className="px-3.5 py-2.5 border-b border-white/[0.07] grid grid-cols-2 gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleVoice}
              aria-pressed={isVoiceOn}
              className={`w-full h-9 inline-flex items-center justify-center gap-2 px-3 rounded-lg text-[12px] font-semibold leading-none transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 ${
                isVoiceOn
                  ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                  : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
              }`}
            >
              {isVoiceConnecting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
              ) : isVoiceOn ? (
                <MicOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Mic className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>{isVoiceOn ? 'Stop Voice' : 'Live Voice'}</span>
            </button>

            <button
              type="button"
              data-testid="left-quick-assembly-btn"
              onClick={() => {
                onTabChange('edit');
                onTriggerAutoAssemblyAnimation?.();
              }}
              className="w-full h-9 inline-flex items-center justify-center gap-2 px-3 rounded-lg text-[12px] font-semibold leading-none border bg-white/[0.04] border-white/[0.09] text-slate-100 hover:bg-white/[0.09] hover:border-white/[0.16] transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
            >
              <Play className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
              <span>Assemble</span>
            </button>
          </div>

          {/* Voice Assistant Section (Full-bleed hairline section — zero nested card clutter) */}
          <div
            data-testid="voice-assistant-reply-box"
            className="px-3.5 py-2.5 border-b border-white/[0.07] bg-white/[0.015] space-y-2 shrink-0"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-200 leading-none whitespace-nowrap">
                <Volume2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>Voice Assistant</span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  data-testid="voice-autospeak-toggle"
                  onClick={onToggleVoiceAutoSpeak}
                  aria-pressed={voiceAutoSpeakEnabled}
                  title="Toggle automatic spoken voice reply"
                  className={`h-6 px-2 rounded-md text-[10.5px] font-medium leading-none border inline-flex items-center justify-center transition-colors cursor-pointer whitespace-nowrap ${
                    voiceAutoSpeakEnabled
                      ? 'bg-sky-500/14 border-sky-400/35 text-sky-200 hover:bg-sky-500/20'
                      : 'bg-white/[0.03] border-white/[0.08] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {voiceAutoSpeakEnabled ? 'Auto-Speak ON' : 'Auto-Speak OFF'}
                </button>
                <button
                  type="button"
                  data-testid="voice-replay-answer-btn"
                  onClick={onReplayVoiceAnswer}
                  title="Replay spoken voice answer out loud"
                  className="h-6 px-2 rounded-md bg-white/[0.04] border border-white/[0.09] text-slate-200 hover:bg-white/[0.09] hover:text-white text-[10.5px] font-medium leading-none inline-flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Volume2 className="w-3 h-3 text-amber-400 shrink-0" />
                  <span>Replay</span>
                </button>
              </div>
            </div>

            <div
              data-testid="voice-assistant-reply-text"
              className="text-[11.5px] leading-relaxed text-slate-300 bg-black/25 border border-white/[0.06] rounded-lg px-2.5 py-2"
            >
              {lastVoiceReplyText ||
                lastVoiceCommandSummary ||
                'Voice Assistant ready. Ask any question or command below and click Replay anytime.'}
            </div>

            <form onSubmit={handleQuickVoiceAskSubmit} className="flex items-center gap-1.5">
              <input
                type="text"
                data-testid="quick-voice-ask-input"
                value={quickVoiceAskInput}
                onChange={(e) => setQuickVoiceAskInput(e.target.value)}
                placeholder="Ask Jarvis or enter a 3D command..."
                className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-black/30 border border-white/[0.09] text-[11.5px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400/60"
              />
              <button
                type="submit"
                data-testid="quick-voice-ask-submit"
                disabled={isRunningVoiceCommand || !quickVoiceAskInput.trim()}
                className="h-8 px-3 rounded-lg bg-sky-500 text-slate-950 font-semibold text-[11.5px] leading-none hover:bg-sky-400 disabled:bg-white/[0.06] disabled:text-slate-500 disabled:cursor-not-allowed inline-flex items-center justify-center gap-1.5 transition-colors shrink-0 cursor-pointer whitespace-nowrap"
              >
                {isRunningVoiceCommand ? (
                  <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                ) : (
                  <Send className="w-3 h-3 shrink-0" />
                )}
                <span>Ask</span>
              </button>
            </form>
          </div>

          {/* 6 Compact Single-Word Navigation Tabs */}
          <div
            role="tablist"
            aria-label="Lab Sections"
            className="px-3.5 py-2 border-b border-white/[0.07] grid grid-cols-6 gap-1 shrink-0"
          >
            {(
              [
                { id: 'models', label: 'Models', icon: Cpu },
                { id: 'parts', label: 'Parts', icon: Layers },
                { id: 'edit', label: 'Edit', icon: Wrench },
                { id: 'actions', label: 'Action', icon: Play },
                { id: 'gallery', label: 'Vault', icon: ImageIcon },
                { id: 'analytics', label: 'Stats', icon: BarChart3 },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onTabChange(id)}
                  className={`h-10 flex flex-col items-center justify-center gap-1 rounded-lg text-[10.5px] font-medium leading-none border transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 ${
                    active
                      ? 'bg-sky-500/16 border-sky-400/35 text-sky-100 font-semibold'
                      : 'bg-transparent border-transparent text-slate-400 hover:text-slate-100 hover:bg-white/[0.06]'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-sky-400' : 'text-slate-400'}`}
                    aria-hidden="true"
                  />
                  <span>
                    {id === 'gallery' && gallery.length > 0
                      ? `${gallery.length}`
                      : label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Scrollable Unified Stark HoloLab Content Area (Project Tabs, Menu Bar, Studio, Semantic Inspector, Photoshop Tools & Lab Sections) */}
          <div className="flex-1 overflow-y-auto dock-scroll">
            {embeddedHeaderContent && (
              <div data-testid="hololab-embedded-tools-hub">
                {embeddedHeaderContent}
              </div>
            )}
            <div className="p-3.5 space-y-3.5">
            {/* TAB 1: MODELS & AI CREATE */}
            {activeTab === 'models' && (
              <>
                {activeModel.parts.length === 0 && (
                  <div
                    data-testid="empty-tab-canvas-notice"
                    className="px-3 py-2.5 rounded-lg bg-emerald-500/10 border border-emerald-400/30 text-[11.5px] leading-relaxed text-emerald-200"
                  >
                    Empty 3D Canvas — Pick a model below or open Studio to draw and build a 3D object.
                  </div>
                )}
                {customModels.length > 0 && (
                  <div className="space-y-1.5 pb-3 border-b border-white/[0.07]">
                    <div className="text-[11px] font-semibold text-slate-300">
                      AI Generated · {customModels.length}
                    </div>
                    {customModels.map((model) => {
                      const active = model.id === activeModel.id;
                      return (
                        <button
                          key={model.id}
                          type="button"
                          onClick={() => onSelectModelById(model.id)}
                          className={`w-full h-9 flex items-center justify-between px-3 rounded-lg text-[12px] font-medium border transition-colors cursor-pointer ${
                            active
                              ? 'bg-sky-500/15 border-sky-400/40 text-sky-100'
                              : 'bg-white/[0.03] border-white/[0.07] text-slate-200 hover:bg-white/[0.07] hover:text-white'
                          }`}
                        >
                          <span className="truncate">{model.name}</span>
                          <span className="font-mono-tabular text-[11px] text-slate-400 shrink-0 ml-2">
                            {model.parts.length} parts
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11.5px]">
                    <span className="font-semibold text-slate-200">3D Model Presets</span>
                    <span className="font-mono-tabular text-[11px] text-slate-500">
                      {presets.length} assemblies
                    </span>
                  </div>
                  {presets.map((preset) => {
                    const active = preset.id === activeModel.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onSelectPreset(preset.id)}
                        className={`w-full h-9 flex items-center justify-between px-3 rounded-lg text-[12px] font-medium border transition-colors cursor-pointer ${
                          active
                            ? 'bg-sky-500/15 border-sky-400/40 text-slate-100'
                            : 'bg-white/[0.025] border-white/[0.07] text-slate-300 hover:bg-white/[0.07] hover:text-white'
                        }`}
                      >
                        <span className="truncate">
                          {SHORT_PRESET_LABELS[preset.id] ?? preset.name}
                        </span>
                        <span
                          className={`font-mono-tabular text-[11px] shrink-0 ml-2 ${
                            active ? 'text-sky-300' : 'text-slate-500'
                          }`}
                        >
                          {preset.parts.length} parts
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* AI Real-World BOM & Visual Lens Object Synthesis */}
                <form onSubmit={handleCreateSubmit} className="space-y-2.5 pt-3 border-t border-white/[0.07]">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="ai-create-input" className="text-[11.5px] font-semibold text-slate-200">
                      AI Real-World Model
                    </label>
                    <button
                      type="button"
                      data-testid="web-research-toggle"
                      aria-pressed={useWebResearch}
                      onClick={() => setUseWebResearch((v) => !v)}
                      title="Research real-world product BOM specs online before building"
                      className={`inline-flex items-center justify-center gap-1 h-6 px-2 rounded-md text-[10.5px] font-medium leading-none border transition-colors cursor-pointer ${
                        useWebResearch
                          ? 'bg-sky-500/15 border-sky-400/35 text-sky-200'
                          : 'bg-white/[0.03] border-white/[0.08] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Globe className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>Web BOM</span>
                    </button>
                  </div>

                  <div className="flex gap-1.5">
                    <input
                      id="ai-create-input"
                      type="text"
                      value={createInput}
                      onChange={(e) => setCreateInput(e.target.value)}
                      placeholder="Redmi Note 13, Samsung TV, Audi..."
                      className="flex-1 min-w-0 h-8 bg-black/30 border border-white/[0.09] rounded-lg px-2.5 text-[11.5px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400/60"
                    />
                    <button
                      type="submit"
                      disabled={isGenerating || (!createInput.trim() && !referenceImage)}
                      className="h-8 px-3.5 rounded-lg text-[11.5px] font-semibold leading-none bg-sky-500 text-slate-950 hover:bg-sky-400 disabled:bg-white/[0.06] disabled:text-slate-500 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {isGenerating ? '...' : 'Build'}
                    </button>
                  </div>

                  {/* Visual Lens Photo Reference Input */}
                  <input
                    ref={lensFileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleLensFileChange}
                    className="hidden"
                  />
                  {referenceImage ? (
                    <div
                      data-testid="lens-photo-preview"
                      className="flex items-center gap-2.5 p-2 rounded-lg bg-white/[0.03] border border-sky-400/35"
                    >
                      {referenceImage.previewUrl && (
                        <img
                          src={referenceImage.previewUrl}
                          alt="Visual Lens reference"
                          className="w-9 h-9 rounded-md object-cover shrink-0 bg-black"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-semibold text-sky-200 truncate">
                          Visual Lens Active
                        </div>
                        <div className="text-[10.5px] text-slate-400 truncate">
                          {referenceImage.fileName ?? 'Reference photo'}
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label="Remove reference photo"
                        onClick={() => setReferenceImage(null)}
                        className="w-6 h-6 rounded-md inline-flex items-center justify-center text-slate-400 hover:text-rose-200 hover:bg-white/[0.08] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      data-testid="lens-photo-btn"
                      onClick={() => lensFileInputRef.current?.click()}
                      className="w-full h-8 inline-flex items-center justify-center gap-1.5 px-3 rounded-lg text-[11.5px] font-medium leading-none bg-white/[0.03] border border-white/[0.08] text-slate-300 hover:bg-white/[0.07] hover:text-white transition-colors cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                      <span>Visual Lens Photo Match</span>
                    </button>
                  )}
                </form>

                {/* Verified Web Research Sources when present on active AI model */}
                {activeModel.sources && activeModel.sources.length > 0 && (
                  <div
                    data-testid="bom-sources"
                    className="space-y-1.5 pt-3 border-t border-white/[0.07]"
                  >
                    <div className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                      <span>Verified BOM Sources · {activeModel.sources.length}</span>
                    </div>
                    <div className="space-y-1">
                      {activeModel.sources.slice(0, 4).map((src, idx) => (
                        <a
                          key={`${src.uri}-${idx}`}
                          href={src.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-8 flex items-center justify-between gap-2 px-2.5 rounded-lg bg-white/[0.025] border border-white/[0.07] text-[11px] text-slate-300 hover:bg-white/[0.07] hover:text-white transition-colors"
                        >
                          <span className="truncate">{src.title}</span>
                          <ExternalLink className="w-3 h-3 shrink-0 text-sky-400" aria-hidden="true" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* View Mode Switch */}
                <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-white/[0.03] border border-white/[0.07]">
                  <button
                    type="button"
                    onClick={() => onRenderModeChange('realistic')}
                    className={`h-7 rounded-md text-[11.5px] font-medium leading-none transition-colors cursor-pointer ${
                      renderMode === 'realistic'
                        ? 'bg-white/[0.12] text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Realistic
                  </button>
                  <button
                    type="button"
                    onClick={() => onRenderModeChange('hologram')}
                    className={`h-7 rounded-md text-[11.5px] font-medium leading-none transition-colors cursor-pointer ${
                      renderMode === 'hologram'
                        ? 'bg-sky-500/18 text-sky-200'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Hologram
                  </button>
                </div>

                {/* Integrated AI & MCP Capabilities in Lab Hub */}
                <div
                  data-testid="lab-hub-mcp-capabilities"
                  className="pt-3 border-t border-white/[0.07] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-200 min-w-0">
                      <Plug className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                      <span className="truncate">AI &amp; MCP Capabilities</span>
                    </span>
                    <span className="text-[11px] font-mono-tabular text-slate-400 whitespace-nowrap shrink-0">
                      {mcpSummary.connectedServers}/{mcpSummary.totalServers} Live
                    </span>
                  </div>

                  <div className="space-y-1">
                    {mcpConnections.map((conn) => {
                      const statusColor =
                        conn.status === 'connected'
                          ? 'text-emerald-300'
                          : conn.status === 'error'
                            ? 'text-rose-300'
                            : 'text-slate-500';
                      return (
                        <div
                          key={conn.id}
                          className="h-8 flex items-center justify-between gap-2 px-2.5 rounded-lg bg-white/[0.025] border border-white/[0.06] text-[11.5px]"
                        >
                          <span className="font-medium text-slate-200 truncate">{conn.name}</span>
                          <span className={`font-mono-tabular text-[11px] whitespace-nowrap shrink-0 ${statusColor}`}>
                            {conn.status === 'connected'
                              ? `${conn.tools.length}T · ${conn.resources.length}R`
                              : conn.status === 'error'
                                ? 'Error'
                                : 'Standby'}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {allMcpTools.length > 0 && (
                    <div className="text-[10.5px] font-mono-tabular text-slate-400 leading-relaxed">
                      {allMcpTools.slice(0, 5).join(' · ')}
                      {allMcpTools.length > 5 ? ` · +${allMcpTools.length - 5} more` : ''}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      data-testid="lab-hub-sync-mcp-btn"
                      onClick={() => onSyncAllMcp?.()}
                      className="h-8 inline-flex items-center justify-center gap-1.5 px-2.5 rounded-lg text-[11px] font-medium leading-none bg-white/[0.035] border border-white/[0.08] text-slate-200 hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                      <span>Sync MCP</span>
                    </button>
                    <button
                      type="button"
                      data-testid="lab-hub-open-mcp-btn"
                      onClick={() => onOpenMcpManager?.()}
                      className="h-8 inline-flex items-center justify-center gap-1.5 px-2.5 rounded-lg text-[11px] font-medium leading-none bg-sky-500/15 border border-sky-400/35 text-sky-100 hover:bg-sky-500/24 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Plug className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                      <span>MCP Hub</span>
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* TAB 2: PARTS & EXPLODE */}
            {activeTab === 'parts' && (
              <>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="explode-slider" className="text-slate-300 font-medium">
                      Explode
                    </label>
                    <span className="font-mono-tabular text-sky-300">
                      {Math.round(explodeLevel * 100)}%
                    </span>
                  </div>
                  <input
                    id="explode-slider"
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(explodeLevel * 100)}
                    onChange={(e) => onExplodeChange(Number(e.target.value) / 100)}
                    className="holo-range w-full"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onExplodeChange(explodeLevel > 0.5 ? 0 : 1)}
                      className="px-2.5 py-1.5 rounded text-xs font-medium bg-sky-500/20 text-sky-200 border border-sky-400/35 hover:bg-sky-500/30 cursor-pointer"
                    >
                      {explodeLevel > 0.5 ? 'Assemble' : 'Explode All'}
                    </button>
                    <button
                      type="button"
                      onClick={onResetAllParts}
                      className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded text-xs text-slate-300 bg-slate-900 border border-slate-800 hover:bg-slate-800 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Reset</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    data-testid="gravity-physics-toggle"
                    aria-pressed={gravityPhysics}
                    onClick={onToggleGravityPhysics}
                    className={`w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                      gravityPhysics
                        ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                        : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-sky-400/50 hover:text-sky-200'
                    }`}
                  >
                    <Orbit className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{gravityPhysics ? 'Gravity Physics: On' : 'Gravity Physics'}</span>
                  </button>
                </div>

                <div className="space-y-1 pt-2 border-t border-slate-800">
                  {activeModel.parts.map((part) => {
                    const isSel = selectedIdSet.has(part.id) || part.id === selectedPartId;
                    const isRemoved = Boolean(partOverrides[part.id]?.removed);
                    return (
                      <div
                        key={part.id}
                        className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-md border transition-colors ${
                          isSel
                            ? 'bg-sky-500/20 border-sky-400 text-sky-100'
                            : isRemoved
                              ? 'bg-amber-500/15 border-amber-400/45 text-amber-200'
                              : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={(e) => onSelectPart(part.id, e.shiftKey)}
                          className="text-left text-xs font-medium truncate flex-1 cursor-pointer"
                        >
                          {part.name}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectPart(part.id);
                            onToggleRemovePart(part.id);
                          }}
                          aria-label={`${isRemoved ? 'Attach' : 'Remove'} ${part.name}`}
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold shrink-0 cursor-pointer ${
                            isRemoved
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-slate-800 text-sky-300 hover:bg-sky-500 hover:text-slate-950'
                          }`}
                        >
                          {isRemoved ? 'Attach' : 'Pull'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {/* TAB 3: INSPECTOR, IMPACT INTENSITY, BULK SELECTION & BLENDER CAD STUDIO */}
            {activeTab === 'edit' && (
              <div className="space-y-3">
                {/* Blender Studio Tools Replica, Part-by-Part Assembly (Car/Fan/Door/House) & Animation Studio */}
                <BlenderStudioPanel
                  activeModel={activeModel}
                  activeBlenderTool={activeBlenderTool}
                  assemblyStatus={assemblyStatus}
                  customAnimations={customAnimations}
                  animationsPlaying={animationsPlaying}
                  onBuildModularObject={onBuildModularObject}
                  onReplayAssembly={onReplayAssembly}
                  onTriggerAutoAssemblyAnimation={onTriggerAutoAssemblyAnimation}
                  onRunBlenderTool={onRunBlenderTool}
                  onApplyAnimationPreset={onApplyAnimationPreset}
                  onToggleAnimationsPlaying={onToggleAnimationsPlaying}
                  onRemovePartAnimation={onRemovePartAnimation}
                  onClearAllAnimations={onClearAllAnimations}
                  onOpenBlenderComplete={onOpenBlenderComplete}
                />

                {/* Real-Time Collision Force, Frequency & Impact Intensity Counter */}
                <ImpactIntensityPanel
                  metrics={collisionMetrics}
                  gravityPhysics={gravityPhysics}
                  onToggleGravityPhysics={onToggleGravityPhysics}
                  onTriggerCollisionPulse={onTriggerCollisionPulse}
                  onResetMetrics={onResetCollisionMetrics}
                />

                {/* Voice Editing & Voice Actions (Gemini 3.8 Live + Command Compiler) */}
                <div
                  data-testid="voice-edit-panel"
                  className="space-y-2 pt-2.5 border-t border-slate-800"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-sky-200">
                      <Mic className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                      <span>Voice Edit & Action</span>
                    </span>
                    <button
                      type="button"
                      data-testid="inspector-voice-mic-btn"
                      aria-pressed={isVoiceOn}
                      onClick={onToggleVoice}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border transition-colors cursor-pointer ${
                        isVoiceOn
                          ? 'bg-amber-500 text-slate-950 border-amber-400'
                          : 'bg-slate-900 border-sky-400/40 text-sky-200 hover:bg-sky-500/20'
                      }`}
                    >
                      {isVoiceConnecting ? (
                        <Loader2 className="w-2.5 h-2.5 animate-spin" aria-hidden="true" />
                      ) : isVoiceOn ? (
                        <MicOff className="w-2.5 h-2.5" aria-hidden="true" />
                      ) : (
                        <Mic className="w-2.5 h-2.5" aria-hidden="true" />
                      )}
                      <span>{isVoiceOn ? 'Live On' : 'Speak'}</span>
                    </button>
                  </div>

                  <form onSubmit={handleVoiceCommandSubmit} className="flex gap-1">
                    <input
                      type="text"
                      data-testid="voice-edit-input"
                      aria-label="Voice edit or lab action command"
                      value={voiceCmdInput}
                      onChange={(e) => setVoiceCmdInput(e.target.value)}
                      placeholder="Copper 125%, clone, thermal map..."
                      className="flex-1 min-w-0 bg-slate-950 border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                    />
                    <button
                      type="submit"
                      data-testid="voice-edit-submit"
                      disabled={isRunningVoiceCommand || !voiceCmdInput.trim()}
                      aria-label="Run voice edit command"
                      className="px-2 py-1 rounded bg-sky-500 text-slate-950 hover:bg-sky-400 disabled:opacity-45 cursor-pointer shrink-0 inline-flex items-center justify-center"
                    >
                      {isRunningVoiceCommand ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Send className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </form>

                  <div className="grid grid-cols-3 gap-1">
                    <button
                      type="button"
                      data-testid="voice-quick-copper"
                      onClick={() =>
                        onQuickVoiceToolCommand({
                          name: 'voiceEditPart',
                          args: {
                            partQuery: 'selected',
                            operation: 'material',
                            finish: 'copperCoil',
                            scalePercent: 120,
                          },
                        })
                      }
                      className="py-1 px-1.5 rounded text-[10px] font-medium bg-slate-900 border border-slate-800 text-amber-200 hover:border-amber-400/60 cursor-pointer truncate"
                    >
                      Copper 120%
                    </button>
                    <button
                      type="button"
                      data-testid="voice-quick-clone"
                      onClick={() =>
                        onQuickVoiceToolCommand({
                          name: 'voiceEditPart',
                          args: { partQuery: 'selected', operation: 'clone' },
                        })
                      }
                      className="py-1 px-1.5 rounded text-[10px] font-medium bg-slate-900 border border-slate-800 text-sky-200 hover:border-sky-400/60 cursor-pointer truncate"
                    >
                      Clone Part
                    </button>
                    <button
                      type="button"
                      data-testid="voice-quick-thermal"
                      onClick={() =>
                        onQuickVoiceToolCommand({
                          name: 'toggleThermalAnalysis',
                          args: {
                            enabled: !(
                              simulationConfig.mode === 'damage_test' &&
                              simulationConfig.thermalOverlay
                            ),
                            speedKmh: 320,
                          },
                        })
                      }
                      className="py-1 px-1.5 rounded text-[10px] font-medium bg-slate-900 border border-slate-800 text-orange-300 hover:border-orange-400/60 cursor-pointer truncate"
                    >
                      Thermal Map
                    </button>
                  </div>

                  {lastVoiceCommandSummary && (
                    <div
                      data-testid="voice-edit-summary"
                      className="text-[10px] font-mono-tabular text-sky-300 truncate"
                    >
                      {lastVoiceCommandSummary}
                    </div>
                  )}
                </div>

                {/* Bulk Selection Tool — Shift-click in 3D viewport or toggle parts below */}
                <div data-testid="bulk-selection-panel" className="space-y-2 pt-2.5 border-t border-slate-800">
                  <div className="flex items-center justify-between text-[11px] font-medium text-slate-200">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckSquare className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                      <span>Bulk Selection</span>
                    </span>
                    <span
                      data-testid="bulk-selection-count"
                      className="font-mono-tabular text-[10px] text-sky-300"
                    >
                      {bulkSummary.count}/{activeModel.parts.length} selected
                    </span>
                  </div>

                  <p className="text-[10px] text-slate-400 leading-snug">
                    Shift+Click parts in the 3D viewport or toggle below to edit material and scale together.
                  </p>

                  <div className="grid grid-cols-3 gap-1">
                    <button
                      type="button"
                      data-testid="bulk-select-mode-toggle"
                      aria-pressed={bulkSelectMode}
                      onClick={onToggleBulkSelectMode}
                      className={`py-1.5 px-1.5 rounded text-[10px] font-semibold border transition-colors cursor-pointer truncate ${
                        bulkSelectMode
                          ? 'bg-sky-500 text-slate-950 border-sky-400'
                          : 'bg-slate-900 border-slate-800 text-slate-200 hover:border-sky-400/60'
                      }`}
                    >
                      {bulkSelectMode ? 'Multi: On' : 'Multi: Off'}
                    </button>
                    <button
                      type="button"
                      data-testid="bulk-select-all-btn"
                      onClick={onToggleSelectAllParts}
                      className="py-1.5 px-1.5 rounded text-[10px] font-semibold bg-slate-900 border border-slate-800 text-slate-200 hover:border-sky-400/60 transition-colors cursor-pointer"
                    >
                      {bulkSummary.count === activeModel.parts.length ? 'Deselect' : 'Select All'}
                    </button>
                    <button
                      type="button"
                      data-testid="bulk-select-category-btn"
                      disabled={!selectedPart}
                      onClick={() => {
                        if (!selectedPart) return;
                        onSelectPartsByIds(
                          selectPartsByCategory(activeModel.parts, selectedPart.id)
                        );
                      }}
                      className="py-1.5 px-1.5 rounded text-[10px] font-semibold bg-slate-900 border border-slate-800 text-slate-200 hover:border-sky-400/60 disabled:opacity-40 transition-colors cursor-pointer truncate"
                    >
                      Same Type
                    </button>
                  </div>

                  <div
                    data-testid="bulk-part-list"
                    className="space-y-1 max-h-32 overflow-y-auto dock-scroll pr-0.5"
                  >
                    {activeModel.parts.map((part) => {
                      const isSel = selectedIdSet.has(part.id);
                      return (
                        <button
                          key={part.id}
                          type="button"
                          data-testid={`bulk-part-item-${part.id}`}
                          aria-pressed={isSel}
                          onClick={(e) =>
                            onSelectPart(part.id, e.shiftKey || bulkSelectMode || bulkSummary.isMulti)
                          }
                          className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-left text-[11px] border transition-colors cursor-pointer ${
                            isSel
                              ? 'bg-sky-500/20 border-sky-400/80 text-sky-100'
                              : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`w-3.5 h-3.5 rounded-sm flex items-center justify-center border shrink-0 ${
                              isSel
                                ? 'bg-sky-400 border-sky-300 text-slate-950'
                                : 'bg-slate-950 border-slate-700'
                            }`}
                          >
                            {isSel && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                          </span>
                          <span className="truncate flex-1">{part.name}</span>
                          <span className="font-mono-tabular text-[9.5px] text-slate-400 shrink-0">
                            {Math.round((partOverrides[part.id]?.scaleMultiplier?.[0] ?? 1) * 100)}%
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Simultaneous Group Material & Scale Controls */}
                {bulkSummary.count > 0 && selectedPart && (
                  <div
                    data-testid="bulk-edit-controls"
                    className="space-y-3 pt-2.5 border-t border-slate-800"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-sky-200 truncate">
                        {bulkSummary.isMulti
                          ? `Group Edit · ${bulkSummary.count} parts`
                          : selectedPart.name}
                      </span>
                      <button
                        type="button"
                        data-testid="bulk-select-clear-btn"
                        onClick={() => onSelectPart(null)}
                        className="text-[10px] text-slate-400 hover:text-slate-100 cursor-pointer shrink-0"
                      >
                        Clear
                      </button>
                    </div>

                    {/* Unified Scale Slider (applies to single part or entire selected group) */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <label htmlFor="part-scale-slider" className="text-slate-300 font-medium">
                          {bulkSummary.isMulti ? 'Group Scale' : 'Scale'}
                        </label>
                        <span
                          data-testid="bulk-scale-value"
                          className="font-mono-tabular text-sky-300"
                        >
                          {activeScalePercent}%
                        </span>
                      </div>
                      <input
                        id="part-scale-slider"
                        data-testid="bulk-scale-slider"
                        type="range"
                        min={55}
                        max={165}
                        value={activeScalePercent}
                        onChange={(e) => {
                          const v = Number(e.target.value) / 100;
                          onUpdateBulkPartOverride(selectedPartIds, {
                            scaleMultiplier: [v, v, v],
                          });
                        }}
                        className="holo-range w-full"
                      />
                    </div>

                    {/* Material Finishes (applied simultaneously to all selected parts) */}
                    <div className="space-y-1">
                      <div className="text-[10px] font-medium text-slate-400">
                        {bulkSummary.isMulti
                          ? `Apply Material to ${bulkSummary.count} Parts`
                          : 'Material Finish'}
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {FINISH_OPTIONS.map(({ id, label }) => {
                          const preset = MATERIAL_FINISH_PRESETS[id];
                          const active = bulkSummary.isMulti
                            ? bulkSummary.sharedFinish === id
                            : selectedOverride?.finish === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              data-testid={`finish-btn-${id}`}
                              onClick={() =>
                                onUpdateBulkPartOverride(selectedPartIds, {
                                  finish: id,
                                  color: preset.color,
                                  metalness: preset.metalness,
                                  roughness: preset.roughness,
                                  emissive: preset.emissive,
                                  emissiveIntensity: preset.emissiveIntensity,
                                })
                              }
                              className={`px-2.5 py-1.5 rounded text-xs font-medium border cursor-pointer ${
                                active
                                  ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Color Swatches (applied simultaneously to all selected parts) */}
                    <div className="flex items-center justify-between gap-1">
                      {COLOR_SWATCHES.map((hex) => {
                        const active = bulkSummary.isMulti
                          ? bulkSummary.sharedColor === hex
                          : selectedOverride?.color === hex;
                        return (
                          <button
                            key={hex}
                            type="button"
                            aria-label={`Color ${hex}`}
                            onClick={() =>
                              onUpdateBulkPartOverride(selectedPartIds, { color: hex })
                            }
                            style={{ backgroundColor: hex }}
                            className={`w-6 h-6 rounded border cursor-pointer ${
                              active ? 'border-white scale-110' : 'border-slate-600'
                            }`}
                          />
                        );
                      })}
                    </div>

                    {/* Reset Group or Single Part */}
                    {bulkSummary.isMulti ? (
                      <button
                        type="button"
                        data-testid="bulk-reset-btn"
                        onClick={() => onResetBulkPartOverrides(selectedPartIds)}
                        className="w-full py-1.5 rounded text-xs text-slate-200 bg-slate-900 border border-slate-700 hover:bg-slate-800 cursor-pointer"
                      >
                        Reset {bulkSummary.count} Selected Parts
                      </button>
                    ) : (
                      <>
                        {/* Single-Part CAD Modifiers: Duplicate, Mirror X, Delete */}
                        <div className="grid grid-cols-3 gap-1 pt-1 border-t border-slate-800">
                          <button
                            type="button"
                            data-testid="cad-duplicate-btn"
                            onClick={() => onDuplicatePart(selectedPart.id)}
                            className="inline-flex items-center justify-center gap-1 py-1.5 rounded text-[10px] font-semibold bg-slate-900 border border-slate-800 text-sky-200 hover:border-sky-400/60 cursor-pointer"
                          >
                            <Copy className="w-3 h-3" aria-hidden="true" />
                            <span>Clone</span>
                          </button>
                          <button
                            type="button"
                            data-testid="cad-mirror-btn"
                            onClick={() => onMirrorPart(selectedPart.id)}
                            className="inline-flex items-center justify-center gap-1 py-1.5 rounded text-[10px] font-semibold bg-slate-900 border border-slate-800 text-amber-200 hover:border-amber-400/60 cursor-pointer"
                          >
                            <FlipHorizontal2 className="w-3 h-3" aria-hidden="true" />
                            <span>Mirror</span>
                          </button>
                          <button
                            type="button"
                            data-testid="cad-delete-btn"
                            disabled={activeModel.parts.length <= 1}
                            onClick={() => onDeletePart(selectedPart.id)}
                            className="inline-flex items-center justify-center gap-1 py-1.5 rounded text-[10px] font-semibold bg-slate-900 border border-slate-800 text-rose-300 hover:border-rose-400/60 disabled:opacity-40 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" aria-hidden="true" />
                            <span>Delete</span>
                          </button>
                        </div>

                        {/* Precision CAD Transform Sliders */}
                        <div className="space-y-1.5 p-2 rounded-md bg-slate-900/75 border border-slate-800">
                          <div className="text-[10px] font-semibold text-slate-300">
                            CAD Transform
                          </div>
                          {(
                            [
                              { axis: 0 as const, label: 'Move X', val: customOffset[0] },
                              { axis: 1 as const, label: 'Move Y', val: customOffset[1] },
                              { axis: 2 as const, label: 'Move Z', val: customOffset[2] },
                            ] as const
                          ).map(({ axis, label, val }) => (
                            <div key={label} className="space-y-0.5">
                              <div className="flex items-center justify-between text-[10px]">
                                <span className="text-slate-400">{label}</span>
                                <span className="font-mono-tabular text-sky-300">
                                  {val >= 0 ? `+${val.toFixed(2)}` : val.toFixed(2)}
                                </span>
                              </div>
                              <input
                                type="range"
                                aria-label={label}
                                min={-200}
                                max={200}
                                value={Math.round(val * 100)}
                                onChange={(e) =>
                                  updateOffsetAxis(axis, Number(e.target.value) / 100)
                                }
                                className="holo-range w-full"
                              />
                            </div>
                          ))}

                          <div className="space-y-0.5">
                            <div className="flex items-center justify-between text-[10px]">
                              <span className="text-slate-400">Rotate Y</span>
                              <span className="font-mono-tabular text-sky-300">
                                {customRotYDeg}°
                              </span>
                            </div>
                            <input
                              type="range"
                              aria-label="Rotate Y"
                              min={-180}
                              max={180}
                              value={customRotYDeg}
                              onChange={(e) => updateRotYDeg(Number(e.target.value))}
                              className="holo-range w-full"
                            />
                          </div>
                        </div>

                        {/* AI Redesign */}
                        <form
                          onSubmit={handleRedesignSubmit}
                          className="space-y-1.5 pt-2 border-t border-slate-800"
                        >
                          <input
                            type="text"
                            aria-label="AI redesign prompt"
                            value={redesignInput}
                            onChange={(e) => setRedesignInput(e.target.value)}
                            placeholder="Gold glow, wider, titanium..."
                            className="w-full bg-slate-950 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                          />
                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="submit"
                              disabled={isRedesigning || !redesignInput.trim()}
                              className="py-1.5 rounded text-xs font-semibold bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-45 cursor-pointer"
                            >
                              {isRedesigning ? '...' : 'AI Edit'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onResetPartOverride(selectedPart.id)}
                              className="py-1.5 rounded text-xs text-slate-300 bg-slate-900 border border-slate-800 hover:bg-slate-800 cursor-pointer"
                            >
                              Reset Part
                            </button>
                          </div>
                        </form>
                      </>
                    )}
                  </div>
                )}

                {/* Add CAD Component directly onto active model / selected frame */}
                <div
                  data-testid="cad-add-section"
                  className="space-y-1.5 pt-2 border-t border-slate-800"
                >
                  <div className="flex items-center justify-between text-[11px] font-medium text-slate-300">
                    <span>Add CAD Part</span>
                    <span className="font-mono-tabular text-[10px] text-sky-300">
                      {activeModel.parts.length} parts
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {CAD_COMPONENT_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        data-testid={`cad-add-${tpl.id}`}
                        onClick={() => onAddComponent(tpl.id)}
                        className="inline-flex items-center gap-1 px-2 py-1.5 rounded text-[11px] font-medium bg-slate-900 border border-slate-800 text-slate-200 hover:border-sky-400/60 hover:text-sky-200 transition-colors cursor-pointer truncate"
                      >
                        <Plus className="w-3 h-3 text-sky-400 shrink-0" aria-hidden="true" />
                        <span className="truncate">{tpl.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Export CAD Assembly for Blender & 3D AI Pipeline */}
                <div
                  data-testid="cad-export-section"
                  className="space-y-2 pt-2 border-t border-slate-800"
                >
                  <div className="flex items-center justify-between text-[11px] font-medium text-slate-400">
                    <span>Export & 3D AI Tools</span>
                    <button
                      type="button"
                      data-testid="ai-3d-pipeline-toggle"
                      aria-expanded={showPipelineTools}
                      onClick={() => setShowPipelineTools((v) => !v)}
                      className="text-[10px] text-sky-300 hover:text-sky-200 cursor-pointer"
                    >
                      {showPipelineTools ? 'Hide Pipeline' : '3D AI Pipeline'}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      data-testid="export-glb-btn"
                      onClick={() => onExportModel('glb')}
                      className="inline-flex items-center justify-center gap-1 py-1.5 rounded text-xs font-semibold bg-sky-500/20 border border-sky-400/40 text-sky-200 hover:bg-sky-500/30 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>.GLB</span>
                    </button>
                    <button
                      type="button"
                      data-testid="export-obj-btn"
                      onClick={() => onExportModel('obj')}
                      className="inline-flex items-center justify-center gap-1 py-1.5 rounded text-xs font-semibold bg-slate-900 border border-slate-700 text-slate-200 hover:border-sky-400/50 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>.OBJ</span>
                    </button>
                  </div>

                  {/* Unirig Auto-Rig Skeleton & Dreamloom Render File Check */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      data-testid="unirig-skeleton-toggle"
                      aria-pressed={rigSkeletonEnabled}
                      onClick={onToggleRigSkeleton}
                      className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded text-[10.5px] font-semibold border transition-colors cursor-pointer truncate ${
                        rigSkeletonEnabled
                          ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-sky-400/50'
                      }`}
                    >
                      <Network className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">
                        {rigSkeletonEnabled ? 'Unirig: On' : 'Auto-Rig'}
                      </span>
                    </button>
                    <button
                      type="button"
                      data-testid="dreamloom-audit-btn"
                      onClick={onAutoFixRenderIssues}
                      className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded text-[10.5px] font-semibold border transition-colors cursor-pointer truncate ${
                        renderAudit.issueCount > 0
                          ? 'bg-rose-500/20 border-rose-400/60 text-rose-200 hover:bg-rose-500/30'
                          : 'bg-slate-900 border-slate-800 text-emerald-300 hover:border-emerald-400/50'
                      }`}
                    >
                      <ShieldCheck className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">
                        {renderAudit.issueCount > 0
                          ? `Fix ${renderAudit.issueCount} Issues`
                          : 'Render OK'}
                      </span>
                    </button>
                  </div>

                  {showPipelineTools && (
                    <div
                      data-testid="ai-3d-pipeline-section"
                      className="space-y-1.5 pt-1.5 border-t border-slate-800/80 text-[10.5px]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-300">
                          <strong className="text-sky-200 font-medium">Blender MCP</strong> · Requirements to 3D
                        </span>
                        <button
                          type="button"
                          onClick={() => onTabChange('models')}
                          className="text-sky-300 hover:underline cursor-pointer shrink-0"
                        >
                          Open
                        </button>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-300">
                          <strong className="text-sky-200 font-medium">Blender Skill</strong> · Step-by-step CAD
                        </span>
                        <button
                          type="button"
                          onClick={() => onExportModel('glb')}
                          className="text-sky-300 hover:underline cursor-pointer shrink-0"
                        >
                          Export
                        </button>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-300">
                          <strong className="text-sky-200 font-medium">Kuang 3D</strong> · Image to 3D model
                        </span>
                        <button
                          type="button"
                          onClick={() => onTabChange('models')}
                          className="text-sky-300 hover:underline cursor-pointer shrink-0"
                        >
                          Lens
                        </button>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-300">
                          <strong className="text-sky-200 font-medium">Unirig</strong> · Auto-add 3D skeleton
                        </span>
                        <button
                          type="button"
                          onClick={onToggleRigSkeleton}
                          className="text-amber-300 hover:underline cursor-pointer shrink-0"
                        >
                          {rigSkeletonEnabled ? 'Hide' : 'Rig'}
                        </button>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-300">
                          <strong className="text-sky-200 font-medium">Dreamloom</strong> · Fix render mistakes
                        </span>
                        <button
                          type="button"
                          onClick={onAutoFixRenderIssues}
                          className="text-emerald-300 hover:underline cursor-pointer shrink-0"
                        >
                          Check
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: COMPONENT SIMULATION (FEA), ENGINEERING SIMULATIONS, ACTIONS & WEAR HUD */}
            {activeTab === 'actions' && (
              <div className="space-y-3">
                {/* Component Simulation — Real-Time FEA Structural Stress & Heat-Map */}
                <div data-testid="component-sim-panel" className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-amber-300 flex items-center gap-1">
                      <Gauge className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Component Simulation</span>
                    </span>
                    {componentStress.enabled && (
                      <span
                        data-testid="component-sim-status"
                        className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono-tabular font-semibold border ${
                          stressReport.overallStatus === 'CRITICAL'
                            ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                            : stressReport.overallStatus === 'CAUTION'
                              ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                              : 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                        }`}
                      >
                        {stressReport.overallStatus}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    data-testid="component-sim-toggle"
                    aria-pressed={componentStress.enabled}
                    onClick={() =>
                      onUpdateComponentStress({ enabled: !componentStress.enabled })
                    }
                    className={`w-full inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                      componentStress.enabled
                        ? 'bg-amber-500 text-slate-950 border-amber-400 hover:bg-amber-400'
                        : 'bg-slate-900 border-amber-500/45 text-amber-200 hover:bg-amber-500/15'
                    }`}
                  >
                    <Gauge className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {componentStress.enabled
                        ? 'Stress Heat-Map: Active'
                        : 'Run Stress Heat-Map'}
                    </span>
                  </button>

                  {componentStress.enabled && (
                    <div
                      data-testid="component-sim-details"
                      className="p-2.5 rounded-md bg-slate-900/95 border border-amber-400/35 space-y-2.5"
                    >
                      {/* Physical Load Case Selector */}
                      <div className="grid grid-cols-3 gap-1">
                        {STRESS_LOAD_OPTIONS.map((opt) => {
                          const active = componentStress.loadType === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              data-testid={`stress-load-${opt.id}`}
                              aria-pressed={active}
                              onClick={() =>
                                onUpdateComponentStress({ loadType: opt.id })
                              }
                              className={`py-1 px-1.5 rounded text-[10px] font-semibold border transition-colors cursor-pointer truncate ${
                                active
                                  ? 'bg-sky-500 text-slate-950 border-sky-400'
                                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-sky-400/50'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>

                      {/* Applied Physical Force Slider (kN) */}
                      <div className="space-y-0.5">
                        <div className="flex items-center justify-between text-[10px]">
                          <label htmlFor="stress-force-slider" className="text-slate-400">
                            Applied Load
                          </label>
                          <span className="font-mono-tabular text-amber-300 font-semibold">
                            {Math.round(componentStress.loadForceKn)} kN
                          </span>
                        </div>
                        <input
                          id="stress-force-slider"
                          data-testid="stress-force-slider"
                          type="range"
                          min={5}
                          max={250}
                          value={Math.round(componentStress.loadForceKn)}
                          onChange={(e) =>
                            onUpdateComponentStress({
                              loadForceKn: Number(e.target.value),
                            })
                          }
                          className="holo-range w-full"
                        />
                      </div>

                      {/* Overlay Layer Toggles */}
                      <div className="grid grid-cols-2 gap-1">
                        <button
                          type="button"
                          data-testid="stress-heatmap-toggle"
                          aria-pressed={componentStress.showHeatmapOverlay}
                          onClick={() =>
                            onUpdateComponentStress({
                              showHeatmapOverlay: !componentStress.showHeatmapOverlay,
                            })
                          }
                          className={`py-1 rounded text-[10px] font-semibold border cursor-pointer ${
                            componentStress.showHeatmapOverlay
                              ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                              : 'bg-slate-950 border-slate-800 text-slate-400'
                          }`}
                        >
                          Heat-Map: {componentStress.showHeatmapOverlay ? 'On' : 'Off'}
                        </button>
                        <button
                          type="button"
                          data-testid="stress-markers-toggle"
                          aria-pressed={componentStress.showWeakPointMarkers}
                          onClick={() =>
                            onUpdateComponentStress({
                              showWeakPointMarkers: !componentStress.showWeakPointMarkers,
                            })
                          }
                          className={`py-1 rounded text-[10px] font-semibold border cursor-pointer ${
                            componentStress.showWeakPointMarkers
                              ? 'bg-rose-500/20 border-rose-400/60 text-rose-200'
                              : 'bg-slate-950 border-slate-800 text-slate-400'
                          }`}
                        >
                          3D Markers: {componentStress.showWeakPointMarkers ? 'On' : 'Off'}
                        </button>
                      </div>

                      {/* 6-Stop Scientific FEA Stress Spectrum Bar */}
                      <div className="space-y-1">
                        <div
                          className="h-2 w-full rounded-sm border border-slate-700"
                          style={{
                            background:
                              'linear-gradient(90deg, #1d4ed8 0%, #06b6d4 22%, #10b981 44%, #facc15 66%, #f97316 84%, #ef4444 100%)',
                          }}
                        />
                        <div className="flex items-center justify-between text-[9.5px] font-mono-tabular text-slate-400">
                          <span>0 MPa</span>
                          <span>{Math.round(stressReport.peakStressMpa * 0.5)} MPa</span>
                          <span className="text-rose-300 font-semibold">
                            {stressReport.peakStressMpa} MPa
                          </span>
                        </div>
                      </div>

                      {/* Peak Von Mises Stress & Minimum Safety Factor */}
                      <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono-tabular">
                        <div className="px-2 py-1 rounded bg-slate-950 border border-slate-800">
                          <div className="text-slate-500">Peak Stress</div>
                          <div className="text-amber-300 font-semibold">
                            {stressReport.peakStressMpa} MPa
                          </div>
                        </div>
                        <div className="px-2 py-1 rounded bg-slate-950 border border-slate-800">
                          <div className="text-slate-500">Min Safety</div>
                          <div
                            className={`font-semibold ${
                              stressReport.minSafetyFactor < 1.15
                                ? 'text-rose-400'
                                : stressReport.minSafetyFactor < 1.75
                                  ? 'text-amber-300'
                                  : 'text-emerald-300'
                            }`}
                          >
                            {stressReport.minSafetyFactor.toFixed(2)}× FoS
                          </div>
                        </div>
                      </div>

                      {/* Identified Structural Weak Points (Clickable to Focus & Reinforce) */}
                      <div data-testid="weak-points-list" className="space-y-1 pt-1 border-t border-slate-800">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="font-semibold text-rose-300 flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                            <span>Weak Points ({stressReport.weakPoints.length})</span>
                          </span>
                          <span className="text-[9.5px] text-slate-500">Click to inspect</span>
                        </div>
                        {stressReport.weakPoints.length === 0 ? (
                          <div className="text-[10px] text-emerald-300 font-mono-tabular py-1">
                            All components within safe yield margin.
                          </div>
                        ) : (
                          <div className="space-y-1">
                            {stressReport.weakPoints.slice(0, 4).map((wp) => {
                              const isSel = wp.partId === selectedPartId;
                              return (
                                <button
                                  key={wp.partId}
                                  type="button"
                                  data-testid={`weak-point-${wp.partId}`}
                                  onClick={() => onSelectPart(wp.partId)}
                                  className={`w-full text-left px-2 py-1.5 rounded border transition-colors cursor-pointer ${
                                    isSel
                                      ? 'bg-sky-500/20 border-sky-400'
                                      : 'bg-slate-950/90 border-slate-800 hover:border-rose-400/60'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-1.5">
                                    <span className="inline-flex items-center gap-1.5 min-w-0">
                                      <span
                                        className="w-2 h-2 rounded-sm shrink-0"
                                        style={{ backgroundColor: wp.heatmapHex }}
                                      />
                                      <span className="text-[10.5px] font-semibold text-slate-100 truncate">
                                        {wp.partName}
                                      </span>
                                    </span>
                                    <span className="font-mono-tabular text-[10px] text-rose-300 shrink-0">
                                      {wp.vonMisesMpa} MPa
                                    </span>
                                  </div>
                                  <div className="flex items-center justify-between gap-1 mt-0.5 text-[9.5px] text-slate-400">
                                    <span className="truncate">{wp.weakPointReason}</span>
                                    <span className="font-mono-tabular text-amber-300 shrink-0">
                                      FoS {wp.safetyFactor.toFixed(2)}
                                    </span>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Real-Time Engineering Simulations */}
                <div data-testid="simulation-controls" className="space-y-2 pt-2 border-t border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-sky-300 flex items-center gap-1">
                      <Activity className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Simulations</span>
                    </span>
                    {simulationConfig.mode !== 'none' && (
                      <button
                        type="button"
                        data-testid="sim-stop-btn"
                        onClick={() => onUpdateSimulation({ mode: 'none' })}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-rose-500/20 border border-rose-400/50 text-rose-200 hover:bg-rose-500/30 cursor-pointer"
                      >
                        <Square className="w-2.5 h-2.5" aria-hidden="true" />
                        <span>Stop</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'city_drive' as SimulationMode, label: 'City Drive', icon: Car, testId: 'sim-city-drive' },
                        { id: 'airflow' as SimulationMode, label: 'Airflow CFD', icon: Wind, testId: 'sim-airflow' },
                        { id: 'damage_test' as SimulationMode, label: 'High-Speed', icon: Flame, testId: 'sim-damage-test' },
                        { id: 'chip_test' as SimulationMode, label: 'Chip Test', icon: CircuitBoard, testId: 'sim-chip-test' },
                      ] as const
                    ).map(({ id, label, icon: Icon, testId }) => {
                      const active = simulationConfig.mode === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          data-testid={testId}
                          aria-pressed={active}
                          onClick={() =>
                            onUpdateSimulation({
                              mode: active ? 'none' : id,
                              ...(id === 'damage_test' && simulationConfig.speedKmh < 240
                                ? { speedKmh: 310, stressLevel: 0.85 }
                                : {}),
                            })
                          }
                          className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                            active
                              ? id === 'damage_test'
                                ? 'bg-rose-500 text-slate-950 border-rose-400'
                                : 'bg-sky-500 text-slate-950 border-sky-400'
                              : 'bg-slate-900 border-slate-800 text-slate-200 hover:border-sky-400/50'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">{label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Glowing FLIR Thermal Analysis Shader Overlay Toggle (High-Speed Mode) */}
                  <button
                    type="button"
                    data-testid="thermal-analysis-toggle"
                    aria-pressed={thermalReport.active}
                    onClick={() => {
                      const nextEnabled = !thermalReport.active;
                      onUpdateSimulation({
                        thermalOverlay: nextEnabled,
                        ...(nextEnabled
                          ? {
                              mode: 'damage_test',
                              speedKmh: Math.max(simulationConfig.speedKmh, 310),
                              stressLevel: Math.max(simulationConfig.stressLevel, 0.85),
                            }
                          : {}),
                      });
                    }}
                    className={`w-full inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                      thermalReport.active
                        ? 'bg-orange-500 text-slate-950 border-orange-300 hover:bg-orange-400'
                        : 'bg-slate-900 border-orange-500/45 text-orange-200 hover:bg-orange-500/15'
                    }`}
                  >
                    <Thermometer className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {thermalReport.active
                        ? 'Thermal Analysis: Active'
                        : 'Thermal Analysis Overlay'}
                    </span>
                  </button>

                  {simulationConfig.mode !== 'none' && (
                    <div
                      data-testid="simulation-telemetry"
                      className="p-2.5 rounded-md bg-slate-900/95 border border-sky-400/30 space-y-2"
                    >
                      <div className="text-[11px] font-semibold text-sky-200 truncate">
                        {simTelemetry.headline}
                      </div>

                      {simulationConfig.mode === 'chip_test' ? (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[10px]">
                            <label htmlFor="sim-load-slider" className="text-slate-400">
                              Circuit Load
                            </label>
                            <span className="font-mono-tabular text-sky-300">
                              {Math.round(simulationConfig.circuitLoad * 100)}%
                            </span>
                          </div>
                          <input
                            id="sim-load-slider"
                            data-testid="sim-load-slider"
                            type="range"
                            min={10}
                            max={100}
                            value={Math.round(simulationConfig.circuitLoad * 100)}
                            onChange={(e) =>
                              onUpdateSimulation({
                                circuitLoad: Number(e.target.value) / 100,
                              })
                            }
                            className="holo-range w-full"
                          />
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          <div className="space-y-0.5">
                            <div className="flex items-center justify-between text-[10px]">
                              <label htmlFor="sim-speed-slider" className="text-slate-400">
                                Speed
                              </label>
                              <span className="font-mono-tabular text-sky-300">
                                {Math.round(simulationConfig.speedKmh)} km/h
                              </span>
                            </div>
                            <input
                              id="sim-speed-slider"
                              data-testid="sim-speed-slider"
                              type="range"
                              min={0}
                              max={360}
                              value={Math.round(simulationConfig.speedKmh)}
                              onChange={(e) =>
                                onUpdateSimulation({ speedKmh: Number(e.target.value) })
                              }
                              className="holo-range w-full"
                            />
                          </div>
                          {simulationConfig.mode === 'damage_test' && (
                            <div className="space-y-0.5">
                              <div className="flex items-center justify-between text-[10px]">
                                <label htmlFor="sim-stress-slider" className="text-slate-400">
                                  Impact Load
                                </label>
                                <span className="font-mono-tabular text-rose-300">
                                  {Math.round(simulationConfig.stressLevel * 100)}%
                                </span>
                              </div>
                              <input
                                id="sim-stress-slider"
                                type="range"
                                min={10}
                                max={100}
                                value={Math.round(simulationConfig.stressLevel * 100)}
                                onChange={(e) =>
                                  onUpdateSimulation({
                                    stressLevel: Number(e.target.value) / 100,
                                  })
                                }
                                className="holo-range w-full"
                              />
                            </div>
                          )}
                        </div>
                      )}

                      {/* Live Telemetry Metrics Grid */}
                      <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono-tabular">
                        {simulationConfig.mode === 'city_drive' && (
                          <>
                            <div className="px-2 py-1 rounded bg-slate-950 border border-slate-800">
                              <div className="text-slate-500">Gear / RPM</div>
                              <div className="text-sky-200 font-semibold">
                                G{simTelemetry.gear} · {simTelemetry.rpm}
                              </div>
                            </div>
                            <div className="px-2 py-1 rounded bg-slate-950 border border-slate-800">
                              <div className="text-slate-500">Downforce</div>
                              <div className="text-emerald-300 font-semibold">
                                {simTelemetry.downforceN} N
                              </div>
                            </div>
                          </>
                        )}
                        {simulationConfig.mode === 'airflow' && (
                          <>
                            <div className="px-2 py-1 rounded bg-slate-950 border border-slate-800">
                              <div className="text-slate-500">Drag Force</div>
                              <div className="text-amber-300 font-semibold">
                                {simTelemetry.dragForceN} N
                              </div>
                            </div>
                            <div className="px-2 py-1 rounded bg-slate-950 border border-slate-800">
                              <div className="text-slate-500">Downforce</div>
                              <div className="text-sky-300 font-semibold">
                                {simTelemetry.downforceN} N
                              </div>
                            </div>
                          </>
                        )}
                        {simulationConfig.mode === 'damage_test' && (
                          <>
                            <div className="px-2 py-1 rounded bg-slate-950 border border-slate-800">
                              <div className="text-slate-500">Integrity</div>
                              <div
                                className={`font-semibold ${
                                  simTelemetry.structuralIntegrityPct < 60
                                    ? 'text-rose-400'
                                    : 'text-amber-300'
                                }`}
                              >
                                {simTelemetry.structuralIntegrityPct}%
                              </div>
                            </div>
                            <div className="px-2 py-1 rounded bg-slate-950 border border-slate-800">
                              <div className="text-slate-500">Peak Temp</div>
                              <div className="text-rose-300 font-semibold">
                                {thermalReport.active ? thermalReport.peakTempC : simTelemetry.peakTempC}°C
                              </div>
                            </div>
                          </>
                        )}
                        {simulationConfig.mode === 'chip_test' && (
                          <>
                            <div className="px-2 py-1 rounded bg-slate-950 border border-slate-800">
                              <div className="text-slate-500">Clock / Bus</div>
                              <div className="text-sky-300 font-semibold">
                                {simTelemetry.processorClockGhz} GHz · {simTelemetry.busVoltageV}V
                              </div>
                            </div>
                            <div className="px-2 py-1 rounded bg-slate-950 border border-slate-800">
                              <div className="text-slate-500">Power / Sig</div>
                              <div className="text-emerald-300 font-semibold">
                                {simTelemetry.powerDrawW}W · {simTelemetry.signalIntegrityPct}%
                              </div>
                            </div>
                          </>
                        )}
                      </div>

                      {simulationConfig.mode === 'chip_test' && (
                        <div className="text-[10px] text-slate-400 font-mono-tabular">
                          Active Signal Buses: {simTelemetry.circuitLinks.length} links verified
                        </div>
                      )}

                      {thermalReport.active && (
                        <div
                          data-testid="thermal-analysis-panel"
                          className="space-y-2 pt-2 border-t border-orange-400/30"
                        >
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="font-semibold text-orange-300">
                              Thermal Dissipation
                            </span>
                            <span
                              data-testid="thermal-status-label"
                              className={`font-mono-tabular font-semibold ${
                                thermalReport.thermalStatus === 'CRITICAL'
                                  ? 'text-rose-300'
                                  : thermalReport.thermalStatus === 'ELEVATED'
                                    ? 'text-amber-300'
                                    : 'text-sky-300'
                              }`}
                            >
                              {thermalReport.thermalStatus}
                            </span>
                          </div>

                          {/* 6-Stop FLIR Ironbow Thermal Spectrum */}
                          <div className="space-y-0.5">
                            <div
                              className="h-2 w-full rounded-sm border border-slate-700"
                              style={{
                                background:
                                  'linear-gradient(90deg, #0d0f3d 0%, #520d8f 20%, #c71742 42%, #fa6b0a 65%, #ffdb2e 86%, #fffceb 100%)',
                              }}
                            />
                            <div className="flex items-center justify-between text-[9.5px] font-mono-tabular text-slate-400">
                              <span>{thermalReport.ambientTempC}°C</span>
                              <span>{thermalReport.avgTempC}°C avg</span>
                              <span
                                data-testid="thermal-peak-temp"
                                className="text-amber-200 font-semibold"
                              >
                                {thermalReport.peakTempC}°C
                              </span>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono-tabular">
                            <div className="px-2 py-1 rounded bg-slate-950 border border-slate-800">
                              <div className="text-slate-500">Dissipation</div>
                              <div
                                data-testid="thermal-dissipation-w"
                                className="text-orange-300 font-semibold"
                              >
                                {thermalReport.totalDissipationW} W
                              </div>
                            </div>
                            <div className="px-2 py-1 rounded bg-slate-950 border border-slate-800">
                              <div className="text-slate-500">Cooling Eff</div>
                              <div className="text-sky-300 font-semibold">
                                {thermalReport.coolingEfficiencyPct}%
                              </div>
                            </div>
                          </div>

                          {thermalReport.hotspots.length > 0 && (
                            <div
                              data-testid="thermal-hotspots-list"
                              className="space-y-1 pt-1 border-t border-slate-800"
                            >
                              <div className="flex items-center justify-between text-[10px] text-slate-400">
                                <span className="font-semibold text-orange-200">
                                  Hot Spots ({thermalReport.hotspots.length})
                                </span>
                                <span className="text-[9.5px] text-slate-500">
                                  Click to inspect
                                </span>
                              </div>
                              {thermalReport.hotspots.map((spot) => {
                                const isSel = spot.partId === selectedPartId;
                                return (
                                  <button
                                    key={spot.partId}
                                    type="button"
                                    data-testid={`thermal-hotspot-${spot.partId}`}
                                    onClick={() => onSelectPart(spot.partId)}
                                    className={`w-full flex items-center justify-between gap-1.5 px-2 py-1 rounded border text-left transition-colors cursor-pointer ${
                                      isSel
                                        ? 'bg-orange-500/20 border-orange-400'
                                        : 'bg-slate-950/90 border-slate-800 hover:border-orange-400/60'
                                    }`}
                                  >
                                    <span className="inline-flex items-center gap-1.5 min-w-0">
                                      <span
                                        className="w-2 h-2 rounded-sm shrink-0"
                                        style={{ backgroundColor: spot.colorHex }}
                                      />
                                      <span className="text-[10.5px] text-slate-100 truncate">
                                        {spot.partName}
                                      </span>
                                    </span>
                                    <span className="font-mono-tabular text-[10px] text-amber-200 shrink-0">
                                      {spot.temperatureC}°C · {Math.round(spot.heatFluxW)}W
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}

                      {simTelemetry.failureWarning && (
                        <div className="px-2 py-1 rounded bg-rose-500/15 border border-rose-400/40 text-[10px] text-rose-200 leading-snug">
                          {simTelemetry.failureWarning}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Standard Animation Modes */}
                <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-800">
                  {(
                    [
                      { id: 'idle', label: 'Idle', icon: RotateCcw },
                      { id: 'activate', label: 'Activate', icon: Play },
                      { id: 'scan', label: 'Scan', icon: ScanLine },
                      { id: 'assembly', label: 'Cycle', icon: Layers },
                    ] as const
                  ).map(({ id, label, icon: Icon }) => {
                    const active = activeAction === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onActionChange(id)}
                        className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-medium border cursor-pointer ${
                          active
                            ? 'bg-sky-500 text-slate-950 border-sky-400'
                            : 'bg-slate-900 border-slate-800 text-slate-200 hover:border-slate-600'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-1.5 pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    aria-pressed={wearMode}
                    onClick={onToggleWearMode}
                    className={`w-full inline-flex items-center justify-center gap-2 py-2 rounded-md text-xs font-semibold border cursor-pointer ${
                      wearMode
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : 'bg-slate-900 border-amber-500/40 text-amber-200 hover:bg-amber-500/15'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Wear HUD</span>
                  </button>

                  <button
                    type="button"
                    data-testid="left-hud-tamil-gesture-toggle"
                    aria-pressed={gestureVoiceFeedbackEnabled}
                    onClick={() => onToggleGestureVoiceFeedback?.()}
                    className={`w-full inline-flex items-center justify-center gap-2 py-2 rounded-md text-xs font-semibold border cursor-pointer ${
                      gestureVoiceFeedbackEnabled
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {gestureVoiceFeedbackEnabled ? (
                      <Volume2 className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
                    ) : (
                      <VolumeX className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                    )}
                    <span>
                      {gestureVoiceFeedbackEnabled
                        ? 'Tamil Gesture Voice: ON'
                        : 'Tamil Gesture Voice: OFF'}
                    </span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={gravityPhysics}
                    onClick={onToggleGravityPhysics}
                    className={`w-full inline-flex items-center justify-center gap-2 py-2 rounded-md text-xs font-semibold border cursor-pointer ${
                      gravityPhysics
                        ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                        : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-sky-400/50'
                    }`}
                  >
                    <Orbit className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{gravityPhysics ? 'Gravity Physics: On' : 'Gravity Physics'}</span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={sculptMode}
                    onClick={onToggleSculptMode}
                    className={`w-full inline-flex items-center justify-center gap-2 py-2 rounded-md text-xs font-medium border cursor-pointer ${
                      sculptMode
                        ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                        : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <Hand className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>2-Hand Create</span>
                  </button>

                  <button
                    type="button"
                    onClick={onResetCamera}
                    className="w-full py-2 rounded-md text-xs text-slate-300 bg-slate-900 border border-slate-800 hover:bg-slate-800 cursor-pointer"
                  >
                    Reset View
                  </button>
                </div>

                {/* Compact Gesture Legend */}
                <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 space-y-1 font-mono-tabular">
                  {gravityPhysics ? (
                    <>
                      <div>Palm: Push Drifting Parts</div>
                      <div>Pinch: Pull Parts Closer</div>
                      <div>Fist: Gravity Well</div>
                      <div>2 Hands: Dual Force Field</div>
                    </>
                  ) : (
                    <>
                      <div>Palm: Orbit</div>
                      <div>Pinch: Click & Drag Part</div>
                      <div>2 Hands: Explode / Create</div>
                      <div>Fist: Trigger Action</div>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* TAB 5: LAB GALLERY (CAPTURED REFERENCE VIEWS & SYNC TO AR) */}
            {activeTab === 'gallery' && (
              <div data-testid="lab-gallery" className="space-y-2.5">
                <button
                  type="button"
                  onClick={onSyncCurrentToAr}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-md text-xs font-semibold bg-sky-500 text-slate-950 hover:bg-sky-400 transition-colors cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sync to AR</span>
                </button>

                {gallery.length === 0 ? (
                  <div className="py-6 text-center space-y-2">
                    <Camera className="w-6 h-6 text-slate-600 mx-auto" aria-hidden="true" />
                    <div className="text-xs text-slate-400">No captures yet.</div>
                    <div className="text-[11px] text-slate-500">
                      Select a part and click Capture View.
                    </div>
                  </div>
                ) : (
                  gallery.map((snap) => (
                    <div
                      key={snap.id}
                      data-testid="gallery-card"
                      className="rounded-md overflow-hidden bg-slate-900 border border-slate-800"
                    >
                      <img
                        src={snap.imageDataUrl}
                        alt={`${snap.partName} reference view`}
                        className="w-full aspect-video object-cover bg-[#050a14]"
                      />
                      <div className="p-2 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-slate-100 truncate">
                            {snap.partName}
                          </span>
                          <span className="font-mono-tabular text-[10px] text-sky-300 shrink-0">
                            {Math.round(snap.explodeLevel * 100)}%
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onRestoreSnapshot(snap)}
                            className="flex-1 py-1 rounded text-[11px] font-semibold bg-sky-500/20 text-sky-200 border border-sky-400/35 hover:bg-sky-500/30 cursor-pointer"
                          >
                            Restore
                          </button>
                          <button
                            type="button"
                            onClick={() => onSyncSnapshotToAr(snap)}
                            aria-label={`Sync ${snap.partName} to AR`}
                            className="inline-flex items-center justify-center gap-1 px-2 py-1 rounded text-[11px] font-semibold bg-amber-500/20 text-amber-200 border border-amber-400/35 hover:bg-amber-500/30 cursor-pointer shrink-0"
                          >
                            <QrCode className="w-3 h-3" aria-hidden="true" />
                            <span>AR</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSnapshot(snap.id)}
                            aria-label={`Delete ${snap.partName} capture`}
                            className="p-1.5 rounded text-slate-400 hover:text-rose-300 hover:bg-slate-800 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB 6: D3 COMPLEXITY & ASSEMBLY ANALYTICS DASHBOARD */}
            {activeTab === 'analytics' && (
              <AnalyticsDashboard
                analytics={analytics}
                onSelectModel={onSelectModelById}
              />
            )}
            </div>
          </div>
        </>
      )}
    </aside>
  );
}
