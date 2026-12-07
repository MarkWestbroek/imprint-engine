/**
 * The logo of the made-up community garden: a willow leaf and the name. The
 * lettering follows the theme (`--cg-logo-text`); the leaf takes the accent.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 48" className={className} role="img" aria-label="Buurttuin De Wilg">
      <path d="M8 40C8 22 20 8 40 6c0 20-12 34-32 34Z" fill="var(--accent-2)" />
      <path d="M10 38 36 10" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" />
      <text x="52" y="22" fill="var(--cg-logo-text)" fontSize="15" fontWeight="600" letterSpacing="1.5">BUURTTUIN</text>
      <text x="52" y="42" fill="var(--cg-logo-text)" fontSize="20" fontWeight="800">De Wilg</text>
    </svg>
  );
}
