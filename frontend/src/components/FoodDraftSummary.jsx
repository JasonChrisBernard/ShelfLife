import {
  getFoodDraftWorkflow,
} from "../utils/foodDraftWorkflow.js";

import "./FoodDraftSummary.css";
import { Icon } from "./ui";
import { buildFoodRegistration } from "../utils/foodRegistration.js";

const MODES = [
  {
    id: "product",
    icon: "package",
    label: "Product",
  },
  {
    id: "expiry",
    icon: "calendar",
    label: "Expiry",
  },
  {
    id: "barcode",
    icon: "barcode",
    label: "Barcode",
  },
];

const DETAILS = [
  ["productName", "Food name"],
  ["foodType", "Food type"],
  ["brand", "Brand"],
  ["category", "Category"],
  ["barcode", "Barcode"],
  ["packageSize", "Package size"],
  ["weight", "Weight / amount"],
  ["measurementUnit", "Measurement unit"],
  ["manufacturingDate", "Manufacturing date"],
  ["expiryDate", "Expiry date"],
  ["quantity", "Quantity"],
  ["storageLocation", "Storage location"],
];

export default function FoodDraftSummary({
  draft,
  selectedMode,
  onSelectMode,
  onNewFood,
  onEditDraft,
  canContinue = true,
  hasPendingScan = false,
  onRegister,
  registering = false,
  registrationError = "",
  retryRegistration = false,
}) {
  const workflow =
    getFoodDraftWorkflow(draft);

  const { values, sources } =
    workflow.merged;
  let validationMessage = "";
  try { buildFoodRegistration(draft); } catch (error) { validationMessage = error.message; }
  const recognitionSources = [...new Set([draft.product?.source, draft.barcode?.source, draft.expiry?.source, draft.linkedBarcode?.source].filter(Boolean))];

  const nextMode = MODES.find(
    mode => mode.id === workflow.nextMode
  );

  return (
    <section
      className="food-draft"
      aria-label="Shared food draft"
    >
      <header className="food-draft__header">
        <div>
          <span className="food-draft__eyebrow">
            SMART FOOD REGISTRATION
          </span>

          <h2>
            {values.productName || "New Food"}
          </h2>

          <p>
            {workflow.hasIdentity
              ? "Food identified"
              : "Food identification pending"}
          </p>
        </div>

        <span className="food-draft__count">
          {workflow.confirmedCount} scanned
        </span>
      </header>

      {/* SUGGESTED NEXT STEP */}

      <div className="food-draft__recommendation">
        <span className="food-draft__eyebrow">
          SUGGESTED NEXT STEP
        </span>

        <p aria-live="polite">
          {workflow.message}
        </p>

        {nextMode && (
          <button
            type="button"
            className="food-draft__next"
            disabled={
              !canContinue ||
              selectedMode === nextMode.id
            }
            onClick={() =>
              onSelectMode(nextMode.id)
            }
          >
            {selectedMode === nextMode.id
              ? `${nextMode.label} Scanner Selected`
              : `Open ${nextMode.label} Scanner`}
          </button>
        )}
      </div>

      {/* SCANNER NAVIGATION */}

      <div className="food-draft__modes">
        {MODES.map(mode => {
          const step = workflow.steps[mode.id];

          const complete =
            step.status === "confirmed";

          return (
            <button
              key={mode.id}
              type="button"
              className={[
                "food-draft__mode",

                complete
                  ? "food-draft__mode--complete"
                  : "",

                selectedMode === mode.id
                  ? "food-draft__mode--selected"
                  : "",
              ].join(" ")}

              aria-pressed={
                selectedMode === mode.id
              }

              disabled={
                !canContinue ||
                selectedMode === mode.id
              }

              onClick={() =>
                onSelectMode(mode.id)
              }
            >
              <strong aria-hidden="true">
                <Icon name={complete ? "check" : mode.icon} size={22} />
              </strong>

              <span>{mode.label}</span>

              <small>{step.label}</small>
            </button>
          );
        })}
      </div>

      {/* CONFLICT DETECTION */}

      {workflow.conflicts.length > 0 && (
        <div
          className="food-draft__recommended"
          role="status"
        >
          <strong>
            {workflow.conflicts.length} detail(s)
            require review
          </strong>

          <p>
            Open Edit Food Details to resolve
            conflicting scanner information.
          </p>
        </div>
      )}

      {/* MISSING FIELDS */}

      {workflow.missingRequired.length > 0 && (
        <div className="food-draft__missing">
          <strong>Missing information</strong>

          <p>
            {workflow.missingRequired.join(", ")}
          </p>
        </div>
      )}

      {workflow.missingRecommended.length > 0 && (
        <div className="food-draft__recommended">
          <strong>Recommended information</strong>

          <p>
            {workflow.missingRecommended.join(", ")}
          </p>
        </div>
      )}

      {workflow.missingOptional.length > 0 && (
        <details className="food-draft__optional">
          <summary>Optional information</summary>

          <ul>
            {workflow.missingOptional.map(field => (
              <li key={field}>{field}</li>
            ))}
          </ul>
        </details>
      )}

      {/* MERGED FOOD INFORMATION */}

      <dl className="food-draft__details">
        {DETAILS.map(([field, label]) => (
          <div key={field}>
            <dt>{label}</dt>

            <dd>
              {sources[field] === "Unresolved"
                ? "Review required"
                : values[field] ?? "Not specified"}

              {sources[field] === "Manual review" && (
                <small
                  style={{
                    display: "block",
                    marginTop: "4px",
                    color: "#86efac",
                    fontSize: "10px",
                  }}
                >
                  Manually reviewed
                </small>
              )}
            </dd>
          </div>
        ))}
      </dl>
      <p>Recognition source: {recognitionSources.join(", ") || "Manual Entry"}</p>

      {hasPendingScan && (
        <p className="food-draft__notice">
          You have an unconfirmed scan.
          Confirm it before switching if
          you want to keep its information.
        </p>
      )}

      <button
        type="button"
        className="food-draft__next"
        disabled={!canContinue}
        onClick={onEditDraft}
      >
        Edit Food Details
      </button>

      <button
        type="button"
        className="food-draft__reset"
        disabled={!canContinue}
        onClick={onNewFood}
      >
        Start New Food
      </button>

      {onRegister && <div className="food-draft__registration">
        <p>Review the details above. Adding food saves this batch to your pantry and saves or reuses its product catalogue entry.</p>
        {validationMessage && <p role="status">{validationMessage}</p>}
        {registrationError && <p role="alert">{registrationError}</p>}
        {retryRegistration && <p>Retry this registration before editing or starting another food. This prevents duplicate batches if the previous response was lost.</p>}
        <button type="button" className="food-draft__next" onClick={onRegister}
          disabled={registering || (!retryRegistration && (!canContinue || hasPendingScan || Boolean(validationMessage)))}>
          {registering ? "Adding Food…" : retryRegistration ? "Retry Registration" : "Confirm & Add Food"}
        </button>
      </div>}
      <p className="food-draft__notice">This draft is saved to your pantry only after Confirm &amp; Add Food succeeds.</p>
    </section>
  );
}
