import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { HOLIDAY, formatHolidayCountdown, isHolidayLive } from "../content/holiday";

/** Slim sitewide promo strip above the nav — brand colors + live countdown. */
export function HolidayBanner() {
  const [now, setNow] = useState(() => Date.now());
  const live = isHolidayLive(now);

  useEffect(() => {
    if (!live) return undefined;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [live]);

  if (!live) return null;

  const countdown = formatHolidayCountdown(now);

  return (
    <aside className="hb hb--bar" aria-label="Holiday offer">
      <div className="w hb-bar">
        <p className="hb-bar-msg">
          <span className="hb-bar-accent">{HOLIDAY.headline}</span>
          <span className="hb-bar-off">{HOLIDAY.percentOff}% off</span>
        </p>
        <div className="hb-ticket hb-ticket--bar">
          <span className="hb-ticket-label">Code</span>
          <strong className="hb-ticket-code">{HOLIDAY.code}</strong>
        </div>
        <p className="hb-bar-timer" aria-live="polite" aria-atomic="true">
          <span className="hb-bar-timer-label">Ends in</span>
          <time className="hb-bar-timer-value" dateTime={HOLIDAY.endsAt}>
            {countdown}
          </time>
        </p>
        <Link className="btn p sm hb-bar-cta" to={HOLIDAY.pricingPath}>
          <span className="hb-bar-cta-full">{HOLIDAY.cta}</span>
          <span className="hb-bar-cta-short">Claim</span>
        </Link>
      </div>
    </aside>
  );
}
