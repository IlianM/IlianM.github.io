// Moto sportive originale, entièrement générée par le code : aucun fichier 3D à télécharger.
// Repère : x vers l'avant, y vers le haut, z vers la droite du pilote. Unités : mètres.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const V=(x,y,z)=>new T.Vector3(x,y,z),PI=Math.PI,sin=Math.sin,cos=Math.cos;
const mix=(a,b,k)=>a+(b-a)*k;

/* ---------- surfaces ---------- */
const cr=(p0,p1,p2,p3,t)=>.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t*t*t);
function spline(P,t){ // P : liste de points [x,y,z], t de 0 à 1
  const n=P.length-1,f=Math.min(n-1e-6,Math.max(0,t*n)),i=Math.floor(f),k=f-i,g=j=>j<0?P[0].map((v,a)=>2*v-P[1][a]):j>n?P[n].map((v,a)=>2*v-P[n-1][a]):P[j];
  const a=g(i-1),b=g(i),c=g(i+1),d=g(i+2);return [0,1,2].map(q=>cr(a[q],b[q],c[q],d[q],k));
}
// surface lisse passant par une grille de points ; rows[u][v]
const surface=rows=>(u,v)=>spline(rows.map(r=>spline(r,v)),u);
// station : profil à x constant, points [y,z]
const st=(x,...p)=>p.map(([y,z])=>[x,y,z]);

const W=2.3,H=1.35,X0=-1.16; // cadre de la livrée projetée de côté
function patch(f,{nu=26,nv=18,th=.006,quad=null,off=0,flip=false}={}){
  // quad : 4 coins [u,v] pour n'habiller qu'une partie de la surface
  const P=[],N=[],uvq=(a,b)=>{if(!quad)return[a,b];const [A,B,C,D]=quad;return[0,1].map(i=>mix(mix(A[i],B[i],a),mix(D[i],C[i],a),b))};
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const [u,v]=uvq(i/nu,j/nv),e=.004,p=f(u,v);
    const a=f(Math.min(1,u+e),v),a0=f(Math.max(0,u-e),v),b=f(u,Math.min(1,v+e)),b0=f(u,Math.max(0,v-e));
    const n=V(...a.map((q,k)=>q-a0[k])).cross(V(...b.map((q,k)=>q-b0[k])));if(n.lengthSq()<1e-16)n.set(0,1,0);n.normalize();if(flip)n.negate();
    if(Math.abs(p[2])<2e-4&&Math.abs(n.z)<.95){n.z=0;n.normalize()}
    P.push(V(...p).addScaledVector(n,off));N.push(n)}
  const pos=[],nor=[],uv=[],idx=[],w=nv+1,add=(p,n,ins)=>{pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);ins?uv.push(.008,.012):uv.push((p.x-X0)/W,p.y/H);return pos.length/3-1};
  const o=P.map((p,i)=>add(p,N[i])),q=P.map((p,i)=>add(p.clone().addScaledVector(N[i],-th),N[i].clone().negate(),1));
  const tri=(a,b,c)=>flip?idx.push(a,c,b):idx.push(a,b,c);
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*w+j,b=a+w;tri(o[a],o[b],o[a+1]);tri(o[b],o[b+1],o[a+1]);tri(q[a],q[a+1],q[b]);tri(q[b],q[a+1],q[b+1])}
  const edge=(L,inv)=>{for(let k=0;k<L.length-1;k++){const a=L[k],b=L[k+1],d=P[b].clone().sub(P[a]).normalize(),n=d.cross(N[a]).normalize();if(inv)n.negate();const s=[add(P[a],n),add(P[b],n),add(P[a].clone().addScaledVector(N[a],-th),n),add(P[b].clone().addScaledVector(N[b],-th),n)];const e1=P[b].clone().sub(P[a]),e2=N[a].clone().negate();e1.cross(e2).dot(n)>0?idx.push(s[0],s[1],s[2],s[1],s[3],s[2]):idx.push(s[0],s[2],s[1],s[1],s[2],s[3])}};
  const R=(n,g)=>Array.from({length:n+1},(_,k)=>g(k));const s=flip?1:0;
  edge(R(nu,k=>k*w),!s);edge(R(nu,k=>k*w+nv),!!s);edge(R(nv,k=>k),!!s);edge(R(nv,k=>nu*w+k),!s);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
  // les bords doivent pointer vers l'extérieur du panneau
  return g;
}
function mirror(g){const m=g.clone(),p=m.attributes.position,n=m.attributes.normal,i=m.index;for(let k=0;k<p.count;k++){p.setZ(k,-p.getZ(k));n.setZ(k,-n.getZ(k))}for(let k=0;k<i.count;k+=3){const a=i.getX(k);i.setX(k,i.getX(k+1));i.setX(k+1,a)}return m}

