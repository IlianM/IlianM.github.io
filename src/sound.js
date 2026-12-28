// Quatre cylindres synthétisé : aucun fichier audio.
let C,G,on=false,keep;
export function graph(C,dest){
  const out=C.createGain();out.gain.value=0;const n=64,re=new Float32Array(n),im=new Float32Array(n);
  // fondamentale = un cycle moteur (2 tours) ; les explosions tombent sur les multiples de 4.
  // Beaucoup d'harmoniques hautes : un haut-parleur de téléphone ne rend presque rien sous 300 Hz.
  for(let i=1;i<n;i++)im[i]=(i%4===0?1:i%2===0?.30:.12)/Math.pow(i/4,.55)*(i%3?1:.75);
  const w=C.createPeriodicWave(re,im),sh=C.createWaveShaper(),cv=new Float32Array(2048);for(let i=0;i<2048;i++){const x=i/1023.5-1;cv[i]=Math.tanh(x*3.4+.25)-.24}sh.curve=cv;sh.oversample='2x';
  const pk=C.createBiquadFilter();pk.type='peaking';pk.frequency.value=620;pk.Q.value=.8;pk.gain.value=7;
  const p2=C.createBiquadFilter();p2.type='peaking';p2.frequency.value=1700;p2.Q.value=.9;p2.gain.value=5;
  const lp=C.createBiquadFilter();lp.type='lowpass';lp.Q.value=.8;const hp=C.createBiquadFilter();hp.type='highpass';hp.frequency.value=40;
  const osc=[-8,7].map(d=>{const o=C.createOscillator(),g=C.createGain();o.setPeriodicWave(w);o.detune.value=d;g.gain.value=.42;o.connect(g);g.connect(sh);o.start();return o});
  const b=C.createBuffer(1,C.sampleRate*2,C.sampleRate),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1;
  const nz=C.createBufferSource(),bp=C.createBiquadFilter(),ng=C.createGain();nz.buffer=b;nz.loop=true;bp.type='bandpass';bp.frequency.value=1500;bp.Q.value=.6;ng.gain.value=.03;nz.connect(bp);bp.connect(ng);ng.connect(out);nz.start();
  const gate=C.createGain();sh.connect(pk);pk.connect(p2);p2.connect(lp);lp.connect(hp);hp.connect(gate);gate.connect(out);
  const c=C.createDynamicsCompressor();c.threshold.value=-14;c.ratio.value=5;out.connect(c);c.connect(dest);
  return{out,gate,osc,lp,ng,noise:b,dest:c};
}
export function tune(C,G,r,load){const t=C.currentTime;for(const o of G.osc)o.frequency.setTargetAtTime(r/120,t,.03);G.lp.frequency.setTargetAtTime(1500+r*.36+load*2200,t,.05);G.ng.gain.setTargetAtTime(.02+r/14000*.07,t,.08)}
const LEVEL=.38;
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
// passage de rapport : coupure d'allumage puis claquement, d'autant plus fort que ça va vite
export function clunk(a){if(!C||!on)return;const t=C.currentTime,g=G.gate.gain;g.cancelScheduledValues(t);g.setValueAtTime(1,t);g.linearRampToValueAtTime(1-.92*Math.min(1,.35+a),t+.012);g.setValueAtTime(1-.92*Math.min(1,.35+a),t+.05+a*.03);g.linearRampToValueAtTime(1,t+.10+a*.05);
  const s=C.createBufferSource(),f=C.createBiquadFilter(),e=C.createGain();s.buffer=G.noise;f.type='bandpass';f.frequency.value=900;f.Q.value=.7;e.gain.setValueAtTime(.0001,t);e.gain.linearRampToValueAtTime(.18+a*.8,t+.045);e.gain.exponentialRampToValueAtTime(.0001,t+.16+a*.12);s.connect(f);f.connect(e);e.connect(G.out);s.start(t,Math.random());s.stop(t+.35);
  const o=C.createOscillator(),h=C.createGain();o.frequency.setValueAtTime(190,t+.03);o.frequency.exponentialRampToValueAtTime(55,t+.16);h.gain.setValueAtTime(.0001,t);h.gain.linearRampToValueAtTime(.25+a*.6,t+.04);h.gain.exponentialRampToValueAtTime(.0001,t+.22);o.connect(h);h.connect(G.out);o.start(t);o.stop(t+.25)}
