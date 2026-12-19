import DodoPayments from "dodopayments";
import { FLIPUR_DODO_PRODUCT_IDS } from "./dodoProducts.js";
import { siteOrigin } from "./constants.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function env(name, fallback = "") {
  return String(process.env[name] || fallback).trim();
}

function environment() {
  return process.env.DODO_PAYMENTS_ENVIRONMENT === "live_mode" ? "live_mode" : "test_mode";
}

function clientError(message, code) {
  const error = new Error(message);
  error.code = code;
  error.status = 400;
  return error;
}

export function dodoClient() {
  const bearer = env("DODO_PAYMENTS_API_KEY");
  if (!bearer) return null;
  return new DodoPayments({
    bearerToken: bearer,
    environment: environment(),
    webhookKey: env("DODO_PAYMENTS_WEBHOOK_KEY") || undefined,
  });
}

export function dodoApiConfigured() {
  return Boolean(env("DODO_PAYMENTS_API_KEY"));
}

function isNotFound(err) {
  const status = err?.status || err?.statusCode || err?.status_code;
  return status === 404;
}

async function listAllDiscounts(client) {
  const found = [];
  const pager = client.discounts.list({ page_size: 100, page_number: 0 });
  if (pager && typeof pager[Symbol.asyncIterator] === "function") {
    for await (const item of pager) found.push(item);
    return found;
  }
  const page = await pager;
  return page?.items || page?.data || [];
}

/** SDK 1.53 has no retrieveByCode; later SDKs do. Fall back to listing by code. */
async function lookupDiscount(client, code) {
  const normalized = String(code || "").trim().toUpperCase();
  if (!normalized) return null;
  if (typeof client.discounts.retrieveByCode === "function") {
    try {
      return await client.discounts.retrieveByCode(normalized);
    } catch (err) {
      if (isNotFound(err)) return null;
      console.error("dodo.discounts.retrieveByCode", err.message || err);
      throw clientError("Could not verify the discount code. Try again.", "failed-precondition");
    }
  }
  try {
    const all = await listAllDiscounts(client);
    return all.find((item) => String(item.code || "").toUpperCase() === normalized) || null;
  } catch (err) {
    console.error("dodo.discounts.list", err.message || err);
    throw clientError("Could not verify the discount code. Try again.", "failed-precondition");
  }
}

function discountUsable(discount) {
  if (!discount?.code) return false;
  if (discount.expires_at) {
    const exp = Date.parse(discount.expires_at);
    if (Number.isFinite(exp) && exp < Date.now()) return false;
  }
  if (discount.usage_limit != null && Number(discount.times_used) >= Number(discount.usage_limit)) {
    return false;
  }
  return true;
}

/** @returns {Promise<string|null>} discount id */
export async function ensureDodoDiscount({ code, affiliateId, commissionBps, required = false }) {
  const client = dodoClient();
  if (!client) return null;
  const normalized = String(code).toUpperCase();
  try {
    const existing = await lookupDiscount(client, normalized);
    if (existing) return existing.discount_id || existing.id || null;
  } catch (err) {
    if (required) throw err;
    console.error("dodo.discounts.lookup failed", err.message || err);
  }
  try {
    const created = await client.discounts.create({
      type: "percentage",
      amount: 500,
      code: normalized,
      metadata: { affiliateId, commissionBps: String(commissionBps) },
    });
    return created.discount_id || created.id || null;
  } catch (err) {
    console.error("dodo.discounts.create failed", err.message || err);
    if (required) {
      const error = new Error("Could not create the affiliate coupon in Dodo Payments. Try again after resolving the Dodo error.");
      error.code = "dodo_discount_create_failed";
      throw error;
    }
    return null;
  }
}

function resolveProductId(plan) {
  const yearly = env("DODO_FLIPUR_PRODUCT_ID_YEARLY") || FLIPUR_DODO_PRODUCT_IDS.yearly;
  const monthly =
    env("DODO_FLIPUR_PRODUCT_ID_MONTHLY") ||
    env("DODO_FLIPUR_PRODUCT_ID") ||
    FLIPUR_DODO_PRODUCT_IDS.monthly;
  if (plan === "yearly") return yearly || null;
  return monthly || null;
}

