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
// repère de tracé de la vue de profil -> mètres (empattement 1,375 m)
const Q=(px,py)=>[(px-686)/687,.30+(608-py)/687];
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
  const P=(col,...p)=>poly(col,...p.map(q=>Q(...q)));
  // flanc : bleu puis larges bandes blanches en diagonale
  P(COL.blue,[815,300],[880,268],[1010,262],[1125,372],[1075,405],[1010,470],[950,545],[860,470]);
  P(COL.white,[762,318],[852,282],[925,405],[1022,492],[975,560],[870,462]);
  P(COL.red,[1000,300],[1140,290],[1225,330],[1215,372],[1085,372]);
  P('#0d1a4d',[880,330],[985,320],[1070,385],[1000,382],[930,352]);
  // réservoir
  P(COL.white,[540,268],[640,232],[735,208],[800,215],[690,240],[560,296]);
  P(COL.blue,[545,300],[640,245],[740,222],[840,232],[760,262],[640,285],[560,305]);
  P(COL.white,[560,318],[660,284],[760,264],[700,292],[580,322]);
  // coque arrière
  P(COL.white,[95,150],[170,183],[270,212],[345,240],[335,252],[255,232],[165,203],[105,170]);
  P(COL.blue,[105,170],[165,203],[255,232],[335,252],[340,275],[250,262],[160,226],[112,192]);
  // tête de fourche : face noire soulignée de blanc
  P(COL.white,[975,88],[1090,150],[1165,225],[1222,292],[1205,300],[1140,232],[1070,172],[968,108]);
  P(COL.black,[1088,140],[1150,192],[1200,260],[1178,262],[1128,205],[1075,158]);
  // inscriptions
  const word=(t,px,py,h,rot,col,al='center')=>{x.save();x.translate(px,py);x.rotate(rot);x.scale(flip?-1:1,-1);x.font=`italic 800 ${h}px "Barlow Condensed","Arial Narrow",sans-serif`;x.textAlign=al;x.textBaseline='middle';x.fillStyle=col;x.fillText(t,0,0);x.restore()};
  x.save();word('ILIAN',-.03,.215,.095,0,'#fff');word('IM-27',.56,.775,.062,-.12,'#fff');word('27',-.62,.885,.055,.3,'#fff');x.restore();
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=16;return t}

// interpolation lisse (plaque mince) de la demi-largeur à partir de quelques points [px,py,z]
function field(C){const P=C.map(([a,b,z])=>[...Q(a,b),z]),n=P.length,N=n+3,U=(x,y,i)=>{const r=(x-P[i][0])**2+(y-P[i][1])**2;return r<1e-12?0:r*Math.log(r)};
  const A=Array.from({length:N},()=>new Array(N+1).fill(0));for(let i=0;i<n;i++){for(let j=0;j<n;j++)A[i][j]=U(P[i][0],P[i][1],j)+(i===j?.002:0);[1,P[i][0],P[i][1]].forEach((v,k)=>{A[i][n+k]=v;A[n+k][i]=v});A[i][N]=P[i][2]}
  for(let c=0;c<N;c++){let p=c;for(let r=c+1;r<N;r++)if(Math.abs(A[r][c])>Math.abs(A[p][c]))p=r;[A[c],A[p]]=[A[p],A[c]];for(let r=0;r<N;r++)if(r!==c){const f=A[r][c]/A[c][c];for(let k=c;k<=N;k++)A[r][k]-=f*A[c][k]}}
  const w=A.map((r,i)=>r[N]/r[i]);return(x,y)=>{let z=w[n]+w[n+1]*x+w[n+2]*y;for(let i=0;i<n;i++)z+=w[i]*U(x,y,i);return Math.max(.012,z)}}
