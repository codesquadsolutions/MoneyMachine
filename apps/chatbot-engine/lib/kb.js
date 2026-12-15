/**
 * Knowledge base held in memory. Files in /kb (.md / .txt) are chunked on boot:
 *  - files whose name contains "faq" are split by "Question:" blocks (each block = one answer);
 *  - everything else is split into paragraph chunks of about 600 characters.
 * Retrieval is synonym-expanded keyword scoring; lib/embeddings.js adds semantic search when available.
 */
import fs from "node:fs";
import path from "node:path";

const SYNONYMS = {
  install: ["install", "chrome", "download", "extension", "add", "store", "webstore"],
  pricing: ["pricing", "pro", "cost", "price", "pay", "monthly", "yearly", "subscription", "plan", "how much"],
  platform: ["platform", "platforms", "projectx", "delta", "tradingview", "match", "trader"],
  flip: ["flip", "flips", "invert", "side", "limit", "stop", "order"],
  billing: ["billing", "cancel", "refund", "portal", "renew", "subscription", "invoice"],
  prop: ["prop", "firm", "combine", "funded"],
  safe: ["safe", "security", "privacy", "policy", "terms", "data"],
  help: ["help", "support", "contact", "bug", "broken", "not working"],
  about: ["about", "who", "mission", "vision", "company", "quantum"],
  trial: ["trial", "free", "flt", "hours", "card"],
  whop: ["whop", "marketplace"],
  affiliate: ["affiliate", "affiliates", "partner", "partners", "referral", "commission", "promote"],
  demo: ["demo", "interactive", "simulate", "simulated", "try", "chart", "playground"],
};

/** Minimum keyword score to answer from the KB without calling Gemini. */
export const DIRECT_ANSWER_MIN_SCORE = 10;

