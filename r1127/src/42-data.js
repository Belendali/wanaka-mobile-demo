/* games, library and small shared pieces for Home / Library / Chats / Me. Copy and numbers come from the board. */
(()=>{
const WK=window.WK, {h,$,$$,clamp,esc}=WK, I=WK.I;
const svg=(n,p,o)=>WK.icons[n]=[n==='target'?20:24,p];
WK.icons.bell=[24,'<path d="M6.200 10.400a5.800 5.800 0 0 1 11.600 0c0 4 1.700 5.300 1.700 6.300H4.500c0-1 1.700-2.300 1.700-6.300ZM10 19.400a2.100 2.100 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round"/>'];
WK.icons.target=[20,'<circle cx="10" cy="10" r="7.600" fill="none" stroke="currentColor" stroke-width="1.800"/><circle cx="10" cy="10" r="3.600" fill="currentColor"/>'];
WK.icons.back2=[24,'<path d="M14.500 5.500 8 12l6.500 6.500" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round"/>'];
const G=WK.GM={
 dark:{n:'Dark Room',by:'bowie',av:'bowie',sz:44.6,ic:'c-fire',cov:'c-dark',clip:'dark',tip:'stay near the torch, it lights the way',real:1},
 candy:{n:'Candy Cane & Bone',by:'Creator',av:'leon',sz:52.1,ic:'c-candy',cov:'c-candy',room:'rm-candy',tag:'Action',like:'1',plays:'36'},
 land:{n:'Wanaka Land 2',by:'Wanaka',av:'wanaka',sz:71.4,ic:'c-m1',cov:'c-m1',room:'c-m1'},
 still:{n:'Stillwater Garden',by:'Wanaka',av:'wanaka',sz:39.8,ic:'c-m5',cov:'c-m5',room:'t-roof',clip:'still',tag:'Puzzle'},
 sling:{n:'Slingshot Menace',by:'Leon',av:'leon',sz:57.5,dl:'8 MB',ic:'c-m11',cov:'c-sling',room:'rm-sling',clip:'sling',land:1,tag:'Action',like:'632',cm:'48',plays:'14.0k',det:1,tags:['Action','13+','Landscape','8 MB'],how:['Drag back to aim the slingshot','Let go to fire','Knock down every target before time runs out'],tip:'pull back further for a stronger shot'},
 neon:{n:'Wanaka Neon',by:'Wanaka',av:'wanaka',sz:64.7,ic:'c-gneon',cov:'c-neon',room:'rm-neon',clip:'neon',land:1,tag:'RPG',like:'1,072',plays:'12.3k',det:1,tags:['RPG','Landscape','64.7 MB'],d:'A neon castle RPG. Clear every hall before dawn.'},
 fire:{n:'WANA: Fire',by:'Wanaka',av:'wanaka',sz:48.3,dl:'12 MB',ic:'c-gfire',cov:'c-fire',room:'c-gfire',clip:'dark',land:1,multi:1,tag:'Shooter',like:'852',plays:'9.6k',det:1,tags:['Shooter','Online','Landscape','12 MB'],how:['Move with the left stick','Tap Fire to throw flames','Last team standing wins']},
 deep:{n:'Deep Feast',ic:'c-deep',cov:'c-deep',clip:'feast'}, paw:{n:'Paw Dash',pos:'80% 50%',ic:'../../media/cover-paw',cov:'../../media/cover-paw'}, escape:{n:'Escape',ic:'../../media/cover-escape',cov:'../../media/cover-escape'}, clash:{n:'Clash',ic:'../../media/cover-clash',cov:'../../media/cover-clash'},
 float:{n:'Float & Catch',pos:'96% 50%',ic:'../../media/cover-float',cov:'../../media/cover-float'} };
Object.keys(G).forEach(k=>{ const g=G[k]; g.id=k; ['ic','cov','room'].forEach(f=>{ if(g[f]) g[f]=I+g[f]+'.webp'; }); });
WK.ROOMS=[{g:'fire',have:3,of:4,cov:I+'c-fire.webp'},{g:'neon',have:2,of:4,cov:I+'rm-neon.webp'},{g:'candy',have:1,of:2,cov:I+'rm-candy.webp'}];
WK.MEDIA=[
 {t:'Found the hidden path in the forest',img:I+'c-sling.webp',clip:'sling',h:236,d:'0:24',by:'Leon',av:'leon',n:'632'},{t:'Rooftops at golden hour',img:I+'t-roof.webp',h:176,d:'0:18',by:'Wanaka',av:'wanaka',n:'1.2k'},
 {t:'Escaped the ruins in one try',img:I+'c-neon.webp',clip:'neon',h:176,d:'0:42',by:'bowie',av:'bowie',n:'386'},{t:'Candy Cane & Bone boss fight',img:I+'c-fire.webp',clip:'dark',h:236,d:'0:15',by:'Leon',av:'leon',n:'94'},
 {t:'Perfect water puzzle solve',img:I+'c-m5.webp',clip:'still',h:220,d:'0:31',by:'Wanaka',av:'wanaka',n:'1.1k'},{t:'Floating blocks in Wanaka Land 2',img:I+'c-m1.webp',h:190,d:'1:06',by:'bowie',av:'bowie',n:'2.3k'},
 {t:'Torchlight co-op in Dark Room',img:I+'c-fire.webp',clip:'dark',h:200,d:'0:27',by:'bowie',av:'bowie',n:'852'},{t:'Slingshot stunts downtown',img:I+'c-m11.webp',h:220,d:'0:12',by:'Leon',av:'leon',n:'418'}];
WK.gm=(id,cls)=>{ const g=G[id]; return g.clip?WK.vid(g.clip,'cv '+(cls||'')):`<img class="cv kbn ${cls||''}" src="${g.cov}" alt="" ${g.pos?`style="object-position:${g.pos}"`:''}>`; };
/* players in a room */
WK.PLAYERS=[['Mia',I+'fr-bowie.webp'],['Jun',I+'fr-nana.webp'],['Dia',I+'av-cienly.webp']];

/* ---- library: what is saved, installed, played ---- */
const base=()=>({saved:['candy','land','still'],inst:['sling','neon','fire'],upd:[['sling','12.3'],['fire','4.8']],hist:[['dark','Played 2h ago',0],['still','Played 6h ago',0],['sling','Played Mon',1],['fire','Played Sun',1]]});
const L=WK.lib=base(); L.on=[]; L.reset=()=>{ Object.keys(DL).forEach(k=>DL[k].stop()); Object.assign(L,base()); L.fire(); };
L.fire=()=>L.on.forEach(f=>f());
L.has=id=>L.saved.includes(id); L.save=(id,on)=>{ L.saved=L.saved.filter(x=>x!==id); if(on) L.saved.unshift(id); L.fire(); };
L.install=id=>{ if(!L.inst.includes(id)) L.inst.push(id); L.fire(); };
L.played=id=>{ L.hist=L.hist.filter(x=>x[0]!==id); L.hist.unshift([id,'Played just now',0]); L.fire(); };
const DL={};
/* one download per game; ms = how long it takes */
L.dl=(id,ms=2600,key)=>{ key=key||id; if(DL[key]) return DL[key]; const t0=performance.now(); let dead=false; const d=DL[key]={p:0,cb:[],stop(){ dead=true; delete DL[key]; }};
 const tick=()=>{ if(dead) return; d.p=clamp((performance.now()-t0)/ms,0,1); const e=1-Math.pow(1-d.p,1.5); d.cb.forEach(f=>f(e)); if(d.p>=1){ delete DL[key]; if(key===id) L.install(id); else if(key==='u:'+id){ L.upd=L.upd.filter(x=>x[0]!==id); } d.cb.forEach(f=>f(1,true)); if(key!==id) L.fire(); return; } setTimeout(tick,40); }; setTimeout(tick,0); return d; };
L.busy=k=>DL[k];
const ring='<svg class="rg2" width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14.500" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-dasharray="91.100" stroke-dashoffset="91.100" transform="rotate(-90 16 16)"/></svg>';
/* a game row: icon, name, line, download, Play */
WK.row=(id,sub,o={})=>{ const g=G[id], inst=L.inst.includes(id); return `<div class="lr" data-g="${id}"><button type="button" class="lri tap" aria-label="${esc(g.n)}"><img class="cv" src="${g.ic}" alt=""></button><b>${esc(g.n)}</b><span>${sub}</span>${inst||o.nodl?'':`<button type="button" class="lrd tap" aria-label="Download">${WK.ic('download',16)}${ring}</button>`}<button type="button" class="btn w lrp">${o.btn||'Play'}</button></div>`; };
WK.ringDl=(b,d)=>{ b.classList.add('go'); const c=$('circle',b); d.cb.push((p,end)=>{ if(c) c.style.strokeDashoffset=91.1*(1-p); if(end&&b.isConnected){ b.innerHTML=WK.ic('check',16); WK.pop(b,1.2); setTimeout(()=>WK.tween(220,t=>{ b.style.opacity=1-t; b.style.transform=`scale(${1-t*.4})`; }).then(()=>b.remove()),600); } }); };
app_row();
function app_row(){ $('#app').addEventListener('click',e=>{ const r=e.target.closest('.lr'); if(!r) return; const id=r.dataset.g, g=G[id];
  const d=e.target.closest('.lrd'); if(d){ if(d.classList.contains('go')) return; WK.ringDl(d,L.dl(id)); return; }
  const p=e.target.closest('.lrp'); if(p&&p.dataset.u) return;
  if(p||e.target.closest('.lri')) WK.launch(id,{from:$('.lri',r)}); }); }
/* a video card in two columns */
WK.mcard=(m,k)=>`<button type="button" class="mdc" data-m="${k}"><i style="height:${m.h}px">${m.clip?WK.vid(m.clip,'cv'):`<img class="cv kbn" src="${m.img}" alt="">`}<em>${WK.ic('play',9)}${m.d}</em></i><b>${esc(m.t)}</b><span><img src="${I}av-${m.av}.webp" alt="">${esc(m.by)}<u>${WK.ic('like',14)}${m.n}</u></span></button>`;
WK.mcols=list=>{ const c=[[],[]], H=[0,0]; list.forEach(([m,k])=>{ const j=H[0]<=H[1]?0:1; c[j].push(WK.mcard(m,k)); H[j]+=m.h+90; }); return `<div class="mcs"><div>${c[0].join('')}</div><div>${c[1].join('')}</div></div>`; };
})();
