import { Link, useLocation } from "react-router-dom";

const PATH = [
  ["/how-it-works", "How it works"],
  ["/pricing", "Pricing"],
  ["/privacy", "Privacy"],
  ["/terms", "Terms"],
];

/** Compact 1-click ads trust path: How it works, Pricing, Privacy, Terms (minus the page you are on). */
export function AdsTrustPath({ className = "" }) {
  const { pathname } = useLocation();
  return (
    <nav className={`ads-trust-path ${className}`.trim()} aria-label="Product and policy path">
      {PATH.filter(([to]) => to !== pathname).map(([to, label]) => (
        <Link key={to} to={to}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
