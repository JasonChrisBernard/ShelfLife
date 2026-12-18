const API_URL =
  `/api/auth`;

const SERVER_FAULT = "Something went wrong on our side. Please try again.";

async function send(path, options, fallback) {
  let response;
  try {
    response = await fetch(`${API_URL}/${path}`, { credentials: "include", ...options });
  } catch (error) {
    throw new Error("Could not reach ShelfLife. Check your connection and try again.", { cause: error });
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const failure = new Error(response.status >= 500 ? SERVER_FAULT : data.message || fallback);
    failure.status = response.status;
    throw failure;
  }
  return data;
}

const post = (path, body, fallback) =>
  send(path, { method: "POST", ...(body && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }) }, fallback);


// ==========================================
// REGISTER
// ==========================================

export const register = (userData) => post("register", userData, "Registration failed");


// ==========================================
// LOGIN
// ==========================================

export const login = (userData) => post("login", userData, "Login failed");


// ==========================================
// CURRENT USER
// ==========================================

export const getCurrentUser = async () => {
  try {
    const response = await fetch(
      `${API_URL}/me`,
      {
        credentials: "include",
      }
    );

    if (!response.ok) {
      return null;
    }

    const data = await response.json();

    return data.user;
  } catch (error) {
    console.error(
      "Could not check current user:",
      error
    );

    return null;
  }
};


// ==========================================
// LOGOUT
// ==========================================

export const logout = () => post("logout", null, "Logout failed");


// ==========================================
// PASSWORD RECOVERY
// ==========================================

export const forgotPassword = (email) => post("forgot-password", { email }, "Could not request a password reset");

export const resetPassword = (token, password) => post(`reset-password/${encodeURIComponent(token)}`, { password }, "Password reset failed");


// ==========================================
// EMAIL VERIFICATION
// ==========================================

export const sendEmailOtp = (email) => post("send-otp", { email }, "Could not send OTP");

export const verifyEmailOtp = (email, otp) => post("verify-otp", { email, otp }, "OTP verification failed");
