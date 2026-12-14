/** Client IP behind Traefik / reverse proxies. */
export function clientIp(req) {
  const forwarded = String(req.headers["x-forwarded-for"] || "")
    .split(",")[0]
    .trim();
  return forwarded || req.socket?.remoteAddress || req.ip || "";
}
