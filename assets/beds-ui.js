/* Open-bed browser: reads window.BEDS (assets/beds.js) and builds the hero tiles, area cards and WhatsApp links. */
(()=>{
const d=document,w=window;
const $=(s,r=d)=>r.querySelector(s),$$=(s,r=d)=>[...r.querySelectorAll(s)];
const R=w.matchMedia('(prefers-reduced-motion: reduce)').matches;
const NUMBER='919321804793';
const GENERAL="Hi Sally, I'm looking for a PG bed in Mumbai.";
const wa=t=>`https://wa.me/${NUMBER}?text=${encodeURIComponent(t)}`;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const rs=n=>'₹'+Math.round(n).toLocaleString('en-IN');
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const plural=(n,one,many)=>`${n} ${n===1?one:many}`;
const ARROW='<svg class="ta" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const WA_ICON='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6a9.4 9.4 0 0 0-8.1 14.2L2.6 21.4l4.7-1.2A9.4 9.4 0 1 0 12 2.6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8.7 7.4c.3-.5.6-.5.9-.5h.6c.2 0 .4.1.5.4l.8 1.9c.1.3 0 .5-.1.7l-.6.7c-.1.2-.2.4 0 .6.8 1.4 1.9 2.4 3.3 3.1.2.1.4.1.6-.1l.8-.9c.2-.2.4-.2.7-.1l1.8.9c.3.1.4.3.4.5 0 .9-.5 1.9-1.6 2.2-.9.3-2.1.2-4-.8-2.4-1.3-4-3.6-4.4-4.7-.6-1.3-.4-2.9.3-3.9z" fill="currentColor"/></svg>';

const msg={
 area:a=>`Hi Sally, I'm looking for a bed in ${a}.`,
 home:h=>`Hi Sally, I'm interested in ${h.name} (ref ${h.ref}). Is a bed still open?`,
 video:h=>`Hi Sally, please send me the video of ${h.name} (ref ${h.ref}).`
};

const DATA=w.BEDS;
const list=$('#area-list');
if(!list)return;
if(!DATA||!Array.isArray(DATA.homes)){
 list.innerHTML=`<p class="ar-empty">Open beds could not load. <a href="${wa(GENERAL)}" target="_blank" rel="noopener">Ask Sally on WhatsApp</a>.</p>`;
 return;
}

// Asia/Kolkata calendar date, so a bed freeing "today" counts as open for a visitor abroad too.
const TODAY=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata'}).format(new Date());
const dayLabel=iso=>new Date(iso+'T00:00:00Z').toLocaleDateString('en-IN',{day:'numeric',month:'short',timeZone:'UTC'});
const asOfLabel=iso=>new Date(iso+'T00:00:00Z').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});

const homes=DATA.homes.map(h=>({...h,rooms:h.rooms.map(r=>{
 const stale=r.later.filter(x=>x<=TODAY).length;
 const future=r.later.filter(x=>x>TODAY).sort();
 const dates=[...new Set(future)].map(x=>[x,future.filter(y=>y===x).length]);
 return {...r,nowBeds:r.now+stale,beds:r.now+r.later.length,dates};
})}));
const areas=[...new Set(homes.map(h=>h.area))];

const F={max:0,ac:false,bath:false,now:false,women:false,video:false};
const clean=()=>Object.assign(F,{max:0,ac:false,bath:false,now:false,women:false,video:false});

const roomOk=r=>(!F.max||r.rent<=F.max)&&(!F.ac||r.ac)&&(!F.bath||r.bath==='attached')&&(!F.now||r.nowBeds>0);
const homeOk=h=>(!F.women||h.gender==='women')&&(!F.video||h.video);
const bedsIn=r=>F.now?r.nowBeds:r.beds;

function view(area){
 const hs=[];
 for(const h of homes){
  if(h.area!==area||!homeOk(h))continue;
  const rooms=h.rooms.filter(roomOk);
  if(rooms.length)hs.push({h,rooms});
 }
 const rooms=hs.flatMap(x=>x.rooms);
 return {
  area,hs,
  beds:rooms.reduce((n,r)=>n+bedsIn(r),0),
  from:rooms.length?Math.min(...rooms.map(r=>r.rent)):0,
  now:rooms.reduce((n,r)=>n+r.nowBeds,0),
  women:hs.some(x=>x.h.gender==='women'),
  videos:hs.filter(x=>x.h.video).length
 };
}

const roomLine=r=>{
 const parts=[r.sharing===1?'Single room':`${r.sharing}-sharing`,r.ac?'AC':'Non-AC',r.bath==='attached'?'attached bath':'shared bath'];
 if(r.kind==='hall')parts.push('hall room');
 if(r.kind==='kitchen')parts.push('kitchen room');
 return parts.join(' · ');
};
const moveIn=r=>{
 const out=[];
 if(r.nowBeds)out.push(`<span class="mv now">Move in now<small>${plural(r.nowBeds,'bed','beds')}</small></span>`);
 if(!F.now)for(const [iso,n] of r.dates)out.push(`<span class="mv">From ${dayLabel(iso)}<small>${plural(n,'bed','beds')}</small></span>`);
 return out.join('');
};

