import { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Box,
  Camera,
  Check,
  ClipboardPaste,
  Combine,
  Copy,
  Cpu,
  Crosshair,
  Download,
  Gamepad2,
  Grid3X3,
  Hand,
  Image as ImageIcon,
  Keyboard,
  Layers,
  Magnet,
  Pause,
  PenTool,
  QrCode,
  Redo2,
  RotateCcw,
  RotateCw,
  Ruler,
  ScanLine,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Undo2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  HandDrawPrimitiveType,
  MeasurementUnit,
  ModularAssemblyKind,
  StudioBackgroundConfig,
  StudioBackgroundPreset,
} from '../types/hololab';
import {
  PHOTOSHOP_TOOLS,
  type PhotoshopToolId,
} from '../utils/photoshopToolsLogic';
import { STUDIO_BACKGROUND_OPTIONS } from '../utils/unifiedStudioLogic';
import { HAND_DRAW_SHAPES } from '../utils/handDrawLogic';

type MenuDropdownId =
  | 'file'
  | 'edit'
  | 'view'
  | 'object'
  | 'tools'
  | 'background'
  | 'library'
  | null;

const STUDIO_SHORTCUT_ITEMS: ReadonlyArray<{
  category: 'Clipboard & Edit' | 'Transform & Measure' | 'Photoshop Tools';
  keys: string;
  action: string;
}> = [
  { category: 'Clipboard & Edit', keys: 'Ctrl + C', action: 'Copy selected 3D object(s)' },
  { category: 'Clipboard & Edit', keys: 'Ctrl + P / Ctrl + V', action: 'Paste copied 3D object(s)' },
  { category: 'Clipboard & Edit', keys: 'Ctrl + X', action: 'Cut selected 3D object(s)' },
  { category: 'Clipboard & Edit', keys: 'Ctrl + D / Ctrl + J', action: 'Duplicate selected object(s)' },
  { category: 'Clipboard & Edit', keys: 'Ctrl + Z / Ctrl + Y', action: 'Undo / Redo' },
  { category: 'Clipboard & Edit', keys: 'Ctrl + A', action: 'Select all drawn 3D objects' },
  { category: 'Clipboard & Edit', keys: 'Delete / Backspace', action: 'Delete selected object(s)' },
  { category: 'Clipboard & Edit', keys: 'Esc', action: 'Deselect all / Close dropdown' },
  { category: 'Transform & Measure', keys: '] / [', action: 'Increase / Decrease selected object size (+10% / -10%)' },
  { category: 'Transform & Measure', keys: 'R / Shift + R', action: 'Rotate selected object Y +15° / -15°' },
  { category: 'Transform & Measure', keys: 'G', action: 'Toggle 3D Coordinate Grid & XYZ Markers' },
  { category: 'Transform & Measure', keys: 'Shift + M', action: 'Toggle 3D CAD Size Measure Rulers' },
  { category: 'Transform & Measure', keys: 'W A S D / Q E', action: 'Drive / Move 3D Object in Game Mode' },
  { category: 'Transform & Measure', keys: 'X', action: 'Swap Photoshop Foreground / Background Color' },
  ...PHOTOSHOP_TOOLS.map((t) => ({
    category: 'Photoshop Tools' as const,
    keys: t.shortcut,
    action: `${t.label} — ${t.description}`,
  })),
];

export interface StudioMenuBarProps {
  activePsTool: PhotoshopToolId;
  psDockVisible: boolean;
  onTogglePsDock: () => void;
  handDrawOpen: boolean;
  onToggleHandDrawOpen: () => void;
  soloCanvas: boolean;
  onToggleSoloCanvas: () => void;
  liveCameraBg: boolean;
  onToggleLiveCameraBg: () => void;
  studioBackground: StudioBackgroundConfig;
  onSelectBackgroundPreset: (preset: StudioBackgroundPreset) => void;
  onApplyCustomBackgroundPrompt: (prompt: string) => void;
  coordGridVisible: boolean;
  onToggleCoordGrid: () => void;
  coordGridShadowIntensity: number;
  onCoordGridShadowIntensityChange: (val: number) => void;
  sizeMeasureVisible: boolean;
  onToggleSizeMeasure: () => void;
  measurementUnit: MeasurementUnit;
  onMeasurementUnitChange: (unit: MeasurementUnit) => void;
  onResetAxisOrigin: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  hasSelectedDrawn: boolean;
  canDeleteSelectedAny: boolean;
  clipboardCount: number;
  drawnCount: number;
  onCopySelected: () => void;
  onCutSelected: () => void;
  onPasteClipboard: () => void;
  onDuplicateSelected: () => void;
  onSelectAllDrawn: () => void;
  onDeleteSelectedAny: () => void;
  onCenterSelected: () => void;
  onRotateSelectedByDeg: (deltaDeg: number) => void;
  onScaleSelectedByDelta: (deltaMult: number) => void;
  onSnapMatchSelected: () => void;
  onMergeSelected: () => void;
  canMatchPair: boolean;
  onClearAllDrawn: () => void;
  onExportJson: () => void;
  onExportGlb: () => void;
  onImport3DModelFile: () => void;
  onOpenImageTo3DTab: () => void;
  onOpenEceLabTab: () => void;
  onOpenAiMcpHub: () => void;
  onOpenQrDownload: () => void;
  gameDriveActive: boolean;
  onToggleGameDrive: () => void;
  handDrawTrackingActive: boolean;
  onToggleHandDrawTracking: () => void;
  gestureVoiceFeedbackEnabled: boolean;
  onToggleGestureVoiceFeedback: () => void;
  onTriggerAutoAssemblyAnimation: () => void;
  onQuickSpawnShape: (shape: HandDrawPrimitiveType) => void;
  onQuickBuildModular: (kind: ModularAssemblyKind) => void;
  autoRotateEnabled?: boolean;
  onToggleAutoRotate?: () => void;
  onOpenCameraScanner?: () => void;
  onOpenLive3DCreator?: () => void;
  hudSettingsOpen?: boolean;
  onToggleHudSettings?: () => void;
  semanticInspectorOpen?: boolean;
  onToggleSemanticInspector?: () => void;
  fourSideRotateEnabled?: boolean;
  onToggleFourSideRotate?: () => void;
  blenderCompleteOpen?: boolean;
  onToggleBlenderComplete?: () => void;
}

