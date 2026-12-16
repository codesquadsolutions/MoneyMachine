/**
 * Soft sales CTAs — short, mentor tone. Never invent discounts.
 */

const CTA = {
  install: "Want to try it free? https://flipur.trade",
  pricing: "Ready when you are: https://flipur.trade/pricing",
  trial: "After the trial, Pro is at https://flipur.trade/pricing if you like it.",
  billing: "Billing help: https://flipur.trade/billing",
  whop: "Whop buyers: open the Flipur popup → Whop marketplace → paste your key.",
  general: "Curious to try? Free 24-hour trial at https://flipur.trade",
  flip: "Want to feel it yourself? Free trial at https://flipur.trade",
  demo: "Liked the demo? Install free at https://flipur.trade",
  platform: "Want to try Flipur on those charts? https://flipur.trade",
  prop: "If your firm allows extensions, you can try Flipur free at https://flipur.trade",
  affiliate: "",
};

export function softCtaFor(topic) {
  return CTA[topic] || CTA.general;
}

/** Append at most one short soft CTA when the reply does not already nudge. */
export function withSoftCta(answer, topic) {
  const text = String(answer || "").trim();
  const cta = softCtaFor(topic);
  if (!text || !cta) return text;

  const lower = text.toLowerCase();
  if (lower.includes("flipur.trade")) return text;
  if (topic === "whop" && lower.includes("whop")) return text;

  return `${text} ${cta}`;
}

export const WELCOME_SALES =
  "Hey — I'm here to help with Flipur. Want the free trial, pricing, or something else?";

/** True for short hellos — answer with a warm greeting, not a FAQ dump. */
export function isGreeting(message) {
  const q = String(message || "").trim();
  if (q.length > 48) return false;
  return /^(hi|hii+|hello|hey|yo|sup|hiya|good\s+(morning|afternoon|evening))([\s!,.]*)$/i.test(q);
}

/** User asked for more depth — allow longer answers. */
export function wantsDetail(message) {
  return /\b(how (do|does|to)|step|steps|detail|explain|more|walk me|full|everything)\b/i.test(
    String(message || ""),
  );
}

/** Keep mentor replies short unless the user asked for detail. */
export function shortenAnswer(text, detailed = false) {
  const raw = String(text || "").trim();
  if (!raw || detailed) return raw;
  // Protect URLs so domain dots (flipur.trade) are not treated as sentence ends.
  const urls = [];
  const protectedText = raw.replace(/https?:\/\/[^\s<>"'）】\]]+/gi, (url) => {
    urls.push(url);
    return `«URL${urls.length - 1}»`;
  });
  const parts = protectedText.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g);
  if (!parts || parts.length <= 2) return raw;
  return parts
    .slice(0, 2)
    .join("")
    .trim()
    .replace(/«URL(\d+)»/g, (_, i) => urls[Number(i)] || "");
}
