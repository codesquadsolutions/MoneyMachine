import helmet from "helmet";

/**
 * Express security baseline: hide fingerprint, set safe headers, trust Traefik.
 * Call after creating `app`, before routes.
 */
export function applySecurity(app) {
  // Traefik terminates TLS and sets X-Forwarded-For / Proto.
  app.set("trust proxy", Number(process.env.TRUST_PROXY_HOPS || 1));
  app.disable("x-powered-by");

  app.use(
    helmet({
      // API-only: no CSP needed for JSON responses; avoid breaking anything unexpected.
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );
}

const CRM_INGEST_PLACEHOLDERS = new Set(["change-me-chat-meta-ingest", "change_me_ingest"]);

/** Configured CRM ingest secret, or "" when unset / still an example value (ingest stays locked). */
export function crmIngestSecret() {
  const crm = String(process.env.CRM_INGEST_SECRET || "").trim();
  return crm && !CRM_INGEST_PLACEHOLDERS.has(crm.toLowerCase()) ? crm : "";
}

export function isProductionRuntime() {
  const nodeEnv = String(process.env.NODE_ENV || "").toLowerCase();
  const flipurEnv = String(process.env.FLIPUR_ENV || process.env.APP_ENV || "").toLowerCase();
  return nodeEnv === "production" || flipurEnv === "production" || flipurEnv === "prod";
}

/** Startup checks for weak / missing secrets. Fails hard in production for JWT_SECRET. */
export function warnIfInsecureConfig() {
  const jwt = String(process.env.JWT_SECRET || "").trim();
  const adminPass = String(process.env.ADMIN_PASSWORD || "").trim();
  const site = String(process.env.FLIPUR_SITE_ORIGIN || "").trim();
  const passwordLogin = String(process.env.ADMIN_PASSWORD_LOGIN || "").trim() === "1";
  const prod = isProductionRuntime();

  if (!jwt || jwt === "dev-secret-change-me" || jwt.length < 24) {
    const msg =
      "[flipur-api] JWT_SECRET is missing or weak. Set a long random JWT_SECRET (24+ chars) in api/.env.";
    if (prod) {
      throw new Error(msg);
    }
    console.warn(`${msg} (dev fallback allowed outside production)`);
  }
  if (passwordLogin && (!adminPass || adminPass === "change-me")) {
    const msg =
      "[flipur-api] ADMIN_PASSWORD_LOGIN=1 but ADMIN_PASSWORD is missing or still the example value.";
    if (prod) throw new Error(msg);
    console.warn(msg);
  } else if (!passwordLogin && prod) {
    console.log("[flipur-api] Admin password login disabled (Firebase allowlisted emails only).");
  } else if (!adminPass || adminPass === "change-me") {
    console.warn("[flipur-api] WARNING: ADMIN_PASSWORD is missing or still the example value.");
  }
  if (!crmIngestSecret()) {
    console.warn(
      "[flipur-api] WARNING: CRM_INGEST_SECRET is missing or still the example value; " +
        "POST /api/crm/ingest is disabled (401) until a long random secret is set.",
    );
  }
  if (site && !site.startsWith("https://") && !site.includes("localhost")) {
    console.warn("[flipur-api] WARNING: FLIPUR_SITE_ORIGIN should be https in production.");
  }
  if (String(process.env.ALLOW_CHROME_EXTENSION_CORS || "").trim() === "1" && !prod) {
    console.warn(
      "[flipur-api] WARNING: ALLOW_CHROME_EXTENSION_CORS=1 allows any chrome-extension:// origin (local testing only).",
    );
  }
  if (!String(process.env.TRIAL_SIGNING_KEY || "").trim()) {
    console.warn(
      "[flipur-api] WARNING: TRIAL_SIGNING_KEY is missing. /api/trial/start will fail until it is set.",
    );
  }
  if (!String(process.env.FIREBASE_WEB_API_KEY || process.env.VITE_FIREBASE_API_KEY || "").trim()) {
    console.warn(
      "[flipur-api] WARNING: FIREBASE_WEB_API_KEY is missing. Trial start and Firebase admin auth will fail.",
    );
  }
}
