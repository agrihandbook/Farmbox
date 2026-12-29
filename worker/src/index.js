import { handleWx } from './wx.js';
import { handleProtect } from './protect.js';

/* Farm Box photo reader and weather service.
   POST /identify  {images:[dataURL, up to 3] | image:dataURL, item, part?, symptoms?:[text], candidates:[{n,k,s,a}]}
   -> {ok:true, matches:[{n,k,s,a,confidence,seen}], guess, note, quality, model}
   The Gemini key is a Worker secret (GEMINI_API_KEY) and never reaches the browser. */

const MAX_IMAGES = 3;
const MAX_IMAGE_CHARS = 2_800_000;      // about 2 MB of JPEG as base64
const MAX_BODY_BYTES = 9_000_000;
const RATE = { windowMs: 10 * 60 * 1000, max: 12 };   // per visitor, per Worker instance (best effort)
const hits = new Map();

function corsHeaders(origin, env, list) {
  const allowed = ((list && env[list]) || env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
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

/* added to every crop's list when missing, so nutrient, salt and small sucking-pest problems can be named */
const COMMON = [
  { n: 'Potassium deficiency', k: 'Disorder', s: 'Yellowing that starts at the leaf edges and tips of older leaves, later turning brown and dry; a pale or scorched rim', a: 'Check the soil test or the feed recipe for potassium and correct it; in grow bags or hydroponics check feed and drain EC' },
  { n: 'Salt or high EC burn', k: 'Disorder', s: 'Dry pale or brown leaf margins and tips, often on many leaves at once, worse in heat or after heavy feeding', a: 'Measure feed and drain EC, lower the feed strength, increase the drain or leach the medium' },
  { n: 'Calcium deficiency', k: 'Disorder', s: 'Young leaves cupped, distorted or with burnt edges; blossom-end rot on fruit', a: 'Keep watering even, check calcium in the feed or soil, avoid high EC' },
  { n: 'Magnesium deficiency', k: 'Disorder', s: 'Yellowing between the veins of older leaves while the veins stay green', a: 'Check magnesium in the feed or soil test and correct it' },
  { n: 'Nitrogen deficiency', k: 'Disorder', s: 'Even pale green to yellow colour on older leaves first, slow growth', a: 'Check the nitrogen dose against the crop stage' },
  { n: 'Iron deficiency', k: 'Disorder', s: 'Yellowing between the veins of the youngest leaves, veins stay green', a: 'Check the pH of the feed or soil; high pH locks iron out' },
  { n: 'Spider mites', k: 'Pest', s: 'Fine pale or yellow speckling (stippling) on the leaf, tiny moving dots and fine webbing on the underside', a: 'Check the underside with a hand lens, raise humidity, remove badly affected leaves, use a labelled miticide only if needed' },
  { n: 'Thrips', k: 'Pest', s: 'Silvery or pale streaks and speckles, tiny black specks of excreta, distorted young leaves and flowers', a: 'Blue sticky traps, check flowers and young leaves, remove weeds around the crop' },
  { n: 'Whitefly', k: 'Pest', s: 'Tiny white flying insects under the leaves, sticky honeydew, black sooty mould, yellow mottling', a: 'Yellow sticky traps, check undersides, control weeds' },
  { n: 'Leaf curl virus', k: 'Disease', s: 'Young leaves small, crinkled, puckered or curled, often with yellowing or vein thickening, shortened internodes and a bushy stunted plant; spread by whitefly', a: 'No cure: remove and destroy infected plants early, control whitefly, use virus-free seedlings raised under insect net' },
  { n: 'Mosaic virus', k: 'Disease', s: 'Light and dark green or yellow patches (mosaic) on young leaves, raised blisters, puckering and distortion, stunted growth; spread by aphids, thrips or hands and tools', a: 'No cure: remove infected plants, control aphids and thrips, wash hands and tools between plants, use clean seed' },
  { n: 'Aphids', k: 'Pest', s: 'Clusters of small soft insects on young shoots and leaf undersides, curled leaves, sticky honeydew', a: 'Check young shoots, encourage natural enemies, remove heavily infested tips' },
];
function withCommon(list) {
  const key = v => String(v || '').toLowerCase().replace(/[^a-z]+/g, ' ').trim();
  const have = list.map(c => key(c.n));
  const extra = COMMON.filter(c => { const k = key(c.n), root = k.split(' ')[0]; return !have.some(h => h === k || (root.length > 4 && h.includes(root))); });
  return list.concat(extra);
}


/* added to these crops' lists when missing, so the reader can name them */
const CROP_EXTRA = [
  { when: /tomato|potato|brinjal|eggplant|aubergine/i, list: [
    { n: 'Tomato leaf miner (Tuta absoluta)', k: 'Pest', s: 'Wide irregular blotch mines: white, papery, see-through patches with dark frass inside, leaflets drying or folding; holes in the growing tip, stems and fruit (pinholes near the stalk)', a: 'Remove and destroy mined leaves and bored fruit in a closed bag, Tuta pheromone traps, insect net in nurseries and polyhouses, neem or Bt on young caterpillars, a registered insecticide rotated by group if damage rises' },
    { n: 'Serpentine leaf miner (Liriomyza)', k: 'Pest', s: 'Thin winding snake-like white trails of even width with a fine dark line of frass, many tiny pale feeding punctures, on leaves only', a: 'Remove mined leaves, yellow sticky traps, neem seed kernel extract, protect natural enemies' },
  ] },
];
function withCropExtra(list, item) {
  const key = v => String(v || '').toLowerCase().replace(/[^a-z]+/g, ' ').trim();
  const have = list.map(c => key(c.n));
  const extra = CROP_EXTRA.filter(r => r.when.test(item || '')).flatMap(r => r.list).filter(c => !have.some(h => h.includes(key(c.n).split(' ').slice(0, 2).join(' '))));
  return list.concat(extra);
}

function clean(v, n) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n); }

