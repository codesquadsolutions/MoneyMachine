/**
 * Load before other app modules when SENTRY_DSN is set.
 * Safe no-op when DSN is absent so local/dev keeps working without Sentry.
 */
import * as Sentry from "@sentry/node";

const dsn = String(process.env.SENTRY_DSN || "").trim();

if (dsn) {
  Sentry.init({
    dsn,
    environment: process.env.SENTRY_ENVIRONMENT || process.env.DODO_PAYMENTS_ENVIRONMENT || "production",
    tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE || 0.1),
    sendDefaultPii: false,
  });
}

export { Sentry };
export const sentryEnabled = Boolean(dsn);
