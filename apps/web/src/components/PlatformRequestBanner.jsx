import { Link } from "react-router-dom";

/** Compact callout that sends visitors to the feedback / platform request page. */
export function PlatformRequestBanner() {
  return (
    <section className="req-banner-wrap">
      <div className="w">
        <Link className="req-banner" to="/feedback">
          <span className="req-banner-text">
            <strong>Want Flipur on your favorite web terminal?</strong>
            <span>Tell us where to build next</span>
          </span>
          <span className="req-banner-go" aria-hidden="true">
            &rarr;
          </span>
        </Link>
      </div>
    </section>
  );
}
