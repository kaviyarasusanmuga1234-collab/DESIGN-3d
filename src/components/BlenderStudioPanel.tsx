import { useState } from 'react';
import {
  Car,
  DoorOpen,
  Fan,
  Home,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trash2,
  Wrench,
} from 'lucide-react';
import type {
  AssemblyBuildStatus,
  BlenderToolId,
  BlueprintModel,
  ModularAssemblyKind,
  PartAnimationSpec,
  PartAnimationType,
} from '../types/hololab';
import { BLENDER_TOOLS_CATALOG } from '../utils/blenderAssemblyLogic';

interface BlenderStudioPanelProps {
  activeModel: BlueprintModel;
  activeBlenderTool: BlenderToolId;
  assemblyStatus: AssemblyBuildStatus;
  customAnimations: Record<string, PartAnimationSpec>;
  animationsPlaying: boolean;
  onBuildModularObject: (kind: ModularAssemblyKind) => void;
  onReplayAssembly: () => void;
  onTriggerAutoAssemblyAnimation?: () => void;
  onRunBlenderTool: (tool: BlenderToolId) => void;
  onApplyAnimationPreset: (type: PartAnimationType, speed: number) => void;
  onToggleAnimationsPlaying: () => void;
  onRemovePartAnimation: (partId: string) => void;
  onClearAllAnimations: () => void;
  onOpenBlenderComplete?: () => void;
}

const MODULAR_PRESETS: Array<{
  kind: ModularAssemblyKind;
  label: string;
  sub: string;
  Icon: typeof Car;
}> = [
  { kind: 'car', label: 'Car', sub: '14p · Tires/Win/Doors', Icon: Car },
  { kind: 'fan', label: 'Fan', sub: '11p · 4 Blades/Motor', Icon: Fan },
  { kind: 'door', label: 'Door', sub: '9p · Frame/Hinges', Icon: DoorOpen },
  { kind: 'house', label: 'House', sub: '13p · Walls/Roof/Win', Icon: Home },
];

const QUICK_ANIM_PRESETS: Array<{
  type: PartAnimationType;
  label: string;
  testId: string;
}> = [
  { type: 'spinY', label: 'Spin Blades', testId: 'anim-preset-spinY' },
  { type: 'hingeOpen', label: 'Door Hinge', testId: 'anim-preset-hingeOpen' },
  { type: 'wheelRoll', label: 'Roll Tires', testId: 'anim-preset-wheelRoll' },
  { type: 'slideY', label: 'Slide Open', testId: 'anim-preset-slideY' },
  { type: 'bounce', label: 'Bounce', testId: 'anim-preset-bounce' },
  { type: 'pulseGlow', label: 'Glow Pulse', testId: 'anim-preset-pulseGlow' },
];

