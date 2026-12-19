import { useEffect, useRef, useState } from "react";
import { FEEDBACK_CATEGORIES, submitFeedback } from "../lib/feedbackApi";

const EMPTY = { platformName: "", message: "", contact: "", hp: "" };

/** Feedback + platform request form. Posts to the same endpoint as the Chrome extension (source: "website"). */
export function FeedbackForm({ initialCategory = "platform_request" }) {
  const [category, setCategory] = useState(initialCategory);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(null);
  const sentRef = useRef(null);
  const platformRef = useRef(null);
  const messageRef = useRef(null);

  useEffect(() => {
    if (sent) sentRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [sent]);

  const current = FEEDBACK_CATEGORIES.find((item) => item.id === category) || FEEDBACK_CATEGORIES[0];
  const isPlatform = category === "platform_request";
  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    setError("");
    const payload = {
      category,
      platformName: form.platformName.trim(),
      message: form.message.trim(),
      contact: form.contact.trim(),
      hp: form.hp,
    };
    if (isPlatform && !payload.platformName) {
      setError("Tell us which trading platform or web terminal you want.");
      platformRef.current?.focus();
      return;
    }
    if (!isPlatform && payload.message.length < 3) {
      setError("Add a short message.");
      messageRef.current?.focus();
      return;
    }
    setBusy(true);
    try {
      await submitFeedback(payload);
      setSent({ category, platformName: payload.platformName });
      setForm(EMPTY);
    } catch (err) {
      setError(err.message || "Could not send. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="card fb-form fb-sent" role="status" ref={sentRef}>
        <div className="fb-tick" aria-hidden="true">
          &#10003;
        </div>
        <h2>Thank you! Your message was sent.</h2>
        <p className="lead sm">
          {sent.category === "platform_request" && sent.platformName
            ? `Noted: ${sent.platformName}. We read every request and use them to decide where to build next.`
            : "We read every message and use it to make Flipur better."}
        </p>
        <button className="btn s" type="button" onClick={() => setSent(null)}>
          Send another
        </button>
      </div>
    );
  }

  return (
    <form className="card fb-form" onSubmit={submit} noValidate>
      <div className="fb-pills" role="radiogroup" aria-label="What is this about?">
        {FEEDBACK_CATEGORIES.map((item) => (
          <button
            key={item.id}
            type="button"
            role="radio"
            aria-checked={category === item.id}
            className={category === item.id ? "active" : ""}
            onClick={() => setCategory(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <label>
        <span>
          Trading platform / web terminal {isPlatform ? <b className="req">*</b> : <span className="opt">(optional)</span>}
        </span>
        <input
          ref={platformRef}
          value={form.platformName}
          onChange={set("platformName")}
          maxLength={80}
          autoComplete="off"
          aria-invalid={Boolean(error) && isPlatform}
          aria-describedby={error ? "feedback-form-error" : undefined}
          placeholder="Type any web terminal or broker (e.g., Dhan, Match-Trader, MT4, MT5, cTrader...)"
        />
      </label>

      <label>
        <span>Message / details</span>
        <textarea
          ref={messageRef}
          value={form.message}
          onChange={set("message")}
          rows={5}
          maxLength={2000}
          aria-invalid={Boolean(error) && !isPlatform}
          aria-describedby={error ? "feedback-form-error" : undefined}
          placeholder={current.placeholder}
        />
      </label>

      <label>
        <span>
          Contact <span className="opt">(optional)</span>
        </span>
        <input
          value={form.contact}
          onChange={set("contact")}
          maxLength={120}
          autoComplete="off"
          placeholder="Email or Telegram handle (optional, if you'd like an update)"
        />
      </label>

      {/* Honeypot: hidden from people, bots tend to fill it. */}
      <input
        className="fb-hp"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={form.hp}
        onChange={set("hp")}
        name="website"
      />

      {error ? (
        <p className="err" id="feedback-form-error" role="alert">
          {error}
        </p>
      ) : null}
      <button className="btn p fb-submit" type="submit" disabled={busy}>
        {busy ? "Sending…" : "Send"}
      </button>
      <p className="muted sm">
        We only use your contact details to reply. See the privacy policy for how feedback is handled.
      </p>
    </form>
  );
}
