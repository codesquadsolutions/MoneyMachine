/**
 * Optional browser error reporting. No-op unless VITE_SENTRY_DSN is set at build time.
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

if (sentryEnabled) {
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

export { Sentry };
