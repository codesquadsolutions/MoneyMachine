import { Link, useSearchParams } from "react-router-dom";
import { SEO, useSeo } from "../seo";
import { COMPANY } from "../content/trust";

export function CheckoutSuccess() {
  useSeo({ ...SEO.checkoutSuccess, path: "/checkout/success", robots: "noindex, follow" });
  const [params] = useSearchParams();
  const status = String(params.get("status") || "").toLowerCase();
  const paymentId = params.get("payment_id");
  const subscriptionId = params.get("subscription_id");
  const hasIds = Boolean(paymentId || subscriptionId);
  const statusFailed = status === "failed" || status === "cancelled" || status === "canceled";
  // Dodo sometimes returns status=failed together with payment/subscription ids.
  // Prefer ids: if Dodo created a payment or subscription, treat as success path for UX.
  const failed = statusFailed && !hasIds;
  const succeeded =
    !failed &&
    (hasIds ||
      status === "succeeded" ||
      status === "success" ||
      status === "paid" ||
      status === "active");
  const portal = import.meta.env.VITE_DODO_CUSTOMER_PORTAL_URL || "";

  return (
    <main className="w missing checkout-success">
      <h1>{succeeded ? "Thanks for subscribing" : failed ? "Checkout not completed" : "Thanks for subscribing"}</h1>
      {failed ? (
        <p className="lead">
          Payment was not completed. You can try again from <Link to="/pricing">pricing</Link>. Nothing was charged
          unless you see a receipt in your inbox.
        </p>
      ) : (
        <>
          <p className="lead">
            If payment succeeded, you will receive a Flipur Pro <strong>license key</strong> by email, usually within a
            few minutes. It is also listed in the Dodo customer portal under the email you paid with.
          </p>
          {hasIds ? (
            <p className="muted sm">
              Reference: {[paymentId && `payment ${paymentId}`, subscriptionId && `subscription ${subscriptionId}`]
                .filter(Boolean)
                .join(" · ")}
            </p>
          ) : null}
          <ol className="success-steps">
            <li>Check your inbox for a receipt and license key from our payment provider (Dodo Payments).</li>
            <li>Click the Flipur icon in Chrome to open the popup.</li>
            <li>Paste the license key and press Activate. The infinity turns on once the key is accepted.</li>
          </ol>
        </>
      )}
      <div className="success-links">
        <Link className="btn p" to="/">
          Back home
        </Link>
        <Link className="btn s" to="/support">
          Support
        </Link>
        <Link className="btn s" to="/faq">
          FAQ: Pro not active
        </Link>
      </div>
      <p className="muted sm">
        Billing help:{" "}
        {portal ? (
          <a href={portal} target="_blank" rel="noopener noreferrer">
            customer portal
          </a>
        ) : (
          "use the link in your receipt email"
        )}
        . To stop the next charge, turn off auto-renew in the portal (see{" "}
        <Link to="/billing">Billing & cancellation</Link>). Contact{" "}
        <a href={`mailto:${COMPANY.supportEmail}`}>{COMPANY.supportEmail}</a>.
      </p>
    </main>
  );
}
