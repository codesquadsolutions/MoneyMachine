/**
 * Optional browser error reporting. No-op unless VITE_SENTRY_DSN is set at build time.
 * Init is deferred until cookie consent is granted (see lib/consent.js).
 */
import * as Sentry from "@sentry/react";
import React from "react";
import {
  useLocation,
  useNavigationType,
  createRoutesFromChildren,
  matchRoutes,
} from "react-router-dom";

const dsn = String(import.meta.env.VITE_SENTRY_DSN || "").trim();
const isProd = (import.meta.env.VITE_SENTRY_ENVIRONMENT || import.meta.env.MODE) === "production";

export const sentryEnabled = Boolean(dsn);

let started = false;

function clearReplaySession() {
  try {
    window.sessionStorage.removeItem("sentryReplaySession");
  } catch {
    /* storage unavailable */
  }
}

export function initSentry() {
  if (!sentryEnabled || started) return;
  started = true;
  Sentry.init({
    dsn,
    environment: import.meta.env.VITE_SENTRY_ENVIRONMENT || import.meta.env.MODE || "production",
    integrations: [
      Sentry.reactRouterV7BrowserTracingIntegration({
        useEffect: React.useEffect,
        useLocation,
        useNavigationType,
        createRoutesFromChildren,
        matchRoutes,
      }),
      Sentry.replayIntegration(),
    ],
    tracesSampleRate: Number(
      import.meta.env.VITE_SENTRY_TRACES_SAMPLE_RATE ?? (isProd ? 0.05 : 1.0),
    ),
    tracePropagationTargets: ["localhost", /^https:\/\/api\.flipur\.trade\/api/],
    replaysSessionSampleRate: isProd ? 0.05 : 0.1,
    replaysOnErrorSampleRate: 1.0,
    enableLogs: true,
    sendDefaultPii: false,
  });
}

export async function stopSentry() {
  clearReplaySession();
  if (!started) return;
  started = false;
  try {
    await Sentry.close(2000);
  } catch {
    /* already closed */
  }
  clearReplaySession();
}

export { Sentry };
