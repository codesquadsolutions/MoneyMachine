import { TRIAL_HOURS } from "./download";

/**
 * Claim-safe ad landing copy.
 * Rules for every ad destination:
 * - No profit / funded-account / pass-challenge promises
 * - No fake ratings or invented testimonials
 * - Software tool, not financial advice
 * - Clear what Flipur does: user-interface flip; you still place every order
 */

export const ADS_DISCLAIMER =
  "Trading involves substantial risk of loss and is not suitable for everyone. Flipur is a software tool, not a broker, and does not provide financial advice, signals, or portfolio management. It does not guarantee any trading result. Flipur is not affiliated with TradingView, Delta Exchange, or any prop firm.";

export const metaLanding = {
  path: "/lp/meta",
  eyebrow: "Trading psychology for Chrome",
  headline: "Pause the impulse click.",
  subhead: `Flipur works on the user interface to give a different user experience on TradingView, Delta Exchange, and TopstepX, so the control you click places the opposite order. You still place every order yourself. Try it free for ${TRIAL_HOURS} hours.`,
  bullets: [
    "Local Chrome extension: no broker passwords, no exchange API keys",
    "Built as a user-interface tool, not a trade copier or automation bot",
    "No guaranteed profits. Software tool only, not financial advice",
  ],
  primaryCta: "Add to Chrome for free",
  secondaryCta: { label: "See how it works", to: "/how-it-works" },
  trustLinks: [
    { label: "Pricing", to: "/pricing" },
    { label: "Privacy", to: "/privacy" },
    { label: "Terms", to: "/terms" },
    { label: "Billing & cancellation", to: "/billing" },
  ],
};

export const searchLanding = {
  path: "/lp/search",
  eyebrow: "Chrome extension for TradingView & Delta Exchange",
  headline: "Flipur: trading psychology software for order discipline.",
  subhead: `Flipur works on the user interface to give a different user experience. On supported menus and tickets, Buy and Sell trade places at the price you chose. It never clicks or sends an order for you. ${TRIAL_HOURS}-hour free trial, no card, Google sign-in for one trial per person.`,
  bullets: [
    "Works in Google Chrome 111+ on TradingView, Delta Exchange, and TopstepX",
    "Pro unlocks with a license key after checkout on flipur.trade/pricing",
    "Cancel anytime in the Dodo customer portal (see Billing & cancellation)",
  ],
  primaryCta: "Add to Chrome for free",
  secondaryCta: { label: "View pricing", to: "/pricing" },
  trustLinks: [
    { label: "How it works", to: "/how-it-works" },
    { label: "FAQ", to: "/faq" },
    { label: "Privacy", to: "/privacy" },
    { label: "Terms", to: "/terms" },
  ],
};
