import { getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { firebaseReady } from "../firebase";

const API_BASE = (import.meta.env.VITE_API_BASE || "http://localhost:8080").replace(/\/$/, "");
const TOKEN_KEY = "flipur_affiliate_token";

// Express VPS API (checkout, affiliates, pricing, trial).
const NAME_TO_PATH = {
  submitAffiliateInterest: "/api/affiliate/interest",
  getAffiliateDashboard: "/api/affiliate/dashboard",
  submitAffiliateTicket: "/api/affiliate/ticket",
  createCheckoutSession: "/api/affiliate/checkout",
  getPricingCatalog: "/api/affiliate/pricing",
  startTrial: "/api/trial/start",
};

export async function callAffiliate(name, data = {}) {
  const path = NAME_TO_PATH[name];
  if (!path) throw new Error(`Unknown API action: ${name}`);

  const method = name === "getPricingCatalog" ? "GET" : "POST";
  const affiliateToken = localStorage.getItem(TOKEN_KEY) || "";

  const headers = {
    ...(method === "POST" ? { "Content-Type": "application/json" } : {}),
    ...(affiliateToken ? { Authorization: `Bearer ${affiliateToken}` } : {}),
  };

  // Trial uses the Firebase Google ID token (not the affiliate JWT).
  if (name === "startTrial") {
    if (!firebaseReady) throw new Error("Firebase is not configured.");
    const user = getAuth(getApp()).currentUser;
    if (!user) throw new Error("Sign in with Google to start your free trial.");
    const idToken = await user.getIdToken();
    headers.Authorization = `Bearer ${idToken}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: method === "POST" ? JSON.stringify(data) : undefined,
  });

  const json = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(json.error || `Request failed (${response.status})`);
    if (json.code) err.code = json.code;
    throw err;
  }
  return json;
}

export { API_BASE };
