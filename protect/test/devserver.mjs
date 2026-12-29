// Local test server for Protect: the real worker code on 8790 with a MOCK Gemini, and the built site (docs/) on 8792.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
const realFetch=globalThis.fetch;
globalThis.fetch=async(url,init)=>{
 if(String(url).includes('generativelanguage.googleapis.com')){
  const body=JSON.parse(init.body),text=body.contents[0].parts[0].text;
  globalThis.__lastPrompt=text;
  let out;
  if(process.env.TRFAIL&&/Translate/.test(text))return new Response('{"error":{"status":"UNAVAILABLE","message":"busy"}}',{status:503});
  if(/Translate this farm health advice/.test(text)){const j=JSON.parse(text.slice(text.indexOf('{"items"')));out={items:j.items.map(i=>({...i,n:'['+(/Hindi/.test(text)?'hi':'xx')+'] '+i.n,d:'[tr] '+i.d}))}}
  else if(/Translate these short labels/.test(text)){const j=JSON.parse(text.slice(text.indexOf('{"labels"')));out={labels:j.labels.map(s=>'~'+s)}}
  else{const m=[...text.matchAll(/^(\d+)\. (.+?) \[/gm)];const pick=(re)=>{const x=m.find(a=>re.test(a[2]));return x?+x[1]:1};
   const id=/udder|milk|cow|cattle|buffalo/i.test(text)&&m.some(a=>/Mastitis/.test(a[2]))?pick(/Mastitis/):pick(/./);
   out={quality:'usable',observed:'mock observation',urgency:/bloat|swollen/i.test(text)?'emergency':'routine',matches:[{id,confidence:'medium',seen:'mock seen',why:'Mock reason: the signs fit.'}],guess:'',note:'',ask:['Is more than one quarter affected?'],summary:'Mock summary: this looks most like the first match.'}}
  return new Response(JSON.stringify({candidates:[{content:{parts:[{text:JSON.stringify(out)}]}}]}),{status:200});
 }
 return realFetch(url,init);
};
const store=new Map();
globalThis.caches={default:{async match(k){const v=store.get(k.url);return v?v.clone():undefined},async put(k,r){store.set(k.url,r.clone())}}};
const mod=(await import('../../worker/src/index.js')).default;
const env={GEMINI_API_KEY:'test',GEMINI_MODELS:'mock',ALLOWED_ORIGINS:'http://127.0.0.1:8792',PROTECT_ALLOWED_ORIGINS:'http://127.0.0.1:8792,http://localhost:8792'};
http.createServer(async(q,s)=>{
 const chunks=[];for await(const c of q)chunks.push(c);
 const r=await mod.fetch(new Request('http://127.0.0.1:8790'+q.url,{method:q.method,headers:q.headers,body:['GET','HEAD'].includes(q.method)?undefined:Buffer.concat(chunks)}),env,{waitUntil(){}});
 s.writeHead(r.status,Object.fromEntries(r.headers));s.end(Buffer.from(await r.arrayBuffer()));
}).listen(8790,'127.0.0.1');
const dir=path.resolve(process.argv[2]||'../docs');
http.createServer((q,s)=>{let p=path.join(dir,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';
 fs.readFile(p,(e,d)=>{if(e){s.writeHead(404);return s.end('nf')}const ext=path.extname(p);s.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.woff2':'font/woff2','.svg':'image/svg+xml'}[ext]||'text/plain'});s.end(d)})}).listen(8792,'127.0.0.1');
console.log('up');
