import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bone,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Image as ImageIcon,
  Layers,
  Loader2,
  Sparkles,
  Sun,
  Wand2,
  Wrench,
  X,
} from 'lucide-react';
import type { BlenderModifierId } from '../utils/blenderCompleteCatalog';

export type PipelineGoal = 'game_asset' | 'animated_character' | 'product_render';
type PipelinePhase = 1 | 2 | 3 | 4 | 5;

export interface MeshTopologyStats {
  meshes: number;
  vertices: number;
  triangles: number;
  edges: number;
  faces: number;
}

export interface BlenderPipelineModalProps {
  open: boolean;
  onClose: () => void;
  getMeshStats: () => MeshTopologyStats;
  onBuildFromOptimizedPrompt: (prompt: string) => void;
  onOpenTripoStudio: () => void;
  onApplyModifier: (modifierId: BlenderModifierId) => void;
  onAutoConnectParts: () => void;
  onGroundAndCenter: () => void;
  onApplyScaleReset: () => void;
  onSplitParts: () => void;
  onJoinSelected: () => void;
  onToggleWireframe: () => void;
  onToggleShowSkeleton: () => void;
  onAdjustRoughnessMetallic: (finish: 'matte' | 'glossy' | 'metallic') => void;
  onSetThreePointLighting: () => void;
  onExportGlb: () => void;
  onExportJson: () => void;
  onExportPng: () => void;
  selectedName?: string;
}

const GOAL_META: Record<PipelineGoal, { label: string; budget: number; desc: string }> = {
  game_asset: {
    label: 'Game Asset',
    budget: 30000,
    desc: '< 15k–30k tris · Clean low/mid-poly',
  },
  animated_character: {
    label: 'Animated Character',
    budget: 35000,
    desc: 'Symmetrical A-pose · Rigify/Mixamo ready',
  },
  product_render: {
    label: 'Product / Showcase',
    budget: 120000,
    desc: 'High-detail bevels · Studio PBR',
  },
};

