// Quatre cylindres synthétisé : aucun fichier audio.
let C,osc=[],lp,out,nz,ng,on=false,rpm=1400;
function init(){
  C=new (window.AudioContext||window.webkitAudioContext)();out=C.createGain();out.gain.value=0;
  const n=40,re=new Float32Array(n),im=new Float32Array(n);
  // fondamentale = un cycle moteur (2 tours) ; les explosions tombent sur les multiples de 4
  for(let i=1;i<n;i++)im[i]=(i%4===0?1:i%2===0?.20:.07)/Math.pow(i/4,.85)*(i%3?1:.8);
  const w=C.createPeriodicWave(re,im),sh=C.createWaveShaper(),cv=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/511.5-1;cv[i]=Math.tanh(x*2.6)}sh.curve=cv;sh.oversample='2x';
  lp=C.createBiquadFilter();lp.type='lowpass';lp.Q.value=1.1;const pk=C.createBiquadFilter();pk.type='peaking';pk.frequency.value=420;pk.gain.value=5;const hp=C.createBiquadFilter();hp.type='highpass';hp.frequency.value=45;
  for(const d of[-7,6]){const o=C.createOscillator(),g=C.createGain();o.setPeriodicWave(w);o.detune.value=d;g.gain.value=.34;o.connect(g);g.connect(sh);o.start();osc.push(o)}
  const b=C.createBuffer(1,C.sampleRate*2,C.sampleRate),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1;nz=C.createBufferSource();nz.buffer=b;nz.loop=true;const bp=C.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1600;bp.Q.value=.6;ng=C.createGain();ng.gain.value=.02;nz.connect(bp);bp.connect(ng);ng.connect(out);nz.start();
  sh.connect(pk);pk.connect(lp);lp.connect(hp);hp.connect(out);const c=C.createDynamicsCompressor();out.connect(c);c.connect(C.destination);
  document.addEventListener('visibilitychange',()=>document.hidden?C.suspend():on&&C.resume());
}
export function toggle(v=!on){if(v&&!C)try{init()}catch(e){return false}on=v;if(C){C.resume();out.gain.cancelScheduledValues(C.currentTime);out.gain.setTargetAtTime(v?.13:0,C.currentTime,v?.12:.2)}return on}
export const isOn=()=>on;
export function rev(r,load=.5){rpm=r;if(!C||!on)return;const t=C.currentTime;for(const o of osc)o.frequency.setTargetAtTime(r/120,t,.035);lp.frequency.setTargetAtTime(380+r*.24+load*1700,t,.05);ng.gain.setTargetAtTime(.012+r/14000*.05,t,.08)}
