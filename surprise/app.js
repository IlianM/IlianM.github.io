import * as T from 'three';
import {EffectComposer} from './vendor/postprocessing/EffectComposer.js';
import {RenderPass} from './vendor/postprocessing/RenderPass.js';
import {UnrealBloomPass} from './vendor/postprocessing/UnrealBloomPass.js';
import {OutputPass} from './vendor/postprocessing/OutputPass.js';
import {RoomEnvironment} from './vendor/environments/RoomEnvironment.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from './vendor/geometries/RoundedBoxGeometry.js';

const $=i=>document.getElementById(i),R=Math.random,rr=(a,b)=>a+R()*(b-a),PI=Math.PI,sin=Math.sin,cos=Math.cos,pick=a=>a[R()*a.length|0];
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k,sst=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,TEST=location.hash==='#test';
const BEAT=60/108,LOOP=32*BEAT;

/* ================= SON ================= */
let AC,out,an,keep,muted=false;const buf={},lay={};let loopT0=0;
const fft=new Uint8Array(256);
function mkAC(){try{AC=new (window.AudioContext||window.webkitAudioContext)();out=AC.createGain();const c=AC.createDynamicsCompressor();c.threshold.value=-10;c.ratio.value=4;an=AC.createAnalyser();an.fftSize=512;an.smoothingTimeConstant=.72;out.connect(c);c.connect(an);an.connect(AC.destination)}catch(e){AC=null}}
function unlock(){
  try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
  if(!keep){const n=4000,b=new Uint8Array(44+n),v=new DataView(b.buffer),w=(o,t)=>[...t].forEach((c,i)=>b[o+i]=c.charCodeAt(0));
    w(0,'RIFF');v.setUint32(4,36+n,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,8000,true);v.setUint16(32,1,true);v.setUint16(34,8,true);w(36,'data');v.setUint32(40,n,true);b.fill(128,44);
    keep=new Audio('data:audio/wav;base64,'+btoa(String.fromCharCode(...b)));keep.loop=true;keep.setAttribute('playsinline','')}
  if(keep.paused&&!muted)keep.play()?.catch(()=>{});
  if(AC&&AC.state!=='running')AC.resume().catch(()=>{});
}
const FILES=['e0','e1','e2','e3','ostr','owood','obrs','oper','tuning','finale','bravo'];let loaded=0;
async function load(n){try{const r=await fetch('snd/'+n+'.mp3');const a=await r.arrayBuffer();if(AC)buf[n]=await new Promise((k,j)=>{const p=AC.decodeAudioData(a,k,j);p?.catch?.(j)})}catch(e){console.warn('son absent',n)}loaded++}
function loops(names){ // boucles synchrones, muettes au départ
  if(!AC)return;loopT0=AC.currentTime+.06;
  for(const n of names){if(!buf[n])continue;const s=AC.createBufferSource(),g=AC.createGain();s.buffer=buf[n];s.loop=true;s.loopStart=.2;s.loopEnd=.2+LOOP;g.gain.value=0;s.connect(g);g.connect(out);s.start(loopT0,.25);lay[n]={s,g}}
}
function vol(n,v,t=1.5){const l=lay[n];if(!l)return;const g=l.g.gain,c=AC.currentTime;g.cancelScheduledValues(c);g.setValueAtTime(g.value,c);g.linearRampToValueAtTime(v,c+t)}
function stopAll(t=1){for(const n in lay){vol(n,0,t);lay[n].s.stop(AC.currentTime+t+.1);delete lay[n]}}
function shot(n,v=1,at=0){if(!AC||!buf[n])return null;const s=AC.createBufferSource(),g=AC.createGain();s.buffer=buf[n];g.gain.value=v;s.connect(g);g.connect(out);s.start(AC.currentTime+at);return {s,g}}
let nb;function nz(d,v,f,to,q=1,type='bandpass',a=.01){if(!AC)return;if(!nb){nb=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const x=nb.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=R()*2-1}
  const t=AC.currentTime,s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain();s.buffer=nb;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(to)b.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b);b.connect(g);g.connect(out);s.start(t,R());s.stop(t+d+.05)}
function tn(f,d,v,to,type='sine',at=0){if(!AC)return;const t=AC.currentTime+at,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(out);o.start(t);o.stop(t+d+.05)}
const boom=()=>{tn(82,1.6,.8,28);nz(1.4,.4,900,120,.5)},chime=()=>[74,77,81,86,89].forEach((m,i)=>{const f=440*2**((m-69)/12);tn(f,1.5,.11,0,'sine',i*.075);tn(f*2.76,.5,.03,0,'sine',i*.075)}),whoosh=()=>nz(1,.3,300,3000,1.2,'bandpass',.4),thunder=()=>{nz(2.8,.9,700,60,.4,'lowpass',.02);tn(60,2,.5,26)};
const beat=()=>AC&&AC.state==='running'?(AC.currentTime-loopT0)/BEAT:now/BEAT;
$('mute').onclick=()=>{muted=!muted;$('mute').classList.toggle('off',muted);unlock();if(out)out.gain.value=muted?0:1;if(muted)keep?.pause()};
document.addEventListener('visibilitychange',()=>{if(!AC)return;if(document.hidden){keep?.pause();AC.suspend()}else if(state!=='cover')unlock()});

/* ================= RENDU ================= */
const rd=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'});let PR=Math.min(devicePixelRatio,2),Q=0;
rd.toneMapping=T.ACESFilmicToneMapping;rd.toneMappingExposure=1.1;document.body.prepend(rd.domElement);
const sc=new T.Scene(),cam=new T.PerspectiveCamera(45,1,.1,260);sc.add(cam);
const pm=new T.PMREMGenerator(rd);sc.environment=pm.fromScene(new RoomEnvironment(),.04).texture;sc.environmentIntensity=.35;sc.fog=new T.Fog(0x090714,20,90);
const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4}),comp=new EffectComposer(rd,rt),bloom=new UnrealBloomPass(new T.Vector2(4,4),.42,.55,1);comp.addPass(new RenderPass(sc,cam));comp.addPass(bloom);comp.addPass(new OutputPass());
function size(){const w=innerWidth,h=innerHeight;rd.setPixelRatio(PR);rd.setSize(w,h,false);comp.setPixelRatio(PR);comp.setSize(w,h);bloom.setSize(w*PR/2,h*PR/2);cam.aspect=w/h;cam.updateProjectionMatrix();U.uS.value=h*PR}
const M=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.5,...o}),gold=M(0xe9a83c,{metalness:1,roughness:.24}),brassD=M(0x9a6424,{metalness:1,roughness:.35});
const mesh=(g,m,x=0,y=0,z=0,p)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);p?.add(o);return o};
const key=new T.DirectionalLight(0xffe2b8,2.2);key.position.set(3,8,9);sc.add(key);const hemi=new T.HemisphereLight(0x8fa6ff,0x2a1420,.5);sc.add(hemi);
const pA=new T.PointLight(0xffb45a,0,40),pB=new T.PointLight(0x5aa8ff,0,60);sc.add(pA,pB);

/* ciel : dégradé, nébuleuse, étoiles, éclairs */
const sky=new T.Mesh(new T.SphereGeometry(120,40,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{a:{value:new T.Color(0x070516)},b:{value:new T.Color(0x23123c)},c:{value:new T.Color(0x7a3a2a)},neb:{value:1},st:{value:1},fl:{value:0},t:{value:0},warp:{value:0}},
vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`varying vec3 p;uniform vec3 a,b,c;uniform float neb,st,fl,t,warp;
float h(vec3 q){return fract(sin(dot(q,vec3(12.98,78.23,37.7)))*43758.5);}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){vec3 d=normalize(p);float k=smoothstep(-.05,.75,d.y);vec3 col=mix(b,a,k);col=mix(col,c,exp(-abs(d.y)*7.)*.85);
float f=n(d*2.3+t*.02)*.55+n(d*5.1-t*.03)*.3+n(d*11.)*.15;col+=neb*(c*.75+b)*pow(f,3.2)*1.9;
vec3 g=d*vec3(70.);g=mix(g,vec3(g.x,g.y*.12,g.z),warp);vec3 i=floor(g);float r=h(i);float s=smoothstep(.32,.0,length(fract(g)-.5))*step(.972,r);col+=st*s*(1.2+sin(t*2.+r*90.)*.7)*mix(vec3(1.,.8,.6),vec3(.7,.85,1.),h(i+3.))*.85;
col+=fl*.42*(vec3(.45,.75,1.)*(.2+f*f*4.)*exp(-abs(d.y-.15)*2.));gl_FragColor=vec4(col,1.);}`}));sky.frustumCulled=false;sky.renderOrder=-5;sc.add(sky);const SK=sky.material.uniforms;

/* ================= 26 000 PARTICULES QUI SE MÉTAMORPHOSENT ================= */
const NP=26000,U={m:{value:1},t:{value:0},uS:{value:800},size:{value:1},swirl:{value:1},wave:{value:0},storm:{value:.5},wind:{value:0},boom:{value:0},op:{value:1},c1:{value:new T.Color(0xffb84d)},c2:{value:new T.Color(0xfff3dc)},c3:{value:new T.Color(0x5a7bff)}};
const pgeo=new T.BufferGeometry(),PA=new Float32Array(NP*3),PB=new Float32Array(NP*3),PR_=new Float32Array(NP*3).map(R);
pgeo.setAttribute('position',new T.BufferAttribute(PA,3));pgeo.setAttribute('B',new T.BufferAttribute(PB,3));pgeo.setAttribute('r',new T.BufferAttribute(PR_,3));
const pts=new T.Points(pgeo,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:U,
vertexShader:`attribute vec3 B,r;uniform float m,t,uS,size,swirl,wave,storm,wind,boom;varying float vr,va,vc;
vec3 cu(vec3 p){return vec3(sin(p.y*1.7+t*.7)+cos(p.z*1.3-t*.5),sin(p.z*1.9+t*.6)+cos(p.x*1.5+t*.4),sin(p.x*1.6-t*.5)+cos(p.y*1.4+t*.8));}
void main(){float e=clamp(m*1.7-r.x*.7,0.,1.);e=e*e*(3.-2.*e);vec3 p=mix(position,B,e);float mid=sin(e*3.14159);
p+=cu(p*.55+r*2.)*mid*1.5*swirl+cu(p*1.1+r*6.)*.025;
if(wave>0.){float w=sin(p.x*.42+t*1.3)*.5+sin(p.z*.55-t*1.1+p.x*.2)*.45+sin(p.x*1.3+p.z*1.1+t*2.1)*.16*storm;p.y+=w*wave*storm*(.4+.6*smoothstep(2.,12.,length(p.xz)));vc=smoothstep(.45,1.05,w);}else vc=0.;
p.x+=wind*sin(t*.4+r.y*40.)*2.;p.y+=wind*(.5+.5*sin(t*.9+r.z*30.))*.8*r.x;
if(boom>0.){vec3 d=normalize(r-.5);float q=1.-exp(-boom*2.2);p+=d*q*(5.+r.x*17.);p.y-=boom*boom*.55*(.4+r.z);p+=cu(p*.3)*q*.6;}
vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=max(1.3,min(uS*.03*size*(.35+r.y*r.y*1.5)*(1.+vc*.7)/max(.3,-v.z),46.));vr=r.z;va=(.55+.45*sin(t*(1.+r.x*3.)+r.y*50.));va*=smoothstep(.25,1.2,-v.z);}`,
fragmentShader:`uniform vec3 c1,c2,c3;uniform float op;varying float vr,va,vc;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.0,d);a*=a;vec3 c=mix(c1,c2,smoothstep(.55,1.,vr));c=mix(c,c3,smoothstep(.22,.0,vr));gl_FragColor=vec4(c*(1.+vc*1.5),a*va*op);}`}));pts.frustumCulled=false;sc.add(pts);
const V3=(x,y,z)=>[x,y,z];
function shapeText(lines,W,y0=0,z=0){const c=document.createElement('canvas');c.width=900;c.height=900;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';const fz=lines.map(l=>{x.font=`400 ${l[1]}px Gloock,Georgia,serif`;const w=x.measureText(l[0]).width;return w>860?l[1]*860/w:l[1]});let H=fz.reduce((a,b)=>a+b*1.06,0),y=450-H/2;lines.forEach((l,i)=>{x.font=`400 ${fz[i]}px Gloock,Georgia,serif`;x.fillText(l[0],450,y+fz[i]*.53);y+=fz[i]*1.06});
  const d=x.getImageData(0,0,900,900).data,P=[];for(let j=0;j<900;j+=2)for(let i=0;i<900;i+=2)if(d[(j*900+i)*4+3]>120)P.push(i,j);const n=P.length/2;
  return i=>{if(i%9===0)return V3(rr(-6,6),rr(-7,7),rr(-6,2));const k=(R()*n|0)*2;return V3((P[k]+rr(-1,1)-450)/900*W,y0-(P[k+1]+rr(-1,1)-450)/900*W,z+rr(-.05,.05))}}
