import { useId } from 'react';
import './Geometry.css';

function polar(cx: number, cy: number, r: number, deg: number): [number, number] {
  const rad = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
}

/** Exact outline of two overlapping squares (Khatam star). */
function khatamPath(cx: number, cy: number, r: number, offsetDeg = -90): string {
  const innerR = r * (Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8));
  const pts: string[] = [];
  for (let i = 0; i < 8; i++) {
    const [ox, oy] = polar(cx, cy, r, offsetDeg + i * 45);
    const [ix, iy] = polar(cx, cy, innerR, offsetDeg + i * 45 + 22.5);
    pts.push(`${i === 0 ? 'M' : 'L'} ${ox.toFixed(3)} ${oy.toFixed(3)}`);
    pts.push(`L ${ix.toFixed(3)} ${iy.toFixed(3)}`);
  }
  return `${pts.join(' ')} Z`;
}

/** Regular n-point star polygon with given inner ratio. */
function starPath(cx: number, cy: number, r: number, innerRatio: number, points: number, offsetDeg = -90): string {
  const pts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 === 0 ? r : r * innerRatio;
    const [x, y] = polar(cx, cy, rad, offsetDeg + (i * 180) / points);
    pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(3)} ${y.toFixed(3)}`);
  }
  return `${pts.join(' ')} Z`;
}

/** Interlaced self-crossing star polygon {n/k}. */
function starChordPath(cx: number, cy: number, r: number, n: number, k: number, offsetDeg = -90): string {
  const idx: number[] = [];
  let cur = 0;
  for (let i = 0; i < n; i++) {
    idx.push(cur);
    cur = (cur + k) % n;
  }
  return (
    idx
      .map((v, i) => {
        const [x, y] = polar(cx, cy, r, offsetDeg + (v * 360) / n);
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`;
      })
      .join(' ') + ' Z'
  );
}

interface Star8Props {
  size?: number;
  className?: string;
}

export function Star8({ size = 22, className }: Star8Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path d={khatamPath(24, 24, 21)} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <rect x="14" y="14" width="20" height="20" transform="rotate(45 24 24)" stroke="currentColor" strokeWidth="0.9" opacity="0.5" />
      <circle cx="24" cy="24" r="3.2" fill="currentColor" fillOpacity="0.7" />
    </svg>
  );
}

interface DividerProps {
  className?: string;
}

