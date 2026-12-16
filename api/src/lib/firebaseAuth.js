/**
 * Verify Firebase ID tokens via Identity Toolkit (web API key).
 * Same approach as /api/trial/start — no service-account JSON required on the VPS.
 */

export async function lookupFirebaseIdToken(idToken) {
  const apiKey = String(
    process.env.FIREBASE_WEB_API_KEY || process.env.VITE_FIREBASE_API_KEY || "",
  ).trim();
  if (!apiKey) {
    const err = new Error("FIREBASE_WEB_API_KEY is not configured.");
    err.status = 503;
    err.code = "failed-precondition";
    throw err;
  }
  const url = `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`;
  const resp = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  const json = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const err = new Error("Invalid or expired sign-in.");
    err.status = 401;
    err.code = "unauthenticated";
    throw err;
  }
  const user = json.users?.[0];
  if (!user?.localId || !user?.email) {
    const err = new Error("Invalid or expired sign-in.");
    err.status = 401;
    err.code = "unauthenticated";
    throw err;
  }
  return {
    uid: user.localId,
    email: String(user.email).trim().toLowerCase(),
    email_verified: user.emailVerified === true,
  };
}

export function isFirebaseJwt(token) {
  return String(token || "").split(".").length === 3;
}
