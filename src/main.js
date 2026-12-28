import {TXT,LANGS} from './i18n.js';
import {toggle,isOn,rev,clunk} from './sound.js';
const $=i=>document.getElementById(i),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const root=document.documentElement;root.classList.add('js','lock');
// la 3D se télécharge tout de suite, en parallèle du reste
const t00=performance.now(),load=k=>$('rv').style.transform=`translateX(${k*100}%)`,scene=import('./scene.js');scene.catch(()=>{});setTimeout(()=>load(.22),60);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const store={get:k=>{try{return localStorage.getItem(k)}catch(e){}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
let lang=store.get('lang');if(!TXT[lang]){const n=(navigator.language||'fr').slice(0,2);lang=TXT[n]?n:'en'}

let data={projets:[],liens:{}};
try{data=await(await fetch('projets.json')).json()}catch(e){console.warn('projets.json',e)}
const P=data.projets;

/* ---------- contenu ---------- */
const slug=s=>s.normalize('NFD').replace(/[^\w]+/g,'-').toLowerCase().replace(/^-|-$/g,'');
const link=(h,k,c='b')=>{const a=el('a',c);a.href=h;a.dataset.t=k;if(/^http/.test(h)){a.target='_blank';a.rel='noopener'}return a};
P.forEach((p,i)=>{const s=el('section','p'+(i%2?' alt':''));s.id=slug(p.nom);s.dataset.bg=p.fond;s.append(el('i','bg'));const pin=el('div','pin'),c=el('div','c');
  const sh=el('div','shot'),im=el('img');im.loading='lazy';im.decoding='async';im.width=1120;im.height=700;im.src=p.image;im.dataset.cap=p.nom;sh.append(im);
  const m=el('div','meta'),pc=el('span','pc');pc.dataset.pc=p.piece;m.append(pc,...p.technos.map(t=>el('span','',t)));const tx=el('p','big');tx.dataset.p=i;
  const a=el('div','acts');if(p.site)a.append(link(p.site,'voir'));if(p.code)a.append(link(p.code,'code'));
  c.append(sh,el('h2','',p.nom),tx,m);if(a.children.length)c.append(a);const notes=[p.prive&&'prive',p.demo&&'demo'].filter(Boolean);if(notes.length){const n=el('p','note');n.dataset.n=notes.join(' ');c.append(n)}
  pin.append(c);s.append(pin);$('projets').append(s);
  if(matchMedia('(hover:hover)').matches&&!calm)c.addEventListener('pointermove',e=>{const r=sh.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;im.style.setProperty('--ry',clamp(x*16,-12,12)+'deg');im.style.setProperty('--rx',clamp(-y*12,-9,9)+'deg')}),c.addEventListener('pointerleave',()=>{im.style.removeProperty('--ry');im.style.removeProperty('--rx')});
});
const seen=new Set(),tags=P.filter(p=>!seen.has(p.piece)&&seen.add(p.piece)).map(p=>{const a=el('a');a.href='#'+slug(p.nom);a.dataset.pc=p.piece;$('tags').append(a);return a});
for(let i=0;i<4;i++){const li=el('li');li.append(el('b'),el('h3'),el('p'));$('steps').append(li)}
$('links').append(...[data.cv&&link(data.cv,'cv'),data.liens.github&&Object.assign(link(data.liens.github,''),{textContent:'GitHub'}),data.liens.linkedin&&Object.assign(link(data.liens.linkedin,''),{textContent:'LinkedIn'})].filter(Boolean));
for(const k in LANGS){const b=el('button','',LANGS[k]);b.type='button';b.lang=k;b.onclick=()=>setLang(k);b.dataset.l=k;$('lang').append(b)}

const secs=[...document.querySelectorAll('main section')],NP=P.length,I={moi:1,dem:2,pro:3,cir:3+NP,fin:4+NP};
const first=[0,1,2,3,I.cir,I.fin];
first.forEach((_,i)=>{const li=el('li'),a=el('a');a.href='#'+secs[first[i]].id;a.append(el('span'));a.onclick=()=>menu(false);li.append(a);$('gears').append(li)});
const menu=v=>{$('gears').hidden=!v;$('tach').setAttribute('aria-expanded',v)};$('tach').onclick=()=>menu($('gears').hidden);
addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});addEventListener('pointerdown',e=>{if(!e.target.closest('#nav'))menu(false)});