export function OrnamentalDivider({ className = '' }: DividerProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <div className={`orn-divider ${className}`} aria-hidden="true">
      <svg width="240" height="28" viewBox="0 0 240 28" fill="none">
        <defs>
          <linearGradient id={`divL${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#d4af37" stopOpacity="0" />
            <stop offset="100%" stopColor="#e8cb78" stopOpacity="0.8" />
          </linearGradient>
          <linearGradient id={`divR${uid}`} x1="1" y1="0" x2="0" y2="0">
            <stop offset="0%" stopColor="#d4af37" stopOpacity="0" />
            <stop offset="100%" stopColor="#e8cb78" stopOpacity="0.8" />
          </linearGradient>
        </defs>
        <line x1="6" y1="14" x2="98" y2="14" stroke={`url(#divL${uid})`} strokeWidth="1" />
        <line x1="142" y1="14" x2="234" y2="14" stroke={`url(#divR${uid})`} strokeWidth="1" />
        <path d="M98 14 L106 9 M106 19 L98 14 M142 14 L134 9 M134 19 L142 14" stroke="#d4af37" strokeOpacity="0.45" strokeWidth="1" />
        <path d={khatamPath(120, 14, 11)} stroke="#e8cb78" strokeWidth="1.2" fill="rgba(212,175,55,0.1)" />
        <circle cx="120" cy="14" r="2.3" fill="#f3d98b" />
      </svg>
    </div>
  );
}

interface GeometricLatticeProps {
  className?: string;
  size?: number;
  opacity?: number;
}

/**
 * Seamless Star-and-Cross (4.8.8 truncated square tiling) geometric lattice.
 */
export function GeometricLattice({ className = '', size = 110, opacity = 0.16 }: GeometricLatticeProps) {
  const rawId = useId();
  const pid = `gl-${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;

  // Compute exact octagon in centered tile coordinates.
  const pitch = size; // center-to-center pitch S
  // S = s * (1 + sqrt(2))  =>  s = S / (1 + sqrt(2))
  const s = pitch / (1 + Math.SQRT2);
  const R = s / (2 * Math.sin(Math.PI / 8)); // circumradius of octagon
  const half = pitch / 2;

  let oct = '';
  for (let i = 0; i < 8; i++) {
    const [x, y] = polar(half, half, R, -67.5 + i * 45); // flat sides on axes
    oct += `${i === 0 ? 'M' : 'L'}${x.toFixed(3)} ${y.toFixed(3)} `;
  }
  oct += 'Z';

  // Inner 8-point star touching octagon vertices
  let star = '';
  const innerR = R * 0.52;
  for (let i = 0; i < 16; i++) {
    const rad = i % 2 === 0 ? R : innerR;
    const [x, y] = polar(half, half, rad, -67.5 + i * 22.5);
    star += `${i === 0 ? 'M' : 'L'}${x.toFixed(3)} ${y.toFixed(3)} `;
  }
  star += 'Z';

  // Small diamond in the interstitial corner squares
  const d = (half - R) * Math.SQRT2;
  const diamonds = [
    [0, 0],
    [pitch, 0],
    [0, pitch],
    [pitch, pitch],
  ]
    .map(([cx, cy]) => `M${cx} ${cy - d}L${cx + d} ${cy}L${cx} ${cy + d}L${cx - d} ${cy}Z`)
    .join(' ');

  return (
    <svg className={`geometric-lattice ${className}`} aria-hidden="true" style={{ opacity }}>
      <defs>
        <pattern id={pid} width={pitch} height={pitch} patternUnits="userSpaceOnUse">
          <path d={oct} fill="none" stroke="currentColor" strokeWidth="0.9" />
          <path d={star} fill="none" stroke="currentColor" strokeWidth="0.85" strokeLinejoin="round" />
          <path d={diamonds} fill="none" stroke="currentColor" strokeWidth="0.75" />
          <circle cx={half} cy={half} r={R * 0.11} fill="currentColor" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${pid})`} />
    </svg>
  );
}

/** Multi-layered compass-drawn rosette mandala rotating on a composited HTML layer. */
export function Shamsa({ className = '' }: { className?: string }) {
  const outerPetals = Array.from({ length: 24 }, (_, i) => {
    const angle = i * 15;
    const [x, y] = polar(300, 300, 205, angle);
    return <circle key={i} cx={x} cy={y} r={38} stroke="currentColor" strokeWidth="0.65" fill="none" />;
  });

  const innerPetals = Array.from({ length: 16 }, (_, i) => {
    const angle = i * 22.5;
    const [x, y] = polar(300, 300, 104, angle);
    return <circle key={i} cx={x} cy={y} r={28} stroke="currentColor" strokeWidth="0.7" fill="none" />;
  });

  const rays = Array.from({ length: 32 }, (_, i) => {
    const angle = i * 11.25;
    const [x1, y1] = polar(300, 300, 86, angle);
    const [x2, y2] = polar(300, 300, i % 2 === 0 ? 290 : 272, angle);
    return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeWidth="0.5" />;
  });

  return (
    <div className={`shamsa ${className}`} aria-hidden="true">
      <div className="shamsa__rotor">
        <svg viewBox="0 0 600 600" fill="none">
          <circle cx="300" cy="300" r="292" stroke="currentColor" strokeWidth="0.7" />
          <circle cx="300" cy="300" r="283" stroke="currentColor" strokeWidth="0.5" strokeDasharray="2 7" />
          <circle cx="300" cy="300" r="252" stroke="currentColor" strokeWidth="0.8" />
          {outerPetals}
          <path d={starChordPath(300, 300, 252, 12, 5, -90)} stroke="currentColor" strokeWidth="0.85" />
          <path d={khatamPath(300, 300, 224, 0)} stroke="currentColor" strokeWidth="0.65" />
          {rays}
          <circle cx="300" cy="300" r="168" stroke="currentColor" strokeWidth="0.8" />
          <circle cx="300" cy="300" r="152" stroke="currentColor" strokeWidth="0.6" />
          {innerPetals}
          <path d={starChordPath(300, 300, 150, 16, 7, 0)} stroke="currentColor" strokeWidth="0.8" />
          <path d={starPath(300, 300, 92, 0.62, 8, -90)} stroke="currentColor" strokeWidth="1" />
          <circle cx="300" cy="300" r="44" stroke="currentColor" strokeWidth="0.8" />
          <circle cx="300" cy="300" r="30" stroke="currentColor" strokeWidth="0.7" strokeDasharray="1.5 4" />
        </svg>
      </div>
    </div>
  );
}

