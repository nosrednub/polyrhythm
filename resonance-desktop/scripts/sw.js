// Resonance service worker. vite.config.ts fills in the version and the file list at build time.
// Built assets are cached on install and served from the cache. The page itself is fetched from
// the network first so a new deploy shows up on the next visit, with the cached copy offline.
const prefix='resonance-',cache=prefix+__VERSION__,files=__FILES__
const shell=new URL('index.html',self.registration.scope).href
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(cache).then(c=>c.addAll(files.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))
})
self.addEventListener('activate',e=>{
  // The origin hosts other projects, so only this app's older caches are removed.
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cache).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim()))
})
self.addEventListener('fetch',e=>{
  const request=e.request,url=new URL(request.url),scope=new URL(self.registration.scope)
  if(request.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return
  const page=url.pathname===scope.pathname||url.href.split(/[?#]/)[0]===shell
  if(request.mode==='navigate'&&page){
    e.respondWith(fetch(request).then(response=>{
      if(response.ok){const copy=response.clone();e.waitUntil(caches.open(cache).then(c=>c.put(shell,copy)))}
      return response
    }).catch(()=>caches.match(shell,{ignoreVary:true}).then(hit=>hit??Response.error())))
    return
  }
  e.respondWith(caches.match(request,{ignoreSearch:true,ignoreVary:true}).then(hit=>hit??fetch(request)))
})
