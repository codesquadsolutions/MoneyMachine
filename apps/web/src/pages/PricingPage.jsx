import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { SEO, useSeo } from "../seo";
import { callAffiliate } from "../lib/callables";
import { getStoredReferral } from "../lib/referral";
import { PRICING, formatUsd } from "../content/pricing";
import { HOLIDAY, holidaySaleUsd, isHolidayLive } from "../content/holiday";
import { TRIAL_HOURS } from "../content/download";
import { COMPANY } from "../content/trust";
import { TestimonialsSection } from "../components/TrustStrip";
import { AdsTrustPath } from "../components/AdsTrustPath";

function PricingPlanCard({ planKey, affiliateNote, holiday }) {
  const plan = PRICING[planKey];
  const suffix = plan.interval === "year" ? "/year" : "/month";
  const sale = holiday ? holidaySaleUsd(plan.priceUsd) : null;

  return (
    <article className={`card pricing-card${holiday ? " pricing-card--sale" : ""}`}>
      <h2>{plan.label}</h2>
      <p className="pricing-blurb">{plan.blurb}</p>
      {holiday ? (
        <p className="pricing-price pricing-price--sale">
          <span className="pricing-was">{formatUsd(plan.priceUsd)}</span>
          <span className="pricing-now">
            {formatUsd(sale)}
            <small>{suffix}</small>
          </span>
          <span className="pricing-save">{HOLIDAY.percentOff}% off with {HOLIDAY.code}</span>
        </p>
      ) : (
        <p className="pricing-price">
          {formatUsd(plan.priceUsd)}
          <small>{suffix}</small>
        </p>
      )}
      <div className="pricing-rows">
        <p className="pricing-note">
          Renews automatically every {plan.interval} at {formatUsd(plan.priceUsd)} until you cancel
          {holiday ? " (holiday price applies to this checkout only; renewals use the list price unless another offer applies)" : ""}
          . Cancel anytime in the Dodo customer portal; you keep access until the end of the period you paid for.
        </p>
        <p className="pricing-note">
          Taxes are included where Dodo acts as merchant of record. Final total may vary slightly by country.
        </p>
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
  const holiday = isHolidayLive();
  const [plan, setPlan] = useState("monthly");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const ref = getStoredReferral();
  const urlCode = String(params.get("code") || "").trim().toUpperCase();
  const promoCode = useMemo(() => {
    if (holiday) return HOLIDAY.code;
    if (urlCode) return urlCode;
    return "";
  }, [holiday, urlCode]);

  const affiliateNote = ref
    ? `Partner referral code ${ref} is attached to this checkout. Any discount it carries is shown at checkout before you pay.`
    : null;
  const selected = PRICING[plan];
  const displayPrice = holiday ? holidaySaleUsd(selected.priceUsd) : selected.priceUsd;
  // Holiday sale uses XMAS50; otherwise keep affiliate / URL code behavior.
  const checkoutDiscount = holiday ? HOLIDAY.code : ref || promoCode || undefined;

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(HOLIDAY.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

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
        discountCode: checkoutDiscount,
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
          {holiday ? (
            <p className="sub">
              Holiday Market Edge: {HOLIDAY.percentOff}% off Flipur Pro with code <strong>{HOLIDAY.code}</strong> —{" "}
              {formatUsd(holidaySaleUsd(PRICING.monthly.priceUsd))}/month or{" "}
              {formatUsd(holidaySaleUsd(PRICING.yearly.priceUsd))}/year after your {TRIAL_HOURS}-hour free trial. Offer
              ends 27 Dec 2026, 1:00 PM IST. One subscription works on TradingView, Delta Exchange, and TopstepX. Flipur does not
              guarantee any trading result.
            </p>
          ) : (
            <p className="sub">
              Flipur Pro is {formatUsd(PRICING.monthly.priceUsd)} per month or {formatUsd(PRICING.yearly.priceUsd)} per
              year, after your {TRIAL_HOURS}-hour free trial. One subscription works on TradingView, Delta Exchange, and TopstepX.
              Subscriptions renew automatically until you cancel. Flipur does not guarantee any trading result.
            </p>
          )}
          <AdsTrustPath />
        </div>
      </section>

      {holiday ? (
        <section className="pricing-sale-panel" aria-label="Holiday discount">
          <div className="w">
            <div className="pricing-sale-card pricing-sale-card--santa">
              <div className="pricing-sale-copy">
                <p className="pricing-sale-kicker">{HOLIDAY.headline}</p>
                <h2>{HOLIDAY.offerLine}</h2>
                <p>
                  {HOLIDAY.subcopy}. Applied automatically at checkout while this offer is live. Renewals use the list
                  price unless another offer applies.
                </p>
              </div>
              <div className="pricing-sale-actions">
                <div className="hb-ticket pricing-sale-ticket">
                  <span className="hb-ticket-label">Code</span>
                  <strong className="hb-ticket-code">{HOLIDAY.code}</strong>
                </div>
                <button type="button" className="btn s" onClick={copyCode}>
                  {copied ? "Copied" : "Copy code"}
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : null}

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
            <PricingPlanCard planKey={plan} affiliateNote={affiliateNote} holiday={holiday} />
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
                : holiday
                  ? `Claim ${HOLIDAY.percentOff}% off — ${formatUsd(displayPrice)}/${selected.interval === "year" ? "year" : "month"}`
                  : `Subscribe for ${formatUsd(selected.priceUsd)}/${selected.interval === "year" ? "year" : "month"}`}
            </button>
            {holiday ? (
              <p className="pricing-note muted sm">
                Checkout applies code <strong>{HOLIDAY.code}</strong>. Confirm the discounted total on the Dodo payment
                page before you pay.
              </p>
            ) : null}
            {error ? <p className="err">{error}</p> : null}
            <p className="pricing-note muted sm">
              By subscribing you agree to the <Link to="/terms">Terms of Service</Link>. Flipur is a software tool, not
              financial advice, and does not guarantee any trading result. Trading involves substantial risk of loss.
            </p>
            <p className="pricing-alt">
              Not ready to pay yet?{" "}
              <Link to={{ pathname: "/", hash: "download" }}>Add to Chrome for free</Link> ({TRIAL_HOURS}-hour free
              trial) or read the <Link to="/faq">FAQ</Link>. Billing: <Link to="/billing">Billing & cancellation</Link>.
            </p>
          </div>
          <aside className="pricing-aside card">
            <h3>What you get</h3>
            <ul>
              <li>Chrome extension that flips the Buy/Sell button text on order menus and tickets</li>
              <li>TradingView, Delta Exchange, and TopstepX on one subscription</li>
              <li>A license key you activate in the extension popup</li>
              <li>Software tool, not financial advice</li>
            </ul>
            <h3>Plans</h3>
            <ul className="pricing-compare">
              <li>
                <strong>Monthly:</strong>{" "}
                {holiday ? (
                  <>
                    <span className="pricing-list">{formatUsd(PRICING.monthly.priceUsd)}</span>{" "}
                    {formatUsd(holidaySaleUsd(PRICING.monthly.priceUsd))} per month
                  </>
                ) : (
                  <>{formatUsd(PRICING.monthly.priceUsd)} per month</>
                )}
              </li>
              <li>
                <strong>Yearly:</strong>{" "}
                {holiday ? (
                  <>
                    <span className="pricing-list">{formatUsd(PRICING.yearly.priceUsd)}</span>{" "}
                    {formatUsd(holidaySaleUsd(PRICING.yearly.priceUsd))} per year
                  </>
                ) : (
                  <>{formatUsd(PRICING.yearly.priceUsd)} per year</>
                )}
              </li>
            </ul>
          </aside>
        </div>
      </section>
      <TestimonialsSection title="Rated by users" />
    </main>
  );
}
