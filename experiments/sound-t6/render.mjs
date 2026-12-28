// node render.mjs <world.mjs> <scene> [out folder]
// Plays one scene of a sound world without loudspeakers (OfflineAudioContext in headless Chromium), writes a .wav and says
// what can be measured: loudness, peak, clipping, how the loudness goes second by second, the light of its spectrum as a
// picture. Scenes: t5 beside beyond arrive cross taps fast fill long. Takes some seconds.
import http from 'node:http'; import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const HERE=path.dirname(fileURLToPath(import.meta.url)), FF='ffmpeg';
const [,,file,scene,dir=HERE+'/out']=process.argv; const abs=path.resolve(file).replaceAll('\\','/'), base=path.basename(file,'.mjs'), RATE=44100;
const {chromium}=await import('../../game/node_modules/@playwright/test/index.mjs');
const srv=http.createServer((q,r)=>{if(q.url==='/'){r.writeHead(200,{'content-type':'text/html'});return r.end('<title>x</title>');}const f=path.join(path.dirname(abs),decodeURIComponent(q.url));if(!fs.existsSync(f)){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':'text/javascript'});r.end(fs.readFileSync(f));}).listen(0);
await new Promise(r=>srv.once('listening',r));
const b=await chromium.launch(), p=await b.newPage(), errors=[]; p.on('pageerror',e=>errors.push(e.message)); p.on('console',m=>['error','warning'].includes(m.type())&&errors.push(m.text()));
await p.goto(`http://localhost:${srv.address().port}/`);
const pcm=await p.evaluate(async({url,scene,RATE})=>{
  const {world}=await import(url); const SEC={t5:40,beside:40,beyond:40,arrive:60,cross:44,taps:36,fast:24,fill:40,long:180}[scene];
  const ctx=new OfflineAudioContext(2,SEC*RATE,RATE), w=world.create(ctx,ctx.destination), all=['andromeda','triangulum','ours','large-cloud','small-cloud','m32','ngc-185','fornax'];
  const answers=(t)=>all.filter(n=>n!==t).map((from,i)=>({from,after:1.3+i*0.45}));
  if(scene==='t5'){w.start('t5',0,3);w.fill({t5:1,t6:0},0,0);}
  if(scene==='beside'){w.start('beside',0,3);w.fill({t5:1,t6:0.5},0,0);}
  if(scene==='beyond'||scene==='long'){w.start('beyond',0,3);w.fill({t5:1,t6:1},0,0);}
  if(scene==='fill'){w.start('beside',0,3);w.fill({t5:1,t6:0},0,0);w.fill({t5:1,t6:1},8,25);}
  if(scene==='arrive'){w.start('t5',0,3);w.fill({t5:1,t6:0},0,0);w.arrive(6);}
  if(scene==='cross'){w.start('beside',0,3);w.fill({t5:1,t6:0.6},0,0);w.cross(6);}
  if(scene==='taps'){w.start('beyond',0,3);w.fill({t5:1,t6:1},0,0);['andromeda','triangulum','dark','large-cloud','ours'].forEach((touched,i)=>w.tap({at:5+i*5.5,touched,pan:[-0.6,0.6,0,0.2,0][i],answers:answers(touched)}));}
  if(scene==='fast'){w.start('beyond',0,3);w.fill({t5:1,t6:1},0,0);for(let i=0;i<60;i++)w.tap({at:5+i/6,touched:all[i%3],pan:0,answers:i%6?[]:answers(all[i%3])});}
  const t=performance.now(), buf=await ctx.startRendering(), took=performance.now()-t, l=buf.getChannelData(0), r=buf.getChannelData(1), out=new Int16Array(l.length*2); let over=0,bad=0;
  for(let i=0;i<l.length;i++){for(const [k,c] of [[0,l],[1,r]]){const v=c[i];if(!Number.isFinite(v))bad++;if(Math.abs(v)>1)over++;out[i*2+k]=Math.max(-1,Math.min(1,v||0))*32767;}}
  let s='';const u=new Uint8Array(out.buffer);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return {b64:btoa(s),over,bad,took,SEC};
},{url:'/'+path.basename(abs),scene,RATE}).catch(e=>({error:e.message}));
await b.close(); srv.close();
if(pcm.error){console.log('FAILED',pcm.error,errors.join(' | '));process.exit(1);}
const data=Buffer.from(pcm.b64,'base64'),h=Buffer.alloc(44);h.write('RIFF',0);h.writeUInt32LE(36+data.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(2,22);h.writeUInt32LE(RATE,24);h.writeUInt32LE(RATE*4,28);h.writeUInt16LE(4,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(data.length,40);
fs.mkdirSync(dir,{recursive:true});const wav=`${dir}/${base}-${scene}.wav`;fs.writeFileSync(wav,Buffer.concat([h,data]));
import { spawnSync } from 'node:child_process';
const ff=(...a)=>spawnSync(FF,['-hide_banner','-nostats','-y',...a],{encoding:'utf8',maxBuffer:1e8}).stderr;
const loud=ff('-i',wav,'-af','ebur128=peak=true','-f','null','-'), sum=loud.slice(loud.lastIndexOf('Summary:'));
const get=re=>(re.exec(sum)??[])[1];
const x=new Int16Array(data.buffer,data.byteOffset,data.length/2),sec=[];for(let s=0;s<pcm.SEC;s++){let q=0;for(let i=s*RATE*2;i<(s+1)*RATE*2;i++)q+=(x[i]/32768)**2;sec.push(Math.round(10*Math.log10(q/(RATE*2)+1e-9)));}
ff('-i',wav,'-lavfi','showspectrumpic=s=1400x600:fscale=log:scale=log:legend=1:start=20:stop=16000','-frames:v','1',`${dir}/${base}-${scene}.png`);
console.log(JSON.stringify({world:base,scene,seconds:pcm.SEC,loudnessLUFS:+get(/I:\s+(-?[\d.]+)/),rangeLU:+get(/LRA:\s+(-?[\d.]+)/),truePeakdB:+get(/Peak:\s+(-?[\d.]+)/),samplesOver1:pcm.over,notNumbers:pcm.bad,renderedInMs:Math.round(pcm.took),timesFasterThanReal:+(pcm.SEC*1000/pcm.took).toFixed(0),errors}));
console.log('dB each second:',sec.join(' '));console.log(wav);process.exit(0);
