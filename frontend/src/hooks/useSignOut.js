import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { assistant } from "../components/assistant/assistant";
import { useAuth } from "../context/AuthContext";

/** The one way to sign out: ends the server session, drops the in-memory chat and returns to sign in. */
export function useSignOut() {
  const { handleLogout } = useAuth();
  const navigate = useNavigate();
  return useCallback(async () => {
    await handleLogout();
    assistant.signOut();
    navigate("/login");
  }, [handleLogout, navigate]);
}
