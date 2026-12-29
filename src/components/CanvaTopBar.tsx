import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  Cloud,
  CloudOff,
  Code2,
  Download,
  FilePlus2,
  Globe,
  Grid3X3,
  Layers,
  Loader2,
  Lock,
  LogOut,
  Maximize2,
  Move,
  Palette,
  PenTool,
  Play,
  Redo2,
  RotateCcw,
  Ruler,
  ScanEye,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Undo2,
  Unlock,
  Upload,
  Wrench,
} from 'lucide-react';
import {
  CANVA_FILE_FORMATS,
  CANVA_RESIZE_PRESETS,
  type CanvaAspectPresetId,
} from '../utils/canvaStudioCatalog';
import type { StudioBackgroundConfig } from '../types/hololab';

export type CanvaBackgroundOptionId =
  | 'clean_void'
  | 'live_camera'
  | 'grid_blender'
  | 'grid_cyber'
  | 'space_orbit'
  | 'space_nebula'
  | 'studio_charcoal'
  | 'city_showroom'
  | 'indoor_room'
  | 'ocean_horizon'
  | 'desert_road';

export interface CanvaTopBarProps {
  designName: string;
  onDesignNameChange: (name: string) => void;
  aspectPreset: CanvaAspectPresetId;
  onAspectPresetChange: (preset: CanvaAspectPresetId) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  showRulers: boolean;
  onToggleRulers: () => void;
  showGuides: boolean;
  onToggleGuides: () => void;
  onNewBlankPage: () => void;
  onImport3DFile: () => void;
  onOpenPositionPanel: () => void;
  onOpenLayersPanel: () => void;
  onTogglePresent: () => void;
  onShare: () => void;
  onExportImage: (format: 'png' | 'jpeg' | 'svg' | 'transparent') => void;
  onExportGlb: () => void;
  onExportJson: () => void;
  classicLabOpen: boolean;
  onToggleClassicLab: () => void;
  onOpenAiHub: () => void;
  onOpenBlenderStudio: () => void;
  scriptingOpen: boolean;
  onOpenScripting: () => void;
  studioBackground: StudioBackgroundConfig;
  liveCameraBg: boolean;
  coordGridVisible: boolean;
  onSelectBackgroundOption: (option: CanvaBackgroundOptionId) => void;
  onSelectBgColor: (hex: string, label: string) => void;
  designLocked: boolean;
  onToggleDesignLock: () => void;
  penToolActive: boolean;
  onTogglePenTool: () => void;
  onResetFrame?: () => void;
  onToggleCoordGrid?: () => void;
  onOpenYoloTripo?: () => void;
  onOpenReferenceVerify?: () => void;
  onOpenBlenderPipeline?: () => void;
  onToggleLiveCameraHand?: () => void;
  cloudUserEmail?: string | null;
  cloudSyncStatus?: 'idle' | 'loading' | 'saving' | 'saved' | 'error';
  onCloudSignIn?: () => void;
  onCloudSignOut?: () => void;
}

