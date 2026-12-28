import React, { useEffect, useRef, useState } from 'react';
import { GripVertical, Move } from 'lucide-react';
import {
  applyCanvaTextTransform,
  ensureGoogleFontLoaded,
  type CanvaTextStyleState,
} from '../utils/canvaStudioCatalog';

export interface CanvaTextLayerProps {
  visible: boolean;
  textStyle: CanvaTextStyleState;
}

function hexToRgba(hex: string, alphaPercent: number): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  const a = Math.max(0, Math.min(1, alphaPercent / 100));
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(2)})`;
}

export const CanvaTextLayer: React.FC<CanvaTextLayerProps> = ({ visible, textStyle }) => {
  const [pos, setPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const animCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [canvasDataUrl, setCanvasDataUrl] = useState<string>('');

  useEffect(() => {
    ensureGoogleFontLoaded(textStyle.fontFamily);
  }, [textStyle.fontFamily]);

  // Built-in animated liquid-plasma video texture when video-on-text is enabled without an uploaded MP4
  useEffect(() => {
    if (!visible || !(textStyle.videoOnText || textStyle.effect === 'video') || textStyle.videoUrl) {
      return;
    }
    const canvas = animCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    let t = 0;
    let frame = 0;
    const draw = () => {
      t += 0.04;
      const w = canvas.width;
      const h = canvas.height;
      const g = ctx.createLinearGradient(
        Math.cos(t) * w * 0.4 + w * 0.5,
        0,
        Math.sin(t * 0.8) * w * 0.4 + w * 0.5,
        h
      );
      g.addColorStop(0, '#38bdf8');
      g.addColorStop(0.35, '#a855f7');
      g.addColorStop(0.68, '#ec4899');
      g.addColorStop(1, '#f59e0b');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) {
        const cx = ((Math.sin(t * (0.7 + i * 0.25) + i * 1.4) + 1) * 0.5) * w;
        const cy = ((Math.cos(t * (0.6 + i * 0.2) + i) + 1) * 0.5) * h;
        const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, 70);
        rg.addColorStop(0, 'rgba(255,255,255,0.55)');
        rg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = rg;
        ctx.fillRect(0, 0, w, h);
      }
      frame++;
      if (frame % 3 === 0) {
        setCanvasDataUrl(canvas.toDataURL('image/jpeg', 0.72));
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [visible, textStyle.videoOnText, textStyle.effect, textStyle.videoUrl]);

  if (!visible || !textStyle.text.trim()) return null;

  const displayText = applyCanvaTextTransform(textStyle.text, textStyle.textTransform, textStyle.listMode);
  const is3d = textStyle.text3dDepth > 0 || textStyle.effect === '3d';
  const depthSteps = is3d ? Math.max(4, Math.min(18, textStyle.text3dDepth || 8)) : 0;
  const isGlow = textStyle.glowIntensity > 0 || textStyle.effect === 'neon';
  const glowRad = isGlow ? Math.max(8, textStyle.glowIntensity || 18) : 0;
  const hasVideo = textStyle.videoOnText || textStyle.effect === 'video';
  const showBgBox = textStyle.bgOpacity > 0 || textStyle.effect === 'background';
  const effectiveBgOpacity = textStyle.bgOpacity > 0 ? textStyle.bgOpacity : textStyle.effect === 'background' ? 78 : 0;

  const shadows: string[] = [];
  if (is3d) {
    for (let i = 1; i <= depthSteps; i++) {
      const shade = Math.max(12, 58 - i * 3);
      shadows.push(`${i * 1.1}px ${i * 1.2}px 0px hsl(226, 38%, ${shade}%)`);
    }
    shadows.push(`${depthSteps * 1.4}px ${depthSteps * 1.6}px ${depthSteps * 1.8}px rgba(0,0,0,0.65)`);
  }
  if (isGlow) {
    const gc = textStyle.glowColor || '#38bdf8';
    shadows.push(`0 0 ${Math.round(glowRad * 0.45)}px ${gc}`);
    shadows.push(`0 0 ${glowRad}px ${gc}`);
    shadows.push(`0 0 ${Math.round(glowRad * 1.8)}px ${gc}`);
  } else if (textStyle.effect === 'shadow') {
    shadows.push('0 6px 20px rgba(0,0,0,0.78)');
  }

  const textStyleCss: React.CSSProperties = {
    fontFamily: `"${textStyle.fontFamily}", sans-serif`,
    fontSize: `${textStyle.fontSize}px`,
    fontWeight: textStyle.bold ? 800 : 400,
    fontStyle: textStyle.italic ? 'italic' : 'normal',
    textDecoration: textStyle.underline ? 'underline' : 'none',
    color: hasVideo && textStyle.videoBlendMode === 'clip' ? 'transparent' : textStyle.color,
    textAlign: textStyle.align,
    lineHeight: textStyle.lineSpacing,
    letterSpacing: `${textStyle.letterSpacing}em`,
    opacity: textStyle.transparency / 100,
    textShadow: shadows.length > 0 ? shadows.join(', ') : undefined,
    WebkitTextStroke: textStyle.effect === 'outline' ? '1.6px #38bdf8' : undefined,
    backgroundImage:
      hasVideo && textStyle.videoBlendMode === 'clip' && canvasDataUrl && !textStyle.videoUrl
        ? `url(${canvasDataUrl})`
        : undefined,
    backgroundSize: 'cover',
    backgroundClip: hasVideo && textStyle.videoBlendMode === 'clip' ? 'text' : undefined,
    WebkitBackgroundClip: hasVideo && textStyle.videoBlendMode === 'clip' ? 'text' : undefined,
    transform: textStyle.effect === 'curve' ? 'perspective(480px) rotateX(12deg) rotateZ(-2deg)' : undefined,
  };

  return (
    <>
      <canvas ref={animCanvasRef} width={320} height={120} className="hidden" aria-hidden="true" />
      <div
        data-testid="canva-text-layer"
        style={{
          transform: `translate(calc(-50% + ${pos.x}px), ${pos.y}px)`,
        }}
        className="fixed left-1/2 top-24 z-30 select-none max-w-[78vw] group"
      >
        <div
          className="relative overflow-hidden"
          style={{
            backgroundColor: showBgBox ? hexToRgba(textStyle.bgColor || '#0f172a', effectiveBgOpacity) : 'transparent',
            padding: showBgBox ? `${textStyle.bgPadding}px ${Math.round(textStyle.bgPadding * 1.4)}px` : '4px 10px',
            borderRadius: `${textStyle.bgRadius}px`,
            border: showBgBox ? '1px solid rgba(255,255,255,0.18)' : 'none',
          }}
        >
          {/* Video behind text (backdrop or real uploaded MP4/WebM) */}
          {hasVideo && textStyle.videoUrl && (
            <video
              src={textStyle.videoUrl}
              autoPlay
              loop
              muted
              playsInline
              className={`absolute inset-0 w-full h-full object-cover pointer-events-none ${
                textStyle.videoBlendMode === 'clip' ? 'opacity-55 mix-blend-screen' : 'opacity-85'
              }`}
            />
          )}
          {hasVideo && !textStyle.videoUrl && textStyle.videoBlendMode === 'backdrop' && canvasDataUrl && (
            <img
              src={canvasDataUrl}
              alt=""
              className="absolute inset-0 w-full h-full object-cover opacity-80 pointer-events-none"
            />
          )}

          {/* Move inside viewport & Drag-out to external apps handles */}
          <div className="absolute -top-6 right-0 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex items-center gap-1 bg-[#0e111a]/95 border border-[#2a314a] rounded px-1.5 py-0.5 text-[9px] text-slate-300">
            <button
              type="button"
              title="Move text on canvas"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                dragRef.current = { startX: e.clientX, startY: e.clientY, origX: pos.x, origY: pos.y };
              }}
              onPointerMove={(e) => {
                if (!dragRef.current) return;
                setPos({
                  x: dragRef.current.origX + (e.clientX - dragRef.current.startX),
                  y: dragRef.current.origY + (e.clientY - dragRef.current.startY),
                });
              }}
              onPointerUp={() => {
                dragRef.current = null;
              }}
              className="inline-flex items-center gap-0.5 cursor-move hover:text-white"
            >
              <Move className="w-2.5 h-2.5" /> Move
            </button>
            <span
              draggable
              data-testid="canva-text-drag-out"
              title="Drag text out into another app"
              onDragStart={(e) => {
                e.dataTransfer.setData('text/plain', displayText);
                e.dataTransfer.setData(
                  'text/html',
                  `<div style="font-family:${textStyle.fontFamily};font-size:${textStyle.fontSize}px;color:${textStyle.color}">${displayText}</div>`
                );
                e.dataTransfer.effectAllowed = 'copy';
              }}
              className="inline-flex items-center gap-0.5 cursor-grab hover:text-sky-300"
            >
              <GripVertical className="w-2.5 h-2.5" /> Drag out
            </span>
          </div>

          <div
            className="relative z-10 whitespace-pre-wrap break-words"
            style={textStyleCss}
          >
            {displayText}
          </div>
        </div>
      </div>
    </>
  );
};
