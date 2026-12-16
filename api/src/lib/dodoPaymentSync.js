import { query } from "../db.js";
import { dodoApiConfigured, dodoClient } from "./dodo.js";

/**
 * Pull succeeded Dodo payments into payment_records when webhooks were missed.
 * paid_at comes from Dodo created_at — never "now".
 */
export async function syncSucceededPaymentsFromDodoApi({ maxPages = 10 } = {}) {
  if (!dodoApiConfigured()) return { ok: false, reason: "no_api_key", upserted: 0 };
  const client = dodoClient();
  if (!client) return { ok: false, reason: "no_client", upserted: 0 };

  const activeSubById = new Map();
  try {
    for (let page = 0; page < maxPages; page += 1) {
      const res = await client.subscriptions.list({ page_number: page, page_size: 100, status: "active" });
      const items = res?.items || [];
      for (const sub of items) {
        const id = String(sub.subscription_id || "");
        if (id) activeSubById.set(id, String(sub.status || "active"));
      }
      if (items.length < 100) break;
    }
  } catch (err) {
    console.error("[dodo] subscriptions.list failed", err?.message || err);
  }

  let upserted = 0;
  for (let page = 0; page < maxPages; page += 1) {
    const res = await client.payments.list({ page_number: page, page_size: 100 });
    const items = res?.items || [];
    for (const payment of items) {
      if (String(payment.status || "") !== "succeeded") continue;
      const paymentId = String(payment.payment_id || "");
      if (!paymentId) continue;
      const email = String(payment.customer?.email || "").trim().toLowerCase();
      if (!email) continue;
      const subscriptionId = String(payment.subscription_id || payment.subscription_ids?.[0] || "");
      let subStatus = "";
      if (subscriptionId) {
        if (activeSubById.has(subscriptionId)) subStatus = activeSubById.get(subscriptionId);
        else if (activeSubById.size > 0) subStatus = "cancelled";
        else subStatus = "active"; // subscriptions.list unavailable — treat paid sub as ongoing
      }
      const paidAt = payment.created_at || null;
      const amountCents = Math.max(0, Math.floor(Number(payment.total_amount) || 0));
      await query(
        `INSERT INTO payment_records (
          id, subscription_id, customer_email, customer_name, amount_cents, currency, status,
          purchase_type, subscription_status, event_type, coupon_code, affiliate_id, paid_at
        ) VALUES ($1,$2,$3,$4,$5,$6,'paid',$7,$8,'dodo.api.sync','',$9,$10)
        ON CONFLICT (id) DO UPDATE SET
          subscription_id = COALESCE(NULLIF(EXCLUDED.subscription_id, ''), payment_records.subscription_id),
          customer_email = COALESCE(NULLIF(EXCLUDED.customer_email, ''), payment_records.customer_email),
          customer_name = COALESCE(NULLIF(EXCLUDED.customer_name, ''), payment_records.customer_name),
          amount_cents = EXCLUDED.amount_cents,
          currency = EXCLUDED.currency,
          status = 'paid',
          purchase_type = EXCLUDED.purchase_type,
          subscription_status = CASE
            WHEN EXCLUDED.subscription_status <> '' THEN EXCLUDED.subscription_status
            ELSE payment_records.subscription_status
          END,
          paid_at = COALESCE(EXCLUDED.paid_at, payment_records.paid_at),
          updated_at = NOW()`,
        [
          paymentId,
          subscriptionId,
          email,
          String(payment.customer?.name || "").trim(),
          amountCents,
          payment.currency || "USD",
          subscriptionId ? "subscription" : "one_time",
          subStatus,
          null,
          paidAt,
        ],
      );
      upserted += 1;
    }
    if (items.length < 100) break;
  }

  return { ok: true, upserted, activeSubscriptions: activeSubById.size };
}