/** Responsive double-hairline mihrab arch frame using non-scaling strokes. */
export function ArchFrame({ className = '' }: { className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const idA = `archA${uid}`;
  const idB = `archB${uid}`;
  return (
    <svg
      className={`arch-frame ${className}`}
      viewBox="0 0 400 560"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M 14 548 L 14 206 C 14 124 104 112 200 16 C 296 112 386 124 386 206 L 386 548"
        stroke={`url(#${idA})`}
        strokeWidth="1.4"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d="M 24 538 L 24 212 C 24 138 108 124 200 32 C 292 124 376 138 376 212 L 376 538"
        stroke={`url(#${idB})`}
        strokeWidth="0.8"
        vectorEffect="non-scaling-stroke"
      />
      <defs>
        <linearGradient id={idA} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#d4af37" stopOpacity="0.35" />
          <stop offset="30%" stopColor="#f3d98b" stopOpacity="0.85" />
          <stop offset="70%" stopColor="#c89b3c" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#d4af37" stopOpacity="0.2" />
        </linearGradient>
        <linearGradient id={idB} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f5dfa0" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#d4af37" stopOpacity="0.12" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/** Card arch top border for rectangular-to-arch triptych cards. */
export function CardArchTop({ className = '' }: { className?: string }) {
  return (
    <svg
      className={`card-arch-top ${className}`}
      viewBox="0 0 360 260"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M 18 256 L 18 112 C 18 40 108 40 180 8 C 252 40 342 40 342 112 L 342 256"
        stroke="currentColor"
        strokeWidth="1.1"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d="M 27 256 L 27 114 C 27 49 112 49 180 20 C 248 49 333 49 333 114 L 333 256"
        stroke="currentColor"
        strokeWidth="0.65"
        strokeDasharray="3 4"
        vectorEffect="non-scaling-stroke"
        opacity="0.65"
      />
    </svg>
  );
}

/** SVG frame for the high-resolution downloadable card (non-scaling, vector crispness). */
export function CardVectorOrnaments({ variant = 'dark' }: { variant?: 'dark' | 'ivory' }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const stroke = variant === 'ivory' ? '#a67925' : '#e2bf68';
  const soft = variant === 'ivory' ? '#c9a24d' : '#c59a3a';
  const bgCircle = variant === 'ivory' ? '#f3e9d0' : '#062a1f';
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="1080"
      height="1350"
      viewBox="0 0 1080 1350"
      style={{ position: 'absolute', left: 0, top: 0, width: '1080px', height: '1350px', pointerEvents: 'none' }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`canopy${uid}`} gradientUnits="userSpaceOnUse" x1="0" y1="248" x2="0" y2="448">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.78" />
          <stop offset="55%" stopColor={stroke} stopOpacity="0.38" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="44" y="44" width="992" height="1262" rx="8" fill="none" stroke={stroke} strokeWidth="2" opacity="0.78" />
      <rect x="58" y="58" width="964" height="1234" rx="4" fill="none" stroke={soft} strokeWidth="1.2" opacity="0.5" />
      {/* Corner Khatam stars */}
      {[
        [44, 44],
        [1036, 44],
        [44, 1306],
        [1036, 1306],
      ].map(([cx, cy], i) => (
        <g key={i} transform={`translate(${cx} ${cy})`}>
          <circle r="34" fill={bgCircle} stroke={stroke} strokeWidth="1.6" />
          <path d={khatamPath(0, 0, 24)} fill="none" stroke={stroke} strokeWidth="1.6" />
          <circle r="4" fill={stroke} />
        </g>
      ))}
      {/* Top mihrab canopy arc fading gently */}
      <path
        d="M 124 446 L 124 368 C 124 278 336 264 540 248 C 744 264 956 278 956 368 L 956 446"
        fill="none"
        stroke={`url(#canopy${uid})`}
        strokeWidth="2"
      />
      <path
        d="M 140 440 L 140 372 C 140 288 344 276 540 262 C 736 276 940 288 940 372 L 940 440"
        fill="none"
        stroke={`url(#canopy${uid})`}
        strokeWidth="1.2"
        strokeDasharray="3 6"
      />
      {/* Bottom flourish around colophon */}
      <line x1="170" y1="1148" x2="320" y2="1148" stroke={stroke} strokeWidth="1.3" opacity="0.55" />
      <line x1="760" y1="1148" x2="910" y2="1148" stroke={stroke} strokeWidth="1.3" opacity="0.55" />
    </svg>
  );
}

export function VirtueMotif({ type }: { type: 'book' | 'star' | 'scale' | 'blossom' }) {
  return (
    <svg width="44" height="44" viewBox="0 0 64 64" fill="none" aria-hidden="true" className="virtue-motif">
      <path d={khatamPath(32, 32, 30)} stroke="currentColor" strokeWidth="1" opacity="0.42" />
      <circle cx="32" cy="32" r="21" stroke="currentColor" strokeWidth="0.8" opacity="0.25" />
      {type === 'book' && (
        <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M32 25c-4-3-9-3.5-12-2.5v19c3-1 8-.5 12 2.5 4-3 9-3.5 12-2.5v-19c-3-1-8-.5-12 2.5Z" />
          <path d="M32 25v19" />
          <path d="M32 12v6M27 14.5l2 3M37 14.5l-2 3" opacity="0.8" />
        </g>
      )}
      {type === 'star' && (
        <g stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
          <path d={starPath(32, 32, 16, 0.42, 8, -90)} fill="currentColor" fillOpacity="0.08" />
          <path d={khatamPath(32, 32, 12)} strokeWidth="1.1" />
          <circle cx="32" cy="32" r="2.4" fill="currentColor" />
        </g>
      )}
      {type === 'scale' && (
        <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M32 16v30M23 46h18M19 24h26" />
          <path d="M19 24l-6 11h12L19 24ZM45 24l-6 11h12l-6-11Z" fill="currentColor" fillOpacity="0.1" />
          <circle cx="32" cy="15" r="2.2" fill="currentColor" />
        </g>
      )}
      {type === 'blossom' && (
        <g stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round">
          {Array.from({ length: 8 }, (_, i) => (
            <ellipse
              key={i}
              cx="32"
              cy="22"
              rx="4.2"
              ry="9"
              transform={`rotate(${i * 45} 32 32)`}
              fill="currentColor"
              fillOpacity="0.06"
            />
          ))}
          <circle cx="32" cy="32" r="4" stroke="currentColor" />
        </g>
      )}
    </svg>
  );
}
