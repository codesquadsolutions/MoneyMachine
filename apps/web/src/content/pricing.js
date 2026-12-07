/**
 * Display-only catalog. These amounts MUST match the prices of the Dodo products configured for checkout
 * (see functions/affiliate/dodoProducts.js). No promotional offer is currently running.
 */
export const PRICING = {
  monthly: {
    id: "monthly",
    label: "Monthly",
    priceUsd: 49,
    interval: "month",
    blurb: "Billed monthly. One subscription for TradingView and Delta Exchange.",
  },
  yearly: {
    id: "yearly",
    label: "Yearly",
    priceUsd: 499,
    interval: "year",
    blurb: "Billed once a year. One subscription for TradingView and Delta Exchange.",
  },
};

export function formatUsd(amount) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0 }).format(amount);
}
