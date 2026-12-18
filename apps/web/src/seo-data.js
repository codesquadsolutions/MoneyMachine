/**
 * Route metadata shared by the React app (runtime updates) and the Vite build
 * (static per-route HTML). Keep this file free of React/browser imports so Node can load it.
 *
 * Brand: Flipur. Operating entity: Quantum Financial Analyst.
 */
import { activeSocialLinks } from "./content/social.js";

export const SITE_URL = "https://flipur.trade";
export const SITE_NAME = "Flipur";
export const OPERATOR_NAME = "Quantum Financial Analyst";
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og.png`;
export const ROBOTS_INDEX = "index, follow, max-image-preview:large";
export const ROBOTS_NOINDEX = "noindex, nofollow";
/** Keep in sync with DEFAULT_CHROME_WEB_STORE_URL in content/download.js */
export const CHROME_WEB_STORE_URL =
  "https://chromewebstore.google.com/detail/flipur/fogehichjcaodeemoeiojkkihnbbonci";

export const HOME_META_DESCRIPTION =
  "Chrome extension that flips Buy/Sell button labels on TradingView, Delta Exchange, and TopstepX to add a pause before impulse trades. 24-hour free trial.";

export const SEO = {
  home: {
    path: "/",
    title: "Flipur: Trading Psychology Software for Chrome",
    description: HOME_META_DESCRIPTION,
  },
  reel: {
    path: "/reel",
    title: "What Flipur Is: Product Reel | Flipur",
    description:
      "Watch a short reel on what Flipur does, why it was built, and how it works in your browser. Software tool only, not financial advice.",
  },
  features: {
    path: "/features",
    title: "Features: Chrome Extension for Traders | Flipur",
    description:
      "Buy/Sell button flip, limit and stop pairs, and mirrored tickets and pop-ups on TradingView, Delta Exchange, and TopstepX. A Chrome extension that never places an order for you.",
  },
  howItWorks: {
    path: "/how-it-works",
    title: "How Flipur Works: User Interface Flip, Step by Step | Flipur",
    description:
      "Flipur works on the user interface to give a different user experience. See the step-by-step process, Buy/Sell swap pairs, and an interactive demo. Software tool only, not financial advice.",
  },
  platforms: {
    path: "/platforms",
    title: "Supported Platforms | Flipur",
    description:
      "Flipur works in Chrome on TradingView, Delta Exchange, and TopstepX with one subscription. Flipur is not affiliated with these platforms.",
  },
  faq: {
    path: "/faq",
    title: "FAQ: Flipur Chrome Extension | Flipur",
    description:
      "Answers about Flipur, profits, prop firm use, API keys, supported platforms, billing, privacy, and how the user-interface flip works. Software tool only, not financial advice.",
  },
  pricing: {
    path: "/pricing",
    title: "Pricing: Flipur Pro Plans | Flipur",
    description:
      "Flipur Pro is $49 per month or $499 per year, billed through Dodo Payments and renewing until you cancel. 24-hour free trial first. Taxes may apply.",
  },
  about: {
    path: "/about",
    title: "About Flipur: Trading Psychology Software for Chrome",
    description:
      "Quantum Financial Analyst in Bangalore builds Flipur, trading psychology software for Chrome: a behavioral friction tool for traders. Not financial advice.",
  },
  demo: {
    path: "/demo",
    title: "Interactive Demo: Try Flipur on a Simulated Chart | Flipur",
    description:
      "Right-click a simulated chart and see how Flipur flips the Buy and Sell controls: Buy Limit places a Sell Stop at the same price. No account, no real orders. Not financial advice.",
  },
  reviews: {
    path: "/reviews",
    title: "Reviews & Credibility | Flipur",
    description:
      "Permissioned customer star ratings and quotes about Flipur. Software tool, not financial advice, and no guaranteed trading results.",
  },
  feedback: {
    path: "/feedback",
    title: "Feedback & Platform Requests | Flipur",
    description:
      "Want Flipur on your favorite trading platform or web terminal? Request a platform, suggest a feature, report an issue or share your experience with the Flipur team.",
  },
  trial: {
    path: "/trial",
    title: "Start Your Free Trial | Flipur",
    description: "Sign in with Google to get your 24-hour Flipur free trial code. One trial per person, no card needed.",
    robots: ROBOTS_NOINDEX,
  },
  extensionActivate: {
    path: "/extension/activate",
    title: "Activate Flipur Pro | Flipur",
    description: "Sign in with Google to turn on Flipur Pro in the Chrome extension. Same email as checkout; no license paste.",
    robots: ROBOTS_NOINDEX,
  },
  support: {
    path: "/support",
    title: "Support | Flipur",
    description: "Install help, Pro activation, billing questions, and prop firm guidance for Flipur users.",
  },
  security: {
    path: "/security",
    title: "Security & Data: Flipur Chrome Extension",
    description: "How the Flipur extension behaves in your browser, what it stores, how payments work, and what we do not access.",
  },
  billing: {
    path: "/billing",
    title: "Billing & Cancellation: Flipur Pro",
    description:
      "How Flipur Pro subscriptions are billed through Dodo Payments and how to cancel so you are not charged again.",
  },
  privacy: {
    path: "/privacy",
    title: "Privacy Policy | Flipur",
    description:
      "How Flipur, operated by Quantum Financial Analyst, handles checkout data, partner applications, the Chrome extension, support chat, and cookies.",
  },
  terms: {
    path: "/terms",
    title: "Terms of Service | Flipur",
    description:
      "Terms for the Flipur Chrome extension and flipur.trade: software tool, subscriptions, partners, not a broker and not financial advice.",
  },
  checkoutSuccess: {
    path: "/checkout/success",
    title: "Subscription Received | Flipur",
    description: "Next steps after Flipur Pro checkout: Activate Pro with Google in the extension, support, and billing.",
    robots: ROBOTS_NOINDEX,
  },
  lpMeta: {
    path: "/lp/meta",
    title: "Pause the Impulse Click | Flipur",
    description:
      "Flipur works on the user interface to give a different user experience. Software tool only. No guaranteed profits. Not financial advice.",
    robots: ROBOTS_NOINDEX,
  },
  lpSearch: {
    path: "/lp/search",
    title: "Flipur Chrome Extension: Trading Psychology Software",
    description:
      "Chrome extension for TradingView, Delta Exchange, and TopstepX. UI flip, you place every order, 24-hour free trial. Not advice.",
    robots: ROBOTS_NOINDEX,
  },
  // Public recruiting page: indexable and in the sitemap (login and dashboard stay noindex).
  affiliateRegister: {
    path: "/affiliate/register",
    title: "Flipur Affiliate Program: Become a Partner | Flipur",
    description:
      "Interested in promoting Flipur? Apply to the Flipur affiliate program, tell us about your channels, and our team will review your application and get in touch.",
  },
  affiliateLogin: {
    path: "/affiliate/login",
    title: "Partner Sign In | Flipur",
    description: "Sign in to the Flipur partner dashboard.",
    robots: ROBOTS_NOINDEX,
  },
  affiliateDashboard: {
    path: "/affiliate/dashboard",
    title: "Partner Dashboard | Flipur",
    description: "Flipur partner dashboard.",
    robots: ROBOTS_NOINDEX,
  },
  howButtonFlip: {
    path: "/how-button-flip-trading-psychology-works",
    title: "How Button-Flip Trading Psychology Works | Flipur",
    description:
      "How flipping Buy/Sell labels creates cognitive friction: a System 1 to System 2 pause before impulse trades. Flipur does not place orders for you.",
  },
  vsRuleLock: {
    path: "/flipur-vs-rule-lock-extensions",
    title: "Flipur vs Rule-Lock Extensions | Flipur",
    description:
      "Compare Flipur’s Buy/Sell label friction with hard rule-lock or account lockout extensions. Behavioral UI tool vs trading lockouts.",
  },
  tradingViewImpulse: {
    path: "/tradingview-impulse-trade-prevention",
    title: "TradingView Impulse Trade Prevention | Flipur",
    description:
      "Use Flipur on TradingView to flip Buy/Sell button labels and add a pause before impulse clicks. You still place every order. Not financial advice.",
  },
  deltaExchangeImpulse: {
    path: "/delta-exchange-impulse-trade-prevention",
    title: "Delta Exchange Impulse Trade Prevention | Flipur",
    description:
      "Use Flipur on Delta Exchange to flip Buy/Sell labels on supported order UI. You still place every order. Chrome extension; not financial advice.",
  },
  topstepxImpulse: {
    path: "/topstepx-impulse-trade-prevention",
    title: "TopstepX Impulse Trade Prevention | Flipur",
    description:
      "Use Flipur on TopstepX to flip Buy/Sell labels on chart menus, quantity submenus, and resting order badges. You still place every order. Not financial advice.",
  },
  notFound: {
    path: "/404",
    title: "Page Not Found | Flipur",
    description: "This page is not on flipur.trade. Return to the Flipur home page.",
    robots: ROBOTS_NOINDEX,
  },
};

const sameAsLinks = () => {
  const social = activeSocialLinks().map((s) => s.url);
  return [CHROME_WEB_STORE_URL, ...social];
};

export const ORG_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: OPERATOR_NAME,
  alternateName: SITE_NAME,
  url: SITE_URL,
  logo: `${SITE_URL}/logo.png`,
  brand: { "@type": "Brand", name: SITE_NAME },
  email: "support@flipur.trade",
  sameAs: sameAsLinks(),
  address: {
    "@type": "PostalAddress",
    streetAddress: "42, 19th Cross, Banashankari 2nd Stage",
    addressLocality: "Bangalore",
    addressRegion: "Karnataka",
    postalCode: "560061",
    addressCountry: "IN",
  },
  description:
    "Quantum Financial Analyst builds Flipur, trading psychology software for Chrome: a Chrome extension for TradingView, Delta Exchange, and TopstepX that flips Buy/Sell button labels to add a pause before impulse trades.",
};

export const WEBSITE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Flipur.trade",
  url: SITE_URL,
  publisher: { "@type": "Organization", name: OPERATOR_NAME },
  inLanguage: "en",
};

export function buildSoftwareApplicationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Flipur",
    applicationCategory: "BrowserApplication",
    operatingSystem: "Chrome",
    offers: [
      {
        "@type": "Offer",
        name: "Free trial",
        price: "0",
        priceCurrency: "USD",
        description: "24-hour free trial, started with a free Google sign-in, before a paid plan is required.",
      },
      {
        "@type": "Offer",
        name: "Flipur Pro (monthly)",
        price: "49.00",
        priceCurrency: "USD",
        description: "Billed monthly and renews until cancelled.",
      },
      {
        "@type": "Offer",
        name: "Flipur Pro (yearly)",
        price: "499.00",
        priceCurrency: "USD",
        description: "Billed yearly and renews until cancelled.",
      },
    ],
    description:
      "Flipur, trading psychology software for Chrome: flips Buy/Sell button labels on TradingView, Delta Exchange, and TopstepX to add a pause before impulse trades. You still place every order. Software tool only, not financial advice. No guaranteed profits.",
    url: SITE_URL,
    image: DEFAULT_OG_IMAGE,
    downloadUrl: CHROME_WEB_STORE_URL,
    sameAs: sameAsLinks(),
    publisher: { "@type": "Organization", name: OPERATOR_NAME },
  };
}

/** Routes that should appear in sitemap.xml (indexable, public). */
export function sitemapPaths() {
  return Object.values(SEO)
    .filter((m) => !m.robots)
    .map((m) => m.path);
}
