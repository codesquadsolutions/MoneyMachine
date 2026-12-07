import { Link } from "react-router-dom";
import { SEO, useSeo } from "../seo";
import { testimonials } from "../content/socialProof";
import { FreeTrialCta } from "../components/FreeTrialCta";

/**
 * Reviews / credibility page.
 * Quotes appear only when content/socialProof.js has real, permissioned entries.
 * Never invent ratings, review counts, or named testimonials for ads.
 */
export function ReviewsPage() {
  useSeo({ ...SEO.reviews });

  return (
    <main>
      <section className="fb-hero">
        <div className="w">
          <span className="pill">Reviews &amp; credibility</span>
          <h1>What traders say about Flipur</h1>
          <p className="sub">
            We only publish quotes when a real person has given written permission. Flipur does not guarantee profits
            or trading results. Individual experiences vary.
          </p>
        </div>
      </section>

      <section>
        <div className="w">
          {testimonials.length ? (
            <div className="trust-grid">
              {testimonials.map((t) => (
                <blockquote className="card trust-quote" key={t.name}>
                  <p>&ldquo;{t.quote}&rdquo;</p>
                  <footer>
                    <cite>{t.name}</cite>
                    {t.role ? <span className="muted sm">{t.role}</span> : null}
                  </footer>
                </blockquote>
              ))}
            </div>
          ) : (
            <div className="card reviews-empty">
              <h2>No public quotes yet</h2>
              <p className="lead sm">
                When customers share permissioned feedback about the Flipur workflow, it will appear here. Until then,
                learn how Flipur works and read our policies.
              </p>
              <div className="cta">
                <Link className="btn p" to="/how-it-works">
                  How it works
                </Link>
                <Link className="btn s" to="/pricing">
                  Pricing
                </Link>
                <Link className="btn s" to="/security">
                  Security &amp; data
                </Link>
              </div>
            </div>
          )}

          <aside className="card reviews-trust">
            <h2>Trust links</h2>
            <ul>
              <li>
                <Link to="/about">About Quantum Financial Analyst</Link>
              </li>
              <li>
                <Link to="/security">Security &amp; data</Link>
              </li>
              <li>
                <Link to="/billing">Billing &amp; cancellation</Link>
              </li>
              <li>
                <Link to="/privacy">Privacy Policy</Link>
              </li>
              <li>
                <Link to="/terms">Terms of Service</Link>
              </li>
              <li>
                <Link to="/faq">FAQ</Link>
              </li>
            </ul>
            <p className="muted sm">
              Trading involves substantial risk of loss. Flipur is a software tool, not financial advice, and does not
              guarantee any trading result.
            </p>
          </aside>
        </div>
      </section>
      <FreeTrialCta />
    </main>
  );
}
