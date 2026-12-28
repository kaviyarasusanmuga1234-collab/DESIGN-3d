import React from 'react';
import type { HandDrawPrimitiveType } from '../types/hololab';

export interface UniqueElementGlyphProps {
  id: string;
  seed: number;
  category: string;
  color: string;
  colorB?: string;
  shape?: HandDrawPrimitiveType;
  label?: string;
  monogram?: string;
  mode?: 'element' | 'social' | 'object' | 'pcb' | 'ece';
  size?: number;
}

function buildPolygonPoints(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  sides: number,
  rotRad: number,
  starRatio = 1
): string {
  const total = starRatio < 1 ? sides * 2 : sides;
  const pts: string[] = [];
  for (let i = 0; i < total; i++) {
    const isInner = starRatio < 1 && i % 2 === 1;
    const baseR = isInner ? starRatio : 1;
    const ang = rotRad + (i / total) * Math.PI * 2;
    const x = cx + Math.cos(ang) * rx * baseR;
    const y = cy + Math.sin(ang) * ry * baseR;
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return pts.join(' ');
}

/**
 * Renders a STRICT 1:1 SVG silhouette matching the exact `HandDrawPrimitiveType`
 * that will be spawned in the 3D viewport (no random unrelated shapes!).
 */
export const UniqueElementGlyph: React.FC<UniqueElementGlyphProps> = ({
  id,
  seed,
  color,
  colorB,
  shape,
  monogram,
  mode = 'element',
  size = 28,
}) => {
  const uid = `ug-${id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const cx = 18;
  const cy = 18;
  const accent = colorB ?? '#e0f2fe';
  const sec = colorB ?? '#0f172a';
  const badgeStyle = seed % 8;

  if (mode === 'social') {
    const glyphText = (monogram || 'S').slice(0, 2);
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" className="shrink-0 block" aria-hidden="true">
        <defs>
          <linearGradient id={`${uid}-sg`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={color} />
            <stop offset="100%" stopColor={sec} />
          </linearGradient>
        </defs>
        {badgeStyle === 0 && <circle cx={cx} cy={cy} r="13.5" fill={`url(#${uid}-sg)`} stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1" />}
        {badgeStyle === 1 && <rect x="4" y="4" width="28" height="28" rx="6" fill={`url(#${uid}-sg)`} stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1" />}
        {badgeStyle === 2 && <polygon points={buildPolygonPoints(cx, cy, 14, 14, 6, -Math.PI / 2)} fill={`url(#${uid}-sg)`} stroke="#ffffff" strokeOpacity="0.4" strokeWidth="1" />}
        {badgeStyle === 3 && <polygon points={buildPolygonPoints(cx, cy, 14, 14, 8, Math.PI / 8)} fill={`url(#${uid}-sg)`} stroke="#ffffff" strokeOpacity="0.4" strokeWidth="1" />}
        {badgeStyle === 4 && <path d="M18,3 L31,9 L29,22 C27,28 18,33 18,33 C18,33 9,28 7,22 L5,9 Z" fill={`url(#${uid}-sg)`} stroke="#ffffff" strokeOpacity="0.4" strokeWidth="1" />}
        {badgeStyle === 5 && <rect x="3" y="8" width="30" height="20" rx="10" fill={`url(#${uid}-sg)`} stroke="#ffffff" strokeOpacity="0.4" strokeWidth="1" />}
        {badgeStyle === 6 && (
          <>
            <circle cx={cx} cy={cy} r="13.5" fill="#0d1019" stroke={color} strokeWidth="2.4" />
            <circle cx={cx} cy={cy} r="10.2" fill={color} fillOpacity="0.22" />
          </>
        )}
        {badgeStyle === 7 && <polygon points={buildPolygonPoints(cx, cy, 14.5, 14.5, 5, -Math.PI / 2, 0.72)} fill={`url(#${uid}-sg)`} stroke="#ffffff" strokeOpacity="0.4" strokeWidth="0.9" />}
        <text
          x={cx}
          y={cy + 4.2}
          textAnchor="middle"
          fill="#ffffff"
          fontSize={glyphText.length > 1 ? '10.5' : '12.5'}
          fontWeight="800"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
          style={{ letterSpacing: '-0.03em' }}
        >
          {glyphText}
        </text>
      </svg>
    );
  }

  const gFill = `url(#${uid}-g)`;

  const renderByExactShape = () => {
    switch (shape) {
      case 'box':
      case 'square':
        return (
          <g>
            <polygon points="18,5 30,11 18,17 6,11" fill={color} stroke="#f8fafc" strokeOpacity="0.65" strokeWidth="0.8" />
            <polygon points="6,11 18,17 18,31 6,25" fill={color} fillOpacity="0.72" stroke="#0b0d14" strokeWidth="0.7" />
            <polygon points="30,11 18,17 18,31 30,25" fill={sec} fillOpacity="0.9" stroke="#0b0d14" strokeWidth="0.7" />
          </g>
        );
      case 'chamferCube':
        return (
          <g>
            <polygon points="12,6 24,6 30,12 30,24 24,30 12,30 6,24 6,12" fill={gFill} stroke="#f8fafc" strokeOpacity="0.6" strokeWidth="0.9" />
            <polygon points="13,11 23,11 25,13 25,23 23,25 13,25 11,23 11,13" fill="none" stroke="#ffffff" strokeOpacity="0.4" strokeWidth="0.8" />
          </g>
        );
      case 'line3d':
        return (
          <g>
            <line x1="5" y1="22" x2="31" y2="14" stroke={gFill} strokeWidth="5" strokeLinecap="round" />
            <circle cx="5" cy="22" r="2.6" fill="#f8fafc" />
            <circle cx="31" cy="14" r="2.6" fill="#f8fafc" />
          </g>
        );
      case 'sCurvePipe':
        return (
          <g>
            <path d="M4,24 C10,8 26,28 32,12" fill="none" stroke={gFill} strokeWidth="4.6" strokeLinecap="round" />
            <circle cx="4" cy="24" r="2.4" fill="#f8fafc" />
            <circle cx="32" cy="12" r="2.4" fill="#f8fafc" />
          </g>
        );
      case 'coilPipe':
        return (
          <g fill="none" strokeLinecap="round">
            <ellipse cx="18" cy="10" rx="9" ry="3.6" stroke={color} strokeWidth="2.8" />
            <ellipse cx="18" cy="16" rx="9" ry="3.6" stroke={accent} strokeWidth="2.8" />
            <ellipse cx="18" cy="22" rx="9" ry="3.6" stroke={color} strokeWidth="2.8" />
            <ellipse cx="18" cy="27" rx="9" ry="3.4" stroke={accent} strokeWidth="2.6" />
          </g>
        );
      case 'elbowPipe':
        return (
          <g>
            <path d="M8,28 L8,16 A8,8 0 0,1 16,8 L28,8" fill="none" stroke={gFill} strokeWidth="7" strokeLinecap="butt" />
            <rect x="4" y="25" width="8" height="4" rx="1" fill="#e2e8f0" />
            <rect x="25" y="4" width="4" height="8" rx="1" fill="#e2e8f0" />
          </g>
        );
      case 'tPipe':
        return (
          <g>
            <rect x="4" y="10" width="28" height="8" rx="2" fill={gFill} stroke="#f8fafc" strokeOpacity="0.45" strokeWidth="0.7" />
            <rect x="14" y="14" width="8" height="16" rx="2" fill={color} stroke="#f8fafc" strokeOpacity="0.45" strokeWidth="0.7" />
            <rect x="3" y="8" width="3" height="12" rx="1" fill="#e2e8f0" />
            <rect x="30" y="8" width="3" height="12" rx="1" fill="#e2e8f0" />
            <rect x="12" y="28" width="12" height="3" rx="1" fill="#e2e8f0" />
          </g>
        );
      case 'cylinder':
      case 'pipe3d':
      case 'batteryCell':
      case 'capacitorCan':
        return (
          <g>
            <rect x="9" y="10" width="18" height="18" fill={gFill} stroke="#0b0d14" strokeWidth="0.5" />
            <ellipse cx="18" cy="28" rx="9" ry="4" fill={sec} stroke="#f8fafc" strokeOpacity="0.35" strokeWidth="0.7" />
            <ellipse cx="18" cy="10" rx="9" ry="4" fill={color} stroke="#f8fafc" strokeOpacity="0.75" strokeWidth="0.9" />
            {shape === 'batteryCell' && <rect x="14.5" y="5.5" width="7" height="3.2" rx="1" fill="#e2e8f0" />}
            {shape === 'pipe3d' && <ellipse cx="18" cy="10" rx="4.5" ry="2" fill="#0d1019" />}
          </g>
        );
      case 'sphere':
      case 'icosahedron':
      case 'geodesicDome':
        return (
          <g>
            <defs>
              <radialGradient id={`${uid}-sph`} cx="35%" cy="32%" r="65%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
                <stop offset="35%" stopColor={color} />
                <stop offset="100%" stopColor={sec} />
              </radialGradient>
            </defs>
            <circle cx="18" cy="18" r="12.5" fill={`url(#${uid}-sph)`} stroke="#f8fafc" strokeOpacity="0.3" strokeWidth="0.7" />
          </g>
        );
      case 'cone':
      case 'rocketNose':
        return (
          <g>
            <polygon points="18,4 30,28 6,28" fill={gFill} stroke="#f8fafc" strokeOpacity="0.5" strokeWidth="0.8" strokeLinejoin="round" />
            <ellipse cx="18" cy="28" rx="12" ry="3.5" fill={sec} stroke="#f8fafc" strokeOpacity="0.35" strokeWidth="0.7" />
          </g>
        );
      case 'torus':
      case 'circlePipe':
      case 'circleLine':
      case 'discRing':
        return (
          <g>
            <circle cx="18" cy="18" r="11.2" fill="none" stroke={gFill} strokeWidth={shape === 'circleLine' ? '3.5' : '6.8'} />
            <circle cx="18" cy="18" r="11.2" fill="none" stroke="#ffffff" strokeOpacity="0.28" strokeWidth="1" />
          </g>
        );
      case 'pyramid':
      case 'triPrism':
      case 'octahedron':
        return (
          <g>
            <polygon points="18,4 31,26 18,30" fill={sec} stroke="#0b0d14" strokeWidth="0.6" />
            <polygon points="18,4 5,26 18,30" fill={color} stroke="#f8fafc" strokeOpacity="0.5" strokeWidth="0.7" />
          </g>
        );
      case 'lBracket':
        return (
          <g>
            <path d="M7,5 L16,5 L16,20 L29,20 L29,29 L7,29 Z" fill={gFill} stroke="#f8fafc" strokeOpacity="0.6" strokeWidth="0.85" strokeLinejoin="round" />
            <circle cx="11.5" cy="11" r="2" fill="#0d1019" />
            <circle cx="24" cy="24.5" r="2" fill="#0d1019" />
          </g>
        );
      case 'rectBeam':
        return (
          <g>
            <polygon points="4,15 28,9 32,12 8,18" fill={color} stroke="#f8fafc" strokeOpacity="0.5" strokeWidth="0.7" />
            <polygon points="8,18 32,12 32,20 8,26" fill={sec} stroke="#0b0d14" strokeWidth="0.6" />
            <polygon points="4,15 8,18 8,26 4,23" fill={color} fillOpacity="0.78" />
          </g>
        );
      case 'trussBar':
        return (
          <g fill="none" stroke={gFill} strokeWidth="2.2" strokeLinejoin="round">
            <rect x="3" y="11" width="30" height="14" stroke={color} />
            <path d="M3,25 L10,11 L18,25 L26,11 L33,25" stroke={accent} strokeWidth="1.6" />
          </g>
        );
      case 'slottedPlate':
        return (
          <g>
            <rect x="4" y="10" width="28" height="16" rx="2.5" fill={gFill} stroke="#f8fafc" strokeOpacity="0.55" strokeWidth="0.8" />
            <rect x="8" y="14.5" width="20" height="2.6" rx="1.3" fill="#0d1019" />
            <rect x="8" y="19.5" width="20" height="2.6" rx="1.3" fill="#0d1019" />
          </g>
        );
      case 'spurGear':
      case 'flywheel':
      case 'alloyWheel':
        return (
          <g>
            <polygon points={buildPolygonPoints(cx, cy, 13.5, 13.5, 8, 0, 0.74)} fill={gFill} stroke="#f8fafc" strokeOpacity="0.55" strokeWidth="0.75" />
            <circle cx={cx} cy={cy} r="4.6" fill="#0d1019" stroke="#e2e8f0" strokeWidth="1.1" />
          </g>
        );
      case 'ballBearing':
        return (
          <g>
            <circle cx={cx} cy={cy} r="12.5" fill="none" stroke={color} strokeWidth="3.2" />
            <circle cx={cx} cy={cy} r="6.2" fill="none" stroke="#e2e8f0" strokeWidth="2.6" />
            {[0, 60, 120, 180, 240, 300].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              return <circle key={deg} cx={cx + Math.cos(rad) * 9.4} cy={cy + Math.sin(rad) * 9.4} r="1.8" fill="#f8fafc" />;
            })}
          </g>
        );
      case 'hexBolt':
      case 'hexPrism':
        return (
          <g>
            <polygon points={buildPolygonPoints(cx, 12, 10, 6.5, 6, 0)} fill={color} stroke="#f8fafc" strokeOpacity="0.6" strokeWidth="0.8" />
            <rect x="13" y="16" width="10" height="14" rx="1.5" fill={sec} stroke="#e2e8f0" strokeOpacity="0.5" strokeWidth="0.7" />
            <line x1="13" y1="20" x2="23" y2="20" stroke="#f8fafc" strokeOpacity="0.5" strokeWidth="0.9" />
            <line x1="13" y1="24" x2="23" y2="24" stroke="#f8fafc" strokeOpacity="0.5" strokeWidth="0.9" />
          </g>
        );
      case 'turbineRotor':
      case 'propellerBlade':
        return (
          <g>
            {[0, 72, 144, 216, 288].map((a, i) => (
              <ellipse
                key={a}
                cx={cx}
                cy={cy - 7.8}
                rx="3.2"
                ry="6.6"
                fill={i % 2 === 0 ? color : accent}
                transform={`rotate(${a} ${cx} ${cy})`}
              />
            ))}
            <circle cx={cx} cy={cy} r="3.8" fill="#0d1019" stroke="#f8fafc" strokeWidth="1" />
          </g>
        );
      case 'rectFrame':
        return (
          <g>
            <rect x="5" y="7" width="26" height="22" rx="2.5" fill="none" stroke={gFill} strokeWidth="4.2" />
            <rect x="9" y="11" width="18" height="14" rx="1" fill="none" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="0.7" />
          </g>
        );
      case 'star5':
      case 'star6':
        return (
          <polygon
            points={buildPolygonPoints(cx, cy, 13.8, 13.8, shape === 'star6' ? 6 : 5, -Math.PI / 2, 0.44)}
            fill={gFill}
            stroke="#f8fafc"
            strokeOpacity="0.6"
            strokeWidth="0.8"
            strokeLinejoin="round"
          />
        );
      case 'diamondGem':
        return (
          <g>
            <polygon points="10,8 26,8 32,16 18,31 4,16" fill={gFill} stroke="#f8fafc" strokeOpacity="0.7" strokeWidth="0.8" strokeLinejoin="round" />
            <line x1="4" y1="16" x2="32" y2="16" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="0.8" />
            <polyline points="10,8 14,16 18,31 22,16 26,8" fill="none" stroke="#ffffff" strokeOpacity="0.4" strokeWidth="0.7" />
          </g>
        );
      case 'arrow3d':
        return (
          <polygon
            points="4,13 19,13 19,7 32,18 19,29 19,23 4,23"
            fill={gFill}
            stroke="#f8fafc"
            strokeOpacity="0.6"
            strokeWidth="0.8"
            strokeLinejoin="round"
          />
        );
      case 'capsule':
        return (
          <rect x="6" y="11" width="24" height="14" rx="7" fill={gFill} stroke="#f8fafc" strokeOpacity="0.55" strokeWidth="0.8" />
        );
      case 'crossPipe':
        return (
          <g>
            <rect x="13" y="4" width="10" height="28" rx="2" fill={color} stroke="#f8fafc" strokeOpacity="0.45" strokeWidth="0.7" />
            <rect x="4" y="13" width="28" height="10" rx="2" fill={gFill} stroke="#f8fafc" strokeOpacity="0.45" strokeWidth="0.7" />
          </g>
        );
      case 'thrusterNozzle':
        return (
          <g>
            <polygon points="11,6 25,6 30,28 6,28" fill={gFill} stroke="#f8fafc" strokeOpacity="0.55" strokeWidth="0.8" />
            <ellipse cx="18" cy="28" rx="12" ry="3.2" fill="#0d1019" stroke="#38bdf8" strokeWidth="1" />
          </g>
        );
      case 'spoilerWing':
        return (
          <g>
            <path d="M4,14 Q18,9 32,14 L30,19 Q18,15 6,19 Z" fill={gFill} stroke="#f8fafc" strokeOpacity="0.5" strokeWidth="0.8" />
            <rect x="9" y="18" width="3" height="9" fill="#94a3b8" />
            <rect x="24" y="18" width="3" height="9" fill="#94a3b8" />
          </g>
        );
      case 'domeRoof':
        return (
          <g>
            <path d="M5,24 A13,13 0 0,1 31,24 Z" fill={gFill} stroke="#f8fafc" strokeOpacity="0.5" strokeWidth="0.8" />
            <rect x="4" y="24" width="28" height="4" rx="1" fill="#e2e8f0" />
          </g>
        );
      case 'archway':
        return (
          <path d="M6,30 L6,14 A12,12 0 0,1 30,14 L30,30 L23,30 L23,16 A5,5 0 0,0 13,16 L13,30 Z" fill={gFill} stroke="#f8fafc" strokeOpacity="0.55" strokeWidth="0.8" />
        );
      case 'romanColumn':
        return (
          <g>
            <rect x="7" y="5" width="22" height="4" rx="1" fill="#e2e8f0" />
            <rect x="11" y="9" width="14" height="18" fill={gFill} />
            <rect x="7" y="27" width="22" height="4" rx="1" fill="#e2e8f0" />
          </g>
        );
      case 'spiralStairs':
        return (
          <g>
            <rect x="16.5" y="4" width="3" height="28" fill="#cbd5e1" />
            <rect x="16" y="7" width="13" height="3.2" rx="1" fill={color} />
            <rect x="8" y="13" width="13" height="3.2" rx="1" fill={accent} />
            <rect x="15" y="19" width="13" height="3.2" rx="1" fill={color} />
            <rect x="7" y="25" width="13" height="3.2" rx="1" fill={accent} />
          </g>
        );
      case 'radarDish':
        return (
          <g>
            <path d="M6,10 Q16,28 30,22" fill="none" stroke={gFill} strokeWidth="4" strokeLinecap="round" />
            <line x1="16" y1="19" x2="26" y2="9" stroke="#f8fafc" strokeWidth="1.8" />
            <circle cx="26" cy="9" r="2.2" fill="#38bdf8" />
            <rect x="12" y="27" width="12" height="3" rx="1" fill="#94a3b8" />
          </g>
        );
      case 'solarPanel':
        return (
          <g>
            <polygon points="8,9 32,9 28,27 4,27" fill={gFill} stroke="#93c5fd" strokeWidth="0.9" />
            <line x1="16" y1="9" x2="12" y2="27" stroke="#93c5fd" strokeOpacity="0.6" strokeWidth="0.8" />
            <line x1="24" y1="9" x2="20" y2="27" stroke="#93c5fd" strokeOpacity="0.6" strokeWidth="0.8" />
            <line x1="6" y1="18" x2="30" y2="18" stroke="#93c5fd" strokeOpacity="0.6" strokeWidth="0.8" />
          </g>
        );
      case 'shieldCrest':
        return (
          <path d="M18,4 L30,9 L28,21 C26,27 18,32 18,32 C18,32 10,27 8,21 L6,9 Z" fill={gFill} stroke="#f8fafc" strokeOpacity="0.65" strokeWidth="0.9" />
        );
      case 'sensorLens':
        return (
          <g>
            <rect x="4" y="10" width="28" height="16" rx="2" fill="#1d4ed8" stroke="#93c5fd" strokeWidth="0.8" />
            <circle cx="11.5" cy="18" r="5" fill="#cbd5e1" stroke="#334155" strokeWidth="1" />
            <circle cx="24.5" cy="18" r="5" fill="#cbd5e1" stroke="#334155" strokeWidth="1" />
            <circle cx="11.5" cy="18" r="2.2" fill="#0f172a" />
            <circle cx="24.5" cy="18" r="2.2" fill="#0f172a" />
          </g>
        );
      case 'ledDiode':
        return (
          <g>
            <path d="M12,18 A6,6 0 0,1 24,18 L24,22 L12,22 Z" fill={color} stroke="#ffffff" strokeOpacity="0.7" strokeWidth="0.8" />
            <line x1="15" y1="22" x2="15" y2="31" stroke="#cbd5e1" strokeWidth="1.6" />
            <line x1="21" y1="22" x2="21" y2="30" stroke="#cbd5e1" strokeWidth="1.6" />
          </g>
        );
      case 'pcbBoard':
        return (
          <g>
            <rect x="4" y="9" width="28" height="18" rx="2" fill="#14532d" stroke="#22c55e" strokeWidth="0.9" />
            <rect x="12" y="13" width="12" height="10" rx="1" fill="#1e293b" stroke="#94a3b8" strokeWidth="0.7" />
            {[8, 12, 16, 20, 24, 28].map((x) => (
              <React.Fragment key={x}>
                <circle cx={x} cy="11" r="1" fill="#eab308" />
                <circle cx={x} cy="25" r="1" fill="#eab308" />
              </React.Fragment>
            ))}
          </g>
        );
      default:
        return (
          <g>
            <polygon points="18,5 30,11 18,17 6,11" fill={color} stroke="#f8fafc" strokeOpacity="0.65" strokeWidth="0.8" />
            <polygon points="6,11 18,17 18,31 6,25" fill={color} fillOpacity="0.72" />
            <polygon points="30,11 18,17 18,31 30,25" fill={sec} fillOpacity="0.9" />
          </g>
        );
    }
  };

  return (
    <svg width={size} height={size} viewBox="0 0 36 36" className="shrink-0 block" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-g`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={color} />
          <stop offset="100%" stopColor={sec} />
        </linearGradient>
      </defs>
      {renderByExactShape()}
    </svg>
  );
};
