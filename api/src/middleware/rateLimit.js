import { rateLimit } from "express-rate-limit";
import { clientIp } from "../lib/clientIp.js";

function keyGenerator(req) {
  return clientIp(req) || "unknown";
}

const common = {
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator,
  validate: { xForwardedForHeader: false, keyGeneratorIpFallback: false },
};

/** Broad ceiling for the whole API (health excluded separately). */
export const globalLimiter = rateLimit({
  ...common,
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_GLOBAL_MAX || 600),
  message: { error: "Too many requests. Please try again later." },
});

/** Affiliate / admin login — stop password spraying. */
export const authLimiter = rateLimit({
  ...common,
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_AUTH_MAX || 20),
  message: { error: "Too many sign-in attempts. Please try again in a few minutes." },
});

/** Public forms: interest, waitlist, feedback. */
export const formLimiter = rateLimit({
  ...common,
  windowMs: 10 * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_FORM_MAX || 15),
  message: { error: "Too many submissions. Please try again in a few minutes." },
});

/** Checkout session creation. */
export const checkoutLimiter = rateLimit({
  ...common,
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_CHECKOUT_MAX || 30),
  message: { error: "Too many checkout attempts. Please try again shortly." },
});

/** Referral open tracking — can be chatty but should not flood the DB. */
export const openLimiter = rateLimit({
  ...common,
  windowMs: 60 * 1000,
  max: Number(process.env.RATE_LIMIT_OPEN_MAX || 60),
  message: { error: "Too many requests." },
});

/** CRM ingest with shared secret — still cap volume. */
export const ingestLimiter = rateLimit({
  ...common,
  windowMs: 60 * 1000,
  max: Number(process.env.RATE_LIMIT_INGEST_MAX || 120),
  message: { error: "Too many ingest requests." },
});

/** Dodo webhooks — allow retries; keep a ceiling. */
export const webhookLimiter = rateLimit({
  ...common,
  windowMs: 60 * 1000,
  max: Number(process.env.RATE_LIMIT_WEBHOOK_MAX || 300),
  message: { error: "Too many webhook requests." },
});
