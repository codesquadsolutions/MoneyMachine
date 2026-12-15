import { Link } from "react-router-dom";
import { HOLIDAY, isHolidayLive } from "../content/holiday";

/** Option A — slim sitewide promo strip under the nav. */
export function HolidayBanner() {
  if (!isHolidayLive()) return null;

  return (
    <aside className="hb hb--bar" aria-label="Holiday offer">
      <div className="w hb-bar">
        <p className="hb-bar-msg">
          <span className="hb-bar-accent">{HOLIDAY.headline}</span>
          <span className="hb-bar-sep" aria-hidden="true">
            ·
          </span>
          <span>{HOLIDAY.percentOff}% off</span>
        </p>
        <div className="hb-ticket hb-ticket--bar">
          <span className="hb-ticket-label">Code</span>
          <strong className="hb-ticket-code">{HOLIDAY.code}</strong>
        </div>
        <Link className="btn p sm hb-bar-cta" to={HOLIDAY.pricingPath}>
          <span className="hb-bar-cta-full">{HOLIDAY.cta}</span>
          <span className="hb-bar-cta-short">Claim</span>
        </Link>
      </div>
    </aside>
  );
}
