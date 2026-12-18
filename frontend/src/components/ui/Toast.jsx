import Icon from "./Icon";

/** Polite live region of confirmation toasts. Sits above the mobile bottom bar. */
function ToastRegion({ toasts, onDismiss }) {
  return (
    <div className="ui-toasts" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`ui-toast ui-toast--${toast.tone}`}>
          <Icon name={toast.tone === "success" ? "check-circle" : toast.tone === "waste" ? "trash" : "info"} size={20} />
          <span>{toast.message}</span>
          <button type="button" className="ui-toast__close" aria-label="Dismiss message" onClick={() => onDismiss(toast.id)}>
            <Icon name="x" size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}

export default ToastRegion;