const shapeHole=i=>{const k=i%10;if(k<6){const a=R()*2*PI,r=2.15+R()**1.8*3.6;return V3(cos(a)*r,sin(a)*r*.06+rr(-.03,.03)*r,sin(a)*r)}if(k<9){const a=R()*2*PI,r=2.0+R()**2.6*1.1;return V3(cos(a)*r,sin(a)*r,rr(-.1,.1))}return V3(rr(-14,14),rr(-10,10),rr(-12,3))};
const shapeSea=i=>{const a=R()*2*PI,r=1.2+R()**1.25*34;return V3(cos(a)*r,0,sin(a)*r)};
const shapeDust=(w,h,d,y)=>()=>V3(rr(-w,w),y+rr(-h,h),rr(-d,d));
const shapeOrb=(x,y,z,s)=>()=>{const a=R()*2*PI,u=rr(-1,1),r=s*(.55+.45*R()**.3),q=Math.sqrt(1-u*u);return V3(x+cos(a)*q*r,y+u*r,z+sin(a)*q*r)};
function morph(f,d=2.4){const m=U.m.value;for(let i=0;i<NP;i++){let e=clamp(m*1.7-PR_[i*3]*.7);e=e*e*(3-2*e);const p=f(i);for(let k=0;k<3;k++){const j=i*3+k;PA[j]=mix(PA[j],PB[j],e);PB[j]=p[k]}}pgeo.attributes.position.needsUpdate=pgeo.attributes.B.needsUpdate=true;U.m.value=0;return tw(d,k=>U.m.value=k,x=>x,0,'morph')}
const cols=(a,b,c,d=1.5)=>{const s=[U.c1,U.c2,U.c3].map(u=>u.value.clone()),e=[a,b,c].map(x=>new T.Color(x));tw(d,k=>[U.c1,U.c2,U.c3].forEach((u,i)=>u.value.lerpColors(s[i],e[i],k)))};
function skyTo(a,b,c,neb,st,fog,near,far,d=1.6){const s=[SK.a,SK.b,SK.c].map(u=>u.value.clone()),e=[a,b,c].map(x=>new T.Color(x)),n0=SK.neb.value,s0=SK.st.value,f0=sc.fog.color.clone(),fe=new T.Color(fog),a0=sc.fog.near,b0=sc.fog.far;const f=k=>{[SK.a,SK.b,SK.c].forEach((u,i)=>u.value.lerpColors(s[i],e[i],k));SK.neb.value=mix(n0,neb,k);SK.st.value=mix(s0,st,k);sc.fog.color.lerpColors(f0,fe,k);sc.fog.near=mix(a0,near,k);sc.fog.far=mix(b0,far,k)};d?tw(d,f):f(1)}

/* étincelles */
const dot=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.3,'rgba(255,255,255,.6)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
const NS=1100,sp=new Float32Array(NS*3).fill(-999),scol=new Float32Array(NS*3),sv=Array.from({length:NS},()=>({l:0,m:1,v:new T.Vector3(),c:new T.Color(),g:0}));let si=0;const sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(sp,3));sg.setAttribute('color',new T.BufferAttribute(scol,3));
const spk=new T.Points(sg,new T.PointsMaterial({map:dot,size:.2,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}));spk.frustumCulled=false;sc.add(spk);
function spark(x,y,z,n,cs,s=2,life=1,g=1.5){for(let i=0;i<n;i++){const k=si++%NS,o=sv[k];o.v.randomDirection().multiplyScalar(s*rr(.3,1));o.l=o.m=life*rr(.5,1.1);o.g=g;o.c.set(pick(cs));sp[k*3]=x;sp[k*3+1]=y;sp[k*3+2]=z}}

/* ================= ANIMATION ================= */
const tws=[];let now=0;const E={o:t=>1-(1-t)**3,io:t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2,i:t=>t*t*t,l:t=>t,b:t=>1+2.2*(t-1)**3+1.2*(t-1)**2,x:t=>t>=1?1:1-2**(-10*t)};
function tw(d,f,e=E.io,delay=0,id){if(id)for(let i=tws.length-1;i>=0;i--)if(tws[i].id===id){tws[i].r();tws.splice(i,1)}return new Promise(r=>tws.push({t:-delay,d,f,e,r,id}))}
const wait=s=>tw(s,()=>{});
function say(t,s=''){const h=$('t'),p=$('s');h.classList.remove('out');p.classList.remove('out','fade');h.className='in';h.textContent='';h.setAttribute('aria-label',t);let i=0;t.split(' ').forEach((w,k)=>{if(k)h.append(' ');const o=document.createElement('span');o.style.cssText='animation:none;white-space:nowrap';for(const c of w){const e=document.createElement('span');e.textContent=c;e.style.setProperty('--i',i++);o.append(e)}h.append(o)});p.textContent=s;void p.offsetWidth;p.classList.add('fade')}
const hush=()=>{$('t').classList.add('out');$('s').classList.add('out')};
const hint=(on,t,c='')=>{const h=$('hint');if(t){$('ht').textContent=t;h.className=c}h.classList.toggle('on',on)};
const veil=(o,d=.7)=>{const a=+($('veil').style.opacity||1);return tw(d,k=>$('veil').style.opacity=mix(a,o,k),E.io,0,'veil')};
const flash=(v=1,d=1)=>tw(d,k=>$('flash').style.opacity=(calm?.25:1)*v*(1-k),E.o,0,'flash');
const got=i=>{$('bag').children[i].classList.add('got');chime();navigator.vibrate?.(30)};
// caméra : position, cible, roulis, avec cadrage qui garantit une largeur w et une hauteur h visibles
const C={p:new T.Vector3(0,0,10),l:new T.Vector3(),roll:0,shake:0};
const fit=(w,h)=>{const t=Math.tan(cam.fov*PI/360);return Math.max(w/2/(t*cam.aspect),h/2/t)};
function camTo(p,l,d=2,roll=0,e=E.io){const a=C.p.clone(),b=C.l.clone(),r=C.roll,P=new T.Vector3(...p),L=new T.Vector3(...l);if(!d){C.p.copy(P);C.l.copy(L);C.roll=roll;tw(.001,()=>{},E.l,0,'cam');return Promise.resolve()}return tw(d,k=>{C.p.lerpVectors(a,P,k);C.l.lerpVectors(b,L,k);C.roll=mix(r,roll,k)},e,0,'cam')}

let state='cover',scene='cover',prog=0;const ptr={x:0,y:0,px:0,py:0,dx:0,dy:0,down:false,sp:0};
const G={};for(const k of ['time','sea','sand','hall']){G[k]=new T.Group();G[k].visible=false;sc.add(G[k])}
const show=n=>{for(const k in G)G[k].visible=k===n;scene=n};

