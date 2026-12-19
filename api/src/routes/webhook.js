import { Router } from "express";
import { query } from "../db.js";
import { processAffiliateSale } from "../lib/sales.js";
import { verifyDodoWebhookEvent } from "../lib/verifyWebhook.js";

const router = Router();

function asResultObject(value) {
  if (!value) return {};
  if (typeof value === "object") return value;
  try {
    const parsed = JSON.parse(String(value));
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

router.post("/dodo", async (req, res) => {
  const signingSecret = String(process.env.DODO_PAYMENTS_WEBHOOK_KEY || "").trim();
  if (!signingSecret) {
    res.status(503).json({ error: "Webhook signing secret is not configured." });
    return;
  }

  const rawBody = Buffer.isBuffer(req.body)
    ? req.body
    : Buffer.from(typeof req.body === "string" ? req.body : JSON.stringify(req.body || {}));

  if (!rawBody.length) {
    res.status(400).json({ error: "Missing raw body." });
    return;
  }

  const headerRecord = {
    "webhook-id": req.get("webhook-id") || "",
    "webhook-timestamp": req.get("webhook-timestamp") || "",
    "webhook-signature": req.get("webhook-signature") || "",
  };

  let event;
  try {
    event = verifyDodoWebhookEvent(signingSecret, rawBody, headerRecord);
  } catch (err) {
    console.error("dodo webhook verify failed", err?.message || err);
    res.status(401).json({ error: "Invalid signature" });
    return;
  }

  const webhookId = String(req.get("webhook-id") || "").trim();
  let claimed = false;

  if (webhookId) {
    const existing = await query(`SELECT result_json FROM webhook_dedup WHERE id = $1`, [webhookId]);
    if (existing.rows[0] && existing.rows[0].result_json != null) {
      res.json({ received: true, duplicate: true, ...asResultObject(existing.rows[0].result_json) });
      return;
    }

    const claim = await query(
      `INSERT INTO webhook_dedup (id, type, result_json) VALUES ($1, $2, NULL)
       ON CONFLICT (id) DO NOTHING
       RETURNING id`,
      [webhookId, event.type || ""],
    );

    if (!claim.rows[0]) {
      const again = await query(`SELECT result_json FROM webhook_dedup WHERE id = $1`, [webhookId]);
      if (again.rows[0]?.result_json != null) {
        res.json({ received: true, duplicate: true, ...asResultObject(again.rows[0].result_json) });
        return;
      }
      // Another worker holds the claim with no result yet.
      res.json({ received: true, duplicate: true, processing: true });
      return;
    }
    claimed = true;
  }

  try {
    const result = await processAffiliateSale(event, webhookId);
    if (webhookId) {
      await query(`UPDATE webhook_dedup SET type = $2, result_json = $3::jsonb WHERE id = $1`, [
        webhookId,
        event.type || "",
        JSON.stringify(result),
      ]);
    }
    res.json({ received: true, ...result });
  } catch (err) {
    if (claimed && webhookId) {
      // Release the claim so Dodo retries can reprocess a failed handler.
      await query(`DELETE FROM webhook_dedup WHERE id = $1 AND result_json IS NULL`, [webhookId]).catch(() => {});
    }
    console.error("dodo webhook handler failed", err?.message || err);
    res.status(500).json({ error: "Webhook processing failed." });
  }
});

export default router;
