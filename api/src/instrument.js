/**
 * Load before other app modules when SENTRY_DSN is set.
 * Safe no-op when DSN is absent so local/dev keeps working without Sentry.
 */
import * as Sentry from "@sentry/node";

const dsn = String(process.env.SENTRY_DSN || "").trim();
const isProd = (process.env.SENTRY_ENVIRONMENT || process.env.NODE_ENV || "production") === "production";

if (dsn) {
  Sentry.init({
    dsn,
    environment: process.env.SENTRY_ENVIRONMENT || process.env.DODO_PAYMENTS_ENVIRONMENT || "production",
    // Local/dev: sample everything so verification is easy. Production: stay low by default.
    tracesSampleRate: Number(
      process.env.SENTRY_TRACES_SAMPLE_RATE ?? (isProd ? 0.1 : 1.0),
    ),
    enableLogs: true,
    sendDefaultPii: false,
  });
}

export { Sentry };
export const sentryEnabled = Boolean(dsn);
