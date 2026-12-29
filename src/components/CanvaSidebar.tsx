import React, { useState } from 'react';
import {
  AppWindow,
  Brush,
  ChevronLeft,
  Copy,
  Film,
  FolderKanban,
  Image as ImageIcon,
  LayoutTemplate,
  Lock,
  Mic,
  MicOff,
  Music,
  Palette,
  Pause,
  Play,
  Plus,
  RotateCw,
  Shapes,
  Sparkles,
  Trash2,
  Type,
  Unlock,
  Upload,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  BlueprintModel,
  DrawnObject3D,
  HandDrawPrimitiveType,
  LocalSavedModelEntry,
  ModularAssemblyKind,
  StudioBackgroundConfig,
  StudioBackgroundPreset,
} from '../types/hololab';
import {
  CANVA_AI_EDITING_TOOLS,
  CANVA_ANIMATIONS_LIST,
  CANVA_BRAND_PALETTE,
  CANVA_ELEMENTS_LIST,
  CANVA_FONT_FAMILIES,
  CANVA_LAYER_OBJECT_TOOLS,
  CANVA_SIDEBAR_SECTIONS,
  CANVA_VIDEO_EDITING_TOOLS,
  applyCanvaTextTransform,
  ensureGoogleFontLoaded,
  type CanvaImageGradeState,
  type CanvaSidebarId,
  type CanvaTextStyleState,
} from '../utils/canvaStudioCatalog';
import { STUDIO_BACKGROUND_OPTIONS } from '../utils/unifiedStudioLogic';
import { UNIFIED_CREATE_ITEMS } from '../utils/blenderStudioToolsCatalog';
import { ElementShapeThumb } from './ElementShapeThumb';
import { AiPcbBuilderWidget, MegaLibraryBrowser } from './MegaLibraryBrowser';
import type {
  AiPcbBuildOutput,
  MegaAnimationPreset,
  MegaCatalogItem,
} from '../utils/megaStudioCatalogs';
import type { ProjectTabSummary } from './ProjectTabBar';

const RAIL_ICONS: Record<CanvaSidebarId, typeof LayoutTemplate> = {
  design: LayoutTemplate,
  elements: Shapes,
  text: Type,
  uploads: Upload,
  photos: ImageIcon,
  videos: Film,
  audio: Music,
  background: Palette,
  draw: Brush,
  projects: FolderKanban,
  apps: AppWindow,
  ai: Sparkles,
};

export interface CanvaSidebarProps {
  activeSection: CanvaSidebarId;
  drawerOpen: boolean;
  onSelectSection: (section: CanvaSidebarId) => void;
  onCollapseDrawer: () => void;
  // Design / Templates
  presets: readonly BlueprintModel[];
  activeModelId: string;
  onSelectPreset: (id: string) => void;
  onQuickBuildModular: (kind: ModularAssemblyKind) => void;
  onNewBlankPage: () => void;
  // Elements & Shapes
  onSpawnShape: (shape: HandDrawPrimitiveType) => void;
  selectedObj: DrawnObject3D | null;
  drawnObjects: DrawnObject3D[];
  onSelectDrawn: (id: string) => void;
  onUpdateDrawn: (
    id: string,
    patch: Partial<
      Pick<
        DrawnObject3D,
        'color' | 'wireframe' | 'uniformScale' | 'rotation' | 'bendAngleDeg' | 'surfaceText' | 'surfaceTextColor' | 'finish' | 'position'
      >
    >
  ) => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onMergeSelected: () => void;
  onRotateSelectedByDeg: (deg: number) => void;
  onScaleSelectedByDelta: (delta: number) => void;
  onCenterSelected: () => void;
  // Text
  textStyle: CanvaTextStyleState;
  textOverlayVisible: boolean;
  onTextStyleChange: (patch: Partial<CanvaTextStyleState>) => void;
  onToggleTextOverlayVisible: () => void;
  onApplyTextToSelected3D: () => void;
  // Uploads
  onImport3DFile: () => void;
  onOpenImageTo3D: () => void;
  savedModels: readonly LocalSavedModelEntry[];
  onLoadSavedModel: (entry: LocalSavedModelEntry) => void;
  // Photos / Image Editing
  imageGrade: CanvaImageGradeState;
  onImageGradeChange: (patch: Partial<CanvaImageGradeState>) => void;
  onResetImageGrade: () => void;
  onActivateCrop: () => void;
  onToggleSoloCanvas: () => void;
  soloCanvas: boolean;
  // Videos
  isRecordingVideo: boolean;
  recordingSeconds: number;
  onToggleRecordVideo: () => void;
  animationsPlaying: boolean;
  onToggleAnimationsPlaying: () => void;
  onRunAutoAnimate: () => void;
  onSelectAnimationEffect: (animName: string) => void;
  // Audio / Voice
  gestureVoiceFeedbackEnabled: boolean;
  onToggleGestureVoiceFeedback: () => void;
  voiceAutoSpeakEnabled: boolean;
  onToggleVoiceAutoSpeak: () => void;
  voiceConnected: boolean;
  onToggleVoice: () => void;
  onReplayVoice: () => void;
  lastVoiceReply: string;
  // Background
  studioBackground: StudioBackgroundConfig;
  liveCameraBg: boolean;
  onSelectBackgroundPreset: (preset: StudioBackgroundPreset) => void;
  onApplyCustomBackgroundPrompt: (prompt: string) => void;
  onToggleLiveCameraBg: () => void;
  // Draw
  drawColor: string;
  onDrawColorChange: (hex: string) => void;
  lineRadius: number;
  onLineRadiusChange: (r: number) => void;
  onActivateDrawTool: () => void;
  onActivateHandTool: () => void;
  onOpenHandDrawStudio: () => void;
  psDockVisible: boolean;
  onTogglePsDock: () => void;
  // Projects / Pages
  projectTabs: readonly ProjectTabSummary[];
  activeProjectTabId: string;
  onSelectProjectTab: (id: string) => void;
  onCloseProjectTab: (id: string) => void;
  lockedIds: Set<string>;
  onToggleLockObject: (id: string) => void;
  // Apps
  onOpenBlenderStudio: () => void;
  onOpenScripting: () => void;
  onOpenQuickEdit: () => void;
  onOpenEceLab: () => void;
  onOpenCameraScanner: () => void;
  onOpenLive3DCreator: () => void;
  onOpenSemanticInspector: () => void;
  onOpenQrDownload: () => void;
  onToggleGameDrive: () => void;
  gameDriveActive: boolean;
  fourSideRotateEnabled: boolean;
  onToggleFourSideRotate: () => void;
  onToggleClassicLab: () => void;
  // AI Tools
  onRunAiPrompt: (prompt: string) => void;
  onOpenAiMcpHub: () => void;
  onRunNotice: (msg: string) => void;
  // 500+ Mega Catalogs, Color Merges, Code Builders, AI PCB & MCP Sync
  onSpawnMegaItem: (item: MegaCatalogItem) => void;
  onApplyMegaColor: (hex: string, label: string) => void;
  onApplyMegaColorMerge: (hexA: string, hexB: string, ratio: number, label: string) => void;
  onApplyMegaAnimation: (preset: MegaAnimationPreset) => void;
  onRunMegaCodeBuild: (code: string) => void;
  onBuildAiPcb: (built: AiPcbBuildOutput) => void;
  onSyncAllMcpApps: () => void;
  // Precision 3D & AI Reconstruction Tools inside Elements
  onSpawnPrecisionCar?: () => void;
  onSpawnPrecisionLorry?: () => void;
  onSpawnPrecisionHouse?: () => void;
  onToggleHouseRoof?: () => void;
  onAddFanInsideHouse?: () => void;
  onSpawnTextSquare?: () => void;
  onSpawnIronManSharp?: () => void;
  onOpenEdgeContourPipeline?: () => void;
  onRunAutoConnectSelected?: () => void;
  onRunAiSelfHeal?: () => void;
  onOpenBlenderPipeline?: () => void;
}

