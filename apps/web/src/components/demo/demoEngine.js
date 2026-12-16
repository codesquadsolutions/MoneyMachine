import { createChart, CrosshairMode, LineStyle } from "lightweight-charts";

/**
 * Simulated chart for the /demo page. Prices are generated locally; nothing is
 * sent anywhere. With Flipur ON the opposite order is placed at the click, the
 * same way the extension changes the control the trader clicks.
 */

export const COLORS = {
  up: "#38ff3c",
  down: "#ff4d5e",
  text: "#8a94a8",
  grid: "rgba(255, 255, 255, 0.035)",
  border: "rgba(255, 255, 255, 0.09)",
  cross: "rgba(138, 148, 168, 0.55)",
  label: "#121722",
  muted: "#5d667a",
};

export const FLIP = {
  BUY_LIMIT: "SELL_STOP",
  SELL_STOP: "BUY_LIMIT",
  SELL_LIMIT: "BUY_STOP",
  BUY_STOP: "SELL_LIMIT",
  MARKET_BUY: "MARKET_SELL",
  MARKET_SELL: "MARKET_BUY",
};

export function orderName(type) {
  return type
    .split("_")
    .map((w) => w[0] + w.slice(1).toLowerCase())
    .join(" ");
}

export const isLongOrder = (type) => type.startsWith("BUY") || type === "MARKET_BUY";

export const snapTick = (v) => Math.round(v * 4) / 4;

