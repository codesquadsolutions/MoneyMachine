export const FEEDBACK_CATEGORIES = [
  { id: "platform_request", label: "Request a Trading Platform / Web Terminal", short: "Platform requests" },
  { id: "feature", label: "Feature Idea / Improvement", short: "Feature ideas" },
  { id: "issue", label: "Issue / Concern", short: "Issues" },
  { id: "appreciation", label: "Share Experience / Appreciation", short: "Appreciation" },
];

export const FEEDBACK_STATUSES = [
  { id: "new", label: "New" },
  { id: "in_progress", label: "In progress" },
  { id: "resolved", label: "Resolved" },
];

export function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

export function categoryLabel(id, short = false) {
  const category = FEEDBACK_CATEGORIES.find((item) => item.id === id);
  if (!category) return id || "—";
  return short ? category.short : category.label;
}

export function statusLabel(id) {
  return FEEDBACK_STATUSES.find((item) => item.id === id)?.label || id || "—";
}
