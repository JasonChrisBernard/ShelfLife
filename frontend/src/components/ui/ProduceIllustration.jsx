import { useId } from "react";

/** Decorative fresh-produce illustration (leaves, tomato, pepper). Purely visual. */
function ProduceIllustration({ className }) {
  const id = useId().replace(/:/g, "");

  return (
    <svg className={className} viewBox="0 0 320 210" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`${id}t`} cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor="#ff8a73" />
          <stop offset="0.55" stopColor="#e53935" />
          <stop offset="1" stopColor="#a31f1f" />
        </radialGradient>
        <linearGradient id={`${id}p`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe082" />
          <stop offset="1" stopColor="#f5a623" />
        </linearGradient>
        <linearGradient id={`${id}l`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#81c784" />
          <stop offset="1" stopColor="#2e7d32" />
        </linearGradient>
        <linearGradient id={`${id}d`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#66bb6a" />
          <stop offset="1" stopColor="#1b5e20" />
        </linearGradient>
      </defs>
      <ellipse cx="160" cy="200" rx="140" ry="9" fill="#183d2b" opacity="0.1" />
      <path d="M14 196C2 126 52 72 130 58c12 62-28 126-116 138Z" fill={`url(#${id}l)`} />
      <path d="M22 190c28-52 62-86 100-116" stroke="#c8e6c9" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.8" />
      <path d="M306 196c10-58-30-100-76-112-14 56 14 112 76 112Z" fill={`url(#${id}d)`} />
      <path d="M298 190c-14-40-34-70-62-90" stroke="#a5d6a7" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.8" />
      <path d="M150 192c-26 0-44-24-44-58 0-24 18-40 44-40s44 16 44 40c0 34-18 58-44 58Z" fill={`url(#${id}p)`} />
      <path d="M130 118c-6 22-2 46 14 62" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.4" />
      <path d="M144 90h12v-14c0-6-12-6-12 0v14Z" fill="#43a047" />
      <circle cx="98" cy="150" r="46" fill={`url(#${id}t)`} />
      <ellipse cx="80" cy="128" rx="14" ry="9" fill="#fff" opacity="0.35" transform="rotate(-30 80 128)" />
      <path d="M98 104l-16 9 12 2-5 12 9-7 9 7-5-12 12-2-16-9Z" fill="#43a047" />
      <circle cx="232" cy="160" r="30" fill={`url(#${id}t)`} />
      <ellipse cx="220" cy="146" rx="9" ry="6" fill="#fff" opacity="0.35" transform="rotate(-30 220 146)" />
      <path d="M232 130l-10 6 8 1-3 8 6-5 6 5-3-8 8-1-10-6Z" fill="#43a047" />
    </svg>
  );
}

export default ProduceIllustration;
