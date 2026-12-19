import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_DISTANCE,
  FLIP,
  NQ_POINT_VALUE,
  createDemoEngine,
  fmtUsd,
  fmtPx,
  orderName,
  ptsToUsd,
  snapTick,
} from "./demoEngine";
import { preloadDemoVoice, speakDemoLine, stopDemoVoice, unlockDemoVoice } from "./demoVoice";

const START_BALANCE = 10000;
const MAX_LOG = 40;

function nowTime() {
  return new Date().toTimeString().split(" ")[0];
}

export default function FlipurTerminal({ storeUrl, compact = false }) {
  const chartRef = useRef(null);
  const engineRef = useRef(null);
  const pressRef = useRef(null);
  const toastTimer = useRef(null);
  const pulseTimer = useRef(null);

  const [flipurOn, setFlipurOn] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);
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
  const [isFullscreen, setIsFullscreen] = useState(false);
  const termRef = useRef(null);
  const voiceMutedRef = useRef(false);
  const cssFsRef = useRef(false);

  useEffect(() => {
    voiceMutedRef.current = voiceMuted;
  }, [voiceMuted]);

  useEffect(() => {
    preloadDemoVoice();
    // Unlock as early as possible on any demo interaction (not only place).
    const root = termRef.current;
    if (!root) return undefined;
    const unlock = () => unlockDemoVoice();
    root.addEventListener("pointerdown", unlock, { capture: true });
    root.addEventListener("keydown", unlock, { capture: true });
    return () => {
      root.removeEventListener("pointerdown", unlock, { capture: true });
      root.removeEventListener("keydown", unlock, { capture: true });
    };
  }, []);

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
      fill: () => {
        speakDemoLine("orderFilled", { muted: voiceMutedRef.current });
      },
      settle: (s) => {
        const usd = s.usd ?? ptsToUsd(s.pts);
        setAccount((a) => ({
          balance: a.balance + usd,
          session: a.session + usd,
          trades: a.trades + 1,
        }));
        setCard({ ...s, usd });
        // Always voice the outcome: stop on loss, target on profit.
        if (!s.won) {
          speakDemoLine("stopThenTryFlipur", { muted: voiceMutedRef.current });
        } else {
          speakDemoLine("targetHit", { muted: voiceMutedRef.current });
        }
      },
    });
    engineRef.current = engine;
    return () => {
      clearTimeout(toastTimer.current);
      clearTimeout(pulseTimer.current);
      stopDemoVoice();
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

  function fitChart() {
    requestAnimationFrame(() => engineRef.current?.fit?.());
  }

  function setCssFullscreen(on) {
    cssFsRef.current = on;
    setIsFullscreen(on);
    document.body.classList.toggle("demo-fs-lock", on);
    fitChart();
  }

  useEffect(() => {
    const onFs = () => {
      const node = termRef.current;
      const nativeEl = document.fullscreenElement || document.webkitFullscreenElement;
      const native = Boolean(nativeEl && node && nativeEl === node);
      if (native) {
        cssFsRef.current = false;
        document.body.classList.remove("demo-fs-lock");
        setIsFullscreen(true);
      } else if (!cssFsRef.current) {
        setIsFullscreen(false);
      }
      fitChart();
    };
    document.addEventListener("fullscreenchange", onFs);
    document.addEventListener("webkitfullscreenchange", onFs);
    return () => {
      document.removeEventListener("fullscreenchange", onFs);
      document.removeEventListener("webkitfullscreenchange", onFs);
      document.body.classList.remove("demo-fs-lock");
    };
  }, []);

  useEffect(() => {
    if (!isFullscreen || !cssFsRef.current) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setCssFullscreen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isFullscreen]);

  async function toggleFullscreen() {
    const node = termRef.current;
    if (!node) return;

    if (cssFsRef.current) {
      setCssFullscreen(false);
      return;
    }

    const nativeEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (nativeEl === node) {
      try {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } catch {
        /* native exit failed */
      }
      return;
    }

    const canNative = Boolean(
      (document.fullscreenEnabled || document.webkitFullscreenEnabled) &&
        (node.requestFullscreen || node.webkitRequestFullscreen),
    );
    if (canNative) {
      try {
        if (node.requestFullscreen) await node.requestFullscreen();
        else node.webkitRequestFullscreen();
        return;
      } catch {
        /* iPhone Safari and blocked fullscreen fall through to CSS */
      }
    }

    setCssFullscreen(true);
  }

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
    // Unlock Audio inside this click so delayed "Order filled" can play ~3s later.
    unlockDemoVoice();
    setHelper(false);
    setCard(null);
    setMenu(null);
    engineRef.current?.placeManual(clicked, price, Number(ticket.distance) || DEFAULT_DISTANCE);
  }

  function scenario(kind) {
    unlockDemoVoice();
    setHelper(false);
    setCard(null);
    engineRef.current?.runScenario(kind);
  }

  function toggleFlipur(next = !flipurOn) {
    setFlipurOn(next);
    engineRef.current?.setFlipur(next);
  }

  function replay() {
    unlockDemoVoice();
    setCard(null);
    setFlipurOn((v) => !v);
    engineRef.current?.replayOpposite();
  }

  function reset() {
    stopDemoVoice();
    setCard(null);
    setMenu(null);
    setHelper(true);
    setFlipurOn(false);
    setAccount({ balance: START_BALANCE, session: 0, trades: 0 });
    engineRef.current?.setFlipur(false);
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

  const barUp = bar ? bar.close >= bar.open : true;
  const menuTypes = menu?.above ? ["SELL_LIMIT", "BUY_STOP"] : ["BUY_LIMIT", "SELL_STOP"];

  return (
    <div
      ref={termRef}
      className={`demo-term ${flipurOn ? "is-on" : "is-off"}${isFullscreen ? " is-fs" : ""}${compact ? " demo-term--compact" : ""}`}
    >
      <header className="demo-head">
        <div className="demo-head-group">
          <div className="demo-symbol">
            <strong>NQ</strong>
            <span>Simulated feed</span>
          </div>
          {!compact ? (
            <div className="demo-quotes mono">
              <span className="demo-q sell">{fmtPx(quote.bid)}</span>
              <span className="demo-q buy">{fmtPx(quote.ask)}</span>
              <span className={quote.pct >= 0 ? "up" : "down"}>
                {quote.pct >= 0 ? "+" : ""}
                {quote.pct.toFixed(2)}%
              </span>
            </div>
          ) : null}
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
          {!compact ? (
            <>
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
            </>
          ) : null}
        </div>

        <div className="demo-head-group">
          {!compact ? (
            <div className="demo-acct mono" title="Simulated 1 NQ lot P/L at $20 per point">
              <div>
                <small>Demo balance</small>
                <span>
                  ${account.balance.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                </span>
              </div>
              <div>
                <small>Session</small>
                <span className={account.session > 0 ? "up" : account.session < 0 ? "down" : ""}>
                  {fmtUsd(account.session)}
                </span>
              </div>
            </div>
          ) : null}
          {!compact ? (
            <button
              type="button"
              className={`demo-btn ${panelOpen ? "active" : ""}`}
              onClick={() => setPanelOpen((v) => !v)}
              aria-expanded={panelOpen}
            >
              Order ticket
            </button>
          ) : null}
          <button type="button" className="demo-btn" onClick={reset}>
            Reset
          </button>
          <button
            type="button"
            className={`demo-btn demo-fs-btn ${voiceMuted ? "active" : ""}`}
            onClick={() => {
              const next = !voiceMuted;
              setVoiceMuted(next);
              if (next) stopDemoVoice();
              else unlockDemoVoice();
            }}
            title={voiceMuted ? "Unmute demo voice" : "Mute demo voice"}
            aria-label={voiceMuted ? "Unmute demo voice" : "Mute demo voice"}
            aria-pressed={voiceMuted}
          >
            {voiceMuted ? (
              <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M16.5 12a4.5 4.5 0 0 0-2.3-3.9l1.1-1.1A6 6 0 0 1 18.5 12c0 1.3-.4 2.5-1.1 3.5l-1.2-1.1c.5-.7.8-1.5.8-2.4zM4.3 3 3 4.3 7.7 9H4v6h3l5 5v-6.7l4.7 4.7c-.7.5-1.5.9-2.4 1.1v2.1a8 8 0 0 0 3.9-1.7L19.7 21 21 19.7 4.3 3zM14 3.2v2.1a6 6 0 0 1 2.6 1.4l1.4-1.4A8 8 0 0 0 14 3.2zM12 6.2 9.8 8.4 12 10.6V6.2z"
                />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8.1v7.8a4.5 4.5 0 0 0 2.5-3.9zM14 3.2v2.1a6 6 0 0 1 0 11.4v2.1a8 8 0 0 0 0-15.6z"
                />
              </svg>
            )}
          </button>
          <button
            type="button"
            className={`demo-btn demo-fs-btn ${isFullscreen ? "active" : ""}`}
            onClick={toggleFullscreen}
            title={isFullscreen ? "Exit fullscreen (Esc)" : "Maximize demo"}
            aria-label={isFullscreen ? "Exit fullscreen" : "Maximize demo"}
            aria-pressed={isFullscreen}
          >
            {isFullscreen ? (
              <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M8 3v3H5v2h5V3H8zm6 0v5h5V6h-3V3h-2zM5 16h3v3h2v-5H5v2zm11 0v5h2v-3h3v-2h-5z"
                />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M4 4h6v2H6v4H4V4zm10 0h6v6h-2V6h-4V4zM4 14h2v4h4v2H4v-6zm16 0v6h-6v-2h4v-4h2z"
                />
              </svg>
            )}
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
              {flipurOn
                ? "BUY LIMIT ↔ SELL STOP · SELL LIMIT ↔ BUY STOP · MARKET BUY ↔ MARKET SELL"
                : "ORDERS PLACED EXACTLY AS CLICKED"}
            </div>
          </div>
          <div className={`demo-flash ${pulse ? "on" : ""}`} aria-hidden="true" />

          <div className="demo-legend">
            <div className="demo-legend-row mono">
              <strong>NQ</strong>
              <span>1m</span>
              <span>demo</span>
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
              <span className="mono muted">
                Stop / target: {Number(ticket.distance) || DEFAULT_DISTANCE} pts · 1 NQ lot ($
                {NQ_POINT_VALUE}/pt)
              </span>
            </div>
          </div>

          {order && order.entryY != null ? (
            <div className="demo-tags">
              <OrderTag order={order} onCancel={() => engineRef.current?.cancelOrder()} />
            </div>
          ) : null}

          {helper && !order ? (
            <div className="demo-helper">
              <b>Tip:</b> Flipur starts OFF. Right-click the chart (or use Simulate), take the stop, then turn Flipur ON.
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
                ? "Flipur ON: Buy and Sell labels are flipped on the ticket. Same price."
                : "Flipur OFF: labels match the order that gets placed."}
            </p>
            <div className={`demo-exec mono ${flipurOn ? "flipped" : ""}`}>
              <button type="button" className={flipurOn ? "buy" : "sell"} onClick={() => submitTicket("SELL")}>
                <span className="demo-exec-label">
                  {flipurOn ? (
                    <>
                      <span className="demo-exec-was">SELL</span>
                      <span className="demo-exec-now">BUY</span>
                    </>
                  ) : (
                    "SELL"
                  )}
                </span>
                <small>{fmtPx(quote.bid)}</small>
              </button>
              <button type="button" className={flipurOn ? "sell" : "buy"} onClick={() => submitTicket("BUY")}>
                <span className="demo-exec-label">
                  {flipurOn ? (
                    <>
                      <span className="demo-exec-was">BUY</span>
                      <span className="demo-exec-now">SELL</span>
                    </>
                  ) : (
                    "BUY"
                  )}
                </span>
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
        <div className={`demo-menu ${flipurOn ? "flipur-on" : ""}`} style={{ left: menu.left, top: menu.top }} role="menu">
          {menuTypes.map((t) => (
            <button key={t} type="button" role="menuitem" onClick={() => place(t, menu.price)}>
              <TvMenuRow type={t} price={menu.price} />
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

/** TradingView-style line: "Buy limit 1 NQ @ 20,000.00 limit" */
function tvOrderText(type, price) {
  const [side, kind] = type.split("_");
  const sideWord = `${side[0]}${side.slice(1).toLowerCase()}`;
  const kindWord = kind.toLowerCase();
  return `${sideWord} ${kindWord} 1 NQ @ ${fmtPx(price)} ${kindWord}`;
}

function TvMenuRow({ type, price }) {
  const buy = type.startsWith("BUY");
  return (
    <span className={`demo-tv-row ${buy ? "buy" : "sell"}`}>
      <span className="demo-tv-ico" aria-hidden="true">
        {buy ? "︽" : "︾"}
      </span>
      <span className="demo-tv-text">{tvOrderText(type, price)}</span>
    </span>
  );
}

/** Chart shows the chosen label first; after entry fill (+ gap), Flipur flips it to the placed order. */
function OrderTag({ order, onCancel }) {
  const showPlaced = !order.flipped || order.labelFlipped;
  const flipping = order.flipped && order.status === "OPEN" && !order.labelFlipped;
  const flippedFace = order.flipped && order.labelFlipped;
  const orderKey = `${order.clicked}-${order.placed}-${order.entry}-${order.labelFlipped}`;
  const label = showPlaced ? orderName(order.placed) : orderName(order.clicked);

  return (
    <div
      className={`demo-tag ${flippedFace ? "flipped" : order.long ? "long" : "short"} ${
        flipping ? "is-flipping" : ""
      } ${flippedFace ? "is-flipped-face" : ""}`}
      style={{ top: order.entryY }}
    >
      <span className="demo-tag-label" key={`${orderKey}-${showPlaced ? "to" : "from"}`}>
        {label}
      </span>
      <span
        className={`demo-tag-pnl mono ${
          order.status === "PENDING" ? "" : order.pnlUsd > 0 ? "up" : order.pnlUsd < 0 ? "down" : ""
        }`}
      >
        {order.status === "PENDING" ? "Working" : fmtUsd(order.pnlUsd)}
      </span>
      <button type="button" className="demo-tag-x" onClick={onCancel} aria-label="Cancel order">
        ×
      </button>
    </div>
  );
}

function CompareCard({ card, storeUrl, onReplay, onClose }) {
  const onUsd = card.flipped ? card.usd : -card.usd;
  const offUsd = -onUsd;
  const rows = [
    {
      key: "off",
      label: "Flipur OFF",
      order: orderName(card.clicked),
      usd: offUsd,
      ran: !card.flipped,
      tone: "loss",
    },
    {
      key: "on",
      label: "Flipur ON",
      order: orderName(FLIP[card.clicked]),
      usd: onUsd,
      ran: card.flipped,
      tone: "win",
    },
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
        the same price. P/L is for <b>1 NQ lot</b> ($20 per point).
      </p>
      <div className="demo-card-split mono">
        {rows.map((r) => (
          <div key={r.key} className={`demo-card-col ${r.tone}${r.ran ? " ran" : ""}`}>
            <small>
              {r.label}
              {r.ran ? " · you ran this" : ""}
            </small>
            <span className="demo-card-order">{r.order}</span>
            <strong className={r.usd > 0 ? "up" : "down"}>{fmtUsd(r.usd)}</strong>
          </div>
        ))}
      </div>
      <p className="demo-card-note">
        This move was scripted so Flipur ON shows the profit and Flipur OFF shows the loss on the same path. Real
        markets can move either way, and a flipped order can lose like any other order.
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
