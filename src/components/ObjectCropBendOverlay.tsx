import { useEffect, useRef, useState } from 'react';
import {
  Grid3X3,
  MoreVertical,
  RotateCcw,
  Type,
  Waves,
  X,
} from 'lucide-react';
import type {
  DrawnObject3D,
  MeasurementUnit,
  SelectedObjectScreenBounds,
} from '../types/hololab';
import {
  adjustObjectAxisSizeMeters,
  computeObjectMeasurements,
} from '../utils/handDrawLogic';
import {
  CORNER_LABELS,
  type CornerIndex,
  computeCornerCropScalePatch,
  measurementUnitValueToMeters,
  metersToMeasurementUnitValue,
  normalizeCornerDeforms,
  resetSingleCornerDeform,
  updateSingleCornerDeform,
} from '../utils/cornerDeformLogic';

interface ObjectCropBendOverlayProps {
  selectedObj: DrawnObject3D | null;
  bounds: SelectedObjectScreenBounds | null;
  measurementUnit: MeasurementUnit;
  disabled?: boolean;
  onUpdateObject: (
    id: string,
    patch: Partial<
      Pick<
        DrawnObject3D,
        | 'scale'
        | 'uniformScale'
        | 'cornerDeforms'
        | 'surfaceText'
        | 'surfaceTextColor'
        | 'surfaceTextScale'
        | 'showProGrid'
      >
    >
  ) => void;
  onSaveObjectToLibrary?: (obj: DrawnObject3D) => void;
}

