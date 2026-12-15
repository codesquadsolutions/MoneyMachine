/**
 * Multi-turn affiliate interest intake. Submits to the same public API as
 * https://flipur.trade/affiliate/register → POST /api/affiliate/interest
 * (creates affiliate_leads visible in the admin CRM).
 */

const CHANNEL_KEYS = ["instagram", "youtube", "snapchat", "linkedin", "discord", "telegram"];

const CANCEL_RE = /^(cancel|stop|never\s*mind|nevermind|quit|exit|no thanks|forget it)\b/i;
const SKIP_RE = /^(skip|none|no|n\/a|na|pass|-)\s*$/i;
/** Start intake only on apply/join intent — not on “what is the affiliate program?” FAQ. */
const AFFILIATE_INTENT_RES = [
  /\b(want|would like|like)\s+to\s+(be|become|join|apply|sign\s*up|register).{0,40}(affiliat\w*|partner)\b/i,
  /\b(become|join|apply|sign\s*up|register)\s+(as\s+)?(an?\s+)?(affiliat\w*|partner)\b/i,
  /\bpartner\s+with\s+flipur\b/i,
  /\bpromote\s+flipur\b/i,
  /\baffiliat\w*\s+(application|signup|sign[\s-]*up|register|interest)\b/i,
];

export function wantsAffiliateIntake(message) {
  const text = String(message || "");
  return AFFILIATE_INTENT_RES.some((re) => re.test(text));
}

export function isAffiliateActive(session) {
  return Boolean(session?.affiliate?.step);
}

function emptyData() {
  return {
    displayName: "",
    email: "",
    instagram: "",
    youtube: "",
    snapchat: "",
    linkedin: "",
    discord: "",
    telegram: "",
    note: "",
  };
}

export function startAffiliateIntake(session) {
  session.affiliate = { step: "name", data: emptyData() };
  return [
    "Happy to help you apply as a Flipur affiliate. We onboard partners personally — same process as https://flipur.trade/affiliate/register .",
    "What is your full name?",
    '(Say "cancel" anytime to stop.)',
  ].join(" ");
}

function normalizeEmail(raw) {
  const email = String(raw || "")
    .trim()
    .toLowerCase()
    .slice(0, 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "";
  return email;
}

/** Guess which channel a free-text reply belongs to. */
function assignChannel(text, data) {
  const t = String(text || "").trim().slice(0, 200);
  if (!t) return { ok: false, error: "Please share at least one channel link or handle." };

  const lower = t.toLowerCase();
  if (/instagram|insta|\big\b|instagram\.com/.test(lower)) {
    data.instagram = t;
    return { ok: true };
  }
  if (/youtube|youtu\.be|yt\b/.test(lower)) {
    data.youtube = t;
    return { ok: true };
  }
  if (/snapchat|snap\b/.test(lower)) {
    data.snapchat = t;
    return { ok: true };
  }
  if (/linkedin|linked\.in/.test(lower)) {
    data.linkedin = t;
    return { ok: true };
  }
  if (/discord/.test(lower)) {
    data.discord = t;
    return { ok: true };
  }
  if (/telegram|t\.me\b/.test(lower)) {
    data.telegram = t;
    return { ok: true };
  }
  // Default: treat bare @handles / URLs as Instagram-style contact
  if (t.startsWith("@") || /^https?:\/\//i.test(t) || /^[a-z0-9._-]{2,40}$/i.test(t)) {
    data.instagram = t;
    return { ok: true };
  }
  return {
    ok: false,
    error:
      "Please share Instagram, YouTube, Snapchat, LinkedIn, Discord, or Telegram (handle or URL). At least one is required.",
  };
}

function hasChannel(data) {
  return CHANNEL_KEYS.some((k) => data[k]);
}

function summary(data) {
  const channels = CHANNEL_KEYS.filter((k) => data[k]).map((k) => `${k}: ${data[k]}`);
  const lines = [`Name: ${data.displayName}`, `Email: ${data.email}`, ...channels];
  if (data.note) lines.push(`Note: ${data.note}`);
  return lines.join(" · ");
}

async function postInterest(apiBase, data) {
  const base = String(apiBase || "https://api.flipur.trade").replace(/\/$/, "");
  const r = await fetch(`${base}/api/affiliate/interest`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      displayName: data.displayName,
      email: data.email,
      instagram: data.instagram,
      youtube: data.youtube,
      snapchat: data.snapchat,
      linkedin: data.linkedin,
      discord: data.discord,
      telegram: data.telegram,
      note: data.note ? `${data.note} [via chatbot]` : "[via chatbot]",
    }),
    signal: AbortSignal.timeout(15_000),
  });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) {
    const err = new Error(body?.error || `Affiliate submit failed (${r.status})`);
    err.status = r.status;
    throw err;
  }
  return body;
}