/* ================= 1. LE SABLIER ================= */
const H={};
{const g=G.time;H.hole=mesh(new T.SphereGeometry(1.72,48,32),new T.MeshBasicMaterial({color:0x000000,fog:false}),0,0,0,g);
 H.ring=mesh(new T.PlaneGeometry(9,9),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 u;uniform float t;void main(){float r=length(u)*4.5,a=atan(u.y,u.x);float g=exp(-abs(r-1.86)*16.)*2.2+exp(-max(r-1.86,0.)*1.9)*step(1.8,r)*.42;g*=.8+.2*sin(a*3.+t+r*5.);gl_FragColor=vec4(vec3(1.,.66,.32)*g,g*smoothstep(4.4,2.,r));}'}),0,0,0,g);
 const hg=H.g=new T.Group();g.add(hg);const pf=[[.05,0],[.09,.06],[.2,.2],[.46,.46],[.62,.8],[.64,1.08],[.6,1.2]];const pr=[...pf.slice(1).reverse().map(a=>[a[0],-a[1]]),...pf].map(a=>new T.Vector2(...a));
 const cv=new T.SplineCurve(pr),glass=new T.MeshPhysicalMaterial({color:0xcfe4ff,transparent:true,opacity:.17,roughness:.02,clearcoat:1,side:T.DoubleSide,depthWrite:false,envMapIntensity:3});mesh(new T.LatheGeometry(cv.getPoints(60),48),glass,0,0,0,hg);
 for(const s of[-1,1]){const a=mesh(new T.CylinderGeometry(.86,.92,.12,48),gold,0,s*1.29,0,hg);if(s<0)a.rotation.x=PI;const b=mesh(new T.TorusGeometry(.86,.06,12,48),gold,0,s*1.22,0,hg);b.rotation.x=PI/2;mesh(new T.CylinderGeometry(.6,.7,.08,40),brassD,0,s*1.38,0,hg)}
 for(let i=0;i<4;i++){const a=i*PI/2+PI/4,x=cos(a)*.76,z=sin(a)*.76;mesh(new T.CylinderGeometry(.035,.035,2.5,10),gold,x,0,z,hg);for(const y of[-.8,0,.8])mesh(new T.SphereGeometry(.075,14,10),gold,x,y,z,hg)}
 const sm=new T.MeshStandardMaterial({color:0xffb347,emissive:0xff8a1e,emissiveIntensity:1.15,roughness:.9});
 const prof=(y0,y1)=>{const o=[[0,y0]];for(let i=0;i<=20;i++){const y=mix(y0,y1,i/20);let r=0;for(let k=0;k<pf.length-1;k++)if(y>=pf[k][1]&&y<=pf[k+1][1])r=mix(pf[k][0],pf[k+1][0],(y-pf[k][1])/(pf[k+1][1]-pf[k][1]));o.push([Math.max(0,r-.035),y])}o.push([0,y1]);return new T.LatheGeometry(o.map(a=>new T.Vector2(...a)),36)};
 H.sm=sm;H.prof=prof;H.a=mesh(prof(.02,.95),sm,0,0,0,hg);H.b=mesh(prof(.02,.95),sm,0,0,0,hg);H.st=mesh(new T.CylinderGeometry(.018,.026,1,8),new T.MeshBasicMaterial({color:0xffc879}),0,-.5,0,hg);
 H.fill=k=>{ // k : part de sable tombée dans le bulbe local -y
  const up=1-k;H.a.geometry.dispose();H.b.geometry.dispose();H.a.geometry=prof(.02,Math.max(.05,.95*Math.cbrt(up)));H.a.visible=up>.01;H.b.geometry=prof(1.17-Math.max(.02,.82*k),1.17);H.b.rotation.x=PI;H.b.visible=k>.01};H.fill(1);H.st.visible=false;H.rot=0;H.vel=0}

/* ================= 2. LA BOUSSOLE ================= */
const B={yaw:0,vel:0,goal:2.35,fin:1.05,hold:0,nd:0,nv:0};
{const g=G.sea,k=B.c=new T.Group();cam.add(k);k.visible=false;
 const prf=[[0,-.2],[.5,-.2],[.62,-.1],[.64,.06],[.6,.1],[.57,.06],[.57,-.04]].map(a=>new T.Vector2(...a));mesh(new T.LatheGeometry(prf,60),gold,0,0,0,k);
 const tx=(()=>{const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d');x.translate(512,512);const q=x.createRadialGradient(0,0,40,0,0,512);q.addColorStop(0,'#f6e3b6');q.addColorStop(.75,'#d9b374');q.addColorStop(1,'#7d4f22');x.fillStyle=q;x.fillRect(-512,-512,1024,1024);x.strokeStyle='#4a2410';x.fillStyle='#4a2410';for(let i=0;i<72;i++){x.save();x.rotate(i*PI/36);x.lineWidth=i%6?3:8;x.beginPath();x.moveTo(0,-480);x.lineTo(0,i%6?-452:-430);x.stroke();x.restore()}for(const r of[418,300]){x.lineWidth=4;x.beginPath();x.arc(0,0,r,0,7);x.stroke()}for(let i=0;i<16;i++){x.save();x.rotate(i*PI/8);const L=i%2?210:i%4?330:408,w=i%2?20:38;x.beginPath();x.moveTo(0,-L);x.lineTo(w,-w*1.4);x.lineTo(0,0);x.closePath();x.globalAlpha=.85;x.fill();x.globalAlpha=1;x.lineWidth=3;x.beginPath();x.moveTo(0,-L);x.lineTo(-w,-w*1.4);x.lineTo(0,0);x.stroke();x.restore()}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t})();
 const dial=mesh(new T.CircleGeometry(.575,60),M(0xffffff,{map:tx,roughness:.7}),0,-.03,0,k);dial.rotation.x=-PI/2;B.dial=dial;
 const n=B.n=new T.Group();n.position.y=.035;k.add(n);const sh=(w,l,m)=>{const s=new T.Shape();s.moveTo(-w,0);s.lineTo(0,l);s.lineTo(w,0);const o=mesh(new T.ExtrudeGeometry(s,{depth:.012,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:2}),m,0,0,0,n);o.rotation.x=-PI/2;return o};B.red=M(0xd4183a,{emissive:0xff2040,emissiveIntensity:.5,roughness:.3});sh(.06,.46,B.red);sh(.06,.4,M(0xf3ead8,{metalness:.8,roughness:.3})).rotation.z=PI;mesh(new T.SphereGeometry(.045,20,14),gold,0,.03,0,n);
 const mk=mesh(new T.ConeGeometry(.05,.12,4),new T.MeshBasicMaterial({color:0xffd98a}),0,.12,-.64,k);mk.rotation.x=-PI/2;B.mk=mk;
 const lens=mesh(new T.SphereGeometry(.6,40,14,0,2*PI,0,.75),new T.MeshPhysicalMaterial({color:0xffffff,transparent:true,opacity:.1,roughness:0,clearcoat:1,envMapIntensity:3,depthWrite:false}),0,-.36,0,k);
 // navire fantôme : silhouette
 const S=B.ship=new T.Group();g.add(S);const dk=M(0x0a0c14,{roughness:.8}),sl=M(0x0d0f18,{side:T.DoubleSide,roughness:.9});
 const hs=new T.Shape();hs.moveTo(-3,1.1);hs.lineTo(-2.6,-.2);hs.quadraticCurveTo(0,-.7,2.5,-.1);hs.lineTo(3.5,1.0);hs.lineTo(2,.6);hs.lineTo(-1.4,.55);hs.lineTo(-1.6,1.1);mesh(new T.ExtrudeGeometry(hs,{depth:1.1,bevelSize:.1,bevelThickness:.15}),dk,0,0,-.55,S);
 for(const [x,h] of[[-1.7,4],[.1,5.2],[1.7,4.3]]){mesh(new T.CylinderGeometry(.05,.08,h,8),dk,x,h/2+.4,0,S);for(let i=0;i<3;i++){const w=1.55-i*.32,hh=h*.24,s=new T.PlaneGeometry(w,hh,8,6),p=s.attributes.position;for(let j=0;j<p.count;j++)p.setZ(j,.32*(1-(p.getX(j)/w*2)**2)*(1-(p.getY(j)/hh)**2)+((p.getY(j)<-hh*.45)?sin(j*3)*.06:0));s.computeVertexNormals();const o=mesh(s,sl,x+.05,1.25+i*h*.265,.1,S);o.rotation.y=.5}}
 const bs=mesh(new T.CylinderGeometry(.03,.06,2.2,8),dk,4,1.55,0,S);bs.rotation.z=-1.1;for(const x of[-2.8,3.2])mesh(new T.SphereGeometry(.09,10,8),new T.MeshBasicMaterial({color:0xffb545}),x,1.35,.4,S);
 B.glow=mesh(new T.PlaneGeometry(26,26),new T.MeshBasicMaterial({map:dot,color:0x9fd0ff,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,fog:false}),0,0,0,g);
 const fs=new T.Shape();fs.moveTo(-.62,-.3);fs.quadraticCurveTo(-.1,.35,.42,.95);fs.quadraticCurveTo(.3,.35,.55,-.3);B.shark=mesh(new T.ExtrudeGeometry(fs,{depth:.05,bevelSize:.03,bevelThickness:.05,bevelSegments:3}),M(0x3f5663,{roughness:.28}),0,0,0,g);
 const wg=new T.PlaneGeometry(110,110,210,210);wg.rotateX(-PI/2);const wm=new T.MeshStandardMaterial({color:0x0a3040,roughness:.42,metalness:.15,envMapIntensity:.25,flatShading:true});wm.onBeforeCompile=q=>{q.uniforms.t=U.t;q.uniforms.storm=U.storm;q.vertexShader='uniform float t,storm;\n'+q.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position;{vec3 p=position;float w=sin(p.x*.42+t*1.3)*.5+sin(p.z*.55-t*1.1+p.x*.2)*.45+sin(p.x*1.3+p.z*1.1+t*2.1)*.16+sin(p.z*2.1-p.x*1.7+t*2.6)*.07;transformed.y+=w*(.35+storm*.6)*(.4+.6*smoothstep(2.,12.,length(p.xz)));transformed.x+=sin(p.z*3.1+p.x)*.12;}')};B.water=mesh(wg,wm,0,-.35,0,g)}
const bear=(a,r,y=0)=>V3(sin(a)*r,y,-cos(a)*r);

/* ================= 3. LE SABLE ================= */
const D={cov:0,dug:null,last:0};
{const g=G.sand,N=128,S=11;const base=(x,z)=>.22*sin(x*.55+z*.3+.6)+.14*sin(z*.9-x*.2)+.05*sin((x*.5+z)*8.5+sin(x*1.7)*1.4)+.1*Math.exp(-(x*x*.35+z*z*1.4))+Math.max(0,Math.hypot(x,z)-3.2)*.05;
 const sandM=M(0xc9702f,{roughness:.95,envMapIntensity:.12});const geo=new T.PlaneGeometry(S,S,N,N);geo.rotateX(-PI/2);const p=geo.attributes.position;D.h0=new Float32Array(p.count);for(let i=0;i<p.count;i++){D.h0[i]=base(p.getX(i),p.getZ(i))+.16;p.setY(i,D.h0[i])}geo.computeVertexNormals();D.geo=geo;D.m=mesh(geo,sandM,0,0,0,g);D.N=N;D.S=S;D.dug=new Float32Array(p.count);
 const far=new T.PlaneGeometry(130,130,110,110);far.rotateX(-PI/2);const q=far.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),z=q.getZ(i),r=Math.hypot(x,z),k=sst(4.5,16,r);q.setY(i,-.6+k*(1.7*Math.abs(sin(x*.09+z*.05+1))+2.1*(1-Math.abs(sin(z*.11+x*.045)))**2+.05*sin(z*3+x)))}far.computeVertexNormals();mesh(far,sandM,0,0,0,g);
 const cs=D.case=new T.Group();cs.position.set(0,-.1,.1);cs.rotation.y=-.34;g.add(cs);mesh(new RoundedBoxGeometry(3.1,.24,.82,4,.07),M(0x35140c,{roughness:.35}),0,-.12,0,cs);mesh(new RoundedBoxGeometry(2.86,.06,.6,3,.03),M(0x8c1027,{roughness:.95}),0,.0,0,cs);for(const s of[-1,1])mesh(new RoundedBoxGeometry(.14,.27,.86,3,.03),gold,s*1.42,-.12,0,cs);
 const st=D.stick=new T.Group();st.position.y=.07;cs.add(st);D.wand=mkWand(1.18);D.wand.rotation.z=PI/2;st.add(D.wand);
 for(const [x,y,r,c] of[[-8,19,3.6,0xffe2b0],[3.5,26,1.5,0xffc8a0]]){const m=mesh(new T.SphereGeometry(r,32,24),new T.MeshBasicMaterial({color:c,fog:false,transparent:true,opacity:.92}),x,y,-70,g)}
 const wm=D.worm=mesh(new T.SphereGeometry(1,32,20),sandM,0,0,-24,g);wm.scale.set(5,1.6,1.7)}
function mkWand(L){const g=new T.Group();const w=mesh(new T.CylinderGeometry(.012,.03,L*2,14),M(0xfff4dd,{roughness:.3,emissive:0xffc766,emissiveIntensity:.35}),0,0,0,g);const h=mesh(new T.LatheGeometry([[0,-.2],[.05,-.19],[.085,-.1],[.06,.05],[.03,.16],[.026,.2]].map(a=>new T.Vector2(...a)),24),M(0x7a3b17,{roughness:.3}),0,-L,0,g);mesh(new T.TorusGeometry(.034,.011,8,24),gold,0,-L+.18,0,g).rotation.x=PI/2;const tip=mesh(new T.SphereGeometry(.022,12,10),new T.MeshBasicMaterial({color:0xfff0c0}),0,L,0,g);return g}
function dig(x,z,r=.62){const p=D.geo.attributes.position,N=D.N+1,st=D.S/D.N,ci=(x+D.S/2)/st,cj=(z+D.S/2)/st,k=Math.ceil(r*1.7/st);for(let j=Math.max(0,cj-k|0);j<=Math.min(D.N,cj+k);j++)for(let i=Math.max(0,ci-k|0);i<=Math.min(D.N,ci+k);i++){const d=Math.hypot(i-ci,j-cj)*st/r,q=j*N+i;if(d<1)D.dug[q]=Math.max(D.dug[q],.0)+(.18*(1-d*d));else if(d<1.6)D.dug[q]-=.022*(1-Math.abs(d-1.25)/.35>0?1-Math.abs(d-1.25)/.35:0);D.dug[q]=clamp(D.dug[q],-.16,.8);p.setY(q,D.h0[q]-D.dug[q])}p.needsUpdate=true;D.dirty=true;
 let c=0;const a=.34;for(let i=0;i<24;i++){const t=(i/23-.5)*2.5,X=cos(a)*t,Z=.1+sin(a)*t,q=Math.round((Z+D.S/2)/st)*N+Math.round((X+D.S/2)/st);if(p.getY(q)<-.12)c++}D.cov=c/24}

/* ================= 4. LA SALLE ET L'ORCHESTRE ================= */
const O={sec:[],pipes:null,open:0,all:0,beams:[]};
const col=(g,c)=>{g=g.index?g.toNonIndexed():g;const n=g.attributes.position.count,a=new Float32Array(n*3),k=new T.Color(c);for(let i=0;i<n;i++){a[i*3]=k.r;a[i*3+1]=k.g;a[i*3+2]=k.b}g.setAttribute('color',new T.BufferAttribute(a,3));g.deleteAttribute('uv');return g};
const at=(g,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz)));
const cy=(a,b,h,n=12)=>new T.CylinderGeometry(a,b,h,n),sph=(r,n=14)=>new T.SphereGeometry(r,n,Math.round(n*.7)),cap=(r,l)=>new T.CapsuleGeometry(r,l,4,8);
{const g=G.hall;
 const SKIN=0xe8b48c,TUX=0x15131f,WH=0xfff6e6,WOOD=0xa8481a,GD=0xf0ac38,SV=0xdfe6ee,BK=0x1a1210;
 const limb=(a,b,r,c)=>{const A=new T.Vector3(...a),Bv=new T.Vector3(...b),d=Bv.clone().sub(A),L=d.length(),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return col(cap(r,L).applyMatrix4(new T.Matrix4().compose(A.add(Bv).multiplyScalar(.5),q,new T.Vector3(1,1,1))),c)};
 const body=(stand=true,up=false)=>{const y=up?.3:0,p=[col(at(new T.LatheGeometry([[0,.42],[.2,.42],[.2,.62],[.25,.95],[.2,1.08],[.07,1.13],[0,1.13]].map(a=>new T.Vector2(...a)),16),0,y,0,0,0,0,1,1,.72),TUX),col(at(new T.ConeGeometry(.085,.3,3),0,.98+y,.135,PI+.22,0,0,1,1,.4),WH),col(at(sph(.05,8),0,1.1+y,.12,0,0,0,1.3,.55,.6),0xc01832),col(at(cy(.05,.055,.1),0,1.16+y,0),SKIN),col(at(sph(.135,16),0,1.31+y,.01,0,0,0,.92,1.08,.98),SKIN)];
   for(const s of[-1,1])p.push(...(up?[limb([s*.09,.75,0],[s*.1,.08,0],.075,TUX)]:[limb([s*.1,.47,.03],[s*.14,.47,.38],.075,TUX),limb([s*.14,.45,.4],[s*.14,.05,.38],.055,TUX)]));
   if(!up)p.push(col(at(new T.BoxGeometry(.42,.05,.4),0,.38,0),0x3a1710),col(at(new T.BoxGeometry(.4,.4,.04),0,.68,-.2),0x3a1710));
   if(stand)p.push(col(at(cy(.012,.012,.75,6),0,.37,.8),BK),col(at(new T.BoxGeometry(.46,.3,.015),0,.8,.8,-.5),BK));return mergeGeometries(p)};
 const fid=(s=1)=>{const y=0;return[col(at(sph(.13,16),0,-.09,0,0,0,0,1,.95,.3),WOOD),col(at(sph(.13,16),0,.1,0,0,0,0,.82,.8,.3),WOOD),col(at(new T.BoxGeometry(.035,.36,.03),0,.33,.03),BK),col(at(sph(.03,8),0,.52,.02),WOOD),col(at(new T.BoxGeometry(.05,.02,.05),0,-.03,.05),0xf0d9a0)]};
 const inst={
  vln:()=>{const v=fid().map(q=>q.applyMatrix4(new T.Matrix4().compose(new T.Vector3(-.2,1.1,.2),new T.Quaternion().setFromEuler(new T.Euler(-1.25,-.65,.1)),new T.Vector3(1,1,1))));return mergeGeometries([...v,limb([-.22,1,0],[-.38,.8,.25],.05,TUX),limb([-.38,.8,.25],[-.42,1.12,.46],.045,TUX),col(at(sph(.05,8),-.42,1.14,.47),SKIN)])},
  vlc:()=>{const v=fid().map(q=>q.applyMatrix4(new T.Matrix4().compose(new T.Vector3(0,.55,.36),new T.Quaternion().setFromEuler(new T.Euler(-.22,0,0)),new T.Vector3(2,2,2))));return mergeGeometries([...v,limb([-.22,1,0],[-.36,.95,.28],.05,TUX),limb([-.36,.95,.28],[-.07,1.12,.28],.045,TUX),col(at(sph(.05,8),-.06,1.13,.28),SKIN)])},
  flt:()=>mergeGeometries([col(at(cy(.014,.014,.68,8),.24,1.23,.17,0,0,PI/2-.08),SV),limb([-.22,1,0],[-.3,.95,.25],.05,TUX),limb([-.3,.95,.25],[.12,1.2,.2],.04,TUX),limb([.22,1,0],[.42,.95,.15],.05,TUX),limb([.42,.95,.15],[.4,1.2,.18],.04,TUX)]),
  cla:()=>mergeGeometries([col(at(cy(.016,.026,.55,10),0,.98,.32,.75+PI,0,0),BK),col(at(cy(.022,.06,.1,14),0,.76,.53,.75+PI+PI,0,0),BK),col(at(cy(.03,.03,.02,10),0,1.02,.28,.75,0,0),SV),limb([-.22,1,0],[-.3,.78,.2],.05,TUX),limb([-.3,.78,.2],[-.02,.92,.38],.045,TUX),limb([.22,1,0],[.3,.72,.2],.05,TUX),limb([.3,.72,.2],[.02,.83,.46],.045,TUX)]),
  trp:()=>mergeGeometries([col(at(cy(.013,.013,.5,8),0,1.24,.42,PI/2),GD),col(at(new T.CylinderGeometry(.1,.016,.16,20,1,true),0,1.24,.73,PI/2),GD),col(at(new T.TorusGeometry(.06,.012,8,20),0,1.19,.42,0,PI/2,0,1.7,1,1),GD),limb([-.22,1,0],[-.32,.98,.22],.05,TUX),limb([-.32,.98,.22],[-.02,1.18,.42],.045,TUX),limb([.22,1,0],[.32,.98,.22],.05,TUX),limb([.32,.98,.22],[.02,1.2,.46],.045,TUX)]),
  hrn:()=>mergeGeometries([col(at(new T.TorusGeometry(.15,.026,10,28),.12,.92,.3,0,.5,0),GD),col(at(new T.TorusGeometry(.09,.018,8,24),.12,.92,.32,0,.5,0),GD),col(at(new T.CylinderGeometry(.17,.03,.24,24,1,true),.3,.82,.22,.4,0,-1.2),GD),col(at(cy(.01,.01,.24,8),.02,1.13,.24,.6,0,.3),GD),limb([-.22,1,0],[-.28,.85,.22],.05,TUX),limb([-.28,.85,.22],[0,.95,.32],.045,TUX),limb([.22,1,0],[.38,.8,.1],.05,TUX),limb([.38,.8,.1],[.32,.8,.24],.045,TUX)]),
  bow:()=>mergeGeometries([col(at(cy(.008,.008,.8,6),0,0,0,0,0,PI/2),0xf6e2c0),col(at(sph(.05,8),.4,0,0),SKIN),limb([.4,0,0],[.52,-.16,-.12],.045,TUX),limb([.52,-.16,-.12],[.42,-.12,-.36],.05,TUX)]),
  sld:()=>mergeGeometries([col(at(cy(.012,.012,.7,8),-.03,1.22,.6,PI/2),GD),col(at(cy(.012,.012,.7,8),-.03,1.14,.6,PI/2),GD),col(at(new T.TorusGeometry(.04,.012,8,14,PI),-.03,1.18,.95,0,-PI/2,-PI/2),GD),limb([.22,1,0],[.32,.98,.25],.05,TUX),limb([.32,.98,.25],[0,1.17,.5],.045,TUX)]),
  tbn:()=>mergeGeometries([col(at(new T.CylinderGeometry(.13,.02,.26,22,1,true),.1,1.24,.62,PI/2),GD),col(at(cy(.014,.014,.8,8),.1,1.24,.15,PI/2),GD),limb([-.22,1,0],[-.3,.98,.2],.05,TUX),limb([-.3,.98,.2],[.03,1.2,.25],.045,TUX)]),
  tba:()=>mergeGeometries([col(at(new T.CylinderGeometry(.3,.08,.55,26,1,true),.18,1.42,.2,-.1,0,-.12),GD),col(at(new T.TorusGeometry(.2,.065,10,24),.06,.86,.3,0,.2,0,1,1.3,1),GD),limb([-.22,1,0],[-.3,.8,.25],.05,TUX),limb([.22,1,0],[.34,.8,.25],.05,TUX)])
 };
 // gradins
 const rows=[4.3,5.45,6.6,7.85,9.2,10.7],lift=[0,.42,.88,1.5,2.25,3.1],CZ=5;O.row=(i,x)=>{const r=rows[i],a=Math.asin(clamp(x/r,-1,1));return[x,lift[i],CZ-r*cos(a),-a]};
 const wd=M(0x5a2712,{roughness:.34,metalness:.1}),edge=new T.MeshStandardMaterial({color:0x7a4310,emissive:0xffa030,emissiveIntensity:.25});O.edge=edge;
 rows.forEach((r,i)=>{const r0=r-.72,r1=i<5?rows[i+1]-.7:r+1.6,s=new T.Shape();s.absarc(0,0,r1,0,PI);s.absarc(0,0,r0,PI,0,true);const q=mesh(new T.ExtrudeGeometry(s,{depth:.4+lift[i],bevelEnabled:false,curveSegments:60}),wd,0,lift[i],CZ,g);q.rotation.x=PI/2;q.rotation.y=0;q.scale.y=-1;if(i){const t=mesh(new T.TorusGeometry(r0,.022,6,90,PI),edge,0,lift[i],CZ,g);t.rotation.x=PI/2;t.scale.y=-1}});wd.side=T.DoubleSide;
 mesh(new T.PlaneGeometry(60,40),M(0x2c0f0c,{roughness:.4}),0,-.42,0,g).rotation.x=-PI/2;
 // musiciens
 const hairC=[0x1a100c,0x3b1e10,0x6b3a1a,0xb5793a,0x8f8f98,0x2a1512,0xa3441c];
 const mkSec=(name,list,x,y,z,light,bx=0)=>{const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.15}),met=new T.MeshStandardMaterial({vertexColors:true,roughness:.2,metalness:.75,side:T.DoubleSide}),hm=M(0xffffff,{roughness:.8}),sheet=new T.MeshBasicMaterial({color:0xffd9a0});const S={name,on:0,mats:[mat,met,hm],sheet,parts:[],c:new T.Vector3(x,y,z),light,pl:[]};
  const groups={};list.forEach(([row,px,kind])=>{const [X,Y,Z,ry]=O.row(row,px);const m={x:X,y:Y,z:Z,ry:kind==='perc'?ry:ry,kind,ph:rr(0,.5),up:kind==='perc'};S.pl.push(m);(groups[kind]??=[]).push(m)});
  const add=(geo,mt,arr,role)=>{const im=new T.InstancedMesh(geo,mt,arr.length);im.frustumCulled=false;g.add(im);S.parts.push({im,arr,role});return im};
  const sit=S.pl.filter(m=>!m.up),st=S.pl.filter(m=>m.up);if(sit.length)add(body(),mat,sit,'body');if(st.length)add(body(false,true),mat,st,'body');
  const h=add(at(new T.SphereGeometry(.15,16,10,0,2*PI,0,PI*.56),0,1.335,-.012,-.28,0,0,.95,1.05,1),hm,S.pl,'hair');S.pl.forEach((m,i)=>h.setColorAt(i,new T.Color(pick(hairC))));
  const sh=at(new T.PlaneGeometry(.4,.26),0,.82,.795,-.5+PI,0,0);if(sit.length)add(sh,sheet,sit,'stand');sheet.side=T.DoubleSide;
  for(const k in groups){if(k==='perc')continue;add(inst[k](),['vln','vlc','flt','cla'].includes(k)?mat:met,groups[k],'inst');if(k==='vln'||k==='vlc')add(inst.bow(),mat,groups[k],'bow'+k);if(k==='tbn')add(inst.sld(),met,groups[k],'slide')}
  // faisceau
  const bm=mesh(new T.ConeGeometry(2.7,15,40,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{o:{value:0},c:{value:new T.Color(light)}},vertexShader:'varying vec2 u;varying vec3 n,v;void main(){u=uv;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);v=normalize(-q.xyz);gl_Position=projectionMatrix*q;}',fragmentShader:'varying vec2 u;varying vec3 n,v;uniform float o;uniform vec3 c;void main(){float f=pow(abs(dot(normalize(n),normalize(v))),2.2);gl_FragColor=vec4(c,f*o*(.12+.6*u.y*u.y)*smoothstep(0.,.25,u.y));}'}),x+bx,y+6.6,z,g);S.beam=bm;O.sec.push(S);return S};
 const line=(row,n,w,k)=>Array.from({length:n},(_,i)=>[row,n>1?mix(-w,w,i/(n-1)):0,typeof k==='function'?k(i,n):k]);
 mkSec('Les cordes',[...line(0,5,2.3,(i)=>i<3?'vln':'vlc'),...line(1,6,2.9,(i)=>i<4?'vln':'vlc'),...line(2,7,3.3,(i)=>i<5?'vln':'vlc')],0,1.1,-.4,0xffb45e,-1.8);
 mkSec('Les bois',line(3,7,3.2,(i)=>i<3?'flt':'cla'),0,2.3,-2.8,0x7fd6c2,2.2);
 mkSec('Les cuivres',line(4,8,3.4,(i)=>i<3?'hrn':i<5?'trp':i<7?'tbn':'tba'),0,3.1,-4.1,0xffd23f,-2.6);
 const pc=mkSec('Les percussions',[[5,-2.35,'perc'],[5,-.55,'perc'],[5,1.4,'perc'],[5,3.1,'perc']],0,4.1,-5.5,0xff5a6e,1.6);
 // timbales, gong, grosse caisse, cloches
 {const mt=new T.MeshStandardMaterial({color:0xc4682c,metalness:.95,roughness:.25}),sk=M(0xf6ead2),bk=M(0x8a1226,{roughness:.4}),gm=gold.clone();pc.mats.push(mt,sk,bk,gm);const pr=pc.props=new T.Group();g.add(pr);
  for(const [x,dz] of[[-2.95,.62],[-2.0,.8],[-1.05,.72],[0,.72]]){const [X,Y,Z]=O.row(5,x);const k=mesh(new T.SphereGeometry(.42,28,14,0,2*PI,PI/2,PI/2),mt,X,Y+.82,Z+dz,pr);k.scale.y=1.15;mesh(cy(.42,.42,.04,28),sk,X,Y+.84,Z+dz,pr);mesh(new T.TorusGeometry(.42,.022,8,32),gm,X,Y+.85,Z+dz,pr).rotation.x=PI/2}
  {const [X,Y,Z]=O.row(5,1.4);O.bd=new T.Group();O.bd.position.set(X,Y+.75,Z+.62);pr.add(O.bd);const d=mesh(cy(.62,.62,.4,36),bk,0,0,0,O.bd);d.rotation.x=PI/2;const q=mesh(new T.CircleGeometry(.58,36),sk,0,0,.205,O.bd);for(const s of[-1,1])mesh(new T.TorusGeometry(.62,.03,8,40),gm,0,0,s*.2,O.bd)}
  {const [X,Y,Z]=O.row(5,3.1);O.gong=new T.Group();O.gong.position.set(X,Y+1.75,Z+.5);pr.add(O.gong);const d=mesh(new T.LatheGeometry([[0,.09],[.14,.08],[.2,.02],[.6,0],[.64,-.07]].map(a=>new T.Vector2(...a)),48),gm,0,-.75,0,O.gong);d.rotation.x=PI/2;gm.side=T.DoubleSide;for(const s of[-1,1])mesh(cy(.03,.03,2,8),bk,X+s*.75,Y+1,Z+.5,pr);mesh(cy(.03,.03,1.56,8),bk,X,Y+1.98,Z+.5,pr).rotation.z=PI/2}
  // maillets
  const ml=mergeGeometries([limb([0,0,0],[0,-.08,.36],.045,TUX),limb([0,-.08,.36],[0,-.12,.62],.045,TUX),col(at(cy(.01,.01,.45,6),0,-.08,.86,PI/2),0xf6e2c0),col(at(sph(.055,10),0,-.08,1.08),WH)]);O.ml=new T.InstancedMesh(ml,pc.mats[0],8);O.ml.frustumCulled=false;g.add(O.ml)}
 // grand orgue
 {const N=43,geo=mergeGeometries([cy(.13,.13,1,16).toNonIndexed()]);geo.translate(0,.5,0);const im=O.pipes=new T.InstancedMesh(geo,new T.MeshStandardMaterial({color:0xffffff,metalness:.9,roughness:.27}),N);im.frustumCulled=false;g.add(im);O.pd=[];const mo=O.mouth=new T.InstancedMesh(new T.PlaneGeometry(.13,.17),new T.MeshBasicMaterial({color:0xffffff}),N);mo.frustumCulled=false;g.add(mo);
  for(let i=0;i<N;i++){const u=(i-(N-1)/2)/((N-1)/2),a=Math.abs(u),h=3.1+2.7*Math.abs(cos(a*PI*1.5))*(1-a*.25)+(a<.12?1.1:0),w=1;O.pd.push({x:u*6.2,z:-7.7-u*u*1.2+(a<.17?.25:0),h,e:0,b:Math.round(3+a*70)});im.setColorAt(i,new T.Color(0x4a3012));mo.setColorAt(i,new T.Color(0x100604))}
  const wm=M(0x3a130c,{roughness:.4});mesh(new RoundedBoxGeometry(13.4,1.5,1,3,.08),wm,0,3.7,-8.2,g);for(const x of[-6.7,-2.15,2.15,6.7])mesh(cy(.16,.2,7.2,14),wm,x,6,-8.1,g)}
 // arches du théâtre avec ampoules
 {const am=M(0x6b0f22,{roughness:.55}),tr=M(0xd99a35,{metalness:.95,roughness:.3});const bl=[];[[6.6,-6.4,11.2],[7.7,-2.8,12.6],[8.9,.8,14.2]].forEach(([r,z,hh],i)=>{const s=new T.Shape(),k=hh-r;const arch=(sh,q)=>{sh.moveTo(-q,-2);sh.lineTo(-q,k);sh.absarc(0,k,q,PI,0,true);sh.lineTo(q,-2)};arch(s,r+5);const ho=new T.Path();arch(ho,r);s.holes.push(ho);mesh(new T.ExtrudeGeometry(s,{depth:.7,bevelEnabled:false,curveSegments:48}),i%2?M(0x4a0a1a,{roughness:.6}):am,0,0,z,g);for(const q of[.0,.42]){const pts=[];for(let y=-.4;y<k;y+=.5)pts.push(new T.Vector3(-r-q,y,z+.74));for(let a=0;a<=40;a++)pts.push(new T.Vector3(cos(PI-a/40*PI)*(r+q),k+sin(a/40*PI)*(r+q),z+.74));for(let y=k;y>-.4;y-=.5)pts.push(new T.Vector3(r+q,y,z+.74));mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),140,.055,6),tr,0,0,0,g)}
   const L=2*(k+.4)+PI*r,n=Math.floor(L/.62);for(let j=0;j<n;j++){const d=j/n*L;const q=r+.21;let x,y;if(d<k+.4){x=-q;y=d-.4}else if(d<k+.4+PI*r){const a=(d-k-.4)/r;x=cos(PI-a)*q;y=k+sin(a)*q}else{x=q;y=k-(d-k-.4-PI*r)}bl.push([x,y,z+.78,j+i*5])}});
  O.bl=bl;const im=O.bulb=new T.InstancedMesh(sph(.075,8),new T.MeshBasicMaterial({color:0xffffff}),bl.length);im.frustumCulled=false;const m=new T.Matrix4();bl.forEach((b,i)=>{im.setMatrixAt(i,m.makeTranslation(b[0],b[1],b[2]));im.setColorAt(i,new T.Color(0))});g.add(im)}
 // rideau
 O.cur=[-1,1].map(s=>{const geo=new T.PlaneGeometry(10.2,17,150,24),q=mesh(geo,M(0x9c0f28,{roughness:.62,side:T.DoubleSide,envMapIntensity:.5}),s*5,6.4,5.4,g);q.userData={s,base:geo.attributes.position.array.slice()};return q});
 O.curtain=k=>{O.open=k;O.cur.forEach(q=>{const p=q.geometry.attributes.position,b=q.userData.base,s=q.userData.s,w=mix(1,.2,k);for(let i=0;i<p.count;i++){const x=b[i*3]*s+5.1,y=b[i*3+1],v=(y+8.5)/17,gather=1-.35*k*Math.exp(-(((v-.38)/.2)**2));const X=10.2-(10.2-x)*w*gather+k*.0;const f=x*5.2;p.setXYZ(i,s*(X-5.1)+s*.1,y,(sin(f)*.26+sin(f*2.3+v*2)*.07)*(1+k*.5)+sin(now*1.2+v*4+x)*.03)}p.needsUpdate=true;q.geometry.computeVertexNormals();q.visible=k<.995||true})}}
