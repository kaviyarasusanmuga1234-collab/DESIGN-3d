import React, { useMemo, useState } from 'react';
import type { BlueprintModel, DrawnObject3D } from '../types/hololab';
import {
  analyzeSceneForLogicalAssemblies,
  type LogicalAssemblySuggestion,
} from '../utils/semanticSceneInspectorLogic';
import { useDraggablePopup } from './useDraggablePopup';

export interface SemanticSceneInspectorProps {
  open: boolean;
  onToggleOpen: () => void;
  activeModel: BlueprintModel;
  drawnObjects: DrawnObject3D[];
  onExecuteLogicalMerge: (suggestion: LogicalAssemblySuggestion) => void;
  onStageCarAndMotorPair: () => void;
  onStagePcbAndSensorPair: () => void;
  lastMergeSummary?: string | null;
}

export const SemanticSceneInspector: React.FC<SemanticSceneInspectorProps> = ({
  open,
  onToggleOpen,
  activeModel,
  drawnObjects,
  onExecuteLogicalMerge,
  onStageCarAndMotorPair,
  onStagePcbAndSensorPair,
  lastMergeSummary,
}) => {
  const [showNodesTable, setShowNodesTable] = useState(false);
  const { containerRef, DragHandleBar } = useDraggablePopup<HTMLElement>('semantic-inspector');

  const { nodes, suggestions } = useMemo(
    () =>
      analyzeSceneForLogicalAssemblies({
        activeModel,
        drawnObjects,
      }),
    [activeModel, drawnObjects]
  );

  // When closed, do not render any floating button in the outer UI (its launcher lives inside Stark HoloLab)
  if (!open) {
    return null;
  }

  return (
    <aside
      ref={containerRef}
      data-testid="semantic-scene-inspector"
      aria-label="Semantic Scene Inspector"
      className="fixed bottom-6 right-3 z-30 w-[356px] sm:w-[384px] max-w-[calc(100vw-1.5rem)] max-h-[70vh] flex flex-col rounded-2xl bg-[#090f1c]/95 border border-white/[0.09] shadow-[0_24px_64px_rgba(0,0,0,0.68)] backdrop-blur-xl text-slate-100 pointer-events-auto overflow-hidden"
    >
      <DragHandleBar label="Drag Semantic Scene Inspector" />

      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/[0.07]">
        <div className="min-w-0">
          <h3 className="text-[13px] font-semibold text-slate-100 leading-tight truncate">
            Semantic Scene Inspector
          </h3>
          <p className="text-[11px] text-slate-400 leading-none mt-1 font-mono-tabular truncate">
            {nodes.length} nodes · {suggestions.length}{' '}
            {suggestions.length === 1 ? 'assembly match' : 'assembly matches'}
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleOpen}
          data-testid="semantic-inspector-minimize-btn"
          className="h-7 px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] text-slate-300 hover:text-white text-[11px] font-medium leading-none border border-white/[0.08] transition-colors shrink-0 cursor-pointer"
          title="Close Semantic Scene Inspector"
        >
          Close
        </button>
      </div>

      {/* Quick Stage Spatial Pair Bar */}
      <div className="px-4 py-2.5 border-b border-white/[0.07] bg-white/[0.015] grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={onStageCarAndMotorPair}
          data-testid="semantic-stage-car-motor-btn"
          className="h-7 px-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-slate-200 hover:text-white text-[11px] font-medium leading-none inline-flex items-center justify-center whitespace-nowrap transition-colors cursor-pointer"
          title="Spawn separated Sports Car Chassis and High-Torque Brushless Motor in 3D space"
        >
          + Car &amp; Motor
        </button>
        <button
          type="button"
          onClick={onStagePcbAndSensorPair}
          data-testid="semantic-stage-pcb-sensor-btn"
          className="h-7 px-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-slate-200 hover:text-white text-[11px] font-medium leading-none inline-flex items-center justify-center whitespace-nowrap transition-colors cursor-pointer"
          title="Spawn separated ESP32 Controller PCB and Ultrasonic Sensor in 3D space"
        >
          + ESP32 &amp; Sensor
        </button>
        <button
          type="button"
          onClick={() => setShowNodesTable((prev) => !prev)}
          data-testid="semantic-toggle-nodes-btn"
          className={`h-7 px-2 rounded-lg border text-[11px] font-medium leading-none inline-flex items-center justify-center whitespace-nowrap transition-colors cursor-pointer ${
            showNodesTable
              ? 'bg-sky-500/15 border-sky-400/40 text-sky-100'
              : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.08] text-slate-300'
          }`}
        >
          {showNodesTable ? 'Hide XYZ' : 'XYZ Coords'}
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="p-4 overflow-y-auto dock-scroll space-y-3 text-xs">
        {lastMergeSummary && (
          <div
            data-testid="semantic-last-merge-banner"
            className="px-3 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-400/30 text-emerald-100 text-[11.5px] space-y-0.5"
          >
            <div className="font-semibold text-emerald-300 text-[11px]">
              Logical Assembly Merged
            </div>
            <div className="text-slate-200 leading-relaxed">
              {lastMergeSummary}
            </div>
          </div>
        )}

        {/* Optional Live Relative XYZ Node Table */}
        {showNodesTable && (
          <div
            data-testid="semantic-nodes-table"
            className="rounded-xl bg-white/[0.025] border border-white/[0.07] p-3 space-y-2"
          >
            <div className="text-[11px] font-medium text-slate-300 flex items-center justify-between">
              <span>Live 3D Object Coordinates</span>
              <span className="font-mono-tabular text-[10.5px] text-slate-400">Meters (X, Y, Z)</span>
            </div>
            <div className="space-y-1 max-h-32 overflow-y-auto dock-scroll pr-0.5">
              {nodes.map((node) => (
                <div
                  key={node.id}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white/[0.02] border border-white/[0.06] text-[11px]"
                >
                  <div className="truncate flex items-center gap-1.5 min-w-0">
                    <span className="text-sky-400 font-mono-tabular text-[10px] capitalize shrink-0">
                      {node.category}
                    </span>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <span className="text-slate-200 font-medium truncate">
                      {node.label}
                    </span>
                  </div>
                  <span className="font-mono-tabular text-[10.5px] text-slate-400 shrink-0">
                    {node.position[0].toFixed(2)}, {node.position[1].toFixed(2)},{' '}
                    {node.position[2].toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Logical Assembly Suggestions */}
        <div className="space-y-2.5">
          {suggestions.map((suggestion, index) => (
            <div
              key={suggestion.id}
              data-testid={`semantic-suggestion-card-${index}`}
              className={`rounded-xl p-3.5 border transition-colors ${
                suggestion.isPrimaryMotorCarMount
                  ? 'bg-sky-500/[0.06] border-sky-400/30'
                  : 'bg-white/[0.025] border-white/[0.07] hover:border-white/[0.14]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 mb-1.5">
                <span className="font-medium text-sky-300 truncate">
                  {suggestion.badgeText}
                </span>
                <span className="font-mono-tabular shrink-0">
                  {suggestion.distanceMeters.toFixed(2)}m ·{' '}
                  <span className="text-emerald-300 font-medium">
                    {suggestion.alignmentScore}% match
                  </span>
                </span>
              </div>

              <h4 className="text-[12.5px] font-semibold text-slate-100 leading-snug mb-1">
                {suggestion.title}
              </h4>

              <p className="text-[11.5px] text-slate-400 leading-relaxed mb-3">
                {suggestion.rationale}
              </p>

              <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-white/[0.06]">
                <div className="text-[10.5px] font-mono-tabular text-slate-400 truncate">
                  ΔXYZ {suggestion.deltaVector[0]}, {suggestion.deltaVector[1]},{' '}
                  {suggestion.deltaVector[2]}m
                </div>
                <button
                  type="button"
                  onClick={() => onExecuteLogicalMerge(suggestion)}
                  data-testid={
                    index === 0
                      ? 'semantic-primary-merge-btn'
                      : `semantic-merge-btn-${index}`
                  }
                  className="h-8 px-3 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-[11.5px] leading-none inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer whitespace-nowrap"
                >
                  Single-Click Merge
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
};
