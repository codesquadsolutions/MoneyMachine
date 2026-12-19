import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  loadKnowledge,
  keywordSearch,
  chunkText,
  faqBlocks,
  bestDirectAnswer,
  detectTopic,
  isFlipurRelevant,
  parseFaqEntry,
} from "../lib/kb.js";
import { mergeHits } from "../lib/embeddings.js";
import { withSoftCta, isGreeting, shortenAnswer } from "../lib/sales.js";
import { wantsAffiliateIntake, startAffiliateIntake, handleAffiliateTurn } from "../lib/affiliateIntake.js";
import { entriesFromLivePayload, mergeKnowledge } from "../lib/liveKb.js";
import { starterAnswer } from "../lib/starters.js";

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
  const hits = keywordSearch(entries, "how much does Flipur Pro cost")
    .map((h) => h.body)
    .join("\n");
  assert.match(hits, /\$49/);
  assert.doesNotMatch(hits, /\$24\.50|\$23\.28|\$249\.50|\$237\.03/);
  assert.doesNotMatch(hits, /Launch offer:\s*\*\*50% off/i);
});

test("pricing questions get a strong direct KB answer without Gemini", () => {
  const entries = loadKnowledge(kbDir);
  const direct = bestDirectAnswer(entries, "how much does Flipur Pro cost");
  assert.ok(direct, "expected a direct FAQ answer");
  assert.match(direct.answer, /\$49/);
  assert.ok(direct.score >= 10);
});

test("parseFaqEntry extracts Answer text", () => {
  const parsed = parseFaqEntry("Question: Cost?\nAnswer: It is $49/month.");
  assert.equal(parsed.question, "Cost?");
  assert.match(parsed.answer, /\$49/);
});

test("merging semantic and keyword hits de-duplicates by body", () => {
  const merged = mergeHits([{ body: "a", score: 0.9 }], [{ body: "a", score: 3 }, { body: "b", score: 1 }], 5);
  assert.equal(merged.filter((m) => m.body === "a").length, 1);
  assert.equal(merged[0].body, "a");
});

test("detectTopic and relevance helpers", () => {
  assert.equal(detectTopic("how much is monthly plan"), "pricing");
  assert.equal(detectTopic("I want to become an affiliate"), "affiliate");
  assert.equal(detectTopic("can i try a demo?"), "demo");
  assert.equal(isFlipurRelevant("how do I install Flipur"), true);
  assert.equal(isFlipurRelevant("can i try a demo?"), true);
  assert.equal(isFlipurRelevant("what is the weather in Paris"), false);
});

test("demo questions retrieve the interactive demo link", () => {
  const entries = loadKnowledge(kbDir);
  const direct = bestDirectAnswer(entries, "can i try a demo?");
  assert.ok(direct, "expected a direct demo answer");
  assert.match(direct.answer, /flipur\.trade\/demo/i);
});

test("soft CTA is appended once", () => {
  const withCta = withSoftCta("Flipur flips Buy and Sell.", "general");
  assert.match(withCta, /flipur\.trade/i);
  const already = withSoftCta("Try Add to Chrome for free on https://flipur.trade .", "general");
  assert.equal(already, "Try Add to Chrome for free on https://flipur.trade .");
});

test("affiliate intent: apply yes, FAQ no", () => {
  assert.equal(wantsAffiliateIntake("I want to become an affiliate"), true);
  assert.equal(wantsAffiliateIntake("join as a partner"), true);
  assert.equal(wantsAffiliateIntake("What is the affiliate program?"), false);
});

test("affiliate intake collects name then email", async () => {
  const session = { affiliate: null };
  const start = startAffiliateIntake(session);
  assert.match(start, /name/i);
  const r1 = await handleAffiliateTurn(session, "Ada Lovelace", { apiBase: "http://127.0.0.1:9" });
  assert.equal(r1.handled, true);
  assert.match(r1.reply, /email/i);
  assert.equal(session.affiliate.data.displayName, "Ada Lovelace");
  const r2 = await handleAffiliateTurn(session, "not-an-email", {});
  assert.match(r2.reply, /email/i);
});

test("greeting and shorten helpers", () => {
  assert.equal(isGreeting("hi"), true);
  assert.equal(isGreeting("how much does Flipur cost"), false);
  const long = "First sentence. Second sentence. Third sentence stays out.";
  assert.equal(shortenAnswer(long, false), "First sentence. Second sentence.");
  assert.equal(shortenAnswer(long, true), long);
  const withUrl =
    "Yes. Open https://flipur.trade/demo for a simulated chart. Then install free when ready.";
  const shortened = shortenAnswer(withUrl, false);
  assert.match(shortened, /https:\/\/flipur\.trade\/demo/);
  assert.doesNotMatch(shortened, /https:\/\/flipur\.(?!\w)/);
});

test("starter chips return locked answers", () => {
  const what = starterAnswer("What is Flipur?");
  assert.ok(what);
  assert.equal(what.id, "what");
  assert.match(what.reply, /trading psychology software/i);
  assert.match(what.reply, /does not place orders/i);

  const how = starterAnswer("How it works?");
  assert.ok(how);
  assert.equal(how.id, "how");
  assert.match(how.reply, /Limit buy = limit sell stop/);
  assert.match(how.reply, /Limit sell = limit buy stop/);
  assert.match(how.reply, /Limit buy stop = limit sell/);
  assert.match(how.reply, /Limit sell stop = limit buy/);
  assert.match(how.reply, /never turns those into market orders/i);
  assert.match(how.reply, /https:\/\/flipur\.trade\/demo/);

  const price = starterAnswer("Pricing");
  assert.ok(price);
  assert.equal(price.id, "pricing");
  assert.match(price.reply, /\$49/);
  assert.match(price.reply, /\$499/);
  assert.match(price.reply, /https:\/\/flipur\.trade\/pricing/);

  assert.equal(starterAnswer("how much is the weather"), null);
  assert.equal(starterAnswer("cancel my subscription"), null);
});

test("live KB payload merges over local FAQ", () => {
  const live = entriesFromLivePayload({
    faqs: [{ question: "Cost?", answer: "It is $49/month." }],
    facts: [{ id: "pricing", body: "Pro is $49/mo or $499/yr." }],
  });
  assert.equal(live.length, 2);
  const merged = mergeKnowledge([{ source: "local", body: "old", faq: true, weight: 1 }], live);
  assert.ok(merged.some((e) => /\$49/.test(e.body)));
  assert.ok(!merged.some((e) => e.body === "old"));
});