let cut=false;
function setLang(l){lang=l;store.set('lang',l);const t=TXT[l];root.lang=l==='zh'?'zh-Hans':l;document.title=t.titre;
  for(const e of document.querySelectorAll('[data-t]'))if(e.dataset.t)e.textContent=t[e.dataset.t];
  for(const e of document.querySelectorAll('[data-pc]'))e.textContent=t.pieces[e.dataset.pc]||e.dataset.pc;
  for(const e of document.querySelectorAll('[data-p]'))e.textContent=P[e.dataset.p].texte[l]||P[e.dataset.p].texte.fr;
  for(const e of document.querySelectorAll('[data-n]'))e.textContent=e.dataset.n.split(' ').map(k=>t[k]).join(l==='zh'?'。':'. ')+(l==='zh'?'。':'.');
  for(const e of document.querySelectorAll('[data-cap]'))e.alt=t.cap(e.dataset.cap);
  $('mots').replaceChildren(...t.mots.map(w=>el('span','',w)));[...$('steps').children].forEach((li,i)=>[...li.children].forEach((e,j)=>e.textContent=t.steps[i][j]));
  [...$('gears').children].forEach((li,i)=>li.querySelector('span').textContent=t.scenes[i]);$('tach').setAttribute('aria-label',t.menu);$('snd').setAttribute('aria-label',t.son);
  for(const b of $('lang').children)b.setAttribute('aria-pressed',b.dataset.l===l);$('go').textContent=isOn()?t.stop:t.go;$('cut').textContent=cut?t.remettre:t.couper;S.relayout?.()}

/* ---------- compteur géant en fond ----------
   Deux dessins fixes superposés (éteint, allumé). Seule la fenêtre de la partie allumée glisse :
   le navigateur ne redessine rien, même en plein écran. */
const RM=15,gauge={w:1,x0:0,x1:1};
function drawGauge(){const W=innerWidth,Hh=$('gl').clientHeight||innerHeight,V=innerHeight,port=W<V,n=port?45:75,x0=W*(port?.05:.045),x1=W*(port?.95:.955),st=(x1-x0)/n,base=V*(port?.485:.735),h0=V*(port?.045:.07),h1=V*(port?.27:.50),sk=port?.10:.16;
  const top=k=>base-h0-(h1-h0)*Math.pow(k,.62),col=k=>k>12.5/RM?'var(--gr)':'currentColor';let seg='',num='';
  for(let i=0;i<n;i++){const a=i/n,xa=x0+i*st,xb=xa+st*(port?.66:.70),t=top(a),u=top(a+.7/n),s=(base-t)*sk;seg+=`<path d="M${xa.toFixed(1)} ${base.toFixed(1)}L${(xa+s).toFixed(1)} ${t.toFixed(1)}L${(xb+s).toFixed(1)} ${u.toFixed(1)}L${xb.toFixed(1)} ${base.toFixed(1)}Z" fill="${col(a+.5/n)}"/>`}
  const fs=port?W*.062:Math.min(W*.032,V*.06);for(let r=0;r<=RM;r+=port?3:1){const k=r/RM,t=top(k),x=x0+k*(x1-x0)+(base-t)*sk;num+=`<text x="${Math.min(W-fs*.6,x).toFixed(1)}" y="${(t-fs*.35).toFixed(1)}" font-size="${fs.toFixed(1)}" fill="${r>12?'var(--gr)':'currentColor'}">${r}</text>`}
  const sv=c=>`<svg width="${W}" height="${V}" aria-hidden="true">${c}</svg>`;$('gOff').innerHTML=sv(seg);$('gOnIn').innerHTML=sv(seg);$('gNum').innerHTML=sv(num);
  Object.assign(gauge,{W,x0,x1,s0:h0*sk,s1:h1*sk,top,base,sk});shown=-1}
let shown=-1;const setGauge=r=>{const k=clamp(r/RM/1000),x=gauge.x0+k*(gauge.x1-gauge.x0)+(k>0?(gauge.base-gauge.top(k))*gauge.sk*.55:0)-gauge.W;if(Math.abs(x-shown)<.3)return;shown=x;$('gOn').style.transform=`translate3d(${x.toFixed(1)}px,0,0)`;$('gOnIn').style.transform=`translate3d(${(-x).toFixed(1)}px,0,0)`};