export function chunkText(text, size = 600) {
  const out = [];
  let cur = "";
  for (const para of text.split(/\n\s*\n/)) {
    if (cur && (cur + para).length > size) {
      out.push(cur.trim());
      cur = "";
    }
    cur += `${para}\n\n`;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

export function faqBlocks(text) {
  return text
    .split(/\n(?=Question:)/i)
    .map((b) => b.trim())
    .filter((b) => /^Question:/i.test(b));
}

/** Parse a FAQ chunk into question + answer text. */
export function parseFaqEntry(body) {
  const q = String(body).match(/^Question:\s*(.+?)(?:\n|$)/i);
  const a = String(body).match(/Answer:\s*([\s\S]+)/i);
  return {
    question: (q?.[1] || "").trim(),
    answer: (a?.[1] || String(body)).trim(),
  };
}

/** Reads every .md/.txt file in `dir` and returns [{ source, body, faq, weight }]. Missing dir = empty KB. */
export function loadKnowledge(dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = [];
  for (const name of fs.readdirSync(dir).filter((f) => /\.(md|txt)$/i.test(f)).sort()) {
    const raw = fs.readFileSync(path.join(dir, name), "utf8");
    const isFaq = /faq/i.test(name);
    const pieces = isFaq ? faqBlocks(raw) : chunkText(raw);
    for (const body of pieces) {
      entries.push({ source: name, body, faq: isFaq, weight: isFaq ? 3 : 1 });
    }
  }
  return entries;
}

function expandTerms(terms) {
  const out = new Set(terms);
  for (const t of terms) {
    for (const group of Object.values(SYNONYMS)) {
      if (group.includes(t)) for (const g of group) out.add(g);
    }
  }
  return [...out];
}

function scoreEntry(entry, terms, queryLower = "") {
  const hay = `${entry.source} ${entry.body}`.toLowerCase();
  let s = entry.weight;
  if (entry.faq && hay.includes("question:")) s += 2;
  for (const t of terms) if (hay.includes(t)) s += t.length > 4 ? 3 : 1;
  // Prefer price FAQs when the user asks about cost.
  if (/\b(cost|price|pricing|how much|\$)\b/.test(queryLower) && /\$49|\$499/.test(hay)) s += 8;
  if (/\b(cost|price|pricing|how much)\b/.test(queryLower) && /how fast|access after|billing and privacy/.test(hay)) {
    s -= 4;
  }
  // Prefer interactive-demo FAQs over "demo or paper" prop-firm wording.
  if (/\bdemo\b/.test(queryLower) && /flipur\.trade\/demo|interactive demo|simulated chart/.test(hay)) s += 10;
  if (/\bdemo\b/.test(queryLower) && /demo or paper|practice or paper/.test(hay) && !/flipur\.trade\/demo/.test(hay)) {
    s -= 6;
  }
  return s;
}

export function keywordSearch(entries, query, limit = 8) {
  let terms = query.toLowerCase().match(/[a-z0-9]{3,}/g) || [];
  if (!terms.length) terms = query.toLowerCase().match(/[a-z0-9]{2,}/g) || [];
  terms = expandTerms(terms.slice(0, 14));

  const queryLower = String(query || "").toLowerCase();
  let scored = entries
    .map((e) => ({ body: e.body, score: scoreEntry(e, terms, queryLower), faq: e.faq, source: e.source }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  if (!scored.length) {
    // Nothing matched: fall back to the FAQ entries so the model still has Flipur facts to work from.
    scored = entries
      .filter((e) => e.faq)
      .slice(0, 4)
      .map((e) => ({ body: e.body, score: 1, faq: true, source: e.source }));
  }
  return scored;
}

/**
 * Best FAQ (or strong KB) hit strong enough to answer without Gemini.
 * Prefers FAQ blocks; returns { answer, score, source, question } or null.
 */
export function bestDirectAnswer(entries, query, minScore = DIRECT_ANSWER_MIN_SCORE) {
  const hits = keywordSearch(entries, query, 8);
  const top = hits.find((h) => h.faq && h.score >= minScore) || hits.find((h) => h.score >= minScore + 4);
  if (!top || top.score < minScore) return null;
  if (top.faq) {
    const parsed = parseFaqEntry(top.body);
    return { answer: parsed.answer, question: parsed.question, score: top.score, source: top.source };
  }
  return { answer: top.body.slice(0, 900), question: "", score: top.score, source: top.source };
}

/** Rough topic for soft CTAs. */
export function detectTopic(query) {
  const q = String(query || "").toLowerCase();
  if (/\b(affiliat\w*|partner|referral|commission|promote)\b/.test(q)) return "affiliate";
  if (/\b(whop)\b/.test(q)) return "whop";
  if (/\b(price|pricing|cost|how much|\$49|\$499|monthly|yearly|subscribe|subscription|plan)\b/.test(q)) {
    return "pricing";
  }
  if (/\b(cancel|billing|refund|invoice|portal|renew)\b/.test(q)) return "billing";
  if (/\b(trial|free trial|flt-)\b/.test(q)) return "trial";
  if (/\b(install|download|chrome|extension|add to chrome)\b/.test(q)) return "install";
  if (/\b(platform|tradingview|delta|projectx|match.?trader)\b/.test(q)) return "platform";
  if (/\b(prop|firm|funded)\b/.test(q)) return "prop";
  if (/\b(demo|interactive\s+demo|simulated\s+chart|try\s+(it\s+)?(before|without)\s+install)\b/.test(q)) {
    return "demo";
  }
  if (/\b(flip|button|limit|stop|how (does|do) .*work)\b/.test(q)) return "flip";
  return "general";
}

/** True when the message looks Flipur-related enough to allow a Gemini fallback. */
export function isFlipurRelevant(query) {
  const q = String(query || "").toLowerCase();
  // Demo / try-before-install — never treat as off-topic (was falling through to the guard reply).
  if (/\b(demo|interactive|simulated\s+chart)\b/.test(q)) return true;
  if (/\btry\b/.test(q) && /\b(demo|chart|flipur|before|without|install)\b/.test(q)) return true;
  if (
    /\b(flipur|tradingview|delta|chrome|extension|trial|license|whop|dodo|prop|billing|pricing|affiliate|partner)\b/.test(
      q,
    )
  ) {
    return true;
  }
  if (/\b(install|download|subscribe|cancel|activate|buy|sell|limit|stop|order)\b/.test(q)) return true;
  if (detectTopic(q) !== "general") return true;
  return false;
}
