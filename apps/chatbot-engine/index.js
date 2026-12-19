/**
 * Flipur mentor-style sales + support chatbot (QFA).
 *
 * Answer order:
 *   1) Affiliate multi-turn intake
 *   2) Short greeting
 *   3) Strong KB/FAQ hit (live site feed + local fallback) — no Gemini
 *   4) Flipur-relevant + weak KB → Gemini
 *   5) Else short redirect + soft CTA
 */
import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadKnowledge, keywordSearch, bestDirectAnswer, detectTopic, isFlipurRelevant } from "./lib/kb.js";
import { EmbeddingIndex, mergeHits } from "./lib/embeddings.js";
import { buildSystemPrompt, formatContext } from "./lib/prompt.js";
import { withSoftCta, WELCOME_SALES, isGreeting, wantsDetail, shortenAnswer } from "./lib/sales.js";
import { handleAffiliateTurn, isAffiliateActive, wantsAffiliateIntake } from "./lib/affiliateIntake.js";
import { createLiveKnowledge } from "./lib/liveKb.js";
import { starterAnswer } from "./lib/starters.js";

const here = path.dirname(fileURLToPath(import.meta.url));

const env = process.env;
const PORT = Number(env.PORT || 3000);
const BOT_ID = env.BOT_ID || "flipur-support";
const BOT_NAME = env.BOT_NAME || "Flipur Support";
const WELCOME = env.WELCOME_MESSAGE || WELCOME_SALES;
const THEME_COLOR = env.THEME_COLOR || "#00f59b";
const GEMINI_API_KEY = (env.GEMINI_API_KEY || "").trim();
const GEMINI_MODEL = env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const EMBEDDING_MODEL = env.EMBEDDING_MODEL || "gemini-embedding-001";
const DAILY_LIMIT = Number(env.DAILY_MESSAGE_LIMIT || 300);
const FLIPUR_API_BASE = (env.FLIPUR_API_BASE || "https://api.flipur.trade").replace(/\/$/, "");
const LIVE_KB_URL = (env.LIVE_KB_URL || "https://flipur.trade/chat-kb.json").trim();
const LIVE_KB_TTL_MS = Number(env.LIVE_KB_TTL_MS || 60_000);
const ALLOWED_ORIGINS = (env.ALLOWED_ORIGINS || "https://flipur.trade,https://www.flipur.trade,http://localhost:5173")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const SESSION_IDLE_MS = 2 * 60 * 60 * 1000;
const HISTORY_TURNS = 10;

// ---------------------------------------------------------------- knowledge --
const localKnowledge = loadKnowledge(path.join(here, "kb"));
const kbStore = createLiveKnowledge({
  localEntries: localKnowledge,
  liveUrl: LIVE_KB_URL || null,
  ttlMs: LIVE_KB_TTL_MS,
});
console.log(
  `Knowledge base: ${localKnowledge.length} local chunk(s); live feed: ${LIVE_KB_URL || "(off)"}`,
);
kbStore.forceRefresh().catch(() => {});

const hasKey = GEMINI_API_KEY.length > 0;
const embedder = hasKey
  ? new EmbeddingIndex({
      apiKey: GEMINI_API_KEY,
      model: EMBEDDING_MODEL,
      cachePath: path.join(here, ".cache", "kb-embeddings.json"),
    })
  : null;
if (embedder) {
  embedder.build(localKnowledge).catch((e) => console.error("Embedding build failed; keyword search only:", e.message));
} else {
  console.warn("GEMINI_API_KEY is not set: FAQ/KB answers still work; Gemini fallback is off.");
}

