// Cache the reading interface and visited illustrations. Only requested audio is stored.
const CACHE='shrenimitra-public-v3';
const url=key=>new URL(key,self.registration.scope).href;
const core=['./','style.css','app.js','icons.js','qr.js','stories.js','timing.js','art/mark.svg'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const store=await caches.open(CACHE);
 await store.addAll(core.map(url));
 await self.skipWaiting()
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const names=await caches.keys();
 await Promise.all(names.filter(s=>s.startsWith('shrenimitra-public-')&&s!==CACHE).map(s=>caches.delete(s)));
 await self.clients.claim()
})()));
async function audioResponse(req,store){
 const cached=await store.match(req.url);
 const res=cached||await fetch(req.url);
 if(!res.ok||res.status!==200)return res;
 if(!cached&&/audio|octet-stream/.test(res.headers.get('Content-Type')||'')){
   try{await store.put(req.url,res.clone())}catch{}
 }
 const match=/^bytes=(\d+)-(\d*)$/.exec(req.headers.get('range')||'');
 if(!match)return res;
 const buf=await res.arrayBuffer(),len=buf.byteLength,start=Number(match[1]),end=match[2]?Math.min(len-1,Number(match[2])):len-1;
 if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+len}});
 return new Response(buf.slice(start,end+1),{status:206,headers:{
 'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Content-Length':String(end-start+1),
 'Content-Range':'bytes '+start+'-'+end+'/'+len}})
}
self.addEventListener('fetch',event=>{
 const req=event.request,path=new URL(req.url);
 if(req.method!=='GET'||path.origin!==location.origin||!req.url.startsWith(self.registration.scope))return;
 const key=req.url.slice(self.registration.scope.length).split('?')[0];
 if(!['','index.html',...core].includes(key)&&!(/^(sound|font|art)\//).test(key))return;
 event.respondWith((async()=>{
 const store=await caches.open(CACHE);
 const pack=await caches.open('river-packs-v1');
 if(key.startsWith('sound/')&&await pack.match(req.url))return audioResponse(req,pack);
 if(!key.startsWith('sound/')){const hit=await pack.match(req.url);if(hit)return hit}
 if(key.startsWith('sound/'))return audioResponse(req,store);
 const doc=req.mode==='navigate';
 const target=doc?url('./'):req.url;
 const prior=await store.match(target);
 if(!doc&&prior)return prior;
 try{
  const res=await fetch(req,{signal:AbortSignal.timeout(5500)});
  if(res.ok&&!doc){try{await store.put(target,res.clone())}catch{}}
  return res
 }catch(err){if(prior)return prior;throw err}
 })())
});
