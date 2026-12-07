/**
 * Optional analytics / ads measurement.
 * Loaded only after cookie consent is granted (see lib/consent.js).
 *
 * Env (apps/web/.env.local):
 *   VITE_ANALYTICS_SCRIPT   — any third-party script URL (Plausible, etc.)
 *   VITE_GA_MEASUREMENT_ID  — GA4 / Google Ads gtag id, e.g. G-XXXX or AW-XXXX
 *   VITE_META_PIXEL_ID      — Meta Pixel numeric id
 */

function already(selector) {
  return Boolean(document.querySelector(selector));
}

function loadScript(src, attrs = {}) {
  if (already(`script[src="${src}"]`)) return;
  const script = document.createElement("script");
  script.async = true;
  script.src = src;
  Object.entries(attrs).forEach(([key, value]) => script.setAttribute(key, value));
  document.head.appendChild(script);
}

function initGa(id) {
  if (!id || already("script[data-flipur-ga]")) return;
  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  window.gtag = window.gtag || gtag;
  gtag("js", new Date());
  gtag("config", id, { anonymize_ip: true });
  loadScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`, {
    "data-flipur-ga": "true",
  });
}

function initMetaPixel(id) {
  if (!id || already("script[data-flipur-meta]")) return;
  /* Meta's standard pixel bootstrap */
  !(function (f, b, e, v, n, t, s) {
    if (f.fbq) return;
    n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n;
    n.push = n;
    n.loaded = true;
    n.version = "2.0";
    n.queue = [];
    t = b.createElement(e);
    t.async = true;
    t.src = v;
    t.setAttribute("data-flipur-meta", "true");
    s = b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t, s);
  })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
  window.fbq("init", id);
  window.fbq("track", "PageView");
}

export function initAnalytics() {
  const scriptUrl = (import.meta.env.VITE_ANALYTICS_SCRIPT || "").trim();
  const gaId = (import.meta.env.VITE_GA_MEASUREMENT_ID || "").trim();
  const metaId = (import.meta.env.VITE_META_PIXEL_ID || "").trim();

  if (scriptUrl && !already(`script[data-flipur-analytics]`)) {
    const script = document.createElement("script");
    script.async = true;
    script.src = scriptUrl;
    script.setAttribute("data-flipur-analytics", "true");
    document.head.appendChild(script);
  }

  if (gaId) initGa(gaId);
  if (metaId) initMetaPixel(metaId);
}
