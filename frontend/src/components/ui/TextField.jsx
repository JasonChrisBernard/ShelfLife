import { useId } from "react";
import Icon from "./Icon";
import { cx } from "./cx";

/**
 * Labelled text input. Always renders a visible <label>.
 * Pass `multiline` for a textarea, `error` for an inline message, `icon` for a leading icon, `trailing` for a control
 * inside the field (such as show password).
 */
function TextField({ label, hint, error, icon, trailing, multiline = false, rows = 3, id, className, inputClassName, ...rest }) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const Control = multiline ? "textarea" : "input";

  return (
    <div className={cx("ui-field", className)}>
      <label className="ui-field__label" htmlFor={inputId}>
        {label}
      </label>
      <div className={cx("ui-input", multiline && "ui-input--textarea", error && "ui-input--error")}>
        {icon && <Icon name={icon} size={18} />}
        <Control
          id={inputId}
          className={cx("ui-input__control", inputClassName)}
          aria-invalid={error ? true : undefined}
          aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
          {...(multiline ? { rows } : {})}
          {...rest}
        />
        {trailing}
      </div>
      {hint && !error && (
        <p className="ui-field__hint" id={hintId}>
          {hint}
        </p>
      )}
      {error && (
        <p className="ui-field__error" id={errorId} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default TextField;
