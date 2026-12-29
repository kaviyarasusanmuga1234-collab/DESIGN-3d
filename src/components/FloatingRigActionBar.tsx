import React from 'react';
import { motion } from 'motion/react';
import { Bone, PersonStanding, RotateCcw } from 'lucide-react';
import {
  HUMANOID_ACTION_OPTIONS,
  type HumanoidActionMode,
} from '../utils/rigAndPipelineLogic';

export interface FloatingRigActionBarProps {
  visible: boolean;
  targetName: string;
  activeAction: HumanoidActionMode;
  showSkeleton: boolean;
  onSelectAction: (action: HumanoidActionMode) => void;
  onToggleSkeleton: () => void;
  onResetPose: () => void;
}

export const FloatingRigActionBar: React.FC<FloatingRigActionBarProps> = ({
  visible,
  targetName,
  activeAction,
  showSkeleton,
  onSelectAction,
  onToggleSkeleton,
  onResetPose,
}) => {
  if (!visible) return null;

  return (
    <motion.div
      data-testid="floating-rig-action-bar"
      initial={{ y: 24, opacity: 0, scale: 0.96 }}
      animate={{ y: 0, opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
      className="fixed bottom-[52px] left-1/2 -translate-x-1/2 z-30 max-w-[calc(100vw-2rem)] rounded-xl bg-[#0e111a] border border-[#2c344f] shadow-[0_18px_46px_rgba(0,0,0,0.65)] px-2.5 py-1.5 flex items-center gap-1.5 overflow-x-auto select-none"
    >
      <div className="flex items-center gap-1.5 pr-2 border-r border-[#232940] shrink-0">
        <PersonStanding className="w-3.5 h-3.5 text-amber-300" />
        <span className="text-[11px] font-semibold text-slate-100 whitespace-nowrap max-w-[120px] truncate">
          {targetName}
        </span>
      </div>

      {HUMANOID_ACTION_OPTIONS.filter((a) => a.id !== 'tpose').map((act) => {
        const isActive = activeAction === act.id;
        return (
          <button
            key={act.id}
            type="button"
            data-testid={`floating-rig-${act.id}`}
            onClick={() => onSelectAction(act.id)}
            className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
              isActive
                ? 'bg-[#7c3aed] border-[#a78bfa] text-white'
                : 'bg-[#151a2a] border-[#252d47] text-slate-200 hover:border-sky-400/60 hover:text-white'
            }`}
          >
            {act.label}
          </button>
        );
      })}

      <div className="w-px h-5 bg-[#232940] mx-0.5 shrink-0" />

      <button
        type="button"
        data-testid="floating-rig-bones-btn"
        aria-pressed={showSkeleton}
        onClick={onToggleSkeleton}
        className={`h-7 px-2.5 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 border cursor-pointer ${
          showSkeleton
            ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
            : 'bg-[#151a2a] border-[#252d47] text-slate-300 hover:text-white'
        }`}
      >
        <Bone className="w-3 h-3" />
        Bones
      </button>

      <button
        type="button"
        data-testid="floating-rig-reset-btn"
        onClick={onResetPose}
        title="Reset Pose"
        className="h-7 w-7 rounded-lg bg-[#151a2a] border border-[#252d47] text-slate-300 hover:text-white hover:border-amber-400/50 inline-flex items-center justify-center shrink-0 cursor-pointer"
      >
        <RotateCcw className="w-3 h-3" />
      </button>
    </motion.div>
  );
};
