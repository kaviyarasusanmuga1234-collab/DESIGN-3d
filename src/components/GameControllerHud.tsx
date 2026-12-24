import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Car,
  DoorOpen,
  Lightbulb,
  RotateCcw,
  Square,
  Video,
  X,
  Zap,
} from 'lucide-react';
import type { GameDriveInput } from '../utils/electronicsLabLogic';
import { useDraggablePopup } from './useDraggablePopup';

export interface GameControllerHudProps {
  open: boolean;
  onClose: () => void;
  onInputChange: (patch: Partial<GameDriveInput>) => void;
  onResetPose: () => void;
  onBlinkLights: () => void;
  onOpenDoors: () => void;
  isRecordingVideo: boolean;
  recordingSeconds: number;
  onToggleRecordVideo: () => void;
  lastRecordedVideoUrl: string | null;
}

export function GameControllerHud({
  open,
  onClose,
  onInputChange,
  onResetPose,
  onBlinkLights,
  onOpenDoors,
  isRecordingVideo,
  recordingSeconds,
  onToggleRecordVideo,
  lastRecordedVideoUrl,
}: GameControllerHudProps) {
  const { containerRef, DragHandleBar } = useDraggablePopup<HTMLDivElement>('game-controller');
  if (!open) return null;

  const holdProps = (key: keyof GameDriveInput) => ({
    onPointerDown: () => onInputChange({ [key]: true }),
    onPointerUp: () => onInputChange({ [key]: false }),
    onPointerLeave: () => onInputChange({ [key]: false }),
    onPointerCancel: () => onInputChange({ [key]: false }),
  });

  const btnCls =
    'w-10 h-9 rounded-lg bg-slate-900 hover:bg-sky-500/25 active:bg-sky-500/40 border border-slate-700 hover:border-sky-400 text-slate-100 flex flex-col items-center justify-center text-[10px] font-bold select-none cursor-pointer';

  return (
    <div
      ref={containerRef}
      data-testid="game-controller-hud"
      aria-label="3D Game Movement & Video Studio Controller"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 bg-[#061022] border border-sky-500/40 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-slate-100"
    >
      <DragHandleBar label="Drag Game Controller" />
      <div className="px-4 py-2.5 flex items-center gap-4">
      {/* Left: WASD / Arrow Interactive D-Pad */}
      <div className="flex items-center gap-2">
        <div className="grid grid-cols-3 gap-1">
          <div />
          <button
            type="button"
            data-testid="game-btn-w"
            aria-label="Drive Forward (W)"
            className={btnCls}
            {...holdProps('forward')}
          >
            <ArrowUp className="w-3.5 h-3.5 text-sky-300" />
            <span>W</span>
          </button>
          <div />
          <button
            type="button"
            data-testid="game-btn-a"
            aria-label="Steer Left (A)"
            className={btnCls}
            {...holdProps('left')}
          >
            <ArrowLeft className="w-3.5 h-3.5 text-sky-300" />
            <span>A</span>
          </button>
          <button
            type="button"
            data-testid="game-btn-s"
            aria-label="Reverse (S)"
            className={btnCls}
            {...holdProps('backward')}
          >
            <ArrowDown className="w-3.5 h-3.5 text-amber-300" />
            <span>S</span>
          </button>
          <button
            type="button"
            data-testid="game-btn-d"
            aria-label="Steer Right (D)"
            className={btnCls}
            {...holdProps('right')}
          >
            <ArrowRight className="w-3.5 h-3.5 text-sky-300" />
            <span>D</span>
          </button>
        </div>
      </div>

      {/* Center: Vehicle & Object Live Action Triggers */}
      <div className="flex flex-col gap-1.5 border-l border-slate-800 pl-3">
        <div className="flex items-center gap-1.5 text-[10px] font-bold text-sky-300 uppercase tracking-wider">
          <Car className="w-3.5 h-3.5" />
          <span>Game Play · WASD / Hold Buttons</span>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-amber-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
            {...holdProps('boost')}
          >
            <Zap className="w-3 h-3" />
            Boost
          </button>
          <button
            type="button"
            data-testid="game-btn-lights"
            onClick={onBlinkLights}
            className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Lightbulb className="w-3 h-3 text-amber-300" />
            Lights
          </button>
          <button
            type="button"
            data-testid="game-btn-doors"
            onClick={onOpenDoors}
            className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
          >
            <DoorOpen className="w-3 h-3 text-sky-300" />
            Doors
          </button>
          <button
            type="button"
            onClick={onResetPose}
            className="px-2 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
            title="Reset position"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Right: Video Generator Recorder */}
      <div className="flex items-center gap-2 border-l border-slate-800 pl-3">
        <button
          type="button"
          data-testid="video-record-btn"
          onClick={onToggleRecordVideo}
          className={`px-3 py-2 rounded-lg text-[11px] font-bold border flex items-center gap-1.5 cursor-pointer ${
            isRecordingVideo
              ? 'bg-rose-500/25 border-rose-400 text-rose-100'
              : 'bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-400/50 text-emerald-100'
          }`}
        >
          {isRecordingVideo ? (
            <>
              <Square className="w-3.5 h-3.5 fill-rose-400 text-rose-400" />
              <span>Stop ({recordingSeconds}s)</span>
            </>
          ) : (
            <>
              <Video className="w-3.5 h-3.5" />
              <span>Record Video</span>
            </>
          )}
        </button>

        {lastRecordedVideoUrl && !isRecordingVideo && (
          <a
            href={lastRecordedVideoUrl}
            download={`stark-3d-simulation-${Date.now()}.webm`}
            data-testid="video-download-link"
            className="px-2.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-[11px]"
          >
            Save .WEBM
          </a>
        )}

        <button
          type="button"
          onClick={onClose}
          aria-label="Close game controller"
          className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      </div>
    </div>
  );
}
