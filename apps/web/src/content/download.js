/** Free trial length. Must match TRIAL_HOURS in the Chrome extension's config.js (the trial length; it starts when the user gets a trial code on /trial). */
export const TRIAL_HOURS = 24;

/** Devices one Pro license key can be active on. Must match MAX_DEVICES in the extension's config.js. */
export const MAX_DEVICES = 2;

/** Public Chrome Web Store listing (override with VITE_CHROME_WEB_STORE_URL). */
export const DEFAULT_CHROME_WEB_STORE_URL =
  "https://chromewebstore.google.com/detail/flipur/fogehichjcaodeemoeiojkkihnbbonci";

// Paste the final store link into VITE_CHROME_WEB_STORE_URL (see .env.example). Anything that is not a real https
// link, including the CHROME_WEB_STORE_URL_PLACEHOLDER marker, is ignored so the download button never breaks.
const envUrl = String((import.meta.env && import.meta.env.VITE_CHROME_WEB_STORE_URL) || "").trim();
const storeUrl = /^https:\/\//i.test(envUrl) ? envUrl : DEFAULT_CHROME_WEB_STORE_URL;

export function chromeWebStoreUrl() {
  return storeUrl;
}

export function hasChromeWebStoreUrl() {
  return Boolean(storeUrl);
}

export const ADD_TO_CHROME_LABEL = "Add to Chrome for free";