// panneau : contour de profil, bombé selon le champ de largeur, avec épaisseur
function panel(outline,zf,{off=0,th=.007,step=.035}={}){
  const P=outline.map(q=>Q(...q));let area=0;P.forEach((p,i)=>{const q=P[(i+1)%P.length];area+=p[0]*q[1]-q[0]*p[1]});if(area<0)P.reverse();
  let tris=T.ShapeUtils.triangulateShape(P.map(p=>new T.Vector2(...p)),[]).map(t=>{const [a,b,c]=t.map(i=>P[i]);return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])<0?[t[0],t[2],t[1]]:t});
  const len=(a,b)=>Math.hypot(P[a][0]-P[b][0],P[a][1]-P[b][1]);
  for(let pass=0;pass<8;pass++){const M=new Map(),mid=(a,b)=>{if(len(a,b)<=step)return -1;const k=a<b?a+'_'+b:b+'_'+a;if(!M.has(k)){M.set(k,P.length);P.push([(P[a][0]+P[b][0])/2,(P[a][1]+P[b][1])/2])}return M.get(k)};
    const out=[];for(const [a,b,c] of tris){const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a),n=(ab>=0)+(bc>=0)+(ca>=0);
      if(!n)out.push([a,b,c]);else if(n===3)out.push([a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]);
      else{let v=[a,b,c],m=[ab,bc,ca];const want=n===1?i=>m[i]>=0:i=>m[i]<0;while(!want(0)){v=[v[1],v[2],v[0]];m=[m[1],m[2],m[0]]}
        const [x,y,z]=v;if(n===1)out.push([x,m[0],z],[m[0],y,z]);else out.push([x,y,m[1]],[x,m[1],m[2]],[m[2],m[1],z])}}
    tris=out;if(!M.size)break}
  const pos=[],nor=[],uv=[],idx=[],add=(x,y,z,n,ins)=>{pos.push(x,y,z);nor.push(n.x,n.y,n.z);ins?uv.push(.008,.012):uv.push((x-X0)/W,y/H);return pos.length/3-1};
  const Z=P.map(([x,y])=>zf(x,y)+off),Nn=P.map(([x,y])=>{const e=.006;return V(-(zf(x+e,y)-zf(x-e,y))/(2*e),-(zf(x,y+e)-zf(x,y-e))/(2*e),1).normalize()});
  const f=P.map((p,i)=>add(p[0],p[1],Z[i],Nn[i])),k=P.map((p,i)=>add(p[0],p[1],Z[i]-th,Nn[i].clone().negate(),1)),E=new Set();
  for(const [a,b,c] of tris){idx.push(f[a],f[b],f[c],k[a],k[c],k[b]);E.add(a+'_'+b);E.add(b+'_'+c);E.add(c+'_'+a)}
  for(const key of E){const [a,b]=key.split('_').map(Number);if(E.has(b+'_'+a))continue;const n=V(P[b][1]-P[a][1],P[a][0]-P[b][0],0).normalize(),s=[[a,0],[b,0],[a,th],[b,th]].map(([i,d])=>add(P[i][0],P[i][1],Z[i]-d,n));idx.push(s[0],s[2],s[1],s[1],s[2],s[3])}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);return g}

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
    st(.778,[.765,0],[.763,.010],[.757,.020],[.748,.028],[.740,.024],[.734,.016]),
    st(.735,[.830,0],[.826,.045],[.805,.085],[.765,.104],[.722,.096],[.694,.066]),
    st(.665,[.912,0],[.906,.058],[.872,.116],[.806,.150],[.730,.148],[.670,.120]),
    st(.585,[.978,0],[.970,.066],[.925,.132],[.842,.178],[.750,.182],[.668,.158]),
    st(.50,[1.012,0],[1.002,.080],[.953,.148],[.866,.194],[.772,.202],[.685,.180]),
    st(.415,[1.032,0],[1.020,.090],[.970,.155],[.885,.200],[.792,.214],[.705,.196])]);
  // flanc avant, flanc central, lame basse et sabot : contours relevés de profil
  const zF=field([[1220,295,.04],[1190,330,.10],[1150,210,.13],[1095,142,.16],[975,90,.17],[1100,260,.20],[1140,350,.15],[1000,250,.22],[1070,400,.17],[940,340,.235],[890,285,.215]]);
  const front=[[955,83],[1012,99],[1095,140],[1150,194],[1190,250],[1222,292],[1214,332],[1185,330],[1150,362],[1080,402],[1010,398],[985,345],[940,338],[880,300],[905,268],[990,250],[1068,236],[1122,250],[1100,200],[1045,160],[975,125]];
  const zS=field([[700,360,.19],[760,330,.225],[900,270,.235],[1000,330,.215],[850,420,.255],[960,400,.23],[780,500,.215],[860,540,.20],[930,470,.21],[1070,400,.17]]);
  const mid=[[688,362],[760,322],[850,288],[905,268],[990,250],[1000,300],[985,345],[895,462],[842,552],[800,562],[748,480],[706,400]];
  const blade=[[1010,398],[1080,402],[1042,432],[990,478],[945,522],[906,556],[850,572],[905,490],[970,430]];
  const zB=field([[440,715,.06],[470,655,.11],[600,615,.165],[720,610,.18],[820,565,.20],[900,555,.17],[880,640,.13],[860,698,.09],[650,665,.19],[560,712,.12],[730,704,.14]]);
  const belly=[[428,718],[456,652],[545,624],[640,612],[730,606],[802,558],[850,570],[906,554],[893,625],[862,698],[720,703],[560,712]];
  sided('carenage',[patch(nose,{nu:34,nv:28}),panel(front,zF),panel(mid,zS),panel(blade,zS,{off:.004}),panel(belly,zB)],true);
  // bandeau noir sous le guidon, ouïes et fentes
  const band=[[688,358],[720,322],[850,252],[915,234],[1005,240],[1000,262],[905,270],[760,324]];
  const slit=[[992,338],[986,372],[905,480],[882,478],[950,380]],vent=[[842,580],[862,572],[872,655],[850,668]],vent2=[[878,566],[896,558],[884,628],[872,634]];
  both('carenage',fuse([panel(band,zS,{off:.003}),panel(slit,zS,{off:-.004,th:.004}),panel(vent,zB,{off:.004,th:.004}),panel(vent2,zB,{off:.004,th:.004})]),m.matt);
  // ailerons intégrés : deux lames en relief sur le flanc avant
  both('carenage',panel([[1000,322],[1120,318],[1150,334],[1010,346]],zF,{off:.026,th:.008}),m.R);
  both('carenage',panel([[1004,346],[1148,335],[1120,352],[1014,358]],zF,{off:.010,th:.012}),m.matt);
  // bulle
  const screen=surface([
    [[.622,.978,0],[.610,.977,.050],[.565,.976,.090],[.495,.985,.128],[.405,1.030,.135]],
    [[.560,1.045,0],[.549,1.043,.046],[.515,1.038,.080],[.462,1.040,.108],[.398,1.055,.122]],
    [[.500,1.098,0],[.491,1.096,.040],[.466,1.088,.068],[.430,1.080,.090],[.390,1.072,.104]],
    [[.440,1.140,0],[.434,1.138,.030],[.420,1.128,.052],[.402,1.108,.068],[.386,1.086,.078]]]);
  both('carenage',patch(screen,{nu:18,nv:22,th:.002}),m.glass);
  both('carenage',patch(screen,{quad:[[.93,0],[1,0],[1,1],[.93,1]],off:.002,th:.004,nu:3,nv:22}),m.black);
  // garde-boue avant
  const FW=[.69,.292];
  {const zG=field([[1092,398,.072],[1160,392,.082],[1260,415,.05],[1150,450,.085],[1170,520,.098],[1120,455,.09]]);
   const g=[[1088,396],[1150,386],[1222,394],[1270,420],[1215,432],[1176,452],[1178,522],[1150,514],[1122,458],[1094,424]];
   sided('carenage',[panel(g,zG)]);
   const top=surface(Array.from({length:7},(_,i)=>{const a=.85+i*.17,R=.318;return[[1,0],[.997,.4],[.985,.75]].map(([k,z])=>[FW[0]+cos(a)*R*k,FW[1]+sin(a)*R*k,z*.082])}));
   both('carenage',patch(top,{nu:22,nv:8,th:.006}),m.redm)}
  // rétroviseurs
  both('carenage',sweep([[.55,.975,.14],[.575,1.02,.215],[.578,1.045,.265]],[.013,.008],{n:12}),m.black);
  {const g=at(new T.SphereGeometry(1,24,16),[.570,1.058,.318],[0,.3,.22],[.045,.042,.078]);both('carenage',g,m.black);both('carenage',at(new T.CircleGeometry(1,24),[.531,1.052,.309],[0,-PI/2+.3,0],[.060,.030,1]),m.steel)}

  /* ===== phares ===== */
  // deux optiques effilées en amande et, entre elles, la prise d'air centrale
  const lamp=[[.14,.50],[.62,.32],[.72,.58],[.22,.84]];
  both('phares',patch(nose,{quad:lamp,off:.005,th:.012,nu:16,nv:10}),m.black);
  both('phares',patch(nose,{quad:[[.22,.60],[.55,.43],[.60,.54],[.25,.70]],off:.010,th:.004,nu:16,nv:4}),m.lens);
  both('phares',patch(nose,{quad:[[.25,.755],[.62,.555],[.65,.60],[.26,.80]],off:.010,th:.004,nu:16,nv:3}),m.lens);
  put('phares',at(new T.BoxGeometry(.05,.07,.16),[.66,.775,0]),m.cast);both('phares',cylX(.028,.08,[.665,.775,.07]),m.cast);
  both('carenage',patch(nose,{quad:[[.04,0],[.50,0],[.34,.34],[.10,.44]],off:.004,th:.006,nu:14,nv:8}),m.black);

  /* ===== réservoir ===== */
  const tank=surface([
    st(.30,[.862,0],[.860,.050],[.848,.090],[.820,.112],[.790,.112],[.765,.100]),
    st(.20,[.905,0],[.900,.072],[.876,.130],[.832,.155],[.780,.152],[.740,.132]),
    st(.09,[.962,0],[.956,.084],[.918,.150],[.855,.176],[.785,.166],[.722,.138]),
    st(.0,[.978,0],[.971,.082],[.932,.147],[.868,.172],[.798,.162],[.734,.134]),
    st(-.075,[.945,0],[.938,.068],[.906,.120],[.850,.140],[.790,.132],[.740,.112]),
    st(-.135,[.888,0],[.882,.056],[.860,.096],[.820,.114],[.778,.110],[.742,.096]),
    st(-.185,[.836,0],[.832,.050],[.820,.082],[.798,.098],[.772,.096],[.750,.085])]);
  sided('reservoir',[patch(tank,{nu:36,nv:26,flip:false})]);
  const dark=(f,quad,off=.0025)=>patch(f,{quad,off,th:.004,nu:14,nv:8});
  both('reservoir',dark(tank,[[0,0],[.40,0],[.34,.34],[0,.46]],.003),m.matt);
  put('reservoir',at(new T.CylinderGeometry(.040,.044,.012,36),[.075,.966,0],[0,0,-.12]),m.dalu);
  put('reservoir',at(new T.TorusGeometry(.030,.004,8,32),[.075,.972,0],[PI/2,0,0]),m.steel);

  /* ===== selle et coque arrière ===== */
  const seat=surface([st(-.16,[.835,0],[.833,.048],[.822,.078],[.802,.090],[.775,.090]),st(-.27,[.822,0],[.821,.085],[.810,.124],[.788,.134],[.762,.122]),st(-.40,[.828,0],[.827,.100],[.815,.140],[.792,.146],[.768,.128]),st(-.49,[.850,0],[.848,.078],[.838,.110],[.818,.118],[.792,.104]),st(-.54,[.878,0],[.876,.050],[.866,.076],[.848,.086],[.828,.076])]);
  {const g=patch(seat,{nu:24,nv:16,flip:false});put('selle',fuse([g,mirror(g)]),m.seat)}
  const tail=surface([st(-.52,[.905,0],[.900,.062],[.878,.100],[.840,.118],[.800,.112],[.766,.094]),st(-.62,[.945,0],[.940,.060],[.918,.096],[.886,.108],[.846,.100],[.812,.078]),st(-.74,[.972,0],[.968,.048],[.952,.082],[.928,.092],[.895,.084],[.868,.060]),st(-.86,[.995,0],[.993,.034],[.982,.062],[.962,.072],[.940,.064],[.920,.046]),st(-.945,[1.006,0],[1.005,.018],[1.000,.032],[.990,.038],[.978,.034],[.968,.022])]);
  const zT=field([[330,235,.125],[420,315,.15],[540,292,.135],[660,322,.12],[600,370,.135],[520,400,.12],[430,320,.14],[300,250,.11]]);
  const under=[[296,184],[345,236],[420,276],[556,290],[676,326],[642,362],[566,398],[535,408],[505,372],[432,318],[360,286],[300,240]];
  sided('selle',[patch(tail,{nu:30,nv:20,flip:false}),panel(under,zT)]);
  // coussin passager
  {const pad=surface([st(-.56,[.938,0],[.936,.042],[.928,.066],[.915,.072]),st(-.66,[.962,0],[.960,.050],[.950,.078],[.935,.084]),st(-.76,[.988,0],[.986,.046],[.976,.070],[.962,.076]),st(-.84,[1.004,0],[1.002,.030],[.996,.048],[.985,.052])]);const g=patch(pad,{nu:18,nv:10,off:.004});put('selle',fuse([g,mirror(g)]),m.seat)}
  both('selle',patch(tail,{quad:[[.06,.52],[.36,.56],[.30,.86],[.06,.82]],off:.004,th:.005,nu:8,nv:8}),m.matt);
  both('selle',patch(tail,{quad:[[.93,.28],[1,.24],[1,.92],[.93,.80]],off:.004,th:.005,nu:6,nv:8}),m.tail);
  // support de plaque et clignotants
  put('selle',sweep([[-.76,.90,0],[-.90,.82,0],[-.99,.69,0]],[.045,.008],{n:12,sq:5}),m.black);put('selle',at(new T.BoxGeometry(.004,.11,.17),[-.997,.69,0],[0,0,-.55]),m.matt);
  both('selle',sweep([[-.87,.835,.035],[-.89,.825,.10],[-.90,.828,.14]],[.008,.008],{n:6}),m.black);both('selle',at(new T.SphereGeometry(1,14,10),[-.905,.829,.155],[0,0,0],[.022,.012,.02]),new T.MeshStandardMaterial({color:0xff8a1e,roughness:.2}));

  /* ===== cadre, fourche, bras oscillant ===== */
  const spar=sweep([[.415,.800,.050],[.33,.745,.118],[.16,.640,.152],[-.02,.535,.150],[-.115,.430,.136],[-.135,.330,.128]],t=>[.020+.004*sin(t*PI),.052+.020*sin(t*PI*.9)],{n:34,m:20,sq:5});both('cadre',spar,m.black);
  both('cadre',sweep([[.31,.752,.150],[.15,.655,.1765],[-.01,.553,.174]],[.004,.018],{n:20,m:10,sq:5}),m.cast);
  put('cadre',at(new T.CylinderGeometry(.044,.044,.19,28),[.435,.765,0],[0,0,.41]),m.dalu);
  both('cadre',sweep([[-.06,.62,.10],[-.30,.68,.10],[-.55,.77,.075],[-.80,.88,.04]],[.012,.017],{n:20,sq:4}),m.black);both('cadre',sweep([[-.12,.46,.10],[-.32,.62,.10],[-.50,.745,.08]],[.009,.013],{n:14,sq:4}),m.black);
  // bras oscillant avec renfort
  both('cadre',sweep([[-.13,.372,.105],[-.30,.385,.112],[-.50,.350,.118],[-.70,.300,.124]],t=>[.018,.052-.020*t],{n:26,m:18,sq:5}),m.black);both('cadre',sweep([[-.22,.405,.110],[-.38,.470,.114],[-.55,.400,.118],[-.66,.325,.122]],t=>[.013,.019],{n:24,m:14,sq:4}),m.black);put('cadre',at(new T.BoxGeometry(.08,.05,.2),[-.27,.40,0]),m.black);
  both('cadre',plate([[-.735,.265],[-.655,.27],[-.65,.325],[-.74,.33]],.026),m.dalu);both('cadre',cylZ(.021,.012,[-.69,.297,.146],6),m.steel);
  // amortisseur
  put('cadre',sweep([[-.20,.62,0],[-.235,.40,0]],[.017,.017],{n:4}),m.gold);{const p=[];for(let i=0;i<=80;i++){const t=i/80,a=t*PI*13;p.push(V(-.20-.035*t+cos(a)*.034,.60-.18*t,sin(a)*.034))}put('cadre',new T.TubeGeometry(new T.CatmullRomCurve3(p),160,.0055,7),m.black)}
  // fourche inversée
  const F0=[.395,.905],F1=[.678,.262],fk=t=>[mix(F0[0],F1[0],t),mix(F0[1],F1[1],t)];
  both('cadre',sweep([[...fk(0),.105],[...fk(.58),.105]],[.0265,.0265],{n:3,m:22}),m.black);both('cadre',sweep([[...fk(.57),.105],[...fk(.94),.105]],[.0205,.0205],{n:2,m:18}),m.steel);both('cadre',sweep([[...fk(.545),.105],[...fk(.60),.105]],[.030,.030],{n:2,m:22}),m.black);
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
  cover(.005,.455,.088,.180,.055,m.black);cover(.075,.385,.058,.182,.050,m.black);cover(-.075,.395,.040,.170,.036,m.dalu);
  both('moteur',at(new T.TorusGeometry(.045,.006,10,36),[.005,.455,.208]),m.cast);both('moteur',cylZ(.020,.012,[.005,.455,.212],6),m.cast);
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
  put('echap',sweep([[.10,.114,0],[.0,.112,0],[-.12,.125,0]],t=>[mix(.048,.034,t),mix(.028,.028,t)],{n:12,m:18}),m.ti);
  tub([[-.11,.125,0],[-.22,.19,.02],[-.27,.33,.04],[-.30,.48,.03],[-.36,.62,.01],[-.46,.72,0],[-.58,.80,0],[-.68,.855,0]],.025,m.matt,60);
  put('echap',sweep([[-.66,.848,0],[-.72,.868,0],[-.86,.904,0],[-.935,.922,0]],t=>t<.12?[.036,.030]:[.070,.050],{n:26,m:28,sq:3}),m.black);
  put('echap',sweep([[-.915,.917,0],[-.975,.932,0]],t=>[mix(.074,.060,t),mix(.053,.044,t)],{n:6,m:28,sq:3}),m.steel);
  both('echap',at(new T.CylinderGeometry(.020,.022,.03,24),[-.978,.933,.028],[0,0,PI/2-.25]),m.matt);

  /* ===== roues ===== */
  const wheel=(R,w,x,y,rear)=>{const g=new T.Group();g.position.set(x,y,0);part('roues').add(g);g.userData.wheel=true;const add=(q,mt,z=0)=>{const o=new T.Mesh(q,mt);o.castShadow=o.receiveShadow=true;o.position.z=z;g.add(o);return o};const r=.216,h=w/2;
    // pneu : bande de roulement bombée
    const pr=[];for(let i=0;i<=22;i++){const a=-1+i/11,c=Math.sqrt(1-a*a*.985);pr.push([mix(r+.012,R,Math.pow(c,.72)),a*h*(1-.06*(1-c))])}add(lathe([[r-.004,-h*.78],...pr,[r-.004,h*.78]].reverse(),low?56:128),m.tyre);
    // rainures
    const gv=[];const N=rear?15:17;for(let i=0;i<N;i++)for(const s of[-1,1]){const pts=[];for(let k=0;k<=6;k++){const t=k/6,z=s*h*mix(.12,.74,t),c=Math.sqrt(1-(z/h)**2*.985),rr=mix(r+.012,R,Math.pow(c,.72))+.0006,a=(i+(s>0?.5:0))*2*PI/N+t*.30;pts.push([cos(a)*rr,sin(a)*rr,z])}gv.push(sweep(pts,[.0032,.0012],{n:8,m:5,cap:false}))}add(fuse(gv),new T.MeshBasicMaterial({color:0x050506}));
    const rp=[[r+.006,-h*.80],[r+.006,-h*.72],[r-.014,-h*.62],[r-.026,-h*.25],[r-.026,h*.25],[r-.014,h*.62],[r+.006,h*.72],[r+.006,h*.80]];add(lathe([...rp,...rp.map(([a,b])=>[a-.007,b*.985]).reverse(),rp[0]].reverse(),low?56:128),m.rim);
    
    // cinq branches en Y
    const sp=[];for(let i=0;i<5;i++){const a=i*2*PI/5+.3,P=(rr,da,z=0)=>[cos(a+da)*rr,sin(a+da)*rr,z];sp.push(sweep([P(.034,0),P(.085,0),P(.115,.03)],t=>[.017,mix(.020,.015,t)],{n:8,m:12,sq:4}));for(const s of[-1,1])sp.push(sweep([P(.092,0),P(.14,s*.10),P(.196,s*.25)],t=>[.013,mix(.0125,.0095,t)],{n:10,m:12,sq:4}))}add(fuse(sp),m.rim);
    add(cylZ(.040,.10,[0,0,0],32),m.rim);add(cylZ(.013,.24,[0,0,0],18),m.steel);
    const disc=(R1,z)=>{const H=[];for(let i=0;i<36;i++){const a=i*PI/18;H.push([cos(a)*(R1-(i%3)*.013-.012),sin(a)*(R1-(i%3)*.013-.012),.0042])}const s=new T.Shape();s.absarc(0,0,R1,0,2*PI);const q=new T.Path();q.absarc(0,0,R1-.052,0,2*PI,true);s.holes.push(q);if(!low)for(const [a,b,c] of H)s.holes.push(new T.Path(Array.from({length:8},(_,k)=>new T.Vector2(a+cos(-k*PI/4)*c,b+sin(-k*PI/4)*c))));add(new T.ExtrudeGeometry(s,{depth:.005,bevelEnabled:false,curveSegments:32}),m.steel,z-.0025);
      const b=[];for(let i=0;i<5;i++){const a=i*2*PI/5;b.push(at(plate([[.030,-.012],[R1-.050,-.007],[R1-.050,.007],[.030,.012]],.006,.001),[0,0,z],[0,0,a]))}b.push(at(new T.TorusGeometry(R1-.054,.005,6,40),[0,0,z]));add(fuse(b),rear?m.black:m.gold)};
    if(rear){disc(.112,-.072);// couronne
      const t=[];const n=42,Rk=.105;for(let i=0;i<n*4;i++){const a=i/(n*4)*2*PI,q=Rk+(i%4<2?.004:-.004);t.push([cos(a)*q,sin(a)*q])}add(plate(t,.006,.001,Array.from({length:6},(_,i)=>[cos(i*PI/3)*.07,sin(i*PI/3)*.07,.017])),m.dalu,.086)}
    else for(const s of[-1,1])disc(.155,s*.070);
    return g};
  const wf=wheel(.298,.120,FW[0],FW[1],false),wr=wheel(.310,.186,-.69,.310,true);
  // étriers, chaîne, garde-boue arrière
  const cal=(x,y,z,a)=>{const g=plate([[-.048,-.026],[.048,-.026],[.054,.012],[.03,.030],[-.03,.030],[-.054,.012]],.050,.008);return at(g,[x,y,z],[0,0,a])};
  both('cadre',fuse([cal(FW[0]-.136,FW[1]+.070,.078,1.15)]),m.gold);both('cadre',fuse([-.022,.022].map(d=>cylZ(.0125,.010,[FW[0]-.136+d*.42,FW[1]+.070+d*.9,.106],16))),m.black);
  put('cadre',cal(-.60,.385,-.078,2.4),m.gold);
  {const L=[],r1=.105,r2=.040,A=[-.69,.310],B=[-.115,.335],n=94,P=[],d=Math.hypot(B[0]-A[0],B[1]-A[1]),t0=Math.atan2(B[1]-A[1],B[0]-A[0]),b=Math.acos((r1-r2)/d);const arc=(C,r,a0,a1,k)=>{for(let i=0;i<k;i++){const a=mix(a0,a1,i/(k-1));P.push(V(C[0]+cos(a)*r,C[1]+sin(a)*r,.086))}};arc(B,r2,t0-b,t0+b,12);arc(A,r1,t0+b,t0+2*PI-b,30);P.push(P[0].clone());const c=new T.CurvePath();for(let i=0;i<P.length-1;i++)c.add(new T.LineCurve3(P[i],P[i+1]));for(let i=0;i<n;i++){const p=c.getPointAt(i/n),q=c.getPointAt((i+.5)/n%1),a=Math.atan2(q.y-p.y,q.x-p.x);L.push(at(new T.BoxGeometry(.0145,.0085,i%2?.014:.009),[p.x,p.y,.086],[0,0,a]))}put('roues',fuse(L),m.cast)}

  // fusion par matière : peu d'appels de rendu
  const squash=g=>{const M=new Map();for(const o of [...g.children]){if(!o.isMesh){squash(o);continue}if(!o.visible){g.remove(o);continue}o.updateMatrix();const k=o.material.uuid+(o.userData.side||0);if(!M.has(k))M.set(k,{mat:o.material,side:o.userData.side||0,L:[]});M.get(k).L.push(o.geometry.clone().applyMatrix4(o.matrix));g.remove(o)}
    for(const {mat,side,L} of M.values()){const q=new T.Mesh(fuse(L),mat);q.castShadow=!mat.transparent;q.receiveShadow=true;q.userData.side=side;if(mat.transparent)q.renderOrder=3;g.add(q)}};
  for(const g of Object.values(parts))squash(g);
  // chaque pièce pivote autour de son centre
  root.updateMatrixWorld(true);const box=new T.Box3(),info={};
  for(const [n,g] of Object.entries(parts)){box.setFromObject(g);const c=box.getCenter(V()),s=box.getSize(V());for(const o of g.children)o.position.sub(c);g.position.copy(c);info[n]={home:c.clone(),size:s,r:s.length()/2}}
  return{root,parts,info,mat:m,wheels:[wf,wr],base:[wf.position.clone(),wr.position.clone()]};
}
