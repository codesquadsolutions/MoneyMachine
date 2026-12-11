# Flipur support chatbot (powered by QFA)

A small Node.js server that answers visitors' questions on flipur.trade using Google Gemini and the Flipur knowledge
base. There is no database: it needs only a `GEMINI_API_KEY`.

```
Website widget (public/widget/sdk.js)
   │  POST /api/v1/chat/:botId  { message, sessionId }
   ▼
index.js  ──►  lib/kb.js (keyword search over kb/)  ──┐
          ──►  lib/embeddings.js (Gemini embeddings,  ├─► Gemini generateContent ─► { reply }
               cached in .cache/, optional)          ──┘
```

## Run it

```bash
npm install
cp .env.example .env        # then set GEMINI_API_KEY
npm run dev                 # http://localhost:3000
npm test
```

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Status, whether semantic search is ready, knowledge chunk count |
| GET | `/widget/sdk.js` | The chat widget script |
| GET | `/api/v1/chat/:botId` | Widget config: name, greeting, colour |
| POST | `/api/v1/chat/:botId` | `{ "message": "...", "sessionId": "..." }` → `{ "reply": "..." }` |

Unknown bot ids return 404. Origins not in `ALLOWED_ORIGINS` get no CORS header, so browsers block them.

## Knowledge

Files in `kb/` (`.md` / `.txt`) are read on boot. Files with "faq" in the name are split by `Question:` blocks;
other files are split into paragraphs. To refresh from the repo docs, run `npm run sync:kb` and restart.

## Configuration

See `.env.example`. Required: `GEMINI_API_KEY`. Recommended: `ALLOWED_ORIGINS`.

## Limits and notes

- Chat history is kept in memory only and cleared on restart or after two hours of inactivity.
- Per-visitor (15/min), per-bot (60/min) and daily (`DAILY_MESSAGE_LIMIT`, default 300) limits protect the shared free-tier key.
- Run one instance: limits are per process.
- The widget labels answers as AI-generated and displays "Powered by QFA".
