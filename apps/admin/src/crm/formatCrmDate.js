/** Display CRM timestamps in India Standard Time for consistent ops. */
export function formatCrmDate(value, { dateOnly = false } = {}) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  const opts = dateOnly
    ? { timeZone: "Asia/Kolkata", year: "numeric", month: "short", day: "numeric" }
    : {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "numeric",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      };
  return `${d.toLocaleString("en-IN", opts)} IST`;
}
