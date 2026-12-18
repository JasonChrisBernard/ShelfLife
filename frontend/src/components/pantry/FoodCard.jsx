import { memo, useState } from "react";
import { Button, ExpiryPill, FoodArt, Icon, Modal, cx } from "../ui";
import EditFoodForm from "../EditFoodForm";
import FoodActionModal from "../FoodActionModal";
import ConfirmDialog from "./ConfirmDialog";
import FoodDetails from "./FoodDetails";
import MoreActions from "./MoreActions";
import { describeDays } from "../../utils/dashboardData";
import { categoryLabel, categoryKeyOf } from "../../utils/pantryData";

/**
 * One pantry food as a card (grid) or a compact row (list). All the information the old card showed is kept:
 * the essentials sit on the face, the rest in the expandable details (still part of the card).
 * Actions: Consumed, Wasted, Edit (visible), Delete via the overflow menu behind a confirmation.
 */
function FoodCard({ food, view = "grid", index = 0, onDeleteFood, onUpdateFood, onFoodAction }) {
  const [isEditing, setIsEditing] = useState(false);
  const [actionModal, setActionModal] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [editError, setEditError] = useState("");

  const handleUpdate = async (id, updatedFood) => {
    setEditError("");
    const result = await onUpdateFood(id, updatedFood);
    if (typeof result === "string") setEditError(result);
    else if (result === false) setEditError("Something went wrong. Please try again.");
    else setIsEditing(false);
  };

  const detailsId = `food-details-${food._id}`;
  const category = String(food.category ?? "").trim();

  return (
    <article
      className={cx("food-card", `food-card--${view}`)}
      data-status={String(food.expiryStatus || "").toLowerCase().replace(/\s+/g, "-")}
      style={{ "--i": Math.min(index, 12) }}
    >
      <div className="food-card__top">
        <FoodArt category={food.category} name={food.name} size={56} className="food-card__art" />

        <div className="food-card__title">
          <h3 className="food-card__name">{food.name}</h3>
          {food.brand && <p className="food-card__brand">{food.brand}</p>}
        </div>
      </div>

      <div className="food-card__meta">
        <p className="food-card__status">
          <ExpiryPill status={food.expiryStatus} />
          {food.daysRemaining != null && <span className="food-card__days">{describeDays(food.daysRemaining)}</span>}
        </p>

        <ul className="food-card__chips" aria-label={`Summary for ${food.name}`}>
          <li className="food-card__chip food-card__chip--qty">
            <Icon name="package" size={14} />
            Qty {food.quantity}
          </li>
          <li className="food-card__chip">
            <Icon name="box" size={14} />
            {String(food.storageLocation ?? "").trim() || "No location"}
          </li>
          <li className="food-card__chip food-card__chip--category">
            <Icon name="leaf" size={14} />
            {category || categoryLabel(categoryKeyOf(food))}
          </li>
        </ul>
      </div>

      <div className="food-card__actions">
        <div className="food-card__primary">
          <Button size="sm" variant="secondary" icon="check-circle" className="food-card__use" onClick={() => setActionModal("CONSUMED")}>
            Consumed
          </Button>
          <Button size="sm" variant="secondary" icon="trash" className="food-card__waste" onClick={() => setActionModal("WASTED")}>
            Wasted
          </Button>
        </div>
        <div className="food-card__secondary">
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
          <div className="food-card__icons">
            <Button size="sm" variant="icon" icon="pencil" aria-label="Edit" title="Edit" onClick={() => setIsEditing(true)} />
            <MoreActions
              name={food.name}
              items={[{ key: "delete", label: "Delete food", icon: "trash", tone: "danger", onSelect: () => setConfirmDelete(true) }]}
            />
          </div>
        </div>
      </div>

      <FoodDetails food={food} id={detailsId} hidden={!detailsOpen} />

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

      {confirmDelete && (
        <ConfirmDialog title={`Delete ${food.name}?`} confirmLabel="Delete food" onConfirm={() => onDeleteFood(food._id)} onClose={() => setConfirmDelete(false)}>
          This removes {food.name} from your pantry. This cannot be undone. If you used or threw it away, mark it as Consumed or Wasted instead so it appears in your history.
        </ConfirmDialog>
      )}
    </article>
  );
}

// Memoised: a card only redraws when its own food or the shared handlers change.
export default memo(FoodCard);
