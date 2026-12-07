import { DownloadForm } from "./DownloadForm";
import { TRIAL_HOURS } from "../content/download";

export function FreeTrialCta({
  title = "Try Flipur before you pay.",
  subtitle,
}) {
  return (
    <section className="page-cta">
      <div className="w">
        <div className="final">
          <h2>{title}</h2>
          <p className="sub">
            {subtitle ||
              `Download the Chrome extension and try it free for ${TRIAL_HOURS} hours. Subscribe only when you are ready to keep it on.`}
          </p>
          <DownloadForm />
        </div>
      </div>
    </section>
  );
}
