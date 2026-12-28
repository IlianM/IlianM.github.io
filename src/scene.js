import * as T from 'three';
import {makeBike,studio} from './bike.js';
const PI=Math.PI,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};

export async function start(S,cv,load=()=>{}){
  const {I,NP,P,calm}=S;
  const coarse=matchMedia('(pointer:coarse)').matches,low=(navigator.deviceMemory||8)<3;
  const R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'high-performance'});
  R.toneMapping=T.ACESFilmicToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;
  try{await Promise.race([document.fonts.load('italic 800 40px BC','ILIAN27'),new Promise(r=>setTimeout(r,2500))])}catch(e){}
  const sc=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.05,160);sc.environment=studio(R);
  await new Promise(r=>setTimeout(r,0));const B=makeBike({low,tex:Math.min(R.capabilities.maxTextureSize,low?1536:coarse?3072:4096),simple:low}),root=B.root;sc.add(root);
  const tilt=new T.Group();sc.add(tilt);tilt.add(root);// inclinaison en virage

  /* lumières */
  const key=new T.DirectionalLight(0xffffff,2.2);key.castShadow=true;key.shadow.mapSize.setScalar(low?1024:coarse?2048:4096);key.shadow.radius=2.4;Object.assign(key.shadow.camera,{left:-1.7,right:1.7,top:1.9,bottom:-1.7,near:.5,far:12});key.shadow.bias=-.0006;key.shadow.normalBias=.014;sc.add(key,key.target);
  const rimA=new T.DirectionalLight(0xffffff,0),rimB=new T.DirectionalLight(0xff3040,0);sc.add(rimA,rimB,rimA.target,rimB.target);
  const floor=new T.Mesh(new T.PlaneGeometry(9,9),new T.ShadowMaterial({opacity:.32}));floor.rotation.x=-PI/2;floor.receiveShadow=true;sc.add(floor);

  /* faisceau du phare */
  const beam=new T.Group();root.add(beam);const bm=new T.ShaderMaterial({transparent:true,premultipliedAlpha:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{o:{value:0}},vertexShader:'varying float d;varying vec3 n,v;void main(){d=uv.y;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);v=normalize(-q.xyz);gl_Position=projectionMatrix*q;}',fragmentShader:'varying float d;varying vec3 n,v;uniform float o;void main(){float f=pow(abs(dot(normalize(n),normalize(v))),1.6);float a=f*pow(d,2.4)*o;a=max(0.,a+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)*.012*step(.002,a));gl_FragColor=vec4(vec3(1.,.93,.76)*a,0.);}'});
  for(const s of[-1,1]){const g=new T.ConeGeometry(1.15,5.2,40,1,true);g.translate(0,-2.6,0);const c=new T.Mesh(g,bm);c.position.set(.79,.775,s*.095);c.rotation.z=PI/2-.03;c.rotation.y=-s*.05;c.renderOrder=5;beam.add(c)}
  const dot=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,248,230,1)');g.addColorStop(.12,'rgba(255,240,205,.75)');g.addColorStop(.4,'rgba(255,225,170,.16)');g.addColorStop(1,'rgba(255,220,160,0)');x.fillStyle=g;x.fillRect(0,0,128,128);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t})();
  const mini=[-1,1].map(s=>{const q=new T.Sprite(new T.SpriteMaterial({map:dot,blending:T.AdditiveBlending,transparent:true,depthWrite:false,depthTest:false,opacity:0})),h=B.info.phares.home;q.position.set(.81-h.x,.785-h.y,s*.10);q.scale.setScalar(.34);B.parts.phares.add(q);return q});
  const flares=[-1,1].map(s=>{const q=new T.Sprite(new T.SpriteMaterial({map:dot,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:0}));q.position.set(.82,.785,s*.10);q.scale.setScalar(.55);beam.add(q);return q});

  /* circuit : ruban, vibreurs, portiques */
  const track=new T.Group();sc.add(track);
  const curve=new T.CatmullRomCurve3([[0,0],[7,0],[14,-.6],[20,-4],[21.5,-10],[17,-15],[9.5,-17],[4.5,-22],[6,-29],[13,-32.5],[22,-31],[29,-26],[37,-24],[46,-25],[55,-25],[78,-25]].map(([x,z])=>V(x,0,z)),false,'centripetal');curve.arcLengthDivisions=8000;const LEN=curve.getLength();
  const N=1200,W=2.5,fr=[];for(let i=0;i<=N;i++){const u=i/N,p=curve.getPointAt(u),d=curve.getTangentAt(u);fr.push({p,d,n:V(-d.z,0,d.x)})}
  for(let i=0;i<=N;i++){const a=fr[Math.max(0,i-12)].d,b=fr[Math.min(N,i+12)].d;fr[i].k=(a.x*b.z-a.z*b.x)/(LEN/N*(Math.min(N,i+12)-Math.max(0,i-12)))}
  const ribbon=(z0,z1,y,col,skip)=>{const pos=[],c=[],q=new T.Color();for(let i=0;i<N;i++){if(skip?.(i))continue;q.set(typeof col==='function'?col(i):col);const A=fr[i],D=fr[i+1],pt=(f,z)=>[f.p.x+f.n.x*z,y,f.p.z+f.n.z*z];const a=pt(A,z0),b=pt(A,z1),e=pt(D,z0),f=pt(D,z1);pos.push(...a,...b,...e,...b,...f,...e);for(let k=0;k<6;k++)c.push(q.r,q.g,q.b)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('normal',new T.Float32BufferAttribute(pos.map((_,i)=>i%3===1?1:0),3));const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.92,envMapIntensity:.55}));m.receiveShadow=true;track.add(m);return m};
  ribbon(-W,W,-.004,0x24272e);ribbon(-W+.10,-W+.22,.001,0xffffff);ribbon(W-.22,W-.10,.001,0xffffff);ribbon(-.05,.05,.001,0xd2001a,i=>i%18>8);
  for(const s of[-1,1])ribbon(s>0?W:-W-.55,s>0?W+.55:-W,.006,i=>Math.floor(i/6)%2?0xffffff:0xd2001a,i=>Math.abs(fr[i].k)<.055);
  {const pos=[],c=[],g=new T.BufferGeometry();const chk=(u0,n,cs=.42)=>{const f=fr[Math.round(u0*N)];for(let a=0;a<n;a++)for(let b=0;b<12;b++){const x=a*cs,z=-W+b*(2*W/12),w=2*W/12,o=(a+b)%2?1:.02,p=(i,j)=>[f.p.x+f.d.x*(x+i*cs)+f.n.x*(z+j*w),.003,f.p.z+f.d.z*(x+i*cs)+f.n.z*(z+j*w)];pos.push(...p(0,0),...p(0,1),...p(1,0),...p(0,1),...p(1,1),...p(1,0));for(let k=0;k<6;k++)c.push(o,o,o)}};chk(.895,5);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.8}));m.receiveShadow=true;track.add(m)}
  const sign=(t,bg,fg,chk)=>{const c=document.createElement('canvas');c.width=1024;c.height=200;const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,1024,200);if(chk){for(let i=0;i<21;i++)for(let j=0;j<4;j++){x.fillStyle=(i+j)%2?'#fff':'#111318';x.fillRect(i*50,j*50,50,50)}x.fillStyle=bg;x.fillRect(300,0,424,200)}else{x.fillStyle='#fff';for(const s of[0,1]){x.save();x.translate(s?1024:0,0);x.scale(s?-1:1,1);x.beginPath();x.moveTo(0,0);x.lineTo(150,0);x.lineTo(70,200);x.lineTo(0,200);x.fill();x.restore()}}x.font='italic 800 190px BC,"Arial Narrow",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle=fg;x.fillText(t,512,108);const q=new T.CanvasTexture(c);q.colorSpace=T.SRGBColorSpace;q.anisotropy=8;return q};
  const gantries=[],GU=[.15,.36,.575,.77],post=new T.MeshStandardMaterial({color:0xe6e8ec,roughness:.4,metalness:.3});
  [['2022','#d2001a','#fff'],['2024','#d2001a','#fff'],['2025','#d2001a','#fff'],['2027','#d2001a','#fff'],['27','#d2001a','#fff',1]].forEach(([t,b,f,c],i)=>{const u=c?.895:GU[i],q=fr[Math.round(u*N)],g=new T.Group();g.position.copy(q.p);g.rotation.y=Math.atan2(-q.d.z,q.d.x);const mt=new T.MeshBasicMaterial({map:sign(t,b,f,c),toneMapped:false}),pan=new T.Mesh(new T.BoxGeometry(.14,1.12,5.7),[mt,mt,post,post,post,post]);pan.position.y=3.3;pan.castShadow=true;g.add(pan);for(const s of[-1,1]){const p=new T.Mesh(new T.BoxGeometry(.14,3.85,.14),post);p.position.set(0,1.925,s*2.85);g.add(p)}const own=new Map();g.traverse(o=>{if(!o.isMesh)return;const cl=m=>{if(!own.has(m)){const n=m.clone();n.transparent=true;own.set(m,n)}return own.get(m)};o.material=Array.isArray(o.material)?o.material.map(cl):cl(o.material)});gantries.push({g,mats:[...own.values()]});track.add(g)});

  // position continue sur la piste : aucune marche entre deux points de mesure
  // années peintes sur le goudron, à plat, sous chaque portique (le texte se lit dans le sens de la course)
  const yearMat=new T.MeshStandardMaterial({transparent:true,depthWrite:false,roughness:.9,polygonOffset:true,polygonOffsetFactor:-4});
  ['2022','2024','2025','2027'].forEach((t,i)=>{const c=document.createElement('canvas');c.width=1024;c.height=200;const x=c.getContext('2d');x.font='italic 800 170px BC,"Arial Narrow",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle='rgba(255,255,255,.85)';x.fillText(t,512,104);const q=new T.CanvasTexture(c);q.colorSpace=T.SRGBColorSpace;q.anisotropy=8;
    const f=fr[Math.round(GU[i]*N)],g=new T.Group();g.position.copy(f.p);g.rotation.y=Math.atan2(-f.d.z,f.d.x);const m=new T.Mesh(new T.PlaneGeometry(3.2,.64),yearMat.clone());m.material.map=q;m.rotation.x=-PI/2;m.position.y=.007;g.add(m);track.add(g)});
  const mkq=()=>({p:V(),d:V(),k:0}),cq=mkq(),aq=mkq(),bq=mkq(),ahead2=V();const along=(u,o=cq)=>{const f=clamp(u)*N,i=Math.min(N-1,Math.floor(f)),a=fr[i],b=fr[i+1],k=f-i;o.p.lerpVectors(a.p,b.p,k);o.d.lerpVectors(a.d,b.d,k).normalize();o.k=mix(a.k,b.k,k);return o};

  /* poses des pièces */
  const names=Object.keys(B.parts),EX={carenage:[.02,.10,.62],phares:[.62,.16,0],roues:[0,-.34,0],cadre:[-.06,.02,0],moteur:[.10,-.12,0],reservoir:[-.04,.52,0],selle:[-.42,.36,0],echap:[-.46,-.16,.30]};
  const ORD=names.map(n=>P.map((p,i)=>p.piece===n?i:-1).filter(i=>i>=0));
  const spin={carenage:.6,phares:1.22,roues:.62,cadre:.5,moteur:.75,reservoir:.7,echap:.5,selle:.6};
  let vw=1,vh=1,port=false,KEYS={};
  const PH=2; // hauteur visible pendant les fiches
  const pose=(p,s,ry=0,rx=0)=>({p,s,ry,rx});
  function layout(){const a=cam.aspect;port=a<1;const h=PH,w=h*a;KEYS={};
    names.forEach((n,k)=>{const f=B.info[n],A=pose(f.home.clone(),1),ex=EX[n].slice();if(port){ex[0]*=.55;ex[1]*=1.25}const E=pose(f.home.clone().add(V(...ex)),1);if(n==='carenage')E.p.z=f.home.z;
      const F=i=>{const alt=i%2,rr=port?Math.min(w*.44/f.r,h*.235/f.r):Math.min(w*.205/f.r,h*.46/f.r);return pose(V(port?0:(alt?1:-1)*w*.312,(port?h*.255:0)+.5,0),rr,alt?-(PI-spin[n]):-spin[n],port?.12:.10)};
      const off=(q,y)=>pose(q.p.clone().add(V(0,y,0)),q.s*.75,q.ry+(y>0?2.2:-2.2),q.rx+(y>0?.8:-.8));
      const hd=I.dem+S.hold(I.dem),L=[[0,A],[I.dem-.30,A],[I.dem+S.hold(I.dem)*.42,E],[hd+.02,E]],mine=ORD[k];let first=true;
      for(const i of mine){const j=I.pro+i,q=F(i),g=S.hold(j-1),h2=S.hold(j);if(!first||i>0){if(first)L.push([I.pro-.08,off(q,-h*1.15)]);L.push([j-1+g,off(q,-h*1.15)])}L.push([j-.04,q],[j+h2,q]);if(i<NP-1)L.push([j+1,off(q,h*1.15)]);first=false}
      if(!mine.length)L.push([I.pro-.08,pose(f.home.clone().add(V(0,-h*1.2,0)),.6)]);
      const last=L.at(-1);const gl=I.cir-1+S.hold(I.cir-1);if(last[0]<gl)L.push([gl,last[1]]);L.push([I.cir-.02,A]);KEYS[n]=L})}
  const tmp=pose(V(),1);
  const at=(L,s)=>{let i=0;while(i<L.length-1&&s>=L[i+1][0])i++;const [a,A]=L[i],[b,Q]=L[Math.min(L.length-1,i+1)],k=b>a?ss(a,b,s):0;tmp.p.lerpVectors(A.p,Q.p,k);tmp.s=mix(A.s,Q.s,k);tmp.ry=mix(A.ry,Q.ry,k);tmp.rx=mix(A.rx,Q.rx,k);tmp.focus=(A.s!==1?1-k:0)+(Q.s!==1?k:0);return tmp};

  /* caméra : azimut, élévation, largeur et hauteur à faire tenir, cible, décalage écran */
  const D=PI/180;let CK=[];
  function camKeys(){const h1=S.hold(1),h2=S.hold(2);CK=port?[
    [0,[138,3,1.95,1.5,.0,.56,0,0,.19]],[.5,[92,4,1.6,1.5,0,.56,0,0,.14]],[1,[-24,3,2.3,1.5,0,.55,0,0,.04]],[1+h1,[24,6,2.3,1.5,0,.55,0,0,.04]],[2,[30,12,2.8,2.35,0,.55,0,0,-.05]],[2+h2,[44,16,2.95,2.8,0,.60,0,0,-.06]]]:[
    [0,[142,2,3.2,1.6,.05,.52,0,.22,.0]],[.5,[92,4,2.4,1.6,0,.54,0,.08,0]],[1,[-22,2,3.3,2.15,0,.50,0,.0,-.045]],[1+h1,[24,5,3.3,2.15,0,.50,0,.0,-.045]],[2,[30,12,3.85,2.68,0,.56,0,.12,-.05]],[2+h2,[42,14,4.1,3.0,0,.56,0,.155,-.05]]];
    CK.push([I.pro-.03,[0,0,.1,PH,0,.5,0,0,0]],[I.cir-1+S.hold(I.cir-1),[0,0,.1,PH,0,.5,0,0,0]])}
  const ck=s=>{let i=0;while(i<CK.length-1&&s>=CK[i+1][0])i++;const [a,A]=CK[i],[b,Q]=CK[Math.min(CK.length-1,i+1)],k=b>a?ss(a,b,s):0;return A.map((v,j)=>mix(v,Q[j],k))};
  const tan=()=>Math.tan(15*D),dist=(w,h)=>Math.max(h/2/tan(),w/2/tan()/cam.aspect);
  function camState(s,time){const [az,el,w,h,x,y,z,sx,sy]=ck(s),d=dist(w,h),a=az*D,e=el*D;return{p:V(x+Math.sin(a)*Math.cos(e)*d,y+Math.sin(e)*d,z+Math.cos(a)*Math.cos(e)*d),t:V(x,y,z),sx,sy}}

  // finesse du rendu : on part haut, on ne baisse que si l'appareil ne suit pas, on remonte dès qu'il peut
  const dpr=devicePixelRatio||1,LV=dpr<1.5?[1,1.25,1.5,1.75,2]:dpr<2.5?[1.4,1.7,2,2.3,2.6]:[1.7,2,2.3,2.6,3];
  let lv=low?0:dpr<1.5?2:3,probe=0,cap=LV.length-1,PRc=LV[lv];const fit=()=>{const px=cv.clientWidth*cv.clientHeight;while(lv>0&&px*LV[lv]**2>9.5e6)lv--;PRc=LV[lv]};
  const setLv=v=>{lv=v;fit();R.setPixelRatio(PRc);R.setSize(vw,vh,false)};let win=[],good=0,bad=0,before=0,locked=false,settle=0;
  function adapt(raw){if(raw>.25||document.hidden)return;if(settle>0){settle-=raw;return}win.push(raw);if(win.length<45)return;const a=win.sort((x,y)=>x-y)[Math.floor(win.length*.6)];win=[];
    if(before){if(a<before*.88){before=0;probe=0}else if(probe<2&&lv>0){probe++;setLv(lv-1);cap=lv;settle=.4}else{locked=true;setLv(Math.min(LV.length-1,lv+probe));before=0}return}// baisser n'a rien changé : la 3D n'est pas en cause
    if(a>.0225){good=0;if(++bad>=2&&lv>0&&!locked){bad=0;before=a;probe=1;cap=lv-1;setLv(lv-1);settle=.4}}
    else{bad=0;if(a<.0185&&++good>=3&&lv<cap){good=0;setLv(lv+1);settle=.4}}}
  S.pr=()=>PRc;
  function resize(){vw=cv.clientWidth;vh=cv.clientHeight;fit();R.setPixelRatio(PRc);R.setSize(vw,vh,false);cam.aspect=vw/vh;cam.updateProjectionMatrix();layout();camKeys()}
  S.relayout=resize;resize();

  const ptr={x:0,y:0,sx:0,sy:0};if(!coarse)addEventListener('pointermove',e=>{ptr.x=e.clientX/innerWidth*2-1;ptr.y=e.clientY/innerHeight*2-1},{passive:true});
  // toucher une pièce
  const rc=new T.Raycaster(),nd=new T.Vector2();let hot=null;const pick=e=>{if(S.s<I.dem+S.hold(I.dem)*.35||S.s>I.dem+S.hold(I.dem)+.05)return null;nd.set(e.clientX/vw*2-1,1-e.clientY/vh*2);rc.setFromCamera(nd,cam);const h=rc.intersectObjects(names.map(n=>B.parts[n]),true)[0];if(!h)return null;let o=h.object;while(o&&!B.parts[o.name])o=o.parent;return o?.name};
  document.getElementById('demontage')?.addEventListener('click',e=>{if(e.target.closest('a'))return;const n=pick(e);S.tags.find(a=>a.dataset.pc===n)?.click()});
  if(!coarse){let q=0;document.getElementById('demontage')?.addEventListener('pointermove',e=>{const t=performance.now();if(t-q<70)return;q=t;hot=e.target.closest('a')?.dataset.pc||pick(e);document.getElementById('demontage').style.cursor=hot?'pointer':'';S.tags.forEach(a=>a.classList.toggle('hot',a.dataset.pc===hot))})}

  const vv=V(),up=V(0,1,0);let last=performance.now(),dist0=0,cutK=0,ft=0,fn=0,lean=0;const cp=V(),ct=V();
  function frame(now,force){const raw=(now-last)/1000||.016,dt=Math.min(.05,raw);last=now;if(!force)adapt(raw);const t=now/1000,s=S.sm;
    if(S.ign<2)S.ign=calm?2:S.t0?clamp((now-S.t0)/1300,0,2):0;
    cutK+=((S.cut?1:0)-cutK)*(1-Math.exp(-dt*6));
    /* pièces */
    const hd=I.dem+S.hold(I.dem),ek=ss(I.dem-.25,I.dem+S.hold(I.dem)*.42,s)*(1-ss(hd+.02,I.pro-.05,s));
    names.forEach((n,k)=>{const g=B.parts[n],q=at(KEYS[n],s),idle=calm?0:q.focus*t*.28;g.position.copy(q.p);if(ek>0&&!calm)g.position.y+=Math.sin(t*.9+k*1.7)*.012*ek;g.scale.setScalar(q.s*(hot===n&&ek>.5?1.045:1));g.rotation.set(q.rx,q.ry+idle%(2*PI)*1,0,'XYZ');if(q.focus>.99&&!calm)g.rotation.y=q.ry+Math.sin(t*.35+k)*.55;else if(!calm)g.rotation.y=q.ry+Math.sin(t*.35+k)*.55*clamp(q.focus);
      g.visible=q.p.y>-2.4&&q.p.y<3.4;
      if(n==='roues'){const k2=clamp(q.focus),a=B.wheels[0].userData.b??=B.wheels[0].position.clone();B.wheels[0].position.set(a.x-.62*k2,a.y,a.z+.16*k2);g.scale.multiplyScalar(1+(port?.02:.04)*k2)}
      for(const o of g.children)if(o.userData.side){const z=o.userData.side*ek*(port?.50:.60);o.position.z=o.userData.z0??(o.userData.z0=o.position.z);o.position.z=o.userData.z0+z}});
    /* circuit */
    const ch=S.hold(I.cir),cu=clamp((s-I.cir)/ch),onT=s>I.cir-.62*(1-S.hold(I.cir-1));track.visible=onT;let u=0;
    if(onT){u=mix(0,.955,cu*.86+.14*cu*cu);const q=along(u);tilt.position.copy(q.p);tilt.rotation.y=Math.atan2(-q.d.z,q.d.x);const L=-clamp(q.k*4.6,-.62,.62)*ss(0,.05,cu)*(1-ss(.93,1,cu));lean+=(L-lean)*(1-Math.exp(-dt*6));root.rotation.x=-lean;const D1=u*LEN;for(const w of B.wheels)w.rotation.z=-D1/.30;dist0=D1}
    else{tilt.position.set(0,0,0);tilt.rotation.y=0;root.rotation.x=0;lean=0;if(!calm&&ek<=.01&&s<2)for(const w of B.wheels)w.rotation.z-=dt*0;const wf=clamp(ek);for(const w of B.wheels)w.rotation.z-=dt*(wf*.6)*(calm?0:1)}
    /* caméra */
    const c=camState(s,t);let sx=c.sx,sy=c.sy;cp.copy(c.p);ct.copy(c.t);
    if(onT){const ci=ss(I.cir-(1-S.hold(I.cir-1)),I.cir,s),fwd=V(1,0,0).applyAxisAngle(up,tilt.rotation.y),side=V(0,0,1).applyAxisAngle(up,tilt.rotation.y);const ahead=along(Math.min(1,u+1.95/LEN),aq).p,trail=along(Math.max(0,u-1.2/LEN),bq);fwd.set(trail.d.x,0,trail.d.z).lerp(ahead2.set(ahead.x-tilt.position.x,0,ahead.z-tilt.position.z).normalize(),.5).normalize();side.set(-fwd.z,0,fwd.x);const wide=1+Math.sin(cu*PI)*.08;
      const chase=tilt.position.clone().addScaledVector(fwd,(port?-5.1:-3.75)*wide).addScaledVector(side,.75).add(V(0,(port?2.15:1.5)*wide,0)),look=tilt.position.clone().lerp(ahead,.6).add(V(0,port?.3:.55,0));
      cp.lerp(chase,ci);ct.lerp(look,ci);if(!port)sx=.15*ci;sy=mix(sy,port?.07:.04,ci);const fi=ss(I.cir+ch*.985,I.fin+.05,s);if(fi>0){const d=dist(port?2.0:3.0,port?2.2:1.7),a=(port?138:144)*D,q=V(Math.sin(a)*d,.10*d+.25,Math.cos(a)*d).applyAxisAngle(up,tilt.rotation.y).add(tilt.position);cp.lerp(q,fi);ct.lerp(tilt.position.clone().add(V(0,.55,0)),fi);sx=mix(sx,port?0:.23,fi);sy=mix(sy,port?-.14:-.05,fi)}}
    ptr.sx+=(ptr.x-ptr.sx)*(1-Math.exp(-dt*3));ptr.sy+=(ptr.y-ptr.sy)*(1-Math.exp(-dt*3));
    if(!calm){vv.subVectors(cp,ct);const r=vv.length(),px=ptr.sx*.06,py=-ptr.sy*.035;vv.applyAxisAngle(up,-px);vv.y+=py*r;cp.copy(ct).add(vv);if(s<1)cp.y+=Math.sin(t*.5)*.012}
    /* vibration du moteur et à-coup de boîte */
    const vr=calm?0:S.run*mix(1,.55,S.rpmN),f1=mix(62,118,S.rpmN);root.position.y=vr*Math.sin(t*f1)*.0021;root.position.z=vr*Math.sin(t*f1*1.31)*.0014;root.rotation.z=calm?0:vr*Math.sin(t*f1*.83)*.0011-S.kick*(onT?.16:.10);root.position.x=S.kick*(onT?.55:.16);if(S.run>.01&&!calm)for(const n of names){const g=B.parts[n],m=n==='echap'?1.9:n==='selle'?1.5:n==='carenage'?1.25:.8;g.position.y+=vr*Math.sin(t*f1*1.13+n.length)*.0016*m}
    vv.subVectors(cp,ct);cp.addScaledVector(vv,S.kick*(onT?.10:.05));if(!calm){cp.y+=vr*Math.sin(t*f1*.9)*.0008*vv.length()}
    const fv=30+Math.abs(S.kick)*(onT?7:3);if(Math.abs(fv-cam.fov)>.01){cam.fov=fv;cam.updateProjectionMatrix()}
    cam.position.copy(cp);if(cam.position.y<.06&&(s<3||onT))cam.position.y=.06;cam.lookAt(ct);
    if(onT)for(const {g,mats} of gantries){const o=ss(7,13,Math.hypot(cam.position.x-g.position.x,cam.position.z-g.position.z));g.visible=o>.01;for(const m of mats){m.opacity=o;m.depthWrite=o>.98}}cam.setViewOffset(vw,vh,-sx*vw,sy*vh,vw,vh);
    /* lumière */
    const ig=S.ign,fl=calm?1:ig<.25?0:ig<.33?.8:ig<.42?.1:ig<.5?.9:ig<.56?.25:1,night=1-ss(.35,.95,s),end=ss(I.cir+ch*.98,I.fin+.02,s),dark=Math.max(night,end),on=fl*(1-cutK*end),pw=Math.max(night*on,end*on);
    sc.environmentIntensity=mix(1.25,mix(.012,.30,on),dark);key.intensity=mix(2.6,0,dark);
    rimA.intensity=dark*mix(.35,2.6,on);rimB.intensity=dark*mix(.12,1.5,on);
    const o=tilt.position,rot=tilt.rotation.y,pl=(L,x,y,z)=>{L.position.set(x,y,z).applyAxisAngle(up,rot).add(o);L.target.position.copy(o).y+=.5};pl(key,1.5,4.6,2.6);pl(rimA,-2.6,3.4,2.4);pl(rimB,-3.2,1.5,-1.2);
    bm.uniforms.o.value=pw*(port?.30:.15);flares.forEach(f=>f.material.opacity=pw);const kp=KEYS.phares.length&&P[ORD[names.indexOf('phares')][0]]?at(KEYS.phares,s).focus:0;mini.forEach((f,i)=>{f.material.opacity=kp*(calm?.8:.72+.16*Math.sin(t*2.1+i))});beam.visible=pw>.01&&ek<=.001;B.mat.lens.emissiveIntensity=mix(.55,3.2,pw)*(1-cutK*end)+(s>I.pro&&s<I.cir?.8:0);B.mat.tail.emissiveIntensity=.7+pw*2.5;
    const flo=s<I.pro-.4||onT?1:0;floor.visible=flo>0&&(!onT);floor.material.opacity=.32*(1-ss(I.dem-.25,I.dem+.12,s))*(1-dark*.7)*(1-ss(hd,hd+.12,s));
    key.castShadow=dark<.98;
    R.render(sc,cam);
    /* étiquettes du démontage */
    if(ek>.2){const boxes=[];S.tags.forEach(a=>{const g=B.parts[a.dataset.pc];if(!g)return;vv.copy(g.position);const inf=B.info[a.dataset.pc];if(a.dataset.pc==='carenage')vv.z+=.55,vv.y-=.12;if(a.dataset.pc==='roues')vv.x+=.69;if(a.dataset.pc==='echap')vv.x-=.30,vv.y+=.05;vv.project(cam);const w=a.offsetWidth,h=a.offsetHeight;let x=clamp((vv.x+1)/2*vw-w/2,8,vw-w-8),y=(1-vv.y)/2*vh-h/2;for(let k=0;k<12;k++){const q=boxes.find(b=>x<b[0]+b[2]+6&&x+w+6>b[0]&&y<b[1]+b[3]+6&&y+h+6>b[1]);if(!q)break;y=q[1]+q[3]+7}boxes.push([x,y,w,h]);a.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`})}
  }
  S.info=()=>({tris:R.info.render.triangles,calls:R.info.render.calls,s:S.sm});S.frame=frame;S.cam=cam;S.bike=tilt;
  load(.82);await new Promise(r=>setTimeout(r,30));if(R.compileAsync)try{await R.compileAsync(sc,cam)}catch(e){}
  // premières images dessinées derrière le rideau : piste et ombres comprises, pour éviter tout accroc plus tard
  track.visible=true;R.render(sc,cam);frame(performance.now(),true);load(.94);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  if(location.hash==='#test'){window.__S=S;return}
  const loop=n=>{requestAnimationFrame(loop);if(!document.hidden)frame(n);else last=n};requestAnimationFrame(loop);
}