/* place des musiciens */
const _m=new T.Matrix4(),_m2=new T.Matrix4(),_q=new T.Quaternion(),_e=new T.Euler(),_v=new T.Vector3(),_s=new T.Vector3(1,1,1),_c=new T.Color();
function play(b){for(const S of O.sec){const k=S.on;for(const P of S.parts){for(let i=0;i<P.arr.length;i++){const m=P.arr[i],ph=b*PI/2+m.ph;_e.set(sin(ph*2)*.035*k+.02,m.ry+sin(ph)*.07*k,sin(ph+.8)*.045*k);_m.compose(_v.set(m.x,m.y,m.z),_q.setFromEuler(_e),_s);
    if(P.role==='bowvln'||P.role==='bowvlc'){const c=P.role==='bowvlc',st=sin(b*PI*(c?1:2)+(m.ph>.25?0:.12))*.26*k;_m2.compose(_v.set(c?.12+st:-.12+st*.75,c?.62:1.2+st*.2,c?.62:.34+st*.35),_q.setFromEuler(_e.set(c?-.2:0,c?0:-.5,c?.12:-.25)),_s);_m.multiply(_m2)}
    if(P.role==='slide'){_m2.makeTranslation(0,0,(.5+.5*sin(b*PI/2+(Math.floor(b/2)*1.9)))*.26*k);_m.multiply(_m2)}
    P.im.setMatrixAt(i,_m)}P.im.instanceMatrix.needsUpdate=true}
   const l=Math.max(.035,k),f=S.hit||0;for(const m of S.mats){const o=m.userData.c??=m.color.clone();m.color.copy(o).multiplyScalar(Math.min(1,l));m.envMapIntensity=k*(1+f*1.3)}S.sheet.color.setRGB(1,.8,.5).multiplyScalar(.2+k*.75);S.beam.material.uniforms.o.value=k*(.15+.1*Math.max(0,cos(b*2*PI)))*(O.beam??1);S.beam.rotation.z=sin(b*PI/8+S.c.y)*.16*k;S.hit=Math.max(0,f-.03)}
  const pc=O.sec[3];pc.pl.forEach((m,i)=>{for(let s=0;s<2;s++){const r=[b,b*1,b/2,b/4][i]+s*.5,f=r-Math.floor(r),lift=(f>.7?1-(f-.7)/.3:f<.2?f/.2:1)*.62*pc.on+(1-pc.on)*.2;_m.compose(_v.set(m.x,m.y,m.z),_q.setFromEuler(_e.set(0,m.ry,0)),_s);_m2.compose(_v.set(s?-.22:.22,1.3,0),_q.setFromEuler(_e.set(.42-lift,0,0)),_s);O.ml.setMatrixAt(i*2+s,_m.multiply(_m2))}});O.ml.instanceMatrix.needsUpdate=true;
  const bk=1+.05*pc.on*Math.exp(-((b/2%1+1)%1)*7);O.bd.scale.setScalar(bk);O.gong.rotation.x=sin(b*PI)*.13*pc.on}

