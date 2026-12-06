import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  getMergedFoodDraft,
  STORAGE_LOCATIONS,
} from "../utils/foodDraftEditing.js";

import "./FoodDraftEditor.css";
import { MEASUREMENT_UNITS } from "../utils/foodRegistration.js";

const FIELD_LABELS = {
  productName: "Food name",
  foodType: "Food type",
  brand: "Brand",
  category: "Category",
  barcode: "Barcode",
  packageSize: "Package size",
  manufacturingDate: "Manufacturing date",
  expiryDate: "Expiry date",
  storageLocation: "Storage location",
  quantity: "Quantity",
  weight: "Weight / amount (optional)",
};

export default function FoodDraftEditor({
  draft,
  onSave,
  onCancel,
  onRestore,
}) {
  const dialogRef = useRef(null);

  const [changes, setChanges] = useState({});
  const [error, setError] = useState("");

  const merged = getMergedFoodDraft(draft);

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog.showModal();

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  const getValue = field => {
    if (
      Object.prototype.hasOwnProperty.call(
        changes,
        field
      )
    ) {
      return changes[field] ?? "";
    }

    return merged.values[field] ?? "";
  };

  const change = (field, value) => {
    setChanges(current => ({
      ...current,
      [field]: value,
    }));

    setError("");
  };

  const quantityText = String(
    getValue("quantity")
  );

  const quantity = quantityText.trim() === ""
    ? 1
    : Number(quantityText);

  const quantityValid =
    (
      quantityText.trim() === "" ||
      /^\d+$/.test(quantityText)
    ) &&
    Number.isSafeInteger(quantity) &&
    quantity >= 1;

  const foodType = getValue("foodType");

  const handleSave = event => {
    event.preventDefault();

    try {
      onSave(changes);
    } catch (failure) {
      setError(failure.message);
    }
  };

  const handleCancel = () => {
    if (Object.keys(changes).length) {
      const discard = window.confirm(
        "Discard your unsaved changes?"
      );

      if (!discard) return;
    }

    onCancel();
  };

  const renderInput = (
    field,
    placeholder = "",
    type = "text"
  ) => (
    <label className="draft-editor__field">
      <span>{FIELD_LABELS[field]}</span>

      <input
        type={type}
        value={getValue(field)}
        placeholder={placeholder}
        maxLength={200}
        onChange={event =>
          change(field, event.target.value)
        }
      />

      {merged.sources[field] && (
        <small>
          {merged.sources[field]}
        </small>
      )}
    </label>
  );

  return (
    <dialog
      ref={dialogRef}
      className="draft-editor"
      aria-labelledby="draft-editor-title"
      onCancel={event => {
        event.preventDefault();
        handleCancel();
      }}
    >
      <form
        className="draft-editor__form"
        onSubmit={handleSave}
      >
        {/* HEADER */}

        <header className="draft-editor__header">
          <div>
            <span>FOOD REGISTRATION</span>

            <h2 id="draft-editor-title">
              Edit Food Details
            </h2>

            <p>
              Review scanned information or
              enter food details manually.
            </p>
          </div>

          <button
            type="button"
            onClick={handleCancel}
            aria-label="Close food editor"
          >
            ×
          </button>
        </header>

        {/* G17: CONFLICT RESOLUTION */}

        {merged.conflicts.length > 0 && (
          <section className="draft-editor__conflicts">
            <h3>Review conflicting information</h3>

            <p>
              Choose the correct information below
              or enter your own value.
            </p>

            {merged.conflicts.map((conflict, index) => (
              <div
                className="draft-editor__conflict"
                key={`${conflict.field}-${index}`}
              >
                <strong>
                  {FIELD_LABELS[conflict.field]}
                </strong>

                {conflict.reason && (
                  <p>{conflict.reason}</p>
                )}

                {conflict.options.map(option => (
                  <button
                    key={`${option.source}-${option.value}`}
                    type="button"
                    className={
                      getValue(conflict.field) ===
                      option.value
                        ? "draft-editor__choice selected"
                        : "draft-editor__choice"
                    }
                    aria-pressed={
                      getValue(conflict.field) ===
                      option.value
                    }
                    onClick={() =>
                      change(
                        conflict.field,
                        option.value
                      )
                    }
                  >
                    <small>{option.source}</small>

                    <strong>{option.value}</strong>
                  </button>
                ))}
              </div>
            ))}
          </section>
        )}

        {/* G11: PRODUCT INFORMATION */}

        <section className="draft-editor__section">
          <h3>Product Information</h3>

          {renderInput(
            "productName",
            "e.g. Digestive Biscuits"
          )}

          <label className="draft-editor__field">
            <span>Food type</span>

            <select
              value={foodType}
              onChange={event =>
                change(
                  "foodType",
                  event.target.value
                )
              }
            >
              <option value="">
                Choose food type
              </option>

              <option value="packaged">
                Packaged food
              </option>

              <option value="unpackaged">
                Unpackaged food
              </option>
            </select>
          </label>

          {renderInput("brand", "Optional brand")}

          {renderInput("category", "e.g. Snacks")}

          {renderInput("barcode", "Optional barcode")}

          {renderInput("packageSize", "e.g. 200 g")}
          {renderInput("weight", "e.g. 200 or 0.5")}
          <label className="draft-editor__field">
            <span>Measurement unit (optional)</span>
            <select value={getValue("measurementUnit")} onChange={event => change("measurementUnit", event.target.value)}>
              <option value="">No measurement</option>
              {MEASUREMENT_UNITS.map(unit => <option key={unit} value={unit}>{unit}</option>)}
            </select>
          </label>
          <p className="draft-editor__hint">Amount per item or package. Package size text is kept separately; no weight is inferred from it.</p>

          {foodType === "unpackaged" && (
            <p className="draft-editor__hint">
              Unpackaged food does not require
              a barcode. Clear any barcode that
              does not belong to this food.
            </p>
          )}
        </section>

        {/* G12 AND G14: OPTIONAL DATES */}

        <section className="draft-editor__section">
          <h3>Manufacturing & Expiry Dates</h3>

          <p className="draft-editor__hint">
            Both dates are optional. Only enter
            dates you know or have verified.
          </p>

          {renderInput(
            "manufacturingDate",
            "",
            "date"
          )}

          {renderInput(
            "expiryDate",
            "",
            "date"
          )}

          <button
            type="button"
            className="draft-editor__secondary"
            onClick={() => {
              setChanges(current => ({
                ...current,

                manufacturingDate: "",
                expiryDate: "",
              }));

              setError("");
            }}
          >
            No Dates Available
          </button>
        </section>

        {/* G15: QUANTITY */}

        <section className="draft-editor__section">
          <h3>Quantity</h3>

          <div className="draft-editor__quantity">
            <button
              type="button"
              aria-label="Decrease quantity"
              disabled={
                !quantityValid ||
                quantity <= 1
              }
              onClick={() =>
                change(
                  "quantity",
                  String(quantity - 1)
                )
              }
            >
              −
            </button>

            <input
              type="text"
              inputMode="numeric"
              aria-label="Food quantity"
              aria-invalid={!quantityValid}
              value={quantityText}
              placeholder="1"
              onChange={event =>
                change(
                  "quantity",
                  event.target.value
                )
              }
            />

            <button
              type="button"
              aria-label="Increase quantity"
              disabled={
                !quantityValid ||
                quantity >= Number.MAX_SAFE_INTEGER
              }
              onClick={() =>
                change(
                  "quantity",
                  String(quantity + 1)
                )
              }
            >
              +
            </button>
          </div>

          <p className="draft-editor__hint">
            Default quantity: 1.
            Enter the number of items or packages.
          </p>

          {!quantityValid && (
            <p className="draft-editor__error">
              Enter a positive whole number.
            </p>
          )}
        </section>

        {/* G16: STORAGE LOCATION */}

        <section className="draft-editor__section">
          <h3>Storage Location</h3>

          {merged.suggestedStorage &&
            merged.suggestedStorage !== "Unknown" && (
              <p className="draft-editor__suggestion">
                Suggested storage:{" "}
                {merged.suggestedStorage}
              </p>
            )}

          <div className="draft-editor__storage">
            {STORAGE_LOCATIONS.map(location => (
              <button
                key={location}
                type="button"
                aria-pressed={
                  getValue("storageLocation") ===
                  location
                }
                className={
                  getValue("storageLocation") === location
                    ? "selected"
                    : ""
                }
                onClick={() =>
                  change(
                    "storageLocation",
                    location
                  )
                }
              >
                {location}
              </button>
            ))}
          </div>

          <p className="draft-editor__hint">
            Select where you actually store
            the food. Follow the packaging's
            storage instructions.
          </p>
        </section>

        {/* ERRORS */}

        {error && (
          <p
            className="draft-editor__error"
            role="alert"
          >
            {error}
          </p>
        )}

        {/* ACTIONS */}

        <div className="draft-editor__actions">
          <button
            className="draft-editor__primary"
            type="submit"
            disabled={!quantityValid}
          >
            Save Food Details
          </button>

          <button
            className="draft-editor__secondary"
            type="button"
            onClick={handleCancel}
          >
            Cancel
          </button>

          {Object.keys(draft.edits || {}).length > 0 && (
            <button
              className="draft-editor__secondary"
              type="button"
              onClick={() => {
                const restore = window.confirm(
                  "Remove manual corrections and " +
                  "restore original scanner details? " +
                  "Your shared quantity will be preserved."
                );

                if (restore) onRestore();
              }}
            >
              Restore Scanner Details
            </button>
          )}
        </div>

        <p className="draft-editor__hint">
          Save your edits, then use Confirm &amp; Add Food to register the food.
        </p>
      </form>
    </dialog>
  );
}
