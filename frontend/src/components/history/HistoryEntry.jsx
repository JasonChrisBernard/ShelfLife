import { useState } from "react";
import { FoodArt, Icon } from "../ui";

const dateText = (value) => (value ? new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "");
const timeText = (value) => (value ? new Date(value).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }) : "");

/** The extra product fields saved with the record, when it has them. */
function detailRows(snapshot = {}) {
  return [
    ["Brand", snapshot.brand],
    ["Package size", snapshot.packageSize],
    ["Stored in", snapshot.storageLocation],
    ["Expiry date", dateText(snapshot.expiryDate)],
    ["Manufactured", dateText(snapshot.manufacturingDate)],
    ["Barcode", snapshot.barcode],
  ].filter(([, value]) => value);
}

/** One history record on the timeline. Read only: history cannot be edited or undone. */
function HistoryEntry({ record, index = 0 }) {
  const [open, setOpen] = useState(false);
  const consumed = record.action === "CONSUMED";
  const snapshot = record.foodSnapshot ?? {};
  const category = String(record.category ?? "").trim();
  const rows = detailRows(record.foodSnapshot ?? undefined);
  const detailsId = `history-details-${record._id}`;
  const valid = !Number.isNaN(new Date(record.actionDate).getTime());

  return (
    <li className={`hx-entry hx-entry--${consumed ? "consumed" : "wasted"}`} style={{ "--i": Math.min(index, 12) }}>
      <span className="hx-entry__dot" aria-hidden="true">
        <Icon name={consumed ? "check" : "trash"} size={16} />
      </span>
      <article className="hx-card">
        <FoodArt category={record.category} name={record.foodName} size={48} className="hx-card__art" />
        <div className="hx-card__main">
          <h4 className="hx-card__name">{record.foodName}</h4>
          <p className="hx-card__facts">
            <span className="hx-badge">
              <Icon name={consumed ? "check-circle" : "trash"} size={14} />
              {consumed ? "Consumed" : "Wasted"}
            </span>
            <span className="hx-chip">
              Quantity: <strong>{record.quantity}</strong>
            </span>
            {category && <span className="hx-chip">Category: {category}</span>}
            {!consumed && record.wasteReason && (
              <span className="hx-chip hx-chip--reason">
                Reason: <strong>{record.wasteReason}</strong>
              </span>
            )}
            {snapshot.weight != null && (
              <span className="hx-chip">
                {snapshot.weight} {snapshot.measurementUnit} per item
              </span>
            )}
          </p>
          {rows.length > 0 && (
            <button type="button" className="hx-card__toggle" aria-expanded={open} aria-controls={detailsId} onClick={() => setOpen((value) => !value)}>
              {open ? "Hide details" : "Show details"}
              <span className="hx-sr-only"> for {record.foodName}</span>
              <Icon name={open ? "chevron-up" : "chevron-down"} size={16} />
            </button>
          )}
          {rows.length > 0 && (
            <dl className="hx-card__details" id={detailsId} hidden={!open}>
              {rows.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        {valid && (
          <time className="hx-card__time" dateTime={new Date(record.actionDate).toISOString()}>
            <span>{dateText(record.actionDate)}</span>
            <span>{timeText(record.actionDate)}</span>
          </time>
        )}
      </article>
    </li>
  );
}

export default HistoryEntry;
