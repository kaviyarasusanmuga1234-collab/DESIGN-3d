import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GripHorizontal, RotateCcw } from 'lucide-react';
import {
  computeDraggedPopupOffset,
  type PopupOffset2D,
} from '../utils/draggablePopupLogic';

export function useDraggablePopup<T extends HTMLElement = HTMLElement>(id: string) {
  const containerRef = useRef<T | null>(null);
  const [offset, setOffset] = useState<PopupOffset2D>({ dx: 0, dy: 0 });
  const offsetRef = useRef<PopupOffset2D>({ dx: 0, dy: 0 });
  const dragSessionRef = useRef<{
    active: boolean;
    startPointer: { x: number; y: number };
    startOffset: PopupOffset2D;
  }>({
    active: false,
    startPointer: { x: 0, y: 0 },
    startOffset: { dx: 0, dy: 0 },
  });

  const applyTransformToDom = useCallback((next: PopupOffset2D) => {
    const el = containerRef.current;
    if (!el) return;
    el.style.translate = `${next.dx}px ${next.dy}px`;
    el.setAttribute('data-drag-dx', String(next.dx));
    el.setAttribute('data-drag-dy', String(next.dy));
  }, []);

  useEffect(() => {
    applyTransformToDom(offset);
  }, [offset, applyTransformToDom]);

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const target = e.target as HTMLElement | null;
    if (
      target &&
      target.closest('button, input, select, textarea, a, [data-no-drag="true"]')
    ) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();

    dragSessionRef.current = {
      active: true,
      startPointer: { x: e.clientX, y: e.clientY },
      startOffset: { ...offsetRef.current },
    };

    const onPointerMove = (moveEv: PointerEvent) => {
      if (!dragSessionRef.current.active) return;
      const next = computeDraggedPopupOffset(
        dragSessionRef.current.startOffset,
        dragSessionRef.current.startPointer,
        { x: moveEv.clientX, y: moveEv.clientY },
        1100
      );
      offsetRef.current = next;
      applyTransformToDom(next);
    };

    const onPointerUp = () => {
      if (!dragSessionRef.current.active) return;
      dragSessionRef.current.active = false;
      setOffset({ ...offsetRef.current });
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  }, [applyTransformToDom]);

  const resetPosition = useCallback(() => {
    const zero = { dx: 0, dy: 0 };
    offsetRef.current = zero;
    setOffset(zero);
    applyTransformToDom(zero);
  }, [applyTransformToDom]);

  const isMoved = offset.dx !== 0 || offset.dy !== 0;

  const DragHandleBar: React.FC<{ label?: string; className?: string }> = useCallback(
    ({ label = 'Drag Panel', className = '' }) => (
      <div
        data-testid={`popup-drag-handle-${id}`}
        onPointerDown={handlePointerDown}
        title="Drag to move this panel anywhere on screen"
        className={`h-7 flex items-center justify-between px-3.5 bg-white/[0.02] border-b border-white/[0.06] cursor-grab active:cursor-grabbing select-none touch-none shrink-0 ${className}`}
      >
        <div className="flex items-center gap-2 text-[11px] font-medium text-slate-400 leading-none min-w-0">
          <GripHorizontal className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span className="truncate">{label}</span>
        </div>
        {isMoved && (
          <button
            type="button"
            data-testid={`popup-reset-pos-${id}`}
            onClick={resetPosition}
            title="Reset panel position"
            className="inline-flex items-center justify-center gap-1 h-5 px-2 rounded bg-white/[0.05] hover:bg-white/[0.1] text-[10px] font-medium text-slate-300 border border-white/[0.08] leading-none transition-colors cursor-pointer shrink-0"
          >
            <RotateCcw className="w-2.5 h-2.5 shrink-0" />
            <span>Reset</span>
          </button>
        )}
      </div>
    ),
    [handlePointerDown, id, isMoved, resetPosition]
  );

  return {
    containerRef,
    offset,
    handlePointerDown,
    resetPosition,
    isMoved,
    DragHandleBar,
  };
}
