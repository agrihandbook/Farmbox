/* AgriHandbook Protect: diagnosis and translation routes.
   POST /protect/identify  {seg, subject, part?, signs:[label], text?, context?:{...}, lang, images?:[dataURL up to 3], candidates:[{id,n,k,d}]}
     -> {ok, matches:[{id,confidence,seen,why}], urgency, quality, observed, guess, note, ask:[..], summary, model}
   POST /protect/translate {lang, items:[{id,n,d,now:[],no:[],vet,prev:[],diff}]}
     -> {ok, items:[same shape, translated]}
   The Gemini key is a Worker secret (GEMINI_API_KEY). Photos and text are not stored. */

const MAX_IMAGES = 3;
const MAX_IMAGE_CHARS = 2_800_000;
const MAX_BODY_BYTES = 9_000_000;
const LIMITS = { identify: { windowMs: 10 * 60 * 1000, max: 15 }, translate: { windowMs: 10 * 60 * 1000, max: 40 } };
const hits = { identify: new Map(), translate: new Map() };
const LANGS = { en: 'English', hi: 'Hindi (Devanagari script)', kn: 'Kannada', te: 'Telugu', ta: 'Tamil' };
const SEGS = {
  plant: 'crops, trees and plantation plants',
  cattle: 'cattle and buffalo (dairy, draught and calves)',
  smallrum: 'goats and sheep',
  poultry: 'poultry (chickens, ducks, quail, turkey)',
  pig: 'pigs',
  fish: 'farmed fish and prawn or shrimp',
  bee: 'honey bees',
  silk: 'silkworms',
};

function corsHeaders(origin, env) {
  const allowed = (env.PROTECT_ALLOWED_ORIGINS || env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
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
const clean = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
const arr = (v, n, len) => (Array.isArray(v) ? v : []).slice(0, n).map(x => clean(x, len)).filter(Boolean);

function limited(kind, ip) {
  const L = LIMITS[kind], map = hits[kind], now = Date.now();
  const list = (map.get(ip) || []).filter(t => now - t < L.windowMs);
  if (list.length >= L.max) { map.set(ip, list); return true; }
  list.push(now); map.set(ip, list);
  if (map.size > 5000) map.clear();
  return false;
}
function splitDataUrl(s) {
  const m = /^data:(image\/(?:jpeg|png|webp|heic|heif));base64,([A-Za-z0-9+/=]+)$/.exec(String(s || ''));
  return m ? { mime: m[1], data: m[2] } : null;
}

async function askGemini(env, model, parts, schema, ms) {
  const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), ms);
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const res = await fetch(url, {
    method: 'POST', signal: ctl.signal,
    headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
    body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { temperature: 0.2, responseMimeType: 'application/json', responseSchema: schema } }),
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
/* translations go to the fast light model first; diagnosis keeps the configured order (best model first) */
function modelOrder(env, fast) {
  const list = (env.GEMINI_MODELS || 'gemini-flash-latest').split(',').map(s => s.trim()).filter(Boolean);
  if (!fast) return list;
  const lite = list.filter(m => /lite/.test(m));
  return lite.concat(list.filter(m => !/lite/.test(m)));
}
async function runModels(env, parts, schema, budget, fast) {
  const models = modelOrder(env, fast);
  const tried = [], start = Date.now();
  for (const m of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const left = budget - (Date.now() - start);
      if (left < 4000) return { tried };
      try { return { result: await askGemini(env, m, parts, schema, Math.min(left, fast ? 20_000 : 30_000)), model: m }; }
      catch (e) {
        tried.push({ model: m, status: e.status || 0, why: e.name === 'AbortError' ? 'timed out' : (e.detail || e.message) });
        if (e.status === 503 && attempt === 0 && !fast) { await new Promise(r => setTimeout(r, 1200)); continue; }
        break;
      }
    }
  }
  return { tried };
}


/* Diagnosis: the best model starts first; if it has not answered after HEDGE_MS a lighter model starts alongside it,
   and a third one later. The first good answer wins, so one busy model does not use up the whole wait. */
