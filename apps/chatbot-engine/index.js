/**
 * Flipur support chatbot, powered by QFA.
 *
 * One process, no database. Chat history lives in memory per browser session; the knowledge base is read from
 * ./kb on boot; semantic search vectors are cached in ./.cache. Restarting the process clears chat history.
 *
 * Endpoints (the contract used by public/widget/sdk.js):
 *   GET     /health
 *   GET     /widget/sdk.js
 *   OPTIONS /api/v1/chat/:botId   CORS preflight
 *   GET     /api/v1/chat/:botId   widget config { name, welcomeMessage, themeColor }
 *   POST    /api/v1/chat/:botId   { message, sessionId } -> { reply }
 */
import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadKnowledge, keywordSearch } from "./lib/kb.js";
import { EmbeddingIndex, mergeHits } from "./lib/embeddings.js";
import { buildSystemPrompt, formatContext } from "./lib/prompt.js";

const here = path.dirname(fileURLToPath(import.meta.url));

const env = process.env;
const PORT = Number(env.PORT || 3000);
const BOT_ID = env.BOT_ID || "flipur-support";
const BOT_NAME = env.BOT_NAME || "Flipur Support";
const WELCOME = env.WELCOME_MESSAGE || "Hi! Ask about installing Flipur, pricing, supported platforms, or billing.";
const THEME_COLOR = env.THEME_COLOR || "#00f59b";
const GEMINI_API_KEY = (env.GEMINI_API_KEY || "").trim();
const GEMINI_MODEL = env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const EMBEDDING_MODEL = env.EMBEDDING_MODEL || "gemini-embedding-001";
const DAILY_LIMIT = Number(env.DAILY_MESSAGE_LIMIT || 300); // protects the shared free-tier Gemini quota
const ALLOWED_ORIGINS = (env.ALLOWED_ORIGINS || "https://flipur.trade,https://www.flipur.trade,http://localhost:5173")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const SESSION_IDLE_MS = 2 * 60 * 60 * 1000; // forget a visitor's chat after 2 hours idle
const HISTORY_TURNS = 10;

// ---------------------------------------------------------------- knowledge --
const knowledge = loadKnowledge(path.join(here, "kb"));
console.log(`Knowledge base: ${knowledge.length} chunk(s) from ${new Set(knowledge.map((k) => k.source)).size} file(s).`);

const hasKey = GEMINI_API_KEY.length > 0;
const embedder = hasKey
  ? new EmbeddingIndex({ apiKey: GEMINI_API_KEY, model: EMBEDDING_MODEL, cachePath: path.join(here, ".cache", "kb-embeddings.json") })
  : null;
if (embedder) {
  embedder.build(knowledge).catch((e) => console.error("Embedding build failed; keyword search only:", e.message));
} else {
  console.warn("GEMINI_API_KEY is not set: the chat API will return 503 until it is added.");
}

async function retrieve(query) {
  const keyword = keywordSearch(knowledge, query, 8);
  if (!embedder?.ready) return keyword.map((r) => r.body);
  try {
    const semantic = await embedder.search(query, 8);
    return mergeHits(semantic, keyword, 6).map((r) => r.body);
  } catch (e) {
    console.warn("semantic search fell back to keywords:", e.message);
    return keyword.map((r) => r.body);
  }
}

// ----------------------------------------------------------------- sessions --
const sessions = new Map(); // sessionId -> { turns: [{ role, text }], touched }

function getSession(id) {
  let s = sessions.get(id);
  if (!s) {
    s = { turns: [], touched: Date.now() };
    sessions.set(id, s);
  }
  s.touched = Date.now();
  return s;
}

setInterval(() => {
  const cutoff = Date.now() - SESSION_IDLE_MS;
  for (const [id, s] of sessions) if (s.touched < cutoff) sessions.delete(id);
}, 10 * 60 * 1000).unref();

// ------------------------------------------------------------- daily budget --
// Counted per Pacific day, matching Google's free-tier quota reset.
let dayKey = "";
let usedToday = 0;
function underDailyLimit() {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date());
  if (today !== dayKey) {
    dayKey = today;
    usedToday = 0;
  }
  if (usedToday >= DAILY_LIMIT) return false;
  usedToday++;
  return true;
}

