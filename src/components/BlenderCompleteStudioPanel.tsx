import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckSquare,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Play,
  Plus,
  Search,
  Square,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import type {
  DrawnObject3D,
  HandDrawFinishType,
} from '../types/hololab';
import {
  BLENDER_ALPHABET,
  BLENDER_COLOR_HEX_MAP,
  BLENDER_EDIT_SELECTIONS,
  BLENDER_MESH_CLEANUP,
  BLENDER_MESH_EDIT_TOOLS,
  BLENDER_MODIFIERS_CATALOG,
  BLENDER_OBJECT_CREATIONS,
  BLENDER_OBJECT_MANAGEMENT,
  BLENDER_OBJECT_PROPERTIES,
  BLENDER_OBJECT_TRANSFORMS,
  BLENDER_OFFICIAL_RESOURCES,
  BLENDER_TRANSFORM_EDITING,
  BLENDER_WORKFLOW_STEPS,
  BLENDER_WORKSPACES,
  buildBlenderPythonScript,
  filterBlenderAZCatalog,
  type BlenderAppliedModifier,
  type BlenderCatalogActionKind,
  type BlenderEditSelectMode,
  type BlenderInteractionMode,
  type BlenderModifierId,
  type BlenderObjectCreationId,
  type BlenderScriptLogEntry,
  type BlenderWorkspaceId,
} from '../utils/blenderCompleteCatalog';
import {
  AI_ECOSYSTEM_REPOS,
  BLENDER_14_CATEGORIES,
  CREW_AI_AGENTS,
} from '../utils/blenderStudioToolsCatalog';
import { useDraggablePopup } from './useDraggablePopup';

export type BlenderStudioTab =
  | 'az'
  | 'categories'
  | 'workspaces'
  | 'object'
  | 'edit'
  | 'modifiers'
  | 'ecosystem'
  | 'python';

export interface BlenderCompleteStudioPanelProps {
  open: boolean;
  onClose: () => void;
  activeWorkspace: BlenderWorkspaceId;
  activeMode: BlenderInteractionMode;
  activeSelectMode: BlenderEditSelectMode;
  xrayEnabled: boolean;
  drawnObjects: DrawnObject3D[];
  selectedDrawnIds: string[];
  appliedModifiers: Record<string, BlenderAppliedModifier[]>;
  hiddenObjectIds: Set<string>;
  customPropsByObj: Record<string, Array<{ key: string; value: string }>>;
  scriptLog: BlenderScriptLogEntry[];
  onExecuteAction: (action: BlenderCatalogActionKind, label: string, bpy: string) => void;
  onSpawnObject: (creationId: BlenderObjectCreationId) => void;
  onSpawnFurniture: (kind: 'chair' | 'table') => void;
  onSelectObject: (id: string) => void;
  onToggleHideObject: (id: string) => void;
  onDeleteObject: (id: string) => void;
  onUpdateObject: (
    id: string,
    patch: Partial<
      Pick<
        DrawnObject3D,
        'name' | 'position' | 'rotation' | 'scale' | 'uniformScale' | 'color' | 'finish' | 'wireframe' | 'bendAngleDeg'
      >
    >
  ) => void;
  onAddModifier: (modifierId: BlenderModifierId) => void;
  onToggleModifier: (objectId: string, uid: string) => void;
  onUpdateModifierStrength: (objectId: string, uid: string, strength: number) => void;
  onRemoveModifier: (objectId: string, uid: string) => void;
  onSetCustomProp: (objectId: string, key: string, value: string) => void;
  onRemoveCustomProp: (objectId: string, key: string) => void;
  onRunCommand: (commandText: string) => string;
  onClearScriptLog: () => void;
  onCopyText: (text: string, noticeLabel: string) => void;
  onOpenScripting?: () => void;
}

const STUDIO_TABS: ReadonlyArray<{ id: BlenderStudioTab; label: string }> = [
  { id: 'az', label: 'A–Z' },
  { id: 'categories', label: '14 Tools' },
  { id: 'workspaces', label: 'Workspaces' },
  { id: 'object', label: 'Object' },
  { id: 'edit', label: 'Edit' },
  { id: 'modifiers', label: 'Modifiers' },
  { id: 'ecosystem', label: 'AI Studio' },
  { id: 'python', label: 'Python' },
];

const QUICK_SWATCHES = [
  '#ef4444',
  '#f59e0b',
  '#22c55e',
  '#38bdf8',
  '#a855f7',
  '#ec4899',
  '#cbd5e1',
  '#1e293b',
];

