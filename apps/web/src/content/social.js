/**
 * Official Flipur social profiles. Single source for the footer icons and the Organization JSON-LD `sameAs`.
 * Plain data with no imports so Node (vite-route-meta.js) can load it too.
 * Leave a `url` empty to hide that platform everywhere.
 */
export const SOCIAL_LINKS = [
  { id: "instagram", label: "Instagram", url: "https://www.instagram.com/flipurtrade" },
  { id: "youtube", label: "YouTube", url: "https://www.youtube.com/@flipur" },
  { id: "discord", label: "Discord", url: "https://discord.com/invite/zrXgKGurS" },
  { id: "telegram", label: "Telegram", url: "https://t.me/flipurtrade" },
];

export const activeSocialLinks = () => SOCIAL_LINKS.filter((s) => s.url);
