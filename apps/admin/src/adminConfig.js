/** Firebase Auth email allowed to use the admin app + API. */
export const ADMIN_EMAIL = String(
  import.meta.env.VITE_ADMIN_EMAIL || "pavankumardot16@gmail.com",
)
  .trim()
  .toLowerCase();

export function isAdminUser(user) {
  return String(user?.email || "")
    .trim()
    .toLowerCase() === ADMIN_EMAIL;
}
