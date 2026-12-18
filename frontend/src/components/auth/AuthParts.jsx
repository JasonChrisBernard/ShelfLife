import { useState } from "react";
import { Icon, TextField, cx } from "../ui";
import { PASSWORD_MIN } from "../../utils/authForm";

import "./auth.css";

/** Icon, page heading and one line of explanation at the top of a sign-in card. */
export function AuthHeader({ icon, title, children, tone }) {
  return (
    <header className="au-head">
      {icon && (
        <span className={cx("au-head__icon", tone && `au-head__icon--${tone}`)}>
          <Icon name={icon} size={26} />
        </span>
      )}
      <h1>{title}</h1>
      {children && <p>{children}</p>}
    </header>
  );
}

/** A message for the whole form. Errors interrupt; other messages are announced politely. */
export function FormAlert({ tone = "error", children }) {
  if (!children) return null;
  return (
    <div className={cx("au-alert", `au-alert--${tone}`)} role={tone === "error" ? "alert" : "status"}>
      <Icon name={tone === "success" ? "check-circle" : tone === "info" ? "info" : "alert"} size={18} />
      <p>{children}</p>
    </div>
  );
}

export function PasswordField({ label = "Password", ...props }) {
  const [shown, setShown] = useState(false);
  return (
    <TextField
      label={label}
      icon="lock"
      type={shown ? "text" : "password"}
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      trailing={
        <button type="button" className="au-peek" aria-label={shown ? "Hide password" : "Show password"} aria-pressed={shown} onClick={() => setShown((value) => !value)}>
          <Icon name={shown ? "eye-off" : "eye"} size={20} />
        </button>
      }
      {...props}
    />
  );
}

/** Live view of the password rules while a new password is typed. */
export function PasswordRules({ password, confirm }) {
  const rules = [
    [`At least ${PASSWORD_MIN} characters`, password.length >= PASSWORD_MIN],
    ["Both passwords match", Boolean(confirm) && password === confirm],
  ];
  return (
    <ul className="au-rules" aria-label="Password requirements">
      {rules.map(([text, met]) => (
        <li key={text} className={met ? "au-rules__met" : undefined}>
          <Icon name={met ? "check-circle" : "info"} size={16} />
          {text}
          <span className="au-sr-only">{met ? " (met)" : " (not yet met)"}</span>
        </li>
      ))}
    </ul>
  );
}
