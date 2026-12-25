// Every kind of player through T6, one line each: length, crossing, what is left at the top, visits, mass, day.
//
//   node full.js <file in ways/> [groups] [runs] [Card.field=value ...] [--repo=<path>]
//
// groups: main free little slow odd, with commas, or all. Example: node full.js tri2 main 60 Andromeda.c=4.5e12
// In the environment: DETAIL=1 also levels and hours of every card. VISITS=clock|three|two other visits (visits.js).
// T5NOW=1 T5 without its three changes. OLDRAISE=1 the older bonuses raise T6's cards. W=3 how many threads.
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const os=require('os'); try{os.setPriority(os.constants.priority.PRIORITY_LOW);}catch{}
const L=require('./lib.js'),S=require('./slate6.js'),visits=require('./visits.js'),B=require('./players.js');
const cal=b=>()=>L.calibrated(b);
const K={main:{},free:{},little:{},slow:{},odd:{}};
K.main['needed only, hoarder']=['engaged/thr-hoarder',cal('thr-hoarder')]; K.main['needed only, rusher']=['engaged/thr-rusher',cal('thr-rusher')];
K.main['everything, hoarder']=['engaged/comp-hoarder',cal('comp-hoarder')]; K.main['everything, rusher']=['engaged/comp-rusher',cal('comp-rusher')];
for(const f of ['first','cheapest','dearest','best','extras']) K.free['free: '+f]=['free/'+f,()=>L.free('',B[f])]; K.free['free: random']=['free/random',i=>L.free('',B.random(i))];
K.free['free: what pulls first']=['free/first',()=>L.free('',B.fav('Classical Novae','Magellanic Stream','Local Group Coupling'))];
K.little['little, then everything']=['engaged/thr-hoarder',cal('comp-hoarder')]; K.little['much, then only needed']=['engaged/comp-hoarder',cal('thr-hoarder')];
K.little['little, first lit']=['engaged/thr-rusher',()=>L.free('',B.first)]; K.little['little, cheapest']=['engaged/thr-rusher',()=>L.free('',B.cheapest)]; K.little['little, dearest']=['engaged/thr-rusher',()=>L.free('',B.dearest)]; K.little['little, extras first']=['engaged/thr-rusher',()=>L.free('',B.extras)]; K.little['little, only the line and what it asks for']=['engaged/thr-rusher',()=>L.free('',B.lean)];
for(const b of ['thr-hoarder','comp-hoarder']){K.slow['casual, '+b]=['casual/'+b,cal(b),'casual'];K.slow['two a day, '+b]=['moderate/'+b,cal(b),'moderate'];}
K.odd['waited 3 days in T5']=['free/late3',()=>L.free('',B.first)]; K.odd['waited 14 days in T5']=['free/late14',()=>L.free('',B.first)];
K.odd['ten taps a second']=['free/taps10',()=>L.free('',B.first,{taps:10})]; K.odd['never taps in T6']=['free/first',()=>L.free('',B.first,{taps:0})];
const MIND={}; // someone who changes their mind: begins as one kind, after the crossing goes on as the other
K.odd['needed only, all extras from the crossing on']=['engaged/thr-hoarder',()=>switcher('thr-hoarder','comp-hoarder')]; K.odd['everything, gives up at the crossing']=['engaged/comp-hoarder',()=>switcher('comp-hoarder','thr-hoarder')];
function switcher(a,b){const A=L.calibrated(a),Z=L.calibrated(b);return{name:'x',tapsPerSec:A.tapsPerSec,decide:(s,w,c)=>((s.levels['Andromeda']||0)?Z:A).decide(s,w,c)};}
function own(v,w,e){ if(!v.equal) return w; const c=e.s.carry,k=v.equal/c.allMps,k2=1/c.allMpc; return L.world(v.up.map(u=>u.tier===6?Object.assign({},u,{baseMps:u.baseMps*k,addMps:u.addMps*k,addMpc:u.addMpc*k2}):u)); }
function one(v,w,e,mk,i,sched,o={}){ const s=L.clone(e.s); for(const u of w.byTier[6]) s.levels[u.name]=0; const wo=own(v,w,e); const r=L.play({s,cal:e.cal,rest:e.rest,cpm:e.cpm},mk(i),sched,wo,6,Object.assign({maxDays:120},o)); r.wo=wo; return r; }
function facts(v,w,e,r){ const lv={},at={},vis={}; const t6=w.byTier[6]; let line=0,step=0,full=NaN; const V=r.visits; 
  V.forEach((x,k)=>{for(const b of x.buys) if(b.name){const u=t6.find(q=>q.name===b.name); if(at[b.name]==null){at[b.name]=(b.cal-e.cal)/3600;vis[b.name]=k;} if(b.level===u.maxLevels) at[b.name+' done']=(b.cal-e.cal)/3600; line+=u.consolidation; step=Math.max(step,u.consolidation); if(line>=S.LINE-1e-6&&!(full>=0)) full=(b.cal-e.cal)/3600; b.line=line;}});
  let empty=0,st=0,most=0; for(const x of V.filter(x=>!x.end)){ if(x.buys.some(b=>b.name)) st=0; else {empty++;most=Math.max(most,++st);} }
  const before=(a,b)=>at[a]!=null&&(at[b]==null||at[a]<at[b]); const h=(r.cal-e.cal)/3600; const cross=at['Andromeda'];
  const cv=vis['Andromeda']; const g=r.inc[6]||{};
  return {ok:r.ok,h,cross,frac:cross/h,left:h-cross,full,visits:V.length,after:cv==null?NaN:V.length-1-cv,empty,most,peak:r.peaks[6],r1:r.rate.mps+r.rate.aps*r.rate.mpc,mass:r.s.mass,day:r.cal/86400,buys:r.buys.length,
   triFirst:before('Triangulum','Andromeda')?1:0,triAt:at['Triangulum'],triLast:Object.keys(at).filter(k=>!k.includes(' done')).length&&r.buys.filter(b=>t6.find(u=>u.name===b.name).consolidation>0).slice(-1)[0]?.name==='Triangulum'?1:0,
   sameGiant:cv!=null&&vis['Council of Giants']===cv?1:0,sameTri:cv!=null&&vis['Triangulum']===cv?1:0,firstVisit:cv===0?1:0,firstDay:Math.floor(e.cal/86400+at["Andromeda"]/24)===Math.floor(e.cal/86400)?1:0,
   allIn:V.length===1?1:0, streamBeforeClouds:before('Magellanic Stream','Magellanic Clouds')?1:0,ngcBeforeTri:before('NGC 604','Triangulum')?1:0,streamsBeforeCross:before('Tidal Streams','Andromeda')?1:0,
   earned:(g.passive||0)+(g.auto||0)+(g.taps||0),tapShare:100*(g.visitTaps||0)/((g.visitTaps||0)+(g.visitPassive||0)+(g.visitAuto||0)),autoShare:100*(g.auto||0)/((g.auto||0)+(g.passive||0)),lv:Object.fromEntries(t6.map(u=>[u.name,r.s.levels[u.name]||0])),at}; }
