import { useState } from "react";
import "./SmartExpiryConfirmation.css";
import { isValidISODate } from "../utils/smartExpiry.js";
export default function SmartExpiryConfirmation({ retryLabel = "Re-read with AI", result, canReadAI, busy, onReadAI, onScanAgain, onConfirm, confirmedResult }) {
  const [manufacturing, setManufacturing] = useState(result.manufacturingDate || "");
  const [expiry, setExpiry] = useState(result.expiryDate || "");
  const [dateFormat, setDateFormat] = useState(result.dateFormat || null);
  const [checked, setChecked] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const valid = (!expiry || isValidISODate(expiry)) && (!manufacturing || isValidISODate(manufacturing)) &&
    (!manufacturing || !expiry || manufacturing < expiry);
  const edit = setter => event => { setter(event.target.value); setDateFormat(null); setChecked(false); setConfirmed(false); onConfirm(null); };
  const formatNames = { DMY: "Day / Month / Year", MDY: "Month / Day / Year", YMD: "Year / Month / Day", mixed: "Mixed formats" };
  const displayDate = value => {
    if (!isValidISODate(value)) return "Choose the date on the packaging";
    const [year, month, day] = value.split("-").map(Number);
    return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
      .format(new Date(Date.UTC(year, month - 1, day)));
  };
  const rawDates = [...new Set((result.candidates || []).map(candidate => candidate.raw))];
  return (
    <section className={"expiry-review" + (confirmed ? " expiry-review--confirmed" : "")} aria-label="Expiry date confirmation">
      <header className="expiry-review__header">
        <span className="expiry-review__icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
            <rect x="4" y="5" width="16" height="16" rx="3" />
            <path d="M8 3v4m8-4v4M4 11h16m-12 5 3 3 5-5" />
          </svg>
        </span>
        <div>
          <p className="expiry-review__eyebrow">PACKAGING DATES</p>
          <h3>{confirmed ? "Dates confirmed" : "Review your dates"}</h3>
        </div>
        <span className="expiry-review__badge">{confirmed ? "Confirmed" : "Review needed"}</span>
      </header>

      <p className="expiry-review__intro">Check the dates against your packaging. You can edit either date below.</p>
      {result.timedOut && <p className="expiry-review__notice" role="status">The scan timed out. Review any available dates or enter them manually.</p>}
      {result.conflict && <p className="expiry-review__notice" role="alert">The printed dates could not be matched consistently. Check both dates carefully.</p>}

      {rawDates.length > 0 && <div className="expiry-review__evidence">
        <span>Read from packaging</span>
        <div>{rawDates.map(raw => <code key={raw}>{raw}</code>)}</div>
      </div>}

      {result.pairOptions?.length > 1 && <fieldset className="expiry-review__formats">
        <legend>Which format is printed on your packaging?</legend>
        <div>
          {result.pairOptions.map((pair, index) => <button
            className="expiry-review__format" type="button" key={index} disabled={busy}
            aria-pressed={dateFormat === pair.format && manufacturing === pair.manufacturingDate && expiry === pair.expiryDate}
            onClick={() => {
              setManufacturing(pair.manufacturingDate); setExpiry(pair.expiryDate);
              setDateFormat(pair.format); setChecked(false); setConfirmed(false); onConfirm(null);
            }}
          ><strong>{formatNames[pair.format] || pair.format}</strong>
            <span>{displayDate(pair.manufacturingDate)} &rarr; {displayDate(pair.expiryDate)}</span>
          </button>)}
        </div>
      </fieldset>}

      <div className="expiry-review__dates">
        <label className="expiry-review__date">
          <span>Manufacturing date <small>Optional</small></span>
          <input type="date" value={manufacturing} onChange={edit(setManufacturing)} disabled={busy} />
          <span className="expiry-review__date-caption">{manufacturing ? displayDate(manufacturing) : "Leave blank if not printed"}</span>
        </label>
        <label className="expiry-review__date expiry-review__date--expiry">
          <span>Expiry date <small>Optional</small></span>
          <input type="date" value={expiry} onChange={edit(setExpiry)} disabled={busy} />
          <span className="expiry-review__date-caption">{expiry ? displayDate(expiry) : "Leave blank if not printed"}</span>
        </label>
      </div>

      {!valid && <p className="expiry-review__notice" role="status">Enter valid calendar dates. When both dates are provided, expiry must be after manufacturing.</p>}
      {!result.pairOptions && result.candidates?.some(candidate => candidate.options.length > 1) &&
        <div className="expiry-review__notice">
          <p>Some dates have more than one possible reading:</p>
          <ul>{result.candidates.filter(candidate => candidate.options.length > 1).map((candidate, index) =>
            <li key={index}>{candidate.raw}: {candidate.options.map(displayDate).join(" or ")}</li>)}</ul>
        </div>}

      <details className="expiry-review__details">
        <summary>Scan details <span>{result.source === "manual" || !result.source ? "Manual entry" : "Gemini Vision AI"}</span></summary>
        <dl>
          {dateFormat && <div><dt>{result.pairOptions ? "Suggested format" : "Date format"}</dt><dd>{formatNames[dateFormat]}</dd></div>}
          <div><dt>Classification</dt><dd>{result.method || "Manual entry"}</dd></div>
          {result.reason && <div><dt>Scan note</dt><dd>{result.reason}</dd></div>}
        </dl>
      </details>

      <label className={"expiry-review__check" + (checked ? " expiry-review__check--checked" : "")}>
        <input type="checkbox" checked={checked} disabled={busy} onChange={event => {
          setChecked(event.target.checked); setConfirmed(false); onConfirm(null);
        }} />
        <span><strong>I have reviewed the dates</strong>
          <span>The entered dates match the packaging. Any unavailable dates have been left blank.</span>
        </span>
      </label>

      <div className="expiry-review__actions">
        <button className="expiry-review__button expiry-review__button--primary" type="button"
          disabled={busy || !valid || !checked} onClick={() => {
            onConfirm({ ...result, dateFormat, manufacturingDate: manufacturing || null, expiryDate: expiry || null, confirmed: true });
            setConfirmed(true);
          }}>{confirmed ? "Dates confirmed" : "Confirm dates"}<span aria-hidden="true">{confirmed ? "\u2713" : "\u2192"}</span></button>
        {canReadAI && <button className="expiry-review__button" type="button" disabled={busy} onClick={onReadAI}>{retryLabel}</button>}
        <button className="expiry-review__button expiry-review__button--quiet" type="button" disabled={busy} onClick={onScanAgain}>Scan again</button>
      </div>
      {confirmed && <p className="expiry-review__success" role="status">
        <span aria-hidden="true">&#10003;</span> {expiry
          ? <>Expiry confirmed for <strong>{displayDate(confirmedResult?.expiryDate || expiry)}</strong>.</>
          : manufacturing ? "Manufacturing date confirmed. No expiry date entered."
          : "Date review completed. No dates entered."}
      </p>}
    </section>
  );
}
