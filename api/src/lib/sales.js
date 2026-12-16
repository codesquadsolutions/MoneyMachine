import { query } from "../db.js";
import { updateCrmSubscriptionStatus, upsertPaidCustomerFromPayment } from "./crmService.js";
import { commissionFromSale, normalizeCode } from "./util.js";

const PAYMENT_EVENTS = new Set(["payment.succeeded", "subscription.renewed"]);
const SUBSCRIPTION_EVENTS = new Set([
  "subscription.active",
  "subscription.renewed",
  "subscription.on_hold",
  "subscription.cancelled",
  "subscription.expired",
]);

const REVERSAL_EVENTS = new Set(["refund.succeeded"]);

export function extractOrderKey(event) {
  const data = event?.data || {};
  return (
    data.payment_id ||
    data.subscription_id ||
    data.id ||
    event?.data?.payload?.payment_id ||
    ""
  );
}

export function extractAmountCents(event) {
  const data = event?.data || {};
  const raw = data.total_amount ?? data.amount ?? data.amount_cents ?? data.billing_amount ?? 0;
  return Math.max(0, Math.floor(Number(raw) || 0));
}

export function extractCouponCode(event) {
  const data = event?.data || {};
  const meta = data.metadata || data.custom_data || {};
  if (meta.referral_code) return normalizeCode(meta.referral_code);
  if (meta.coupon_code) return normalizeCode(meta.coupon_code);
  const codes = data.discount_codes || data.discount_code;
  if (Array.isArray(codes) && codes.length) return normalizeCode(codes[0]);
  if (typeof codes === "string" && codes) return normalizeCode(codes);
  return "";
}

function customerDetails(event) {
  const data = event?.data || {};
  const customer = data.customer || data.customer_details || {};
  return {
    email: String(customer.email || data.customer_email || data.email || "").slice(0, 320),
    name: String(customer.name || data.customer_name || data.name || "").slice(0, 240),
  };
}

async function recordPayment(event, webhookId, affiliateId = null) {
  const type = String(event?.type || "");
  const paymentId = String(extractOrderKey(event) || webhookId || "");
  if (!paymentId) return null;
  const data = event?.data || {};
  const customer = customerDetails(event);
  const paidAt = event?.timestamp || data.created_at || data.order_date || new Date().toISOString();
  const subscriptionId = String(data.subscription_id || "");
  const isSubscription = Boolean(subscriptionId);
  await query(
    `INSERT INTO payment_records (
      id, subscription_id, customer_email, customer_name, amount_cents, currency, status,
      purchase_type, subscription_status, event_type, coupon_code, affiliate_id, paid_at
    ) VALUES ($1,$2,$3,$4,$5,$6,'paid',$7,$8,$9,$10,$11,$12)
    ON CONFLICT (id) DO UPDATE SET
      subscription_id = EXCLUDED.subscription_id,
      customer_email = COALESCE(NULLIF(EXCLUDED.customer_email, ''), payment_records.customer_email),
      customer_name = COALESCE(NULLIF(EXCLUDED.customer_name, ''), payment_records.customer_name),
      amount_cents = EXCLUDED.amount_cents,
      currency = EXCLUDED.currency,
      status = 'paid',
      purchase_type = EXCLUDED.purchase_type,
      subscription_status = CASE WHEN EXCLUDED.subscription_status <> '' THEN EXCLUDED.subscription_status ELSE payment_records.subscription_status END,
      event_type = EXCLUDED.event_type,
      coupon_code = COALESCE(NULLIF(EXCLUDED.coupon_code, ''), payment_records.coupon_code),
      affiliate_id = COALESCE(EXCLUDED.affiliate_id, payment_records.affiliate_id),
      paid_at = EXCLUDED.paid_at,
      updated_at = NOW()`,
    [
      paymentId,
      String(data.subscription_id || ""),
      customer.email,
      customer.name,
      extractAmountCents(event),
      data.currency || "USD",
      isSubscription ? "subscription" : "one_time",
      isSubscription ? "active" : "",
      type,
      extractCouponCode(event),
      affiliateId,
      paidAt,
    ],
  );
  return paymentId;
}

async function syncSubscription(event) {
  const data = event?.data || {};
  const subscriptionId = String(data.subscription_id || data.id || "");
  if (!subscriptionId) return null;
  const customer = customerDetails(event);
  const status = String(event?.type || "").replace("subscription.", "");
  const paymentId = String(data.payment_id || data?.payload?.payment_id || "");
  if (paymentId) {
    await query(
      `UPDATE payment_records
       SET subscription_id = $2, purchase_type = 'subscription', subscription_status = $3, updated_at = NOW()
       WHERE id = $1`,
      [paymentId, subscriptionId, status],
    );
  } else if (customer.email) {
    await query(
      `UPDATE payment_records
       SET subscription_id = $2, purchase_type = 'subscription', subscription_status = $3, updated_at = NOW()
       WHERE id = (
         SELECT id FROM payment_records
         WHERE customer_email = $1 AND paid_at >= NOW() - INTERVAL '10 minutes'
         ORDER BY paid_at DESC NULLS LAST, created_at DESC LIMIT 1
       )`,
      [customer.email, subscriptionId, status],
    );
  }
  if (customer.email && status) {
    try {
      await updateCrmSubscriptionStatus({ email: customer.email, status });
    } catch (err) {
      console.error("[crm] subscription status update failed", err?.message || err);
    }
  }
  return subscriptionId;
}

