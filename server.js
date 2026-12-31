'use strict';
const express=require('express'),{Pool}=require('pg'),{rateLimit}=require('express-rate-limit'),helmet=require('helmet'),{timingSafeEqual}=require('node:crypto'),fs=require('node:fs');
const app=express(),token=process.env.ADMIN_KEY||'',dbURL=process.env.DATABASE_URL;
if(token.length<32||!dbURL)throw Error('Set DATABASE_URL and a random ADMIN_KEY of at least 32 characters');
const pool=new Pool({connectionString:dbURL,max:12,connectionTimeoutMillis:3000,statement_timeout:6000});
pool.on('error',()=>console.error('Database connection lost'));
app.disable('x-powered-by');
if(process.env.TRUST_PROXY_HOPS)app.set('trust proxy',Number(process.env.TRUST_PROXY_HOPS));
app.use(helmet({contentSecurityPolicy:{directives:{'default-src':["'self'"],'script-src':["'self'"],'img-src':["'self'",'data:','blob:'],'media-src':["'self'"],'upgrade-insecure-requests':null}}}));
const html=fs.readFileSync(__dirname+'/public/index.html','utf8').replace('<head>','<head><meta name="reporting" content="opt-in">');
app.get(['/','/index.html'],(_,r)=>r.set('Cache-Control','no-cache').send(html));
app.get('/admin',(_,r)=>r.set('Cache-Control','no-store').sendFile(__dirname+'/admin.html'));
app.use(express.static(__dirname+'/public',{index:false,dotfiles:'deny',setHeaders:(res,path)=>res.set('Cache-Control',/\.(webp|woff2|mp3)$/.test(path)?'public, max-age=86400':'no-cache')}));
app.get('/healthz',(_,r)=>r.json({stories:'ok'}));
app.use('/api',(_,r,next)=>{r.set('Cache-Control','no-store');next()});
const limit=n=>rateLimit({windowMs:60000,limit:n,standardHeaders:'draft-7',legacyHeaders:false});
let ready;
async function database(){
 if(!ready)ready=pool.query(`CREATE TABLE IF NOT EXISTS river_events (
 event uuid PRIMARY KEY, received timestamptz NOT NULL DEFAULT now(), station smallint NOT NULL, board smallint NOT NULL, lang varchar(2) NOT NULL, kind varchar(8) NOT NULL);
 CREATE INDEX IF NOT EXISTS river_time ON river_events(received)`).catch(e=>{ready=null;throw e});
 return ready
}
async function trim(){await database();await pool.query("DELETE FROM river_events WHERE received < now()-interval '30 days'")}
trim().catch(()=>console.error('Reporting unavailable, will retry'));
setInterval(()=>trim().catch(()=>console.error('Cleanup failed')),3600000).unref();
app.get('/api/ready',async(_,r)=>{await database();await pool.query('SELECT 1');r.json({reporting:'ok'})});
app.post('/api/events',limit(1200),express.json({limit:'12kb'}),async(q,r)=>{
 const rows=q.body?.events;
 if(!Array.isArray(rows)||!rows.length||rows.length>30||!rows.every(x=>x&&typeof x.event==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(x.event)&&Number.isInteger(x.station)&&x.station>=1&&x.station<=6&&Number.isInteger(x.board)&&x.board>=0&&x.board<=9999&&['en','hi','te'].includes(x.lang)&&['play','end','station','right','wrong','read'].includes(x.kind)))return r.sendStatus(400);
 await database();
 const result=await pool.query('INSERT INTO river_events(event,station,board,lang,kind) SELECT event,station,board,lang,kind FROM jsonb_to_recordset($1::jsonb) AS x(event uuid,station smallint,board smallint,lang text,kind text) ON CONFLICT DO NOTHING',[JSON.stringify(rows)]);
 r.json({accepted:result.rowCount})
});
app.get('/api/report',limit(60),async(q,r)=>{
 const a=Buffer.from(q.get('authorization')||''),b=Buffer.from('Bearer '+token);
 if(a.length!==b.length||!timingSafeEqual(a,b))return r.sendStatus(401);
 const hours=[1,24,168,720].includes(Number(q.query.hours))?Number(q.query.hours):24;
 await database();
 const stats=await pool.query("SELECT station,board,lang,kind,count(*)::int AS n FROM river_events WHERE received >= now()-($1::int * interval '1 hour') GROUP BY 1,2,3,4 ORDER BY 1,2,3,4",[hours]);
 r.json({hours,rows:stats.rows})
});
app.use((e,q,r,next)=>r.status(e.status===413?413:e.status===400?400:503).json({error:'Request unavailable'}));
const server=app.listen(Number(process.env.PORT||3000),process.env.HOST||'0.0.0.0',()=>console.log('Shrenimitra listening',server.address().port));
process.on('SIGTERM',()=>server.close(()=>pool.end()));
