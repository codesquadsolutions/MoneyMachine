import { auth } from "./firebase.js";

const API_BASE = (import.meta.env.VITE_API_BASE || "http://localhost:8080").replace(/\/$/, "");
const base =
  import.meta.env.VITE_AFFILIATE_ADMIN_URL || `${API_BASE}/api/affiliate-admin`;

/** @deprecated kept for LocalAdmin paths that cleared a string token */
export function getAdminApiToken() {
  return "";
}

export function setAdminApiToken(_token) {
  /* Firebase ID tokens are fetched per request — nothing to store. */
}

async function firebaseBearer() {
  const user = auth.currentUser;
  if (!user) return "";
  return user.getIdToken();
}

export async function affiliateAdminRequest(action, body = {}) {
  if (!base) throw new Error("Set VITE_API_BASE or VITE_AFFILIATE_ADMIN_URL.");
  const token = await firebaseBearer();
  if (!token) {
    throw new Error("Admin session expired. Sign in again.");
  }
  const response = await fetch(base, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ action, ...body }),
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(json.error || "Request failed.");
  return json;
}

export function money(cents) {
  return ((Number(cents) || 0) / 100).toLocaleString(undefined, { style: "currency", currency: "USD" });
}
