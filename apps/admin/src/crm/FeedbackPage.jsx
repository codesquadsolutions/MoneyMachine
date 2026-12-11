import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { loadFeedback } from "./crmApi";
import { FEEDBACK_CATEGORIES, FEEDBACK_STATUSES, categoryLabel, formatDate, statusLabel } from "./feedbackConstants";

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

export function FeedbackPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    let cancelled = false;
    loadFeedback()
      .then((rows) => {
        if (!cancelled) setItems(rows);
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
  }, []);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return items.filter((item) => {
      if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (!needle) return true;
      return `${item.platformName} ${item.message} ${item.contact}`.toLowerCase().includes(needle);
    });
  }, [items, query, categoryFilter, statusFilter]);

  const countBy = (key, value) => items.filter((item) => item[key] === value).length;

  return (
    <div className="crm-page">
      <div className="page-head">
        <div>
          <h1>Feedback</h1>
          <p className="note">Platform requests, ideas, issues and appreciation sent from the website feedback form.</p>
        </div>
      </div>

      <div className="stats feedback-cats">
        <Stat label="All" value={items.length} pressed={categoryFilter === "all"} onClick={() => setCategoryFilter("all")} />
        {FEEDBACK_CATEGORIES.map((category) => (
          <Stat
            key={category.id}
            label={category.short}
            value={countBy("category", category.id)}
            pressed={categoryFilter === category.id}
            onClick={() => setCategoryFilter(category.id)}
          />
        ))}
      </div>
      <div className="stats pair feedback-status">
        {FEEDBACK_STATUSES.map((status) => (
          <Stat
            key={status.id}
            label={status.label}
            value={countBy("status", status.id)}
            pressed={statusFilter === status.id}
            onClick={() => setStatusFilter((current) => (current === status.id ? "all" : status.id))}
          />
        ))}
      </div>

      <div className="tools">
        <input
          placeholder="Search platform, message or contact"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      {error ? <p className="err">{error}</p> : null}
      <div className="tw">
        <table>
          <thead>
            <tr>
              <th>Type</th>
              <th>Platform</th>
              <th>Message</th>
              <th>Contact</th>
              <th>Status</th>
              <th>Received</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr className="empty">
                <td colSpan={7}>{loading ? "Loading…" : "No feedback yet."}</td>
              </tr>
            ) : (
              filtered.map((item) => (
                <tr key={item.id}>
                  <td data-label="Type">{categoryLabel(item.category, true)}</td>
                  <td data-label="Platform">{item.platformName || "—"}</td>
                  <td data-label="Message">{preview(item.message) || "—"}</td>
                  <td data-label="Contact">{item.contact || "—"}</td>
                  <td data-label="Status">
                    <span className={`badge ${item.status}`}>{statusLabel(item.status)}</span>
                  </td>
                  <td data-label="Received">{formatDate(item.createdAt)}</td>
                  <td className="actions">
                    <div className="row-actions">
                      <Link className="btn s sm" to={`/feedback/${encodeURIComponent(item.id)}`}>
                        View
                      </Link>
                    </div>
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