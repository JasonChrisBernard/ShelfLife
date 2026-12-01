import { useState } from "react";
import { createProductDraft, confirmProductDraft, FOOD_CATEGORIES, STORAGE_OPTIONS } from "../utils/productDraft.js";
import "./SmartProductConfirmation.css";

export default function SmartProductConfirmation({ result, busy = false, confirmedResult, onConfirm, onInvalidate, onReadAI, onScanAgain }) {
  const [draft, setDraft] = useState(() => createProductDraft(result));
  const [editing, setEditing] = useState(result.status === "review");
  const [manual, setManual] = useState(false);
  const [error, setError] = useState("");
  const nonFood = result.status === "non-food" && !manual;
  const recognized = result.recognized === true && !manual;
  const confirmed = Boolean(confirmedResult);

  const change = (field, value) => {
    // Preserve spaces while typing; normalize only when confirming.
    setDraft(current => ({ ...current, [field]: value,
      ...(field === "foodType" && value !== "packaged" ? { brand: "" } : {}) }));
    setError("");
    onInvalidate?.();
  };
  const edit = () => { setEditing(true); onInvalidate?.(); };
  const confirm = event => {
    event.preventDefault();
    try {
      const value = confirmProductDraft(draft);
      setDraft(value);
      onConfirm(value);
      setEditing(false);
      setError("");
    } catch (failure) { setError(failure.message); setEditing(true); }
  };

  return (
    <section className={`product-review ${nonFood || (!recognized && !confirmed) ? "product-review--uncertain" : ""}`} aria-label="Food recognition result">
      <header className="product-review__header">
        <span className="product-review__icon" aria-hidden="true">{confirmed || recognized ? "✓" : "?"}</span>
        <div>
          <span className="product-review__eyebrow">PRODUCT SCANNER</span>
          <h2>{confirmed ? "Food Confirmed" : nonFood ? "No Food Detected" : recognized ? "Food Recognized" : "Review Food"}</h2>
          <p>{confirmed ? "Your food details are ready for the next step." : nonFood ? "Please point your camera at a food item." : recognized ? "Check the details below before confirming." : "Choose a possible match or enter the food details."}</p>
        </div>
      </header>
      {result.notes && !confirmed && <p className="product-review__note">{result.notes}</p>}
      {!nonFood && <form onSubmit={confirm}>
        {!recognized && result.alternatives?.length > 0 && <div className="product-review__suggestions">
          <span>Possible matches</span>
          <div>{result.alternatives.map(name => <button key={name} type="button" disabled={busy} aria-pressed={draft.productName === name}
            onClick={() => { change("productName", name); setEditing(true); }}>{name}</button>)}</div>
        </div>}
        <fieldset disabled={busy} className="product-review__fields">
          <legend className="product-review__sr-only">Food details</legend>
          <label className="product-review__name">Food name
            {editing ? <input required maxLength={200} value={draft.productName} onChange={event => change("productName", event.target.value)} placeholder="e.g. Apple" /> : <strong>{draft.productName || "Not identified"}</strong>}
          </label>
          <label>Food type
            {editing ? <select value={draft.foodType} onChange={event => change("foodType", event.target.value)} required>
              <option value="unknown" disabled>Choose a food type</option><option value="packaged">Packaged</option><option value="unpackaged">Unpackaged</option>
            </select> : <strong>{draft.foodType === "packaged" ? "Packaged" : draft.foodType === "unpackaged" ? "Unpackaged" : "Not established"}</strong>}
          </label>
          <label>Category
            {editing ? <select value={draft.category} onChange={event => change("category", event.target.value)}>{FOOD_CATEGORIES.map(item => <option key={item}>{item}</option>)}</select> : <strong>{draft.category}</strong>}
          </label>
          <label>Brand {draft.foodType === "packaged" && editing ? <input maxLength={200} value={draft.brand} placeholder="Optional" onChange={event => change("brand", event.target.value)} /> : <strong>{draft.foodType === "unpackaged" ? "Not applicable" : draft.brand || "Not identified"}</strong>}</label>
          <label>Quantity <span className="product-review__optional">optional</span>
            <input maxLength={80} value={draft.quantity} placeholder="Enter manually, e.g. 3 apples" onChange={event => change("quantity", event.target.value)} />
          </label>
          <label>Suggested storage
            {editing ? <select value={draft.suggestedStorage} onChange={event => change("suggestedStorage", event.target.value)}>{STORAGE_OPTIONS.map(item => <option key={item}>{item}</option>)}</select> : <strong>{draft.suggestedStorage}</strong>}
          </label>
          <div className="product-review__source">Source<strong>{draft.source === "manual" ? "Manual entry" : draft.source}</strong></div>
        </fieldset>
        {error && <p className="product-review__error" role="alert">{error}</p>}
        {confirmed && <p className="product-review__success" role="status">✓ Details confirmed for this scan.</p>}
        <div className="product-review__actions">
          <button className="product-review__primary" type="submit" disabled={busy || confirmed}>{confirmed ? "Confirmed" : "Confirm Food"}</button>
          {!editing && <button type="button" onClick={edit} disabled={busy}>Edit Details</button>}
          <button type="button" onClick={onReadAI} disabled={busy}>Re-read with AI</button>
          <button type="button" onClick={onScanAgain} disabled={busy}>Scan Again</button>
        </div>
      </form>}
      {nonFood && <div className="product-review__actions">
        <button type="button" className="product-review__primary" onClick={onScanAgain} disabled={busy}>Scan Again</button>
        <button type="button" disabled={busy} onClick={() => { setManual(true); setDraft(createProductDraft()); setEditing(true); onInvalidate?.(); }}>Enter Manually</button>
        <button type="button" onClick={onReadAI} disabled={busy}>Re-read with AI</button>
      </div>}
    </section>
  );
}
