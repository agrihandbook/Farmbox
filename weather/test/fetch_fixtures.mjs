/* Fetches real climate data for a few places through the worker code and saves it as test fixtures. Needs internet. */
import fs from 'fs';
import w from '../../worker/src/index.js';
const store=new Map();
globalThis.caches={default:{match:async k=>store.get(k.url)?.clone(),put:async(k,r)=>{store.set(k.url,r)}}};
const env={ALLOWED_ORIGINS:'https://app.agrihandbook.com',WX_ALLOWED_ORIGINS:'https://app.agrihandbook.com'};
const places={bengaluru:[12.97,77.59],ludhiana:[30.90,75.85],shimla:[31.10,77.17],jaisalmer:[26.92,70.91],kochi:[9.93,76.27],nagpur:[21.15,79.09],guwahati:[26.14,91.74],leh:[34.15,77.58],nairobi:[-1.29,36.82],amsterdam:[52.37,4.90],dubai:[25.20,55.27],sydney:[-33.87,151.21],iowa:[41.6,-93.6]};
for(const [k,[lat,lon]] of Object.entries(places)){
 const r=await w.fetch(new Request(`https://x.workers.dev/wx/climate?lat=${lat}&lon=${lon}`,{headers:{Origin:'https://app.agrihandbook.com'}}),env);
 const d=await r.json();if(!d.ok){console.log(k,'FAILED',JSON.stringify(d));continue}
 fs.writeFileSync(`weather/test/fixtures/climate-${k}.json`,JSON.stringify(d));console.log(k,'saved',d.cell.lat,d.cell.lon,'elev',d.cell.elevation);
 await new Promise(r=>setTimeout(r,1200));
}
