import { COMPANY } from "./trust.js";
import { TRIAL_HOURS } from "./download.js";

/**
 * Platforms the current Chrome extension build actually runs on (see its manifest content_scripts).
 * Only list a platform here once the extension supports it.
 */
export const platforms = [
  { name: "TradingView" },
  { name: "Delta Exchange" },
  { name: "TopstepX" },
];

/** "TradingView, Delta Exchange, and TopstepX" for prose (Oxford comma). */
export const platformsList =
  platforms.length <= 1
    ? platforms[0]?.name || ""
    : platforms
        .slice(0, -1)
        .map((p) => p.name)
        .join(", ") +
      ", and " +
      platforms[platforms.length - 1].name;

/** Shown wherever third-party platform names appear (names only; no logos). */
export const PLATFORM_DISCLAIMER =
  "Platform names are used only to describe compatibility. Flipur is not affiliated with, sponsored by, or endorsed by these companies.";

/** One-line description of what the extension does, reused across the site. */
export const WHAT_IT_DOES =
  "Flipur works on the user interface to give a different user experience: on supported order menus and tickets, Buy and Sell trade places, so the control you click places the opposite order. It never clicks or sends an order for you.";

export const features = [
  [
    "01",
    "Buy/Sell flip in the UI",
    "On supported order menus, Buy and Sell (and their colours) trade places in the user interface, so the control you click places the opposite order.",
  ],
  [
    "02",
    "Limit and stop pairs",
    "In the chart right-click menu, Buy limit and Sell stop swap, and Sell limit and Buy stop swap, at the price you pick.",
  ],
  [
    "03",
    "Tickets and pop-ups",
    "On TradingView the on-chart order ticket is redrawn; on Delta Exchange the order pop-up and confirm dialog are mirrored; on TopstepX the chart right-click menu and resting order badges are flipped the same way.",
  ],
  [
    "04",
    "You still click",
    "Flipur never clicks, places, or sends an order for you. The platform still receives the order you place yourself.",
  ],
  ["05", "One-tap on/off", "Tap the infinity in the extension popup to switch Flipur on or off at any time."],
  ["06", "Browser-native", "It runs inside Google Chrome as an extension. There is nothing else to install."],
];

export const steps = [
  [
    "1",
    "Add it to Chrome",
    `Install Flipur from the Chrome Web Store. A page opens where you continue with Google and get your ${TRIAL_HOURS}-hour free trial code. No card is needed.`,
  ],
  [
    "2",
    "Trade as usual",
    `Open ${platformsList} and use the chart menu, order ticket, or order pop-up the way you always do. Flipur works on the user interface to give a different user experience, so the control you click places the opposite order.`,
  ],
  [
    "3",
    "Activate Pro when ready",
    "After the trial, subscribe, then open the Flipur popup and press Activate Pro with Google (same email you paid with).",
  ],
];

/**
 * Detailed "How Flipur works" narrative.
 * Signature line (keep this idea everywhere we explain the product):
 * "Flipur works on the user interface to give a different user experience."
 */
export const HOW_IT_WORKS_LINE =
  "Flipur works on the user interface to give a different user experience.";

export const howItWorksStory = {
  signature: HOW_IT_WORKS_LINE,
  hook: "Same chart. Same broker. A different moment of the click.",
  lead:
    "Flipur works on the user interface to give a different user experience. It does not place trades for you, talk to your broker through an API, or change what happens after an order is already on the books.",
  core:
    "When Flipur is on, the Buy and Sell controls you see on supported menus and tickets trade places. You still click. You still decide the price. The difference is the user experience: the control that looks like one side of the market places the opposite side at the same price you chose.",
  story: [
    "Your analysis stays yours. Flipur does not rewrite the chart, invent signals, or tell you what to trade.",
    "At the moment you reach for an order, Flipur works on the user interface to give a different user experience: Buy and Sell trade places in what you see, at the price you already chose.",
    "That pause is the product. You place every order yourself. Close the page or switch Flipur off, and the normal interface is back.",
  ],
  pillars: [
    {
      title: "Same workspace",
      body: `Stay on ${platformsList} in Chrome. No second desktop app. No broker login shared with us.`,
    },
    {
      title: "Different experience",
      body: "Flipur works on the user interface to give a different user experience: supported menus and tickets show the opposite side of the market.",
    },
    {
      title: "Your click",
      body: "You still place the order. Flipur never clicks, never sends, and never routes anything through a third-party server.",
    },
  ],
  detailSteps: [
    {
      title: "Install Flipur in Chrome",
      body: `Add Flipur from the Chrome Web Store link on flipur.trade. Continue with Google on the trial page to get your ${TRIAL_HOURS}-hour free trial code, then paste that code into the Flipur popup. No card is needed for the trial.`,
    },
    {
      title: "Open your usual web terminal",
      body: `Go to ${platformsList} in Chrome and sign in the way you always do. Flipur only runs on those pages. It does not ask for broker passwords or exchange API keys.`,
    },
    {
      title: "Flipur changes the user interface",
      body: "Flipur works on the user interface to give a different user experience. On supported chart menus, order tickets, confirm pop-ups, and resting order badges, Buy and Sell (including limit and stop pairs) trade places in what you see on screen. The price you pick stays the price you pick.",
    },
    {
      title: "You place the order yourself",
      body: "When you click, you place the order. Flipur never clicks, never sends, and never routes an order for you. The broker or exchange receives the order from your own session, just as it would without Flipur.",
    },
    {
      title: "Switch it off any time",
      body: "Tap the infinity in the Flipur popup to turn the flipped user experience off and see the normal interface again. Flipur does not keep running after you close the page or the browser.",
    },
  ],
  notList: [
    "It is not a trade copier and not an automation bot.",
    "It does not hold funds, read withdrawal permissions, or connect to a third-party execution server.",
    "It does not guarantee profits, funded accounts, or any trading result.",
  ],
};