export const BlenderCompleteStudioPanel: React.FC<BlenderCompleteStudioPanelProps> = ({
  open,
  onClose,
  activeWorkspace,
  activeMode,
  activeSelectMode,
  xrayEnabled,
  drawnObjects,
  selectedDrawnIds,
  appliedModifiers,
  hiddenObjectIds,
  customPropsByObj,
  scriptLog,
  onExecuteAction,
  onSpawnObject,
  onSpawnFurniture,
  onSelectObject,
  onToggleHideObject,
  onDeleteObject,
  onUpdateObject,
  onAddModifier,
  onToggleModifier,
  onUpdateModifierStrength,
  onRemoveModifier,
  onSetCustomProp,
  onRemoveCustomProp,
  onRunCommand,
  onClearScriptLog,
  onCopyText,
  onOpenScripting,
}) => {
  const { containerRef, DragHandleBar } = useDraggablePopup<HTMLElement>(
    'blender-complete-studio'
  );
  const [activeTab, setActiveTab] = useState<BlenderStudioTab>('az');
  const [azQuery, setAzQuery] = useState('');
  const [catQuery, setCatQuery] = useState('');
  const [azLetter, setAzLetter] = useState<string | 'ALL'>('ALL');
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(() => new Set([1]));
  const [cmdInput, setCmdInput] = useState('');
  const [cmdFeedback, setCmdFeedback] = useState<string | null>(null);
  const [propKey, setPropKey] = useState('');
  const [propValue, setPropValue] = useState('');

  const filteredAZ = useMemo(
    () => filterBlenderAZCatalog(azQuery, azLetter),
    [azQuery, azLetter]
  );

  const selectedObj = useMemo(() => {
    const id = selectedDrawnIds[selectedDrawnIds.length - 1];
    return drawnObjects.find((o) => o.id === id) ?? drawnObjects[drawnObjects.length - 1] ?? null;
  }, [drawnObjects, selectedDrawnIds]);

  const activeObjMods = selectedObj ? appliedModifiers[selectedObj.id] ?? [] : [];
  const activeCustomProps = selectedObj ? customPropsByObj[selectedObj.id] ?? [] : [];

  const fullPythonScript = useMemo(
    () => buildBlenderPythonScript(scriptLog),
    [scriptLog]
  );

  if (!open) return null;

  const handleAction = (action: BlenderCatalogActionKind, label: string, bpy: string) => {
    if (action.type === 'open_tab') {
      setActiveTab(action.tab);
    }
    onExecuteAction(action, label, bpy);
  };

  const handleDownloadPython = () => {
    const blob = new Blob([fullPythonScript], { type: 'text/x-python;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'stark-hololab-blender-script.py';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = cmdInput.trim();
    if (!trimmed) return;
    const reply = onRunCommand(trimmed);
    setCmdFeedback(reply);
    setCmdInput('');
  };

  const toggleWorkflowStep = (stepNum: number) => {
    setCompletedSteps((prev) => {
      const next = new Set(prev);
      if (next.has(stepNum)) next.delete(stepNum);
      else next.add(stepNum);
      return next;
    });
  };

  return (
    <section
      ref={containerRef}
      data-testid="blender-complete-studio-panel"
      aria-label="Blender Complete A-Z Studio"
      className="fixed top-[60px] right-3 z-40 w-[600px] max-w-[calc(100vw-1.5rem)] h-[78vh] max-h-[760px] flex flex-col rounded-xl bg-[#08101f] border border-white/[0.12] shadow-[0_24px_64px_rgba(0,0,0,0.75)] text-slate-100 pointer-events-auto overflow-hidden"
    >
      <DragHandleBar label="Drag Blender A–Z Studio" />

      {/* Header */}
      <header className="px-4 py-2.5 border-b border-white/[0.08] flex items-center justify-between gap-3 shrink-0 bg-[#0a1428]">
        <div className="min-w-0">
          <h2 className="text-[13px] font-semibold text-slate-100 leading-tight truncate">
            Blender A–Z Complete Studio
          </h2>
          <p className="text-[10.5px] text-slate-400 font-mono-tabular leading-none mt-1 truncate">
            {activeWorkspace.replace('_', ' ')} · {activeMode.toUpperCase()} mode ·{' '}
            {activeMode === 'edit' ? `${activeSelectMode} select · ` : ''}
            {xrayEnabled ? 'X-Ray ON · ' : ''}
            {drawnObjects.length} objs
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {onOpenScripting && (
            <button
              type="button"
              data-testid="blender-open-scripting-btn"
              onClick={onOpenScripting}
              className="h-7 px-2.5 rounded-md border border-cyan-400/45 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-100 text-[10.5px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              Scripting
            </button>
          )}
          <button
            type="button"
            data-testid="blender-mode-toggle-btn"
            onClick={() =>
              handleAction(
                { type: 'mode', mode: activeMode === 'edit' ? 'object' : 'edit' },
                activeMode === 'edit' ? 'Object Mode' : 'Edit Mode',
                activeMode === 'edit'
                  ? 'bpy.ops.object.mode_set(mode="OBJECT")'
                  : 'bpy.ops.object.mode_set(mode="EDIT")'
              )
            }
            className="h-7 px-2.5 rounded-md border border-sky-400/40 bg-sky-500/15 hover:bg-sky-500/25 text-sky-100 text-[10.5px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            Tab: {activeMode === 'edit' ? 'Object' : 'Edit'}
          </button>
          <button
            type="button"
            data-testid="blender-xray-toggle-btn"
            onClick={() =>
              handleAction(
                { type: 'toggle_xray' },
                'Toggle X-Ray Mode',
                'space.shading.show_xray = not space.shading.show_xray'
              )
            }
            className={`h-7 px-2.5 rounded-md border text-[10.5px] font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              xrayEnabled
                ? 'border-amber-400/50 bg-amber-500/20 text-amber-100'
                : 'border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.09] text-slate-300'
            }`}
          >
            X-Ray
          </button>
          <button
            type="button"
            data-testid="blender-studio-close-btn"
            aria-label="Close Blender A-Z Studio"
            onClick={onClose}
            className="w-7 h-7 rounded-md border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.1] text-slate-300 hover:text-white inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Primary Tab Strip */}
      <nav
        aria-label="Blender Studio Sections"
        className="flex items-center gap-1 px-3 py-1.5 border-b border-white/[0.08] bg-[#070e1c] overflow-x-auto shrink-0"
      >
        {STUDIO_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              data-testid={`blender-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`h-7 px-2.5 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-sky-500/20 text-sky-100 border border-sky-400/45'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.05] border border-transparent'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* Active Body */}
      <div className="flex-1 min-h-0 overflow-y-auto dock-scroll p-3.5 space-y-3.5 text-xs">
        {/* ================= TAB 1: A–Z INDEX ================= */}
        {activeTab === 'az' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  data-testid="blender-az-search"
                  value={azQuery}
                  onChange={(e) => setAzQuery(e.target.value)}
                  placeholder="Search A–Z tools, modifiers, nodes, shortcuts..."
                  className="w-full h-8 pl-8 pr-2.5 rounded-md bg-slate-950 border border-white/[0.1] text-[11.5px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                />
              </div>
              <span className="text-[10.5px] font-mono-tabular text-slate-400 whitespace-nowrap shrink-0">
                {filteredAZ.length} tools
              </span>
            </div>

            {/* A–Z Letter Jump Strip */}
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                data-testid="blender-az-letter-ALL"
                onClick={() => setAzLetter('ALL')}
                className={`h-6 px-2 rounded text-[10px] font-semibold cursor-pointer ${
                  azLetter === 'ALL'
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-white/[0.04] text-slate-300 hover:bg-white/[0.1] border border-white/[0.08]'
                }`}
              >
                ALL
              </button>
              {BLENDER_ALPHABET.map((ltr) => (
                <button
                  key={ltr}
                  type="button"
                  data-testid={`blender-az-letter-${ltr}`}
                  onClick={() => setAzLetter(ltr)}
                  className={`w-6 h-6 rounded text-[10px] font-mono-tabular font-semibold inline-flex items-center justify-center cursor-pointer ${
                    azLetter === ltr
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-white/[0.04] text-slate-300 hover:bg-white/[0.1] border border-white/[0.08]'
                  }`}
                >
                  {ltr}
                </button>
              ))}
            </div>

            {/* Filtered A–Z Table */}
            <div className="border border-white/[0.08] rounded-lg overflow-hidden divide-y divide-white/[0.06]">
              {filteredAZ.map((item, idx) => (
                <div
                  key={item.id}
                  data-testid={`blender-az-row-${item.id}`}
                  className="px-2.5 py-2 bg-slate-950/60 hover:bg-white/[0.03] flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    <span className="w-5 text-[10px] font-mono-tabular text-sky-400 font-semibold shrink-0 mt-0.5">
                      {item.letter}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span className="text-[11.5px] font-semibold text-slate-100">
                          {item.name}
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono-tabular">
                          {idx + 1} · {item.category}
                        </span>
                        {item.shortcut && (
                          <kbd className="text-[9.5px] font-mono-tabular text-amber-200 bg-slate-900 border border-white/[0.1] px-1 py-0.5 rounded">
                            {item.shortcut}
                          </kbd>
                        )}
                      </div>
                      <p className="text-[10.5px] text-slate-400 leading-snug mt-0.5">
                        {item.purpose}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      title={`Copy bpy: ${item.bpy}`}
                      onClick={() => onCopyText(item.bpy, `Copied bpy for ${item.name}`)}
                      className="h-6 px-1.5 rounded border border-white/[0.09] bg-white/[0.03] hover:bg-white/[0.09] text-[10px] font-mono-tabular text-slate-300 cursor-pointer whitespace-nowrap"
                    >
                      bpy
                    </button>
                    <button
                      type="button"
                      data-testid={`blender-az-run-${item.id}`}
                      onClick={() => handleAction(item.action, item.name, item.bpy)}
                      className="h-6 px-2 rounded border border-sky-400/40 bg-sky-500/15 hover:bg-sky-500/25 text-sky-100 text-[10px] font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-2.5 h-2.5 shrink-0" />
                      <span>Run</span>
                    </button>
                  </div>
                </div>
              ))}
              {filteredAZ.length === 0 && (
                <div className="p-4 text-center text-[11px] text-slate-400">
                  No Blender tools match &ldquo;{azQuery}&rdquo;.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= TAB 2: 14 WORKSPACES & 13-STEP WORKFLOW ================= */}
        {activeTab === 'workspaces' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-semibold text-slate-200 uppercase tracking-wider">
                  14 Main Workspaces
                </h3>
                <span className="text-[10px] font-mono-tabular text-slate-400">
                  Active: {activeWorkspace.replace('_', ' ')}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {BLENDER_WORKSPACES.map((ws) => {
                  const isActive = activeWorkspace === ws.id;
                  return (
                    <button
                      key={ws.id}
                      type="button"
                      data-testid={`blender-workspace-${ws.id}`}
                      onClick={() =>
                        handleAction({ type: 'workspace', workspaceId: ws.id }, `Workspace: ${ws.name}`, ws.bpy)
                      }
                      className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                        isActive
                          ? 'border-sky-400/60 bg-sky-500/15 text-sky-100'
                          : 'border-white/[0.08] bg-slate-950/70 hover:border-sky-400/35 hover:bg-white/[0.04]'
                      }`}
                    >
                      <div className="text-[11.5px] font-semibold leading-tight flex items-center justify-between">
                        <span>{ws.name}</span>
                        {isActive && <Check className="w-3 h-3 text-sky-300 shrink-0" />}
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1 leading-snug line-clamp-2">
                        {ws.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-white/[0.08]">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-semibold text-slate-200 uppercase tracking-wider">
                  13-Step Object &amp; Editing Workflow
                </h3>
                <span className="text-[10px] font-mono-tabular text-emerald-300">
                  {completedSteps.size}/{BLENDER_WORKFLOW_STEPS.length} done
                </span>
              </div>
              <div className="divide-y divide-white/[0.06] border border-white/[0.08] rounded-lg overflow-hidden">
                {BLENDER_WORKFLOW_STEPS.map((st) => {
                  const done = completedSteps.has(st.step);
                  return (
                    <div
                      key={st.step}
                      className="px-2.5 py-2 bg-slate-950/60 flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => toggleWorkflowStep(st.step)}
                        className="flex items-start gap-2 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        {done ? (
                          <CheckSquare className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <Square className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <div className={`text-[11px] font-medium ${done ? 'text-slate-400 line-through' : 'text-slate-100'}`}>
                            {st.step}. {st.title}
                          </div>
                          <div className="text-[10px] text-slate-500">{st.description}</div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCompletedSteps((p) => new Set(p).add(st.step));
                          handleAction(st.action, st.title, `# Step ${st.step}: ${st.title}`);
                        }}
                        className="h-6 px-2 rounded border border-white/[0.1] bg-white/[0.04] hover:border-sky-400/50 hover:text-sky-100 text-[10px] font-medium text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {st.actionLabel}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 3: OBJECT MODE (22 Create, 15 Transform, 15 Management, Outliner) ================= */}
        {activeTab === 'object' && (
          <div className="space-y-4">
            {/* Object Creation (22 items + Table/Chair quick builds) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[11px] font-semibold text-slate-200 uppercase tracking-wider">
                  Object Creation ({BLENDER_OBJECT_CREATIONS.length})
                </h3>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    data-testid="blender-quick-chair-btn"
                    onClick={() => onSpawnFurniture('chair')}
                    className="h-6 px-2 rounded border border-amber-400/40 bg-amber-500/15 hover:bg-amber-500/25 text-amber-100 text-[10px] font-medium whitespace-nowrap cursor-pointer"
                  >
                    + 3D Chair
                  </button>
                  <button
                    type="button"
                    data-testid="blender-quick-table-btn"
                    onClick={() => onSpawnFurniture('table')}
                    className="h-6 px-2 rounded border border-amber-400/40 bg-amber-500/15 hover:bg-amber-500/25 text-amber-100 text-[10px] font-medium whitespace-nowrap cursor-pointer"
                  >
                    + 3D Table
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {BLENDER_OBJECT_CREATIONS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`blender-create-${item.id}`}
                    title={`${item.description} — ${item.bpy}`}
                    onClick={() => onSpawnObject(item.id)}
                    className="h-7 px-2 rounded-md border border-white/[0.08] bg-slate-950/75 hover:border-sky-400/50 hover:bg-sky-500/10 text-[10.5px] font-medium text-slate-200 hover:text-white text-left truncate cursor-pointer"
                  >
                    + {item.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Object Transformation (15 items) */}
            <div className="space-y-2 pt-3 border-t border-white/[0.08]">
              <h3 className="text-[11px] font-semibold text-slate-200 uppercase tracking-wider">
                Object Transformation ({BLENDER_OBJECT_TRANSFORMS.length})
              </h3>
              <div className="grid grid-cols-3 gap-1">
                {BLENDER_OBJECT_TRANSFORMS.map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    data-testid={`blender-transform-${tool.id}`}
                    title={tool.purpose}
                    onClick={() => handleAction(tool.action, tool.name, tool.bpy)}
                    className="h-7 px-2 rounded-md border border-white/[0.08] bg-slate-950/75 hover:border-sky-400/50 text-[10px] font-medium text-slate-200 flex items-center justify-between gap-1 cursor-pointer"
                  >
                    <span className="truncate">{tool.name}</span>
                    {tool.shortcut && (
                      <kbd className="text-[8.5px] font-mono-tabular text-slate-400 shrink-0">
                        {tool.shortcut}
                      </kbd>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Object Management (14 items) */}
            <div className="space-y-2 pt-3 border-t border-white/[0.08]">
              <h3 className="text-[11px] font-semibold text-slate-200 uppercase tracking-wider">
                Object Management ({BLENDER_OBJECT_MANAGEMENT.length})
              </h3>
              <div className="grid grid-cols-2 gap-1">
                {BLENDER_OBJECT_MANAGEMENT.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    title={item.purpose}
                    onClick={() => handleAction(item.action, item.name, item.bpy)}
                    className="px-2 py-1.5 rounded-md border border-white/[0.07] bg-slate-950/60 hover:border-sky-400/40 text-left cursor-pointer"
                  >
                    <div className="text-[10.5px] font-medium text-slate-100 truncate">
                      {item.name}
                    </div>
                    <div className="text-[9.5px] text-slate-400 truncate">{item.purpose}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Live Outliner Hierarchy */}
            <div className="space-y-2 pt-3 border-t border-white/[0.08]">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-semibold text-slate-200 uppercase tracking-wider">
                  Scene Outliner
                </h3>
                <span className="text-[10px] font-mono-tabular text-slate-400">
                  {drawnObjects.length} objects
                </span>
              </div>
              {drawnObjects.length === 0 ? (
                <p className="text-[11px] text-slate-400 py-2">
                  No created objects yet — click any primitive above to populate the Outliner.
                </p>
              ) : (
                <div className="border border-white/[0.08] rounded-lg divide-y divide-white/[0.06] overflow-hidden max-h-48 overflow-y-auto">
                  {drawnObjects.map((obj) => {
                    const isSel = selectedDrawnIds.includes(obj.id);
                    const isHidden = hiddenObjectIds.has(obj.id);
                    return (
                      <div
                        key={obj.id}
                        className={`px-2.5 py-1.5 flex items-center justify-between gap-2 ${
                          isSel ? 'bg-sky-500/15' : 'bg-slate-950/60 hover:bg-white/[0.03]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectObject(obj.id)}
                          className="text-left min-w-0 flex-1 cursor-pointer"
                        >
                          <div className={`text-[11px] font-medium truncate ${isHidden ? 'text-slate-500 line-through' : 'text-slate-100'}`}>
                            {obj.name}
                          </div>
                          <div className="text-[9.5px] font-mono-tabular text-slate-400 truncate">
                            {obj.shape} · [{obj.position.map((n) => n.toFixed(1)).join(', ')}]
                          </div>
                        </button>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            aria-label={`${isHidden ? 'Show' : 'Hide'} ${obj.name}`}
                            onClick={() => onToggleHideObject(obj.id)}
                            className="p-1 rounded hover:bg-white/[0.08] text-slate-400 hover:text-white cursor-pointer"
                          >
                            {isHidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${obj.name}`}
                            onClick={() => onDeleteObject(obj.id)}
                            className="p-1 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= TAB 4: EDIT MODE (12 Select, 20 Mesh Edit, 15 Transform Edit, 10 Cleanup) ================= */}
        {activeTab === 'edit' && (
          <div className="space-y-4">
            {/* Selection Components (12) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-semibold text-slate-200 uppercase tracking-wider">
                  Selection Components ({BLENDER_EDIT_SELECTIONS.length})
                </h3>
                <span className="text-[10px] font-mono-tabular text-sky-300">
                  Mode: {activeSelectMode}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {BLENDER_EDIT_SELECTIONS.map((item) => {
                  const isActiveSel =
                    item.action.type === 'select_mode' &&
                    item.action.selectMode === activeSelectMode;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      title={item.purpose}
                      onClick={() => handleAction(item.action, item.name, item.bpy)}
                      className={`h-7 px-2 rounded-md border text-[10px] font-medium flex items-center justify-between gap-1 cursor-pointer ${
                        isActiveSel
                          ? 'border-sky-400 bg-sky-500/20 text-sky-100'
                          : 'border-white/[0.08] bg-slate-950/75 hover:border-sky-400/40 text-slate-200'
                      }`}
                    >
                      <span className="truncate">{item.name}</span>
                      {item.shortcut && (
                        <kbd className="text-[8.5px] font-mono-tabular text-slate-400 shrink-0">
                          {item.shortcut}
                        </kbd>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mesh Editing Components (20) */}
            <div className="space-y-2 pt-3 border-t border-white/[0.08]">
              <h3 className="text-[11px] font-semibold text-slate-200 uppercase tracking-wider">
                Mesh Editing Components ({BLENDER_MESH_EDIT_TOOLS.length})
              </h3>
              <div className="grid grid-cols-2 gap-1">
                {BLENDER_MESH_EDIT_TOOLS.map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    data-testid={`blender-edit-${tool.id}`}
                    title={tool.purpose}
                    onClick={() => handleAction(tool.action, tool.name, tool.bpy)}
                    className="h-7 px-2 rounded-md border border-white/[0.08] bg-slate-950/75 hover:border-amber-400/50 text-[10.5px] font-medium text-slate-200 flex items-center justify-between gap-1 cursor-pointer"
                  >
                    <span className="truncate">{tool.name}</span>
                    {tool.shortcut && (
                      <kbd className="text-[9px] font-mono-tabular text-amber-200/80 shrink-0">
                        {tool.shortcut}
                      </kbd>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Transform Editing (15) */}
            <div className="space-y-2 pt-3 border-t border-white/[0.08]">
              <h3 className="text-[11px] font-semibold text-slate-200 uppercase tracking-wider">
                Transform Editing ({BLENDER_TRANSFORM_EDITING.length})
              </h3>
              <div className="grid grid-cols-3 gap-1">
                {BLENDER_TRANSFORM_EDITING.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    title={item.purpose}
                    onClick={() => handleAction(item.action, item.name, item.bpy)}
                    className="h-7 px-2 rounded-md border border-white/[0.08] bg-slate-950/70 hover:border-sky-400/40 text-[10px] font-medium text-slate-300 hover:text-white truncate text-left cursor-pointer"
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Mesh Cleanup Tools (10) */}
            <div className="space-y-2 pt-3 border-t border-white/[0.08]">
              <h3 className="text-[11px] font-semibold text-slate-200 uppercase tracking-wider">
                Mesh Cleanup Tools ({BLENDER_MESH_CLEANUP.length})
              </h3>
              <div className="grid grid-cols-2 gap-1">
                {BLENDER_MESH_CLEANUP.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`blender-cleanup-${item.id}`}
                    title={item.purpose}
                    onClick={() => handleAction(item.action, item.name, item.bpy)}
                    className="px-2 py-1.5 rounded-md border border-white/[0.08] bg-slate-950/65 hover:border-emerald-400/45 text-left cursor-pointer"
                  >
                    <div className="text-[10.5px] font-medium text-slate-100 truncate">
                      {item.name}
                    </div>
                    <div className="text-[9.5px] text-slate-400 truncate">{item.purpose}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 5: 20 MODIFIERS & 11 OBJECT PROPERTIES ================= */}
        {activeTab === 'modifiers' && (
          <div className="space-y-4">
            {/* Active Modifier Stack */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-semibold text-slate-200 uppercase tracking-wider">
                  Active Modifier Stack
                </h3>
                <span className="text-[10px] font-mono-tabular text-sky-300 truncate max-w-[200px]">
                  {selectedObj ? selectedObj.name : 'No object selected'}
                </span>
              </div>
              {selectedObj && activeObjMods.length > 0 ? (
                <div className="space-y-1.5">
                  {activeObjMods.map((mod) => {
                    const spec = BLENDER_MODIFIERS_CATALOG.find((m) => m.id === mod.modifierId);
                    if (!spec) return null;
                    return (
                      <div
                        key={mod.uid}
                        className="p-2 rounded-lg border border-sky-400/30 bg-sky-500/10 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-sky-100">
                            {mod.name}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onToggleModifier(selectedObj.id, mod.uid)}
                              className={`h-5 px-2 rounded text-[9.5px] font-medium border cursor-pointer ${
                                mod.enabled
                                  ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-200'
                                  : 'border-white/[0.1] bg-slate-900 text-slate-400'
                              }`}
                            >
                              {mod.enabled ? 'ON' : 'OFF'}
                            </button>
                            <button
                              type="button"
                              aria-label={`Remove ${mod.name}`}
                              onClick={() => onRemoveModifier(selectedObj.id, mod.uid)}
                              className="p-1 rounded text-slate-400 hover:text-rose-300 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-slate-400 w-16 shrink-0">
                            {spec.strengthLabel}
                          </span>
                          <input
                            type="range"
                            min={spec.min}
                            max={spec.max}
                            step={spec.step}
                            value={mod.strength}
                            onChange={(e) =>
                              onUpdateModifierStrength(
                                selectedObj.id,
                                mod.uid,
                                Number(e.target.value)
                              )
                            }
                            className="holo-range flex-1"
                          />
                          <span className="text-[10px] font-mono-tabular text-sky-200 w-10 text-right shrink-0">
                            {mod.strength}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[10.5px] text-slate-400">
                  Click any of the 20 modifiers below to stack it on the selected object.
                </p>
              )}
            </div>

            {/* 20 Object Modifiers Catalog */}
            <div className="space-y-2 pt-3 border-t border-white/[0.08]">
              <h3 className="text-[11px] font-semibold text-slate-200 uppercase tracking-wider">
                20 Object Modifiers
              </h3>
              <div className="grid grid-cols-2 gap-1">
                {BLENDER_MODIFIERS_CATALOG.map((mod) => (
                  <button
                    key={mod.id}
                    type="button"
                    data-testid={`blender-modifier-${mod.id}`}
                    title={mod.description}
                    onClick={() => onAddModifier(mod.id)}
                    className="px-2 py-1.5 rounded-md border border-white/[0.08] bg-slate-950/75 hover:border-sky-400/50 text-left cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10.5px] font-semibold text-slate-100 truncate">
                        + {mod.name}
                      </span>
                      <span className="text-[9px] text-slate-500 shrink-0">{mod.category}</span>
                    </div>
                    <div className="text-[9.5px] text-slate-400 truncate">{mod.description}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* 11 Object Editing Properties */}
            <div className="space-y-3 pt-3 border-t border-white/[0.08]">
              <h3 className="text-[11px] font-semibold text-slate-200 uppercase tracking-wider">
                11 Object Editing Properties
              </h3>

              {selectedObj && (
                <div className="p-2.5 rounded-lg border border-white/[0.09] bg-slate-950/80 space-y-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="text-[10px] text-slate-400">Object Name</span>
                      <input
                        type="text"
                        value={selectedObj.name}
                        onChange={(e) => onUpdateObject(selectedObj.id, { name: e.target.value })}
                        className="w-full h-7 px-2 rounded bg-slate-900 border border-white/[0.1] text-[11px] text-slate-100"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[10px] text-slate-400">Material Finish</span>
                      <select
                        value={selectedObj.finish}
                        onChange={(e) =>
                          onUpdateObject(selectedObj.id, {
                            finish: e.target.value as HandDrawFinishType,
                          })
                        }
                        className="w-full h-7 px-2 rounded bg-slate-900 border border-white/[0.1] text-[11px] text-slate-100"
                      >
                        <option value="matte">Matte</option>
                        <option value="glossy">Glossy</option>
                        <option value="metallic">Metallic</option>
                        <option value="neon">Neon Emissive</option>
                      </select>
                    </label>
                  </div>

                  {/* Color Swatches */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] text-slate-400 mr-1">Material Color</span>
                    {QUICK_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Set color ${hex}`}
                        onClick={() => onUpdateObject(selectedObj.id, { color: hex })}
                        style={{ backgroundColor: hex }}
                        className={`w-5 h-5 rounded border cursor-pointer ${
                          selectedObj.color.toLowerCase() === hex
                            ? 'border-white scale-110'
                            : 'border-white/25'
                        }`}
                      />
                    ))}
                  </div>

                  {/* Transform X/Y/Z Readout & Stepper */}
                  <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono-tabular">
                    {(['X', 'Y', 'Z'] as const).map((axis, i) => (
                      <label key={axis} className="space-y-0.5">
                        <span className="text-slate-400">Pos {axis}</span>
                        <input
                          type="number"
                          step={0.1}
                          value={selectedObj.position[i]}
                          onChange={(e) => {
                            const nextPos: [number, number, number] = [...selectedObj.position];
                            nextPos[i] = Number(e.target.value) || 0;
                            onUpdateObject(selectedObj.id, { position: nextPos });
                          }}
                          className="w-full h-6 px-1.5 rounded bg-slate-900 border border-white/[0.1] text-slate-100"
                        />
                      </label>
                    ))}
                  </div>

                  {/* Custom Properties Editor */}
                  <div className="space-y-1.5 pt-2 border-t border-white/[0.06]">
                    <div className="text-[10px] font-semibold text-slate-300">Custom Properties</div>
                    <div className="flex gap-1">
                      <input
                        type="text"
                        value={propKey}
                        onChange={(e) => setPropKey(e.target.value)}
                        placeholder="key"
                        className="flex-1 min-w-0 h-6 px-2 rounded bg-slate-900 border border-white/[0.1] text-[10.5px]"
                      />
                      <input
                        type="text"
                        value={propValue}
                        onChange={(e) => setPropValue(e.target.value)}
                        placeholder="value"
                        className="flex-1 min-w-0 h-6 px-2 rounded bg-slate-900 border border-white/[0.1] text-[10.5px]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!propKey.trim()) return;
                          onSetCustomProp(selectedObj.id, propKey.trim(), propValue.trim());
                          setPropKey('');
                          setPropValue('');
                        }}
                        className="h-6 px-2 rounded bg-sky-500/20 border border-sky-400/40 text-sky-100 text-[10px] font-medium cursor-pointer shrink-0 inline-flex items-center gap-0.5"
                      >
                        <Plus className="w-3 h-3" />
                        Add
                      </button>
                    </div>
                    {activeCustomProps.map((cp) => (
                      <div
                        key={cp.key}
                        className="flex items-center justify-between text-[10px] font-mono-tabular px-2 py-1 rounded bg-slate-900/90 border border-white/[0.07]"
                      >
                        <span className="truncate">
                          <span className="text-sky-300">{cp.key}</span> = {cp.value}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemoveCustomProp(selectedObj.id, cp.key)}
                          className="text-slate-500 hover:text-rose-300 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="divide-y divide-white/[0.06] border border-white/[0.08] rounded-lg overflow-hidden">
                {BLENDER_OBJECT_PROPERTIES.map((prop, idx) => (
                  <div key={prop.id} className="px-2.5 py-1.5 bg-slate-950/60">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10.5px] font-semibold text-slate-100">
                        {idx + 1}. {prop.name}
                      </span>
                      <span className="text-[9px] font-mono-tabular text-slate-500 truncate max-w-[180px]">
                        {prop.bpy}
                      </span>
                    </div>
                    <p className="text-[9.5px] text-slate-400">{prop.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 6: PYTHON (bpy) SCRIPT & OFFICIAL RESOURCES ================= */}
        {activeTab === 'python' && (
          <div className="space-y-4">
            {/* Voice / Text Blender AI Command Runner */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-200">
                <Terminal className="w-3.5 h-3.5 text-sky-400" />
                <span>Jarvis Blender Command Bar</span>
              </div>
              <form onSubmit={handleCommandSubmit} className="flex gap-1.5">
                <input
                  type="text"
                  data-testid="blender-command-input"
                  value={cmdInput}
                  onChange={(e) => setCmdInput(e.target.value)}
                  placeholder='Try: "Create a 3D chair", "Apply bevel modifier", "Move 2 on X"'
                  className="flex-1 min-w-0 h-8 px-2.5 rounded-md bg-slate-950 border border-white/[0.1] text-[11.5px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                />
                <button
                  type="submit"
                  data-testid="blender-command-run-btn"
                  className="h-8 px-3 rounded-md bg-sky-500 hover:bg-sky-400 text-slate-950 text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
                >
                  Run
                </button>
              </form>
              {cmdFeedback && (
                <div
                  data-testid="blender-command-feedback"
                  className="px-2.5 py-1.5 rounded-md border border-emerald-400/35 bg-emerald-500/10 text-[10.5px] text-emerald-100"
                >
                  {cmdFeedback}
                </div>
              )}
              <div className="flex flex-wrap gap-1 pt-0.5">
                {[
                  'Create a cube',
                  'Create a 3D chair',
                  'Convert this cube into a table',
                  'Apply bevel modifier',
                  'Rotate 45 degrees',
                  'Change object material to red',
                ].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => {
                      const reply = onRunCommand(sample);
                      setCmdFeedback(reply);
                    }}
                    className="h-6 px-2 rounded border border-white/[0.09] bg-white/[0.03] hover:border-sky-400/40 text-[9.5px] text-slate-300 hover:text-white cursor-pointer"
                  >
                    {sample}
                  </button>
                ))}
              </div>
              <div className="hidden" aria-hidden="true">
                {Object.keys(BLENDER_COLOR_HEX_MAP).length}
              </div>
            </div>

            {/* Generated Python bpy Script Log */}
            <div className="space-y-2 pt-3 border-t border-white/[0.08]">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[11px] font-semibold text-slate-200 uppercase tracking-wider">
                  Generated Blender Python (bpy)
                </h3>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onCopyText(fullPythonScript, 'Copied full Blender bpy script.')}
                    className="h-6 px-2 rounded border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.09] text-[10px] font-medium text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-2.5 h-2.5" />
                    Copy
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadPython}
                    className="h-6 px-2 rounded border border-sky-400/40 bg-sky-500/15 hover:bg-sky-500/25 text-[10px] font-medium text-sky-100 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-2.5 h-2.5" />
                    .py
                  </button>
                  {scriptLog.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearScriptLog}
                      className="h-6 px-2 rounded border border-white/[0.1] bg-white/[0.04] hover:text-rose-300 text-[10px] text-slate-400 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
              <pre
                data-testid="blender-python-log"
                className="p-2.5 rounded-lg bg-[#050a14] border border-white/[0.08] text-[10.5px] font-mono-tabular text-sky-200/90 overflow-x-auto max-h-56 leading-relaxed"
              >
                {fullPythonScript}
              </pre>
            </div>

            {/* Official Blender Resources */}
            <div className="space-y-2 pt-3 border-t border-white/[0.08]">
              <h3 className="text-[11px] font-semibold text-slate-200 uppercase tracking-wider">
                Official Blender Resources
              </h3>
              <div className="divide-y divide-white/[0.06] border border-white/[0.08] rounded-lg overflow-hidden">
                {BLENDER_OFFICIAL_RESOURCES.map((res) => (
                  <a
                    key={res.id}
                    href={res.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 bg-slate-950/65 hover:bg-white/[0.04] flex items-center justify-between gap-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-sky-300 truncate">
                        {res.title}
                      </div>
                      <div className="text-[9.5px] text-slate-400 truncate">
                        {res.description}
                      </div>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ===== ALL 14 BLENDER TOOL CATEGORIES ===== */}
        {activeTab === 'categories' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                type="text"
                data-testid="blender-14-search"
                value={catQuery}
                onChange={(e) => setCatQuery(e.target.value)}
                placeholder="Search across all 14 Blender tool categories..."
                className="flex-1 h-8 rounded-md bg-[#0b1326] border border-white/[0.1] px-2.5 text-[11.5px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
              />
            </div>
            <div className="space-y-3">
              {BLENDER_14_CATEGORIES.map((cat) => {
                const q = catQuery.trim().toLowerCase();
                const items = q
                  ? cat.tools.filter(
                      (t) =>
                        t.name.toLowerCase().includes(q) ||
                        t.fn.toLowerCase().includes(q) ||
                        cat.title.toLowerCase().includes(q)
                    )
                  : cat.tools;
                if (items.length === 0) return null;
                return (
                  <div
                    key={cat.id}
                    className="rounded-lg border border-white/[0.08] bg-[#0b1326]/70 overflow-hidden"
                  >
                    <div className="px-3 py-1.5 bg-[#0e1830] border-b border-white/[0.06] flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-sky-200">
                        {cat.number}. {cat.title}
                      </span>
                      <span className="text-[10px] font-mono-tabular text-slate-400">
                        {items.length}
                      </span>
                    </div>
                    <div className="p-2 grid grid-cols-2 gap-1.5">
                      {items.map((tool) => (
                        <button
                          key={tool.id}
                          type="button"
                          onClick={() => {
                            if (tool.action) {
                              handleAction(
                                tool.action,
                                tool.name,
                                tool.bpy ?? `# ${cat.title}: ${tool.name}`
                              );
                            }
                          }}
                          className="px-2 py-1.5 rounded bg-slate-950/70 hover:bg-sky-500/15 border border-white/[0.07] text-left cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[10.5px] font-medium text-slate-100 truncate">
                              {tool.name}
                            </span>
                            {tool.shortcut && (
                              <span className="text-[9px] font-mono-tabular text-amber-300 shrink-0">
                                {tool.shortcut}
                              </span>
                            )}
                          </div>
                          <div className="text-[9.5px] text-slate-400 truncate">
                            {tool.fn}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ===== AI BLENDER STUDIO ECOSYSTEM (GitHub Repos + CrewAI 10 Agents) ===== */}
        {activeTab === 'ecosystem' && (
          <div className="space-y-4">
            <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-400/30 text-[10.5px] text-amber-100 leading-relaxed">
              Hardware Profile (Ryzen 3 7320U · 8 GB RAM): Core 3D editing, bpy scripting, and FreeCAD/QGIS run locally on CPU. Large video/3D generators (Open-Sora, CogVideo, Shap-E, TripoSR) are cloud-GPU recommended.
            </div>

            <div className="space-y-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-violet-300">
                CrewAI Specialized Agents ({CREW_AI_AGENTS.length})
              </h3>
              <div className="grid grid-cols-2 gap-1.5">
                {CREW_AI_AGENTS.map((ag) => (
                  <div
                    key={ag.id}
                    className="p-2 rounded-md bg-[#0b1326] border border-white/[0.08]"
                  >
                    <div className="text-[11px] font-semibold text-slate-100">{ag.name}</div>
                    <div className="text-[9.5px] text-slate-400">{ag.focus}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                GitHub Repository Adapters ({AI_ECOSYSTEM_REPOS.length})
              </h3>
              <div className="divide-y divide-white/[0.06] border border-white/[0.08] rounded-lg overflow-hidden">
                {AI_ECOSYSTEM_REPOS.map((repo) => (
                  <a
                    key={repo.id}
                    href={repo.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 bg-[#091224] hover:bg-white/[0.04] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-semibold text-slate-100">{repo.name}</span>
                        <span className="text-[9.5px] text-sky-300">{repo.category}</span>
                      </div>
                      <div className="text-[9.5px] text-slate-400 truncate">{repo.role}</div>
                    </div>
                    <span className="text-[9px] font-mono-tabular text-slate-300 whitespace-nowrap shrink-0">
                      {repo.hardwareTier}
                    </span>
                  </a>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
