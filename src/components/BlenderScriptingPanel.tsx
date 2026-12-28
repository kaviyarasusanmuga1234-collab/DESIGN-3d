import React, { useMemo, useState } from 'react';
import {
  Copy,
  Download,
  Layers,
  Play,
  ScanSearch,
  Sparkles,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import {
  BPY_SCRIPT_TEMPLATES,
  analyzeBpyScript,
  exportSceneToBpyScript,
  generateBpyScriptFromPrompt,
  type BpyAnalyzedLayer,
  type BpyScriptAnalysisResult,
} from '../utils/bpyScriptEngine';
import type { DrawnObject3D } from '../types/hololab';
import { useDraggablePopup } from './useDraggablePopup';

export interface BlenderScriptingPanelProps {
  open: boolean;
  onClose: () => void;
  scriptText: string;
  onScriptTextChange: (next: string) => void;
  drawnObjects: DrawnObject3D[];
  activeModelName: string;
  onExecuteAnalyzedScript: (result: BpyScriptAnalysisResult) => void;
  onCopyText: (text: string, label: string) => void;
}

const LAYER_BADGE_STYLE: Record<BpyAnalyzedLayer['layerType'], string> = {
  mesh: 'text-sky-300 border-sky-400/35 bg-sky-500/10',
  curve: 'text-violet-300 border-violet-400/35 bg-violet-500/10',
  line: 'text-cyan-300 border-cyan-400/35 bg-cyan-500/10',
  light: 'text-amber-300 border-amber-400/35 bg-amber-500/10',
  camera: 'text-slate-300 border-slate-400/35 bg-slate-500/10',
  empty: 'text-slate-400 border-slate-500/35 bg-slate-500/10',
  material: 'text-pink-300 border-pink-400/35 bg-pink-500/10',
  modifier: 'text-emerald-300 border-emerald-400/35 bg-emerald-500/10',
  animation: 'text-orange-300 border-orange-400/35 bg-orange-500/10',
  transform: 'text-indigo-300 border-indigo-400/35 bg-indigo-500/10',
  world: 'text-teal-300 border-teal-400/35 bg-teal-500/10',
};

export const BlenderScriptingPanel: React.FC<BlenderScriptingPanelProps> = ({
  open,
  onClose,
  scriptText,
  onScriptTextChange,
  drawnObjects,
  activeModelName,
  onExecuteAnalyzedScript,
  onCopyText,
}) => {
  const { containerRef, DragHandleBar } = useDraggablePopup<HTMLElement>(
    'blender-scripting-panel'
  );
  const [aiPrompt, setAiPrompt] = useState('');
  const [lastRunSummary, setLastRunSummary] = useState<string | null>(null);

  const analysis = useMemo(() => analyzeBpyScript(scriptText), [scriptText]);

  if (!open) return null;

  const lineCount = Math.max(1, scriptText.split(/\r?\n/).length);

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    const generated = generateBpyScriptFromPrompt(aiPrompt);
    onScriptTextChange(generated);
    setLastRunSummary(`Generated bpy script for "${aiPrompt.trim()}". Click Run Script to build 3D layers.`);
    setAiPrompt('');
  };

  const handleRun = () => {
    const parsed = analyzeBpyScript(scriptText);
    onExecuteAnalyzedScript(parsed);
    setLastRunSummary(
      parsed.objects.length > 0 || parsed.worldColorHex
        ? `Built ${parsed.objects.length} 3D object/line layer(s) in viewport.`
        : 'No 3D creation operators found. Try a template or generate from prompt.'
    );
  };

  const handleDownloadPy = () => {
    const blob = new Blob([scriptText], { type: 'text/x-python;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ai_blender_studio_scene.py';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <section
      ref={containerRef}
      data-testid="blender-scripting-panel"
      aria-label="Blender Python Scripting and Layer Analyzer"
      className="fixed top-[60px] right-4 z-40 w-[860px] max-w-[calc(100vw-2rem)] h-[76vh] max-h-[680px] flex flex-col rounded-xl bg-[#0b0e17] border border-[#2c344f] shadow-[0_24px_64px_rgba(0,0,0,0.78)] text-slate-100 pointer-events-auto overflow-hidden"
    >
      <DragHandleBar label="Drag Blender Python Scripting Panel" />

      {/* Header */}
      <header className="px-4 py-2.5 bg-[#101524] border-b border-[#22273a] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Terminal className="w-4 h-4 text-sky-400 shrink-0" />
          <div className="min-w-0">
            <h2 className="text-[13px] font-semibold text-slate-100 leading-tight truncate">
              Blender Python Scripting &amp; Layer Analyzer
            </h2>
            <p className="text-[10.5px] text-slate-400 leading-none mt-0.5 truncate">
              Safe bpy parser · analyzes every mesh, curve, line, material, modifier &amp; keyframe into 3D layers
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Close Scripting Panel"
          data-testid="scripting-close-btn"
          onClick={onClose}
          className="w-7 h-7 rounded-md hover:bg-white/[0.08] text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </header>

      {/* Toolbar: Templates + AI Generate */}
      <div className="px-4 py-2 bg-[#0d111d] border-b border-[#22273a] flex flex-wrap items-center gap-2 shrink-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          {BPY_SCRIPT_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              data-testid={`script-tpl-${tpl.id}`}
              onClick={() => {
                onScriptTextChange(tpl.code);
                setLastRunSummary(`Loaded template: ${tpl.title}`);
              }}
              className="h-7 px-2.5 rounded-md bg-[#161b2c] hover:bg-[#1e2640] border border-[#2a314a] text-[10.5px] font-medium text-slate-200 whitespace-nowrap cursor-pointer"
            >
              {tpl.title}
            </button>
          ))}
        </div>

        <form onSubmit={handleGenerate} className="flex-1 min-w-[240px] flex items-center gap-1.5">
          <input
            type="text"
            data-testid="script-ai-prompt-input"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder='AI → bpy script (e.g. "red sports car" or "3 cyan spheres")'
            className="flex-1 h-7 rounded-md bg-[#141929] border border-[#2a314a] px-2.5 text-[11px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
          />
          <button
            type="submit"
            data-testid="script-ai-generate-btn"
            className="h-7 px-2.5 rounded-md bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-[10.5px] font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-3 h-3" /> Generate
          </button>
        </form>
      </div>

      {/* Main Split: Code Editor (left) + Layer Analysis Tree (right) */}
      <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[1.35fr_1fr] divide-y md:divide-y-0 md:divide-x divide-[#22273a]">
        {/* Editor Pane */}
        <div className="flex flex-col min-h-0 bg-[#080b12]">
          <div className="px-3 py-1.5 bg-[#0e1320] border-b border-[#22273a] flex items-center justify-between gap-2 shrink-0">
            <span className="text-[10.5px] font-mono-tabular text-slate-400">
              scene_script.py · {lineCount} lines
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  onScriptTextChange(exportSceneToBpyScript(drawnObjects, activeModelName))
                }
                className="h-6 px-2 rounded bg-[#161b2c] border border-[#2a314a] text-[10px] text-slate-200 hover:bg-[#202740] cursor-pointer"
              >
                Export Scene
              </button>
              <button
                type="button"
                onClick={() => onCopyText(scriptText, 'Blender Python script')}
                className="h-6 px-2 rounded bg-[#161b2c] border border-[#2a314a] text-[10px] text-slate-200 hover:bg-[#202740] inline-flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-2.5 h-2.5" /> Copy
              </button>
              <button
                type="button"
                onClick={handleDownloadPy}
                className="h-6 px-2 rounded bg-[#161b2c] border border-[#2a314a] text-[10px] text-slate-200 hover:bg-[#202740] inline-flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-2.5 h-2.5" /> .py
              </button>
              <button
                type="button"
                onClick={() => onScriptTextChange('# Write bpy script here\nimport bpy\n')}
                aria-label="Clear script"
                className="h-6 w-6 rounded bg-[#161b2c] border border-[#2a314a] text-slate-400 hover:text-rose-300 flex items-center justify-center cursor-pointer"
              >
                <Trash2 className="w-2.5 h-2.5" />
              </button>
            </div>
          </div>
          <textarea
            data-testid="blender-script-editor"
            value={scriptText}
            onChange={(e) => onScriptTextChange(e.target.value)}
            spellCheck={false}
            className="flex-1 w-full p-3 bg-[#080b12] text-[11.5px] leading-[1.6] font-mono text-sky-100 focus:outline-none resize-none dock-scroll"
          />
        </div>

        {/* Layer Analysis Tree Pane */}
        <div className="flex flex-col min-h-0 bg-[#0d111d]">
          <div className="px-3 py-1.5 bg-[#111626] border-b border-[#22273a] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-200">
              <Layers className="w-3.5 h-3.5 text-violet-400" />
              Layer Analysis ({analysis.layers.length})
            </div>
            <div className="text-[10px] font-mono-tabular text-slate-400">
              {analysis.counts.meshes}M · {analysis.counts.linesAndCurves}L · {analysis.counts.modifiers}Mod
            </div>
          </div>

          <div
            data-testid="script-layer-analysis-list"
            className="flex-1 overflow-y-auto dock-scroll p-2.5 space-y-1.5"
          >
            {analysis.layers.length === 0 ? (
              <div className="text-[11px] text-slate-500 p-3 text-center">
                Type or load a Blender Python (<code className="text-sky-300">bpy</code>) script to preview its parsed layers.
              </div>
            ) : (
              analysis.layers.map((layer) => (
                <div
                  key={layer.id}
                  data-testid={`script-layer-${layer.layerType}`}
                  className="p-2 rounded-lg bg-[#141929] border border-[#232a42] flex items-start justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      {layer.colorHex && (
                        <span
                          className="w-2.5 h-2.5 rounded-sm border border-white/25 shrink-0"
                          style={{ backgroundColor: layer.colorHex }}
                        />
                      )}
                      <span className="text-[11.5px] font-medium text-slate-100 truncate">
                        {layer.name}
                      </span>
                    </div>
                    <div className="text-[9.5px] font-mono-tabular text-slate-400 mt-0.5 truncate">
                      L{layer.lineNumber}
                      {layer.parentName ? ` → ${layer.parentName}` : ''}
                      {layer.position ? ` · (${layer.position.map((v) => v.toFixed(1)).join(', ')})` : ''}
                    </div>
                  </div>
                  <span
                    className={`px-1.5 py-0.5 rounded border text-[9px] font-semibold uppercase shrink-0 ${LAYER_BADGE_STYLE[layer.layerType]}`}
                  >
                    {layer.layerType}
                  </span>
                </div>
              ))
            )}

            {analysis.warnings.length > 0 && (
              <div className="mt-2 p-2 rounded-lg bg-amber-500/10 border border-amber-400/30 space-y-1">
                {analysis.warnings.map((w, i) => (
                  <div key={i} className="text-[10px] text-amber-200">{w}</div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer Execute Bar */}
      <footer className="px-4 py-2.5 bg-[#101524] border-t border-[#22273a] flex items-center justify-between gap-3 shrink-0">
        <div className="text-[11px] text-slate-300 truncate flex items-center gap-2 min-w-0">
          <ScanSearch className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span className="truncate">{lastRunSummary ?? analysis.summary}</span>
        </div>
        <button
          type="button"
          data-testid="script-run-build-btn"
          onClick={handleRun}
          className="h-8 px-4 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-[12px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Play className="w-3.5 h-3.5" /> Run Script → Build 3D
        </button>
      </footer>
    </section>
  );
};