/* ---------- défilement ---------- */
export const S={s:0,sm:0,v:0,rpm:1400,blip:0,ign:0,cut:0,calm,I,NP,P,tags,secs,wake:()=>{}};
let tops=[],H=1;
const measure=()=>{H=innerHeight;tops=secs.map(s=>s.offsetTop+(s.offsetParent===document.body||!s.offsetParent?0:s.offsetParent.offsetTop))};
const calc=()=>{const y=scrollY,max=root.scrollHeight-H;let i=0;while(i<tops.length-1&&y>=tops[i+1])i++;const a=tops[i],b=i<tops.length-1?tops[i+1]:Math.max(a+1,max+1);return i+clamp((y-a)/(b-a))*(i<tops.length-1?1:.999)};
// fraction de la scène où elle reste seule à l'écran (avant que la suivante n'arrive)
S.hold=i=>{const h=(i<tops.length-1?tops[i+1]:root.scrollHeight)-tops[i];return clamp((h-H)/h)};
/* boîte : [position, rapport]. Le circuit a son propre départ arrêté, de la première à la sixième. */
const box=()=>{const c=I.cir,h=S.hold(c);return[[-1,0],[I.moi-.24,1],[I.dem-.24,2],[I.pro-.24,3],...(NP>3?[[I.pro+Math.ceil(NP/2)-.24,4]]:[]),[c-.14,1],...[1,2,3,4,5].map(i=>[c+h*(.02+i*.163),i+1]),[c+h+(1-h)*.55,0]]};
let lastY=scrollY,lastT=performance.now(),slot=-1,B=[],kick=0,hits=[],drop=0,moved=[],pro=null;
S.kick=0;S.run=0;S.rpmN=0;
const re=()=>{measure();S.s=calc();B=box()};re();S.sm=S.s;drawGauge();
let gw=innerWidth,gh=innerHeight;addEventListener('resize',()=>{re();if(innerWidth!==gw||Math.abs(innerHeight-gh)>120){gw=innerWidth;gh=innerHeight;drawGauge();S.relayout?.()}});new ResizeObserver(re).observe(document.body);
addEventListener('scroll',()=>{S.s=calc()},{passive:true});
// à-coup : force selon la vitesse de défilement au moment du passage
function shift(from,to){const v=Math.abs(S.v),a=clamp(.24+Math.pow(v/3,1.1)*.76,.24,1),up=to>from;S.last={from,to,a,v};if(up){S.blip=0;drop=.55}else S.blip=Math.max(S.blip,.25+a*.35);clunk(a);if(!calm)hits.push({t:0,a:a*(up?1:-1)});
  if(to){const g=$('gear');g.style.setProperty('--p',(1+a*.22).toFixed(2));g.classList.remove('hit');void g.offsetWidth;g.classList.add('hit')}}
