import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Grid3X3,
  HelpCircle,
  Maximize,
  Plus,
  Ruler,
  ScanLine,
} from 'lucide-react';
import { CANVA_HELP_CENTER_URL } from '../utils/canvaStudioCatalog';

export interface CanvaBottomBarProps {
  leftOffsetPx: number;
  pageIndex: number;
  pageCount: number;
  onPrevPage: () => void;
  onNextPage: () => void;
  onAddPage: () => void;
  zoomPercent: number;
  onZoomChange: (pct: number) => void;
  onResetZoom: () => void;
  showRulers: boolean;
  onToggleRulers: () => void;
  showGuides: boolean;
  onToggleGuides: () => void;
  coordGridVisible: boolean;
  onToggleCoordGrid: () => void;
  sizeMeasureVisible: boolean;
  onToggleSizeMeasure: () => void;
}

export const CanvaBottomBar: React.FC<CanvaBottomBarProps> = ({
  leftOffsetPx,
  pageIndex,
  pageCount,
  onPrevPage,
  onNextPage,
  onAddPage,
  zoomPercent,
  onZoomChange,
  onResetZoom,
  showRulers,
  onToggleRulers,
  showGuides,
  onToggleGuides,
  coordGridVisible,
  onToggleCoordGrid,
  sizeMeasureVisible,
  onToggleSizeMeasure,
}) => {
  return (
    <footer
      data-testid="canva-bottom-bar"
      aria-label="Canvas Zoom and Page Navigation"
      style={{ left: `${leftOffsetPx}px` }}
      className="fixed bottom-0 right-0 z-30 h-[40px] bg-[#0e111a] border-t border-[#22273a] px-3 flex items-center justify-between gap-3 select-none transition-[left] duration-150"
    >
      {/* Left: Canvas View Controls */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onToggleRulers}
          aria-pressed={showRulers}
          className={`h-7 px-2 rounded-md text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${
            showRulers ? 'bg-[#7c3aed]/20 text-[#ddd6fe]' : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
          }`}
        >
          <Ruler className="w-3 h-3 shrink-0" />
          <span className="hidden sm:inline">Rulers</span>
        </button>
        <button
          type="button"
          onClick={onToggleGuides}
          aria-pressed={showGuides}
          className={`h-7 px-2 rounded-md text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${
            showGuides ? 'bg-[#7c3aed]/20 text-[#ddd6fe]' : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
          }`}
        >
          <Grid3X3 className="w-3 h-3 shrink-0" />
          <span className="hidden sm:inline">Guides</span>
        </button>
        <button
          type="button"
          onClick={onToggleCoordGrid}
          aria-pressed={coordGridVisible}
          className={`h-7 px-2 rounded-md text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${
            coordGridVisible ? 'bg-sky-500/20 text-sky-200' : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
          }`}
        >
          <span className="hidden md:inline">3D Grid</span>
        </button>
        <button
          type="button"
          onClick={onToggleSizeMeasure}
          aria-pressed={sizeMeasureVisible}
          className={`h-7 px-2 rounded-md text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${
            sizeMeasureVisible ? 'bg-sky-500/20 text-sky-200' : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
          }`}
        >
          <ScanLine className="w-3 h-3 shrink-0" />
          <span className="hidden md:inline">Measure</span>
        </button>
      </div>

      {/* Center: Zoom Slider */}
      <div className="flex items-center gap-2 min-w-0">
        <input
          type="range"
          data-testid="canva-zoom-slider"
          aria-label="Canvas Zoom"
          min={50}
          max={200}
          step={5}
          value={zoomPercent}
          onChange={(e) => onZoomChange(Number(e.target.value))}
          className="holo-range w-24 sm:w-32"
        />
        <span className="text-[11px] font-mono-tabular text-slate-200 w-10 text-right shrink-0">
          {zoomPercent}%
        </span>
        <button
          type="button"
          onClick={onResetZoom}
          title="Fit & Reset Camera View"
          className="w-7 h-7 rounded-md text-slate-400 hover:text-white hover:bg-white/[0.06] inline-flex items-center justify-center cursor-pointer"
        >
          <Maximize className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Right: Pages Navigation + Help */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div className="flex items-center gap-0.5 border border-[#262c42] rounded-md px-1 h-7 bg-[#141826]">
          <button
            type="button"
            aria-label="Previous Page"
            disabled={pageIndex <= 0}
            onClick={onPrevPage}
            className="w-5 h-5 inline-flex items-center justify-center text-slate-300 hover:text-white disabled:text-slate-600 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="text-[11px] font-mono-tabular text-slate-200 px-1.5 whitespace-nowrap">
            {pageIndex + 1} / {pageCount}
          </span>
          <button
            type="button"
            aria-label="Next Page"
            disabled={pageIndex >= pageCount - 1}
            onClick={onNextPage}
            className="w-5 h-5 inline-flex items-center justify-center text-slate-300 hover:text-white disabled:text-slate-600 cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <button
          type="button"
          data-testid="canva-add-page-btn"
          onClick={onAddPage}
          className="h-7 px-2 rounded-md border border-[#262c42] bg-[#141826] hover:bg-[#1e2438] text-slate-200 text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-3 h-3 text-[#a78bfa]" />
          <span className="hidden sm:inline">Page</span>
        </button>
        <a
          href={CANVA_HELP_CENTER_URL}
          target="_blank"
          rel="noopener noreferrer"
          title="Canva Help Center"
          aria-label="Canva Help Center"
          className="w-7 h-7 rounded-md text-slate-400 hover:text-white hover:bg-white/[0.06] inline-flex items-center justify-center"
        >
          <HelpCircle className="w-3.5 h-3.5" />
        </a>
      </div>
    </footer>
  );
};