export function BlenderStudioPanel({
  activeModel,
  activeBlenderTool,
  assemblyStatus,
  customAnimations,
  animationsPlaying,
  onBuildModularObject,
  onReplayAssembly,
  onTriggerAutoAssemblyAnimation,
  onRunBlenderTool,
  onApplyAnimationPreset,
  onToggleAnimationsPlaying,
  onRemovePartAnimation,
  onClearAllAnimations,
  onOpenBlenderComplete,
}: BlenderStudioPanelProps) {
  const [animSpeed, setAnimSpeed] = useState<number>(1.5);
  const activeAnimEntries = Object.values(customAnimations).filter(
    (spec) => spec.active && spec.type !== 'none'
  );

  return (
    <div
      data-testid="blender-studio-panel"
      className="space-y-3 pt-2 border-t border-slate-800"
    >
      {/* 1. Part-by-Part Auto-Assembly Builders (Car, Fan, Door, House) */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Wrench className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
            <span className="text-[11px] font-semibold text-amber-200">
              Blender Assembly
            </span>
            <span className="text-[10px] font-mono-tabular text-slate-400">
              {assemblyStatus.active
                ? `${assemblyStatus.createdCount}/${assemblyStatus.totalCount}`
                : `${activeModel.parts.length}p`}
            </span>
          </div>
          <button
            type="button"
            data-testid="replay-assembly-btn"
            onClick={onReplayAssembly}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-slate-900 border border-slate-700 text-sky-300 hover:border-sky-400 cursor-pointer"
          >
            <RotateCcw className="w-2.5 h-2.5" aria-hidden="true" />
            <span>Replay Build</span>
          </button>
        </div>

        {/* Automated Cinematic Part-by-Part Assembly Animation Button */}
        {onTriggerAutoAssemblyAnimation && (
          <button
            type="button"
            data-testid="auto-assembly-animation-btn"
            onClick={onTriggerAutoAssemblyAnimation}
            className="w-full py-1.5 px-2.5 rounded-md bg-gradient-to-r from-sky-500/25 via-cyan-500/20 to-amber-500/25 border border-sky-400/60 text-sky-100 hover:border-amber-300 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
            <span>Assembly Animation (Auto Part-by-Part)</span>
          </button>
        )}
        {onOpenBlenderComplete && (
          <button
            type="button"
            data-testid="open-blender-complete-panel-btn"
            onClick={onOpenBlenderComplete}
            className="w-full py-1.5 px-2.5 rounded-md bg-amber-500/15 border border-amber-400/45 text-amber-100 hover:bg-amber-500/25 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Wrench className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
            <span>Open Complete Blender A–Z Studio</span>
          </button>
        )}

        <div className="grid grid-cols-2 gap-1.5">
          {MODULAR_PRESETS.map(({ kind, label, sub, Icon }) => (
            <button
              key={kind}
              type="button"
              data-testid={`assemble-${kind}-btn`}
              onClick={() => onBuildModularObject(kind)}
              className="flex items-center gap-2 px-2.5 py-2 rounded-md bg-slate-900/90 border border-slate-800 hover:border-amber-400/60 hover:bg-amber-500/10 text-left transition-colors cursor-pointer"
            >
              <Icon className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-slate-100 leading-tight">
                  Build {label}
                </div>
                <div className="text-[9px] text-slate-400 truncate font-mono-tabular">
                  {sub}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 2. Blender Toolset Replica Grid */}
      <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-slate-200">
            Blender Studio Tools
          </span>
          <span className="text-[10px] font-mono-tabular text-sky-300">
            Active: {activeBlenderTool}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1">
          {BLENDER_TOOLS_CATALOG.map((tool) => {
            const isActive = activeBlenderTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                data-testid={`blender-tool-${tool.id}`}
                title={tool.description}
                onClick={() => onRunBlenderTool(tool.id)}
                className={`flex items-center justify-between px-2 py-1.5 rounded border text-[10px] font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-sky-500/20 border-sky-400 text-sky-100'
                    : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:border-sky-400/50 hover:text-white'
                }`}
              >
                <span className="truncate">{tool.label}</span>
                <kbd className="text-[9px] font-mono-tabular text-slate-400 bg-slate-950 px-1 py-0.5 rounded border border-slate-800 shrink-0 ml-1">
                  {tool.shortcut}
                </kbd>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Voice & Manual Custom Animation Studio */}
      <div className="space-y-2 pt-2 border-t border-slate-800/80">
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
            <span className="text-[11px] font-semibold text-slate-200">
              Animation Studio
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              data-testid="anim-play-toggle"
              aria-pressed={animationsPlaying}
              onClick={onToggleAnimationsPlaying}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                animationsPlaying
                  ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                  : 'bg-slate-900 border-slate-700 text-slate-300'
              }`}
            >
              {animationsPlaying ? (
                <Pause className="w-2.5 h-2.5" aria-hidden="true" />
              ) : (
                <Play className="w-2.5 h-2.5" aria-hidden="true" />
              )}
              <span>{animationsPlaying ? 'Playing' : 'Paused'}</span>
            </button>
            {activeAnimEntries.length > 0 && (
              <button
                type="button"
                data-testid="anim-clear-all-btn"
                aria-label="Clear all custom animations"
                onClick={onClearAllAnimations}
                className="p-1 rounded bg-slate-900 border border-slate-800 text-slate-400 hover:text-rose-300 hover:border-rose-400/50 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Speed Slider */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px]">
            <label htmlFor="anim-speed-slider" className="text-slate-400">
              Motion Speed
            </label>
            <span className="font-mono-tabular text-sky-300">{animSpeed.toFixed(1)}x</span>
          </div>
          <input
            id="anim-speed-slider"
            type="range"
            min={0.5}
            max={3.0}
            step={0.1}
            value={animSpeed}
            onChange={(e) => setAnimSpeed(Number(e.target.value))}
            className="holo-range w-full"
          />
        </div>

        {/* Quick Animation Preset Triggers */}
        <div className="grid grid-cols-2 gap-1">
          {QUICK_ANIM_PRESETS.map((preset) => (
            <button
              key={preset.type}
              type="button"
              data-testid={preset.testId}
              onClick={() => onApplyAnimationPreset(preset.type, animSpeed)}
              className="px-2 py-1.5 rounded text-[10px] font-medium bg-slate-900 border border-slate-800 text-slate-200 hover:border-sky-400/50 hover:bg-sky-500/15 text-left truncate cursor-pointer"
            >
              + {preset.label}
            </button>
          ))}
        </div>

        {/* Active Per-Part Animation Tracks */}
        {activeAnimEntries.length > 0 ? (
          <div data-testid="active-anim-tracks" className="space-y-1">
            {activeAnimEntries.map((spec) => {
              const part = activeModel.parts.find((p) => p.id === spec.partId);
              return (
                <div
                  key={spec.partId}
                  data-testid={`anim-track-${spec.partId}`}
                  className="flex items-center justify-between gap-1.5 px-2 py-1 rounded bg-slate-900/90 border border-sky-500/35 text-[10px]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-slate-100 font-medium truncate">
                      {part?.name ?? spec.partId}
                    </div>
                    <div className="text-sky-300 font-mono-tabular text-[9px]">
                      {spec.label} · {spec.speed}x
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove animation from ${part?.name ?? spec.partId}`}
                    onClick={() => onRemovePartAnimation(spec.partId)}
                    className="p-1 rounded text-slate-400 hover:text-rose-300 hover:bg-slate-800 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-[10px] text-slate-400 leading-snug">
            Click a preset or say in Tamil/English: &ldquo;ஃபேன் பிளேட் சுத்து&rdquo; / &ldquo;Animate door opening&rdquo;.
          </p>
        )}
      </div>
    </div>
  );
}
