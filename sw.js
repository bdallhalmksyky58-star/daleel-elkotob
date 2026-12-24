var C="dlk-v3";
self.addEventListener("install",function(){self.skipWaiting()});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==C}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}));
});
self.addEventListener("fetch",function(e){
  var u=e.request.url;
  if(e.request.method!=="GET")return;
  if(u.indexOf("firebaseio")>-1||u.indexOf("googleapis.com")>-1||u.indexOf("gstatic.com")>-1||u.indexOf("identitytoolkit")>-1)return;
  if(e.request.mode==="navigate"){
    e.respondWith(fetch(e.request).then(function(r){var cp=r.clone();caches.open(C).then(function(c){c.put(e.request,cp)});return r}).catch(function(){return caches.match(e.request)}));
    return;
  }
  e.respondWith(caches.match(e.request).then(function(r){
    return r||fetch(e.request).then(function(res){var cp=res.clone();caches.open(C).then(function(c){c.put(e.request,cp)});return res});
  }));
});
