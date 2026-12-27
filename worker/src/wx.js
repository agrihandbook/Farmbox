/* Weather service for the Farm Box and Weather Compass tools.
   Sources, all open and usable on a site with ads when credited:
   - MET Norway Locationforecast (CC BY 4.0) for the next 9 days
   - NASA POWER (open data) for past weather and 10-year climate
   - OpenStreetMap Nominatim (ODbL) for place search
   Results are cached here so the upstream services see few requests, and every request carries our identity. */

const UA = 'agrihandbook.com weather-compass/1.0 (https://www.agrihandbook.com/p/contact-us.html; wikikrishi@gmail.com)';
const WX_RATE = { windowMs: 10 * 60 * 1000, max: 90 };
const wxHits = new Map();

function wxLimited(ip) {
  const now = Date.now();
  const list = (wxHits.get(ip) || []).filter(t => now - t < WX_RATE.windowMs);
  if (list.length >= WX_RATE.max) { wxHits.set(ip, list); return true; }
  list.push(now); wxHits.set(ip, list);
  if (wxHits.size > 5000) wxHits.clear();
  return false;
}

const num = (v, d = 1) => (v == null || !isFinite(v) ? null : Math.round(v * 10 ** d) / 10 ** d);
const json = (body, status, headers, maxAge) => new Response(JSON.stringify(body), {
  status, headers: Object.assign({}, headers, maxAge ? { 'Cache-Control': 'public, max-age=' + maxAge } : {}),
});

async function cached(req, ttl, make) {
  const cache = caches.default, key = new Request(new URL(req.url).toString().replace(/&?_=\d+/, ''), { method: 'GET' });
  const hit = await cache.match(key);
  if (hit) return hit;
  const res = await make();
  if (res.status === 200) {
    const out = new Response(res.body, res);
    out.headers.set('Cache-Control', 'public, max-age=' + ttl);
    await cache.put(key, out.clone());
    return out;
  }
  return res;
}

