/** Firebase Auth email allowed to use the admin app + API. */
export const ADMIN_EMAIL = String(
  import.meta.env.VITE_ADMIN_EMAIL || "admin@flipur.trade",
)
  .trim()
  .toLowerCase();

export function isAdminUser(user) {
  return String(user?.email || "")
    .trim()
    .toLowerCase() === ADMIN_EMAIL;
}
