import { initAnalytics } from "./analytics";
import { initSentry, stopSentry } from "../sentry";

/**
 * Cookie / tracking consent.
 *
 * - Nothing that tracks, records sessions, or measures advertising loads until the visitor presses Accept.
 * - The choice is kept in localStorage and can be changed any time from "Cookie settings" in the footer.
 * - Google Consent Mode v2 defaults are set to "denied" and updated on choice, so a Google tag added later
 *   (GTM / gtag.js / Google Ads) respects the visitor's decision.
 *
 * To add a new tag (Google Ads, GA4, Meta Pixel): register its loader with `onConsentGranted(fn)`
 * instead of putting the script directly in index.html.
 */

export const OPEN_CONSENT_EVENT = "flipur:open-consent";
const STORAGE_KEY = "flipur_cookie_consent_v1";
const SIGNALS = ["ad_storage", "ad_user_data", "ad_personalization", "analytics_storage"];

const loaders = [];
let granted = false;

const signals = (value) => Object.fromEntries(SIGNALS.map((key) => [key, value]));

function gtag() {
  window.dataLayer = window.dataLayer || [];
  // gtag.js expects the real `arguments` object, so this must stay a classic function.
  window.dataLayer.push(arguments);
}

export function getConsent() {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

/** Register code that may run only after the visitor accepts (tag loaders, pixels). */
export function onConsentGranted(loader) {
  if (typeof loader !== "function") return;
  if (granted) loader();
  else loaders.push(loader);
}

function grant() {
  if (granted) return;
  granted = true;
  gtag("consent", "update", signals("granted"));
  loaders.splice(0).forEach((fn) => {
    try {
      fn();
    } catch (err) {
      console.error("Consent loader failed", err);
    }
  });
}

/** Call once at startup. Sets denied defaults, then restores a saved choice. */
export function initConsent() {
  gtag("consent", "default", { ...signals("denied"), wait_for_update: 500 });
  onConsentGranted(initAnalytics);
  onConsentGranted(initSentry);
  if (getConsent() === "granted") grant();
  else stopSentry();
}

export function setConsent(choice) {
  const value = choice === "granted" ? "granted" : "denied";
  const wasGranted = granted;
  try {
    window.localStorage.setItem(STORAGE_KEY, value);
  } catch {
    /* storage unavailable: the choice applies for this page view only */
  }
  if (value === "granted") {
    grant();
    return;
  }
  gtag("consent", "update", signals("denied"));
  stopSentry();
  // Scripts that were already loaded can't be unloaded, so reload to drop them.
  if (wasGranted) window.location.reload();
}

export function openConsentSettings() {
  window.dispatchEvent(new Event(OPEN_CONSENT_EVENT));
}
