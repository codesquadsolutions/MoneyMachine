import crypto from "node:crypto";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { defineSecret } from "firebase-functions/params";
import { FieldValue, getFirestore } from "firebase-admin/firestore";

/**
 * Email-gated free trial.
 *
 * A visitor signs in with Google on flipur.trade/trial and calls startTrial. One trial is recorded per normalised
 * email in Firestore (trials/{sha256(email)}), so uninstalling and reinstalling the extension never gives a second
 * trial. The reply is a signed trial code ("FLT-<payload>.<signature>") the user pastes into the extension popup.
 * The extension verifies the signature on the device with the matching PUBLIC key (config.js: TRIAL_PUBLIC_KEY),
 * so the check needs no network call and no extra browser permission.
 *
 * Secret: TRIAL_SIGNING_KEY = base64 of the PKCS#8 DER private key (ECDSA P-256). Set it with:
 *   firebase functions:secrets:set TRIAL_SIGNING_KEY
 */
const trialSigningKey = defineSecret("TRIAL_SIGNING_KEY");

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

/** Builds the signed code. Exported for tests (pass any P-256 private KeyObject). */
export function signTrialCode(privateKey, { startedAt, expiresAt, id }) {
  const payload = b64url(JSON.stringify({ v: 1, s: startedAt, e: expiresAt, k: id.slice(0, 8) }));
  // ieee-p1363 = the raw r||s signature format WebCrypto's ECDSA verify expects inside the extension.
  const sig = crypto.sign("sha256", Buffer.from(payload), { key: privateKey, dsaEncoding: "ieee-p1363" });
  return `${CODE_PREFIX}${payload}.${b64url(sig)}`;
}

function loadKey() {
  const value = trialSigningKey.value();
  if (!value) throw new HttpsError("failed-precondition", "Trial signing key is not configured.");
  return crypto.createPrivateKey({ key: Buffer.from(value.trim(), "base64"), format: "der", type: "pkcs8" });
}

export const startTrial = onCall(
  { region: "us-central1", cors: true, invoker: "public", secrets: [trialSigningKey] },
  async (request) => {
    const token = request.auth?.token;
    if (!token?.email) throw new HttpsError("unauthenticated", "Sign in with Google to start your free trial.");
    if (token.email_verified !== true) {
      throw new HttpsError("failed-precondition", "Your Google email is not verified.");
    }

    const normalized = normalizeEmail(token.email);
    const id = crypto.createHash("sha256").update(normalized).digest("hex");
    const ref = getFirestore().collection("trials").doc(id);
    const now = Date.now();

    const record = await getFirestore().runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (snap.exists) {
        tx.update(ref, { lastSeenAt: FieldValue.serverTimestamp(), visits: FieldValue.increment(1) });
        return { startedAt: snap.data().startedAt, expiresAt: snap.data().expiresAt, fresh: false };
      }
      const startedAt = now;
      const expiresAt = now + TRIAL_HOURS * 3600 * 1000;
      tx.set(ref, {
        email: String(token.email).toLowerCase(),
        normalizedEmail: normalized,
        uid: request.auth.uid,
        startedAt,
        expiresAt,
        visits: 1,
        createdAt: FieldValue.serverTimestamp(),
        lastSeenAt: FieldValue.serverTimestamp(),
      });
      return { startedAt, expiresAt, fresh: true };
    });

    if (now >= record.expiresAt) {
      // This email already used its trial. No code is issued.
      return { ok: true, expired: true, startedAt: record.startedAt, expiresAt: record.expiresAt };
    }
    const code = signTrialCode(loadKey(), { ...record, id });
    return { ok: true, expired: false, fresh: record.fresh, code, startedAt: record.startedAt, expiresAt: record.expiresAt };
  },
);
