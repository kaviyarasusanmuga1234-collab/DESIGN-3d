import React, { useRef, useState } from 'react';
import type { SelectedObjectScreenBounds } from '../types/hololab';
import {
  computeFourSideRotateButtonPositions,
  type RotateSideDirection,
} from '../utils/handAndGizmoLogic';

interface ObjectFourSideRotateOverlayProps {
  bounds: SelectedObjectScreenBounds | null;
  viewportWidth: number;
  viewportHeight: number;
  safeLeftPx: number;
  disabled?: boolean;
  onRotateSide: (side: RotateSideDirection, stepDeg?: number) => void;
  onRotateDragDelta: (deltaYawRad: number, deltaPitchRad: number, isFinal?: boolean) => void;
}

const SIDE_META: Record<
  RotateSideDirection,
  { label: string; title: string; rotateIconDeg: number }
> = {
  top: {
    label: 'Rotate object up',
    title: 'Rotate Up (click 18° · drag to spin)',
    rotateIconDeg: -90,
  },
  bottom: {
    label: 'Rotate object down',
    title: 'Rotate Down (click 18° · drag to spin)',
    rotateIconDeg: 90,
  },
  left: {
    label: 'Rotate object left',
    title: 'Rotate Left (click 18° · drag to spin)',
    rotateIconDeg: 180,
  },
  right: {
    label: 'Rotate object right',
    title: 'Rotate Right (click 18° · drag to spin)',
    rotateIconDeg: 0,
  },
};

const SIDES: RotateSideDirection[] = ['top', 'bottom', 'left', 'right'];

export const ObjectFourSideRotateOverlay: React.FC<ObjectFourSideRotateOverlayProps> = ({
  bounds,
  viewportWidth,
  viewportHeight,
  safeLeftPx,
  disabled = false,
  onRotateSide,
  onRotateDragDelta,
}) => {
  const [draggingSide, setDraggingSide] = useState<RotateSideDirection | null>(null);
  const dragRef = useRef<{
    side: RotateSideDirection;
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    moved: boolean;
  } | null>(null);
  const suppressNextClickRef = useRef<RotateSideDirection | null>(null);

  if (disabled || !bounds || !bounds.visible) return null;

  const positions = computeFourSideRotateButtonPositions({
    bounds,
    viewportWidth,
    viewportHeight,
    safeLeftPx,
    safeRightPx: 28,
    safeTopPx: 54,
    safeBottomPx: 92,
    offsetPx: 26,
  });

  if (!positions) return null;

  const handlePointerDown = (
    side: RotateSideDirection,
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (e.button !== 0 && e.pointerType !== 'touch') return;
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer capture errors
    }
    dragRef.current = {
      side,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    e.stopPropagation();
    const totalDist = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
    const dx = e.clientX - drag.lastX;
    const dy = e.clientY - drag.lastY;
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    if (!drag.moved && totalDist < 4) return;
    if (!drag.moved) {
      drag.moved = true;
      setDraggingSide(drag.side);
    }
    onRotateDragDelta(-dx * 0.014, -dy * 0.014, false);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    e.stopPropagation();
    dragRef.current = null;
    setDraggingSide(null);
    if (drag.moved) {
      suppressNextClickRef.current = drag.side;
      onRotateDragDelta(0, 0, true);
    }
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (dragRef.current?.pointerId === e.pointerId) {
      dragRef.current = null;
      setDraggingSide(null);
    }
  };

  const handleClick = (
    side: RotateSideDirection,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    e.stopPropagation();
    if (suppressNextClickRef.current === side) {
      suppressNextClickRef.current = null;
      return;
    }
    onRotateSide(side, 18);
  };

  return (
    <div
      data-testid="object-four-side-rotate-overlay"
      data-target-type={bounds.targetType}
      data-target-id={bounds.targetId}
      className="pointer-events-none fixed inset-0 z-20 select-none"
    >
      {SIDES.map((side) => {
        const pt = positions[side];
        const meta = SIDE_META[side];
        const isDragging = draggingSide === side;
        return (
          <button
            key={side}
            type="button"
            data-testid={`rotate-side-${side}`}
            aria-label={meta.label}
            title={meta.title}
            onPointerDown={(e) => handlePointerDown(side, e)}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
            onClick={(e) => handleClick(side, e)}
            style={{
              left: `${Math.round(pt.x)}px`,
              top: `${Math.round(pt.y)}px`,
              transform: 'translate(-50%, -50%)',
            }}
            className={`pointer-events-auto fixed flex h-9 w-9 items-center justify-center rounded-full border transition-colors duration-150 ${
              isDragging
                ? 'cursor-grabbing border-sky-200 bg-sky-400 text-slate-950 shadow-[0_0_20px_rgba(56,189,248,0.65)]'
                : 'cursor-grab border-sky-400/50 bg-[#091224]/92 text-sky-200 shadow-[0_6px_20px_rgba(2,8,23,0.65)] hover:border-sky-300 hover:bg-sky-500 hover:text-slate-950'
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ transform: `rotate(${meta.rotateIconDeg}deg)` }}
              aria-hidden="true"
            >
              <path d="M5 12a7 7 0 0 1 11.95-4.95L19 9" />
              <polyline points="19 4 19 9 14 9" />
              <path d="M19 12a7 7 0 0 1-11.95 4.95" opacity="0.45" />
            </svg>
          </button>
        );
      })}
    </div>
  );
};
