import { getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { firebaseReady } from "../firebase";

const API_BASE = (import.meta.env.VITE_API_BASE || "http://localhost:8080").replace(/\/$/, "");

async function googleIdToken() {
  if (!firebaseReady) throw new Error("Firebase is not configured.");
  const user = getAuth(getApp()).currentUser;
  if (!user) throw new Error("Sign in with Google to continue.");
  return user.getIdToken();
}

export async function fetchApprovedReviews() {
  const response = await fetch(`${API_BASE}/api/reviews`);
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(json.error || "Could not load reviews.");
  return {
    reviews: json.reviews || [],
    summary: json.summary || { count: 0, average: 0 },
  };
}

export async function checkReviewEligibility() {
  const token = await googleIdToken();
  const response = await fetch(`${API_BASE}/api/reviews/eligibility`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(json.error || "Could not check eligibility.");
    if (json.code) err.code = json.code;
    throw err;
  }
  return json;
}

export async function submitReview({ displayName, role, quote, rating }) {
  const token = await googleIdToken();
  const response = await fetch(`${API_BASE}/api/reviews`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ displayName, role, quote, rating, hp: "" }),
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(json.error || "Could not submit review.");
    if (json.code) err.code = json.code;
    throw err;
  }
  return json;
}
