import { useState } from "react";
import { Button, Countdown, ExpiryPill, FoodArt, Icon, Modal, cx } from "../ui";
import EditFoodForm from "../EditFoodForm";
import FoodActionModal from "../FoodActionModal";
import FoodDetails from "../pantry/FoodDetails";
import { describeDays } from "../../utils/dashboardData";
import { categoryKeyOf, categoryLabel } from "../../utils/pantryData";

const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : null;

/**
 * One food to use, in priority order. The countdown, status, full days-remaining text and the actual expiry date are
 * always visible. Consumed, Wasted and Edit reuse the existing dialogs and handlers; no action runs without the dialog.
 */
function PriorityCard({ food, rank, index = 0, onUpdateFood, onFoodAction }) {
  const [isEditing, setIsEditing] = useState(false);
  const [actionModal, setActionModal] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [editError, setEditError] = useState("");

  const handleUpdate = async (id, updatedFood) => {
    setEditError("");
    const result = await onUpdateFood(id, updatedFood);
    if (typeof result === "string") setEditError(result);
    else if (result === false) setEditError("Something went wrong. Please try again.");
    else setIsEditing(false);
  };

  const detailsId = `priority-details-${food._id}`;
  const category = String(food.category ?? "").trim();
  const storage = String(food.storageLocation ?? "").trim();
  const expiry = formatDate(food.expiryDate);

  return (
    <article
      className="priority-card"
      data-status={String(food.expiryStatus || "").toLowerCase().replace(/\s+/g, "-")}
      style={{ "--i": Math.min(index, 12) }}
    >
      <div className="priority-card__top">
        <FoodArt category={food.category} name={food.name} size={56} className="priority-card__art" />
        <div className="priority-card__title">
          <p className="priority-card__rank">Priority {rank}</p>
          <h3 className="priority-card__name">{food.name}</h3>
          {food.brand && <p className="priority-card__brand">{food.brand}</p>}
        </div>
      </div>

      <div className="priority-card__expiry">
        <Countdown daysRemaining={food.daysRemaining} />
        <div className="priority-card__expiry-text">
          <ExpiryPill status={food.expiryStatus} />
          <p className="priority-card__days">{describeDays(food.daysRemaining)}</p>
          {expiry && (
            <p className="priority-card__date">
              <Icon name="calendar" size={14} />
              {expiry}
            </p>
          )}
        </div>
      </div>

      <ul className="food-card__chips" aria-label={`Summary for ${food.name}`}>
        <li className="food-card__chip">
          <Icon name="package" size={14} />
          Qty {food.quantity}
        </li>
        <li className="food-card__chip">
          <Icon name="box" size={14} />
          {storage || "No location"}
        </li>
        <li className="food-card__chip">
          <Icon name="leaf" size={14} />
          {category || categoryLabel(categoryKeyOf(food))}
        </li>
      </ul>

      <div className="priority-card__actions">
        <div className="priority-card__primary">
          <Button size="sm" variant="secondary" icon="check-circle" className="priority-card__use" onClick={() => setActionModal("CONSUMED")}>
            Consumed
          </Button>
          <Button size="sm" variant="secondary" icon="trash" className="priority-card__waste" onClick={() => setActionModal("WASTED")}>
            Wasted
          </Button>
        </div>
        <div className="priority-card__secondary">
          <button
            type="button"
            className="food-card__toggle"
            aria-expanded={detailsOpen}
            aria-controls={detailsId}
            onClick={() => setDetailsOpen((open) => !open)}
          >
            {detailsOpen ? "Hide details" : "Show details"}
            <Icon name={detailsOpen ? "chevron-up" : "chevron-down"} size={16} />
          </button>
          <Button size="sm" variant="icon" icon="pencil" aria-label={`Edit ${food.name}`} title="Edit" onClick={() => setIsEditing(true)} />
        </div>
      </div>

      <FoodDetails food={food} id={detailsId} hidden={!detailsOpen} className={cx("priority-card__details")} />

      {isEditing && (
        <Modal open size="md" title={`Edit ${food.name}`} onClose={() => setIsEditing(false)}>
          <div className="food-form">
            {editError && (
              <p className="form-error" role="alert">
                {editError}
              </p>
            )}
            <EditFoodForm food={food} onUpdateFood={handleUpdate} onCancel={() => setIsEditing(false)} />
          </div>
        </Modal>
      )}

      {actionModal && <FoodActionModal food={food} action={actionModal} onConfirm={onFoodAction} onClose={() => setActionModal(null)} />}
    </article>
  );
}

export default PriorityCard;
