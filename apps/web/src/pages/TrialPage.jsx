import { useState } from "react";
import { Link } from "react-router-dom";
import { signInWithPopup, signOut } from "firebase/auth";
import { SEO, useSeo } from "../seo";
import { auth, firebaseReady, googleProvider } from "../firebase";
import { callAffiliate } from "../lib/callables";
import { TRIAL_HOURS } from "../content/download";

function friendly(err) {
  const code = String(err?.code || "");
  const msg = String(err?.message || "");
  if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
    return "Google sign-in was closed before it finished. Click Continue with Google again.";
  }
  if (code === "auth/popup-blocked") {
    return "Your browser blocked the Google sign-in window. Allow pop-ups for flipur.trade and try again.";
  }
  if (code === "auth/internal-error") {
    return "Google sign-in could not start. Please try again.";
  }
  if (code === "auth/unauthorized-domain") {
    return "Sign-in is not enabled for this address yet. Open https://flipur.trade/trial and try again.";
  }
  if (code === "auth/operation-not-allowed") {
    return "Google sign-in is not switched on yet. Please try again later.";
  }
  if (/requested action is invalid/i.test(msg)) {
    return "Google sign-in is misconfigured for this site. Email support@flipur.trade if this keeps happening.";
  }
  if (code === "functions/not-found" || code === "functions/unavailable" || /NOT_FOUND|404/i.test(msg)) {
    return "Trial service is not available yet. Please try again in a few minutes, or email support@flipur.trade.";
  }
  if (code.startsWith("functions/")) {
    return msg && msg !== "internal" ? msg : "Could not start your trial. Please try again.";
  }
  const detail = msg && msg !== "internal" ? msg : "";
  return detail || "Could not start your trial. Please try again.";
}

function endsIn(ms) {
  const minutes = Math.max(1, Math.ceil(ms / 60000));
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
}

export function TrialPage() {
  useSeo({ ...SEO.trial });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);

  async function start() {
    setError("");
    if (!firebaseReady || !auth) {
      setError("Sign-in is not available right now. Please try again later.");
      return;
    }
    setBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      const data = await callAffiliate("startTrial");
      setResult(data);
    } catch (err) {
      setError(friendly(err));
    } finally {
      // The page only needs the Google email once; don't leave a session open on the site.
      if (auth) await signOut(auth).catch(() => {});
      setBusy(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(result.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy. Select the code and copy it manually.");
    }
  }

  return (
    <main className="w aff gate-page trial-page">
      <div className="card aff-form">
        {result?.code ? (
          <>
            <h1>Your free trial code</h1>
            <p className="lead sm">
              {result.fresh ? `Your ${TRIAL_HOURS}-hour trial is ready.` : "Welcome back. This is the code for your existing trial."}{" "}
              It ends in {endsIn(result.expiresAt - Date.now())}.
            </p>
            <textarea className="trial-code" readOnly rows={4} value={result.code} onFocus={(e) => e.target.select()} aria-label="Trial code" />
            <button className="btn p" type="button" onClick={copy}>
              {copied ? "Copied" : "Copy code"}
            </button>
            <ol className="trial-steps">
              <li>Open the Flipur extension in Chrome (the infinity icon).</li>
              <li>Paste the code into the box that says &ldquo;Have a trial code or license key?&rdquo;</li>
              <li>Press Activate. Flipur turns on straight away.</li>
            </ol>
            <p className="muted sm">
              The trial counts down from the moment you first got this code, so reinstalling the extension does not
              restart it. Ready to keep going? <Link to="/pricing?src=extension">See Pro pricing</Link>.
            </p>
          </>
        ) : result?.expired ? (
          <>
            <h1>Your free trial has ended</h1>
            <p className="lead sm">
              This Google account already used its {TRIAL_HOURS}-hour free trial. Flipur Pro keeps it on, with one
              subscription for TradingView, Delta Exchange, and TopstepX.
            </p>
            <Link className="btn p" to="/pricing?src=extension">
              See Pro pricing
            </Link>
          </>
        ) : (
          <>
            <h1>Start your free {TRIAL_HOURS}-hour trial</h1>
            <p className="lead sm">
              Continue with Google so we can give each person one trial. No card needed. You get a trial code to paste
              into the Flipur extension.
            </p>
            <p className="muted sm">
              <strong>Bought Flipur Pro on Whop?</strong> You don&rsquo;t need this trial. Open the Flipur extension,
              choose &ldquo;Whop marketplace&rdquo;, paste the license key from your Whop order and press Activate.
            </p>
            <button className="btn p" type="button" disabled={busy} onClick={start}>
              {busy ? "Working…" : "Continue with Google"}
            </button>
            <p className="muted sm">
              We keep your email address and trial start time to make sure each person gets one trial. We never post to
              your account or read anything else from it. See the <Link to="/privacy">Privacy Policy</Link>.
            </p>
            <p className="foot sm">
              Don&rsquo;t have the extension yet? <Link to={{ pathname: "/", hash: "download" }}>Add Flipur to Chrome</Link>
            </p>
          </>
        )}
        {error ? (
          <p className="err" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </main>
  );
}
