import { cx } from "./cx";

/**
 * Frosted-glass surface.
 * variant: "default" | "subtle" | "strong" | "flat" (flat = no blur, for use over live video)
 * padding: "none" | "sm" | "md" | "lg"
 */
function GlassCard({
  as: Tag = "div",
  variant = "default",
  padding = "md",
  interactive = false,
  className,
  children,
  ...rest
}) {
  return (
    <Tag
      className={cx(
        "ui-glass",
        variant !== "default" && `ui-glass--${variant}`,
        `ui-pad-${padding}`,
        interactive && "ui-glass--interactive",
        className,
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export default GlassCard;
