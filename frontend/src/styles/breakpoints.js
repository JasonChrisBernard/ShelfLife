// Responsive breakpoints (px). Mirrors the values documented in tokens.css;
// CSS media queries cannot read custom properties, so keep both in sync.
export const BREAKPOINTS = Object.freeze({
  sm: 640,
  md: 900,
  lg: 1200,
});

export const mediaUp = (key) => `(min-width: ${BREAKPOINTS[key]}px)`;
export const mediaDown = (key) => `(max-width: ${BREAKPOINTS[key] - 1}px)`;