// Most homes in an area share one near-line; only a home that differs says its own.
const usualNear={};
for(const a of areas){
 const c={};
 for(const h of homes)if(h.area===a)c[h.near]=(c[h.near]||0)+1;
 usualNear[a]=Object.entries(c).sort((x,y)=>y[1]-x[1])[0][0];
}

function homeHtml({h,rooms}){
 const vid=h.video
  ?`<a class="btn btn-line" href="${wa(msg.video(h))}" target="_blank" rel="noopener">Get the video</a>`
  :`<a class="btn btn-line mute" href="${wa(msg.video(h))}" target="_blank" rel="noopener">Video on request</a>`;
 const from=Math.min(...rooms.map(r=>r.rent));
 const near=h.near!==usualNear[h.area]?`<p class="hm-near">${esc(h.near)}</p>`:'';
 return `<article class="hm" id="home-${slug(h.ref)}" data-ref="${esc(h.ref)}" aria-labelledby="hn-${slug(h.ref)}">
<header><h4 id="hn-${slug(h.ref)}">${esc(h.name)}</h4><p class="hm-f">from <b>${rs(from)}</b> a bed</p></header>
<p class="hm-by"><span class="gen ${h.gender}">${h.gender==='women'?'Women':'Men'}</span>Run by Staytion</p>${near}
<ul class="rms">${rooms.map(r=>`<li><p class="rm-l">${esc(roomLine(r))}</p><p class="rm-r"><b>${rs(r.rent)}</b> a bed</p><p class="rm-m">${moveIn(r)}</p></li>`).join('')}</ul>
<div class="hm-a"><a class="btn btn-wa" href="${wa(msg.home(h))}" target="_blank" rel="noopener">${WA_ICON}WhatsApp Sally</a>${vid}</div>
</article>`;
}

const open=new Set();

function cardHtml(v){
 const id=slug(v.area),isOpen=open.has(v.area);
 const badges=[
  v.now>0&&`<span class="bd now">Move in now: ${v.now}</span>`,
  v.women&&'<span class="bd">Women’s home</span>',
  v.videos&&`<span class="bd">${plural(v.videos,'home','homes')} with video</span>`
 ].filter(Boolean).join('');
 return `<section class="ar${isOpen?' open':''}" id="area-${id}" data-area="${esc(v.area)}" aria-labelledby="ah-${id}">
<h3 id="ah-${id}"><button type="button" class="ar-h" aria-expanded="${isOpen}" aria-controls="ap-${id}">
<span class="ar-n">${esc(v.area)}</span>
<span class="ar-s"><b>${plural(v.beds,'bed','beds')}</b> open · from <b>${rs(v.from)}</b></span>
<span class="ar-b">${badges}<span class="bd mute">${plural(v.hs.length,'home','homes')}</span></span>
<span class="pl" aria-hidden="true"></span></button></h3>
<div class="ar-p" id="ap-${id}" role="region" aria-labelledby="ah-${id}"><div>
<div class="ar-ask"><p class="ar-near">Most homes: ${esc(usualNear[v.area])}</p><a class="btn btn-line" href="${wa(msg.area(v.area))}" target="_blank" rel="noopener">${WA_ICON}Ask Sally about ${esc(v.area)}</a></div>
<div class="hms">${v.hs.map(homeHtml).join('')}</div>
</div></div></section>`;
}

const summary=$('#ar-sum');
function render(){
 const vs=areas.map(view).filter(v=>v.hs.length);
 const beds=vs.reduce((n,v)=>n+v.beds,0),hn=vs.reduce((n,v)=>n+v.hs.length,0);
 if(!vs.length){
  list.innerHTML=`<div class="ar-empty"><p>Nothing matches. Ask Sally, she knows what opens next.</p><a class="btn btn-wa" href="${wa(GENERAL)}" target="_blank" rel="noopener">${WA_ICON}WhatsApp Sally</a></div>`;
 }else list.innerHTML=vs.map(cardHtml).join('');
 watchBar();
 if(summary)summary.textContent=vs.length?`${plural(beds,'bed','beds')} open in ${plural(hn,'home','homes')}, ${plural(vs.length,'area','areas')}.`:'No beds match these filters.';
}

function setBar(text,label){
 const a=$('#wa-fix');if(!a)return;
 a.href=wa(text);
 const s=$('small',a);if(s)s.textContent=label;
}

