import React from 'react';
import {
  CANVA_RESIZE_PRESETS,
  type CanvaAspectPresetId,
} from '../utils/canvaStudioCatalog';

export interface CanvaRulerGuidesOverlayProps {
  leftOffsetPx: number;
  topOffsetPx: number;
  bottomOffsetPx: number;
  showRulers: boolean;
  showGuides: boolean;
  aspectPreset: CanvaAspectPresetId;
  vignetteStrength: number;
  textOverlay?: {
    text: string;
    fontFamily: string;
    fontSize: number;
    bold: boolean;
    italic: boolean;
    underline: boolean;
    color: string;
    align: 'left' | 'center' | 'right';
    lineSpacing: number;
    letterSpacing: number;
    effect: 'none' | 'shadow' | 'outline' | 'background' | 'curve' | 'neon';
    transparency: number;
    visible: boolean;
  };
}

export const CanvaRulerGuidesOverlay: React.FC<CanvaRulerGuidesOverlayProps> = ({
  leftOffsetPx,
  topOffsetPx,
  bottomOffsetPx,
  showRulers,
  showGuides,
  aspectPreset,
  vignetteStrength,
  textOverlay,
}) => {
  const preset = CANVA_RESIZE_PRESETS.find((p) => p.id === aspectPreset);
  const showFrame = preset && preset.id !== 'full';

  return (
    <div
      aria-hidden="true"
      style={{
        left: `${leftOffsetPx}px`,
        top: `${topOffsetPx}px`,
        bottom: `${bottomOffsetPx}px`,
      }}
      className="fixed right-0 z-[14] pointer-events-none overflow-hidden transition-[left] duration-150"
    >
      {/* Vignette Edge Shading */}
      {vignetteStrength > 0 && (
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(ellipse at center, transparent 48%, rgba(0, 0, 0, ${Math.min(0.85, vignetteStrength / 100)}) 100%)`,
          }}
        />
      )}

      {/* Horizontal Top Ruler */}
      {showRulers && (
        <div
          data-testid="canva-ruler-top"
          className="absolute top-0 left-5 right-0 h-5 bg-[#0c0f18] border-b border-[#2a314a] flex items-end overflow-hidden"
        >
          {Array.from({ length: 30 }).map((_, i) => (
            <div
              key={i}
              className="shrink-0 w-16 h-full relative border-l border-[#394162] flex items-start pl-1 pt-0.5"
            >
              <span className="text-[8.5px] font-mono-tabular text-slate-400 leading-none">
                {i * 100}
              </span>
              <span className="absolute bottom-0 left-1/2 w-px h-1.5 bg-[#2a314a]" />
            </div>
          ))}
        </div>
      )}

      {/* Vertical Left Ruler */}
      {showRulers && (
        <div
          data-testid="canva-ruler-left"
          className="absolute top-5 left-0 bottom-0 w-5 bg-[#0c0f18] border-r border-[#2a314a] flex flex-col overflow-hidden"
        >
          {Array.from({ length: 20 }).map((_, i) => (
            <div
              key={i}
              className="shrink-0 h-16 w-full relative border-t border-[#394162]"
            >
              <span className="absolute top-1 left-0.5 text-[7.5px] font-mono-tabular text-slate-400 leading-none">
                {i}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Smart Guides Crosshair & Safe Margins */}
      {showGuides && (
        <div data-testid="canva-smart-guides" className="absolute inset-0">
          <div className="absolute top-1/2 inset-x-0 h-px border-t border-dashed border-[#a78bfa]/55" />
          <div className="absolute left-1/2 inset-y-0 w-px border-l border-dashed border-[#a78bfa]/55" />
          <div className="absolute inset-10 border border-dashed border-sky-400/35 rounded-sm" />
        </div>
      )}

      {/* Aspect Ratio Artboard Frame */}
      {showFrame && preset && (
        <div
          data-testid="canva-artboard-frame"
          className="absolute inset-0 flex items-center justify-center p-10"
        >
          <div
            style={{ aspectRatio: `${preset.ratioW} / ${preset.ratioH}` }}
            className="h-full max-h-[88%] max-w-[88%] border-2 border-[#7c3aed]/70 rounded-lg relative"
          >
            <div className="absolute -top-6 left-0 text-[10px] font-mono-tabular font-medium text-[#c4b5fd] whitespace-nowrap">
              {preset.label} · {preset.dimensions}
            </div>
          </div>
        </div>
      )}

      {/* Live Canva Text Layer Overlay when enabled */}
      {textOverlay?.visible && textOverlay.text.trim() && (
        <div
          data-testid="canva-live-text-banner"
          style={{
            fontFamily: textOverlay.fontFamily,
            fontSize: `${Math.min(56, Math.max(14, textOverlay.fontSize))}px`,
            fontWeight: textOverlay.bold ? 700 : 400,
            fontStyle: textOverlay.italic ? 'italic' : 'normal',
            textDecoration: textOverlay.underline ? 'underline' : 'none',
            color: textOverlay.color,
            textAlign: textOverlay.align,
            lineHeight: textOverlay.lineSpacing,
            letterSpacing: `${textOverlay.letterSpacing}em`,
            opacity: textOverlay.transparency / 100,
            textShadow:
              textOverlay.effect === 'shadow'
                ? '0 4px 18px rgba(0,0,0,0.8)'
                : textOverlay.effect === 'neon'
                  ? `0 0 18px ${textOverlay.color}`
                  : undefined,
            WebkitTextStroke:
              textOverlay.effect === 'outline' ? '1.5px #0f172a' : undefined,
            backgroundColor:
              textOverlay.effect === 'background' ? 'rgba(15, 23, 42, 0.8)' : undefined,
            padding: textOverlay.effect === 'background' ? '6px 18px' : undefined,
            borderRadius: textOverlay.effect === 'background' ? '8px' : undefined,
          }}
          className="absolute top-12 left-1/2 -translate-x-1/2 whitespace-pre-wrap max-w-[75%]"
        >
          {textOverlay.text}
        </div>
      )}
    </div>
  );
};
