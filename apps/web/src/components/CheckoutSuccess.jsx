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
  // status=failed wins even when Dodo still returns payment/subscription ids for the attempt.
  const failed = status === "failed" || status === "cancelled" || status === "canceled";
  const succeeded =
    !failed &&
    (status === "succeeded" ||
      status === "success" ||
      status === "paid" ||
      status === "active" ||
      (hasIds && !status));
  const portal = import.meta.env.VITE_DODO_CUSTOMER_PORTAL_URL || "";

  return (
    <main className="w missing checkout-success">
      <h1>{failed ? "Payment not completed" : succeeded ? "Thanks for subscribing" : "Checkout status unclear"}</h1>
      {failed ? (
        <>
          <p className="lead">
            Your card was not charged for a completed subscription. Try again from{" "}
            <Link to="/pricing">pricing</Link> after checking the steps below. If you still see a bank SMS or receipt,
            email <a href={`mailto:${COMPANY.supportEmail}`}>{COMPANY.supportEmail}</a> with the reference.
          </p>
          {hasIds ? (
            <p className="muted sm">
              Reference: {[paymentId && `payment ${paymentId}`, subscriptionId && `subscription ${subscriptionId}`]
                .filter(Boolean)
                .join(" · ")}
            </p>
          ) : null}
          <p className="lead" style={{ marginBottom: 8 }}>
            Common card fixes:
          </p>
          <ul className="success-steps">
            <li>Try another card.</li>
            <li>Enable international / overseas payments with your bank for this card.</li>
          </ul>
        </>
      ) : succeeded ? (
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
      ) : (
        <p className="lead">
          We could not confirm payment from this link. Check your email for a receipt, or retry from{" "}
          <Link to="/pricing">pricing</Link>. Need help?{" "}
          <a href={`mailto:${COMPANY.supportEmail}`}>{COMPANY.supportEmail}</a>.
        </p>
      )}
      <div className="success-links">
        {failed ? (
          <Link className="btn p" to="/pricing">
            Try again
          </Link>
        ) : (
          <Link className="btn p" to="/">
            Back home
          </Link>
        )}
        <Link className="btn s" to="/support">
          Support
        </Link>
        {!failed ? (
          <Link className="btn s" to="/faq">
            FAQ: Pro not active
          </Link>
        ) : null}
      </div>
      {!failed ? (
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
      ) : (
        <p className="muted sm">
          Still stuck after another card or enabling international payments? Contact{" "}
          <a href={`mailto:${COMPANY.supportEmail}`}>{COMPANY.supportEmail}</a>.
        </p>
      )}
    </main>
  );
}
