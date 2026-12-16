import { Suspense, lazy } from "react";
import { Link } from "react-router-dom";
import { SEO, useSeo } from "../seo";
import { chromeWebStoreUrl, ADD_TO_CHROME_LABEL } from "../content/download";
import { HOW_IT_WORKS_LINE, rules } from "../content/marketing";
import { ADS_DISCLAIMER } from "../content/ads";
import { AdsTrustPath } from "../components/AdsTrustPath";

const FlipurTerminal = lazy(() => import("../components/demo/FlipurTerminal.jsx"));

export function DemoPage() {
  useSeo({ ...SEO.demo });
  const store = chromeWebStoreUrl();

  return (
    <main className="demo-page">
      <section className="demo-hero">
        <div className="w">
          <h1>Try Flipur on a simulated chart</h1>
          <p className="lead">
            {HOW_IT_WORKS_LINE} Right-click the chart (tap on mobile), pick an order, and see which order is actually
            placed. No account, no real orders, no live market data.
          </p>
          <ol className="demo-steps">
            <li>
              <b>1</b> Start with Flipur <strong>OFF</strong> and right-click below the price.
            </li>
            <li>
              <b>2</b> Click <strong>Buy Limit</strong> and watch the stop get hit on the scripted move.
            </li>
            <li>
              <b>3</b> Turn Flipur <strong>ON</strong> (or replay) and run the same move to hear Target hit.
            </li>
          </ol>
        </div>
      </section>

      <section className="demo-stage">
        <div className="demo-shell">
          <Suspense fallback={<div className="demo-loading">Loading simulated chart…</div>}>
            <FlipurTerminal storeUrl={store} />
          </Suspense>
          <p className="demo-credit">
            Simulated prices for demonstration only, not live market data. Charts by{" "}
            <a href="https://www.tradingview.com/" target="_blank" rel="noopener noreferrer">
              TradingView Lightweight Charts™
            </a>
            . Flipur is not affiliated with TradingView.
          </p>
        </div>
      </section>

      <section className="demo-explain">
        <div className="w">
          <h2>What you just saw</h2>
          <div className="demo-explain-grid">
            <article className="card">
              <h3>The flip happens at your click</h3>
              <p>
                Flipur changes what the control does, not the order afterwards. You click Buy Limit, and the order that
                gets placed is a Sell Stop. You still place every order yourself.
              </p>
            </article>
            <article className="card">
              <h3>Same price, opposite side</h3>
              <ul className="demo-swaps mono">
                {rules.map(([from, to]) => (
                  <li key={from}>
                    {from} <span aria-hidden="true">→</span> {to}
                  </li>
                ))}
              </ul>
            </article>
            <article className="card">
              <h3>Same move, opposite result</h3>
              <p>
                Use <b>Simulate sweep down</b> or <b>sweep up</b>, then replay with Flipur OFF. The scripted path is the
                same; Flipur ON shows the profit and Flipur OFF shows the loss on 1 NQ lot ($450). Flipur is a
                user-interface tool, not a strategy, and it does not guarantee any result.
              </p>
            </article>
          </div>

          <div className="cta demo-explain-cta">
            <a className="btn p" href={store} target="_blank" rel="noopener noreferrer">
              {ADD_TO_CHROME_LABEL}
            </a>
            <Link className="btn s" to="/how-it-works">
              How it works
            </Link>
          </div>
          <AdsTrustPath />
          <p className="risk-note">{ADS_DISCLAIMER}</p>
        </div>
      </section>
    </main>
  );
}
