/**
 * Soft sales CTAs for KB-direct and Gemini fallback replies.
 * Never invent discounts; prices stay $49/mo and $499/yr.
 */

const CTA = {
  install:
    "You can try Flipur free for 24 hours — Add to Chrome for free on https://flipur.trade (no card).",
  pricing:
    "When you are ready, subscribe at https://flipur.trade/pricing ($49/month or $499/year). Or start with the free 24-hour trial on https://flipur.trade .",
  trial:
    "After the trial, Pro keeps Flipur on at https://flipur.trade/pricing — $49/month or $499/year.",
  billing: "Manage billing at https://flipur.trade/billing . To keep Flipur on, see plans at https://flipur.trade/pricing .",
  whop:
    "Bought on Whop? Open the Flipur popup, choose Whop marketplace, paste your Whop license key, and press Activate. Official site pricing is always at https://flipur.trade/pricing .",
  general:
    "Want to try it? Add to Chrome for free on https://flipur.trade — 24-hour trial, then Pro at https://flipur.trade/pricing if it fits.",
  affiliate: "",
};

export function softCtaFor(topic) {
  return CTA[topic] || CTA.general;
}

/** Append a soft CTA when the answer does not already push install/pricing. */
export function withSoftCta(answer, topic) {
  const text = String(answer || "").trim();
  const cta = softCtaFor(topic);
  if (!text || !cta) return text;

  const lower = text.toLowerCase();
  if (topic === "pricing" || topic === "billing") {
    if (lower.includes("flipur.trade/pricing") || lower.includes("$49")) return text;
  }
  if (topic === "install" || topic === "trial") {
    if (lower.includes("pricing") || lower.includes("$49")) return text;
  }
  if (topic === "general" || topic === "flip" || topic === "platform" || topic === "prop") {
    if (lower.includes("add to chrome") || lower.includes("flipur.trade/pricing") || lower.includes("24-hour")) {
      return text;
    }
  }
  if (topic === "whop" && lower.includes("whop marketplace")) return text;

  return `${text} ${cta}`;
}

export const WELCOME_SALES =
  "Hi! I can help with Flipur — the Chrome extension for TradingView and Delta Exchange. Ask about the free trial, pricing, license keys, or becoming an affiliate. You can also Add to Chrome for free on https://flipur.trade .";
