import { Icon } from "../ui";

/** Percentage change vs the previous 30 days. Renders nothing unless it was calculated from earlier records. */
function TrendPill({ changePercent, previous, goodWhen }) {
  if (changePercent === null || changePercent === undefined || previous <= 0) return null;
  const direction = changePercent > 0 ? "up" : changePercent < 0 ? "down" : "flat";
  const good = direction === "flat" ? null : (direction === "up") === (goodWhen === "up");
  const text = direction === "flat" ? "No change" : `${Math.abs(changePercent)}% ${direction === "up" ? "more" : "less"}`;

  return (
    <span className={`dash-trend${good === true ? " dash-trend--good" : good === false ? " dash-trend--bad" : ""}`}>
      <Icon name={direction === "down" ? "arrow-down" : "arrow-up"} size={14} />
      {text} than previous 30 days
    </span>
  );
}

export default TrendPill;
