import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bone,
  Box,
  Code2,
  Copy,
  Layers,
  Mic,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Scissors,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CornerDeformTuple,
  DrawnObject3D,
  HandDrawFinishType,
  HandDrawPrimitiveType,
  PartAnimationType,
  StudioBackgroundConfig,
  StudioBackgroundPreset,
  Vec3Tuple,
} from '../types/hololab';
import type { BlenderModifierId } from '../utils/blenderCompleteCatalog';
import { ECE_FIRMWARE_TEMPLATES, blendTwoHexColors } from '../utils/megaStudioCatalogs';
import {
  HUMANOID_ACTION_OPTIONS,
  isDrawnObjectMerged,
  isDrawnObjectRiggable,
  type HumanoidActionMode,
} from '../utils/rigAndPipelineLogic';

export interface ObjectQuickEditTarget {
  kind: 'model' | 'part' | 'drawn';
  id: string;
  name: string;
}

export interface ObjectQuickEditBarProps {
  open: boolean;
  target: ObjectQuickEditTarget | null;
  onClose: () => void;
  // Current state snapshot
  position: Vec3Tuple;
  rotationDeg: Vec3Tuple;
  uniformScale: number;
  color: string;
  finish: HandDrawFinishType;
  wireframe: boolean;
  bendAngleDeg: number;
  cornerDeforms: CornerDeformTuple;
  studioBackground: StudioBackgroundConfig;
  animationsPlaying: boolean;
  drawnObj: DrawnObject3D | null;
  // Transform actions
  onChangePosition: (pos: Vec3Tuple) => void;
  onChangeRotationDeg: (rotDeg: Vec3Tuple) => void;
  onNudgeRotateDeg: (deg: number) => void;
  onChangeUniformScale: (scale: number) => void;
  onDuplicate: () => void;
  onMirror: () => void;
  onDelete: () => void;
  onResetTransform: () => void;
  // Style & Background
  onChangeColor: (hex: string) => void;
  onChangeFinish: (fin: HandDrawFinishType) => void;
  onToggleWireframe: () => void;
  onSelectBgColor: (hex: string, label: string) => void;
  onSelectBgPreset: (preset: StudioBackgroundPreset) => void;
  // 4-Side Corner Angle Grab & Modifiers
  onChangeBendAngle: (deg: number) => void;
  onChangeGlobalRoundness: (roundness: number) => void;
  onChangeCornerAngle: (cornerIdx: 0 | 1 | 2 | 3, bendDeg: number, chamfer: number, roundness: number) => void;
  onOpenCornerCrop: () => void;
  onApplyModifier: (modifierId: BlenderModifierId) => void;
  // Animation
  onApplyAnimation: (type: PartAnimationType | 'explode' | 'assemble') => void;
  onToggleAnimationsPlaying: () => void;
  // AI Agent & Scripting
  onRunObjectAiCommand: (prompt: string) => string;
  onRunComponentCode: (code: string, label: string, simAnim: PartAnimationType, simColor: string) => string;
  onToggleVoice: () => void;
  voiceConnected: boolean;
  onSendToScripting: () => void;
  // Positions & Layers (Front / Back / Align)
  onReorderLayer?: (action: 'front' | 'forward' | 'backward' | 'back') => void;
  onAlignPosition?: (align: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => void;
  // Manual Split & Skeletal Rig Actions & Morph
  onSplitMerged?: (id: string) => void;
  onChangeRigAction?: (id: string, action: HumanoidActionMode) => void;
  onToggleShowSkeleton?: (id: string) => void;
  onMorphShape?: (id: string, shape: HandDrawPrimitiveType) => void;
}

type EditTab = 'transform' | 'style' | 'corners' | 'animate' | 'code' | 'agent';

const COLOR_SWATCHES = [
  '#ef4444', '#f97316', '#f59e0b', '#22c55e',
  '#14b8a6', '#38bdf8', '#3b82f6', '#8b5cf6',
  '#ec4899', '#f8fafc', '#94a3b8', '#1e293b',
];

const BG_COLOR_SWATCHES = [
  { hex: '#060c1a', label: 'Stark Void' },
  { hex: '#0b0d14', label: 'Charcoal' },
  { hex: '#0f172a', label: 'Midnight' },
  { hex: '#1e1b4b', label: 'Deep Indigo' },
  { hex: '#062c30', label: 'Cyber Teal' },
  { hex: '#27272a', label: 'Studio Slate' },
  { hex: '#e2e8f0', label: 'Daylight' },
];

const CORNER_LABELS: ReadonlyArray<{ idx: 0 | 1 | 2 | 3; label: string }> = [
  { idx: 0, label: 'Top-Left' },
  { idx: 1, label: 'Top-Right' },
  { idx: 2, label: 'Bottom-Left' },
  { idx: 3, label: 'Bottom-Right' },
];

const QUICK_MODIFIERS: ReadonlyArray<{ id: BlenderModifierId; label: string }> = [
  { id: 'bevel', label: 'Bevel' },
  { id: 'mirror', label: 'Mirror' },
  { id: 'array', label: 'Array' },
  { id: 'solidify', label: 'Solidify' },
  { id: 'subdivision_surface', label: 'Subsurf' },
  { id: 'wireframe', label: 'Wireframe' },
  { id: 'remesh', label: 'Remesh' },
  { id: 'decimate', label: 'Decimate' },
];

const ANIMATION_PRESETS: ReadonlyArray<{ id: PartAnimationType | 'explode' | 'assemble'; label: string }> = [
  { id: 'none', label: 'Static (Off)' },
  { id: 'spinY', label: 'Spin 3D (Y)' },
  { id: 'spinX', label: 'Flip Spin (X)' },
  { id: 'spinZ', label: 'Roll Spin (Z)' },
  { id: 'pulseGlow', label: 'Pulse Glow' },
  { id: 'bounce', label: 'Float / Hover' },
  { id: 'orbit', label: 'Orbit 360°' },
  { id: 'explode', label: 'Explode Parts' },
  { id: 'assemble', label: 'Auto-Assemble' },
];

const AI_AGENT_CHIPS = [
  'Change color to red',
  'Rotate 45 degrees',
  'Make it bigger',
  'Add bevel modifier',
  'Spin animation',
  'Dark blue background',
  'Bend corners 25',
  'Reset transform',
];

export const ObjectQuickEditBar: React.FC<ObjectQuickEditBarProps> = ({
  open,
  target,
  onClose,
  position,
  rotationDeg,
  uniformScale,
  color,
  finish,
  wireframe,
  bendAngleDeg,
  cornerDeforms,
  studioBackground,
  animationsPlaying,
  drawnObj,
  onChangePosition,
  onChangeRotationDeg,
  onNudgeRotateDeg,
  onChangeUniformScale,
  onDuplicate,
  onMirror,
  onDelete,
  onResetTransform,
  onChangeColor,
  onChangeFinish,
  onToggleWireframe,
  onSelectBgColor,
  onSelectBgPreset,
  onChangeBendAngle,
  onChangeGlobalRoundness,
  onChangeCornerAngle,
  onOpenCornerCrop,
  onApplyModifier,
  onApplyAnimation,
  onToggleAnimationsPlaying,
  onRunObjectAiCommand,
  onRunComponentCode,
  onToggleVoice,
  voiceConnected,
  onSendToScripting,
  onReorderLayer,
  onAlignPosition,
  onSplitMerged,
  onChangeRigAction,
  onToggleShowSkeleton,
  onMorphShape,
}) => {
  const [tab, setTab] = useState<EditTab>('transform');
  const [agentPrompt, setAgentPrompt] = useState('');
  const [agentHistory, setAgentHistory] = useState<Array<{ q: string; a: string }>>([]);
  const [firmwareId, setFirmwareId] = useState<string>(ECE_FIRMWARE_TEMPLATES[0].id);
  const [firmwareCode, setFirmwareCode] = useState<string>(ECE_FIRMWARE_TEMPLATES[0].code);
  const [firmwareLog, setFirmwareLog] = useState<string>('');
  const [shouldRender, setShouldRender] = useState(open && Boolean(target));
  const [entered, setEntered] = useState(false);
  const [switchPulse, setSwitchPulse] = useState(false);
  const [cachedTarget, setCachedTarget] = useState<ObjectQuickEditTarget | null>(target);
  const prevTargetKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const nextKey = target ? `${target.kind}:${target.id}` : null;
    if (open && target) {
      setCachedTarget(target);
      setShouldRender(true);
      const raf1 = window.requestAnimationFrame(() => {
        const raf2 = window.requestAnimationFrame(() => setEntered(true));
        void raf2;
      });
      if (prevTargetKeyRef.current && prevTargetKeyRef.current !== nextKey && entered) {
        setSwitchPulse(false);
        const pulseRaf = window.requestAnimationFrame(() => setSwitchPulse(true));
        window.setTimeout(() => setSwitchPulse(false), 300);
        prevTargetKeyRef.current = nextKey;
        return () => {
          window.cancelAnimationFrame(raf1);
          window.cancelAnimationFrame(pulseRaf);
        };
      }
      prevTargetKeyRef.current = nextKey;
      return () => window.cancelAnimationFrame(raf1);
    }

    setEntered(false);
    prevTargetKeyRef.current = null;
    const timer = window.setTimeout(() => setShouldRender(false), 250);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, target?.kind, target?.id, target?.name]);

  const activeTarget = target ?? cachedTarget;
  if (!shouldRender || !activeTarget) return null;

  const avgRoundness =
    (cornerDeforms.reduce((sum, c) => sum + (c.roundness ?? 0), 0) / 4);

  const submitAgent = (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    const reply = onRunObjectAiCommand(clean);
    setAgentHistory((prev) => [{ q: clean, a: reply }, ...prev].slice(0, 8));
    setAgentPrompt('');
  };

  return (
    <motion.aside
      data-testid="object-quick-edit-bar"
      data-state={entered ? 'open' : 'closing'}
      aria-label={`Edit ${activeTarget.name}`}
      initial={{ x: '112%', opacity: 0, scale: 0.9 }}
      animate={{
        x: entered ? 0 : '110%',
        opacity: entered ? 1 : 0,
        scale: entered ? 1 : 0.92,
      }}
      transition={{
        type: 'spring',
        stiffness: 380,
        damping: 24,
        mass: 0.72,
      }}
      className={`object-quick-edit-bar fixed top-[88px] right-3 bottom-[48px] z-40 w-[316px] max-w-[calc(100vw-1.5rem)] flex flex-col rounded-xl bg-[#0e111a] border border-[#2c344f] shadow-[0_24px_64px_rgba(0,0,0,0.72)] text-slate-100 overflow-hidden select-none ${
        entered ? 'pointer-events-auto' : 'pointer-events-none'
      } ${switchPulse ? 'quick-edit-switch-pop' : ''}`}
    >
      {/* Header */}
      <header className="px-3.5 py-2.5 bg-[#121625] border-b border-[#22273a] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[#7c3aed]/20 border border-[#7c3aed]/40 flex items-center justify-center shrink-0">
            <Box className="w-3.5 h-3.5 text-[#c4b5fd]" />
          </div>
          <div className="min-w-0">
            <div className="text-[12px] font-semibold text-slate-100 truncate">
              {activeTarget.name}
            </div>
            <div className="text-[10px] text-sky-300 font-mono-tabular uppercase leading-none mt-0.5">
              {activeTarget.kind === 'model' ? '3D Model' : activeTarget.kind === 'part' ? 'Model Part' : drawnObj?.shape ?? 'Object'}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            title="Send to Blender Scripting Panel"
            data-testid="edit-bar-send-script-btn"
            onClick={onSendToScripting}
            className="h-7 px-2 rounded-md bg-white/[0.06] hover:bg-sky-500/20 border border-white/[0.08] text-sky-200 text-[10.5px] font-medium inline-flex items-center gap-1 cursor-pointer"
          >
            <Code2 className="w-3 h-3" />
            bpy
          </button>
          <button
            type="button"
            aria-label="Close Edit Bar"
            data-testid="edit-bar-close-btn"
            onClick={onClose}
            className="w-7 h-7 rounded-md hover:bg-white/[0.08] text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Tabs */}
      <div className="px-2 pt-2 pb-1.5 bg-[#0b0e17] border-b border-[#22273a] grid grid-cols-6 gap-1 shrink-0">
        {([
          { id: 'transform', label: 'Edit' },
          { id: 'style', label: 'Style' },
          { id: 'corners', label: 'Edge' },
          { id: 'animate', label: 'Anim' },
          { id: 'code', label: 'Code' },
          { id: 'agent', label: 'AI' },
        ] as Array<{ id: EditTab; label: string }>).map((t) => (
          <button
            key={t.id}
            type="button"
            data-testid={`edit-bar-tab-${t.id}`}
            onClick={() => setTab(t.id)}
            className={`h-7 rounded-md text-[10.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              tab === t.id
                ? 'bg-[#7c3aed] text-white'
                : 'bg-[#141826] text-slate-400 hover:text-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto dock-scroll p-3.5 space-y-4">
        {tab === 'transform' && (
          <>
            {/* Uniform Size */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-300">
                <span>Size (Scale)</span>
                <span className="font-mono-tabular text-sky-300">{Math.round(uniformScale * 100)}%</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onChangeUniformScale(Math.max(0.2, Number((uniformScale - 0.1).toFixed(2))))}
                  className="w-7 h-7 rounded-md bg-[#181d2e] border border-[#2a314a] hover:bg-[#232a42] text-sm font-bold cursor-pointer"
                >
                  −
                </button>
                <input
                  type="range"
                  min={0.2}
                  max={2.6}
                  step={0.05}
                  value={uniformScale}
                  onChange={(e) => onChangeUniformScale(parseFloat(e.target.value))}
                  className="flex-1 accent-violet-500 cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => onChangeUniformScale(Math.min(2.6, Number((uniformScale + 0.1).toFixed(2))))}
                  className="w-7 h-7 rounded-md bg-[#181d2e] border border-[#2a314a] hover:bg-[#232a42] text-sm font-bold cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            {/* Corner Radius Control Slider (real-time 3D rounding) */}
            <div className="space-y-1.5 pt-2 border-t border-[#22273a]">
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-300">
                <span>Corner Radius</span>
                <span className="font-mono-tabular text-emerald-300">{Math.round(avgRoundness * 100)}%</span>
              </div>
              <input
                type="range"
                data-testid="edit-bar-corner-radius-slider"
                aria-label="Corner Radius"
                min={0}
                max={1}
                step={0.02}
                value={avgRoundness}
                onChange={(e) => onChangeGlobalRoundness(parseFloat(e.target.value))}
                className="w-full accent-emerald-400 cursor-pointer"
              />
            </div>

            {/* Split Merged Object Button (visible only for merged objects) */}
            {drawnObj && isDrawnObjectMerged(drawnObj) && onSplitMerged && (
              <div className="pt-2 border-t border-[#22273a]">
                <button
                  type="button"
                  data-testid="edit-bar-split-merged-btn"
                  onClick={() => onSplitMerged(drawnObj.id)}
                  className="w-full h-9 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/60 text-amber-200 text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Scissors className="w-3.5 h-3.5" />
                  Split Merged Parts
                </button>
              </div>
            )}

            {/* 3D Rotation X / Y / Z */}
            <div className="space-y-2 pt-2 border-t border-[#22273a]">
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-300">
                <span>3D Rotate (°)</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onNudgeRotateDeg(-45)}
                    className="h-6 px-1.5 rounded bg-[#181d2e] border border-[#2a314a] text-[10px] hover:bg-[#232a42] cursor-pointer"
                  >
                    −45°
                  </button>
                  <button
                    type="button"
                    onClick={() => onNudgeRotateDeg(45)}
                    className="h-6 px-1.5 rounded bg-[#181d2e] border border-[#2a314a] text-[10px] hover:bg-[#232a42] cursor-pointer"
                  >
                    +45°
                  </button>
                </div>
              </div>
              {(['X', 'Y', 'Z'] as const).map((axis, idx) => (
                <div key={axis} className="flex items-center gap-2">
                  <span className={`w-4 text-[10.5px] font-bold ${idx === 0 ? 'text-rose-400' : idx === 1 ? 'text-emerald-400' : 'text-sky-400'}`}>
                    {axis}
                  </span>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    step={1}
                    value={Math.round(rotationDeg[idx])}
                    onChange={(e) => {
                      const next: Vec3Tuple = [...rotationDeg];
                      next[idx] = parseFloat(e.target.value);
                      onChangeRotationDeg(next);
                    }}
                    className="flex-1 accent-sky-400 cursor-pointer"
                  />
                  <span className="w-10 text-right text-[10.5px] font-mono-tabular text-slate-300">
                    {Math.round(rotationDeg[idx])}°
                  </span>
                </div>
              ))}
            </div>

            {/* Position X / Y / Z */}
            <div className="space-y-2 pt-2 border-t border-[#22273a]">
              <div className="text-[11px] font-medium text-slate-300">Move Position (m)</div>
              {(['X', 'Y', 'Z'] as const).map((axis, idx) => (
                <div key={axis} className="flex items-center gap-2">
                  <span className={`w-4 text-[10.5px] font-bold ${idx === 0 ? 'text-rose-400' : idx === 1 ? 'text-emerald-400' : 'text-sky-400'}`}>
                    {axis}
                  </span>
                  <input
                    type="range"
                    min={-3.5}
                    max={3.5}
                    step={0.05}
                    value={position[idx]}
                    onChange={(e) => {
                      const next: Vec3Tuple = [...position];
                      next[idx] = parseFloat(e.target.value);
                      onChangePosition(next);
                    }}
                    className="flex-1 accent-emerald-400 cursor-pointer"
                  />
                  <span className="w-10 text-right text-[10.5px] font-mono-tabular text-slate-300">
                    {position[idx].toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            {/* Positions & Layers: Front / Back / Depth / Align */}
            <div data-testid="edit-bar-positions-section" className="space-y-2 pt-2 border-t border-[#22273a]">
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <Layers className="w-3 h-3 text-sky-400" />
                  Positions &amp; Layers
                </span>
                <span className="text-[9.5px] font-mono-tabular text-slate-400">
                  Z {position[2].toFixed(2)}m
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1">
                {(
                  [
                    { id: 'front', label: 'To Front' },
                    { id: 'forward', label: 'Bring Forward' },
                    { id: 'backward', label: 'Send Backward' },
                    { id: 'back', label: 'To Back' },
                  ] as const
                ).map((btn) => (
                  <button
                    key={btn.id}
                    type="button"
                    data-testid={`edit-layer-${btn.id}-btn`}
                    onClick={() => {
                      if (onReorderLayer) {
                        onReorderLayer(btn.id);
                      } else {
                        const dz =
                          btn.id === 'front' ? 0.45 : btn.id === 'forward' ? 0.2 : btn.id === 'backward' ? -0.2 : -0.45;
                        onChangePosition([position[0], position[1], Math.max(-3.5, Math.min(3.5, position[2] + dz))]);
                      }
                    }}
                    className="h-7 rounded-md bg-[#161a29] border border-[#252b40] hover:border-sky-400/60 text-[10.5px] font-medium text-slate-100 cursor-pointer"
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'left', label: 'Left' },
                    { id: 'center', label: 'Center' },
                    { id: 'right', label: 'Right' },
                    { id: 'top', label: 'Top' },
                    { id: 'middle', label: 'Middle' },
                    { id: 'bottom', label: 'Bottom' },
                  ] as const
                ).map((al) => (
                  <button
                    key={al.id}
                    type="button"
                    data-testid={`edit-align-${al.id}-btn`}
                    onClick={() => {
                      if (onAlignPosition) {
                        onAlignPosition(al.id);
                      } else {
                        const x = al.id === 'left' ? -1.4 : al.id === 'right' ? 1.4 : al.id === 'center' ? 0 : position[0];
                        const y = al.id === 'top' ? 1.4 : al.id === 'bottom' ? -0.2 : al.id === 'middle' ? 0.55 : position[1];
                        onChangePosition([x, y, position[2]]);
                      }
                    }}
                    className="h-6 rounded bg-[#121625] border border-[#22273a] hover:border-violet-400/60 text-[9.5px] text-slate-300 hover:text-white cursor-pointer"
                  >
                    {al.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Object Actions */}
            <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-[#22273a]">
              <button
                type="button"
                onClick={onDuplicate}
                className="h-8 rounded-lg bg-[#161a29] border border-[#252b40] hover:border-sky-400/50 text-[11px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3 h-3" /> Duplicate
              </button>
              <button
                type="button"
                onClick={onMirror}
                className="h-8 rounded-lg bg-[#161a29] border border-[#252b40] hover:border-sky-400/50 text-[11px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCw className="w-3 h-3" /> Mirror X
              </button>
              <button
                type="button"
                onClick={onResetTransform}
                className="h-8 rounded-lg bg-[#161a29] border border-[#252b40] hover:border-amber-400/50 text-[11px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
              <button
                type="button"
                onClick={onDelete}
                className="h-8 rounded-lg bg-rose-500/15 border border-rose-500/35 hover:bg-rose-500/25 text-rose-200 text-[11px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" /> Delete
              </button>
            </div>
          </>
        )}

        {tab === 'style' && (
          <>
            {/* Object Color */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-300">
                <span>Object Color</span>
                <input
                  type="color"
                  aria-label="Custom Object Color"
                  value={color || '#38bdf8'}
                  onChange={(e) => onChangeColor(e.target.value)}
                  className="w-7 h-5 rounded border border-[#2a314a] bg-transparent cursor-pointer"
                />
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {COLOR_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    draggable
                    data-testid={`edit-color-${hex.replace('#', '')}`}
                    onDragStart={(e) => {
                      e.dataTransfer.setData(
                        'application/x-mega-color',
                        JSON.stringify({ hex, name: hex, isMerge: false })
                      );
                      e.dataTransfer.effectAllowed = 'copy';
                    }}
                    onClick={() => onChangeColor(hex)}
                    style={{ backgroundColor: hex }}
                    title={`Click or drag ${hex} onto any 3D object`}
                    aria-label={`Color ${hex}`}
                    className={`h-6 rounded-md border cursor-grab active:cursor-grabbing ${
                      color.toLowerCase() === hex.toLowerCase()
                        ? 'border-white ring-1 ring-violet-400'
                        : 'border-white/20'
                    }`}
                  />
                ))}
              </div>
              <div className="pt-1 space-y-1">
                <div className="text-[10px] text-slate-400">Dual-Color Merge Blends (Drag onto 3D)</div>
                <div className="grid grid-cols-3 gap-1">
                  {[
                    { label: 'Red+Green', a: '#ef4444', b: '#22c55e' },
                    { label: 'Cyan+Violet', a: '#06b6d4', b: '#8b5cf6' },
                    { label: 'Gold+Red', a: '#f59e0b', b: '#ef4444' },
                  ].map((m) => (
                    <button
                      key={m.label}
                      type="button"
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData(
                          'application/x-mega-color',
                          JSON.stringify({ hex: m.a, hexB: m.b, name: m.label, isMerge: true })
                        );
                        e.dataTransfer.effectAllowed = 'copy';
                      }}
                      onClick={() => onChangeColor(blendTwoHexColors(m.a, m.b, 0.5))}
                      style={{ background: `linear-gradient(90deg, ${m.a}, ${m.b})` }}
                      title={`Click or drag ${m.label} gradient onto any 3D object`}
                      className="h-6 rounded text-[9px] font-bold text-white border border-white/20 cursor-grab active:cursor-grabbing"
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Finish & Wireframe */}
            <div className="space-y-2 pt-2 border-t border-[#22273a]">
              <div className="text-[11px] font-medium text-slate-300">Material Finish</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['matte', 'glossy', 'metallic', 'neon'] as HandDrawFinishType[]).map((fin) => (
                  <button
                    key={fin}
                    type="button"
                    onClick={() => onChangeFinish(fin)}
                    className={`h-7 rounded-md text-[10.5px] font-medium capitalize border cursor-pointer ${
                      finish === fin
                        ? 'bg-[#7c3aed]/25 border-[#7c3aed]/60 text-[#ddd6fe]'
                        : 'bg-[#161a29] border-[#252b40] text-slate-300 hover:bg-[#1e2438]'
                    }`}
                  >
                    {fin}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={onToggleWireframe}
                  className={`h-7 rounded-md text-[10.5px] font-medium border cursor-pointer ${
                    wireframe
                      ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                      : 'bg-[#161a29] border-[#252b40] text-slate-300 hover:bg-[#1e2438]'
                  }`}
                >
                  Wireframe
                </button>
              </div>
            </div>

            {/* Background Color & Studio Backdrop */}
            <div className="space-y-2 pt-2 border-t border-[#22273a]">
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-300">
                <span>Background Color</span>
                <input
                  type="color"
                  aria-label="Custom Background Color"
                  value={studioBackground.skyTop || '#060c1a'}
                  onChange={(e) => onSelectBgColor(e.target.value, 'Custom Color')}
                  className="w-7 h-5 rounded border border-[#2a314a] bg-transparent cursor-pointer"
                />
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {BG_COLOR_SWATCHES.map((bg) => (
                  <button
                    key={bg.hex}
                    type="button"
                    onClick={() => onSelectBgColor(bg.hex, bg.label)}
                    className="h-7 px-2 rounded-md border border-[#252b40] bg-[#161a29] hover:border-sky-400/50 text-[10.5px] text-slate-200 flex items-center gap-2 cursor-pointer"
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-sm border border-white/25 shrink-0"
                      style={{ backgroundColor: bg.hex }}
                    />
                    <span className="truncate">{bg.label}</span>
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                {([
                  { id: 'stark_lab', label: 'Stark Lab' },
                  { id: 'city_showroom', label: 'Showroom' },
                  { id: 'indoor_room', label: 'Studio Room' },
                  { id: 'deep_space', label: 'Deep Space' },
                ] as Array<{ id: StudioBackgroundPreset; label: string }>).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectBgPreset(p.id)}
                    className={`h-7 rounded-md text-[10.5px] border cursor-pointer ${
                      studioBackground.preset === p.id
                        ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                        : 'bg-[#121625] border-[#22273a] text-slate-300 hover:bg-[#1a1f33]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {tab === 'corners' && (
          <>
            {/* Global Corner Bend Angle & Roundness */}
            <div className="space-y-2.5">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-medium text-slate-300">
                  <span>Bend Angle</span>
                  <span className="font-mono-tabular text-sky-300">{Math.round(bendAngleDeg)}°</span>
                </div>
                <input
                  type="range"
                  min={-120}
                  max={120}
                  step={1}
                  value={bendAngleDeg}
                  onChange={(e) => onChangeBendAngle(parseFloat(e.target.value))}
                  className="w-full accent-violet-500 cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-medium text-slate-300">
                  <span>Corner Roundness (All)</span>
                  <span className="font-mono-tabular text-emerald-300">{Math.round(avgRoundness * 100)}%</span>
                </div>
                <input
                  type="range"
                  data-testid="edit-bar-global-roundness-slider"
                  min={0}
                  max={1}
                  step={0.02}
                  value={avgRoundness}
                  onChange={(e) => onChangeGlobalRoundness(parseFloat(e.target.value))}
                  className="w-full accent-emerald-400 cursor-pointer"
                />
              </div>

              <button
                type="button"
                data-testid="edit-bar-open-crop-btn"
                onClick={onOpenCornerCrop}
                className="w-full h-8 rounded-lg bg-[#7c3aed]/20 hover:bg-[#7c3aed]/30 border border-[#7c3aed]/50 text-[#ddd6fe] text-[11px] font-medium cursor-pointer"
              >
                Grab 4 Corners in 3D Viewport (Crop Tool)
              </button>
            </div>

            {/* Individual 4-Side Corner Angle, Chamfer & Roundness Sliders */}
            <div className="space-y-2.5 pt-2 border-t border-[#22273a]">
              <div className="text-[11px] font-medium text-slate-300">
                4-Side Corner Chamfer &amp; Roundness
              </div>
              {CORNER_LABELS.map(({ idx, label }) => {
                const c = cornerDeforms[idx];
                const rnd = c.roundness ?? 0;
                return (
                  <div key={idx} className="p-2 rounded-lg bg-[#141826] border border-[#22273a] space-y-1.5">
                    <div className="flex items-center justify-between text-[10.5px]">
                      <span className="text-slate-200 font-medium">{label}</span>
                      <span className="font-mono-tabular text-sky-300">
                        {Math.round(c.bendDeg)}° · {Math.round(c.chamfer * 100)}% · R{Math.round(rnd * 100)}%
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[9.5px] text-slate-400">
                      <span className="w-11 shrink-0">Angle</span>
                      <input
                        type="range"
                        data-testid={`edit-bar-corner-${idx}-angle`}
                        min={-75}
                        max={75}
                        step={1}
                        value={c.bendDeg}
                        onChange={(e) => onChangeCornerAngle(idx, parseFloat(e.target.value), c.chamfer, rnd)}
                        className="flex-1 accent-sky-400 cursor-pointer"
                      />
                    </div>
                    <div className="flex items-center gap-2 text-[9.5px] text-slate-400">
                      <span className="w-11 shrink-0">Chamfer</span>
                      <input
                        type="range"
                        data-testid={`edit-bar-corner-${idx}-chamfer`}
                        min={0}
                        max={0.6}
                        step={0.02}
                        value={c.chamfer}
                        onChange={(e) => onChangeCornerAngle(idx, c.bendDeg, parseFloat(e.target.value), rnd)}
                        className="flex-1 accent-amber-400 cursor-pointer"
                      />
                    </div>
                    <div className="flex items-center gap-2 text-[9.5px] text-slate-400">
                      <span className="w-11 shrink-0">Round</span>
                      <input
                        type="range"
                        data-testid={`edit-bar-corner-${idx}-roundness`}
                        min={0}
                        max={1}
                        step={0.02}
                        value={rnd}
                        onChange={(e) => onChangeCornerAngle(idx, c.bendDeg, c.chamfer, parseFloat(e.target.value))}
                        className="flex-1 accent-emerald-400 cursor-pointer"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Quick Blender Modifiers */}
            <div className="space-y-2 pt-2 border-t border-[#22273a]">
              <div className="text-[11px] font-medium text-slate-300 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-sky-300" />
                Blender Modifiers
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {QUICK_MODIFIERS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onApplyModifier(m.id)}
                    className="h-7 rounded-md bg-[#161a29] border border-[#252b40] hover:border-sky-400/50 text-[10.5px] text-slate-200 cursor-pointer"
                  >
                    + {m.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {tab === 'animate' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-slate-300">Object Animations</span>
              <button
                type="button"
                onClick={onToggleAnimationsPlaying}
                className="h-7 px-2.5 rounded-md bg-[#7c3aed]/25 border border-[#7c3aed]/50 text-[#ddd6fe] text-[10.5px] inline-flex items-center gap-1 cursor-pointer"
              >
                {animationsPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                {animationsPlaying ? 'Pause' : 'Play'}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {ANIMATION_PRESETS.map((ap) => (
                <button
                  key={ap.id}
                  type="button"
                  onClick={() => onApplyAnimation(ap.id)}
                  className="h-8 px-2 rounded-lg bg-[#161a29] border border-[#252b40] hover:border-violet-400/60 text-[11px] font-medium text-slate-200 cursor-pointer"
                >
                  {ap.label}
                </button>
              ))}
            </div>

            {/* Skeletal Rig Action Animations (Idle / Run / Jump / Fly / Wave) */}
            {drawnObj && isDrawnObjectRiggable(drawnObj) && onChangeRigAction && (
              <div data-testid="edit-bar-skeleton-panel" className="space-y-2 pt-3 border-t border-[#22273a]">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-sky-300 inline-flex items-center gap-1">
                    <Bone className="w-3.5 h-3.5" />
                    Skeletal Rig Actions
                  </span>
                  {onToggleShowSkeleton && (
                    <button
                      type="button"
                      data-testid="edit-bar-toggle-bones-btn"
                      onClick={() => onToggleShowSkeleton(drawnObj.id)}
                      className={`h-6 px-2 rounded text-[10px] font-medium border cursor-pointer ${
                        drawnObj.showSkeleton
                          ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                          : 'bg-[#141826] border-[#252b40] text-slate-300'
                      }`}
                    >
                      {drawnObj.showSkeleton ? 'Bones ON' : 'Show Bones'}
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {HUMANOID_ACTION_OPTIONS.map((act) => (
                    <button
                      key={act.id}
                      type="button"
                      data-testid={`edit-bar-rig-${act.id}`}
                      onClick={() => onChangeRigAction(drawnObj.id, act.id)}
                      className={`h-8 rounded-lg border text-[10.5px] font-semibold cursor-pointer ${
                        (drawnObj.rigAction ?? 'idle') === act.id
                          ? 'bg-[#7c3aed] border-[#a78bfa] text-white'
                          : 'bg-[#161a29] border-[#252b40] text-slate-200 hover:border-sky-400/60'
                      }`}
                    >
                      {act.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Morph / Blend Shape Switcher */}
            {drawnObj && onMorphShape && (
              <div className="space-y-1.5 pt-3 border-t border-[#22273a]">
                <div className="text-[11px] font-medium text-slate-300">Morph / Change Shape</div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'box', label: 'Cube' },
                      { id: 'sphere', label: 'Sphere' },
                      { id: 'cylinder', label: 'Cylinder' },
                      { id: 'torus', label: 'Torus' },
                      { id: 'cone', label: 'Cone' },
                      { id: 'capsule', label: 'Capsule' },
                    ] as Array<{ id: HandDrawPrimitiveType; label: string }>
                  ).map((sh) => (
                    <button
                      key={sh.id}
                      type="button"
                      onClick={() => onMorphShape(drawnObj.id, sh.id)}
                      className={`h-7 rounded border text-[10px] font-medium cursor-pointer ${
                        drawnObj.shape === sh.id
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                          : 'bg-[#141826] border-[#252b40] text-slate-300 hover:border-emerald-400/50'
                      }`}
                    >
                      {sh.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'code' && (
          <div data-testid="edit-bar-code-panel" className="space-y-2.5">
            <div className="text-[11px] font-medium text-emerald-300">
              Inject Program / Firmware into {activeTarget.name}
            </div>
            <div className="flex flex-wrap gap-1">
              {ECE_FIRMWARE_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    setFirmwareId(tpl.id);
                    setFirmwareCode(tpl.code);
                  }}
                  className={`px-2 py-1 rounded text-[9.5px] border cursor-pointer ${
                    firmwareId === tpl.id
                      ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100'
                      : 'bg-[#161a29] border-[#252b40] text-slate-300 hover:border-emerald-400/40'
                  }`}
                >
                  {tpl.label}
                </button>
              ))}
            </div>
            <textarea
              rows={8}
              data-testid="edit-bar-firmware-textarea"
              value={firmwareCode}
              onChange={(e) => setFirmwareCode(e.target.value)}
              className="w-full rounded-lg bg-[#0a0d16] border border-[#2a314a] p-2 font-mono text-[10px] text-emerald-200 focus:outline-none focus:border-emerald-400 resize-none leading-relaxed"
            />
            <button
              type="button"
              data-testid="edit-bar-inject-code-btn"
              onClick={() => {
                const activeTpl =
                  ECE_FIRMWARE_TEMPLATES.find((t) => t.id === firmwareId) ??
                  ECE_FIRMWARE_TEMPLATES[0];
                const reply = onRunComponentCode(
                  firmwareCode,
                  activeTpl.label,
                  activeTpl.simAnim,
                  activeTpl.simColor
                );
                setFirmwareLog(reply);
              }}
              className="w-full h-8 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              Inject &amp; Simulate Program
            </button>
            {firmwareLog && (
              <div
                data-testid="edit-bar-firmware-log"
                className="p-2 rounded-md bg-[#0f172a] border border-emerald-500/35 font-mono text-[9.5px] text-emerald-200"
              >
                {firmwareLog}
              </div>
            )}
          </div>
        )}

        {tab === 'agent' && (
          <div className="space-y-3">
            <div className="text-[11px] text-slate-300 leading-relaxed">
              Tell the AI Agent what to change on <span className="text-sky-300 font-medium">{activeTarget.name}</span> (English or Tamil).
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitAgent(agentPrompt);
              }}
              className="space-y-2"
            >
              <textarea
                rows={3}
                data-testid="edit-bar-ai-input"
                value={agentPrompt}
                onChange={(e) => setAgentPrompt(e.target.value)}
                placeholder='e.g. "Change color to red, rotate 45, add bevel"'
                className="w-full rounded-lg bg-[#141826] border border-[#2a314a] px-2.5 py-2 text-[11.5px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500 resize-none"
              />
              <div className="flex items-center gap-1.5">
                <button
                  type="submit"
                  data-testid="edit-bar-ai-run-btn"
                  className="flex-1 h-8 rounded-lg bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Apply with AI
                </button>
                <button
                  type="button"
                  onClick={onToggleVoice}
                  aria-label="Toggle Voice Command"
                  className={`w-9 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${
                    voiceConnected
                      ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                      : 'bg-[#161a29] border-[#252b40] text-slate-300 hover:text-white'
                  }`}
                >
                  <Mic className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>

            <div className="flex flex-wrap gap-1.5">
              {AI_AGENT_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => submitAgent(chip)}
                  className="px-2 py-1 rounded-md bg-[#161a29] border border-[#252b40] hover:border-violet-400/50 text-[10px] text-slate-300 cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>

            {agentHistory.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-[#22273a]">
                {agentHistory.map((item, i) => (
                  <div key={i} className="p-2 rounded-md bg-[#121625] border border-[#22273a] text-[10.5px]">
                    <div className="text-slate-400 truncate">&gt; {item.q}</div>
                    <div className="text-emerald-300 mt-0.5">{item.a}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </motion.aside>
  );
};
