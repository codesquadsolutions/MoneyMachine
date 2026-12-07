import { useMemo } from "react";
import { Link } from "react-router-dom";
import { HOW_IT_WORKS_LINE, howItWorksStory, rules, steps } from "../content/marketing";
import { SEO, buildHowToJsonLd, useSeo } from "../seo";
import { FlipDemo } from "../components/FlipDemo";
import { FreeTrialCta } from "../components/FreeTrialCta";
import { AdsTrustPath } from "../components/AdsTrustPath";

export function HowItWorksPage() {
  const jsonLd = useMemo(
    () => [
      buildHowToJsonLd(howItWorksStory.detailSteps, {
        name: "How Flipur works",
        description: howItWorksStory.lead,
      }),
    ],
    [],
  );
  useSeo({ ...SEO.howItWorks, path: "/how-it-works", jsonLd });

  return (
    <main>
      <section className="how-hero">
        <div className="w">
          <span className="pill">How Flipur works</span>
          <p className="how-hook">{howItWorksStory.hook}</p>
          <h1>{HOW_IT_WORKS_LINE}</h1>
          <p className="sub">{howItWorksStory.lead}</p>
          <AdsTrustPath />
          <p className="muted sm how-next">
            Ready next? <Link to="/pricing">See pricing</Link> · <Link to="/privacy">Privacy</Link> ·{" "}
            <Link to="/terms">Terms</Link>
          </p>
        </div>
      </section>

      <section className="how-story-wrap">
        <div className="w">
          <blockquote className="how-signature card">
            <p>{HOW_IT_WORKS_LINE}</p>
          </blockquote>
          <div className="how-story">
            {howItWorksStory.story.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
          <div className="how-pillars">
            {howItWorksStory.pillars.map((item) => (
              <article className="card how-pillar" key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            ))}
          </div>
          <p className="how-core">{howItWorksStory.core}</p>
        </div>
      </section>

      <section>
        <div className="w">
          <h2 className="how-section-title">Get set in three steps</h2>
          <div className="grid">
            {steps.map(([n, title, copy]) => (
              <div className="card step" key={n}>
                <b>{n}</b>
                <h3>{title}</h3>
                <p>{copy}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="how-detail">
        <div className="w">
          <h2 className="how-section-title">The process, step by step</h2>
          <p className="sub rules-sub">
            Simple path. Same idea: {HOW_IT_WORKS_LINE} You still place every order yourself.
          </p>
          <ol className="how-timeline">
            {howItWorksStory.detailSteps.map((item, index) => (
              <li className="card how-step" key={item.title}>
                <span className="how-num" aria-hidden="true">
                  {index + 1}
                </span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </div>
              </li>
            ))}
          </ol>
          <ul className="how-not">
            {howItWorksStory.notList.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </section>

      <section>
        <div className="w">
          <h2 className="rules-head">What you see vs what is placed</h2>
          <p className="sub rules-sub">
            With Flipur on, these pairs trade places in the user interface on supported menus. The control you click
            places the order on the right. Try a case below.
          </p>
          <div className="tw">
            <table>
              <thead>
                <tr>
                  <th>What you see</th>
                  <th>Order placed</th>
                </tr>
              </thead>
              <tbody>
                {rules.map(([from, to, fromSide, toSide]) => (
                  <tr key={from}>
                    <td className={fromSide}>{from}</td>
                    <td className={toSide}>{to}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <FlipDemo />
        </div>
      </section>
      <FreeTrialCta />
    </main>
  );
}