export const CanvaSidebar: React.FC<CanvaSidebarProps> = (props) => {
  const {
    activeSection,
    drawerOpen,
    onSelectSection,
    onCollapseDrawer,
  } = props;

  const [bgPrompt, setBgPrompt] = useState('');
  const [aiPrompt, setAiPrompt] = useState('');
  const [audioVolume, setAudioVolume] = useState(75);
  const [videoSpeed, setVideoSpeed] = useState(1.0);
  const [videoTrimPct, setVideoTrimPct] = useState(65);
  const [captionsOn, setCaptionsOn] = useState(true);
  const [selectedAnim, setSelectedAnim] = useState('Fade');
  const [copiedStyle, setCopiedStyle] = useState<{ color: string; wireframe?: boolean } | null>(null);
  const [megaElTab, setMegaElTab] = useState<'elements' | 'pcb' | 'ece' | 'social'>('elements');
  const [fontQuery, setFontQuery] = useState('');

  const sectionTitle =
    CANVA_SIDEBAR_SECTIONS.find((s) => s.id === activeSection)?.label ?? 'Design';

  const handleLayerTool = (toolId: string) => {
    const sel = props.selectedObj;
    switch (toolId) {
      case 'duplicate': props.onDuplicateSelected(); break;
      case 'delete': props.onDeleteSelected(); break;
      case 'group': props.onMergeSelected(); break;
      case 'align':
      case 'position': props.onCenterSelected(); break;
      case 'lock':
      case 'unlock':
        if (sel) props.onToggleLockObject(sel.id);
        break;
      case 'copy_style':
        if (sel) {
          setCopiedStyle({ color: sel.color, wireframe: sel.wireframe });
          props.onRunNotice(`Copied style from ${sel.name}.`);
        }
        break;
      case 'paste_style':
        if (sel && copiedStyle) {
          props.onUpdateDrawn(sel.id, copiedStyle);
          props.onRunNotice(`Applied copied style to ${sel.name}.`);
        }
        break;
      default:
        props.onRunNotice(`Applied layer action: ${toolId.replace('_', ' ')}.`);
    }
  };

  return (
    <aside
      data-testid="canva-sidebar"
      aria-label="Canva Design Sidebar"
      className="fixed left-0 top-[52px] bottom-0 z-30 flex select-none pointer-events-none"
    >
      {/* 1. Primary 68px Icon Rail (12 Sections) */}
      <nav
        aria-label="Canva Categories"
        className="w-[68px] h-full bg-[#0b0d14] border-r border-[#22273a] py-2 flex flex-col items-center gap-0.5 overflow-y-auto dock-scroll pointer-events-auto shrink-0"
      >
        {CANVA_SIDEBAR_SECTIONS.map((sec) => {
          const Icon = RAIL_ICONS[sec.id];
          const active = drawerOpen && activeSection === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              data-testid={`canva-rail-${sec.id}`}
              aria-pressed={active}
              onClick={() => onSelectSection(sec.id)}
              title={`${sec.label} — ${sec.subcomponents}`}
              className={`relative w-[56px] py-1.5 rounded-lg flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer shrink-0 ${
                active
                  ? 'bg-[#7c3aed]/20 text-white'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.05]'
              }`}
            >
              {active && (
                <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-[#8b5cf6]" />
              )}
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#c4b5fd]' : ''}`} />
              <span className="text-[9.5px] font-medium leading-none tracking-[-0.01em] whitespace-nowrap">
                {sec.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* 2. Expandable 304px Section Drawer */}
      {drawerOpen && (
        <div
          data-testid={`canva-drawer-${activeSection}`}
          className="w-[304px] max-w-[calc(100vw-68px)] h-full bg-[#111420] border-r border-[#22273a] flex flex-col pointer-events-auto overflow-hidden"
        >
          {/* Drawer Header */}
          <div className="h-11 px-3.5 border-b border-[#22273a] flex items-center justify-between shrink-0">
            <h2 className="text-[13px] font-semibold text-slate-100 truncate">
              {sectionTitle}
            </h2>
            <button
              type="button"
              aria-label="Collapse sidebar drawer"
              onClick={onCollapseDrawer}
              className="w-7 h-7 rounded-md text-slate-400 hover:text-white hover:bg-white/[0.08] inline-flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          {/* Drawer Content */}
          <div className="flex-1 min-h-0 overflow-y-auto dock-scroll p-3.5 space-y-4 text-xs">
            {/* ===== DESIGN (Templates & Layouts) ===== */}
            {activeSection === 'design' && (
              <>
                <button
                  type="button"
                  data-testid="canva-new-blank-template-btn"
                  onClick={props.onNewBlankPage}
                  className="w-full h-9 rounded-lg border border-dashed border-[#7c3aed]/60 bg-[#7c3aed]/12 hover:bg-[#7c3aed]/20 text-[#ddd6fe] text-[12px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Blank Design Page</span>
                </button>

                <div className="space-y-2">
                  <div className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                    3D Model Templates
                  </div>
                  <div className="space-y-1.5">
                    {props.presets.map((p) => {
                      const active = p.id === props.activeModelId;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => props.onSelectPreset(p.id)}
                          className={`w-full px-3 py-2 rounded-lg border text-left flex items-center justify-between gap-2 cursor-pointer ${
                            active
                              ? 'border-[#7c3aed]/60 bg-[#7c3aed]/18 text-white'
                              : 'border-[#252b40] bg-[#161a29] hover:border-[#7c3aed]/40 text-slate-200'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-[12px] font-medium truncate">{p.name}</div>
                            <div className="text-[10px] text-slate-400 font-mono-tabular">
                              {p.parts.length} parts · {p.category}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-[#22273a]">
                  <div className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                    Quick Multi-Part Builds
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['car', 'fan', 'door', 'house'] as ModularAssemblyKind[]).map((kind) => (
                      <button
                        key={kind}
                        type="button"
                        onClick={() => props.onQuickBuildModular(kind)}
                        className="h-9 rounded-lg border border-[#252b40] bg-[#161a29] hover:border-[#06b6d4]/60 text-[11.5px] font-medium capitalize text-slate-100 cursor-pointer"
                      >
                        Build {kind}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* ===== ELEMENTS (Precision 3D Tools + 20 Shapes + 10 Shape Editing Tools) ===== */}
            {activeSection === 'elements' && (
              <>
                {/* Precision 3D, Image→Edge & AI Self-Heal Tools */}
                <div className="space-y-1.5 pb-2.5 mb-2 border-b border-[#22273a]">
                  <div className="text-[10.5px] font-semibold uppercase tracking-wider text-emerald-300">
                    Precision 3D &amp; AI Reconstruction Tools
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {props.onSpawnPrecisionCar && (
                      <button
                        type="button"
                        data-testid="el-tool-car"
                        onClick={props.onSpawnPrecisionCar}
                        className="h-8 px-2 rounded-lg bg-[#161b2c] hover:bg-[#1f2740] border border-[#2a3350] hover:border-sky-400/60 text-[10.5px] font-medium text-slate-100 text-left truncate cursor-pointer"
                      >
                        Sports Car (Connected)
                      </button>
                    )}
                    {props.onSpawnPrecisionLorry && (
                      <button
                        type="button"
                        data-testid="el-tool-lorry"
                        onClick={props.onSpawnPrecisionLorry}
                        className="h-8 px-2 rounded-lg bg-[#161b2c] hover:bg-[#1f2740] border border-[#2a3350] hover:border-amber-400/60 text-[10.5px] font-medium text-slate-100 text-left truncate cursor-pointer"
                      >
                        Heavy Lorry (6-Wheel)
                      </button>
                    )}
                    {props.onSpawnPrecisionHouse && (
                      <button
                        type="button"
                        data-testid="el-tool-house"
                        onClick={props.onSpawnPrecisionHouse}
                        className="h-8 px-2 rounded-lg bg-[#161b2c] hover:bg-[#1f2740] border border-[#2a3350] hover:border-emerald-400/60 text-[10.5px] font-medium text-slate-100 text-left truncate cursor-pointer"
                      >
                        House + Interior Fan
                      </button>
                    )}
                    {props.onToggleHouseRoof && (
                      <button
                        type="button"
                        data-testid="el-tool-split-roof"
                        onClick={props.onToggleHouseRoof}
                        className="h-8 px-2 rounded-lg bg-[#161b2c] hover:bg-[#1f2740] border border-[#2a3350] hover:border-violet-400/60 text-[10.5px] font-medium text-violet-200 text-left truncate cursor-pointer"
                      >
                        Split / Close Roof
                      </button>
                    )}
                    {props.onAddFanInsideHouse && (
                      <button
                        type="button"
                        data-testid="el-tool-house-fan"
                        onClick={props.onAddFanInsideHouse}
                        className="h-8 px-2 rounded-lg bg-[#161b2c] hover:bg-[#1f2740] border border-[#2a3350] hover:border-cyan-400/60 text-[10.5px] font-medium text-cyan-200 text-left truncate cursor-pointer"
                      >
                        Set Fan Inside House
                      </button>
                    )}
                    {props.onSpawnTextSquare && (
                      <button
                        type="button"
                        data-testid="el-tool-text-square"
                        onClick={props.onSpawnTextSquare}
                        className="h-8 px-2 rounded-lg bg-[#161b2c] hover:bg-[#1f2740] border border-[#2a3350] hover:border-sky-400/60 text-[10.5px] font-medium text-sky-200 text-left truncate cursor-pointer"
                      >
                        Square + 3D Text
                      </button>
                    )}
                    {props.onSpawnIronManSharp && (
                      <button
                        type="button"
                        data-testid="el-tool-iron-man"
                        onClick={props.onSpawnIronManSharp}
                        className="h-8 px-2 rounded-lg bg-[#1d151b] hover:bg-[#2a1b24] border border-red-500/40 text-[10.5px] font-medium text-red-200 text-left truncate cursor-pointer"
                      >
                        Mark VI (Sharp Armor)
                      </button>
                    )}
                    {props.onOpenEdgeContourPipeline && (
                      <button
                        type="button"
                        data-testid="el-tool-edge-contour"
                        onClick={props.onOpenEdgeContourPipeline}
                        className="h-8 px-2 rounded-lg bg-[#17152b] hover:bg-[#231f42] border border-violet-400/50 text-[10.5px] font-medium text-violet-100 text-left truncate cursor-pointer"
                      >
                        Image→Edge 3D + Qwen
                      </button>
                    )}
                    {props.onRunAutoConnectSelected && (
                      <button
                        type="button"
                        data-testid="el-tool-auto-connect"
                        onClick={props.onRunAutoConnectSelected}
                        className="h-8 px-2 rounded-lg bg-[#121e26] hover:bg-[#182a35] border border-cyan-500/45 text-[10.5px] font-medium text-cyan-200 text-left truncate cursor-pointer"
                      >
                        Auto-Connect Parts
                      </button>
                    )}
                    {props.onRunAiSelfHeal && (
                      <button
                        type="button"
                        data-testid="el-tool-self-heal"
                        onClick={props.onRunAiSelfHeal}
                        className="h-8 px-2 rounded-lg bg-[#241c10] hover:bg-[#332715] border border-amber-400/50 text-[10.5px] font-medium text-amber-200 text-left truncate cursor-pointer"
                      >
                        AI Self-Heal Rebuild
                      </button>
                    )}
                    {props.onOpenBlenderPipeline && (
                      <button
                        type="button"
                        data-testid="el-tool-blender-pipeline"
                        onClick={props.onOpenBlenderPipeline}
                        className="col-span-2 h-8 px-2 rounded-lg bg-[#162030] hover:bg-[#1e2d45] border border-sky-400/55 text-[10.5px] font-semibold text-sky-100 text-center truncate cursor-pointer"
                      >
                        AI→Blender 5-Phase Pipeline (S-S-M-P-C)
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-[10.5px] font-semibold uppercase tracking-wider text-sky-300">
                    Unified Create — Meshes &amp; Lines ({UNIFIED_CREATE_ITEMS.length})
                  </div>
                  {(['Meshes', 'Lines & Curves', 'Scene Objects'] as const).map((group) => (
                    <div key={group} className="space-y-1">
                      <div className="text-[9.5px] uppercase tracking-wider text-slate-500">{group}</div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {UNIFIED_CREATE_ITEMS.filter((item) => item.group === group).map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            data-testid={`unified-create-${item.id}`}
                            title={item.shortcut ? `${item.name} (${item.shortcut})` : item.name}
                            onClick={() => props.onSpawnShape(item.shape)}
                            className="px-1 py-1.5 rounded-lg border border-[#252b40] bg-[#161a29] hover:border-sky-400/70 hover:bg-[#1b2236] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer"
                          >
                            <ElementShapeThumb id={item.id} size={26} />
                            <span className="w-full text-center text-[9.5px] font-medium text-slate-200 leading-tight truncate">
                              {item.id === 'freehand_line'
                                ? 'Freehand'
                                : item.name.replace('Freehand 3D ', '').replace(' Segment', '').replace(' Vector', '').replace(' Rig', '').replace(' Pivot', '').replace('3D Text ', 'Text ')}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-2 pt-3 border-t border-[#22273a]">
                  <div className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                    Shapes &amp; Graphics ({CANVA_ELEMENTS_LIST.length})
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {CANVA_ELEMENTS_LIST.map((el) => (
                      <button
                        key={el.id}
                        type="button"
                        data-testid={`canva-element-${el.id}`}
                        title={el.name}
                        onClick={() => props.onSpawnShape(el.shape)}
                        className="px-1 py-1.5 rounded-lg border border-[#252b40] bg-[#161a29] hover:border-[#7c3aed]/70 hover:bg-[#1c1f35] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer"
                      >
                        <ElementShapeThumb id={el.id} size={26} />
                        <span className="w-full text-center text-[9.5px] font-medium text-slate-200 leading-tight truncate">
                          {el.name === 'Decorative Elements'
                            ? 'Decor'
                            : el.name === 'Freeform Shape'
                              ? 'Freeform'
                              : el.name === '3D Graphics'
                                ? '3D Graphic'
                                : el.name === 'Illustrations'
                                  ? 'Illustrate'
                                  : el.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-[#22273a]">
                  <div className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                    Shape Editing Tools
                  </div>
                  {props.selectedObj ? (
                    <div className="space-y-2.5 p-2.5 rounded-lg bg-[#161a29] border border-[#252b40]">
                      <div className="text-[11px] font-medium text-slate-100 truncate">
                        {props.selectedObj.name}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {CANVA_BRAND_PALETTE.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            aria-label={`Fill color ${hex}`}
                            onClick={() => props.onUpdateDrawn(props.selectedObj!.id, { color: hex })}
                            style={{ backgroundColor: hex }}
                            className={`w-5 h-5 rounded border cursor-pointer ${
                              props.selectedObj!.color.toLowerCase() === hex ? 'border-white scale-110' : 'border-white/25'
                            }`}
                          />
                        ))}
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => props.onUpdateDrawn(props.selectedObj!.id, { wireframe: !props.selectedObj!.wireframe })}
                          className="h-7 rounded border border-[#2a314a] bg-[#111420] hover:border-[#7c3aed] text-[10.5px] text-slate-200 cursor-pointer"
                        >
                          {props.selectedObj.wireframe ? 'Solid Fill' : 'Outline / Wire'}
                        </button>
                        <button
                          type="button"
                          onClick={() => props.onRotateSelectedByDeg(45)}
                          className="h-7 rounded border border-[#2a314a] bg-[#111420] hover:border-[#7c3aed] text-[10.5px] text-slate-200 cursor-pointer"
                        >
                          Rotate +45°
                        </button>
                        <button
                          type="button"
                          onClick={() => props.onScaleSelectedByDelta(0.15)}
                          className="h-7 rounded border border-[#2a314a] bg-[#111420] hover:border-[#7c3aed] text-[10.5px] text-slate-200 cursor-pointer"
                        >
                          Size +15%
                        </button>
                        <button
                          type="button"
                          onClick={props.onDuplicateSelected}
                          className="h-7 rounded border border-[#2a314a] bg-[#111420] hover:border-[#7c3aed] text-[10.5px] text-slate-200 cursor-pointer"
                        >
                          Duplicate
                        </button>
                      </div>
                      <label className="block space-y-1">
                        <div className="flex justify-between text-[10px] text-slate-400">
                          <span>Corner Bend</span>
                          <span className="font-mono-tabular">{props.selectedObj.bendAngleDeg ?? 0}°</span>
                        </div>
                        <input
                          type="range"
                          min={-90}
                          max={90}
                          step={5}
                          value={props.selectedObj.bendAngleDeg ?? 0}
                          onChange={(e) =>
                            props.onUpdateDrawn(props.selectedObj!.id, { bendAngleDeg: Number(e.target.value) })
                          }
                          className="holo-range w-full"
                        />
                      </label>
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-400">
                      Click any shape above to place it in 3D, then customize fill, border, bend, rotation, and scale here.
                    </p>
                  )}
                </div>

                {/* 500+ Mega Library: Elements / PCB Board Parts / ECE & Microcontrollers */}
                <div className="pt-2.5 mt-2 border-t border-[#22273a] space-y-2">
                  <div className="grid grid-cols-4 gap-1" role="tablist" aria-label="Mega element libraries">
                    {(
                      [
                        { id: 'elements', label: 'Elements' },
                        { id: 'pcb', label: 'PCB 520+' },
                        { id: 'ece', label: 'ECE 520+' },
                        { id: 'social', label: 'Social' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        data-testid={`mega-tab-${tab.id}`}
                        onClick={() => setMegaElTab(tab.id)}
                        className={`h-7 px-0.5 rounded-md text-[9.5px] font-semibold border cursor-pointer transition-colors whitespace-nowrap ${
                          megaElTab === tab.id
                            ? 'bg-[#7c3aed] border-[#8b5cf6] text-white'
                            : 'bg-[#161a29] border-[#252b40] text-slate-300 hover:border-sky-400/50'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  <MegaLibraryBrowser
                    key={megaElTab}
                    mode={megaElTab}
                    onSpawnItem={props.onSpawnMegaItem}
                    onApplyColor={props.onApplyMegaColor}
                    onApplyColorMerge={props.onApplyMegaColorMerge}
                    onApplyAnimation={props.onApplyMegaAnimation}
                    onRunCodeBuild={props.onRunMegaCodeBuild}
                    onOpenFileImport={props.onImport3DFile}
                    onRunNotice={props.onRunNotice}
                  />
                </div>
              </>
            )}

            {/* ===== TEXT (20 Text Editing Tools) ===== */}
            {activeSection === 'text' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-1.5">
                  <button
                    type="button"
                    data-testid="canva-add-heading-btn"
                    onClick={() => {
                      props.onTextStyleChange({ text: 'Add a heading', fontSize: 44, bold: true });
                      if (!props.textOverlayVisible) props.onToggleTextOverlayVisible();
                    }}
                    className="h-11 px-3 rounded-lg bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-[15px] font-bold text-left cursor-pointer"
                  >
                    + Add a heading
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      props.onTextStyleChange({ text: 'Add a subheading', fontSize: 28, bold: true });
                      if (!props.textOverlayVisible) props.onToggleTextOverlayVisible();
                    }}
                    className="h-9 px-3 rounded-lg bg-[#161a29] border border-[#2a314a] hover:border-[#7c3aed]/60 text-slate-100 text-[13px] font-semibold text-left cursor-pointer"
                  >
                    + Add a subheading
                  </button>
                </div>

                <textarea
                  rows={2}
                  data-testid="canva-text-input"
                  value={props.textStyle.text}
                  onChange={(e) => props.onTextStyleChange({ text: e.target.value })}
                  className="w-full p-2 rounded-lg bg-[#0d101b] border border-[#2a314a] text-[12px] text-slate-100 focus:outline-none focus:border-[#7c3aed]"
                />

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={props.onToggleTextOverlayVisible}
                    className={`flex-1 h-8 rounded-lg border text-[11px] font-medium cursor-pointer ${
                      props.textOverlayVisible
                        ? 'bg-[#7c3aed]/20 border-[#7c3aed]/60 text-[#ddd6fe]'
                        : 'bg-[#161a29] border-[#252b40] text-slate-300'
                    }`}
                  >
                    {props.textOverlayVisible ? 'Hide Overlay Text' : 'Show Overlay Text'}
                  </button>
                  <button
                    type="button"
                    onClick={props.onApplyTextToSelected3D}
                    className="flex-1 h-8 rounded-lg bg-sky-500/20 border border-sky-400/45 text-sky-100 text-[11px] font-medium cursor-pointer"
                  >
                    Stamp on 3D
                  </button>
                </div>

                {/* Searchable 114+ Google Fonts Picker */}
                <div className="space-y-1.5 pt-1 border-t border-[#22273a]">
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span>Fonts ({CANVA_FONT_FAMILIES.length}+ Families)</span>
                    <span className="text-sky-300 font-medium truncate max-w-[125px]">{props.textStyle.fontFamily}</span>
                  </div>
                  <input
                    type="text"
                    data-testid="canva-font-search"
                    value={fontQuery}
                    onChange={(e) => setFontQuery(e.target.value)}
                    placeholder="Search 110+ fonts (e.g. Orbitron, Tamil, Script)…"
                    className="w-full h-7 px-2 rounded-md bg-[#0d101b] border border-[#2a314a] text-[10.5px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
                  />
                  <div className="max-h-36 overflow-y-auto dock-scroll rounded-lg bg-[#0d101b] border border-[#22273a] p-1 space-y-0.5">
                    {CANVA_FONT_FAMILIES.filter((f) =>
                      !fontQuery.trim() || f.toLowerCase().includes(fontQuery.trim().toLowerCase())
                    ).map((f) => {
                      const active = props.textStyle.fontFamily === f;
                      return (
                        <button
                          key={f}
                          type="button"
                          onClick={() => {
                            ensureGoogleFontLoaded(f);
                            props.onTextStyleChange({ fontFamily: f });
                            if (!props.textOverlayVisible) props.onToggleTextOverlayVisible();
                          }}
                          style={{ fontFamily: `"${f}", sans-serif` }}
                          className={`w-full px-2 py-1 rounded text-left text-[11.5px] truncate cursor-pointer ${
                            active
                              ? 'bg-[#7c3aed]/35 text-white font-semibold border border-[#7c3aed]/60'
                              : 'text-slate-300 hover:bg-[#192034] hover:text-white'
                          }`}
                        >
                          {f}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Size + B/I/U + Align */}
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="text-[10px] text-slate-400">Size ({props.textStyle.fontSize}px)</span>
                    <input
                      type="number"
                      min={14}
                      max={120}
                      value={props.textStyle.fontSize}
                      onChange={(e) => props.onTextStyleChange({ fontSize: Number(e.target.value) || 24 })}
                      className="w-full h-7 px-2 rounded-lg bg-[#161a29] border border-[#252b40] text-[11px] font-mono-tabular"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] text-slate-400">Opacity ({props.textStyle.transparency}%)</span>
                    <input
                      type="range" min={20} max={100} step={5}
                      value={props.textStyle.transparency}
                      onChange={(e) => props.onTextStyleChange({ transparency: Number(e.target.value) })}
                      className="holo-range w-full mt-2"
                    />
                  </label>
                </div>

                <div className="flex items-center gap-1">
                  {(['bold', 'italic', 'underline'] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => props.onTextStyleChange({ [k]: !props.textStyle[k] })}
                      className={`h-7 flex-1 rounded-lg border text-[11.5px] font-semibold cursor-pointer ${
                        props.textStyle[k]
                          ? 'bg-[#7c3aed]/25 border-[#7c3aed]/60 text-white'
                          : 'bg-[#161a29] border-[#252b40] text-slate-300'
                      }`}
                    >
                      {k === 'bold' ? 'B' : k === 'italic' ? 'I' : 'U'}
                    </button>
                  ))}
                  {(['left', 'center', 'right'] as const).map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => props.onTextStyleChange({ align: a })}
                      className={`h-7 flex-1 rounded-lg border text-[10px] uppercase cursor-pointer ${
                        props.textStyle.align === a
                          ? 'bg-sky-500/20 border-sky-400/50 text-sky-100'
                          : 'bg-[#161a29] border-[#252b40] text-slate-400'
                      }`}
                    >
                      {a[0]}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-1.5 items-center">
                  {CANVA_BRAND_PALETTE.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => props.onTextStyleChange({ color: hex })}
                      style={{ backgroundColor: hex }}
                      className={`w-5 h-5 rounded border cursor-pointer ${
                        props.textStyle.color.toLowerCase() === hex ? 'border-white scale-110' : 'border-white/25'
                      }`}
                    />
                  ))}
                  <input
                    type="color"
                    aria-label="Custom text color"
                    value={props.textStyle.color}
                    onChange={(e) => props.onTextStyleChange({ color: e.target.value })}
                    className="w-6 h-5 rounded border-0 bg-transparent cursor-pointer"
                  />
                </div>

                {/* Effects including 3D, Glow Neon, Background, Video-on-Text */}
                <div className="grid grid-cols-4 gap-1">
                  {(['none', 'shadow', 'outline', 'background', 'neon', '3d', 'video', 'curve'] as const).map((eff) => (
                    <button
                      key={eff}
                      type="button"
                      data-testid={`canva-text-effect-${eff}`}
                      onClick={() => {
                        props.onTextStyleChange({
                          effect: eff,
                          ...(eff === '3d' && props.textStyle.text3dDepth === 0 ? { text3dDepth: 9 } : {}),
                          ...(eff === 'neon' && props.textStyle.glowIntensity === 0 ? { glowIntensity: 20 } : {}),
                          ...(eff === 'background' && props.textStyle.bgOpacity === 0 ? { bgOpacity: 78 } : {}),
                          ...(eff === 'video' ? { videoOnText: true } : {}),
                        });
                        if (!props.textOverlayVisible) props.onToggleTextOverlayVisible();
                      }}
                      className={`h-7 rounded border text-[9.5px] font-medium capitalize cursor-pointer ${
                        props.textStyle.effect === eff
                          ? 'bg-[#7c3aed]/30 border-[#7c3aed]/70 text-white'
                          : 'bg-[#161a29] border-[#252b40] text-slate-300'
                      }`}
                    >
                      {eff === 'video' ? 'Video' : eff === '3d' ? '3D' : eff}
                    </button>
                  ))}
                </div>

                {/* 3D Extrude + Glow + Background Box Controls */}
                <div className="p-2 rounded-lg bg-[#0d101b] border border-[#22273a] space-y-2 text-[10px]">
                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-slate-300">
                      <span>3D Extrusion Depth</span>
                      <span className="font-mono-tabular text-sky-300">{props.textStyle.text3dDepth}px</span>
                    </div>
                    <input
                      type="range" min={0} max={18} step={1}
                      value={props.textStyle.text3dDepth}
                      onChange={(e) => props.onTextStyleChange({ text3dDepth: Number(e.target.value) })}
                      className="holo-range w-full"
                    />
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-300 shrink-0">Glow</span>
                    <input
                      type="color"
                      aria-label="Text glow color"
                      value={props.textStyle.glowColor}
                      onChange={(e) => props.onTextStyleChange({ glowColor: e.target.value })}
                      className="w-6 h-5 rounded border-0 bg-transparent cursor-pointer shrink-0"
                    />
                    <input
                      type="range" min={0} max={40} step={2}
                      value={props.textStyle.glowIntensity}
                      onChange={(e) => props.onTextStyleChange({ glowIntensity: Number(e.target.value) })}
                      className="holo-range flex-1"
                    />
                    <span className="font-mono-tabular text-sky-300 w-7 text-right">{props.textStyle.glowIntensity}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-300 shrink-0">BG Box</span>
                    <input
                      type="color"
                      aria-label="Text background color"
                      value={props.textStyle.bgColor}
                      onChange={(e) => props.onTextStyleChange({ bgColor: e.target.value })}
                      className="w-6 h-5 rounded border-0 bg-transparent cursor-pointer shrink-0"
                    />
                    <input
                      type="range" min={0} max={100} step={5}
                      value={props.textStyle.bgOpacity}
                      onChange={(e) => props.onTextStyleChange({ bgOpacity: Number(e.target.value) })}
                      className="holo-range flex-1"
                    />
                    <span className="font-mono-tabular text-sky-300 w-7 text-right">{props.textStyle.bgOpacity}%</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-0.5">
                      <span className="text-slate-400">Padding ({props.textStyle.bgPadding}px)</span>
                      <input
                        type="range" min={0} max={32} step={2}
                        value={props.textStyle.bgPadding}
                        onChange={(e) => props.onTextStyleChange({ bgPadding: Number(e.target.value) })}
                        className="holo-range w-full"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-slate-400">Radius ({props.textStyle.bgRadius}px)</span>
                      <input
                        type="range" min={0} max={32} step={2}
                        value={props.textStyle.bgRadius}
                        onChange={(e) => props.onTextStyleChange({ bgRadius: Number(e.target.value) })}
                        className="holo-range w-full"
                      />
                    </label>
                  </div>
                </div>

                {/* Video-on-Text / Video Inside Text */}
                <div className="p-2 rounded-lg bg-[#0d101b] border border-cyan-500/35 space-y-1.5 text-[10px]">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-cyan-300">Video on Text</span>
                    <button
                      type="button"
                      data-testid="canva-video-on-text-toggle"
                      onClick={() => {
                        props.onTextStyleChange({ videoOnText: !props.textStyle.videoOnText });
                        if (!props.textOverlayVisible) props.onToggleTextOverlayVisible();
                      }}
                      className={`px-2 py-0.5 rounded text-[9.5px] font-semibold cursor-pointer ${
                        props.textStyle.videoOnText ? 'bg-cyan-500 text-slate-950' : 'bg-[#1a2236] text-slate-300'
                      }`}
                    >
                      {props.textStyle.videoOnText ? 'ON' : 'OFF'}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {(['clip', 'backdrop'] as const).map((bm) => (
                      <button
                        key={bm}
                        type="button"
                        onClick={() => props.onTextStyleChange({ videoOnText: true, videoBlendMode: bm })}
                        className={`h-6 rounded border text-[9.5px] cursor-pointer ${
                          props.textStyle.videoBlendMode === bm
                            ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-100'
                            : 'bg-[#161a29] border-[#252b40] text-slate-400'
                        }`}
                      >
                        {bm === 'clip' ? 'Inside Letters' : 'Behind Text'}
                      </button>
                    ))}
                  </div>
                  <label className="w-full h-7 rounded border border-dashed border-cyan-400/50 bg-[#141a2b] hover:bg-[#19223a] text-[9.5px] text-cyan-200 flex items-center justify-center cursor-pointer">
                    <span>{props.textStyle.videoUrl ? 'Replace MP4 / WebM Video' : 'Upload MP4 / WebM for Text'}</span>
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const url = URL.createObjectURL(file);
                        props.onTextStyleChange({ videoUrl: url, videoOnText: true, effect: 'video' });
                        if (!props.textOverlayVisible) props.onToggleTextOverlayVisible();
                        props.onRunNotice(`Video "${file.name}" applied to text.`);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>

                {/* Transform + Drag Out Text Handle */}
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      props.onTextStyleChange({
                        text: applyCanvaTextTransform(props.textStyle.text, 'uppercase', props.textStyle.listMode),
                      })
                    }
                    className="h-7 rounded border border-[#252b40] bg-[#161a29] text-[10px] cursor-pointer"
                  >
                    UPPER
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = props.textStyle.listMode === 'bullets' ? 'none' : 'bullets';
                      props.onTextStyleChange({ listMode: next });
                    }}
                    className="h-7 rounded border border-[#252b40] bg-[#161a29] text-[10px] cursor-pointer"
                  >
                    • List
                  </button>
                  <div
                    draggable
                    onDragStart={(e) => {
                      const txt = applyCanvaTextTransform(props.textStyle.text, props.textStyle.textTransform, props.textStyle.listMode);
                      e.dataTransfer.setData('text/plain', txt);
                      e.dataTransfer.setData('text/html', `<span style="font-family:${props.textStyle.fontFamily};color:${props.textStyle.color}">${txt}</span>`);
                      e.dataTransfer.effectAllowed = 'copy';
                    }}
                    className="h-7 rounded border border-violet-400/50 bg-violet-500/15 text-violet-200 text-[9.5px] font-medium flex items-center justify-center cursor-grab active:cursor-grabbing"
                    title="Drag this text out to another app"
                  >
                    Drag Out
                  </div>
                </div>
              </div>
            )}

            {/* ===== UPLOADS ===== */}
            {activeSection === 'uploads' && (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={props.onImport3DFile}
                  className="w-full h-10 rounded-lg bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-[12px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>Upload files (GLB / OBJ / JSON)</span>
                </button>
                <button
                  type="button"
                  onClick={props.onOpenImageTo3D}
                  className="w-full h-9 rounded-lg border border-[#2a314a] bg-[#161a29] hover:border-sky-400/60 text-slate-100 text-[12px] font-medium cursor-pointer"
                >
                  Convert Photo to 3D Mesh
                </button>
                <div className="space-y-1.5 pt-2 border-t border-[#22273a]">
                  <div className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                    Saved Uploads ({props.savedModels.length})
                  </div>
                  {props.savedModels.length === 0 ? (
                    <p className="text-[11px] text-slate-400">
                      Upload a 3D file or save a design to access it here anytime.
                    </p>
                  ) : (
                    props.savedModels.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => props.onLoadSavedModel(m)}
                        className="w-full px-2.5 py-2 rounded-lg border border-[#252b40] bg-[#161a29] hover:border-[#7c3aed] text-left cursor-pointer"
                      >
                        <div className="text-[11.5px] font-medium text-slate-100 truncate">{m.name}</div>
                        <div className="text-[10px] font-mono-tabular text-slate-400">
                          {m.objectCount} objects
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* ===== PHOTOS (20 Image Editing Components) ===== */}
            {activeSection === 'photos' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                    Image &amp; Viewport Grade
                  </span>
                  <button
                    type="button"
                    onClick={props.onResetImageGrade}
                    className="text-[10.5px] text-[#c4b5fd] hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                </div>

                {(
                  [
                    { key: 'brightness', label: 'Brightness', min: 50, max: 160 },
                    { key: 'contrast', label: 'Contrast', min: 50, max: 160 },
                    { key: 'saturation', label: 'Saturation', min: 0, max: 200 },
                    { key: 'blur', label: 'Blur (px)', min: 0, max: 10 },
                    { key: 'vignette', label: 'Vignette', min: 0, max: 80 },
                    { key: 'opacity', label: 'Transparency', min: 30, max: 100 },
                  ] as const
                ).map((slider) => (
                  <label key={slider.key} className="block space-y-1">
                    <div className="flex justify-between text-[10.5px]">
                      <span className="text-slate-300">{slider.label}</span>
                      <span className="font-mono-tabular text-slate-400">{props.imageGrade[slider.key]}</span>
                    </div>
                    <input
                      type="range"
                      min={slider.min}
                      max={slider.max}
                      value={props.imageGrade[slider.key]}
                      onChange={(e) =>
                        props.onImageGradeChange({ [slider.key]: Number(e.target.value) })
                      }
                      className="holo-range w-full"
                    />
                  </label>
                ))}

                <div className="space-y-1.5 pt-2 border-t border-[#22273a]">
                  <div className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                    Filters &amp; Duotone
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['none', 'vivid', 'warm', 'cool', 'mono', 'duotone', 'vintage', 'drama'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        data-testid={`canva-filter-${f}`}
                        onClick={() => props.onImageGradeChange({ filter: f })}
                        className={`h-7 rounded-lg border text-[11px] capitalize cursor-pointer ${
                          props.imageGrade.filter === f
                            ? 'bg-[#7c3aed]/25 border-[#7c3aed]/60 text-white'
                            : 'bg-[#161a29] border-[#252b40] text-slate-300'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-[#22273a]">
                  <button
                    type="button"
                    onClick={props.onActivateCrop}
                    className="h-8 rounded-lg border border-[#252b40] bg-[#161a29] hover:border-[#7c3aed] text-[11px] cursor-pointer"
                  >
                    Crop Tool
                  </button>
                  <button
                    type="button"
                    onClick={props.onToggleSoloCanvas}
                    className={`h-8 rounded-lg border text-[11px] cursor-pointer ${
                      props.soloCanvas ? 'bg-sky-500/20 border-sky-400 text-sky-100' : 'border-[#252b40] bg-[#161a29]'
                    }`}
                  >
                    BG Remover
                  </button>
                  <button
                    type="button"
                    onClick={() => props.onImageGradeChange({ brightness: 112, contrast: 116, saturation: 124 })}
                    className="h-8 rounded-lg border border-[#252b40] bg-[#161a29] hover:border-[#7c3aed] text-[11px] cursor-pointer"
                  >
                    Auto Enhance
                  </button>
                  <button
                    type="button"
                    onClick={props.onDeleteSelected}
                    className="h-8 rounded-lg border border-[#252b40] bg-[#161a29] hover:border-rose-400/60 text-rose-200 text-[11px] cursor-pointer"
                  >
                    Magic Eraser
                  </button>
                </div>

                <div className="pt-2.5 border-t border-[#22273a]">
                  <MegaLibraryBrowser
                    mode="objects"
                    onSpawnItem={props.onSpawnMegaItem}
                    onApplyColor={props.onApplyMegaColor}
                    onApplyColorMerge={props.onApplyMegaColorMerge}
                    onApplyAnimation={props.onApplyMegaAnimation}
                    onRunCodeBuild={props.onRunMegaCodeBuild}
                    onOpenFileImport={props.onImport3DFile}
                    onRunNotice={props.onRunNotice}
                  />
                </div>
              </div>
            )}

            {/* ===== VIDEOS (20 Video Editing Components & Animations) ===== */}
            {activeSection === 'videos' && (
              <div className="space-y-3">
                <button
                  type="button"
                  data-testid="canva-record-video-btn"
                  onClick={props.onToggleRecordVideo}
                  className={`w-full h-9 rounded-lg font-semibold text-[12px] inline-flex items-center justify-center gap-2 cursor-pointer ${
                    props.isRecordingVideo
                      ? 'bg-rose-500 hover:bg-rose-400 text-white'
                      : 'bg-[#7c3aed] hover:bg-[#6d28d9] text-white'
                  }`}
                >
                  <Video className="w-4 h-4" />
                  <span>
                    {props.isRecordingVideo
                      ? `Stop & Save (${props.recordingSeconds}s)`
                      : 'Record & Export Video'}
                  </span>
                </button>

                {/* Live Mini Timeline */}
                <div className="p-2.5 rounded-lg bg-[#0d101b] border border-[#252b40] space-y-2">
                  <div className="flex items-center justify-between text-[10.5px]">
                    <span className="font-semibold text-slate-300">Timeline</span>
                    <button
                      type="button"
                      onClick={props.onToggleAnimationsPlaying}
                      className="inline-flex items-center gap-1 text-sky-300 cursor-pointer"
                    >
                      {props.animationsPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                      <span>{props.animationsPlaying ? 'Pause' : 'Play'}</span>
                    </button>
                  </div>
                  <div className="h-8 rounded bg-[#161a29] border border-[#2a314a] overflow-hidden relative flex items-center px-1">
                    <div
                      style={{ width: `${videoTrimPct}%` }}
                      className="h-5 rounded bg-gradient-to-r from-[#7c3aed] to-[#06b6d4]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[10px]">
                    <label className="space-y-0.5">
                      <span className="text-slate-400">Trim ({videoTrimPct}%)</span>
                      <input type="range" min={15} max={100} value={videoTrimPct} onChange={(e) => setVideoTrimPct(Number(e.target.value))} className="holo-range w-full" />
                    </label>
                    <label className="space-y-0.5">
                      <span className="text-slate-400">Speed ({videoSpeed.toFixed(1)}x)</span>
                      <input type="range" min={0.5} max={2.5} step={0.1} value={videoSpeed} onChange={(e) => setVideoSpeed(Number(e.target.value))} className="holo-range w-full" />
                    </label>
                  </div>
                </div>

                <div className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-[#161a29] border border-[#252b40]">
                  <span className="text-[11px] text-slate-200">Auto Captions</span>
                  <button
                    type="button"
                    onClick={() => setCaptionsOn((v) => !v)}
                    className={`h-6 px-2.5 rounded text-[10px] font-semibold cursor-pointer ${
                      captionsOn ? 'bg-[#7c3aed] text-white' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {captionsOn ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-[#22273a]">
                  <div className="flex items-center justify-between">
                    <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                      Motion &amp; Animations (20)
                    </span>
                    <button
                      type="button"
                      onClick={props.onRunAutoAnimate}
                      className="text-[10px] text-sky-300 hover:underline cursor-pointer"
                    >
                      Auto-Anim
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {CANVA_ANIMATIONS_LIST.map((anim) => (
                      <button
                        key={anim}
                        type="button"
                        onClick={() => {
                          setSelectedAnim(anim);
                          props.onSelectAnimationEffect(anim);
                        }}
                        className={`h-7 px-2 rounded border text-[10px] text-left truncate cursor-pointer ${
                          selectedAnim === anim
                            ? 'bg-[#7c3aed]/20 border-[#7c3aed]/60 text-white'
                            : 'bg-[#161a29] border-[#252b40] text-slate-300'
                        }`}
                      >
                        {anim}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="pt-2.5 border-t border-[#22273a]">
                  <MegaLibraryBrowser
                    mode="animations"
                    onSpawnItem={props.onSpawnMegaItem}
                    onApplyColor={props.onApplyMegaColor}
                    onApplyColorMerge={props.onApplyMegaColorMerge}
                    onApplyAnimation={props.onApplyMegaAnimation}
                    onRunCodeBuild={props.onRunMegaCodeBuild}
                    onRunNotice={props.onRunNotice}
                  />
                </div>
                <div className="hidden" aria-hidden="true">{CANVA_VIDEO_EDITING_TOOLS.length}</div>
              </div>
            )}

            {/* ===== AUDIO ===== */}
            {activeSection === 'audio' && (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={props.onToggleVoice}
                  className={`w-full h-9 rounded-lg font-semibold text-[12px] inline-flex items-center justify-center gap-2 cursor-pointer ${
                    props.voiceConnected
                      ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                      : 'bg-[#7c3aed] hover:bg-[#6d28d9] text-white'
                  }`}
                >
                  {props.voiceConnected ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  <span>{props.voiceConnected ? 'Stop Live Voice' : 'Start Live Voice'}</span>
                </button>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[10.5px]">
                    <span className="text-slate-300">Master Volume</span>
                    <span className="font-mono-tabular text-slate-400">{audioVolume}%</span>
                  </div>
                  <input type="range" min={0} max={100} value={audioVolume} onChange={(e) => setAudioVolume(Number(e.target.value))} className="holo-range w-full" />
                </label>

                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={props.onToggleVoiceAutoSpeak}
                    className="w-full h-9 px-3 rounded-lg border border-[#252b40] bg-[#161a29] flex items-center justify-between cursor-pointer"
                  >
                    <span className="text-[11.5px] text-slate-200 inline-flex items-center gap-2">
                      {props.voiceAutoSpeakEnabled ? <Volume2 className="w-3.5 h-3.5 text-sky-400" /> : <VolumeX className="w-3.5 h-3.5 text-slate-500" />}
                      Auto-Speak Voice Replies
                    </span>
                    <span className="text-[10px] font-mono-tabular text-slate-400">
                      {props.voiceAutoSpeakEnabled ? 'ON' : 'OFF'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={props.onToggleGestureVoiceFeedback}
                    className="w-full h-9 px-3 rounded-lg border border-[#252b40] bg-[#161a29] flex items-center justify-between cursor-pointer"
                  >
                    <span className="text-[11.5px] text-slate-200">தமிழ் Gesture Voice</span>
                    <span className="text-[10px] font-mono-tabular text-slate-400">
                      {props.gestureVoiceFeedbackEnabled ? 'ON' : 'OFF'}
                    </span>
                  </button>
                </div>

                {props.lastVoiceReply && (
                  <div className="p-2.5 rounded-lg bg-[#0d101b] border border-[#252b40] space-y-2">
                    <p className="text-[11px] text-slate-300 leading-snug">{props.lastVoiceReply}</p>
                    <button
                      type="button"
                      onClick={props.onReplayVoice}
                      className="h-7 px-2.5 rounded bg-sky-500/20 border border-sky-400/45 text-sky-100 text-[10.5px] font-medium cursor-pointer"
                    >
                      Replay Answer
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ===== BACKGROUND ===== */}
            {activeSection === 'background' && (
              <div className="space-y-3">
                <div className="px-2.5 py-2 rounded-lg bg-[#161a29] border border-[#252b40] text-[10.5px] text-slate-300 leading-snug">
                  For real-time live camera background + hand tracking, use the single <span className="text-emerald-300 font-semibold">Live Camera &amp; Hand</span> button in the top bar.
                </div>

                <div className="space-y-1.5">
                  <div className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                    Studio Environments
                  </div>
                  {STUDIO_BACKGROUND_OPTIONS.map((opt) => {
                    const active = !props.liveCameraBg && props.studioBackground.preset === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => props.onSelectBackgroundPreset(opt.id)}
                        className={`w-full px-2.5 py-2 rounded-lg border text-left cursor-pointer ${
                          active
                            ? 'bg-[#7c3aed]/20 border-[#7c3aed]/60 text-white'
                            : 'bg-[#161a29] border-[#252b40] hover:border-[#7c3aed]/40 text-slate-200'
                        }`}
                      >
                        <div className="text-[11.5px] font-medium">{opt.label}</div>
                        <div className="text-[10px] text-slate-400 truncate">{opt.description}</div>
                      </button>
                    );
                  })}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!bgPrompt.trim()) return;
                    props.onApplyCustomBackgroundPrompt(bgPrompt.trim());
                    setBgPrompt('');
                  }}
                  className="space-y-1.5 pt-2 border-t border-[#22273a]"
                >
                  <div className="text-[10.5px] font-semibold text-slate-300">AI Background Generator</div>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={bgPrompt}
                      onChange={(e) => setBgPrompt(e.target.value)}
                      placeholder="City night, neon road..."
                      className="flex-1 min-w-0 h-8 px-2 rounded-lg bg-[#0d101b] border border-[#2a314a] text-[11px]"
                    />
                    <button
                      type="submit"
                      className="h-8 px-2.5 rounded-lg bg-[#7c3aed] text-white text-[11px] font-semibold cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                </form>

                <div className="pt-2.5 border-t border-[#22273a]">
                  <MegaLibraryBrowser
                    mode="colors"
                    onSpawnItem={props.onSpawnMegaItem}
                    onApplyColor={props.onApplyMegaColor}
                    onApplyColorMerge={props.onApplyMegaColorMerge}
                    onApplyAnimation={props.onApplyMegaAnimation}
                    onRunCodeBuild={props.onRunMegaCodeBuild}
                    onRunNotice={props.onRunNotice}
                  />
                </div>
              </div>
            )}

            {/* ===== DRAW ===== */}
            {activeSection === 'draw' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={props.onActivateDrawTool}
                    className="h-9 rounded-lg bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-[11.5px] font-semibold cursor-pointer"
                  >
                    3D Draw (D)
                  </button>
                  <button
                    type="button"
                    onClick={props.onActivateHandTool}
                    className="h-9 rounded-lg border border-[#2a314a] bg-[#161a29] hover:border-sky-400 text-slate-100 text-[11.5px] font-medium cursor-pointer"
                  >
                    Hand Tool (H)
                  </button>
                </div>

                <div className="space-y-1.5 pt-1 border-t border-[#22273a]">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                    Quick Add Object / Line (Unified)
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {UNIFIED_CREATE_ITEMS.slice(0, 12).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        title={item.name}
                        onClick={() => props.onSpawnShape(item.shape)}
                        className="px-1 py-1.5 rounded-lg bg-[#161a29] border border-[#252b40] hover:border-sky-400/70 hover:bg-[#1b2236] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer"
                      >
                        <ElementShapeThumb id={item.id} size={22} />
                        <span className="w-full text-center text-[9px] text-slate-200 truncate">
                          {item.id === 'freehand_line'
                            ? 'Freehand'
                            : item.name.replace('Freehand 3D ', '').replace(' Segment', '').replace(' Vector', '')}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                    Brush Color &amp; Brand Palette
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {CANVA_BRAND_PALETTE.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => props.onDrawColorChange(hex)}
                        style={{ backgroundColor: hex }}
                        className={`w-6 h-6 rounded-md border cursor-pointer ${
                          props.drawColor.toLowerCase() === hex ? 'border-white scale-110' : 'border-white/25'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[10.5px]">
                    <span className="text-slate-300">Brush Thickness</span>
                    <span className="font-mono-tabular text-slate-400">{props.lineRadius.toFixed(3)}</span>
                  </div>
                  <input
                    type="range"
                    min={0.02}
                    max={0.18}
                    step={0.01}
                    value={props.lineRadius}
                    onChange={(e) => props.onLineRadiusChange(Number(e.target.value))}
                    className="holo-range w-full"
                  />
                </label>

                <button
                  type="button"
                  onClick={props.onOpenHandDrawStudio}
                  className="w-full h-9 rounded-lg border border-[#2a314a] bg-[#161a29] hover:border-[#06b6d4] text-slate-100 text-[11.5px] font-medium cursor-pointer"
                >
                  Open 50+ PBR Surface Textures &amp; 3D Studio
                </button>
                <button
                  type="button"
                  onClick={props.onTogglePsDock}
                  className="w-full h-8 rounded-lg border border-[#252b40] bg-[#161a29] text-slate-300 text-[11px] cursor-pointer"
                >
                  {props.psDockVisible ? 'Hide Classic Tools Dock' : 'Show Classic Tools Dock'}
                </button>
              </div>
            )}

            {/* ===== PROJECTS (Pages + Layers + Lock/Arrange) ===== */}
            {activeSection === 'projects' && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                      Pages ({props.projectTabs.length})
                    </span>
                    <button
                      type="button"
                      onClick={props.onNewBlankPage}
                      className="text-[10.5px] text-[#c4b5fd] hover:underline cursor-pointer"
                    >
                      + New Page
                    </button>
                  </div>
                  {props.projectTabs.map((tab, idx) => {
                    const active = tab.id === props.activeProjectTabId;
                    return (
                      <div
                        key={tab.id}
                        className={`px-2.5 py-2 rounded-lg border flex items-center justify-between gap-2 ${
                          active ? 'bg-[#7c3aed]/20 border-[#7c3aed]/60' : 'bg-[#161a29] border-[#252b40]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => props.onSelectProjectTab(tab.id)}
                          className="text-left min-w-0 flex-1 cursor-pointer"
                        >
                          <div className="text-[11.5px] font-medium text-slate-100 truncate">
                            {idx + 1}. {tab.title}
                          </div>
                          <div className="text-[9.5px] font-mono-tabular text-slate-400">
                            {tab.objectCount} objects
                          </div>
                        </button>
                        {props.projectTabs.length > 1 && (
                          <button
                            type="button"
                            onClick={() => props.onCloseProjectTab(tab.id)}
                            className="p-1 text-slate-500 hover:text-rose-300 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-1.5 pt-2 border-t border-[#22273a]">
                  <div className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                    Layer &amp; Object Actions
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {CANVA_LAYER_OBJECT_TOOLS.slice(0, 12).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => handleLayerTool(t.id)}
                        className="h-7 px-1.5 rounded border border-[#252b40] bg-[#161a29] hover:border-[#7c3aed] text-[10px] text-slate-200 truncate cursor-pointer"
                      >
                        {t.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-[#22273a]">
                  <div className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                    Scene Layers ({props.drawnObjects.length})
                  </div>
                  {props.drawnObjects.length === 0 ? (
                    <p className="text-[11px] text-slate-400">Add elements or 3D shapes to manage layers.</p>
                  ) : (
                    props.drawnObjects.map((obj) => {
                      const locked = props.lockedIds.has(obj.id);
                      const isSel = props.selectedObj?.id === obj.id;
                      return (
                        <div
                          key={obj.id}
                          className={`px-2 py-1.5 rounded-lg border flex items-center justify-between gap-2 ${
                            isSel ? 'bg-sky-500/15 border-sky-400/50' : 'bg-[#161a29] border-[#252b40]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => props.onSelectDrawn(obj.id)}
                            className="text-left text-[11px] font-medium text-slate-100 truncate flex-1 cursor-pointer"
                          >
                            {obj.name}
                          </button>
                          <button
                            type="button"
                            onClick={() => props.onToggleLockObject(obj.id)}
                            className="p-1 text-slate-400 hover:text-white cursor-pointer"
                          >
                            {locked ? <Lock className="w-3 h-3 text-amber-300" /> : <Unlock className="w-3 h-3" />}
                          </button>
                          <button
                            type="button"
                            onClick={props.onDuplicateSelected}
                            className="p-1 text-slate-400 hover:text-white cursor-pointer"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* ===== APPS (Blender A-Z, ECE Lab, Scanner, Semantic, 4-Side Rotate, Classic 3D Lab) ===== */}
            {activeSection === 'apps' && (
              <div className="space-y-2">
                {[
                  { label: 'Blender Python Scripting', desc: 'Write bpy scripts, analyze layers & build 3D', testId: 'canva-app-scripting-btn', onClick: props.onOpenScripting },
                  { label: 'Object Quick Edit Bar', desc: 'Edit selected model, corners, color, BG & AI', testId: 'canva-app-quickedit-btn', onClick: props.onOpenQuickEdit },
                  { label: 'Blender A–Z Complete Studio', desc: 'All 14 categories, 170+ tools, 20 modifiers & AI repos', testId: 'canva-app-blender-btn', onClick: props.onOpenBlenderStudio },
                  { label: 'Stark HoloLab 3D Inspector', desc: 'Parts teardown, BOM, stress & thermal analysis', testId: 'canva-app-classic-lab-btn', onClick: props.onToggleClassicLab },
                  { label: 'ECE / Online PCB Library', desc: '3,552+ electronic components & circuits', testId: 'canva-app-ece-btn', onClick: props.onOpenEceLab },
                  { label: 'Semantic Scene Inspector', desc: 'Smart assembly matching & logical merge', testId: 'canva-app-semantic-btn', onClick: props.onOpenSemanticInspector },
                  { label: 'Mobile QR 3D Download', desc: 'View & share models on mobile AR', testId: 'canva-app-qr-btn', onClick: props.onOpenQrDownload },
                  { label: 'AI + MCP Hub', desc: 'Gemini / Claude / ChatGPT bridges', testId: 'canva-app-aimcp-btn', onClick: props.onOpenAiMcpHub },
                ].map((app) => (
                  <button
                    key={app.label}
                    type="button"
                    data-testid={app.testId}
                    onClick={app.onClick}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#252b40] bg-[#161a29] hover:border-[#7c3aed]/60 text-left cursor-pointer"
                  >
                    <div className="text-[12px] font-semibold text-slate-100">{app.label}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{app.desc}</div>
                  </button>
                ))}

                <div className="pt-2 border-t border-[#22273a] space-y-1.5">
                  <button
                    type="button"
                    data-testid="canva-toggle-four-side-rotate-btn"
                    onClick={props.onToggleFourSideRotate}
                    className={`w-full h-8 px-3 rounded-lg border text-[11px] font-medium flex items-center justify-between cursor-pointer ${
                      props.fourSideRotateEnabled
                        ? 'bg-sky-500/20 border-sky-400 text-sky-100'
                        : 'bg-[#161a29] border-[#252b40] text-slate-300'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <RotateCw className="w-3.5 h-3.5" />
                      4-Side Rotate Buttons
                    </span>
                    <span className="font-mono-tabular text-[10px]">
                      {props.fourSideRotateEnabled ? 'ON' : 'OFF'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={props.onToggleGameDrive}
                    className={`w-full h-8 px-3 rounded-lg border text-[11px] font-medium flex items-center justify-between cursor-pointer ${
                      props.gameDriveActive
                        ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                        : 'bg-[#161a29] border-[#252b40] text-slate-300'
                    }`}
                  >
                    <span>Game Drive Mode (WASD)</span>
                    <span className="font-mono-tabular text-[10px]">
                      {props.gameDriveActive ? 'ON' : 'OFF'}
                    </span>
                  </button>
                  <button
                    type="button"
                    data-testid="canva-sync-mcp-apps-btn"
                    onClick={props.onSyncAllMcpApps}
                    className="w-full h-8 px-3 rounded-lg border border-emerald-400/50 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-100 text-[11px] font-semibold cursor-pointer"
                  >
                    Sync All MCP Server Apps
                  </button>
                </div>

                <div className="pt-2 border-t border-[#22273a]">
                  <AiPcbBuilderWidget onBuildPcb={props.onBuildAiPcb} />
                </div>
              </div>
            )}

            {/* ===== AI TOOLS (16 AI Editing Components) ===== */}
            {activeSection === 'ai' && (
              <div className="space-y-3">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!aiPrompt.trim()) return;
                    props.onRunAiPrompt(aiPrompt.trim());
                    setAiPrompt('');
                  }}
                  className="space-y-2"
                >
                  <textarea
                    rows={2}
                    data-testid="canva-ai-prompt-input"
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder="Ask Magic AI: Create a 3D chair, Apply bevel modifier, build an Audi..."
                    className="w-full p-2.5 rounded-lg bg-[#0d101b] border border-[#2a314a] text-[11.5px] text-slate-100 focus:outline-none focus:border-[#7c3aed]"
                  />
                  <button
                    type="submit"
                    data-testid="canva-ai-generate-btn"
                    className="w-full h-9 rounded-lg bg-gradient-to-r from-[#7c3aed] to-[#06b6d4] hover:opacity-95 text-white text-[12px] font-semibold cursor-pointer"
                  >
                    Generate with Magic AI
                  </button>
                </form>

                <div className="grid grid-cols-2 gap-1.5">
                  {CANVA_AI_EDITING_TOOLS.map((tool) => (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => {
                        if (tool.id === 'bg_remover') props.onToggleSoloCanvas();
                        else if (tool.id === 'magic_eraser') props.onDeleteSelected();
                        else if (tool.id === 'magic_animate') props.onRunAutoAnimate();
                        else if (tool.id === 'ai_voice') props.onToggleVoice();
                        else props.onOpenAiMcpHub();
                      }}
                      className="px-2 py-2 rounded-lg border border-[#252b40] bg-[#161a29] hover:border-[#7c3aed]/60 text-left cursor-pointer"
                    >
                      <div className="text-[11px] font-semibold text-slate-100 truncate">
                        {tool.name}
                      </div>
                      <div className="text-[9.5px] text-slate-400 truncate">{tool.function}</div>
                    </button>
                  ))}
                </div>

                <div className="pt-2 border-t border-[#22273a] space-y-2">
                  <AiPcbBuilderWidget onBuildPcb={props.onBuildAiPcb} />
                  <button
                    type="button"
                    data-testid="canva-ai-sync-mcp-btn"
                    onClick={props.onSyncAllMcpApps}
                    className="w-full h-8 rounded-lg border border-emerald-400/50 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-100 text-[11px] font-semibold cursor-pointer"
                  >
                    AI Control: Sync All MCP Apps
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </aside>
  );
};
