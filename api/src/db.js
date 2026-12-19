import pg from "pg";
import crypto from "node:crypto";

const { Pool } = pg;

let pool;

function isProductionRuntime() {
  const nodeEnv = String(process.env.NODE_ENV || "").toLowerCase();
  const flipurEnv = String(process.env.FLIPUR_ENV || process.env.APP_ENV || "").toLowerCase();
  return nodeEnv === "production" || flipurEnv === "production" || flipurEnv === "prod";
}

/**
 * DATABASE_SSL:
 *   unset / false / 0 / off → no SSL
 *   true / require / verify → TLS with certificate verification
 *   no-verify → TLS without verifying the server cert (dev / legacy only)
 * In production, no-verify requires DATABASE_SSL_INSECURE=1.
 */
function resolvePgSsl() {
  const mode = String(process.env.DATABASE_SSL || "").trim().toLowerCase();
  if (!mode || mode === "false" || mode === "0" || mode === "off") return undefined;

  if (mode === "no-verify" || mode === "insecure") {
    if (isProductionRuntime() && String(process.env.DATABASE_SSL_INSECURE || "").trim() !== "1") {
      throw new Error(
        "DATABASE_SSL=no-verify is refused in production. Use DATABASE_SSL=true (verify certs), " +
          "or set DATABASE_SSL_INSECURE=1 only if you accept MITM risk on the DB link.",
      );
    }
    console.warn("[flipur-api] Postgres TLS is on without certificate verification (DATABASE_SSL=no-verify).");
    return { rejectUnauthorized: false };
  }

  // true | require | verify | verify-full
  return { rejectUnauthorized: true };
}

export function getPool() {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL is not set. Add your Postgres connection string to api/.env");
    }
    pool = new Pool({
      connectionString,
      ssl: resolvePgSsl(),
    });
  }
  return pool;
}

export async function query(text, params = []) {
  return getPool().query(text, params);
}

export function newId() {
  return crypto.randomUUID();
}

