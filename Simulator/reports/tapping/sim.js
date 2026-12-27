// The measure: plays the game with the prototype's own engine, for a given way of tapping and of buying,
// and gives the calendar time of each tier. Jumps over seconds in which nothing can be decided.
'use strict';
const os=require('os'); try{os.setPriority(os.constants.priority.PRIORITY_LOW);}catch{}
const R=process.env.REPO||require('path').resolve(__dirname,'../../..').replace(/\\/g,'/');
const S=R+'/Prototype/src/sim/'; require(S+'data.js');require(S+'core.js');require(S+'strategy.js'); const runner=require(S+'runner.js'); require(S+'offline.js'); const profiles=require(S+'profiles.js'),sweep=require(S+'sweep.js');
const {data,core,strategy}=globalThis.DF.sim; const P=data.DEFAULT_PARAMS,EPS=1e-9,H=3600,D=86400;
const clone=o=>JSON.parse(JSON.stringify(o));
// ov: { 'RR Lyrae': {handSec, handLevels}, ... }; OLD = today (only Local Group Coupling)
function world(ov={}){ const UP=data.UPGRADES.map(u=>Object.assign({},u,ov[u.name]||{})); const by={},prov={}; for(let t=1;t<=11;t++)by[t]=[]; for(const u of UP)by[u.tier].push(u);
 for(const t in by){const names=new Set(by[t].map(u=>u.name)); prov[t]=UP.filter(u=>names.has(u.name)||(u.synergies||[]).some(s=>names.has(s.target)));} return {UP,by,prov,hands:UP.filter(u=>u.handSec)}; }
const NONE={'RR Lyrae':{handSec:0},'Proper Motion':{handSec:0},'Galactic Coupling':{handSec:0}};
const share=(s,w)=>w.hands.reduce((a,u)=>a+u.handSec*Math.min(s.levels[u.name]||0,u.handLevels||Infinity),0);
function rates(s,w){ const r=core.computeRates(s,w.by[s.currentTier],s.carry,{baseMpc:P.baseMpc},w.UP); r.A=r.mps+r.aps*r.mpc; r.share=share(s,w); r.h=r.share*r.A; return r; }
const fresh=w=>({mass:0,consolidation:0,currentTier:1,levels:Object.fromEntries(w.UP.map(u=>[u.name,0])),carry:{allMps:1,allMpc:1,allAps:1,carryMps:0,carryMpc:0,carryAps:0},gate:1});
function tierUp(s,w){ s.currentTier++; s.gate=P.consolidationThreshold*Math.pow(P.consolidationGrowth,s.currentTier-1); s.consolidation=0; const c=runner.composeCarryChain({mass:s.mass,levels:s.levels},s.currentTier,w.UP,{baseMpc:P.baseMpc},core); s.carry=Object.assign({},c.carry,{carryMps:c.carryMps,carryMpc:c.carryMpc,carryAps:c.carryAps}); }
const cards=(s,w)=>w.by[s.currentTier].filter(u=>core.isOpen(u,s.levels,w.by[s.currentTier]));
const costOf=(u,s)=>core.cost(u,s.levels[u.name]||0);
const gateOpen=s=>s.consolidation+EPS>=s.gate;
// ---- buyers. decide(s,w,cpm) -> card | 'up' | null ; again: seconds until a "no" is asked again
function calibrated(name){ const b=profiles.BUYER_PROFILES[name]; return {decide(s,w,cpm){ const cs=w.by[s.currentTier]; const a=strategy.decideAction(s,{cpm,engagement:1,saveVpcThreshold:b.saveVpcThreshold,consolidationThreshold:s.gate,baseMpc:P.baseMpc,baseMps:0,carry:s.carry,carryMps:s.carry.carryMps,carryMpc:s.carry.carryMpc,carryAps:s.carry.carryAps,synergyProviders:w.prov[s.currentTier],mode:b.path,longSaveTimeThresholdSec:90,longSaveTolerance:1.05},cs);
  return a.action==='transition'?'up':a.action==='buy'?cs.find(u=>u.name===a.upgrade):null; },again:s=>gateOpen(s)?10:Infinity}; }
