type P = { size?: number; className?: string; strokeWidth?: number };

const base = (size = 20, sw = 1.7) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: sw,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
});

export const Star = ({ size = 16, className }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
    <path d="M12 2.6l2.47 6.06 6.53.44-5.03 4.2 1.63 6.34L12 16.1l-5.6 3.54 1.63-6.34-5.03-4.2 6.53-.44L12 2.6z" />
  </svg>
);

export const Play = ({ size = 20, className }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
    <path
      d="M9 5.4 18.4 12 9 18.6z"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
  </svg>
);

export const Bookmark = ({ size = 20, className, filled = false }: P & { filled?: boolean }) => (
  <svg {...base(size)} fill={filled ? 'currentColor' : 'none'} className={className}>
    <path d="M6 4.5A1.5 1.5 0 017.5 3h9A1.5 1.5 0 0118 4.5V21l-6-3.6L6 21V4.5z" />
  </svg>
);

export const Search = ({ size = 20, className }: P) => (
  <svg {...base(size)} className={className}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="M16 16l4 4" />
  </svg>
);

export const ArrowLeft = ({ size = 20, className }: P) => (
  <svg {...base(size)} className={className}>
    <path d="M15 5l-7 7 7 7" />
  </svg>
);

export const ArrowRight = ({ size = 20, className }: P) => (
  <svg {...base(size)} className={className}>
    <path d="M9 5l7 7-7 7" />
  </svg>
);

export const Check = ({ size = 18, className }: P) => (
  <svg {...base(size, 2)} className={className}>
    <path d="M4.5 12.5l5 5 10-11" />
  </svg>
);

export const Chevron = ({ size = 18, className }: P) => (
  <svg {...base(size, 1.9)} className={className}>
    <path d="M6 9.5l6 6 6-6" />
  </svg>
);

export const Close = ({ size = 18, className }: P) => (
  <svg {...base(size, 2)} className={className}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export const Sun = ({ size = 20, className }: P) => (
  <svg {...base(size)} className={className}>
    <circle cx="12" cy="12" r="4.2" />
    <path d="M12 2.6v2.2M12 19.2v2.2M4.4 4.4l1.6 1.6M18 18l1.6 1.6M2.6 12h2.2M19.2 12h2.2M4.4 19.6L6 18M18 6l1.6-1.6" />
  </svg>
);

export const Moon = ({ size = 20, className }: P) => (
  <svg {...base(size)} className={className}>
    <path d="M20 14.2A8.2 8.2 0 019.8 4a8.4 8.4 0 1010.2 10.2z" />
  </svg>
);

export const Sliders = ({ size = 20, className }: P) => (
  <svg {...base(size)} className={className}>
    <path d="M5 7h9M18 7h1M5 17h3M12 17h7" />
    <circle cx="16" cy="7" r="2.1" />
    <circle cx="10" cy="17" r="2.1" />
  </svg>
);

export const Home = ({ size = 20, className }: P) => (
  <svg {...base(size)} className={className}>
    <path d="M4 10.5L12 4l8 6.5V20a1 1 0 01-1 1h-4.5v-6h-5v6H5a1 1 0 01-1-1v-9.5z" />
  </svg>
);

export const TextSize = ({ size = 20, className }: P) => (
  <svg {...base(size)} className={className}>
    <path d="M3 7h8M7 7v11M14.5 11.5H21M17.7 11.5V18" />
  </svg>
);

export const Book = ({ size = 20, className }: P) => (
  <svg {...base(size)} className={className}>
    <path d="M4 5.2A2.2 2.2 0 016.2 3H19v15.6H6.2A2.2 2.2 0 004 20.8V5.2z" />
    <path d="M4 20.8a2.2 2.2 0 012.2-2.2H19v2.6" />
  </svg>
);

export const Clock = ({ size = 14, className }: P) => (
  <svg {...base(size, 1.8)} className={className}>
    <circle cx="12" cy="12" r="8.2" />
    <path d="M12 7.6V12l3 1.8" />
  </svg>
);

export const Sparkle = ({ size = 14, className }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
    <path d="M12 2l1.6 6.1L20 10l-6.4 1.9L12 18l-1.6-6.1L4 10l6.4-1.9L12 2z" />
  </svg>
);
