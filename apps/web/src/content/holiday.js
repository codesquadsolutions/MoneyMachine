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

/** Sale amount from list price (display only; Dodo applies the real discount). */
export function holidaySaleUsd(listUsd) {
  const pct = HOLIDAY.percentOff / 100;
  return Math.round(listUsd * (1 - pct) * 100) / 100;
}
