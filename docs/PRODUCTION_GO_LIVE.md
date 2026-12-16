# Flipur production golden path

**Architecture:** Firebase Hosting (web + admin, project **`flipur-trade`**) + **VPS Docker Compose Express/Postgres** (`flipur-api`) + Dodo.  
Cloud Functions are **not** part of the live billing path. See [ARCHITECTURE.md](./ARCHITECTURE.md).

Practicing before Live Dodo? Use [LAUNCH_TRACK_A_AND_SANDBOX_B.md](./LAUNCH_TRACK_A_AND_SANDBOX_B.md).  
Operator checklist: [OPERATOR_SMOKE_CHECKLIST.md](./OPERATOR_SMOKE_CHECKLIST.md).

Code changes alone do not deploy the API — update the VPS separately ([VPS_API.md](./VPS_API.md)).

---

## 1. Deploy frontends (Firebase Hosting)

Project: **`flipur-trade`**.

```bash
# from repo root
npm run deploy:web
npm run deploy:admin
```

- Web: `apps/web/dist` → hosting target `web` → https://flipur.trade  
- Admin: `apps/admin/dist` → hosting target `admin` → https://admin.flipur.trade  

Production build should include:

```env
VITE_API_BASE=https://api.flipur.trade
VITE_DODO_CUSTOMER_PORTAL_URL=https://customer.dodopayments.com
# admin:
VITE_AFFILIATE_ADMIN_URL=https://api.flipur.trade/api/affiliate-admin
VITE_ADMIN_EMAIL=admin@flipur.trade
```

Admin auth is **Firebase Email/Password** for `admin@flipur.trade`; API calls use the Firebase ID token (not a baked `VITE_ADMIN_PASSWORD`).

---

## 2. Dodo secrets (VPS `/var/www/flipur/api/.env`)

```bash
nano /var/www/flipur/api/.env
```

| Variable | Purpose |
|----------|---------|
| `DODO_PAYMENTS_API_KEY` | Live or test bearer key |
| `DODO_PAYMENTS_WEBHOOK_KEY` | Webhook signing secret |
| `DODO_FLIPUR_PRODUCT_ID_MONTHLY` | Live/test `pdt_…` |
| `DODO_FLIPUR_PRODUCT_ID_YEARLY` | Live/test `pdt_…` |
| `DODO_PAYMENTS_ENVIRONMENT` | `live_mode` or `test_mode` |
| `FLIPUR_SITE_ORIGIN` | `https://flipur.trade` |
| `FIREBASE_WEB_API_KEY` | Same as web `VITE_FIREBASE_API_KEY` (trial + admin token verify) |
| `ADMIN_EMAIL` | `admin@flipur.trade` |
| `JWT_SECRET` | Strong unique 24+ chars (affiliate JWTs; required in production) |
| `NODE_ENV` | `production` |

Then:

```bash
cd /var/www/flipur && git pull
cd /root && docker compose up -d --force-recreate flipur-api
sleep 12
curl -sS https://api.flipur.trade/health
```

**Webhook URL (Dodo dashboard):**

`https://api.flipur.trade/api/webhooks/dodo`

Events: `payment.succeeded`, `subscription.active`, `subscription.renewed`, `refund.succeeded`

---

## 3. Golden path (test then live)

1. Open https://flipur.trade/ → Add to Chrome (Web Store).
2. Complete free flips in the extension (extension repo).
3. Visit `/pricing` → checkout with matching email (test card in `test_mode` first).
4. Land on `/checkout/success` → activate Pro in the extension.
5. Optional affiliate: `/?ref=CODE` → pricing → webhook → conversion in admin `/affiliate-master`.

---

## 4. Extension entitlement

Marketing assumes paywall before flip 6. Confirm the extension validates the Dodo subscription (license key, API, or your backend) — **outside this repo**.

---

## 5. Quick ops cheat sheet

| Task | Command |
|------|---------|
| Redeploy site | `npm run deploy:web` |
| Redeploy admin | `npm run deploy:admin` |
| API logs | `cd /root && docker compose logs --tail=100 flipur-api` |
| Recreate API | `cd /root && docker compose up -d --force-recreate flipur-api` |
| Health | `curl -sS https://api.flipur.trade/health` |
| Prod smoke | `npm run smoke:prod` |
| Webhook guide | [STEP3_WEBHOOK.md](./STEP3_WEBHOOK.md) |
| Full VPS | [VPS_API.md](./VPS_API.md) |