const HEDGE_MS = [0, 15_000, 28_000];
function raceModels(env, parts, schema, budget) {
  const list = (env.GEMINI_MODELS || 'gemini-flash-latest').split(',').map(s => s.trim()).filter(Boolean);
  const lite = list.filter(m => /lite/.test(m)), rest = list.filter(m => !/lite/.test(m));
  const order = [rest[0], lite[0], rest[1]].filter(Boolean).concat(list).filter((m, i, a) => m && a.indexOf(m) === i).slice(0, 3);
  const start = Date.now(), tried = [];
  return new Promise(resolve => {
    let done = false, pending = order.length;
    const timers = [];
    const finish = v => { if (done) return; done = true; timers.forEach(clearTimeout); resolve(v); };
    order.forEach((m, i) => {
      timers.push(setTimeout(async () => {
        if (done) return;
        const left = budget - (Date.now() - start);
        if (left < 4000) { tried.push({ model: m, status: 0, why: 'skipped, out of time' }); if (--pending === 0) finish({ tried }); return; }
        try { const result = await askGemini(env, m, parts, schema, left); finish({ result, model: m }); }
        catch (e) {
          tried.push({ model: m, status: e.status || 0, why: e.name === 'AbortError' ? 'timed out' : (e.detail || e.message) });
          if (--pending === 0) finish({ tried });
        }
      }, HEDGE_MS[i] || 0));
    });
    timers.push(setTimeout(() => finish({ tried: tried.concat([{ status: 0, why: 'out of time' }]) }), budget + 500));
  });
}

/* ---------------- identify ---------------- */
const ID_SCHEMA = {
  type: 'OBJECT',
  properties: {
    quality: { type: 'STRING', enum: ['good', 'usable', 'poor', 'no_photo'] },
    observed: { type: 'STRING' },
    urgency: { type: 'STRING', enum: ['emergency', 'soon', 'routine'] },
    matches: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
      id: { type: 'INTEGER' }, confidence: { type: 'STRING', enum: ['high', 'medium', 'low'] }, seen: { type: 'STRING' }, why: { type: 'STRING' },
    }, required: ['id', 'confidence', 'why'] } },
    guess: { type: 'STRING' },
    note: { type: 'STRING' },
    ask: { type: 'ARRAY', items: { type: 'STRING' } },
    summary: { type: 'STRING' },
  },
  required: ['quality', 'observed', 'urgency', 'matches', 'summary'],
};


const PLANT_RULES = [
  { when: /tomato|potato|brinjal|eggplant|aubergine|capsicum|chilli/i, rule: ['Field rule for leaf mines on tomato, potato and brinjal. Look closely at the shape of every mine:',
    '  1. TOMATO LEAF MINER (Tuta absoluta): wide, irregular BLOTCH mines, i.e. patches where the leaf is white or pale, papery and see-through (the green tissue is eaten from inside, leaving the two skins), often with dark grains of frass inside; blotches join and leaflets dry or fold; also holes or tunnels in the growing tip, stems or fruit (pinholes near the stalk). On tomato, blotch mines like this mean Tuta absoluta, even when there are also many small pale spots.',
    '  2. SERPENTINE LEAF MINER (Liriomyza): THIN, winding, snake-like trails of even width that slowly widen, with a fine dark line of frass along the trail; plus many tiny pale feeding punctures; never in fruit or stems.',
    '  3. Do not call blotch mines thrips, mites, spray burn or a leaf spot disease: thrips and mites give silvery streaks or fine stippling on the surface, not hollow see-through patches; leaf spots have rings or a coloured margin and are not hollow.',
    '  4. When the photo shows white papery patches on tomato leaves, name Tuta absoluta first unless the mines are clearly thin winding trails.'] },
];
const plantRules = b => b.seg === 'plant' ? PLANT_RULES.filter(r => r.when.test(b.subject || '')).flatMap(r => r.rule) : [];
function buildIdPrompt(b, hasImages) {
  const animal = b.seg !== 'plant';
  const lines = [
    animal
      ? `You are a very experienced livestock and aquaculture veterinarian advising small farmers in India. Segment: ${SEGS[b.seg]}.`
      : 'You are an experienced plant protection specialist and crop nutrition adviser helping Indian farmers.',
    `Subject: ${b.subject || 'not given'}.`,
    b.part ? `Part shown or affected: ${b.part}.` : '',
    b.signs.length ? `Signs the farmer ticked: ${b.signs.join('; ')}.` : 'The farmer ticked no signs.',
    b.text ? `The farmer says: "${b.text}"` : '',
    b.context.length ? `Other facts: ${b.context.join('; ')}.` : '',
    hasImages ? 'Look carefully at every photo like a field officer or vet: colour, lesions, swelling, posture, discharges, parasites, and the surroundings.' : 'There are no photos: reason only from the signs and facts.',
    ...plantRules(b),
    'Compare with this list of known problems (id. name [kind] - how it looks):',
    b.candidates.map((c, i) => `${i + 1}. ${c.n} [${c.k}${c.f ? ', ' + c.f : ''}] - ${c.d}`).join('\n'),
    'Rules:',
    '- Choose at most 3 problems from the list, best first. Give the number from the list as id. Do not invent ids.',
    '- confidence is "high" only when the signs are distinctive and clearly present. Use "medium" or "low" otherwise. Several diseases look alike, so never sound certain when you are not.',
    '- why: one or two plain sentences saying which of the signs or what you saw fits that problem, and what does not.',
    '- seen: exactly what is visible in the photos (leave empty when there are no photos).',
    '- Do not let a common mild problem hide a dangerous one. If a problem marked reportable, zoonotic or fast-spreading could explain what you see, including late or healing stages such as scabs, scars, hair loss or dried lesions, keep it among your three with its honest confidence and say why in the why field, and put a question in ask that would confirm or rule it out.',
    '- urgency: "emergency" when an animal may die or suffer within hours or days, the disease is notifiable or can pass to people, or a crop is being destroyed fast; "soon" when it needs an expert within a day or two; otherwise "routine".',
    '- If what you see is a problem not on the list, put its common name in guess. If it is healthy or normal, return no matches and say so in summary.',
    '- ask: up to 3 short follow-up questions or checks that would best separate the leading possibilities (for example: "Is the milk clotted in one quarter or all four?").',
    '- summary: 2 to 3 plain sentences: what is most likely, how sure you are, and what the farmer should do first.',
    animal ? '- Never give drug names with doses or injections for the farmer to give himself. For serious, notifiable or unclear cases, tell the farmer to call a veterinarian. Mention a human health risk when a disease can pass to people.' : '- Do not give chemical doses. Start with scouting and non-chemical steps.',
    '- If the photos are blurred, too far, too dark or do not show the problem, say so in quality and ask for a better photo rather than guessing.',
    `Write observed, why, seen, guess, note, ask and summary in ${LANGS[b.lang] || 'English'}. Use simple words a farmer understands. Keep problem ids as numbers.`,
  ];
  return lines.filter(Boolean).join('\n');
}

