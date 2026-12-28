import { useEffect, useRef, useState } from 'react';
import {
  Grid3X3,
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

type EdgeSide = 'top' | 'right' | 'bottom' | 'left';

interface DotMenuState {
  cornerIdx: CornerIndex;
  label: string;
  x: number;
  y: number;
}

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

const DOT_SHAPE_PRESETS: ReadonlyArray<{
  id: string;
  label: string;
  patch: { bendDeg: number; chamfer: number; roundness: number; dz: number };
}> = [
  { id: 'sharp', label: 'Sharp', patch: { bendDeg: 0, chamfer: 0, roundness: 0, dz: 0 } },
  { id: 'chamfer', label: 'Chamfer', patch: { bendDeg: 0, chamfer: 0.45, roundness: 0, dz: 0 } },
  { id: 'round', label: 'Round', patch: { bendDeg: 0, chamfer: 0.1, roundness: 0.85, dz: 0 } },
  { id: 'bevel', label: 'Bevel', patch: { bendDeg: 25, chamfer: 0.3, roundness: 0.35, dz: 0.15 } },
  { id: 'flare', label: 'Flare', patch: { bendDeg: -45, chamfer: 0.05, roundness: 0.25, dz: 0.4 } },
];

export function ObjectCropBendOverlay({
  selectedObj,
  bounds,
  measurementUnit,
  disabled = false,
  onUpdateObject,
  onSaveObjectToLibrary,
}: ObjectCropBendOverlayProps) {
  const [openDotMenu, setOpenDotMenu] = useState<DotMenuState | null>(null);
  const [textEditorOpen, setTextEditorOpen] = useState<boolean>(false);
  const [draftText, setDraftText] = useState<string>('');
  const [draftW, setDraftW] = useState<string>('');
  const [draftH, setDraftH] = useState<string>('');
  const [draftD, setDraftD] = useState<string>('');

  const dragStateRef = useRef<{
    kind: 'corner' | 'edge';
    cornerIndex?: CornerIndex;
    edgeSide?: EdgeSide;
    startX: number;
    startY: number;
    initialScale: [number, number, number];
    boxWidthPx: number;
    boxHeightPx: number;
  } | null>(null);

  useEffect(() => {
    setOpenDotMenu(null);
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
      const dx = ev.clientX - drag.startX;
      const dy = ev.clientY - drag.startY;
      if (drag.kind === 'corner' && drag.cornerIndex !== undefined) {
        const nextScale = computeCornerCropScalePatch({
          currentScale: drag.initialScale,
          cornerIndex: drag.cornerIndex,
          dragDeltaPxX: dx,
          dragDeltaPxY: dy,
          boxWidthPx: drag.boxWidthPx,
          boxHeightPx: drag.boxHeightPx,
        });
        onUpdateObject(selectedObj.id, { scale: nextScale });
        return;
      }
      // Edge midpoint drag: crop strictly along X (left/right) or Y (top/bottom)
      const [ix, iy, iz] = drag.initialScale;
      const bw = Math.max(40, drag.boxWidthPx);
      const bh = Math.max(40, drag.boxHeightPx);
      if (drag.edgeSide === 'right' || drag.edgeSide === 'left') {
        const sign = drag.edgeSide === 'right' ? 1 : -1;
        const factor = Math.max(0.2, Math.min(3.2, 1 + (dx * sign) / bw));
        onUpdateObject(selectedObj.id, {
          scale: [Number((ix * factor).toFixed(3)), iy, iz],
        });
      } else if (drag.edgeSide === 'top' || drag.edgeSide === 'bottom') {
        const sign = drag.edgeSide === 'bottom' ? 1 : -1;
        const factor = Math.max(0.2, Math.min(3.2, 1 + (dy * sign) / bh));
        onUpdateObject(selectedObj.id, {
          scale: [ix, Number((iy * factor).toFixed(3)), iz],
        });
      }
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

  // Order corners are [TL, TR, BL, BR] in bounds.corners
  const mid = (a: { x: number; y: number }, b: { x: number; y: number }) => ({
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
  });

  const edgeDots: ReadonlyArray<{
    side: EdgeSide;
    pt: { x: number; y: number };
    cornerIdx: CornerIndex;
    label: string;
    cursor: string;
  }> = [
    { side: 'top', pt: mid(corners[0], corners[1]), cornerIdx: 0, label: 'Top Edge', cursor: 'ns-resize' },
    { side: 'right', pt: mid(corners[1], corners[3]), cornerIdx: 1, label: 'Right Edge', cursor: 'ew-resize' },
    { side: 'bottom', pt: mid(corners[2], corners[3]), cornerIdx: 3, label: 'Bottom Edge', cursor: 'ns-resize' },
    { side: 'left', pt: mid(corners[0], corners[2]), cornerIdx: 2, label: 'Left Edge', cursor: 'ew-resize' },
  ];

  // Build proper quad outline TL -> TR -> BR -> BL
  const quadPath = [corners[0], corners[1], corners[3], corners[2]]
    .map((c) => `${c.x},${c.y}`)
    .join(' ');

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
  const centerX = Math.max(190, Math.min(window.innerWidth - 190, bounds.center.x));

  const openCornerEditor = (cornerIdx: CornerIndex, label: string, x: number, y: number) => {
    setOpenDotMenu((cur) =>
      cur && cur.cornerIdx === cornerIdx && cur.label === label
        ? null
        : { cornerIdx, label, x, y }
    );
  };

  return (
    <div
      data-testid="object-crop-bend-overlay"
      className="fixed inset-0 z-20 pointer-events-none select-none overflow-hidden"
    >
      {/* Bounding Quad Dashed Outline */}
      <svg className="w-full h-full">
        <polygon
          points={quadPath}
          fill="none"
          stroke="rgba(56, 189, 248, 0.72)"
          strokeWidth={1.4}
          strokeDasharray="5 4"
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
              className="w-11 px-1 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono-tabular text-right text-[10px] text-slate-100 focus:outline-none focus:border-sky-400"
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

      {/* 4 Interactive Edge Midpoint Crop Dots (Left-drag to crop edge · Right-click to edit shape!) */}
      {edgeDots.map((ed) => (
        <button
          key={ed.side}
          type="button"
          data-testid={`edge-crop-dot-${ed.side}`}
          aria-label={`Drag ${ed.label} to crop, right-click to edit dot shape`}
          title={`Drag to Crop ${ed.label} · Right-click to Edit Shape`}
          style={{ left: `${ed.pt.x}px`, top: `${ed.pt.y}px`, cursor: ed.cursor }}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.stopPropagation();
            dragStateRef.current = {
              kind: 'edge',
              edgeSide: ed.side,
              startX: e.clientX,
              startY: e.clientY,
              initialScale: [...selectedObj.scale] as [number, number, number],
              boxWidthPx: bounds.widthPx,
              boxHeightPx: bounds.heightPx,
            };
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
            openCornerEditor(ed.cornerIdx, ed.label, ed.pt.x, ed.pt.y);
          }}
          className="pointer-events-auto fixed -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-white border-2 border-sky-500 shadow hover:scale-125 hover:bg-sky-200 transition-transform"
        />
      ))}

      {/* 4 Interactive Corner Crop Dots (Left-drag to crop · Right-click to edit ONLY that dot's shape!) */}
      {corners.map((pt, idx) => {
        const cornerIdx = idx as CornerIndex;
        const cState = cornerDeforms[cornerIdx];
        const isModified =
          Math.abs(cState.bendDeg) > 0.5 ||
          Math.abs(cState.dz) > 0.01 ||
          Math.abs(cState.chamfer) > 0.01 ||
          Math.abs(cState.roundness ?? 0) > 0.01;
        const isOpen = openDotMenu?.cornerIdx === cornerIdx;

        return (
          <button
            key={cornerIdx}
            type="button"
            data-testid={`corner-crop-handle-${cornerIdx}`}
            aria-label={`Drag ${CORNER_LABELS[cornerIdx]} to crop, right-click to edit only this corner shape`}
            title={`Drag to Crop ${CORNER_LABELS[cornerIdx]} · Right-click to Edit Shape`}
            style={{ left: `${pt.x}px`, top: `${pt.y}px` }}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.stopPropagation();
              dragStateRef.current = {
                kind: 'corner',
                cornerIndex: cornerIdx,
                startX: e.clientX,
                startY: e.clientY,
                initialScale: [...selectedObj.scale] as [number, number, number],
                boxWidthPx: bounds.widthPx,
                boxHeightPx: bounds.heightPx,
              };
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
              openCornerEditor(cornerIdx, CORNER_LABELS[cornerIdx], pt.x, pt.y);
            }}
            className={`pointer-events-auto fixed -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 shadow-lg cursor-nwse-resize transition-transform hover:scale-125 ${
              isOpen
                ? 'bg-fuchsia-400 border-white ring-2 ring-fuchsia-300'
                : isModified
                  ? 'bg-fuchsia-500 border-white'
                  : 'bg-sky-400 border-slate-950'
            }`}
          />
        );
      })}

      {/* Right-Click Per-Dot Shape Editor Popover */}
      {openDotMenu && (() => {
        const cornerIdx = openDotMenu.cornerIdx;
        const cState = cornerDeforms[cornerIdx];
        const roundVal = cState.roundness ?? 0;
        const menuLeft = Math.max(12, Math.min(window.innerWidth - 252, openDotMenu.x + 14));
        const menuTop = Math.max(60, Math.min(window.innerHeight - 310, openDotMenu.y - 16));
        return (
          <div
            data-testid={`corner-point-menu-${cornerIdx}`}
            style={{ left: `${menuLeft}px`, top: `${menuTop}px` }}
            onContextMenu={(e) => e.preventDefault()}
            className="pointer-events-auto fixed z-30 w-60 rounded-xl bg-[#0e111a] border border-fuchsia-400/75 p-3 shadow-2xl space-y-2.5 text-[10.5px] text-slate-100"
          >
            <div className="flex items-center justify-between border-b border-[#22273a] pb-1.5">
              <span className="font-bold text-fuchsia-300 flex items-center gap-1.5">
                <Waves className="w-3.5 h-3.5" />
                <span>{openDotMenu.label} Shape</span>
              </span>
              <button
                type="button"
                aria-label="Close dot shape editor"
                onClick={() => setOpenDotMenu(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* One-click Dot Shape Presets */}
            <div className="space-y-1">
              <div className="text-[9.5px] uppercase tracking-wider text-slate-400">Shape Preset</div>
              <div className="grid grid-cols-5 gap-1">
                {DOT_SHAPE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    data-testid={`dot-shape-preset-${preset.id}`}
                    onClick={() =>
                      onUpdateObject(selectedObj.id, {
                        cornerDeforms: updateSingleCornerDeform(
                          selectedObj.cornerDeforms,
                          cornerIdx,
                          preset.patch
                        ),
                      })
                    }
                    className="h-6 rounded bg-[#161a29] border border-[#252b40] hover:border-fuchsia-400 text-[9px] font-medium text-slate-200 cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Isolated Corner Bend Angle */}
            <label className="block space-y-0.5">
              <div className="flex justify-between text-[10px]">
                <span className="text-fuchsia-200 font-semibold">Angle / Bend</span>
                <span className="font-mono-tabular text-fuchsia-300">
                  {Math.round(cState.bendDeg)}°
                </span>
              </div>
              <input
                type="range"
                data-testid={`corner-${cornerIdx}-bend-slider`}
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

            {/* Isolated Corner Roundness */}
            <label className="block space-y-0.5">
              <div className="flex justify-between text-[10px]">
                <span className="text-emerald-200">Roundness</span>
                <span className="font-mono-tabular text-emerald-300">
                  {Math.round(roundVal * 100)}%
                </span>
              </div>
              <input
                type="range"
                data-testid={`corner-${cornerIdx}-round-slider`}
                min={0}
                max={1}
                step={0.05}
                value={roundVal}
                onChange={(e) =>
                  onUpdateObject(selectedObj.id, {
                    cornerDeforms: updateSingleCornerDeform(
                      selectedObj.cornerDeforms,
                      cornerIdx,
                      { roundness: Number(e.target.value) }
                    ),
                  })
                }
                className="w-full accent-emerald-400 cursor-pointer"
              />
            </label>

            {/* Isolated Corner Chamfer / Cut */}
            <label className="block space-y-0.5">
              <div className="flex justify-between text-[10px]">
                <span className="text-amber-200">Chamfer / Cut</span>
                <span className="font-mono-tabular text-amber-300">
                  {Math.round(cState.chamfer * 100)}%
                </span>
              </div>
              <input
                type="range"
                data-testid={`corner-${cornerIdx}-chamfer-slider`}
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

            {/* Isolated Pull Out / Push In (Z) */}
            <label className="block space-y-0.5">
              <div className="flex justify-between text-[10px]">
                <span className="text-sky-200">Depth Flare (Z)</span>
                <span className="font-mono-tabular text-sky-300">
                  {cState.dz.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                data-testid={`corner-${cornerIdx}-dz-slider`}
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
              className="w-full py-1.5 rounded-lg bg-[#161a29] border border-[#2a314a] hover:border-sky-400 text-[10px] font-semibold text-slate-200 flex items-center justify-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset This Dot</span>
            </button>
          </div>
        );
      })()}
    </div>
  );
}
