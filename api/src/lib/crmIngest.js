import crypto from "node:crypto";
import { ingestCrmLead } from "./crmService.js";
import { crmIngestSecret } from "../middleware/security.js";

function secretsEqual(a, b) {
  const leftStr = String(a);
  const rightStr = String(b);
  const max = Math.max(leftStr.length, rightStr.length, 1);
  const left = Buffer.alloc(max);
  const right = Buffer.alloc(max);
  Buffer.from(leftStr, "utf8").copy(left);
  Buffer.from(rightStr, "utf8").copy(right);
  return crypto.timingSafeEqual(left, right) && leftStr.length === rightStr.length;
}

/**
 * Public CRM lead upsert for chat / Meta Lead Ads / forms.
 * Auth: CRM_INGEST_SECRET via header x-crm-secret only (no body.secret).
 */
export async function handleCrmIngest(req, res) {
  try {
    const secret = crmIngestSecret();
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
