import { getApp } from "firebase/app";
import { getFunctions, httpsCallable, connectFunctionsEmulator } from "firebase/functions";
import { firebaseReady } from "../firebase";

const API_BASE = (import.meta.env.VITE_API_BASE || "http://localhost:8080").replace(/\/$/, "");
const TOKEN_KEY = "flipur_affiliate_token";

// Express VPS API (checkout, affiliates, pricing). Kept from this project's backend.
const NAME_TO_PATH = {
  submitAffiliateInterest: "/api/affiliate/interest",
  getAffiliateDashboard: "/api/affiliate/dashboard",
  submitAffiliateTicket: "/api/affiliate/ticket",
  createCheckoutSession: "/api/affiliate/checkout",
  getPricingCatalog: "/api/affiliate/pricing",
};

// Trial codes still live on Firebase Functions in the MoneyMachine (3) UI flow.
const FIREBASE_CALLABLES = new Set(["startTrial"]);

let functions = null;

function affiliateFunctions() {
  if (!firebaseReady) return null;
  if (!functions) {
    const app = getApp();
    functions = getFunctions(app, "us-central1");
    if (import.meta.env.VITE_USE_FUNCTIONS_EMULATOR === "true") {
      connectFunctionsEmulator(functions, "127.0.0.1", 5001);
    }
  }
  return functions;
}

export async function callAffiliate(name, data = {}) {
  if (FIREBASE_CALLABLES.has(name)) {
    const fn = affiliateFunctions();
    if (!fn) throw new Error("Firebase is not configured.");
    const callable = httpsCallable(fn, name);
    const result = await callable(data);
    return result.data;
  }

  const path = NAME_TO_PATH[name];
  if (!path) throw new Error(`Unknown API action: ${name}`);

  const method = name === "getPricingCatalog" ? "GET" : "POST";
  const token = localStorage.getItem(TOKEN_KEY) || "";
  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      ...(method === "POST" ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: method === "POST" ? JSON.stringify(data) : undefined,
  });

  const json = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(json.error || `Request failed (${response.status})`);
  }
  return json;
}

export { API_BASE };
