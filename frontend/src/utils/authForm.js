// Client-side checks for the sign-in forms (Phase 8K). The server keeps its own rules; these only give earlier,
// clearer feedback. The 8 character minimum matches the server's password reset rule.
export const PASSWORD_MIN = 8;
export const OTP_LENGTH = 6;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const emailError = (email) => {
  const value = String(email ?? "").trim();
  if (!value) return "Enter your email address.";
  return EMAIL.test(value) ? "" : "Enter a valid email address, such as name@example.com.";
};

export const newPasswordError = (password) => {
  if (!password) return "Choose a password.";
  return password.length >= PASSWORD_MIN ? "" : `Use at least ${PASSWORD_MIN} characters.`;
};

export const confirmError = (password, confirm) => {
  if (!confirm) return "Enter the password again.";
  return password === confirm ? "" : "The passwords do not match.";
};

const only = (errors) => Object.fromEntries(Object.entries(errors).filter(([, message]) => message));

// Sign-in does not apply the new-password rule: an existing shorter password must still work.
export const loginErrors = ({ email, password }) => only({ email: emailError(email), password: password ? "" : "Enter your password." });

export const registerErrors = ({ name, email, password, confirm }) =>
  only({ name: String(name ?? "").trim() ? "" : "Enter your name.", email: emailError(email), password: newPasswordError(password), confirm: confirmError(password, confirm) });

export const resetErrors = ({ password, confirm }) => only({ password: newPasswordError(password), confirm: confirmError(password, confirm) });

export const digitsOf = (text) => String(text ?? "").replace(/\D/g, "");

/**
 * Puts typed or pasted text into the code starting at box `index`. A full code fills every box from the start.
 * Returns the new code (no gaps) and the box to focus next.
 */
export function insertDigits(code, index, text) {
  const digits = digitsOf(text);
  if (!digits) return { code, focus: index };
  const start = digits.length >= OTP_LENGTH ? 0 : Math.min(index, code.length);
  const next = (code.slice(0, start) + digits + code.slice(start + digits.length)).slice(0, OTP_LENGTH);
  return { code: next, focus: Math.min(start + digits.length, OTP_LENGTH - 1) };
}

/** Moves focus to the first field with a problem so it is read out and in view. */
export function focusFirstError(form, errors) {
  const first = Object.keys(errors)[0];
  if (first) form.elements.namedItem(first)?.focus();
}
