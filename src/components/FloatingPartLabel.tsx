import { forwardRef, useImperativeHandle, useRef } from 'react';
import type { ResolvedPartMaterialSpec } from '../utils/partLabelLogic';
import { computeFloatingLabelLayout } from '../utils/partLabelLogic';

export interface FloatingLabelAnchorProjection {
  partId: string;
  x: number;
  y: number;
  visible: boolean;
  dynamicExplode: number;
}

export interface FloatingPartLabelHandle {
  updateProjection: (projection: FloatingLabelAnchorProjection | null) => void;
}

interface FloatingPartLabelProps {
  spec: ResolvedPartMaterialSpec | null;
  menuCollapsed: boolean;
}

const CARD_WIDTH = 238;
const CARD_HEIGHT = 104;

export const FloatingPartLabel = forwardRef<
  FloatingPartLabelHandle,
  FloatingPartLabelProps
>(function FloatingPartLabel({ spec, menuCollapsed }, ref) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);
  const anchorRingRef = useRef<SVGCircleElement | null>(null);
  const anchorDotRef = useRef<SVGCircleElement | null>(null);
  const menuCollapsedRef = useRef(menuCollapsed);
  menuCollapsedRef.current = menuCollapsed;

  useImperativeHandle(
    ref,
    () => ({
      updateProjection(projection) {
        const root = rootRef.current;
        const card = cardRef.current;
        const path = pathRef.current;
        const ring = anchorRingRef.current;
        const dot = anchorDotRef.current;
        if (!root || !card || !path || !ring || !dot) return;

        if (!projection || !projection.visible) {
          root.style.opacity = '0';
          return;
        }

        const safeLeftPx = menuCollapsedRef.current ? 76 : 312;
        const cardH = card.offsetHeight || CARD_HEIGHT;
        const layout = computeFloatingLabelLayout({
          anchorX: projection.x,
          anchorY: projection.y,
          viewportWidth: window.innerWidth,
          viewportHeight: window.innerHeight,
          safeLeftPx,
          cardWidth: CARD_WIDTH,
          cardHeight: cardH,
        });

        card.style.transform = `translate3d(${layout.cardX}px, ${layout.cardY}px, 0)`;
        path.setAttribute(
          'd',
          `M ${Math.round(projection.x)} ${Math.round(projection.y)} L ${layout.elbowX} ${layout.elbowY} L ${layout.attachX} ${layout.attachY}`
        );
        ring.setAttribute('cx', `${Math.round(projection.x)}`);
        ring.setAttribute('cy', `${Math.round(projection.y)}`);
        dot.setAttribute('cx', `${Math.round(projection.x)}`);
        dot.setAttribute('cy', `${Math.round(projection.y)}`);
        root.style.opacity = '1';
      },
    }),
    []
  );

  if (!spec) return null;

  return (
    <div
      ref={rootRef}
      data-testid="floating-part-label"
      data-part-id={spec.partId}
      data-material={spec.materialLabel}
      data-custom-redesigned={String(spec.isCustomRedesigned)}
      style={{ opacity: 0 }}
      className="fixed inset-0 z-20 pointer-events-none transition-opacity duration-150"
    >
      {/* Crisp 3D-Anchored Holographic Leader Line & Surface Reticle */}
      <svg
        aria-hidden="true"
        className="fixed inset-0 w-full h-full overflow-visible"
      >
        <path
          ref={pathRef}
          fill="none"
          stroke={spec.isCustomRedesigned ? '#f59e0b' : '#38bdf8'}
          strokeOpacity="0.85"
          strokeWidth="1.25"
        />
        <circle
          ref={anchorRingRef}
          r="6"
          fill="none"
          stroke={spec.isCustomRedesigned ? '#f59e0b' : '#38bdf8'}
          strokeOpacity="0.7"
          strokeWidth="1.2"
        />
        <circle
          ref={anchorDotRef}
          r="2.4"
          fill={spec.isCustomRedesigned ? '#fbbf24' : '#7dd3fc'}
        />
      </svg>

      {/* Floating Technical Inspection Card (zero backdrop-blur for smooth WebGL) */}
      <div
        ref={cardRef}
        style={{ width: `${CARD_WIDTH}px` }}
        className={`fixed top-0 left-0 rounded-md bg-[#071020]/94 border px-3 py-2.5 shadow-xl ${
          spec.isCustomRedesigned
            ? 'border-amber-400/55'
            : 'border-sky-400/50'
        }`}
      >
        {/* Part Name & Spec Origin */}
        <div className="flex items-start justify-between gap-2">
          <div className="text-xs font-semibold text-slate-100 leading-snug">
            {spec.partName}
          </div>
          <span
            className={`font-mono-tabular text-[10px] font-medium shrink-0 ${
              spec.isCustomRedesigned ? 'text-amber-300' : 'text-sky-300'
            }`}
          >
            {spec.isCustomRedesigned ? 'Custom' : 'Preset'}
          </span>
        </div>

        {/* Category & Technical Spec Summary */}
        <div className="mt-0.5 text-[10.5px] text-slate-300 leading-snug line-clamp-2">
          <span className="text-slate-400">{spec.category}</span>
          <span className="mx-1.5 text-slate-600" aria-hidden="true">
            ·
          </span>
          <span>{spec.technicalSpecs}</span>
        </div>

        {/* Material Specification Strip */}
        <div className="mt-2 pt-1.5 border-t border-slate-800 space-y-1">
          <div className="flex items-center justify-between gap-2 text-[10.5px]">
            <span className="inline-flex items-center gap-1.5 min-w-0 text-slate-200 font-medium">
              <span
                className="w-2.5 h-2.5 rounded-xs border border-white/25 shrink-0"
                style={{ backgroundColor: spec.color }}
              />
              <span className="truncate">{spec.materialLabel}</span>
            </span>
            {spec.scalePct !== 100 && (
              <span className="font-mono-tabular text-[10px] text-amber-300 shrink-0">
                {spec.scalePct}%
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 font-mono-tabular text-[10px] text-slate-400">
            <span>
              Metal <span className="text-sky-300">{spec.metalnessPct}%</span>
            </span>
            <span className="text-slate-700" aria-hidden="true">
              ·
            </span>
            <span>
              Rough <span className="text-sky-300">{spec.roughnessPct}%</span>
            </span>
            {spec.opacityPct < 95 && (
              <>
                <span className="text-slate-700" aria-hidden="true">
                  ·
                </span>
                <span>
                  Opac <span className="text-sky-300">{spec.opacityPct}%</span>
                </span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});
