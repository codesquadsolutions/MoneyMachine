import { Link } from "react-router-dom";
import { SEO, useSeo } from "../seo";
import { FreeTrialCta } from "../components/FreeTrialCta";
import { COMPANY } from "../content/trust";

function EduLayout({ title, lead, children, related }) {
  return (
    <main>
      <div className="w legal about" style={{ maxWidth: 780 }}>
        <p className="pill" style={{ display: "inline-block", marginBottom: 12 }}>
          Flipur, trading psychology software for Chrome
        </p>
        <h1>{title}</h1>
        <p className="lead">{lead}</p>
        {children}
        {related?.length ? (
          <p className="link-row" style={{ marginTop: 32 }}>
            {related.map((r) => (
              <Link key={r.to} to={r.to}>
                {r.label}
              </Link>
            ))}
          </p>
        ) : null}
        <p className="muted sm" style={{ marginTop: 24 }}>
          Operated by {COMPANY.legalName}, {COMPANY.city}. Not financial advice. You still place every order.
        </p>
      </div>
      <FreeTrialCta title="Try Flipur for yourself." />
    </main>
  );
}

export function HowButtonFlipPsychologyPage() {
  useSeo({ ...SEO.howButtonFlip, path: SEO.howButtonFlip.path });
  return (
    <EduLayout
      title="How button-flip trading psychology works"
      lead="Flipping Buy and Sell labels breaks the autopilot path from intention to click - cognitive friction that invites a System 2 pause. Flipur does not place trades for you."
      related={[
        { to: "/how-it-works", label: "How Flipur works" },
        { to: "/flipur-vs-rule-lock-extensions", label: "vs rule-lock tools" },
        { to: "/faq", label: "FAQ" },
      ]}
    >
      <h2>System 1 vs System 2 at the order ticket</h2>
      <p>
        Fast, habitual clicking (System 1) is what impulse trades feel like: the green or red button is familiar, so the
        finger moves before a second check. When Buy and Sell labels swap, that familiar mapping breaks. The mismatch is
        the pause - not a lockout, and not an automated decision.
      </p>
      <p>
        Flipur, trading psychology software for Chrome, applies that label friction on TradingView, Delta Exchange, and TopstepX.
        You still choose the price. You still place every order. The extension only changes what the buttons say.
      </p>
      <h2>What this is not</h2>
      <p>
        Button-flip psychology is not financial advice, not a performance claim, and not automatic execution. It is a
        behavioral UI friction tool. Trading involves substantial risk of loss; Flipur does not guarantee profits or
        prevent losses.
      </p>
    </EduLayout>
  );
}

export function FlipurVsRuleLockPage() {
  useSeo({ ...SEO.vsRuleLock, path: SEO.vsRuleLock.path });
  return (
    <EduLayout
      title="Flipur vs rule-lock extensions"
      lead="Label friction keeps you in control of every click. Hard rule-lock or lockout tools restrict or block trading after rules fire. Different products for different preferences."
      related={[
        { to: "/how-button-flip-trading-psychology-works", label: "Button-flip psychology" },
        { to: "/features", label: "Features" },
        { to: "/pricing", label: "Pricing" },
      ]}
    >
      <h2>Flipur: Buy/Sell label friction</h2>
      <p>
        Flipur flips button labels (and related limit/stop pairs) on supported TradingView, Delta Exchange, and TopstepX UI so the
        control you click places the opposite side at the price you chose. It never clicks, sends, or locks your
        account. You still place every order.
      </p>
      <h2>Rule-lock / lockout extensions</h2>
      <p>
        Hard rule-lock tools typically enforce account-level or session-level restrictions - blocking size, disabling
        trading, or locking access after limits. That can be useful for some traders; it is a different mechanic from
        Flipur’s UI label swap.
      </p>
      <h2>Compliance</h2>
      <p>
        Neither approach guarantees trading results. Flipur is trading psychology software for Chrome - behavioral
        friction only, not financial advice, and not a promise of profits or loss prevention.
      </p>
    </EduLayout>
  );
}

