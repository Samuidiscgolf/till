/* Keeps a copy of the till on the device, so that it opens without internet. With internet the newest version is always used. */
const NAME='sdgtill-own-1',FILES=['./','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(NAME).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))))});
/* Only old copies of the till are removed. Other pages on the same address keep theirs. */
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(L=>Promise.all(L.filter(n=>n.startsWith('sdgtill-own-')&&n!==NAME).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET'||u.origin!==location.origin)return;
 /* The member page in the folder members/ is a page of its own: always straight from the internet, never the till's copy. */
 if(u.pathname.startsWith(new URL('members/',registration.scope).pathname))return;
 e.respondWith((async()=>{const c=await caches.open(NAME),key=q.mode==='navigate'?'./':q,old=await c.match(key),stop=new AbortController(),t=old&&setTimeout(()=>stop.abort(),4000);
  try{const r=await fetch(q.mode==='navigate'?'./':q,{cache:'no-cache',signal:stop.signal});if(r.ok){await c.put(key,r.clone());return r}return old||r}
  catch(x){if(old)return old;throw x}finally{clearTimeout(t)}})())});
