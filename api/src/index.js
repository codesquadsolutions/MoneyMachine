import "dotenv/config";
import "./instrument.js";
import express from "express";
import cors from "cors";
import * as Sentry from "@sentry/node";
import { migrate } from "./db.js";
import { handleAffiliateAdmin } from "./lib/affiliateAdminService.js";
import { handleCrmIngest } from "./lib/crmIngest.js";
import { handleCrmAdmin } from "./lib/crmService.js";
import { handleFeedbackSubmit } from "./lib/feedbackService.js";
import {
  handleReviewEligibility,
  handleReviewSubmit,
  handleReviewsList,
} from "./lib/reviewService.js";
import { handleStartTrial } from "./lib/trialService.js";
import {
  handleEntitlement,
  handleEntitlementClaim,
  handleEntitlementRelease,
} from "./lib/entitlementService.js";
import affiliateRoutes from "./routes/affiliate.js";
import webhookRoutes from "./routes/webhook.js";
import { sendError } from "./lib/httpError.js";
import { applySecurity, warnIfInsecureConfig, isProductionRuntime } from "./middleware/security.js";
import {
  globalLimiter,
  authLimiter,
  formLimiter,
  ingestLimiter,
  webhookLimiter,
} from "./middleware/rateLimit.js";
import { sentryEnabled } from "./instrument.js";

const app = express();
const port = Number(process.env.PORT || 8080);

applySecurity(app);
warnIfInsecureConfig();

const allowedOrigins = String(process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const defaultOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "https://flipur.trade",
  "https://www.flipur.trade",
  "https://admin.flipur.trade",
  "https://flipur-trade.web.app",
  "https://flipur-trade-admin.web.app",
  "https://money-machine-247.web.app",
  "https://money-machine-247-admin.web.app",
];

const origins = allowedOrigins.length ? allowedOrigins : defaultOrigins;
/** Live CWS id; comma-separated overrides via CHROME_EXTENSION_IDS. Unpacked ids: add via CHROME_EXTENSION_IDS. */
const chromeExtensionIds = String(process.env.CHROME_EXTENSION_IDS || "fogehichjcaodeemoeiojkkihnbbonci")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
const allowAnyChromeExtension = String(process.env.ALLOW_CHROME_EXTENSION_CORS || "").trim() === "1";

if (allowAnyChromeExtension && isProductionRuntime()) {
  throw new Error(
    "ALLOW_CHROME_EXTENSION_CORS=1 is refused in production. List unpacked ids in CHROME_EXTENSION_IDS instead.",
  );
}

function isAllowedChromeExtensionOrigin(origin) {
  const o = String(origin || "");
  if (!o.startsWith("chrome-extension://")) return false;
  if (allowAnyChromeExtension) return true;
  const id = o.slice("chrome-extension://".length).split("/")[0];
  return chromeExtensionIds.includes(id);
}

app.use(
  cors({
    origin(origin, cb) {
      if (!origin || origins.includes(origin)) return cb(null, true);
      if (isAllowedChromeExtensionOrigin(origin)) return cb(null, true);
      return cb(null, false);
    },
    credentials: true,
  }),
);

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "flipur-api", db: "postgres", sentry: sentryEnabled });
});

/** Temporary verification route — only when SENTRY_ALLOW_TEST_ERROR=1 */
app.get("/api/sentry-test-error", (_req, _res) => {
  if (process.env.SENTRY_ALLOW_TEST_ERROR !== "1") {
    return _res.status(404).json({ error: "Not found" });
  }
  throw new Error(`Sentry test error ${Date.now()}`);
});

/** Rate-limit only password login actions on multiplexed admin/CRM POSTs. */
function loginActionLimiter(req, res, next) {
  if (String(req.body?.action || "").toLowerCase() === "login") {
    return authLimiter(req, res, next);
  }
  return next();
}

app.use("/api/webhooks", webhookLimiter, express.raw({ type: "*/*" }), webhookRoutes);

app.use(express.json({ limit: "1mb" }));
app.use(globalLimiter);

app.use("/api/affiliate", affiliateRoutes);
app.post("/api/affiliate-admin", loginActionLimiter, handleAffiliateAdmin);
app.post("/api/crm", loginActionLimiter, handleCrmAdmin);
app.post("/api/crm/ingest", ingestLimiter, handleCrmIngest);
app.post("/api/feedback", formLimiter, handleFeedbackSubmit);
app.get("/api/reviews", formLimiter, handleReviewsList);
app.get("/api/reviews/eligibility", formLimiter, handleReviewEligibility);
app.post("/api/reviews", formLimiter, handleReviewSubmit);
app.post("/api/trial/start", formLimiter, handleStartTrial);
app.get("/api/entitlement", formLimiter, handleEntitlement);
app.post("/api/entitlement", formLimiter, handleEntitlement);
app.post("/api/entitlement/claim", formLimiter, handleEntitlementClaim);
app.post("/api/entitlement/release", formLimiter, handleEntitlementRelease);

if (sentryEnabled) {
  Sentry.setupExpressErrorHandler(app);
}

app.use((err, _req, res, _next) => {
  console.error(err);
  sendError(res, err);
});

async function start() {
  await migrate();
  app.listen(port, () => {
    console.log(`[flipur-api] listening on http://localhost:${port} (postgres)`);
    if (sentryEnabled) console.log("[flipur-api] Sentry error reporting enabled");
  });
}

start().catch((err) => {
  console.error("[flipur-api] failed to start:", err.message || err);
  if (sentryEnabled) Sentry.captureException(err);
  process.exit(1);
});
