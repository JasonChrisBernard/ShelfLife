import { useEffect, useId, useRef } from "react";
import Button from "./Button";
import { cx } from "./cx";

// Safari and Firefox on macOS do not focus a button when it is clicked, so at the moment a dialog opens the focused element
// can be the page itself. The last pressed control is remembered so focus can still be returned to it on close.
let lastPressed = null;
if (typeof document !== "undefined") {
  document.addEventListener(
    "pointerdown",
    (event) => {
      lastPressed = event.target instanceof Element ? event.target.closest('button, a[href], [role="button"], [role="menuitem"], summary') : null;
    },
    true,
  );
}

/**
 * Accessible modal built on the native <dialog> element: the browser provides
 * the focus trap, inert background, Escape handling and focus return.
 * Controlled with `open` / `onClose`. size: "sm" | "md" | "lg". placement: "center" | "bottom" (mobile sheet).
 */
function Modal({ open, onClose, title, children, footer, size = "md", placement = "center", className }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !open) return undefined;

    // Some browsers move focus to a wrapping element instead of the pressed button; prefer the real control.
    const focused = document.activeElement;
    const isControl = focused instanceof Element && focused.matches('button, a[href], input, select, textarea, summary, [role="menuitem"]');
    const previous = isControl ? focused : lastPressed?.isConnected ? lastPressed : focused;
    if (!dialog.open) dialog.showModal();
    // A control marked data-autofocus (for example Cancel in a confirmation) gets focus first.
    dialog.querySelector("[data-autofocus]")?.focus();

    return () => {
      if (dialog.open) dialog.close();
      // Return focus to whatever opened the dialog (also when the dialog is unmounted while open).
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, [open]);

  const handleCancel = (event) => {
    // Let the parent decide; it flips `open`, and the effect closes the dialog.
    event.preventDefault();
    onClose?.();
  };

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget) onClose?.();
  };

  // Keep Tab inside the dialog: past the last control it wraps to the first (and Shift+Tab the other way)
  // instead of leaving the page for the browser's own toolbar.
  const handleKeyDown = (event) => {
    if (event.key !== "Tab") return;
    const controls = [...event.currentTarget.querySelectorAll('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter(
      (control) => !control.disabled && control.getClientRects().length > 0,
    );
    if (controls.length === 0) return;
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  // Escape is handled natively (onCancel); the backdrop click is a pointer shortcut.
  return (
    <dialog
      ref={dialogRef}
      className={cx("ui-modal", size !== "md" && `ui-modal--${size}`, placement === "bottom" && "ui-modal--sheet", className)}
      aria-labelledby={open ? titleId : undefined}
      onCancel={handleCancel}
      onKeyDown={handleKeyDown}
      onClick={handleBackdropClick}
    >
      {open && (
        <div className="ui-glass ui-glass--strong ui-modal__panel">
          <div className="ui-modal__header">
            <h2 className="ui-modal__title" id={titleId}>
              {title}
            </h2>
            <Button variant="icon" size="sm" icon="x" aria-label="Close dialog" onClick={onClose} />
          </div>
          <div className="ui-modal__body">{children}</div>
          {footer && <div className="ui-modal__footer">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}

export default Modal;
