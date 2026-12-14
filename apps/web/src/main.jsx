import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./sentry";
import App from "./App";
import "./styles.css";
import { initConsent } from "./lib/consent";

// Tracking and ad-measurement scripts load only after the visitor accepts (see lib/consent.js).
initConsent();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
