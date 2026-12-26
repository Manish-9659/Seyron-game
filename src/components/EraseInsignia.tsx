import React from 'react';

interface EraseInsigniaProps {
  size?: number;
  className?: string;
  animated?: boolean;
  showWordmark?: boolean;
  glowIntensity?: 'low' | 'medium' | 'high';
}

/**
 * Original geometric military-tech triangular insignia for ERASE.
 * Sharp metallic beveled shards, internal circuit traces, and controlled red core illumination.
 */
export const EraseInsignia: React.FC<EraseInsigniaProps> = ({
  size = 180,
  className = '',
  animated = false,
  showWordmark = false,
  glowIntensity = 'medium',
}) => {
  const glowFilter =
    glowIntensity === 'high'
      ? 'drop-shadow(0 0 18px rgba(220,38,38,0.68))'
      : glowIntensity === 'low'
        ? 'drop-shadow(0 0 6px rgba(220,38,38,0.32))'
        : 'drop-shadow(0 0 12px rgba(220,38,38,0.5))';

  return (
    <div className={`inline-flex flex-col items-center gap-3 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 200 200"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={animated ? 'animate-erase-lock' : ''}
        style={{ filter: glowFilter }}
        aria-label="ERASE Emblem"
      >
        <defs>
          <linearGradient id="erase-metal-left" x1="20" y1="20" x2="100" y2="180" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#cbd5e1" />
            <stop offset="48%" stopColor="#64748b" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
          <linearGradient id="erase-metal-right" x1="180" y1="20" x2="100" y2="180" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#94a3b8" />
            <stop offset="52%" stopColor="#334155" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <radialGradient id="erase-core" cx="50%" cy="62%" r="36%">
            <stop offset="0%" stopColor="#ef4444" stopOpacity="1" />
            <stop offset="60%" stopColor="#991b1b" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#450a0a" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Outer technical calibration frame */}
        <path
          d="M100 10 L188 168 L174 176 L100 42 L26 176 L12 168 Z"
          stroke="rgba(148,163,184,0.32)"
          strokeWidth="1.2"
          fill="none"
          className={animated ? 'animate-erase-draw' : ''}
        />

        {/* Subtle corner ticks */}
        <path
          d="M100 2 L100 14 M192 170 L181 164 M8 170 L19 164"
          stroke="#ef4444"
          strokeWidth="1.8"
          opacity="0.8"
        />

        {/* Left beveled metallic shard */}
        <path
          d="M100 22 L18 168 L54 168 L100 84 L88 134 L100 120 Z"
          fill="url(#erase-metal-left)"
          stroke="#e2e8f0"
          strokeWidth="0.9"
          strokeOpacity="0.45"
          className={animated ? 'animate-erase-draw' : ''}
        />

        {/* Right beveled metallic shard */}
        <path
          d="M100 22 L182 168 L146 168 L100 84 L112 134 L100 120 Z"
          fill="url(#erase-metal-right)"
          stroke="#94a3b8"
          strokeWidth="0.9"
          strokeOpacity="0.35"
          className={animated ? 'animate-erase-draw' : ''}
        />

        {/* Lower base split wing bar */}
        <path d="M58 172 L92 152 L92 164 L68 178 Z" fill="#475569" stroke="#94a3b8" strokeWidth="0.6" />
        <path d="M142 172 L108 152 L108 164 L132 178 Z" fill="#334155" stroke="#64748b" strokeWidth="0.6" />

        {/* Internal circuit traces */}
        <g stroke="#dc2626" strokeWidth="1.4" strokeLinecap="square" opacity="0.85">
          <path d="M100 44 L100 72" />
          <path d="M68 122 L84 114 L92 126" />
          <path d="M132 122 L116 114 L108 126" />
          <path d="M44 158 L62 158 L70 144" />
          <path d="M156 158 L138 158 L130 144" />
        </g>

        {/* Central illuminated red prism core */}
        <circle cx="100" cy="126" r="24" fill="url(#erase-core)" className={animated ? 'animate-erase-core' : ''} />
        <path
          d="M100 98 L118 134 L100 144 L82 134 Z"
          fill="#0b0e14"
          stroke="#ef4444"
          strokeWidth="1.6"
        />
        <path
          d="M100 107 L110 130 L100 136 L90 130 Z"
          fill="#dc2626"
          className={animated ? 'animate-erase-core' : ''}
        />
        <circle cx="100" cy="124" r="2.6" fill="#fecaca" />

        {/* Inner circuit nodes */}
        <circle cx="68" cy="122" r="2" fill="#f87171" />
        <circle cx="132" cy="122" r="2" fill="#f87171" />
        <circle cx="44" cy="158" r="2" fill="#f87171" />
        <circle cx="156" cy="158" r="2" fill="#f87171" />
      </svg>

      {showWordmark && (
        <span className="font-display text-xl font-bold tracking-[0.42em] text-slate-200 pl-[0.42em]">
          ERASE
        </span>
      )}
    </div>
  );
};
