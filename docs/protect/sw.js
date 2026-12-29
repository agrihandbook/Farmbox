/* AgriHandbook Protect offline support. The knowledge base is inside app.js, so the whole checker works without a network;
   only the photo reader and translations need one. Bump VERSION when files change. */
var VERSION='protect-173ffa81';
var SHELL=['./','./index.html','./app.js?v=173ffa81','./app.css?v=173ffa81','./manifest.webmanifest?v=173ffa81','./icon-192.png','./icon-512.png','./favicon.svg?v=173ffa81','./favicon-32.png?v=173ffa81','./apple-touch-180.png?v=173ffa81','./fonts/fraunces-600.woff2','./fonts/plus-jakarta-sans.woff2'];
self.addEventListener('install',function(e){e.waitUntil(caches.open(VERSION).then(function(c){return c.addAll(SHELL.map(function(u){return new Request(u,{cache:'reload'})}))}).then(function(){return self.skipWaiting()}))});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x.indexOf('protect-')===0&&x!==VERSION}).map(function(x){return caches.delete(x)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){
 var req=e.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==self.location.origin)return;
 if(req.mode==='navigate'){e.respondWith(fetch(req).then(function(r){var c=r.clone();caches.open(VERSION).then(function(x){x.put('./index.html',c)});return r}).catch(function(){return caches.match('./index.html')}));return}
 e.respondWith(caches.match(req).then(function(h){return h||fetch(req)}));
});
