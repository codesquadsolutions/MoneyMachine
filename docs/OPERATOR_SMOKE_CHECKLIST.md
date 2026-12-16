# Operator smoke checklist (your part)

Do these in order. Agent cannot complete Live payments or Dodo dashboard clicks for you.

## A. Dodo Live (5 min)

1. Open Dodo dashboard → **Live** mode.
2. Webhooks → endpoint exactly:  
   `https://api.flipur.trade/api/webhooks/dodo`  
   (not any `cloudfunctions.net` URL).
3. Confirm events include at least: `payment.succeeded`, `subscription.active`, `subscription.renewed`, `refund.succeeded` (or your current Flipur set).
4. Confirm Live API key + product IDs match VPS `/var/www/flipur/api/.env`:
   - `DODO_PAYMENTS_ENVIRONMENT=live_mode`
   - `DODO_PAYMENTS_API_KEY`
   - `DODO_PAYMENTS_WEBHOOK_KEY`
   - `DODO_FLIPUR_PRODUCT_ID_MONTHLY` / `YEARLY`

If you changed env:

```bash
cd /root && docker compose up -d --force-recreate flipur-api
sleep 12
curl -sS https://api.flipur.trade/health
```

## B. Pay → Pro golden path (10–15 min)

1. Optional: install Flipur from https://flipur.trade (Chrome Web Store).
2. Open https://flipur.trade/pricing (holiday: code **XMAS50** may apply through 27 Dec 2026 13:00 IST).
3. Checkout with an email you control (same email you will use in the extension).
4. Complete Live payment (small charge OK).
5. Land on https://flipur.trade/checkout/success .
6. Check email for license / receipt; optional: https://flipur.trade/billing → Open customer billing portal.
7. In the extension: paste license / Activate Pro for that same email.
8. Confirm Pro unlocks (flip limit / Pro UI — extension-specific).

**Fail?** Note step number + screenshot. Check VPS:

```bash
cd /root && docker compose logs --tail=80 flipur-api
```

Look for webhook verify / sale processing errors.

## C. Admin (2 min — already mostly verified)

1. https://admin.flipur.trade → `admin@flipur.trade` + password.
2. Dashboard / Leads / Affiliates load (Affiliates already confirmed live).
3. After a referred sale (optional): conversion appears under Affiliates.

## D. Optional hygiene

- Create Hostinger mailbox `admin@flipur.trade` only if you want Forgot-password emails delivered.
- Treat any old shared admin password as burned; keep Firebase password only in a password manager.
- Git history may still contain a removed client password — scrub only if the repo was/is public and you explicitly want a rewrite.

## E. Quick automated check (from your PC)

```bash
npm run smoke:prod
```

Expect all HTTP checks green (site, health, chat-kb, demo voice, admin host).
