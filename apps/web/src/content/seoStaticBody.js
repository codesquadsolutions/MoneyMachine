/**
 * Static HTML body copy injected into per-route build shells so crawlers can read
 * product text without executing JavaScript. Keep free of React/browser imports.
 */
import { AEO_FAQS } from "./aeoFaq.js";
import { COMPANY } from "./trust.js";

const BRAND_LINE = "Flipur, trading psychology software for Chrome";

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function faqHtml(pairs) {
  return pairs
    .map(
      ([q, a]) =>
        `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`,
    )
    .join("");
}

function articleShell({ h1, lead, sections = [], links = [] }) {
  const body = sections
    .map(
      (s) =>
        `<section><h2>${esc(s.h2)}</h2>${s.paras.map((p) => `<p>${esc(p)}</p>`).join("")}</section>`,
    )
    .join("");
  const nav =
    links.length > 0
      ? `<nav aria-label="Related"><p>${links.map((l) => `<a href="${esc(l.href)}">${esc(l.label)}</a>`).join(" · ")}</p></nav>`
      : "";
  return `<main data-seo-static="1" style="max-width:720px;margin:48px auto;padding:0 22px;font-family:system-ui,sans-serif;line-height:1.55;color:#111">
  <h1>${esc(h1)}</h1>
  <p>${esc(lead)}</p>
  ${body}
  ${nav}
  <p><small>Operated by ${esc(COMPANY.legalName)}, ${esc(COMPANY.city)}. Contact: ${esc(COMPANY.supportEmail)}. Not financial advice.</small></p>
</main>`;
}

const homeBody = () => {
  const faq = faqHtml(AEO_FAQS);
  return `<main data-seo-static="1" style="max-width:720px;margin:48px auto;padding:0 22px;font-family:system-ui,sans-serif;line-height:1.55;color:#111">
  <p><strong>${esc(BRAND_LINE)}</strong></p>
  <h1>Good analysis takes hours. Bad execution takes one impulse click.</h1>
  <p>Chrome extension that flips Buy and Sell button labels on TradingView, Delta Exchange, and TopstepX to add a pause before impulse trades. You still place every order. 24-hour free trial. Flipur does not execute trades automatically.</p>
  <p>Flipur works on the user interface: on supported order menus and tickets, Buy and Sell trade places, so the control you click places the opposite order. It never clicks or sends an order for you.</p>
  <section>
    <h2>FAQ</h2>
    ${faq}
  </section>
  <nav aria-label="Explore Flipur">
    <p>
      <a href="/how-it-works">How it works</a> ·
      <a href="/faq">Full FAQ</a> ·
      <a href="/pricing">Pricing</a> ·
      <a href="/about">About</a> ·
      <a href="/how-button-flip-trading-psychology-works">Button-flip psychology</a> ·
      <a href="/tradingview-impulse-trade-prevention">TradingView</a> ·
      <a href="/delta-exchange-impulse-trade-prevention">Delta Exchange</a> ·
      <a href="/topstepx-impulse-trade-prevention">TopstepX</a>
    </p>

  </nav>
  <p><small>Operated by ${esc(COMPANY.legalName)}, ${esc(COMPANY.city)}. Contact: ${esc(COMPANY.supportEmail)}. Trading involves substantial risk of loss. Not financial advice. No guaranteed profits.</small></p>
</main>`;
};

