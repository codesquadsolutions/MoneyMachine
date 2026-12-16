# Extension Pro entitlement (Phase 1)

Paid Flipur Pro is unlocked by **Google email match** against Dodo `payment_records` / CRM — not by pasting a license key.

## API (Flipur VPS)

Base: `https://api.flipur.trade`

All routes require:

```http
Authorization: Bearer <Firebase Google ID token>
```

| Method | Path | Purpose |
|--------|------|---------|
| `GET` or `POST` | `/api/entitlement` | `{ pro, email, subscriptionStatus, devicesUsed, activationsLimit, … }` |
| `POST` | `/api/entitlement/claim` | Body `{ deviceId, deviceName? }` — register this browser (max **2** devices) |
| `POST` | `/api/entitlement/release` | Body `{ deviceId }` — free a slot |

Smoke (no token → **401**, not 404):

```bash
curl -sS https://api.flipur.trade/api/entitlement
```

## CORS for the Chrome extension

If `ALLOWED_ORIGINS` is set on the VPS, either:

1. Add the exact origin: `chrome-extension://<EXTENSION_ID>`, **or**
2. Set `ALLOW_CHROME_EXTENSION_CORS=1` (any `chrome-extension://` origin).

```bash
# on VPS api/.env (Docker Compose env for flipur-api)
ALLOW_CHROME_EXTENSION_CORS=1
```

Then recreate the API container (see below).

## Extension flow (outside this repo)

1. User signs in with Google (same Firebase project as flipur.trade).
2. Call `GET /api/entitlement` with the ID token.
3. If `pro === true`, call `POST /api/entitlement/claim` with a stable `deviceId` (e.g. chrome.storage UUID).
4. Unlock Pro UI; on uninstall/sign-out optionally `release`.
5. Keep `FLT-` trial paste only for free trial; hide Dodo license paste for paid users.

Checkout email should match the Google account (Gmail dots/`+` are normalized server-side).

## Deploy

```bash
cd /var/www/flipur && git pull && git log --oneline -2
# ensure ALLOW_CHROME_EXTENSION_CORS=1 (or chrome-extension://… in ALLOWED_ORIGINS) in api env
cd /root && docker compose up -d --force-recreate flipur-api
sleep 10
docker compose logs --tail=30 flipur-api
curl -sS https://api.flipur.trade/health
curl -sS https://api.flipur.trade/api/entitlement
```

`entitlement_devices` is created on API start via `migrate()`.