const lit=(s,w)=>cards(s,w).filter(u=>{const c=costOf(u,s);return c!=null&&s.mass>=c*(1-EPS);});
// a free player leaves as soon as the gate is open, or (all) when nothing is left up to `want` levels
function free(pick,o={}){ return {decide(s,w,cpm,cal){ const L=lit(s,w); if(gateOpen(s)&&(!o.all||w.by[s.currentTier].every(u=>(s.levels[u.name]||0)>=Math.min(u.maxLevels,(o.want||{})[u.name]??25))))return 'up'; const l=o.want?L.filter(u=>(s.levels[u.name]||0)<(o.want[u.name]??25)):L; return l.length?pick(l,s,w,cpm,cal):null; },again:()=>Infinity}; }
const PICK={first:l=>l[0],cheapest:(l,s)=>l.reduce((a,u)=>costOf(u,s)<costOf(a,s)?u:a),dearest:(l,s)=>l.reduce((a,u)=>costOf(u,s)>costOf(a,s)?u:a),extras:l=>l.find(u=>u.completionist)||l[0],
 random(seed){const g=sweep.makeRunRng(seed,7);return l=>l[Math.floor(g()*l.length)];},
 // tap cards first, to 25 levels of each, then what fills the line, and once what the line waits for
 tapCards:(l,s,w)=>l.find(u=>u.addMpc>0&&(s.levels[u.name]||0)<25)||l.find(u=>u.consolidation>0)||l.find(u=>!s.levels[u.name]&&w.by[s.currentTier].some(x=>(x.begun||[]).includes(u.name)))||null,
 noTapCards:l=>l.find(u=>!(u.addMpc>0&&(u.tier<6||1)))||l.find(u=>u.tier===6)||null};
