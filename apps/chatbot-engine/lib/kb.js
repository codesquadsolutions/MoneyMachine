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
};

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

export function keywordSearch(entries, query, limit = 8) {
  let terms = query.toLowerCase().match(/[a-z0-9]{3,}/g) || [];
  if (!terms.length) terms = query.toLowerCase().match(/[a-z0-9]{2,}/g) || [];
  terms = expandTerms(terms.slice(0, 14));

  const score = (e) => {
    const hay = `${e.source} ${e.body}`.toLowerCase();
    let s = e.weight;
    if (e.faq && hay.includes("question:")) s += 2;
    for (const t of terms) if (hay.includes(t)) s += t.length > 4 ? 3 : 1;
    return s;
  };

  let scored = entries
    .map((e) => ({ body: e.body, score: score(e) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  if (!scored.length) {
    // Nothing matched: fall back to the FAQ entries so the model still has Flipur facts to work from.
    scored = entries
      .filter((e) => e.faq)
      .slice(0, 4)
      .map((e) => ({ body: e.body, score: 1 }));
  }
  return scored;
}
