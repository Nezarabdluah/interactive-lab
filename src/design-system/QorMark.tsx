import React, { useId } from 'react';

interface Props {
  className?: string;
}

/**
 * Razor-sharp vector QOR Titanium emblem for small/medium UI sizes (16–40px).
 * Matches the sculpted faceted Q mark with high-contrast brushed silver gradients
 * so it stays crisp and unmistakable against Pure Obsidian (#050507).
 */
export const QorMark: React.FC<Props> = ({ className = 'w-7 h-7' }) => {
  const uid = useId().replace(/:/g, '');
  const shellId = `qor-shell-${uid}`;
  const facetId = `qor-facet-${uid}`;
  const tailId = `qor-tail-${uid}`;
  const coreId = `qor-core-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={shellId} x1="8" y1="6" x2="56" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="35%" stopColor="#D4D4D8" />
          <stop offset="72%" stopColor="#71717A" />
          <stop offset="100%" stopColor="#E4E4E7" />
        </linearGradient>
        <linearGradient id={facetId} x1="12" y1="10" x2="52" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FAFAFA" stopOpacity="0.92" />
          <stop offset="50%" stopColor="#52525B" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#27272A" stopOpacity="0.85" />
        </linearGradient>
        <radialGradient id={coreId} cx="38%" cy="34%" r="64%">
          <stop offset="0%" stopColor="#52525B" />
          <stop offset="55%" stopColor="#18181B" />
          <stop offset="100%" stopColor="#050507" />
        </radialGradient>
        <linearGradient id={tailId} x1="34" y1="34" x2="58" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#D4D4D8" />
          <stop offset="100%" stopColor="#71717A" />
        </linearGradient>
      </defs>

      {/* Outer sculpted hexagonal titanium ring */}
      <path
        d="M32 5.5L53.5 17.8V42.2L32 54.5L10.5 42.2V17.8L32 5.5Z"
        stroke={`url(#${shellId})`}
        strokeWidth="5.2"
        strokeLinejoin="round"
      />

      {/* Inner beveled facet highlight */}
      <path
        d="M32 10.5L49 20.3V39.7L32 49.5L15 39.7V20.3L32 10.5Z"
        stroke={`url(#${facetId})`}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />

      {/* Obsidian optical core sphere */}
      <circle
        cx="32"
        cy="30"
        r="11"
        fill={`url(#${coreId})`}
        stroke="#FFFFFF"
        strokeOpacity="0.22"
        strokeWidth="1.1"
      />
      {/* Specular lens glint */}
      <ellipse
        cx="28.5"
        cy="26"
        rx="3.2"
        ry="1.8"
        transform="rotate(-32 28.5 26)"
        fill="#FFFFFF"
        fillOpacity="0.24"
      />

      {/* Prismatic Q tail cutting cleanly across bottom-right */}
      <path
        d="M36 33.5L57.5 55L50.5 57.5L32.5 39.5L36 33.5Z"
        fill={`url(#${tailId})`}
      />
      <path
        d="M36 33.5L57.5 55L54 56.2L34.2 36.5L36 33.5Z"
        fill="#FFFFFF"
        fillOpacity="0.55"
      />
    </svg>
  );
};