async function identify(req, env, headers) {
  if (!env.GEMINI_API_KEY) return reply({ ok: false, error: 'not configured' }, 500, headers);
  const len = +req.headers.get('content-length') || 0;
  if (len > MAX_BODY_BYTES) return reply({ ok: false, error: 'too large' }, 413, headers);
  let body;
  try { body = await req.json(); } catch { return reply({ ok: false, error: 'bad json' }, 400, headers); }
  const seg = clean(body.seg, 20);
  if (!SEGS[seg]) return reply({ ok: false, error: 'unknown segment' }, 400, headers);
  const images = [];
  for (const s of (Array.isArray(body.images) ? body.images : []).slice(0, MAX_IMAGES)) {
    if (typeof s !== 'string' || s.length > MAX_IMAGE_CHARS) return reply({ ok: false, error: 'image too large' }, 413, headers);
    const d = splitDataUrl(s);
    if (!d) return reply({ ok: false, error: 'not an image' }, 400, headers);
    images.push(d);
  }
  const cands = (Array.isArray(body.candidates) ? body.candidates : []).slice(0, 80).map(c => ({
    id: clean(c && c.id, 60), n: clean(c && c.n, 90), k: clean(c && c.k, 20), d: clean(c && c.d, 330), f: clean(c && c.f, 30),
  })).filter(c => c.id && c.n);
  if (!cands.length) return reply({ ok: false, error: 'no candidates' }, 400, headers);
  const b = {
    seg, lang: LANGS[body.lang] ? body.lang : 'en', subject: clean(body.subject, 90), part: clean(body.part, 60),
    signs: arr(body.signs, 25, 90), text: clean(body.text, 600), context: arr(body.context, 12, 120), candidates: cands,
  };
  if (!images.length && !b.signs.length && !b.text) return reply({ ok: false, error: 'nothing to read' }, 400, headers);
  const parts = [{ text: buildIdPrompt(b, images.length > 0) }].concat(images.map(d => ({ inline_data: { mime_type: d.mime, data: d.data } })));
  const r = await raceModels(env, parts, ID_SCHEMA, 54_000);
  if (!r.result) { console.log('gemini failed', JSON.stringify(r.tried)); return reply({ ok: false, error: 'reader unavailable', tried: r.tried }, 502, headers); }
  const seen = new Set();
  const matches = (r.result.matches || []).slice(0, 3).map(m => {
    const c = cands[Number(m.id) - 1];
    if (!c || seen.has(c.id)) return null; seen.add(c.id);
    return { id: c.id, confidence: m.confidence, seen: clean(m.seen, 300), why: clean(m.why, 400) };
  }).filter(Boolean);
  return reply({
    ok: true, matches, urgency: r.result.urgency || 'routine', quality: r.result.quality || '',
    observed: clean(r.result.observed, 500), guess: clean(r.result.guess, 90), note: clean(r.result.note, 400),
    ask: arr(r.result.ask, 3, 200), summary: clean(r.result.summary, 700), model: r.model,
  }, 200, headers);
}

