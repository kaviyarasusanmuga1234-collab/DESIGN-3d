import React, { useEffect, useRef } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Crop,
  Expand,
  Hand,
  Layers,
  Minus,
  MousePointer2,
  Move,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react';
import type { TwoHandGestureSnapshot } from '../types/hololab';
import type { CameraHubStatus } from '../services/cameraAccessHub';

export type HandToolMode = 'move' | 'crop' | 'layer' | 'explode';

export interface HandToolOverlayBarProps {
  visible: boolean;
  cameraActive: boolean;
  bgCameraActive: boolean;
  cameraStatus: CameraHubStatus;
  cameraError: string | null;
  virtualHandMode: boolean;
  onRetryCamera: () => void;
  onToggleVirtualHand: () => void;
  onToggleBgCamera: () => void;
  stream: MediaStream | null;
  mode: HandToolMode;
  onChangeMode: (mode: HandToolMode) => void;
  onLayerStep: (dir: 'forward' | 'backward') => void;
  onScaleStep: (dir: 'up' | 'down') => void;
  onClose: () => void;
  snapshot: TwoHandGestureSnapshot | null;
  selectedName?: string;
  selectedZ?: number;
}

/**
 * Unified Hand Tracking & Camera Access Hub HUD.
 * Consolidates live camera status, retry/permission guidance, optional Mouse Hand Mode fallback
 * (when a browser/iframe blocks webcam hardware), full-screen camera background toggle,
 * and Move / Crop / Layer Forward-Backward / Explode controls into ONE place.
 */
