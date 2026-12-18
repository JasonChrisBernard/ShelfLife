# Phase 8K checkpoint: authentication, profile and account settings

17 December 2026, branch `dev`, based on `272e36e`. Builds on the uncommitted Phase 8B to 8J work. Implemented and tested locally; **not committed**. Awaiting owner review at `http://localhost:5173/login` and `http://localhost:5173/profile`.

## Scope

Frontend only, plus one new test file (`backend/tests/auth.test.mjs`). No server code, schema, session, cookie, hashing, code or token logic changed.

## Google sign-in does not exist

`@react-oauth/google` and `google-auth-library` are listed as dependencies, but no code in this checkout uses them: no button, provider, route or token check. No button was added, in line with the earlier decision in this phase not to show one. There are no Google regression tests because there is nothing to test. Building it needs a new server route and a Google client ID, so it needs separate approval.

## Screens

- **Sign in**: welcome message, labelled email and password with show/hide, forgot password, loading and error feedback, success notice after verification. No remember-me (not supported).
- **Sign up**: name, email, password, confirmation, live password rules. No terms or privacy links (no destinations exist).
- **Verify email**: six digit boxes (typing advances, Backspace and arrows move, paste fills all), 60 second resend countdown, error and success states.
- **Forgot and reset password**: the server's neutral message, invalid or expired link state with a way to request another, success screen. The token is never shown.
- **Profile and settings** (`/profile`, from the account menu): initials, name, email, verification status, member since; personal information (read only), email verification, password reset, sign out. No preferences section: the account has none.

## Behaviour changes to check

- Sign up now asks for the password twice and needs at least 8 characters, matching the reset rule. The server still accepts shorter passwords at sign up. Sign in is unaffected.
- If the account is created but the code cannot be sent, the verify screen opens with **Resend code** ready (before, the form showed an error and a retry said the user exists).
- Password reset now shows a success screen with a **Sign in** button instead of jumping to sign in.
- Server faults and network failures show plain wording instead of raw error text.

## Security preservation

Checked by `backend/tests/auth.test.mjs` against the real `app.js`: Argon2id hashes; HttpOnly, SameSite=Lax session cookie replaced at sign in and ended at sign out; same message for unknown email and wrong password; codes hashed, rate limited, limited to five tries, expiring and single use; reset tokens hashed, expiring and single use; one user cannot read, change or delete another's food. The Profile page keeps only name, email, creation date and verification status. The app's session state still receives the whole account response, including the fields in issue 2 below, until the server stops sending them.

There were no authentication tests before this phase.

## Server issues found (not changed; need approval)

1. **Password reset links are never emailed.** The link is printed to the server console, so a real user cannot reset a password, and the token ends up in logs. The link is also fixed to `localhost`. For local testing, the backend started by this phase writes its console to the session scratchpad file `backend-5000.log`. Fix: send it with the existing mail service, stop printing it, and read the site address from settings.
2. **`GET /api/auth/me` returns internal fields** (`resetPasswordTokenHash`, `emailOtpHash`, their expiry times and the attempt count) to the signed-in owner. Fix: return only the needed fields.
3. **Sign in does not require a verified email.** Decide whether it should.
4. **Sign up has no server-side checks** on name, email or password length, and server errors return their raw message.
5. Sign up says when an email is already registered, and sign in has no attempt limit (Phase 10).
6. For deployment (8P): the session cookie is not `secure`, and allowed origins are fixed to local addresses.

Editing name or email, changing a password while signed in, profile photos and account deletion would each need new server work.

## Files

Created: `pages/Profile.jsx`, `pages/Profile.css`, `components/auth/` (AuthParts, OtpInput, auth.css), `hooks/useSignOut.js`, `utils/authForm.js`, `frontend/tests/authForm.test.mjs`, `backend/tests/auth.test.mjs`.

Modified: `pages/Login.jsx`, `Register.jsx`, `VerifyOtp.jsx`, `ForgotPassword.jsx`, `ResetPassword.jsx` (rewritten), `services/authService.js`, `App.jsx`, `components/layout/` (AuthLayout, AppShell, UserMenu, Sidebar, navConfig), `components/ui/TextField.jsx`, `styles/shell.css`, `styles/legacy-skin.css` (old sign-in styles removed).

## Verification (actually executed)

- Backend tests 125 pass (8 new authentication tests). Frontend unit tests 338 pass (4 new). Playwright Chromium 137 of 137. Build passes. ESLint: the 4 errors from before Phase 8.
- Every flow through the real pages and real `app.js` on an isolated in-memory database, with made-up accounts and the mail call intercepted: 16 of 16.
- Sign-in and Profile screens with a mocked API: 139 of 139, including 320 to 1920px with 125% and 150% zoom (emulated).
- Earlier suites: navigation 153, Dashboard 81, Pantry 155, Use First 66, History 76, Analytics 73, dialogs 55, scanner 29, assistant 70.
- The navigation script's account-menu check was updated: the menu now opens on **Profile and settings**, with **Sign out** one step down.
- Not verified: a real email arriving, Safari, Firefox, physical phones and their keyboards, password manager autofill, screen readers, your own account.

## Recommended next step: Phase 8L (mobile and tablet responsiveness), after approval. Consider approving server issues 1 and 2 first.
