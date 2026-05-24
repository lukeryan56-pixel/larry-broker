/* =============================================================
   Larry — OpenAI Realtime API broker
   Receives an SDP offer from the browser, forwards it to OpenAI
   with the saved Larry prompt + voice, returns the SDP answer.

   ENVIRONMENT VARIABLES
     OPENAI_API_KEY     (required)
     LARRY_PROMPT_ID    (default: pmpt_6a0f5e44…)
     LARRY_MODEL        (default: gpt-realtime-2)
     LARRY_VOICE        (default: marin)
     ALLOWED_ORIGIN     (default: *  — set to your site URL in prod)
     PORT               (default: 8000  — Render sets this automatically)
   ============================================================= */

const express = require("express");

const PORT = process.env.PORT || 8000;
const PROMPT_ID = process.env.LARRY_PROMPT_ID || "pmpt_6a0f5e44f7a48196a818a751e8b1995809d8badd9d5478fe";
const MODEL = process.env.LARRY_MODEL || "gpt-realtime-2";
const VOICE = process.env.LARRY_VOICE || "marin";
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || "";
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || "*";

const app = express();

// CORS so larryai.pplx.app (or any allowed origin) can call this broker
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", ALLOWED_ORIGIN);
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

// Accept raw SDP from the browser
app.use(express.text({ type: ["application/sdp", "text/plain"], limit: "2mb" }));

// Health check
app.get("/healthz", (_req, res) => res.json({
  ok: true,
  model: MODEL,
  prompt: PROMPT_ID,
  has_key: !!OPENAI_API_KEY,
}));

// Realtime API session: SDP-in, SDP-out
app.post("/session", async (req, res) => {
  if (!OPENAI_API_KEY) {
    return res.status(500).json({ error: "missing_openai_api_key" });
  }
  try {
    const sessionConfig = {
      type: "realtime",
      model: MODEL,
      audio: { output: { voice: VOICE } },
      prompt: { id: PROMPT_ID },
    };

    const fd = new FormData();
    fd.set("sdp", req.body);
    fd.set("session", JSON.stringify(sessionConfig));

    const r = await fetch("https://api.openai.com/v1/realtime/calls", {
      method: "POST",
      headers: { "Authorization": `Bearer ${OPENAI_API_KEY}` },
      body: fd,
    });

    const text = await r.text();
    if (!r.ok) {
      console.error("OpenAI error", r.status, text);
      return res.status(r.status).type("application/json").send(
        JSON.stringify({ error: "openai_call_failed", status: r.status, body: text })
      );
    }
    res.type("application/sdp").send(text);
  } catch (err) {
    console.error("session error", err);
    res.status(500).json({ error: "server_error", message: String(err && err.message || err) });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Larry broker on :${PORT}`);
  console.log(`  model=${MODEL} voice=${VOICE} prompt=${PROMPT_ID}`);
  console.log(`  origin=${ALLOWED_ORIGIN}  key=${OPENAI_API_KEY ? "set" : "MISSING"}`);
});
