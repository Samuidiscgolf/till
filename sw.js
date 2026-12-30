/* Keeps a copy of the till on the device, so that it opens without internet. With internet the newest version is used.
   A copy that was just fetched on purpose (Sync, or a new sw.js) is used as it is for 15 minutes: GitHub can still give the version before at the page's own address for up to 10.
   Each version also lies in v/ under its own number, where nothing old can be in the way. */
const NAME='sdgtill-own-1',FILES=['manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'],HOLD=9e5;
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil((async()=>{const c=await caches.open(NAME);
 await c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})));
 const v=await fetch('version.txt',{cache:'no-store'}).then(r=>r.text()).catch(()=>'');
 let r=await fetch('v/'+v.trim()+'.html',{cache:'no-store'}).catch(()=>null);if(!r?.ok)r=await fetch('./',{cache:'reload'});if(!r.ok)throw Error(r.status);
 await c.put('./',new Response(await r.blob(),{headers:{'content-type':'text/html; charset=utf-8'}}));await c.put('fresh',new Response(String(Date.now())))})())});
/* Only old copies of the till are removed. Other pages on the same address keep theirs. */
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(L=>Promise.all(L.filter(n=>n.startsWith('sdgtill-own-')&&n!==NAME).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url),page=q.mode==='navigate';if(q.method!=='GET'||u.origin!==location.origin)return;
 /* The member page in the folder members/ is a page of its own: always straight from the internet, never the till's copy. */
 if(u.pathname.startsWith(new URL('members/',registration.scope).pathname))return;
 /* The same for the report page in the folder reports/. */
 if(u.pathname.startsWith(new URL('reports/',registration.scope).pathname))return;
 /* And the wages page in the folder wages/. */
 if(u.pathname.startsWith(new URL('wages/',registration.scope).pathname))return;
 /* And the staff page in the folder staff/. */
 if(u.pathname.startsWith(new URL('staff/',registration.scope).pathname))return;
 /* What Sync asks for goes straight to the internet. */
 if(!page&&(/\/v\/[a-f0-9]+\.html$/.test(u.pathname)||u.pathname.endsWith('/version.txt')))return;
 const open=caches.open(NAME),key=page?'./':q;
 const work=(async()=>{const c=await open,old=await c.match(key);
  if(page&&old){const f=await c.match('fresh'),age=f?Date.now()-Number(await f.text()):NaN;if(age>=0&&age<HOLD)return {now:old}}
  /* Slow internet: the old copy is shown after 4 seconds, but the new one is still fetched and kept for the next time. */
  const net=fetch(page?'./':q,{cache:'no-cache'}).then(async r=>{if(r.ok)await c.put(key,r.clone());return r.ok||!old?r:old});
  return {now:old?Promise.race([net.catch(()=>old),new Promise(r=>setTimeout(()=>r(old),4000))]):net,net}})();
 e.waitUntil(work.then(w=>w.net).catch(()=>{}));e.respondWith(work.then(w=>w.now))});
