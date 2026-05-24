# Larry Broker — OpenAI Realtime API Server

This is the tiny Node/Express server that powers Larry's voice on **larryai.pplx.app**. It receives a WebRTC SDP offer from the browser and forwards it to OpenAI's `/v1/realtime/calls` endpoint with Luke's saved prompt and voice, then returns the SDP answer. The OpenAI API key never leaves the server.

## Deploy to Render (recommended — free tier, ~5 min)

1. **Create a GitHub repo** with these files (or use Render's "deploy from a public Git URL" if you push this folder somewhere).

2. **Sign up at [render.com](https://render.com)** (free, GitHub login works).

3. **New → Web Service**, point at your repo.

4. Render will read `render.yaml` and auto-configure everything except the secret. You'll see a prompt to enter `OPENAI_API_KEY` — paste your OpenAI key there. (Other env vars are pre-set.)

5. Click **Create Web Service**. First build takes ~2 minutes.

6. Once live, Render gives you a URL like `https://larry-broker.onrender.com`. **Copy that URL.**

7. Test it: `curl https://larry-broker.onrender.com/healthz` should return `{"ok":true,"has_key":true,...}`.

## Wire it into larryai.pplx.app

1. In the Larry site's `larry.js`, the broker URL is configurable. The site looks for `window.LARRY_BROKER_URL` — you can set it via a small inline `<script>` in `index.html`:

   ```html
   <script>window.LARRY_BROKER_URL = "https://larry-broker.onrender.com";</script>
   ```

   Place this before `<script src="larry.js">`.

2. Re-deploy the pplx.app site (Perplexity Computer's deploy button) and voice will work.

## Deploy to Fly.io or Railway instead

Both work just as well — same `server.js`, same env vars. The README's Render-specific bits are the only platform-specific parts.

- **Fly.io**: `fly launch` from this directory, set secrets with `fly secrets set OPENAI_API_KEY=sk-...`
- **Railway**: New project → Deploy from repo → add env vars in the UI

## Environment variables

| Variable          | Required | Default                                     |
| ----------------- | -------- | ------------------------------------------- |
| `OPENAI_API_KEY`  | **yes**  | —                                           |
| `LARRY_PROMPT_ID` | no       | `pmpt_6a0f5e44…` (Larry's saved prompt)     |
| `LARRY_MODEL`     | no       | `gpt-realtime-2`                            |
| `LARRY_VOICE`     | no       | `marin`                                     |
| `ALLOWED_ORIGIN`  | no       | `*` (set to `https://larryai.pplx.app` in prod) |
| `PORT`            | no       | `8000` (Render sets this automatically)     |

## Free tier note (Render)

Render's free tier spins down a service after ~15 min of inactivity. The first request after a spin-down can take 30-60s. If you want instant response always, upgrade to a paid plan ($7/mo) or use Fly.io's always-on free tier.

## What this server does NOT do

- It does not stream audio. The actual WebRTC media (your voice → Larry's voice) flows **directly** between the browser and OpenAI after the SDP handshake. This server only handles the one-time SDP exchange. So this server's bandwidth is tiny.
- It does not store conversations, transcripts, or any user data.
