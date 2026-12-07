import { features } from "../content/marketing";
import { SEO, useSeo } from "../seo";
import { FreeTrialCta } from "../components/FreeTrialCta";

export function FeaturesPage() {
  useSeo({ ...SEO.features, path: "/features" });

  return (
    <main>
      <section>
        <div className="w">
          <h1>Built to do one thing well.</h1>
          <p className="sub">
            No bloat. Flipur only changes what you see on supported order menus and tickets, and never places an order
            for you.
          </p>
          <div className="grid">
            {features.map(([icon, title, copy]) => (
              <div className="card" key={title}>
                <div className="ic">{icon}</div>
                <h3>{title}</h3>
                <p>{copy}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <FreeTrialCta />
    </main>
  );
}