const AUTORENEW_PERCENT = 5;

async function requireValidDiscountCode(client, code) {
  const normalized = String(code || "").trim().toUpperCase();
  if (!normalized) return null;
  const discount = await lookupDiscount(client, normalized);
  if (!discountUsable(discount)) {
    throw clientError(`Discount code ${normalized} is not valid.`, "invalid-argument");
  }
  return normalized;
}

export async function ensureAutorenewDiscount() {
  const client = dodoClient();
  if (!client) return null;
  const fromEnv = (env("DODO_AUTORENEW_DISCOUNT_CODE") || "AUTORENEW5").toUpperCase();
  try {
    const existing = await lookupDiscount(client, fromEnv);
    if (discountUsable(existing)) return fromEnv;
  } catch (err) {
    console.error("dodo.autorenew lookup failed", err.message || err);
  }
  try {
    await client.discounts.create({
      type: "percentage",
      amount: AUTORENEW_PERCENT * 100,
      code: fromEnv,
      metadata: { flipur: "autorenew" },
    });
    return fromEnv;
  } catch (err) {
    console.error("dodo.autorenew discount failed", err.message || err);
    return null;
  }
}

async function createCheckoutWithDiscount(client, payload, codes) {
  try {
    return await client.checkoutSessions.create(payload);
  } catch (err) {
    const detail = String(err?.error?.message || err?.message || "");
    if (codes.length === 1 && payload.discount_codes && /discount/i.test(detail)) {
      const retry = { ...payload, discount_code: codes[0] };
      delete retry.discount_codes;
      return client.checkoutSessions.create(retry);
    }
    throw err;
  }
}

export async function createFlipurCheckoutSession({
  email,
  name,
  discountCode,
  plan = "monthly",
  autoRenew = false,
}) {
  const client = dodoClient();
  const productId = resolveProductId(plan === "yearly" ? "yearly" : "monthly");
  if (!client || !productId) {
    const error = new Error("Checkout is not configured yet.");
    error.code = "failed-precondition";
    throw error;
  }
  const checkoutEmail = String(email || "").trim().toLowerCase();
  if (!EMAIL_RE.test(checkoutEmail)) {
    throw clientError("Enter a valid email address.", "invalid-argument");
  }
  const codes = [];
  if (autoRenew) {
    const autoCode = await ensureAutorenewDiscount();
    if (autoCode) codes.push(autoCode);
  }
  if (discountCode) {
    codes.push(await requireValidDiscountCode(client, discountCode));
  }

  const unique = [...new Set(codes)];
  const payload = {
    product_cart: [{ product_id: productId, quantity: 1 }],
    customer: { email: checkoutEmail, ...(name ? { name } : {}) },
    return_url: `${siteOrigin}/checkout/success`,
    metadata: {
      plan,
      auto_renew: String(autoRenew),
      ...(discountCode ? { referral_code: String(discountCode).trim().toUpperCase() } : {}),
    },
    feature_flags: { allow_discount_code: true },
  };
  if (unique.length) {
    payload.discount_codes = unique;
  }
  try {
    const session = await createCheckoutWithDiscount(client, payload, unique);
    return { checkoutUrl: session.checkout_url, sessionId: session.session_id };
  } catch (err) {
    const detail =
      err?.error?.message || err?.message || (typeof err === "string" ? err : "Dodo checkout failed");
    console.error("dodo.checkoutSessions.create", detail);
    if (/email/i.test(String(detail))) {
      throw clientError("Enter a valid email address.", "invalid-argument");
    }
    const error = new Error("Checkout could not be started. Try again or contact support.");
    error.code = "failed-precondition";
    throw error;
  }
}

export function productIdsConfigured() {
  return {
    monthly: Boolean(resolveProductId("monthly")),
    yearly: Boolean(resolveProductId("yearly")),
  };
}
