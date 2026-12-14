/**
 * Boots a minimal Express app using the real instrument.js init (no Postgres)
 * so we can verify a test error reaches Sentry without a full migrate.
 */
import "dotenv/config";
import "../src/instrument.js";
import express from "express";
import * as Sentry from "@sentry/node";
import { sentryEnabled } from "../src/instrument.js";

if (!sentryEnabled) {
  console.error("[verify-sentry] SENTRY_DSN is not set");
  process.exit(1);
}

const app = express();
const port = Number(process.env.SENTRY_VERIFY_PORT || 8099);
const marker = `Sentry test error ${Date.now()}`;

app.get("/api/sentry-test-error", (_req, _res) => {
  throw new Error(marker);
});

Sentry.setupExpressErrorHandler(app);

app.use((err, _req, res, _next) => {
  res.status(500).json({ error: err.message });
});

app.listen(port, async () => {
  console.log(`[verify-sentry] listening on http://127.0.0.1:${port}`);
  console.log(`[verify-sentry] marker=${marker}`);
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/sentry-test-error`);
    const body = await res.text();
    console.log(`[verify-sentry] response ${res.status}: ${body}`);
  } catch (err) {
    console.error("[verify-sentry] request failed", err);
  }
  // Give the SDK a moment to flush, then exit.
  await Sentry.flush(5000);
  process.exit(0);
});