/** What you see in the UI -> order the platform actually places (the extension's mirror pairs). */
export const rules = [
  ["Buy Limit", "Sell Stop", "buy", "sell"],
  ["Sell Limit", "Buy Stop", "sell", "buy"],
  ["Buy Stop", "Sell Limit", "buy", "sell"],
  ["Sell Stop", "Buy Limit", "sell", "buy"],
  ["Market Buy", "Market Sell", "buy", "sell"],
  ["Market Sell", "Market Buy", "sell", "buy"],
];

export const faqs = [
  [
    "Is there an interactive demo?",
    "Yes. Try Flipur on a simulated chart at https://flipur.trade/demo — no account, no real orders, no live market data. Right-click the chart, pick an order (for example Buy Limit), and see which order is actually placed at the same price. Short voice notes play when a demo order fills, hits a stop, or reaches a target (click or tap the chart once if audio is blocked). You can also open Flipur ON/OFF in the demo to compare. The homepage chart is the same idea. When you are ready, Add to Chrome for free on https://flipur.trade .",
  ],
  [
    "Where can I try Flipur before installing?",
    "Use the interactive demo at https://flipur.trade/demo (also linked as Interactive demo in the site nav). It is a simulated chart only. For the real extension, install from https://flipur.trade and start the free trial.",
  ],
  ["When can I install it?", "Download Flipur free from the Chrome Web Store link on https://flipur.trade . There is no waitlist."],
  [
    "My payment failed / card declined at checkout",
    "If checkout shows Payment not completed or status=failed, the subscription was not activated. Try another card, and enable international / overseas payments with your bank for that card. Then retry at https://flipur.trade/pricing . If you still got a bank SMS or receipt, email support@flipur.trade with the payment or subscription reference from the page.",
  ],
  [
    "Checkout says thanks but payment failed",
    "Trust the status on the page. If it says Payment not completed, you are not subscribed yet — try another card, enable international / overseas payments with your bank, and retry https://flipur.trade/pricing . Contact support@flipur.trade if money left your account.",
  ],
  [
    "Is Flipur really free to try?",
    `Yes. After you install the extension, continue with Google on flipur.trade/trial to get a ${TRIAL_HOURS}-hour free trial code, paste it into the Flipur popup, and you are set. No card is needed. Each Google account gets one trial, so reinstalling does not restart it. After the trial, Flipur switches off until you Activate Pro with Google (same email as checkout).`,
  ],
  [
    "Does Flipur guarantee any profits?",
    "No. Flipur does not guarantee profits, funded accounts, or any trading result. It is trading psychology software that changes the user interface so you can pause before an impulse click. Trading involves substantial risk of loss. Past or simulated results do not predict future results.",
  ],
  [
    "How does Flipur flip my orders without sending a market order?",
    "Flipur never touches the order after you place it. Flipur works on the user interface to give a different user experience on supported web terminals, so the control that looks like one side of the market places the opposite side at the same price you chose. For example, a Buy Limit at 100.34 becomes a Sell Stop at 100.34. That keeps the price you picked. It is not a blind market order. You still place every order yourself.",
  ],
  [
    "Will using Flipur get my prop firm account flagged or banned?",
    "Flipur is built to stay prop-firm friendly in how it works: it runs only inside your Chrome browser as a local user-interface tool. It does not connect to a trade-copier server, does not run an HFT bot, and does not send your trades through a third-party system. It does not ask for broker passwords or exchange API keys. Prop firms still differ on browser extensions and on what they allow, so check your firm's rules and test on a practice or paper account first. You remain responsible for every order placed from your account.",
  ],
  [
    "Do I need to give Flipur my broker password or exchange API keys?",
    `No. Flipur never asks for, stores, or transmits broker passwords, API secret keys, or account credentials. It only changes the user interface on ${platformsList} pages in your browser. You stay signed in to your own account the way you already do.`,
  ],
  [
    "Which platforms, operating systems, and browsers are supported?",
    `Flipur is a Chrome extension (Manifest V3) for Google Chrome 111 or newer on Windows and macOS. It works on ${platformsList}. One Pro subscription covers every supported platform. Want another web terminal? Tell us on flipur.trade/feedback.`,
  ],
  [
    "What happens if my internet disconnects or I close my browser mid-trade?",
    "Once your broker or exchange has accepted an order, that order lives on their side, not inside Flipur. Closing Chrome or losing your connection does not cancel an order that is already on the broker's books. Flipur only changes the user interface while the page is open. It does not keep orders running for you after the browser is gone.",
  ],
  [
    "How fast do I get access after I buy, and what about billing and privacy?",
    "After you subscribe at flipur.trade/pricing, Dodo Payments emails your license key. Paste it into the Flipur popup and press Activate. Access is usually ready as soon as that email arrives. Flipur does not track your trade history and does not access your broker credentials. Subscriptions renew until you cancel in the Dodo customer portal. You keep Pro until the end of the period you already paid for. Steps: flipur.trade/billing. Privacy details: flipur.trade/privacy.",
  ],
  [
    "Is Flipur a trade copier or an automation bot?",
    "No. Flipur does not copy trades, does not place orders, and does not talk to your broker through an API. Flipur works on the user interface to give a different user experience, so the control you click places the opposite order. There is no external execution server in the middle.",
  ],
  [
    "Can I ask for Flipur on another trading platform?",
    `Yes. Flipur works on ${platformsList} today. Use the Feedback page on flipur.trade, or the banner inside the extension, to tell us which web terminal or broker you want next. You can also send feature ideas, report an issue, or share your experience.`,
  ],
  [
    "Why does the user interface show the opposite of what happens?",
    "That is how Flipur works. Flipur works on the user interface to give a different user experience: Buy and Sell trade places on supported menus and tickets, so the control you click places the opposite order. Always check what you are about to place, and switch Flipur off from the popup if you want the normal interface back.",
  ],
  [
    "Does Flipur place orders for me?",
    "No. Flipur never clicks, places, or sends an order. It only changes the user interface on supported pages. You place every order yourself.",
  ],
  [
    "Does it slow down my browser?",
    `Flipur runs only on ${platformsList} pages and does nothing on other sites.`,
  ],
  [
    "Is it safe to use with my prop firm account?",
    "Flipur only changes the user interface on supported pages, and you still place every order yourself. Check that your broker or firm's rules allow browser extensions, and test on a practice or paper account first. You are responsible for every order placed from your account.",
  ],
  [
    "What if a menu or ticket is not recognised?",
    "Flipur only changes the user interface it recognises (the buy/sell limit and stop pairs and the supported tickets and pop-ups). Anything else is left exactly as the platform shows it.",
  ],
  [
    "How do I subscribe to Pro?",
    "Subscribe at flipur.trade/pricing. After payment you receive a license key by email, and it is also listed in the Dodo customer portal. Open the Flipur popup, paste the key, and press Activate.",
  ],
  [
    "Pro is not active after I paid",
    `Open the Flipur popup and paste your license key again, checking it for typos. If another device is already using the key, remove the license from that device in the Flipur popup, then try again. Lost your key? The popup links to the Dodo portal, where you sign in with the email you paid with. Still stuck? Email ${COMPANY.supportEmail}.`,
  ],
  [
    "How do I cancel my subscription?",
    `Cancel in the Dodo customer portal (link in your receipt) before your renewal date so you are not charged again. Subscriptions renew automatically until cancelled. Steps: flipur.trade/billing. Questions: ${COMPANY.supportEmail}.`,
  ],
  [
    "Are there any discounts?",
    // Live copy is overridden on the FAQ page while the holiday window is open (see content/holiday.js).
    "No promotional offer is running right now. The price on the pricing page is the price you pay, plus any applicable taxes. If a valid partner referral code is applied at checkout, any discount it carries is shown at checkout before you pay.",
  ],
  [
    "Prop firm rules",
    "Flipur does not trade for you. It only changes the user interface in your browser. Firms differ on extensions and on what they allow, so verify your firm's policy and test on demo or paper first.",
  ],
];

export const platformNotes = {
  TradingView: {
    does: "Uses the user interface to flip Buy/Sell on the chart right-click menu and redraw the on-chart order ticket.",
    doesNot: "Does not click or place orders for you, change chart data, or provide signals.",
    firm: "Depends on your connected broker. Check their policy on browser extensions.",
  },
  "Delta Exchange": {
    does: "Uses the user interface to flip Buy/Sell on the chart right-click menu and mirror the order pop-up and confirm dialog.",
    doesNot: "Does not place orders for you, move funds, or access API keys.",
    firm: "You remain responsible for compliance with Delta and local regulations.",
  },
  TopstepX: {
    does: "Uses the user interface to flip Buy/Sell on the chart right-click menu (including quantity submenus) and resting order badges on the chart while orders are working.",
    doesNot: "Does not place orders for you, change Topstep account rules, or access your Topstep login. Flipur is not affiliated with Topstep.",
    firm: "Check Topstep’s rules on browser extensions and test on a practice account first. You remain responsible for every order.",
  },
};
