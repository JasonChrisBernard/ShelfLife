import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { Avatar, Badge, Button, GlassCard, Icon, SectionHeader, Skeleton } from "../components/ui";
import { useSignOut } from "../hooks/useSignOut";
import { getCurrentUser, sendEmailOtp } from "../services/authService";

import "./Profile.css";

const joined = (value) => {
  const date = new Date(value);
  return value && Number.isFinite(date.getTime()) ? date.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }) : "Not available";
};

function Section({ id, icon, title, subtitle, children }) {
  return (
    <GlassCard as="section" className="pf-card" aria-labelledby={id}>
      <SectionHeader titleId={id} icon={icon} title={title} subtitle={subtitle} />
      {children}
    </GlassCard>
  );
}

// Read only except for what the existing API supports: email verification, password reset and sign out.
function Profile() {
  const navigate = useNavigate();
  const signOut = useSignOut();
  const [account, setAccount] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [sending, setSending] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [signOutError, setSignOutError] = useState("");

  useEffect(() => {
    let cancelled = false;
    getCurrentUser().then((user) => {
      if (cancelled) return;
      // Keep only what the page shows; the response also carries fields the interface has no use for.
      if (user) setAccount({ name: user.name, email: user.email, createdAt: user.createdAt, verified: Boolean(user.isEmailVerified) });
      else setFailed(true);
    });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = () => {
    setFailed(false);
    setAccount(null);
    setAttempt((value) => value + 1);
  };

  const verify = async () => {
    setSending(true);
    let sendError = "";
    try {
      await sendEmailOtp(account.email);
    } catch (failure) {
      sendError = failure.message;
    }
    navigate("/verify-otp", { state: { email: account.email, sendError, returnTo: "/profile" } });
  };

  const leave = async () => {
    setLeaving(true);
    setSignOutError("");
    try {
      await signOut();
    } catch (failure) {
      setSignOutError(failure.message);
      setLeaving(false);
    }
  };

  return (
    <main className="pf-page">
      <div className="pf">
        <header className="pf-header">
          <h1>Profile and settings</h1>
          <p>Your account details and security.</p>
        </header>

        {failed ? (
          <GlassCard className="pf-message" role="alert">
            <Icon name="alert" size={28} />
            <p>We couldn&apos;t load your account.</p>
            <Button variant="secondary" icon="refresh" onClick={retry}>
              Try again
            </Button>
          </GlassCard>
        ) : !account ? (
          <div className="pf-grid" aria-busy="true">
            <GlassCard className="pf-card pf-identity">
              <Skeleton width="96px" height="96px" radius="50%" label="Loading your account" />
              <Skeleton lines={3} height="1rem" label="" />
            </GlassCard>
            <GlassCard className="pf-card">
              <Skeleton lines={5} height="1.4rem" label="" />
            </GlassCard>
          </div>
        ) : (
          <div className="pf-grid">
            <GlassCard as="section" className="pf-card pf-identity" aria-label="Your profile">
              <Avatar name={account.name} size="lg" className="pf-avatar" />
              <p className="pf-identity__name">{account.name}</p>
              <p className="pf-identity__email">{account.email}</p>
              <Badge tone={account.verified ? "success" : "warning"} icon={account.verified ? "check-circle" : "alert"}>
                {account.verified ? "Email verified" : "Email not verified"}
              </Badge>
              <p className="pf-identity__since">Member since {joined(account.createdAt)}</p>
            </GlassCard>

            <div className="pf-sections">
              <Section id="pf-personal" icon="user" title="Personal information" subtitle="Editing is not available yet.">
                <dl className="pf-list">
                  <div>
                    <dt>Full name</dt>
                    <dd>{account.name}</dd>
                  </div>
                  <div>
                    <dt>Email address</dt>
                    <dd>{account.email}</dd>
                  </div>
                  <div>
                    <dt>Account created</dt>
                    <dd>{joined(account.createdAt)}</dd>
                  </div>
                </dl>
              </Section>

              <Section id="pf-verify" icon="mail" title="Email verification">
                {account.verified ? (
                  <p>Your email address is verified.</p>
                ) : (
                  <>
                    <p>Verify your email address with a 6 digit code.</p>
                    <Button variant="secondary" icon="mail" loading={sending} onClick={verify}>
                      Verify email
                    </Button>
                  </>
                )}
              </Section>

              <Section id="pf-security" icon="lock" title="Password and security">
                <p>To change your password, request a reset link for your account email.</p>
                <Button as={Link} to="/forgot-password" variant="secondary" icon="lock">
                  Reset password
                </Button>
              </Section>

              <Section id="pf-session" icon="logout" title="Sign out">
                <p>Ends your session on this browser.</p>
                {signOutError && (
                  <p className="pf-error" role="alert">
                    {signOutError}
                  </p>
                )}
                <Button variant="danger" icon="logout" loading={leaving} onClick={leave}>
                  Sign out
                </Button>
              </Section>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

export default Profile;
