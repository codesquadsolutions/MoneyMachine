import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getFeedbackItem, removeFeedbackItem, updateFeedbackItem } from "./crmApi";
import { FEEDBACK_STATUSES, categoryLabel, formatDate, statusLabel } from "./feedbackConstants";

function Field({ label, children }) {
  return (
    <div className="fb-field">
      <span>{label}</span>
      <div>{children}</div>
    </div>
  );
}

export function FeedbackDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = useState(null);
  const [status, setStatus] = useState("new");
  const [adminNote, setAdminNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getFeedbackItem(id)
      .then((row) => {
        if (cancelled) return;
        setItem(row);
        setStatus(row.status);
        setAdminNote(row.adminNote || "");
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Could not load feedback.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  async function save() {
    setError("");
    setSaved(false);
    setBusy(true);
    try {
      const row = await updateFeedbackItem(id, { status, adminNote });
      setItem(row);
      setSaved(true);
    } catch (err) {
      setError(err.message || "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await removeFeedbackItem(id);
      navigate("/feedback", { replace: true });
    } catch (err) {
      setError(err.message || "Could not delete.");
      setBusy(false);
      setConfirmRemove(false);
    }
  }

  const dirty = item && (status !== item.status || adminNote !== (item.adminNote || ""));

  return (
    <div className="crm-page">
      <div className="page-head">
        <div>
          <Link className="fb-back" to="/feedback">
            ← Back to feedback
          </Link>
          <h1>{item ? categoryLabel(item.category) : "Feedback"}</h1>
          {item ? <p className="note">Received {formatDate(item.createdAt)}</p> : null}
        </div>
      </div>

      {error ? <p className="err">{error}</p> : null}
      {loading ? <p className="note">Loading…</p> : null}

      {item ? (
        <div className="fb-detail">
          <section className="card fb-card">
            <Field label="Trading platform / web terminal">{item.platformName || "—"}</Field>
            <Field label="Message / details">
              <p className="fb-message">{item.message || "—"}</p>
            </Field>
            <Field label="Contact">{item.contact || "—"}</Field>
            <Field label="Source">{item.source || "—"}</Field>
            <Field label="Page">{item.pageUrl || "—"}</Field>
            <Field label="Browser">
              <span className="note sm">{item.userAgent || "—"}</span>
            </Field>
          </section>

          <aside className="card fb-card">
            <Field label="Current status">
              <span className={`badge ${item.status}`}>{statusLabel(item.status)}</span>
            </Field>
            <label className="fb-field">
              <span>Change status</span>
              <select value={status} disabled={busy} onChange={(event) => setStatus(event.target.value)}>
                {FEEDBACK_STATUSES.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="fb-field">
              <span>Internal note</span>
              <textarea
                rows={5}
                value={adminNote}
                disabled={busy}
                maxLength={4000}
                placeholder="Only visible to admins"
                onChange={(event) => setAdminNote(event.target.value)}
              />
            </label>
            {saved && !dirty ? <p className="note sm">Saved.</p> : null}
            <div className="row-actions">
              <button className="btn p" type="button" disabled={busy || !dirty} onClick={save}>
                {busy ? "Saving…" : "Save"}
              </button>
              <button className="btn s" type="button" disabled={busy} onClick={() => setConfirmRemove(true)}>
                Delete
              </button>
            </div>
            <p className="note sm">Last updated {formatDate(item.updatedAt)}</p>
          </aside>
        </div>
      ) : null}

      {confirmRemove ? (
        <div className="modal" onClick={() => !busy && setConfirmRemove(false)}>
          <div
            className="card dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="fb-remove-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="fb-remove-title">Delete this feedback?</h2>
            <p>This permanently removes the submission.</p>
            <div className="actions">
              <button className="btn s" type="button" disabled={busy} onClick={() => setConfirmRemove(false)}>
                Cancel
              </button>
              <button className="btn danger" type="button" disabled={busy} onClick={remove}>
                Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
