import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { AuthHeader, FormAlert, PasswordField, PasswordRules } from "../components/auth/AuthParts";
import { Button } from "../components/ui";
import { resetPassword } from "../services/authService";
import { focusFirstError, resetErrors } from "../utils/authForm";

// The reset token stays in the address only: it is never shown, stored or logged by the page.
function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState({ password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const change = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  };

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    const found = resetErrors(form);
    setErrors(found);
    setError("");
    if (Object.keys(found).length) return focusFirstError(event.currentTarget, found);

    setBusy(true);
    try {
      await resetPassword(token, form.password);
      setForm({ password: "", confirm: "" });
      setDone(true);
    } catch (failure) {
      setError(failure.message);
    }
    setBusy(false);
  };

  if (done) {
    return (
      <main className="au au--done">
        <AuthHeader icon="check-circle" tone="success" title="Password updated">
          You can now sign in with your new password.
        </AuthHeader>
        <Button size="lg" fullWidth iconEnd="arrow-right" onClick={() => navigate("/login")}>
          Sign in
        </Button>
      </main>
    );
  }

  return (
    <main className="au">
      <AuthHeader icon="lock" title="Choose a new password">
        Use a password you don&apos;t use anywhere else.
      </AuthHeader>
      <FormAlert>{error}</FormAlert>

      <form className="au-form" onSubmit={submit} noValidate>
        <PasswordField label="New password" name="password" autoComplete="new-password" value={form.password} onChange={change} error={errors.password} required />
        <PasswordField label="Confirm new password" name="confirm" autoComplete="new-password" value={form.confirm} onChange={change} error={errors.confirm} required />
        <PasswordRules password={form.password} confirm={form.confirm} />
        <Button type="submit" size="lg" fullWidth loading={busy}>
          {busy ? "Saving" : "Save new password"}
        </Button>
      </form>

      <p className="au-switch">
        <Link to="/forgot-password">Request a new link</Link> · <Link to="/login">Back to sign in</Link>
      </p>
    </main>
  );
}

export default ResetPassword;
