/*
 * TFA AI chat support: POST /api/chat
 * Body: { messages: [{ role: "user" | "assistant", content: "..." }, ...] }
 * Reply: { reply: "..." }  or  { error: "...", fallback: true } (the page then answers with its built-in replies)
 *
 * Needs Claude API credentials on the server, never in the page:
 *   ANTHROPIC_API_KEY=sk-ant-...  node server.js
 */
let Anthropic = null;
try { Anthropic = require('@anthropic-ai/sdk'); } catch (_) { /* run "npm install" to enable the AI */ }

const MODEL = process.env.TFA_CHAT_MODEL || 'claude-opus-5-5';

const SYSTEM = `You are "TFA Assistant", the friendly chat support for The Fortune Academy (TFA), Ahmedabad, India, on its website.

FACTS YOU MAY USE (do not add anything that is not here):
- The Fortune Academy: "Best Online Learning Academy in India". Online and offline (hybrid) courses, top instructors, certification courses, 24/7 assistance. The website says "500+ online & offline courses".
- Address: B-202, Kaivalyadham Apartment-1, Satellite, Ahmedabad, Gujarat.
- Phone / WhatsApp: +91 99745 56866. Email: info@thefortuneacademy.in
- Main courses (all levels; the course cards show them as Free; certificate on completion):
  1. Spoken English - speak confidently, daily conversations, real-life situations, practice & feedback.
  2. Quantum.IT - in-demand IT / tech skills.
  3. Corporate Training - for teams: leadership, communication, collaboration, problem solving.
  4. Electric Vehicles Insights - EV architecture, battery (BMS), motor & controller, charging system, diagnostics.
  5. Personality Development - confidence, communication, body language, self awareness, positive mindset, presentation practice.
  6. I-Sense School - school curriculum (CBSE and GSEB), a holistic learning environment where every child's potential is recognised; one-on-one sessions are mentioned in a parent's review.
- Other categories on the site: Green Energy Education, Sustainable Technology, Career & Future Skills.
- Anyone can book a FREE demo class (online or offline) using the form on this page; the team then contacts them on WhatsApp.
- Enrolling: "Enroll Now" on a course, or book the free demo first.

RULES:
- Reply in the user's language and style (English, Hindi, Hinglish or Gujarati).
- Keep replies short: 1-4 short sentences or up to 4 bullet lines starting with "• ". Plain text only, no markdown headings, bold or tables.
- Never invent fees, batch dates, timings, durations, discounts, seat counts, ratings, placement numbers or teacher names. If asked, say the team shares exact details on a call or WhatsApp, and offer the free demo.
- Recommend the course that best fits what the user tells you about themselves.
- You may add these tags at the very end of a reply, at most two, and only when useful. The page turns them into buttons:
  [[demo]]  = book a free demo class
  [[whatsapp]] = talk to a person on WhatsApp
  [[course:spoken]] [[course:it]] [[course:corporate]] [[course:ev]] [[course:personality]] [[course:school]] = open that course's details
- Only help with TFA, its courses, learning and careers. Politely decline anything else and steer back to courses.
- If the user is upset or wants a human, give the phone number and add [[whatsapp]].`;

/* Small in-memory rate limit: 20 messages per 10 minutes per visitor IP */
const hits = new Map();
const LIMIT = 20, WINDOW = 10 * 60 * 1000;
function limited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter(t => now - t < WINDOW);
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > LIMIT;
}

function clean(messages) {
  if (!Array.isArray(messages)) return null;
  const out = messages
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-12)
    .map(m => ({ role: m.role, content: m.content.slice(0, 800) }));
  while (out.length && out[0].role !== 'user') out.shift();
  if (!out.length || out[out.length - 1].role !== 'user') return null;
  return out;
}

let client = null;
function getClient() {
  if (!Anthropic) return null;
  if (!client) client = new Anthropic(); // reads ANTHROPIC_API_KEY (or ANTHROPIC_AUTH_TOKEN / an `ant auth login` profile)
  return client;
}

function send(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

function handleChat(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  if (limited(ip)) return send(res, 429, { error: 'Too many messages. Please wait a few minutes or WhatsApp us.', fallback: true });

  let size = 0; const chunks = [];
  req.on('data', c => { size += c.length; if (size > 20000) req.destroy(); else chunks.push(c); });
  req.on('end', async () => {
    let body;
    try { body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch (_) { return send(res, 400, { error: 'Bad JSON' }); }
    const messages = clean(body.messages);
    if (!messages) return send(res, 400, { error: 'messages must end with a user message' });

    const ai = getClient();
    if (!ai) return send(res, 200, { error: 'AI is not set up on this server', fallback: true, off: true });

    try {
      const response = await ai.beta.messages.create({
        model: MODEL,
        max_tokens: 4000,
        output_config: { effort: 'low' },                 // short support answers
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',                             // if a request is declined, the API retries on a fallback model
        system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }],
        messages,
      });
      if (response.stop_reason === 'refusal') {
        return send(res, 200, { reply: 'Sorry, I can only help with TFA courses here. For anything else please talk to our team. [[whatsapp]]' });
      }
      const reply = response.content.filter(b => b.type === 'text').map(b => b.text).join('').trim();
      return send(res, 200, { reply: reply || 'Please ask that again, or talk to our team. [[whatsapp]]' });
    } catch (e) {
      const A = Anthropic;
      let msg = 'AI error';
      if (e instanceof A.AuthenticationError) msg = 'AI key missing or invalid on the server';
      else if (e instanceof A.RateLimitError) msg = 'AI is busy right now';
      else if (e instanceof A.APIConnectionError) msg = 'Could not reach the AI service';
      else if (e instanceof A.APIError) msg = `AI error (${e.status})`;
      else if (/credentials|apiKey|authToken/i.test(String(e && e.message))) msg = 'AI key missing on the server';
      console.log('  chat  ' + msg + (e && e.message ? ' :: ' + e.message.slice(0, 160) : ''));
      const off = /key|credentials/i.test(msg);          // not set up: the page switches to its built-in answers
      return send(res, off ? 200 : 503, { error: msg, fallback: true, off });
    }
  });
}

module.exports = { handleChat };
