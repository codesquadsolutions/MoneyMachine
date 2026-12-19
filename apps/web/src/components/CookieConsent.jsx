import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { OPEN_CONSENT_EVENT, getConsent, setConsent } from "../lib/consent";

export function CookieConsent() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (getConsent() === null) setOpen(true);
    const reopen = () => setOpen(true);
    window.addEventListener(OPEN_CONSENT_EVENT, reopen);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, reopen);
  }, []);

  if (!open) return null;

  const choose = (value) => {
    setConsent(value);
    setOpen(false);
  };

  return (
    <div className="cookie-banner" role="dialog" aria-label="Cookie preferences">
      <p>
        We use cookies and similar tools for analytics, session replay, and advertising measurement only if you allow
        it. Essential storage, such as remembering a referral code, is always on. See our{" "}
        <Link to="/privacy">Privacy Policy</Link>.
      </p>
      <div className="cookie-actions">
        <button type="button" className="btn s sm" onClick={() => choose("denied")}>
          Reject
        </button>
        <button type="button" className="btn p sm" onClick={() => choose("granted")}>
          Accept
        </button>
      </div>
    </div>
  );
}