const PAGE_BODIES = {
  "/": homeBody,
  "/about": () =>
    articleShell({
      h1: "About Flipur",
      lead: `${BRAND_LINE}. Built by ${COMPANY.legalName} in Bangalore, India, as a behavioral friction tool for traders - not a broker, signal service, or auto-trader.`,
      sections: [
        {
          h2: "Who builds Flipur",
          paras: [
            `${COMPANY.legalName} publishes Flipur for traders who want a pause at the moment of the click. The product flips Buy/Sell button labels on TradingView, Delta Exchange, and TopstepX so impulsive execution is harder to complete on autopilot.`,
            "You still place every order. Flipur only changes the user interface.",
          ],
        },
        {
          h2: "Purpose",
          paras: [
            "Flipur is trading psychology software for Chrome: cognitive friction in the order UI, not financial advice and not a promise of profits or loss prevention.",
          ],
        },
      ],
      links: [
        { href: "/", label: "Home" },
        { href: "/faq", label: "FAQ" },
        { href: "/support", label: "Support" },
      ],
    }),
  "/faq": () =>
    articleShell({
      h1: "FAQ: Flipur Chrome Extension",
      lead: "Straight answers about Flipur, trading psychology software for Chrome. You still place every order.",
      sections: [
        {
          h2: "Core questions",
          paras: AEO_FAQS.map(([q, a]) => `${q} ${a}`),
        },
      ],
      links: [
        { href: "/", label: "Home" },
        { href: "/pricing", label: "Pricing" },
        { href: "/how-it-works", label: "How it works" },
      ],
    }),
  "/how-button-flip-trading-psychology-works": () =>
    articleShell({
      h1: "How button-flip trading psychology works",
      lead: `${BRAND_LINE} uses label friction - not lockouts - to interrupt System 1 impulse clicks and invite a System 2 pause before you place an order.`,
      sections: [
        {
          h2: "Cognitive friction at the click",
          paras: [
            "When Buy and Sell labels swap on the ticket or menu, the familiar green/red autopilot path breaks. That mismatch is the pause. Flipur does not decide the trade for you.",
            "You still choose the price and still place every order. The extension only changes what the buttons say on TradingView, Delta Exchange, and TopstepX.",
          ],
        },
        {
          h2: "What this is not",
          paras: [
            "Button-flip psychology is not financial advice, not a win-rate tool, and not automatic execution. It is UI friction for traders who want a moment to re-check intent.",
          ],
        },
      ],
      links: [
        { href: "/how-it-works", label: "How Flipur works" },
        { href: "/flipur-vs-rule-lock-extensions", label: "vs rule-lock extensions" },
        { href: "/faq", label: "FAQ" },
      ],
    }),
  "/flipur-vs-rule-lock-extensions": () =>
    articleShell({
      h1: "Flipur vs rule-lock extensions",
      lead: "Flipur adds Buy/Sell label friction. Hard rule-lock or lockout tools block or restrict account actions. Different mechanics, different trade-offs.",
      sections: [
        {
          h2: "Label friction",
          paras: [
            "Flipur flips button labels on TradingView, Delta Exchange, and TopstepX so the control you click places the opposite side at the price you chose. You remain in control of every order.",
          ],
        },
        {
          h2: "Account lockout tools",
          paras: [
            "Rule-lock extensions typically enforce hard stops: disable trading, lock size, or prevent login after limits. Flipur does not lock your account or place trades for you.",
          ],
        },
        {
          h2: "Compliance note",
          paras: [
            "Neither approach guarantees profits or prevents losses. Flipur is trading psychology software for Chrome - behavioral UI friction only, not financial advice.",
          ],
        },
      ],
      links: [
        { href: "/how-button-flip-trading-psychology-works", label: "Button-flip psychology" },
        { href: "/features", label: "Features" },
        { href: "/pricing", label: "Pricing" },
      ],
    }),
  "/tradingview-impulse-trade-prevention": () =>
    articleShell({
      h1: "TradingView impulse trade prevention with Flipur",
      lead: `Use ${BRAND_LINE} on TradingView to flip Buy and Sell labels on supported menus and tickets so impulsive clicks meet a pause. You still place every order.`,
      sections: [
        {
          h2: "What changes on TradingView",
          paras: [
            "On supported chart menus, order tickets, and confirm UI, Buy and Sell (including limit and stop pairs) trade places in what you see. Flipur never clicks or sends the order.",
            "Switch Flipur off from the extension popup anytime to restore normal TradingView labels.",
          ],
        },
        {
          h2: "Important",
          paras: [
            "Flipur is not affiliated with TradingView. It is not financial advice and does not guarantee results. Trading involves substantial risk of loss.",
          ],
        },
      ],
      links: [
        { href: "/platforms", label: "Platforms" },
        { href: "/delta-exchange-impulse-trade-prevention", label: "Delta Exchange" },
        { href: "/topstepx-impulse-trade-prevention", label: "TopstepX" },
        { href: "/demo", label: "Interactive demo" },
      ],
    }),
  "/delta-exchange-impulse-trade-prevention": () =>
    articleShell({
      h1: "Delta Exchange impulse trade prevention with Flipur",
      lead: `Use ${BRAND_LINE} on Delta Exchange to flip Buy and Sell labels on supported order pop-ups and confirms. You still place every order.`,
      sections: [
        {
          h2: "What changes on Delta Exchange",
          paras: [
            "On supported order pop-ups and confirm dialogs, Buy and Sell controls are mirrored in the user interface so the label you see is not the side the click places. Flipur does not execute trades automatically.",
            "Disable Flipur from the Chrome popup or chrome://extensions when you want the normal Delta Exchange UI back.",
          ],
        },
        {
          h2: "Important",
          paras: [
            "Flipur is not affiliated with Delta Exchange. It is a behavioral friction tool only - not financial advice, and no guaranteed profits or loss prevention.",
          ],
        },
      ],
      links: [
        { href: "/platforms", label: "Platforms" },
        { href: "/tradingview-impulse-trade-prevention", label: "TradingView" },
        { href: "/topstepx-impulse-trade-prevention", label: "TopstepX" },
        { href: "/faq", label: "FAQ" },
      ],
    }),
  "/topstepx-impulse-trade-prevention": () =>
    articleShell({
      h1: "TopstepX impulse trade prevention with Flipur",
      lead: `Use ${BRAND_LINE} on TopstepX to flip Buy and Sell labels on chart menus, quantity submenus, and resting order badges. You still place every order.`,
      sections: [
        {
          h2: "What changes on TopstepX",
          paras: [
            "On the TopstepX trade chart, Flipur flips Buy and Sell on the right-click order menu (including quantity submenus) and mirrors resting order badge labels while orders are working. Limit and stop pairs stay inverted at the same price. Flipur never places or executes the order for you.",
            "Turn Flipur off from the Chrome extension popup or chrome://extensions to restore normal TopstepX labels.",
          ],
        },
        {
          h2: "Important",
          paras: [
            "Flipur is not affiliated with Topstep or TopstepX. It is a behavioral friction tool only - not financial advice, and no guaranteed profits or loss prevention. Check Topstep’s rules on browser extensions before live use.",
          ],
        },
      ],
      links: [
        { href: "/platforms", label: "Platforms" },
        { href: "/tradingview-impulse-trade-prevention", label: "TradingView" },
        { href: "/delta-exchange-impulse-trade-prevention", label: "Delta Exchange" },
        { href: "/faq", label: "FAQ" },
      ],
    }),
};

/** Default crawlable stub for other public routes that still get a meta shell. */
function defaultBody(route) {
  return articleShell({
    h1: route.title.replace(/\s*\|\s*Flipur\s*$/i, "") || "Flipur",
    lead: route.description,
    links: [
      { href: "/", label: "Home" },
      { href: "/faq", label: "FAQ" },
      { href: "/pricing", label: "Pricing" },
    ],
  });
}

/**
 * @param {{ path: string, title: string, description: string }} route
 * @returns {string} HTML for inside #root
 */
export function staticBodyForRoute(route) {
  const builder = PAGE_BODIES[route.path];
  if (builder) return builder();
  return defaultBody(route);
}

export { BRAND_LINE };