export function StudioMenuBar({
  activePsTool,
  psDockVisible,
  onTogglePsDock,
  handDrawOpen,
  onToggleHandDrawOpen,
  soloCanvas,
  onToggleSoloCanvas,
  liveCameraBg,
  onToggleLiveCameraBg,
  studioBackground,
  onSelectBackgroundPreset,
  onApplyCustomBackgroundPrompt,
  coordGridVisible,
  onToggleCoordGrid,
  coordGridShadowIntensity,
  onCoordGridShadowIntensityChange,
  sizeMeasureVisible,
  onToggleSizeMeasure,
  measurementUnit,
  onMeasurementUnitChange,
  onResetAxisOrigin,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  hasSelectedDrawn,
  canDeleteSelectedAny,
  clipboardCount,
  drawnCount,
  onCopySelected,
  onCutSelected,
  onPasteClipboard,
  onDuplicateSelected,
  onSelectAllDrawn,
  onDeleteSelectedAny,
  onCenterSelected,
  onRotateSelectedByDeg,
  onScaleSelectedByDelta,
  onSnapMatchSelected,
  onMergeSelected,
  canMatchPair,
  onClearAllDrawn,
  onExportJson,
  onExportGlb,
  onImport3DModelFile,
  onOpenImageTo3DTab,
  onOpenEceLabTab,
  onOpenAiMcpHub,
  onOpenQrDownload,
  gameDriveActive,
  onToggleGameDrive,
  handDrawTrackingActive,
  onToggleHandDrawTracking,
  gestureVoiceFeedbackEnabled,
  onToggleGestureVoiceFeedback,
  onTriggerAutoAssemblyAnimation,
  onQuickSpawnShape,
  onQuickBuildModular,
  autoRotateEnabled = true,
  onToggleAutoRotate,
  onOpenCameraScanner,
  onOpenLive3DCreator,
  hudSettingsOpen = false,
  onToggleHudSettings,
  semanticInspectorOpen = false,
  onToggleSemanticInspector,
  fourSideRotateEnabled = false,
  onToggleFourSideRotate,
  blenderCompleteOpen = false,
  onToggleBlenderComplete,
}: StudioMenuBarProps) {
  const [openMenu, setOpenMenu] = useState<MenuDropdownId>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [customBgInput, setCustomBgInput] = useState('');
  const [libraryQuery, setLibraryQuery] = useState('');
  const barRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setShortcutsOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onEsc);
    };
  }, []);

  const runAndClose = (fn: () => void) => {
    fn();
    setOpenMenu(null);
  };

  const activeToolMeta =
    PHOTOSHOP_TOOLS.find((t) => t.id === activePsTool) ?? PHOTOSHOP_TOOLS[0];

  const menuBtnClass = (active: boolean) =>
    `w-full h-7 px-2 rounded-md text-[11px] font-medium tracking-[-0.01em] transition-colors duration-150 cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap leading-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 ${
      active
        ? 'bg-sky-500/18 text-sky-100 border border-sky-400/40'
        : 'bg-transparent text-slate-300 hover:bg-white/[0.07] hover:text-white border border-transparent'
    }`;

  const itemBtnClass =
    'w-full flex items-center justify-between gap-3 px-2.5 py-1.5 text-left text-[11.5px] text-slate-200 hover:bg-sky-500/15 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed rounded-md transition-colors cursor-pointer';

  const quickLibraryShapes = libraryQuery.trim()
    ? HAND_DRAW_SHAPES.filter((s) =>
        `${s.label} ${s.family}`.toLowerCase().includes(libraryQuery.trim().toLowerCase())
      ).slice(0, 16)
    : HAND_DRAW_SHAPES.slice(0, 16);

  return (
    <>
      <header
        ref={barRef}
        data-testid="studio-menu-bar"
        aria-label="Application Menu Bar"
        className="w-full border-b border-white/[0.07] px-3.5 py-3 flex flex-col gap-2.5 select-none shrink-0"
      >
        {/* Row 1: Primary Studio, Live 3D Creator & Semantic Scene Inspector Launchers */}
        <div
          className={`grid gap-1.5 w-full ${
            onOpenLive3DCreator && onToggleSemanticInspector ? 'grid-cols-3' : 'grid-cols-2'
          }`}
        >
          <button
            type="button"
            onClick={onToggleHandDrawOpen}
            aria-expanded={handDrawOpen}
            aria-label={handDrawOpen ? 'Close 3D Studio Panel' : 'Open 3D Studio Panel'}
            data-testid="hand-draw-toggle-btn"
            className={`w-full h-8 px-2 rounded-lg border text-[11px] font-semibold tracking-[-0.01em] inline-flex items-center justify-center gap-1.5 leading-none transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 ${
              handDrawOpen
                ? 'bg-sky-500 text-slate-950 border-sky-400'
                : 'bg-white/[0.04] text-slate-100 border-white/[0.09] hover:bg-white/[0.08] hover:border-white/[0.16]'
            }`}
          >
            <PenTool className={`w-3.5 h-3.5 shrink-0 ${handDrawOpen ? 'text-slate-950' : 'text-sky-400'}`} />
            <span className="truncate">Studio</span>
            {drawnCount > 0 && (
              <span
                className={`text-[10px] font-mono-tabular leading-none ${
                  handDrawOpen ? 'text-slate-900/80' : 'text-slate-400'
                }`}
              >
                · {drawnCount}
              </span>
            )}
          </button>

          {onOpenLive3DCreator && (
            <button
              type="button"
              data-testid="open-live-3d-creator-btn"
              onClick={onOpenLive3DCreator}
              title="Live 3D Object Creating — Capture real object on camera, analyze in 3D & build multi-part model"
              className="w-full h-8 px-2 rounded-lg border border-sky-400/30 bg-sky-500/12 text-sky-100 hover:bg-sky-500/22 hover:border-sky-300/50 text-[11px] font-semibold tracking-[-0.01em] inline-flex items-center justify-center gap-1.5 leading-none transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
            >
              <Camera className="w-3.5 h-3.5 text-sky-300 shrink-0" />
              <span className="truncate">Live 3D</span>
            </button>
          )}

          {onToggleSemanticInspector && (
            <button
              type="button"
              data-testid="toggle-semantic-inspector-btn"
              aria-pressed={semanticInspectorOpen}
              aria-label="Semantic Inspector"
              onClick={onToggleSemanticInspector}
              title="Toggle Real-Time Semantic Scene Inspector & Logical Assembly Merge Suggestions"
              className={`w-full h-8 px-2 rounded-lg border text-[11px] font-semibold tracking-[-0.01em] inline-flex items-center justify-center gap-1.5 leading-none transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 ${
                semanticInspectorOpen
                  ? 'border-sky-400 bg-sky-500 text-slate-950'
                  : 'border-white/[0.09] bg-white/[0.04] text-slate-100 hover:bg-white/[0.08] hover:border-white/[0.16]'
              }`}
            >
              <Combine className={`w-3.5 h-3.5 shrink-0 ${semanticInspectorOpen ? 'text-slate-950' : 'text-sky-400'}`} />
              <span className="truncate">Semantic</span>
            </button>
          )}
        </div>

        {/* Row 2: Application Menu Bar (Balanced 12-col Grid: 4 equal top items + 3 equal bottom items) */}
        <div className="grid grid-cols-12 gap-1 w-full rounded-lg bg-white/[0.025] border border-white/[0.07] p-1">

          {/* FILE MENU */}
          <div className="relative col-span-3">
            <button
              type="button"
              data-testid="menu-file-btn"
              aria-expanded={openMenu === 'file'}
              onClick={() => setOpenMenu(openMenu === 'file' ? null : 'file')}
              className={menuBtnClass(openMenu === 'file')}
            >
              File
            </button>
            {openMenu === 'file' && (
              <div
                role="menu"
                data-testid="menu-file-dropdown"
                className="fixed left-2 top-11 md:absolute md:left-0 md:top-8 w-60 max-w-[calc(100vw-1rem)] rounded-lg bg-[#081224] border border-slate-700/90 shadow-2xl p-1.5 space-y-0.5 z-50"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runAndClose(onImport3DModelFile)}
                  className={itemBtnClass}
                >
                  <span className="flex items-center gap-2">
                    <Upload className="w-3.5 h-3.5 text-amber-300" />
                    Import 3D Model (.GLB/.OBJ/.STL)
                  </span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runAndClose(onOpenImageTo3DTab)}
                  className={itemBtnClass}
                >
                  <span className="flex items-center gap-2">
                    <ImageIcon className="w-3.5 h-3.5 text-fuchsia-300" />
                    Image to 3D Studio…
                  </span>
                </button>
                <div className="my-1 border-t border-slate-800" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runAndClose(onExportJson)}
                  className={itemBtnClass}
                >
                  <span className="flex items-center gap-2">
                    <Download className="w-3.5 h-3.5 text-sky-300" />
                    Export Scene JSON
                  </span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runAndClose(onExportGlb)}
                  className={itemBtnClass}
                >
                  <span className="flex items-center gap-2">
                    <Download className="w-3.5 h-3.5 text-emerald-300" />
                    Export Unified 3D (.GLB)
                  </span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runAndClose(onOpenQrDownload)}
                  className={itemBtnClass}
                >
                  <span className="flex items-center gap-2">
                    <QrCode className="w-3.5 h-3.5 text-cyan-300" />
                    Mobile QR 3D Download…
                  </span>
                </button>
                <div className="my-1 border-t border-slate-800" />
                <button
                  type="button"
                  role="menuitem"
                  disabled={drawnCount === 0}
                  onClick={() => runAndClose(onClearAllDrawn)}
                  className={`${itemBtnClass} text-red-300 hover:bg-red-500/20`}
                >
                  <span className="flex items-center gap-2">
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear All Drawn Objects
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* EDIT MENU */}
          <div className="relative col-span-3">
            <button
              type="button"
              data-testid="menu-edit-btn"
              aria-expanded={openMenu === 'edit'}
              onClick={() => setOpenMenu(openMenu === 'edit' ? null : 'edit')}
              className={menuBtnClass(openMenu === 'edit')}
            >
              Edit
            </button>
            {openMenu === 'edit' && (
              <div
                role="menu"
                data-testid="menu-edit-dropdown"
                className="fixed left-2 top-11 md:absolute md:left-0 md:top-8 w-60 max-w-[calc(100vw-1rem)] rounded-lg bg-[#081224] border border-slate-700/90 shadow-2xl p-1.5 space-y-0.5 z-50"
              >
                <button type="button" role="menuitem" disabled={!canUndo} onClick={() => runAndClose(onUndo)} className={itemBtnClass}>
                  <span className="flex items-center gap-2"><Undo2 className="w-3.5 h-3.5" />Undo</span>
                  <span className="text-[10px] font-mono-tabular text-slate-400">Ctrl+Z</span>
                </button>
                <button type="button" role="menuitem" disabled={!canRedo} onClick={() => runAndClose(onRedo)} className={itemBtnClass}>
                  <span className="flex items-center gap-2"><Redo2 className="w-3.5 h-3.5" />Redo</span>
                  <span className="text-[10px] font-mono-tabular text-slate-400">Ctrl+Y</span>
                </button>
                <div className="my-1 border-t border-slate-800" />
                <button type="button" role="menuitem" disabled={!hasSelectedDrawn && drawnCount === 0} onClick={() => runAndClose(onCopySelected)} className={itemBtnClass}>
                  <span className="flex items-center gap-2"><Copy className="w-3.5 h-3.5 text-sky-300" />Copy Selected</span>
                  <span className="text-[10px] font-mono-tabular text-slate-400">Ctrl+C</span>
                </button>
                <button type="button" role="menuitem" disabled={clipboardCount === 0} onClick={() => runAndClose(onPasteClipboard)} className={itemBtnClass}>
                  <span className="flex items-center gap-2"><ClipboardPaste className="w-3.5 h-3.5 text-emerald-300" />Paste Object</span>
                  <span className="text-[10px] font-mono-tabular text-slate-400">Ctrl+P / V</span>
                </button>
                <button type="button" role="menuitem" disabled={!hasSelectedDrawn && drawnCount === 0} onClick={() => runAndClose(onCutSelected)} className={itemBtnClass}>
                  <span className="flex items-center gap-2"><Scissors className="w-3.5 h-3.5 text-amber-300" />Cut Selected</span>
                  <span className="text-[10px] font-mono-tabular text-slate-400">Ctrl+X</span>
                </button>
                <button type="button" role="menuitem" disabled={!hasSelectedDrawn && drawnCount === 0} onClick={() => runAndClose(onDuplicateSelected)} className={itemBtnClass}>
                  <span className="flex items-center gap-2"><Copy className="w-3.5 h-3.5 text-purple-300" />Duplicate Selected</span>
                  <span className="text-[10px] font-mono-tabular text-slate-400">Ctrl+D</span>
                </button>
                <div className="my-1 border-t border-slate-800" />
                <button type="button" role="menuitem" disabled={drawnCount === 0} onClick={() => runAndClose(onSelectAllDrawn)} className={itemBtnClass}>
                  <span>Select All Drawn</span>
                  <span className="text-[10px] font-mono-tabular text-slate-400">Ctrl+A</span>
                </button>
                <button type="button" role="menuitem" disabled={!canDeleteSelectedAny} onClick={() => runAndClose(onDeleteSelectedAny)} className={`${itemBtnClass} text-red-300 hover:bg-red-500/20`}>
                  <span className="flex items-center gap-2"><Trash2 className="w-3.5 h-3.5" />Delete Selected</span>
                  <span className="text-[10px] font-mono-tabular text-slate-400">Del</span>
                </button>
              </div>
            )}
          </div>

          {/* VIEW MENU */}
          <div className="relative col-span-3">
            <button
              type="button"
              data-testid="menu-view-btn"
              aria-expanded={openMenu === 'view'}
              onClick={() => setOpenMenu(openMenu === 'view' ? null : 'view')}
              className={menuBtnClass(openMenu === 'view')}
            >
              View
            </button>
            {openMenu === 'view' && (
              <div
                role="menu"
                data-testid="menu-view-dropdown"
                className="fixed left-2 top-11 md:absolute md:left-0 md:top-8 w-68 max-w-[calc(100vw-1rem)] rounded-lg bg-[#081224] border border-slate-700/90 shadow-2xl p-1.5 space-y-0.5 z-50"
              >
                <button type="button" role="menuitemcheckbox" aria-checked={coordGridVisible} data-testid="menu-item-coord-grid" onClick={() => runAndClose(onToggleCoordGrid)} className={itemBtnClass}>
                  <span className="flex items-center gap-2"><Grid3X3 className="w-3.5 h-3.5 text-cyan-400" /><span>3D Coordinate Grid &amp; XYZ</span></span>
                  <span className="flex items-center gap-1.5"><span className="text-[10px] font-mono-tabular text-slate-400">G</span>{coordGridVisible && <Check className="w-3.5 h-3.5 text-cyan-300" />}</span>
                </button>
                {coordGridVisible && (
                  <div className="px-2.5 py-1.5 rounded bg-slate-900/75 border border-cyan-500/25 space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="flex items-center gap-1 text-cyan-200 font-medium"><SlidersHorizontal className="w-3 h-3" />Grid Shadow Intensity</span>
                      <span className="font-mono-tabular text-cyan-300">{Math.round(coordGridShadowIntensity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={Math.round(coordGridShadowIntensity * 100)}
                      onChange={(e) => onCoordGridShadowIntensityChange(Number(e.target.value) / 100)}
                      aria-label="Grid shadow intensity"
                      className="w-full h-1.5 accent-cyan-400 cursor-pointer"
                    />
                  </div>
                )}
                <button type="button" role="menuitemcheckbox" aria-checked={liveCameraBg} data-testid="menu-item-live-cam-bg" onClick={() => runAndClose(onToggleLiveCameraBg)} className={itemBtnClass}>
                  <span className="flex items-center gap-2"><Camera className="w-3.5 h-3.5 text-emerald-400" /><span>Live Camera BG (AR)</span></span>
                  {liveCameraBg && <Check className="w-3.5 h-3.5 text-emerald-300" />}
                </button>
                <button type="button" role="menuitemcheckbox" aria-checked={sizeMeasureVisible} data-testid="menu-item-size-measure" onClick={() => runAndClose(onToggleSizeMeasure)} className={itemBtnClass}>
                  <span className="flex items-center gap-2"><Ruler className="w-3.5 h-3.5 text-amber-300" /><span>3D Size Measure Rulers</span></span>
                  <span className="flex items-center gap-1.5"><span className="text-[10px] font-mono-tabular text-slate-400">Shift+M</span>{sizeMeasureVisible && <Check className="w-3.5 h-3.5 text-amber-300" />}</span>
                </button>
                <div className="px-2.5 py-1 flex items-center justify-between gap-2 text-[10px] text-slate-300">
                  <span>Measure Unit</span>
                  <div className="flex items-center gap-1">
                    {(['cm', 'mm', 'm', 'in'] as const).map((unit) => (
                      <button
                        key={unit}
                        type="button"
                        onClick={() => onMeasurementUnitChange(unit)}
                        className={`px-1.5 py-0.5 rounded font-mono-tabular uppercase cursor-pointer ${
                          measurementUnit === unit ? 'bg-amber-400 text-slate-950 font-bold' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {unit}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="my-1 border-t border-slate-800" />
                <button type="button" role="menuitemcheckbox" aria-checked={soloCanvas} onClick={() => runAndClose(onToggleSoloCanvas)} className={itemBtnClass}>
                  <span>Solo 3D Drawing Canvas</span>
                  {soloCanvas && <Check className="w-3.5 h-3.5 text-sky-300" />}
                </button>
                <button type="button" role="menuitemcheckbox" aria-checked={psDockVisible} data-testid="menu-item-ps-dock" onClick={() => runAndClose(onTogglePsDock)} className={itemBtnClass}>
                  <span>Photoshop All-Tools Dock</span>
                  {psDockVisible && <Check className="w-3.5 h-3.5 text-sky-300" />}
                </button>
                <button type="button" role="menuitemcheckbox" aria-checked={hudSettingsOpen} data-testid="menu-item-hud-settings" onClick={() => runAndClose(() => onToggleHudSettings?.())} className={itemBtnClass}>
                  <span className="flex items-center gap-2"><SlidersHorizontal className="w-3.5 h-3.5 text-cyan-300" /><span>HUD Settings &amp; Tamil Voice Card</span></span>
                  {hudSettingsOpen && <Check className="w-3.5 h-3.5 text-cyan-300" />}
                </button>
                <button type="button" role="menuitemcheckbox" aria-checked={gestureVoiceFeedbackEnabled} data-testid="menu-item-tamil-gesture-voice" onClick={() => runAndClose(onToggleGestureVoiceFeedback)} className={itemBtnClass}>
                  <span className="flex items-center gap-2"><Volume2 className="w-3.5 h-3.5 text-emerald-300" /><span>Tamil Gesture Voice Feedback</span></span>
                  {gestureVoiceFeedbackEnabled && <Check className="w-3.5 h-3.5 text-emerald-300" />}
                </button>
                <button type="button" role="menuitem" onClick={() => runAndClose(onResetAxisOrigin)} className={itemBtnClass}>
                  <span className="flex items-center gap-2"><RotateCcw className="w-3.5 h-3.5 text-sky-300" /><span>Reset Axis Origin (0,0,0)</span></span>
                </button>
              </div>
            )}
          </div>

          {/* OBJECT MENU */}
          <div className="relative col-span-3">
            <button
              type="button"
              data-testid="menu-object-btn"
              aria-expanded={openMenu === 'object'}
              onClick={() => setOpenMenu(openMenu === 'object' ? null : 'object')}
              className={menuBtnClass(openMenu === 'object')}
            >
              Object
            </button>
            {openMenu === 'object' && (
              <div
                role="menu"
                data-testid="menu-object-dropdown"
                className="fixed left-2 top-11 md:absolute md:left-0 md:top-8 w-60 max-w-[calc(100vw-1rem)] rounded-lg bg-[#081224] border border-slate-700/90 shadow-2xl p-1.5 space-y-0.5 z-50"
              >
                <button type="button" role="menuitem" onClick={() => runAndClose(onTriggerAutoAssemblyAnimation)} className={itemBtnClass}>
                  <span className="flex items-center gap-2"><Sparkles className="w-3.5 h-3.5 text-amber-300" />Automated Assembly Animation</span>
                </button>
                <div className="my-1 border-t border-slate-800" />
                <button type="button" role="menuitem" disabled={!hasSelectedDrawn} onClick={() => runAndClose(onCenterSelected)} className={itemBtnClass}>
                  <span className="flex items-center gap-2"><Crosshair className="w-3.5 h-3.5 text-sky-300" />Center on Draw Plane</span>
                </button>
                <button type="button" role="menuitem" disabled={!canMatchPair} onClick={() => runAndClose(onSnapMatchSelected)} className={itemBtnClass}>
                  <span className="flex items-center gap-2"><Magnet className="w-3.5 h-3.5 text-emerald-300" />Snap Match Pair</span>
                </button>
                <button type="button" role="menuitem" disabled={!canMatchPair} onClick={() => runAndClose(onMergeSelected)} className={itemBtnClass}>
                  <span className="flex items-center gap-2"><Combine className="w-3.5 h-3.5 text-amber-300" />Match &amp; Merge</span>
                </button>
                <div className="my-1 border-t border-slate-800" />
                <button type="button" role="menuitem" disabled={!hasSelectedDrawn} onClick={() => runAndClose(() => onRotateSelectedByDeg(15))} className={itemBtnClass}>
                  <span>Rotate Y +15°</span><span className="text-[10px] font-mono-tabular text-slate-400">R</span>
                </button>
                <button type="button" role="menuitem" disabled={!hasSelectedDrawn} onClick={() => runAndClose(() => onRotateSelectedByDeg(-15))} className={itemBtnClass}>
                  <span>Rotate Y -15°</span><span className="text-[10px] font-mono-tabular text-slate-400">Shift+R</span>
                </button>
                <button type="button" role="menuitem" disabled={!hasSelectedDrawn} onClick={() => runAndClose(() => onScaleSelectedByDelta(0.1))} className={itemBtnClass}>
                  <span>Size Increase (+10%)</span><span className="text-[10px] font-mono-tabular text-slate-400">]</span>
                </button>
                <button type="button" role="menuitem" disabled={!hasSelectedDrawn} onClick={() => runAndClose(() => onScaleSelectedByDelta(-0.1))} className={itemBtnClass}>
                  <span>Size Decrease (-10%)</span><span className="text-[10px] font-mono-tabular text-slate-400">[</span>
                </button>
              </div>
            )}
          </div>

          {/* SHAPES & OBJECTS MENU LIBRARY */}
          <div className="relative col-span-4">
            <button
              type="button"
              data-testid="menu-shapes-library-btn"
              aria-expanded={openMenu === 'library'}
              onClick={() => setOpenMenu(openMenu === 'library' ? null : 'library')}
              className={menuBtnClass(openMenu === 'library')}
            >
              <Layers className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>Library</span>
            </button>
            {openMenu === 'library' && (
              <div
                role="menu"
                data-testid="menu-shapes-library-dropdown"
                className="fixed left-2 top-11 md:absolute md:left-0 md:top-8 w-72 max-w-[calc(100vw-1rem)] rounded-lg bg-[#081224] border border-slate-700/90 shadow-2xl p-2 space-y-2 z-50"
              >
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  Instant 3D Objects (Step-by-Step)
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {(['car', 'fan', 'door', 'house'] as ModularAssemblyKind[]).map((kind) => (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => runAndClose(() => onQuickBuildModular(kind))}
                      className="py-1 rounded bg-slate-900 border border-slate-700 hover:border-amber-400 text-[10.5px] font-semibold capitalize text-amber-200 cursor-pointer"
                    >
                      {kind}
                    </button>
                  ))}
                </div>
                <div className="border-t border-slate-800 pt-1.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-bold uppercase tracking-wider text-sky-300">
                      120+ 3D Shapes Library
                    </span>
                    <span className="font-mono-tabular text-slate-400">{HAND_DRAW_SHAPES.length} shapes</span>
                  </div>
                  <input
                    type="text"
                    value={libraryQuery}
                    onChange={(e) => setLibraryQuery(e.target.value)}
                    placeholder="Filter shapes (gear, star, dome, pipe...)"
                    className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-700 text-[11px] text-slate-100 focus:outline-none focus:border-sky-400"
                  />
                  <div className="grid grid-cols-2 gap-1 max-h-44 overflow-y-auto">
                    {quickLibraryShapes.map((shape) => (
                      <button
                        key={shape.id}
                        type="button"
                        onClick={() => runAndClose(() => onQuickSpawnShape(shape.id))}
                        className="px-2 py-1 rounded bg-slate-900 border border-slate-800 hover:border-sky-400 text-[10px] text-left text-slate-200 truncate cursor-pointer"
                      >
                        {shape.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* MULTI-TYPE SIMULATION BACKGROUND MENU */}
          <div className="relative col-span-4">
            <button
              type="button"
              data-testid="menu-background-btn"
              aria-expanded={openMenu === 'background'}
              onClick={() => setOpenMenu(openMenu === 'background' ? null : 'background')}
              className={menuBtnClass(openMenu === 'background' || studioBackground.preset !== 'stark_lab' || liveCameraBg)}
            >
              <ImageIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>Background</span>
            </button>
            {openMenu === 'background' && (
              <div
                role="menu"
                data-testid="menu-background-dropdown"
                className="fixed left-2 top-11 md:absolute md:left-0 md:top-8 w-72 max-w-[calc(100vw-1rem)] rounded-lg bg-[#081224] border border-slate-700/90 shadow-2xl p-2 space-y-2 z-50"
              >
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  Real-Time Camera &amp; 3D Simulation Backgrounds
                </div>
                <div className="space-y-0.5">
                  {STUDIO_BACKGROUND_OPTIONS.map((opt) => {
                    const active =
                      opt.id === 'live_camera'
                        ? liveCameraBg
                        : !liveCameraBg && studioBackground.preset === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`bg-option-${opt.id}`}
                        onClick={() => runAndClose(() => onSelectBackgroundPreset(opt.id))}
                        className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded text-left text-[11px] cursor-pointer ${
                          active
                            ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-100'
                            : 'text-slate-200 hover:bg-slate-800 border border-transparent'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-semibold truncate">{opt.label}</div>
                          <div className="text-[9.5px] text-slate-400 truncate">{opt.description}</div>
                        </div>
                        {active && <Check className="w-3.5 h-3.5 text-emerald-300 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!customBgInput.trim()) return;
                    onApplyCustomBackgroundPrompt(customBgInput.trim());
                    setCustomBgInput('');
                    setOpenMenu(null);
                  }}
                  className="pt-1.5 border-t border-slate-800 space-y-1"
                >
                  <div className="text-[10px] font-semibold text-sky-300">
                    Custom Simulation Prompt (EN / தமிழ்)
                  </div>
                  <div className="flex gap-1">
                    <input
                      type="text"
                      data-testid="custom-bg-prompt-input"
                      value={customBgInput}
                      onChange={(e) => setCustomBgInput(e.target.value)}
                      placeholder="Car road & traffic / கார் ரோடு..."
                      className="flex-1 min-w-0 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-[10.5px] text-slate-100 focus:outline-none focus:border-emerald-400"
                    />
                    <button
                      type="submit"
                      data-testid="custom-bg-prompt-submit"
                      className="px-2 py-1 rounded bg-emerald-500 text-slate-950 text-[10px] font-bold hover:bg-emerald-400 cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>

          {/* TOOLS & LABS DROPDOWN */}
          <div className="relative col-span-4">
            <button
              type="button"
              data-testid="menu-tools-btn"
              aria-expanded={openMenu === 'tools'}
              onClick={() => setOpenMenu(openMenu === 'tools' ? null : 'tools')}
              className={menuBtnClass(openMenu === 'tools')}
            >
              Tools
            </button>
            {openMenu === 'tools' && (
              <div
                role="menu"
                data-testid="menu-tools-dropdown"
                className="fixed left-2 top-11 md:absolute md:left-0 md:top-8 w-64 max-w-[calc(100vw-1rem)] rounded-lg bg-[#081224] border border-slate-700/90 shadow-2xl p-1.5 space-y-0.5 z-50"
              >
                <button type="button" role="menuitem" data-testid="menu-image-to-3d-btn" onClick={() => runAndClose(onOpenImageTo3DTab)} className={itemBtnClass}>
                  <span className="flex items-center gap-2"><ImageIcon className="w-3.5 h-3.5 text-fuchsia-300" />Image to 3D Studio…</span>
                </button>
                <button type="button" role="menuitem" onClick={() => runAndClose(onOpenEceLabTab)} className={itemBtnClass}>
                  <span className="flex items-center gap-2"><Cpu className="w-3.5 h-3.5 text-emerald-300" />ECE / Online PCB Library</span>
                </button>
                {onOpenLive3DCreator && (
                  <button
                    type="button"
                    role="menuitem"
                    data-testid="menu-live-3d-creator-btn"
                    onClick={() => runAndClose(onOpenLive3DCreator)}
                    className={itemBtnClass}
                  >
                    <span className="flex items-center gap-2">
                      <Camera className="w-3.5 h-3.5 text-sky-300" />
                      Live 3D Object Creator…
                    </span>
                  </button>
                )}
                {onOpenCameraScanner && (
                  <button type="button" role="menuitem" onClick={() => runAndClose(onOpenCameraScanner)} className={itemBtnClass}>
                    <span className="flex items-center gap-2"><ScanLine className="w-3.5 h-3.5 text-cyan-300" />Live Camera 3D Scanner…</span>
                  </button>
                )}
                <div className="my-1 border-t border-slate-800" />
                {onToggleBlenderComplete && (
                  <button
                    type="button"
                    role="menuitemcheckbox"
                    aria-checked={blenderCompleteOpen}
                    data-testid="menu-open-blender-complete-btn"
                    onClick={() => runAndClose(onToggleBlenderComplete)}
                    className={itemBtnClass}
                  >
                    <span className="flex items-center gap-2">
                      <Box className="w-3.5 h-3.5 text-amber-300" />
                      Blender A–Z Studio…
                    </span>
                    {blenderCompleteOpen && <Check className="w-3.5 h-3.5 text-amber-300" />}
                  </button>
                )}
                {onToggleFourSideRotate && (
                  <button
                    type="button"
                    role="menuitemcheckbox"
                    aria-checked={fourSideRotateEnabled}
                    data-testid="menu-toggle-four-side-rotate-btn"
                    onClick={() => runAndClose(onToggleFourSideRotate)}
                    className={itemBtnClass}
                  >
                    <span className="flex items-center gap-2">
                      <RotateCw className="w-3.5 h-3.5 text-sky-300" />
                      4-Side Rotate Buttons
                    </span>
                    {fourSideRotateEnabled && <Check className="w-3.5 h-3.5 text-sky-300" />}
                  </button>
                )}
                <button type="button" role="menuitem" onClick={() => runAndClose(onToggleGameDrive)} className={itemBtnClass}>
                  <span className="flex items-center gap-2"><Gamepad2 className="w-3.5 h-3.5 text-amber-300" />Game Drive Mode (WASD)</span>
                  {gameDriveActive && <Check className="w-3.5 h-3.5 text-amber-300" />}
                </button>
                <button type="button" role="menuitem" onClick={() => runAndClose(onOpenQrDownload)} className={itemBtnClass}>
                  <span className="flex items-center gap-2"><QrCode className="w-3.5 h-3.5 text-cyan-300" />Mobile QR 3D Download…</span>
                </button>
                <button type="button" role="menuitem" onClick={() => runAndClose(() => setShortcutsOpen(true))} className={itemBtnClass}>
                  <span className="flex items-center gap-2"><Keyboard className="w-3.5 h-3.5 text-sky-300" />Keyboard Shortcuts</span>
                </button>
              </div>
            )}
          </div>

        </div>

        {/* Row 3: Quick Action Grid (Uniform 3-Column Precision Grid for CSS Selectors 1..6 + Full-Width Undo/Redo/Delete Bar) */}
        <div className="grid grid-cols-3 gap-1.5 w-full">
          {/* Button 1 (CSS selector 1): Auto-Rotation ON/OFF Button */}
          {onToggleAutoRotate && (
            <button
              type="button"
              data-testid="toggle-auto-rotate-btn"
              aria-pressed={autoRotateEnabled}
              onClick={onToggleAutoRotate}
              title="Turn 3D Auto-Rotation ON or OFF immediately"
              className={`w-full h-8 px-2 rounded-lg border text-[11px] font-medium tracking-[-0.01em] inline-flex items-center justify-center gap-1.5 leading-none transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 ${
                autoRotateEnabled
                  ? 'bg-sky-500/14 border-sky-400/35 text-sky-100 hover:bg-sky-500/20'
                  : 'bg-white/[0.035] border-white/[0.08] text-slate-300 hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              {autoRotateEnabled ? (
                <RotateCw className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              ) : (
                <Pause className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              )}
              <span className="truncate">{autoRotateEnabled ? 'Auto ON' : 'Auto OFF'}</span>
            </button>
          )}

          {/* Button 2 (CSS selector 2): Live Camera 3D Object Scanner Launcher */}
          {onOpenCameraScanner && (
            <button
              type="button"
              data-testid="open-camera-scanner-btn"
              onClick={onOpenCameraScanner}
              title="Open Live Camera 3D Object Scanner"
              className="w-full h-8 px-2 rounded-lg border border-white/[0.08] bg-white/[0.035] text-slate-200 hover:bg-white/[0.08] hover:border-white/[0.15] hover:text-white text-[11px] font-medium tracking-[-0.01em] inline-flex items-center justify-center gap-1.5 leading-none transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
            >
              <ScanLine className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span className="truncate">Scan 3D</span>
            </button>
          )}

          {/* Button 3 (CSS selector 3): ECE Lab */}
          <button
            type="button"
            data-testid="menu-ece-lab-btn"
            onClick={onOpenEceLabTab}
            title="Open Online ECE Repo Store & 3,552+ PCB Simulator"
            className="w-full h-8 px-2 rounded-lg border border-white/[0.08] bg-white/[0.035] text-slate-200 hover:bg-white/[0.08] hover:border-white/[0.15] hover:text-white text-[11px] font-medium tracking-[-0.01em] inline-flex items-center justify-center gap-1.5 leading-none transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
          >
            <Cpu className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="truncate">ECE Lab</span>
          </button>

          {/* Button 4 (CSS selector 6): AI+MCP Hub */}
          <button
            type="button"
            data-testid="menu-ai-mcp-btn"
            onClick={onOpenAiMcpHub}
            title="All-in-One AI Chat (Gemini/Claude/ChatGPT MCP) & Blender/Paint 3D Bridges"
            className="w-full h-8 px-2 rounded-lg border border-white/[0.08] bg-white/[0.035] text-slate-200 hover:bg-white/[0.08] hover:border-white/[0.15] hover:text-white text-[11px] font-medium tracking-[-0.01em] inline-flex items-center justify-center gap-1.5 leading-none transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70"
          >
            <Bot className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span className="truncate">AI + MCP</span>
          </button>

          {/* Button 5 (CSS selector 5): UNIFIED HAND TRACKING CAMERA BUTTON */}
          <button
            type="button"
            data-testid="menu-hand-cam-btn"
            aria-pressed={handDrawTrackingActive}
            onClick={onToggleHandDrawTracking}
            title="Unified Hand Tracking Camera — touch/move objects, pinch-zoom, draw 3D, click UI buttons"
            className={`w-full h-8 px-2 rounded-lg border text-[11px] font-medium tracking-[-0.01em] inline-flex items-center justify-center gap-1.5 leading-none transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 ${
              handDrawTrackingActive
                ? 'bg-emerald-500/16 border-emerald-400/45 text-emerald-100 hover:bg-emerald-500/24'
                : 'bg-white/[0.035] border-white/[0.08] text-slate-200 hover:bg-white/[0.08] hover:border-white/[0.15] hover:text-white'
            }`}
          >
            <Hand className={`w-3.5 h-3.5 shrink-0 ${handDrawTrackingActive ? 'text-emerald-300' : 'text-slate-400'}`} />
            <span className="truncate">{handDrawTrackingActive ? 'Hand ON' : 'Hand Cam'}</span>
          </button>

          {/* Button 6 (CSS selector 4): VISUAL GESTURE-TO-VOICE TAMIL FEEDBACK TOGGLE */}
          <button
            type="button"
            data-testid="gesture-voice-feedback-toggle"
            aria-pressed={gestureVoiceFeedbackEnabled}
            onClick={onToggleGestureVoiceFeedback}
            title="Visual Gesture-to-Voice Tamil Confirmation (e.g. பகுதி இணைக்கப்பட்டது)"
            className={`w-full h-8 px-2 rounded-lg border text-[11px] font-medium tracking-[-0.01em] inline-flex items-center justify-center gap-1.5 leading-none transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 ${
              gestureVoiceFeedbackEnabled
                ? 'bg-sky-500/14 border-sky-400/35 text-sky-100 hover:bg-sky-500/20'
                : 'bg-white/[0.035] border-white/[0.08] text-slate-400 hover:bg-white/[0.08] hover:text-slate-200'
            }`}
          >
            {gestureVoiceFeedbackEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            )}
            <span className="truncate">தமிழ் Voice</span>
          </button>

          {/* Undo / Redo & Delete Selected Action Strip */}
          <div
            role="group"
            aria-label="Common Undo and Redo"
            className="col-span-2 grid grid-cols-2 h-8 rounded-lg border border-white/[0.08] bg-white/[0.025] overflow-hidden"
          >
            <button
              type="button"
              data-testid="common-undo-btn"
              disabled={!canUndo}
              onClick={onUndo}
              title="Undo (Ctrl+Z)"
              className="w-full h-full px-2 text-[11px] font-medium text-slate-300 hover:bg-white/[0.08] hover:text-white disabled:text-slate-500 disabled:hover:bg-transparent disabled:cursor-not-allowed inline-flex items-center justify-center gap-1.5 leading-none transition-colors cursor-pointer border-r border-white/[0.07]"
            >
              <Undo2 className="w-3.5 h-3.5 shrink-0" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              data-testid="common-redo-btn"
              disabled={!canRedo}
              onClick={onRedo}
              title="Redo (Ctrl+Y)"
              className="w-full h-full px-2 text-[11px] font-medium text-slate-300 hover:bg-white/[0.08] hover:text-white disabled:text-slate-500 disabled:hover:bg-transparent disabled:cursor-not-allowed inline-flex items-center justify-center gap-1.5 leading-none transition-colors cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5 shrink-0" />
              <span>Redo</span>
            </button>
          </div>

          {/* Delete Selected */}
          <button
            type="button"
            data-testid="hand-delete-selected-btn"
            disabled={!canDeleteSelectedAny}
            onClick={onDeleteSelectedAny}
            title="Delete selected 3D object or part (Del)"
            aria-label="Delete selected object"
            className="w-full h-8 px-2 rounded-lg border border-white/[0.08] bg-white/[0.025] text-rose-300/90 hover:bg-rose-500/15 hover:border-rose-400/40 hover:text-rose-200 disabled:text-slate-500 disabled:hover:bg-white/[0.025] disabled:hover:border-white/[0.08] disabled:cursor-not-allowed text-[11px] font-medium inline-flex items-center justify-center gap-1.5 leading-none transition-colors cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            <span>Delete</span>
          </button>

          <span
            data-testid="active-ps-tool-badge"
            className="hidden"
          >
            {activeToolMeta.label} ({activeToolMeta.shortcut})
          </span>
        </div>
      </header>

      {/* Keyboard Shortcuts Reference Modal */}
      {shortcutsOpen && (
        <div
          role="dialog"
          aria-label="Keyboard Shortcuts Reference"
          data-testid="shortcuts-modal"
          className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4"
          onClick={() => setShortcutsOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-xl bg-[#070e1c] border border-sky-400/45 shadow-2xl p-4 text-slate-100 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-sky-400" />
                <h3 className="text-sm font-bold text-sky-100">Studio Keyboard Shortcuts</h3>
              </div>
              <button
                type="button"
                aria-label="Close shortcuts dialog"
                onClick={() => setShortcutsOpen(false)}
                className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-[65vh] overflow-y-auto space-y-3 pr-1">
              {(['Clipboard & Edit', 'Transform & Measure', 'Photoshop Tools'] as const).map((cat) => (
                <div key={cat} className="space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">{cat}</div>
                  <div className="grid grid-cols-1 gap-1">
                    {STUDIO_SHORTCUT_ITEMS.filter((s) => s.category === cat).map((item) => (
                      <div
                        key={`${cat}-${item.keys}`}
                        className="flex items-center justify-between gap-3 px-2.5 py-1.5 rounded bg-slate-900/90 border border-slate-800 text-xs"
                      >
                        <span className="text-slate-200">{item.action}</span>
                        <kbd className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-700 text-[10px] font-mono-tabular font-semibold text-sky-300 shrink-0">
                          {item.keys}
                        </kbd>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
