/**
 * Holiday Market Edge promo. All UI gated by isHolidayLive() —
 * after endsAt the site returns to the non-seasonal Flipur theme.
 *
 * endsAt: 27 Dec 2026, 1:00 PM IST = 07:30 UTC
 */
export const HOLIDAY = {
  code: "XMAS50",
  percentOff: 50,
  /** ISO UTC — 27 Dec 2026 13:00 IST */
  endsAt: "2026-12-27T07:30:00.000Z",
  headline: "Holiday Market Edge",
  offerLine: "50% Off All Plans",
  subcopy: "50% off monthly & yearly subscriptions on flipur.trade",
  cta: "Claim 50% Off",
  pricingPath: "/pricing?code=XMAS50",
};

export function isHolidayLive(now = Date.now()) {
  const end = Date.parse(HOLIDAY.endsAt);
  if (!Number.isFinite(end)) return false;
  return now < end;
}

/** Milliseconds remaining until HOLIDAY.endsAt (0 when expired). */
export function holidayMsRemaining(now = Date.now()) {
  const end = Date.parse(HOLIDAY.endsAt);
  if (!Number.isFinite(end)) return 0;
  return Math.max(0, end - now);
}

/**
 * Breakdown for the promo countdown.
 * @returns {{ days: number, hours: number, minutes: number, seconds: number, totalMs: number }}
 */
export function holidayCountdownParts(now = Date.now()) {
  const totalMs = holidayMsRemaining(now);
  const totalSec = Math.floor(totalMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { days, hours, minutes, seconds, totalMs };
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

/** Compact strip label, e.g. "11d 02:15:08" or "02:15:08". */
export function formatHolidayCountdown(now = Date.now()) {
  const { days, hours, minutes, seconds, totalMs } = holidayCountdownParts(now);
  if (totalMs <= 0) return "Ended";
  const hms = `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
  return days > 0 ? `${days}d ${hms}` : hms;
}

/** Sale amount from list price (display only; Dodo applies the real discount). */
export function holidaySaleUsd(listUsd) {
  const pct = HOLIDAY.percentOff / 100;
  return Math.round(listUsd * (1 - pct) * 100) / 100;
}

/** Shared FAQ / chat-KB answer while Holiday Market Edge is live. */
export function holidayDiscountFaqAnswer() {
  return `Yes. Through 27 Dec 2026, 1:00 PM IST, use code ${HOLIDAY.code} for ${HOLIDAY.percentOff}% off monthly and yearly Flipur Pro at flipur.trade/pricing. The discounted total is shown at Dodo checkout before you pay. After the offer ends, the list price on the pricing page applies, plus any applicable taxes. Partner referral codes may still apply when shown at checkout.`;
}
