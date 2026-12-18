/**
 * Display-only catalog. These amounts MUST match the prices of the Dodo products configured for checkout
 * (see functions/affiliate/dodoProducts.js). Holiday sale UI is gated in content/holiday.js.
 */
export const PRICING = {
  monthly: {
    id: "monthly",
    label: "Monthly",
    priceUsd: 49,
    interval: "month",
    blurb: "Billed monthly. One subscription for TradingView, Delta Exchange, and TopstepX.",
  },
  yearly: {
    id: "yearly",
    label: "Yearly",
    priceUsd: 499,
    interval: "year",
    blurb: "Billed once a year. One subscription for TradingView, Delta Exchange, and TopstepX.",
  },
};

export function formatUsd(amount) {
  const fraction = Number.isInteger(amount) ? 0 : 2;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: fraction,
    maximumFractionDigits: 2,
  }).format(amount);
}
