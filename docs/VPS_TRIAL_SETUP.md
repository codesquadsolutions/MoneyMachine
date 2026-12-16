# VPS: free-trial env (`TRIAL_SIGNING_KEY` + Firebase Admin)

Trial codes are issued by **Express** `POST /api/trial/start` (not Cloud Functions).
Google sign-in still uses Firebase Auth on the website; the API verifies the ID token.

## Prerequisites (on your PC)

Already prepared under `Desktop/Flipur new/` (keep offline, never commit):

| File | Purpose |
|------|---------|
| `TRIAL_SIGNING_KEY.private.txt` | ECDSA private key (base64) for `FLT-` codes |
| `flipur-trade-firebase-adminsdk.json` | Firebase Admin SDK service account |
| `VPS_TRIAL_ENV_SNIPPET.txt` | Ready-to-paste `.env` lines (includes both) |

## 0) Confirm API is up

```bash
curl -sS https://api.flipur.trade/health
docker ps --filter name=flipur-api
cd /root && docker compose ps flipur-api
docker compose logs --tail=50 flipur-api
```

Healthy response looks like:

```json
{"ok":true,"service":"flipur-api","db":"postgres","sentry":true}
```

If you see Traefik `404 page not found`, fix/restart the container **before** trial env:

```bash
cd /var/www/flipur && git pull && git log --oneline -3
cd /root && docker compose up -d --force-recreate flipur-api
sleep 15
curl -sS https://api.flipur.trade/health
```

## 1) Add secrets to API env

```bash
nano /var/www/flipur/api/.env
```

Append the three lines from `VPS_TRIAL_ENV_SNIPPET.txt` on your PC
(`TRIAL_SIGNING_KEY=…`, `FIREBASE_PROJECT_ID=flipur-trade`, `FIREBASE_SERVICE_ACCOUNT_JSON=…`).

Save: `Ctrl+O`, Enter, `Ctrl+X`.

## 2) Recreate API

```bash
cd /var/www/flipur && git pull && git log --oneline -3
cd /root && docker compose up -d --force-recreate flipur-api
sleep 15
docker compose logs --tail=40 flipur-api
curl -sS https://api.flipur.trade/health
```

Logs should **not** warn that `TRIAL_SIGNING_KEY` is missing.

## 3) Smoke-test trial endpoint (no Google UI)

Without a Bearer token you should get **401**, not 404:

```bash
curl -sS -X POST https://api.flipur.trade/api/trial/start \
  -H "Content-Type: application/json" \
  -d '{}'
```

Expected: `{"error":"Sign in with Google to start your free trial."}` (or similar).

## 4) End-to-end in the browser

1. Hard-refresh https://flipur.trade/trial  
2. Continue with Google → pick account  
3. Page should show an `FLT-…` code  
4. Paste into the Flipur extension popup → Activate  

## Notes

- Firebase project must authorize `flipur.trade` (already done for Auth domains).
- Do **not** set `SENTRY_ALLOW_TEST_ERROR=1` in production.
- Cloud Functions `startTrial` is unused while Blaze is off; VPS API is the live path.
- Paid Pro without license paste: see `docs/EXTENSION_ENTITLEMENT.md` (`/api/entitlement`).
