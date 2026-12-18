import { FoodArt, Icon, cx } from "../ui";

const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** Foods ranked by units, with a proportional bar. */
export function RankList({ rows, tone }) {
  const max = Math.max(1, ...rows.map((row) => row.units));
  return (
    <ol className={cx("an-rank", tone === "waste" && "an-rank--waste")}>
      {rows.map((row, index) => (
        <li key={row.name}>
          <span className="an-rank__position">{index + 1}</span>
          <FoodArt category={row.category} name={row.name} size={40} />
          <div className="an-rank__body">
            <p className="an-rank__name">{row.name}</p>
            <span className="an-rank__track" aria-hidden="true">
              <span style={{ width: `${(row.units / max) * 100}%` }} />
            </span>
            <p className="an-rank__meta">
              {plural(row.units, "unit")} · {plural(row.records, "record")}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function RiskList({ rows }) {
  return (
    <ul className="an-risk">
      {rows.map((row) => (
        <li key={row.key}>
          <div className="an-risk__head">
            <span className="an-risk__name">{row.label}</span>
            <strong>{row.share}%</strong>
          </div>
          <span className="an-risk__track" aria-hidden="true">
            <span style={{ width: `${row.share}%` }} />
          </span>
          <p className="an-risk__meta">
            {row.atRisk} of {plural(row.dated, "dated record")} expired or expiring soon
          </p>
        </li>
      ))}
    </ul>
  );
}

export function InsightList({ insights }) {
  return (
    <ul className="an-insights">
      {insights.map((insight, index) => (
        <li key={insight.id} className={`an-insight an-insight--${insight.tone}`} style={{ "--i": index }}>
          <span className="an-insight__icon">
            <Icon name={insight.icon} size={20} />
          </span>
          <div>
            <p className="an-insight__title">{insight.title}</p>
            <p className="an-insight__text">{insight.text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Change against the previous equivalent period. `points` is used for the waste rate (percentage points). */
export function Delta({ current, previous, change, goodWhen, points = false }) {
  if (previous === null || previous === undefined || current === null) return null;
  const diff = current - previous;
  const direction = diff > 0 ? "up" : diff < 0 ? "down" : "flat";
  const good = direction === "flat" ? null : (direction === "up") === (goodWhen === "up");
  let text;
  if (direction === "flat") text = "No change from the previous period";
  else if (points) text = `${Math.abs(diff)} ${Math.abs(diff) === 1 ? "point" : "points"} ${diff > 0 ? "higher" : "lower"} than before`;
  else if (change === null) text = `Previous period: ${previous}`;
  else text = `${Math.abs(change)}% ${diff > 0 ? "more" : "less"} than before (${previous})`;
  return (
    <span className={cx("an-delta", good === true && "an-delta--good", good === false && "an-delta--bad")}>
      {direction !== "flat" && <Icon name={direction === "up" ? "arrow-up" : "arrow-down"} size={14} />}
      {text}
    </span>
  );
}
