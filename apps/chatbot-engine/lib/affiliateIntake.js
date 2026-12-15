/**
 * Friendly multi-turn affiliate interest intake → POST /api/affiliate/interest
 */

const CHANNEL_KEYS = ["instagram", "youtube", "snapchat", "linkedin", "discord", "telegram"];

const CANCEL_RE = /^(cancel|stop|never\s*mind|nevermind|quit|exit|no thanks|forget it)\b/i;
const SKIP_RE = /^(skip|none|no|n\/a|na|pass|-)\s*$/i;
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
  return 'Love that you want to partner with Flipur. We will take it one step at a time — what is your first name (or full name)? (Say "cancel" anytime.)';
}

function normalizeEmail(raw) {
  const email = String(raw || "")
    .trim()
    .toLowerCase()
    .slice(0, 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "";
  return email;
}

function assignChannel(text, data) {
  const t = String(text || "").trim().slice(0, 200);
  if (!t) return { ok: false, error: "Got it — just drop one link or @handle so we know where you create." };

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
  if (t.startsWith("@") || /^https?:\/\//i.test(t) || /^[a-z0-9._-]{2,40}$/i.test(t)) {
    data.instagram = t;
    return { ok: true };
  }
  return {
    ok: false,
    error: "Any Instagram, YouTube, Snapchat, LinkedIn, Discord, or Telegram handle/link works.",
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
      reply: "No worries — paused. Whenever you are ready, say you want to become an affiliate again.",
    };
  }

  const { step, data } = session.affiliate;

  if (step === "name") {
    const name = text.slice(0, 120);
    if (name.length < 2) {
      return { handled: true, reply: "Just your name is fine — a couple characters at least." };
    }
    data.displayName = name;
    session.affiliate.step = "email";
    return { handled: true, reply: `Nice to meet you, ${name.split(/\s+/)[0]}. What email should our team use?` };
  }

  if (step === "email") {
    const email = normalizeEmail(text);
    if (!email) {
      return { handled: true, reply: "Hmm, that email looks off — mind sending it again?" };
    }
    data.email = email;
    session.affiliate.step = "channel";
    return {
      handled: true,
      reply: "Perfect. Where do you create? Drop one channel — Instagram, YouTube, Snapchat, LinkedIn, Discord, or Telegram.",
    };
  }

  if (step === "channel") {
    const assigned = assignChannel(text, data);
    if (!assigned.ok) return { handled: true, reply: assigned.error };
    session.affiliate.step = "more_channels";
    return {
      handled: true,
      reply: 'Awesome. Another channel if you like, or just say "done".',
    };
  }

  if (step === "more_channels") {
    if (/^(done|next|continue|ok|okay|that'?s all|thats all)\s*$/i.test(text)) {
      session.affiliate.step = "note";
      return {
        handled: true,
        reply: 'Anything else our team should know (audience, niche)? Or say "skip".',
      };
    }
    const assigned = assignChannel(text, data);
    if (!assigned.ok) return { handled: true, reply: assigned.error };
    return {
      handled: true,
      reply: 'Logged. Another one, or "done"?',
    };
  }

  if (step === "note") {
    if (!SKIP_RE.test(text)) data.note = text.slice(0, 2000);
    if (!hasChannel(data)) {
      session.affiliate.step = "channel";
      return {
        handled: true,
        reply: "We still need one social channel — a handle or link is enough.",
      };
    }
    session.affiliate.step = "confirm";
    return {
      handled: true,
      reply: `Quick check before I send this to the team:\n${summary(data)}\n\nReply YES to send, or NO to stop.`,
    };
  }

  if (step === "confirm") {
    if (/^(no|n|cancel)\b/i.test(text)) {
      session.affiliate = null;
      return {
        handled: true,
        reply: "Okay, not sent. Happy to restart whenever you want.",
      };
    }
    if (!/^(yes|y|confirm|submit|ok|okay)\b/i.test(text)) {
      return { handled: true, reply: "Just YES to send it, or NO to cancel." };
    }
    try {
      const result = await postInterest(apiBase, data);
      session.affiliate = null;
      if (result.alreadySubmitted) {
        return {
          handled: true,
          reply: "Looks like we already have your interest on file — the team will follow up by email.",
        };
      }
      return {
        handled: true,
        reply:
          "You are in — our team will review and email you. Meanwhile, you can try Flipur free at https://flipur.trade if you have not already.",
      };
    } catch (err) {
      session.affiliate = null;
      return {
        handled: true,
        reply: `I could not send that just now. Easiest path: https://flipur.trade/affiliate/register or email support@flipur.trade .`,
      };
    }
  }

  session.affiliate = null;
  return { handled: false };
}
