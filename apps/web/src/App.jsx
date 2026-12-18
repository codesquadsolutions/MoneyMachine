import { Suspense, lazy, useEffect } from "react";
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { SEO, useSeo } from "./seo";
import { Nav } from "./components/Nav";
import { SupportChat } from "./components/SupportChat";
import { CookieConsent } from "./components/CookieConsent";
import { HolidayBanner } from "./components/HolidayBanner";
import { Home } from "./components/Home";
import { Footer } from "./components/Footer";
import { isHolidayLive } from "./content/holiday";
import { Privacy, Terms } from "./components/Legal";
import { ReelPage } from "./pages/ReelPage";
import { FeaturesPage } from "./pages/FeaturesPage";
import { HowItWorksPage } from "./pages/HowItWorksPage";
import { PlatformsPage } from "./pages/PlatformsPage";
import { FaqPage } from "./pages/FaqPage";
import { PricingPage } from "./pages/PricingPage";
import { CheckoutSuccess } from "./components/CheckoutSuccess.jsx";
import { BillingPage, SecurityPage, SupportPage } from "./pages/TrustPages.jsx";
import { AboutPage } from "./pages/AboutPage.jsx";
import { FeedbackPage } from "./pages/FeedbackPage.jsx";
import { TrialPage } from "./pages/TrialPage.jsx";
import { ExtensionActivatePage } from "./pages/ExtensionActivatePage.jsx";
import { ReviewsPage } from "./pages/ReviewsPage.jsx";
import { MetaLandingPage, SearchLandingPage } from "./pages/AdLandingPage.jsx";
import { DemoPage } from "./pages/DemoPage.jsx";
import { SentryTestPage } from "./pages/SentryTestPage.jsx";
import {
  HowButtonFlipPsychologyPage,
  FlipurVsRuleLockPage,
  TradingViewImpulsePage,
  DeltaExchangeImpulsePage,
  TopstepXImpulsePage,
} from "./pages/EducationalPages.jsx";
import { captureReferralFromSearch } from "./lib/referral.js";
import { captureAttributionFromSearch } from "./lib/attribution.js";

const AffiliateRoutes = lazy(() =>
  import("./affiliate/AffiliateRoutes.jsx").then((m) => ({ default: m.AffiliateRoutes })),
);

const LEGACY_HASH_ROUTES = {
  reel: "/reel",
  features: "/features",
  how: "/how-it-works",
  compat: "/platforms",
  faq: "/faq",
};

function ScrollToHash() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const id = location.hash.replace(/^#/, "");
    if (location.pathname === "/" && id && LEGACY_HASH_ROUTES[id]) {
      navigate(LEGACY_HASH_ROUTES[id], { replace: true });
      return;
    }
    if (location.hash) {
      const el = document.querySelector(location.hash);
      if (el) {
        const top = el.getBoundingClientRect().top + window.scrollY - 86;
        window.scrollTo({ top, behavior: "auto" });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [location.pathname, location.hash, navigate]);

  return null;
}

function NotFound() {
  const location = useLocation();
  useSeo({ ...SEO.notFound, path: location.pathname, robots: "noindex, follow" });
  return (
    <main className="w missing">
      <h1>Page not found</h1>
      <p className="lead">That address is not on Flipur.</p>
      <Link className="btn p" to="/">
        Back home
      </Link>
    </main>
  );
}

function Shell() {
  const location = useLocation();
  const isAffiliate = location.pathname.startsWith("/affiliate");
  const holiday = isHolidayLive();

  useEffect(() => {
    captureReferralFromSearch(location.search);
    captureAttributionFromSearch(location.search);
  }, [location.search]);

  useEffect(() => {
    document.body.classList.toggle("santa-season", holiday);
    return () => document.body.classList.remove("santa-season");
  }, [holiday]);

  return (
    <>
      <ScrollToHash />
      {!isAffiliate && holiday ? <HolidayBanner /> : null}
      {!isAffiliate ? <Nav /> : null}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/reel" element={<ReelPage />} />
        <Route path="/features" element={<FeaturesPage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/demo" element={<DemoPage />} />
        <Route path="/platforms" element={<PlatformsPage />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/how-button-flip-trading-psychology-works" element={<HowButtonFlipPsychologyPage />} />
        <Route path="/flipur-vs-rule-lock-extensions" element={<FlipurVsRuleLockPage />} />
        <Route path="/tradingview-impulse-trade-prevention" element={<TradingViewImpulsePage />} />
        <Route path="/delta-exchange-impulse-trade-prevention" element={<DeltaExchangeImpulsePage />} />
        <Route path="/topstepx-impulse-trade-prevention" element={<TopstepXImpulsePage />} />
        <Route path="/reviews" element={<ReviewsPage />} />
        <Route path="/feedback" element={<FeedbackPage />} />
        <Route path="/trial" element={<TrialPage />} />
        <Route path="/extension/activate" element={<ExtensionActivatePage />} />
        <Route path="/security" element={<SecurityPage />} />
        <Route path="/billing" element={<BillingPage />} />
        <Route path="/refunds" element={<Navigate to="/billing" replace />} />
        <Route path="/support" element={<SupportPage />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/lp/meta" element={<MetaLandingPage />} />
        <Route path="/lp/search" element={<SearchLandingPage />} />
        <Route path="/checkout/success" element={<CheckoutSuccess />} />
        {import.meta.env.DEV ? <Route path="/sentry-test-error" element={<SentryTestPage />} /> : null}
        <Route
          path="/affiliate/*"
          element={
            <Suspense fallback={<main className="w muted">Loading…</main>}>
              <AffiliateRoutes />
            </Suspense>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
      {!isAffiliate ? <Footer /> : null}
      {!isAffiliate ? <SupportChat /> : null}
      <CookieConsent />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Shell />
    </BrowserRouter>
  );
}
