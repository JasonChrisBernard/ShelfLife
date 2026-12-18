import { StatTile } from "../ui";

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

/** Food records are counted first; units (summed quantities) are labelled as such underneath. Expired foods are never added in. */
function SummaryCards({ summary }) {
  const tile = (group) => (group.records > 0 ? `${plural(group.units, "unit", "units")} in total` : "None right now");

  return (
    <ul className="uf-summary" aria-label="Expiry overview">
      <li>
        <StatTile className="uf-stat uf-stat--use-soon" icon="hourglass" label="Use soon" value={summary.useSoon.records} unit={summary.useSoon.records === 1 ? "food" : "foods"} hint={tile(summary.useSoon)} />
      </li>
      <li>
        <StatTile className="uf-stat uf-stat--expiring-soon" icon="clock" label="Expiring soon" value={summary.expiringSoon.records} unit={summary.expiringSoon.records === 1 ? "food" : "foods"} hint={tile(summary.expiringSoon)} />
      </li>
      <li>
        <StatTile className="uf-stat uf-stat--attention" icon="bolt" label="Need attention" value={summary.attention.records} unit={summary.attention.records === 1 ? "food" : "foods"} hint="Use soon and expiring soon" />
      </li>
      <li>
        <StatTile
          className="uf-stat uf-stat--expired"
          tone="danger"
          icon="alert"
          label="Expired to review"
          value={summary.expired.records}
          unit={summary.expired.records === 1 ? "food" : "foods"}
          hint={summary.expired.records > 0 ? "Not part of Use First" : "None to review"}
        />
      </li>
    </ul>
  );
}

export default SummaryCards;
