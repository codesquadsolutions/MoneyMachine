import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Sentry } from "./sentry";
import App from "./App";
import "./styles.css";
import { initConsent } from "./lib/consent";

// Tracking, replay, and error reporting load only after the visitor accepts (see lib/consent.js).
initConsent();

createRoot(document.getElementById("root"), {
  onUncaughtError: Sentry.reactErrorHandler((error, errorInfo) => {
    console.warn("Uncaught error", error, errorInfo.componentStack);
  }),
  onCaughtError: Sentry.reactErrorHandler(),
  onRecoverableError: Sentry.reactErrorHandler(),
}).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