export const HandToolOverlayBar: React.FC<HandToolOverlayBarProps> = ({
  visible,
  cameraActive,
  bgCameraActive,
  cameraStatus,
  cameraError,
  virtualHandMode,
  onRetryCamera,
  onToggleVirtualHand,
  onToggleBgCamera,
  stream,
  mode,
  onChangeMode,
  onLayerStep,
  onScaleStep,
  onClose,
  snapshot,
  selectedName,
  selectedZ,
}) => {
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const vid = previewVideoRef.current;
    if (!vid) return;
    if (visible && !bgCameraActive && cameraActive && stream) {
      if (vid.srcObject !== stream) {
        vid.srcObject = stream;
      }
      void vid.play().catch(() => {});
    } else {
      vid.srcObject = null;
    }
  }, [visible, bgCameraActive, cameraActive, stream]);

  if (!visible) return null;

  const handCount = snapshot?.handCount ?? 0;
  const activeSign = snapshot?.hands?.[0]?.sign ?? null;
  const hasCameraIssue =
    cameraStatus === 'denied' ||
    cameraStatus === 'unavailable' ||
    cameraStatus === 'busy' ||
    cameraStatus === 'insecure' ||
    cameraStatus === 'error';

  const modes: Array<{ id: HandToolMode; label: string; icon: React.ReactNode }> = [
    { id: 'move', label: 'Move', icon: <Move className="w-3.5 h-3.5" /> },
    { id: 'crop', label: 'Scale / Size', icon: <Crop className="w-3.5 h-3.5" /> },
    { id: 'layer', label: 'Layer Z', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'explode', label: 'Explode', icon: <Expand className="w-3.5 h-3.5" /> },
  ];

  return (
    <>
      {/* Inline Camera Permission / Fallback Banner (ONLY shown when webcam needs attention or Virtual Hand is active) */}
      {(hasCameraIssue || virtualHandMode) && (
        <div
          data-testid="hand-camera-hub-banner"
          className="fixed bottom-[112px] left-1/2 -translate-x-1/2 z-[46] max-w-[min(92vw,560px)] px-3 py-2 rounded-xl bg-[#0e1320]/96 border border-amber-400/55 shadow-[0_14px_38px_rgba(0,0,0,0.75)] flex flex-wrap items-center gap-2 text-[11px]"
        >
          <span className="inline-flex items-center gap-1.5 font-semibold text-amber-200">
            <Hand className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            {virtualHandMode
              ? 'Mouse Hand Mode Active — move pointer & drag to control the 21-point hand.'
              : cameraStatus === 'denied'
                ? 'Camera Access Blocked'
                : cameraStatus === 'unavailable'
                  ? 'No Webcam Detected'
                  : cameraStatus === 'busy'
                    ? 'Camera Busy'
                    : 'Camera Hub Notice'}
          </span>
          {!virtualHandMode && cameraError && (
            <span className="text-[10.5px] text-slate-300 leading-snug w-full">
              {cameraError}
            </span>
          )}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="hand-retry-camera-btn"
              onClick={onRetryCamera}
              className="h-7 px-2.5 rounded-lg bg-cyan-500/25 hover:bg-cyan-500/35 border border-cyan-400/70 text-cyan-100 text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Retry Camera</span>
            </button>
            <button
              type="button"
              data-testid="hand-toggle-virtual-btn"
              onClick={onToggleVirtualHand}
              className={`h-7 px-2.5 rounded-lg border text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                virtualHandMode
                  ? 'bg-emerald-500/25 border-emerald-400/70 text-emerald-100'
                  : 'bg-[#171d2f] hover:bg-emerald-500/20 border-[#2d3857] hover:border-emerald-400/60 text-slate-200'
              }`}
            >
              <MousePointer2 className="w-3 h-3" />
              <span>{virtualHandMode ? 'Exit Mouse Hand' : 'Mouse Hand Mode'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Live Mirrored Hand Camera Preview — shown only when full-screen background camera is OFF to avoid duplicate feeds */}
      {!bgCameraActive && !hasCameraIssue && !virtualHandMode && (
        <div
          data-testid="hand-tool-camera-preview"
          className="fixed bottom-[56px] left-[76px] z-[44] w-[196px] rounded-xl overflow-hidden bg-[#0b0e17] border border-cyan-400/55 shadow-[0_12px_36px_rgba(0,0,0,0.65)] select-none"
        >
          <div className="px-2 py-1 bg-[#101626] border-b border-[#24304c] flex items-center justify-between text-[10px]">
            <span className="inline-flex items-center gap-1 font-semibold text-cyan-200">
              <Hand className="w-3 h-3 text-cyan-300" />
              {handCount > 0 ? `${handCount} Hand${handCount > 1 ? 's' : ''} Live` : 'Show Hand'}
            </span>
            <span className="font-mono text-[9px] text-slate-400 uppercase">
              {activeSign ? activeSign.replace('_', ' ') : mode}
            </span>
          </div>
          <div className="relative aspect-[4/3] bg-black flex items-center justify-center">
            <video
              ref={previewVideoRef}
              muted
              playsInline
              autoPlay
              className={`w-full h-full object-cover -scale-x-100 ${
                cameraActive && stream ? 'opacity-85' : 'opacity-0'
              }`}
            />
            {(!cameraActive || !stream) && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-2 text-center text-[10px] text-cyan-200/80 gap-1">
                <Hand className="w-5 h-5 text-cyan-400 animate-pulse" />
                <span>
                  {cameraStatus === 'requesting'
                    ? 'Requesting camera…'
                    : 'Unified Camera Hub ready'}
                </span>
              </div>
            )}
            <span className="pointer-events-none absolute top-1 left-1 w-2.5 h-2.5 border-t-2 border-l-2 border-cyan-400/70" />
            <span className="pointer-events-none absolute top-1 right-1 w-2.5 h-2.5 border-t-2 border-r-2 border-cyan-400/70" />
            <span className="pointer-events-none absolute bottom-1 left-1 w-2.5 h-2.5 border-b-2 border-l-2 border-cyan-400/70" />
            <span className="pointer-events-none absolute bottom-1 right-1 w-2.5 h-2.5 border-b-2 border-r-2 border-cyan-400/70" />
          </div>
        </div>
      )}

      {/* Bottom-Center Unified Hand Tool Mode, Live Camera Background & Layer Control Bar */}
      <div
        data-testid="hand-tool-mode-bar"
        className="fixed bottom-[56px] left-1/2 -translate-x-1/2 z-[46] flex items-center gap-1.5 px-2 py-1.5 rounded-xl bg-[#0e111a]/95 border border-cyan-400/50 shadow-[0_14px_40px_rgba(0,0,0,0.72)] select-none max-w-[calc(100vw-2rem)]"
      >
        <div className="flex items-center gap-1 pr-1.5 border-r border-[#252f4a]">
          {modes.map((m) => (
            <button
              key={m.id}
              type="button"
              data-testid={`hand-mode-${m.id}`}
              aria-pressed={mode === m.id}
              onClick={() => onChangeMode(m.id)}
              className={`h-8 px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                mode === m.id
                  ? 'bg-cyan-500/25 border border-cyan-400 text-cyan-100'
                  : 'bg-[#151a2a] border border-transparent text-slate-300 hover:text-white hover:border-[#2d3857]'
              }`}
            >
              {m.icon}
              <span className="hidden md:inline">{m.label}</span>
            </button>
          ))}
        </div>

        {/* Direct Size Increase / Decrease Controls (usable by Hand Pinch OR Mouse) */}
        <div className="flex items-center gap-1 pr-1.5 border-r border-[#252f4a]">
          <button
            type="button"
            data-testid="hand-size-down-btn"
            onClick={() => onScaleStep('down')}
            title="Decrease selected object size"
            aria-label="Decrease object size"
            className="h-8 px-2 rounded-lg bg-[#161c2e] hover:bg-rose-500/25 border border-[#2b3656] hover:border-rose-400/60 text-rose-200 text-[10.5px] font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Size</span>
          </button>
          <button
            type="button"
            data-testid="hand-size-up-btn"
            onClick={() => onScaleStep('up')}
            title="Increase selected object size"
            aria-label="Increase object size"
            className="h-8 px-2 rounded-lg bg-[#161c2e] hover:bg-emerald-500/25 border border-[#2b3656] hover:border-emerald-400/60 text-emerald-200 text-[10.5px] font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Size</span>
          </button>
        </div>

        {/* Forward / Backward Layer Depth Controls (usable by Hand Pinch OR Mouse) */}
        <div className="flex items-center gap-1 pr-1.5 border-r border-[#252f4a]">
          <button
            type="button"
            data-testid="hand-layer-forward-btn"
            onClick={() => onLayerStep('forward')}
            title="Bring selected object Forward (+Z layer)"
            className="h-8 px-2 rounded-lg bg-[#161c2e] hover:bg-violet-500/25 border border-[#2b3656] hover:border-violet-400/60 text-violet-200 text-[10.5px] font-medium inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <ArrowUpFromLine className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Forward</span>
          </button>
          <button
            type="button"
            data-testid="hand-layer-backward-btn"
            onClick={() => onLayerStep('backward')}
            title="Send selected object Backward (-Z layer)"
            className="h-8 px-2 rounded-lg bg-[#161c2e] hover:bg-sky-500/25 border border-[#2b3656] hover:border-sky-400/60 text-sky-200 text-[10.5px] font-medium inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <ArrowDownToLine className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Backward</span>
          </button>
        </div>

        {/* Mouse Hand Mode shortcut right in the unified bar */}
        <button
          type="button"
          data-testid="hand-bar-virtual-btn"
          aria-pressed={virtualHandMode}
          onClick={onToggleVirtualHand}
          title="Use Mouse / Touch to drive the 21-point hand skeleton (no webcam needed)"
          className={`h-8 px-2 rounded-lg border text-[10.5px] font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${
            virtualHandMode
              ? 'bg-amber-500/25 border-amber-400 text-amber-100'
              : 'bg-[#151a2a] border-[#2b3656] text-slate-300 hover:text-white hover:border-amber-400/60'
          }`}
        >
          <MousePointer2 className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">Mouse Hand</span>
        </button>

        {selectedName && (
          <div className="hidden lg:flex flex-col px-2 border-l border-[#252f4a] text-[9.5px] leading-tight max-w-[120px]">
            <span className="text-slate-200 font-semibold truncate">{selectedName}</span>
            <span className="text-cyan-300 font-mono">
              Z {(selectedZ ?? 0).toFixed(2)}m
            </span>
          </div>
        )}

        <button
          type="button"
          data-testid="hand-tool-close-btn"
          aria-label="Close Hand Tool & Camera"
          title="Close Hand Tool & background camera"
          onClick={onClose}
          className="w-7 h-7 rounded-lg hover:bg-rose-500/25 text-slate-400 hover:text-rose-200 flex items-center justify-center cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </>
  );
};