/* field rules that separate look-alike problems on particular crops */
const FIELD_RULES = [
  { when: /chil+i|capsicum|pepper|paprika|bell/i, rule: [
    'Field rule for chilli and capsicum (the leaf curl complex, called murda). Check in this order:',
    '  1. VIRUS FIRST: light and dark green or yellow mosaic patches, raised blisters or puckering between the veins, crinkled or shrunken young leaves bunched at the growing tip, stunting. Any of these means a virus (mosaic virus, or leaf curl virus when leaves are small and curled with yellowing), whatever the direction of curl;',
    '  2. thrips: leaves curling UPWARD (boat-shaped) with silvery or bronze scarring and tiny black specks on the underside, scarred flowers, and NO mosaic or blistering;',
    '  3. mites (yellow or broad mite): leaves curling DOWNWARD, thick, glossy, leathery and brittle with a narrow strap-like tip and copper sheen underneath, and NO mosaic or blistering;',
    '  4. mixed signs are common; name the one the photo supports most and mention the other. Puckered, blistered or mosaic young leaves should never be put down to mites alone.',
  ] },
  { when: /tomato|potato|brinjal|eggplant|aubergine/i, rule: ['Field rule for leaf mines on tomato, potato and brinjal. Look closely at the shape of every mine:', '  1. TOMATO LEAF MINER (Tuta absoluta): wide, irregular BLOTCH mines, i.e. patches where the leaf is white or pale, papery and see-through (the green tissue is eaten from inside, leaving the two skins), often with dark grains of frass inside; blotches join and leaflets dry or fold; also holes or tunnels in the growing tip, stems or fruit (pinholes near the stalk). On tomato, blotch mines like this mean Tuta absoluta, even when there are also many small pale spots.', '  2. SERPENTINE LEAF MINER (Liriomyza): THIN, winding, snake-like trails of even width that slowly widen, with a fine dark line of frass along the trail; plus many tiny pale feeding punctures; never in fruit or stems.', '  3. Do not call blotch mines thrips, mites, spray burn or a leaf spot disease: thrips and mites give silvery streaks or fine stippling on the surface, not hollow see-through patches; leaf spots have rings or a coloured margin and are not hollow.', '  4. When the photo shows white papery patches on tomato leaves, name Tuta absoluta first unless the mines are clearly thin winding trails.'] },
  { when: /tomato|brinjal|eggplant|aubergine/i, rule: [
    'Field rule for tomato and brinjal:',
    '  - upward rolling of young leaves with yellow margins and stunting, whitefly present: leaf curl virus; mosaic, blistering or fern-like narrow leaves: mosaic virus;',
    '  - silvery patches and distorted young leaves: thrips; fine yellow stippling and webbing: spider mites.',
  ] },
  { when: /cucumber|melon|gourd|pumpkin|squash|cucurbit|watermelon/i, rule: [
    'Field rule for cucurbits:',
    '  - angular yellow patches limited by veins, grey-purple growth underneath: downy mildew; white powder on top: powdery mildew;',
    '  - fine pale stippling and webbing: spider mites; silvery scarring and distorted young leaves: thrips;',
    '  - yellow or pale leaf margins on older leaves: potassium deficiency or high EC.',
  ] },
];
function fieldRules(item) {
  return FIELD_RULES.filter(r => r.when.test(item || '')).flatMap(r => r.rule);
}