module.exports={K,own,one,facts};
function setup(way,tw){ const v=S.load(way,tw); if(process.env.OLDRAISE){v.equal=0;for(const u of v.up) if(u.tier===6){u.baseMps/=3.15;u.addMps/=3.15;}} if(process.env.T5NOW){v.entries='arrivals-t5-before.json';v.up=L.UPGRADES.map(u=>Object.assign({},u,v.t5Before[u.name])).concat(v.up.filter(u=>u.tier===6));} return v; }
module.exports.setup=setup;
if(isMainThread&&require.main===module){ const [way,gr='main',n='40',...kv]=process.argv.slice(2); const tw={}; for(const x of kv){const k=x.split('=')[0],z=x.split('=')[1]; tw[k]=isNaN(+z)?JSON.parse(z):+z;}
  const N=+(process.env.W||3),out={}; let d=0; for(let k=0;k<N;k++){const wk=new Worker(__filename,{workerData:{way,gr,n:+n,tw,k,N,full:1}});wk.on('message',m=>{for(const x of m)(out[x.g]=out[x.g]||[]).push(x);});wk.on('error',e=>console.log(e));wk.on('exit',()=>{if(++d===N)print(out,way,kv,gr);});} }
else if(!isMainThread&&workerData&&workerData.full){ const {way,gr,n,tw,k,N}=workerData; const v=setup(way,tw),w=L.world(v.up),E=S.arrivals(v); const res=[]; let j=0;
  for(const G of gr==='all'?Object.keys(K):gr.split(',')) for(const g in K[G]){const[from,mk,sc]=K[G][g];const ne=Math.min(n,E[from].length);for(let i=0;i<ne;i++){if(j++%N!==k)continue;const e=E[from][i];if(!e||!e.s||!e.s.levels)continue; const r=one(v,w,e,mk,i,visits(sc||process.env.VISITS||'clock',i,e)); res.push(Object.assign({g,i},facts(v,w,e,r)));}} parentPort.postMessage(res); }
