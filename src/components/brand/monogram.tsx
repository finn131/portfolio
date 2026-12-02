type Props = { className?: string };

// Abstract fusion monogram: a mirror-E and a D share one vertical spine.
// Silver strokes, electric cyan reserved for the D bowl (PRD 3.2 color rule).
// Decorative: the adjacent text always carries the name.
export function Monogram({ className }: Props) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" fill="none" className={className}>
      <g stroke="currentColor" strokeWidth="3" strokeLinecap="square">
        <path d="M23 9v30" />
        <path d="M8 9h15" />
        <path d="M13 24h10" />
        <path d="M8 39h15" />
      </g>
      <path
        d="M23 9h2a15 15 0 0 1 0 30h-2"
        stroke="var(--color-accent)"
        strokeWidth="3"
        strokeLinecap="square"
      />
    </svg>
  );
}
