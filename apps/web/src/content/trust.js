/** Company & trust copy — Flipur is the brand; Quantum Financial Analyst is the operating entity. */

export const COMPANY = {
  name: "Flipur",
  legalName: "Quantum Financial Analyst",
  // Visitors see only the city. The street address and PIN live only in structured data (seo-data.js, index.html).
  address: "Bangalore, Karnataka, India",
  city: "Bangalore, Karnataka, India",
  streetAddress: "42, 19th Cross, Banashankari 2nd Stage",
  addressLocality: "Bangalore",
  addressRegion: "Karnataka",
  postalCode: "560061",
  addressCountry: "IN",
  gstin: "29DYOPP8692E1ZG",
  site: "https://flipur.trade",
  supportEmail: "support@flipur.trade",
  partnerEmail: "support@flipur.trade",
  instagram: "https://www.instagram.com/flipurtrade",
};

export const BILLING_POLICY = {
  summary:
    "Flipur Pro is a subscription billed through Dodo Payments (merchant of record). Monthly plans are $49 per month and yearly plans are $499 per year, plus any applicable taxes. Your subscription renews automatically each billing period at the then-current price until you cancel.",
  cancelIntro:
    "To stop the next charge, cancel before your renewal date. You keep Pro until the end of the period you already paid for.",
  steps: [
    "Open the Dodo customer portal from the link in your receipt email (or the billing portal link on this site when configured).",
    "Sign in with the same email you used at checkout.",
    "Turn off auto-renew / cancel the subscription so you are not charged again.",
  ],
  note: "Questions about billing or cancellation? See Billing & cancellation on flipur.trade or email us.",
};

/** @deprecated use BILLING_POLICY */
export const REFUND_POLICY = BILLING_POLICY;

export const securityBullets = [
  "Flipur runs inside Google Chrome, only on TradingView, Delta Exchange, and TopstepX pages. It does not hold customer funds, use API keys, or connect to your broker's back office.",
  "The extension changes only the user interface on those pages: Buy/Sell and Limit/Stop controls trade places in what you see. It does not click, place, or send an order. Anything it does not recognise is left as the platform shows it.",
  "Flipur works on the user interface to give a different user experience, so the control you click places the opposite order. You can switch Flipur off at any time from the extension popup.",
  "The extension stores your trial end time, on/off setting, and license key in Chrome's local storage on your device. To check a key it contacts Dodo Payments, our payment provider, with the key and a generated device name.",
  "To give each person one free trial, the trial page on this website asks you to continue with Google and keeps your email address and trial start time. The extension checks the trial code it gives you on your device, and sends nothing about it.",
  "If you send feedback or a platform request, the extension or website sends what you type (and the contact detail you choose to add) to us. Nothing is sent unless you press Send.",
  "This website stores affiliate interest forms, trial records, feedback messages, and payment-related metadata on Firebase. Checkout card data is handled only by Dodo, not on our servers.",
  "The extension asks Chrome only for local storage, a background alarm for license checks, and access to Dodo Payments' license service.",
];

export const supportSteps = [
  {
    title: "Install free",
    body: "Add Flipur from the Chrome Web Store. A page opens where you continue with Google to get a trial code; paste it into the Flipur popup. The 24-hour free trial needs no card.",
  },
  {
    title: "Pro not unlocking",
    body: `Open the Flipur popup, paste the license key from your purchase email, and press Activate. If the key is already active on another device, use "Remove from this device" there to free a spot. Still stuck? Email ${COMPANY.supportEmail} with your checkout email and payment date.`,
  },
  {
    title: "Billing & cancellation",
    body: "Manage subscription and turn off auto-renew in the Dodo customer portal (link in your receipt email). See Billing & cancellation on this site for steps.",
  },
  {
    title: "Prop firm rules",
    body: "You are responsible for complying with your firm's rules on browser extensions. Test on demo or paper first.",
  },
];
