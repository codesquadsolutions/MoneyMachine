import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { signInWithPopup, signOut } from "firebase/auth";
import { SEO, useSeo } from "../seo";
import { auth, firebaseReady, googleProvider } from "../firebase";
import { handoffProToExtension, queryExtensionProStatus } from "../lib/extensionHandoff.js";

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
    return "Sign-in is not enabled for this address yet. Open https://flipur.trade/extension/activate and try again.";
  }
  return msg || "Could not activate Pro. Please try again.";
}

export function ExtensionActivatePage() {
  useSeo({ ...SEO.extensionActivate });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [alreadyPro, setAlreadyPro] = useState(false);

  useEffect(() => {
    let cancelled = false;
    queryExtensionProStatus().then((s) => {
      if (!cancelled && s?.ok && s.pro) setAlreadyPro(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function activate() {
    setError("");
    setResult(null);
    if (!firebaseReady || !auth) {
      setError("Sign-in is not available right now. Please try again later.");
      return;
    }
    setBusy(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const user = cred.user;
      const idToken = await user.getIdToken();
      const res = await handoffProToExtension({
        idToken,
        refreshToken: user.refreshToken,
        email: user.email,
      });
      if (!res.ok) {
        setError(res.error || "Could not activate Pro on the extension.");
        return;
      }
      setResult({ email: res.email || user.email || "" });
      setAlreadyPro(true);
    } catch (err) {
      setError(friendly(err));
    } finally {
      if (auth) await signOut(auth).catch(() => {});
      setBusy(false);
    }
  }

  return (
    <main className="w aff gate-page trial-page">
      {result || alreadyPro ? (
        <>
          <h1>Flipur Pro is on</h1>
          <p className="lead">
            {result?.email ? (
              <>
                Activated for <strong>{result.email}</strong>.{" "}
              </>
            ) : null}
            Open the Flipur popup: the chip should say Pro and the infinity turns on. No license key paste needed.
          </p>
          <p className="muted sm">
            Use the same Google account you paid with. Device limit is 2. Remove Pro from another browser in the popup
            if you hit the limit.
          </p>
        </>
      ) : (
        <>
          <h1>Activate Flipur Pro</h1>
          <p className="lead">
            Continue with the Google account you used at checkout. We turn on Flipur Pro for this Chrome profile
            with no license key to copy.
          </p>
          <button className="btn p" type="button" disabled={busy} onClick={activate}>
            {busy ? "Activating…" : "Continue with Google"}
          </button>
          {error ? (
            <p className="err" role="alert">
              {error}
            </p>
          ) : null}
          <p className="muted sm" style={{ marginTop: 16 }}>
            Still on a free trial? Get your code at <Link to="/trial">/trial</Link>. Need to subscribe first?{" "}
            <Link to="/pricing">Pricing</Link>.
          </p>
        </>
      )}
    </main>
  );
}