function buildPrompt(item, part, symptoms, candidates) {
  const list = candidates.map((c, i) => `${i + 1}. ${c.n} [${c.k}] - signs: ${c.s}`).join('\n');
  return [
    'You are an experienced plant protection and crop nutrition specialist advising Indian farmers.',
    `Crop or enterprise: ${item || 'not given'}.`,
    part ? `Part of the plant shown: ${part}.` : 'The farmer did not say which part is shown.',
    symptoms.length ? `Signs the farmer ticked: ${symptoms.join('; ')}.` : '',
    'Look carefully at every photo, the way a field officer would, and check each of these in turn:',
    '  1. leaf edges and tips: any yellow, pale, brown or dry rim, even a thin one;',
    '  2. colour of the leaf blade and between the veins: even, mottled, yellow between green veins;',
    '  3. small marks: fine pale speckles or stippling, spots, rings, holes, tunnels, powdery or downy growth;',
    '  4. insects, eggs, webbing, honeydew or black specks, especially on the underside;',
    '  5. shape: curling, cupping, crinkling, wilting, distortion of young growth.',
    ...fieldRules(item),
    'Then compare what you saw with this list of problems:',
    list,
    'Rules:',
    '- Early and mild problems matter most to farmers. If any of the signs above is visible, do not call the plant healthy: list the closest problems with low or medium confidence and say the signs are mild.',
    '- Call the plant healthy (no matches) only when the leaves are evenly coloured to the edge, with no speckling, spots, insects or distortion.',
    '- Choose at most 3 problems from the list, best first. Give each by its number in the list (field id) and its name, with a severity of mild, moderate or severe.',
    '- confidence is "high" only when the signs are distinctive and clearly visible; "medium" when likely but other causes fit; "low" when it is a possibility worth checking.',
    '- In seen, say exactly what you saw and where (for example: thin pale yellow rim along the leaf margin; scattered pale specks on the upper surface).',
    '- If the photos are blurred, too far, too dark, or do not show the problem, say so in quality and return no matches rather than guessing.',
    '- When the deciding sign would be on the underside, the growing tip or the flowers and those are not shown, keep confidence at medium and say in note which close-up would confirm it.',
    '- If what you see is clearly a problem that is not in the list, put its common name in guess.',
    '- In note, in plain English under 70 words, say what to check next to confirm (for example: look at the underside with a hand lens; measure feed and drain EC). Do not give chemical names or doses.',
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
          severity: { type: 'STRING', enum: ['mild', 'moderate', 'severe'] },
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
  const candidates = withCommon(withCropExtra((Array.isArray(body.candidates) ? body.candidates : []).slice(0, 60).map(c => ({
    n: clean(c && c.n, 80), k: clean(c && c.k, 20), s: clean(c && c.s, 400), a: clean(c && c.a, 400),
  })).filter(c => c.n), item));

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
    return { n: c.n, k: c.k, s: c.s, a: c.a, confidence: m.confidence, severity: m.severity || '', seen: clean(m.seen, 300) };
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
    if (url.pathname.startsWith('/protect/')) return handleProtect(req, url, env);
    if (url.pathname.startsWith('/wx/')) {
      const w = corsHeaders(origin, env, 'WX_ALLOWED_ORIGINS');
      if (req.method === 'OPTIONS') return new Response(null, { status: w.ok ? 204 : 403, headers: w.h });
      return handleWx(req, url, w.h, w.ok);
    }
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
