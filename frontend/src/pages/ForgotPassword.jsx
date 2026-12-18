import { useState } from "react";
import { Link } from "react-router-dom";

import { AuthHeader, FormAlert } from "../components/auth/AuthParts";
import { Button, TextField } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { forgotPassword } from "../services/authService";
import { emailError } from "../utils/authForm";

function ForgotPassword() {
  const { user } = useAuth();
  const [email, setEmail] = useState(user?.email ?? "");
  const [fieldError, setFieldError] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");
  const [busy, setBusy] = useState(false);

  const back = user ? { to: "/profile", text: "Back to your profile" } : { to: "/login", text: "Back to sign in" };

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    const problem = emailError(email);
    setFieldError(problem);
    setError("");
    if (problem) return event.currentTarget.elements.namedItem("email").focus();

    setBusy(true);
    try {
      const data = await forgotPassword(email);
      // The server's own wording: it does not say whether the account exists.
      setSent(data.message);
    } catch (failure) {
      setError(failure.message);
    }
    setBusy(false);
  };

  return (
    <main className="au">
      <AuthHeader icon={sent ? "check-circle" : "lock"} tone={sent ? "success" : undefined} title={sent ? "Request received" : "Forgot your password?"}>
        {!sent && "Enter your account email to request a reset link."}
      </AuthHeader>
      <FormAlert>{error}</FormAlert>

      {sent ? (
        <>
          <FormAlert tone="success">{sent}</FormAlert>
          <p className="au-note">A reset link works for 15 minutes.</p>
          <Button variant="secondary" fullWidth onClick={() => setSent("")}>
            Use a different email
          </Button>
        </>
      ) : (
        <form className="au-form" onSubmit={submit} noValidate>
          <TextField
            label="Email"
            name="email"
            type="email"
            icon="mail"
            autoComplete="email"
            placeholder="name@example.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setFieldError("");
            }}
            error={fieldError}
            required
          />
          <Button type="submit" size="lg" fullWidth loading={busy}>
            {busy ? "Requesting" : "Request reset link"}
          </Button>
        </form>
      )}

      <p className="au-switch">
        <Link to={back.to}>{back.text}</Link>
      </p>
    </main>
  );
}

export default ForgotPassword;
