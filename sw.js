// Halaman dan data: salinan di telefon dipaparkan dahulu, versi baharu diambil di latar dan dipakai pada bukaan seterusnya.
// Fail Word/Excel: rangkaian dahulu; salinan terakhir digunakan apabila tiada internet.
const V='pjpk-5',FAIL='pjpk-fail';
const ASAS=['./','app.css','app.js','kelas.js','sheet.js','manifest.webmanifest','lib/barlow.woff2','lib/jszip.min.js','ikon/logo.png','ikon/180.png','ikon/192.png','data/takwim.json','data/fail.json',...[1,2,3,4,5].map(t=>`data/rph${t}.json`)];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(ASAS.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('pjpk-')&&n!==V&&n!==FAIL).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const fail=u.pathname.includes('/fail/');
  e.respondWith((async()=>{
    const c=await caches.open(fail?FAIL:V);
    const net=()=>fetch(e.request,{cache:'no-cache'}).then(async r=>{if(r.ok)await c.put(e.request,r.clone());return r});
    if(fail)return net().catch(async()=>await c.match(e.request)||Response.error());
    const ada=await c.match(e.request,{ignoreSearch:true});
    if(ada){e.waitUntil(net().catch(()=>{}));return ada}
    return net();
  })());
});
