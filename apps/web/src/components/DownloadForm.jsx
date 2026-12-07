import {
  ADD_TO_CHROME_LABEL,
  TRIAL_HOURS,
  chromeWebStoreUrl,
  hasChromeWebStoreUrl,
} from "../content/download";

export function DownloadForm({ compact = false, hideButton = false }) {
  const store = chromeWebStoreUrl();

  return (
    <div className={`download-block${compact ? " compact" : ""}`} id="download">
      {hasChromeWebStoreUrl() && !hideButton ? (
        <a className="btn p download-btn" href={store} target="_blank" rel="noopener noreferrer">
          {ADD_TO_CHROME_LABEL}
        </a>
      ) : null}
      <p className="hint download-hint">
        {TRIAL_HOURS}-hour free trial in Chrome: no card, just a free Google sign-in. After that, activate a Pro license key to keep Flipur on.
      </p>
    </div>
  );
}
