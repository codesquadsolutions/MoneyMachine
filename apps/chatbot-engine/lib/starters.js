/**
 * Locked answers for the three starter chips, plus close typed variants.
 * These skip FAQ scoring, Gemini, and sentence shortening.
 */

const STARTERS = [
  {
    id: "what",
    match:
      /^(what is flipur|whats flipur|what'?s flipur|what does flipur do|tell me about flipur|who is flipur)$/,
    reply:
      "Flipur is trading psychology software for Chrome. It flips Buy/Sell button labels on supported TradingView, Delta Exchange, and TopstepX order menus and tickets, which adds a pause before an impulse click. It only changes the user interface. Flipur does not place orders, and it is not financial advice. You still place every order yourself. https://flipur.trade",
  },
  {
    id: "how",
    match:
      /^(how it works|how does it work|how does flipur work|how flipur works|how does this work|how do you use flipur)$/,
    reply:
      "On supported order menus and tickets, Flipur swaps the Buy and Sell controls so the button you click places the opposite order at the exact same price: Limit buy = limit sell stop, Limit sell = limit buy stop, Limit buy stop = limit sell, Limit sell stop = limit buy. It never turns those into market orders. You still place every order yourself. Try the simulated chart at https://flipur.trade/demo .",
  },
  {
    id: "pricing",
    match:
      /^(pricing|price|prices|how much|how much is flipur|how much does flipur cost|how much does flipur pro cost|what is the price|what does flipur cost|flipur pricing|pro pricing)$/,
    reply:
      "Flipur Pro is $49 per month or $499 per year at https://flipur.trade/pricing . Subscriptions renew until you cancel. Taxes may apply. New users can start a 24-hour free trial at https://flipur.trade/trial with no card.",
  },
];

export function normalizeStarter(message) {
  return String(message || "")
    .toLowerCase()
    .replace(/[?!.,]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** @returns {{ id: string, reply: string } | null} */
export function starterAnswer(message) {
  const q = normalizeStarter(message);
  if (!q) return null;
  const hit = STARTERS.find((s) => s.match.test(q));
  return hit ? { id: hit.id, reply: hit.reply } : null;
}
