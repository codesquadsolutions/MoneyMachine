import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ADD_TO_CHROME_LABEL, hasChromeWebStoreUrl, chromeWebStoreUrl } from "../content/download";
import { isHolidayLive } from "../content/holiday";

export function Logo() {
  return (
    <Link className="logo" to="/" aria-label="Flipur home">
      <span className="logo-mark">
        <img src="/neon/mark.png" alt="" width={34} height={34} decoding="async" />
        {isHolidayLive() ? (
          <span className="santa-hat" aria-hidden="true">
            <span className="santa-hat-cone" />
            <span className="santa-hat-trim" />
            <span className="santa-hat-pom" />
          </span>
        ) : null}
      </span>
      <span className="word">FLIPUR</span>
    </Link>
  );
}

const NAV_LINKS = [
  { to: "/how-it-works", label: "How it works" },
  { to: "/demo", label: "Interactive demo" },
  { to: "/pricing", label: "Pricing" },
  { to: "/about", label: "About" },
  { to: "/reviews", label: "Reviews", muted: true },
  { to: "/platforms", label: "Platforms", muted: true },
  { to: "/support", label: "Support", muted: true },
  { to: "/affiliate/register", label: "Affiliates", aff: true },
];

export function Nav() {
  const store = chromeWebStoreUrl();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <nav className={`top${open ? " nav-open" : ""}`} aria-label="Main">
      <div className="w">
        <Logo />
        <div className="links" id="main-nav-links">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={item.aff ? "nav-aff" : item.muted ? "nav-muted" : undefined}
              onClick={() => setOpen(false)}
            >
              {item.label}
            </Link>
          ))}
        </div>
        {hasChromeWebStoreUrl() ? (
          <a className="btn p sm nav-cta" href={store} target="_blank" rel="noopener noreferrer">
            <span className="nav-cta-full">{ADD_TO_CHROME_LABEL}</span>
            <span className="nav-cta-short">Get Flipur</span>
          </a>
        ) : (
          <Link className="btn p sm nav-cta" to={{ pathname: "/", hash: "download" }} onClick={() => setOpen(false)}>
            <span className="nav-cta-full">{ADD_TO_CHROME_LABEL}</span>
            <span className="nav-cta-short">Get Flipur</span>
          </Link>
        )}
        <button
          type="button"
          className="nav-burger"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="main-nav-links"
          onClick={() => setOpen((v) => !v)}
        >
          <span />
          <span />
          <span />
        </button>
      </div>
    </nav>
  );
}
