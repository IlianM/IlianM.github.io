// Quatre cylindres synthétisé : aucun fichier audio.
let C,G,on=false,keep;
// Principe : un train d'explosions graves et irrégulières passe dans une ligne d'échappement
// aux résonances FIXES. Le timbre reste donc grave quand le régime monte, au lieu de siffler.
function pulses(C){const N=2048,x=new Float32Array(N),amp=[1,.955,.985,.94],pos=[0,.2505,.5,.7495];
  for(let c=0;c<4;c++)for(let i=0;i<N;i++){const t=(i/N-pos[c]+1)%1;x[i]+=amp[c]*(Math.exp(-t*26)*(1-Math.exp(-t*260))-.34*Math.exp(-Math.pow((t-.10)/.035,2)))}
  const H=96,re=new Float32Array(H),im=new Float32Array(H);for(let h=1;h<H;h++){let a=0,b=0;for(let i=0;i<N;i++){const p=2*Math.PI*h*i/N;a+=x[i]*Math.cos(p);b+=x[i]*Math.sin(p)}re[h]=a*2/N;im[h]=b*2/N}return C.createPeriodicWave(re,im)}
// quatre cylindres : allumages réguliers et serrés, donc un son lisse qui monte franchement dans les tours
const fire=r=>{const k=r/15000;return 44+135*k+115*k*k};// ~60 au ralenti, ~270 à la zone rouge
export function graph(C,dest){
  const F=(type,f,q=.7,g=0)=>{const n=C.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;n.gain.value=g;return n},A=v=>{const n=C.createGain();n.gain.value=v;return n};
  const out=A(0),src=A(1),w=pulses(C),osc=[[0,1.0],[-9,.55]].map(([d,v])=>{const o=C.createOscillator(),g=A(v);o.setPeriodicWave(w);o.detune.value=d;o.connect(g);g.connect(src);o.start();return o});
  // souffle d'échappement, haché par les explosions
  const b=C.createBuffer(1,C.sampleRate*2,C.sampleRate),x=b.getChannelData(0);let l=0;for(let i=0;i<x.length;i++){l+=(Math.random()*2-1-l)*.22;x[i]=l*2.4}
  const nz=C.createBufferSource();nz.buffer=b;nz.loop=true;const ng=A(0),nm=A(.55);nz.connect(ng);src.connect(nm);nm.connect(ng.gain);nz.start();const bank=A(1);src.connect(bank);ng.connect(bank);
  const mix=A(1);for(const [f,q,g] of[[72,1.1,1.5],[135,1.3,1.35],[235,1.6,.95],[390,1.8,.8],[640,1.8,.45],[1050,1.3,.20],[1700,1.2,.10]]){const n=F('bandpass',f,q),v=A(g);bank.connect(n);n.connect(v);v.connect(mix)}
  const drive=A(.8),sh=C.createWaveShaper(),cv=new Float32Array(2048);for(let i=0;i<2048;i++){const t=i/1023.5-1;cv[i]=Math.tanh(t*2.2)}sh.curve=cv;sh.oversample='2x';
  const lp=F('lowpass',900,.6),l2=F('lowpass',4200,.5),hp=F('highpass',34),gate=A(1);mix.connect(drive);drive.connect(sh);sh.connect(lp);lp.connect(l2);l2.connect(hp);hp.connect(gate);gate.connect(out);
  // irrégularité lente : le ralenti « boite » un peu
  const lo=C.createOscillator(),lg=A(4);lo.frequency.value=4.1;lo.connect(lg);for(const o of osc)lg.connect(o.detune);lo.start();
  const c=C.createDynamicsCompressor();c.threshold.value=-16;c.ratio.value=4;c.attack.value=.004;out.connect(c);c.connect(dest);
  return{out,gate,osc,lp,drive,lg,noise:b,dest:c}}
export function tune(C,G,r,load){const t=C.currentTime,k=Math.min(1,r/15000);for(const o of G.osc)o.frequency.setTargetAtTime(fire(r)/4,t,.04);G.lp.frequency.setTargetAtTime(600+k*k*1650+load*350,t,.06);G.drive.gain.setTargetAtTime(.75+k*.55+load*.5,t,.06);G.lg.gain.setTargetAtTime(7*(1-k)+2,t,.1)}
const LEVEL=.55;
// iPhone : sans cela, le bouton silencieux coupe aussi le son du site
function unlock(){
  try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
  if(!keep){const n=4000,b=new Uint8Array(44+n),v=new DataView(b.buffer),w=(o,t)=>[...t].forEach((c,i)=>b[o+i]=c.charCodeAt(0));w(0,'RIFF');v.setUint32(4,36+n,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,8000,true);v.setUint16(32,1,true);v.setUint16(34,8,true);w(36,'data');v.setUint32(40,n,true);b.fill(128,44);keep=new Audio('data:audio/wav;base64,'+btoa(String.fromCharCode(...b)));keep.loop=true;keep.setAttribute('playsinline','')}
  keep.play()?.catch(()=>{});if(C&&C.state!=='running')C.resume().catch(()=>{});
}
export function toggle(v=!on){
  if(v){try{if(!C){C=new (window.AudioContext||window.webkitAudioContext)();G=graph(C,C.destination);
    document.addEventListener('visibilitychange',()=>{if(document.hidden){keep?.pause();C.suspend()}else if(on)unlock()});
    for(const e of['touchend','click'])addEventListener(e,()=>{if(on&&C.state!=='running')unlock()},{passive:true})}}catch(e){console.warn('son',e)}unlock()}
  else keep?.pause();
  on=v;if(G){const g=G.out.gain,t=C.currentTime;g.cancelScheduledValues(t);g.setTargetAtTime(v?LEVEL:0,t,v?.08:.18)}return on}
export const isOn=()=>on;
export function rev(r,load=.5){if(C&&on)tune(C,G,r,load)}
// passage de rapport : coupure d'allumage de durée fixe, puis choc sourd
export function clunk(a){if(!C||!on)return;const t=C.currentTime,g=G.gate.gain,d=1-.55-.35*Math.min(1,a);g.cancelScheduledValues(t);g.setValueAtTime(1,t);g.linearRampToValueAtTime(d,t+.02);g.setValueAtTime(d,t+.15);g.linearRampToValueAtTime(1,t+.30);
  const o=C.createOscillator(),h=C.createGain();o.frequency.setValueAtTime(120,t+.10);o.frequency.exponentialRampToValueAtTime(42,t+.34);h.gain.setValueAtTime(.0001,t);h.gain.setValueAtTime(.0001,t+.10);h.gain.linearRampToValueAtTime(.3+a*.6,t+.125);h.gain.exponentialRampToValueAtTime(.0001,t+.5);o.connect(h);h.connect(G.out);o.start(t+.1);o.stop(t+.55);
  const s=C.createBufferSource(),f=C.createBiquadFilter(),e=C.createGain();s.buffer=G.noise;f.type='lowpass';f.frequency.value=700;e.gain.setValueAtTime(.0001,t+.10);e.gain.linearRampToValueAtTime(.12+a*.5,t+.12);e.gain.exponentialRampToValueAtTime(.0001,t+.36);s.connect(f);f.connect(e);e.connect(G.out);s.start(t+.1,Math.random());s.stop(t+.45)}
