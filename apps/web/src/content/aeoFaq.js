/**
 * AEO FAQ pairs shown on the homepage (and mirrored at the top of /faq).
 * FAQPage JSON-LD must use these strings word-for-word.
 * Keep free of React/browser imports so Node (vite-route-meta) can load this file.
 */

export const AEO_FAQS = [
  [
    "What does Flipur do?",
    "Flipur, trading psychology software for Chrome, flips Buy/Sell button labels on supported TradingView, Delta Exchange, and TopstepX order menus and tickets. That label swap adds a moment of cognitive friction before an impulse click. It only changes what you see in the user interface.",
  ],
  [
    "Does Flipur place or execute trades automatically?",
    "No. Flipur does not place, click, send, or execute orders. It only alters button labels and related Buy/Sell UI on supported pages. You still place every order yourself.",
  ],
  [
    "Which platforms does Flipur support?",
    "Flipur is a Google Chrome extension that works on TradingView, Delta Exchange, and TopstepX. One Pro subscription covers every supported platform. Flipur is not affiliated with TradingView, Delta Exchange, or Topstep.",
  ],
  [
    "What is the free trial and how much does Flipur Pro cost?",
    "Flipur includes a 24-hour free trial after you install from the Chrome Web Store and continue with Google on flipur.trade/trial (no card required; one trial per Google account). After the trial, Flipur Pro is $49 per month or $499 per year, billed through Dodo Payments and renewing until you cancel. Taxes may apply.",
  ],
  [
    "What are the risks and disclaimers?",
    "Flipur is a trading psychology and UI friction tool only. It is not financial advice, not a broker, and not a signal service. It does not guarantee profits or prevent losses. Trading involves substantial risk of loss. Past or simulated results do not predict future results.",
  ],
  [
    "How do I turn Flipur off or disable it?",
    "Open the Flipur Chrome extension popup and toggle it off, or go to chrome://extensions and disable or remove Flipur. When Flipur is off, TradingView, Delta Exchange, and TopstepX show their normal Buy/Sell labels again.",
  ],
  [
    "Is there an interactive demo before I install?",
    "Yes. Open https://flipur.trade/demo for a simulated chart — no account and no real orders. Right-click, place a sample order, and see how Flipur flips what gets placed at the same price. Short voice notes play on fill, stop, and target (click or tap once if the browser blocks audio). You can also try the interactive chart on the homepage.",
  ],
];