export const BlenderPipelineModal: React.FC<BlenderPipelineModalProps> = ({
  open,
  onClose,
  getMeshStats,
  onBuildFromOptimizedPrompt,
  onOpenTripoStudio,
  onApplyModifier,
  onAutoConnectParts,
  onGroundAndCenter,
  onApplyScaleReset,
  onSplitParts,
  onJoinSelected,
  onToggleWireframe,
  onToggleShowSkeleton,
  onAdjustRoughnessMetallic,
  onSetThreePointLighting,
  onExportGlb,
  onExportJson,
  onExportPng,
  selectedName,
}) => {
  const [phase, setPhase] = useState<PipelinePhase>(1);
  const [goal, setGoal] = useState<PipelineGoal>('game_asset');
  const [idea, setIdea] = useState('A futuristic robot warrior');
  const [loadingOpt, setLoadingOpt] = useState(false);
  const [copied, setCopied] = useState(false);
  const [optimized, setOptimized] = useState<{
    subject: string;
    style: string;
    materials: string;
    structurePose: string;
    lightingFraming: string;
    optimizedPrompt: string;
  }>({
    subject: 'A single isolated futuristic robot warrior with crisp armor proportions',
    style: 'hard-surface sci-fi game asset style',
    materials: 'matte titanium armor plates with dark carbon-fiber joints',
    structurePose: 'symmetrical A-pose, watertight solid geometry',
    lightingFraming: 'neutral white studio lighting, centered full-body view, plain background',
    optimizedPrompt:
      'A single isolated futuristic robot warrior in a symmetrical A-pose, hard-surface sci-fi game asset style, matte titanium armor plates with weathered scratches and dark carbon-fiber joints, clean silhouette, watertight solid geometry, centered full-body view, neutral studio lighting, plain background, no floor, no glowing effects.',
  });
  const [stats, setStats] = useState<MeshTopologyStats>({
    meshes: 0,
    vertices: 0,
    triangles: 0,
    edges: 0,
    faces: 0,
  });
  const [checkA, setCheckA] = useState({ silhouette: false, symmetry: false, noFloating: false });
  const [checkC, setCheckC] = useState({ hdriTest: false, roughnessCheck: false });

  useEffect(() => {
    if (!open) return;
    setStats(getMeshStats());
    const id = window.setInterval(() => setStats(getMeshStats()), 1200);
    return () => window.clearInterval(id);
  }, [open, getMeshStats]);

  if (!open) return null;

  const budget = GOAL_META[goal].budget;
  const budgetRatio = Math.min(100, Math.round((stats.triangles / Math.max(1, budget)) * 100));
  const withinBudget = stats.triangles <= budget;

  const runOptimizePrompt = async () => {
    const clean = idea.trim();
    if (!clean) return;
    setLoadingOpt(true);
    try {
      const resp = await fetch('/api/optimize-3d-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idea: clean, goal }),
      });
      const data = await resp.json();
      if (resp.ok && data.optimizedPrompt) {
        setOptimized({
          subject: data.subject ?? '',
          style: data.style ?? '',
          materials: data.materials ?? '',
          structurePose: data.structurePose ?? '',
          lightingFraming: data.lightingFraming ?? '',
          optimizedPrompt: data.optimizedPrompt,
        });
      }
    } finally {
      setLoadingOpt(false);
    }
  };

  const handleCopyPrompt = () => {
    void navigator.clipboard?.writeText(optimized.optimizedPrompt);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const phases: Array<{ id: PipelinePhase; label: string; short: string }> = [
    { id: 1, label: 'Concept & Prompt', short: '1. Prompt' },
    { id: 2, label: 'Tripo AI Mesh', short: '2. Generate' },
    { id: 3, label: 'Blender Cleanup', short: '3. Cleanup' },
    { id: 4, label: 'Look-Dev & Rig', short: '4. Rig/PBR' },
    { id: 5, label: 'Render & Export', short: '5. Export' },
  ];

  return (
    <div
      data-testid="blender-pipeline-modal"
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 select-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[780px] max-h-[90vh] rounded-2xl bg-[#0e111a] border border-[#2a3250] shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <header className="px-4 py-3 bg-[#121625] border-b border-[#22273a] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#7c3aed]/25 border border-[#7c3aed]/50 flex items-center justify-center">
              <Layers className="w-4 h-4 text-[#c4b5fd]" />
            </div>
            <div>
              <h2 className="text-[13.5px] font-semibold tracking-tight">
                AI-to-Blender 3D Pipeline Studio
              </h2>
              <p className="text-[10.5px] text-slate-400">
                S-S-M-P-C Prompting · Tripo AI · Mesh Cleanup &amp; Stats · Look-Dev &amp; Export
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close Pipeline Studio"
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-white/[0.08] text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* 5-Phase Roadmap Tabs */}
        <nav className="px-3 py-2 bg-[#0b0e17] border-b border-[#22273a] grid grid-cols-5 gap-1.5 shrink-0">
          {phases.map((p) => (
            <button
              key={p.id}
              type="button"
              data-testid={`pipeline-phase-${p.id}`}
              onClick={() => setPhase(p.id)}
              className={`h-9 px-2 rounded-lg text-[11px] font-semibold flex flex-col items-center justify-center border transition-colors cursor-pointer ${
                phase === p.id
                  ? 'bg-[#7c3aed] border-[#a78bfa] text-white'
                  : 'bg-[#141826] border-[#22273a] text-slate-300 hover:border-sky-400/50'
              }`}
            >
              <span>{p.short}</span>
            </button>
          ))}
        </nav>

        {/* Body */}
        <div className="flex-1 overflow-y-auto dock-scroll p-4 space-y-4">
          {phase === 1 && (
            <>
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                  Target Asset Type
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(Object.keys(GOAL_META) as PipelineGoal[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGoal(g)}
                      className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                        goal === g
                          ? 'bg-[#7c3aed]/20 border-[#a78bfa] text-white'
                          : 'bg-[#141826] border-[#242c44] text-slate-300 hover:border-sky-400/40'
                      }`}
                    >
                      <div className="text-[12px] font-semibold">{GOAL_META[g].label}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{GOAL_META[g].desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300 block">
                  Your Rough Object Idea
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={idea}
                    onChange={(e) => setIdea(e.target.value)}
                    placeholder="e.g. A futuristic robot warrior, vintage sports car, electric drill..."
                    className="flex-1 h-10 px-3 rounded-xl bg-[#141826] border border-[#2a3250] text-[12.5px] text-white focus:outline-none focus:border-violet-400"
                  />
                  <button
                    type="button"
                    data-testid="pipeline-optimize-prompt-btn"
                    onClick={() => void runOptimizePrompt()}
                    disabled={loadingOpt}
                    className="h-10 px-4 rounded-xl bg-[#7c3aed] hover:bg-[#6d28d9] disabled:opacity-60 text-white text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    {loadingOpt ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
                    Optimize (S-S-M-P-C)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                {[
                  ['Subject & Form', optimized.subject],
                  ['Style & Aesthetic', optimized.style],
                  ['Material & PBR', optimized.materials],
                  ['Pose & Symmetry', optimized.structurePose],
                  ['Lighting & Framing', optimized.lightingFraming],
                ].map(([k, v]) => (
                  <div key={k} className="p-2.5 rounded-lg bg-[#141826] border border-[#22273a]">
                    <div className="text-[9.5px] font-semibold uppercase tracking-wider text-violet-300">{k}</div>
                    <div className="text-slate-200 mt-0.5 leading-snug">{v}</div>
                  </div>
                ))}
              </div>

              <div className="p-3 rounded-xl bg-[#090c14] border border-emerald-500/40 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-semibold uppercase tracking-wider text-emerald-300">
                    Optimized Tripo-Ready Prompt (&lt; 60 words)
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyPrompt}
                    className="h-6 px-2 rounded bg-[#182032] border border-[#2b3754] text-[10px] text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="text-[12px] text-slate-100 leading-relaxed">{optimized.optimizedPrompt}</p>
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onBuildFromOptimizedPrompt(optimized.optimizedPrompt);
                      setPhase(2);
                    }}
                    className="h-8 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Generate 3D Asset &amp; Go to Phase 2
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}

          {phase === 2 && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[#141826] border border-[#242c44] space-y-2">
                <div className="text-[12px] font-semibold text-sky-300">
                  Phase 2 · Tripo AI Processing Framework
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10.5px]">
                  {[
                    ['1. Input Encoding', 'Feature extraction & boundaries'],
                    ['2. 3D Generation', 'LRM / Diffusion volume'],
                    ['3. Mesh Extraction', 'Marching Cubes & Remesh'],
                    ['4. PBR Textures', 'Albedo, Roughness, Metal'],
                  ].map(([title, desc]) => (
                    <div key={title} className="p-2 rounded-lg bg-[#0c101b] border border-[#22273a]">
                      <div className="font-semibold text-slate-100">{title}</div>
                      <div className="text-slate-400 mt-0.5">{desc}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onBuildFromOptimizedPrompt(optimized.optimizedPrompt)}
                  className="h-9 px-4 rounded-xl bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  Build from S-S-M-P-C Prompt
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenTripoStudio();
                  }}
                  className="h-9 px-4 rounded-xl bg-sky-600/25 hover:bg-sky-600/35 border border-sky-400/50 text-sky-100 text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ImageIcon className="w-4 h-4" />
                  Open Image → 3D (8 Engines + Qwen)
                </button>
              </div>

              {/* Checkpoint A */}
              <div className="p-3.5 rounded-xl bg-[#181623] border border-amber-400/40 space-y-2">
                <div className="text-[11.5px] font-semibold text-amber-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Checkpoint A — Inspect Silhouette Before Cleanup
                </div>
                {([
                  ['silhouette', 'Silhouette & proportions match your concept cleanly'],
                  ['symmetry', 'Limbs / sides are symmetrical & not fused'],
                  ['noFloating', 'Zero disconnected floating artifacts (or run Auto-Connect)'],
                ] as const).map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 text-[11.5px] text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checkA[key]}
                      onChange={(e) => setCheckA((prev) => ({ ...prev, [key]: e.target.checked }))}
                      className="accent-amber-400"
                    />
                    {label}
                  </label>
                ))}
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => setPhase(3)}
                    className="h-8 px-3 rounded-lg bg-amber-500/20 border border-amber-400/60 text-amber-200 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    Proceed to Phase 3 Cleanup <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {phase === 3 && (
            <div className="space-y-4">
              {/* Checkpoint B: Live Mesh Statistics Overlay */}
              <div className="p-3.5 rounded-xl bg-[#090c14] border border-cyan-500/45 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="text-[11.5px] font-semibold text-cyan-300">
                    Checkpoint B · Live Mesh Statistics ({GOAL_META[goal].label} Target)
                  </div>
                  <span
                    className={`text-[10.5px] font-semibold ${
                      withinBudget ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {withinBudget ? 'Within Budget' : 'Consider Decimate'}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-2 text-center">
                  {[
                    ['Meshes', stats.meshes],
                    ['Vertices', stats.vertices],
                    ['Edges', stats.edges],
                    ['Faces', stats.faces],
                    ['Triangles', stats.triangles],
                  ].map(([k, v]) => (
                    <div key={String(k)} className="p-2 rounded-lg bg-[#141826] border border-[#22273a]">
                      <div className="text-[9.5px] text-slate-400 uppercase">{k}</div>
                      <div className="text-[13px] font-mono font-bold text-slate-100">
                        {Number(v).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>Poly Budget: {stats.triangles.toLocaleString()} / {budget.toLocaleString()} tris</span>
                    <span>{budgetRatio}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#1a2135] overflow-hidden">
                    <div
                      className={`h-full transition-all ${withinBudget ? 'bg-emerald-400' : 'bg-amber-400'}`}
                      style={{ width: `${budgetRatio}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Blender Cleanup Tools Grid */}
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                  <Wrench className="w-3.5 h-3.5 text-sky-400" />
                  Blender Mesh Cleanup Tools {selectedName ? `· Target: ${selectedName}` : ''}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { label: 'Auto-Connect Parts', fn: onAutoConnectParts, color: 'text-emerald-200 border-emerald-500/45' },
                    { label: 'Set Origin & Ground', fn: onGroundAndCenter, color: 'text-sky-200 border-sky-500/45' },
                    { label: 'Apply Scale (1,1,1)', fn: onApplyScaleReset, color: 'text-slate-100 border-[#2a3250]' },
                    { label: 'Remesh (Clean)', fn: () => onApplyModifier('remesh'), color: 'text-violet-200 border-violet-500/45' },
                    { label: 'Decimate (-Tris)', fn: () => onApplyModifier('decimate'), color: 'text-amber-200 border-amber-500/45' },
                    { label: 'Subdivide / Smooth', fn: () => onApplyModifier('subdivision_surface'), color: 'text-slate-100 border-[#2a3250]' },
                    { label: 'Bevel Sharp Edges', fn: () => onApplyModifier('bevel'), color: 'text-slate-100 border-[#2a3250]' },
                    { label: 'Solidify Wall', fn: () => onApplyModifier('solidify'), color: 'text-slate-100 border-[#2a3250]' },
                    { label: 'Mirror X', fn: () => onApplyModifier('mirror'), color: 'text-slate-100 border-[#2a3250]' },
                    { label: 'Array Copies', fn: () => onApplyModifier('array'), color: 'text-slate-100 border-[#2a3250]' },
                    { label: 'Wireframe Overlay', fn: onToggleWireframe, color: 'text-cyan-200 border-cyan-500/40' },
                    { label: 'Separate / Join', fn: onSplitParts, color: 'text-slate-100 border-[#2a3250]' },
                  ].map((btn) => (
                    <button
                      key={btn.label}
                      type="button"
                      onClick={btn.fn}
                      className={`h-9 px-2.5 rounded-lg bg-[#161b2c] hover:bg-[#1f263e] border text-[11px] font-medium cursor-pointer truncate ${btn.color}`}
                    >
                      {btn.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={onJoinSelected}
                    className="h-9 px-2.5 rounded-lg bg-[#161b2c] hover:bg-[#1f263e] border border-violet-500/40 text-violet-200 text-[11px] font-medium cursor-pointer truncate"
                  >
                    Join Selected
                  </button>
                </div>
              </div>
            </div>
          )}

          {phase === 4 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-[#141826] border border-[#242c44] space-y-2.5">
                  <div className="text-[12px] font-semibold text-sky-300">PBR Shader Look-Dev</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['matte', 'glossy', 'metallic'] as const).map((fin) => (
                      <button
                        key={fin}
                        type="button"
                        onClick={() => onAdjustRoughnessMetallic(fin)}
                        className="h-8 rounded-lg bg-[#1a2135] hover:bg-[#252e4a] border border-[#2c3656] text-[11px] font-medium capitalize cursor-pointer"
                      >
                        {fin}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={onSetThreePointLighting}
                    className="w-full h-9 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Sun className="w-4 h-4" />
                    Apply 3-Point Studio Lighting
                  </button>
                </div>
                <div className="p-3.5 rounded-xl bg-[#141826] border border-[#242c44] space-y-2.5">
                  <div className="text-[12px] font-semibold text-violet-300">Character Auto-Rig</div>
                  <p className="text-[11px] text-slate-400">
                    Toggle skeletal bone visualization and prepare symmetrical A-pose models for Mixamo / Rigify animations.
                  </p>
                  <button
                    type="button"
                    onClick={onToggleShowSkeleton}
                    className="w-full h-9 rounded-lg bg-[#7c3aed]/25 hover:bg-[#7c3aed]/35 border border-[#a78bfa]/55 text-[#ddd6fe] text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Bone className="w-4 h-4" />
                    Toggle Rig Skeleton Bones
                  </button>
                </div>
              </div>

              {/* Checkpoint C */}
              <div className="p-3.5 rounded-xl bg-[#141e1c] border border-emerald-500/40 space-y-2">
                <div className="text-[11.5px] font-semibold text-emerald-300">
                  Checkpoint C — Lighting &amp; Material Verification
                </div>
                <label className="flex items-center gap-2 text-[11.5px] text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checkC.hdriTest}
                    onChange={(e) => setCheckC((p) => ({ ...p, hdriTest: e.target.checked }))}
                    className="accent-emerald-400"
                  />
                  Tested specular reflections under 3-point / studio lighting
                </label>
                <label className="flex items-center gap-2 text-[11.5px] text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checkC.roughnessCheck}
                    onChange={(e) => setCheckC((p) => ({ ...p, roughnessCheck: e.target.checked }))}
                    className="accent-emerald-400"
                  />
                  Confirmed matte/metallic PBR contrast looks natural
                </label>
              </div>
            </div>
          )}

          {phase === 5 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => {
                  onExportGlb();
                  onClose();
                }}
                className="p-4 rounded-xl bg-[#161c2d] hover:bg-[#1e2740] border border-sky-400/50 text-left space-y-1.5 cursor-pointer"
              >
                <Download className="w-5 h-5 text-sky-400" />
                <div className="text-[13px] font-semibold text-white">Export .GLB</div>
                <div className="text-[10.5px] text-slate-400">
                  Blender / Unity / Unreal / WebXR ready 3D mesh with PBR materials.
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  onExportPng();
                  onClose();
                }}
                className="p-4 rounded-xl bg-[#161c2d] hover:bg-[#1e2740] border border-violet-400/50 text-left space-y-1.5 cursor-pointer"
              >
                <ImageIcon className="w-5 h-5 text-violet-400" />
                <div className="text-[13px] font-semibold text-white">Render PNG Snapshot</div>
                <div className="text-[10.5px] text-slate-400">
                  Save high-resolution showcase studio render image.
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  onExportJson();
                  onClose();
                }}
                className="p-4 rounded-xl bg-[#161c2d] hover:bg-[#1e2740] border border-emerald-400/50 text-left space-y-1.5 cursor-pointer"
              >
                <Layers className="w-5 h-5 text-emerald-400" />
                <div className="text-[13px] font-semibold text-white">Save Source .JSON</div>
                <div className="text-[10.5px] text-slate-400">
                  Full editable multi-part hierarchy &amp; pipeline metadata.
                </div>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
