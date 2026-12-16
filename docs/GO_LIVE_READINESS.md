# Flipur launch readiness

Last updated: **16 Dec 2026** — stack is **Firebase Hosting (`flipur-trade`) + VPS Docker Compose Express/Postgres** (not Cloud Functions / not pm2).  
See [ARCHITECTURE.md](./ARCHITECTURE.md), [VPS_API.md](./VPS_API.md), and the operator checklist [OPERATOR_SMOKE_CHECKLIST.md](./OPERATOR_SMOKE_CHECKLIST.md).

## URLs

| Item | URL |
|------|-----|
| Public | https://flipur.trade |
| Hosting fallback | https://flipur-trade.web.app |
| Admin | https://admin.flipur.trade (fallback https://flipur-trade-admin.web.app) |
| API | https://api.flipur.trade |
| API health | https://api.flipur.trade/health |
| Dodo webhook | `https://api.flipur.trade/api/webhooks/dodo` |

Firebase project: **`flipur-trade`** (`.firebaserc`). Admin Firebase Auth email: **`admin@flipur.trade`**.

Holiday Market Edge (`XMAS50`) UI/KB is live until **27 Dec 2026, 13:00 IST**.

---

## Readiness scorecard (16 Dec 2026)

| Area | Status | ~% |
|------|--------|-----|
| Marketing site | Live — holiday, demo/voice, chat-KB, security headers, billing portal CTA | **95%** |
| Custom domain + SSL | Live | **90%** |
| API + Postgres | Docker `flipur-api`; health OK | **95%** |
| Admin UI + Firebase auth | Live; CRM/Affiliates loading production data | **95%** |
| Dodo checkout + webhooks | Implemented; **operator must confirm Live dashboard** | **85%** |
| Chrome extension Pro | Outside this repo — operator pay→Pro smoke | **operator** |
| Affiliate funnel | Live in admin | **85%** |
| Docs / ops alignment | This file + smoke checklist | **90%** |
| Automated smoke | `npm run smoke:prod` (HTTP checks) | **40%** |
| Auth / secrets hygiene | No client-baked admin password; rotate JWT / scrub history optional | **75%** |

| Milestone | ~% |
|-----------|-----|
| **Public marketing** | **~95%** |
| **Internal ops (admin/CRM)** | **~95%** |
| **Pay → Pro golden path** | **~85%** until Live smoke |
| **Clean ops / security launch** | **~80–90%** |

---

## Split: agent vs you

**Agent / repo (done or doable in code):** hosting deploy, admin Firebase-token auth, security headers, chat-KB sync, docs, `smoke:prod`, empty-state copy.

**You (operator):** Dodo Live webhook + keys, one Live checkout → extension Pro, optional mailbox for `admin@flipur.trade`, optional git-history scrub. Follow [OPERATOR_SMOKE_CHECKLIST.md](./OPERATOR_SMOKE_CHECKLIST.md).

---

## Repo / deploy

| Item | Location |
|------|----------|
| API env on VPS | `/var/www/flipur/api/.env` |
| API template | `api/.env.example` |
| Web/admin API base | `VITE_API_BASE=https://api.flipur.trade` |
| Admin email | `VITE_ADMIN_EMAIL` / `ADMIN_EMAIL` → `admin@flipur.trade` |
| Deploy web | `npm run deploy:web` |
| Deploy admin | `npm run deploy:admin` |
| Redeploy API | Hostinger terminal — see [VPS_API.md](./VPS_API.md) / `.cursor/rules/vps-deploy.mdc` |
| Prod smoke | `npm run smoke:prod` |
| Legacy Functions | `functions/` — **do not deploy** for Flipur billing |

Full golden path: [PRODUCTION_GO_LIVE.md](./PRODUCTION_GO_LIVE.md).
