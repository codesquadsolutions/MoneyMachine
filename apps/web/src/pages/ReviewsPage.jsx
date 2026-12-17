import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { signInWithPopup, signOut } from "firebase/auth";
import { SEO, useSeo } from "../seo";
import { auth, firebaseReady, googleProvider } from "../firebase";
import { checkReviewEligibility, fetchApprovedReviews, submitReview } from "../lib/reviewsApi";
import { FreeTrialCta } from "../components/FreeTrialCta";

function friendly(err) {
  const code = String(err?.code || "");
  const msg = String(err?.message || "");
  if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
    return "Google sign-in was closed before it finished. Try again.";
  }
  if (code === "auth/popup-blocked") {
    return "Your browser blocked the Google sign-in window. Allow pop-ups for flipur.trade and try again.";
  }
  if (code === "permission-denied") {
    return msg || "Reviews are for Flipur trial or Pro users. Start a free trial or subscribe first.";
  }
  if (code === "resource-exhausted") {
    return msg || "This Google account has reached the maximum of 15 reviews.";
  }
  return msg || "Something went wrong. Please try again.";
}

function StarRow({ value, onChange, interactive = false, size = "md" }) {
  const stars = [1, 2, 3, 4, 5];
  if (!interactive) {
    if (!value || value < 1) return null;
    return (
      <span className={`star-row ${size}`} aria-label={`${value} out of 5 stars`}>
        {stars.map((n) => (
          <span key={n} className={n <= value ? "star on" : "star"} aria-hidden="true">
            ★
          </span>
        ))}
      </span>
    );
  }
  return (
    <div className={`star-row pick ${size}`} role="radiogroup" aria-label="Star rating">
      {stars.map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n === 1 ? "" : "s"}`}
          className={n <= value ? "star on" : "star"}
          onClick={() => onChange(n)}
        >
          ★
        </button>
      ))}
    </div>
  );
}

export function ReviewsPage() {
  useSeo({ ...SEO.reviews });

  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState({ count: 0, average: 0 });
  const [loadError, setLoadError] = useState("");
  const [loadingQuotes, setLoadingQuotes] = useState(true);

  const [displayName, setDisplayName] = useState("");
  const [role, setRole] = useState("");
  const [quote, setQuote] = useState("");
  const [rating, setRating] = useState(0);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchApprovedReviews()
      .then((data) => {
        if (cancelled) return;
        setReviews(data.reviews);
        setSummary(data.summary || { count: 0, average: 0 });
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message || "Could not load reviews.");
      })
      .finally(() => {
        if (!cancelled) setLoadingQuotes(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function onSubmit(event) {
    event.preventDefault();
    setFormError("");
    setSubmitted(false);
    if (!rating || rating < 1 || rating > 5) {
      setFormError("Pick a star rating from 1 to 5.");
      return;
    }
    if (!firebaseReady || !auth) {
      setFormError("Sign-in is not available right now. Please try again later.");
      return;
    }
    setBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      const eligibility = await checkReviewEligibility();
      if (!eligibility.eligible) {
        setFormError(
          "Reviews are for Flipur trial or Pro users. Start a free trial or subscribe, then come back.",
        );
        return;
      }
      await submitReview({ displayName, role, quote, rating });
      setSubmitted(true);
      setQuote("");
      setRating(0);
      setDisplayName("");
      setRole("");
    } catch (err) {
      setFormError(friendly(err));
    } finally {
      if (auth) await signOut(auth).catch(() => {});
      setBusy(false);
    }
  }

  return (
    <main>
      <section className="fb-hero">
        <div className="w">
          <h1>What traders say about Flipur</h1>
          <p className="sub">
            Quotes and star ratings appear only after we approve them. Flipur does not guarantee profits or trading
            results. Individual experiences vary.
          </p>
          {summary.count > 0 ? (
            <p className="reviews-summary">
              <StarRow value={Math.round(summary.average)} size="lg" />
              <span>
                <strong>{summary.average.toFixed(1)}</strong> average · {summary.count} approved rating
                {summary.count === 1 ? "" : "s"}
              </span>
            </p>
          ) : null}
        </div>
      </section>

      <section>
        <div className="w">
          {loadError ? <p className="err">{loadError}</p> : null}
          {loadingQuotes ? (
            <p className="muted">Loading quotes…</p>
          ) : reviews.length ? (
            <div className="trust-grid">
              {reviews.map((t) => (
                <blockquote className="card trust-quote" key={t.id}>
                  <StarRow value={t.rating} />
                  <p>&ldquo;{t.quote}&rdquo;</p>
                  <footer>
                    <cite>{t.name}</cite>
                    {t.role ? <span className="muted sm">{t.role}</span> : null}
                  </footer>
                </blockquote>
              ))}
            </div>
          ) : (
            <div className="card reviews-empty">
              <h2>No public quotes yet</h2>
              <p className="lead sm">
                Approved reviews from trial and Pro users will show here. You can submit stars and a short review below
                — they stay private until we approve them.
              </p>
            </div>
          )}

          <section className="card reviews-submit">
            <h2>Share your experience</h2>
            <p className="lead sm">
              Trial and Pro users can leave up to 15 star ratings and short reviews per Google account. Nothing appears
              publicly until Flipur approves it.
            </p>
            {submitted ? (
              <div className="reviews-submitted">
                <p className="note">
                  Thanks — your review is in the queue. We will publish it only if it is clear, honest, and permissioned.
                </p>
                <button className="btn s" type="button" onClick={() => setSubmitted(false)}>
                  Submit another review
                </button>
              </div>
            ) : (
              <form className="reviews-form" onSubmit={onSubmit}>
                <div className="reviews-rating">
                  <span>Your rating</span>
                  <StarRow value={rating} onChange={setRating} interactive />
                </div>
                <label>
                  <span>Display name</span>
                  <input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    maxLength={60}
                    required
                    placeholder="First name or initials"
                    disabled={busy}
                  />
                </label>
                <label>
                  <span>Role (optional)</span>
                  <input
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    maxLength={80}
                    placeholder="e.g. TradingView trader"
                    disabled={busy}
                  />
                </label>
                <label>
                  <span>Your review</span>
                  <textarea
                    value={quote}
                    onChange={(e) => setQuote(e.target.value)}
                    maxLength={800}
                    rows={5}
                    required
                    minLength={20}
                    placeholder="What changed in your workflow with Flipur?"
                    disabled={busy}
                  />
                </label>
                <input type="text" name="hp" tabIndex={-1} autoComplete="off" className="fb-hp" aria-hidden="true" />
                {formError ? <p className="err">{formError}</p> : null}
                <button className="btn p" type="submit" disabled={busy}>
                  {busy ? "Submitting…" : "Continue with Google & submit"}
                </button>
                <p className="muted sm">
                  Not on trial or Pro yet? <Link to="/trial">Start free trial</Link> or{" "}
                  <Link to="/pricing">see pricing</Link>.
                </p>
              </form>
            )}
          </section>

          <aside className="card reviews-trust">
            <h2>Trust links</h2>
            <ul>
              <li>
                <Link to="/about">About Quantum Financial Analyst</Link>
              </li>
              <li>
                <Link to="/security">Security &amp; data</Link>
              </li>
              <li>
                <Link to="/billing">Billing &amp; cancellation</Link>
              </li>
              <li>
                <Link to="/privacy">Privacy Policy</Link>
              </li>
              <li>
                <Link to="/terms">Terms of Service</Link>
              </li>
              <li>
                <Link to="/faq">FAQ</Link>
              </li>
            </ul>
            <p className="muted sm">
              Trading involves substantial risk of loss. Flipur is a software tool, not financial advice, and does not
              guarantee any trading result.
            </p>
          </aside>
        </div>
      </section>
      <FreeTrialCta />
    </main>
  );
}
