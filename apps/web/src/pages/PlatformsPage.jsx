import { PLATFORM_DISCLAIMER, platformNotes, platforms, platformsList } from "../content/marketing";
import { SEO, useSeo } from "../seo";
import { FreeTrialCta } from "../components/FreeTrialCta";
import { PlatformRequestBanner } from "../components/PlatformRequestBanner";

export function PlatformsPage() {
  useSeo({ ...SEO.platforms });

  return (
    <main>
      <section>
        <div className="w">
          <h1>Supported platforms.</h1>
          <p className="sub">
            Flipur works in Chrome on {platformsList}. One Flipur subscription covers every supported platform.
          </p>
          <div className="grid platform-grid">
            {platforms.map((item) => (
              <div className="card platform-card" key={item.name}>
                <h3>{item.name}</h3>
                <p>Included with your Flipur subscription.</p>
                {platformNotes[item.name] ? (
                  <ul className="platform-notes sm">
                    <li>{platformNotes[item.name].does}</li>
                    <li>{platformNotes[item.name].doesNot}</li>
                    <li>{platformNotes[item.name].firm}</li>
                  </ul>
                ) : null}
              </div>
            ))}
          </div>
          <p className="muted sm">{PLATFORM_DISCLAIMER}</p>
        </div>
      </section>
      <PlatformRequestBanner />
      <FreeTrialCta />
    </main>
  );
}
