import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { isAdminEmail } from "./lib/constants.js";
import { isFirebaseJwt, lookupFirebaseIdToken } from "./lib/firebaseAuth.js";

const adminUser = "admin";
const sessionMs = 1000 * 60 * 60 * 24 * 14;

function isProductionRuntime() {
  const nodeEnv = String(process.env.NODE_ENV || "").toLowerCase();
  const flipurEnv = String(process.env.FLIPUR_ENV || process.env.APP_ENV || "").toLowerCase();
  return nodeEnv === "production" || flipurEnv === "production" || flipurEnv === "prod";
}

function secret() {
  const jwt = String(process.env.JWT_SECRET || "").trim();
  if (jwt && jwt !== "dev-secret-change-me" && jwt.length >= 24) return jwt;

  if (isProductionRuntime()) {
    throw new Error(
      "JWT_SECRET must be set to a strong unique value (24+ chars) in production. Refusing weak fallback.",
    );
  }

  // Local/dev only — never used when NODE_ENV/FLIPUR_ENV is production.
  return String(process.env.ADMIN_PASSWORD || "dev-secret-change-me");
}

/** Constant-time string compare (pads to equal length so length is not leaked by early return). */
function same(a, b) {
  const leftStr = String(a);
  const rightStr = String(b);
  const max = Math.max(leftStr.length, rightStr.length, 1);
  const left = Buffer.alloc(max);
  const right = Buffer.alloc(max);
  Buffer.from(leftStr, "utf8").copy(left);
  Buffer.from(rightStr, "utf8").copy(right);
  const equal = crypto.timingSafeEqual(left, right);
  return equal && leftStr.length === rightStr.length;
}

function b64url(obj) {
  return Buffer.from(JSON.stringify(obj)).toString("base64url");
}

function signPayload(payload) {
  const body = b64url(payload);
  const sig = crypto.createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

function verifyToken(token) {
  const [body, sig] = String(token || "").split(".");
  if (!body || !sig) return null;
  const expected = crypto.createHmac("sha256", secret()).update(body).digest("base64url");
  if (!same(sig, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString());
    if (!payload?.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function signAdminToken() {
  return signPayload({ role: "admin", u: adminUser, exp: Date.now() + sessionMs });
}

export function signAffiliateToken(affiliate) {
  return signPayload({
    role: "affiliate",
    sub: affiliate.id,
    email: affiliate.email,
    exp: Date.now() + sessionMs,
  });
}

export function readBearer(req) {
  const header = String(req.get("authorization") || "");
  return header.startsWith("Bearer ") ? header.slice(7) : "";
}

export function verifyAdminPassword(username, password) {
  // Production default: Firebase allowlisted admins only. Opt in with ADMIN_PASSWORD_LOGIN=1.
  if (isProductionRuntime() && String(process.env.ADMIN_PASSWORD_LOGIN || "").trim() !== "1") {
    return false;
  }
  const expectedUser = String(process.env.ADMIN_USER || adminUser);
  const expectedPass = String(process.env.ADMIN_PASSWORD || "");
  if (!expectedPass) return false;
  return same(username || "", expectedUser) && same(password || "", expectedPass);
}

/**
 * Admin auth: Firebase ID token for allowlisted emails (preferred),
 * or legacy HMAC admin JWT from ADMIN_PASSWORD login.
 */
export async function requireAdmin(req) {
  const token = readBearer(req);
  if (!token) return null;

  if (isFirebaseJwt(token)) {
    try {
      const user = await lookupFirebaseIdToken(token);
      if (!isAdminEmail(user.email)) return null;
      return { role: "admin", email: user.email, uid: user.uid, firebase: true };
    } catch {
      return null;
    }
  }

  const payload = verifyToken(token);
  if (payload?.role === "admin") {
    if (isProductionRuntime() && String(process.env.ADMIN_PASSWORD_LOGIN || "").trim() !== "1") {
      return null;
    }
    return payload;
  }
  return null;
}

export function requireAffiliate(req) {
  const payload = verifyToken(readBearer(req));
  if (payload?.role === "affiliate" && payload.sub) return payload;
  return null;
}

export async function hashPassword(password) {
  return bcrypt.hash(String(password), 10);
}

export async function checkPassword(password, hash) {
  if (!hash) return false;
  return bcrypt.compare(String(password), String(hash));
}

export function randomPassword(length = 12) {
  return crypto.randomBytes(Math.ceil(length / 2)).toString("hex").slice(0, length);
}

export { verifyToken, adminUser };