export async function lookupAffiliateByCode(code) {
  const normalized = normalizeCode(code);
  if (!normalized) return null;
  const { rows } = await query(
    `SELECT a.* FROM affiliate_codes c
     JOIN affiliates a ON a.id = c.affiliate_id
     WHERE c.code = $1 AND c.active = TRUE AND a.status = 'active'
     LIMIT 1`,
    [normalized],
  );
  if (!rows[0]) return null;
  const row = rows[0];
  return {
    id: row.id,
    commissionRateBps: row.commission_rate_bps,
    couponCode: row.coupon_code,
    status: row.status,
  };
}

export async function processAffiliateSale(event, webhookId) {
  const type = String(event?.type || "");
  if (REVERSAL_EVENTS.has(type)) {
    return reverseConversion(event, webhookId);
  }
  const subscriptionId = SUBSCRIPTION_EVENTS.has(type) ? await syncSubscription(event) : null;
  if (!PAYMENT_EVENTS.has(type)) {
    return { ok: true, subscriptionId, reason: "subscription_status" };
  }

  const couponCode = extractCouponCode(event);
  const affiliate = couponCode ? await lookupAffiliateByCode(couponCode) : null;
  const paymentId = await recordPayment(event, webhookId, affiliate?.id || null);
  const customer = customerDetails(event);
  if (customer.email) {
    try {
      const paidAt =
        event?.timestamp || event?.data?.created_at || event?.data?.order_date || null;
      const { rows: totals } = await query(
        `SELECT
           COALESCE(SUM(amount_cents), 0)::int AS total_cents,
           COALESCE(MAX(NULLIF(TRIM(currency), '')), 'USD') AS currency,
           MAX(paid_at) AS last_paid_at
         FROM payment_records
         WHERE status = 'paid' AND LOWER(TRIM(customer_email)) = LOWER(TRIM($1))`,
        [customer.email],
      );
      const total = totals[0] || {};
      const subId = String(event?.data?.subscription_id || subscriptionId || "");
      await upsertPaidCustomerFromPayment({
        email: customer.email,
        name: customer.name,
        paidAt: total.last_paid_at || paidAt,
        paymentId,
        amountCents: total.total_cents ?? extractAmountCents(event),
        currency: total.currency || event?.data?.currency || "USD",
        subscriptionStatus: subId ? "active" : "",
        purchaseType: subId ? "subscription" : "one_time",
        subscriptionId: subId,
      });
    } catch (err) {
      console.error("[crm] paid customer upsert failed", err?.message || err);
    }
  }
  if (!couponCode) return { ok: true, paymentId, reason: "no_coupon" };
  if (!affiliate) return { ok: true, paymentId, reason: "unknown_coupon" };

  const orderKey = String(extractOrderKey(event) || webhookId || "");
  if (!orderKey) return { skipped: true, reason: "no_order_id" };

  const existing = await query(`SELECT id FROM affiliate_conversions WHERE id = $1 OR order_id = $1 LIMIT 1`, [
    orderKey,
  ]);
  if (existing.rows[0]) {
    return { skipped: true, reason: "duplicate", conversionId: existing.rows[0].id };
  }

  const saleAmountCents = extractAmountCents(event);
  const commissionAmountCents = commissionFromSale(saleAmountCents, affiliate.commissionRateBps);
  const orderAt =
    event?.timestamp || event?.data?.created_at || event?.data?.order_date || new Date().toISOString();

  await query(
    `INSERT INTO affiliate_conversions (
      id, affiliate_id, order_id, sale_amount_cents, commission_amount_cents, currency, coupon_code, status, event_type, order_at
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,'pending',$8,$9)`,
    [
      orderKey,
      affiliate.id,
      orderKey,
      saleAmountCents,
      commissionAmountCents,
      event?.data?.currency || "USD",
      couponCode,
      type,
      orderAt,
    ],
  );

  return { ok: true, conversionId: orderKey, affiliateId: affiliate.id, commissionAmountCents };
}

async function reverseConversion(event, webhookId) {
  const paymentId =
    event?.data?.payment_id ||
    event?.data?.original_payment_id ||
    event?.data?.subscription_id ||
    "";
  if (!paymentId) return { skipped: true, reason: "no_payment_for_reversal" };
  await query(
    `UPDATE payment_records SET status = 'refunded', event_type = $2, updated_at = NOW() WHERE id = $1`,
    [String(paymentId), String(event?.type || "refund.succeeded")],
  );
  const result = await query(
    `UPDATE affiliate_conversions
     SET status = 'reversed', updated_at = NOW()
     WHERE id = $1 OR order_id = $1`,
    [String(paymentId)],
  );
  if (!result.rowCount) return { skipped: true, reason: "conversion_not_found" };
  return { ok: true, reversed: true, webhookId: webhookId || "" };
}