export const CanvaTopBar: React.FC<CanvaTopBarProps> = ({
  designName,
  onDesignNameChange,
  aspectPreset,
  onAspectPresetChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  showRulers,
  onToggleRulers,
  showGuides,
  onToggleGuides,
  onNewBlankPage,
  onImport3DFile,
  onOpenPositionPanel,
  onOpenLayersPanel,
  onTogglePresent,
  onShare,
  onExportImage,
  onExportGlb,
  onExportJson,
  classicLabOpen,
  onToggleClassicLab,
  onOpenAiHub,
  onOpenBlenderStudio,
  scriptingOpen,
  onOpenScripting,
  studioBackground,
  liveCameraBg,
  coordGridVisible,
  onSelectBackgroundOption,
  onSelectBgColor,
  designLocked,
  onToggleDesignLock,
  penToolActive,
  onTogglePenTool,
  onResetFrame,
  onToggleCoordGrid,
  onOpenYoloTripo,
  onOpenReferenceVerify,
  onOpenBlenderPipeline,
  onToggleLiveCameraHand,
  cloudUserEmail,
  cloudSyncStatus = 'idle',
  onCloudSignIn,
  onCloudSignOut,
}) => {
  const [openMenu, setOpenMenu] = useState<'file' | 'resize' | 'background' | 'ai' | 'tools' | 'download' | null>(null);
  const barRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const onDocDown = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', onDocDown);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDocDown);
      window.removeEventListener('keydown', onEsc);
    };
  }, []);

  const currentPreset =
    CANVA_RESIZE_PRESETS.find((p) => p.id === aspectPreset) ?? CANVA_RESIZE_PRESETS[0];

  const topBtnClass = (active = false, displayClass = 'inline-flex') =>
    `h-8 px-2 rounded-lg text-[11.5px] font-medium ${displayClass} items-center justify-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
      active
        ? 'bg-[#7c3aed]/20 text-[#ddd6fe] border border-[#7c3aed]/50'
        : 'text-slate-200 hover:bg-white/[0.08] border border-transparent'
    }`;

  return (
    <header
      ref={barRef}
      data-testid="canva-top-bar"
      aria-label="Design X Canva Editor Bar"
      className="fixed top-0 inset-x-0 z-40 h-[52px] bg-[#0e111a] border-b border-[#22273a] px-2.5 flex items-center justify-between gap-1.5 select-none"
    >
      {/* Left Cluster: Brand · File · Resize · Undo/Redo · Rulers/Guides */}
      <div className="flex items-center gap-1 min-w-0 shrink-0">
        {/* Design X Brand Mark */}
        <div className="flex items-center gap-2 pr-2 mr-1 border-r border-[#22273a] shrink-0">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#7c3aed] to-[#06b6d4] flex items-center justify-center text-white font-display font-bold text-[12px] shrink-0">
            DX
          </div>
          <span className="hidden lg:inline text-[13px] font-semibold tracking-tight text-slate-100 whitespace-nowrap">
            Design X
          </span>
        </div>

        {/* File Menu */}
        <div className="relative">
          <button
            type="button"
            data-testid="canva-file-btn"
            aria-expanded={openMenu === 'file'}
            onClick={() => setOpenMenu(openMenu === 'file' ? null : 'file')}
            className={topBtnClass(openMenu === 'file')}
          >
            <span>File</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          </button>
          {openMenu === 'file' && (
            <div
              role="menu"
              data-testid="canva-file-menu"
              className="absolute left-0 top-10 w-60 rounded-xl bg-[#131724] border border-[#2a314a] shadow-2xl p-1.5 space-y-0.5 z-50"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onNewBlankPage();
                  setOpenMenu(null);
                }}
                className="w-full h-8 px-2.5 rounded-lg text-[12px] text-slate-200 hover:bg-white/[0.07] flex items-center gap-2 cursor-pointer"
              >
                <FilePlus2 className="w-3.5 h-3.5 text-[#a78bfa]" />
                <span>Create new blank page</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onImport3DFile();
                  setOpenMenu(null);
                }}
                className="w-full h-8 px-2.5 rounded-lg text-[12px] text-slate-200 hover:bg-white/[0.07] flex items-center gap-2 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-sky-400" />
                <span>Upload 3D / Image / JSON</span>
              </button>
              <div className="my-1 border-t border-[#22273a]" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onOpenBlenderStudio();
                  setOpenMenu(null);
                }}
                className="w-full h-8 px-2.5 rounded-lg text-[12px] text-slate-200 hover:bg-white/[0.07] flex items-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Open Blender A–Z Studio…</span>
              </button>
              <div className="my-1 border-t border-[#22273a]" />
              <div className="px-2.5 py-1 text-[10px] font-medium text-slate-400 uppercase tracking-wider">
                Supported Formats
              </div>
              <div className="px-2.5 pb-1 text-[10px] text-slate-400 font-mono-tabular leading-relaxed">
                {CANVA_FILE_FORMATS.slice(0, 4).map((f) => f.formats.split(' ')[0]).join(' · ')}
              </div>
            </div>
          )}
        </div>

        {/* Resize Menu */}
        <div className="relative">
          <button
            type="button"
            data-testid="canva-resize-btn"
            aria-expanded={openMenu === 'resize'}
            onClick={() => setOpenMenu(openMenu === 'resize' ? null : 'resize')}
            className={topBtnClass(openMenu === 'resize' || aspectPreset !== 'full')}
          >
            <Maximize2 className="w-3.5 h-3.5 text-[#a78bfa] shrink-0" />
            <span className="hidden sm:inline">Resize</span>
            <span className="hidden xl:inline text-[10.5px] font-mono-tabular text-slate-400">
              {currentPreset.id === 'full' ? '' : currentPreset.id}
            </span>
          </button>
          {openMenu === 'resize' && (
            <div
              role="menu"
              data-testid="canva-resize-menu"
              className="absolute left-0 top-10 w-64 rounded-xl bg-[#131724] border border-[#2a314a] shadow-2xl p-1.5 space-y-0.5 z-50"
            >
              <div className="px-2.5 py-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                Canvas Dimensions
              </div>
              {CANVA_RESIZE_PRESETS.map((preset) => {
                const active = preset.id === aspectPreset;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    data-testid={`canva-resize-${preset.id}`}
                    onClick={() => {
                      onAspectPresetChange(preset.id);
                      setOpenMenu(null);
                    }}
                    className={`w-full px-2.5 py-1.5 rounded-lg text-left flex items-center justify-between gap-2 cursor-pointer ${
                      active
                        ? 'bg-[#7c3aed]/20 text-white border border-[#7c3aed]/45'
                        : 'text-slate-200 hover:bg-white/[0.06] border border-transparent'
                    }`}
                  >
                    <span className="text-[11.5px] font-medium">{preset.label}</span>
                    <span className="text-[10px] font-mono-tabular text-slate-400 shrink-0">
                      {preset.dimensions}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Dedicated Background Selector Menu */}
        <div className="relative">
          <button
            type="button"
            data-testid="canva-background-btn"
            aria-expanded={openMenu === 'background'}
            onClick={() => setOpenMenu(openMenu === 'background' ? null : 'background')}
            className={topBtnClass(openMenu === 'background' || liveCameraBg || coordGridVisible)}
            title="Choose Viewport Background (Clean, Live Camera, Grids, Space, Studio Worlds)"
          >
            <Palette className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="hidden sm:inline">Background</span>
            <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
          </button>
          {openMenu === 'background' && (
            <div
              role="menu"
              data-testid="canva-background-menu"
              className="absolute left-0 top-10 w-[280px] rounded-xl bg-[#131724] border border-[#2a314a] shadow-2xl p-2 space-y-2.5 z-50"
            >
              {/* Clean Background */}
              <div className="space-y-1">
                <div className="px-1.5 text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
                  Clean Background
                </div>
                <button
                  type="button"
                  data-testid="bg-opt-clean_void"
                  onClick={() => { onSelectBackgroundOption('clean_void'); setOpenMenu(null); }}
                  className={`w-full h-8 px-2 rounded-lg text-[11px] font-medium flex items-center gap-1.5 border cursor-pointer ${
                    !liveCameraBg && !coordGridVisible && studioBackground.sceneKind === 'lab'
                      ? 'bg-[#7c3aed]/20 border-[#7c3aed]/60 text-white'
                      : 'bg-[#171c2d] border-[#252b40] text-slate-200 hover:border-sky-400/50'
                  }`}
                >
                  <span className="w-3 h-3 rounded-sm bg-[#060c1a] border border-white/25 shrink-0" />
                  <span className="truncate">Clean Void</span>
                </button>
              </div>

              {/* Grid Backgrounds */}
              <div className="space-y-1 pt-2 border-t border-[#22273a]">
                <div className="px-1.5 text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
                  Grid Backgrounds
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    data-testid="bg-opt-grid_blender"
                    onClick={() => { onSelectBackgroundOption('grid_blender'); setOpenMenu(null); }}
                    className={`h-8 px-2 rounded-lg text-[11px] font-medium flex items-center gap-1.5 border cursor-pointer ${
                      coordGridVisible && studioBackground.skyTop === '#1b1d24'
                        ? 'bg-sky-500/20 border-sky-400/60 text-sky-100'
                        : 'bg-[#171c2d] border-[#252b40] text-slate-200 hover:border-sky-400/50'
                    }`}
                  >
                    <Grid3X3 className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                    <span className="truncate">Blender Grid</span>
                  </button>
                  <button
                    type="button"
                    data-testid="bg-opt-grid_cyber"
                    onClick={() => { onSelectBackgroundOption('grid_cyber'); setOpenMenu(null); }}
                    className={`h-8 px-2 rounded-lg text-[11px] font-medium flex items-center gap-1.5 border cursor-pointer ${
                      coordGridVisible && studioBackground.skyTop === '#031326'
                        ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-100'
                        : 'bg-[#171c2d] border-[#252b40] text-slate-200 hover:border-cyan-400/50'
                    }`}
                  >
                    <Grid3X3 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span className="truncate">Cyber Grid</span>
                  </button>
                </div>
              </div>

              {/* Space Backgrounds */}
              <div className="space-y-1 pt-2 border-t border-[#22273a]">
                <div className="px-1.5 text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
                  Space Backgrounds
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    data-testid="bg-opt-space_orbit"
                    onClick={() => { onSelectBackgroundOption('space_orbit'); setOpenMenu(null); }}
                    className={`h-8 px-2 rounded-lg text-[11px] font-medium flex items-center gap-1.5 border cursor-pointer ${
                      studioBackground.sceneKind === 'space' && studioBackground.skyTop === '#02040a'
                        ? 'bg-[#7c3aed]/20 border-[#7c3aed]/60 text-white'
                        : 'bg-[#171c2d] border-[#252b40] text-slate-200 hover:border-violet-400/50'
                    }`}
                  >
                    <span className="w-3 h-3 rounded-full bg-gradient-to-br from-slate-900 to-violet-600 border border-white/25 shrink-0" />
                    <span className="truncate">Deep Space</span>
                  </button>
                  <button
                    type="button"
                    data-testid="bg-opt-space_nebula"
                    onClick={() => { onSelectBackgroundOption('space_nebula'); setOpenMenu(null); }}
                    className={`h-8 px-2 rounded-lg text-[11px] font-medium flex items-center gap-1.5 border cursor-pointer ${
                      studioBackground.sceneKind === 'space' && studioBackground.skyTop === '#15082e'
                        ? 'bg-fuchsia-500/20 border-fuchsia-400/60 text-fuchsia-100'
                        : 'bg-[#171c2d] border-[#252b40] text-slate-200 hover:border-fuchsia-400/50'
                    }`}
                  >
                    <span className="w-3 h-3 rounded-full bg-gradient-to-br from-indigo-900 via-fuchsia-600 to-cyan-400 border border-white/25 shrink-0" />
                    <span className="truncate">Nebula Void</span>
                  </button>
                </div>
              </div>

              {/* Studio & Worlds */}
              <div className="space-y-1 pt-2 border-t border-[#22273a]">
                <div className="px-1.5 text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
                  Studio &amp; Worlds
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {([
                    { id: 'studio_charcoal', label: 'Charcoal', swatch: '#14171f' },
                    { id: 'city_showroom', label: 'Showroom', swatch: '#1e293b' },
                    { id: 'indoor_room', label: 'Indoor Room', swatch: '#334155' },
                    { id: 'ocean_horizon', label: 'Ocean', swatch: '#0284c7' },
                    { id: 'desert_road', label: 'Desert Road', swatch: '#9a3412' },
                  ] as const).map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      data-testid={`bg-opt-${w.id}`}
                      onClick={() => { onSelectBackgroundOption(w.id); setOpenMenu(null); }}
                      className="h-7 px-2 rounded-lg text-[10.5px] text-slate-200 bg-[#171c2d] border border-[#252b40] hover:border-sky-400/50 flex items-center gap-1.5 cursor-pointer"
                    >
                      <span className="w-2.5 h-2.5 rounded-sm border border-white/25 shrink-0" style={{ backgroundColor: w.swatch }} />
                      <span className="truncate">{w.label}</span>
                    </button>
                  ))}
                  <label className="h-7 px-2 rounded-lg text-[10.5px] text-slate-200 bg-[#171c2d] border border-[#252b40] hover:border-sky-400/50 flex items-center justify-between gap-1.5 cursor-pointer">
                    <span className="truncate">Custom</span>
                    <input
                      type="color"
                      aria-label="Custom Background Color"
                      value={studioBackground.skyTop || '#060c1a'}
                      onChange={(e) => onSelectBgColor(e.target.value, 'Custom Color')}
                      className="w-5 h-4 rounded bg-transparent border-0 p-0 cursor-pointer"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Undo / Redo */}
        <div className="hidden md:flex items-center gap-0.5 pl-1 ml-1 border-l border-[#22273a]">
          <button
            type="button"
            data-testid="canva-undo-btn"
            aria-label="Undo"
            title="Undo (Ctrl+Z)"
            disabled={!canUndo}
            onClick={onUndo}
            className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-300 hover:bg-white/[0.08] hover:text-white disabled:text-slate-600 disabled:hover:bg-transparent disabled:cursor-not-allowed cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            data-testid="canva-redo-btn"
            aria-label="Redo"
            title="Redo (Ctrl+Y)"
            disabled={!canRedo}
            onClick={onRedo}
            className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-300 hover:bg-white/[0.08] hover:text-white disabled:text-slate-600 disabled:hover:bg-transparent disabled:cursor-not-allowed cursor-pointer"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            data-testid="canva-rulers-toggle"
            aria-pressed={showRulers}
            title="Toggle Rulers"
            onClick={onToggleRulers}
            className={`w-8 h-8 rounded-lg inline-flex items-center justify-center cursor-pointer ${
              showRulers ? 'bg-[#7c3aed]/20 text-[#ddd6fe]' : 'text-slate-400 hover:bg-white/[0.08] hover:text-white'
            }`}
          >
            <Ruler className="w-4 h-4" />
          </button>
          <button
            type="button"
            data-testid="canva-guides-toggle"
            aria-pressed={showGuides}
            title="Toggle Smart Guides"
            onClick={onToggleGuides}
            className={`w-8 h-8 rounded-lg inline-flex items-center justify-center cursor-pointer ${
              showGuides ? 'bg-[#7c3aed]/20 text-[#ddd6fe]' : 'text-slate-400 hover:bg-white/[0.08] hover:text-white'
            }`}
          >
            <Grid3X3 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Center Cluster: Editable Design Name */}
      <div className="flex-1 min-w-0 max-w-sm hidden sm:flex items-center justify-center px-2">
        <input
          type="text"
          data-testid="canva-design-name-input"
          aria-label="Design Name"
          value={designName}
          onChange={(e) => onDesignNameChange(e.target.value)}
          className="w-full h-8 px-2.5 rounded-lg bg-transparent hover:bg-white/[0.05] focus:bg-[#151929] border border-transparent focus:border-[#7c3aed]/60 text-[12.5px] font-medium text-slate-100 text-center focus:outline-none truncate"
        />
      </div>

      {/* Right Cluster: Unified Live Camera & Hand · Lock · Essential Actions + Menus + Cloud Sync */}
      <div className="flex items-center gap-1 shrink-0">
        {onToggleLiveCameraHand && (
          <button
            type="button"
            data-testid="canva-live-cam-hand-btn"
            aria-pressed={liveCameraBg}
            onClick={onToggleLiveCameraHand}
            title={
              liveCameraBg
                ? 'Live Camera & Hand Tracking ON — touch, move, scale & resize with your hand (click to close)'
                : 'Turn ON Live Camera Background & Hand Tracking (touch, move, scale & resize 3D objects)'
            }
            className={`h-8 px-2.5 rounded-lg text-[11.5px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
              liveCameraBg
                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100 shadow-[0_0_16px_rgba(16,185,129,0.35)]'
                : 'bg-[#161b2c] border-emerald-400/45 text-emerald-200 hover:bg-emerald-500/15 hover:border-emerald-300'
            }`}
          >
            <Camera className={`w-3.5 h-3.5 shrink-0 ${liveCameraBg ? 'text-emerald-300' : 'text-emerald-400'}`} />
            <span className="hidden sm:inline">
              {liveCameraBg ? 'Live Cam ON' : 'Live Camera & Hand'}
            </span>
          </button>
        )}
        <button
          type="button"
          data-testid="canva-lock-toggle-btn"
          aria-pressed={designLocked}
          onClick={onToggleDesignLock}
          title={designLocked ? 'Design Locked (click to unlock rotation & move)' : 'Design Unlocked (click to lock stiffly)'}
          className={`h-8 px-2.5 rounded-lg text-[11.5px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
            designLocked
              ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
              : 'bg-emerald-500/15 border-emerald-400/45 text-emerald-200 hover:bg-emerald-500/25'
          }`}
        >
          {designLocked ? <Lock className="w-3.5 h-3.5 shrink-0" /> : <Unlock className="w-3.5 h-3.5 shrink-0" />}
          <span className="hidden sm:inline">{designLocked ? 'Locked' : 'Unlock'}</span>
        </button>

        <button
          type="button"
          data-testid="canva-new-tab-btn"
          onClick={onNewBlankPage}
          className={topBtnClass(false)}
          title="Open New Blank Project Tab"
        >
          <FilePlus2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
          <span className="hidden xl:inline">New Tab</span>
        </button>

        {onResetFrame && (
          <button
            type="button"
            data-testid="canva-reset-frame-btn"
            onClick={onResetFrame}
            className={topBtnClass(false)}
            title="Reset Frame & Straighten Camera View"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="hidden lg:inline">Reset Frame</span>
          </button>
        )}

        {/* AI Create Dropdown */}
        <div className="relative">
          <button
            type="button"
            data-testid="canva-ai-menu-btn"
            aria-expanded={openMenu === 'ai'}
            onClick={() => setOpenMenu(openMenu === 'ai' ? null : 'ai')}
            className={topBtnClass(openMenu === 'ai')}
            title="AI Create — YOLO + Tripo 3D, Google Ref Search, AI Hub"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#a78bfa] shrink-0" />
            <span>AI Create</span>
            <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
          </button>
          {openMenu === 'ai' && (
            <div
              role="menu"
              data-testid="canva-ai-menu"
              className="absolute right-0 top-10 w-60 rounded-xl bg-[#131724] border border-[#2a314a] shadow-2xl p-1.5 space-y-0.5 z-50"
            >
              <div className="px-2.5 py-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                3D AI Pipelines
              </div>
              {onOpenYoloTripo && (
                <button
                  type="button"
                  role="menuitem"
                  data-testid="canva-yolo-tripo-btn"
                  onClick={() => { onOpenYoloTripo(); setOpenMenu(null); }}
                  className="w-full h-8 px-2.5 rounded-lg text-[12px] text-slate-100 hover:bg-white/[0.07] flex items-center gap-2 cursor-pointer"
                >
                  <ScanEye className="w-3.5 h-3.5 text-violet-300 shrink-0" />
                  <span>YOLO + Tripo 3D</span>
                </button>
              )}
              {onOpenReferenceVerify && (
                <button
                  type="button"
                  role="menuitem"
                  data-testid="canva-ref-search-btn"
                  onClick={() => { onOpenReferenceVerify(); setOpenMenu(null); }}
                  className="w-full h-8 px-2.5 rounded-lg text-[12px] text-slate-100 hover:bg-white/[0.07] flex items-center gap-2 cursor-pointer"
                >
                  <Globe className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  <span>Google Ref Search</span>
                </button>
              )}
              {onOpenBlenderPipeline && (
                <button
                  type="button"
                  role="menuitem"
                  data-testid="canva-blender-pipeline-btn"
                  onClick={() => { onOpenBlenderPipeline(); setOpenMenu(null); }}
                  className="w-full h-8 px-2.5 rounded-lg text-[12px] text-emerald-200 hover:bg-white/[0.07] flex items-center gap-2 cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  <span>AI→Blender 5-Phase</span>
                </button>
              )}
              <div className="my-1 border-t border-[#22273a]" />
              <button
                type="button"
                role="menuitem"
                data-testid="canva-ai-hub-btn"
                onClick={() => { onOpenAiHub(); setOpenMenu(null); }}
                className="w-full h-8 px-2.5 rounded-lg text-[12px] text-slate-200 hover:bg-white/[0.07] flex items-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#a78bfa] shrink-0" />
                <span>AI &amp; MCP Hub</span>
              </button>
            </div>
          )}
        </div>

        {/* Tools Dropdown */}
        <div className="relative">
          <button
            type="button"
            data-testid="canva-tools-menu-btn"
            aria-expanded={openMenu === 'tools'}
            onClick={() => setOpenMenu(openMenu === 'tools' ? null : 'tools')}
            className={topBtnClass(openMenu === 'tools' || penToolActive || scriptingOpen || classicLabOpen || coordGridVisible)}
            title="Tools — Grid, Pen, Position, Layers, Scripting, 3D Lab, Present"
          >
            <Wrench className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
            <span>Tools</span>
            <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
          </button>
          {openMenu === 'tools' && (
            <div
              role="menu"
              data-testid="canva-tools-menu"
              className="absolute right-0 top-10 w-60 rounded-xl bg-[#131724] border border-[#2a314a] shadow-2xl p-1.5 space-y-0.5 z-50"
            >
              <div className="px-2.5 py-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                Workspace Tools
              </div>
              {onToggleCoordGrid && (
                <button
                  type="button"
                  role="menuitem"
                  data-testid="canva-grid-toggle-btn"
                  aria-pressed={coordGridVisible}
                  onClick={() => { onToggleCoordGrid(); setOpenMenu(null); }}
                  className="w-full h-8 px-2.5 rounded-lg text-[12px] text-slate-100 hover:bg-white/[0.07] flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Grid3X3 className={`w-3.5 h-3.5 ${coordGridVisible ? 'text-sky-300' : 'text-slate-400'}`} />
                    <span>Background Grid</span>
                  </span>
                  <span className={`text-[10px] font-semibold ${coordGridVisible ? 'text-sky-300' : 'text-slate-500'}`}>
                    {coordGridVisible ? 'ON' : 'OFF'}
                  </span>
                </button>
              )}
              <button
                type="button"
                role="menuitem"
                data-testid="canva-pen-tool-btn"
                aria-pressed={penToolActive}
                onClick={() => { onTogglePenTool(); setOpenMenu(null); }}
                className="w-full h-8 px-2.5 rounded-lg text-[12px] text-slate-100 hover:bg-white/[0.07] flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <PenTool className="w-3.5 h-3.5 text-cyan-300" />
                  <span>3D Pen Tool</span>
                </span>
                <span className={`text-[10px] font-semibold ${penToolActive ? 'text-cyan-300' : 'text-slate-500'}`}>
                  {penToolActive ? 'ON' : 'OFF'}
                </span>
              </button>
              <button
                type="button"
                role="menuitem"
                data-testid="canva-position-btn"
                onClick={() => { onOpenPositionPanel(); setOpenMenu(null); }}
                className="w-full h-8 px-2.5 rounded-lg text-[12px] text-slate-200 hover:bg-white/[0.07] flex items-center gap-2 cursor-pointer"
              >
                <Move className="w-3.5 h-3.5 text-slate-400" />
                <span>Position &amp; Align</span>
              </button>
              <button
                type="button"
                role="menuitem"
                data-testid="canva-layers-btn"
                onClick={() => { onOpenLayersPanel(); setOpenMenu(null); }}
                className="w-full h-8 px-2.5 rounded-lg text-[12px] text-slate-200 hover:bg-white/[0.07] flex items-center gap-2 cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5 text-slate-400" />
                <span>Layers &amp; Pages</span>
              </button>
              <div className="my-1 border-t border-[#22273a]" />
              <button
                type="button"
                role="menuitem"
                data-testid="canva-scripting-btn"
                aria-pressed={scriptingOpen}
                onClick={() => { onOpenScripting(); setOpenMenu(null); }}
                className="w-full h-8 px-2.5 rounded-lg text-[12px] text-slate-200 hover:bg-white/[0.07] flex items-center gap-2 cursor-pointer"
              >
                <Code2 className="w-3.5 h-3.5 text-cyan-400" />
                <span>Python Scripting</span>
              </button>
              <button
                type="button"
                role="menuitem"
                data-testid="canva-classic-lab-toggle"
                aria-pressed={classicLabOpen}
                onClick={() => { onToggleClassicLab(); setOpenMenu(null); }}
                className="w-full h-8 px-2.5 rounded-lg text-[12px] text-slate-200 hover:bg-white/[0.07] flex items-center gap-2 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-sky-400" />
                <span>3D Engineering Lab</span>
              </button>
              <button
                type="button"
                role="menuitem"
                data-testid="canva-present-btn"
                onClick={() => { onTogglePresent(); setOpenMenu(null); }}
                className="w-full h-8 px-2.5 rounded-lg text-[12px] text-emerald-200 hover:bg-white/[0.07] flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 text-emerald-400" />
                <span>Present Fullscreen</span>
              </button>
            </div>
          )}
        </div>

        {/* Cloud Sign-In / Sync Button */}
        {onCloudSignIn && !cloudUserEmail && (
          <button
            type="button"
            data-testid="canva-cloud-signin-btn"
            onClick={onCloudSignIn}
            title="Sign in with Google to save all project tabs to the cloud"
            className="h-8 px-2.5 rounded-lg border border-sky-400/40 bg-sky-500/15 hover:bg-sky-500/25 text-sky-100 text-[11.5px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Cloud className="w-3.5 h-3.5 text-sky-300 shrink-0" />
            <span className="hidden md:inline">Sign In</span>
          </button>
        )}
        {cloudUserEmail && (
          <button
            type="button"
            data-testid="canva-cloud-user-btn"
            onClick={onCloudSignOut}
            title={`Signed in as ${cloudUserEmail} (click to sign out)`}
            className="h-8 px-2 rounded-lg border border-[#2f3652] bg-[#161b2c] hover:bg-[#1f263e] text-slate-100 text-[11px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {cloudSyncStatus === 'saving' || cloudSyncStatus === 'loading' ? (
              <Loader2 className="w-3.5 h-3.5 text-sky-300 animate-spin shrink-0" />
            ) : cloudSyncStatus === 'error' ? (
              <CloudOff className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            ) : (
              <Cloud className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            )}
            <span className="hidden lg:inline">
              {cloudSyncStatus === 'saving'
                ? 'Saving…'
                : cloudSyncStatus === 'loading'
                  ? 'Syncing…'
                  : cloudSyncStatus === 'error'
                    ? 'Sync Error'
                    : 'Synced'}
            </span>
            <LogOut className="w-3 h-3 text-slate-400 shrink-0" />
          </button>
        )}

        <button
          type="button"
          data-testid="canva-share-btn"
          onClick={onShare}
          className="h-8 px-2.5 rounded-lg border border-[#2f3652] bg-[#181d2e] hover:bg-[#22283f] text-slate-100 text-[12px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Share2 className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">Share</span>
        </button>

        {/* Download / Export Menu */}
        <div className="relative">
          <button
            type="button"
            data-testid="canva-download-btn"
            aria-expanded={openMenu === 'download'}
            onClick={() => setOpenMenu(openMenu === 'download' ? null : 'download')}
            className="h-8 px-3 rounded-lg bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>Download</span>
          </button>
          {openMenu === 'download' && (
            <div
              role="menu"
              data-testid="canva-download-menu"
              className="absolute right-0 top-10 w-56 rounded-xl bg-[#131724] border border-[#2a314a] shadow-2xl p-1.5 space-y-0.5 z-50"
            >
              <div className="px-2.5 py-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                Export Design
              </div>
              <button
                type="button"
                role="menuitem"
                onClick={() => { onExportImage('png'); setOpenMenu(null); }}
                className="w-full h-8 px-2.5 rounded-lg text-[12px] text-slate-100 hover:bg-white/[0.07] flex items-center justify-between cursor-pointer"
              >
                <span>PNG Image</span>
                <span className="text-[10px] font-mono-tabular text-slate-400">HD</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => { onExportImage('transparent'); setOpenMenu(null); }}
                className="w-full h-8 px-2.5 rounded-lg text-[12px] text-slate-100 hover:bg-white/[0.07] flex items-center justify-between cursor-pointer"
              >
                <span>Transparent PNG</span>
                <span className="text-[10px] font-mono-tabular text-slate-400">Alpha</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => { onExportImage('jpeg'); setOpenMenu(null); }}
                className="w-full h-8 px-2.5 rounded-lg text-[12px] text-slate-100 hover:bg-white/[0.07] flex items-center justify-between cursor-pointer"
              >
                <span>JPG Image</span>
                <span className="text-[10px] font-mono-tabular text-slate-400">Small</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => { onExportImage('svg'); setOpenMenu(null); }}
                className="w-full h-8 px-2.5 rounded-lg text-[12px] text-slate-100 hover:bg-white/[0.07] flex items-center justify-between cursor-pointer"
              >
                <span>SVG Vector Frame</span>
                <span className="text-[10px] font-mono-tabular text-slate-400">Vec</span>
              </button>
              <div className="my-1 border-t border-[#22273a]" />
              <button
                type="button"
                role="menuitem"
                onClick={() => { onExportGlb(); setOpenMenu(null); }}
                className="w-full h-8 px-2.5 rounded-lg text-[12px] text-sky-200 hover:bg-white/[0.07] flex items-center justify-between cursor-pointer"
              >
                <span>3D Model (.GLB)</span>
                <span className="text-[10px] font-mono-tabular text-sky-400">3D</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => { onExportJson(); setOpenMenu(null); }}
                className="w-full h-8 px-2.5 rounded-lg text-[12px] text-slate-200 hover:bg-white/[0.07] flex items-center justify-between cursor-pointer"
              >
                <span>Project Source (.JSON)</span>
                <span className="text-[10px] font-mono-tabular text-slate-400">Data</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
