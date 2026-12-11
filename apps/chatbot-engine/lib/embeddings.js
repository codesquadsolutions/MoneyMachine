/**
 * Optional semantic search with Gemini embeddings. Vectors are cached on disk (.cache/kb-embeddings.json),
 * keyed by a hash of each chunk, so restarts only re-embed chunks that changed.
 * If no API key is configured, or embedding fails, the server falls back to keyword search.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const CACHE_VERSION = 1;

function sha(text) {
  return crypto.createHash("sha256").update(text).digest("hex");
}

function cosine(a, b) {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  const d = Math.sqrt(na) * Math.sqrt(nb);
  return d ? dot / d : 0;
}

export class EmbeddingIndex {
  constructor({ apiKey, model, cachePath }) {
    this.apiKey = apiKey;
    this.model = model;
    this.cachePath = cachePath;
    this.rows = [];
    this.ready = false;
  }

  loadCache() {
    try {
      if (!fs.existsSync(this.cachePath)) return { version: CACHE_VERSION, entries: {} };
      const data = JSON.parse(fs.readFileSync(this.cachePath, "utf8"));
      return data.version === CACHE_VERSION ? data : { version: CACHE_VERSION, entries: {} };
    } catch {
      return { version: CACHE_VERSION, entries: {} };
    }
  }

  saveCache(cache) {
    fs.mkdirSync(path.dirname(this.cachePath), { recursive: true });
    fs.writeFileSync(this.cachePath, JSON.stringify(cache));
  }

  async embed(text) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${this.model}:embedContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": this.apiKey },
      body: JSON.stringify({ model: `models/${this.model}`, content: { parts: [{ text: text.slice(0, 6000) }] } }),
      signal: AbortSignal.timeout(20000),
    });
    const data = await r.json();
    if (!r.ok || data?.error) throw new Error(data?.error?.message || "embed failed");
    const values = data?.embedding?.values;
    if (!values?.length) throw new Error("empty embedding");
    return values;
  }

  /** Embeds every chunk (using the cache where possible). Never throws; keyword search keeps working. */
  async build(entries) {
    const cache = this.loadCache();
    const rows = [];
    let fresh = 0;
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const key = sha(e.body);
      let vec = cache.entries[key]?.values;
      if (!vec) {
        try {
          vec = await this.embed(e.body);
          cache.entries[key] = { values: vec };
          fresh++;
          await new Promise((r) => setTimeout(r, 80)); // stay gentle on the free-tier rate limit
        } catch (err) {
          console.warn(`embed skipped for ${e.source}: ${err.message}`);
          continue;
        }
      }
      rows.push({ body: e.body, weight: e.weight || 1, vec });
    }
    if (fresh) this.saveCache(cache);
    this.rows = rows;
    this.ready = rows.length > 0;
    console.log(`Embeddings: ${rows.length}/${entries.length} chunks ready (${fresh} newly embedded).`);
  }

  async search(query, limit = 8) {
    if (!this.ready) return [];
    const q = await this.embed(query);
    return this.rows
      .map((r) => ({ body: r.body, score: cosine(q, r.vec) * r.weight }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .filter((r) => r.score > 0.2);
  }
}

/** Merges semantic and keyword hits; keyword scores are normalised to 0..1 before weighting. */
export function mergeHits(semantic, keyword, limit = 8) {
  const map = new Map();
  const maxK = keyword.reduce((m, r) => Math.max(m, r.score), 1) || 1;
  for (const r of semantic) {
    const prev = map.get(r.body);
    map.set(r.body, { body: r.body, score: (prev?.score || 0) + r.score * 0.65 });
  }
  for (const r of keyword) {
    const prev = map.get(r.body);
    map.set(r.body, { body: r.body, score: (prev?.score || 0) + (r.score / maxK) * 0.35 });
  }
  return [...map.values()].sort((a, b) => b.score - a.score).slice(0, limit);
}
