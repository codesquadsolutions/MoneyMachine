import { Link } from "react-router-dom";
import { SEO, useSeo } from "../seo";
import { COMPANY } from "../content/trust";
import { FreeTrialCta } from "../components/FreeTrialCta";

export function AboutPage() {
  useSeo({ ...SEO.about });

  return (
    <main>
      <div className="w legal about">
        <p className="pill">Flipur, trading psychology software for Chrome</p>
        <h1 id="who">About Flipur</h1>
        <p>
          <strong>Flipur, trading psychology software for Chrome</strong>, is built and published by{" "}
          <strong>{COMPANY.legalName}</strong> in <strong>Bangalore, India</strong>. It is a behavioral friction tool for
          traders: it flips Buy/Sell button labels on TradingView, Delta Exchange, and TopstepX so impulsive clicks meet a pause.
          You still place every order. Flipur does not execute trades automatically.
        </p>
        <p>
          At {COMPANY.legalName}, we are a team of quantitative researchers, data scientists, and market analysts focused
          on one question: what do the raw numbers actually show?
        </p>
        <p>
          Modern markets move differently from how they once did: liquidity can fragment quickly, algorithmic execution
          plays a larger role in order flow, and price moves can be sharper and less forgiving.
        </p>
        <p>
          Public risk disclosures required by regulators such as ESMA in Europe and the FCA in the UK, and studies
          published by SEBI in India, consistently show that most retail traders in leveraged products lose money over
          time. We treat that as an analytical question rather than a verdict on trader intelligence.{" "}
          <strong>{COMPANY.name}</strong> (at flipur.trade) was built around one hypothesis: if a trader&apos;s usual
          approach to execution keeps leaving them on the wrong side of volatility, what happens when they test the
          opposite execution?
        </p>
        <p>
          We build execution and analytical tools that separate human cognitive bias from objective market mechanics,
          giving traders a structured way to test, review, and recalibrate their own approach.
        </p>

        <div className="about-grid">
          <section className="card" id="mission" aria-labelledby="mission-title">
            <h2 id="mission-title">Our Mission</h2>
            <p>
              Our mission is to help traders recognise and interrupt repetitive emotional errors in how they place
              orders. Through {COMPANY.name}, we provide disciplined, data-informed execution tools that encourage
              objective risk parameters and give traders a structured way to test a different perspective on modern,
              algorithm-driven markets.
            </p>
          </section>
          <section className="card" id="vision" aria-labelledby="vision-title">
            <h2 id="vision-title">Our Vision</h2>
            <p>
              We envision a trading landscape where retail participants rely on clear data, defined risk limits, and
              tested processes instead of reacting on impulse. We aim for {COMPANY.name} to become a trusted tool for
              execution-perspective testing and behavioural risk control across the markets our users trade.
            </p>
          </section>
        </div>

        <h2>Important information</h2>
        <ul>
          <li>
            <strong>Software tool, not advice.</strong> {COMPANY.legalName} and {COMPANY.name} provide analytical
            software and execution-perspective utilities only. We are not a broker, and we do not provide financial
            advice, trading signals, or portfolio management.
          </li>
          <li>
            <strong>No guarantee of results.</strong> Trading involves substantial risk of loss, and past or simulated
            results do not predict future results. Using Flipur does not remove the need for stop-loss discipline and
            sensible position sizing.
          </li>
          <li>
            <strong>Data attribution.</strong> Statements about retail trader outcomes reflect general public disclosures
            from financial regulators and brokers. Figures differ by product, provider, jurisdiction, and period, so we
            do not quote a single percentage.
          </li>
          <li>
            <strong>Independence.</strong> {COMPANY.name} is not affiliated with or endorsed by Delta Exchange,
            TradingView, or any prop firm.
          </li>
        </ul>
        <p>
          Operated by <strong>{COMPANY.legalName}</strong>, {COMPANY.city}. Contact:{" "}
          <a href={`mailto:${COMPANY.supportEmail}`}>{COMPANY.supportEmail}</a>
        </p>
        <p className="link-row">
          <Link to="/support">Support</Link>
          <Link to="/how-button-flip-trading-psychology-works">Button-flip psychology</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/privacy">Privacy</Link>
        </p>
      </div>
      <FreeTrialCta title="Try Flipur for yourself." />
    </main>
  );
}
