import { useState } from "react";
import { Button, Modal } from "../ui";

/** Accessible confirmation for destructive actions. Cancel is the default (first) action. */
function ConfirmDialog({ title, children, confirmLabel, onConfirm, onClose, tone = "danger" }) {
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleConfirm = async () => {
    setBusy(true);
    setErrorMessage("");
    try {
      const result = await onConfirm();
      if (typeof result === "string") setErrorMessage(result);
      else if (result === false) setErrorMessage("Something went wrong. Please try again.");
      else onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      size="sm"
      title={title}
      onClose={busy ? undefined : onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy} data-autofocus>
            Cancel
          </Button>
          <Button variant={tone} onClick={handleConfirm} disabled={busy}>
            {busy ? "Working..." : confirmLabel}
          </Button>
        </>
      }
    >
      {errorMessage && (
        <p className="form-error" role="alert">
          {errorMessage}
        </p>
      )}
      <p className="confirm-text">{children}</p>
    </Modal>
  );
}

export default ConfirmDialog;
