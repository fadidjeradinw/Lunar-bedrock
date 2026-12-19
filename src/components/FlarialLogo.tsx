import React from 'react';

interface FlarialLogoProps {
  accent?: string;
  size?: number;
}

export const FlarialLogo: React.FC<FlarialLogoProps> = ({ accent = '#FF2E4C', size = 32 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-label="Flarial BE Emblem"
  >
    <rect x="2" y="2" width="60" height="60" rx="14" fill="#171316" stroke={accent} strokeWidth="2.5" />
    <path
      d="M19 16H47L42 25.5H29V31.5H40.5L36.5 40H29V49H19V16Z"
      fill={accent}
    />
    <path d="M44 49L49 40H39.5L35 49H44Z" fill="#F4F4F5" fillOpacity="0.88" />
  </svg>
);
