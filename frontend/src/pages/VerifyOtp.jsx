import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { AuthHeader, FormAlert } from "../components/auth/AuthParts";
import OtpInput from "../components/auth/OtpInput";
import { Button } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { getCurrentUser, sendEmailOtp, verifyEmailOtp } from "../services/authService";
import { OTP_LENGTH } from "../utils/authForm";

const RESEND_SECONDS = 60;

function VerifyOtp() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { user, setUser } = useAuth();
  const email = state?.email;
  // Set when a signed-in user verifies from their profile.
  const fromProfile = state?.returnTo === "/profile";

  const [code, setCode] = useState("");
  const [countdown, setCountdown] = useState(state?.sendError ? 0 : RESEND_SECONDS);
  const [error, setError] = useState(state?.sendError ?? "");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (countdown <= 0) return undefined;
    const timer = setTimeout(() => setCountdown((left) => left - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  useEffect(() => {
    if (!done) return undefined;
    const timer = setTimeout(async () => {
      if (!fromProfile) return navigate("/login", { state: { email, notice: "Email verified. Sign in to continue." } });
      const fresh = await getCurrentUser();
      if (fresh) setUser(fresh);
      navigate("/profile");
    }, 1200);
    return () => clearTimeout(timer);
  }, [done, email, fromProfile, navigate, setUser]);

  const verify = async (event) => {
    event.preventDefault();
    if (busy || code.length !== OTP_LENGTH) return;
    setError("");
    setMessage("");
    setBusy(true);
    try {
      await verifyEmailOtp(email, code);
      setDone(true);
    } catch (failure) {
      setError(failure.message);
    }
    setBusy(false);
  };

  const resend = async () => {
    setError("");
    setMessage("");
    setSending(true);
    try {
      await sendEmailOtp(email);
      setMessage("A new code has been sent.");
      setCode("");
      setCountdown(RESEND_SECONDS);
    } catch (failure) {
      setError(failure.message);
    }
    setSending(false);
  };

  if (!email) {
    return (
      <main className="au">
        <AuthHeader icon="mail" title="Verify your email">
          We don&apos;t know which email to verify. Start again from sign up, or sign in if you already have an account.
        </AuthHeader>
        <Button size="lg" fullWidth onClick={() => navigate("/register")}>
          Create an account
        </Button>
        <p className="au-switch">
          <Link to={user ? "/profile" : "/login"}>{user ? "Back to your profile" : "Back to sign in"}</Link>
        </p>
      </main>
    );
  }

  if (done) {
    return (
      <main className="au au--done">
        <AuthHeader icon="check-circle" tone="success" title="Email verified">
          {fromProfile ? "Taking you back to your profile." : "Taking you to sign in."}
        </AuthHeader>
        <FormAlert tone="success">Email verified successfully</FormAlert>
      </main>
    );
  }

  return (
    <main className="au">
      <AuthHeader icon="mail" title="Verify your email">
        Enter the {OTP_LENGTH} digit code sent to <strong>{email}</strong>. It expires after 10 minutes.
      </AuthHeader>
      <FormAlert>{error}</FormAlert>
      <FormAlert tone="success">{message}</FormAlert>

      <form className="au-form" onSubmit={verify} noValidate>
        <OtpInput value={code} onChange={setCode} disabled={busy} invalid={Boolean(error)} />
        <Button type="submit" size="lg" fullWidth loading={busy} disabled={code.length !== OTP_LENGTH}>
          {busy ? "Verifying" : "Verify email"}
        </Button>
      </form>

      <div className="au-resend">
        {countdown > 0 ? (
          <p>You can ask for a new code in {countdown}s.</p>
        ) : (
          <Button variant="ghost" icon="refresh" loading={sending} onClick={resend}>
            Resend code
          </Button>
        )}
      </div>
      <p className="au-switch">
        <Link to={user ? "/profile" : "/login"}>{user ? "Back to your profile" : "Back to sign in"}</Link>
      </p>
    </main>
  );
}

export default VerifyOtp;
