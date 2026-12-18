const key='pin100-web-138-1'
const paths=['./','index.html','digits.bin','strokes.bin','handwriting.js','icon.png','adaptive.png','round-192.png','round-512.png','manifest.webmanifest','app.js','ios.js','pin100.png','xlsx.js','tesseract.min.js','worker.min.js','eng.traineddata','tesseract-core-lstm.wasm.js']
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(paths.map(p=>new Request(p,{cache:'reload'})))).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await self.clients.claim()
 for(const k of await caches.keys())if(["pin100-web-122-1","pin100-web-121-1","pin100-web-120-1","pin100-web-118-1","pin100-web-117-1","pin100-web-116-1","pin100-web-115-1","pin100-web-114-1","pin100-web-113-1","pin100-web-112-1","pin100-web-111-1","pin100-109-ios-1",'pin100-web-110-1'].includes(k))await caches.delete(k)
})()))
self.addEventListener('fetch',e=>{
 const req=e.request
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return
 e.respondWith((async()=>{
  const cache=await caches.open(key)
  if(req.mode==='navigate'||['app.js','ios.js','manifest.webmanifest'].includes(new URL(req.url).pathname.split('/').pop())){
   try{
    const response=await fetch(req,{cache:'no-cache'})
    if(response.ok)return response
   }catch{}
  }
  return await cache.match(req,{ignoreSearch:true})||fetch(req)
 })())
})
