import { Suspense, lazy, useMemo } from "react";
import { Link } from "react-router-dom";
import { buildFaqPageJsonLd, buildSoftwareApplicationJsonLd, SEO, useSeo } from "../seo";
import { PlatformBar } from "./PlatformBar";
import { PlatformRequestBanner } from "./PlatformRequestBanner";
import { AdsTrustPath } from "./AdsTrustPath";
import { DownloadForm } from "./DownloadForm";
import { ADD_TO_CHROME_LABEL, TRIAL_HOURS, chromeWebStoreUrl } from "../content/download";
import { StatsRow, TestimonialsSection } from "./TrustStrip";
import { WHAT_IT_DOES } from "../content/marketing";
import { AEO_FAQS } from "../content/aeoFaq";
import { HOLIDAY, isHolidayLive } from "../content/holiday";

const FlipurTerminal = lazy(() => import("./demo/FlipurTerminal.jsx"));

export function Home() {
  const jsonLd = useMemo(
    () => [buildSoftwareApplicationJsonLd(), buildFaqPageJsonLd(AEO_FAQS)],
    [],
  );
  useSeo({ ...SEO.home, jsonLd });
  const store = chromeWebStoreUrl();
  const holiday = isHolidayLive();

  return (
    <main id="top">
      <div className={`w hero hero--demo${holiday ? " hero--holiday" : ""}`}>
        <div className="rv-intro">
          {holiday ? (
            <aside className="holiday-offer" aria-label="Holiday Market Edge offer">
              <p className="holiday-offer-title">
                {HOLIDAY.headline}. {HOLIDAY.offerLine}
              </p>
              <p className="holiday-offer-sub">
                Same Flipur friction that slows impulse clicks. {HOLIDAY.percentOff}% off with{" "}
                <strong>{HOLIDAY.code}</strong>.
              </p>
              <div className="holiday-offer-actions">
                <Link className="btn p" to={HOLIDAY.pricingPath}>
                  {HOLIDAY.cta}
                </Link>
                <span className="holiday-offer-code" aria-label={`Promo code ${HOLIDAY.code}`}>
                  {HOLIDAY.code}
                </span>
              </div>
            </aside>
          ) : null}
          <span className="pill">Flipur, trading psychology software for Chrome</span>
          <h1>
            Good analysis takes hours. <span className="h1-line">Bad execution takes one impulse click.</span>
          </h1>
          <p className="lead">
            {WHAT_IT_DOES} You still place every order. Try it free for {TRIAL_HOURS} hours. Flipur does not execute
            trades automatically and does not guarantee any trading result.
          </p>
        </div>

        <div className="vis hero-demo-widget" aria-label="Interactive Flipur demo">
          <p className="hero-demo-hint">
            Right-click the chart (tap on mobile). <Link to="/demo">Full demo</Link>
          </p>
          <Suspense fallback={<div className="demo-loading hero-demo-loading">Loading…</div>}>
            <FlipurTerminal storeUrl={store} compact />
          </Suspense>
        </div>

        <div className="rv-actions">
          <div className="cta">
            <a className="btn p" href={store} target="_blank" rel="noopener noreferrer">
              {ADD_TO_CHROME_LABEL}
            </a>
            <Link className="btn s" to="/how-it-works">
              See how it works
            </Link>
            <Link className="btn s" to="/pricing">
              Pricing
            </Link>
          </div>
          <AdsTrustPath className="home-ads-path" />
          <DownloadForm hideButton />
          <p className="risk-note">
            Flipur works on the user interface to give a different user experience, so the control you click places the
            opposite order. You still place every order. Trading involves substantial risk of loss. Flipur is a software
            tool, not financial advice, and is operated by Quantum Financial Analyst. Past or simulated results do not
            predict future results.
          </p>
        </div>
      </div>
      <PlatformBar />
      <PlatformRequestBanner />
      <section className="trust-section trust-section--inline">
        <div className="w">
          <StatsRow />
        </div>
      </section>
      <TestimonialsSection />
      <section className="home-faq" aria-labelledby="home-faq-title">
        <div className="w" style={{ maxWidth: 780 }}>
          <h2 id="home-faq-title">FAQ</h2>
          <p className="sub">
            Flipur, trading psychology software for Chrome: straight answers. More on the{" "}
            <Link to="/faq">full FAQ</Link>.
          </p>
          {AEO_FAQS.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
      <section className="home-links">
        <div className="w">
          <h2 className="home-links-title">Explore Flipur</h2>
          <div className="home-links-grid">
            <Link className="card home-link-card" to="/reel">
              <h3>What Flipur is</h3>
              <p>Watch the reel and hear why we built it.</p>
            </Link>
            <Link className="card home-link-card" to="/features">
              <h3>Features</h3>
              <p>Buy/Sell button text flipped on menus, tickets, and pop-ups.</p>
            </Link>
            <Link className="card home-link-card" to="/how-it-works">
              <h3>How it works</h3>
              <p>Flipur works on the user interface to give a different user experience.</p>
            </Link>
            <Link className="card home-link-card" to="/how-button-flip-trading-psychology-works">
              <h3>Button-flip psychology</h3>
              <p>How label friction creates a pause before impulse clicks.</p>
            </Link>
            <Link className="card home-link-card" to="/flipur-vs-rule-lock-extensions">
              <h3>vs rule-lock tools</h3>
              <p>Label friction compared with hard lockout extensions.</p>
            </Link>
            <Link className="card home-link-card" to="/tradingview-impulse-trade-prevention">
              <h3>TradingView</h3>
              <p>Using Flipur on TradingView order menus and tickets.</p>
            </Link>
            <Link className="card home-link-card" to="/delta-exchange-impulse-trade-prevention">
              <h3>Delta Exchange</h3>
              <p>Using Flipur on Delta Exchange order UI.</p>
            </Link>
            <Link className="card home-link-card" to="/topstepx-impulse-trade-prevention">
              <h3>TopstepX</h3>
              <p>Using Flipur on TopstepX chart menus and order badges.</p>
            </Link>
            <Link className="card home-link-card" to="/platforms">
              <h3>Platforms</h3>
              <p>TradingView, Delta Exchange, and TopstepX, in Chrome.</p>
            </Link>
            <Link className="card home-link-card" to="/faq">
              <h3>FAQ</h3>
              <p>Free trial, license keys, prop firms, and support.</p>
            </Link>
            <Link className="card home-link-card" to="/pricing">
              <h3>Pro pricing</h3>
              <p>After your free trial: monthly or yearly plans.</p>
            </Link>
            <Link className="card home-link-card" to="/about">
              <h3>Who we are</h3>
              <p>Quantum Financial Analyst, Bangalore: mission and vision.</p>
            </Link>
            <Link className="card home-link-card" to="/reviews">
              <h3>Reviews</h3>
              <p>Star ratings and quotes from trial and Pro users, shown after approval.</p>
            </Link>
            <Link className="card home-link-card" to="/privacy">
              <h3>Privacy</h3>
              <p>How we handle trial email, checkout, and feedback.</p>
            </Link>
            <Link className="card home-link-card" to="/terms">
              <h3>Terms</h3>
              <p>Software tool terms, subscriptions, and risk notice.</p>
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