// buys what brings most a second for its price, the hand's share included, for somebody who taps `t` a second on the average
function best(t){ const inc=(r)=>r.A+t*r.mpc+Math.min(1,t)*r.h; return (l,s,w)=>{ const g=l.find(u=>u.consolidation>0); if(g)return g; const r0=inc(rates(s,w)); let top=null,v=0; for(const u of cards(s,w)){const c=costOf(u,s);if(c==null)continue;s.levels[u.name]++;const x=(inc(rates(s,w))-r0)/c;s.levels[u.name]--;if(x>v){v=x;top=u;}} return top&&l.includes(top)?top:null; }; }
const OWN={'Solar Wind':15,'Asteroid Belt':15,'Stellar Coupling':10,'Stellar Kinematics':20,'Local Bubble':20,'Microlensing':20,'Roche Lobe Overflow':15,'RR Lyrae':15,'Proper Motion':33,'Spiral Density Wave':25,'HII Region':75,'Dust Lane Density':30,'Galactic Rotation':35,'Stellar Halo':35};
// ---- visits: next(cal) -> {wait,len,cpm,tapFor (seconds from the beginning of the visit),oneShotUntil}
function clock(i,len,hours=[8,14,21],tapFor=len,seed=77){ const g=sweep.makeRunRng(seed,i),turn=g()*D; return {next(c){const day=Math.floor((c-turn)/D);for(let d=day;;d++)for(const h of hours){const b=d*D+h*H+turn;if(b>c+Math.max(2*H,0))return{wait:Math.max(1,b-c+(g()-.5)*3*H),len,cpm:60,tapFor};}}}; }
function engaged(name,seed,i,skip=0,first=true){ const t=profiles.TIMING_PROFILES[name],g=sweep.makeRunRng(seed,i); for(let k=0;k<skip;k++)g(); const o={calls:skip,next(cal){const ph=profiles.activePhaseForDay(t,cal/D); if(ph.checkInsPerDay<=0)return{wait:(ph.toDay-cal/D)*D,len:0}; let gap=0; if(!first){gap=sweep.sampleIdleGapSec(ph,g);o.calls++;} first=false; const p=profiles.activePhaseForDay(t,(cal+gap)/D)||ph; return{wait:gap,len:p.sessionMinutes*60,cpm:p.cpm,tapFor:Infinity,oneShotUntil:p.oneShot?p.toDay*D:null};}}; return o; }
const always=()=>({next:()=>({wait:0,len:1e9,cpm:60,tapFor:Infinity})});
// ---- taps: (tier,cpm) -> taps a second while tapping
const tapsCal=(t,cpm)=>cpm/60*P.perTierEngagement[t];
// st {s,cal,rest,cpm,tapFor,entry}; plays until tier STOP is entered (7: until T6's line is full and the buyer wants to go on)
function play(st,buyer,sched,w,tps,STOP,o={}){ const s=st.s; let cal=st.cal,rest=st.rest||0,cpm=st.cpm||60,tapLeft=st.tapFor??Infinity,one=null; const max=cal+(o.maxDays||400)*D; const entry=Object.assign({},st.entry||{[s.currentTier]:cal}),peaks={[s.currentTier]:s.mass},buys=[],visits=[]; let r=rates(s,w),first=true,tapped=0; const track=o.track?[]:null; const tr=()=>{if(track)track.push([s.currentTier,cal,r.share+r.mpc/r.A,r.mpc/r.A,r.A]);}; tr(); const by={};
 const pk=()=>{if(s.mass>(peaks[s.currentTier]||0))peaks[s.currentTier]=s.mass;};
 for(;;){ if(!(first&&rest>0)){const n=sched.next(cal); if(cal+n.wait>max)return null; s.mass+=r.A*n.wait;pk();cal+=n.wait;rest=n.len;cpm=n.cpm||60;tapLeft=n.tapFor??Infinity;one=n.oneShotUntil;if(!rest){first=false;continue;}} first=false; let skip=0; if(o.visits)visits.push({at:cal,tier:s.currentTier,A:r.A,share:r.share,mpc:r.mpc,n:buys.length});
  while(rest>0){ const t=tapLeft>0?tps(s.currentTier,cpm):0; const hit=t*r.mpc+Math.min(1,t)*r.h,per=r.A+hit; let n=1; if(skip){let need=Infinity;for(const u of w.by[s.currentTier]){const c=costOf(u,s);if(c!=null&&c*(1-EPS)>s.mass)need=Math.min(need,Math.ceil((c*(1-EPS)-s.mass)/per));}n=Math.max(1,Math.min(need,skip,rest,t>0?Math.ceil(tapLeft):Infinity));} n=Math.min(n,rest); if(cal+n>max)return o.partial?{s,cal,entry,peaks,buys,cut:true}:null; s.mass+=per*n;pk();cal+=n;rest-=n;tapLeft-=n;tapped+=t*n; const b=by[s.currentTier]||(by[s.currentTier]={taps:0,self:0,sec:0});b.taps+=hit*n;b.self+=r.A*n;b.sec+=n; const old=skip;skip=0;
   const a=buyer.decide(s,w,o.cpmFor?o.cpmFor(s.currentTier,cpm):t*60,cal); if(!a){skip=buyer.again(s);continue;}
   if(a==='up'){ if(s.currentTier+1===STOP&&!w.by[STOP].length){entry[STOP]=cal;return{s,cal,rest,cpm,tapFor:tapLeft,calls:sched.calls,entry,peaks,buys,visits,by,r,tapped,track};} tierUp(s,w);r=rates(s,w);entry[s.currentTier]=cal;peaks[s.currentTier]=s.mass;tr();if(s.currentTier===STOP)return{s,cal,rest,cpm,tapFor:tapLeft,calls:sched.calls,entry,peaks,buys,visits,by,r,tapped,track};continue; }
   const c=costOf(a,s); if(c==null||s.mass<c*(1-EPS))continue; s.mass=Math.max(0,s.mass-c);s.levels[a.name]=(s.levels[a.name]||0)+1;s.consolidation+=a.consolidation||0;r=rates(s,w);buys.push([s.currentTier,a.name,s.levels[a.name],cal]);tr(); }
  if(one!=null&&cal<one){s.mass+=r.A*(one-cal);cal=one;} } }
const pct=(a,p)=>{const b=a.filter(Number.isFinite).sort((x,y)=>x-y);return b.length?b[Math.min(b.length-1,Math.floor(b.length*p))]:NaN;}; const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
module.exports={R,data,core,strategy,profiles,sweep,P,H,D,clone,world,NONE,share,rates,fresh,tierUp,cards,costOf,gateOpen,calibrated,free,PICK,best,OWN,clock,engaged,always,tapsCal,play,pct,mean};
