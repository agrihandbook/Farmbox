/* Farm Box offline support. Bump VERSION when the app files change. */
var VERSION='farmbox-v15';
var SHELL=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable-512.png','./favicon-32.png','./apple-touch-180.png','./fonts/fraunces-600.woff2','./fonts/plus-jakarta-sans.woff2'];
self.addEventListener('install',function(e){
 e.waitUntil(caches.open(VERSION).then(function(c){return c.addAll(SHELL)}).then(function(){return self.skipWaiting()}));
});
self.addEventListener('activate',function(e){
 e.waitUntil(caches.keys().then(function(keys){
  return Promise.all(keys.filter(function(k){return k!==VERSION}).map(function(k){return caches.delete(k)}));
 }).then(function(){return self.clients.claim()}));
});
self.addEventListener('fetch',function(e){
 var req=e.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==self.location.origin)return;
 if(url.pathname.indexOf('/protect/')===0||url.pathname==='/protect')return; /* AgriHandbook Protect is its own app with its own offline cache */ /* weather, photo reader and links go straight to the network */
 if(req.mode==='navigate'){
  /* page: newest copy when online, saved copy when offline */
  e.respondWith(fetch(req).then(function(r){var copy=r.clone();caches.open(VERSION).then(function(c){c.put('./index.html',copy)});return r})
   .catch(function(){return caches.match('./index.html')}));
  return;
 }
 e.respondWith(caches.match(req).then(function(hit){return hit||fetch(req)}));
});
