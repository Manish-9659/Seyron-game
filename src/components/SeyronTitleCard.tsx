import React from 'react';

export interface SeyronTitleCardProps {
  /** Reveal stage: 0..8 during cinematic reveal, 8 for fully assembled alive hold. */
  stage?: number;
  /** Number of letters locked in (0..6). Defaults to 6 when stage >= 5. */
  lettersLocked?: number;
  /** Trigger brief controlled chromatic glitch jitter. */
  glitch?: boolean;
  /** Sizing preset. */
  variant?: 'hero' | 'menu' | 'ending';
  /** Optional tagline under subtitle. */
  showTagline?: boolean;
  className?: string;
}

/**
 * Custom aggressive angular beveled metallic vector wordmark for
 * SEYRON — THE LAST SAVIOUR.
 *
 * Uses bespoke geometric glyph paths (not generic webfont text) with
 * brushed dark steel gradients, recessed chamfer strokes, diagonal battle
 * notches, distressed scratch masks, subtle crimson energy under-glow,
 * and an animated specular light sweep.
 */
const SEYRON_GLYPHS: ReadonlyArray<{
  char: string;
  x: number;
  d: string;
  inner: string;
  notch: string;
}> = [
  {
    // S — chiseled tactical angular S with diagonal armor cut
    char: 'S',
    x: 0,
    d: 'M18 0 L108 0 L98 20 L34 20 L27 33 L94 33 L106 47 L93 96 L79 110 L0 110 L10 90 L76 90 L83 74 L14 74 L2 60 L15 12 Z',
    inner: 'M22 8 L96 8 L91 16 L30 16 L18 42 L89 42 L97 50 L87 89 L76 102 L12 102 L16 94 L80 94 L89 69 L19 69 L11 58 L20 18 Z',
    notch: 'M0 44 L16 40 L12 52 Z',
  },
  {
    // E — armored E with sheared middle blade
    char: 'E',
    x: 118,
    d: 'M16 0 L108 0 L98 22 L38 22 L33 44 L88 44 L80 65 L28 65 L23 88 L98 88 L88 110 L0 110 Z',
    inner: 'M21 8 L98 8 L92 18 L34 18 L27 49 L81 49 L76 60 L23 60 L16 93 L89 93 L84 102 L9 102 Z',
    notch: 'M98 44 L106 38 L100 56 Z',
  },
  {
    // Y — aggressive forked Y blade
    char: 'Y',
    x: 232,
    d: 'M0 0 L28 0 L54 44 L88 0 L114 0 L68 62 L62 110 L36 110 L42 62 Z',
    inner: 'M11 6 L25 6 L54 53 L91 6 L104 6 L63 60 L56 103 L42 103 L48 60 Z',
    notch: 'M51 30 L57 22 L59 38 Z',
  },
  {
    // R — heavy beveled combat R with angular slash leg
    char: 'R',
    x: 350,
    d: 'M16 0 L94 0 L109 16 L101 52 L83 64 L106 110 L76 110 L58 67 L32 67 L25 110 L0 110 Z M40 21 L35 47 L78 47 L85 38 L87 28 L80 21 Z',
    inner: 'M21 8 L89 8 L101 20 L95 49 L78 60 L96 102 L80 102 L61 62 L27 62 L20 102 L9 102 Z',
    notch: 'M86 8 L98 0 L95 15 Z',
  },
  {
    // O — octagonal armored visor O
    char: 'O',
    x: 468,
    d: 'M22 0 L90 0 L110 20 L98 90 L78 110 L14 110 L0 90 L12 20 Z M32 22 L24 79 L32 88 L74 88 L83 78 L90 29 L81 22 Z',
    inner: 'M26 8 L86 8 L102 24 L91 86 L74 102 L19 102 L8 86 L19 24 Z',
    notch: 'M46 0 L62 0 L54 11 Z',
  },
  {
    // N — sheared steel diagonal N
    char: 'N',
    x: 586,
    d: 'M16 0 L42 0 L76 66 L88 0 L112 0 L94 110 L69 110 L35 44 L23 110 L0 110 Z',
    inner: 'M21 8 L38 8 L78 82 L92 8 L104 8 L88 102 L73 102 L32 29 L19 102 L9 102 Z',
    notch: 'M48 64 L57 50 L62 72 Z',
  },
];

