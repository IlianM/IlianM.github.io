// Moteur quatre cylindres : trois boucles à régime constant, générées avec ElevenLabs (API Sound Effects).
// Le compte-tours fait fondre les boucles entre elles et décale leur hauteur ; rien n'est synthétisé.
let C,G,on=false,keep,loading;
// fichier, régime du compte-tours où la boucle se joue à sa hauteur d'origine
// le ralenti est joué un ton plus bas que sa source : plus grave, moins de claquements
const LOOPS=[['audio/moteur-ralenti.mp3',1500,.85],['audio/moteur-7000.mp3',7000,1],['audio/moteur-12000.mp3',12000,1]];
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
// fondu à puissance constante entre deux régimes voisins : la somme des carrés reste égale à 1
function weights(r){
  const [a,b,c]=LOOPS.map(l=>l[1]),w=[0,0,0];
  // le ralenti reste seul jusqu'à 3500 tr/min : la boucle aiguë n'entre pas dans les bas régimes
  if(r<=b){const k=clamp((r-3500)/(b-3500))*Math.PI/2;w[0]=Math.cos(k);w[1]=Math.sin(k)}
  else{const k=clamp((r-b)/(c-b))*Math.PI/2;w[1]=Math.cos(k);w[2]=Math.sin(k)}
  return w}
function graph(C,dest){
  const F=(type,f,q=.7)=>{const n=C.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;return n},A=v=>{const n=C.createGain();n.gain.value=v;return n};
  const out=A(0),gate=A(1),bus=A(1),lp=F('lowpass',1800,.6),hp=F('highpass',30),c=C.createDynamicsCompressor();
  c.threshold.value=-16;c.ratio.value=4;c.attack.value=.004;
  bus.connect(lp);lp.connect(hp);hp.connect(gate);gate.connect(out);out.connect(c);c.connect(dest);
  // bruit d'échappement, utilisé par le choc du passage de rapport
  const b=C.createBuffer(1,C.sampleRate*2,C.sampleRate),x=b.getChannelData(0);let l=0;for(let i=0;i<x.length;i++){l+=(Math.random()*2-1-l)*.22;x[i]=l*2.4}
  return{out,gate,bus,lp,noise:b}}
// les trois boucles démarrent ensemble dès qu'elles sont décodées ; le son reste muet tant qu'elles ne le sont pas
function load(){
  if(loading)return loading;
  loading=Promise.all(LOOPS.map(([u])=>fetch(new URL('../'+u,import.meta.url)).then(r=>{if(!r.ok)throw Error(u);return r.arrayBuffer()}).then(b=>C.decodeAudioData(b))))
    .then(bufs=>{const t=C.currentTime;G.loops=bufs.map(buf=>{const src=C.createBufferSource(),g=C.createGain();src.buffer=buf;src.loop=true;g.gain.value=0;src.connect(g);g.connect(G.bus);src.start(t);return{src,g}})})
    .catch(e=>console.warn('son',e));
  return loading}
function tune(r,load){
  const t=C.currentTime,k=clamp(r/14000),w=weights(r);
  // hauteur : chaque boucle suit le régime autour de son point de référence, dans la limite de ±25 %
  G.loops.forEach(({src,g},i)=>{g.gain.setTargetAtTime(w[i],t,.08);src.playbackRate.setTargetAtTime(LOOPS[i][2]*clamp(r/LOOPS[i][1],.8,1.25),t,.12)});
  // timbre : très sombre au ralenti, il s'ouvre avec le régime
  G.lp.frequency.setTargetAtTime(200+k*k*2500+load*600,t,.08)}
const LEVEL=.55;
// iPhone : sans cela, le bouton silencieux coupe aussi le son du site
function unlock(){
  try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
  if(!keep){const n=4000,b=new Uint8Array(44+n),v=new DataView(b.buffer),w=(o,t)=>[...t].forEach((c,i)=>b[o+i]=c.charCodeAt(0));w(0,'RIFF');v.setUint32(4,36+n,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,8000,true);v.setUint16(32,1,true);v.setUint16(34,8,true);w(36,'data');v.setUint32(40,n,true);b.fill(128,44);keep=new Audio('data:audio/wav;base64,'+btoa(String.fromCharCode(...b)));keep.loop=true;keep.setAttribute('playsinline','')}
  keep.play()?.catch(()=>{});if(C&&C.state!=='running')C.resume().catch(()=>{});
}
export function toggle(v=!on){
  if(v){try{if(!C){C=new (window.AudioContext||window.webkitAudioContext)();G=graph(C,C.destination);load();
    document.addEventListener('visibilitychange',()=>{if(document.hidden){keep?.pause();C.suspend()}else if(on)unlock()});
    for(const e of['touchend','click'])addEventListener(e,()=>{if(on&&C.state!=='running')unlock()},{passive:true})}}catch(e){console.warn('son',e)}unlock()}
  else keep?.pause();
  on=v;if(G){const g=G.out.gain,t=C.currentTime;g.cancelScheduledValues(t);g.setTargetAtTime(v?LEVEL:0,t,v?.08:.18)}return on}
export const isOn=()=>on;
export function rev(r,load=.5){if(C&&on&&G.loops)tune(r,load)}
// passage de rapport : coupure d'allumage de durée fixe, puis choc sourd
export function clunk(a){if(!C||!on)return;const t=C.currentTime,g=G.gate.gain,d=1-.55-.35*Math.min(1,a);g.cancelScheduledValues(t);g.setValueAtTime(1,t);g.linearRampToValueAtTime(d,t+.02);g.setValueAtTime(d,t+.15);g.linearRampToValueAtTime(1,t+.30);
  const o=C.createOscillator(),h=C.createGain();o.frequency.setValueAtTime(120,t+.10);o.frequency.exponentialRampToValueAtTime(42,t+.34);h.gain.setValueAtTime(.0001,t);h.gain.setValueAtTime(.0001,t+.10);h.gain.linearRampToValueAtTime(.3+a*.6,t+.125);h.gain.exponentialRampToValueAtTime(.0001,t+.5);o.connect(h);h.connect(G.out);o.start(t+.1);o.stop(t+.55);
  const s=C.createBufferSource(),f=C.createBiquadFilter(),e=C.createGain();s.buffer=G.noise;f.type='lowpass';f.frequency.value=700;e.gain.setValueAtTime(.0001,t+.10);e.gain.linearRampToValueAtTime(.12+a*.5,t+.12);e.gain.exponentialRampToValueAtTime(.0001,t+.36);s.connect(f);f.connect(e);e.connect(G.out);s.start(t+.1,Math.random());s.stop(t+.45)}
