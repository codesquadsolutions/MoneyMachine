import { Link } from "react-router-dom";
import { Logo } from "./Nav";
import { COMPANY } from "../content/trust";
import { SocialLinks } from "./SocialLinks";
import { openConsentSettings } from "../lib/consent";

export function Footer() {
  return (
    <footer>
      <div className="w">
        <Logo />
        <div className="fl">
          <Link to="/how-it-works">How it works</Link>
          <Link to="/demo">Interactive demo</Link>
          <Link to="/pricing">Pricing</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/faq">FAQ</Link>
          <Link to="/about">About &amp; mission</Link>
          <Link to="/how-button-flip-trading-psychology-works">Button-flip psychology</Link>
          <Link to="/flipur-vs-rule-lock-extensions">vs rule-lock</Link>
          <Link to="/tradingview-impulse-trade-prevention">TradingView</Link>
          <Link to="/delta-exchange-impulse-trade-prevention">Delta Exchange</Link>
          <Link to="/topstepx-impulse-trade-prevention">TopstepX</Link>
          <Link to="/reviews">Reviews</Link>
          <Link to="/security">Security</Link>
          <Link to="/billing">Billing & cancellation</Link>
          <Link to="/support">Support</Link>
          <Link to="/feedback">Request Platform / Feedback</Link>
          <Link to="/reel">Reel</Link>
          <Link to="/affiliate/register">Affiliates</Link>
          <button type="button" className="link-btn" onClick={openConsentSettings}>
            Cookie settings
          </button>
        </div>
        <SocialLinks className="social-footer" />
        <p className="disc">
          Flipur, trading psychology software for Chrome. Trading involves substantial risk of loss and is not suitable
          for everyone. Flipur is a software tool, not a broker, and does not provide financial advice, signals, or
          portfolio management. It does not guarantee any result. You still place every order. Flipur is not affiliated
          with, sponsored by, or endorsed by Delta Exchange, TradingView, Topstep, or any prop firm; those names are used only to
          describe compatibility. Flipur deliberately flips the Buy/Sell button text and colours, so the button you click
          does the opposite of what it says. Use at your own risk.
        </p>
        <p className="disc">
          &copy; {new Date().getFullYear()} {COMPANY.legalName}, {COMPANY.address}. GSTIN {COMPANY.gstin}. Flipur is a
          brand of {COMPANY.legalName}. Contact: <a href={`mailto:${COMPANY.supportEmail}`}>{COMPANY.supportEmail}</a>.
        </p>
      </div>
    </footer>
  );
}
