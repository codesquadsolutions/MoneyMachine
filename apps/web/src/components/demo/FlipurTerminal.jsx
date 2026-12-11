import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_DISTANCE,
  FLIP,
  createDemoEngine,
  fmtPts,
  fmtPx,
  orderName,
  snapTick,
} from "./demoEngine";

const START_BALANCE = 10000;
const MAX_LOG = 40;

function nowTime() {
  return new Date().toTimeString().split(" ")[0];
}

export default function FlipurTerminal({ storeUrl }) {
  const chartRef = useRef(null);
  const engineRef = useRef(null);
  const pressRef = useRef(null);
  const toastTimer = useRef(null);
  const pulseTimer = useRef(null);

  const [flipurOn, setFlipurOn] = useState(true);
  const [quote, setQuote] = useState({ bid: 0, ask: 0, pct: 0 });
  const [bar, setBar] = useState(null);
  const [order, setOrder] = useState(null);
  const [account, setAccount] = useState({ balance: START_BALANCE, session: 0, trades: 0 });
  const [toast, setToast] = useState(null);
  const [log, setLog] = useState([{ title: "Ready", detail: "Right-click the chart (or tap on mobile) to place an order.", type: "", time: nowTime() }]);
  const [card, setCard] = useState(null);
  const [menu, setMenu] = useState(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [pulse, setPulse] = useState(false);
  const [helper, setHelper] = useState(true);
  const [ticket, setTicket] = useState({ mode: "LIMIT", price: "19982.00", distance: String(DEFAULT_DISTANCE) });

  useEffect(() => {
    const showToast = (msg, loss = false) => {
      setToast({ msg, loss });
      clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => setToast(null), 4500);
    };
    const engine = createDemoEngine(chartRef.current, {
      tick: (t) => {
        setQuote({ bid: t.bid, ask: t.ask, pct: t.pct });
        setOrder(t.order);
      },
      legend: (b) => b && setBar({ open: b.open, high: b.high, low: b.low, close: b.close }),
      toast: showToast,
      log: (title, detail, type = "") =>
        setLog((prev) => [{ title, detail, type, time: nowTime() }, ...prev].slice(0, MAX_LOG)),
      flip: () => {
        setPulse(true);
        clearTimeout(pulseTimer.current);
        pulseTimer.current = setTimeout(() => setPulse(false), 650);
      },
      settle: (s) => {
        setAccount((a) => ({ balance: a.balance + s.pts, session: a.session + s.pts, trades: a.trades + 1 }));
        setCard(s);
      },
    });
    engineRef.current = engine;
    return () => {
      clearTimeout(toastTimer.current);
      clearTimeout(pulseTimer.current);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const closeMenu = useCallback(() => setMenu(null), []);

  useEffect(() => {
    if (!menu && !card) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setMenu(null);
        setCard(null);
      }
    };
    const onDown = (e) => {
      if (menu && !e.target.closest?.(".demo-menu")) setMenu(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [menu, card]);

  function openMenuAt(clientX, clientY) {
    const engine = engineRef.current;
    if (!engine) return;
    const rect = chartRef.current.getBoundingClientRect();
    const price = engine.priceAtY(clientY - rect.top);
    if (price == null) return;
    const left = Math.max(10, Math.min(clientX, window.innerWidth - 310));
    const top = Math.max(10, Math.min(clientY, window.innerHeight - 260));
    setMenu({ left, top, price, market: engine.currentPrice(), above: price > engine.currentPrice() });
  }

  function onContextMenu(e) {
    e.preventDefault();
    openMenuAt(e.clientX, e.clientY);
  }

  function onPointerDown(e) {
    if (e.pointerType !== "touch") return;
    pressRef.current = { x: e.clientX, y: e.clientY, t: Date.now() };
  }

  function onPointerUp(e) {
    const p = pressRef.current;
    pressRef.current = null;
    if (!p || e.pointerType !== "touch") return;
    if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < 10 && Date.now() - p.t < 600) {
      openMenuAt(e.clientX, e.clientY);
    }
  }

  function place(clicked, price) {
    setHelper(false);
    setCard(null);
    setMenu(null);
    engineRef.current?.placeManual(clicked, price, Number(ticket.distance) || DEFAULT_DISTANCE);
  }

  function scenario(kind) {
    setHelper(false);
    setCard(null);
    engineRef.current?.runScenario(kind);
  }

  function toggleFlipur(next = !flipurOn) {
    setFlipurOn(next);
    engineRef.current?.setFlipur(next);
  }

  function replay() {
    setCard(null);
    setFlipurOn((v) => !v);
    engineRef.current?.replayOpposite();
  }

  function reset() {
    setCard(null);
    setMenu(null);
    setHelper(true);
    setAccount({ balance: START_BALANCE, session: 0, trades: 0 });
    engineRef.current?.reset();
  }

  function submitTicket(side) {
    const engine = engineRef.current;
    if (!engine) return;
    const mkt = engine.currentPrice();
    if (ticket.mode === "MARKET") {
      place(side === "BUY" ? "MARKET_BUY" : "MARKET_SELL", mkt);
      return;
    }
    const px = snapTick(parseFloat(ticket.price) || mkt);
    const clicked = side === "BUY" ? (px <= mkt ? "BUY_LIMIT" : "BUY_STOP") : px >= mkt ? "SELL_LIMIT" : "SELL_STOP";
    place(clicked, px);
  }

  const badge = (clicked) => (flipurOn ? `Places ${orderName(FLIP[clicked])}` : "As clicked");
  const barUp = bar ? bar.close >= bar.open : true;

  return (
    <div className={`demo-term ${flipurOn ? "is-on" : "is-off"}`}>
      <header className="demo-head">
        <div className="demo-head-group">
          <div className="demo-symbol">
            <strong>NQ</strong>
            <span>Simulated feed</span>
          </div>
          <div className="demo-quotes mono">
            <span className="demo-q sell">{fmtPx(quote.bid)}</span>
            <span className="demo-q buy">{fmtPx(quote.ask)}</span>
            <span className={quote.pct >= 0 ? "up" : "down"}>
              {quote.pct >= 0 ? "+" : ""}
              {quote.pct.toFixed(2)}%
            </span>
          </div>
        </div>

        <div className="demo-head-group">
          <button
            type="button"
            className={`demo-switch ${flipurOn ? "on" : ""}`}
            role="switch"
            aria-checked={flipurOn}
            onClick={() => toggleFlipur()}
          >
            <span className="demo-switch-text">
              Flipur <b className="mono">{flipurOn ? "ON" : "OFF"}</b>
            </span>
            <span className="demo-track" aria-hidden="true">
              <span className="demo-thumb" />
            </span>
          </button>
          <button
            type="button"
            className="demo-btn down"
            onClick={() => scenario("sweepDown")}
            title="Click Buy Limit below the market, then price keeps falling through its stop"
          >
            <span className="demo-hide-sm">Simulate </span>sweep down ▼
          </button>
          <button
            type="button"
            className="demo-btn up"
            onClick={() => scenario("sweepUp")}
            title="Click Sell Limit above the market, then price keeps rising through its stop"
          >
            <span className="demo-hide-sm">Simulate </span>sweep up ▲
          </button>
          <button
            type="button"
            className="demo-btn"
            onClick={() => scenario("bounce")}
            title="Click Buy Limit below the market, then price reverses up to its target"
          >
            <span className="demo-hide-sm">Simulate </span>bounce ↺
          </button>
        </div>

        <div className="demo-head-group">
          <div className="demo-acct mono" title="Simulated points, not money">
            <div>
              <small>Demo balance</small>
              <span>{account.balance.toLocaleString("en-US", { minimumFractionDigits: 2 })} pts</span>
            </div>
            <div>
              <small>Session</small>
              <span className={account.session > 0 ? "up" : account.session < 0 ? "down" : ""}>
                {fmtPts(account.session)}
              </span>
            </div>
          </div>
          <button
            type="button"
            className={`demo-btn ${panelOpen ? "active" : ""}`}
            onClick={() => setPanelOpen((v) => !v)}
            aria-expanded={panelOpen}
          >
            Order ticket
          </button>
          <button type="button" className="demo-btn" onClick={reset}>
            Reset
          </button>
        </div>
      </header>

      <div className="demo-body">
        <section className="demo-chart-area">
          <div
            ref={chartRef}
            className="demo-chart"
            onContextMenu={onContextMenu}
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
          />

          <div className={`demo-wm ${pulse ? "pulse" : ""}`} aria-hidden="true">
            <div className="demo-wm-main">{flipurOn ? "FLIPUR ON" : "FLIPUR OFF"}</div>
            <div className="demo-wm-sub mono">
              {flipurOn ? "BUY LIMIT ↔ SELL STOP · SELL LIMIT ↔ BUY STOP" : "ORDERS PLACED EXACTLY AS CLICKED"}
            </div>
          </div>
          <div className={`demo-flash ${pulse ? "on" : ""}`} aria-hidden="true" />

          <div className="demo-legend">
            <div className="demo-legend-row mono">
              <strong>NQ · 1m · demo</strong>
              {bar ? (
                <span className={barUp ? "up" : "down"}>
                  O {fmtPx(bar.open)} H {fmtPx(bar.high)} L {fmtPx(bar.low)} C {fmtPx(bar.close)}
                </span>
              ) : null}
            </div>
            <div className="demo-legend-row">
              <span className={`demo-status ${flipurOn ? "on" : ""}`}>
                {flipurOn ? "Flipur ON · controls flipped" : "Flipur OFF · standard controls"}
              </span>
              <span className="mono muted">Stop / target: {Number(ticket.distance) || DEFAULT_DISTANCE} pts</span>
            </div>
          </div>

          {order ? (
            <div className="demo-tags">
              {order.entryY != null ? (
                <div className={`demo-tag ${order.flipped ? "flipped" : order.long ? "long" : "short"}`} style={{ top: order.entryY }}>
                  <span className="demo-tag-label">
                    {order.flipped
                      ? `Clicked ${orderName(order.clicked)} → ${orderName(order.placed)}`
                      : orderName(order.placed)}
                  </span>
                  <span className={`demo-tag-pnl mono ${order.pnl > 0 ? "up" : order.pnl < 0 ? "down" : ""}`}>
                    {order.status === "PENDING" ? "Working" : fmtPts(order.pnl)}
                  </span>
                  <button type="button" className="demo-tag-x" onClick={() => engineRef.current?.cancelOrder()} aria-label="Cancel order">
                    ×
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}

          {helper && !order ? (
            <div className="demo-helper">
              <b>Tip:</b> right-click the chart (tap on mobile) to place an order, or use a Simulate button above.
            </div>
          ) : null}

          <div className={`demo-toast ${toast ? "visible" : ""} ${toast?.loss ? "loss" : ""}`} role="status" aria-live="polite">
            {toast?.msg}
          </div>

          {card ? <CompareCard card={card} storeUrl={storeUrl} onReplay={replay} onClose={() => setCard(null)} /> : null}
        </section>

        <aside className={`demo-panel ${panelOpen ? "open" : ""}`} aria-hidden={!panelOpen}>
          <div className="demo-panel-hd">
            <span>Order ticket · NQ</span>
            <button type="button" className="demo-x" onClick={() => setPanelOpen(false)} aria-label="Close order ticket">
              ×
            </button>
          </div>
          <div className="demo-ticket">
            <div className="demo-tabs">
              <button type="button" className={ticket.mode === "LIMIT" ? "active" : ""} onClick={() => setTicket((t) => ({ ...t, mode: "LIMIT" }))}>
                Limit / Stop
              </button>
              <button type="button" className={ticket.mode === "MARKET" ? "active" : ""} onClick={() => setTicket((t) => ({ ...t, mode: "MARKET" }))}>
                Market
              </button>
            </div>
            {ticket.mode === "LIMIT" ? (
              <label className="demo-field">
                <span>
                  Order price
                  <button
                    type="button"
                    className="demo-link"
                    onClick={() => setTicket((t) => ({ ...t, price: snapTick((engineRef.current?.currentPrice() ?? 20000) - 18).toFixed(2) }))}
                  >
                    Snap below
                  </button>
                </span>
                <input
                  className="mono"
                  type="number"
                  step="0.25"
                  value={ticket.price}
                  onChange={(e) => setTicket((t) => ({ ...t, price: e.target.value }))}
                />
              </label>
            ) : null}
            <label className="demo-field">
              <span>Stop / target distance (pts)</span>
              <input
                className="mono"
                type="number"
                step="5"
                min="15"
                max="100"
                value={ticket.distance}
                onChange={(e) => setTicket((t) => ({ ...t, distance: e.target.value }))}
              />
            </label>
            <p className={`demo-preview ${flipurOn ? "" : "off"}`}>
              {flipurOn
                ? "Flipur ON: the Buy control places a Sell order and the Sell control places a Buy order, at the same price."
                : "Flipur OFF: orders are placed exactly as clicked."}
            </p>
            <div className="demo-exec mono">
              <button type="button" className="sell" onClick={() => submitTicket("SELL")}>
                <span>SELL</span>
                <small>{fmtPx(quote.bid)}</small>
              </button>
              <button type="button" className="buy" onClick={() => submitTicket("BUY")}>
                <span>BUY</span>
                <small>{fmtPx(quote.ask)}</small>
              </button>
            </div>
          </div>
          <div className="demo-panel-hd">
            <span>Activity</span>
            <span className="mono muted">{log.length}</span>
          </div>
          <ol className="demo-log mono">
            {log.map((item, i) => (
              <li key={`${item.time}-${i}`} className={item.type}>
                <div>
                  <span>{item.title}</span>
                  <span>{item.time}</span>
                </div>
                <p>{item.detail}</p>
              </li>
            ))}
          </ol>
        </aside>
      </div>

      {menu ? (
        <div className="demo-menu" style={{ left: menu.left, top: menu.top }} role="menu">
          <div className="demo-menu-hd mono">
            <span>{menu.above ? "Above market" : "Below market"}</span>
            <strong>{fmtPx(menu.price)}</strong>
          </div>
          {(menu.above ? ["SELL_LIMIT", "BUY_STOP"] : ["BUY_LIMIT", "SELL_STOP"]).map((t) => (
            <button key={t} type="button" role="menuitem" onClick={() => place(t, menu.price)}>
              <span>
                {orderName(t)} @ <b className="mono">{fmtPx(menu.price)}</b>
              </span>
              <em className={flipurOn ? "" : "off"}>{badge(t)}</em>
            </button>
          ))}
          <hr />
          {["MARKET_BUY", "MARKET_SELL"].map((t) => (
            <button key={t} type="button" role="menuitem" onClick={() => place(t, menu.market)}>
              <span>
                {orderName(t)} @ <b className="mono">{fmtPx(menu.market)}</b>
              </span>
              <em className={flipurOn ? "" : "off"}>{badge(t)}</em>
            </button>
          ))}
          <button type="button" className="demo-menu-cancel" onClick={closeMenu}>
            Close
          </button>
        </div>
      ) : null}
    </div>
  );
}

function CompareCard({ card, storeUrl, onReplay, onClose }) {
  const onPts = card.flipped ? card.pts : -card.pts;
  const offPts = -onPts;
  const rows = [
    { key: "off", label: "Flipur OFF", order: orderName(card.clicked), pts: offPts, ran: !card.flipped },
    { key: "on", label: "Flipur ON", order: orderName(FLIP[card.clicked]), pts: onPts, ran: card.flipped },
  ];
  return (
    <div className="demo-card" role="dialog" aria-label="Same simulated move, two outcomes">
      <div className="demo-card-hd">
        <strong>Same simulated move, two outcomes</strong>
        <button type="button" className="demo-x" onClick={onClose} aria-label="Close">
          ×
        </button>
      </div>
      <p>
        You clicked <b>{orderName(card.clicked)}</b>. With Flipur ON that click places a <b>{orderName(FLIP[card.clicked])}</b> at
        the same price.
      </p>
      <div className="demo-card-split mono">
        {rows.map((r) => (
          <div key={r.key} className={`demo-card-col ${r.ran ? "ran" : ""}`}>
            <small>
              {r.label}
              {r.ran ? " · you ran this" : ""}
            </small>
            <span className="demo-card-order">{r.order}</span>
            <strong className={r.pts > 0 ? "up" : "down"}>{fmtPts(r.pts)}</strong>
          </div>
        ))}
      </div>
      <p className="demo-card-note">
        This move was scripted for the demo. Real markets can move either way, and a flipped order can lose like any
        other order.
      </p>
      <div className="demo-card-actions">
        <button type="button" className="demo-btn active" onClick={onReplay}>
          Replay with Flipur {card.flipped ? "OFF" : "ON"}
        </button>
        <a className="demo-cta" href={storeUrl} target="_blank" rel="noopener noreferrer">
          Add Flipur to Chrome
        </a>
      </div>
    </div>
  );
}
