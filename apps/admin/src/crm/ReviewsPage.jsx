import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { loadReviews } from "./crmApi";
import { REVIEW_STATUSES, formatDate, statusLabel } from "./reviewConstants";

function preview(text, max = 80) {
  const value = String(text || "").replace(/\s+/g, " ").trim();
  return value.length > max ? `${value.slice(0, max)}…` : value;
}

function Stat({ label, value, pressed, onClick }) {
  return (
    <button className={pressed ? "card stat on" : "card stat"} type="button" aria-pressed={pressed} onClick={onClick}>
      <b>{value}</b>
      <span>{label}</span>
    </button>
  );
}

export function ReviewsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("pending");

  useEffect(() => {
    let cancelled = false;
    loadReviews()
      .then((rows) => {
        if (!cancelled) setItems(rows);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Could not load reviews.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (!needle) return true;
      return `${item.displayName} ${item.email} ${item.quote} ${item.role}`.toLowerCase().includes(needle);
    });
  }, [items, query, statusFilter]);

  const countBy = (value) => items.filter((item) => item.status === value).length;

  return (
    <div className="crm-page">
      <div className="page-head">
        <div>
          <h1>Reviews</h1>
          <p className="note">
            Trial and Pro users can submit. Quotes appear on the site only after you approve them.
          </p>
        </div>
      </div>

      <div className="stats pair feedback-status">
        <Stat label="All" value={items.length} pressed={statusFilter === "all"} onClick={() => setStatusFilter("all")} />
        {REVIEW_STATUSES.map((status) => (
          <Stat
            key={status.id}
            label={status.label}
            value={countBy(status.id)}
            pressed={statusFilter === status.id}
            onClick={() => setStatusFilter((current) => (current === status.id ? "all" : status.id))}
          />
        ))}
      </div>

      <div className="tools">
        <input
          placeholder="Search name, email or quote"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      {error ? <p className="err">{error}</p> : null}
      <div className="tw">
        <table>
          <thead>
            <tr>
              <th>Status</th>
              <th>Rating</th>
              <th>Name</th>
              <th>Email</th>
              <th>Quote</th>
              <th>Reply</th>
              <th>Submitted</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {!filtered.length ? (
              <tr>
                <td colSpan={8}>{loading ? "Loading…" : "No reviews yet."}</td>
              </tr>
            ) : (
              filtered.map((item) => (
                <tr key={item.id}>
                  <td>
                    <span className={`badge ${item.status}`}>{statusLabel(item.status)}</span>
                  </td>
                  <td>{item.rating >= 1 ? `${item.rating}/5` : "—"}</td>
                  <td>{item.displayName}</td>
                  <td>{item.email}</td>
                  <td>{preview(item.quote)}</td>
                  <td>{item.teamReply ? "Yes" : "—"}</td>
                  <td>{formatDate(item.createdAt)}</td>
                  <td>
                    <Link className="btn s sm" to={`/reviews/${encodeURIComponent(item.id)}`}>
                      Open
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