export async function migrate() {
  await query(`
    CREATE TABLE IF NOT EXISTS affiliate_leads (
      id TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      email TEXT NOT NULL,
      instagram TEXT NOT NULL DEFAULT '',
      youtube TEXT NOT NULL DEFAULT '',
      snapchat TEXT NOT NULL DEFAULT '',
      linkedin TEXT NOT NULL DEFAULT '',
      discord TEXT NOT NULL DEFAULT '',
      telegram TEXT NOT NULL DEFAULT '',
      website TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'new',
      admin_note TEXT NOT NULL DEFAULT '',
      affiliate_id TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS affiliate_leads_email_idx ON affiliate_leads (email);
    CREATE INDEX IF NOT EXISTS affiliate_leads_status_idx ON affiliate_leads (status);

    CREATE TABLE IF NOT EXISTS affiliates (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      instagram TEXT NOT NULL DEFAULT '',
      youtube TEXT NOT NULL DEFAULT '',
      snapchat TEXT NOT NULL DEFAULT '',
      linkedin TEXT NOT NULL DEFAULT '',
      discord TEXT NOT NULL DEFAULT '',
      telegram TEXT NOT NULL DEFAULT '',
      website TEXT NOT NULL DEFAULT '',
      social_handles TEXT NOT NULL DEFAULT '',
      payout_info TEXT NOT NULL DEFAULT '',
      coupon_code TEXT NOT NULL UNIQUE,
      commission_rate_bps INTEGER NOT NULL DEFAULT 1500,
      status TEXT NOT NULL DEFAULT 'pending',
      lead_id TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      approved_at TIMESTAMPTZ
    );

    CREATE INDEX IF NOT EXISTS affiliates_status_idx ON affiliates (status);

    CREATE TABLE IF NOT EXISTS affiliate_codes (
      code TEXT PRIMARY KEY,
      affiliate_id TEXT NOT NULL REFERENCES affiliates(id) ON DELETE CASCADE,
      active BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS affiliate_conversions (
      id TEXT PRIMARY KEY,
      affiliate_id TEXT NOT NULL REFERENCES affiliates(id) ON DELETE CASCADE,
      order_id TEXT NOT NULL,
      sale_amount_cents INTEGER NOT NULL DEFAULT 0,
      commission_amount_cents INTEGER NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'USD',
      coupon_code TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      event_type TEXT NOT NULL DEFAULT '',
      order_at TIMESTAMPTZ,
      paid_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS affiliate_conversions_affiliate_idx ON affiliate_conversions (affiliate_id);
    CREATE INDEX IF NOT EXISTS affiliate_conversions_status_idx ON affiliate_conversions (status);

    CREATE TABLE IF NOT EXISTS payment_records (
      id TEXT PRIMARY KEY,
      subscription_id TEXT NOT NULL DEFAULT '',
      customer_email TEXT NOT NULL DEFAULT '',
      customer_name TEXT NOT NULL DEFAULT '',
      amount_cents INTEGER NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'USD',
      status TEXT NOT NULL DEFAULT 'paid',
      event_type TEXT NOT NULL DEFAULT '',
      coupon_code TEXT NOT NULL DEFAULT '',
      affiliate_id TEXT REFERENCES affiliates(id) ON DELETE SET NULL,
      paid_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    ALTER TABLE payment_records ADD COLUMN IF NOT EXISTS purchase_type TEXT NOT NULL DEFAULT 'one_time';
    ALTER TABLE payment_records ADD COLUMN IF NOT EXISTS subscription_status TEXT NOT NULL DEFAULT '';

    CREATE INDEX IF NOT EXISTS payment_records_paid_at_idx ON payment_records (paid_at DESC);
    CREATE INDEX IF NOT EXISTS payment_records_affiliate_idx ON payment_records (affiliate_id);

    CREATE TABLE IF NOT EXISTS affiliate_link_opens (
      id TEXT PRIMARY KEY,
      affiliate_id TEXT NOT NULL REFERENCES affiliates(id) ON DELETE CASCADE,
      visitor_key TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    ALTER TABLE affiliate_link_opens ADD COLUMN IF NOT EXISTS visitor_key TEXT NOT NULL DEFAULT '';

    CREATE INDEX IF NOT EXISTS affiliate_link_opens_affiliate_created_idx
      ON affiliate_link_opens (affiliate_id, created_at);
    DROP INDEX IF EXISTS affiliate_link_opens_unique_visitor_idx;
    CREATE INDEX IF NOT EXISTS affiliate_link_opens_visitor_idx
      ON affiliate_link_opens (affiliate_id, visitor_key);

    CREATE TABLE IF NOT EXISTS affiliate_tickets (
      id TEXT PRIMARY KEY,
      affiliate_id TEXT NOT NULL REFERENCES affiliates(id) ON DELETE CASCADE,
      affiliate_name TEXT NOT NULL DEFAULT '',
      affiliate_email TEXT NOT NULL DEFAULT '',
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      admin_reply TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS webhook_dedup (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL DEFAULT '',
      result_json JSONB,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    DROP TABLE IF EXISTS waitlist CASCADE;

    CREATE TABLE IF NOT EXISTS crm_leads (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      source TEXT NOT NULL DEFAULT 'website',
      type TEXT NOT NULL DEFAULT 'customer',
      stage TEXT NOT NULL DEFAULT 'new',
      utm_source TEXT NOT NULL DEFAULT '',
      utm_medium TEXT NOT NULL DEFAULT '',
      utm_campaign TEXT NOT NULL DEFAULT '',
      fbclid TEXT NOT NULL DEFAULT '',
      call_status TEXT NOT NULL DEFAULT 'none',
      last_call_at TIMESTAMPTZ,
      preferred_language TEXT NOT NULL DEFAULT '',
      affiliate_lead_id TEXT NOT NULL DEFAULT '',
      affiliate_id TEXT NOT NULL DEFAULT '',
      chat_session_id TEXT NOT NULL DEFAULT '',
      platform TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '',
      first_touch_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      last_touch_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      stage_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      next_action_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    ALTER TABLE crm_leads DROP COLUMN IF EXISTS waitlist_id;
    ALTER TABLE crm_leads ADD COLUMN IF NOT EXISTS amount_paid_cents INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE crm_leads ADD COLUMN IF NOT EXISTS currency TEXT NOT NULL DEFAULT 'USD';
    ALTER TABLE crm_leads ADD COLUMN IF NOT EXISTS subscription_status TEXT NOT NULL DEFAULT '';
    ALTER TABLE crm_leads ADD COLUMN IF NOT EXISTS last_payment_id TEXT NOT NULL DEFAULT '';
    ALTER TABLE crm_leads ADD COLUMN IF NOT EXISTS last_paid_at TIMESTAMPTZ;

    CREATE INDEX IF NOT EXISTS crm_leads_email_idx ON crm_leads (LOWER(email));
    CREATE INDEX IF NOT EXISTS crm_leads_phone_idx ON crm_leads (phone);
    CREATE INDEX IF NOT EXISTS crm_leads_stage_idx ON crm_leads (stage);
    CREATE INDEX IF NOT EXISTS crm_leads_source_idx ON crm_leads (source);
    CREATE INDEX IF NOT EXISTS crm_leads_last_touch_idx ON crm_leads (last_touch_at DESC);
    CREATE INDEX IF NOT EXISTS crm_leads_subscription_status_idx ON crm_leads (subscription_status);

    CREATE TABLE IF NOT EXISTS crm_activities (
      id TEXT PRIMARY KEY,
      lead_id TEXT NOT NULL REFERENCES crm_leads(id) ON DELETE CASCADE,
      type TEXT NOT NULL DEFAULT 'note',
      text TEXT NOT NULL DEFAULT '',
      meta_json JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS crm_activities_lead_idx ON crm_activities (lead_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS feedback (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL DEFAULT 'platform_request',
      platform_name TEXT NOT NULL DEFAULT '',
      message TEXT NOT NULL DEFAULT '',
      contact TEXT NOT NULL DEFAULT '',
      source TEXT NOT NULL DEFAULT 'website',
      status TEXT NOT NULL DEFAULT 'new',
      admin_note TEXT NOT NULL DEFAULT '',
      page_url TEXT NOT NULL DEFAULT '',
      user_agent TEXT NOT NULL DEFAULT '',
      ip TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS feedback_created_idx ON feedback (created_at DESC);
    CREATE INDEX IF NOT EXISTS feedback_status_idx ON feedback (status);
    CREATE INDEX IF NOT EXISTS feedback_category_idx ON feedback (category);

    CREATE TABLE IF NOT EXISTS crm_campaigns (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      channel TEXT NOT NULL DEFAULT 'meta',
      utm_source TEXT NOT NULL DEFAULT '',
      utm_medium TEXT NOT NULL DEFAULT '',
      utm_campaign TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS trials (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      normalized_email TEXT NOT NULL,
      uid TEXT NOT NULL DEFAULT '',
      started_at BIGINT NOT NULL,
      expires_at BIGINT NOT NULL,
      visits INTEGER NOT NULL DEFAULT 1,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE UNIQUE INDEX IF NOT EXISTS trials_normalized_email_idx ON trials (normalized_email);

    CREATE TABLE IF NOT EXISTS entitlement_devices (
      id TEXT PRIMARY KEY,
      email_normalized TEXT NOT NULL,
      device_id TEXT NOT NULL,
      device_name TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE UNIQUE INDEX IF NOT EXISTS entitlement_devices_email_device_uidx
      ON entitlement_devices (email_normalized, device_id);
    CREATE INDEX IF NOT EXISTS entitlement_devices_email_idx
      ON entitlement_devices (email_normalized);

    CREATE TABLE IF NOT EXISTS product_reviews (
      id TEXT PRIMARY KEY,
      uid TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL,
      normalized_email TEXT NOT NULL,
      display_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT '',
      quote TEXT NOT NULL,
      rating SMALLINT NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending',
      admin_note TEXT NOT NULL DEFAULT '',
      team_reply TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      reviewed_at TIMESTAMPTZ
    );
    ALTER TABLE product_reviews ADD COLUMN IF NOT EXISTS rating SMALLINT NOT NULL DEFAULT 0;
    ALTER TABLE product_reviews ADD COLUMN IF NOT EXISTS team_reply TEXT NOT NULL DEFAULT '';

    CREATE INDEX IF NOT EXISTS product_reviews_status_idx ON product_reviews (status);
    CREATE INDEX IF NOT EXISTS product_reviews_created_idx ON product_reviews (created_at DESC);
    CREATE INDEX IF NOT EXISTS product_reviews_email_idx ON product_reviews (normalized_email);
  `);
}