// tige : section elliptique/rectangulaire balayée le long d'une courbe
function sweep(pts,sec,{n=24,m=12,sq=2,cap=true,tension=.5}={}){
  const c=new T.CatmullRomCurve3(pts.map(p=>V(...p)),false,'catmullrom',tension),pos=[],idx=[],uv=[];const Z=V(0,0,1);
  for(let i=0;i<=n;i++){const t=i/n,p=c.getPoint(t),d=c.getTangent(t),a=V().crossVectors(d,Math.abs(d.z)>.93?V(0,1,0):Z).normalize(),b=V().crossVectors(a,d).normalize(),[w,h]=typeof sec==='function'?sec(t):sec;
    for(let j=0;j<=m;j++){const th=j/m*2*PI,x=cos(th),y=sin(th),k=1/Math.pow(Math.pow(Math.abs(x),sq)+Math.pow(Math.abs(y),sq),1/sq),q=p.clone().addScaledVector(a,x*k*h).addScaledVector(b,y*k*w);pos.push(q.x,q.y,q.z);uv.push(t,j/m)}}
  const w=m+1;for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*w+j,b=a+w;idx.push(a,b,a+1,b,b+1,a+1)}
  if(cap)for(const [i,s] of[[0,1],[n,0]]){const p=c.getPoint(i/n),k=pos.length/3;pos.push(p.x,p.y,p.z);uv.push(.5,.5);for(let j=0;j<=m;j++){const o=(i*w+j)*3;pos.push(pos[o],pos[o+1],pos[o+2]);uv.push(0,0)}for(let j=0;j<m;j++)s?idx.push(k,k+1+j,k+2+j):idx.push(k,k+2+j,k+1+j)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const N=g.attributes.normal;for(let i=0;i<=n;i++){const a=i*w,b=a+m,v=V(N.getX(a)+N.getX(b),N.getY(a)+N.getY(b),N.getZ(a)+N.getZ(b)).normalize();N.setXYZ(a,v.x,v.y,v.z);N.setXYZ(b,v.x,v.y,v.z)}
  return g}
const at=(g,p=[0,0,0],r=[0,0,0],s=1)=>g.applyMatrix4(new T.Matrix4().compose(V(...p),new T.Quaternion().setFromEuler(new T.Euler(...r)),typeof s==='number'?V(s,s,s):V(...s)));
const cylZ=(r,l,p,n=28,r2=r)=>at(new T.CylinderGeometry(r2,r,l,n),p,[PI/2,0,0]);
const cylX=(r,l,p,n=20)=>at(new T.CylinderGeometry(r,r,l,n),p,[0,0,PI/2]);
const lathe=(pts,n=64)=>{const g=new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),n);return at(g,[0,0,0],[PI/2,0,0])};
const plate=(P,d,bev=.004,holes=[],curve=20)=>{const s=new T.Shape(P.map(p=>new T.Vector2(...p)));for(const [x,y,r] of holes){const h=new T.Path();h.absarc(x,y,r,0,2*PI,true);s.holes.push(h)}const g=new T.ExtrudeGeometry(s,{depth:d-2*bev,bevelThickness:bev,bevelSize:bev,bevelOffset:-bev,bevelSegments:3,curveSegments:curve});g.translate(0,0,-d/2+bev);return g};
const fuse=L=>mergeGeometries(L.map(g=>{const q=g.index?g.toNonIndexed():g;for(const k of Object.keys(q.attributes))if(!['position','normal','uv'].includes(k))q.deleteAttribute(k);if(!q.attributes.uv)q.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(q.attributes.position.count*2),2));return q}));

/* ---------- livrée peinte par le code ---------- */
export const COL={red:'#d2001a',white:'#f4f5f7',blue:'#17389a',black:'#0d0e12'};
function livery(flip,size){const c=document.createElement('canvas');c.width=size;c.height=Math.round(size*H/W);const x=c.getContext('2d'),k=size/W;
  // repère du dessin : mètres, y vers le haut
  x.setTransform(k,0,0,-k,-X0*k,c.height);
  const poly=(col,...p)=>{x.fillStyle=col;x.beginPath();p.forEach((q,i)=>i?x.lineTo(...q):x.moveTo(...q));x.closePath();x.fill()};
  x.fillStyle=COL.red;x.fillRect(X0,0,W,H);x.fillStyle='#15161a';x.fillRect(X0,0,.06,.05);// envers des panneaux
  // bande basse du carénage : blanc, filet noir, bleu
  poly(COL.white,[.66,.60],[.44,.50],[.24,.30],[-.3,.165],[-.3,0],[.8,0]);
  poly(COL.blue,[.60,.40],[.40,.31],[.22,.20],[-.3,.095],[-.3,0],[.8,0]);
  poly(COL.black,[.67,.625],[.44,.522],[.235,.318],[-.3,.18],[-.3,.165],[.24,.30],[.44,.50],[.66,.60]);
  // tête de fourche
  poly(COL.white,[.90,.745],[.62,.80],[.30,.835],[.12,.79],[.12,.765],[.34,.795],[.62,.755]);
  poly(COL.blue,[.86,.735],[.62,.755],[.34,.795],[.12,.765],[.12,.745],[.34,.765],[.60,.725]);
  // réservoir
  poly(COL.white,[.40,.83],[.16,.80],[-.16,.70],[-.16,.67],[.16,.76],[.42,.80]);
  poly(COL.blue,[.40,.80],[.16,.76],[-.16,.67],[-.16,.64],[.16,.73],[.42,.77]);
  // coque arrière
  poly(COL.white,[-.10,.73],[-.45,.795],[-.80,.915],[-1.1,.985],[-1.1,.955],[-.80,.875],[-.45,.755],[-.10,.69]);
  poly(COL.blue,[-.10,.69],[-.45,.755],[-.80,.875],[-1.1,.955],[-1.1,.9],[-.45,.70],[-.1,.60]);
  // inscriptions
  const word=(t,px,py,h,rot,col,al='center')=>{x.save();x.translate(px,py);x.rotate(rot);x.scale(flip?-1:1,-1);x.font=`italic 800 ${h}px "Barlow Condensed","Arial Narrow",sans-serif`;x.textAlign=al;x.textBaseline='middle';x.fillStyle=col;x.fillText(t,0,0);x.restore()};
  x.save();word('ILIAN',.19,.160,.066,.03,'#fff');word('IM-27',.47,.655,.075,-.03,'#fff');word('27',-.72,.925,.05,.24,'#fff');x.restore();
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=16;return t}

