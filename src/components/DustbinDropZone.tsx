import React, { useState } from 'react';
import { motion } from 'motion/react';

export interface DustbinDropZoneProps {
  visible: boolean;
  isHot: boolean;
  hasSelection: boolean;
  selectedName?: string;
  onDeleteSelected: () => void;
  zoneRef?: React.RefObject<HTMLDivElement | null>;
}

/**
 * Realistic 3D-styled open-lid ribbed metallic Dustbin anchored at the bottom-right.
 * The hinged lid pops open when dragging an object with hand tracking or hovering near it.
 */
export const DustbinDropZone: React.FC<DustbinDropZoneProps> = ({
  visible,
  isHot,
  hasSelection,
  selectedName,
  onDeleteSelected,
  zoneRef,
}) => {
  const [hovered, setHovered] = useState(false);
  const [dumping, setDumping] = useState(false);

  if (!visible) return null;

  const lidOpen = isHot || hovered;

  const triggerDelete = () => {
    if (!hasSelection) return;
    setDumping(true);
    window.setTimeout(() => setDumping(false), 360);
    onDeleteSelected();
  };

  return (
    <motion.div
      ref={zoneRef}
      data-testid="dustbin-drop-zone"
      role="button"
      tabIndex={0}
      aria-label="Dustbin — drag or click to delete selected part or object"
      title={
        hasSelection
          ? `Drop inside or click to trash "${selectedName ?? 'selected item'}"`
          : 'Drag any 3D object or part into the bin to delete'
      }
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={triggerDelete}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && hasSelection) {
          e.preventDefault();
          triggerDelete();
        }
      }}
      animate={{
        scale: isHot ? 1.16 : dumping ? 0.92 : hovered ? 1.06 : 1,
        rotate: isHot ? [0, -2, 2, -1, 0] : 0,
      }}
      transition={{
        type: 'spring',
        stiffness: 380,
        damping: 22,
      }}
      className="fixed bottom-[52px] right-4 z-30 flex flex-col items-center justify-end cursor-pointer select-none focus:outline-none group"
    >
      {/* Floating action hint only while hot/hovered */}
      {(isHot || hovered) && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className={`mb-1 px-2 py-0.5 rounded-md text-[10px] font-semibold tracking-tight whitespace-nowrap shadow-lg ${
            isHot
              ? 'bg-rose-600 text-white'
              : 'bg-[#121625]/95 text-slate-200 border border-[#2d354f]'
          }`}
        >
          {isHot
            ? 'Release to Trash'
            : hasSelection
              ? `Trash ${selectedName ? selectedName.slice(0, 14) : 'Item'}`
              : 'Drop Here'}
        </motion.div>
      )}

      {/* Ground Contact Shadow */}
      <div className="relative w-[72px] h-[82px] flex items-end justify-center">
        <div
          className={`absolute bottom-0.5 w-[56px] h-[11px] rounded-full transition-all duration-200 ${
            isHot
              ? 'bg-rose-600/55 shadow-[0_0_24px_rgba(244,63,94,0.85)] scale-110'
              : 'bg-black/65'
          }`}
        />

        {/* Realistic 3D-Shaded Ribbed Metal Dustbin SVG */}
        <svg
          viewBox="0 0 88 104"
          className="relative w-[72px] h-[84px] overflow-visible drop-shadow-[0_12px_18px_rgba(0,0,0,0.65)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="binBodyGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={isHot ? '#45121d' : '#1b202d'} />
              <stop offset="22%" stopColor={isHot ? '#7f1d2f' : '#3a445d'} />
              <stop offset="48%" stopColor={isHot ? '#4c1421' : '#252c3e'} />
              <stop offset="80%" stopColor={isHot ? '#2d0b13' : '#141925'} />
              <stop offset="100%" stopColor={isHot ? '#1d070c' : '#0c0f17'} />
            </linearGradient>
            <linearGradient id="binRimGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={isHot ? '#fb7185' : '#475569'} />
              <stop offset="45%" stopColor={isHot ? '#fecdd3' : '#94a3b8'} />
              <stop offset="100%" stopColor={isHot ? '#e11d48' : '#334155'} />
            </linearGradient>
            <radialGradient id="binInsideGrad" cx="50%" cy="40%" r="60%">
              <stop offset="0%" stopColor={isHot ? '#be123c' : '#05070b'} />
              <stop offset="100%" stopColor="#020306" />
            </radialGradient>
            <linearGradient id="binLidGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={isHot ? '#881337' : '#2e374d'} />
              <stop offset="45%" stopColor={isHot ? '#f43f5e' : '#64748b'} />
              <stop offset="100%" stopColor={isHot ? '#4c0519' : '#1e2536'} />
            </linearGradient>
          </defs>

          {/* Tapered Ribbed Bin Body */}
          <path
            d="M17 34 L24 92 C24.5 96.5 33 99 44 99 C55 99 63.5 96.5 64 92 L71 34 Z"
            fill="url(#binBodyGrad)"
            stroke={isHot ? '#fb7185' : '#334155'}
            strokeWidth="1.2"
          />

          {/* Vertical Rib Grooves */}
          {[28, 35.5, 44, 52.5, 60].map((xTop, i) => {
            const xBot = 30 + i * 7;
            return (
              <g key={xTop}>
                <line
                  x1={xTop}
                  y1={42}
                  x2={xBot}
                  y2={92}
                  stroke="rgba(0,0,0,0.45)"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <line
                  x1={xTop + 1.6}
                  y1={42}
                  x2={xBot + 1.4}
                  y2={92}
                  stroke="rgba(255,255,255,0.14)"
                  strokeWidth="0.9"
                  strokeLinecap="round"
                />
              </g>
            );
          })}

          {/* Bottom Metal Base Band */}
          <path
            d="M23.5 89 C25.5 95 34 97.5 44 97.5 C54 97.5 62.5 95 64.5 89 L64 92.5 C63.5 97 55 100 44 100 C33 100 24.5 97 24 92.5 Z"
            fill="#0b0e15"
            opacity="0.7"
          />

          {/* Dark Open Mouth / Inner Cavity */}
          <ellipse
            cx="44"
            cy="34"
            rx="27"
            ry="7.5"
            fill="url(#binInsideGrad)"
            stroke="url(#binRimGrad)"
            strokeWidth="2.4"
          />

          {/* Subtle inner glow when dragging over bin */}
          {isHot && (
            <ellipse
              cx="44"
              cy="34.5"
              rx="22"
              ry="5"
              fill="none"
              stroke="#fda4af"
              strokeWidth="1.2"
              opacity="0.9"
            />
          )}

          {/* Small recycle / trash mark stamped on front body */}
          <g transform="translate(36, 61)" opacity="0.45" stroke="#e2e8f0" strokeWidth="1.4" fill="none">
            <line x1="2" y1="2" x2="14" y2="2" strokeLinecap="round" />
            <path d="M3.5 2 L4.5 14 C4.6 14.8 5.2 15.2 6 15.2 L10 15.2 C10.8 15.2 11.4 14.8 11.5 14 L12.5 2" />
            <line x1="6.8" y1="5.5" x2="6.8" y2="12" strokeLinecap="round" />
            <line x1="9.2" y1="5.5" x2="9.2" y2="12" strokeLinecap="round" />
          </g>

          {/* Hinged Lid (flips open sharply when hovered or object dragged over it!) */}
          <g
            style={{
              transformOrigin: '17px 31px',
              transform: lidOpen ? 'rotate(-56deg) translate(-2px, -4px)' : 'rotate(-4deg) translate(0px, -2px)',
              transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {/* Lid underside lip */}
            <ellipse cx="44" cy="30" rx="28.5" ry="7.8" fill="#111622" />
            {/* Lid domed top */}
            <ellipse
              cx="44"
              cy="28"
              rx="28.5"
              ry="7.4"
              fill="url(#binLidGrad)"
              stroke={isHot ? '#fda4af' : '#64748b'}
              strokeWidth="1"
            />
            {/* Top handle bar */}
            <path
              d="M36 25 C36 18.5 52 18.5 52 25"
              fill="none"
              stroke={isHot ? '#fecdd3' : '#cbd5e1'}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          </g>
        </svg>
      </div>
    </motion.div>
  );
};
