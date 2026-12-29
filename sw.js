// Guarda la app completa en el teléfono para abrirla sin internet. La versión cambia con cada publicación.
const V='hoytoca-bab4078f1a', F=["./", "manifest.webmanifest", "icono-180.png", "icono-192.png", "inter-tight.woff2", "estilo.css", "datos.js", "motor.js", "entrenador.js", "pdf.js", "guardado.js", "app.js"];
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(k=>k.startsWith('hoytoca-')&&k!==V).map(k=>caches.delete(k)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith(caches.open(V).then(c=>c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)));});
