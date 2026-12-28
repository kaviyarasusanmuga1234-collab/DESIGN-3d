import React from 'react';

export interface ElementShapeThumbProps {
  id: string;
  size?: number;
  className?: string;
}

/**
 * Crisp shaded isometric 3D & geometric SVG thumbnails for every element button
 * in the Elements & Draw drawers (Cube, Cone, Cylinder, Sphere, Torus, Pyramid,
 * Lines, Scene Helpers, Canva Shapes, Graphics, and Containers).
 */
export const ElementShapeThumb: React.FC<ElementShapeThumbProps> = ({
  id,
  size = 30,
  className = '',
}) => {
  const uid = `est-${id.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const renderArtwork = () => {
    switch (id) {
      case 'cube':
        return (
          <>
            <polygon points="18,4 30,11 18,18 6,11" fill="#7dd3fc" stroke="#e0f2fe" strokeWidth="0.6" />
            <polygon points="6,11 18,18 18,32 6,25" fill="#0284c7" stroke="#0c4a6e" strokeWidth="0.5" />
            <polygon points="30,11 18,18 18,32 30,25" fill="#0369a1" stroke="#082f49" strokeWidth="0.5" />
          </>
        );

      case 'uv_sphere':
        return (
          <>
            <defs>
              <radialGradient id={`${uid}-sp`} cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#e0f2fe" />
                <stop offset="45%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#1e3a8a" />
              </radialGradient>
            </defs>
            <circle cx="18" cy="18" r="12.5" fill={`url(#${uid}-sp)`} />
            <ellipse cx="18" cy="18" rx="12.4" ry="4.5" fill="none" stroke="#e0f2fe" strokeOpacity="0.45" strokeWidth="0.7" />
            <ellipse cx="18" cy="18" rx="5.2" ry="12.4" fill="none" stroke="#e0f2fe" strokeOpacity="0.4" strokeWidth="0.7" />
          </>
        );

      case 'cylinder':
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-cy`} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#0369a1" />
                <stop offset="35%" stopColor="#7dd3fc" />
                <stop offset="75%" stopColor="#0284c7" />
                <stop offset="100%" stopColor="#0c4a6e" />
              </linearGradient>
            </defs>
            <path d="M8,10 L8,26 A10,4.2 0 0 0 28,26 L28,10 Z" fill={`url(#${uid}-cy)`} />
            <ellipse cx="18" cy="10" rx="10" ry="4.2" fill="#bae6fd" stroke="#e0f2fe" strokeWidth="0.6" />
          </>
        );

      case 'cone':
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-cn`} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#4c1d95" />
                <stop offset="38%" stopColor="#c4b5fd" />
                <stop offset="75%" stopColor="#7c3aed" />
                <stop offset="100%" stopColor="#2e1065" />
              </linearGradient>
            </defs>
            <ellipse cx="18" cy="27" rx="10.5" ry="4" fill="#3b0764" />
            <path d="M18,5 L7.5,27 A10.5,4 0 0 0 28.5,27 Z" fill={`url(#${uid}-cn)`} />
            <line x1="18" y1="5" x2="14" y2="29.5" stroke="#ede9fe" strokeOpacity="0.35" strokeWidth="0.8" />
          </>
        );

      case 'torus':
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-tr`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#f9a8d4" />
                <stop offset="45%" stopColor="#a855f7" />
                <stop offset="100%" stopColor="#312e81" />
              </linearGradient>
            </defs>
            <ellipse cx="18" cy="18" rx="12" ry="7.8" fill="none" stroke={`url(#${uid}-tr)`} strokeWidth="6.2" />
            <ellipse cx="18" cy="16.8" rx="11.2" ry="6.2" fill="none" stroke="#fdf4ff" strokeOpacity="0.45" strokeWidth="1" />
          </>
        );

      case 'plane':
        return (
          <>
            <polygon points="18,10 31,18 18,26 5,18" fill="#38bdf8" fillOpacity="0.85" stroke="#e0f2fe" strokeWidth="0.8" />
            <line x1="11.5" y1="14" x2="24.5" y2="22" stroke="#e0f2fe" strokeOpacity="0.45" strokeWidth="0.7" />
            <line x1="24.5" y1="14" x2="11.5" y2="22" stroke="#e0f2fe" strokeOpacity="0.45" strokeWidth="0.7" />
          </>
        );

      case 'circle':
      case 'curve_ring':
        return (
          <>
            <defs>
              <radialGradient id={`${uid}-cr`} cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#a5f3fc" />
                <stop offset="100%" stopColor="#0284c7" />
              </radialGradient>
            </defs>
            {id === 'curve_ring' ? (
              <ellipse cx="18" cy="18" rx="12" ry="6.8" fill="none" stroke="#38bdf8" strokeWidth="2.4" />
            ) : (
              <circle cx="18" cy="18" r="11" fill={`url(#${uid}-cr)`} stroke="#e0f2fe" strokeWidth="0.8" />
            )}
          </>
        );

      case 'pyramid':
        return (
          <>
            <polygon points="18,4.5 6,25 18,30.5" fill="#fbbf24" stroke="#fef3c7" strokeWidth="0.5" />
            <polygon points="18,4.5 30,25 18,30.5" fill="#b45309" stroke="#78350f" strokeWidth="0.5" />
            <polygon points="18,4.5 11.5,18 24.5,18" fill="#fde68a" fillOpacity="0.18" />
          </>
        );

      case 'line_straight':
      case 'line':
        return (
          <>
            <line x1="6" y1="27" x2="30" y2="9" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
            <circle cx="6" cy="27" r="2.8" fill="#e0f2fe" />
            <circle cx="30" cy="9" r="2.8" fill="#e0f2fe" />
          </>
        );

      case 'freehand_line':
        return (
          <>
            <path d="M5,26 C9,8 16,29 22,12 C25,5 28,11 31,9" fill="none" stroke="#c084fc" strokeWidth="2.8" strokeLinecap="round" />
            <circle cx="5" cy="26" r="2.2" fill="#f3e8ff" />
            <circle cx="31" cy="9" r="2.2" fill="#f3e8ff" />
          </>
        );

      case 'arrow_line':
      case 'arrow':
        return (
          <>
            <line x1="6" y1="26" x2="25" y2="11" stroke="#34d399" strokeWidth="3" strokeLinecap="round" />
            <polygon points="31,6 20,8 27,17" fill="#6ee7b7" />
          </>
        );

      case 'camera_obj':
        return (
          <>
            <rect x="6" y="12" width="17" height="13" rx="2.5" fill="#334155" stroke="#94a3b8" strokeWidth="1" />
            <polygon points="23,15.5 31,11.5 31,25.5 23,21.5" fill="#38bdf8" stroke="#bae6fd" strokeWidth="0.7" />
            <circle cx="13.5" cy="18.5" r="3.6" fill="#0ea5e9" stroke="#e0f2fe" strokeWidth="0.8" />
          </>
        );

      case 'light_obj':
        return (
          <>
            <defs>
              <radialGradient id={`${uid}-lt`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="55%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx="18" cy="18" r="13" fill={`url(#${uid}-lt)`} />
            <circle cx="18" cy="18" r="5" fill="#fef9c3" />
          </>
        );

      case 'empty_obj':
        return (
          <>
            <line x1="18" y1="18" x2="18" y2="6" stroke="#34d399" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="18" y1="18" x2="29" y2="24" stroke="#f87171" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="18" y1="18" x2="7" y2="24" stroke="#60a5fa" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="18" cy="18" r="2.8" fill="#f8fafc" />
          </>
        );

      case 'text_plate':
        return (
          <>
            <rect x="4.5" y="10" width="27" height="16" rx="3" fill="#1e293b" stroke="#a78bfa" strokeWidth="1.2" />
            <text x="18" y="22" textAnchor="middle" fill="#f8fafc" fontSize="11.5" fontWeight="700" fontFamily="sans-serif">
              Aa
            </text>
          </>
        );

      case 'rectangle':
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-rc`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#60a5fa" />
                <stop offset="100%" stopColor="#4f46e5" />
              </linearGradient>
            </defs>
            <rect x="4.5" y="9" width="27" height="18" rx="3" fill={`url(#${uid}-rc)`} stroke="#dbeafe" strokeWidth="0.9" />
          </>
        );

      case 'square':
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-sq`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#a78bfa" />
                <stop offset="100%" stopColor="#6d28d9" />
              </linearGradient>
            </defs>
            <rect x="7" y="7" width="22" height="22" rx="3" fill={`url(#${uid}-sq)`} stroke="#ede9fe" strokeWidth="0.9" />
          </>
        );

      case 'triangle':
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-tg`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6ee7b7" />
                <stop offset="100%" stopColor="#059669" />
              </linearGradient>
            </defs>
            <polygon points="18,5.5 31,29 5,29" fill={`url(#${uid}-tg)`} stroke="#d1fae5" strokeWidth="0.9" strokeLinejoin="round" />
          </>
        );

      case 'polygon':
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-pg`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#0284c7" />
              </linearGradient>
            </defs>
            <polygon points="18,4.5 29.5,11.2 29.5,24.8 18,31.5 6.5,24.8 6.5,11.2" fill={`url(#${uid}-pg)`} stroke="#e0f2fe" strokeWidth="0.9" />
          </>
        );

      case 'star':
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-st`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="100%" stopColor="#f59e0b" />
              </linearGradient>
            </defs>
            <polygon
              points="18,4.5 21.9,12.6 30.8,13.9 24.4,20.1 25.9,29 18,24.8 10.1,29 11.6,20.1 5.2,13.9 14.1,12.6"
              fill={`url(#${uid}-st)`}
              stroke="#fef9c3"
              strokeWidth="0.7"
              strokeLinejoin="round"
            />
          </>
        );

      case 'curved_line':
        return (
          <path d="M6,27 Q18,3 30,27" fill="none" stroke="#22d3ee" strokeWidth="3" strokeLinecap="round" />
        );

      case 'freeform':
        return (
          <path
            d="M11,9 C19,3 30,10 28,19 C26,28 15,32 9,25 C3,19 4,14 11,9 Z"
            fill="#f472b6"
            fillOpacity="0.88"
            stroke="#fce7f3"
            strokeWidth="0.8"
          />
        );

      case 'icons':
        return (
          <>
            <polygon points="18,5 29,18 18,31 7,18" fill="#818cf8" stroke="#e0e7ff" strokeWidth="0.8" />
            <polygon points="18,5 23.5,18 18,31" fill="#4f46e5" fillOpacity="0.6" />
          </>
        );

      case 'graphics_3d':
        return (
          <>
            <polygon points="18,4.5 29,11 29,24.5 18,31.5 7,24.5 7,11" fill="#06b6d4" stroke="#cffafe" strokeWidth="0.8" />
            <polygon points="18,4.5 29,11 18,18" fill="#67e8f9" />
            <polygon points="18,18 29,24.5 18,31.5" fill="#0e7490" />
            <polygon points="7,11 18,18 7,24.5" fill="#0891b2" />
          </>
        );

      case 'illustrations':
        return (
          <>
            <path d="M6,26 A12,12 0 0 1 30,26 Z" fill="#a78bfa" stroke="#ede9fe" strokeWidth="0.8" />
            <ellipse cx="18" cy="26" rx="12" ry="3.2" fill="#5b21b6" />
            <path d="M18,14 A6,12 0 0 1 24,26 M18,14 A6,12 0 0 0 12,26" fill="none" stroke="#ede9fe" strokeOpacity="0.55" strokeWidth="0.7" />
          </>
        );

      case 'emojis':
        return (
          <>
            <circle cx="18" cy="18" r="12" fill="#facc15" stroke="#fef08a" strokeWidth="0.8" />
            <circle cx="13.5" cy="15.2" r="1.6" fill="#422006" />
            <circle cx="22.5" cy="15.2" r="1.6" fill="#422006" />
            <path d="M12.5,21 Q18,26 23.5,21" fill="none" stroke="#422006" strokeWidth="1.9" strokeLinecap="round" />
          </>
        );

      case 'stickers':
        return (
          <>
            <polygon
              points="18,4 21.5,11.5 29.5,11.5 24,18 29.5,24.5 21.5,24.5 18,32 14.5,24.5 6.5,24.5 12,18 6.5,11.5 14.5,11.5"
              fill="#fb7185"
              stroke="#ffe4e6"
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
            <circle cx="18" cy="18" r="3.4" fill="#fff1f2" />
          </>
        );

      case 'gradients':
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-gr`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="50%" stopColor="#8b5cf6" />
                <stop offset="100%" stopColor="#f43f5e" />
              </linearGradient>
            </defs>
            <rect x="6" y="10.5" width="24" height="15" rx="7.5" fill={`url(#${uid}-gr)`} stroke="#ffffff" strokeOpacity="0.45" strokeWidth="0.8" />
          </>
        );

      case 'patterns':
        return (
          <>
            <circle cx="18" cy="18" r="11" fill="#64748b" stroke="#e2e8f0" strokeWidth="1.2" strokeDasharray="3.2 2.4" />
            <circle cx="18" cy="18" r="7" fill="#334155" stroke="#94a3b8" strokeWidth="1" />
            <circle cx="18" cy="18" r="3" fill="#0f172a" />
          </>
        );

      case 'decorative':
        return (
          <>
            <polygon points="18,4 28,13 18,32 8,13" fill="#22d3ee" stroke="#ecfeff" strokeWidth="0.7" />
            <polygon points="18,4 23,13 13,13" fill="#a5f3fc" />
            <polygon points="13,13 23,13 18,32" fill="#0284c7" />
          </>
        );

      case 'frames':
        return (
          <rect x="5.5" y="7.5" width="25" height="21" rx="2.5" fill="none" stroke="#c4b5fd" strokeWidth="3.2" />
        );

      case 'grids':
        return (
          <>
            <rect x="5.5" y="5.5" width="25" height="25" rx="2.5" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.2" />
            <line x1="14" y1="5.5" x2="14" y2="30.5" stroke="#38bdf8" strokeWidth="1" />
            <line x1="22" y1="5.5" x2="22" y2="30.5" stroke="#38bdf8" strokeWidth="1" />
            <line x1="5.5" y1="14" x2="30.5" y2="14" stroke="#38bdf8" strokeWidth="1" />
            <line x1="5.5" y1="22" x2="30.5" y2="22" stroke="#38bdf8" strokeWidth="1" />
          </>
        );

      default:
        return (
          <>
            <polygon points="18,5 29,11.5 18,18 7,11.5" fill="#7dd3fc" />
            <polygon points="7,11.5 18,18 18,31 7,24.5" fill="#0284c7" />
            <polygon points="29,11.5 18,18 18,31 29,24.5" fill="#0369a1" />
          </>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {renderArtwork()}
    </svg>
  );
};