function coord(url) {
  const lat = parseFloat(url.searchParams.get('lat')), lon = parseFloat(url.searchParams.get('lon'));
  if (!isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return { lat, lon };
}
const isoDay = d => d.toISOString().slice(0, 10);
const validDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !isNaN(Date.parse(s));

/* ---------------- place search ---------------- */
function placeName(a, fallback) {
  a = a || {};
  return a.city || a.town || a.village || a.hamlet || a.suburb || a.city_district || a.municipality || a.county || a.state_district || fallback || '';
}
function placeDetail(a) {
  a = a || {};
  return [a.state_district && a.state_district !== placeName(a) ? a.state_district : '', a.state, a.country].filter(Boolean).join(', ');
}
async function geocode(url) {
  const q = (url.searchParams.get('q') || '').trim().slice(0, 80);
  if (q.length < 2) return { status: 400, body: { ok: false, error: 'type at least 2 letters' } };
  const u = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&addressdetails=1&accept-language=en&q=' + encodeURIComponent(q);
  const r = await fetch(u, { headers: { 'User-Agent': UA, 'Accept': 'application/json' } });
  if (!r.ok) return { status: 502, body: { ok: false, error: 'place search unavailable' } };
  const list = await r.json();
  return { status: 200, body: { ok: true, results: (list || []).map(x => ({
    name: placeName(x.address, (x.display_name || '').split(',')[0]), detail: placeDetail(x.address), kind: x.type || '',
    lat: num(+x.lat, 4), lon: num(+x.lon, 4),
  })) } };
}
async function reverse(c) {
  const u = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&addressdetails=1&accept-language=en&lat=${c.lat.toFixed(2)}&lon=${c.lon.toFixed(2)}`;
  const r = await fetch(u, { headers: { 'User-Agent': UA, 'Accept': 'application/json' } });
  if (!r.ok) return { status: 200, body: { ok: true, name: '', detail: '' } };
  const x = await r.json();
  return { status: 200, body: { ok: true, name: placeName(x.address, ''), detail: placeDetail(x.address) } };
}

/* ---------------- forecast: MET Norway ---------------- */
const rad = d => d * Math.PI / 180;
/* clear-sky global radiation (Haurwitz), dimmed by cloud (Kasten and Czeplak) */
function solarWm2(tUtc, lat, lon, cloudFrac) {
  const d = new Date(tUtc), doy = (Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5;
  const g = 2 * Math.PI / 365 * (doy - 1 + (d.getUTCHours() - 12) / 24);
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const eot = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const solarMin = d.getUTCHours() * 60 + d.getUTCMinutes() + eot + 4 * lon;
  const H = rad(solarMin / 4 - 180);
  const cz = Math.sin(rad(lat)) * Math.sin(decl) + Math.cos(rad(lat)) * Math.cos(decl) * Math.cos(H);
  if (cz <= 0.02) return 0;
  const clear = 1098 * cz * Math.exp(-0.057 / cz);
  const n = Math.min(1, Math.max(0, cloudFrac));
  return Math.max(0, clear * (1 - 0.75 * Math.pow(n, 3.4)));
}

async function forecast(c) {
  const u = `https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=${c.lat.toFixed(2)}&lon=${c.lon.toFixed(2)}`;
  const r = await fetch(u, { headers: { 'User-Agent': UA, 'Accept': 'application/json' } });
  if (!r.ok) return { status: 502, body: { ok: false, error: 'forecast unavailable' } };
  const d = await r.json(), ts = d.properties.timeseries, alt = d.geometry.coordinates[2];
  const tz = Math.round(c.lon / 15 * 2) / 2;
  const T = ts.map(x => ({ t: Date.parse(x.time), i: x.data.instant.details, n1: x.data.next_1_hours, n6: x.data.next_6_hours }));
  /* hourly grid: linear between points, rain spread over the step it belongs to */
  const H = [];
  const f = (a, b, k) => a == null || b == null ? (a != null ? a : b) : a + (b - a) * k;
  for (let k = 0; k < T.length - 1; k++) {
    const a = T[k], b = T[k + 1], hrs = Math.round((b.t - a.t) / 36e5);
    for (let h = 0; h < hrs; h++) {
      const w = h / hrs, t = a.t + h * 36e5;
      let rain = 0;
      if (a.n1 && a.n1.details) rain = a.n1.details.precipitation_amount || 0;
      else if (a.n6 && a.n6.details) rain = (a.n6.details.precipitation_amount || 0) / 6;
      H.push({
        t, temp: f(a.i.air_temperature, b.i.air_temperature, w), rh: f(a.i.relative_humidity, b.i.relative_humidity, w),
        dew: f(a.i.dew_point_temperature, b.i.dew_point_temperature, w), wind: f(a.i.wind_speed, b.i.wind_speed, w),
        dir: a.i.wind_from_direction, cloud: f(a.i.cloud_area_fraction, b.i.cloud_area_fraction, w) / 100,
        uv: f(a.i.ultraviolet_index_clear_sky, b.i.ultraviolet_index_clear_sky, w), pres: a.i.air_pressure_at_sea_level, rain,
        tmax6: a.n6 && h === 0 && a.n6.details ? a.n6.details.air_temperature_max : null, tmin6: a.n6 && h === 0 && a.n6.details ? a.n6.details.air_temperature_min : null,
      });
    }
  }
  H.forEach(x => { x.rad = solarWm2(x.t, c.lat, c.lon, x.cloud); });
  const first = ts[0], now = first.data.instant.details;
  const current = {
    time: first.time, temp: num(now.air_temperature), feels: num(now.apparent_air_temperature), rh: num(now.relative_humidity, 0), dew: num(now.dew_point_temperature),
    wind: num(now.wind_speed), dir: num(now.wind_from_direction, 0), cloud: num(now.cloud_area_fraction, 0), uvClear: num(now.ultraviolet_index_clear_sky),
    pressure: num(now.air_pressure_at_sea_level, 0), fog: num(now.fog_area_fraction, 0), rad: num(H[0] ? H[0].rad : 0, 0),
    rain1h: num(first.data.next_1_hours && first.data.next_1_hours.details ? first.data.next_1_hours.details.precipitation_amount : null),
  };
  const byDay = new Map();
  H.forEach(x => {
    const day = isoDay(new Date(x.t + tz * 36e5));
    if (!byDay.has(day)) byDay.set(day, []);
    byDay.get(day).push(x);
  });
  const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
  const daily = [...byDay.entries()].map(([date, a]) => {
    const maxes = a.map(x => x.tmax6).filter(v => v != null), mins = a.map(x => x.tmin6).filter(v => v != null);
    return {
      date, hours: a.length,
      tmax: num(Math.max(...a.map(x => x.temp), ...maxes)), tmin: num(Math.min(...a.map(x => x.temp), ...mins)), tmean: num(mean(a.map(x => x.temp))),
      rh: num(mean(a.map(x => x.rh)), 0), rhMax: num(Math.max(...a.map(x => x.rh)), 0), rhMin: num(Math.min(...a.map(x => x.rh)), 0), dew: num(mean(a.map(x => x.dew))),
      wind10: num(mean(a.map(x => x.wind))), wind10max: num(Math.max(...a.map(x => x.wind))), cloud: num(mean(a.map(x => x.cloud)) * 100, 0),
      rad: num(a.reduce((s, x) => s + x.rad * 3600 / 1e6, 0), 1), uvMax: num(Math.max(...a.map(x => x.uv || 0)), 1), rain: num(a.reduce((s, x) => s + x.rain, 0)),
      humidHours: a.filter(x => x.rh >= 90).length,
    };
  });
  const hourly = H.slice(0, 72).map(x => ({ t: new Date(x.t).toISOString(), temp: num(x.temp), rh: num(x.rh, 0), wind: num(x.wind), rad: num(x.rad, 0), cloud: num(x.cloud * 100, 0), rain: num(x.rain) }));
  return { status: 200, body: { ok: true, lat: c.lat, lon: c.lon, elevation: alt, tz, updated: d.properties.meta.updated_at, current, hourly, daily } };
}

/* ---------------- history and climate: NASA POWER ---------------- */
const PW_PARAMS = 'T2M,T2M_MAX,T2M_MIN,RH2M,T2MDEW,WS2M,WS10M,WS10M_MAX,PRECTOTCORR,ALLSKY_SFC_SW_DWN,GWETROOT,TS,PS';
function snap(c) { return { lat: Math.round(c.lat / 0.5) * 0.5, lon: Math.round(c.lon / 0.625) * 0.625 }; }
async function powerDaily(c, start, end) {
  const s = snap(c);
  const u = `https://power.larc.nasa.gov/api/temporal/daily/point?parameters=${PW_PARAMS}&community=AG&longitude=${s.lon.toFixed(3)}&latitude=${s.lat.toFixed(3)}&start=${start.replace(/-/g, '')}&end=${end.replace(/-/g, '')}&format=JSON`;
  const r = await fetch(u, { headers: { 'User-Agent': UA } });
  if (!r.ok) return null;
  const d = await r.json(), p = d.properties.parameter, dates = Object.keys(p.T2M || {});
  const v = (k, day) => { const x = p[k] && p[k][day]; return x == null || x === -999 ? null : x; };
  return { cell: { lat: s.lat, lon: s.lon, elevation: d.geometry.coordinates[2] }, days: dates.map(k => ({
    date: k.slice(0, 4) + '-' + k.slice(4, 6) + '-' + k.slice(6),
    tmean: v('T2M', k), tmax: v('T2M_MAX', k), tmin: v('T2M_MIN', k), rh: v('RH2M', k), dew: v('T2MDEW', k), wind2: v('WS2M', k), wind10: v('WS10M', k), wind10max: v('WS10M_MAX', k),
    rain: v('PRECTOTCORR', k), rad: v('ALLSKY_SFC_SW_DWN', k), soilWet: v('GWETROOT', k), tSkin: v('TS', k), pres: v('PS', k),
  })) };
}
async function history(c, start, end) {
  const a = Date.parse(start), b = Date.parse(end);
  if (!(b >= a)) return { status: 400, body: { ok: false, error: 'end date is before start date' } };
  if (a < Date.parse('1990-01-01')) return { status: 400, body: { ok: false, error: 'history starts in 1990' } };
  if ((b - a) / 864e5 > 366 * 15) return { status: 400, body: { ok: false, error: 'at most 15 years at a time' } };
  const out = await powerDaily(c, start, end);
  if (!out) return { status: 502, body: { ok: false, error: 'history unavailable' } };
  const lastWith = out.days.filter(d => d.tmean != null).map(d => d.date).pop() || null;
  return { status: 200, body: { ok: true, cell: out.cell, lastAvailable: lastWith, days: out.days.filter(d => d.tmean != null) } };
}

function pct(sorted, p) { if (!sorted.length) return null; const i = (sorted.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo); }
const avg = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : null;
function doyOf(date) { const d = new Date(date + 'T00:00:00Z'); const y = d.getUTCFullYear(); const n = Math.round((d - Date.UTC(y, 0, 1)) / 864e5) + 1; const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; return leap && n > 59 ? n - 1 : n; }  /* 1..365, 29 Feb joins 28 Feb */

async function climate(c) {
  const y = new Date().getUTCFullYear() - 1, start = `${y - 9}-01-01`, end = `${y}-12-31`;
  const out = await powerDaily(c, start, end);
  if (!out) return { status: 502, body: { ok: false, error: 'climate data unavailable' } };
  const days = out.days.filter(d => d.tmean != null);
  const months = Array.from({ length: 12 }, () => []);
  days.forEach(d => months[+d.date.slice(5, 7) - 1].push(d));
  const years = new Set(days.map(d => d.date.slice(0, 4))).size || 1;
  const monthly = months.map(a => {
    const col = k => a.map(d => d[k]).filter(v => v != null);
    const txs = col('tmax').sort((p, q) => p - q), tns = col('tmin').sort((p, q) => p - q), ws = col('wind10max').sort((p, q) => p - q);
    return {
      tmax: num(avg(txs)), tmin: num(avg(tns)), tmean: num(avg(col('tmean'))), txHot: num(pct(txs, 0.95)), tnCold: num(pct(tns, 0.05)), txAbs: num(txs[txs.length - 1]), tnAbs: num(tns[0]),
      rh: num(avg(col('rh')), 0), dew: num(avg(col('dew'))), rain: num(col('rain').reduce((s, v) => s + v, 0) / years, 0), rainyDays: num(col('rain').filter(v => v >= 1).length / years, 1),
      rad: num(avg(col('rad'))), wind10: num(avg(col('wind10'))), windMax: num(pct(ws, 0.95)), soilWet: num(avg(col('soilWet')), 2), tSkin: num(avg(col('tSkin'))),
      hot35: num(txs.filter(v => v > 35).length / years, 1), hot40: num(txs.filter(v => v > 40).length / years, 1), cool10: num(tns.filter(v => v < 10).length / years, 1), near0: num(tns.filter(v => v <= 4).length / years, 1),
    };
  });
  /* day-of-year outlook: every year's value within 7 days of the date */
  const byDoy = Array.from({ length: 366 }, () => []);
  days.forEach(d => byDoy[doyOf(d.date)].push(d));
  const L = ['tx', 'tn', 'txlo', 'txhi', 'tnlo', 'tnhi', 'rh', 'rn', 'rp', 'rd', 'w'].reduce((o, k) => (o[k] = [], o), {});
  for (let n = 1; n <= 365; n++) {
    const win = [];
    for (let k = -7; k <= 7; k++) win.push(...byDoy[((n - 1 + k + 365) % 365) + 1]);
    const col = k => win.map(d => d[k]).filter(v => v != null);
    const tx = col('tmax').sort((p, q) => p - q), tn = col('tmin').sort((p, q) => p - q), rn = col('rain');
    L.tx.push(num(avg(tx))); L.tn.push(num(avg(tn))); L.txlo.push(num(pct(tx, 0.1))); L.txhi.push(num(pct(tx, 0.9)));
    L.tnlo.push(num(pct(tn, 0.1))); L.tnhi.push(num(pct(tn, 0.9))); L.rh.push(num(avg(col('rh')), 0));
    L.rn.push(num(avg(rn), 1)); L.rp.push(num(rn.filter(v => v >= 1).length / (rn.length || 1) * 100, 0)); L.rd.push(num(avg(col('rad')))); L.w.push(num(avg(col('wind10'))));
  }
  return { status: 200, body: { ok: true, cell: out.cell, period: `${y - 9} to ${y}`, years, monthly, doy: L } };
}

/* ---------------- router ---------------- */
export async function handleWx(req, url, h, ok) {
  if (!ok) return json({ ok: false, error: 'origin not allowed' }, 403, h);
  if (req.method !== 'GET') return json({ ok: false, error: 'not found' }, 404, h);
  const ip = req.headers.get('CF-Connecting-IP') || 'unknown';
  if (wxLimited(ip)) return json({ ok: false, error: 'too many requests, try again in a few minutes' }, 429, h);
  const route = url.pathname.slice(4);
  try {
    if (route === 'geocode') return cached(req, 7 * 86400, async () => { const r = await geocode(url); return json(r.body, r.status, h); }).then(r => withCors(r, h));
    const c = coord(url);
    if (!c) return json({ ok: false, error: 'lat and lon needed' }, 400, h);
    if (route === 'reverse') return cached(req, 30 * 86400, async () => { const r = await reverse(c); return json(r.body, r.status, h); }).then(r => withCors(r, h));
    if (route === 'forecast') return cached(req, 1800, async () => { const r = await forecast(c); return json(r.body, r.status, h); }).then(r => withCors(r, h));
    if (route === 'climate') return cached(req, 60 * 86400, async () => { const r = await climate(c); return json(r.body, r.status, h); }).then(r => withCors(r, h));
    if (route === 'history') {
      const s = url.searchParams.get('start'), e = url.searchParams.get('end');
      if (!validDate(s) || !validDate(e)) return json({ ok: false, error: 'start and end dates needed (YYYY-MM-DD)' }, 400, h);
      const recent = Date.parse(e) > Date.now() - 12 * 864e5;
      return cached(req, recent ? 6 * 3600 : 30 * 86400, async () => { const r = await history(c, s, e); return json(r.body, r.status, h); }).then(r => withCors(r, h));
    }
  } catch (e) { console.log('wx error', route, e && e.message); return json({ ok: false, error: 'server error' }, 500, h); }
  return json({ ok: false, error: 'not found' }, 404, h);
}
function withCors(res, h) {
  const out = new Response(res.body, res);
  Object.keys(h).forEach(k => { if (k.toLowerCase().startsWith('access-control') || k === 'Vary') out.headers.set(k, h[k]); });
  return out;
}
