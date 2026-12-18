import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { AuthHeader, FormAlert, PasswordField } from "../components/auth/AuthParts";
import { Button, TextField } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { login } from "../services/authService";
import { focusFirstError, loginErrors } from "../utils/authForm";

function Login() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { setUser } = useAuth();

  const [form, setForm] = useState({ email: state?.email ?? "", password: "" });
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
    const found = loginErrors(form);
    setErrors(found);
    setError("");
    if (Object.keys(found).length) return focusFirstError(event.currentTarget, found);

    setBusy(true);
    try {
      const data = await login(form);
      setUser(data.user);
      navigate("/");
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  };

  return (
    <main className="au">
      <AuthHeader title="Welcome back">Sign in to see what to use first.</AuthHeader>
      <FormAlert tone="success">{state?.notice}</FormAlert>
      <FormAlert>{error}</FormAlert>

      <form className="au-form" onSubmit={submit} noValidate>
        <TextField label="Email" name="email" type="email" icon="mail" autoComplete="email" placeholder="name@example.com" value={form.email} onChange={change} error={errors.email} required />
        <PasswordField name="password" autoComplete="current-password" value={form.password} onChange={change} error={errors.password} required />
        <p className="au-form__aside">
          <Link to="/forgot-password">Forgot password?</Link>
        </p>
        <Button type="submit" size="lg" fullWidth loading={busy} iconEnd="arrow-right">
          {busy ? "Signing in" : "Sign in"}
        </Button>
      </form>

      <p className="au-switch">
        New to ShelfLife? <Link to="/register">Create an account</Link>
      </p>
    </main>
  );
}

export default Login;
