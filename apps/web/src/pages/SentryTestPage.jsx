import { useEffect } from "react";

/** Dev-only page that throws so we can confirm browser Sentry wiring. */
export function SentryTestPage() {
  useEffect(() => {
    throw new Error(`Sentry test error ${Date.now()}`);
  }, []);
  return <main className="w">Triggering Sentry test…</main>;
}