/* billets */
const tick=n=>{const c=document.createElement('canvas');c.width=640;c.height=1160;const x=c.getContext('2d');const q=x.createLinearGradient(0,0,640,1160);q.addColorStop(0,'#7d0f28');q.addColorStop(.5,'#4d0b1a');q.addColorStop(1,'#2a0610');x.fillStyle=q;x.fillRect(0,0,640,1160);x.save();x.beginPath();x.rect(0,0,640,470);x.clip();x.translate(320,470);for(let i=0;i<34;i++){x.rotate(0);x.save();x.rotate(-PI/2+(i-16.5)*.0955);x.fillStyle=i%2?'rgba(255,199,102,.92)':'rgba(255,199,102,.14)';x.beginPath();x.moveTo(90,-3);x.lineTo(700,-26);x.lineTo(700,26);x.lineTo(90,3);x.fill();x.restore()}x.fillStyle='#ffc766';x.beginPath();x.arc(0,0,120,PI,0);x.fill();x.fillStyle='#4d0b1a';x.beginPath();x.arc(0,0,98,PI,0);x.fill();x.restore();
  x.textAlign='center';const w=(t,y,s,cl='#fff3dc',f='Gloock,Georgia,serif')=>{x.font=`400 ${s}px ${f}`;x.fillStyle=cl;x.fillText(t,320,y,540)};w('Les musiques de',548,46);w('John Williams',622,78,'#ffc766');w('et Hans Zimmer',700,78,'#ffc766');w('en concert symphonique',756,40);x.strokeStyle='#ffc766';x.lineWidth=3;x.setLineDash([12,10]);x.beginPath();x.moveTo(40,800);x.lineTo(600,800);x.stroke();x.setLineDash([]);w('Jeudi 4 février 2027',866,50);w('20 h 30, Grand Rex',922,46);w('Rang L',1002,40,'#ffc766');w('Place '+n,1072,78);w('Souvenir, ne vaut pas billet',1122,24,'#e9b9a0','"Instrument Sans",sans-serif');x.strokeStyle='#ffc766';x.lineWidth=7;x.strokeRect(20,20,600,1120);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
const TK=new T.Group();TK.visible=false;cam.add(TK);
function mkTickets(){[37,39].forEach((n,i)=>{const s=new T.Shape(),w=.64,h=1.16,r=.07;s.moveTo(-w/2,-h/2);s.lineTo(w/2,-h/2);s.lineTo(w/2,-.11-r/2);s.absarc(w/2,-.11,r/2,-PI/2,PI/2,true);s.lineTo(w/2,h/2);s.lineTo(-w/2,h/2);s.lineTo(-w/2,-.11+r/2);s.absarc(-w/2,-.11,r/2,PI/2,-PI/2,true);s.closePath();const g=new T.Group();TK.add(g);const eg=new T.ExtrudeGeometry(s,{depth:.012,bevelSize:.006,bevelThickness:.005,bevelSegments:2,curveSegments:10});mesh(eg,gold,0,0,-.006,g);const f=new T.ShapeGeometry(s,10),u=f.attributes.uv,p=f.attributes.position;for(let k=0;k<u.count;k++)u.setXY(k,p.getX(k)/w+.5,p.getY(k)/h+.5);const mt=M(0xffffff,{map:tick(n),roughness:.4,metalness:.1,fog:false,emissive:0xffffff,emissiveIntensity:.22});mt.emissiveMap=mt.map;const a=mesh(f,mt,0,0,.014,g),b=mesh(f,mt,0,0,-.014,g);b.rotation.y=PI;g.userData={i}})}
const halo=mesh(new T.PlaneGeometry(7,7),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:{value:0},o:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float t,o;void main(){float r=length(u),a=atan(u.y,u.x);float g=pow(.5+.5*sin(a*14.+t*.5),3.)*.5+pow(.5+.5*sin(a*9.-t*.37),4.)*.5;g=g*smoothstep(1.,.08,r)+.7*exp(-r*5.);gl_FragColor=vec4(vec3(1.,.7,.35)*g,g*o);}'}),0,0,-1.2,TK);

/* baguette et traînée de lumière */
const W=new T.Group();W.visible=false;cam.add(W);const wand=mkWand(.36);wand.scale.setScalar(.82);W.add(wand);const WT={n:46,p:[],on:false};
const rg=new T.BufferGeometry();rg.setAttribute('position',new T.BufferAttribute(new Float32Array(WT.n*6),3));rg.setAttribute('color',new T.BufferAttribute(new Float32Array(WT.n*6),3));{const ix=[];for(let i=0;i<WT.n-1;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);rg.setIndex(ix)}
const rib=new T.Mesh(rg,new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false,side:T.DoubleSide,fog:false}));rib.frustumCulled=false;rib.visible=false;cam.add(rib);
const wp=new T.Vector3(0,-.6,-3),wt=new T.Vector3(0,-.6,-3);
function wandStep(dt){const h=Math.tan(cam.fov*PI/360)*3;if(ptr.seen){wt.set((ptr.x/innerWidth*2-1)*h*cam.aspect,(1-ptr.y/innerHeight*2)*h+.08,-3)}else wt.set(sin(now*.9)*.25,-.45+sin(now*1.8)*.12,-3);const ox=wp.x;wp.lerp(wt,1-Math.exp(-dt*16));const L=.36;wand.position.set(wp.x+L*.51,wp.y-L*.59,-3+.12);wand.rotation.set(.18,0,.71+clamp((wp.x-ox)*-3,-.5,.5));
  WT.p.unshift(wp.clone());if(WT.p.length>WT.n)WT.p.pop();const P=rg.attributes.position,K=rg.attributes.color;for(let i=0;i<WT.n;i++){const a=WT.p[Math.min(i,WT.p.length-1)],b=WT.p[Math.min(i+1,WT.p.length-1)];let dx=a.x-b.x,dy=a.y-b.y;const l=Math.hypot(dx,dy)||1,k=1-i/WT.n,w=.022*k;P.setXYZ(i*2,a.x-dy/l*w,a.y+dx/l*w,-3);P.setXYZ(i*2+1,a.x+dy/l*w,a.y-dx/l*w,-3);K.setXYZ(i*2,1.6*k*k,.95*k*k,.3*k*k);K.setXYZ(i*2+1,1.6*k*k,.95*k*k,.3*k*k)}P.needsUpdate=K.needsUpdate=true;
  if(ptr.down&&R()<dt*50){_v.copy(wp).applyMatrix4(cam.matrixWorld);spark(_v.x,_v.y,_v.z,1,[0xffc766,0xfff3dc],.5,.8,.6)}}