// Per-bot per-minute throttle (protects the single shared API key).
const botWindow = { start: Date.now(), count: 0 };
function botUnderMinuteLimit(limit = 60) {
  if (Date.now() - botWindow.start > 60_000) {
    botWindow.start = Date.now();
    botWindow.count = 0;
  }
  return botWindow.count++ < limit;
}

// ----------------------------------------------------------------- Gemini --
async function askGemini({ system, turns }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
  const r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": GEMINI_API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: turns.map((t) => ({ role: t.role === "user" ? "user" : "model", parts: [{ text: t.text }] })),
      generationConfig: { maxOutputTokens: 512, temperature: 0.25 },
    }),
    signal: AbortSignal.timeout(25_000),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok || data?.error) {
    console.error("Gemini error:", data?.error?.message || r.status);
    const err = new Error("gemini");
    err.status = r.status;
    throw err;
  }
  return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "Sorry, I could not answer that right now.";
}

// ------------------------------------------------------------------- app --
const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1); // behind Render / Fly / a reverse proxy: use the real client IP

app.use(
  "/api",
  cors({
    origin: (origin, cb) => cb(null, !origin || ALLOWED_ORIGINS.includes(origin)),
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
    maxAge: 600,
  }),
);
app.use(express.json({ limit: "10kb" }));
app.use("/widget", express.static(path.join(here, "public", "widget"), { maxAge: "1h" }));

app.get("/health", (_req, res) => {
  res.json({ ok: true, embeddings: Boolean(embedder?.ready), knowledgeChunks: knowledge.length });
});

const perIp = rateLimit({
  windowMs: 60_000,
  limit: 15,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: (_req, res) => res.status(429).json({ error: "Too many messages. Please slow down." }),
});

app.get("/api/v1/chat/:botId", (req, res) => {
  if (req.params.botId !== BOT_ID) return res.status(404).json({ error: "Not found" });
  res.set("Cache-Control", "public, max-age=60");
  res.json({ name: BOT_NAME, welcomeMessage: WELCOME, themeColor: THEME_COLOR });
});

app.post("/api/v1/chat/:botId", perIp, async (req, res) => {
  if (req.params.botId !== BOT_ID) return res.status(404).json({ error: "Not found" });

  const message = typeof req.body?.message === "string" ? req.body.message.trim().slice(0, 2000) : "";
  const sessionId = typeof req.body?.sessionId === "string" ? req.body.sessionId : "";
  if (!message || !/^[\w-]{8,64}$/.test(sessionId)) return res.status(400).json({ error: "Invalid request" });

  if (!hasKey) return res.status(503).json({ error: "The assistant is not configured yet." });
  if (!botUnderMinuteLimit()) return res.status(429).json({ error: "Too many messages. Please slow down." });
  if (!underDailyLimit()) {
    return res.status(429).json({ error: "The assistant has reached its daily limit. Please try again tomorrow." });
  }

  const session = getSession(sessionId);
  try {
    const context = await retrieve(message);
    const turns = [...session.turns.slice(-HISTORY_TURNS), { role: "user", text: message }];
    // Gemini expects the first turn to be the user's; drop a leading assistant turn if present.
    while (turns.length && turns[0].role !== "user") turns.shift();
    // Retrieved text rides along with the latest user turn, never inside the system prompt.
    const lastIdx = turns.length - 1;
    turns[lastIdx] = {
      role: "user",
      text: `CONTEXT:\n${formatContext(context.map((body) => ({ body })))}\n\nCustomer message:\n${message}`,
    };

    const reply = await askGemini({ system: buildSystemPrompt({ botName: BOT_NAME }), turns });
    session.turns.push({ role: "user", text: message }, { role: "assistant", text: reply });
    session.turns = session.turns.slice(-HISTORY_TURNS * 2);
    res.set("Cache-Control", "no-store").json({ reply });
  } catch (err) {
    console.error("[chat] generation failed:", err.message);
    res.status(502).json({ error: "The assistant is temporarily unavailable. Please try again shortly." });
  }
});

app.use((_req, res) => res.status(404).json({ error: "Not found" }));

app.listen(PORT, () => console.log(`Flipur support chatbot (QFA) listening on :${PORT}`));
