import { Link } from "react-router-dom";
import { SEO, useSeo } from "../seo";
import { chromeWebStoreUrl } from "../content/download";
import { ADS_DISCLAIMER, metaLanding, searchLanding } from "../content/ads";

function Landing({ seo, copy }) {
  useSeo({ ...seo, path: copy.path, robots: seo.robots });
  const store = chromeWebStoreUrl();

  return (
    <main className="lp">
      <section className="lp-hero">
        <div className="w">
          <span className="pill">{copy.eyebrow}</span>
          <h1>{copy.headline}</h1>
          <p className="lead">{copy.subhead}</p>
          <div className="cta">
            <a className="btn p" href={store} target="_blank" rel="noopener noreferrer">
              {copy.primaryCta}
            </a>
            <Link className="btn s" to={copy.secondaryCta.to}>
              {copy.secondaryCta.label}
            </Link>
          </div>
          <ul className="lp-bullets">
            {copy.bullets.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <nav className="lp-trust" aria-label="Trust and policy links">
            {copy.trustLinks.map((item) => (
              <Link key={item.to} to={item.to}>
                {item.label}
              </Link>
            ))}
          </nav>
          <p className="risk-note">{ADS_DISCLAIMER}</p>
        </div>
      </section>
    </main>
  );
}

export function MetaLandingPage() {
  return (
    <Landing
      seo={{
        title: "Pause the Impulse Click | Flipur",
        description:
          "Flipur works on the user interface to give a different user experience on TradingView, Delta Exchange, and TopstepX. Software tool only. No guaranteed profits. Not financial advice.",
        robots: "noindex, follow",
      }}
      copy={metaLanding}
    />
  );
}

export function SearchLandingPage() {
  return (
    <Landing
      seo={{
        title: "Flipur Chrome Extension: Trading Psychology Software",
        description:
          "Chrome extension for TradingView, Delta Exchange, and TopstepX. Flipur uses the user interface to flip Buy/Sell so you place every order yourself. 24-hour free trial. Not advice.",
        robots: "noindex, follow",
      }}
      copy={searchLanding}
    />
  );
}
