import { Link } from "react-router-dom";
import { SEO, useSeo } from "../seo";
import { FeedbackForm } from "../components/FeedbackForm";

export function FeedbackPage() {
  useSeo({ ...SEO.feedback });

  return (
    <main>
      <section className="fb-hero">
        <div className="w">
          <span className="pill">Feedback &amp; platform requests</span>
          <h1>Want Flipur on your favorite trading platform?</h1>
          <p className="sub">
            Flipur works on TradingView and Delta Exchange today. Tell us which web terminal or broker you trade on
            (Dhan, Match-Trader, MT4, MT5, cTrader, Zerodha, anything) and we will use the requests to decide where to
            build next. You can also share an idea, report an issue, or tell us how Flipur is working for you.
          </p>
        </div>
      </section>
      <section className="fb-body">
        <div className="w fb-layout">
          <FeedbackForm />
          <aside className="card fb-aside">
            <h3>What happens next</h3>
            <ul>
              <li>Every message is read by the Flipur team.</li>
              <li>Platform requests are counted, so the most requested terminals go first.</li>
              <li>Add an email or Telegram handle if you want an update.</li>
            </ul>
            <p className="muted sm">
              Flipur is a software tool, not financial advice. Need account or billing help instead? Visit{" "}
              <Link to="/support">Support</Link>.
            </p>
          </aside>
        </div>
      </section>
    </main>
  );
}
