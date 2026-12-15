/**
 * Merges boot-time local kb/ entries with a live JSON feed from the website
 * (public/chat-kb.json, deployed with every web update).
 */

function faqEntry(question, answer, source = "live-faq") {
  const body = `Question: ${question}\nAnswer: ${answer}`;
  return { source, body, faq: true, weight: 4 };
}

function factEntry(fact, source = "live-fact") {
  return {
    source: `${source}:${fact.id || "fact"}`,
    body: String(fact.body || "").trim(),
    faq: false,
    weight: 2,
  };
}

/** Convert chat-kb.json payload → knowledge entries. */
export function entriesFromLivePayload(payload) {
  const out = [];
  for (const f of payload?.faqs || []) {
    if (f?.question && f?.answer) out.push(faqEntry(f.question, f.answer));
  }
  for (const fact of payload?.facts || []) {
    if (fact?.body) out.push(factEntry(fact));
  }
  return out;
}

/**
 * Prefer live FAQs/facts, keep non-faq local prose (long knowledge base) as backup.
 */
export function mergeKnowledge(localEntries, liveEntries) {
  if (!liveEntries?.length) return localEntries;
  const localProse = (localEntries || []).filter((e) => !e.faq);
  return [...liveEntries, ...localProse];
}

export function createLiveKnowledge({ localEntries, liveUrl, ttlMs = 60_000 }) {
  let entries = localEntries;
  let updatedAt = null;
  let lastAttempt = 0;
  let inFlight = null;

  async function refresh(force = false) {
    if (!liveUrl) return entries;
    const now = Date.now();
    if (!force && now - lastAttempt < ttlMs) return entries;
    if (inFlight) return inFlight;

    inFlight = (async () => {
      lastAttempt = Date.now();
      try {
        const r = await fetch(liveUrl, {
          headers: { Accept: "application/json" },
          signal: AbortSignal.timeout(8_000),
        });
        if (!r.ok) throw new Error(`live KB HTTP ${r.status}`);
        const payload = await r.json();
        const live = entriesFromLivePayload(payload);
        if (live.length) {
          entries = mergeKnowledge(localEntries, live);
          updatedAt = payload.updatedAt || new Date().toISOString();
          console.log(`Live KB refreshed: ${live.length} entries (updatedAt=${updatedAt})`);
        }
      } catch (err) {
        console.warn("Live KB refresh failed; using cached/local:", err.message);
      } finally {
        inFlight = null;
      }
      return entries;
    })();

    return inFlight;
  }

  return {
    async getEntries() {
      return refresh(false);
    },
    async forceRefresh() {
      return refresh(true);
    },
    snapshot() {
      return { chunks: entries.length, updatedAt, liveUrl: liveUrl || null };
    },
  };
}
