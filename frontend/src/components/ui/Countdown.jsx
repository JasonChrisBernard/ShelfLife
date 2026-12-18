import { countdownParts } from "../../utils/useFirstData";
import { cx } from "./cx";

/**
 * Compact countdown tile built from the backend's daysRemaining (never recalculated here).
 * It is decorative: the same information is always written out next to it ("Expires in 2 days"),
 * so the tile is hidden from assistive technology and colour is never the only signal.
 */
function Countdown({ daysRemaining, className }) {
  const parts = countdownParts(daysRemaining);
  if (!parts) return null;

  return (
    <div className={cx("ui-countdown", parts.unit === "" && "ui-countdown--today", className)} aria-hidden="true">
      <span className="ui-countdown__value">{parts.value}</span>
      {parts.unit && <span className="ui-countdown__unit">{parts.unit}</span>}
    </div>
  );
}

export default Countdown;