async function retrieve(query, entries) {
  const keyword = keywordSearch(entries, query, 8);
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
const sessions = new Map();

function getSession(id) {
  let s = sessions.get(id);
  if (!s) {
    s = { turns: [], touched: Date.now(), affiliate: null };
    sessions.set(id, s);
  }
  s.touched = Date.now();
  return s;
}

setInterval(() => {
  const cutoff = Date.now() - SESSION_IDLE_MS;
  for (const [id, s] of sessions) if (s.touched < cutoff) sessions.delete(id);
}, 10 * 60 * 1000).unref();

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

const botWindow = { start: Date.now(), count: 0 };
function botUnderMinuteLimit(limit = 60) {
  if (Date.now() - botWindow.start > 60_000) {
    botWindow.start = Date.now();
    botWindow.count = 0;
  }
  return botWindow.count++ < limit;
}

async function askGemini({ system, turns }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
  const r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": GEMINI_API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: turns.map((t) => ({ role: t.role === "user" ? "user" : "model", parts: [{ text: t.text }] })),
      generationConfig: { maxOutputTokens: 320, temperature: 0.35 },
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

function remember(session, message, reply) {
  session.turns.push({ role: "user", text: message }, { role: "assistant", text: reply });
  session.turns = session.turns.slice(-HISTORY_TURNS * 2);
}

function offlineFallback(topic) {
  return withSoftCta("I am not sure on that one — https://flipur.trade/faq usually has it, or ask me another way.", topic);
}

// ------------------------------------------------------------------- app --
const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);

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
app.get("/widget/sdk.js", (_req, res) => {
  res.set({
    "Cache-Control": "no-cache, must-revalidate",
    "Content-Type": "application/javascript; charset=utf-8",
  });
  res.sendFile(path.join(here, "public", "widget", "sdk.js"));
});
app.use("/widget", express.static(path.join(here, "public", "widget"), { maxAge: "5m" }));

app.get("/health", async (_req, res) => {
  const entries = await kbStore.getEntries();
  const snap = kbStore.snapshot();
  res.json({
    ok: true,
    embeddings: Boolean(embedder?.ready),
    gemini: hasKey,
    knowledgeChunks: entries.length,
    liveKb: snap,
    apiBase: FLIPUR_API_BASE,
  });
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

  if (!botUnderMinuteLimit()) return res.status(429).json({ error: "Too many messages. Please slow down." });

  const session = getSession(sessionId);
  const topic = detectTopic(message);
  const detailed = wantsDetail(message);

  try {
    if (isAffiliateActive(session) || wantsAffiliateIntake(message)) {
      const aff = await handleAffiliateTurn(session, message, { apiBase: FLIPUR_API_BASE });
      if (aff.handled) {
        remember(session, message, aff.reply);
        return res.set("Cache-Control", "no-store").json({ reply: aff.reply, source: "affiliate" });
      }
    }

    const starter = starterAnswer(message);
    if (starter) {
      remember(session, message, starter.reply);
      return res.set("Cache-Control", "no-store").json({ reply: starter.reply, source: "starter" });
    }

    if (isGreeting(message) && !session.turns.length) {
      remember(session, message, WELCOME);
      return res.set("Cache-Control", "no-store").json({ reply: WELCOME, source: "greeting" });
    }
    if (isGreeting(message)) {
      const reply = "Hey again — trial, pricing, or something else on your mind?";
      remember(session, message, reply);
      return res.set("Cache-Control", "no-store").json({ reply, source: "greeting" });
    }

    const knowledge = await kbStore.getEntries();

    const direct = bestDirectAnswer(knowledge, message);
    if (direct) {
      const reply = withSoftCta(shortenAnswer(direct.answer, detailed), topic);
      remember(session, message, reply);
      return res.set("Cache-Control", "no-store").json({ reply, source: "kb" });
    }

    if (!isFlipurRelevant(message)) {
      const reply =
        "I am best with Flipur — trial, pricing, how it works, the interactive demo, billing, or affiliates. What would help?";
      remember(session, message, reply);
      return res.set("Cache-Control", "no-store").json({ reply, source: "guard" });
    }

    // Soft fallback if scoring missed but the user clearly asked about the interactive demo.
    if (
      topic === "demo" ||
      /\b(try\s+(a\s+)?demo|interactive\s+demo|simulated\s+chart|demo\s+chart)\b/i.test(message)
    ) {
      const reply = withSoftCta(
        "Yes — try the interactive demo at https://flipur.trade/demo (simulated chart, no account, no real orders).",
        "demo",
      );
      remember(session, message, reply);
      return res.set("Cache-Control", "no-store").json({ reply, source: "demo-fallback" });
    }

    if (!hasKey) {
      const reply = offlineFallback(topic);
      remember(session, message, reply);
      return res.set("Cache-Control", "no-store").json({ reply, source: "kb-fallback" });
    }

    if (!underDailyLimit()) {
      const reply = withSoftCta("I am a bit capped on AI answers today — https://flipur.trade/faq has the essentials.", topic);
      remember(session, message, reply);
      return res.set("Cache-Control", "no-store").json({ reply, source: "quota" });
    }

    const context = await retrieve(message, knowledge);
    const turns = [...session.turns.slice(-HISTORY_TURNS), { role: "user", text: message }];
    while (turns.length && turns[0].role !== "user") turns.shift();
    const lastIdx = turns.length - 1;
    turns[lastIdx] = {
      role: "user",
      text: `CONTEXT:\n${formatContext(context.map((body) => ({ body })))}\n\nCustomer message:\n${message}`,
    };

    try {
      let reply = await askGemini({ system: buildSystemPrompt({ botName: BOT_NAME }), turns });
      reply = withSoftCta(shortenAnswer(reply, detailed), topic);
      remember(session, message, reply);
      return res.set("Cache-Control", "no-store").json({ reply, source: "gemini" });
    } catch (err) {
      console.error("[chat] Gemini failed, using offline fallback:", err.message);
      const reply = offlineFallback(topic);
      remember(session, message, reply);
      return res.set("Cache-Control", "no-store").json({ reply, source: "fallback" });
    }
  } catch (err) {
    console.error("[chat] handler failed:", err.message);
    res.status(502).json({ error: "The assistant is temporarily unavailable. Please try again shortly." });
  }
});

app.use((_req, res) => res.status(404).json({ error: "Not found" }));

app.listen(PORT, () => console.log(`Flipur mentor chatbot (QFA) listening on :${PORT}`));
