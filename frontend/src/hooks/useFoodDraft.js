import { useReducer } from "react";

import {
  createFoodDraftState,
  foodDraftReducer,
  hasDraftInformation,
} from "../utils/foodDraft.js";

import {
  getMergedFoodDraft,
  applyFoodDraftEdits,
  linkUnknownBarcode,
} from "../utils/foodDraftEditing.js";

export default function useFoodDraft(initialDraft) {
  const [state, dispatch] = useReducer(
    foodDraftReducer,
    initialDraft,
    draft => draft ? { ...createFoodDraftState(), draft } : createFoodDraftState()
  );

  const setConfirmedProduct = value => {
    dispatch({
      type: "CONFIRM",
      mode: "product",
      value,
    });
  };

  const setConfirmedExpiry = value => {
    dispatch({
      type: "CONFIRM",
      mode: "expiry",
      value,
    });
  };

  const setConfirmedBarcodeProduct = value => {
    dispatch({
      type: "CONFIRM",
      mode: "barcode",
      value,
    });
  };

  const editFoodDraft = patch => {
    // Validate before dispatch so the editor
    // can display a meaningful error.

    applyFoodDraftEdits(state.draft, patch);

    dispatch({
      type: "EDIT_DRAFT",
      patch,
    });
  };

  const linkBarcode = (barcode, quantity) => {
    linkUnknownBarcode(
      state.draft,
      barcode,
      quantity
    );

    dispatch({
      type: "LINK_UNKNOWN_BARCODE",
      barcode,
      quantity,
    });
  };

  const clearDraftEdits = () => {
    dispatch({
      type: "CLEAR_DRAFT_EDITS",
    });
  };

  const clearPreview = () => {
    dispatch({
      type: "CLEAR_PREVIEW",
    });
  };

  const resetDraft = () => {
    dispatch({
      type: "RESET_DRAFT",
    });
  };

  return {
    foodDraft: state.draft,

    mergedFoodDraft:
      getMergedFoodDraft(state.draft),

    confirmedProduct:
      state.active.product,

    confirmedExpiry:
      state.active.expiry,

    confirmedBarcodeProduct:
      state.active.barcode,

    setConfirmedProduct,
    setConfirmedExpiry,
    setConfirmedBarcodeProduct,

    editFoodDraft,
    linkBarcode,
    clearDraftEdits,

    clearPreview,
    resetDraft,

    hasFoodDraft:
      hasDraftInformation(state.draft),
  };
}
