'use strict';
const el=id=>document.getElementById(id);
let key='',rows=[],generation=0;
function draw(){
 const groups={},totals={station:0,play:0,end:0,right:0};
 for(const r of rows){
 if(el('lang').value&&el('lang').value!==r.lang)continue;
 const g=groups[r.station+'-'+r.board]??={station:r.station,board:r.board,counts:{}};
 g.counts[r.kind]=(g.counts[r.kind]||0)+r.n;
 if(Object.hasOwn(totals,r.kind))totals[r.kind]+=r.n;
 }
 el('totals').replaceChildren();el('data').replaceChildren();
 Object.values(totals).forEach((v,i)=>{let d=document.createElement('div'),b=document.createElement('strong');b.textContent=v;d.append(b,['Link opens','Audio starts','Audio ends','Correct answers'][i]);el('totals').append(d)});
 for(const g of Object.values(groups)){
 const tr=el('data').insertRow();
 [g.station,g.board||'Unnumbered',...['station','read','play','end','right','wrong'].map(k=>g.counts[k]||0)].forEach(x=>tr.insertCell().textContent=x);
 }
 if(!Object.keys(groups).length){const c=el('data').insertRow().insertCell();c.colSpan=8;c.textContent='No shared activity for this selection.'}
}
async function update(){
 const id=++generation;
 try{
 const res=await fetch('/api/report?hours='+el('hours').value,{headers:{Authorization:'Bearer '+key},signal:AbortSignal.timeout(8000)});
 if(id!==generation)return;
 if(res.status===401){logout();el('status').textContent='Check the operator key.';return}
 if(!res.ok)throw Error();
 const obj=await res.json();if(id!==generation)return;rows=obj.rows;
 draw();el('login').hidden=true;el('login').style.display='none';el('report').hidden=false;
 el('status').textContent='Updated '+new Date().toLocaleTimeString()+' · Refreshes every 30 seconds'
 }catch{if(id===generation)el('status').textContent='Reporting unavailable. Displayed data may be stale.'}
}
function logout(){generation++;key='';rows=[];draw();el('report').hidden=true;el('login').hidden=false;el('login').style.display='flex';el('status').textContent=''}
el('login').onsubmit=e=>{e.preventDefault();key=el('key').value;el('key').value='';update()};
el('filters').onsubmit=e=>{e.preventDefault();update()};el('lang').onchange=draw;el('hours').onchange=update;el('exit').onclick=logout;
el('csv').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([['station,board,language,event,count',...rows.filter(r=>!el('lang').value||el('lang').value===r.lang).map(r=>[r.station,r.board,r.lang,r.kind,r.n].join(','))].join('\n')],{type:'text/csv'}));a.download='station-report.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
setInterval(()=>{if(key&&!document.hidden)update()},30000)
