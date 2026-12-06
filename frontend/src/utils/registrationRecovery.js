import { buildFoodRegistration } from "./foodRegistration.js";

export function readRegistrationRecovery(storage, key) {
  try {
    const saved = JSON.parse(storage.getItem(key));
    if (!saved || !/^[A-Za-z0-9_-]{16,128}$/.test(saved.key)) return null;
    // Revalidate saved draft data before displaying it or resending a request.
    return { key: saved.key, draft: saved.draft, payload: buildFoodRegistration(saved.draft), pending: saved.pending !== false };
  } catch { return null; }
}
export function saveRegistrationRecovery(storage, key, value) {
  try { if (value) storage.setItem(key, JSON.stringify(value)); else storage.removeItem(key); }
  catch { /* In-memory retry remains available if the browser disables session storage. */ }
}
