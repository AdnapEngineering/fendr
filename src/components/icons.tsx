const stroke = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 3,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

export const PassIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...stroke}>
    <path d="M5 5l14 14M19 5L5 19" />
  </svg>
);

export const LikeIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
    <path d="M12 21C5.5 16.2 2 12.6 2 8.4A5.2 5.2 0 0 1 7.3 3 5.6 5.6 0 0 1 12 5.7 5.6 5.6 0 0 1 16.700 3 5.200 5.200 0 0 1 22 8.400C22 12.600 18.500 16.200 12 21z" />
  </svg>
);

/** The arrow from a U-turn sign. */
export const UndoIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...stroke}>
    <path d="M18 21V9.500a5.500 5.500 0 0 0-11 0V17M3 13.500L7 17.500l4-4" />
  </svg>
);

/** The square with an arrow that iPhones use for Share. */
export const ShareIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...stroke} strokeWidth={2}>
    <path d="M8 9H5v12h14V9h-3M12 15V2.500M8 6l4-4 4 4" />
  </svg>
);
