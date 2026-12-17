import { query, newId } from "../db.js";
import { lookupFirebaseIdToken } from "./firebaseAuth.js";
import { resolveEntitlementForEmail } from "./entitlementService.js";
import { normalizeEmail } from "./trialService.js";
import { httpError } from "./httpError.js";

export const REVIEW_STATUSES = ["pending", "approved", "rejected"];

function clip(value, max) {
  return String(value ?? "").trim().slice(0, max);
}

/** @returns {number} 1–5, or throws */
function parseRating(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 5) {
    throw httpError(400, "Pick a star rating from 1 to 5.", "invalid-argument");
  }
  return n;
}

function toReview(row, { publicView = false } = {}) {
  if (!row) return null;
  const rating = Number(row.rating) || 0;
  if (publicView) {
    return {
      id: row.id,
      quote: row.quote,
      name: row.display_name,
      role: row.role || "",
      rating: rating >= 1 && rating <= 5 ? rating : 0,
    };
  }
  return {
    id: row.id,
    uid: row.uid || "",
    email: row.email,
    displayName: row.display_name,
    role: row.role || "",
    quote: row.quote,
    rating: rating >= 1 && rating <= 5 ? rating : 0,
    status: row.status,
    adminNote: row.admin_note || "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    reviewedAt: row.reviewed_at,
  };
}

async function verifyBearer(req) {
  const header = String(req.get("authorization") || "");
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) throw httpError(401, "Sign in with Google to submit a review.", "unauthenticated");
  try {
    const user = await lookupFirebaseIdToken(token);
    if (user.email_verified !== true) {
      throw httpError(400, "Your Google email is not verified.", "failed-precondition");
    }
    return user;
  } catch (err) {
    if (err.status) throw err;
    throw httpError(401, "Sign in with Google to submit a review.", "unauthenticated");
  }
}

/** Eligible to submit = trial record OR active Pro. Appear = approved only. */
export async function checkReviewEligibility(emailRaw) {
  const email = String(emailRaw || "").trim().toLowerCase();
  const normalized = normalizeEmail(email);
  if (!normalized || !normalized.includes("@")) {
    return { eligible: false, path: "" };
  }

  const trial = await query(`SELECT 1 FROM trials WHERE normalized_email = $1 LIMIT 1`, [normalized]);
  if (trial.rows[0]) return { eligible: true, path: "trial" };

  try {
    const ent = await resolveEntitlementForEmail(email);
    if (ent.pro) return { eligible: true, path: "pro" };
  } catch {
    /* invalid email already handled */
  }
  return { eligible: false, path: "" };
}

export async function listApprovedReviews() {
  const { rows } = await query(
    `SELECT id, display_name, role, quote, rating
     FROM product_reviews
     WHERE status = 'approved'
     ORDER BY reviewed_at DESC NULLS LAST, created_at DESC
     LIMIT 100`,
  );
  return rows.map((row) => toReview(row, { publicView: true }));
}

export async function getApprovedRatingSummary() {
  const { rows } = await query(
    `SELECT COUNT(*)::int AS count,
            ROUND(AVG(rating)::numeric, 1)::float AS average
     FROM product_reviews
     WHERE status = 'approved' AND rating BETWEEN 1 AND 5`,
  );
  const count = rows[0]?.count || 0;
  const average = count ? Number(rows[0].average) || 0 : 0;
  return { count, average };
}

export async function listReviews() {
  const { rows } = await query(`SELECT * FROM product_reviews ORDER BY created_at DESC LIMIT 2000`);
  return rows.map((row) => toReview(row));
}

export async function getReview(id) {
  const { rows } = await query(`SELECT * FROM product_reviews WHERE id = $1`, [id]);
  return rows[0] ? toReview(rows[0]) : null;
}

export async function updateReview(id, fields = {}) {
  const existing = await getReview(id);
  if (!existing) return null;
  const status = REVIEW_STATUSES.includes(fields.status) ? fields.status : existing.status;
  const adminNote = fields.adminNote === undefined ? existing.adminNote : clip(fields.adminNote, 4000);
  const statusChanged = status !== existing.status;
  await query(
    `UPDATE product_reviews
     SET status = $2,
         admin_note = $3,
         updated_at = NOW(),
         reviewed_at = CASE WHEN $4::boolean THEN NOW() ELSE reviewed_at END
     WHERE id = $1`,
    [id, status, adminNote, statusChanged],
  );
  return getReview(id);
}

export async function removeReview(id) {
  await query(`DELETE FROM product_reviews WHERE id = $1`, [id]);
}

export async function handleReviewsList(_req, res) {
  try {
    const [reviews, summary] = await Promise.all([listApprovedReviews(), getApprovedRatingSummary()]);
    res.json({ reviews, summary });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || "Could not load reviews." });
  }
}

export async function handleReviewEligibility(req, res) {
  try {
    const user = await verifyBearer(req);
    const check = await checkReviewEligibility(user.email);
    res.json({
      ok: true,
      eligible: check.eligible,
      path: check.path,
      email: user.email,
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || "Could not check eligibility.", code: err.code });
  }
}

export async function handleReviewSubmit(req, res) {
  try {
    const body = req.body || {};
    if (body.hp) {
      res.json({ ok: true });
      return;
    }

    const user = await verifyBearer(req);
    const check = await checkReviewEligibility(user.email);
    if (!check.eligible) {
      throw httpError(
        403,
        "Reviews are for Flipur trial or Pro users. Start a free trial or subscribe first.",
        "permission-denied",
      );
    }

    const displayName = clip(body.displayName || body.name, 60);
    const role = clip(body.role, 80);
    const quote = clip(body.quote || body.message, 800);
    const rating = parseRating(body.rating);

    if (displayName.length < 2) {
      throw httpError(400, "Add a display name (first name or initials is fine).", "invalid-argument");
    }
    if (quote.length < 20) {
      throw httpError(400, "Write a short review (at least a couple of sentences).", "invalid-argument");
    }

    const normalized = normalizeEmail(user.email);
    const pending = await query(
      `SELECT id FROM product_reviews
       WHERE normalized_email = $1 AND status = 'pending'
       ORDER BY created_at DESC LIMIT 1`,
      [normalized],
    );

    if (pending.rows[0]) {
      await query(
        `UPDATE product_reviews
         SET display_name = $2, role = $3, quote = $4, rating = $5, uid = $6, updated_at = NOW()
         WHERE id = $1`,
        [pending.rows[0].id, displayName, role, quote, rating, user.uid || ""],
      );
      res.json({ ok: true, id: pending.rows[0].id, updated: true });
      return;
    }

    const id = newId();
    await query(
      `INSERT INTO product_reviews
         (id, uid, email, normalized_email, display_name, role, quote, rating, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'pending')`,
      [id, user.uid || "", user.email, normalized, displayName, role, quote, rating],
    );
    res.json({ ok: true, id, updated: false });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || "Could not submit review.", code: err.code });
  }
}
