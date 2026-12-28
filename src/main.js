import {TXT,LANGS} from './i18n.js';
import {toggle,isOn,rev} from './sound.js';
const $=i=>document.getElementById(i),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const root=document.documentElement;root.classList.add('js');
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
const gearOf=i=>i<3?i:i<I.cir?3:i===I.cir?4:5,first=[0,1,2,3,I.cir,I.fin];
'N12345'.split('').forEach((g,i)=>{const li=el('li'),a=el('a');a.href='#'+secs[first[i]].id;a.append(el('i','',g),el('span'));a.onclick=()=>menu(false);li.append(a);$('gears').append(li)});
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

/* ---------- compte-tours ---------- */
const A=k=>(150+k*240)*Math.PI/180,pt=(k,r)=>(60+Math.cos(A(k))*r).toFixed(1)+' '+(58+Math.sin(A(k))*r).toFixed(1);
{let h='';for(let i=0;i<=15;i++){const k=i/15;h+=`<path d="M${pt(k,54)}L${pt(k,i%3?48:43)}" stroke="${i>12?'#ff2b3f':'currentColor'}" stroke-width="${i%3?1.6:3}"/>`;if(i%3===0)h+=`<text x="${pt(k,34).split(' ')[0]}" y="${+pt(k,34).split(' ')[1]+4}">${i}</text>`}
$('dial').innerHTML=h+'<path id="ndl" d="M60 58L108 58" stroke="#ff2b3f" stroke-width="3.500" stroke-linecap="round"/><circle cx="60" cy="58" r="5" fill="currentColor"/><text class="g" x="60" y="101" id="gr">N</text>'}

/* ---------- défilement ---------- */
export const S={s:0,sm:0,v:0,rpm:1400,blip:0,ign:0,cut:0,calm,I,NP,P,tags,secs,wake:()=>{}};
let tops=[],H=1;
const measure=()=>{H=innerHeight;tops=secs.map(s=>s.offsetTop+(s.offsetParent===document.body||!s.offsetParent?0:s.offsetParent.offsetTop))};
const calc=()=>{const y=scrollY,max=root.scrollHeight-H;let i=0;while(i<tops.length-1&&y>=tops[i+1])i++;const a=tops[i],b=i<tops.length-1?tops[i+1]:Math.max(a+1,max+1);return i+clamp((y-a)/(b-a))*(i<tops.length-1?1:.999)};
// fraction de la scène où elle reste seule à l'écran (avant que la suivante n'arrive)
S.hold=i=>{const h=(i<tops.length-1?tops[i+1]:root.scrollHeight)-tops[i];return clamp((h-H)/h)};
let lastY=scrollY,lastT=performance.now(),gear=-1,needle=0;
measure();S.s=S.sm=calc();
addEventListener('resize',()=>{measure();S.s=calc();S.relayout?.()});new ResizeObserver(()=>{measure();S.s=calc()}).observe(document.body);
addEventListener('scroll',()=>{S.s=calc()},{passive:true});
function tick(t){requestAnimationFrame(tick);const dt=Math.min(.05,(t-lastT)/1000||.016);lastT=t;
  const vy=(scrollY-lastY)/H/dt;lastY=scrollY;S.v+=(vy-S.v)*(1-Math.exp(-dt*9));
  S.sm+=(S.s-S.sm)*(calm?1:1-Math.exp(-dt*7.5));if(Math.abs(S.s-S.sm)>2.5)S.sm=S.s-Math.sign(S.s-S.sm)*2.5;
  const i=Math.floor(S.s+.001),g=gearOf(Math.min(secs.length-1,Math.round(S.s-.12)<0?0:Math.floor(S.s+.22)));
  // régime : monte dans chaque rapport, retombe au passage du suivant
  const lo=first[g],hi=first[g+1]??lo+1,k=clamp((S.s+.22-lo)/(hi-lo));S.blip*=Math.exp(-dt*3.2);
  let want=g===0&&S.s<.02?1400:2600+k*6200;want+=Math.min(5200,Math.abs(S.v)*2300)+S.blip*9500;if(S.cut>.5)want=0;want=Math.min(14600,want);
  S.rpm+=(want-S.rpm)*(1-Math.exp(-dt*(want>S.rpm?7:4)));const jit=S.cut>.5?0:Math.sin(t*.021)*45+Math.sin(t*.047)*30;rev(Math.max(60,S.rpm+jit),clamp(Math.abs(S.v)*.5+S.blip));
  const sweep=S.ign<1&&S.ign>0?Math.sin(Math.PI*clamp(S.ign)):0;needle=Math.max(sweep,(S.rpm+jit)/15000);$('ndl').setAttribute('transform',`rotate(${150+needle*240} 60 58)`);
  if(g!==gear){gear=g;$('gr').textContent='N12345'[g];[...$('gears').querySelectorAll('a')].forEach((a,j)=>j===g?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'))}
  document.body.classList.toggle('past',S.s>.45);document.body.classList.toggle('pro',S.s>I.pro-.35&&S.s<I.cir+.05);
  secs.forEach((s,j)=>{if(s.classList.contains('p')){const h=S.hold(j);s.querySelector('.c').classList.toggle('in',S.s>j-.22*(1-h)-.12&&S.s<j+h+(1-h)*.55)}});
  const c=(S.s-I.cir)/S.hold(I.cir)*4,st=S.s>I.cir-.06&&S.s<I.cir+S.hold(I.cir)+.06?clamp(Math.floor(c),0,3):-1;[...$('steps').children].forEach((e,j)=>e.classList.toggle('in',j===st));
  $('tags').classList.toggle('on',S.s>I.dem+S.hold(I.dem)*.45&&S.s<I.dem+S.hold(I.dem)+.12);
}
requestAnimationFrame(tick);

/* ---------- moteur, contact ---------- */
const ui=()=>{const o=isOn();$('snd').setAttribute('aria-pressed',o);$('go').textContent=TXT[lang][o?'stop':'go']};
$('snd').onclick=()=>{if(toggle())S.blip=.7;ui()};$('go').onclick=()=>{if(toggle())S.blip=1;ui();S.wake()};
$('cut').onclick=()=>{cut=!cut;S.cut=cut?1:0;if(!cut)S.blip=1;$('cut').textContent=TXT[lang][cut?'remettre':'couper'];S.wake()};
setLang(lang);
requestAnimationFrame(()=>root.classList.add('on'));

/* ---------- 3D : chargée après le texte ---------- */
try{const m=await import('./scene.js');await m.start(S,$('gl'))}
catch(e){console.warn('3D indisponible',e);root.classList.add('nogl');const im=el('img','poster');im.src='img/moto.webp';im.alt='';document.body.append(im);S.ign=2}