/* ================= DÉROULÉ ================= */
let step_=0,finT=-1,finA=null,finC=0,energy=0,awake=-1,markOK=false;
function cover(){show('cover');U.size.value=.95;U.swirl.value=1.3;const d=fit(5,7.5);camTo([0,0,d],[0,0,0],0);skyTo(0x070516,0x1b1038,0x6b2f28,1,1,0x070516,30,120,0);
  for(let i=0;i<NP*3;i++)PB[i]=PA[i]=rr(-11,11);U.m.value=1;morph(shapeText([['Dada',300],['et',110],['Laurence',250]],4.7,.35),3.4);veil(0,1.8)}
async function s1(){state='busy';unlock();loops(['e0','e1','e2','e3']);vol('e0',1,2.5);boom();whoosh();$('go').style.opacity=$('tip').style.opacity=0;setTimeout(()=>{$('go').remove();$('tip').remove()},600);
  G.time.visible=true;scene='time';H.g.scale.setScalar(.001);H.hole.scale.setScalar(.001);H.ring.scale.setScalar(.001);hemi.intensity=.5;pA.position.set(0,1.500,4);pA.intensity=24;U.size.value=.8;
  const d=fit(6.2,9);morph(shapeHole,2.8);cols(0xffa24a,0xfff0d0,0xff5a2a);camTo([0,1.15,d],[0,-.35,0],3,.06);tw(2,k=>{H.hole.scale.setScalar(k);H.ring.scale.setScalar(k)},E.o,.8);
  await wait(2);tw(1.5,k=>H.g.scale.setScalar(Math.max(.001,k*1.12)),E.b);$('bag').style.opacity=1;say('Retournez-le.','Ici, une heure. Là-bas, sept ans.');await wait(1.2);hint(true,'Glissez pour le retourner');state='time'}
async function s1done(){state='busy';hint(false);const a=H.rot,s=Math.sign(a)||1;whoosh();await tw(.6,k=>H.rot=mix(a,s*PI,k),E.b);H.fill(0);H.g.rotation.z=0;H.rot=0;H.st.visible=true;vol('e1',1,2);tw(3.2,k=>{SK.warp.value=k;C.shake=.02*k},E.i);tn(300,3.2,.08,1500,'sine');cam.fov=45;tw(3.2,k=>{cam.fov=45+k*16;cam.updateProjectionMatrix()},E.i);await tw(3.1,k=>H.fill(k),E.l);
  H.st.visible=false;C.shake=0;flash(.9,1.1);boom();got(0);say('Le temps est avec vous.');_v.set(0,0,0);spark(0,0,.5,180,[0xffc766,0xffffff,0xff8a3a],6,1.5,0);tw(.7,k=>H.g.scale.setScalar(1.12*(1-k)+.001),E.i);tw(1.2,k=>{SK.warp.value=1-k;cam.fov=61-16*k;cam.updateProjectionMatrix()},E.o);await wait(1.7);hush();s2()}
async function s2(){whoosh();tw(1,k=>{H.hole.scale.setScalar(1-k+.001);H.ring.scale.setScalar(1-k+.001)},E.i);morph(shapeSea,2.8);cols(0x2aa6b8,0xe8ffff,0x14506e);skyTo(0x02060f,0x06202c,0x1d5560,.42,.3,0x072029,14,62,2.4);U.swirl.value=1.6;B.yaw=0;B.vel=0;camTo([0,2.1,.01],[0,1.75,-10],2.4,0);tw(2.4,k=>{U.wave.value=k;U.size.value=mix(.8,1.35,k)},E.io);await wait(1.5);show('sea');pts.visible=true;hemi.intensity=.55;key.intensity=.42;key.color.set(0x9fd0e8);pA.intensity=0;pB.position.set(...bear(B.goal,20,9));pB.intensity=150;pB.distance=0;
  B.c.visible=true;const f=()=>{const h=Math.tan(cam.fov*PI/360)*3.4;const s=Math.min(.86,h*cam.aspect/.95);B.c.userData.s=s;return[0,-h*.4,-3.4]};const p=f();tw(1.1,k=>{B.c.position.set(p[0],p[1]-1.6*(1-k),p[2]);B.c.scale.setScalar(B.c.userData.s)},E.b);say('Suivez l’aiguille.','Elle n’indique pas le nord.');await wait(1);hint(true,'Glissez pour tourner');state='sea'}
async function s2done(){state='busy';hint(false);thunder();flash(.7,.5);tw(1.6,k=>SK.fl.value=(1-k)*(k<.12||k>.2?1.7:.2),E.l);vol('e2',1,1.5);navigator.vibrate?.([40,40,90]);got(1);say('Cap trouvé.','Vous n’êtes pas seuls sur cette mer.');tw(1.2,k=>B.glow.material.opacity=k*.4,E.o);tw(3,k=>{U.storm.value=mix(.5,1.1,k)},E.o);camTo([sin(B.goal)*4,2.3,-cos(B.goal)*4],bear(B.goal,14,2.6),2.8,0);await wait(.5);{const y=B.c.position.y;tw(1.1,k=>B.c.position.y=y-k*2.2,E.i)};await wait(.9);thunder();tw(1.1,k=>SK.fl.value=(1-k)*1.3,E.l);await wait(1.35);hush();s3()}
async function s3(){whoosh();await veil(1,.65);B.c.visible=false;show('sand');U.wave.value=0;U.storm.value=.5;B.glow.material.opacity=0;SK.fl.value=0;pB.intensity=0;pA.intensity=0;key.color.set(0xffc187);key.intensity=2.5;key.position.set(-8,2.7,-3.4);hemi.intensity=.55;hemi.color.set(0xb06aa8);hemi.groundColor.set(0x5a1f28);U.swirl.value=.5;U.size.value=.55;U.wind.value=1;cols(0xffb066,0xffe6bd,0xd4602a,.1);skyTo(0x35122b,0xb5432a,0xffa552,.35,.12,0xd9743a,16,75,0);morph(shapeDust(9,2.6,9,2),.1);
  const d=fit(3.7,6);camTo([-3,1.6,d*.95],[0,2.4,-20],0);veil(0,.9);const el=.92;camTo([0,sin(el)*d,cos(el)*d+.2],[0,-.2,.15],3.4,0);tn(41,3.5,.5,34);await wait(1.7);say('Creusez.','Sans faire trop de rythme, on pourrait vous entendre.');await wait(1.3);hint(true,'Frottez le sable');state='sand'}
