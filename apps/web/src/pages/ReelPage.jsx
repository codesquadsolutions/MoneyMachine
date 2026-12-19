import { SEO, useSeo } from "../seo";
import { ProductReel, YoutubeFollow } from "../components/ProductReel";
import { FreeTrialCta } from "../components/FreeTrialCta";

export function ReelPage() {
  useSeo({ ...SEO.reel, path: "/reel" });

  return (
    <main>
      <section className="reel">
        <div className="w">
          <h1>What Flipur is, and why it exists.</h1>
          <p className="sub">
            This demo shows the same click with Flipur off and on: a buy limit becomes a sell stop at the same price.
          </p>
          <ProductReel />
          <YoutubeFollow />
        </div>
      </section>
      <FreeTrialCta title="Ready to try Flipur?" />
    </main>
  );
}
