import { useId } from "react";

/** ShelfLife AI's face (original artwork). Decorative. */
function AssistantArt({ className }) {
  const face = useId().replace(/:/g, "");
  return (
    <svg className={className} viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={face} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#d7ecd8" />
        </linearGradient>
      </defs>
      <path d="M60 26c0-10 8-16 18-16 0 10-8 16-18 16Z" fill="#81c784" />
      <path d="M60 26c0-8-6-13-14-13 0 8 6 13 14 13Z" fill="#a5d6a7" />
      <rect x="22" y="28" width="76" height="62" rx="26" fill={`url(#${face})`} />
      <rect x="32" y="42" width="56" height="34" rx="17" fill="#183d2b" />
      <circle cx="48" cy="58" r="5" fill="#7ee08a" />
      <circle cx="72" cy="58" r="5" fill="#7ee08a" />
      <path d="M54 68c3 3 9 3 12 0" stroke="#7ee08a" strokeWidth="3" strokeLinecap="round" fill="none" />
      <circle cx="18" cy="60" r="6" fill="#a5d6a7" />
      <circle cx="102" cy="60" r="6" fill="#a5d6a7" />
      <path d="M92 18l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="#fff" opacity="0.85" />
    </svg>
  );
}

export default AssistantArt;
