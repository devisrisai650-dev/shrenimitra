'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const langs={en:'English',te:'తెలుగు',hi:'हिन्दी'};
const key='shrenimitra.v2';
const publicSite='https://shrenimitra.deed.page/';
const query=new URL(location.href).searchParams;
const entry=query.get('s')||query.get('station');
const entryId=/^[1-6]$/.test(entry||'')?Number(entry)-1:null;
const webRoot=location.protocol==='https:'&&!/^(localhost|127[.]0[.]0[.]1|\[::1\])$/.test(location.hostname)
 ? new URL('./',location.href).href : publicSite;
const bundled=typeof packageAssets!=='undefined';
const asset=path=>bundled?packageAssets[path]:path;
const audio=$('#audio'), reader=$('#reader'), pop=$('#popup');
const initial=()=>({lang:'en',big:false,pace:1,saved:[],done:[],correct:[],position:{},opened:{},events:[],last:0,lamp:false});
let state=initial(),persist=true;
try{Object.assign(state,JSON.parse(localStorage.getItem(key)||'{}'))}catch{persist=false}
if(!Object.prototype.hasOwnProperty.call(langs,state.lang))state.lang='en';
function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch{persist=false}}
function t(en,te,hi){return {en,te,hi}[state.lang]||en}
let page='home',filter=0,current=0,quiz=false,answer=null,autoCount=false,station=null,toastId;
const I=(name,s=20,fill=false)=>`<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.85" fill="${fill?'currentColor':'none'}" stroke-linecap="round" stroke-linejoin="round">${drawings[name]}</svg>`;
const btn=(a,body,c='',label='')=>`<button type="button" data-a="${a}" class="${c}" ${label?'aria-label="'+label+'" title="'+label+'"':''}>${body}</button>`;
const row=(a,b)=>`<div class="row">${a}${b}</div>`;
const text=(i=current)=>stories[i][state.lang], times=(i=current)=>cues[state.lang]?.[i]||[0,12,24,36];
const stamp=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
const hero=()=>t('Stories of the','గోదావరి','गोदावरी की');
const eventName=()=>t('Godavari Pushkaralu 2027','గోదావరి పుష్కరాలు 2027','गोदावरी पुष्करालु 2027');
const nav=()=>({home:t('Explore','కథలు','कहानियाँ'),journey:t('My journey','నా యాత్ర','मेरी यात्रा'),guide:t('Festival guide','పుష్కర సమాచారం','पर्व की जानकारी')});
const categories=()=>[t('All stories','అన్ని కథలు','सभी कहानियाँ'),t('Legends','పురాణాలు','पौराणिक कथाएँ'),t('Traditions','సంప్రదాయాలు','परंपराएँ'),t('Landmarks','కట్టడాలు','धरोहर'),t('Nature','ప్రకృతి','प्रकृति')];
const cats=['LayoutGrid','ScrollText','Flame','Landmark','Leaf'];
const qrTitle=()=>t('QR stations','క్యూఆర్ కేంద్రాలు','क्यूआर केंद्र');
const insights=()=>t('Activity','వినియోగం','गतिविधि');
const closeLabel=()=>t('Close','మూసివేయండి','बंद करें');
const startLabel=()=>t('Start listening','వినడం మొదలుపెట్టండి','सुनना शुरू करें');
const againLabel=()=>t('Continue listening','మళ్లీ వినండి','आगे सुनें');
const langLabel=()=>t('Choose a language','భాషను ఎంచుకోండి','भाषा चुनें');
const listenLabel=()=>t('Listen','వినండి','सुनें');
const quizTitle=()=>t('Quick quiz','చిన్న ప్రశ్న','छोटा सवाल');
const btnLang=()=>btn('language',I('Globe',18)+langs[state.lang]+I('ChevronDown',15),'language',langLabel());
const bigText=()=>btn('big','Aa','aa'+(state.big?' active':''),t('Change text size','అక్షరాల పరిమాణం','अक्षरों का आकार'));
const wordmark=()=>`<img src="${asset('art/mark.svg')}" alt="" width="48" height="48">Shrenimitra`;
function record(type,id=current){
 const e={type,id,lang:state.lang};
 metric(type,id);state.events.push(e);
 if(state.events.length>1500)state.events.shift();
 save();
 
}
function notice(s){const el=$('#toast');el.textContent=s;el.classList.add('show');clearTimeout(toastId);toastId=setTimeout(()=>el.classList.remove('show'),2400)}
function navTo(p){
 if(pop.open)pop.close(); if(reader.open)shut(); page=p;filter=0;
 render();window.scrollTo(0,0);
}
function render(){
 document.documentElement.lang=state.lang;
 document.documentElement.classList.toggle('big',state.big);
 const icons={home:'Compass',journey:'Route',guide:'CalendarDays'};
 $('#top').innerHTML=`<div class="wrap head">${btn('go.home',wordmark(),'brand')}<nav>${Object.entries(nav()).map(([id,label])=>btn('go.'+id,I(icons[id],19)+label,page===id?'selected':'')).join('')}</nav><div class="actions">${btnLang()}${bigText()}</div></div>`;
 $('#main').innerHTML=({home,journey,guide,stations,stats})[page]();
 $('#bottom').innerHTML=`<div class="wrap foot"><div>${btn('go.home',wordmark(),'brand')}<p>${eventName()} · ${t('Independent prototype','నమూనా','स्वतंत्र प्रोटोटाइप')}</p></div><div class="links">${btn('go.stations',I('QrCode',17)+qrTitle())}${btn('go.stats',I('ChartColumn',17)+insights())}${btn('about',I('Info',17)+t('About','మా గురించి','परिचय'))}</div></div>`;
 
}
// Static editions never contact a reporting service. Server injects opt-in capability.
const shared=!!document.querySelector('meta[name="reporting"]');
const consentKey='river.metrics.permission',pendingKey='river.pending.v1';
const boardId=/^[1-9]\d{0,3}$/.test(query.get('b')||'')?Number(query.get('b')):0;
function allowed(){try{return shared&&localStorage.getItem(consentKey)==='yes'}catch{return false}}
let sending=false,backoff=1500,retry;
function pending(){try{return JSON.parse(localStorage.getItem(pendingKey)||'[]')}catch{return []}}
function metric(type,id){
 if(!allowed()||!['station','play','end','right','wrong','read'].includes(type))return;
 try{
 const bag=pending().filter(r=>Date.now()-r.time<86400000).slice(-119);
 bag.push({event:crypto.randomUUID(),time:Date.now(),kind:type,station:id+1,board:id===entryId?boardId:0,lang:state.lang});
 localStorage.setItem(pendingKey,JSON.stringify(bag));scheduleSend(1200)
 }catch{}
}
function scheduleSend(ms){if(!sending&&!retry)retry=setTimeout(()=>{retry=null;flushMetrics()},ms)}
async function flushMetrics(){
 if(!allowed()||sending||!navigator.onLine)return;
 const events=pending().filter(r=>Date.now()-r.time<86400000).slice(0,30);
 if(!events.length)return;
 sending=true;
 try{
 const res=await fetch('/api/events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({events}),keepalive:true,signal:AbortSignal.timeout(9000)});
 if(!res.ok&&res.status!==400)throw Error();
 const sent=new Set(events.map(x=>x.event));
 if(allowed())localStorage.setItem(pendingKey,JSON.stringify(pending().filter(x=>!sent.has(x.event)&&Date.now()-x.time<86400000)));
 backoff=1500
 }catch{backoff=Math.min(60000,2*backoff)}
 finally{sending=false;if(allowed()&&pending().length)scheduleSend(backoff+Math.random()*900)}
}
function toolsBar(){
 if(bundled)return '';
 return '<div class="riverTools">'+btn('offline',I('Download',18)+t('Save 6 stories offline','6 కథలను ఆఫ్‌లైన్‌లో దాచుకోండి','6 कहानियाँ ऑफलाइन रखें')+' · '+langs[state.lang],'outline')+
 (shared?btn('privacy',t('Usage sharing','వినియోగ సమాచారం','उपयोग साझा करें')+' · '+(allowed()?t('On','ఆన్','चालू'):t('Off','ఆఫ్','बंद')),'quiet'):'')+
 '<span role="status" class="packStatus"></span></div>'
}
function privacy(){
 modal(t('Optional reporting','ఐచ్ఛిక నివేదిక','वैकल्पिक रिपोर्टिंग'),'<p>'+t('Share station and board numbers, language, listening events and quiz outcomes for the pilot. No name or GPS requested. Delivery may retry for 24 hours. The server keeps event records for 30 days. You can turn this off at any time.','పైలట్ కోసం కేంద్రం, బోర్డు సంఖ్య, భాష, ఆడియో మరియు క్విజ్ వినియోగాన్ని పంచుకోవచ్చు. పేరు, GPS అడగము. 24 గంటల వరకు మళ్లీ పంపవచ్చు. సర్వర్‌లో 30 రోజులు ఉంచుతాము. ఎప్పుడైనా ఆపవచ్చు.','पायलट के लिए केंद्र, बोर्ड संख्या, भाषा, ऑडियो और प्रश्न के परिणाम साझा करें। नाम या GPS नहीं चाहिए। 24 घंटे तक फिर भेज सकते हैं। सर्वर पर 30 दिन रखेंगे। कभी भी बंद करें।')+'</p>'+btn('permit',allowed()?t('Stop sharing','పంచుకోవడం ఆపండి','साझा करना बंद करें'):t('Allow sharing','అనుమతించండి','अनुमति दें'),'primary'))
}
let saving=false;
async function downloadPack(){
 if(saving)return;
 const l=state.lang;
 const status=msg=>document.querySelectorAll('.packStatus').forEach(el=>el.textContent=msg);
 saving=true;
 try{
 if(!navigator.serviceWorker||!window.caches)throw Error();
 status(t('Preparing…','సిద్ధం చేస్తున్నాం…','तैयारी…'));
 await Promise.race([navigator.serviceWorker.ready,new Promise((_,no)=>setTimeout(no,12000))]);
 const cache=await caches.open('river-packs-v1');
 const files=['art/river.webp',...['heading','italic','bold','sans','serif','Telugu','Devanagari'].map(f=>'font/'+f+'.woff2'),...stories.flatMap((_,i)=>['art/'+i+'.webp','sound/'+l+i+'.mp3'])];
 let count=0;
 for(const path of files){
 if(!await cache.match(path)){
 const r=await fetch(path,{signal:AbortSignal.timeout(20000)});
 if(r.status!==200||/text\/html/.test(r.headers.get('Content-Type')||''))throw Error();
 await cache.put(path,r)
 }
 status(langs[l]+' · '+(++count)+' / '+files.length)
 }
 status(langs[l]+' · '+t('Ready offline on this device','ఈ ఫోన్‌లో ఆఫ్‌లైన్‌లో సిద్ధం','इस डिवाइस पर ऑफलाइन तैयार'))
 }catch{status(t('Could not finish. Check storage and connection, then retry.','ఇంటర్నెట్, నిల్వ తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.','कनेक्शन और स्टोरेज जाँचकर फिर कोशिश करें।'))}
 finally{saving=false}
}
if(shared){window.addEventListener('online',flushMetrics);window.addEventListener('pagehide',flushMetrics);scheduleSend(2000)}

function home(){
 const playId=nextId();
 return `<section class="hero"><div class="wrap"><div class="intro">
 <div class="eyebrow"><span class="star">✦</span>${eventName()}<i></i></div>
 <h1>${hero()}<br><em>${t('Godavari','కథలు','कहानियाँ')}</em></h1>
 <p>${t('While you wait, hear where the river begins and why lamps light up its banks at dusk.','మీరు వేచి ఉండగా గోదావరి పురాణాలు, సంప్రదాయాలు, తీర ప్రాంత కథలు వినండి.','प्रतीक्षा के इन पलों में सुनिए गोदावरी के तट की कहानियाँ, लोककथाएँ और परंपराएँ।')}</p>
 <div class="buttons">${btn('start.'+playId,I('Play',18,true)+(state.position[playId]>0?againLabel():startLabel()),'primary')}${btn('go.stations',I('QrCode',20)+qrTitle(),'outline')}</div>
 </div></div></section>
 <section class="wrap collection">${toolsBar()}<div class="collection-top"><h2>${t('Explore stories','కథలు తెలుసుకోండి','कहानियाँ खोजें')}<span class="orn" aria-hidden="true">✦</span></h2>
 <div class="chips">${categories().map((s,i)=>btn('filter.'+i,s,'chip '+(filter===i?'on':''))).join('')}</div></div>
 <div id="cards" class="grid">${cards()}</div></section>`
}
const nextId=()=>state.position[state.last]>0?state.last:Math.max(0,stories.findIndex((_,i)=>!state.done.includes(i)));
const mark=(i)=>btn('save.'+i,I('Bookmark',19,state.saved.includes(i)),'bookmark '+(state.saved.includes(i)?'saved':''),state.saved.includes(i)?t('Remove bookmark','తీసివేయండి','बुकमार्क हटाएँ'):t('Save story','దాచుకోండి','कहानी सहेजें'));
const cards=()=>stories.map((s,i)=>!filter||s.cat===filter?card(i):'').join('');
function card(i){
 const s=stories[i],d=text(i),done=state.done.includes(i);
 return `<article class="card">${btn('read.'+i,`<div class="cover"><img loading="lazy" decoding="async" src="${asset('art/'+i+'.webp')}" alt=""><span class="duration">${I('Headphones',15)}${stamp(times(i)[3])}</span>${state.position[i]?'<i class="line" style="width:'+state.position[i]*100+'%"></i>':''}</div>
 <div class="info"><div class="tag">${I(cats[s.cat],16)} ${categories()[s.cat]}${done?I('CircleCheck',18):''}</div><h3>${d[0]}</h3><span class="place">${I('MapPin',15)}${d[1]}</span></div>`,'card-main')}${mark(i)}${btn('start.'+i,I('Play',17,true),'listen',listenLabel()+' · '+d[0])}</article>`
}
function journey(){
 const n=state.done.length, q=state.correct.length, s=state.saved;
 return `<section class="wrap inner"><div class="eyebrow">${I('Route')} ${eventName()}</div><h1>${nav().journey}</h1>
 <div class="progressBox"><div><h2>${n===6?t('Journey complete','యాత్ర పూర్తయింది','यात्रा पूरी हुई'):t('Your river trail','మీ నదీ యాత్ర','आपकी नदी यात्रा')}</h2><p>${n}/6 ${t('stories completed','కథలు పూర్తయ్యాయి','कहानियाँ पूरी हुईं')} · ${q}/6 ${t('quizzes solved','సరైన జవాబులు','सही जवाब')}</p>
 <progress value="${n}" max="6"></progress></div>${btn('read.'+nextId(),I(n===6?'RotateCcw':'Play',17,true)+(n===6?t('Listen again','మళ్లీ వినండి','दोबारा सुनें'):t('Continue journey','కొనసాగించండి','आगे बढ़ें')),'primary')}</div>
 <div class="trail">${stories.map((s,i)=>btn('read.'+i,`<img alt="" src="${asset('art/'+i+'.webp')}"><div><span>${t('Station','కేంద్రం','केंद्र')} ${i+1} · ${text(i)[1]}</span><h3>${text(i)[0]}</h3></div>${state.correct.includes(i)?I('Trophy'):''}${I(state.done.includes(i)?'CircleCheck':'CirclePlay',25)}`,state.done.includes(i)?'finished':'')).join('')}</div>
 <h2>${t('Saved stories','దాచిన కథలు','सहेजी हुई कहानियाँ')}</h2>
 ${s.length?'<div class="grid">'+s.map(card).join('')+'</div>':'<p class="muted">'+t('Tap the bookmark on any story to save it here.','కథను ఇక్కడ దాచడానికి బుక్‌మార్క్ నొక్కండి.','कहानी यहाँ सहेजने के लिए बुकमार्क दबाएँ।')+'</p>'}
 <p class="muted">${persist?t('Your progress stays in this browser.','మీ పురోగతి ఈ బ్రౌజర్‌లోనే ఉంటుంది.','आपकी प्रगति इसी ब्राउज़र में रहती है।'):t('Progress lasts for this session.','ఈ సెషన్ వరకు మాత్రమే.','प्रगति इस सत्र तक रहेगी।')}</p></section>`
}
const district='https://eastgodavari.ap.gov.in/godavari-pushkaralu-2027/';
const external=(url,label)=>`<a href="${url}" rel="noopener noreferrer" target="_blank">${label} ${I('ExternalLink',15)}</a>`;
const lightLabel=()=>t('Light a virtual diya','దీపం వెలిగించండి','आभासी दीप जलाएँ');
function guide(){
 return `<section class="wrap inner"><div class="eyebrow">${I('CalendarDays')}${nav().guide}</div>
 <h1>${eventName()}</h1><div class="guidegrid">
 <div class="paper"><h2>${t('26 June – 7 July 2027','26 జూన్ – 7 జూలై 2027','26 जून – 7 जुलाई 2027')}</h2>
 <div class="tag">${I('MapPin',18)} ${t('Rajamahendravaram & Kovvuru, Andhra Pradesh','రాజమహేంద్రవరం, కొవ్వూరు · ఆంధ్రప్రదేశ్','राजमहेंद्रवरम और कोव्वूर, आंध्र प्रदेश')}</div>
 <p>${t('Every twelve years, families gather along the Godavari for Pushkaralu. A ghat is a set of steps leading down to the water. Many pilgrims come here for a sacred dip.','ప్రతి పన్నెండేళ్లకు ఒకసారి గోదావరి పుష్కరాలకు కుటుంబాలు తరలివస్తాయి. నదిలోకి దిగే మెట్లను ఘాట్ అంటారు. ఎందరో భక్తులు పుణ్యస్నానానికి ఇక్కడికి వస్తారు.','हर बारह साल में गोदावरी पुष्करालु के लिए परिवार नदी किनारे मिलते हैं। पानी तक जाने वाली सीढ़ियों को घाट कहते हैं। कई यात्री यहाँ पवित्र स्नान के लिए आते हैं।')}</p>
 <p>${t('For current dates, ghat details, transport and hospitals, check the district website. This prototype has no live announcements.','తాజా తేదీలు, ఘాట్లు, రవాణా, ఆసుపత్రుల కోసం జిల్లా వెబ్‌సైట్ చూడండి. ఇక్కడ ప్రత్యక్ష ప్రకటనలు లేవు.','ताज़ा तारीखों, घाटों, परिवहन और अस्पतालों की जानकारी ज़िले की वेबसाइट पर देखें। यहाँ लाइव घोषणाएँ नहीं हैं।')}</p>
 ${external(district,t('East Godavari district guide','తూర్పు గోదావరి జిల్లా సమాచారం','पूर्वी गोदावरी ज़िला गाइड'))}</div>
 <div class="paper virtual"><img alt="" src="${asset('art/1.webp')}"><h2>${t('An evening at Pushkar Ghat','పుష్కర ఘాట్‌లో ఓ సాయంత్రం','पुष्कर घाट की एक शाम')}</h2><p>${t('Join from home. Listen to the story of aarti and light a symbolic lamp on your screen.','ఇంటి నుంచే హారతి కథ విని మీ తెరపై ప్రతీకగా దీపం వెలిగించండి.','घर से आरती की कहानी सुनिए और अपनी स्क्रीन पर प्रतीक के रूप में एक दीप जलाइए।')}</p>
 <div class="buttons">${btn('start.1',I('Headphones')+listenLabel(),'outline')}${btn('lamp',I('Flame')+lightLabel(),'primary')}</div></div>
 </div></section>`
}
function codeURL(i){
 const url=new URL(webRoot);
 if(i>=0)url.searchParams.set('s',String(i+1));
 return url.href
}
function qr(u){
 const code=new QRCode(-1,3);code.addData(u);code.make();
 const n=code.getModuleCount(); let path='';
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(code.isDark(y,x))path+='M'+(x+6)+' '+(y+6)+'h1v1h-1z';
 return `<svg class="qrcode" shape-rendering="crispEdges" viewBox="0 0 ${n+12} ${n+12}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="QR"><rect width="100%" height="100%" fill="white"/><path d="${path}" fill="#000"/></svg>`
}
const stationName=i=>i<0?'Shrenimitra':t('Station','కేంద్రం','केंद्र')+' '+(i+1);
const openText=()=>t('Open station','కేంద్రం తెరవండి','केंद्र खोलें');
const copyText=()=>t('Copy link','లింక్ కాపీ','लिंक कॉपी करें');
const qrZoom=()=>t('Enlarge code','కోడ్ పెద్దది చేయండి','कोड बड़ा करें');
const shareText=()=>t('Share','పంచుకోండి','साझा करें');
const stationURL=i=>`<a class="short" href="${codeURL(i)}">${codeURL(i).replace(/^https?:\/\//,'').replace(/\/$/,'')}</a>`;
function selectStation(){
 modal(qrTitle(),`<p>${t('Select the number on your sign.','మీ బోర్డుపై ఉన్న సంఖ్యను ఎంచుకోండి.','बोर्ड पर लिखा नंबर चुनें।')}</p>`+stories.map((s,i)=>btn('station.'+i,'<b>'+(i+1)+'</b><span>'+text(i)[0]+'</span>'+I('CirclePlay',20),'opt stationpick')).join(''))
}
function bigCode(i){
 const title=i<0?t('Stories of the Godavari','గోదావరి కథలు','गोदावरी की कहानियाँ'):text(i)[0];
 modal(stationName(i),`<section class="bigCode"><h3>${title}</h3>
 <div class="codeview">${qr(codeURL(i))}</div>
 <b>${t('Scan with your camera','కెమెరాతో స్కాన్ చేయండి','कैमरे से स्कैन करें')}</b>
 ${stationURL(i)}
 <div class="buttons">${btn('download.'+i,I('Download',18)+'PNG','outline')}${btn('copy.'+i,I('Copy',17)+copyText(),'outline')}${btn('share.'+i,I('Share2',18)+shareText(),'primary')}</div>
 <div class="copyNotice" role="status"></div></section>`,'qrDialog')
}
async function copyURL(i){
 const url=codeURL(i);
 try{
  await navigator.clipboard.writeText(url);
  const msg=t('Link copied','లింక్ కాపీ అయింది','लिंक कॉपी हुआ');
  if(pop.open&&$('.copyNotice'))$('.copyNotice').textContent=msg;
  else if(reader.open)modal(msg,`<p>${stationURL(i)}</p>`);
  else notice(msg)
 }catch{
  modal(copyText(),`<p>${stationName(i)}</p><input class="url" readonly value="${url}">`);
  $('.url').select()
 }
}
async function shareStation(i){
 if(navigator.share){
  try{await navigator.share({title:i<0?'Shrenimitra':text(i)[0],url:codeURL(i)});return}
  catch(e){if(e.name==='AbortError')return}
 }
 await copyURL(i)
}
function saveQR(i,board=0){
 const code=new QRCode(-1,3);code.addData(codeURL(i)+(board?'&b='+board:''));code.make();
 const n=code.getModuleCount(),c=document.createElement('canvas'),scale=32;
 c.width=c.height=(n+12)*scale;
 const p=c.getContext('2d');p.fillStyle='white';p.fillRect(0,0,c.width,c.height);p.fillStyle='black';
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(code.isDark(y,x))p.fillRect((x+6)*scale,(y+6)*scale,scale,scale);
 const a=document.createElement('a');a.href=c.toDataURL('image/png');a.download='Shrenimitra-'+(board?'Board-'+board+'-':'')+(i<0?'Home':'Station-'+(i+1))+'.png';a.click()
}
function boardKit(){
 const i=Number($('#storySelect').value),b=Number($('#boardNumber').value);
 if(!Number.isInteger(b)||b<1||b>9999)return;
 const u=codeURL(i)+'&b='+b;
 $('#boardResult').innerHTML='<h3>'+text(i)[0]+' · '+b+'</h3><div class="codeview">'+qr(u)+'</div><a class="short" href="'+u+'">'+u+'</a>'+btn('boardpng.'+i+'_'+b,I('Download')+' PNG','primary')
}
function stations(){
 return `<section class="wrap inner stations"><div class="eyebrow">${I('QrCode')}${eventName()}</div>
 ${row('<h1>'+qrTitle()+'</h1>',btn('print',I('Printer')+t('Print signs','ప్రింట్','प्रिंट करें'),'outline'))}
 <p class="lead">${t('Choose one code to show on the big screen. Visitors can scan it with their phone camera and tap a language to listen.','ఒక కోడ్‌ను పెద్దగా చూపించండి. ఫోన్ కెమెరాతో స్కాన్ చేసి భాషను ఎంచుకొని కథ వినవచ్చు.','एक कोड बड़ा करके दिखाएँ। फ़ोन के कैमरे से स्कैन करके भाषा चुनें और कहानी सुनें।')}</p>
 <div class="stationtools buttons">${btn('rootqr',I('QrCode',19)+t('Main QR code','ప్రధాన కోడ్','मुख्य कोड'),'primary')}${btn('entry',I('LayoutGrid',18)+t('Choose by number','సంఖ్యతో ఎంచుకోండి','नंबर से चुनें'),'outline')}<span>${t('No sign-in or app needed.','లాగిన్ లేదా యాప్ అవసరం లేదు.','लॉगिन या ऐप की ज़रूरत नहीं।')}</span></div>
 <details class="boardTool"><summary>${t('Create a numbered board','బోర్డు తయారు చేయండి','बोर्ड बनाएँ')}</summary><form id="boards"><label>${t('Board number','బోర్డు సంఖ్య','बोर्ड संख्या')} <input id="boardNumber" type="number" min="1" max="9999" value="1" required></label><select aria-label="Station" id="storySelect">${stories.map((s,i)=>`<option value="${i}">${i+1}. ${text(i)[0]}</option>`).join('')}</select><button class="primary">QR</button></form><div id="boardResult" class="bigCode"></div></details>
 <div class="grid">${stories.map((s,i)=>`<div class="paper poster"><div class="eyebrow">${stationName(i)}</div>
 <h3>${text(i)[0]}</h3>${btn('enlarge.'+i,qr(codeURL(i)),'scan',qrZoom()+' · '+(i+1))}
 ${stationURL(i)}<strong class="printOnly">Scan to listen · స్కాన్ చేయండి · स्कैन करें</strong>
 <div class="buttons">${btn('enlarge.'+i,I('QrCode',17)+qrZoom(),'primary')}${btn('station.'+i,I('CirclePlay',18)+openText(),'quiet')}</div></div>`).join('')}</div>
 <div class="printOnly">Shrenimitra · ${eventName()} · తెలుగు · हिन्दी · English</div></section>`
}

function stats(){
 return `<section class="wrap inner"><div class="eyebrow">${I('ChartColumn')}Shrenimitra</div><h1>${insights()}</h1>
 <p class="lead">${t('This browser only. Counts show interactions, including repeat visits. Station entries count direct links, including scans. Previews are counted separately.','ఈ బ్రౌజర్‌లో పునరావృతాలతో సహా వినియోగ వివరాలు. నేరుగా లింకు ద్వారా వచ్చినవి, ప్రివ్యూలు విడిగా లెక్కిస్తాం.','केवल इस ब्राउज़र की गतिविधियाँ। बार-बार किए गए उपयोग और सीधे लिंक और पूर्वावलोकन अलग गिने जाते हैं।')}</p>
 <div id="metrics">${metricBody(state.events)}</div>
 <div class="buttons">${btn('export',I('Download')+t('Export CSV','CSV డౌన్‌లోడ్','CSV डाउनलोड'),'outline')}${btn('reset',I('RotateCcw',16)+t('Reset this browser','ఈ బ్రౌజర్ వివరాలు తొలగించండి','यह ब्राउज़र रीसेट करें'),'quiet')}</div></section>`
}
function metricBody(events){
 const count=(type,i=null)=>events.filter(e=>e.type===type&&(i===null||i===e.id)).length;
 const labels=[t('Station link opens','లింకులు తెరిచినవి','लिंक खोले'),t('Audio starts','ఆడియోలు','ऑडियो शुरू'),t('Audio finishes','పూర్తిగా విన్నవి','ऑडियो समाप्त'),t('Correct answers','సరైన జవాబులు','सही जवाब')];
 return `<div class="metrics">${['station','play','end','right'].map((type,i)=>`<div class="paper"><b>${count(type)}</b>${labels[i]}</div>`).join('')}</div>
 <div class="guidegrid"><div class="paper"><h3>${t('Story opens','కథలు తెరిచినవి','कहानी खोली गई')}</h3>
 ${stories.map((s,i)=>`<div class="statrow"><span>${text(i)[0]}</span><progress value="${count('read',i)}" max="${count('read')||1}"></progress><b>${count('read',i)}</b></div>`).join('')}</div>
 <div class="paper"><h3>${t('Audio starts by language','భాషల వారీగా ఆడియోలు','भाषा के अनुसार ऑडियो')}</h3>
 ${Object.entries(langs).map(([l,n])=>{let c=events.filter(e=>e.type==='play'&&e.lang===l).length;return `<div class="statrow"><span>${n}</span><progress value="${c}" max="${count('play')||1}"></progress><b>${c}</b></div>`}).join('')}
 <p>${t('Station previews','కేంద్రం ప్రివ్యూలు','केंद्र पूर्वावलोकन')} · ${count('preview')}</p><p>${t('Quiz attempts','ప్రశ్నలకు ప్రయత్నాలు','प्रश्न प्रयास')} · ${count('right')+count('wrong')}</p>
 <p>${t('Virtual lamps lit','వెలిగించిన దీపాలు','दीप जलाए')} · ${count('lamp')}</p></div></div>`
}
function modal(title,html,cls=''){
 pop.className=cls;pop.innerHTML=`<div class="row"><h2 id="ptitle">${title}</h2>${btn('dismiss',I('X'),'close',closeLabel())}</div>${html}`;
 if(!pop.open)pop.showModal()
}
function language(st=null){
 station=st;
 const cover=st!==null?`<img class="welcome" fetchpriority="high" alt="" src="${asset('art/'+st+'.webp')}"><div class="tag">${stationName(st)} / 6</div><h3>${text(st)[0]}</h3>`:'';
 modal(st!==null?'Shrenimitra':langLabel(),cover+`<p class="choose">${st!==null?t('Choose a language to listen','వినడానికి భాషను ఎంచుకోండి','सुनने के लिए भाषा चुनें'):'తెలుగు · हिन्दी · English'}</p>${['te','hi','en'].map(l=>btn('locale.'+l,'<strong lang="'+l+'">'+langs[l]+'</strong><span lang="'+l+'">'+(st===null?({en:'English',te:'Telugu',hi:'Hindi'}[l]):({en:'Listen in English',te:'తెలుగులో వినండి',hi:'हिन्दी में सुनें'}[l]))+'</span>'+I(st===null&&state.lang===l?'Check':st!==null?'CirclePlay':'ChevronRight',21),'opt')).join('')}`)
}
function showLamp(){
 if(reader.open)audio.pause();
 modal(t('A light for the river','గోదావరికి ఓ దీపం','नदी के लिए एक दीप'),`<div class="scene"><img alt="" src="${asset('art/1.webp')}"><svg class="diya" viewBox="0 0 180 150" aria-hidden="true"><g class="glow"><path fill="#ffac13" d="M91 8Q103 35 106 54T90 77Q58 68 91 8"/><path fill="#fff9b4" d="M91 39Q106 68 90 77Q77 68 91 39"/></g><path fill="#c74b20" stroke="#ffc05b" stroke-width="4" d="M15 74 Q90 100 165 74 Q151 142 90 140 Q30 142 15 74Z"/><path d="M30 96q60 27 120 0" stroke="#ffd07a" stroke-width="6" fill="none" stroke-dasharray="3 7"/></svg></div>
 <p>${t('Take a quiet moment by the water. This lamp is a symbolic offering on your screen.','ఒక్క క్షణం నది ఒడ్డున ఉన్నట్లు ఊహించుకోండి. ఈ దీపం మీ తెరపై ప్రతీక మాత్రమే.','कुछ पल नदी के पास बिताइए। यह दीप आपकी स्क्रीन पर एक प्रतीक है।')}</p>
 ${btn('light',I('Flame')+lightLabel(),'primary full')}`,'lampdialog')
}
function chime(){
 try{const c=new AudioContext(),n=c.currentTime;
 [392,588,784,1176].forEach((f,i)=>{const o=c.createOscillator(),g=c.createGain();o.frequency.value=f;o.connect(g);g.connect(c.destination);g.gain.setValueAtTime(.075/(i+1),n);g.gain.exponentialRampToValueAtTime(.0001,n+2.9);o.start();o.stop(n+3)});setTimeout(()=>c.close(),3400)}catch{}
}
function about(){
 modal(t('About Shrenimitra','శ్రేణిమిత్ర గురించి','श्रेणिमित्र के बारे में'),`<p>${t('A heritage storytelling prototype for Godavari Pushkaralu. Each station pairs an illustrated story with a short question. The scenes are artistic interpretations, and the narration is synthetic. Pronunciations are experimental, especially in Telugu.','ఇది గోదావరి పుష్కరాల కథల నమూనా. ప్రతి కేంద్రంలో ఒక చిత్రకథ, ఒక ప్రశ్న ఉంటాయి. చిత్రాలు కళాత్మక రూపాలు. కృత్రిమ స్వరాల్లో ముఖ్యంగా తెలుగు ఉచ్చారణ పరీక్ష దశలో ఉంది.','गोदावरी पुष्करालु की कहानियों का एक नमूना। हर केंद्र में एक चित्रकथा और एक प्रश्न है। चित्र कलात्मक कल्पना हैं। आवाज़ें कृत्रिम हैं, विशेषकर तेलुगु उच्चारण परीक्षण में है।')}</p>
 <p>${t('Your device stores your progress. The activity view counts opens, plays, audio endings, quiz answers and lamps. No name or location is requested.','మీ పురోగతి ఈ పరికరంలో ఉంటుంది. వినియోగం, జవాబులు, దీపాల సంఖ్య లెక్కిస్తాం. పేరు, చిరునామా అవసరం లేదు.','आपकी प्रगति इस डिवाइस पर रहती है। गतिविधि में कहानियाँ, ऑडियो, जवाब और दीप गिने जाते हैं। नाम या स्थान की ज़रूरत नहीं है।')}</p>
 ${external(district,t('Official event information','అధికారిక సమాచారం','आधिकारिक जानकारी'))}<p>${external(asset('licenses.txt'),t('Credits and licences','లైసెన్సులు','लाइसेंस'))}</p>${btn('go.stats',insights(),'outline')}`)
}
function syncProgress(){
 if(!reader.open||!Number.isFinite(audio.duration)||audio.duration<=0)return;
 state.position[current]=(audio.ended||answer===stories[current].key)?0:audio.currentTime/audio.duration;save()
}
function shut(){
 syncProgress();audio.pause();reader.close();audio.removeAttribute('src');audio.load();render();
}
function audioTrouble(){
 const a=$('#audioAlert');
 if(a&&reader.open)a.innerHTML=t('You can still read the story below.','కింద కథను చదవండి.','नीचे कहानी पढ़ें।')+' '+btn('retryAudio',t('Retry audio','మళ్లీ వినండి','फिर सुनें'),'tryAgain')
}
audio.addEventListener('error',()=>{if(audio.getAttribute('src')&&reader.open)audioTrouble()});
audio.addEventListener('playing',()=>{if($('#audioAlert'))$('#audioAlert').textContent=''});
function speak(){
 audio.playbackRate=state.pace;
 audio.play().catch(e=>{if(e.name!=='AbortError'&&reader.open){
  audioTrouble()
 }})
}
function openStory(i,play=false,replace=false){
 if(reader.open&&!replace)syncProgress();
 audio.pause();current=i;state.last=i;
 const frac=state.position[current]||0;autoCount=false;
 if(!replace){answer=null;quiz=false;record('read')}
 audio.src=asset('sound/'+state.lang+i+'.mp3');
 audio.onloadedmetadata=()=>{if(frac>0&&frac<.995)audio.currentTime=audio.duration*frac;refreshPlayer()};
 audio.preload='metadata';audio.load();audio.playbackRate=state.pace;
 renderReader();if(!reader.open)reader.showModal();
 reader.scrollTop=0;if(play)speak()
}
function renderReader(){
 let s=stories[current],d=text();
 reader.innerHTML=`<div class="reader-head"><div class="row"><div class="tag">${stationName(current)} / 6</div><div class="actions">${btnLang()}${bigText()}${btn('shut',I('X',22),'close',closeLabel())}</div></div></div>
 <div class="reader-art"><img fetchpriority="high" src="${asset('art/'+current+'.webp')}" alt="">${mark(current)}</div>
 <div class="reader-pad"><div class="row titlerow"><div class="place">${I('MapPin',16)}${d[1]}</div>${btn('share.'+current,I('Share2',17)+t('Share','పంచుకోండి','साझा करें'),'sharebtn')}</div><h2 id="rtitle">${d[0]}</h2>
 <div class="player">
 <input type="range" aria-label="${t('Playback position','ఆడియో స్థానం','ऑडियो का स्थान')}" min="0" max="1000" value="0" id="seek">
 <div class="time"><span id="elapsed">0:00</span><span id="total">${stamp(times()[3])}</span></div>
 <div class="controls">${btn('speed',state.pace+'×','speed',t('Playback speed','వేగం','गति'))}${btn('back',I('RotateCcw',24)+'<small>10</small>','seconds',t('Back 10 seconds','10 సెకన్లు వెనక్కి','10 सेकंड पीछे'))}${btn('toggle',I('Play',23,true),'toggle',listenLabel())}${btn('forward',I('RotateCw',24)+'<small>10</small>','seconds',t('Forward 10 seconds','10 సెకన్లు ముందుకు','10 सेकंड आगे'))}${btn('skip',I('SkipForward',21),'',t('Play next story','తదుపరి కథ వినండి','अगली कहानी सुनें'))}</div>
 <div id="audioAlert" role="status"></div></div>
 <div class="tabs">${btn('story',I('BookOpen',18)+t('Story','కథ','कहानी'),quiz?'':'sel')}${btn('quiz',I('CircleHelp',18)+quizTitle(),quiz?'sel':'')}</div>
 <div id="pane"></div></div>`;
 renderPane();refreshPlayer()
}
function renderPane(){
 let s=stories[current],d=text(),right=answer===s.key;
 $('.tabs [data-a="story"]').classList.toggle('sel',!quiz);$('.tabs [data-a="quiz"]').classList.toggle('sel',quiz);
 const nextLabel=current===5?nav().journey:t('Next story','తదుపరి కథ','अगली कहानी');
 $('#pane').innerHTML=quiz?`<div class="quiz"><h3>${d[5]}</h3>${d.slice(6).map((a,i)=>btn('answer.'+i,'<span>'+a+'</span>'+I(answer===i?right?'CircleCheck':'CircleX':'CircleDot',19),'answer '+(answer===i?right?'yes':'no':''))).join('')}
 <div role="status" class="feedback">${answer===null?'':right?t('Correct! This chapter is complete.','సరైన జవాబు! ఈ కథ పూర్తయింది.','सही जवाब! यह कहानी पूरी हुई।'):t('Try again, or reread the story.','మళ్లీ ప్రయత్నించండి లేదా కథ చదవండి.','फिर कोशिश करें या कहानी फिर से पढ़ें।')}</div>
 ${right?btn('next',nextLabel+I(current===5?'Trophy':'SkipForward',17),'primary full'):btn('story',I('BookOpen',18)+t('Read again','మళ్లీ చదవండి','फिर पढ़ें'),'quiet')}</div>`:`<div class="transcript">${d.slice(2,5).map((p,i)=>btn('paragraph.'+i,p,'paragraph')).join('')}</div>
 ${toolsBar()}<div class="source">${external(s.url,s.source)}</div>
 <div class="buttons">${btn('quiz',I('CircleHelp',17)+quizTitle(),'primary')}${current===1?btn('lamp',I('Flame',18)+lightLabel(),'outline'):btn('next',nextLabel,'outline')}</div>`;
 if(quiz&&right)$$('.answer').forEach(b=>b.disabled=true);
 refreshPlayer()
}
function refreshPlayer(){
 if(!reader.open||!$('#seek'))return;
 const duration=audio.duration||times()[3],tm=audio.currentTime||0;
 $('#seek').value=tm/duration*1000;$('#seek').style.setProperty('--seek',(tm/duration*100)+'%');
 $('#elapsed').textContent=stamp(tm);$('#total').textContent=stamp(duration);
 const toggle=$('.toggle'),title=audio.paused?listenLabel():t('Pause','విరామం','रोकें');
 if(toggle.dataset.icon!==title){toggle.dataset.icon=title;toggle.title=title;toggle.setAttribute('aria-label',title);toggle.innerHTML=I(audio.paused?'Play':'Pause',23,true)}
 $$('.paragraph').forEach((p,i)=>p.classList.toggle('current',tm>0&&tm>=times()[i]&&tm<times()[i+1]))
}
audio.addEventListener('timeupdate',refreshPlayer);
audio.addEventListener('playing',()=>{if(reader.open&&!autoCount){record('play');autoCount=true}refreshPlayer()});
audio.addEventListener('pause',()=>{refreshPlayer();syncProgress()});
window.addEventListener('pagehide',syncProgress);
audio.addEventListener('ended',()=>{
 if(!reader.open)return;
 state.position[current]=0;if(!state.done.includes(current))state.done.push(current);autoCount=false;record('end');refreshPlayer();
 if(!quiz){quiz=true;renderPane();reader.scrollTop=$('.reader-art').offsetHeight}
});
document.addEventListener('input',e=>{if(e.target.id==='seek'&&audio.duration){audio.currentTime=audio.duration*e.target.value/1000;refreshPlayer()}});
function tab(q){quiz=q;if(q)audio.pause();renderPane();reader.scrollTop=$('.reader-art').offsetHeight}
function showStation(i,direct=false){
 record(direct?'station':'preview',i);
 state.last=i;save();language(i)
}
for(let dialog of [pop,reader]){
 dialog.addEventListener('cancel',e=>{if(dialog===reader){e.preventDefault();shut()}});
 dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog===reader?shut():dialog.close()});
}
document.addEventListener('click',async event=>{
 const b=event.target.closest('button[data-a]'); if(!b||b.disabled)return;
 const [a,v]=b.dataset.a.split('.'),i=Number(v);
 switch(a){
 case 'offline':downloadPack();break;
 case 'privacy':privacy();break;
 case 'permit':{
 try{const opt=!allowed();localStorage.setItem(consentKey,opt?'yes':'no');if(!opt)localStorage.removeItem(pendingKey);pop.close();render();if(reader.open)renderPane()}catch{pop.close()}break}
 case 'go':navTo(v);break;
 case 'filter':filter=i;$$('.chip').forEach((el,j)=>el.classList.toggle('on',i===j));$('#cards').innerHTML=cards();break;
 case 'read':openStory(i);break;
 case 'start':openStory(i,true);break;
 case 'station':if(pop.open)pop.close();showStation(i,false);break;
 case 'enlarge':bigCode(i);break;
 case 'share':await shareStation(i);break;
 case 'boardpng':saveQR(...v.split('_').map(Number));break;case 'download':saveQR(i);break;
 case 'rootqr':bigCode(-1);break;
 case 'entry':selectStation();break;
 case 'live':if(pop.open)pop.close();if(reader.open)shut();navTo('home');break;
 case 'retryAudio':audio.load();speak();break;
 case 'print':window.print();break;
 case 'copy':await copyURL(i);break;
 case 'about':about();break;
 case 'language':language();break;
 case 'locale':{
 const will=reader.open&&!audio.paused;
 if(reader.open)syncProgress();
 state.lang=v;save();pop.close();render();
 if(station!==null){let n=station;station=null;openStory(n,true)}
 else if(reader.open)openStory(current,will,true);
 break}
 case 'dismiss':pop.close();break;
 case 'shut':shut();break;
 case 'save':{
 state.saved=state.saved.includes(i)?state.saved.filter(n=>n!==i):[...state.saved,i];save();
 const scroll=window.scrollY;render();window.scrollTo(0,scroll);
 if(reader.open)$('#reader .bookmark').outerHTML=mark(i);
 break}
 case 'big':state.big=!state.big;save();document.documentElement.classList.toggle('big',state.big);$$('.aa').forEach(x=>x.classList.toggle('active',state.big));break;
 case 'toggle':audio.paused?speak():audio.pause();break;
 case 'speed':{const speeds=[1,1.25,1.5,.75];state.pace=speeds[(speeds.indexOf(state.pace)+1)%speeds.length];audio.playbackRate=state.pace;b.textContent=state.pace+'×';save();break}
 case 'back':case 'forward':if(audio.duration)audio.currentTime=Math.min(audio.duration,Math.max(0,audio.currentTime+(a==='back'?-10:10)));break;
 case 'skip':openStory((current+1)%6,true);break;
 case 'next':if(current===5)navTo('journey');else openStory(current+1);break;
 case 'paragraph':if(audio.duration)audio.currentTime=times()[i];speak();break;
 case 'story':tab(false);break;
 case 'quiz':tab(true);break;
 case 'answer':{
 if(answer===stories[current].key)break;answer=i;
 if(i===stories[current].key){
 if(!state.correct.includes(current))state.correct.push(current);
 if(!state.done.includes(current))state.done.push(current);
 audio.pause();state.position[current]=0;record('right');chime();
 }else record('wrong');
 renderPane();$('.feedback').scrollIntoView({block:'nearest'});break}
 case 'lamp':showLamp();break;
 case 'light':$('.scene').classList.add('lit');b.disabled=true;b.innerHTML=I('Check')+t('Your diya is lit','మీ దీపం వెలిగింది','आपका दीप जल गया');state.lamp=true;chime();record('lamp',1);break;
 case 'reset':modal(t('Reset this browser?','వివరాలు తొలగించాలా?','रीसेट करें?'),'<p>'+t('Clears saved stories, progress and activity in this browser.','ఈ బ్రౌజర్‌లో దాచిన కథలు, పురోగతి, వినియోగ వివరాలు తొలగుతాయి.','इस ब्राउज़र में सहेजी कहानियाँ, प्रगति और गतिविधि मिट जाएँगी।')+'</p>'+btn('clear',t('Clear data','తొలగించండి','मिटाएँ'),'primary'));break;
 case 'clear':try{localStorage.removeItem(pendingKey);localStorage.removeItem(consentKey)}catch{}state=initial();save();navTo('home');break;
 case 'export':{
 const entries=state.events;
 const blob=new Blob(['event,story,language\n'+entries.map(e=>[e.type,e.id+1,e.lang].join(',')).join('\n')],{type:'text/csv'});
 const el=document.createElement('a');el.href=URL.createObjectURL(blob);el.download='Shrenimitra-activity.csv';el.click();setTimeout(()=>URL.revokeObjectURL(el.href),1000);break}
 }
});
render();
if(entryId!==null)showStation(entryId,true);
else if(query.has('s')||query.has('station'))selectStation();
else if(query.has('qr'))navTo('stations');
if('serviceWorker' in navigator && location.protocol==='https:' && !bundled){
 navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{});
}


document.addEventListener('submit',e=>{if(e.target.id==='boards'){e.preventDefault();boardKit()}});
