const API_BASE = (import.meta.env.VITE_API_BASE || "http://localhost:8080").replace(/\/$/, "");

// Stored in Postgres and listed under Feedback in the admin panel.
export const FEEDBACK_API_URL = import.meta.env.VITE_FEEDBACK_API_URL || `${API_BASE}/api/feedback`;

export const FEEDBACK_CATEGORIES = [
  {
    id: "platform_request",
    label: "Request a Trading Platform / Web Terminal",
    placeholder:
      "Tell us what you want to flip, any specific workflow, or anything else we should know (optional)...",
  },
  {
    id: "feature",
    label: "Feature Idea / Improvement",
    placeholder: "What should Flipur do, or do better? Describe the idea or the workflow you have in mind...",
  },
  {
    id: "issue",
    label: "Issue / Concern",
    placeholder: "What went wrong? Tell us the site, what you clicked and what you expected to happen...",
  },
  {
    id: "appreciation",
    label: "Share Experience / Appreciation",
    placeholder: "Tell us what you want to flip, any specific workflow, or share your experience/feedback...",
  },
];

/** Posts one submission. Throws an Error with a user-readable message on failure. */
export async function submitFeedback(payload) {
  let response;
  try {
    response = await fetch(FEEDBACK_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, source: "website", pageUrl: window.location.href }),
    });
  } catch {
    throw new Error("Network error. Check your connection and try again.");
  }
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "Could not send. Please try again.");
  return body;
}
