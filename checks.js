const assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{randomBytes,randomUUID}=require('node:crypto');
if(process.env.TEST_DATABASE_URL==null)throw Error('Provide a disposable TEST_DATABASE_URL');
const secret=randomBytes(32).toString('hex'),procs=[];
async function launch(port,db){
 const p=spawn(process.execPath,['server.js'],{env:{...process.env,DATABASE_URL:db,ADMIN_KEY:secret,HOST:'127.0.0.1',PORT:port}});procs.push(p);
 p.stderr.pipe(process.stderr);
 await new Promise((ok,no)=>{p.stdout.once('data',ok);p.once('exit',()=>no(Error('Startup failure')))});
 return 'http://127.0.0.1:'+port
}
(async()=>{
 const a=await launch(3801,process.env.TEST_DATABASE_URL),b=await launch(3802,process.env.TEST_DATABASE_URL);
 const headers={Authorization:'Bearer '+secret},post=(host,events)=>fetch(host+'/api/events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({events})});
 const count=async()=>{let r=await fetch(b+'/api/report',{headers});assert.equal(r.status,200);return (await r.json()).rows.reduce((n,r)=>n+r.n,0)};
 assert.equal((await fetch(a+'/api/report')).status,401);
 assert.equal((await post(a,[{kind:'invalid'}])).status,400);
 assert.equal((await fetch(a+'/admin')).status,200);
 const base=await count(),times=[],started=performance.now();
 let index=0;
 async function worker(){
 while(index<300){
 const i=index++,host=i%2?a:b,station=i%6+1,lang=['hi','en','te'][i%3],t=performance.now();
 assert.ok((await (await fetch(host+'/?s='+station)).text()).includes('name="reporting"'));
 const audio=await fetch(host+'/sound/'+lang+(station-1)+'.mp3',{headers:{Range:'bytes=0-4095'}});
 assert.equal(audio.status,206);assert.equal((await audio.arrayBuffer()).byteLength,4096);
 const events=['station','play','end'].map(kind=>({event:randomUUID(),station,board:i%200+1,lang,kind}));
 assert.equal((await (await post(host,events)).json()).accepted,3);
 assert.equal((await (await post(host===a?b:a,events)).json()).accepted,0);
 times.push(performance.now()-t)
 }}
 await Promise.all(Array.from({length:50},worker));
 const elapsed=performance.now()-started;assert.equal(await count()-base,900);
 console.log('300 synthetic visits, 50 concurrent clients, 2 processes, 1200 HTTP requests, 900 distinct events, 900 retries deduplicated. Elapsed ms',Math.round(elapsed),'p95 ms',Math.round(times.sort((a,b)=>a-b)[284]));
 const c=await launch(3803,'postgres://127.0.0.1:1/absent');
 assert.equal((await fetch(c+'/api/ready')).status,503);
 assert.equal((await fetch(c+'/?s=2')).status,200);
 assert.equal((await fetch(c+'/sound/te1.mp3')).status,200);
 console.log('PASS: outage fallback, authorization, range requests, input validation, reporting across replicas')
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>procs.forEach(p=>p.kill()))