export function TradingViewImpulsePage() {
  useSeo({ ...SEO.tradingViewImpulse, path: SEO.tradingViewImpulse.path });
  return (
    <EduLayout
      title="TradingView impulse trade prevention with Flipur"
      lead="Use Flipur on TradingView to flip Buy and Sell labels on supported menus and tickets so impulsive clicks meet a pause. You still place every order."
      related={[
        { to: "/platforms", label: "Platforms" },
        { to: "/delta-exchange-impulse-trade-prevention", label: "Delta Exchange" },
        { to: "/topstepx-impulse-trade-prevention", label: "TopstepX" },
        { to: "/demo", label: "Interactive demo" },
      ]}
    >
      <h2>What changes on TradingView</h2>
      <p>
        On supported chart menus, order tickets, and confirms, Buy and Sell (including limit and stop pairs) trade places
        in the user interface. Flipur never places or executes the order for you - it only alters labels and related UI.
      </p>
      <p>
        Turn Flipur off from the Chrome extension popup anytime, or disable/remove it at chrome://extensions, to restore
        normal TradingView labels.
      </p>
      <h2>Important</h2>
      <p>
        Flipur is not affiliated with TradingView. It is a behavioral friction tool only - not financial advice - and does
        not guarantee profits or prevent losses. Trading involves substantial risk of loss.
      </p>
    </EduLayout>
  );
}

export function DeltaExchangeImpulsePage() {
  useSeo({ ...SEO.deltaExchangeImpulse, path: SEO.deltaExchangeImpulse.path });
  return (
    <EduLayout
      title="Delta Exchange impulse trade prevention with Flipur"
      lead="Use Flipur on Delta Exchange to flip Buy and Sell labels on supported order pop-ups and confirms. You still place every order."
      related={[
        { to: "/platforms", label: "Platforms" },
        { to: "/tradingview-impulse-trade-prevention", label: "TradingView" },
        { to: "/topstepx-impulse-trade-prevention", label: "TopstepX" },
        { to: "/faq", label: "FAQ" },
      ]}
    >
      <h2>What changes on Delta Exchange</h2>
      <p>
        On supported order pop-ups and confirm dialogs, Buy and Sell controls are mirrored in the user interface so the
        label you see is not the side the click places. Flipur does not execute trades automatically.
      </p>
      <p>
        Disable Flipur from the extension popup or from chrome://extensions when you want the normal Delta Exchange UI
        back.
      </p>
      <h2>Important</h2>
      <p>
        Flipur is not affiliated with Delta Exchange. Flipur, trading psychology software for Chrome, is a UI friction
        tool only - not financial advice, and no guaranteed profits or loss prevention.
      </p>
    </EduLayout>
  );
}

export function TopstepXImpulsePage() {
  useSeo({ ...SEO.topstepxImpulse, path: SEO.topstepxImpulse.path });
  return (
    <EduLayout
      title="TopstepX impulse trade prevention with Flipur"
      lead="Use Flipur on TopstepX to flip Buy and Sell labels on chart menus, quantity submenus, and resting order badges so impulsive clicks meet a pause. You still place every order."
      related={[
        { to: "/platforms", label: "Platforms" },
        { to: "/tradingview-impulse-trade-prevention", label: "TradingView" },
        { to: "/delta-exchange-impulse-trade-prevention", label: "Delta Exchange" },
        { to: "/faq", label: "FAQ" },
      ]}
    >
      <h2>What changes on TopstepX</h2>
      <p>
        On the TopstepX trade chart, Flipur flips Buy and Sell on the right-click order menu (including quantity
        submenus) and mirrors resting order badge labels while orders are working. Limit and stop pairs stay inverted at
        the same price. Flipur never places or executes the order for you - it only alters labels and related UI.
      </p>
      <p>
        Turn Flipur off from the Chrome extension popup anytime, or disable/remove it at chrome://extensions, to restore
        normal TopstepX labels.
      </p>
      <h2>Important</h2>
      <p>
        Flipur is not affiliated with Topstep or TopstepX. It is a behavioral friction tool only - not financial advice -
        and does not guarantee profits or prevent losses. Trading involves substantial risk of loss. Check Topstep’s
        rules on browser extensions and test carefully before live use.
      </p>
    </EduLayout>
  );
}
