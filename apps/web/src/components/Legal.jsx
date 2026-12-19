import { Link } from "react-router-dom";
import { SEO, useSeo } from "../seo";
import { COMPANY } from "../content/trust";

export function Privacy() {
  useSeo({ ...SEO.privacy, path: "/privacy" });
  return (
    <main className="w legal">
      <h1>Privacy Policy</h1>
      <p>Last updated November 30, 2026.</p>
      <h2>Who we are</h2>
      <p>
        Flipur is a brand of <strong>{COMPANY.legalName}</strong> ({COMPANY.address}), which operates flipur.trade and
        is the controller of the personal data described here. Contact: <a href={`mailto:${COMPANY.supportEmail}`}>{COMPANY.supportEmail}</a>.
      </p>
      <h2>What Flipur is</h2>
      <p>
        Flipur is a Chrome extension that flips the Buy/Sell and Limit/Stop button text and colours on supported order
        menus and tickets on TradingView, Delta Exchange, and TopstepX, so the button you click places the opposite order. It does
        not place orders for you. This website explains the product, sells Pro subscriptions, and hosts our
        partner interest form. Flipur is not a broker and does not give financial advice.
      </p>
      <h2>This website</h2>
      <ul>
        <li>
          <strong>Checkout:</strong> When you subscribe on <Link to="/pricing">pricing</Link>, we send your email and
          plan choice to our payment provider (Dodo Payments). Card data is entered on Dodo-hosted checkout, not on our
          servers.
        </li>
        <li>
          <strong>Affiliate interest:</strong> If you apply to partner, we store name, email, and social links you
          submit so we can contact you. See <Link to="/affiliate/register">partners</Link>.
        </li>
        <li>
          <strong>Free trial:</strong> To give each person one trial, the <Link to="/trial">trial page</Link> asks you
          to continue with Google. We receive your Google email address and keep it, with the time your trial started,
          so a second trial is not issued to the same person. We do not read anything else from your Google account.
        </li>
        <li>
          <strong>Feedback and platform requests:</strong> If you use the <Link to="/feedback">feedback form</Link>
          {" "}on this site or in the extension, we store what you type (the platform you request, your message, and an
          optional email or Telegram handle), whether it came from the site or the extension, and the time. We use it
          to improve Flipur and to reply if you left contact details.
        </li>
        <li>
          <strong>Affiliate dashboard:</strong> Onboarded partners sign in with email/password via Firebase
          Authentication.
        </li>
        <li>
          <strong>Support chat:</strong> The on-site AI chat assistant (powered by QFA) sends the messages you type to
          Google Gemini, a third-party AI model provider, to generate replies. Chat history is kept only in the
          assistant server's memory for the conversation and is cleared after about two hours of inactivity or when the
          server restarts. It is not saved to a database. Do not share card numbers, passwords, or other sensitive
          information in chat.
        </li>
        <li>
          <strong>Referral codes:</strong> If you land with <code>?ref=</code> in the URL, we store the code in your
          browser for up to 30 days to apply at checkout.
        </li>
      </ul>
      <p>
        Site infrastructure uses Firebase (Google). The product demo may load embedded media from YouTube, which may
        receive technical data such as your IP address.
      </p>
      <h2>Cookies, analytics, and advertising</h2>
      <p>
        This site stores a referral code in your browser (local storage) for up to 30 days if you arrive through a
        partner link, and it remembers your cookie choice. These are essential and always on. We may also use
        analytics, session replay, error monitoring, or advertising measurement tools (for example Google, Meta, or
        Sentry) to understand how people reach and use the site. These tools load only after you press Accept in the
        cookie banner, which we show to all visitors. If you press Reject, they do not load. You can change your choice
        at any time with{" "}
        <strong>Cookie settings</strong> in the footer, or clear stored data in your browser settings.
      </p>
      <h2>Your rights</h2>
      <p>
        Depending on where you live (for example under the GDPR, UK GDPR, or India's DPDP Act), you may have the right
        to access, correct, delete, or export your personal data, and to object to or restrict certain processing. We
        keep checkout and support records only as long as needed for the purposes above and for legal, tax, and
        accounting obligations. To exercise a right, email{" "}
        <a href={`mailto:${COMPANY.supportEmail}`}>{COMPANY.supportEmail}</a>.
      </p>
      <h2>The extension</h2>
      <p>
        The extension runs in your browser on TradingView, Delta Exchange, and TopstepX pages and changes only what is displayed
        there. It does not place orders, custody funds, or open brokerage accounts. It stores your trial end time,
        on/off setting, and license key in Chrome's local storage, and it contacts Dodo Payments to activate and
        check your license key. It sends us a message only when you press Send in its feedback form. See <Link to="/security">Security & data</Link> for details.
      </p>
      <h2>Contact</h2>
      <p>
        Questions or deletion requests:{" "}
        <a href={`mailto:${COMPANY.supportEmail}`}>{COMPANY.supportEmail}</a>.
      </p>
      <p>
        <Link to="/">Back to Flipur</Link>
      </p>
    </main>
  );
}

export function Terms() {
  useSeo({ ...SEO.terms, path: "/terms" });
  return (
    <main className="w legal">
      <h1>Terms of Service</h1>
      <p>Last updated November 29, 2026.</p>
      <p>
        These terms apply to Flipur, a brand of <strong>{COMPANY.legalName}</strong> ("we", "us"), and to flipur.trade.
      </p>
      <h2>The product</h2>
      <p>
        Flipur is trading psychology software. It flips the Buy/Sell and Limit/Stop button text and colours on
        supported order menus and tickets on TradingView, Delta Exchange, and TopstepX, so the button you click places the
        opposite order. The button text is flipped by design. Flipur never clicks or places an order for you. One Pro subscription covers
        every supported platform. It is not a broker, not a signal service, and not financial, investment, or trading advice. It
        is not affiliated with those platforms or any prop firm.
      </p>
      <h2>Subscriptions</h2>
      <p>
        Pro access is sold via Dodo Payments. Pricing is shown on <Link to="/pricing">pricing</Link> ($49 per month or
        $499 per year, plus any applicable taxes). Subscriptions renew automatically each billing period until you
        cancel. You can cancel through the Dodo customer portal; cancellation steps are in our{" "}
        <Link to="/billing">Billing & cancellation</Link> page. Flipur does not guarantee any trading result.
      </p>
      <h2>Partners</h2>
      <p>
        Affiliate partners are onboarded by invite after submitting an interest form. Partner coupon codes must be used
        honestly and in line with our brand guidelines.
      </p>
      <h2>Your orders</h2>
      <p>
        You are responsible for every order placed from your account. Because Flipur flips the button text, always
        check what a button will do before you click it, and switch Flipur off from the extension popup if you want
        the platform's normal button text. Trading involves substantial risk of loss. Test on a practice or paper
        account first, and check that your broker's or firm's rules allow a browser extension that changes order
        button text. If
        Flipur does not recognise a menu or ticket, it leaves it as the platform shows it.
      </p>
      <h2>The site</h2>
      <p>
        We may change the site, product, and these terms. The site is provided as available. If you do not agree, do not
        use Flipur or this website.
      </p>
      <p>
        <Link to="/">Back to Flipur</Link>
      </p>
    </main>
  );
}
