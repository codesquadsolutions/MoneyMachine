/*!
 * Chat Widget SDK — vanilla JS, zero dependencies, ~8 KB.
 *
 * Embed:
 *   <script src="https://YOUR-APP.vercel.app/widget/sdk.js"
 *           data-bot-id="00000000-0000-0000-0000-000000000000" defer></script>
 *
 * Optional attributes:
 *   data-position="right|left"   data-color="#4f46e5"   data-title="Support"
 *   data-greeting="Hi there!"    data-api-base="https://other-host"
 *   data-on-color="#031a12"      text/icon colour used on top of data-color (default #fff)
 *   data-powered-by="QFA"        "Powered by ..." label shown in the panel footer (default QFA)
 *   data-disclaimer="..."        overrides the AI disclaimer line under the input
 *
 * Optional JS API:  window.ChatWidget.open() / .close() / .toggle()
 *
 * Design notes
 *  - Rendered inside a Shadow DOM: the host page's CSS can't break the widget
 *    and the widget's CSS can't leak into the host page.
 *  - Styling uses Tailwind's design tokens (slate scale, rounded-2xl, shadow-2xl)
 *    written out as plain CSS. Shipping the Tailwind runtime/CDN to third-party
 *    sites would add ~300 KB and global style side effects; this is the same look
 *    at a fraction of the weight.
 *  - Message text is built with createTextNode / safe <a> nodes (never innerHTML),
 *    so model output can't inject markup. http(s) URLs become clickable links.
 */
