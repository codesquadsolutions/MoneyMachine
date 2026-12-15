import crypto from "node:crypto";
import { query } from "../db.js";
import { httpError } from "./httpError.js";

export const TRIAL_HOURS = 24;
const CODE_PREFIX = "FLT-";

/** Same person, same address: lower-case, strip +tags, and fold Gmail dots / googlemail.com. */
export function normalizeEmail(email) {
  const raw = String(email || "").trim().toLowerCase();
  const at = raw.lastIndexOf("@");
  if (at < 1) return raw;
  let local = raw.slice(0, at).split("+")[0];
  let domain = raw.slice(at + 1);
  if (domain === "googlemail.com") domain = "gmail.com";
  if (domain === "gmail.com") local = local.replaceAll(".", "");
  return `${local}@${domain}`;
}

const b64url = (buf) => Buffer.from(buf).toString("base64url");

export function signTrialCode(privateKey, { startedAt, expiresAt, id }) {
  const payload = b64url(JSON.stringify({ v: 1, s: startedAt, e: expiresAt, k: id.slice(0, 8) }));
  const sig = crypto.sign("sha256", Buffer.from(payload), { key: privateKey, dsaEncoding: "ieee-p1363" });
  return `${CODE_PREFIX}${payload}.${b64url(sig)}`;
}

function loadKey() {
  const value = String(process.env.TRIAL_SIGNING_KEY || "").trim();
  if (!value) throw httpError(503, "Trial signing key is not configured.", "failed-precondition");
  return crypto.createPrivateKey({ key: Buffer.from(value, "base64"), format: "der", type: "pkcs8" });
}

/**
 * Verify Firebase ID token via Identity Toolkit (web API key).
 * Avoids needing a service-account JSON on the VPS.
 */
async function verifyFirebaseIdToken(idToken) {
  const apiKey = String(
    process.env.FIREBASE_WEB_API_KEY || process.env.VITE_FIREBASE_API_KEY || "",
  ).trim();
  if (!apiKey) {
    throw httpError(503, "FIREBASE_WEB_API_KEY is not configured.", "failed-precondition");
  }
  const url = `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`;
  const resp = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  const json = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw httpError(401, "Sign in with Google to start your free trial.", "unauthenticated");
  }
  const user = json.users?.[0];
  if (!user?.localId || !user?.email) {
    throw httpError(401, "Sign in with Google to start your free trial.", "unauthenticated");
  }
  return {
    uid: user.localId,
    email: user.email,
    email_verified: user.emailVerified === true,
  };
}

async function verifyBearer(req) {
  const header = String(req.get("authorization") || "");
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) throw httpError(401, "Sign in with Google to start your free trial.", "unauthenticated");
  return verifyFirebaseIdToken(token);
}

/**
 * POST /api/trial/start — Authorization: Bearer <Firebase ID token from Google sign-in>
 */
export async function handleStartTrial(req, res) {
  try {
    const decoded = await verifyBearer(req);
    if (!decoded.email) throw httpError(401, "Sign in with Google to start your free trial.", "unauthenticated");
    if (decoded.email_verified !== true) {
      throw httpError(400, "Your Google email is not verified.", "failed-precondition");
    }

    const normalized = normalizeEmail(decoded.email);
    const id = crypto.createHash("sha256").update(normalized).digest("hex");
    const now = Date.now();

    const existing = await query(`SELECT started_at, expires_at, visits FROM trials WHERE id = $1`, [id]);
    let startedAt;
    let expiresAt;
    let fresh;

    if (existing.rows[0]) {
      startedAt = Number(existing.rows[0].started_at);
      expiresAt = Number(existing.rows[0].expires_at);
      fresh = false;
      await query(
        `UPDATE trials SET last_seen_at = NOW(), visits = visits + 1, updated_at = NOW() WHERE id = $1`,
        [id],
      );
    } else {
      startedAt = now;
      expiresAt = now + TRIAL_HOURS * 3600 * 1000;
      fresh = true;
      await query(
        `INSERT INTO trials (id, email, normalized_email, uid, started_at, expires_at, visits)
         VALUES ($1,$2,$3,$4,$5,$6,1)`,
        [id, String(decoded.email).toLowerCase(), normalized, decoded.uid, startedAt, expiresAt],
      );
    }

    if (now >= expiresAt) {
      return res.json({ ok: true, expired: true, startedAt, expiresAt });
    }

    const code = signTrialCode(loadKey(), { startedAt, expiresAt, id });
    return res.json({ ok: true, expired: false, fresh, code, startedAt, expiresAt });
  } catch (err) {
    const status = err.status || 500;
    console.error("[trial/start]", err.message || err);
    return res.status(status).json({ error: err.message || "Could not start trial.", code: err.code || undefined });
  }
}
