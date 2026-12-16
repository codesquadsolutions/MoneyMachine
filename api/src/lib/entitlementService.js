import { query, newId } from "../db.js";
import { lookupFirebaseIdToken } from "./firebaseAuth.js";
import { httpError } from "./httpError.js";
import { normalizeEmail } from "./trialService.js";

const ACTIVATIONS_LIMIT = 2;
/** Paid and current only — past_due / on_hold do not unlock Pro. */
const ACTIVE_STATUSES = new Set(["active", "renewed"]);
const INACTIVE_STATUSES = new Set(["cancelled", "canceled", "expired", "failed", "on_hold", "paused", "past_due"]);
const DEVICE_ID_RE = /^[a-zA-Z0-9._:-]{8,120}$/;

function requireDeviceId(raw) {
  const deviceId = String(raw || "").trim().slice(0, 120);
  if (!DEVICE_ID_RE.test(deviceId)) {
    throw httpError(400, "deviceId is invalid.", "invalid-argument");
  }
  return deviceId;
}

async function verifyGoogleBearer(req) {
  const header = String(req.get("authorization") || "");
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) throw httpError(401, "Sign in with Google to check Pro access.", "unauthenticated");
  try {
    const user = await lookupFirebaseIdToken(token);
    if (user.email_verified !== true) {
      throw httpError(400, "Your Google email is not verified.", "failed-precondition");
    }
    return user;
  } catch (err) {
    if (err.status) throw err;
    throw httpError(401, "Sign in with Google to check Pro access.", "unauthenticated");
  }
}

function resolveProFromPayments(rows = []) {
  if (!rows.length) {
    return { pro: false, subscriptionStatus: "", subscriptionId: "", paymentId: "", lastPaidAt: null, amountPaidCents: 0, currency: "USD" };
  }

  let amountPaidCents = 0;
  let currency = "USD";
  let best = null;

  for (const row of rows) {
    amountPaidCents += Math.max(0, Number(row.amount_cents) || 0);
    if (row.currency) currency = row.currency;
    const status = String(row.subscription_status || "").trim().toLowerCase();
    const subId = String(row.subscription_id || "").trim();
    const paidAt = row.paid_at || row.created_at || null;

    let score = 0;
    if (ACTIVE_STATUSES.has(status)) score = 3;
    else if (!status && subId) score = 2; // legacy paid sub with empty status
    else if (INACTIVE_STATUSES.has(status)) score = 0;
    else if (subId) score = 1;

    const candidate = {
      score,
      subscriptionStatus: status || (subId ? "active" : ""),
      subscriptionId: subId,
      paymentId: String(row.id || ""),
      lastPaidAt: paidAt,
      inactive: INACTIVE_STATUSES.has(status),
    };

    if (!best || candidate.score > best.score) best = candidate;
    else if (best && candidate.score === best.score && paidAt && best.lastPaidAt && new Date(paidAt) > new Date(best.lastPaidAt)) {
      best = candidate;
    }
  }

  const pro = Boolean(best && best.score >= 2 && !best.inactive);
  return {
    pro,
    subscriptionStatus: best?.subscriptionStatus || "",
    subscriptionId: best?.subscriptionId || "",
    paymentId: best?.paymentId || "",
    lastPaidAt: best?.lastPaidAt || null,
    amountPaidCents,
    currency,
  };
}

async function loadPaymentRows(email, normalized) {
  const { rows } = await query(
    `SELECT id, customer_email, subscription_id, subscription_status, amount_cents, currency,
            purchase_type, status, paid_at, created_at
     FROM payment_records
     WHERE status = 'paid'
       AND (
         LOWER(TRIM(customer_email)) = LOWER(TRIM($1))
         OR LOWER(TRIM(customer_email)) = LOWER(TRIM($2))
       )
     ORDER BY COALESCE(paid_at, created_at) DESC NULLS LAST
     LIMIT 100`,
    [email, normalized],
  );
  // Extra Gmail-dot safety: keep rows whose normalized email matches
  return rows.filter((row) => normalizeEmail(row.customer_email) === normalized);
}

async function loadCrmSubscription(normalized, email) {
  const { rows } = await query(
    `SELECT email, subscription_status, amount_paid_cents, currency, last_paid_at, last_payment_id
     FROM crm_leads
     WHERE LOWER(TRIM(email)) = LOWER(TRIM($1))
        OR LOWER(TRIM(email)) = LOWER(TRIM($2))
     LIMIT 5`,
    [email, normalized],
  );
  const row = rows.find((r) => normalizeEmail(r.email) === normalized) || rows[0];
  if (!row) return null;
  const status = String(row.subscription_status || "").trim().toLowerCase();
  return {
    subscriptionStatus: status,
    pro: ACTIVE_STATUSES.has(status),
    amountPaidCents: Number(row.amount_paid_cents) || 0,
    currency: row.currency || "USD",
    lastPaidAt: row.last_paid_at || null,
    paymentId: row.last_payment_id || "",
  };
}

async function listDevices(normalized) {
  const { rows } = await query(
    `SELECT id, device_id, device_name, created_at, last_seen_at
     FROM entitlement_devices
     WHERE email_normalized = $1
     ORDER BY last_seen_at DESC NULLS LAST, created_at DESC
     LIMIT 20`,
    [normalized],
  );
  return rows.map((row) => ({
    id: row.id,
    deviceId: row.device_id,
    deviceName: row.device_name || "",
    createdAt: row.created_at,
    lastSeenAt: row.last_seen_at,
  }));
}