export const SeyronTitleCard: React.FC<SeyronTitleCardProps> = ({
  stage = 8,
  lettersLocked = 6,
  glitch = false,
  variant = 'menu',
  showTagline = false,
  className = '',
}) => {
  const isHeld = stage >= 8;
  const subVisible = stage >= 7;

  const widthClass =
    variant === 'hero'
      ? 'w-[min(92vw,760px)]'
      : variant === 'ending'
        ? 'w-[min(90vw,680px)]'
        : 'w-[min(86vw,540px)]';

  const alignClass = variant === 'menu' ? 'items-start text-left' : 'items-center text-center';

  return (
    <div className={`relative flex flex-col ${alignClass} select-none ${className}`}>
      {/* Wordmark container */}
      <div
        className={`relative ${widthClass} ${glitch ? 'animate-title-glitch' : ''} ${
          isHeld ? 'animate-title-breathe' : ''
        }`}
      >
        {/* Subtle red energy backlight behind steel letters */}
        <div
          className="absolute -inset-x-6 -inset-y-4 pointer-events-none transition-opacity duration-700"
          style={{
            opacity: stage >= 4 ? (isHeld ? 0.55 : 0.85) : 0,
            background:
              variant === 'menu'
                ? 'radial-gradient(ellipse 72% 65% at 32% 55%, rgba(220,38,38,0.28) 0%, rgba(127,29,29,0.12) 45%, transparent 78%)'
                : 'radial-gradient(ellipse 70% 65% at 50% 55%, rgba(220,38,38,0.34) 0%, rgba(127,29,29,0.14) 48%, transparent 80%)',
          }}
        />

        {/* Custom Metallic Industrial SVG Wordmark */}
        <svg
          viewBox="-12 -14 730 140"
          className="relative w-full h-auto overflow-visible"
          role="img"
          aria-label="SEYRON"
        >
          <defs>
            {/* Primary cold dark gunmetal brushed steel gradient */}
            <linearGradient id="seyron-steel-main" x1="0%" y1="0%" x2="12%" y2="100%">
              <stop offset="0%" stopColor="#f8fafc" />
              <stop offset="16%" stopColor="#cbd5e1" />
              <stop offset="44%" stopColor="#64748b" />
              <stop offset="52%" stopColor="#1e293b" />
              <stop offset="68%" stopColor="#475569" />
              <stop offset="88%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#334155" />
            </linearGradient>

            {/* Dark armored inner face */}
            <linearGradient id="seyron-steel-dark" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#475569" />
              <stop offset="48%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>

            {/* Crimson rim energy illumination */}
            <linearGradient id="seyron-rim-red" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#7f1d1d" stopOpacity="0.9" />
              <stop offset="45%" stopColor="#ef4444" stopOpacity="0.95" />
              <stop offset="78%" stopColor="#f87171" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#991b1b" stopOpacity="0.9" />
            </linearGradient>

            {/* Sweeping diagonal specular glint */}
            <linearGradient id="seyron-sheen" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="42%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="50%" stopColor="#f8fafc" stopOpacity="0.65" />
              <stop offset="55%" stopColor="#fca5a5" stopOpacity="0.28" />
              <stop offset="62%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>

            {/* Distressed diagonal micro-scratches pattern */}
            <pattern
              id="seyron-scratches"
              width="48"
              height="48"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(-19)"
            >
              <line x1="0" y1="9" x2="48" y2="9" stroke="#0b0f17" strokeWidth="0.9" opacity="0.45" />
              <line x1="4" y1="22" x2="29" y2="22" stroke="#ffffff" strokeWidth="0.55" opacity="0.28" />
              <line x1="16" y1="36" x2="48" y2="36" stroke="#020617" strokeWidth="1.2" opacity="0.55" />
              <line x1="0" y1="43" x2="18" y2="43" stroke="#fca5a5" strokeWidth="0.45" opacity="0.18" />
            </pattern>

            {/* Extruded drop shadow filter */}
            <filter id="seyron-depth" x="-8%" y="-12%" width="118%" height="135%">
              <feDropShadow dx="0" dy="6" stdDeviation="3.5" floodColor="#020408" floodOpacity="0.92" />
              <feDropShadow dx="0" dy="1" stdDeviation="6" floodColor="#dc2626" floodOpacity="0.26" />
            </filter>

            {/* Clip path for animated glint pass */}
            <clipPath id="seyron-wordmark-clip">
              {SEYRON_GLYPHS.map((g) => (
                <path key={g.char} d={g.d} transform={`translate(${g.x}, 0)`} />
              ))}
            </clipPath>
          </defs>

          {/* Red energy back-plate slash behind wordmark */}
          <path
            d="M-6 96 L710 74 L704 82 L-10 104 Z"
            fill="url(#seyron-rim-red)"
            opacity={stage >= 4 ? (isHeld ? 0.42 : 0.85) : 0}
            style={{ transition: 'opacity 360ms ease' }}
          />

          {/* Main 6 forged steel glyphs */}
          <g filter="url(#seyron-depth)">
            {SEYRON_GLYPHS.map((g, idx) => {
              const locked = idx < lettersLocked;
              const startOffsetY = idx % 2 === 0 ? -42 : 42;
              const startOffsetX = (idx - 2.5) * 18;
              return (
                <g
                  key={g.char}
                  style={{
                    transform: locked
                      ? 'translate(0px, 0px) scale(1)'
                      : `translate(${startOffsetX}px, ${startOffsetY}px) scale(1.16)`,
                    opacity: locked ? 1 : 0,
                    transformOrigin: `${g.x + 55}px 55px`,
                    transition: locked
                      ? 'transform 210ms cubic-bezier(0.18, 0.94, 0.25, 1), opacity 140ms ease-out'
                      : 'none',
                  }}
                >
                  {/* Deep extruded metallic back bevel */}
                  <path
                    d={g.d}
                    transform={`translate(${g.x + 3}, 6)`}
                    fill="#080b12"
                    stroke="#450a0a"
                    strokeWidth="1.2"
                  />

                  {/* Outer machined steel body */}
                  <path
                    d={g.d}
                    transform={`translate(${g.x}, 0)`}
                    fill="url(#seyron-steel-main)"
                    stroke="#e2e8f0"
                    strokeWidth="1.2"
                    strokeLinejoin="miter"
                  />

                  {/* Recessed dark gunmetal interior */}
                  <path
                    d={g.inner}
                    transform={`translate(${g.x}, 0)`}
                    fill="url(#seyron-steel-dark)"
                    opacity="0.72"
                  />

                  {/* Distressed combat scratch overlay */}
                  <path
                    d={g.d}
                    transform={`translate(${g.x}, 0)`}
                    fill="url(#seyron-scratches)"
                    opacity="0.88"
                  />

                  {/* Top specular chisel line */}
                  <path
                    d={g.d}
                    transform={`translate(${g.x}, 0)`}
                    fill="none"
                    stroke="rgba(255,255,255,0.52)"
                    strokeWidth="0.9"
                    opacity="0.75"
                  />

                  {/* Tactical armor battle notch accent */}
                  <path
                    d={g.notch}
                    transform={`translate(${g.x}, 0)`}
                    fill="#dc2626"
                    opacity={stage >= 6 ? 0.9 : 0}
                    style={{ transition: 'opacity 180ms ease' }}
                  />
                </g>
              );
            })}
          </g>

          {/* Animated metallic light sweep passing across letters */}
          {stage >= 6 && (
            <g clipPath="url(#seyron-wordmark-clip)" className="pointer-events-none">
              <rect
                x="-260"
                y="-20"
                width="260"
                height="160"
                fill="url(#seyron-sheen)"
                className="animate-title-sheen"
              />
            </g>
          )}

          {/* Controlled horizontal laser/red scan cut during Stage 4 & Stage 6 */}
          {(stage === 4 || stage === 6) && (
            <g className="pointer-events-none">
              <rect
                x="-12"
                y="0"
                width="730"
                height="3.5"
                fill="#ef4444"
                className="animate-title-scan-line"
                opacity="0.95"
              />
            </g>
          )}
        </svg>
      </div>

      {/* Subtitle lockup: THE LAST SAVIOUR */}
      <div
        className={`flex items-center gap-3 sm:gap-4 mt-2 sm:mt-3 transition-all duration-500 ${
          subVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
        } ${variant === 'menu' ? 'justify-start' : 'justify-center'}`}
      >
        <span className="h-[2px] w-8 sm:w-12 bg-gradient-to-r from-transparent via-red-600 to-red-500 shrink-0" />
        <span
          className={`font-display font-bold uppercase text-red-500 leading-none ${
            variant === 'hero'
              ? 'text-xl sm:text-3xl tracking-[0.42em]'
              : variant === 'ending'
                ? 'text-lg sm:text-2xl tracking-[0.38em]'
                : 'text-base sm:text-2xl tracking-[0.32em]'
          }`}
          style={{
            textShadow: '0 2px 14px rgba(220,38,38,0.58), 0 1px 0 rgba(0,0,0,0.9)',
          }}
        >
          THE LAST SAVIOUR
        </span>
        <span className="h-[2px] w-8 sm:w-12 bg-gradient-to-l from-transparent via-red-600 to-red-500 shrink-0" />
      </div>

      {showTagline && (
        <p
          className={`text-xs sm:text-sm text-slate-300 tracking-[0.08em] mt-3 max-w-md transition-opacity duration-500 ${
            subVisible ? 'opacity-90' : 'opacity-0'
          }`}
        >
          “As destruction rose, a saviour was born.”
        </p>
      )}
    </div>
  );
};
