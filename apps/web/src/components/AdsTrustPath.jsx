import { Link } from "react-router-dom";

/** Compact 1-click ads trust path: How it works → Pricing → Privacy → Terms. */
export function AdsTrustPath({ className = "" }) {
  return (
    <nav className={`ads-trust-path ${className}`.trim()} aria-label="Product and policy path">
      <Link to="/how-it-works">How it works</Link>
      <span aria-hidden="true">→</span>
      <Link to="/pricing">Pricing</Link>
      <span aria-hidden="true">→</span>
      <Link to="/privacy">Privacy</Link>
      <span aria-hidden="true">→</span>
      <Link to="/terms">Terms</Link>
    </nav>
  );
}