export async function resolveEntitlementForEmail(emailRaw) {
  const email = String(emailRaw || "").trim().toLowerCase();
  const normalized = normalizeEmail(email);
  if (!normalized || !normalized.includes("@")) {
    throw httpError(400, "Valid email is required.", "invalid-argument");
  }

  const payments = await loadPaymentRows(email, normalized);
  const fromPay = resolveProFromPayments(payments);
  const fromCrm = await loadCrmSubscription(normalized, email);

  let pro = fromPay.pro;
  let subscriptionStatus = fromPay.subscriptionStatus;
  let subscriptionId = fromPay.subscriptionId;
  let paymentId = fromPay.paymentId;
  let lastPaidAt = fromPay.lastPaidAt;
  let amountPaidCents = fromPay.amountPaidCents;
  let currency = fromPay.currency;

  if (!pro && fromCrm?.pro) {
    pro = true;
    subscriptionStatus = fromCrm.subscriptionStatus || "active";
    paymentId = fromCrm.paymentId || paymentId;
    lastPaidAt = fromCrm.lastPaidAt || lastPaidAt;
    amountPaidCents = Math.max(amountPaidCents, fromCrm.amountPaidCents || 0);
    currency = fromCrm.currency || currency;
  }

  if (!pro && fromCrm && INACTIVE_STATUSES.has(fromCrm.subscriptionStatus)) {
    subscriptionStatus = fromCrm.subscriptionStatus;
  }

  const devices = await listDevices(normalized);
  return {
    ok: true,
    pro,
    email,
    emailNormalized: normalized,
    subscriptionStatus: subscriptionStatus || (pro ? "active" : ""),
    subscriptionId,
    paymentId,
    lastPaidAt,
    amountPaidCents,
    currency,
    activationsLimit: ACTIVATIONS_LIMIT,
    devicesUsed: devices.length,
    devices,
    source: pro ? (fromPay.pro ? "payment_records" : "crm_leads") : "none",
  };
}

/**
 * GET|POST /api/entitlement
 * Authorization: Bearer <Firebase Google ID token>
 */
export async function handleEntitlement(req, res) {
  try {
    const user = await verifyGoogleBearer(req);
    const body = await resolveEntitlementForEmail(user.email);
    res.json(body);
  } catch (err) {
    const status = err.status || 500;
    console.error("[entitlement]", err.message || err);
    res.status(status).json({ error: err.message || "Could not check Pro access.", code: err.code || undefined });
  }
}

/**
 * POST /api/entitlement/claim
 * Body: { deviceId, deviceName? }
 * Registers this browser/device against the signed-in Pro email (max 2).
 */
export async function handleEntitlementClaim(req, res) {
  try {
    const user = await verifyGoogleBearer(req);
    const deviceId = requireDeviceId(req.body?.deviceId || req.body?.device_id);
    const deviceName = String(req.body?.deviceName || req.body?.device_name || "").trim().slice(0, 120);

    const entitlement = await resolveEntitlementForEmail(user.email);
    if (!entitlement.pro) {
      throw httpError(403, "No active Flipur Pro subscription for this Google account.", "permission-denied");
    }

    const normalized = entitlement.emailNormalized;
    const existing = await query(
      `SELECT id FROM entitlement_devices WHERE email_normalized = $1 AND device_id = $2 LIMIT 1`,
      [normalized, deviceId],
    );
    if (existing.rows[0]) {
      await query(
        `UPDATE entitlement_devices
         SET device_name = COALESCE(NULLIF($2, ''), device_name), last_seen_at = NOW()
         WHERE id = $1`,
        [existing.rows[0].id, deviceName],
      );
      const refreshed = await resolveEntitlementForEmail(user.email);
      return res.json({ ...refreshed, claimed: true, alreadyRegistered: true });
    }

    const { rows: countRows } = await query(
      `SELECT COUNT(*)::int AS n FROM entitlement_devices WHERE email_normalized = $1`,
      [normalized],
    );
    if ((countRows[0]?.n || 0) >= ACTIVATIONS_LIMIT) {
      throw httpError(
        403,
        `This Pro license is already active on ${ACTIVATIONS_LIMIT} devices. Remove one from another browser, then try again.`,
        "resource-exhausted",
      );
    }

    await query(
      `INSERT INTO entitlement_devices (id, email_normalized, device_id, device_name)
       VALUES ($1,$2,$3,$4)`,
      [newId(), normalized, deviceId, deviceName],
    );

    const refreshed = await resolveEntitlementForEmail(user.email);
    res.json({ ...refreshed, claimed: true, alreadyRegistered: false });
  } catch (err) {
    const status = err.status || 500;
    console.error("[entitlement/claim]", err.message || err);
    res.status(status).json({ error: err.message || "Could not claim device.", code: err.code || undefined });
  }
}

/**
 * POST /api/entitlement/release
 * Body: { deviceId }
 * Frees a device slot for this Google account.
 */
export async function handleEntitlementRelease(req, res) {
  try {
    const user = await verifyGoogleBearer(req);
    const deviceId = requireDeviceId(req.body?.deviceId || req.body?.device_id);
    const normalized = normalizeEmail(user.email);
    await query(`DELETE FROM entitlement_devices WHERE email_normalized = $1 AND device_id = $2`, [
      normalized,
      deviceId,
    ]);
    const refreshed = await resolveEntitlementForEmail(user.email);
    res.json({ ...refreshed, released: true });
  } catch (err) {
    const status = err.status || 500;
    console.error("[entitlement/release]", err.message || err);
    res.status(status).json({ error: err.message || "Could not release device.", code: err.code || undefined });
  }
}
