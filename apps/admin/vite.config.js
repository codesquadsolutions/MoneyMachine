import crypto from "crypto";
import path from "path";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const sessionSeconds = 60 * 60 * 24 * 14;

function same(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  if (left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}

/** Local-only login/logout when Firebase admin env is missing. */
function localAdminPlugin(env) {
  const user = env.ADMIN_USER || "admin";
  const password = env.ADMIN_PASSWORD || "";

  function tokenFrom(req) {
    const match = String(req.headers.cookie || "").match(/(?:^|;\s*)admin_session=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : "";
  }

  function signSession() {
    const body = Buffer.from(JSON.stringify({ u: user, exp: Date.now() + sessionSeconds * 1000 })).toString("base64url");
    const sig = crypto.createHmac("sha256", password).update(body).digest("base64url");
    return `${body}.${sig}`;
  }

  function sessionValid(token) {
    const [body, sig] = String(token).split(".");
    if (!body || !sig || !password) return false;
    const expected = crypto.createHmac("sha256", password).update(body).digest("base64url");
    if (!same(sig, expected)) return false;
    try {
      const payload = JSON.parse(Buffer.from(body, "base64url").toString());
      return payload.u === user && payload.exp > Date.now();
    } catch {
      return false;
    }
  }

  return {
    name: "local-admin-api",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const pathname = (req.url || "").split("?")[0];
        if (!pathname.startsWith("/api/")) return next();

        const send = (code, body) => {
          res.statusCode = code;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(body));
        };
        const readBody = () =>
          new Promise((resolve) => {
            const chunks = [];
            req.on("data", (chunk) => chunks.push(chunk));
            req.on("end", () => {
              try {
                resolve(JSON.parse(Buffer.concat(chunks).toString() || "{}"));
              } catch {
                resolve(null);
              }
            });
          });

        if (req.method === "GET" && pathname === "/api/health") return send(200, { ok: true });

        if (req.method === "POST" && pathname === "/api/login") {
          const body = await readBody();
          if (!password || !body || !same(body.username || "", user) || !same(body.password || "", password)) {
            return send(401, { error: "Wrong username or password." });
          }
          res.setHeader(
            "Set-Cookie",
            `admin_session=${signSession()}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${sessionSeconds}`,
          );
          return send(200, { ok: true });
        }

        if (req.method === "POST" && pathname === "/api/logout") {
          res.setHeader("Set-Cookie", "admin_session=; HttpOnly; Path=/; Max-Age=0");
          return send(200, { ok: true });
        }

        if (!sessionValid(tokenFrom(req))) return send(401, { error: "Sign in required." });
        return send(404, { error: "Not found." });
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react(), localAdminPlugin(env)],
    server: { port: 5174, fs: { allow: [repoRoot] } },
  };
});