function openArea(name,scroll){
 open.add(name);
 let card=$(`#area-${slug(name)}`);
 if(!card){clean();syncChips();render();card=$(`#area-${slug(name)}`)}
 if(!card)return null;
 card.classList.add('open');
 watchBar();
 $('.ar-h',card).setAttribute('aria-expanded','true');
 setBar(msg.area(name),name);
 if(scroll)card.scrollIntoView({block:'start',behavior:R?'auto':'smooth'});
 return card;
}

function fromHash(){
 const m=location.hash.match(/^#(area|home)-(.+)$/);
 if(!m)return;
 if(m[1]==='area'){
  const name=areas.find(a=>slug(a)===m[2]);
  if(name)openArea(name,true);
  return;
 }
 const h=homes.find(x=>slug(x.ref)===m[2]);
 if(!h)return;
 const card=openArea(h.area,false);
 const el=card&&$(`#home-${m[2]}`,card);
 if(!el)return;
 setBar(msg.home(h),h.name);
 el.scrollIntoView({block:'center',behavior:R?'auto':'smooth'});
}

list.addEventListener('click',e=>{
 const b=e.target.closest('.ar-h');
 if(!b)return;
 const card=b.closest('.ar'),name=card.dataset.area,on=!card.classList.contains('open');
 card.classList.toggle('open',on);
 b.setAttribute('aria-expanded',on);
 on?open.add(name):open.delete(name);
 watchBar();
 if(on)setBar(msg.area(name),name);
});

list.addEventListener('focusin',e=>{
 const el=e.target.closest('.hm');
 if(!el)return;
 const h=homes.find(x=>x.ref===el.dataset.ref);
 if(h)setBar(msg.home(h),h.name);
});
list.addEventListener('pointerdown',e=>{
 const el=e.target.closest('.hm');
 const h=el&&homes.find(x=>x.ref===el.dataset.ref);
 if(h)setBar(msg.home(h),h.name);
});

const bar$=$('#flt');
const chips=$$('[data-f]',bar$||d);
function syncChips(){
 chips.forEach(c=>c.setAttribute('aria-pressed',F[c.dataset.f]));
 const s=$('#f-max');if(s)s.value=String(F.max);
}
chips.forEach(c=>c.addEventListener('click',()=>{F[c.dataset.f]=!F[c.dataset.f];syncChips();render()}));
const sel=$('#f-max');
sel&&sel.addEventListener('change',()=>{F.max=+sel.value;render()});
const rst=$('#f-reset');
rst&&rst.addEventListener('click',()=>{clean();syncChips();render()});

function hero(){
 const all=areas.map(view);
 const beds=all.reduce((n,v)=>n+v.beds,0),from=Math.min(...all.map(v=>v.from));
 const set=(sel,t)=>{const e=$(sel);if(e)e.textContent=t};
 set('[data-beds]',String(beds));
 set('[data-from]',rs(from));
 set('[data-asof]',asOfLabel(DATA.asOf));
 const t=$('#hero-tiles');
 if(t)t.innerHTML=all.map(v=>`<li><a class="tile" href="#area-${slug(v.area)}"><span class="tn">${esc(v.area)}</span><span class="tm"><b>${plural(v.beds,'bed','beds')}</b> \u00B7 from ${rs(v.from)}</span>${ARROW}</a></li>`).join('');
 ledger();
}

function ledger(){
 const ul=$('#ledger');
 if(!ul)return;
 const byArea=areas.map(a=>homes.filter(h=>h.area===a).flatMap(h=>h.rooms.map(r=>[h,r])));
 const order=[];
 for(let i=0;byArea.some(l=>i<l.length);i++)byArea.forEach(l=>l[i]&&order.push(l[i]));
 const rows=order.map(([h,r])=>{
  const first=r.nowBeds?'Move in now':`From ${dayLabel(r.dates[0][0])}`;
  return `<li><b>${esc(h.name)}</b><span>${esc(roomLine(r))}</span><em>${rs(r.rent)} a bed</em><small>${first}</small></li>`;
 }).join('');
 // The second copy makes the -50% scroll loop seamless.
 ul.innerHTML=rows+rows;
}

const fix=$('#wa-fix'),heroEl=$('.hero-t');
const seen=new Set();
let io=null;
function reveal(){
 if(!fix)return;
 const panelOnScreen=[...seen].some(e=>e!==heroEl);
 fix.classList.toggle('show',!!heroEl&&!seen.has(heroEl)&&!panelOnScreen);
}
function watchBar(){
 if(!fix||!('IntersectionObserver' in w))return;
 io&&io.disconnect();
 seen.clear();
 io=new IntersectionObserver(es=>{es.forEach(e=>e.isIntersecting?seen.add(e.target):seen.delete(e.target));reveal()});
 heroEl&&io.observe(heroEl);
 $$('.ar.open',list).forEach(c=>io.observe(c));
}

hero();
render();
syncChips();
fromHash();
w.addEventListener('hashchange',fromHash);
})();
