import { useState } from "react";

const EMPTY_FORM = {
  name: "",
  quantity: "",
  category: "",
  storageLocation: "",
  purchaseDate: "",
  manufacturingDate: "",
  expiryDate: "",
};

/**
 * Manual food entry. Same fields, validation and payload as before (Phase 8E only added visible labels).
 * `onAddFood` may return false to keep the entered values (for example after a failed request).
 */
function AddFoodForm({ onAddFood, hideHeading = false }) {
  const [formData, setFormData] = useState(EMPTY_FORM);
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
      const result = await onAddFood({
        ...formData,
        quantity: Number(formData.quantity),
      });

      if (result !== false) setFormData(EMPTY_FORM);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} aria-busy={busy || undefined}>
      {!hideHeading && <h2>Add Food</h2>}

      <label>
        Food name
        <input name="name" value={formData.name} onChange={handleChange} required />
      </label>

      <label>
        Quantity
        <input name="quantity" type="number" value={formData.quantity} onChange={handleChange} required />
      </label>

      <label>
        Category
        <input name="category" value={formData.category} onChange={handleChange} required />
      </label>

      <label>
        Storage location
        <input name="storageLocation" value={formData.storageLocation} onChange={handleChange} required />
      </label>

      <label>
        Purchase date
        <input name="purchaseDate" type="date" value={formData.purchaseDate} onChange={handleChange} required />
      </label>

      <label>
        Manufacturing date (optional)
        <input name="manufacturingDate" type="date" value={formData.manufacturingDate} onChange={handleChange} />
      </label>

      <label>
        Expiry date (optional)
        <input name="expiryDate" type="date" value={formData.expiryDate} onChange={handleChange} />
      </label>

      <button type="submit" disabled={busy}>
        Add Food
      </button>
    </form>
  );
}

export default AddFoodForm;
