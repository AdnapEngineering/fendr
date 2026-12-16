/**
 * The wordmark. The F is also the symbol on its own: a right-turn arrow with one bar added. The
 * letters are strokes of one width, and the n is a wheel arch.
 */
export const Logo = ({ className }: { className?: string }) => (
  <svg viewBox="4 1 134 43.5" className={className} aria-hidden="true">
    <g className="text-guide" fill="none" stroke="currentColor" strokeWidth="8">
      <path d="M8 44V20a9 9 0 0 1 9-9h7M8 28.5h14" />
      <path d="M22.5 1L36 11 22.5 21z" fill="currentColor" stroke="none" />
    </g>
    <path
      d="M36.5 30.5H54A10.1 10.1 0 1 0 52 36M65.5 44V29a9 9 0 0 1 18 0V44M112.5 44V4M112.5 30a10 10 0 1 0-20 0a10 10 0 1 0 20 0M125.5 44V29a9 9 0 0 1 9-9h3"
      fill="none"
      stroke="currentColor"
      strokeWidth="8"
    />
  </svg>
);
