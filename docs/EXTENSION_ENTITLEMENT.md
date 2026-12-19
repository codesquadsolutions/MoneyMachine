# Extension Pro entitlement

Paid Flipur Pro unlocks by **Google email match** against Dodo `payment_records` / CRM — not by pasting a license key.

## Phase 1 — API (Flipur VPS)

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

### CORS for the Chrome extension

By default the API allows only the live CWS id (`fogehichjcaodeemoeiojkkihnbbonci`) via `CHROME_EXTENSION_IDS`.

```bash
# production (optional — this id is already the code default)
CHROME_EXTENSION_IDS=fogehichjcaodeemoeiojkkihnbbonci

# local unpacked testing ONLY (any chrome-extension://) — refused in production
# ALLOW_CHROME_EXTENSION_CORS=1
```

If you previously set `ALLOW_CHROME_EXTENSION_CORS=1` on the VPS, remove it (production refuses to start with it). Prefer listing unpacked ids in `CHROME_EXTENSION_IDS`.

## Phase 2 — Extension + site handoff

Canonical extension source: `Desktop/Flipur new/FLIPUR` (package with `package-extension.ps1` → `dist/flipur-3.3.0.zip`).

Live extension id: `fogehichjcaodeemoeiojkkihnbbonci` (`VITE_FLIPUR_EXTENSION_ID`).

### Flow

1. User pays at flipur.trade (same Google email they will use to activate).
2. Checkout success → **Activate Pro with Google** → `/extension/activate`.
3. Page signs in with Firebase Google and `chrome.runtime.sendMessage(extensionId, { type: 'flipur-pro-activate', idToken, refreshToken, email })`.
4. Extension service worker calls `POST /api/entitlement/claim`, stores Pro locally (`license.source = 'entitlement'`).
5. Popup shows **Pro** / signed-in email. Remove frees the API device slot.
6. `FLT-` trial paste and Dodo/Whop key paste remain under **Have a trial code or Whop / license key?**

### Extension load (dev)

1. `chrome://extensions` → Load unpacked → `Flipur new/FLIPUR`.
2. Confirm API allows your unpacked id via `CHROME_EXTENSION_IDS=…` (or local-only `ALLOW_CHROME_EXTENSION_CORS=1`).
3. Open popup → **Activate Pro with Google** (or visit https://flipur.trade/extension/activate).

### Store package

```powershell
cd "$env:USERPROFILE\OneDrive\Desktop\Flipur new"
powershell -ExecutionPolicy Bypass -File .\package-extension.ps1
```

Upload `dist\flipur-3.3.0.zip`. Update CWS privacy text: host permission for `api.flipur.trade` + Google token refresh; authentication via Google on flipur.trade.

## Deploy API

```bash
cd /var/www/flipur && git pull && git log --oneline -2
# prefer CHROME_EXTENSION_IDS=fogehichjcaodeemoeiojkkihnbbonci; remove ALLOW_CHROME_EXTENSION_CORS=1 if set
cd /root && docker compose up -d --force-recreate flipur-api
sleep 10
docker compose logs --tail=30 flipur-api
curl -sS https://api.flipur.trade/health
curl -sS https://api.flipur.trade/api/entitlement
```

`entitlement_devices` is created on API start via `migrate()`.

## Deploy website

Rebuild/redeploy `apps/web` so `/extension/activate` and updated checkout success copy are live (Firebase Hosting).
