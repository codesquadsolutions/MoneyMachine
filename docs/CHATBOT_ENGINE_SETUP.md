# Support chatbot (powered by QFA)

The site's support chat is a small Node server in `apps/chatbot-engine`. It needs **only a Gemini API key**: no
database, no Supabase, no Redis. Like the earlier chatbot, it keeps chat history in server memory and reads its
knowledge from the `kb/` folder. The widget on flipur.trade shows **"Powered by QFA"** in its footer.

Planned address: `https://chat.flipur.trade`.

The widget loads only when `VITE_CHATBOT_API_BASE` and `VITE_CHATBOT_BOT_ID` are set at build time. Both are set in
`apps/web/.env.production` (committed; they are not secrets) and in `apps/web/.env.local`.

## What you need

- A Gemini API key from https://aistudio.google.com/apikey
- A host that keeps a Node process running: the Hostinger VPS (below). Firebase Hosting won't work because chat
  history lives in process memory.

## 1. Configure and run the server

```powershell
cd apps\chatbot-engine
npm install
copy .env.example .env
```

Edit `.env` and set `GEMINI_API_KEY`. Keep `BOT_ID=flipur-support` (or change it and use the same value in step 3).

```powershell
npm run dev        # http://localhost:3000
npm test           # retrieval unit tests (no key needed)
```

Check http://localhost:3000/health. `embeddings: true` means semantic search is running; it becomes true after the first
boot, once the knowledge base is embedded and cached in `.cache/`. Until then, keyword search answers.

## 2. Deploy it to `chat.flipur.trade` (Hostinger VPS)

It runs next to `flipur-api` as its own Docker Compose service, `flipur-chat`, behind the same Traefik. The code comes
from the existing clone at `/var/www/flipur` (`git pull`), so there is nothing to build or upload.

**DNS (once):** at the registrar, add an `A` record `chat` → the VPS IP (same IP as `api.flipur.trade`).
Check with `dig +short chat.flipur.trade`.

**First-time setup** (Hostinger browser terminal, as root):

```bash
cd /var/www/flipur && git pull && git log --oneline -2

# Secrets live only on the VPS (gitignored, untouched by git pull)
cat > /var/www/flipur/apps/chatbot-engine/.env <<'EOF'
GEMINI_API_KEY=PASTE_KEY_HERE
ALLOWED_ORIGINS=https://flipur.trade,https://www.flipur.trade,https://flipur-trade.web.app,https://flipur-404bd.web.app
BOT_ID=flipur-support
PORT=3000
EOF
nano /var/www/flipur/apps/chatbot-engine/.env   # replace PASTE_KEY_HERE

# Which Docker network does flipur-api use? Traefik must share it with flipur-chat.
docker inspect root-flipur-api-1 --format '{{range $k, $v := .NetworkSettings.Networks}}{{$k}} {{end}}'

cat > /root/docker-compose.chat.yml <<'EOF'
services:
  flipur-chat:
    image: node:20
    restart: unless-stopped
    working_dir: /app
    volumes:
      - /var/www/flipur/apps/chatbot-engine:/app
    env_file:
      - /var/www/flipur/apps/chatbot-engine/.env
    command: sh -c "npm ci --omit=dev && node index.js"
    labels:
      - traefik.enable=true
      - traefik.http.routers.flipur-chat.rule=Host(`chat.flipur.trade`)
      - traefik.http.routers.flipur-chat.entrypoints=web,websecure
      - traefik.http.routers.flipur-chat.tls=true
      - traefik.http.routers.flipur-chat.tls.certresolver=mytlschallenge
      - traefik.http.services.flipur-chat.loadbalancer.server.port=3000
EOF

cd /root && docker compose -f docker-compose.yml -f docker-compose.chat.yml up -d flipur-chat
sleep 15
docker compose -f docker-compose.yml -f docker-compose.chat.yml logs --tail=30 flipur-chat
curl -sS https://chat.flipur.trade/health
```

If the `docker inspect` line prints a network other than `root_default`, add the same network to `flipur-chat`
(copy the `networks:` lines from the `flipur-api` block in `/root/docker-compose.yml`). Match the
`certresolver` name to the one on the `flipur-api` labels if it differs.

**Redeploy after a KB or code change:**

```bash
cd /var/www/flipur && git pull && git log --oneline -2
cd /root && docker compose -f docker-compose.yml -f docker-compose.chat.yml restart flipur-chat
sleep 15
curl -sS https://chat.flipur.trade/health
```

Always name the service (`flipur-chat`) and pass both `-f` files; never run a bare `docker compose up`.

## 3. Point the website at it

In `apps/web/.env.local`, and in the environment used for `npm run deploy:web`:

```
VITE_CHATBOT_API_BASE=https://chat.flipur.trade
VITE_CHATBOT_BOT_ID=flipur-support
```

Then run `npm run deploy:web`.

## Updating the knowledge

The knowledge is the two docs in `/docs`. To refresh it:

```powershell
npm run sync:chatbot-kb   # copies docs into apps/chatbot-engine/kb
```

Commit the change and redeploy (or restart) the server. The server reads `kb/` on boot.

## Behaviour and limits

- **Chat history:** held in memory per browser session, kept for about two hours of inactivity. A restart clears it.
  Nothing is written to a database.
- **Gemini calls:** each reply uses one embedding call (only for new or changed knowledge chunks, cached in
  `.cache/`) and one generation call.
- **Limits:** 15 messages per minute per visitor IP, 60 per minute overall, and `DAILY_MESSAGE_LIMIT` (default 300)
  across all visitors, counted per Pacific day to match Google's free-tier reset.
- **Free tier:** Google may use prompts to improve its products on the free tier. Use a paid key before handling
  sensitive data. The privacy policy says messages go to Google Gemini.
- **Rate-limit caveat:** the limits live in process memory, so running several instances multiplies the limits. Run one
  instance.
- **Embedding cache:** `.cache/` is not committed. On hosts with an ephemeral disk (such as Render's free plan), the
  knowledge is re-embedded after each deploy; this uses a few dozen embedding calls.

## Compliance notes

- The system prompt forbids profit claims, financial advice, discount mentions and endorsement claims. Keep the docs in
  line with the live site (`apps/chatbot-engine/lib/prompt.js`).
- The chat is a software-support assistant for Flipur, operated by Quantum Financial Analyst.
