import React from 'react';
import {
  Hand,
  Maximize2,
  Minus,
  Move,
  Pencil,
  Plus,
  RotateCcw,
  RotateCw,
} from 'lucide-react';
import type { HandSubMode } from '../utils/handAndGizmoLogic';

interface HandToolBarProps {
  visible: boolean;
  subMode: HandSubMode;
  targetLabel?: string;
  onChangeSubMode: (mode: HandSubMode) => void;
  onScaleStep: (factor: number) => void;
  onResetTransform: () => void;
  onSwitchToDraw: () => void;
}

const MODES: Array<{
  id: HandSubMode;
  label: string;
  hint: string;
  testId: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'move',
    label: 'Move',
    hint: 'Drag to move object',
    testId: 'hand-mode-move',
    Icon: Move,
  },
  {
    id: 'size',
    label: 'Size',
    hint: 'Drag down/left to shrink · up/right to grow',
    testId: 'hand-mode-size',
    Icon: Maximize2,
  },
  {
    id: 'rotate',
    label: 'Rotate',
    hint: 'Drag to rotate object in 3D',
    testId: 'hand-mode-rotate',
    Icon: RotateCw,
  },
];

export const HandToolBar: React.FC<HandToolBarProps> = ({
  visible,
  subMode,
  targetLabel,
  onChangeSubMode,
  onScaleStep,
  onResetTransform,
  onSwitchToDraw,
}) => {
  if (!visible) return null;

  return (
    <div
      data-testid="hand-tool-bar"
      className="fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/[0.14] bg-[#091224]/95 px-2.5 py-1.5 text-slate-100 shadow-[0_14px_34px_rgba(2,8,23,0.75)] select-none"
    >
      <div className="flex shrink-0 items-center gap-1.5 pr-1">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-sky-500/20 text-sky-300">
          <Hand className="h-3.5 w-3.5" />
        </span>
        <div className="flex flex-col leading-none">
          <span className="text-[11px] font-semibold tracking-wide text-slate-100">
            Hand Tool
          </span>
          {targetLabel ? (
            <span className="max-w-[120px] truncate text-[9px] text-slate-400">
              {targetLabel}
            </span>
          ) : null}
        </div>
        <kbd className="rounded border border-white/15 bg-slate-800/90 px-1 py-0.5 text-[9px] font-semibold text-sky-300">
          H
        </kbd>
      </div>

      <div className="h-5 w-px shrink-0 bg-white/[0.1]" />

      <div className="flex shrink-0 items-center gap-1 rounded-lg border border-white/[0.08] bg-slate-950/75 p-0.5">
        {MODES.map(({ id, label, hint, testId, Icon }) => {
          const active = subMode === id;
          return (
            <button
              key={id}
              type="button"
              data-testid={testId}
              title={hint}
              onClick={() => onChangeSubMode(id)}
              className={`flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-[11px] font-medium transition-colors ${
                active
                  ? 'bg-sky-500 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      <div className="h-5 w-px shrink-0 bg-white/[0.1]" />

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          data-testid="hand-size-decrease-btn"
          title="Decrease object size (-)"
          aria-label="Decrease object size"
          onClick={() => onScaleStep(0.85)}
          className="flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-white/[0.1] bg-slate-900 px-2 text-[11px] font-medium text-slate-200 transition-colors hover:border-sky-400/40 hover:bg-slate-800 hover:text-sky-200"
        >
          <Minus className="h-3 w-3 shrink-0" />
          <span>Size</span>
        </button>
        <button
          type="button"
          data-testid="hand-size-increase-btn"
          title="Increase object size (+)"
          aria-label="Increase object size"
          onClick={() => onScaleStep(1.15)}
          className="flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-white/[0.1] bg-slate-900 px-2 text-[11px] font-medium text-slate-200 transition-colors hover:border-sky-400/40 hover:bg-slate-800 hover:text-sky-200"
        >
          <Plus className="h-3 w-3 shrink-0" />
          <span>Size</span>
        </button>
      </div>

      <div className="h-5 w-px shrink-0 bg-white/[0.1]" />

      <button
        type="button"
        data-testid="hand-reset-transform-btn"
        title="Reset position, size, and rotation"
        onClick={onResetTransform}
        className="flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-white/[0.1] bg-slate-900 px-2 text-[11px] font-medium text-slate-300 transition-colors hover:border-amber-400/40 hover:bg-slate-800 hover:text-amber-200"
      >
        <RotateCcw className="h-3 w-3 shrink-0" />
        <span>Reset</span>
      </button>

      <button
        type="button"
        data-testid="hand-switch-draw-btn"
        title="Switch to 3D Draw Tool (D)"
        onClick={onSwitchToDraw}
        className="flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-emerald-400/35 bg-emerald-500/15 px-2.5 text-[11px] font-medium text-emerald-200 transition-colors hover:bg-emerald-500 hover:text-slate-950"
      >
        <Pencil className="h-3 w-3 shrink-0" />
        <span>3D Draw</span>
        <kbd className="rounded border border-current/25 px-1 text-[9px] font-semibold">
          D
        </kbd>
      </button>
    </div>
  );
};
