import Badge from "./Badge";

// Presentation only. The expiry status itself is computed by the backend
// (see backend/src/utils/expiryUtils.js); this maps its labels to a look.
// Every state has an icon and a text label, so colour is never the only signal.
const STATUS_STYLES = {
  expired: { tone: "danger", icon: "alert", label: "Expired" },
  usesoon: { tone: "warning", icon: "hourglass", label: "Use soon" },
  expiringsoon: { tone: "warning", icon: "clock", label: "Expiring soon" },
  watch: { tone: "info", icon: "calendar", label: "Watch" },
  safe: { tone: "success", icon: "check-circle", label: "Safe" },
  notspecified: { tone: "neutral", icon: "calendar", label: "No expiry date" },
};

const ALIASES = { good: "safe", fresh: "safe", unknown: "notspecified", none: "notspecified" };

function normalise(status) {
  const key = String(status ?? "").toLowerCase().replace(/[\s_-]/g, "");
  return STATUS_STYLES[key] ? key : ALIASES[key] || "notspecified";
}

/**
 * status: "Expired" | "Use Soon" | "Expiring Soon" | "Watch" | "Safe" | "Not specified"
 * (case/spacing tolerant). Children replace the default label, e.g. "Expires tomorrow".
 */
function ExpiryPill({ status, size = "sm", className, children }) {
  const style = STATUS_STYLES[normalise(status)];

  return (
    <Badge tone={style.tone} icon={style.icon} size={size} className={className}>
      {children ?? style.label}
    </Badge>
  );
}

export default ExpiryPill;
