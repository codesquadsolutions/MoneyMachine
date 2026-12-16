import { useMemo } from "react";
import { Link } from "react-router-dom";
import { faqs } from "../content/marketing";
import { AEO_FAQS } from "../content/aeoFaq";
import { holidayDiscountFaqAnswer, isHolidayLive } from "../content/holiday";
import { SEO, buildFaqPageJsonLd, useSeo } from "../seo";
import { FreeTrialCta } from "../components/FreeTrialCta";
import { AdsTrustPath } from "../components/AdsTrustPath";

export function FaqPage() {
  const holiday = isHolidayLive();
  const allFaqs = useMemo(() => {
    const seen = new Set(AEO_FAQS.map(([q]) => q));
    const merged = [...AEO_FAQS, ...faqs.filter(([q]) => !seen.has(q))];
    if (!holiday) return merged;
    const holidayAnswer = holidayDiscountFaqAnswer();
    return merged.map(([q, a]) =>
      q === "Are there any discounts?" ? [q, holidayAnswer] : [q, a],
    );
  }, [holiday]);
  const jsonLd = useMemo(() => [buildFaqPageJsonLd(allFaqs)], [allFaqs]);
  useSeo({ ...SEO.faq, path: "/faq", jsonLd });

  return (
    <main>
      <section>
        <div className="w" style={{ maxWidth: 780 }}>
          <h1>FAQ</h1>
          <p className="sub">
            Flipur, trading psychology software for Chrome: answers about profits, prop firms, billing, and how the
            user interface works. You still place every order.
          </p>
          <AdsTrustPath />
          <p className="muted sm" style={{ marginBottom: 24 }}>
            Also see <Link to="/how-it-works">How it works</Link>,{" "}
            <Link to="/how-button-flip-trading-psychology-works">button-flip psychology</Link>, and{" "}
            <Link to="/security">Security &amp; data</Link>.
          </p>
          {allFaqs.map(([q, a]) => (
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
