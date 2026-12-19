import React from 'react';

interface FlarialEmblemProps {
  size?: number;
  className?: string;
}

/** Authentic red winged "F" Flarial emblem matching the real mobile ClickGUI screenshots */
export const FlarialEmblem: React.FC<FlarialEmblemProps> = ({ size = 28, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="Flarial logo"
  >
    <path d="M18 11H56L45 24H18V11Z" fill="#FF2A43" />
    <path d="M18 28H46L37 39H18V28Z" fill="#E31E36" />
    <path d="M18 42H29V55L18 48V42Z" fill="#B51428" />
    <path d="M10 17L18 11V24L10 29V17Z" fill="#A61425" />
    <path d="M10 33L18 28V39L10 44V33Z" fill="#7D0E1B" />
  </svg>
);
