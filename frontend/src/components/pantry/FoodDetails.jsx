import { cx } from "../ui";

const formatDate = (value) => (value ? new Date(value).toLocaleDateString() : null);

/**
 * The full product record for one food (every optional detail the backend stores), shared by the Pantry card
 * and the Use First card. `className` carries the page's own styling; `hidden` collapses it.
 */
function FoodDetails({ food, id, hidden = false, className }) {
  const category = String(food.category ?? "").trim();
  const expiry = formatDate(food.expiryDate);

  return (
    <div className={cx("food-card__details", className)} id={id} hidden={hidden}>
      <p>
        Quantity: <strong>{food.quantity}</strong>
      </p>
      {food.brand && (
        <p>
          Brand: <strong>{food.brand}</strong>
        </p>
      )}
      {food.packageSize && (
        <p>
          Package size: <strong>{food.packageSize}</strong>
        </p>
      )}
      {food.weight != null && (
        <p>
          Weight / amount: <strong>{food.weight} {food.measurementUnit} per item</strong>
        </p>
      )}
      {food.barcode && (
        <p>
          Barcode: <strong>{food.barcode}</strong>
        </p>
      )}
      {food.recognitionSource && (
        <p>
          Recognition source: <strong>{food.recognitionSource}</strong>
        </p>
      )}
      <p>
        Category: <strong>{category || "Not specified"}</strong>
      </p>
      <p>
        Storage: <strong>{String(food.storageLocation ?? "").trim() || "Not specified"}</strong>
      </p>
      <p>
        Expiry: <strong>{expiry ?? "Not specified"}</strong>
      </p>
      <p>
        Days remaining: <strong>{food.daysRemaining ?? "Not specified"}</strong>
      </p>
      {formatDate(food.manufacturingDate) && (
        <p>
          Manufactured: <strong>{formatDate(food.manufacturingDate)}</strong>
        </p>
      )}
      {formatDate(food.purchaseDate) && (
        <p>
          Purchased: <strong>{formatDate(food.purchaseDate)}</strong>
        </p>
      )}
    </div>
  );
}

export default FoodDetails;