/* ---------------- translate ---------------- */
const TR_SCHEMA = {
  type: 'OBJECT',
  properties: { items: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
    id: { type: 'STRING' }, n: { type: 'STRING' }, d: { type: 'STRING' }, now: { type: 'ARRAY', items: { type: 'STRING' } },
    no: { type: 'ARRAY', items: { type: 'STRING' } }, vet: { type: 'STRING' }, prev: { type: 'ARRAY', items: { type: 'STRING' } }, diff: { type: 'STRING' },
  }, required: ['id', 'n', 'd'] } } },
  required: ['items'],
};
const LAB_SCHEMA = { type: 'OBJECT', properties: { labels: { type: 'ARRAY', items: { type: 'STRING' } } }, required: ['labels'] };
async function translate(req, env, headers) {
  if (!env.GEMINI_API_KEY) return reply({ ok: false, error: 'not configured' }, 500, headers);
  let body;
  try { body = await req.json(); } catch { return reply({ ok: false, error: 'bad json' }, 400, headers); }
  const lang = LANGS[body.lang] && body.lang !== 'en' ? body.lang : '';
  if (!lang) return reply({ ok: false, error: 'bad language' }, 400, headers);
  if (Array.isArray(body.labels)) {
    const labels = arr(body.labels, 90, 600);
    if (!labels.length) return reply({ ok: false, error: 'nothing to translate' }, 400, headers);
    const p = [
      `Translate these short labels from an app for farmers into ${LANGS[lang]}. Use simple, everyday words that farmers of the region use for animal, bird, fish, bee and crop problems, not literary words. Keep the same order and the same number of labels. Keep numbers and units.`,
      JSON.stringify({ labels }),
    ].join('\n');
    const lr = await runModels(env, [{ text: p }], LAB_SCHEMA, 40_000, true);
    if (!lr.result || !Array.isArray(lr.result.labels) || lr.result.labels.length !== labels.length) return reply({ ok: false, error: 'translator unavailable', tried: lr.tried }, 502, headers);
    return reply({ ok: true, labels: lr.result.labels.map(x => clean(x, 900)), model: lr.model }, 200, headers);
  }
  const items = (Array.isArray(body.items) ? body.items : []).slice(0, 4).map(i => ({
    id: clean(i.id, 60), n: clean(i.n, 120), d: clean(i.d, 700), now: arr(i.now, 12, 420), no: arr(i.no, 8, 300), vet: clean(i.vet, 300), prev: arr(i.prev, 8, 300), diff: clean(i.diff, 400),
  })).filter(i => i.id && i.n);
  if (!items.length) return reply({ ok: false, error: 'nothing to translate' }, 400, headers);
  const prompt = [
    `Translate this farm health advice from English into ${LANGS[lang]}. The readers are farmers, so use simple, everyday words of the region, not literary ones.`,
    'Keep the meaning exactly. Keep numbers, units, product and disease names recognisable (disease names may stay in English in brackets after the local name if the local name is not widely known). Do not add or remove advice. Keep every id unchanged and the same arrays in the same order.',
    JSON.stringify({ items }),
  ].join('\n');
  const r = await runModels(env, [{ text: prompt }], TR_SCHEMA, 45_000, true);
  if (!r.result) return reply({ ok: false, error: 'translator unavailable', tried: r.tried }, 502, headers);
  const out = (r.result.items || []).map(i => ({
    id: clean(i.id, 60), n: clean(i.n, 200), d: clean(i.d, 1200), now: arr(i.now, 12, 700), no: arr(i.no, 8, 500), vet: clean(i.vet, 500), prev: arr(i.prev, 8, 500), diff: clean(i.diff, 700),
  })).filter(i => items.some(x => x.id === i.id));
  return reply({ ok: true, items: out, model: r.model }, 200, headers);
}

export async function handleProtect(req, url, env) {
  const origin = req.headers.get('Origin') || '';
  const { h, ok } = corsHeaders(origin, env);
  if (req.method === 'OPTIONS') return new Response(null, { status: ok ? 204 : 403, headers: h });
  const route = url.pathname.replace(/^\/protect\//, '');
  if (route === 'health') return reply({ ok: true, key: !!env.GEMINI_API_KEY }, 200, h);
  if (req.method !== 'POST' || (route !== 'identify' && route !== 'translate')) return reply({ ok: false, error: 'not found' }, 404, h);
  if (!ok) return reply({ ok: false, error: 'origin not allowed' }, 403, h);
  const ip = req.headers.get('CF-Connecting-IP') || 'unknown';
  if (limited(route, ip)) return reply({ ok: false, error: 'too many requests, try again in a few minutes' }, 429, h);
  try { return await (route === 'identify' ? identify(req, env, h) : translate(req, env, h)); }
  catch (e) { console.log('protect error', e && e.message); return reply({ ok: false, error: 'server error' }, 500, h); }
}
