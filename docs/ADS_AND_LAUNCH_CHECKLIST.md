# Flipur — Ads readiness & redeploy checklist

Use this before scaling Meta Ads or Google Ads. The local codebase is claim-safer than the previously published live home copy. **Deploy first**, then turn ads on.

## 0. Claim rules (keep forever)

Safe to say:
- Flipur uses the user interface to give a different user experience
- You still place every order yourself
- Chrome extension for TradingView and Delta Exchange
- Software tool, not financial advice
- No guaranteed profits / no guaranteed funded accounts
- Trading involves substantial risk of loss

Never say in ads or on landing pages:
- Guaranteed profits, pass prop evals, “make money with Flipur”
- Fake Chrome Web Store star ratings or invented testimonials
- Affiliation with TradingView, Delta, Topstep, or any prop firm
- That Flipur places, copies, or automates orders for the user
- That TopstepX / Match-Trader / MT4 are supported today (request via `/feedback`)

## 1. Redeploy (do in order)

### A. Trial signing secret (once)
```bash
firebase functions:secrets:set TRIAL_SIGNING_KEY
```
Paste the contents of `Desktop/Flipur new/TRIAL_SIGNING_KEY.private.txt`. Back that file up offline. Keep it out of git.

### B. Backend + rules + website
From `MoneyMachine`:
```bash
npm run deploy:sandbox-backend
# or, when live Dodo is ready:
# npx firebase-tools deploy --only firestore:rules,firestore:indexes,functions,hosting:web,hosting:admin --force
```

### C. Admin app
```bash
npm run deploy:admin
```

### D. Firebase Auth
- Enable **Google** sign-in
- Authorized domains include `flipur.trade` and `localhost`

### E. Chatbot
- Restart `apps/chatbot-engine` after KB sync (`npm run sync:chatbot-kb` already run in repo)

### F. Extension
- Upload `Desktop/Flipur new/dist/flipur-3.2.0.zip` to the **new** listing  
  `https://chromewebstore.google.com/detail/flipur/fogehichjcaodeemoeiojkkihnbbonci`
- Unpublish the old listing if it is a duplicate
- Confirm store privacy / permission justifications match `CHROME_WEB_STORE_LISTING.txt`

### G. Spot-check live URLs after deploy
- https://flipur.trade/ — no “5 free flips”, no fake ★ ratings
- https://flipur.trade/how-it-works
- https://flipur.trade/pricing
- https://flipur.trade/privacy and `/terms` (linked from nav)
- https://flipur.trade/trial (Google → trial code)
- https://flipur.trade/feedback
- https://flipur.trade/lp/meta and `/lp/search` (ad destinations, noindex)
- https://flipur.trade/reviews (empty until real quotes)

## 2. Analytics behind consent

In `apps/web/.env.local` (then rebuild/redeploy web):

```bash
# Optional — load only after Accept on the cookie banner
VITE_GTM_ID=GTM-MD47L5NB
VITE_GA_MEASUREMENT_ID=G-XXXXXXXX   # or AW-XXXXXXXX for Google Ads tag
VITE_META_PIXEL_ID=1234567890
# VITE_ANALYTICS_SCRIPT=https://...   # any extra script URL
```

Consent defaults to denied (`lib/consent.js`). GTM, Meta Pixel and gtag load only after Accept.

## 3. Ad destination URLs

| Channel | Landing URL | Notes |
|--------|-------------|--------|
| Meta Ads | `https://flipur.trade/lp/meta` | Impulse-click angle, trust links, risk disclaimer, noindex |
| Google Ads | `https://flipur.trade/lp/search` | Product/factual angle, trust links, noindex |
| Brand / SEO | `https://flipur.trade/` | Full site |
| Warm traffic | `https://flipur.trade/how-it-works` | HowTo schema |

Final URL parameters (UTMs) are fine. Keep creative text aligned with the landing headline.

## 4. Ads path on the site (1 click)

From the main nav (and home strip):
**Home → How it works → Pricing → Privacy → Terms**

Also linked from FAQ, Pricing, How it works, Reviews, and footer.

## 5. Business verification (you do this in the ads consoles)

- Meta Business Manager: domain verification for `flipur.trade` (meta tag already in `index.html`)
- Google Ads / Search Console: verification meta already present
- Keep GSTIN + legal name consistent on site, invoices, and ad accounts: **Quantum Financial Analyst**

## 6. Credibility next steps (after deploy)

1. Collect **written permission** before any review quote → add to `apps/web/src/content/socialProof.js`
2. Publish short How-it-works screen recording (no P&L flex)
3. Google Business Profile only if address/policy matches your entity
4. Quality backlinks: Chrome Web Store, founder LinkedIn, YouTube demo — avoid paid link farms
5. Keep `/reviews` empty until real quotes exist (scaffold is intentional)

## 7. Post-deploy smoke tests

- [ ] Fresh install of extension opens `/trial`
- [ ] Trial code activates Flipur; same Google email cannot restart trial
- [ ] Feedback submit from website and extension appears in admin **Feedback & Requests**
- [ ] Checkout still creates a session and emails a license key
- [ ] Cookie Reject → no Meta/GA network calls; Accept → tags load
- [ ] Ad LPs show disclaimer and Privacy/Terms links
