import { useMemo } from "react";
import { Link } from "react-router-dom";
import { faqs } from "../content/marketing";
import { SEO, buildFaqPageJsonLd, useSeo } from "../seo";
import { FreeTrialCta } from "../components/FreeTrialCta";
import { AdsTrustPath } from "../components/AdsTrustPath";

export function FaqPage() {
  const jsonLd = useMemo(() => [buildFaqPageJsonLd(faqs)], []);
  useSeo({ ...SEO.faq, path: "/faq", jsonLd });

  return (
    <main>
      <section>
        <div className="w" style={{ maxWidth: 780 }}>
          <h1>FAQ</h1>
          <p className="sub">Straight answers about Flipur, profits, prop firms, billing, and how the user interface works.</p>
          <AdsTrustPath />
          <p className="muted sm" style={{ marginBottom: 24 }}>
            Also see <Link to="/how-it-works">How it works</Link> and <Link to="/security">Security &amp; data</Link>.
          </p>
          {faqs.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
      <FreeTrialCta />
    </main>
  );
}