export function ObjectCropBendOverlay({
  selectedObj,
  bounds,
  measurementUnit,
  disabled = false,
  onUpdateObject,
  onSaveObjectToLibrary,
}: ObjectCropBendOverlayProps) {
  const [openCornerMenu, setOpenCornerMenu] = useState<CornerIndex | null>(null);
  const [textEditorOpen, setTextEditorOpen] = useState<boolean>(false);
  const [draftText, setDraftText] = useState<string>('');
  const [draftW, setDraftW] = useState<string>('');
  const [draftH, setDraftH] = useState<string>('');
  const [draftD, setDraftD] = useState<string>('');
  const dragStateRef = useRef<{
    cornerIndex: CornerIndex;
    startX: number;
    startY: number;
    initialScale: [number, number, number];
    boxWidthPx: number;
    boxHeightPx: number;
  } | null>(null);

  useEffect(() => {
    setOpenCornerMenu(null);
    setTextEditorOpen(false);
    setDraftText(selectedObj?.surfaceText ?? '');
  }, [selectedObj?.id]);

  useEffect(() => {
    if (!selectedObj) return;
    const m = computeObjectMeasurements(selectedObj);
    setDraftW(String(metersToMeasurementUnitValue(m.widthMeters, measurementUnit)));
    setDraftH(String(metersToMeasurementUnitValue(m.heightMeters, measurementUnit)));
    setDraftD(String(metersToMeasurementUnitValue(m.depthMeters, measurementUnit)));
  }, [
    selectedObj?.id,
    selectedObj?.scale[0],
    selectedObj?.scale[1],
    selectedObj?.scale[2],
    selectedObj?.uniformScale,
    measurementUnit,
  ]);

  useEffect(() => {
    const onPointerMove = (ev: PointerEvent) => {
      const drag = dragStateRef.current;
      if (!drag || !selectedObj) return;
      const nextScale = computeCornerCropScalePatch({
        currentScale: drag.initialScale,
        cornerIndex: drag.cornerIndex,
        dragDeltaPxX: ev.clientX - drag.startX,
        dragDeltaPxY: ev.clientY - drag.startY,
        boxWidthPx: drag.boxWidthPx,
        boxHeightPx: drag.boxHeightPx,
      });
      onUpdateObject(selectedObj.id, { scale: nextScale });
    };
    const onPointerUp = () => {
      dragStateRef.current = null;
    };
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [selectedObj, onUpdateObject]);

  if (disabled || !selectedObj || !bounds || bounds.targetId !== selectedObj.id) {
    return null;
  }

  const corners = bounds.corners;
  const cornerDeforms = normalizeCornerDeforms(selectedObj.cornerDeforms);

  const commitAxisValue = (axisIdx: 0 | 1 | 2, rawVal: string) => {
    const parsed = Number(rawVal);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    const targetMeters = measurementUnitValueToMeters(parsed, measurementUnit);
    const nextScale = adjustObjectAxisSizeMeters(
      selectedObj.scale,
      selectedObj.uniformScale,
      axisIdx,
      targetMeters
    );
    onUpdateObject(selectedObj.id, { scale: nextScale });
  };

  const minTopY = Math.max(58, Math.min(corners[0].y, corners[1].y) - 44);
  const centerX = Math.max(180, Math.min(window.innerWidth - 180, bounds.center.x));

  return (
    <div
      data-testid="object-crop-bend-overlay"
      className="fixed inset-0 z-20 pointer-events-none select-none overflow-hidden"
    >
      {/* Bounding Quad Dashed Outline */}
      <svg className="w-full h-full">
        <polygon
          points={corners.map((c) => `${c.x},${c.y}`).join(' ')}
          fill="none"
          stroke="rgba(56, 189, 248, 0.72)"
          strokeWidth={1.5}
          strokeDasharray="6 4"
        />
      </svg>

      {/* Top Floating Quick Measurement + Text + Pro-Grid Bar */}
      <div
        data-testid="overlay-quick-measure-bar"
        style={{ left: `${centerX}px`, top: `${minTopY}px` }}
        className="pointer-events-auto fixed -translate-x-1/2 flex items-center gap-1.5 px-2 py-1 rounded-md bg-slate-950/92 border border-sky-400/55 shadow-lg text-[10px] text-slate-100"
      >
        <span className="font-mono-tabular text-sky-300 font-bold uppercase whitespace-nowrap shrink-0">
          {selectedObj.name.slice(0, 14)}
        </span>
        <div className="h-3.5 w-px bg-slate-700" />
        {(
          [
            ['W', 0, draftW, setDraftW, 'text-red-300'],
            ['H', 1, draftH, setDraftH, 'text-emerald-300'],
            ['D', 2, draftD, setDraftD, 'text-blue-300'],
          ] as const
        ).map(([lbl, axisIdx, val, setter, clr]) => (
          <label key={lbl} className="flex items-center gap-0.5 whitespace-nowrap shrink-0">
            <span className={`font-mono-tabular font-bold ${clr}`}>{lbl}</span>
            <input
              type="number"
              step="0.5"
              min="1"
              data-testid={`overlay-dim-${lbl.toLowerCase()}-input`}
              aria-label={`Edit ${lbl} size in ${measurementUnit}`}
              value={val}
              onChange={(e) => {
                setter(e.target.value);
                commitAxisValue(axisIdx, e.target.value);
              }}
              className="w-12 px-1 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono-tabular text-right text-[10px] text-slate-100 focus:outline-none focus:border-sky-400"
            />
          </label>
        ))}
        <span className="text-[9.5px] font-mono-tabular text-slate-400 pr-0.5 whitespace-nowrap shrink-0">
          {measurementUnit}
        </span>

        <button
          type="button"
          data-testid="overlay-surface-text-btn"
          title="Write text directly on 3D object surface"
          onClick={() => setTextEditorOpen((v) => !v)}
          className={`flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9.5px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
            textEditorOpen || selectedObj.surfaceText
              ? 'bg-amber-400/20 border-amber-400 text-amber-200'
              : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-sky-400'
          }`}
        >
          <Type className="w-3 h-3" />
          <span>Text</span>
        </button>

        <button
          type="button"
          data-testid="overlay-pro-grid-btn"
          title="Toggle Multi-Grid Wireframe Topology Overlay"
          onClick={() =>
            onUpdateObject(selectedObj.id, { showProGrid: !selectedObj.showProGrid })
          }
          className={`flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9.5px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
            selectedObj.showProGrid
              ? 'bg-cyan-400/20 border-cyan-400 text-cyan-200'
              : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-cyan-400'
          }`}
        >
          <Grid3X3 className="w-3 h-3" />
          <span>Grid</span>
        </button>

        {onSaveObjectToLibrary && (
          <button
            type="button"
            data-testid="overlay-save-lib-btn"
            title="Save this 3D component into persistent library"
            onClick={() => onSaveObjectToLibrary(selectedObj)}
            className="px-1.5 py-0.5 rounded border border-emerald-400/60 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/35 text-[9.5px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            Save
          </button>
        )}
      </div>

      {/* Inline Surface Text Popover */}
      {textEditorOpen && (
        <div
          data-testid="overlay-surface-text-popover"
          style={{ left: `${centerX}px`, top: `${minTopY + 32}px` }}
          className="pointer-events-auto fixed -translate-x-1/2 mt-1 w-72 rounded-lg bg-slate-950/95 border border-amber-400/60 p-2.5 shadow-2xl space-y-2 text-[10.5px]"
        >
          <div className="flex items-center justify-between">
            <span className="font-bold text-amber-200 flex items-center gap-1">
              <Type className="w-3.5 h-3.5" />
              <span>Write 3D Surface Text</span>
            </span>
            <button
              type="button"
              onClick={() => setTextEditorOpen(false)}
              className="text-slate-400 hover:text-white cursor-pointer"
              aria-label="Close surface text editor"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex gap-1.5">
            <input
              type="text"
              data-testid="overlay-surface-text-input"
              value={draftText}
              onChange={(e) => {
                setDraftText(e.target.value);
                onUpdateObject(selectedObj.id, { surfaceText: e.target.value });
              }}
              placeholder="Write label on object..."
              className="flex-1 min-w-0 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-100 text-[11px]"
            />
            <input
              type="color"
              aria-label="Surface text color"
              value={selectedObj.surfaceTextColor ?? '#f8fafc'}
              onChange={(e) =>
                onUpdateObject(selectedObj.id, { surfaceTextColor: e.target.value })
              }
              className="w-7 h-7 rounded border border-slate-700 bg-slate-900 cursor-pointer shrink-0"
            />
          </div>
        </div>
      )}

      {/* 4 Interactive Crop Corners + Three-Dot Corner Bend Menus */}
      {corners.map((pt, idx) => {
        const cornerIdx = idx as CornerIndex;
        const cState = cornerDeforms[cornerIdx];
        const isModified =
          Math.abs(cState.bendDeg) > 0.5 ||
          Math.abs(cState.dz) > 0.01 ||
          Math.abs(cState.chamfer) > 0.01;
        const isMenuOpen = openCornerMenu === cornerIdx;

        // Clamp menu placement cleanly inside viewport
        const menuLeft = Math.max(12, Math.min(window.innerWidth - 236, pt.x + 14));
        const menuTop = Math.max(60, Math.min(window.innerHeight - 230, pt.y - 12));

        return (
          <div key={cornerIdx}>
            {/* Drag Handle Square + Three-Dot Menu Button */}
            <div
              style={{ left: `${pt.x}px`, top: `${pt.y}px` }}
              className="pointer-events-auto fixed -translate-x-1/2 -translate-y-1/2 flex items-center gap-0.5"
            >
              <button
                type="button"
                data-testid={`corner-crop-handle-${cornerIdx}`}
                aria-label={`Drag ${CORNER_LABELS[cornerIdx]} to crop or resize`}
                title={`Drag ${CORNER_LABELS[cornerIdx]} to Crop / Resize`}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  dragStateRef.current = {
                    cornerIndex: cornerIdx,
                    startX: e.clientX,
                    startY: e.clientY,
                    initialScale: [...selectedObj.scale] as [number, number, number],
                    boxWidthPx: bounds.widthPx,
                    boxHeightPx: bounds.heightPx,
                  };
                }}
                className={`w-4 h-4 rounded-sm border-2 shadow cursor-nwse-resize transition-transform hover:scale-125 ${
                  isModified
                    ? 'bg-fuchsia-400 border-white'
                    : 'bg-sky-400 border-slate-950'
                }`}
              />
              <button
                type="button"
                data-testid={`corner-menu-btn-${cornerIdx}`}
                aria-label={`${CORNER_LABELS[cornerIdx]} point tools`}
                title={`${CORNER_LABELS[cornerIdx]} Bend & Point Menu`}
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenCornerMenu((cur) => (cur === cornerIdx ? null : cornerIdx));
                }}
                className={`w-5 h-5 rounded flex items-center justify-center border text-[10px] cursor-pointer shadow ${
                  isMenuOpen || isModified
                    ? 'bg-fuchsia-600 border-fuchsia-300 text-white'
                    : 'bg-slate-950/95 border-sky-400/70 text-sky-200 hover:bg-sky-500/30'
                }`}
              >
                <MoreVertical className="w-3 h-3" />
              </button>
            </div>

            {/* Per-Corner Point Bend / Pull / Chamfer Menu */}
            {isMenuOpen && (
              <div
                data-testid={`corner-point-menu-${cornerIdx}`}
                style={{ left: `${menuLeft}px`, top: `${menuTop}px` }}
                className="pointer-events-auto fixed z-30 w-56 rounded-lg bg-slate-950/95 border border-fuchsia-400/70 p-2.5 shadow-2xl space-y-2 text-[10.5px] text-slate-100"
              >
                <div className="flex items-center justify-between border-b border-slate-800 pb-1">
                  <span className="font-bold text-fuchsia-300 flex items-center gap-1">
                    <Waves className="w-3.5 h-3.5" />
                    <span>{CORNER_LABELS[cornerIdx]}</span>
                  </span>
                  <button
                    type="button"
                    aria-label="Close corner point menu"
                    onClick={() => setOpenCornerMenu(null)}
                    className="text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Isolated Corner Bend Angle */}
                <label className="block space-y-0.5">
                  <div className="flex justify-between text-[10px]">
                    <span className="text-fuchsia-200 font-semibold">Bend Only This Corner</span>
                    <span className="font-mono-tabular text-fuchsia-300">
                      {Math.round(cState.bendDeg)}°
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid={`corner-${cornerIdx}-bend-slider`}
                    aria-label={`Bend ${CORNER_LABELS[cornerIdx]} degrees`}
                    min={-140}
                    max={140}
                    step={5}
                    value={cState.bendDeg}
                    onChange={(e) =>
                      onUpdateObject(selectedObj.id, {
                        cornerDeforms: updateSingleCornerDeform(
                          selectedObj.cornerDeforms,
                          cornerIdx,
                          { bendDeg: Number(e.target.value) }
                        ),
                      })
                    }
                    className="w-full accent-fuchsia-400 cursor-pointer"
                  />
                </label>

                {/* Isolated Pull Out / Push In (Z) */}
                <label className="block space-y-0.5">
                  <div className="flex justify-between text-[10px]">
                    <span className="text-sky-200">Pull / Flare Depth (Z)</span>
                    <span className="font-mono-tabular text-sky-300">
                      {cState.dz.toFixed(2)}
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid={`corner-${cornerIdx}-dz-slider`}
                    aria-label={`Pull ${CORNER_LABELS[cornerIdx]} depth`}
                    min={-0.8}
                    max={0.8}
                    step={0.05}
                    value={cState.dz}
                    onChange={(e) =>
                      onUpdateObject(selectedObj.id, {
                        cornerDeforms: updateSingleCornerDeform(
                          selectedObj.cornerDeforms,
                          cornerIdx,
                          { dz: Number(e.target.value) }
                        ),
                      })
                    }
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </label>

                {/* Isolated Corner Chamfer / Crop */}
                <label className="block space-y-0.5">
                  <div className="flex justify-between text-[10px]">
                    <span className="text-amber-200">Chamfer / Crop Corner</span>
                    <span className="font-mono-tabular text-amber-300">
                      {Math.round(cState.chamfer * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    data-testid={`corner-${cornerIdx}-chamfer-slider`}
                    aria-label={`Chamfer ${CORNER_LABELS[cornerIdx]}`}
                    min={0}
                    max={0.75}
                    step={0.05}
                    value={cState.chamfer}
                    onChange={(e) =>
                      onUpdateObject(selectedObj.id, {
                        cornerDeforms: updateSingleCornerDeform(
                          selectedObj.cornerDeforms,
                          cornerIdx,
                          { chamfer: Number(e.target.value) }
                        ),
                      })
                    }
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </label>

                <button
                  type="button"
                  data-testid={`corner-${cornerIdx}-reset-btn`}
                  onClick={() =>
                    onUpdateObject(selectedObj.id, {
                      cornerDeforms: resetSingleCornerDeform(
                        selectedObj.cornerDeforms,
                        cornerIdx
                      ),
                    })
                  }
                  className="w-full py-1 rounded bg-slate-900 border border-slate-700 hover:border-sky-400 text-[10px] font-semibold text-slate-200 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Point</span>
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
