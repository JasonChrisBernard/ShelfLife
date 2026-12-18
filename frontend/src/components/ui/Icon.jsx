import { ICONS } from "./icons";

/**
 * Inline SVG icon. Decorative by default (aria-hidden); pass `title` when the
 * icon is the only thing conveying meaning.
 */
function Icon({ name, size = 20, strokeWidth = 1.75, title, className = "", ...rest }) {
  const shapes = ICONS[name];

  if (!shapes) {
    if (import.meta.env.DEV) console.warn(`Icon: unknown name "${name}"`);
    return null;
  }

  return (
    <svg
      className={`ui-icon ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
      {...rest}
    >
      {shapes.map((shape, index) => {
        const [type, ...args] = shape;
        if (type === "p") return <path key={index} d={args[0]} />;
        if (type === "c") return <circle key={index} cx={args[0]} cy={args[1]} r={args[2]} />;
        return <rect key={index} x={args[0]} y={args[1]} width={args[2]} height={args[3]} rx={args[4]} />;
      })}
    </svg>
  );
}

export default Icon;
