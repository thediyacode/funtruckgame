/**
 * Bespoke inline SVG title lockup for Driftplow in the game's cozy alpine palette.
 */
export function TitleLockup() {
  return (
    <svg
      viewBox="0 0 460 128"
      className="w-full max-w-[420px] h-auto select-none drop-shadow-[0_10px_24px_rgba(24,38,54,0.22)]"
      role="img"
      aria-label="Driftplow"
    >
      <defs>
        <linearGradient id="dp-snow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#dbe7f4" />
        </linearGradient>
        <linearGradient id="dp-blade" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f29f24" />
          <stop offset="100%" stopColor="#d96b27" />
        </linearGradient>
      </defs>

      {/* Subtle sculpted plow emblem above baseline */}
      <g transform="translate(22, 16)">
        <path
          d="M0 30 Q18 6 42 12 L48 26 Q24 22 6 38 Z"
          fill="url(#dp-blade)"
          stroke="#1e2a38"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path
          d="M44 18 L66 18 L68 30 L42 30 Z"
          fill="#e2572e"
          stroke="#1e2a38"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <rect x="48" y="8" width="12" height="10" rx="3" fill="#f6efe4" stroke="#1e2a38" strokeWidth="3" />
        <circle cx="54" cy="4" r="3.5" fill="#ffb32c" />
        <circle cx="38" cy="36" r="6" fill="#222a33" stroke="#f6efe4" strokeWidth="2.5" />
        <circle cx="60" cy="36" r="6" fill="#222a33" stroke="#f6efe4" strokeWidth="2.5" />
      </g>

      {/* Curved drift streak */}
      <path
        d="M96 42 Q220 26 426 40"
        fill="none"
        stroke="url(#dp-snow)"
        strokeWidth="4"
        strokeLinecap="round"
        opacity="0.85"
      />

      {/* Hand-crafted bold title lettering */}
      <text
        x="22"
        y="108"
        fontFamily="'Bricolage Grotesque', system-ui, sans-serif"
        fontWeight="800"
        fontSize="82"
        letterSpacing="-2.5"
        fill="#1e2a38"
        stroke="#f7f3ec"
        strokeWidth="12"
        paintOrder="stroke fill"
        strokeLinejoin="round"
      >
        Driftplow
      </text>
    </svg>
  );
}
