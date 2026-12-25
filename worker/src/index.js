/* Farm Box photo reader.
   POST /identify  {images:[dataURL, up to 3] | image:dataURL, item, part?, symptoms?:[text], candidates:[{n,k,s,a}]}
   -> {ok:true, matches:[{n,k,s,a,confidence,seen}], guess, note, quality, model}
   The Gemini key is a Worker secret (GEMINI_API_KEY) and never reaches the browser. */

const MAX_IMAGES = 3;
const MAX_IMAGE_CHARS = 2_800_000;      // about 2 MB of JPEG as base64
const MAX_BODY_BYTES = 9_000_000;
const RATE = { windowMs: 10 * 60 * 1000, max: 12 };   // per visitor, per Worker instance (best effort)
const hits = new Map();

function corsHeaders(origin, env) {
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  const h = { 'Vary': 'Origin', 'Content-Type': 'application/json; charset=utf-8' };
  if (origin && allowed.includes(origin)) {
    h['Access-Control-Allow-Origin'] = origin;
    h['Access-Control-Allow-Methods'] = 'POST, GET, OPTIONS';
    h['Access-Control-Allow-Headers'] = 'content-type';
    h['Access-Control-Max-Age'] = '86400';
  }
  return { h, ok: !!h['Access-Control-Allow-Origin'] };
}
const reply = (body, status, headers) => new Response(JSON.stringify(body), { status, headers });

function limited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter(t => now - t < RATE.windowMs);
  if (list.length >= RATE.max) { hits.set(ip, list); return true; }
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return false;
}

function splitDataUrl(s) {
  const m = /^data:(image\/(?:jpeg|png|webp|heic|heif));base64,([A-Za-z0-9+/=]+)$/.exec(String(s || ''));
  return m ? { mime: m[1], data: m[2] } : null;
}

function clean(v, n) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n); }

function buildPrompt(item, part, symptoms, candidates) {
  const list = candidates.map((c, i) => `${i + 1}. ${c.n} [${c.k}] - signs: ${c.s}`).join('\n');
  return [
    'You are an experienced plant protection specialist advising Indian farmers.',
    `Crop or enterprise: ${item || 'not given'}.`,
    part ? `Part of the plant shown: ${part}.` : 'The farmer did not say which part is shown.',
    symptoms.length ? `Signs the farmer ticked: ${symptoms.join('; ')}.` : '',
    'Look carefully at every photo. Describe only what is actually visible: colour, shape and pattern of spots or lesions, insects or their eggs, webbing, frass, wilting, deformity, and where on the part it appears.',
    'Then compare with this list of problems known for this crop:',
    list,
    'Rules:',
    '- Choose at most 3 problems from the list, best first, and only when the visible signs support them. Give each one by its number in the list (field id) and its name.',
    '- confidence is "high" only when the signs are distinctive and clearly visible; "medium" when likely but other causes fit; "low" when it is a weak possibility.',
    '- If the photos are blurred, too far, too dark, or do not show the problem, say so in quality and return no matches rather than guessing.',
    '- If what you see is clearly a problem that is not in the list, put its common name in guess and explain briefly in note.',
    '- If the plant looks healthy, return no matches and say so in note.',
    '- Do not recommend chemicals or doses. Keep note under 60 words, plain English.',
  ].filter(Boolean).join('\n');
}

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    quality: { type: 'STRING', enum: ['good', 'usable', 'poor'] },
    observed: { type: 'STRING' },
    matches: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          id: { type: 'INTEGER' },
          name: { type: 'STRING' },
          confidence: { type: 'STRING', enum: ['high', 'medium', 'low'] },
          seen: { type: 'STRING' },
        },
        required: ['id', 'name', 'confidence', 'seen'],
      },
    },
    guess: { type: 'STRING' },
    note: { type: 'STRING' },
  },
  required: ['quality', 'observed', 'matches', 'note'],
};

async function askGemini(env, model, parts, ms) {
  const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), ms);
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const res = await fetch(url, {
    method: 'POST',
    signal: ctl.signal,
    headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: { temperature: 0.2, responseMimeType: 'application/json', responseSchema: SCHEMA },
    }),
  });
  const text = await res.text().finally(() => clearTimeout(timer));
  if (!res.ok) {
    const e = new Error(`gemini ${res.status}`); e.status = res.status;
    try { const j = JSON.parse(text); e.detail = clean(j && j.error && (j.error.status + ': ' + j.error.message), 240); } catch { e.detail = clean(text, 240); }
    throw e;
  }
  const data = JSON.parse(text);
  const out = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
  return JSON.parse(out);
}

