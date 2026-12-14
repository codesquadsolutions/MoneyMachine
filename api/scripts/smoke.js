/**
 * CI / local smoke: load security + rate-limit + Sentry modules without starting the server.
 */
import "../src/instrument.js";
import { applySecurity, warnIfInsecureConfig } from "../src/middleware/security.js";
import {
  globalLimiter,
  authLimiter,
  formLimiter,
  checkoutLimiter,
} from "../src/middleware/rateLimit.js";
import { sentryEnabled } from "../src/instrument.js";
import express from "express";

const app = express();
applySecurity(app);
warnIfInsecureConfig();

if (typeof globalLimiter !== "function" || typeof authLimiter !== "function") {
  throw new Error("rate limiters failed to load");
}
if (typeof formLimiter !== "function" || typeof checkoutLimiter !== "function") {
  throw new Error("form/checkout limiters failed to load");
}

console.log(`[smoke] ok (sentry=${sentryEnabled ? "configured" : "off"})`);
