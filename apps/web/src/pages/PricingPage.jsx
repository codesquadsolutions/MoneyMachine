import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { SEO, useSeo } from "../seo";
import { callAffiliate } from "../lib/callables";
import { getStoredReferral } from "../lib/referral";
import { PRICING, formatUsd } from "../content/pricing";
import { TRIAL_HOURS } from "../content/download";
import { COMPANY } from "../content/trust";
import { TestimonialsSection } from "../components/TrustStrip";
import { AdsTrustPath } from "../components/AdsTrustPath";

function PricingPlanCard({ planKey, affiliateNote }) {
  const plan = PRICING[planKey];
  const suffix = plan.interval === "year" ? "/year" : "/month";

  return (
    <article className="card pricing-card">
      <h2>{plan.label}</h2>
      <p className="pricing-blurb">{plan.blurb}</p>
      <p className="pricing-price">
        {formatUsd(plan.priceUsd)}
        <small>{suffix}</small>
      </p>
      <div className="pricing-rows">
        <p className="pricing-note">
          Renews automatically every {plan.interval} at {formatUsd(plan.priceUsd)} until you cancel. Cancel anytime in
          the Dodo customer portal; you keep access until the end of the period you paid for.
        </p>
        <p className="pricing-note">Taxes are included where Dodo acts as merchant of record. Final total may vary slightly by country.</p>
        <p className="pricing-note muted sm">
          At checkout you can change currency (e.g. USD) if a card is not accepted in your local currency.
        </p>
        {affiliateNote ? <p className="pricing-affiliate">{affiliateNote}</p> : null}
      </div>
    </article>
  );
}

export function PricingPage() {
  useSeo({ ...SEO.pricing });
  const [params] = useSearchParams();
  const fromExtension = params.get("src") === "extension";
  const [plan, setPlan] = useState("monthly");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const ref = getStoredReferral();
  const affiliateNote = ref
    ? `Partner referral code ${ref} is attached to this checkout. Any discount it carries is shown at checkout before you pay.`
    : null;
  const selected = PRICING[plan];

  async function onCheckout() {
    setError("");
    const checkoutEmail = email.trim();
    if (!checkoutEmail) {
      setError("Enter your email to continue.");
      return;
    }
    setBusy(true);
    try {
      const { checkoutUrl } = await callAffiliate("createCheckoutSession", {
        email: checkoutEmail,
        plan,
        discountCode: ref,
      });
      if (!checkoutUrl) throw new Error("No checkout URL returned.");
      window.location.href = checkoutUrl;
    } catch (err) {
      const detail = err?.details || err?.customData?.message;
      const generic = err?.message === "internal" || err?.code === "functions/internal";
      const message =
        detail ||
        (generic
          ? `Checkout failed on our server. If this keeps happening, email ${COMPANY.supportEmail} with your email and plan.`
          : "");
      setError(
        message ||
          (err.message && err.message !== "internal" ? err.message : "") ||
          "Could not start checkout. Try again or download the free extension first.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main>
      <section className="pricing-hero">
        <div className="w">
          <h1>Pricing</h1>
          <p className="sub">
            Flipur Pro is {formatUsd(PRICING.monthly.priceUsd)} per month or {formatUsd(PRICING.yearly.priceUsd)} per
            year, after your {TRIAL_HOURS}-hour free trial. One subscription works on TradingView and Delta Exchange.
            Subscriptions renew automatically until you cancel. Flipur does not guarantee any trading result.
          </p>
          <AdsTrustPath />
        </div>
      </section>
      <section className="pricing-body">
        <div className="w pricing-layout">
          <div className="pricing-pick">
            <div className="pricing-tabs" role="tablist" aria-label="Billing period">
              <button
                type="button"
                className={plan === "monthly" ? "active" : ""}
                onClick={() => setPlan("monthly")}
                role="tab"
                aria-selected={plan === "monthly"}
              >
                Monthly
              </button>
              <button
                type="button"
                className={plan === "yearly" ? "active" : ""}
                onClick={() => setPlan("yearly")}
                role="tab"
                aria-selected={plan === "yearly"}
              >
                Yearly
              </button>
            </div>
            {fromExtension ? (
              <p className="pricing-note">
                You came from the Flipur extension. After you pay, Dodo emails you a license key. Open the Flipur popup,
                paste the key and press Activate.
              </p>
            ) : null}
            <PricingPlanCard planKey={plan} affiliateNote={affiliateNote} />
            <label className="pricing-email">
              <span>Email for receipts &amp; access</span>
              <input
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <button className="btn p pricing-checkout" type="button" disabled={busy} onClick={onCheckout}>
              {busy
                ? "Opening checkout…"
                : `Subscribe — ${formatUsd(selected.priceUsd)}/${selected.interval === "year" ? "year" : "month"}`}
            </button>
            {error ? <p className="err">{error}</p> : null}
            <p className="pricing-note muted sm">
              By subscribing you agree to the <Link to="/terms">Terms of Service</Link>. Flipur is a software tool, not
              financial advice, and does not guarantee any trading result. Trading involves substantial risk of loss.
            </p>
            <p className="pricing-alt">
              Not ready to pay yet?{" "}
              <Link to={{ pathname: "/", hash: "download" }}>Add to Chrome for free</Link> ({TRIAL_HOURS}-hour
              free trial) or read the <Link to="/faq">FAQ</Link>. Billing: <Link to="/billing">Billing & cancellation</Link>.
            </p>
          </div>
          <aside className="pricing-aside card">
            <h3>What you get</h3>
            <ul>
              <li>Chrome extension that flips the Buy/Sell button text on order menus and tickets</li>
              <li>TradingView and Delta Exchange on one subscription</li>
              <li>A license key you activate in the extension popup</li>
              <li>Software tool — not financial advice</li>
            </ul>
            <h3>Plans</h3>
            <ul className="pricing-compare">
              <li>
                <strong>Monthly</strong> — {formatUsd(PRICING.monthly.priceUsd)} per month
              </li>
              <li>
                <strong>Yearly</strong> — {formatUsd(PRICING.yearly.priceUsd)} per year
              </li>
            </ul>
          </aside>
        </div>
      </section>
      <TestimonialsSection title="Rated by users" />
    </main>
  );
}
