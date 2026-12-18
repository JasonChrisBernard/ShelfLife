import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { AuthHeader, FormAlert, PasswordField, PasswordRules } from "../components/auth/AuthParts";
import { Button, TextField } from "../components/ui";
import { register, sendEmailOtp } from "../services/authService";
import { focusFirstError, registerErrors } from "../utils/authForm";

function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const change = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  };

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    const found = registerErrors(form);
    setErrors(found);
    setError("");
    if (Object.keys(found).length) return focusFirstError(event.currentTarget, found);

    setBusy(true);
    const { name, email, password } = form;
    try {
      await register({ name, email, password });
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
      return;
    }
    // The account now exists: if the code cannot be sent, the next screen offers to send it again.
    let sendError = "";
    try {
      await sendEmailOtp(email);
    } catch (failure) {
      sendError = failure.message;
    }
    navigate("/verify-otp", { state: { email, sendError } });
  };

  return (
    <main className="au">
      <AuthHeader title="Create your account">Track your food and use it before it expires.</AuthHeader>
      <FormAlert>{error}</FormAlert>

      <form className="au-form" onSubmit={submit} noValidate>
        <TextField label="Name" name="name" icon="user" autoComplete="name" value={form.name} onChange={change} error={errors.name} required />
        <TextField label="Email" name="email" type="email" icon="mail" autoComplete="email" placeholder="name@example.com" value={form.email} onChange={change} error={errors.email} required />
        <PasswordField name="password" autoComplete="new-password" value={form.password} onChange={change} error={errors.password} required />
        <PasswordField label="Confirm password" name="confirm" autoComplete="new-password" value={form.confirm} onChange={change} error={errors.confirm} required />
        <PasswordRules password={form.password} confirm={form.confirm} />
        <Button type="submit" size="lg" fullWidth loading={busy} iconEnd="arrow-right">
          {busy ? "Creating account" : "Create account"}
        </Button>
      </form>

      <p className="au-switch">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </main>
  );
}

export default Register;