async function identify(req, env, headers) {
  if (!env.GEMINI_API_KEY) return reply({ ok: false, error: 'not configured' }, 500, headers);
  const len = +req.headers.get('content-length') || 0;
  if (len > MAX_BODY_BYTES) return reply({ ok: false, error: 'too large' }, 413, headers);
  let body;
  try { body = await req.json(); } catch { return reply({ ok: false, error: 'bad json' }, 400, headers); }

  const raw = Array.isArray(body.images) ? body.images : (body.image ? [body.image] : []);
  if (!raw.length) return reply({ ok: false, error: 'no image' }, 400, headers);
  const images = [];
  for (const s of raw.slice(0, MAX_IMAGES)) {
    if (typeof s !== 'string' || s.length > MAX_IMAGE_CHARS) return reply({ ok: false, error: 'image too large' }, 413, headers);
    const d = splitDataUrl(s);
    if (!d) return reply({ ok: false, error: 'not an image' }, 400, headers);
    images.push(d);
  }
  const item = clean(body.item, 80);
  const part = clean(body.part, 40);
  const symptoms = (Array.isArray(body.symptoms) ? body.symptoms : []).slice(0, 20).map(s => clean(s, 80)).filter(Boolean);
  const candidates = (Array.isArray(body.candidates) ? body.candidates : []).slice(0, 60).map(c => ({
    n: clean(c && c.n, 80), k: clean(c && c.k, 20), s: clean(c && c.s, 400), a: clean(c && c.a, 400),
  })).filter(c => c.n);

  const parts = [{ text: buildPrompt(item, part, symptoms, candidates) }]
    .concat(images.map(d => ({ inline_data: { mime_type: d.mime, data: d.data } })));

  const models = (env.GEMINI_MODELS || 'gemini-flash-latest').split(',').map(s => s.trim()).filter(Boolean);
  let result = null, used = '';
  const tried = [];
  /* stay inside the app's 60 second wait: about 50 seconds in all */
  const start = Date.now(), budget = 50_000;
  outer: for (const m of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const left = budget - (Date.now() - start);
      if (left < 4000) { tried.push({ model: m, status: 0, why: 'skipped, out of time' }); break outer; }
      try { result = await askGemini(env, m, parts, Math.min(left, 30_000)); used = m; break outer; }
      catch (e) {
        const why = e.name === 'AbortError' ? 'timed out' : (e.detail || e.message);
        tried.push({ model: m, status: e.status || 0, why });
        if (e.status === 503 && attempt === 0) { await new Promise(r => setTimeout(r, 1200)); continue; }
        break;
      }
    }
  }
  if (!result) {
    console.log('gemini failed', JSON.stringify(tried));
    return reply({ ok: false, error: 'reader unavailable', tried }, 502, headers);
  }

  const norm = v => String(v || '').toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const pick = m => {
    const i = Number(m.id);
    if (Number.isInteger(i) && i >= 1 && i <= candidates.length) return candidates[i - 1];
    const n = norm(m.name);
    if (!n) return null;
    return candidates.find(c => norm(c.n) === n) || candidates.find(c => { const k = norm(c.n); return k && (n.includes(k) || k.includes(n)); }) || null;
  };
  const seenIds = new Set();
  const matches = (result.matches || []).slice(0, 3).map(m => {
    const c = pick(m);
    if (!c || seenIds.has(c.n)) return null; seenIds.add(c.n);
    return c ? { n: c.n, k: c.k, s: c.s, a: c.a, confidence: m.confidence, seen: clean(m.seen, 300) } : null;
  }).filter(Boolean);
  return reply({
    ok: true, matches,
    guess: clean(result.guess, 80),
    note: clean([result.quality === 'poor' ? 'The photo is not clear enough for a confident reading. Take a sharp close-up in daylight.' : '', result.note].filter(Boolean).join(' '), 400),
    quality: result.quality || '', observed: clean(result.observed, 500), model: used,
  }, 200, headers);
}

async function listModels(env, headers) {
  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': env.GEMINI_API_KEY || '' } });
  if (!res.ok) return reply({ ok: false, status: res.status }, 502, headers);
  const d = await res.json();
  const names = (d.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => m.name.replace(/^models\//, ''));
  return reply({ ok: true, configured: (env.GEMINI_MODELS || '').split(','), models: names }, 200, headers);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const origin = req.headers.get('Origin') || '';
    const { h, ok } = corsHeaders(origin, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: ok ? 204 : 403, headers: h });
    if (url.pathname === '/health') return reply({ ok: true, key: !!env.GEMINI_API_KEY }, 200, h);
    if (url.pathname === '/models' && req.method === 'GET') return ok ? listModels(env, h) : reply({ ok: false }, 403, h);
    if (url.pathname !== '/identify' || req.method !== 'POST') return reply({ ok: false, error: 'not found' }, 404, h);
    if (!ok) return reply({ ok: false, error: 'origin not allowed' }, 403, h);
    const ip = req.headers.get('CF-Connecting-IP') || 'unknown';
    if (limited(ip)) return reply({ ok: false, error: 'too many photos, try again in a few minutes' }, 429, h);
    try { return await identify(req, env, h); }
    catch (e) { console.log('error', e && e.message); return reply({ ok: false, error: 'server error' }, 500, h); }
  },
};
