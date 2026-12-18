import { useState } from "react";

/** Edit form. Same fields, validation and payload as before (Phase 8E only added visible labels). */
function EditFoodForm({ food, onUpdateFood, onCancel }) {
  const [formData, setFormData] = useState({
    name: food.name,
    quantity: food.quantity,
    category: food.category,
    storageLocation: food.storageLocation,
    purchaseDate: food.purchaseDate.slice(0, 10),
    manufacturingDate: food.manufacturingDate?.slice(0, 10) || "",
    expiryDate: food.expiryDate?.slice(0, 10) || "",
  });
  const [busy, setBusy] = useState(false);

  const handleChange = (event) => {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value,
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    try {
      await onUpdateFood(food._id, {
        ...formData,
        quantity: Number(formData.quantity),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} aria-busy={busy || undefined}>
      <label>
        Food name
        <input name="name" value={formData.name} onChange={handleChange} />
      </label>

      <label>
        Quantity
        <input name="quantity" type="number" value={formData.quantity} onChange={handleChange} />
      </label>

      <label>
        Category
        <input name="category" value={formData.category} onChange={handleChange} />
      </label>

      <label>
        Storage location
        <input name="storageLocation" value={formData.storageLocation} onChange={handleChange} />
      </label>

      <label>
        Purchase date
        <input name="purchaseDate" type="date" value={formData.purchaseDate} onChange={handleChange} />
      </label>

      <label>
        Manufacturing date (optional)
        <input name="manufacturingDate" type="date" value={formData.manufacturingDate} onChange={handleChange} />
      </label>

      <label>
        Expiry date (optional)
        <input name="expiryDate" type="date" value={formData.expiryDate} onChange={handleChange} />
      </label>

      <div className="food-form__actions">
        <button type="submit" disabled={busy}>
          Save
        </button>

        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export default EditFoodForm;