function print(out,way,kv,gr){ const p=(a,q=.5)=>L.pct(a,q); const F=(x,d=0)=>Number.isFinite(x)?x.toFixed(d):'-',E=x=>Number.isFinite(x)?x.toExponential(1).replace('e+','e'):'-'; const Q=(a,d)=>`${F(p(a),d)}(${F(p(a,.1),d)}-${F(p(a,.9),d)})`; const pc=a=>F(100*a.reduce((x,y)=>x+y,0)/a.length);
  console.log('== '+way,kv.join(' ')); for(const G of gr==='all'?Object.keys(K):gr.split(',')) for(const g in K[G]){const a=(out[g]||[]).filter(x=>x.ok),all=out[g]||[]; if(!all.length)continue; const m=k=>a.map(x=>x[k]);
   console.log(g.padEnd(44),`stuck ${all.length-a.length} h ${Q(m('h')).padEnd(13)} cross ${Q(m('cross')).padEnd(12)} at ${F(100*p(m('frac')))}% left ${Q(m('left')).padEnd(10)} visits ${F(p(m('visits')))} after ${F(p(m('after')))} empty ${F(p(m('empty')))}/${F(p(m('most'),.9))} | full ${F(p(m('full')))} | top ${E(p(m('peak')))} (${E(p(m('peak'),.9))}) out ${E(p(m('mass')))} inc ${E(p(m('r1')))} day ${F(p(m('day')),1)} | tri first ${pc(m('triFirst'))}% last ${pc(m('triLast'))}% | same visit giant ${pc(m('sameGiant'))}% tri ${pc(m('sameTri'))}% | cross 1st visit ${pc(m('firstVisit'))}% same day ${pc(m('firstDay'))}% | wrong: stream ${pc(m('streamBeforeClouds'))}% ngc ${pc(m('ngcBeforeTri'))}%`);
   if(process.env.DETAIL){const ks=Object.keys(a[0]?.lv||{});console.log('      levels '+ks.map(k=>`${k} ${F(p(a.map(x=>x.lv[k])))}`).join(', ')+` | buys ${F(p(m('buys')))} earned ${E(p(m('earned')))} taps ${F(p(m('tapShare')),1)}% pulls ${F(p(m('autoShare')))}%`); console.log('      at '+ks.map(k=>`${k} ${F(p(a.map(x=>x.at[k]).filter(x=>x!=null)))}-${F(p(a.map(x=>x.at[k+' done']).filter(x=>x!=null)))}`).join(', '));}
  } }
