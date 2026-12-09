import { useEffect, useId, useRef, useState } from "react";
import { cleanCatalogueBarcode, lookupCatalogueProduct } from "../services/productCatalogueService.js";
import { friendlyScanError } from "../utils/camera/scannerExperience.js";
import "./CatalogueBarcodeConfirmation.css";

const emptyDetails = () => ({ productName: "", brand: "", category: "", packageSize: "" });
export default function CatalogueBarcodeConfirmation({ streamlined = false, barcodeResult, onScanAgain, onConfirm, onInvalidate, onReadAI, confirmedProduct, initialQuantity = 1, onBusyChange, onUseProductScanner }) {
  const [barcode, setBarcode] = useState(barcodeResult.barcode || "");
  const [product, setProduct] = useState(barcodeResult.lookup?.product || null);
  const [status, setStatus] = useState(barcodeResult.lookup ? (barcodeResult.lookup.product ? "found" : barcodeResult.lookup.status) : "idle");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState(barcodeResult.lookup?.error || "");
  const [warnings, setWarnings] = useState(barcodeResult.lookup?.warnings || []);
  const [editing, setEditing] = useState(Boolean(barcodeResult.lookup && !barcodeResult.lookup.product));
  const [draft, setDraft] = useState(emptyDetails);
  const [independent, setIndependent] = useState(false);
  const [checked, setChecked] = useState(false);
  const [quantity, setQuantity] = useState(() => String(initialQuantity));
  const quantityId = useId();
  const quantityValue = quantity.trim() === "" ? 1 : Number(quantity);
  const quantityValid = quantity.trim() === "" ||
    (/^\d+$/.test(quantity) && Number.isSafeInteger(quantityValue) && quantityValue >= 1);
  const quantityDisabled = Boolean(busy) || (Boolean(confirmedProduct) && !editing);
  const requestRef = useRef(null);

  useEffect(() => {
    const pause = () => {
      if (!document.hidden || !requestRef.current) return;
      requestRef.current.abort(); requestRef.current = null;
      setBusy(""); onBusyChange?.(false);
      setStatus("unavailable"); setError("Lookup paused. Retry when you are ready.");
    };
    document.addEventListener("visibilitychange", pause);
    return () => document.removeEventListener("visibilitychange", pause);
  }, [onBusyChange]);

  useEffect(() => () => {
    if (requestRef.current) {
      requestRef.current.abort();
      requestRef.current = null;
      onBusyChange?.(false);
    }
  }, [onBusyChange]);
  const invalidate = () => { onInvalidate?.(); setChecked(false); };
  const changeQuantity = value => {
    setQuantity(String(value));
    setError("");
    onInvalidate?.();
  };
  const openEditor = () => {
    try { cleanCatalogueBarcode(barcode); }
    catch (failure) { setError(failure.message); return; }
    invalidate();
    // Keep known values in the customer editor; final registration retains the original source.
    setDraft((streamlined ? Boolean(product) : product?.source === "MongoDB catalogue") ? {
      productName: product.productName, brand: product.brand, category: product.category, packageSize: product.packageSize,
    } : emptyDetails());
    setIndependent(false); setEditing(true); setError("");
  };

  const run = async (kind, operation) => {
    if (requestRef.current) return;
    const controller = new AbortController();
    requestRef.current = controller;
    onBusyChange?.(true);
    setBusy(kind); setError(""); invalidate();
    try {
      const result = await operation(controller.signal);
      if (controller.signal.aborted || requestRef.current !== controller) return;
      setProduct(result.product);
      setStatus(result.product ? "found" : result.status);
      setWarnings(result.warnings || []);
      setEditing(!result.product);
      setDraft(emptyDetails());
      setIndependent(false);
    } catch (failure) {
      if (!controller.signal.aborted && requestRef.current === controller) {
        setError(friendlyScanError(failure, "barcode"));
        if (kind === "lookup") { setStatus("unavailable"); setEditing(true); }
      }
    } finally {
      if (requestRef.current === controller) { requestRef.current = null; setBusy(""); onBusyChange?.(false); }
    }
  };
  const lookup = event => {
    event?.preventDefault();
    try { cleanCatalogueBarcode(barcode); }
    catch (failure) { setError(failure.message); return; }
    setProduct(null); setEditing(false); setWarnings([]); setDraft(emptyDetails()); setIndependent(false);
    return run("lookup", signal => lookupCatalogueProduct(barcode, { signal }));
  };
  const save = event => {
    event.preventDefault();
    if (!quantityValid) { setError("Quantity must be a positive whole number."); return; }
    if (!independent || !draft.productName.trim()) return;
    try {
      cleanCatalogueBarcode(barcode);
      setProduct({ ...draft, productName: draft.productName.trim(), foodType: "packaged", source: streamlined ? product?.source || "Manual Entry" : "Manual Entry" });
      setStatus("found"); setEditing(false); setChecked(false); setError("");
    } catch (failure) { setError(failure.message); }
  };
  const confirm = () => {
    if (!product || !checked || busy || editing || confirmedProduct) return;
    if (!quantityValid) { setError("Quantity must be a positive whole number."); return; }
    setQuantity(String(quantityValue));
    onConfirm({ ...product, barcode: cleanCatalogueBarcode(barcode), foodType: "packaged", quantity: quantityValue, confirmed: true });
  };

  const useProductScanner = () => {
    if (busy || status !== "unknown" || !onUseProductScanner) return;
    if (!quantityValid) { setError("Quantity must be a positive whole number."); return; }
    try {
      onUseProductScanner({ barcode: cleanCatalogueBarcode(barcode), quantity: quantityValue });
    } catch (failure) { setError(failure.message); }
  };

  const quantityControl = <div className="catalogue-card__quantity">
    <dt><label htmlFor={quantityId}>Quantity <small>Optional</small></label></dt>
    <dd>
      <div className="catalogue-card__quantity-control">
        <button type="button" aria-label="Decrease quantity" disabled={quantityDisabled || !quantityValid || quantityValue <= 1}
          onClick={() => changeQuantity(Math.max(1, quantityValue - 1))}>−</button>
        <input id={quantityId} type="text" inputMode="numeric" value={quantity} placeholder="1"
          aria-invalid={!quantityValid} aria-describedby={`${quantityId}-help${quantityValid ? "" : ` ${quantityId}-error`}`}
          disabled={quantityDisabled} onChange={event => changeQuantity(event.target.value)}
          onBlur={() => { if (quantity.trim() === "") setQuantity("1"); }} />
        <button type="button" aria-label="Increase quantity" disabled={quantityDisabled || !quantityValid || quantityValue >= Number.MAX_SAFE_INTEGER}
          onClick={() => changeQuantity(quantityValue + 1)}>+</button>
      </div>
      <small id={`${quantityId}-help`} className="catalogue-card__quantity-help">Number of packages</small>
      {!quantityValid && <small id={`${quantityId}-error`} className="catalogue-card__quantity-error" role="alert">Enter a positive whole number.</small>}
    </dd>
  </div>;

  return <section className={`catalogue-card ${status === "found" ? "catalogue-card--found" : ""}`} aria-label="Barcode product catalogue" aria-busy={Boolean(busy)}>
    <header><span className="catalogue-card__eyebrow">BARCODE SCANNER</span>
      <h2>{confirmedProduct ? "Product Confirmed" : busy === "lookup" ? "Finding Product…" : status === "found" ? "Product Found" : status === "unknown" ? "Unknown Product" : status === "unavailable" ? "Lookup Unavailable" : "Check Your Barcode"}</h2>
      <p>{status === "unknown" ? "Enter the product details or identify it with Gemini. Your catalogue is saved when you add the food." : status === "unavailable" ? "Retry the lookup or enter the product details from its packaging." : "Check the barcode number against the packaging before continuing."}</p>
    </header>
    <form className="catalogue-card__lookup" onSubmit={lookup}>
      <label>Barcode number<input type="text" inputMode="numeric" maxLength={14} required value={barcode} disabled={Boolean(busy)}
        onChange={event => { setBarcode(event.target.value.replace(/\D/g, "")); setQuantity(String(initialQuantity)); setProduct(null); setStatus("idle"); setEditing(false); setDraft(emptyDetails()); setIndependent(false); setError(""); setWarnings([]); invalidate(); }} /></label>
      <button type="submit" disabled={Boolean(busy)}>{busy === "lookup" ? "Looking up…" : (streamlined ? "Retry Lookup" : "Confirm & Find Product")}</button>
    </form>
    <div aria-live="polite">
      {error && <p className="catalogue-card__error" role="alert">{error}</p>}
      {warnings.map(message => <p className="catalogue-card__notice" key={message}>{message}</p>)}
    </div>
    {product && <>
      <h3 className="catalogue-card__name">{product.productName}</h3>
      <dl className="catalogue-card__details">
        <div><dt>Brand</dt><dd>{product.brand || "Not listed"}</dd></div>
        <div><dt>Category</dt><dd>{product.category || "Not listed"}</dd></div>
        <div><dt>Package size</dt><dd>{product.packageSize || "Not listed"}</dd></div>
        <div><dt>Food type</dt><dd>Packaged</dd></div>
        <div><dt>Source</dt><dd>{product.source}</dd></div>
        {quantityControl}
      </dl>
      {product.source === "Open Food Facts" && <p className="catalogue-card__attribution">Data from <a href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer">Open Food Facts</a> contributors — <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noreferrer">Open Database License</a>.</p>}
      {product.source === "UPCitemdb" && <p className="catalogue-card__attribution">Suggestion from <a href="https://www.upcitemdb.com" target="_blank" rel="noreferrer">UPCitemdb</a>. Check it against the packaging.</p>}
      {!editing && <label className="catalogue-card__check"><input type="checkbox" checked={checked} disabled={Boolean(busy)} onChange={event => { setChecked(event.target.checked); onInvalidate?.(); }} />This is a food product and the details match the packaging.</label>}
    </>}
    {status === "unknown" && onUseProductScanner && <div className="catalogue-card__notice">
      <p>Scan the front of the packaging to identify this food with Gemini, or enter its details below.</p>
      <button type="button" className="catalogue-card__primary" onClick={useProductScanner}
        disabled={Boolean(busy) || !quantityValid}>Scan Product with Gemini</button>
    </div>}
    {editing && <form className="catalogue-card__editor" onSubmit={save}>
      <h3>{(streamlined ? Boolean(product) : product?.source === "MongoDB catalogue") ? "Correct Product Details" : "Register Your Product"}</h3>
      <p>Enter the details printed on your packaging. Confirm &amp; Add Food saves them to your account after final review.</p>
      <fieldset disabled={Boolean(busy)}>
        <legend className="catalogue-card__sr-only">Product details</legend>
        {[["productName", "Product name", 200], ["brand", "Brand (optional)", 120], ["category", "Category (optional)", 200], ["packageSize", "Package size (optional)", 80]].map(([field, label, maxLength]) =>
          <label key={field}>{label}<input value={draft[field] || ""} maxLength={maxLength} required={field === "productName"}
            placeholder={field === "packageSize" ? "e.g. 200 g" : ""}
            onChange={event => { setDraft(current => ({ ...current, [field]: event.target.value })); setIndependent(false); invalidate(); }} /></label>)}
      </fieldset>
      {!product && <dl className="catalogue-card__quantity-registration">{quantityControl}</dl>}
      <label className="catalogue-card__check"><input type="checkbox" checked={independent} required disabled={Boolean(busy)} onChange={event => setIndependent(event.target.checked)} />I entered these food details from the packaging.</label>
      <div className="catalogue-card__actions"><button className="catalogue-card__primary" type="submit" disabled={Boolean(busy) || !independent || !draft.productName.trim() || !quantityValid}>Use These Details</button>
        {product && <button type="button" disabled={Boolean(busy)} onClick={() => setEditing(false)}>Cancel Edit</button>}</div>
    </form>}
    {confirmedProduct && <p className="catalogue-card__success" role="status">✓ Product confirmed for this scan.</p>}
    <div className="catalogue-card__actions">
      {product && !editing && <button type="button" className="catalogue-card__primary" onClick={confirm} disabled={Boolean(busy) || !checked || Boolean(confirmedProduct) || !quantityValid}>{confirmedProduct ? "Confirmed" : "Confirm Product"}</button>}
      {!editing && <button type="button" onClick={openEditor} disabled={Boolean(busy)}>{product ? "Register / Correct Details" : "Register Manually"}</button>}
      {onReadAI && <button type="button" disabled={Boolean(busy)} onClick={() => { invalidate(); onReadAI(); }}>Re-read with AI</button>}
      <button type="button" onClick={onScanAgain} disabled={Boolean(busy)}>Scan Again</button>
    </div>
  </section>;
}
