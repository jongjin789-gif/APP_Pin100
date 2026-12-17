const key='pin100-web-110-1'
const paths=['./','index.html','icon.png','manifest.webmanifest','app.js','ios.js','pin100.png','xlsx.js','tesseract.min.js','worker.min.js','eng.traineddata','tesseract-core-lstm.wasm.js']
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(paths.map(p=>new Request(p,{cache:'reload'})))).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))
 e.respondWith(caches.open(key).then(async c=>(await c.match(e.request,{ignoreSearch:true}))||fetch(e.request)))
})
