import { forwardRef } from "react";
import Icon from "./Icon";
import { cx } from "./cx";

/**
 * variant: "primary" | "secondary" | "ghost" | "icon" | "danger"
 * size: "sm" | "md" | "lg"
 * Icon-only buttons (variant "icon") must have an aria-label.
 * Renders a <button> by default; pass `as="a"` (with href) or a router Link.
 */
const Button = forwardRef(function Button({
  as: Tag = "button",
  variant = "primary",
  size = "md",
  icon,
  iconEnd,
  loading = false,
  fullWidth = false,
  disabled,
  className,
  children,
  type,
  ...rest
}, ref) {
  if (import.meta.env.DEV && variant === "icon" && !rest["aria-label"] && !rest["aria-labelledby"]) {
    console.warn("Button: icon buttons need an aria-label");
  }

  const isNativeButton = Tag === "button";
  const inactive = disabled || loading;
  const iconSize = size === "lg" ? 22 : size === "sm" ? 16 : 20;

  return (
    <Tag
      ref={ref}
      className={cx(
        "ui-btn",
        `ui-btn--${variant}`,
        size !== "md" && `ui-btn--${size}`,
        fullWidth && "ui-btn--full",
        className,
      )}
      {...(isNativeButton ? { type: type || "button", disabled: inactive } : { "aria-disabled": inactive || undefined })}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <span className="ui-btn__spinner" aria-hidden="true" /> : icon && <Icon name={icon} size={iconSize} />}
      {children}
      {!loading && iconEnd && <Icon name={iconEnd} size={iconSize} />}
    </Tag>
  );
});

export default Button;