export function studio(renderer){ // reflets de studio : longues boîtes à lumière
  const s=new T.Scene(),b=(w,h,p,i,c=0xffffff)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(...p);m.lookAt(0,0,0);s.add(m)};
  s.add(new T.Mesh(new T.SphereGeometry(20,24,16),new T.MeshBasicMaterial({color:0x333945,side:T.BackSide})));
  const f=new T.Mesh(new T.CircleGeometry(14,32),new T.MeshBasicMaterial({color:0x5a606c}));f.rotation.x=-PI/2;f.position.y=-4;s.add(f);
  b(9,2.2,[0,8,0],7);b(9,1,[0,6,5],6);b(9,1,[0,6,-5],6);b(1.2,6,[9,2,4],5);b(1.2,6,[9,2,-4],5);b(10,.5,[0,1.2,9],3.2);b(10,.5,[0,1.2,-9],3.2);b(3,3,[-9,3,0],3.4,0xdde8ff);
  const g=new T.PMREMGenerator(renderer),t=g.fromScene(s,.02).texture;g.dispose();return t}

export function makeBike({low=false,tex=2048,simple=false}={}){
  const M=(color,o={})=>new T.MeshStandardMaterial({color,roughness:.5,...o});
  const size=tex,paint=f=>new (simple?T.MeshStandardMaterial:T.MeshPhysicalMaterial)({map:livery(f,size),roughness:.34,metalness:.05,...(simple?{}:{clearcoat:1,clearcoatRoughness:.05})});
  const m={R:paint(false),L:paint(true),black:M(0x121419,{roughness:.36}),matt:M(0x17191e,{roughness:.85}),alu:M(0xb4bac4,{metalness:.95,roughness:.3}),dalu:M(0x868d99,{metalness:.9,roughness:.42}),cast:M(0x4a4f59,{metalness:.7,roughness:.52}),gold:M(0xc58a1c,{metalness:1,roughness:.24}),steel:M(0xd6dae0,{metalness:1,roughness:.2}),tyre:M(0x15161a,{roughness:.88}),rim:M(0x1a1c22,{metalness:.7,roughness:.32}),redm:M(0xd2001a,{metalness:.4,roughness:.3}),ti:M(0x9a8f86,{metalness:1,roughness:.26}),burnt:M(0x8a6a55,{metalness:1,roughness:.3}),seat:M(0x15161a,{roughness:.94}),
    glass:new T.MeshPhysicalMaterial({color:0x6f8296,transparent:true,opacity:.42,roughness:.03,metalness:.1,side:T.DoubleSide,depthWrite:false,clearcoat:1}),
    lens:M(0xffffff,{emissive:0xfff1cf,emissiveIntensity:.6,roughness:.1}),tail:M(0xb00008,{emissive:0xff0808,emissiveIntensity:.7,roughness:.2}),dash:new T.MeshBasicMaterial({color:0x7fd0ff})};
  const parts={},root=new T.Group(),part=n=>parts[n]??=(()=>{const g=new T.Group();g.name=n;root.add(g);return g})();
  const put=(p,g,mat,o={})=>{const q=new T.Mesh(g,mat);q.castShadow=o.cast!==false&&!mat.transparent;q.receiveShadow=true;part(p).add(q);return q};
  // panneaux peints : une moitié droite, une moitié gauche, chacune avec sa livrée lisible
  const sided=(p,gs,k)=>{const g=fuse(gs);const a=put(p,g,m.R),b=put(p,fuse(gs.map(mirror)),m.L);if(k){a.userData.side=1;b.userData.side=-1}};
  const both=(p,g,mat)=>{const G=g.index?g:(g.setIndex([...Array(g.attributes.position.count).keys()]),g);if(p==='carenage'){const a=put(p,G,mat),b=put(p,mirror(G),mat);a.userData.side=1;b.userData.side=-1;return a}return put(p,fuse([G,mirror(G)]),mat)};

  /* ===== carénage ===== */
  const nose=surface([
    st(.878,[.748,0],[.7475,.004],[.746,.008],[.743,.009],[.740,.007],[.738,.003]),
    st(.865,[.775,0],[.773,.022],[.762,.045],[.742,.054],[.722,.046],[.708,.028]),
    st(.80,[.838,0],[.833,.055],[.806,.108],[.758,.130],[.712,.116],[.672,.082]),
    st(.70,[.897,0],[.890,.078],[.853,.146],[.784,.178],[.712,.170],[.640,.138]),
    st(.60,[.917,.082],[.905,.128],[.862,.176],[.788,.204],[.704,.202],[.625,.178]),
    st(.46,[.930,.142],[.914,.170],[.865,.206],[.784,.230],[.690,.232],[.600,.214]),
    st(.30,[.918,.168],[.900,.190],[.852,.220],[.776,.240],[.688,.245],[.592,.236]),
    st(.17,[.868,.182],[.852,.196],[.815,.218],[.755,.232],[.690,.236],[.625,.232])]);
  const sideF=surface([
    [[.625,.640,.150],[.555,.545,.172],[.500,.420,.168],[.470,.300,.150],[.430,.190,.112],[.350,.105,.045],[.330,.092,0]],
    [[.50,.622,.206],[.450,.520,.222],[.405,.400,.216],[.370,.280,.194],[.320,.175,.150],[.255,.092,.062],[.24,.080,0]],
    [[.36,.606,.232],[.315,.505,.246],[.270,.390,.240],[.215,.268,.216],[.160,.165,.170],[.120,.085,.075],[.11,.074,0]],
    [[.22,.606,.234],[.160,.470,.250],[.100,.350,.246],[.045,.245,.224],[.005,.155,.178],[-.02,.083,.080],[-.03,.072,0]],
    [[.12,.560,.228],[.050,.420,.244],[-.030,.300,.236],[-.090,.215,.212],[-.135,.145,.168],[-.160,.088,.080],[-.17,.078,0]]]);
  sided('carenage',[patch(nose,{nu:44,nv:26}),patch(sideF,{nu:34,nv:34})],true);
  // ouïes, contours sombres, entrée d'air
  const dark=(f,quad,off=.0025,o={})=>patch(f,{quad,off,th:.004,nu:14,nv:8,...o});
  both('carenage',fuse([dark(sideF,[[.30,.10],[.80,.04],[.86,.17],[.42,.30]]),dark(sideF,[[.46,.36],[.92,.24],[.94,.31],[.52,.46]]),dark(nose,[[.05,.60],[.40,.80],[.40,1],[.05,1]])]),m.black);
  { // lamelles des ouïes
    const fins=[];for(let i=0;i<5;i++){const a=.36+i*.095;fins.push(patch(sideF,{quad:[[a,.095-.012*i],[a+.010,.093-.012*i],[a+.045,.262-.022*i],[a+.035,.264-.022*i]],off:.006,th:.006,nu:4,nv:8}))}both('carenage',fuse(fins),m.dalu)}
  // bulle
  const screen=surface([
    [[.705,.893,0],[.692,.897,.062],[.610,.916,.090],[.460,.934,.146],[.300,.922,.172]],
    [[.655,.965,0],[.640,.966,.055],[.570,.970,.088],[.445,.972,.134],[.305,.950,.160]],
    [[.590,1.030,0],[.578,1.028,.048],[.520,1.022,.080],[.425,1.005,.116],[.312,.972,.146]],
    [[.510,1.082,0],[.500,1.079,.040],[.455,1.066,.066],[.395,1.036,.094],[.318,.988,.130]]]);
  both('carenage',patch(screen,{nu:18,nv:22,th:.002}),m.glass);
  both('carenage',patch(screen,{quad:[[.95,0],[1,0],[1,1],[.95,1]],off:.002,th:.005,nu:3,nv:22}),m.black);
  // garde-boue avant : suit la roue
  const FW=[.69,.292],fend=(r,w,a0,a1)=>surface(Array.from({length:7},(_,i)=>{const t=i/6,a=mix(a0,a1,t),k=Math.sin(PI*Math.min(1,Math.max(0,.18+t*.70)));return[[1,0],[.99,.5],[.955,.86],[.88,1],[.78,.98+.03*k]].map(([s,z])=>{const R=r*(s<1?mix(1,s,.45+.75*k):1);return[FW[0]+cos(a)*R,FW[1]+sin(a)*R,z*w]})}));
  {const g=patch(fend(.316,.074,.52,2.72),{nu:36,nv:12,th:.004,flip:true}),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,.03,.2);sided('carenage',[g])}
  // rétroviseurs
  both('carenage',sweep([[.52,.925,.13],[.505,.985,.20],[.475,1.005,.255]],[.012,.007],{n:12}),m.black);
  {const g=at(new T.SphereGeometry(1,24,16),[.462,1.012,.315],[0,.25,.12],[.020,.036,.074]);both('carenage',g,m.black);both('carenage',at(new T.CircleGeometry(1,24),[.4445,1.012,.313],[0,-PI/2+.25,0],[.066,.030,1]),m.steel)}

  /* ===== phares ===== */
  const lamp=[[0.2286,.60],[0.5886,.42],[0.6571,.60],[0.28,.80]];
  both('phares',patch(nose,{quad:lamp,off:.004,th:.012,nu:16,nv:10}),m.black);
  both('phares',patch(nose,{quad:[[0.2714,.635],[0.5714,.46],[0.61,.545],[0.3014,.725]],off:.0085,th:.004,nu:16,nv:8}),m.lens);
  both('phares',patch(nose,{quad:[[0.2886,.745],[0.5714,.60],[0.58,.625],[0.2971,.775]],off:.0085,th:.004,nu:16,nv:4}),m.lens);
  both('phares',at(new T.SphereGeometry(.026,20,14),[.725,.755,.118]),m.steel);
  put('phares',at(new T.BoxGeometry(.05,.07,.18),[.70,.745,0]),m.cast);both('phares',cylX(.036,.10,[.665,.752,.09]),m.cast);

  /* ===== réservoir ===== */
  const tank=surface([
    st(.375,[.850,0],[.848,.045],[.832,.088],[.796,.112],[.750,.112],[.715,.104]),
    st(.30,[.932,0],[.928,.066],[.896,.128],[.836,.158],[.768,.158],[.710,.140]),
    st(.18,[.978,0],[.973,.080],[.936,.152],[.862,.186],[.780,.180],[.700,.150]),
    st(.06,[.968,0],[.962,.078],[.922,.145],[.846,.176],[.764,.164],[.690,.138]),
    st(-.05,[.908,0],[.901,.066],[.864,.115],[.800,.138],[.736,.134],[.680,.124]),
    st(-.135,[.812,0],[.808,.056],[.788,.092],[.752,.110],[.714,.114],[.676,.112])]);
  sided('reservoir',[patch(tank,{nu:34,nv:26,flip:false})]);
  both('reservoir',dark(tank,[[.42,.52],[.88,.50],[.86,.74],[.46,.80]],.003),m.matt);
  put('reservoir',at(new T.CylinderGeometry(.042,.046,.012,36),[.20,.982,0],[0,0,.03]),m.dalu);
  put('reservoir',at(new T.TorusGeometry(.032,.004,8,32),[.20,.989,0],[PI/2,0,0]),m.steel);
  {const b=[];for(let i=0;i<6;i++){const a=i*PI/3;b.push(at(new T.CylinderGeometry(.004,.004,.008,8),[.20+cos(a)*.038,.989,sin(a)*.038]))}put('reservoir',fuse(b),m.steel)}

  /* ===== selle et coque arrière ===== */
  const seat=surface([st(-.10,[.806,0],[.804,.055],[.790,.090],[.765,.105],[.735,.105]),st(-.22,[.800,0],[.799,.090],[.786,.132],[.762,.142],[.735,.130]),st(-.36,[.816,0],[.815,.106],[.801,.148],[.775,.155],[.748,.136]),st(-.47,[.852,0],[.850,.090],[.835,.125],[.806,.134],[.780,.120]),st(-.52,[.902,0],[.899,.070],[.882,.104],[.850,.115],[.82,.104])]);
  {const g=patch(seat,{nu:24,nv:16,flip:false});put('selle',fuse([g,mirror(g)]),m.seat)}
  const tail=surface([st(-.50,[.905,0],[.900,.070],[.880,.112],[.835,.130],[.785,.124],[.745,.100]),st(-.62,[.952,0],[.947,.066],[.924,.108],[.880,.122],[.832,.110],[.796,.078]),st(-.78,[.990,0],[.987,.050],[.970,.086],[.936,.096],[.898,.084],[.872,.054]),st(-.92,[1.016,0],[1.014,.034],[1.004,.060],[.982,.066],[.958,.056],[.944,.034]),st(-1.02,[1.026,0],[1.025,.018],[1.020,.032],[1.008,.036],[.996,.030],[.990,.016])]);
  const flank=surface([[[-.10,.742,.118],[-.10,.712,.128],[-.10,.672,.126],[-.10,.640,.112]],[[-.24,.746,.146],[-.24,.718,.150],[-.25,.684,.142],[-.26,.660,.122]],[[-.40,.778,.146],[-.40,.752,.146],[-.41,.724,.134],[-.42,.704,.112]],[[-.54,.836,.128],[-.54,.808,.126],[-.55,.784,.112],[-.56,.768,.088]]]);
  sided('selle',[patch(tail,{nu:30,nv:20,flip:false}),patch(flank,{nu:24,nv:10,flip:false})]);
  both('selle',patch(tail,{quad:[[.88,.50],[1,.42],[1,.95],[.90,.80]],off:.004,th:.005,nu:8,nv:8}),m.tail);
  put('selle',at(new T.BoxGeometry(.38,.02,.14),[-.70,.80,0],[0,0,-.30]),m.matt);
  put('selle',sweep([[-.82,.86,0],[-.92,.80,0],[-1.0,.70,0]],[.045,.008],{n:10,sq:5}),m.black);put('selle',at(new T.BoxGeometry(.004,.10,.17),[-1.005,.70,0],[0,0,-.55]),m.dalu);
  both('selle',sweep([[-.90,.82,.04],[-.92,.81,.10],[-.93,.815,.15]],[.008,.008],{n:6}),m.black);both('selle',at(new T.SphereGeometry(1,14,10),[-.935,.816,.165],[0,0,0],[.022,.012,.02]),new T.MeshStandardMaterial({color:0xff8a1e,roughness:.2}));

  /* ===== cadre, fourche, bras oscillant ===== */
  const spar=sweep([[.415,.800,.050],[.33,.745,.118],[.16,.640,.152],[-.02,.535,.150],[-.115,.430,.136],[-.135,.330,.128]],t=>[.020+.004*sin(t*PI),.052+.020*sin(t*PI*.9)],{n:34,m:20,sq:5});both('cadre',spar,m.dalu);
  both('cadre',sweep([[.31,.752,.150],[.15,.655,.1765],[-.01,.553,.174]],[.004,.018],{n:20,m:10,sq:5}),m.alu);
  put('cadre',at(new T.CylinderGeometry(.044,.044,.19,28),[.435,.765,0],[0,0,.41]),m.dalu);
  both('cadre',sweep([[-.06,.62,.10],[-.30,.68,.10],[-.55,.77,.075],[-.80,.88,.04]],[.012,.017],{n:20,sq:4}),m.black);both('cadre',sweep([[-.12,.46,.10],[-.32,.62,.10],[-.50,.745,.08]],[.009,.013],{n:14,sq:4}),m.black);
  // bras oscillant avec renfort
  both('cadre',sweep([[-.13,.372,.105],[-.30,.385,.112],[-.50,.350,.118],[-.70,.300,.124]],t=>[.018,.046-.018*t],{n:26,m:18,sq:5}),m.alu);both('cadre',sweep([[-.22,.405,.110],[-.38,.470,.114],[-.55,.400,.118],[-.66,.325,.122]],t=>[.013,.017],{n:24,m:14,sq:4}),m.alu);put('cadre',at(new T.BoxGeometry(.08,.05,.2),[-.27,.40,0]),m.alu);
  both('cadre',plate([[-.735,.265],[-.655,.27],[-.65,.325],[-.74,.33]],.026),m.dalu);both('cadre',cylZ(.021,.012,[-.69,.297,.146],6),m.steel);
  // amortisseur
  put('cadre',sweep([[-.20,.62,0],[-.235,.40,0]],[.017,.017],{n:4}),m.gold);{const p=[];for(let i=0;i<=80;i++){const t=i/80,a=t*PI*13;p.push(V(-.20-.035*t+cos(a)*.034,.60-.18*t,sin(a)*.034))}put('cadre',new T.TubeGeometry(new T.CatmullRomCurve3(p),160,.0055,7),m.redm)}
  // fourche inversée
  const F0=[.395,.905],F1=[.678,.262],fk=t=>[mix(F0[0],F1[0],t),mix(F0[1],F1[1],t)];
  both('cadre',sweep([[...fk(0),.105],[...fk(.58),.105]],[.0265,.0265],{n:3,m:22}),m.gold);both('cadre',sweep([[...fk(.57),.105],[...fk(.94),.105]],[.0205,.0205],{n:2,m:18}),m.steel);both('cadre',sweep([[...fk(.545),.105],[...fk(.60),.105]],[.030,.030],{n:2,m:22}),m.black);
  both('cadre',sweep([[...fk(.86),.105],[...fk(.94),.108],[FW[0],FW[1],.108]],t=>[.022,.030],{n:8,m:16,sq:3}),m.cast);both('cadre',cylZ(.017,.06,[FW[0],FW[1],.105],20),m.dalu);
  const clamp=(t,w)=>{const [x,y]=fk(t);return at(plate([[.045,-.135],[-.02,-.145],[-.05,-.06],[-.055,.06],[-.02,.145],[.045,.135],[.03,.05],[.03,-.05]],w,.005),[x-.012,y,0],[PI/2,0,0])};
  for(const [t,w] of[[.045,.026],[.235,.034]]){const [x,y]=fk(t),g=plate([[.040,-.138],[-.012,-.140],[-.050,-.055],[-.050,.055],[-.012,.140],[.040,.138],[.028,.05],[.028,-.05]],w,.005);g.rotateX(PI/2);g.rotateZ(.415);g.translate(x,y,0);put('cadre',g,m.dalu)}
  both('cadre',sweep([[.41,.862,.10],[.375,.862,.19],[.325,.852,.325]],[.0115,.0115],{n:10}),m.black);both('cadre',sweep([[.357,.858,.235],[.322,.8515,.335]],[.0175,.0175],{n:3,m:18}),m.matt);both('cadre',cylZ(.013,.02,[.320,.851,.345]),m.alu);both('cadre',sweep([[.402,.872,.17],[.410,.868,.22],[.382,.862,.33]],[.0065,.004],{n:12}),m.alu);both('cadre',at(new T.BoxGeometry(.035,.03,.04),[.385,.868,.185],[0,.2,0]),m.black);
  {const g=at(new T.CylinderGeometry(.017,.017,.034,18),[.435,.905,.15]);both('cadre',g,m.dalu)}
  put('cadre',at(new T.BoxGeometry(.018,.085,.15),[.475,.925,0],[0,0,-.6]),m.black);put('cadre',at(new T.PlaneGeometry(.13,.066),[.4655,.9305,0],[0,-PI/2,0]).applyMatrix4(new T.Matrix4()),m.dash);part('cadre').children.at(-1).visible=false;
  // repose-pieds et platines
  both('cadre',plate([[-.235,.43],[-.15,.45],[-.12,.36],[-.20,.33],[-.27,.36]],.014,.003,[[-.19,.40,.018],[-.225,.375,.010]]).translate(0,0,.158),m.dalu);both('cadre',cylZ(.0105,.085,[-.245,.372,.205],16),m.alu);both('cadre',sweep([[-.19,.345,.185],[-.10,.335,.19],[-.03,.345,.19]],[.005,.008],{n:8}),m.alu);

  /* ===== moteur ===== */
  const cw=.31;
  put('moteur',plate([[-.12,.46],[.10,.47],[.24,.42],[.27,.33],[.22,.22],[.10,.165],[-.07,.165],[-.14,.25]],cw,.022,[],10),m.cast);
  {const L=[];const cyl=plate([[-.088,-.135],[.088,-.135],[.094,.03],[.100,.05],[.100,.155],[-.100,.155],[-.100,.05],[-.092,.03]],.36,.014,[],8);cyl.rotateZ(-.42);cyl.translate(.215,.505,0);put('moteur',cyl,m.dalu);
   for(let i=0;i<6;i++){const g=plate([[-.104,-.004],[.104,-.004],[.104,.004],[-.104,.004]],.385,.002);g.translate(0,-.108+i*.024,0);g.rotateZ(-.42);g.translate(.215,.505,0);L.push(g)}put('moteur',fuse(L),m.cast)}
  const cover=(x,y,r,z,d,mt)=>{both('moteur',at(new T.CylinderGeometry(r*.86,r,d,40),[x,y,z],[PI/2,0,0]),mt);both('moteur',at(new T.TorusGeometry(r*.80,.004,8,40),[x,y,z+d/2]),m.dalu);const b=[];for(let i=0;i<8;i++){const a=i*PI/4+.2;b.push(cylZ(.0058,.012,[x+cos(a)*r*.96,y+sin(a)*r*.96,z+d*.18],6))}both('moteur',fuse(b),m.steel)};
  cover(-.005,.300,.088,.180,.055,m.cast);cover(.165,.292,.062,.176,.048,m.cast);cover(-.075,.395,.040,.170,.036,m.dalu);
  both('moteur',at(new T.TorusGeometry(.045,.006,10,36),[-.005,.300,.208]),m.gold);both('moteur',cylZ(.020,.012,[-.005,.300,.212],6),m.gold);
  put('moteur',plate([[-.06,.185],[.16,.185],[.13,.125],[-.03,.125]],.20,.012),m.cast);
  put('moteur',cylX(.036,.07,[.285,.255,0],24),m.black);
  // radiateur
  {const rad=new T.Group();const g=at(new T.BoxGeometry(.036,.24,.30),[.415,.465,0],[0,0,-.24]);put('moteur',g,m.black);const f=[];for(let i=0;i<22;i++)f.push(at(new T.BoxGeometry(.004,.0035,.28),[.4335+(.24*(i/21-.5)*.9)*.245,.4695+(i/21-.5)*.215,0],[0,0,-.24]));put('moteur',fuse(f),m.dalu)}
  both('moteur',sweep([[.40,.56,.12],[.34,.60,.14],[.25,.56,.17]],[.013,.013],{n:10}),m.matt);
  // boîte à air et injecteurs
  put('moteur',at(new T.BoxGeometry(.26,.10,.24),[.12,.70,0],[0,0,-.12]),m.matt);

  /* ===== échappement ===== */
  const tub=(p,r,mt,n=40)=>put('echap',new T.TubeGeometry(new T.CatmullRomCurve3(p.map(q=>V(...q)),false,'centripetal'),n,r,14),mt);
  [-.120,-.042,.042,.120].forEach((z,i)=>tub([[.300,.500,z],[.375,.470,z*1.02],[.405,.380,z*.98],[.370,.240,z*.80],[.290,.150,z*.55],[.180,.118,z*.36],[.080,.112,z*.22]],.0165,m.burnt));
  {const b=[];for(const z of[-.120,-.042,.042,.120])b.push(at(new T.TorusGeometry(.0185,.005,8,20),[.312,.496,z],[0,PI/2,.35]));put('echap',fuse(b),m.steel)}
  put('echap',sweep([[.10,.114,0],[.0,.112,.01],[-.10,.118,.03]],t=>[mix(.045,.032,t),mix(.026,.028,t)],{n:12,m:18}),m.ti);
  tub([[-.09,.118,.028],[-.19,.150,.075],[-.27,.225,.135],[-.33,.290,.165]],.0245,m.ti);
  put('echap',sweep([[-.315,.275,.172],[-.36,.318,.180],[-.52,.420,.186],[-.70,.528,.190],[-.725,.543,.190]],t=>t<.07?[.028,.030]:t>.97?[.038,.050]:[.044,.058],{n:36,m:26,sq:3.2}),m.ti);
  put('echap',sweep([[-.705,.532,.190],[-.765,.567,.191]],t=>[mix(.046,.034,t),mix(.060,.044,t)],{n:6,m:26,sq:3.2}),m.black);
  put('echap',at(new T.CylinderGeometry(.023,.026,.06,24,1,true),[-.760,.564,.191],[0,0,PI/2+.53-PI]),new T.MeshStandardMaterial({color:0x2a2a2e,metalness:.9,roughness:.4,side:T.DoubleSide}));
  put('echap',sweep([[-.49,.415,.188],[-.53,.438,.188]],[.047,.061],{n:3,m:26,sq:3.2}),m.black);put('echap',sweep([[-.51,.43,.15],[-.44,.60,.118]],[.004,.016],{n:4,sq:4}),m.black);

  /* ===== roues ===== */
  const wheel=(R,w,x,y,rear)=>{const g=new T.Group();g.position.set(x,y,0);part('roues').add(g);g.userData.wheel=true;const add=(q,mt,z=0)=>{const o=new T.Mesh(q,mt);o.castShadow=o.receiveShadow=true;o.position.z=z;g.add(o);return o};const r=.216,h=w/2;
    // pneu : bande de roulement bombée
    const pr=[];for(let i=0;i<=22;i++){const a=-1+i/11,c=Math.sqrt(1-a*a*.985);pr.push([mix(r+.012,R,Math.pow(c,.72)),a*h*(1-.06*(1-c))])}add(lathe([[r-.004,-h*.78],...pr,[r-.004,h*.78]].reverse(),low?56:128),m.tyre);
    // rainures
    const gv=[];const N=rear?15:17;for(let i=0;i<N;i++)for(const s of[-1,1]){const pts=[];for(let k=0;k<=6;k++){const t=k/6,z=s*h*mix(.12,.74,t),c=Math.sqrt(1-(z/h)**2*.985),rr=mix(r+.012,R,Math.pow(c,.72))+.0006,a=(i+(s>0?.5:0))*2*PI/N+t*.30;pts.push([cos(a)*rr,sin(a)*rr,z])}gv.push(sweep(pts,[.0032,.0012],{n:8,m:5,cap:false}))}add(fuse(gv),new T.MeshBasicMaterial({color:0x050506}));
    const rp=[[r+.006,-h*.80],[r+.006,-h*.72],[r-.014,-h*.62],[r-.026,-h*.25],[r-.026,h*.25],[r-.014,h*.62],[r+.006,h*.72],[r+.006,h*.80]];add(lathe([...rp,...rp.map(([a,b])=>[a-.007,b*.985]).reverse(),rp[0]].reverse(),low?56:128),m.rim);
    for(const s of[-1,1])add(at(new T.TorusGeometry(r+.004,.0022,8,low?56:128),[0,0,s*h*.80]),m.redm);
    // cinq branches en Y
    const sp=[];for(let i=0;i<5;i++){const a=i*2*PI/5+.3,P=(rr,da,z=0)=>[cos(a+da)*rr,sin(a+da)*rr,z];sp.push(sweep([P(.034,0),P(.085,0),P(.115,.03)],t=>[.017,mix(.020,.015,t)],{n:8,m:12,sq:4}));for(const s of[-1,1])sp.push(sweep([P(.092,0),P(.14,s*.10),P(.196,s*.25)],t=>[.013,mix(.0125,.0095,t)],{n:10,m:12,sq:4}))}add(fuse(sp),m.rim);
    add(cylZ(.040,.10,[0,0,0],32),m.rim);add(cylZ(.013,.24,[0,0,0],18),m.steel);
    const disc=(R1,z)=>{const H=[];for(let i=0;i<36;i++){const a=i*PI/18;H.push([cos(a)*(R1-(i%3)*.013-.012),sin(a)*(R1-(i%3)*.013-.012),.0042])}const s=new T.Shape();s.absarc(0,0,R1,0,2*PI);const q=new T.Path();q.absarc(0,0,R1-.052,0,2*PI,true);s.holes.push(q);if(!low)for(const [a,b,c] of H)s.holes.push(new T.Path(Array.from({length:8},(_,k)=>new T.Vector2(a+cos(-k*PI/4)*c,b+sin(-k*PI/4)*c))));add(new T.ExtrudeGeometry(s,{depth:.005,bevelEnabled:false,curveSegments:32}),m.steel,z-.0025);
      const b=[];for(let i=0;i<5;i++){const a=i*2*PI/5;b.push(at(plate([[.030,-.012],[R1-.050,-.007],[R1-.050,.007],[.030,.012]],.006,.001),[0,0,z],[0,0,a]))}b.push(at(new T.TorusGeometry(R1-.054,.005,6,40),[0,0,z]));add(fuse(b),rear?m.black:m.gold)};
    if(rear){disc(.112,-.072);// couronne
      const t=[];const n=42,Rk=.105;for(let i=0;i<n*4;i++){const a=i/(n*4)*2*PI,q=Rk+(i%4<2?.004:-.004);t.push([cos(a)*q,sin(a)*q])}add(plate(t,.006,.001,Array.from({length:6},(_,i)=>[cos(i*PI/3)*.07,sin(i*PI/3)*.07,.017])),m.gold,.086)}
    else for(const s of[-1,1])disc(.155,s*.070);
    return g};
  const wf=wheel(.298,.120,FW[0],FW[1],false),wr=wheel(.310,.186,-.69,.310,true);
  // étriers, chaîne, garde-boue arrière
  const cal=(x,y,z,a)=>{const g=plate([[-.048,-.026],[.048,-.026],[.054,.012],[.03,.030],[-.03,.030],[-.054,.012]],.050,.008);return at(g,[x,y,z],[0,0,a])};
  both('cadre',fuse([cal(FW[0]-.136,FW[1]+.070,.078,1.15)]),m.gold);both('cadre',fuse([-.022,.022].map(d=>cylZ(.0125,.010,[FW[0]-.136+d*.42,FW[1]+.070+d*.9,.106],16))),m.black);
  put('cadre',cal(-.60,.385,-.078,2.4),m.gold);
  {const L=[],r1=.105,r2=.040,A=[-.69,.310],B=[-.115,.335],n=94,P=[],d=Math.hypot(B[0]-A[0],B[1]-A[1]),t0=Math.atan2(B[1]-A[1],B[0]-A[0]),b=Math.acos((r1-r2)/d);const arc=(C,r,a0,a1,k)=>{for(let i=0;i<k;i++){const a=mix(a0,a1,i/(k-1));P.push(V(C[0]+cos(a)*r,C[1]+sin(a)*r,.086))}};arc(B,r2,t0-b,t0+b,12);arc(A,r1,t0+b,t0+2*PI-b,30);P.push(P[0].clone());const c=new T.CurvePath();for(let i=0;i<P.length-1;i++)c.add(new T.LineCurve3(P[i],P[i+1]));for(let i=0;i<n;i++){const p=c.getPointAt(i/n),q=c.getPointAt((i+.5)/n%1),a=Math.atan2(q.y-p.y,q.x-p.x);L.push(at(new T.BoxGeometry(.0145,.0085,i%2?.014:.009),[p.x,p.y,.086],[0,0,a]))}put('roues',fuse(L),m.gold)}
  {const RW=[-.69,.310],f=surface(Array.from({length:6},(_,i)=>{const a=mix(1.0,2.0,i/5)-.35;return[[.330,0],[.328,.06],[.318,.092],[.296,.100]].map(([r,z])=>[RW[0]+cos(a)*r,RW[1]+sin(a)*r,z])}));const g=patch(f,{nu:20,nv:10,th:.004,flip:true});put('cadre',fuse([g,mirror(g)]),m.black)}

  // fusion par matière : peu d'appels de rendu
  const squash=g=>{const M=new Map();for(const o of [...g.children]){if(!o.isMesh){squash(o);continue}if(!o.visible){g.remove(o);continue}o.updateMatrix();const k=o.material.uuid+(o.userData.side||0);if(!M.has(k))M.set(k,{mat:o.material,side:o.userData.side||0,L:[]});M.get(k).L.push(o.geometry.clone().applyMatrix4(o.matrix));g.remove(o)}
    for(const {mat,side,L} of M.values()){const q=new T.Mesh(fuse(L),mat);q.castShadow=!mat.transparent;q.receiveShadow=true;q.userData.side=side;if(mat.transparent)q.renderOrder=3;g.add(q)}};
  for(const g of Object.values(parts))squash(g);
  // chaque pièce pivote autour de son centre
  root.updateMatrixWorld(true);const box=new T.Box3(),info={};
  for(const [n,g] of Object.entries(parts)){box.setFromObject(g);const c=box.getCenter(V()),s=box.getSize(V());for(const o of g.children)o.position.sub(c);g.position.copy(c);info[n]={home:c.clone(),size:s,r:s.length()/2}}
  return{root,parts,info,mat:m,wheels:[wf,wr],base:[wf.position.clone(),wr.position.clone()]};
}