/**
 * Handle one user message while affiliate intake is active (or starting).
 * Returns { handled: true, reply } or { handled: false }.
 */
export async function handleAffiliateTurn(session, message, { apiBase } = {}) {
  const text = String(message || "").trim();

  if (!session.affiliate?.step) {
    if (!wantsAffiliateIntake(text)) return { handled: false };
    return { handled: true, reply: startAffiliateIntake(session) };
  }

  if (CANCEL_RE.test(text)) {
    session.affiliate = null;
    return {
      handled: true,
      reply:
        "Okay — affiliate application cancelled. You can apply anytime at https://flipur.trade/affiliate/register , or ask me anything else about Flipur.",
    };
  }

  const { step, data } = session.affiliate;

  if (step === "name") {
    const name = text.slice(0, 120);
    if (name.length < 2) {
      return { handled: true, reply: "Please send your full name (at least 2 characters)." };
    }
    data.displayName = name;
    session.affiliate.step = "email";
    return { handled: true, reply: `Thanks, ${name}. What email should we use to reach you?` };
  }

  if (step === "email") {
    const email = normalizeEmail(text);
    if (!email) {
      return { handled: true, reply: "That does not look like an email. Please send a valid email address." };
    }
    data.email = email;
    session.affiliate.step = "channel";
    return {
      handled: true,
      reply:
        "Share at least one channel: Instagram, YouTube, Snapchat, LinkedIn, Discord, or Telegram (handle or URL).",
    };
  }

  if (step === "channel") {
    const assigned = assignChannel(text, data);
    if (!assigned.ok) return { handled: true, reply: assigned.error };
    session.affiliate.step = "more_channels";
    return {
      handled: true,
      reply:
        'Got it. Send another channel if you want, or reply "done" to continue. (Optional note comes next.)',
    };
  }

  if (step === "more_channels") {
    if (/^(done|next|continue|ok|okay|that'?s all|thats all)\s*$/i.test(text)) {
      session.affiliate.step = "note";
      return {
        handled: true,
        reply: 'Anything else we should know (audience, niche)? Or reply "skip".',
      };
    }
    const assigned = assignChannel(text, data);
    if (!assigned.ok) return { handled: true, reply: assigned.error };
    return {
      handled: true,
      reply: 'Added. Another channel, or reply "done" to continue.',
    };
  }

  if (step === "note") {
    if (!SKIP_RE.test(text)) data.note = text.slice(0, 2000);
    if (!hasChannel(data)) {
      session.affiliate.step = "channel";
      return {
        handled: true,
        reply: "We still need at least one social channel. Please send Instagram, YouTube, Snapchat, LinkedIn, Discord, or Telegram.",
      };
    }
    session.affiliate.step = "confirm";
    return {
      handled: true,
      reply: `Please confirm I will send this to our team:\n${summary(data)}\n\nReply YES to submit, or NO to cancel.`,
    };
  }

  if (step === "confirm") {
    if (/^(no|n|cancel)\b/i.test(text)) {
      session.affiliate = null;
      return {
        handled: true,
        reply: "Not submitted. You can restart anytime by saying you want to become an affiliate.",
      };
    }
    if (!/^(yes|y|confirm|submit|ok|okay)\b/i.test(text)) {
      return { handled: true, reply: 'Reply YES to submit your affiliate interest, or NO to cancel.' };
    }
    try {
      const result = await postInterest(apiBase, data);
      session.affiliate = null;
      if (result.alreadySubmitted) {
        return {
          handled: true,
          reply:
            "We already have an open affiliate application for that email. Our team will follow up. Meanwhile, try Flipur free on https://flipur.trade .",
        };
      }
      return {
        handled: true,
        reply:
          "Thanks — your affiliate interest is with our team. We will review your channels and email you. While you wait, you can try Flipur free for 24 hours on https://flipur.trade , or see Pro at https://flipur.trade/pricing .",
      };
    } catch (err) {
      session.affiliate = null;
      return {
        handled: true,
        reply: `I could not submit that right now (${err.message || "error"}). Please use https://flipur.trade/affiliate/register or email support@flipur.trade .`,
      };
    }
  }

  session.affiliate = null;
  return { handled: false };
}
