import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeftRight,
  Bandage,
  Brush,
  ChevronDown,
  ChevronUp,
  Crop,
  Droplet,
  Eraser,
  Hand,
  Lasso,
  Moon,
  Move,
  PaintBucket,
  PenTool,
  Pipette,
  Ruler,
  Scan,
  Shapes,
  Sparkles,
  SquareDashedMousePointer,
  Stamp,
  Sun,
  Type,
  ZoomIn,
} from 'lucide-react';
import {
  PHOTOSHOP_TOOLS,
  type PhotoshopToolId,
} from '../utils/photoshopToolsLogic';

export interface PhotoshopToolsDockProps {
  visible: boolean;
  activeTool: PhotoshopToolId;
  onSelectTool: (tool: PhotoshopToolId) => void;
  foregroundColor: string;
  backgroundColor: string;
  onForegroundColorChange: (hex: string) => void;
  onBackgroundColorChange: (hex: string) => void;
  onSwapColors: () => void;
}

const TOOL_ICON_MAP: Record<PhotoshopToolId, ReactNode> = {
  move: <Move className="w-3.5 h-3.5" />,
  marquee: <SquareDashedMousePointer className="w-3.5 h-3.5" />,
  lasso: <Lasso className="w-3.5 h-3.5" />,
  magic_wand: <Sparkles className="w-3.5 h-3.5" />,
  crop: <Crop className="w-3.5 h-3.5" />,
  eyedropper: <Pipette className="w-3.5 h-3.5" />,
  spot_heal: <Bandage className="w-3.5 h-3.5" />,
  brush: <Brush className="w-3.5 h-3.5" />,
  clone_stamp: <Stamp className="w-3.5 h-3.5" />,
  eraser: <Eraser className="w-3.5 h-3.5" />,
  paint_bucket: <PaintBucket className="w-3.5 h-3.5" />,
  blur_glow: <Droplet className="w-3.5 h-3.5" />,
  dodge: <Sun className="w-3.5 h-3.5" />,
  burn: <Moon className="w-3.5 h-3.5" />,
  pen: <PenTool className="w-3.5 h-3.5" />,
  type_label: <Type className="w-3.5 h-3.5" />,
  transform: <Scan className="w-3.5 h-3.5" />,
  shapes: <Shapes className="w-3.5 h-3.5" />,
  ruler: <Ruler className="w-3.5 h-3.5" />,
  hand_pan: <Hand className="w-3.5 h-3.5" />,
  zoom: <ZoomIn className="w-3.5 h-3.5" />,
};

export function PhotoshopToolsDock({
  visible,
  activeTool,
  onSelectTool,
  foregroundColor,
  backgroundColor,
  onForegroundColorChange,
  onBackgroundColorChange,
  onSwapColors,
}: PhotoshopToolsDockProps) {
  const [expanded, setExpanded] = useState(true);
  const fgLabelRef = useRef<HTMLLabelElement | null>(null);
  const bgLabelRef = useRef<HTMLLabelElement | null>(null);

  useEffect(() => {
    if (fgLabelRef.current) {
      fgLabelRef.current.style.backgroundColor = foregroundColor;
    }
    if (bgLabelRef.current) {
      bgLabelRef.current.style.backgroundColor = backgroundColor;
    }
  }, [foregroundColor, backgroundColor, expanded, visible]);

  if (!visible) return null;

  const activeMeta =
    PHOTOSHOP_TOOLS.find((t) => t.id === activeTool) ?? PHOTOSHOP_TOOLS[0];

  return (
    <section
      data-testid="photoshop-tools-dock"
      aria-label="Photoshop Tools Dock"
      className="w-full border-b border-white/[0.07] px-3.5 py-2.5 shrink-0 select-none"
    >
      <div className={`flex items-center justify-between gap-2 ${expanded ? 'mb-2' : ''}`}>
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-[11.5px] font-semibold text-slate-200 leading-none shrink-0">
            Photoshop Tools
          </span>
          <span className="text-slate-600 text-xs leading-none" aria-hidden="true">
            ·
          </span>
          <span className="text-[11px] font-mono-tabular text-slate-400 leading-none truncate">
            {activeMeta.label} ({activeMeta.shortcut})
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Foreground / Background Color Swatches */}
          <div
            className="flex items-center gap-1"
            title="Foreground / Background Colors (Press X to swap)"
          >
            <label
              ref={fgLabelRef}
              aria-label="Foreground Swatch Color"
              className="w-5 h-5 rounded-md ring-1 ring-white/50 cursor-pointer overflow-hidden shrink-0"
            >
              <input
                type="color"
                data-testid="ps-fg-color-input"
                value={foregroundColor}
                onChange={(e) => onForegroundColorChange(e.target.value)}
                className="opacity-0 w-full h-full cursor-pointer"
              />
            </label>
            <label
              ref={bgLabelRef}
              aria-label="Background Swatch Color"
              className="w-5 h-5 rounded-md ring-1 ring-white/20 cursor-pointer overflow-hidden shrink-0"
            >
              <input
                type="color"
                data-testid="ps-bg-color-input"
                value={backgroundColor}
                onChange={(e) => onBackgroundColorChange(e.target.value)}
                className="opacity-0 w-full h-full cursor-pointer"
              />
            </label>
            <button
              type="button"
              data-testid="ps-swap-colors-btn"
              aria-label="Swap foreground and background colors (X)"
              title="Swap FG / BG Colors (X)"
              onClick={onSwapColors}
              className="w-6 h-6 rounded-md bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-slate-300 hover:text-white inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <ArrowLeftRight className="w-3 h-3" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="w-6 h-6 rounded-md bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-slate-400 hover:text-white inline-flex items-center justify-center transition-colors cursor-pointer"
            title={expanded ? 'Collapse Photoshop Tools' : 'Expand Photoshop Tools'}
          >
            {expanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="grid grid-cols-7 gap-1">
          {PHOTOSHOP_TOOLS.map((tool) => {
            const isActive = activeTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                data-testid={`ps-tool-${tool.id}`}
                aria-label={`${tool.label} (${tool.shortcut})`}
                aria-pressed={isActive}
                title={`${tool.label} (${tool.shortcut}) — ${tool.description}`}
                onClick={() => onSelectTool(tool.id)}
                className={`h-8 rounded-md flex items-center justify-center border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 ${
                  isActive
                    ? 'bg-sky-500/18 border-sky-400/45 text-sky-200'
                    : 'bg-white/[0.03] border-white/[0.06] text-slate-300 hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                {TOOL_ICON_MAP[tool.id]}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
