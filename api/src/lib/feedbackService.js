import { query, newId } from "../db.js";

export const FEEDBACK_CATEGORIES = ["platform_request", "feature", "issue", "appreciation"];
export const FEEDBACK_STATUSES = ["new", "in_progress", "resolved"];

const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 10;
const recentByIp = new Map();

function clip(value, max) {
  return String(value ?? "").trim().slice(0, max);
}

function clientIp(req) {
  const forwarded = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  return forwarded || req.socket?.remoteAddress || "";
}

function rateLimited(ip) {
  if (!ip) return false;
  const now = Date.now();
  const hits = (recentByIp.get(ip) || []).filter((at) => now - at < RATE_WINDOW_MS);
  hits.push(now);
  recentByIp.set(ip, hits);
  return hits.length > RATE_MAX;
}

function toFeedback(row) {
  return {
    id: row.id,
    category: row.category,
    platformName: row.platform_name,
    message: row.message,
    contact: row.contact,
    source: row.source,
    status: row.status,
    adminNote: row.admin_note,
    pageUrl: row.page_url,
    userAgent: row.user_agent,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listFeedback() {
  const { rows } = await query(`SELECT * FROM feedback ORDER BY created_at DESC LIMIT 2000`);
  return rows.map(toFeedback);
}

export async function getFeedback(id) {
  const { rows } = await query(`SELECT * FROM feedback WHERE id = $1`, [id]);
  return rows[0] ? toFeedback(rows[0]) : null;
}

export async function updateFeedback(id, fields = {}) {
  const existing = await getFeedback(id);
  if (!existing) return null;
  const status = FEEDBACK_STATUSES.includes(fields.status) ? fields.status : existing.status;
  const adminNote = fields.adminNote === undefined ? existing.adminNote : clip(fields.adminNote, 4000);
  await query(`UPDATE feedback SET status = $2, admin_note = $3, updated_at = NOW() WHERE id = $1`, [
    id,
    status,
    adminNote,
  ]);
  return getFeedback(id);
}

export async function removeFeedback(id) {
  await query(`DELETE FROM feedback WHERE id = $1`, [id]);
}

export async function handleFeedbackSubmit(req, res) {
  try {
    const body = req.body || {};
    // Honeypot filled: pretend success so bots don't retry.
    if (body.hp) {
      res.json({ ok: true });
      return;
    }

    const ip = clientIp(req);
    if (rateLimited(ip)) {
      res.status(429).json({ error: "Too many messages. Please try again in a few minutes." });
      return;
    }

    const category = FEEDBACK_CATEGORIES.includes(body.category) ? body.category : "feature";
    const platformName = clip(body.platformName, 80);
    const message = clip(body.message, 2000);
    const contact = clip(body.contact, 120);

    if (category === "platform_request" && !platformName) {
      res.status(400).json({ error: "Tell us which trading platform or web terminal you want." });
      return;
    }
    if (category !== "platform_request" && message.length < 3) {
      res.status(400).json({ error: "Add a short message." });
      return;
    }

    const id = newId();
    await query(
      `INSERT INTO feedback (id, category, platform_name, message, contact, source, page_url, user_agent, ip)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [
        id,
        category,
        platformName,
        message,
        contact,
        clip(body.source || "website", 40),
        clip(body.pageUrl, 500),
        clip(req.headers["user-agent"], 500),
        ip,
      ],
    );
    res.json({ ok: true, id });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || "Could not send feedback." });
  }
}
