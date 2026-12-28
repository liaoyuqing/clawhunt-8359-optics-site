export function BrandMark({ size = 30 }: { size?: number }) {
  return (
    <svg
      className="brand-mark"
      width={size}
      height={size}
      viewBox="0 0 30 30"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="0" y="0" width="30" height="30" rx="4" fill="var(--teal, #0b6b5d)" />
      <path d="M5 8.4 Q15 1.2 25 7.2" fill="none" stroke="#f4f1e8" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M5 13.8 Q15 6.6 25 12.6" fill="none" stroke="#f4f1e8" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M5 19.2 Q15 12 25 18" fill="none" stroke="#f4f1e8" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  );
}