function tick(t){requestAnimationFrame(tick);const dt=Math.min(.05,(t-lastT)/1000||.016);lastT=t;
  const vy=(scrollY-lastY)/H/dt;lastY=scrollY;S.v+=(vy-S.v)*(1-Math.exp(-dt*9));
  const soft=S.sm>I.cir-.1&&S.sm<I.fin?4.2:7.5;S.sm+=(S.s-S.sm)*(calm?1:1-Math.exp(-dt*soft));if(Math.abs(S.s-S.sm)>2.5)S.sm=S.s-Math.sign(S.s-S.sm)*2.5;
  let g=0;while(g<B.length-1&&S.s>=B[g+1][0])g++;
  if(g!==slot){const to=B[g][1];if(slot>=0&&to&&Math.abs(g-slot)<=2)shift(B[slot][1],to);slot=g;$('gear').textContent='N123456'[to]}
  const sc=S.s<I.moi-.24?0:S.s<I.dem-.24?1:S.s<I.pro-.24?2:S.s<I.cir-.14?3:S.s<I.fin-.12?4:5;if(sc!==pro){pro=sc;document.body.classList.toggle('fin',sc===5);[...$('gears').querySelectorAll('a')].forEach((a,j)=>j===sc?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'))}
  // régime : monte dans chaque rapport, retombe au passage du suivant
  const lo=B[g][0],hi=B[g+1]?.[0]??lo+1,k=clamp((S.s-lo)/(hi-lo));S.blip*=Math.exp(-dt*3.2);
  let want=B[g][1]===0?1500:(B[g][1]>=2?5000:3000)+Math.pow(k,.85)*(B[g][1]>=2?8200:10200)+Math.min(1000,Math.abs(S.v)*500);want+=S.blip*8500;want=Math.min(14300,want);
  // après une montée de rapport, le régime tombe franchement pendant un temps fixe, même en défilant vite
  if(drop>0){drop-=dt;want=Math.min(want,5000)}if(S.cut>.5)want=0;
  S.rpm+=(want-S.rpm)*(1-Math.exp(-dt*(want>S.rpm?4.5:drop>0?9:5)));const jit=S.cut>.5?0:Math.sin(t*.021)*45+Math.sin(t*.047)*30;rev(Math.max(60,S.rpm+jit),clamp(Math.abs(S.v)*.5+S.blip));
  const sweep=S.ign<1&&S.ign>0?Math.sin(Math.PI*clamp(S.ign))*15000:0;setGauge(Math.max(sweep,S.rpm+jit));
  // vibrations : fortes au ralenti, plus serrées en montant
  S.run+=((isOn()&&S.cut<.5?1:0)-S.run)*(1-Math.exp(-dt*6));S.rpmN=clamp(S.rpm/14000);
  // à-coup : durée fixe d'environ 1,2 s, seule la force dépend de la vitesse de défilement
  kick=0;for(const q of hits){q.t+=dt;kick+=q.a*(1-Math.exp(-q.t/.055))*Math.exp(-q.t/.36)*Math.cos(q.t*8.6)*1.35}hits=hits.filter(q=>q.t<1.5);kick=clamp(kick,-1.1,1.1);S.kick=kick;
  const live=hits.length>0;if(live){const i=Math.floor(S.s);const el=[secs[i],secs[i+1]].filter(Boolean).map(s=>s.querySelector('.pin'));el.push($('gauge'),$('gl'),$('bar'));for(const e of moved)if(!el.includes(e)){e.style.translate=e.style.scale=''}moved=el;const V=Math.min(H,900);for(const e of el){e.style.translate=`0 ${(-kick*V*.085).toFixed(1)}px`;e.style.scale=(1+Math.abs(kick)*.05).toFixed(4)}}
  else if(moved.length){for(const e of moved)e.style.translate=e.style.scale='';moved=[]}
  document.body.classList.toggle('past',S.s>.45);document.body.classList.toggle('pro',S.s>I.pro-.35&&S.s<I.cir+.05);
  // teinte du compteur selon le fond qui occupe le milieu de l'écran
  const y=scrollY+H*.5;let z=0;while(z<tops.length-1&&y>=tops[z+1])z++;const bg=secs[z].dataset.bg;if($('gauge').dataset.on!==bg)$('gauge').dataset.on=bg;
  secs.forEach((s,j)=>{if(s.classList.contains('p')){const h=S.hold(j);s.querySelector('.c').classList.toggle('in',S.s>j-.22*(1-h)-.12&&S.s<j+h+(1-h)*.55)}});
  const c=(S.s-I.cir)/S.hold(I.cir)*4,st=S.s>I.cir-.06&&S.s<I.cir+S.hold(I.cir)+.06?clamp(Math.floor(c),0,3):-1;[...$('steps').children].forEach((e,j)=>e.classList.toggle('in',j===st));
  $('tags').classList.toggle('on',S.s>I.dem+S.hold(I.dem)*.45&&S.s<I.dem+S.hold(I.dem)+.12);
}
requestAnimationFrame(tick);

/* ---------- moteur, contact ---------- */
const ui=()=>{const o=isOn();document.body.classList.toggle('run',o&&!cut);$('snd').setAttribute('aria-pressed',o);$('go').textContent=TXT[lang][o?'stop':'go']};
$('snd').onclick=()=>{if(cut){$('cut').click();if(isOn())return}if(toggle())S.blip=.7;ui()};$('go').onclick=()=>{if(cut)$('cut').click();if(toggle())S.blip=1;ui();S.wake()};
let was=false;$('cut').onclick=()=>{cut=!cut;S.cut=cut?1:0;if(cut){was=isOn();toggle(false)}else{S.blip=1;if(was)toggle(true)}ui();$('cut').textContent=TXT[lang][cut?'remettre':'couper'];S.wake()};
setLang(lang);
load(.4);
// lien direct vers une scène : les fiches viennent d'être créées, le navigateur n'a pas pu y aller seul
if(location.hash.length>1){const e=document.getElementById(decodeURIComponent(location.hash.slice(1)));if(e){e.scrollIntoView();S.s=S.sm=calc()}}

/* ---------- 3D : chargée après le texte ---------- */
let opened=false;const open=()=>{if(opened)return;opened=true;load(1);setTimeout(()=>{root.classList.add('open');root.classList.remove('lock');S.t0=performance.now()+260;setTimeout(()=>$('intro').remove(),1700)},Math.max(260,1100-(performance.now()-t00)))};
setTimeout(open,12000);// jamais bloquant, même avec un réseau très lent
try{const m=await scene;load(.62);await new Promise(r=>setTimeout(r,60));await m.start(S,$('gl'),load);open()}
catch(e){console.warn('3D indisponible',e);root.classList.add('nogl');const im=el('img','poster');im.src='img/moto.webp';im.alt='';document.body.append(im);S.ign=2;im.decode().catch(()=>{}).then(open)}
