import { useEffect } from "react";

/**
 * Support chat powered by QFA (apps/chatbot-engine).
 *
 * The widget is only loaded when both env vars are set, so nothing broken is shown before the engine is deployed:
 *   VITE_CHATBOT_API_BASE  e.g. https://chat.flipur.trade  (where apps/chatbot-engine is hosted)
 *   VITE_CHATBOT_BOT_ID    the bot id configured on the chatbot server (BOT_ID, default flipur-support)
 * Optional: VITE_CHATBOT_SDK_URL to override `${VITE_CHATBOT_API_BASE}/widget/sdk.js`.
 */
const API_BASE = (import.meta.env.VITE_CHATBOT_API_BASE || "").trim().replace(/\/$/, "");
const BOT_ID = (import.meta.env.VITE_CHATBOT_BOT_ID || "").trim();
/** Bump with widget SDK changes so browsers fetch a new script URL (cache bust). */
const SDK_VERSION = (import.meta.env.VITE_CHATBOT_SDK_VERSION || "2026-12-19-starter-chips").trim();
const SDK_BASE = (import.meta.env.VITE_CHATBOT_SDK_URL || (API_BASE ? `${API_BASE}/widget/sdk.js` : "")).trim();
const SDK_URL = SDK_BASE
  ? `${SDK_BASE}${SDK_BASE.includes("?") ? "&" : "?"}v=${encodeURIComponent(SDK_VERSION)}`
  : "";

const SCRIPT_ID = "flipur-chatbot-sdk";
const HOST_ID = "chat-widget-host";

export function SupportChat() {
  useEffect(() => {
    if (!API_BASE || !BOT_ID || !SDK_URL) return undefined;

    const existingScript = document.getElementById(SCRIPT_ID);
    const existingHost = document.getElementById(HOST_ID);
    // Replace a stale script/host when the cache-bust version changes.
    if (existingScript && existingScript.src && !existingScript.src.includes(`v=${encodeURIComponent(SDK_VERSION)}`)) {
      existingScript.remove();
      if (existingHost) existingHost.remove();
      try {
        delete window.__chatWidgetLoaded;
      } catch {
        window.__chatWidgetLoaded = undefined;
      }
    } else if (existingHost) {
      existingHost.style.display = "";
    }

    if (!document.getElementById(SCRIPT_ID)) {
      const script = document.createElement("script");
      script.id = SCRIPT_ID;
      script.src = SDK_URL;
      script.async = true;
      script.setAttribute("data-bot-id", BOT_ID);
      script.setAttribute("data-api-base", API_BASE);
      script.setAttribute("data-title", "Flipur Support");
      script.setAttribute("data-color", "#38ff3c");
      script.setAttribute("data-on-color", "#031a12");
      script.setAttribute("data-powered-by", "QFA");
      script.setAttribute(
        "data-greeting",
        "Hey — I'm here to help with Flipur. Want the free trial, pricing, or something else?",
      );
      script.setAttribute(
        "data-disclaimer",
        "AI-generated answers may contain mistakes. Flipur is a software tool, not financial advice.",
      );
      document.body.appendChild(script);
    }

    return () => {
      const host = document.getElementById(HOST_ID);
      if (host) host.style.display = "none";
    };
  }, []);

  return null;
}