async function s3done(){state='busy';hint(false);vol('e3',1,1.5);got(2);boom();const w=D.stick;_v.set(0,.2,.1);spark(0,.2,.1,170,[0xffc766,0xfff3dc],4,1.6,.6);say('Une baguette…','Magique ? Presque.');w.userData.y=w.position.y;tw(1.7,k=>{w.position.y=.07+k*2.6;w.position.z=k*1.1;w.rotation.set(k*.9,k*(2*PI+.34),0);D.wand.rotation.z=PI/2-k*(PI/2-.0);w.scale.setScalar(1+k*.35)},E.io);
  await wait(2.9);hush();vol('e0',0,1.6);vol('e1',0,1.6);vol('e2',0,1.6);vol('e3',0,1.8);await veil(1,1.1);await ready();if(AC)stopAll(.5);await wait(.5);s4()}
async function ready(){if(loaded>=FILES.length)return;say('Un instant…');while(loaded<FILES.length)await wait(.2)}
const HV={w:7.5,h:12.2};
function hallCam(d=0,kw=1,y=0,z=0,roll=0){const D_=fit(HV.w*kw,HV.h*kw);return camTo([0,4.6+y+D_*.16,Math.max(6.4,D_-3.4)+z],[0,3.9+y,-3.2],d,roll)}
async function s4(){show('hall');U.wind.value=.35;U.size.value=.42;U.op.value=.45;morph(shapeDust(8,6,8,6),.1);cols(0xffc27a,0xfff3dc,0xff8a5a,.1);skyTo(0x05030b,0x0c0409,0x1a060c,0,0,0x0d0509,24,80,0);key.color.set(0xffe0b4);key.intensity=.55;key.position.set(2,10,12);hemi.color.set(0x8f9cff);hemi.groundColor.set(0x2a1420);hemi.intensity=.16;pA.color.set(0xffb060);pA.position.set(0,2.2,8);pA.intensity=26;pA.distance=30;O.curtain(0);O.all=0;O.sec.forEach(s=>s.on=0);hallCam(0,.86);
  veil(0,1.2);hallCam(4,.8);shot('tuning',1);say('Chut.','Derrière le rideau, on s’accorde.');await wait(3.1);W.visible=rib.visible=true;ptr.seen=false;WT.p.length=0;hint(true,'Levez votre baguette','up');prog=0;state='raise'}
async function openUp(){state='busy';hint(false);hush();whoosh();tn(110,2.4,.16,220,'triangle');loops(['ostr','owood','obrs','oper']);tw(3,k=>O.curtain(k),E.io);hallCam(3.4,1);tw(3,k=>{pA.intensity=mix(26,8,k)});await wait(2);say('Ils n’attendent que vous.');await wait(1.2);next()}
function next(){awake++;markOK=true;const s=O.sec[awake];$('mk').lastElementChild.textContent=s.name;$('mk').classList.add('on');hint(true,awake?'Réveillez-les':'Touchez pour les réveiller','tap');state='wake'}
const LN=['ostr','owood','obrs','oper'];
async function wake(){if(state!=='wake')return;state='busy';hint(false);if(!awake)hush();$('mk').classList.remove('on');const s=O.sec[awake],n=awake;navigator.vibrate?.(35);tn(70,.7,.5,38);nz(.7,.16,2000,6000,1,'bandpass',.2);vol(LN[n],[.9,1.15,1,1][n],.5);tw(.7,k=>s.on=k,E.o);s.hit=1;spark(s.c.x,s.c.y+.6,s.c.z+1.5,110,[s.light,0xffffff],5,1.5,.8);tw(1,k=>{O.all=mix(n/4,(n+1)/4,k);hemi.intensity=mix(.16,.42,O.all);key.intensity=mix(.55,1.5,O.all)});
  const kw=.66,D_=fit(HV.w*kw,HV.h*kw);camTo([(n%2?1:-1)*1.5,s.c.y+2.2+D_*.1,s.c.z+Math.max(5,D_*.9)],[0,s.c.y+.2,s.c.z],1.6,(n%2?1:-1)*.05);await wait(n<3?2.9:2.2);if(n<3){hallCam(1.3,1);await wait(.8);next()}else conduct()}
function conduct(){hallCam(1.8,.97,.3);energy=0;say('À vous de diriger !','De grands gestes, toujours plus fort.');hint(true,'Dessinez dans les airs');$('gauge').style.display='block';state='conduct'}
function finale(replay){state='final';hint(false);$('gauge').style.display='none';hush();$('mk').classList.remove('on');W.visible=rib.visible=!replay;tw(.9,()=>{}).then(()=>{W.visible=rib.visible=false});if(AC){for(const n in lay)vol(n,0,.35);stopAll(.35);finA=shot('finale',1.05)}finC=AC&&AC.state==='running'&&!TEST?AC.currentTime:0;finT=0;finStep=0;U.boom.value=0;U.op.value=.9;TK.visible=false;O.sec.forEach(s=>s.on=1);O.all=1;halo.material.uniforms.o.value=0;
  const c=[0,8.2,-1.5];U.size.value=.8;U.swirl.value=1.2;U.wind.value=0;cols(0xffb347,0xffffff,0xff5a6e,1);morph(shapeOrb(...c,1.15),4.1);const D_=fit(HV.w,HV.h);C.p.set(C.p.x,C.p.y,C.p.z);camTo([0,2.2,3.4],[0,4.4,-4],2.2,-.1).then(()=>camTo([0,7+D_*.05,D_*.93],[0,6.1,-3],2.2,.0,E.i));tw(4.2,k=>{hemi.intensity=mix(.42,.1,k);O.beam=1-k*.7;C.shake=k*.05},E.i)}
let finStep=0;
const FIN=[[8,()=>{U.boom.value=.001;C.shake=.22;tw(1.2,k=>C.shake=.22*(1-k),E.o);flash(1,1.5);O.beam=1.9;hemi.intensity=.7;key.intensity=2.2;pA.intensity=60;pA.position.set(0,7,4);navigator.vibrate?.([60,40,160]);for(let i=0;i<5;i++)spark(rr(-3,3),rr(5,10),rr(-3,1),90,[0xffc766,0xffffff,0xff5a6e],9,2,2);O.sec.forEach(s=>s.hit=1);say('Dada et Laurence…');$('bag').style.opacity=0;const D_=fit(HV.w,HV.h);camTo([2.2,6.4+D_*.06,D_*.9],[0,5,-3.4],8*BEAT,.05,E.o)}],
 [16,()=>{say('Vous allez au concert !');const D_=fit(HV.w,HV.h);camTo([-2.4,5.6+D_*.08,D_*.78],[0,4.4,-3.4],8*BEAT,-.06);fw()}],
 [24,()=>{hush();TK.visible=true;whoosh();flash(.45,.8);const D_=fit(HV.w,HV.h);camTo([0,6+D_*.12,D_*.92],[0,4.6,-3.2],8*BEAT,0);tw(3.2,k=>TK.userData.k=k,E.x);tw(2,k=>halo.material.uniforms.o.value=k*.8)}],
 [32,()=>{$('end').classList.add('on');fw()}],[36,fw],[40,()=>{fw();flash(.5,1);C.shake=.1;tw(1,k=>C.shake=.1*(1-k))}],
 [48,()=>{fw();fw();flash(.7,1.2);boom();for(const s of O.sec)s.hit=1;shot('bravo',1,.35);state='end'}]];
function fw(){for(let i=0;i<3;i++){const x=rr(-4,4),y=rr(7,12);spark(x,y,rr(-5,-1),70,[pick([0xffc766,0xff5a6e,0x7fd6c2,0x8fb0ff]),0xffffff],5,1.7,1.6)}}
$('again').onclick=()=>{$('end').classList.remove('on');finA?.g.gain.setTargetAtTime(0,AC.currentTime,.1);TK.userData.k=0;finale(true)};
$('go').onclick=()=>{if(state==='cover')s1()};

/* ================= ENTRÉES ================= */
const pt=e=>{ptr.dx=e.clientX-ptr.x;ptr.dy=e.clientY-ptr.y;ptr.x=e.clientX;ptr.y=e.clientY};
addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;if(state!=='cover')unlock();ptr.down=true;ptr.seen=true;ptr.x=e.clientX;ptr.y=e.clientY;ptr.y0=e.clientY;ptr.dx=ptr.dy=0;act(true)});
addEventListener('pointermove',e=>{if(e.pointerType==='mouse')ptr.seen=true;pt(e);if(ptr.down)act()});
addEventListener('pointerup',()=>{ptr.down=false;if(state!=='cover')unlock()});addEventListener('pointercancel',()=>ptr.down=false);
addEventListener('touchend',()=>{if(state!=='cover')unlock()},{passive:true});addEventListener('click',()=>{if(state!=='cover')unlock()});
for(const n of ['touchmove','gesturestart','contextmenu'])addEventListener(n,e=>e.preventDefault(),{passive:false});
addEventListener('keydown',e=>{if(e.target.closest?.('button'))return;if(![' ','Enter','ArrowLeft','ArrowRight','ArrowUp'].includes(e.key))return;e.preventDefault();unlock();const s=e.key==='ArrowLeft'?-1:1;if(state==='time')H.vel=s*4;else if(state==='sea')B.vel=s*.9;else if(state==='sand')for(let i=0;i<4;i++){const t=(D.kb=(D.kb??0)+1)%12/11-.5;dig(cos(.34)*t*2.6,.1+sin(.34)*t*2.6)}else if(state==='raise')openUp();else if(state==='wake')wake();else if(state==='conduct')energy+=.09});
const rc=new T.Raycaster(),pl=new T.Plane(new T.Vector3(0,1,0),0),nd=new T.Vector2();
const mkp=new T.Vector3();
function act(first){const mv=Math.hypot(ptr.dx,ptr.dy),S=Math.min(innerWidth,innerHeight);
  if(state==='time'){const r=H.g.getWorldPosition(_v).project(cam),ox=ptr.x-(r.x+1)/2*innerWidth,oy=ptr.y-(1-r.y)/2*innerHeight;const d=(ptr.dx*-oy+ptr.dy*ox)/Math.max(60,Math.hypot(ox,oy))||0;const a=Math.hypot(ox,oy)<S*.12?-ptr.dx*.6:-d;H.rot+=a/S*5.2;H.vel=a/S*5.2*30;hint(false);if(R()<.3)nz(.05,.05,3000,0,3)}
  else if(state==='sea'){B.vel=-ptr.dx/S*2.6*20;B.yaw-=ptr.dx/S*2.6*.6;hint(false)}
  else if(state==='sand'){nd.set(ptr.x/innerWidth*2-1,1-ptr.y/innerHeight*2);rc.setFromCamera(nd,cam);if(rc.ray.intersectPlane(pl,_v)&&Math.abs(_v.x)<4.5&&Math.abs(_v.z)<4.5){const n=Math.min(6,Math.ceil(mv/18)||1);const px=D.lx,pz=D.lz;for(let i=1;i<=n;i++){const k=first||px===undefined?1:i/n;dig(first?_v.x:mix(px,_v.x,k),first?_v.z:mix(pz,_v.z,k))}D.lx=_v.x;D.lz=_v.z;spark(_v.x,.25,_v.z,5,[0xd9803a,0xffc27a,0xa8521f],2.4,.7,5);if(now-D.last>.07){D.last=now;nz(.16,.22,rr(1400,2600),700,.7)}if(D.cov>.4)hint(false);if(D.cov>.86)s3done()}}
  else if(state==='raise'){if((ptr.y0-ptr.y)>innerHeight*.13)openUp()}
  else if(state==='wake'&&markOK){if(Math.hypot(ptr.x-mkp.x,ptr.y-mkp.y)<Math.max(85,S*.2)){markOK=false;wake()}}
  else if(state==='conduct'){energy+=Math.min(mv/S,.25)*.075}
}

