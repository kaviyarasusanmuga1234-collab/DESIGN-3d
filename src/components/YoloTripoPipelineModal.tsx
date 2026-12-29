import React, { useEffect, useRef, useState } from 'react';
import {
  Bone,
  CheckCircle2,
  Cpu,
  ImagePlus,
  Loader2,
  RefreshCw,
  ScanEye,
  Sparkles,
  Wand2,
  Wrench,
  X,
} from 'lucide-react';
import {
  IRON_MAN_DEFAULT_YOLO_ANALYSIS,
  IRON_MAN_MARK_VI_ASSET_URL,
  TRIPO_PIPELINE_STAGES,
  type TripoAnalysisResult,
} from '../utils/rigAndPipelineLogic';
import {
  AI_MODEL_PROVIDERS,
  RECONSTRUCTION_ENGINES,
  analyzeSharpEdgesAndCorners,
  type AiModelProviderId,
  type ReconstructionEngineId,
} from '../utils/edgeContour3d';

export interface YoloTripoPipelineModalProps {
  open: boolean;
  onClose: () => void;
  onSpawnFromAnalysis: (analysis: TripoAnalysisResult, enableSkeleton: boolean) => void;
}

export const YoloTripoPipelineModal: React.FC<YoloTripoPipelineModalProps> = ({
  open,
  onClose,
  onSpawnFromAnalysis,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const edgeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [imageUrl, setImageUrl] = useState<string>(IRON_MAN_MARK_VI_ASSET_URL);
  const [hint, setHint] = useState<string>('Iron Man Mark VI armored suit');
  const [analysis, setAnalysis] = useState<TripoAnalysisResult>(IRON_MAN_DEFAULT_YOLO_ANALYSIS);
  const [activeStageIdx, setActiveStageIdx] = useState<number>(TRIPO_PIPELINE_STAGES.length - 1);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isHealing, setIsHealing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [enableAutoRig, setEnableAutoRig] = useState<boolean>(true);
  const [selectedBoxId, setSelectedBoxId] = useState<string | null>(null);
  const [provider, setProvider] = useState<AiModelProviderId>('gemini');
  const [engine, setEngine] = useState<ReconstructionEngineId>('tripo_sr');
  const [showEdgeOverlay, setShowEdgeOverlay] = useState<boolean>(true);
  const [cornerCount, setCornerCount] = useState<number>(0);
  const [localStatus, setLocalStatus] = useState<{
    checked: boolean;
    available: boolean;
    models: string[];
    reason?: string;
  }>({ checked: false, available: false, models: [] });

  // Compute live Sobel sharp-edge & Harris corner overlay whenever image or toggle changes
  useEffect(() => {
    if (!open || !showEdgeOverlay || !imageUrl) {
      const c = edgeCanvasRef.current;
      if (c) {
        const ctx = c.getContext('2d');
        ctx?.clearRect(0, 0, c.width, c.height);
      }
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      const w = 160;
      const h = 180;
      const sample = document.createElement('canvas');
      sample.width = w;
      sample.height = h;
      const sctx = sample.getContext('2d');
      if (!sctx) return;
      sctx.drawImage(img, 0, 0, w, h);
      const data = sctx.getImageData(0, 0, w, h).data;
      const result = analyzeSharpEdgesAndCorners(data, w, h, 0.32, 42);
      setCornerCount(result.corners.length);

      const overlay = edgeCanvasRef.current;
      if (!overlay) return;
      overlay.width = w;
      overlay.height = h;
      const octx = overlay.getContext('2d');
      if (!octx) return;
      const out = octx.createImageData(w, h);
      for (let i = 0; i < w * h; i++) {
        const mag = result.edgeMagnitudes[i]!;
        if (mag > 0.24) {
          const o = i * 4;
          out.data[o] = 56;
          out.data[o + 1] = 228;
          out.data[o + 2] = 255;
          out.data[o + 3] = Math.min(230, Math.round(mag * 255));
        }
      }
      octx.putImageData(out, 0, 0);

      // Pin detected sharp corner vertices
      octx.fillStyle = '#facc15';
      for (const pt of result.corners) {
        octx.beginPath();
        octx.arc(pt.x * w, pt.y * h, 1.9, 0, Math.PI * 2);
        octx.fill();
      }
    };
    img.src = imageUrl;
    return () => {
      cancelled = true;
    };
  }, [open, imageUrl, showEdgeOverlay]);

  if (!open) return null;

  const checkLocalAi = async () => {
    try {
      const resp = await fetch('/api/local-ai-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint: 'http://localhost:11434' }),
      });
      const data = (await resp.json()) as {
        available: boolean;
        models: string[];
        reason?: string;
      };
      setLocalStatus({ checked: true, ...data });
    } catch {
      setLocalStatus({
        checked: true,
        available: false,
        models: [],
        reason: 'Local Ollama offline — auto-routing to Gemini Cloud.',
      });
    }
  };

  const animateStages = async () => {
    for (let i = 0; i < TRIPO_PIPELINE_STAGES.length; i++) {
      setActiveStageIdx(i);
      await new Promise((r) => window.setTimeout(r, 150));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a PNG, JPEG, or WebP image file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (dataUrl) {
        setImageUrl(dataUrl);
        setHint(file.name.replace(/\.[^.]+$/, ''));
        setErrorMsg(null);
        setStatusNote(null);
        setActiveStageIdx(0);
      }
    };
    reader.readAsDataURL(file);
  };

  const runSelfHealRebuild = async (errText: string, targetPrompt: string) => {
    setIsHealing(true);
    setStatusNote('AI Self-Heal diagnosing error & reconnecting parts...');
    try {
      const resp = await fetch('/api/ai-self-heal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          errorMessage: errText,
          userPrompt: targetPrompt || hint || 'precision 3D model',
          parts: analysis.parts,
        }),
      });
      const payload = (await resp.json()) as TripoAnalysisResult & {
        error?: string;
        diagnosis?: string;
        fixApplied?: string;
        snappedCount?: number;
      };
      if (!resp.ok) throw new Error(payload.error || 'Self-heal failed.');
      setAnalysis(payload);
      setErrorMsg(null);
      setStatusNote(
        `Self-Healed: ${payload.fixApplied ?? `Connected ${payload.parts.length} parts.`}`
      );
      setActiveStageIdx(TRIPO_PIPELINE_STAGES.length - 1);
    } catch (healErr) {
      setErrorMsg(healErr instanceof Error ? healErr.message : 'Unable to auto-heal model.');
      setStatusNote(null);
    } finally {
      setIsHealing(false);
    }
  };

  const handleRunPipeline = async () => {
    setErrorMsg(null);
    setStatusNote(null);
    setIsRunning(true);
    setActiveStageIdx(0);

    try {
      if (imageUrl === IRON_MAN_MARK_VI_ASSET_URL) {
        await animateStages();
        setAnalysis(IRON_MAN_DEFAULT_YOLO_ANALYSIS);
        setEnableAutoRig(true);
        setStatusNote(`Mark VI sharp armor & ${cornerCount || 32} edge corners locked.`);
        setIsRunning(false);
        return;
      }

      const stageTicker = window.setInterval(() => {
        setActiveStageIdx((prev) => Math.min(TRIPO_PIPELINE_STAGES.length - 2, prev + 1));
      }, 650);

      const resp = await fetch('/api/yolo-tripo-analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: imageUrl, hint, engine, provider }),
      });
      window.clearInterval(stageTicker);

      const payload = (await resp.json()) as TripoAnalysisResult & {
        error?: string;
        autoConnectedCount?: number;
      };
      if (!resp.ok) {
        throw new Error(payload.error || 'Analysis failed.');
      }

      setAnalysis(payload);
      setEnableAutoRig(Boolean(payload.riggable));
      setActiveStageIdx(TRIPO_PIPELINE_STAGES.length - 1);
      setStatusNote(
        `Built with ${engine.toUpperCase()} · ${payload.autoConnectedCount ?? 0} joints auto-connected.`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to analyze image.';
      setErrorMsg(msg);
      // Automatically trigger AI Self-Heal on failure!
      await runSelfHealRebuild(msg, hint);
    } finally {
      setIsRunning(false);
    }
  };

  const handleQuickTextBuild = async () => {
    if (!hint.trim()) return;
    setErrorMsg(null);
    setStatusNote(null);
    setIsRunning(true);
    try {
      const resp = await fetch('/api/ai-build-3d', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: hint.trim(), provider }),
      });
      const payload = (await resp.json()) as TripoAnalysisResult & {
        error?: string;
        providerUsed?: string;
        fallbackReason?: string;
        snappedCount?: number;
      };
      if (!resp.ok) throw new Error(payload.error || 'Text-to-3D build failed.');
      setAnalysis(payload);
      setActiveStageIdx(TRIPO_PIPELINE_STAGES.length - 1);
      setStatusNote(
        `${payload.providerUsed ?? provider} · ${payload.parts.length} connected parts (${payload.snappedCount ?? 0} snapped).${payload.fallbackReason ? ` ${payload.fallbackReason}` : ''}`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Build failed.';
      setErrorMsg(msg);
      await runSelfHealRebuild(msg, hint.trim());
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div
      data-testid="yolo-tripo-modal"
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[980px] max-h-[92vh] flex flex-col rounded-xl bg-[#0e111a] border border-[#2c344f] shadow-[0_32px_80px_rgba(0,0,0,0.8)] overflow-hidden text-slate-100">
        <header className="px-4 py-3 bg-[#121625] border-b border-[#22273a] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#7c3aed]/20 border border-[#7c3aed]/50 flex items-center justify-center shrink-0">
              <ScanEye className="w-4 h-4 text-[#c4b5fd]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[14px] font-semibold text-white truncate">
                AI 3D Reconstruction · Sharp Edges · Qwen / Ollama / Gemini Auto-Heal
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                Pin sharp edges &amp; corners, auto-connect every part, and self-heal build errors automatically
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="yolo-tripo-close-btn"
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-white/[0.08] text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Left: Source Image + Sharp-Edge Contour Canvas + YOLO Bounding Boxes */}
          <div className="md:col-span-5 space-y-3">
            <div className="relative rounded-xl border border-[#252d47] bg-[#07090f] overflow-hidden aspect-[4/4.4] flex items-center justify-center">
              <img
                src={imageUrl}
                alt={analysis.objectName}
                className="w-full h-full object-contain select-none"
              />
              {/* Sharp Sobel Edges + Yellow Corner Keypoint Overlay */}
              <canvas
                ref={edgeCanvasRef}
                className={`absolute inset-0 w-full h-full object-contain pointer-events-none transition-opacity ${
                  showEdgeOverlay ? 'opacity-80' : 'opacity-0'
                }`}
              />
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full pointer-events-none"
              >
                {analysis.detections.map((det) => {
                  const [x, y, w, h] = det.bbox;
                  const active = selectedBoxId === det.id;
                  return (
                    <g key={det.id}>
                      <rect
                        x={x * 100}
                        y={y * 100}
                        width={w * 100}
                        height={h * 100}
                        fill={active ? `${det.colorHex}26` : 'transparent'}
                        stroke={det.colorHex}
                        strokeWidth={active ? 1.1 : 0.65}
                        strokeDasharray={active ? 'none' : '2 1'}
                      />
                    </g>
                  );
                })}
              </svg>
              <div className="absolute inset-0 pointer-events-none">
                {analysis.detections.map((det) => {
                  const [x, y] = det.bbox;
                  const active = selectedBoxId === det.id;
                  return (
                    <div
                      key={`${det.id}-lbl`}
                      style={{
                        left: `${Math.min(72, Math.max(1, x * 100))}%`,
                        top: `${Math.max(1, y * 100 - 3.6)}%`,
                        borderColor: det.colorHex,
                      }}
                      className={`absolute px-1.5 py-0.5 rounded text-[8.5px] font-mono font-semibold whitespace-nowrap bg-[#0b0d14]/90 border ${
                        active ? 'text-white scale-105' : 'text-slate-200'
                      }`}
                    >
                      {det.label} {Math.round(det.confidence * 100)}%
                    </div>
                  );
                })}
              </div>
              {showEdgeOverlay && cornerCount > 0 && (
                <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-[#0b0d14]/90 border border-cyan-400/50 text-[9.5px] font-mono text-cyan-200">
                  Edges ON · {cornerCount} corners pinned
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-8 px-2.5 rounded-lg bg-[#161b2c] hover:bg-[#1f263d] border border-[#2b3450] text-[11.5px] font-medium text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5 text-sky-300" />
                Upload Image
              </button>
              <button
                type="button"
                onClick={() => {
                  setImageUrl(IRON_MAN_MARK_VI_ASSET_URL);
                  setHint('Iron Man Mark VI armored suit');
                  setAnalysis(IRON_MAN_DEFAULT_YOLO_ANALYSIS);
                  setActiveStageIdx(TRIPO_PIPELINE_STAGES.length - 1);
                  setErrorMsg(null);
                }}
                className="h-8 px-2.5 rounded-lg bg-[#161b2c] hover:bg-[#1f263d] border border-[#2b3450] text-[11px] font-medium text-amber-200 cursor-pointer"
              >
                Mark VI
              </button>
              <button
                type="button"
                onClick={() => setShowEdgeOverlay((v) => !v)}
                className={`h-8 px-2.5 rounded-lg border text-[11px] font-medium cursor-pointer ${
                  showEdgeOverlay
                    ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                    : 'bg-[#161b2c] border-[#2b3450] text-slate-400'
                }`}
              >
                Edges {showEdgeOverlay ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          {/* Right: Provider & 3D Engine Selector + Hint + Self-Heal + Parts */}
          <div className="md:col-span-7 flex flex-col gap-2.5">
            {/* Local Qwen / Ollama / Gemini Selector + 3D Engine Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="p-2 rounded-lg bg-[#111524] border border-[#222940] space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                    AI Model (Cloud / Local)
                  </label>
                  <button
                    type="button"
                    onClick={() => void checkLocalAi()}
                    className="text-[9.5px] text-cyan-300 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                  >
                    <RefreshCw className="w-2.5 h-2.5" />
                    Check Ollama
                  </button>
                </div>
                <select
                  value={provider}
                  onChange={(e) => setProvider(e.target.value as AiModelProviderId)}
                  className="w-full h-8 rounded-md bg-[#0b0e18] border border-[#2a314a] px-2 text-[11px] text-white focus:outline-none focus:border-violet-500"
                >
                  {AI_MODEL_PROVIDERS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
                {localStatus.checked && (
                  <div
                    className={`text-[9.5px] truncate ${
                      localStatus.available ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {localStatus.available
                      ? `Ollama online (${localStatus.models.length} local models)`
                      : localStatus.reason}
                  </div>
                )}
              </div>

              <div className="p-2 rounded-lg bg-[#111524] border border-[#222940] space-y-1">
                <label className="text-[10px] font-semibold uppercase tracking-wider text-violet-300 block">
                  3D Reconstruction Engine
                </label>
                <select
                  value={engine}
                  onChange={(e) => setEngine(e.target.value as ReconstructionEngineId)}
                  className="w-full h-8 rounded-md bg-[#0b0e18] border border-[#2a314a] px-2 text-[11px] text-white focus:outline-none focus:border-violet-500"
                >
                  {RECONSTRUCTION_ENGINES.map((eng) => (
                    <option key={eng.id} value={eng.id}>
                      {eng.label} — {eng.strength}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Object Prompt / Hint + Run Image Pipeline + Build Any Object by Text */}
            <div className="space-y-1">
              <label className="text-[10.5px] font-medium text-slate-300">
                Describe ANY 3D Object or Image Hint (Car, Lorry, House, Drone, Guitar...)
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  type="text"
                  value={hint}
                  onChange={(e) => setHint(e.target.value)}
                  placeholder="e.g. sports car, heavy lorry, house with fan, Iron Man..."
                  className="flex-1 min-w-[160px] h-9 rounded-lg bg-[#141826] border border-[#2a314a] px-3 text-[12px] text-white focus:outline-none focus:border-violet-500"
                />
                <button
                  type="button"
                  data-testid="yolo-tripo-run-btn"
                  disabled={isRunning || isHealing}
                  onClick={() => void handleRunPipeline()}
                  className="h-9 px-3 rounded-lg bg-[#7c3aed] hover:bg-[#6d28d9] disabled:opacity-60 text-white text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  {isRunning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Cpu className="w-3.5 h-3.5" />}
                  Image→3D
                </button>
                <button
                  type="button"
                  data-testid="ai-build-any-btn"
                  disabled={isRunning || isHealing}
                  onClick={() => void handleQuickTextBuild()}
                  className="h-9 px-3 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  Build Text→3D
                </button>
              </div>
            </div>

            {statusNote && (
              <div className="rounded-lg bg-emerald-500/12 border border-emerald-400/40 px-3 py-1.5 text-[11px] text-emerald-200 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{statusNote}</span>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-lg bg-rose-500/15 border border-rose-400/50 px-3 py-2 text-[11px] text-rose-200 flex items-center justify-between gap-2">
                <span>{errorMsg}</span>
                <button
                  type="button"
                  disabled={isHealing}
                  onClick={() => void runSelfHealRebuild(errorMsg, hint)}
                  className="h-7 px-2.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-[10.5px] inline-flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <Wrench className="w-3 h-3" />
                  {isHealing ? 'Healing…' : 'AI Auto-Fix'}
                </button>
              </div>
            )}

            {/* 6-Stage Reconstruction Stepper */}
            <div className="p-2.5 rounded-xl bg-[#111524] border border-[#222940] grid grid-cols-3 gap-1.5">
              {TRIPO_PIPELINE_STAGES.map((st, idx) => {
                const done = idx <= activeStageIdx && !isRunning;
                const current = isRunning && idx === activeStageIdx;
                return (
                  <div
                    key={st.id}
                    className={`px-2 py-1.5 rounded-lg border text-[10px] ${
                      done
                        ? 'bg-emerald-500/10 border-emerald-400/40 text-emerald-100'
                        : current
                          ? 'bg-violet-500/20 border-violet-400 text-violet-100'
                          : 'bg-[#0c0f1a] border-[#1f2538] text-slate-400'
                    }`}
                  >
                    <div className="font-semibold flex items-center gap-1 truncate">
                      {done ? (
                        <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                      ) : current ? (
                        <Loader2 className="w-3 h-3 text-violet-300 animate-spin shrink-0" />
                      ) : (
                        <span className="w-2.5 h-2.5 rounded-full border border-slate-500 inline-block shrink-0" />
                      )}
                      {st.label}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Connected Multi-Part List */}
            <div className="p-2.5 rounded-xl bg-[#111524] border border-[#222940] flex-1 space-y-1.5 overflow-y-auto max-h-[175px]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-200">
                  Connected 3D Parts ({analysis.parts.length}) · Detections ({analysis.detections.length})
                </span>
                <span className="text-[10px] font-mono text-sky-300 uppercase">
                  {analysis.archetype}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                {analysis.parts.map((part, i) => (
                  <div
                    key={`${part.name}-${i}`}
                    className="px-2 py-1 rounded-md bg-[#0c0f1a] border border-[#1f2538] flex items-center gap-2 text-[10.5px]"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: part.colorHex }}
                    />
                    <span className="text-slate-100 truncate flex-1">{part.name}</span>
                    <span className="text-[9px] font-mono text-slate-400 uppercase">{part.shape}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Auto-Rig + Self-Heal + Spawn */}
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => setEnableAutoRig((v) => !v)}
                className={`h-9 px-2.5 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer ${
                  enableAutoRig
                    ? 'bg-sky-500/20 border-sky-400/60 text-sky-100'
                    : 'bg-[#141826] border-[#252b40] text-slate-400'
                }`}
              >
                <Bone className="w-3.5 h-3.5" />
                Rig {enableAutoRig ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                data-testid="yolo-tripo-heal-btn"
                disabled={isHealing || isRunning}
                onClick={() => void runSelfHealRebuild('Repair shape connectivity and sharpen edges', hint)}
                className="h-9 px-2.5 rounded-lg border border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                {isHealing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wrench className="w-3.5 h-3.5" />}
                Self-Heal
              </button>
              <button
                type="button"
                data-testid="yolo-tripo-spawn-btn"
                onClick={() => {
                  onSpawnFromAnalysis(analysis, enableAutoRig);
                  onClose();
                }}
                className="flex-1 min-w-[140px] h-9 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Spawn Connected 3D
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
