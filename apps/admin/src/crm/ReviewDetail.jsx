import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getReviewItem, removeReviewItem, updateReviewItem } from "./crmApi";
import { REVIEW_STATUSES, formatDate, statusLabel } from "./reviewConstants";

function Field({ label, children }) {
  return (
    <div className="fb-field">
      <span>{label}</span>
      <div>{children}</div>
    </div>
  );
}

export function ReviewDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = useState(null);
  const [status, setStatus] = useState("pending");
  const [adminNote, setAdminNote] = useState("");
  const [teamReply, setTeamReply] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getReviewItem(id)
      .then((row) => {
        if (cancelled) return;
        setItem(row);
        setStatus(row.status);
        setAdminNote(row.adminNote || "");
        setTeamReply(row.teamReply || "");
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Could not load review.");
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
      const row = await updateReviewItem(id, { status, adminNote, teamReply });
      setItem(row);
      setSaved(true);
    } catch (err) {
      setError(err.message || "Could not save.");
    } finally {
      setBusy(false);
    }
  }

  async function quick(nextStatus) {
    setError("");
    setBusy(true);
    try {
      const row = await updateReviewItem(id, { status: nextStatus, adminNote, teamReply });
      setItem(row);
      setStatus(row.status);
      setSaved(true);
    } catch (err) {
      setError(err.message || "Could not update.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await removeReviewItem(id);
      navigate("/reviews", { replace: true });
    } catch (err) {
      setError(err.message || "Could not delete.");
      setBusy(false);
      setConfirmRemove(false);
    }
  }

  const dirty =
    item &&
    (status !== item.status ||
      adminNote !== (item.adminNote || "") ||
      teamReply !== (item.teamReply || ""));

  return (
    <div className="crm-page">
      <div className="page-head">
        <div>
          <Link className="fb-back" to="/reviews">
            ← Back to reviews
          </Link>
          <h1>{item ? item.displayName : "Review"}</h1>
          {item ? <p className="note">Submitted {formatDate(item.createdAt)}</p> : null}
        </div>
      </div>

      {error ? <p className="err">{error}</p> : null}
      {loading ? <p className="note">Loading…</p> : null}

      {item ? (
        <div className="fb-detail">
          <section className="card fb-card">
            <Field label="Display name">{item.displayName}</Field>
            <Field label="Role">{item.role || "—"}</Field>
            <Field label="Email">{item.email}</Field>
            <Field label="Rating">{item.rating >= 1 ? `${item.rating} / 5` : "—"}</Field>
            <Field label="Quote">
              <p className="fb-message">{item.quote}</p>
            </Field>
          </section>

          <aside className="card fb-card">
            <Field label="Current status">
              <span className={`badge ${item.status}`}>{statusLabel(item.status)}</span>
            </Field>
            <div className="row-actions">
              <button
                className="btn p"
                type="button"
                disabled={busy || item.status === "approved"}
                onClick={() => quick("approved")}
              >
                Approve (publish)
              </button>
              <button
                className="btn s"
                type="button"
                disabled={busy || item.status === "rejected"}
                onClick={() => quick("rejected")}
              >
                Reject
              </button>
            </div>
            <label className="fb-field">
              <span>Change status</span>
              <select value={status} disabled={busy} onChange={(event) => setStatus(event.target.value)}>
                {REVIEW_STATUSES.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="fb-field">
              <span>Public reply (Flipur team)</span>
              <textarea
                rows={4}
                value={teamReply}
                disabled={busy}
                maxLength={1200}
                placeholder="Shown on flipur.trade/reviews under this quote. Works for pending and already-approved reviews."
                onChange={(event) => setTeamReply(event.target.value)}
              />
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
            <p className="note sm">
              Last updated {formatDate(item.updatedAt)}
              {item.reviewedAt ? ` · Reviewed ${formatDate(item.reviewedAt)}` : ""}
            </p>
          </aside>
        </div>
      ) : null}

      {confirmRemove ? (
        <div className="modal" onClick={() => !busy && setConfirmRemove(false)}>
          <div
            className="card dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rv-remove-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="rv-remove-title">Delete this review?</h2>
            <p>This permanently removes the submission from the queue and the public site.</p>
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
