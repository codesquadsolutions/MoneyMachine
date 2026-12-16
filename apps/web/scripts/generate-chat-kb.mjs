/**
 * Builds public/chat-kb.json from the live site content modules.
 * Runs on every web build so the chatbot can refresh from https://flipur.trade/chat-kb.json
 * without a chat-server restart.
 *
 *   node apps/web/scripts/generate-chat-kb.mjs
 */
import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(here, "..");
const repoRoot = path.resolve(webRoot, "../..");
const contentDir = path.join(webRoot, "src", "content");

async function load(name) {
  return import(pathToFileURL(path.join(contentDir, name)).href);
}

const [
  { AEO_FAQS },
  marketing,
  { PRICING, formatUsd },
  { TRIAL_HOURS, ADD_TO_CHROME_LABEL },
  { COMPANY },
  holiday,
] = await Promise.all([
  load("aeoFaq.js"),
  load("marketing.js"),
  load("pricing.js"),
  load("download.js"),
  load("trust.js"),
  load("holiday.js"),
]);

const holidayLive = holiday.isHolidayLive();
const holidayAnswer = holiday.holidayDiscountFaqAnswer();

const faqPairs = [];
const seen = new Set();
for (const [q, a] of [...AEO_FAQS, ...marketing.faqs]) {
  const key = String(q).trim().toLowerCase();
  if (seen.has(key)) continue;
  seen.add(key);
  const question = String(q).trim();
  let answer = String(a).trim();
  if (holidayLive && question === "Are there any discounts?") {
    answer = holidayAnswer;
  }
  faqPairs.push({ question, answer });
}

const listMonthly = formatUsd(PRICING.monthly.priceUsd);
const listYearly = formatUsd(PRICING.yearly.priceUsd);
const pricingBody = holidayLive
  ? `Flipur Pro list price is ${listMonthly}/month or ${listYearly}/year at https://flipur.trade/pricing . ${holiday.HOLIDAY.headline}: use code ${holiday.HOLIDAY.code} for ${holiday.HOLIDAY.percentOff}% off through 27 Dec 2026, 1:00 PM IST (about ${formatUsd(holiday.holidaySaleUsd(PRICING.monthly.priceUsd))}/month or ${formatUsd(holiday.holidaySaleUsd(PRICING.yearly.priceUsd))}/year at checkout). Discounted total is shown at Dodo before you pay. After the offer ends, list price applies. Subscriptions renew until cancelled. Taxes may apply. Free trial: ${TRIAL_HOURS} hours, no card, one per Google account via https://flipur.trade/trial .`
  : `Flipur Pro is ${listMonthly}/month or ${listYearly}/year at https://flipur.trade/pricing . Subscriptions renew until cancelled. No promotional offer is running. Taxes may apply. Free trial: ${TRIAL_HOURS} hours, no card, one per Google account via https://flipur.trade/trial .`;

const facts = [
  {
    id: "product",
    body: `${marketing.WHAT_IT_DOES} ${marketing.HOW_IT_WORKS_LINE}`,
  },
  {
    id: "platforms",
    body: `Supported platforms: ${marketing.platforms.map((p) => p.name).join(" and ")}. One Pro subscription covers both. ${marketing.PLATFORM_DISCLAIMER}`,
  },
  {
    id: "pricing",
    body: pricingBody,
  },
  {
    id: "install",
    body: `${ADD_TO_CHROME_LABEL} on https://flipur.trade . Continue with Google at https://flipur.trade/trial for a ${TRIAL_HOURS}-hour trial code, then paste it into the Flipur popup.`,
  },
  {
    id: "demo",
    body: `Interactive demo (simulated chart): https://flipur.trade/demo — no account, no real orders, no live data. Right-click the chart, pick Buy Limit / Sell Limit / stops, and see the flipped order at the same price. Toggle Flipur ON/OFF in the demo to compare. Short voice notes play when a demo order fills, hits a stop, or reaches a target (browser may need a click/tap first to unlock audio). Same experience idea as the homepage interactive chart. After trying the demo, install free from https://flipur.trade .`,
  },
  {
    id: "payment_failed",
    body: `If Dodo checkout fails or the return page says Payment not completed (including status=failed even when payment/subscription ids appear), Flipur Pro was not activated. Guide the customer to: (1) try another card, (2) enable international / overseas payments with their bank, (3) retry https://flipur.trade/pricing . If a bank SMS or receipt still appears, ask them to email support@flipur.trade with the payment or subscription reference. There is no waitlist.`,
  },
  {
    id: "company",
    body: `Flipur is a brand of ${COMPANY.legalName}, ${COMPANY.city}. Contact ${COMPANY.supportEmail}. See https://flipur.trade/about .`,
  },
  {
    id: "affiliate",
    body: `Affiliate applications: https://flipur.trade/affiliate/register or say you want to become an affiliate in chat. Team reviews channels personally. Do not invent commission rates.`,
  },
];

const payload = {
  version: 1,
  updatedAt: new Date().toISOString(),
  source: "apps/web/src/content",
  faqs: faqPairs,
  facts,
};

const outPublic = path.join(webRoot, "public", "chat-kb.json");
await mkdir(path.dirname(outPublic), { recursive: true });
await writeFile(outPublic, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
console.log(`Wrote ${outPublic} (${faqPairs.length} FAQs, ${facts.length} facts)`);

// Keep human docs + chatbot disk fallback in sync with the same FAQ set.
const faqMd = faqPairs.map((f) => `Question: ${f.question}\nAnswer: ${f.answer}`).join("\n\n") + "\n";
const docsFaq = path.join(repoRoot, "docs", "flipur-faq-qa.md");
const engineFaq = path.join(repoRoot, "apps", "chatbot-engine", "kb", "flipur-faq-qa.md");
await writeFile(docsFaq, faqMd, "utf8");
await writeFile(engineFaq, faqMd, "utf8");
console.log(`Synced docs/flipur-faq-qa.md and apps/chatbot-engine/kb/flipur-faq-qa.md`);
