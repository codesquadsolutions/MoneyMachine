import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadKnowledge, keywordSearch, chunkText, faqBlocks } from "../lib/kb.js";
import { mergeHits } from "../lib/embeddings.js";

const kbDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../kb");

test("FAQ files split into Question blocks", () => {
  const blocks = faqBlocks("Question: A?\nAnswer: a.\n\nQuestion: B?\nAnswer: b.");
  assert.equal(blocks.length, 2);
  assert.match(blocks[1], /^Question: B\?/);
});

test("prose is chunked by paragraph and stays under the size target", () => {
  const text = Array.from({ length: 20 }, (_, i) => `Paragraph ${i} ${"x".repeat(80)}`).join("\n\n");
  const chunks = chunkText(text, 600);
  assert.ok(chunks.length > 1);
  for (const c of chunks) assert.ok(c.length <= 700);
});

test("the shipped knowledge base loads", () => {
  const entries = loadKnowledge(kbDir);
  assert.ok(entries.length > 10);
});

test("pricing questions retrieve the pricing facts and never a discount", () => {
  const entries = loadKnowledge(kbDir);
  const hits = keywordSearch(entries, "how much does Flipur Pro cost").map((h) => h.body).join("\n");
  assert.match(hits, /\$49/);
  // No discounted prices may appear as an answer (the rule text may still say "never mention 50% off").
  assert.doesNotMatch(hits, /\$24\.50|\$23\.28|\$249\.50|\$237\.03/);
  assert.doesNotMatch(hits, /Launch offer:\s*\*\*50% off/i);
});

test("merging semantic and keyword hits de-duplicates by body", () => {
  const merged = mergeHits([{ body: "a", score: 0.9 }], [{ body: "a", score: 3 }, { body: "b", score: 1 }], 5);
  assert.equal(merged.filter((m) => m.body === "a").length, 1);
  assert.equal(merged[0].body, "a");
});