export function fmtPx(v) {
  return v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** CME E-mini Nasdaq (NQ): $20 per index point, one contract (1 lot). */
export const NQ_POINT_VALUE = 20;

/** Stop / target distance so one lot settles at ±$450 (22.5 pts × $20). */
export const DEFAULT_DISTANCE = 22.5;

export function ptsToUsd(pts) {
  return pts * NQ_POINT_VALUE;
}

export function fmtPts(v) {
  const sign = v > 0 ? "+" : v < 0 ? "−" : "";
  return `${sign}${Math.abs(v).toFixed(2)} pts`;
}

/** Demo P/L in dollars for 1 NQ lot. */
export function fmtUsd(v) {
  const sign = v > 0 ? "+" : v < 0 ? "−" : "";
  return `${sign}$${Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

const START_PRICE = 20000;
const SESSION_OPEN = 19916.25;
const TICK_MS = 250;
const TICKS_PER_BAR = 16;
export const SCENARIO_GAP = 18;

function steps(from, to, n) {
  const out = [];
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const wiggle = i < n ? (Math.random() - 0.5) * 1.75 : 0;
    out.push(snapTick(from + (to - from) * t + wiggle));
  }
  return out;
}

/**
 * @param {HTMLElement} container
 * @param {object} on  callbacks: tick, legend, toast, log, settle, flip, fill
 */
export function createDemoEngine(container, on) {
  const notifyFill = (payload) => {
    (on.fill || on.fills)?.(payload);
  };
  const chart = createChart(container, {
    autoSize: true,
    layout: {
      background: { type: "solid", color: "transparent" },
      textColor: COLORS.text,
      fontFamily: 'ui-monospace, "JetBrains Mono", SFMono-Regular, Consolas, monospace',
      fontSize: 11,
      attributionLogo: false,
    },
    grid: { vertLines: { color: COLORS.grid }, horzLines: { color: COLORS.grid } },
    crosshair: {
      mode: CrosshairMode.Normal,
      vertLine: { color: COLORS.cross, width: 1, style: LineStyle.Dashed, labelBackgroundColor: COLORS.label },
      horzLine: { color: COLORS.cross, width: 1, style: LineStyle.Dashed, labelBackgroundColor: COLORS.label },
    },
    rightPriceScale: { borderColor: COLORS.border, scaleMargins: { top: 0.14, bottom: 0.14 } },
    timeScale: { borderColor: COLORS.border, timeVisible: true, secondsVisible: false, rightOffset: 12 },
  });

  const series = chart.addCandlestickSeries({
    upColor: COLORS.up,
    downColor: COLORS.down,
    borderVisible: false,
    wickUpColor: COLORS.up,
    wickDownColor: COLORS.down,
    priceFormat: { type: "price", precision: 2, minMove: 0.25 },
    autoscaleInfoProvider: (original) => {
      const res = original();
      const o = S.order;
      if (!res || !o) return res;
      const lo = Math.min(o.sl, o.tp, o.entry);
      const hi = Math.max(o.sl, o.tp, o.entry);
      return {
        ...res,
        priceRange: {
          minValue: Math.min(res.priceRange.minValue, lo),
          maxValue: Math.max(res.priceRange.maxValue, hi),
        },
      };
    },
  });

  const S = {
    flipurOn: false,
    price: START_PRICE,
    candles: [],
    live: null,
    ticksInBar: 0,
    queue: [],
    order: null,
    lastScenario: null,
    timer: null,
  };

  function seed() {
    const list = [];
    const now = Math.floor(Date.now() / 1000);
    let price = 19935;
    for (let i = 90; i > 0; i--) {
      const pull = (START_PRICE - price) * 0.035;
      const open = snapTick(price);
      const close = snapTick(open + (Math.random() - 0.48) * 15 + pull);
      list.push({
        time: now - i * 60,
        open,
        close,
        high: snapTick(Math.max(open, close) + Math.random() * 7.5),
        low: snapTick(Math.min(open, close) - Math.random() * 7.5),
      });
      price = close;
    }
    const last = list[list.length - 1];
    last.close = START_PRICE;
    last.high = Math.max(last.high, START_PRICE);
    last.low = Math.min(last.low, START_PRICE);
    S.candles = list;
    S.price = START_PRICE;
    S.live = { time: last.time + 60, open: START_PRICE, high: START_PRICE, low: START_PRICE, close: START_PRICE };
    S.ticksInBar = 0;
    series.setData([...S.candles, S.live]);
    series.setMarkers([]);
    chart.timeScale().fitContent();
    on.legend?.(S.live);
    emitTick();
  }

  function orderView() {
    const o = S.order;
    if (!o) return null;
    const pnlPts = o.status === "OPEN" ? (o.long ? S.price - o.entry : o.entry - S.price) : 0;
    return {
      status: o.status,
      flipped: o.flipped,
      labelFlipped: Boolean(o.labelFlipped),
      clicked: o.clicked,
      placed: o.placed,
      long: o.long,
      entry: o.entry,
      target: o.tp,
      stop: o.sl,
      distance: o.distance,
      pnl: pnlPts,
      pnlUsd: ptsToUsd(pnlPts),
      entryY: series.priceToCoordinate(o.entry),
      targetY: series.priceToCoordinate(o.tp),
      stopY: series.priceToCoordinate(o.sl),
    };
  }

  function emitTick() {
    on.tick?.({
      price: S.price,
      bid: S.price - 0.25,
      ask: S.price,
      pct: ((S.price - SESSION_OPEN) / SESSION_OPEN) * 100,
      order: orderView(),
    });
  }

  function tick() {
    if (typeof document !== "undefined" && document.hidden) return;
    const next = S.queue.length
      ? snapTick(S.queue.shift())
      : snapTick(S.price + (Math.random() - 0.5) * 3.25 + (START_PRICE - S.price) * 0.003);
    S.price = next;
    S.ticksInBar++;
    if (S.ticksInBar > TICKS_PER_BAR) {
      S.candles.push({ ...S.live });
      S.live = { time: S.live.time + 60, open: next, high: next, low: next, close: next };
      S.ticksInBar = 1;
    } else {
      S.live.close = next;
      if (next > S.live.high) S.live.high = next;
      if (next < S.live.low) S.live.low = next;
    }
    series.update(S.live);
    on.legend?.(S.live);
    evaluate(next);
    emitTick();
  }

  chart.subscribeCrosshairMove((param) => {
    const bar = param?.time && param.seriesData ? param.seriesData.get(series) : null;
    on.legend?.(bar || S.live);
  });

  function clearLines() {
    const o = S.order;
    if (!o) return;
    Object.values(o.lines).forEach((l) => l && series.removePriceLine(l));
    o.lines = {};
  }

  function levelsFor(long, entry, distance) {
    return {
      tp: snapTick(long ? entry + distance : entry - distance),
      sl: snapTick(long ? entry - distance : entry + distance),
    };
  }

  /** After Flipur flips the entry label, target ↔ stop (prices and colors) for the opposite side. */
  function applyFlipLevels(o) {
    if (!o.flipped || o.labelFlipped) return;
    o.labelFlipped = true;
    o.long = isLongOrder(o.placed);
    const next = levelsFor(o.long, o.entry, o.distance);
    o.tp = next.tp;
    o.sl = next.sl;
  }

  function drawLines(o) {
    clearLines();
    const showFlip = Boolean(o.flipped && o.labelFlipped);
    const name = orderName(showFlip ? o.placed : o.clicked);
    o.lines = {
      entry: series.createPriceLine({
        price: o.entry,
        color: showFlip ? COLORS.up : "#e8ecf4",
        lineWidth: 2,
        lineStyle: o.status === "OPEN" ? LineStyle.Solid : LineStyle.Dashed,
        axisLabelVisible: true,
        title: showFlip ? `${name} · flipped` : name,
      }),
      tp: series.createPriceLine({
        price: o.tp,
        color: COLORS.up,
        lineWidth: 1,
        lineStyle: LineStyle.Dotted,
        axisLabelVisible: true,
        title: "Target",
      }),
      sl: series.createPriceLine({
        price: o.sl,
        color: COLORS.down,
        lineWidth: 1,
        lineStyle: LineStyle.Dotted,
        axisLabelVisible: true,
        title: "Stop",
      }),
    };
  }

  /**
   * @param {{clicked: string, price?: number, distance?: number, move?: "through"}} p
   * "through" drives price past the clicked order's stop so Flipur ON wins and Flipur OFF loses
   * on the same scripted move (1 NQ lot = ±$450 at DEFAULT_DISTANCE).
   */
  function placeOrder({ clicked, price, distance = DEFAULT_DISTANCE, move = "through" }) {
    if (S.order) {
      clearLines();
      S.order = null;
    }
    S.queue = [];
    series.setMarkers([]);

    const market = clicked.startsWith("MARKET");
    const entry = market ? S.price : snapTick(price);
    const flipped = S.flipurOn;
    const placed = flipped ? FLIP[clicked] : clicked;
    // Target/stop follow the user's chosen side first; Flipur swaps them on label flip.
    const clickedLong = isLongOrder(clicked);
    const startLevels = levelsFor(clickedLong, entry, distance);
    const o = {
      clicked,
      placed,
      flipped,
      labelFlipped: false,
      long: clickedLong,
      entry,
      distance,
      tp: startLevels.tp,
      sl: startLevels.sl,
      status: market ? "OPEN" : "PENDING",
      lines: {},
    };
    S.order = o;
    drawLines(o);

    const clickedName = orderName(clicked);
    const placedName = orderName(placed);
    // Chart shows what the user chose first; Flipur flips the label after entry fills.
    on.toast?.(`${clickedName} @ ${fmtPx(entry)}`);
    if (flipped) {
      on.log?.("Working", `${clickedName} @ ${fmtPx(entry)} (Flipur will flip on fill)`, "flipped");
    } else {
      on.log?.("Placed as clicked", `${clickedName} @ ${fmtPx(entry)} (Flipur OFF)`);
    }
    if (market) {
      // Market triggers at the current price immediately.
      notifyFill({ clicked, placed, flipped, entry });
      if (flipped) {
        setTimeout(() => {
          if (!S.order || S.order !== o) return;
          applyFlipLevels(o);
          drawLines(o);
          on.flip?.();
          on.toast?.(`${placedName} @ ${fmtPx(entry)}`);
          on.log?.("Label flipped", `${clickedName} → ${placedName} · target ↔ stop`, "flipped");
          emitTick();
        }, 750);
      }
    }

    // Drive through the clicked stop: after Flipur swaps levels that price becomes the target.
    const end = clickedLong ? entry - distance - 0.5 : entry + distance + 0.5;
    const leg1 = market ? [] : steps(S.price, entry, 11);
    S.queue = [...leg1, ...steps(entry, end, 15)];
    emitTick();
    return move;
  }

  function evaluate(px) {
    const o = S.order;
    if (!o) return;
    if (o.status === "PENDING") {
      // Fill when price hits the user's order price (what they see on the chart before Flipur flips).
      const hit =
        ((o.clicked === "BUY_LIMIT" || o.clicked === "SELL_STOP") && px <= o.entry) ||
        ((o.clicked === "SELL_LIMIT" || o.clicked === "BUY_STOP") && px >= o.entry);
      if (hit) {
        o.status = "OPEN";
        // Voice first — same tick as the price trigger, before redraw/flip delay.
        notifyFill({ clicked: o.clicked, placed: o.placed, flipped: o.flipped, entry: o.entry });
        drawLines(o);
        on.log?.("Filled", `${orderName(o.clicked)} filled @ ${fmtPx(o.entry)}`);
        emitTick();
        if (o.flipped) {
          const clickedName = orderName(o.clicked);
          const placedName = orderName(o.placed);
          setTimeout(() => {
            if (!S.order || S.order !== o) return;
            applyFlipLevels(o);
            drawLines(o);
            on.flip?.();
            on.toast?.(`${placedName} @ ${fmtPx(o.entry)}`);
            on.log?.("Label flipped", `${clickedName} → ${placedName} · target ↔ stop`, "flipped");
            emitTick();
          }, 750);
        }
      }
      return;
    }
    const won = o.long ? px >= o.tp : px <= o.tp;
    const lost = o.long ? px <= o.sl : px >= o.sl;
    if (won || lost) settle(o, won);
  }

  function settle(o, won) {
    S.queue = [];
    clearLines();
    S.order = null;
    const pts = won ? o.distance : -o.distance;
    const usd = ptsToUsd(pts);
    series.setMarkers([
      {
        time: S.live.time,
        position: won ? "belowBar" : "aboveBar",
        color: won ? COLORS.up : COLORS.down,
        shape: won ? "arrowUp" : "arrowDown",
        text: won ? `Target ${fmtUsd(usd)}` : `Stop ${fmtUsd(usd)}`,
      },
    ]);
    on.log?.(
      won ? "Target hit" : "Stop hit",
      `${orderName(o.placed)} closed ${fmtUsd(usd)} (1 NQ lot, simulated)`,
      won ? "flipped" : "loss",
    );
    on.toast?.(`${won ? "Target hit" : "Stop hit"}: ${fmtUsd(usd)} on 1 NQ lot (simulated)`, !won);
    on.settle?.({
      clicked: o.clicked,
      placed: o.placed,
      flipped: o.flipped,
      won,
      pts,
      usd,
      distance: o.distance,
    });
  }

  function cancelOrder() {
    if (!S.order) return;
    S.queue = [];
    on.log?.("Cancelled", `${orderName(S.order.placed)} removed`);
    clearLines();
    S.order = null;
    emitTick();
  }

  function runScenario(kind) {
    const map = {
      sweepDown: { clicked: "BUY_LIMIT", offset: -SCENARIO_GAP, move: "through" },
      sweepUp: { clicked: "SELL_LIMIT", offset: SCENARIO_GAP, move: "through" },
    };
    const s = map[kind];
    if (!s) return;
    S.lastScenario = s;
    placeOrder({ clicked: s.clicked, price: S.price + s.offset, move: s.move });
  }

  function replayOpposite() {
    setFlipur(!S.flipurOn);
    const s = S.lastScenario || { clicked: "BUY_LIMIT", offset: -SCENARIO_GAP, move: "through" };
    placeOrder({ clicked: s.clicked, price: S.price + s.offset, distance: s.distance, move: s.move });
  }

  function setFlipur(onOff) {
    S.flipurOn = onOff;
    on.log?.(onOff ? "Flipur ON" : "Flipur OFF", onOff ? "Buy and Sell controls flipped" : "Orders placed exactly as clicked", onOff ? "flipped" : "");
  }

  function placeManual(clicked, price, distance = DEFAULT_DISTANCE) {
    const market = clicked.startsWith("MARKET");
    const offset = market ? 0 : snapTick(price) - S.price;
    const move = placeOrder({ clicked, price, distance, move: "through" });
    S.lastScenario = { clicked, offset, distance, move };
  }

  function reset() {
    S.queue = [];
    clearLines();
    S.order = null;
    S.lastScenario = null;
    seed();
    on.log?.("Chart reset", "Demo balance restored");
  }

  seed();
  S.timer = setInterval(tick, TICK_MS);

  return {
    setFlipur,
    runScenario,
    replayOpposite,
    placeManual,
    cancelOrder,
    reset,
    fit: () => chart.timeScale().fitContent(),
    priceAtY: (y) => {
      const p = series.coordinateToPrice(y);
      return p == null || Number.isNaN(p) ? null : snapTick(p);
    },
    currentPrice: () => S.price,
    destroy() {
      clearInterval(S.timer);
      chart.remove();
    },
  };
}
