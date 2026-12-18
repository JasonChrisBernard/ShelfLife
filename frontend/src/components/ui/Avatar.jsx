import { cx } from "./cx";

function initials(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

/** Initials avatar (the app stores no profile photos). `src` is optional. size: "sm" | "md" | "lg" */
function Avatar({ name, src, size = "md", className }) {
  return (
    <span className={cx("ui-avatar", size !== "md" && `ui-avatar--${size}`, className)} role="img" aria-label={name || "User"}>
      {src ? <img src={src} alt="" /> : initials(name)}
    </span>
  );
}

export default Avatar;
