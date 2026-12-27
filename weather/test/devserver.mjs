// Local test server: static files from a folder on 8791, the real worker code (real upstream calls, in-memory cache) on 8790.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
const store=new Map();
globalThis.caches={default:{async match(k){const v=store.get(k.url);return v?v.clone():undefined},async put(k,r){store.set(k.url,r.clone())}}};
const mod=(await import('../../worker/src/index.js')).default;
const env={ALLOWED_ORIGINS:'http://127.0.0.1:8791',WX_ALLOWED_ORIGINS:'http://127.0.0.1:8791,http://localhost:8791'};
http.createServer(async(q,s)=>{
 const url='http://127.0.0.1:8790'+q.url;
 const r=await mod.fetch(new Request(url,{method:q.method,headers:q.headers}),env,{waitUntil(){}});
 s.writeHead(r.status,Object.fromEntries(r.headers));s.end(Buffer.from(await r.arrayBuffer()));
}).listen(8790,'127.0.0.1');
const dir=path.resolve(process.argv[2]||'dist');
http.createServer((q,s)=>{let p=path.join(dir,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';
 fs.readFile(p,(e,d)=>{if(e){s.writeHead(404);return s.end('nf')}s.writeHead(200,{'content-type':p.endsWith('.html')?'text/html':p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':'text/plain'});s.end(d)})}).listen(8791,'127.0.0.1');
console.log('up');