(function () {
  "use strict";
  // Bump when the SDK changes so a new script can replace a stale in-memory widget.
  var WIDGET_VERSION = "2026-12-19-starter-chips";
  if (window.__chatWidgetLoaded === WIDGET_VERSION) return;
  if (window.__chatWidgetLoaded) {
    var stale = document.getElementById("chat-widget-host");
    if (stale && stale.parentNode) stale.parentNode.removeChild(stale);
  }
  window.__chatWidgetLoaded = WIDGET_VERSION;

  var script = document.currentScript || document.querySelector("script[data-bot-id]");
  if (!script) return;
  var botId = script.getAttribute("data-bot-id");
  if (!botId) return console.error("[ChatWidget] missing data-bot-id attribute");

  var apiBase = (script.getAttribute("data-api-base") || new URL(script.src, location.href).origin).replace(/\/$/, "");
  var endpoint = apiBase + "/api/v1/chat/" + encodeURIComponent(botId);
  var position = script.getAttribute("data-position") === "left" ? "left" : "right";

  // ---------------------------------------------------------------- storage --
  // Wrapped in try/catch: Safari private mode & blocked-cookie setups throw.
  function store(kind) {
    return {
      get: function (k) { try { return window[kind].getItem(k); } catch (e) { return null; } },
      set: function (k, v) { try { window[kind].setItem(k, v); } catch (e) { /* ignore */ } },
    };
  }
  var local = store("localStorage");
  var session = store("sessionStorage");

  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
      var r = (Math.random() * 16) | 0;
      return (c === "x" ? r : (r & 3) | 8).toString(16);
    });
  }

  var sessionKey = "cw_session_" + botId;
  var sessionId = local.get(sessionKey);
  if (!sessionId) { sessionId = uuid(); local.set(sessionKey, sessionId); }

  var historyKey = "cw_history_" + botId;
  var history = [];
  try { history = JSON.parse(session.get(historyKey) || "[]"); } catch (e) { history = []; }

  // ----------------------------------------------------------------- styles --
  var CSS = "\
:host{all:initial}\
*,*::before,*::after{box-sizing:border-box}\
.root{--accent:#4f46e5;--on:#fff;position:fixed;bottom:20px;z-index:2147483000;\
font:14px/1.5 ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;color:#0f172a}\
.root.right{right:20px}.root.left{left:20px}\
button{font:inherit;cursor:pointer;border:0;background:none;color:inherit}\
.launcher{width:56px;height:56px;border-radius:9999px;background:var(--accent);color:var(--on);display:grid;place-items:center;\
box-shadow:0 10px 25px -5px rgba(15,23,42,.35);transition:transform .15s ease}\
.launcher:hover{transform:scale(1.06)}\
.launcher:focus-visible,.send:focus-visible,.close:focus-visible{outline:2px solid #0f172a;outline-offset:2px}\
.launcher svg{width:26px;height:26px}\
.panel{position:absolute;bottom:72px;width:380px;max-width:calc(100vw - 40px);height:min(600px,calc(100vh - 110px));\
display:flex;flex-direction:column;background:#fff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;\
box-shadow:0 25px 50px -12px rgba(15,23,42,.3);opacity:0;transform:translateY(8px);visibility:hidden;\
transition:opacity .18s ease,transform .18s ease,visibility .18s}\
.right .panel{right:0}.left .panel{left:0}\
.root.open .panel{opacity:1;transform:none;visibility:visible}\
.head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:14px 16px;background:var(--accent);color:var(--on)}\
.title{font-weight:600;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\
.sub{font-size:12px;opacity:.85}\
.close{width:32px;height:32px;border-radius:8px;display:grid;place-items:center;color:var(--on)}\
.close:hover{background:rgba(127,127,127,.22)}\
.msgs{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px;background:#f8fafc;scroll-behavior:smooth}\
.m{max-width:82%;padding:9px 13px;border-radius:16px;white-space:pre-wrap;overflow-wrap:anywhere}\
.m.bot{align-self:flex-start;background:#fff;border:1px solid #e2e8f0;border-bottom-left-radius:4px}\
.m.user{align-self:flex-end;background:var(--accent);color:var(--on);border-bottom-right-radius:4px}\
.m.err{align-self:center;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;font-size:13px}\
.m a{color:#0b6e4f;text-decoration:underline!important;text-underline-offset:2px;font-weight:700;cursor:pointer}\
.m.bot a{color:#0b6e4f}\
.m.user a{color:var(--on);text-decoration:underline!important}\
.m.err a{color:#991b1b}\
.typing{display:flex;gap:4px;padding:12px 14px}\
.typing i{width:6px;height:6px;border-radius:9999px;background:#94a3b8;animation:b 1.1s infinite ease-in-out}\
.typing i:nth-child(2){animation-delay:.15s}.typing i:nth-child(3){animation-delay:.3s}\
@keyframes b{0%,60%,100%{transform:translateY(0);opacity:.5}30%{transform:translateY(-4px);opacity:1}}\
.foot{display:flex;align-items:flex-end;gap:8px;padding:10px;border-top:1px solid #e2e8f0;background:#fff}\
textarea{flex:1;resize:none;border:1px solid #cbd5e1;border-radius:12px;padding:9px 12px;font:inherit;color:inherit;\
max-height:96px;outline:none;background:#fff}\
textarea:focus{border-color:var(--accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 22%,transparent)}\
.send{width:40px;height:40px;border-radius:12px;background:var(--accent);color:var(--on);display:grid;place-items:center;flex:none}\
.send:disabled{opacity:.45;cursor:not-allowed}\
.note{padding:0 12px 4px;background:#fff;font-size:11px;color:#64748b;text-align:center}\
.powered{padding:0 12px 10px;background:#fff;font-size:11px;color:#64748b;text-align:center;letter-spacing:.02em}\
.powered b{color:#0f172a;font-weight:700}\
.chips{display:flex;flex-wrap:wrap;gap:8px;padding:0 12px 10px;background:#fff}\
.chip{border:1px solid #cbd5e1;border-radius:9999px;padding:6px 12px;font-size:12px;font-weight:600;color:#0f172a;background:#f8fafc}\
.chip:hover{border-color:var(--accent);background:#fff}\
.chip:disabled{opacity:.45;cursor:not-allowed}\
.chip:focus-visible{outline:2px solid #0f172a;outline-offset:2px}\
@media (max-width:480px){.root{bottom:0}.root.right{right:0}.root.left{left:0}\
.launcher{margin:0 16px 16px auto;display:grid}.left .launcher{margin:0 auto 16px 16px}\
.panel{position:fixed;inset:0;width:100%;max-width:none;height:100%;border-radius:0;border:0}\
.root.open .launcher{display:none}}\
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}";

  var ICON_CHAT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
  var ICON_CLOSE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>';
  var ICON_SEND = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/></svg>';

  // ------------------------------------------------------------------- DOM --
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  var host = el("div");
  host.id = "chat-widget-host";
  var shadow = host.attachShadow({ mode: "open" });
  var style = el("style"); style.textContent = CSS;

  var root = el("div", "root " + position);
  var panel = el("div", "panel");
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Chat assistant");

  var head = el("div", "head");
  var headText = el("div");
  var titleEl = el("div", "title", script.getAttribute("data-title") || "Assistant");
  headText.appendChild(titleEl);
  headText.appendChild(el("div", "sub", "AI assistant"));
  var closeBtn = el("button", "close"); closeBtn.innerHTML = ICON_CLOSE; closeBtn.setAttribute("aria-label", "Close chat");
  head.appendChild(headText); head.appendChild(closeBtn);

  var msgs = el("div", "msgs");
  msgs.setAttribute("role", "log");
  msgs.setAttribute("aria-live", "polite");

  var foot = el("div", "foot");
  var input = el("textarea");
  input.rows = 1; input.placeholder = "Type your message…"; input.maxLength = 2000;
  input.setAttribute("aria-label", "Message");
  var sendBtn = el("button", "send"); sendBtn.innerHTML = ICON_SEND; sendBtn.setAttribute("aria-label", "Send message");
  foot.appendChild(input); foot.appendChild(sendBtn);

  var chips = el("div", "chips");
  chips.setAttribute("role", "group");
  chips.setAttribute("aria-label", "Suggested questions");
  var STARTERS = [
    { label: "What is Flipur?", q: "What is Flipur?" },
    { label: "How it works?", q: "How it works?" },
    { label: "Pricing", q: "Pricing" },
  ];
  STARTERS.forEach(function (item) {
    var chip = el("button", "chip", item.label);
    chip.type = "button";
    chip.addEventListener("click", function () { ask(item.q); });
    chips.appendChild(chip);
  });

  panel.appendChild(head); panel.appendChild(msgs); panel.appendChild(chips); panel.appendChild(foot);
  panel.appendChild(el("div", "note", script.getAttribute("data-disclaimer") || "Answers are AI-generated and may contain mistakes."));
  // "Powered by QFA" footer (label is configurable via data-powered-by; textContent only).
  var powered = el("div", "powered");
  powered.appendChild(document.createTextNode("Powered by "));
  powered.appendChild(el("b", "", script.getAttribute("data-powered-by") || "QFA"));
  panel.appendChild(powered);

  var launcher = el("button", "launcher"); launcher.innerHTML = ICON_CHAT;
  launcher.setAttribute("aria-label", "Open chat"); launcher.setAttribute("aria-expanded", "false");

  root.appendChild(panel); root.appendChild(launcher);
  shadow.appendChild(style); shadow.appendChild(root);

  // ----------------------------------------------------------------- state --
  var isOpen = false;
  var busy = false;
  var greeting = script.getAttribute("data-greeting") || "Hi! How can I help you today?";

  function scrollDown() { msgs.scrollTop = msgs.scrollHeight; }

  function stripMarkdown(text) {
    var raw = String(text == null ? "" : text);
    var urls = [];
    // Protect URLs before markdown cleanup (bold/italic must not eat "flipur" out of flipur.trade).
    var protectedText = raw.replace(/https?:\/\/[^\s<>"'）】\]]+/gi, function (url) {
      urls.push(url);
      return "\u00ABURL" + (urls.length - 1) + "\u00BB";
    });
    protectedText = protectedText
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, "$2")
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/__([^_]+)__/g, "$1")
      .replace(/\*([^*\n]+)\*/g, "$1")
      .replace(/_([^_\n]+)_/g, "$1")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/^#{1,6}\s+/gm, "")
      .replace(/^\s*[-*]\s+/gm, "• ");
    protectedText = protectedText.replace(/\u00ABURL(\d+)\u00BB/g, function (_, i) {
      return urls[Number(i)] || "";
    });
    // Repair truncated Flipur URLs from older model/shorten bugs.
    protectedText = protectedText
      .replace(/\bhttps?:\/\/flipur\.(?=\s|$)/gi, "https://flipur.trade")
      .replace(/(^|[\s(])\.trade\/([a-z0-9/-]*)/gi, "$1https://flipur.trade/$2")
      .replace(/(^|[\s(])trade\/(demo|pricing|trial|billing|faq|support)\b/gi, "$1https://flipur.trade/$2");
    return protectedText;
  }

  /** Turn http(s) URLs into safe <a> nodes; everything else stays as text nodes. */
  function fillWithLinks(node, text) {
    var raw = String(text == null ? "" : text);
    var re = /(https?:\/\/[^\s<>"']+)/g;
    var last = 0;
    var match;
    node.textContent = "";
    while ((match = re.exec(raw))) {
      if (match.index > last) {
        node.appendChild(document.createTextNode(raw.slice(last, match.index)));
      }
      var href = match[1].replace(/[.,;:!?)\]}]+$/g, "");
      var trailing = match[1].slice(href.length);
      if (/^https?:\/\//i.test(href)) {
        var a = document.createElement("a");
        a.href = href;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = href;
        node.appendChild(a);
      } else {
        node.appendChild(document.createTextNode(match[1]));
      }
      if (trailing) node.appendChild(document.createTextNode(trailing));
      last = match.index + match[1].length;
    }
    if (last < raw.length) node.appendChild(document.createTextNode(raw.slice(last)));
  }

  function addMessage(role, text, persist) {
    var clean = role === "bot" || role === "err" ? stripMarkdown(text) : text;
    var m = el("div", "m " + role);
    fillWithLinks(m, clean);
    msgs.appendChild(m);
    scrollDown();
    if (persist) {
      history.push({ role: role, text: clean });
      history = history.slice(-40);
      session.set(historyKey, JSON.stringify(history));
    }
    return m;
  }

  function showTyping() {
    var t = el("div", "m bot typing");
    t.setAttribute("aria-label", "Assistant is typing");
    t.appendChild(el("i")); t.appendChild(el("i")); t.appendChild(el("i"));
    msgs.appendChild(t); scrollDown();
    return t;
  }

  function setOpen(next) {
    isOpen = next;
    root.classList.toggle("open", next);
    launcher.innerHTML = next ? ICON_CLOSE : ICON_CHAT;
    launcher.setAttribute("aria-expanded", String(next));
    launcher.setAttribute("aria-label", next ? "Close chat" : "Open chat");
    if (next) setTimeout(function () { input.focus(); }, 60);
  }

  function setBusy(next) {
    busy = next;
    sendBtn.disabled = next;
    Array.prototype.forEach.call(chips.querySelectorAll(".chip"), function (chip) {
      chip.disabled = next;
    });
  }

  function ask(text) {
    if (!text || busy) return;
    input.value = text;
    send();
  }

  function humanPauseMs(replyText, startedAt) {
    // At least 200ms after send; a bit longer for longer replies (capped).
    var target = Math.min(2200, Math.max(200, String(replyText || "").length * 22));
    return Math.max(0, target - (Date.now() - startedAt));
  }

  function wait(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  async function send() {
    var text = input.value.trim();
    if (!text || busy) return;

    input.value = ""; autosize();
    addMessage("user", text, true);
    setBusy(true);
    var typing = showTyping();
    var startedAt = Date.now();

    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 35000);

    try {
      var res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, sessionId: sessionId }),
        signal: ctrl.signal,
      });
      var data = await res.json().catch(function () { return {}; });

      if (res.ok && data.reply) {
        await wait(humanPauseMs(data.reply, startedAt));
        typing.remove();
        addMessage("bot", data.reply, true);
      } else {
        await wait(humanPauseMs("", startedAt));
        typing.remove();
        if (res.status === 429) addMessage("err", data.error || "You're sending messages too quickly. Wait a moment and try again.");
        else addMessage("err", data.error || "Something went wrong. Please try again.");
      }
    } catch (e) {
      await wait(humanPauseMs("", startedAt));
      typing.remove();
      addMessage("err", e && e.name === "AbortError"
        ? "The assistant took too long to respond. Please try again."
        : "Can't reach the assistant. Check your connection and try again.");
    } finally {
      clearTimeout(timer);
      setBusy(false);
      input.focus();
    }
  }

  function autosize() {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 96) + "px";
  }

  // ---------------------------------------------------------------- events --
  launcher.addEventListener("click", function () { setOpen(!isOpen); });
  closeBtn.addEventListener("click", function () { setOpen(false); launcher.focus(); });
  sendBtn.addEventListener("click", send);
  input.addEventListener("input", autosize);
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); }
  });
  panel.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { setOpen(false); launcher.focus(); }
  });

  // ------------------------------------------------------------------ boot --
  // Fetch public config first. If the origin isn't allow-listed (or the bot is
  // disabled) the request fails and we silently render nothing on the host page.
  function mount() {
    document.body.appendChild(host);
    if (history.length) history.forEach(function (m) { addMessage(m.role, m.text, false); });
    else addMessage("bot", greeting, false);
  }

  fetch(endpoint, { method: "GET" })
    .then(function (r) { if (!r.ok) throw new Error("config " + r.status); return r.json(); })
    .then(function (cfg) {
      if (!script.getAttribute("data-title") && cfg.name) titleEl.textContent = cfg.name;
      if (!script.getAttribute("data-greeting") && cfg.welcomeMessage) greeting = cfg.welcomeMessage;
      var color = script.getAttribute("data-color") || cfg.themeColor;
      if (/^#[0-9a-f]{6}$/i.test(color || "")) root.style.setProperty("--accent", color);
      var onColor = script.getAttribute("data-on-color");
      if (/^#[0-9a-f]{6}$/i.test(onColor || "")) root.style.setProperty("--on", onColor);
      mount();
    })
    .catch(function (e) { console.warn("[ChatWidget] not loaded:", e.message); });

  window.ChatWidget = {
    open: function () { setOpen(true); },
    close: function () { setOpen(false); },
    toggle: function () { setOpen(!isOpen); },
  };
})();
