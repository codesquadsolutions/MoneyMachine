import crypto from "node:crypto";
import { ingestCrmLead } from "./crmService.js";

function secretsEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  if (left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}

/**
 * Public CRM lead upsert for chat / Meta Lead Ads / forms.
 * Auth: CRM_INGEST_SECRET via header x-crm-secret only (no body.secret).
 */
export async function handleCrmIngest(req, res) {
  try {
    const secret = process.env.CRM_INGEST_SECRET || "";
    const provided = req.get("x-crm-secret") || "";
    if (!secret || !secretsEqual(secret, provided)) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const payload = { ...(req.body || {}) };
    delete payload.secret;
    const lead = await ingestCrmLead(payload);
    return res.json({ ok: true, leadId: lead.id });
  } catch (err) {
    console.error("[crm-ingest]", err);
    return res.status(err.status || 500).json({ error: "Ingest failed" });
  }
}
