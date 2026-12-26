/** The play triangle, in the colour of the text around it. */
export function PlayIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
      <path d="M5 2.5 L17 10 L5 17.5 Z" fill="currentColor" />
    </svg>
  );
}
