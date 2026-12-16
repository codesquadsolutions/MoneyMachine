/**
 * Lightweight production HTTP smoke checks (no auth, no payments).
 *   node scripts/smoke-prod.mjs
 *   npm run smoke:prod
 */
const checks = [
  { name: "site home", url: "https://flipur.trade/", expect: 200 },
  { name: "pricing", url: "https://flipur.trade/pricing", expect: 200 },
  { name: "demo", url: "https://flipur.trade/demo", expect: 200 },
  { name: "billing", url: "https://flipur.trade/billing", expect: 200 },
  { name: "chat-kb", url: "https://flipur.trade/chat-kb.json", expect: 200, jsonKeys: ["faqs", "facts"] },
  { name: "demo voice", url: "https://flipur.trade/demo-voice/order-filled.mp3", expect: 200 },
  { name: "api health", url: "https://api.flipur.trade/health", expect: 200, jsonKeys: ["ok"] },
  { name: "admin host", url: "https://admin.flipur.trade/", expect: 200 },
];

let failed = 0;

for (const check of checks) {
  try {
    const res = await fetch(check.url, { redirect: "follow" });
    const okStatus = res.status === check.expect;
    let okBody = true;
    let detail = `HTTP ${res.status}`;
    if (check.jsonKeys) {
      const json = await res.json();
      okBody = check.jsonKeys.every((k) => json != null && Object.hasOwn(json, k));
      if (check.name === "api health" && json?.ok !== true) okBody = false;
      detail += okBody ? " json ok" : " missing json keys";
    }
    const pass = okStatus && okBody;
    console.log(`${pass ? "PASS" : "FAIL"}  ${check.name}  ${detail}`);
    if (!pass) failed += 1;
  } catch (err) {
    console.log(`FAIL  ${check.name}  ${err.message || err}`);
    failed += 1;
  }
}

if (failed) {
  console.error(`\n${failed} check(s) failed.`);
  process.exit(1);
}
console.log("\nAll smoke checks passed.");