/* ================= BOUCLE ================= */
function step(dt){now+=dt;const t=now;U.t.value=t;SK.t.value=t;
  for(let i=tws.length-1;i>=0;i--){const q=tws[i];if(!q)continue;q.t+=dt;if(q.t<0)continue;const k=Math.min(1,q.t/q.d);q.f(q.e(k),k);if(k>=1){const j=tws.indexOf(q);if(j>=0)tws.splice(j,1);q.r()}}
  const drift=.12;cam.position.copy(C.p);cam.position.x+=sin(t*.37)*drift+rr(-1,1)*C.shake;cam.position.y+=sin(t*.51)*drift*.6+rr(-1,1)*C.shake;cam.lookAt(C.l);
  if(state==='sea'||(scene==='sea'&&B.c.visible&&state!=='busy')){}
  if(scene==='time'){H.ring.material.uniforms.t.value=t;H.ring.lookAt(cam.position);H.g.position.set(0,sin(t*1.1)*.07-.25,2.5);H.g.rotation.y=t*.5;if(state==='time'){if(!ptr.down){H.rot+=H.vel*dt;H.vel*=1-Math.min(1,dt*2.5);if(Math.abs(H.vel)<.4)H.rot+=(0-H.rot)*Math.min(1,dt*1.2)}H.g.rotation.order='ZYX';H.g.rotation.z=H.rot;if(Math.abs(H.rot)>2.2)s1done()}else if(H.rot)H.g.rotation.z=H.rot;pts.rotation.set(.32,t*.06,.18)}else if(scene==='sea'||U.m.value>.98)pts.rotation.set(0,0,0);else pts.rotation.x*=.95,pts.rotation.y*=.95,pts.rotation.z*=.95;
  if(scene==='cover')pts.rotation.set(sin(t*.6)*.05,sin(t*.45)*.16,0);
  if(scene==='sea'){const wob=sin(t*1.3)*.03;if(state==='sea'){if(!ptr.down)B.yaw+=B.vel*dt;else B.yaw+=B.vel*dt*.4;B.vel*=1-Math.min(1,dt*4);const d=Math.atan2(sin(B.goal-B.yaw),cos(B.goal-B.yaw));if(Math.abs(d)<.42)B.yaw+=d*Math.min(1,dt*2.6);C.p.set(0,2.1+sin(t*.9)*.12,.01);C.l.set(sin(B.yaw)*10,1.75,-cos(B.yaw)*10);C.roll=sin(t*.7)*.03;
      B.hold=Math.abs(d)<.12?B.hold+dt:0;B.mk.material.color.setRGB(1,.85,.54).multiplyScalar(1+2*Math.exp(-d*d*9));const dn=Math.abs(Math.atan2(sin(B.fin-B.yaw),cos(B.fin-B.yaw)));if(dn<.3&&!B.seen){B.seen=1;say('Suivez l’aiguille.','Et ne vous baignez pas.');[0,.55,.98,1.33].forEach((q,i)=>{tn(49,.3,.35,46,'triangle',q);tn(52,.2,.3,49,'triangle',q+.2)})}if(B.hold>.55)s2done()}
    const d=Math.atan2(sin(B.goal-B.yaw),cos(B.goal-B.yaw)),tg=-d+sin(t*3.1)*.06+sin(t*7.3)*.025;B.nv+=(tg-B.nd)*26*dt-B.nv*4.5*dt;B.nd+=B.nv*dt;B.n.rotation.y=B.nd;B.dial.rotation.z=B.yaw;B.c.rotation.set(.85+sin(t*1.1)*.05,wob,sin(t*.8)*.06);
    const S=B.ship,p=bear(B.goal,21);S.position.set(p[0],-.35+sin(t*.8)*.25,p[2]);S.rotation.set(sin(t*.7)*.04,-B.goal,sin(t*.6)*.07);S.scale.setScalar(.95);B.glow.position.set(...bear(B.goal,26,5));B.glow.lookAt(cam.position);const fa=B.fin+sin(t*.35)*.22,fp=bear(fa,11);B.shark.position.set(fp[0],-.05+sin(t*1.7)*.1,fp[2]);B.shark.scale.setScalar(1.7);B.shark.rotation.y=-fa+(cos(t*.35)>0?PI:0);if(!B.lt||t>B.lt){B.lt=t+rr(3,5);if(state==='sea'){SK.fl.value=.55;tw(.5,k=>SK.fl.value=.55*(1-k),E.l);nz(2.2,.22,300,60,.5,'lowpass',.1)}}}
  if(scene==='sand'){if(D.dirty){D.geo.computeVertexNormals();D.dirty=false}D.t0??=t;const x=(((t-D.t0)*3.4)%60)-9;D.worm.position.set(x,-.2+sin(t*2)*.12,-19);if(R()<dt*30)spark(x+4.5,1.3,-19,3,[0xffb870,0xd9803a],2.4,1.2,2);if(state==='busy'&&D.cov>.8&&R()<dt*40){D.stick.getWorldPosition(_v);spark(_v.x+rr(-.8,.8),_v.y,_v.z,1,[0xffc766],.8,1,0)}}
  if(scene==='hall'){let b=beat();if(finT>=0){finT=finC&&AC.state==='running'?AC.currentTime-finC:finT+dt;b=finT/BEAT;while(finStep<FIN.length&&b>=FIN[finStep][0])FIN[finStep++][1]();if(state==='end'&&b>58)O.rest=clamp((b-58)/5)}if(U.boom.value>0)U.boom.value+=dt;
    play(O.rest?b*(1-O.rest*.0):b);if(O.open<1&&O.open>=0&&(state==='raise'||state==='busy')&&O.open===0)O.curtain(0);
    if(an&&AC.state==='running')an.getByteFrequencyData(fft);else for(let i=0;i<256;i++)fft[i]=O.all*(130+90*sin(b*PI+i*.3));
    const po=(finT>=0&&b<8)?b/8:1;let av=0;for(let i=0;i<O.pd.length;i++){const p=O.pd[i],v=fft[Math.min(200,p.b)]/255;p.e+=((v*v*2.2)-p.e)*Math.min(1,dt*(v*v*2.2>p.e?22:6));const e=p.e*O.all*po;_m.compose(_v.set(p.x,4.4,p.z),_q.identity(),_s.set(1,p.h*(1+e*.09),1));O.pipes.setMatrixAt(i,_m);_c.setRGB(.36+e*1.1,.23+e*.68,.09+e*.22).multiplyScalar(.18+.95*O.all);_c.r=Math.min(_c.r,.97);_c.g=Math.min(_c.g,.72);_c.b=Math.min(_c.b,.34);av+=e;O.pipes.setColorAt(i,_c);_s.set(1,1,1);_m.compose(_v.set(p.x,5.15,p.z+.135),_q,_s);O.mouth.setMatrixAt(i,_m);_c.setRGB(.05+e*3.4,.02+e*1.7,.01+e*.5);O.mouth.setColorAt(i,_c)}O.pipes.material.emissive.setRGB(1,.55,.16).multiplyScalar(Math.min(.3,av/O.pd.length*.4));O.pipes.instanceMatrix.needsUpdate=O.mouth.instanceMatrix.needsUpdate=O.pipes.instanceColor.needsUpdate=O.mouth.instanceColor.needsUpdate=true;
    const bi=Math.floor(b*2),pw=.12+O.all*.75+(finT>=0&&b>8?.6:0);for(let i=0;i<O.bl.length;i++){const h=(O.bl[i][3]-bi)%4===0?1:.28,k=h*pw*1.5;_c.setRGB(k,k*.66,k*.26);O.bulb.setColorAt(i,_c)}O.bulb.instanceColor.needsUpdate=true;O.edge.emissiveIntensity=.1+O.all*(.8+.6*Math.exp(-((b%1+1)%1)*5));
    if(W.visible)wandStep(dt);
    if(state==='conduct'){energy=Math.max(0,energy-dt*.012);const k=clamp(energy);$('gauge').firstElementChild.style.transform=`scaleX(${k})`;C.shake=k*.03;O.beam=1+k*.8;for(const s of O.sec)s.hit=Math.max(s.hit||0,k*.5);if(out&&!muted)out.gain.value=.8+k*.25;if(R()<k*dt*14)spark(rr(-3.5,3.5),rr(1,6),rr(-5,0),14,[0xffc766,0xffffff],3,1.1,.5);if(energy>=1){if(out&&!muted)out.gain.value=1;C.shake=0;finale()}}
    if(state==='wake'){const s=O.sec[awake];mkp.copy(s.c);mkp.y+=.35;mkp.project(cam);mkp.x=(mkp.x+1)/2*innerWidth;mkp.y=(1-mkp.y)/2*innerHeight;$('mk').style.transform=`translate(${mkp.x}px,${mkp.y}px)`}
    if(TK.visible){const k=TK.userData.k??0,h=Math.tan(cam.fov*PI/360)*3,w=h*cam.aspect,land=cam.aspect>1,sz=Math.min((land?w*.8:w*1.78)/1.42,h*(land?.86:1.0)/1.16);TK.position.set(0,h*(land?.42:.36),-3);TK.scale.setScalar(1);halo.material.uniforms.t.value=t;TK.children.forEach(g=>{if(!g.userData||g.userData.i===undefined)return;const i=g.userData.i,s=i?1:-1;g.scale.setScalar(Math.max(.001,sz*k));g.position.set(s*sz*.355*k,sin(t*1.2+i)*.025,(1-k)*-3);g.rotation.set(sin(t*.9+i)*.07,s*-.1+sin(t*.7+i*2)*.16+(1-k)*s*PI*5,s*-.045)})}
  }else if(W.visible)W.visible=rib.visible=false;
  cam.rotateZ(C.roll);
  for(let i=0;i<NS;i++){const o=sv[i];if(o.l<=0){scol[i*3]=scol[i*3+1]=scol[i*3+2]=0;continue}o.l-=dt;o.v.y-=o.g*dt;o.v.multiplyScalar(1-1.1*dt);sp[i*3]+=o.v.x*dt;sp[i*3+1]+=o.v.y*dt;sp[i*3+2]+=o.v.z*dt;const k=Math.max(0,o.l/o.m);scol[i*3]=o.c.r*k*1.4;scol[i*3+1]=o.c.g*k*1.4;scol[i*3+2]=o.c.b*k*1.4}sg.attributes.position.needsUpdate=sg.attributes.color.needsUpdate=true;
}
let last=0,ft=0,fn=0;
const draw=()=>{if(Q<3)comp.render();else rd.render(sc,cam)};
function loop(ms){requestAnimationFrame(loop);if(document.hidden){last=ms;return}const raw=(ms-last)/1000;last=ms;step(Math.min(.05,raw||.016));draw();
  if(raw>0&&raw<.5){ft+=raw;if(++fn>=50){const a=ft/fn;ft=fn=0;if(a>.026&&Q<3){Q++;PR=[2,1.5,1.1,1][Q];PR=Math.min(PR,devicePixelRatio);size()}}}}
addEventListener('resize',size);
async function boot(){mkAC();size();try{await Promise.race([document.fonts.load('100px Gloock','Dada et Laurence'),new Promise(r=>setTimeout(r,3000))])}catch(e){}
  mkTickets();cover();
  const first=FILES.slice(0,4).map(load);Promise.all(first).then(()=>{$('go').disabled=false;$('go').textContent='Commencer';FILES.slice(4).reduce((p,n)=>p.then(()=>load(n)),Promise.resolve())});
  if(TEST){PR=1;Q=0;size();const ts=async(s,h=1/20)=>{for(let i=0;i<s/h;i++){step(h);for(let k=0;k<6;k++)await 0}};window.__s={step:ts,draw,get:()=>({state,scene,loaded,fin:finT.toFixed(2),calls:rd.info.render.calls,tris:rd.info.render.triangles,cov:D.cov,yaw:B.yaw,e:energy}),drag:async(pts,s=.05)=>{const q=(n,x,y)=>dispatchEvent(new PointerEvent(n,{clientX:x,clientY:y,bubbles:true}));const f=pts.map(p=>[p[0]*innerWidth,p[1]*innerHeight]);document.body.dispatchEvent(new PointerEvent('pointerdown',{clientX:f[0][0],clientY:f[0][1],bubbles:true}));for(let i=1;i<f.length;i++)for(let k=1;k<=6;k++){document.body.dispatchEvent(new PointerEvent('pointermove',{clientX:mix(f[i-1][0],f[i][0],k/6),clientY:mix(f[i-1][1],f[i][1],k/6),bubbles:true}));await ts(s)}document.body.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}))},mk:()=>[mkp.x/innerWidth,mkp.y/innerHeight],go:()=>{s1()},B,H}}
  else requestAnimationFrame(loop)}
boot();
