/* Play & keep: 1 play then download · 2 swipe right to keep · 3 a Save that is always there. Same feed, same games. */
(()=>{
const WK=window.WK, {h,$,$$,clamp,lerp,esc,wait}=WK, nav=WK.nav, I=WK.I, G=WK.GM, L=WK.lib, F=WK.feed, ENG=WK.ENG, app=$('#app'), root=$('#root');
const REEL=F.REEL, items=F.items, feed=$('.feed',root), hp=$('.hp1',root), tis=$$('.ti',root), COL=['#fede66','#ece290','#9fdcce'];
const T={dl:10000,offer:9000,demo:26000,least:8000,hint:520};      /* ms: download · when the offer may show · demo length · earliest a loss ends it · when the hand shows */
const POSE={sling:1500,neon:520};      /* a still start plays this long behind the picture, then stops on that frame */
const buzz=n=>{ try{ navigator.vibrate&&navigator.vibrate(n); }catch(_){} };
const at=()=>F.i, card=k=>$('.fcard',items[k]);
let mode=1, cur=null, pre=null, busy=false, kept={}, full=null;

/* ---------- live games: a few stay loaded, one runs ---------- */
const pool={}; let order=[];
const dim=z=>{ const o=z.host.closest('.fi'); if(o) o.classList.remove('live'); };
const load=eng=>{ order=order.filter(x=>x!==eng).concat(eng); if(pool[eng]) return pool[eng];
  const host=h('<div class="xhost"></div>'), z=pool[eng]={eng,host,inst:null,on:null};
  z.ok=()=>z.pr||(z.pr=WK.games[eng].create(host,{onEvent:(t,d)=>z.on&&z.on(t,d)}).then(i=>{ if(z.dead){ i.destroy(); return null; } z.inst=i; i.resize(); return i; }));
  while(order.length>3){ const e=order.find(x=>x!==eng&&!(cur&&cur.z.eng===x)&&!(pre&&pre.z.eng===x)&&!(full&&full.eng===x)); if(!e) break; order=order.filter(x=>x!==e); const d=pool[e]; delete pool[e]; d.dead=true; dim(d); if(d.inst) d.inst.destroy(); d.host.remove(); }
  return z; };
const seat=k=>{ const z=load(ENG[REEL[k].id]), c=card(k); if(z.host.parentNode!==c&&!(full&&full.eng===z.eng)){ dim(z); c.insertBefore(z.host,c.firstChild); } return z; };
/* at rest a game does not play itself: it stands on its first frame, or is already moving and waits for a finger */
const seen=k=>at()===k&&REEL[k].game&&F.open&&!nav.stack.length&&!full&&!cur;
const ready=k=>{ const s=kept[REEL[k].id]; return !!(s&&s.ready); };
let prT=0, hiT=0;
const arrive=k=>{ clearTimeout(prT); clearTimeout(hiT); prT=0; if(!REEL[k].game) return; hiT=setTimeout(()=>{ if(seen(k)&&!ready(k)) items[k].classList.add('hint'); },T.hint); prT=setTimeout(()=>{ prT=0; if(seen(k)&&!(pre&&pre.k===k)) wake(k); },620); };
const wake=k=>{ sleep(); const r=REEL[k], z=seat(k), q=pre={k,z,on:false}; z.ok().then(async i=>{ if(!i||pre!==q) return; i.resize();
  if(r.start==='move'){ if(i.setCalm) i.setCalm(true); i.setMode('attract'); i.start(); }
  else { if(!z.posed){ i.setMode('attract'); i.setMode('play'); i.start(); await wait(POSE[z.eng]||500); if(pre!==q) return; i.setMode('pause'); i.stop(); z.posed=true; } i.snapshot(); }
  q.on=true; items[k].classList.add('live'); }); };
const sleep=()=>{ clearTimeout(hiT); const q=pre; pre=null; if(!q) return; items[q.k].classList.remove('hint'); const i=q.z.inst; if(i){ if(!q.z.posed) i.setMode('attract'); i.stop(); } };
/* it rests while something else is on screen, and comes back with the card */
setInterval(()=>{ const ok=F.open&&!nav.stack.length&&!full&&!document.hidden; if(pre&&pre.on&&!pre.z.posed&&pre.z.inst) ok?pre.z.inst.start():pre.z.inst.stop(); if(ok&&!pre&&!cur&&!prT) arrive(at()); if(ok&&obWant&&!document.documentElement.matches('.phone.xfs:not(.xfs-on)')) obShow(); },400);

/* ---------- the button on a game card ---------- */
const LAB={own:['play','Play full game',15],load:['','Loading…'],offer:['download','Download full game',18],end:['download','Download full game',20],dl:['','Downloading'],ready:['play','Jump in',15],hide:null};
const set=(k,s)=>{ const b=$('.xb',items[k]); if(!b||b.dataset.s===s) return; b.dataset.s=s; const l=LAB[s]; if(!l) return; const sp=$('span',b); sp.style.opacity=0; setTimeout(()=>{ sp.innerHTML=(l[0]?WK.ic(l[0],l[2]):'')+`<q>${l[1]}</q>`; sp.style.opacity=''; paint(); },110); };
const rest=k=>REEL[k].game&&set(k,ready(k)&&mode!==3?'own':'hide');
/* how to play: a soft ring and a dot that moves the way the finger should. The finger itself is only for the app (onboarding) */
const RING=r=>`<div class="xhint g-${r.gest} ${r.start}"><i><em></em></i></div>`, NEXT=n=>`<svg class="ic" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5.500 6.300v11.400L14.500 12z" fill="currentColor" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round"/><path d="M18.800 5.500v13" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/></svg>`;
items.forEach((el,k)=>{ const r=REEL[k], c=card(k), v=$('video',el);
  c.appendChild(h(`<div class="xtag">${r.game?WK.ic('game',15):WK.ic('play',10)}<span>${r.game?'Playable':'Video'}</span></div>`));
  if(r.game){ el.classList.add('xgm'); v.dataset.hold=1; v.poster=I+'st-'+r.id+'.webp'; v.removeAttribute('src'); v.load(); c.appendChild(h(RING(r))); return; }
  el.classList.add('xvd'); c.appendChild(h(`<div class="xmd"><button type="button" class="xfg"><img src="${I+r.cover}.webp" alt=""><b>${esc(G[r.clip].n)}</b><span>Play the demo</span></button><div class="xpg"><i></i></div></div>`)); c.appendChild(h(`<em class="xpz">${WK.ic('play',30)}</em>`));
  /* its game is right here in the feed: slide to it */
  $('.xfg',c).addEventListener('click',e=>{ e.stopPropagation(); if(!ENG[r.clip]) return WK.launch(r.clip,{from:c}); let j=REEL.findIndex((x,n)=>n>k&&x.game&&x.id===r.clip); if(j<0) j=REEL.findIndex(x=>x.game&&x.id===r.clip); mode===2?next(k,j):F.go(j); }); });
const pauseV=(k,on)=>{ const el=items[k], v=$('video',el); el.classList.toggle('psd',on); if(on){ v.dataset.hold=1; v.pause(); } else { delete v.dataset.hold; } };
/* only the video that is mostly on screen runs, and it starts from the start */
const VS=items.map((e,k)=>k).filter(k=>!REEL[k].game), gate=p=>VS.forEach(k=>{ const v=$('video',items[k]), far=Math.abs(k-p)>.55; if(far===!!v.dataset.far) return; if(far){ v.dataset.far=v.dataset.hold=1; v.pause(); try{ v.currentTime=0; }catch(_){} } else { delete v.dataset.far; if(!items[k].classList.contains('psd')) delete v.dataset.hold; WK.playVideos(); } });
(function line(){ requestAnimationFrame(line); const el=items[at()]; if(!el.classList.contains('xvd')) return; const v=$('video',el); if(v.duration) $('.xpg i',el).style.transform=`scaleX(${(v.currentTime/v.duration).toFixed(4)})`; })();
items.forEach((el,k)=>{ const r=REEL[k]; if(!r.game) return; const c=card(k);
  c.appendChild(h(`<div class="xend"><div class="xs"><u></u><b></b></div><div class="xlr"><button type="button" class="xl" aria-label="Next">${NEXT(26)}</button><button type="button" class="xr" aria-label="Save and download">${WK.ic('starS',28)}</button></div><button type="button" class="xag">Play again</button></div>`));
  c.appendChild(h(`<button type="button" class="xb" data-s="hide"><i></i><span></span></button>`));
  $('.xb',c).addEventListener('click',e=>{ e.stopPropagation(); press(k); });
  $('.xag',c).addEventListener('click',e=>{ e.stopPropagation(); again(); });
  $('.xr',c).addEventListener('click',e=>{ e.stopPropagation(); keepSwipe(k); }); $('.xl',c).addEventListener('click',e=>{ e.stopPropagation(); dropSwipe(k); }); });
const press=k=>{ const b=$('.xb',items[k]), s=b.dataset.s, id=REEL[k].id; buzz(6);
  if(s==='own') return openFull(id,{from:card(k)}); if(s==='ready') return openFull(id,{from:card(k)});
  if(s==='offer'||s==='end'){ keep(id); set(k,'dl'); if(cur&&cur.state==='over') again(); } };

/* ---------- play the demo in the feed ---------- */
async function play(k,finger){ const r=REEL[k]; if(!r.game||(cur&&cur.k===k)) return; if(cur) stop();
  const was=pre&&pre.k===k?pre:null; if(was) pre=null; else sleep(); clearTimeout(hiT); clearTimeout(prT); prT=0;
  const el=items[k], z=seat(k), c=cur={k,id:r.id,z,state:'load',t:0,score:0,shown:0}; el.classList.remove('hint'); el.classList.add('act'); if(!z.inst) set(k,'load');
  hushNudge();
  const inst=await z.ok(); if(cur!==c||!inst) return;
  z.on=(t,d)=>{ if(cur===c||(full&&full.eng===z.eng)) ev(t,d); };
  inst.resize(); if(z.posed) inst.setMode('play'); else { if(was&&was.on) veil(k); inst.setMode('attract'); inst.setMode('play'); } z.posed=false; inst.start(); c.state='play'; c.n=performance.now();
  el.classList.add('live','playing'); hp.classList.add('playingNow'); app.classList.add('playingNow'); set(k,mode===1&&kept[r.id]&&kept[r.id].d?'dl':'hide'); buzz(8); if(finger) give(finger); else guide(el);
  clearInterval(c.tick); c.tick=setInterval(()=>step(c),120); }
/* the world restarts under a short fade, never a cut */
const veil=k=>{ const p=shot(k), z=cur&&cur.z; p.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;z-index:1'; card(k).insertBefore(p,z?z.host.nextSibling:null); WK.tween(260,t=>{ p.style.opacity=1-t; }).then(()=>p.remove()); };
/* after a tap the finger belongs to the game: its ring shows the move until the first touch */
let gdT=0; const unguide=()=>{ clearTimeout(gdT); $$('.fi.xgd',root).forEach(e=>e.classList.toggle('xgd',false)); }, guide=el=>{ unguide(); el.classList.add('xgd'); gdT=setTimeout(unguide,3600); };
feed.addEventListener('pointerdown',e=>{ if(cur&&cur.state==='play'&&e.target.closest('.xhost')) unguide(); },true);
/* the finger that is already down goes straight to the game */
const give=e=>{ const t=document.elementFromPoint(e.x,e.y); if(!t||!card(at()).contains(t)) return; t.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,composed:true,pointerId:e.id,pointerType:e.type,isPrimary:true,button:0,buttons:1,clientX:e.x,clientY:e.y})); };
/* version 1: a game that is already moving is steered straight away, sideways */
const steers=k=>mode===1&&REEL[k].start==='move'&&seen(k)&&!ready(k)&&!busy;
feed.addEventListener('pointerdown',e=>{ if(!e.isTrusted||e.button||!e.isPrimary) return; const k=at(); if(!steers(k)||WK.sheets.length||!card(k).contains(e.target)||e.target.closest('button')) return; const m=7*(WK.view.scale||1);
  const mv=x=>{ if(x.pointerId!==e.pointerId) return; const dx=Math.abs(x.clientX-e.clientX), dy=Math.abs(x.clientY-e.clientY); if(Math.max(dx,dy)<m) return; off(); if(dx>dy&&!WK.G.owner&&steers(k)&&Math.abs(F.p-k)<.02) play(k,{x:x.clientX,y:x.clientY,id:e.pointerId,type:e.pointerType}); },
   up=x=>{ if(x.pointerId===e.pointerId) off(); }, off=()=>{ removeEventListener('pointermove',mv,true); removeEventListener('pointerup',up,true); removeEventListener('pointercancel',up,true); };
  addEventListener('pointermove',mv,true); addEventListener('pointerup',up,true); addEventListener('pointercancel',up,true); });
const step=c=>{ if(cur!==c) return clearInterval(c.tick); const n=performance.now(), dt=Math.min(300,n-c.n); c.n=n; if(c.state!=='play'||document.hidden||nav.stack.length||WK.sheets.length||!F.open) return; c.t+=dt;
  if(mode===1&&!c.shown&&!kept[c.id]&&c.t>T.offer+4000) offer(c);
  if(c.t>T.demo) over(); };
const offer=c=>{ if(c.shown||kept[c.id]||c.state!=='play') return; c.shown=1; set(c.k,'offer'); };
/* a good moment is the best time to offer more */
function ev(t,d){ const c=cur; if(!c) return; if(t==='score'&&d!=null) c.score=typeof d==='number'?d:d.total!=null?d.total-d.left:c.score;
  if(c.state!=='play') return;
  if(t==='score'&&mode===1&&c.t>T.offer) setTimeout(()=>cur===c&&offer(c),420);
  if((t==='lose'||t==='win')&&c.t>T.least&&!(kept[c.id]&&mode===1)) setTimeout(()=>{ if(cur===c&&c.state==='play') over(); },760); }
function over(){ const c=cur; if(!c||c.state!=='play') return; if(kept[c.id]&&mode===1&&!kept[c.id].ready){ c.t=T.demo-12000; return; }
  c.state='over'; c.z.inst.setMode('pause'); items[c.k].classList.remove('playing'); app.classList.remove('playingNow'); hp.classList.remove('playingNow');
  const e=$('.xend',items[c.k]), u=$('u',e), b=$('b',e), r=REEL[c.k], num=r.unit&&c.score>0; e.classList.add('on'); u.textContent=num?r.unit:'That was the demo'; b.className=num?'':'t'; if(num) WK.tween(700,t=>b.textContent=Math.round(c.score*t).toLocaleString('en-US')); else b.textContent=r.name;
  const own=kept[c.id]; if(mode===1) set(c.k,own&&own.ready?'ready':'end'); else set(c.k,own&&own.ready&&mode!==3?'own':'hide');
  if(mode===2&&!own&&!nudged) setTimeout(()=>cur===c&&nudge(c.k),700); sv(); }
function again(){ const c=cur; if(!c) return; $('.xend',items[c.k]).classList.remove('on'); const i=c.z.inst; i.setMode('attract'); i.setMode('play'); i.start(); c.state='play'; c.t=0; c.n=performance.now(); c.score=0; c.shown=0; items[c.k].classList.add('playing'); app.classList.add('playingNow'); hp.classList.add('playingNow'); if($('.xb',items[c.k]).dataset.s!=='dl') set(c.k,kept[c.id]&&kept[c.id].d&&mode===1?'dl':'hide'); sv(); }
function stop(){ const c=cur; if(!c) return; cur=null; unguide(); clearInterval(c.tick); const el=items[c.k]; if(c.z.inst){ c.z.inst.setMode('attract'); c.z.inst.stop(); } c.z.posed=false; el.classList.remove('live','playing','act'); app.classList.remove('playingNow'); hp.classList.remove('playingNow'); $('.xend',el).classList.remove('on'); rest(c.k); WK.playVideos(); }

/* ---------- keep = save (and download, for a game) ---------- */
function keep(id,k){ let s=kept[id]; if(!s){ const r=REEL.find(x=>x.id===id); s=kept[id]={id,r,game:r.game,n:Object.keys(kept).length,p:0}; if(r.game) L.save(id,true); }
  if(s.game&&!s.ready&&!s.d){ s.d=L.dl(id,T.dl); s.t0=performance.now(); s.d.cb.push((p,end)=>{ s.p=end?1:clamp((performance.now()-s.t0)/T.dl,0,1); if(end){ s.ready=true; s.d=null; done(s); } paint(); }); }
  else if(!s.game) s.ready=true;
  REEL.forEach((r,j)=>{ if(r.id===id){ const e=$('.f-save em',items[j]); if(e) e.innerHTML=WK.ic('saveA',20); } }); paint(); }
let tst=null;
function done(s){ REEL.forEach((r,j)=>{ if(r.id===s.id&&!(cur&&cur.k===j)) rest(j); });
  if(cur&&cur.id===s.id&&mode===1&&!nav.stack.length&&F.open){ set(cur.k,'ready'); buzz([8,40,8]); const c=cur; setTimeout(()=>{ if(cur===c&&!nav.stack.length) openFull(s.id,{from:card(c.k)}); },900); return; }
  if(cur&&cur.id===s.id&&cur.state==='over'&&mode!==3) set(cur.k,'own');
  sv(); const lr=$(`.lr[data-g="${s.id}"] .lrd`,root); if(lr&&!lr.classList.contains('go')) lr.hidden=true; buzz(8); if(WK.tabAt()===1) return; s.unseen=true; badge(); if(full||(F.open&&!nav.stack.length&&REEL[at()].id===s.id)) return;
  tst=WK.toast(`<img src="${I+s.r.cover}.webp" alt=""><span>${esc(s.r.name)} is ready</span><b>Play</b>`,{cls:'ft',ms:3200,action:()=>openFull(s.id,{from:null})}); }

/* ---------- the ring on the Library tab ---------- */
const ring=h('<svg class="xring" viewBox="0 0 42 42"><circle class="a" cx="21" cy="21" r="19"/><circle class="b" cx="21" cy="21" r="19"/></svg>'), bd=h('<u class="xbd"></u>'); bd.style.textDecoration='none';
const putRing=()=>{ tis[1].appendChild(ring); tis[1].appendChild(bd); }; putRing();
const tab0=WK.tab; WK.tab=(k,o)=>{ if(k!==0&&cur) stop(); if(k!==0) obEnd(); tab0(k,o); putRing(); if(k===1){ Object.values(kept).forEach(s=>{ s.unseen=false; if(s.d){ const b=$(`.lr[data-g="${s.id}"] .lrd:not(.go)`,root); if(b) WK.ringDl(b,s.d); } }); badge(); } };
const badge=()=>{ const n=Object.values(kept).filter(s=>s.unseen).length; bd.textContent=n; bd.classList.toggle('on',n>0); };
function paint(){ const on=Object.values(kept).filter(s=>s.d); ring.classList.toggle('on',on.length>0); if(on.length) $('.b',ring).style.strokeDashoffset=119.4*(1-on.reduce((a,s)=>a+s.p,0)/on.length);
  if(cur){ const s=kept[cur.id], b=$('.xb',items[cur.k]); if(s&&b){ b.style.setProperty('--p',b.dataset.s==='dl'?s.p:0); const q=$('q',b); if(q&&b.dataset.s==='dl') q.textContent=`Downloading ${Math.round(s.p*100)}%`; } }
  Object.values(kept).forEach(s=>$$(`.xcell[data-k="${s.id}"]`,root).forEach(c=>{ const o=$('svg.r circle',c); if(o) o.style.strokeDashoffset=94.2*(1-s.p); if(s.ready&&c.classList.contains('dl')){ c.classList.remove('dl'); $('em',c).innerHTML=WK.ic('play',15); WK.pop($('em',c),1.2); } }));
  svRing(); }

/* ---------- full game: the same run, the card just grows ---------- */
const CAP=`<div class="cap"><button type="button" class="c1" aria-label="More">${WK.ic('more',20)}</button><i></i><button type="button" class="c2" aria-label="Leave">${WK.ic('target',20)}</button></div>`;
function openFull(id,o={}){ if(full) return; if(tst) tst.remove(); const g=G[id], eng=ENG[id], s=kept[id]; if(s){ s.unseen=false; badge(); }
  const from=o.from&&o.from.isConnected?o.from:null, r=from?WK.rect(from):{x:146,y:340,w:100,h:160}, carry=cur&&cur.id===id&&cur.z.inst&&(cur.state==='play'||cur.state==='over')?cur:null; if(cur&&!carry) stop(); if(!carry) sleep();
  if(carry){ clearInterval(carry.tick); $('.xend',items[carry.k]).classList.remove('on'); set(carry.k,'hide'); }
  const z=load(eng), pg=WK.page('xfull',`<div class="pf xf"><div class="xld" style="background-image:url(${g.cov})"></div></div><em class="xft">Full game</em>${CAP}`,{as:'pop',nobar:true}); full=z; pg.see=true; L.played(id);
  const el=pg.el, pf=$('.pf',el), cap=$('.cap',el), ld=$('.xld',el), ft=$('.xft',el); if(!carry) dim(z); pf.insertBefore(z.host,ld); if(carry) ld.style.opacity=0; else z.host.style.opacity=0;
  let lastW=0; pg.custom=(p,top)=>{ const q=clamp(p,0,1.03); top.style.background=`rgba(20,14,16,${clamp(p*1.4,0,1)})`; pf.style.left=lerp(r.x,0,q)+'px'; pf.style.top=lerp(r.y,0,q)+'px'; const w=lerp(r.w,393,q), hh=lerp(r.h,852,q); pf.style.width=w+'px'; pf.style.height=hh+'px'; pf.style.borderRadius=lerp(Math.min(40,r.w/4),0,clamp(q,0,1))+'px'; cap.style.opacity=clamp((p-.6)*2.5,0,1); if(from&&from.isConnected) from.style.visibility=p<.995&&p>.001?'hidden':''; if(z.inst&&Math.abs(w-lastW)>1){ lastW=w; z.inst.resize(); } };
  const up0=z.ok().then(i=>{ if(!i||full!==z) return; i.resize(); if(!carry||carry.state==='over'){ i.setMode('attract'); i.setMode('play'); } i.start(); if(carry){ carry.state='full'; } });
  pg.onShow=()=>{ nav.refresh(); if(z.inst) z.inst.resize(); up0.then(()=>{ ld.style.opacity=0; z.host.style.opacity=''; if(z.inst) z.inst.resize(); WK.tween(1500,t=>{ ft.style.opacity=t<.2?t/.2:t>.7?(1-t)/.3:1; ft.style.transform=`scale(${.92+.1*t})`; },t=>t); }); };
  let sh=null; pg.leaving=()=>{ try{ sh=z.inst&&z.inst.snapshot(); if(z.inst){ z.inst.setMode('pause'); z.inst.stop(); } }catch(_){} if(sh){ const im=h(`<img class="cv" src="${sh}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">`); pf.appendChild(im); z.host.style.opacity=0; } };
  pg.onGone=()=>{ full=null; if(from) from.style.visibility=''; z.host.style.opacity=''; if(z.inst){ z.inst.setMode('attract'); z.inst.stop(); } if(carry){ if(cur===carry) stop(); const c=card(carry.k); c.insertBefore(z.host,c.firstChild); rest(carry.k); } else { z.posed=false; z.host.remove(); } arrive(at()); };
  $('.c1',el).addEventListener('click',()=>WK.shareSheet(`${g.n}${g.by?' · '+g.by:''}`)); $('.c2',el).addEventListener('click',()=>nav.pop());
  buzz(12); return nav.push(pg,{as:'pop',spring:{response:.52,damping:.82}}); }
const launch0=WK.launch; WK.launch=(id,o)=>ENG[id]?openFull(id,o):launch0(id,o);

/* ---------- pictures that fly ---------- */
const shot=k=>{ const c=document.createElement('canvas'); c.width=377; c.height=610; const g=c.getContext('2d'); let s=$('video',items[k]), w=s.videoWidth, hh=s.videoHeight;
  const z=cur&&cur.k===k?(cur.state!=='load'||items[k].classList.contains('live'))&&cur.z:pre&&pre.k===k&&pre.on&&pre.z;
  try{ if(z&&z.inst){ const cv=$('canvas',z.host); z.inst.snapshot(); if(cv){ s=cv; w=cv.width; hh=cv.height; } } }catch(_){}
  try{ if(!w||(s.readyState!=null&&s.readyState<2)) throw 0; const m=Math.max(377/w,610/hh); g.drawImage(s,(377-w*m)/2,(610-hh*m)/2,w*m,hh*m); return c; }catch(_){ const im=h(`<img src="${REEL[k].game?I+'st-'+REEL[k].id:WK.V+REEL[k].clip}.webp" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">`); return im; } };
/* from = {x,y,w,h,rot}; to = {x,y} */
const fly=(pic,from,to,o={})=>{ const e=h(`<div class="xgh" style="left:${from.x}px;top:${from.y}px;width:${from.w}px;height:${from.h}px;border-radius:${from.rad||40}px"></div>`); e.appendChild(pic); root.appendChild(e); const x0=from.x+from.w/2, y0=from.y+from.h/2, r0=from.rot||0, up=o.up==null?-70:o.up, sc=o.s==null?.07:o.s;
  return WK.tween(o.ms||520,t=>{ const q=1-Math.pow(1-t,1.6), x=lerp(x0,to.x,q), y=lerp(y0,to.y,q*q*.45+q*.55)+up*Math.sin(Math.PI*q), s=lerp(1,sc,1-Math.pow(1-q,1.7)); e.style.transform=`translate(${x-x0}px,${y-y0}px) rotate(${lerp(r0,o.rot||0,q)}deg) scale(${s})`; e.style.opacity=q>.86?Math.max(0,(1-q)/.14):1; },t=>t).then(()=>e.remove()); };
const libAt=()=>{ const q=WK.rect(tis[1]); return {x:q.x+q.w/2,y:q.y+q.h/2}; };
const land=()=>{ const s=tis[1].firstElementChild; if(s&&s.tagName==='svg') WK.tween(320,t=>{ s.style.transform=`scale(${1+.34*Math.sin(t*Math.PI)})`; },t=>t).then(()=>s.style.transform=''); const p=libAt(); WK.sparks(root,p.x,p.y-8,COL); buzz(10); };
/* the next card waits under this one and comes up in place */
let up=null, upS=.9, upO=.3;
const under=(k,q)=>{ if(up&&up.k===k) return; const c=items[k+1]&&card(k+1); if(!c) return; if(q<=0){ c.style.transform=c.style.opacity=''; return; } upS=.9+.07*q; upO=.3+.5*q; c.style.transform=`translate3d(0,${-F.STEP}px,0) scale(${upS})`; c.style.opacity=upO; };
const settle=()=>{ if(up){ up.a.stop(); const {c,f}=up; up=null; c.style.transform=c.style.opacity=f.style.opacity=''; } };
const next=(k,j=items[k+1]?k+1:0)=>{ settle(); const n=items[j], c=card(j), f=$('.finfo',n), s0=j===k+1?upS:.94, o0=j===k+1?upO:.2; c.style.transform=`scale(${s0})`; c.style.opacity=o0; f.style.opacity=0; F.jump(j);
  const z=up={k:j-1,c,f}; z.a=WK.spring(0,1,t=>{ if(up!==z) return; c.style.transform=`scale(${lerp(s0,1,t)})`; c.style.opacity=clamp(lerp(o0,1,t*1.3),0,1); f.style.opacity=clamp(t,0,1); },{response:.4,damping:.74}); z.a.done.then(()=>{ if(up===z) settle(); }); };

/* ---------- 2: left = next, right = save; no up and down ---------- */
const mk=h('<div class="xmk"><i></i><span></span></div>'); hp.appendChild(mk); let mkD=0;
const mark=(dx,k)=>{ const m=Math.abs(dx), q=clamp(m/104,0,1), d=dx>0?1:-1; if(m<4){ mk.style.opacity=0; mkD=0; return; } if(d!==mkD){ mkD=d; mk.classList.toggle('l',d<0); $('i',mk).innerHTML=d>0?WK.ic('starS',42):NEXT(38); $('span',mk).textContent=d>0?(kept[REEL[k].id]?'Saved':'Save'):'Next'; }
  mk.style.opacity=clamp((m-10)/50,0,1); mk.style.transform=`translateX(${dx*.28}px) scale(${.6+.4*q})`; };
const pose=(c,dx)=>{ c.style.transformOrigin='50% 130%'; c.style.transform=`translate3d(${dx}px,0,0) rotate(${dx*.026}deg)`; };
const unpose=c=>{ c.style.transform=c.style.transformOrigin=c.style.visibility=''; };
let sw=null;
WK.track(feed,{axis:'x',can:s=>mode===2&&F.open&&!busy&&!full&&can(s),
  start:()=>{ hushNudge(); obHold(true); settle(); const k=at(); sw={k,c:card(k),dx:0,hot:false}; items[k].classList.add('top'); },
  move:s=>{ if(!sw) return; sw.dx=s.dx; pose(sw.c,s.dx); mark(s.dx,sw.k); under(sw.k,clamp(Math.abs(s.dx)/180,.02,1)); const hot=Math.abs(s.dx)>96; if(hot!==sw.hot){ sw.hot=hot; mk.classList.toggle('hot',hot); if(hot) buzz(8); } },
  end:s=>{ const z=sw; sw=null; if(!z) return; const flick=Math.abs(s.vx)>620&&Math.sign(s.vx)===Math.sign(z.dx)&&Math.abs(z.dx)>24, go=!s.cancel&&(flick||(z.hot&&!(Math.sign(s.vx)!==Math.sign(z.dx)&&Math.abs(s.vx)>260)));
    if(go){ obEnd(); return z.dx>0?keepSwipe(z.k,z.dx):dropSwipe(z.k,z.dx); }
    back(z.k,z.dx,s.vx); }});
const back=(k,dx,v)=>{ const c=card(k); WK.spring(dx,0,x=>{ pose(c,x); mark(x,k); under(k,clamp(Math.abs(x)/180,.02,1)); },{v:v||0,response:.4,damping:.72}).done.then(()=>{ under(k,0); unpose(c); items[k].classList.remove('top'); mark(0); mk.classList.remove('hot'); if(ob&&!sw) setTimeout(()=>ob&&!sw&&obHold(false),500); }); };
const at0=(k,dx)=>{ const f=bleed&&!REEL[k].game?1:0, y=(80-4*F.c)*(1-f), hh=609+14*F.c+(80-4*F.c)*f, a=dx*.026*Math.PI/180; return {x:8-8*f+dx+Math.sin(a)*hh*.8,y:y+(1-Math.cos(a))*hh*.8,w:377+16*f,h:hh,rot:dx*.026,rad:f?1:40}; };
function keepSwipe(k,dx=0){ if(busy) return; busy=true; const c=card(k), id=REEL[k].id, p=shot(k), f=at0(k,dx); c.style.visibility='hidden'; mkOut(); F.like(k,true);
  fly(p,f,libAt(),{ms:560,up:-110}).then(()=>{ land(); keep(id,k); });
  if(!dx) under(k,.4); next(k); unpose(c); items[k].classList.remove('top'); setTimeout(()=>busy=false,160); }
function dropSwipe(k,dx=0){ if(busy) return; busy=true; const c=card(k), p=shot(k), f=at0(k,dx); c.style.visibility='hidden'; mkOut();
  fly(p,f,{x:-330,y:f.y+f.h/2+60},{ms:380,up:0,s:.94,rot:-20}); const el=items[k];
  if(!dx) under(k,.4); next(k); unpose(c); el.classList.remove('top'); setTimeout(()=>busy=false,160); }
const mkOut=()=>{ mk.classList.remove('hot'); WK.tween(180,t=>{ mk.style.opacity=1-t; }).then(()=>{ mkD=0; }); };
/* no wheel and no arrow keys up or down here either; left and right keys do the same as the finger */
hp.addEventListener('wheel',e=>{ if(mode===2){ e.preventDefault(); e.stopPropagation(); } },{capture:true,passive:false});
addEventListener('keydown',e=>{ if(mode!==2||!F.open||nav.stack.length||WK.sheets.length||(cur&&cur.state==='play')||!/^Arrow/.test(e.key)) return; e.preventDefault(); e.stopImmediatePropagation(); if(e.key==='ArrowRight'){ obEnd(); keepSwipe(at()); } if(e.key==='ArrowLeft'){ obEnd(); dropSwipe(at()); } },true);

/* ---------- onboarding: how the app works, with a finger, on the real first card ---------- */
const FINGER='<svg class="xobf" width="104" height="132" viewBox="0 0 104 132" fill="none"><defs><linearGradient id="xobA" x1="30" y1="0" x2="84" y2="116" gradientUnits="userSpaceOnUse"><stop stop-color="#fff"/><stop offset=".55" stop-color="#F6F1F7"/><stop offset="1" stop-color="#D9CFE0"/></linearGradient><linearGradient id="xobB" x1="32" y1="112" x2="88" y2="128" gradientUnits="userSpaceOnUse"><stop stop-color="#FEDE66"/><stop offset=".5" stop-color="#ECE290"/><stop offset="1" stop-color="#9FDCCE"/></linearGradient></defs><rect x="37" y="104" width="46" height="26" rx="9" fill="url(#xobB)"/><path d="M33 14.500C33 8.700 37.300 4 43 4s10 4.700 10 10.500V49c1.500-3.300 4.700-5.500 8.500-5.500 4.600 0 8.300 3.200 9.200 7.500 1.500-2.300 4.100-3.700 7-3.700 4.400 0 8 3.100 8.800 7.300 1.300-1.500 3.200-2.400 5.300-2.400 4 0 7.200 3.200 7.200 7.200v23c0 16.300-12 28.600-28.500 28.600H63c-9.600 0-17.500-4.300-23.400-12L14.300 66.600c-3-4-2.400-9.500 1.400-12.600 3.700-3 9-2.600 12.200.9L33 60.500z" fill="url(#xobA)"/><path d="M53 50v17M70.700 52v16M86.500 56v13" stroke="#B9AEC4" stroke-opacity=".7" stroke-width="2.200" stroke-linecap="round"/><path d="M38 12.500c0-3 2.200-5.300 5-5.300s5 2.300 5 5.300V17c0 1.700-1.300 3-3 3h-4c-1.700 0-3-1.300-3-3z" fill="#fff" stroke="#E3D8E8" stroke-width="1.200"/></svg>';
const O=h(`<div class="xob"><u class="gl l"></u><u class="gl r"></u><div class="tr"></div><div class="fg"><s></s>${FINGER}</div><div class="two"><div class="l"><i><svg width="22" height="22" viewBox="0 0 22 22" fill="none"><path d="M18 11H4.500M10 5l-6 6 6 6" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/></svg></i><b>Next</b><span>Not for me</span></div><div class="r"><i><svg width="22" height="22" viewBox="0 0 22 22" fill="none"><path d="M4 11h13.500M12 5l6 6-6 6" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/></svg></i><b>Save</b><span>To my Library</span></div></div><button type="button" class="ok">Got it</button></div>`);
root.appendChild(O); let ob=null, obWant=false, obSeen=false;
const oF=$('.fg',O), oT=$('.tr',O), oL=$('.two .l',O), oR=$('.two .r',O), gL=$('.gl.l',O), gR=$('.gl.r',O);
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2, seg=(u,a,b)=>clamp((u-a)/(b-a),0,1), backE=t=>1+2.2*Math.pow(t-1,3)+1.2*Math.pow(t-1,2);
const lit=dx=>{ const q=clamp(Math.abs(dx)/90,0,1); oL.style.setProperty('--q',dx<0?q:0); oR.style.setProperty('--q',dx>0?q:0); gL.style.opacity=dx<0?q:0; gR.style.opacity=dx>0?q:0; };
const obFrame=n=>{ if(!ob||ob.held) return; requestAnimationFrame(obFrame); if(!ob.t0) ob.t0=n; const t=n-ob.t0, H=2700, u=t%H, d=Math.floor(t/H)%2?-1:1, k=ob.k;
  const g=ease(seg(u,520,1250)), bk=seg(u,1800,2350), dx=d*128*g*(bk?1-backE(bk):1), press=seg(u,330,500)*(1-seg(u,1760,1900)), vis=seg(u,40,330)*(1-seg(u,1800,2000));
  pose(ob.c,dx); mark(dx,k); mk.classList.toggle('hot',Math.abs(dx)>96); under(k,clamp(Math.abs(dx)/180,.02,1)); lit(dx);
  const x0=196-52*d, x=x0+d*128*g; oF.style.opacity=vis; oF.style.transform=`translate(${x}px,${532+(1-seg(u,40,400))*26}px) scale(${1.1-.14*press})`; oF.classList.toggle('dn',press>.5);
  const w=Math.abs(x-x0); oT.style.opacity=vis*clamp(w/40,0,1); oT.style.width=w+46+'px'; oT.style.transform=`translate(${Math.min(x,x0)-23}px,0)`; oT.classList.toggle('b',d<0); };
const obShow=()=>{ obWant=false; obSeen=true; if(ob||mode!==2||cur||busy) return; hushNudge(); const k=at(); ob={k,c:card(k),held:false,t0:0}; items[k].classList.add('top'); app.classList.add('xobOn'); requestAnimationFrame(obFrame); };
const obRest=()=>{ oF.style.opacity=oT.style.opacity=0; lit(0); };
function obHold(v){ if(!ob||ob.held===v) return; ob.held=v; if(v) obRest(); else { ob.t0=0; items[ob.k].classList.add('top'); requestAnimationFrame(obFrame); } }
function obEnd(){ if(!ob) return; const z=ob; ob=null; app.classList.remove('xobOn'); obRest(); if(sw) return; under(z.k,0); unpose(z.c); items[z.k].classList.remove('top'); mk.classList.remove('hot'); mark(0); }
$('.ok',O).addEventListener('click',e=>{ e.stopPropagation(); buzz(6); obEnd(); });

/* show it once by moving, not by telling */
let ndT=0, nd=null, nudged=false;
const hushNudge=()=>{ clearTimeout(ndT); if(nd){ const z=nd; nd=null; z.dead=true; under(z.k,0); unpose(card(z.k)); items[z.k].classList.remove('top'); mark(0); } };
const nudge=k=>{ if(busy||sw||at()!==k||mode!==2) return; nudged=true; const c=card(k), z=nd={k}; items[k].classList.add('top'); WK.tween(1100,t=>{ if(z.dead) return; const x=34*Math.sin(Math.min(1,t*1.15)*Math.PI)*(1-.2*t); pose(c,x); mark(x,k); under(k,clamp(Math.abs(x)/180,.02,1)); },t=>t).then(()=>{ if(z.dead) return; nd=null; under(k,0); unpose(c); mark(0); items[k].classList.remove('top'); }); };

/* ---------- 3: Save is always there ---------- */
const B=h(`<button type="button" class="xsv" aria-label="Save"><i class="xh"></i><svg class="xc" viewBox="0 0 82 82"><circle cx="41" cy="41" r="38"/></svg><em></em><span></span></button>`); hp.appendChild(B);
let svS='';
function sv(){ if(mode!==3) return; const r=REEL[at()], s=kept[r.id], over=cur&&cur.k===at()&&cur.state==='over'; const st=!s?(over?'wide':'idle'):s.ready?(s.game?'rd':'ok'):'dl'; if(st!==svS){ svS=st; B.classList.toggle('dl',st==='dl'); B.classList.toggle('ok',st==='ok'); B.classList.toggle('rd',st==='rd'); B.classList.toggle('wide',st==='wide');
   $('em',B).innerHTML=st==='rd'?WK.ic('play',24):st==='ok'?WK.ic('saveA',28):WK.ic(st==='dl'?'download':'starL',st==='dl'?24:28); $('span',B).textContent=st==='rd'?'Play':st==='ok'?'Saved':st==='wide'?'Save full game':st==='dl'?'0%':'Save'; B.setAttribute('aria-label',$('span',B).textContent); } svRing(); }
function svRing(){ if(mode!==3) return; const s=kept[REEL[at()].id]; if(!s||!s.d) return; $('circle',B).style.strokeDashoffset=238.8*(1-s.p); if(svS==='dl') $('span',B).textContent=Math.round(s.p*100)+'%'; }
const hop=()=>{ if(mode!==3||svS!=='idle'||lift) return; WK.tween(620,t=>{ B.style.transform=`translateY(${-9*Math.abs(Math.sin(t*Math.PI*2))*(1-t)}px) scale(${1+.1*Math.sin(t*Math.PI)})`; },t=>t).then(()=>B.style.transform=''); };
const BC={x:337,y:642};
const gulp=()=>{ WK.tween(380,t=>{ const q=Math.sin(t*Math.PI); B.style.transform=`scale(${1+.26*q},${1+.18*q})`; },t=>t).then(()=>B.style.transform=''); WK.sparks(root,BC.x,BC.y-24,COL); buzz(12); };
B.addEventListener('click',e=>{ e.stopPropagation(); const k=at(), r=REEL[k]; if(busy||lift) return; if(svS==='rd') return openFull(r.id,{from:card(k)}); if(svS==='dl') return WK.pop(B,1.06); if(svS==='ok'){ delete kept[r.id]; REEL.forEach((x,j)=>{ if(x.id===r.id) $('.f-save em',items[j]).innerHTML=WK.ic('save',20); }); sv(); return; }
  hushNudge(); const p=shot(k), f=at0(k,0); fly(p,f,BC,{ms:480,up:-40,s:.1}).then(()=>{ gulp(); keep(r.id); sv(); }); });
/* pick the card up: pull it sideways */
let lift=null;
const grab=(k,x,y)=>{ if(lift||busy) return false; hushNudge(); settle(); const c=card(k), q=WK.rect(c); lift={k,c,ox:x-q.x,oy:y-q.y,x,y,sx:x,sy:y,s:1,q,hot:false}; c.style.transformOrigin=`${lift.ox}px ${lift.oy}px`; c.classList.add('up'); items[k].classList.add('top'); hp.classList.add('lifting'); buzz(10); const l=lift; l.a=WK.spring(1,.34,s=>{ l.s=s; under(k,clamp((1-s)/.66,.02,1)); carry(); },{response:.36,damping:.7}); return true; };
const carry=()=>{ const l=lift; if(!l||l.done) return; let dx=l.x-l.sx, dy=l.y-l.sy, s=l.s; const d=Math.hypot(l.x-BC.x,l.y-BC.y), hot=d<84, pull=clamp(1-d/150,0,1); if(hot!==l.hot){ l.hot=hot; buzz(hot?10:4); WK.spring(hot?1:1.24,hot?1.24:1,v=>{ if(!l.done) B.style.transform=`scale(${v})`; },{response:.28,damping:.55}); }
  dx+=(BC.x-l.x)*pull*.5; dy+=(BC.y-l.y)*pull*.5; s*=1-.45*pull; l.tx=dx; l.ty=dy; l.ts=s; l.c.style.transform=`translate3d(${dx}px,${dy}px,0) scale(${s}) rotate(${clamp((l.x-l.sx)*.03,-7,7)}deg)`; };
const carryTo=(x,y)=>{ if(lift){ lift.x=x; lift.y=y; carry(); } };
const letGo=(vx=0,vy=0,cancel)=>{ const l=lift; if(!l) return; const c=l.c, px=l.x+vx*.11, py=l.y+vy*.11, hit=!cancel&&(l.hot||Math.hypot(px-BC.x,py-BC.y)<96); l.a.stop(); hp.classList.remove('lifting'); l.done=true;
  const id=REEL[l.k].id, x0=l.tx||0,y0=l.ty||0,s0=l.ts||l.s;
  if(hit&&!kept[id]){ busy=true; const ex=BC.x-l.sx, ey=BC.y-l.sy; WK.tween(220,t=>{ c.style.transform=`translate3d(${lerp(x0,ex,t)}px,${lerp(y0,ey,t)}px,0) scale(${lerp(s0,.02,t)})`; c.style.opacity=t>.7?(1-t)/.3:1; },t=>t*t).then(()=>{ c.style.visibility='hidden'; c.style.opacity=''; gulp(); keep(id); lift=null; const k=l.k; next(k); c.classList.remove('up'); unpose(c); items[k].classList.remove('top'); sv(); setTimeout(()=>busy=false,160); }); return; }
  WK.spring(0,1,t=>{ c.style.transform=`translate3d(${lerp(x0,0,t)}px,${lerp(y0,0,t)}px,0) scale(${lerp(s0,1,t)})`; under(l.k,clamp(1-t,.02,1)); },{response:.42,damping:.74}).done.then(()=>{ under(l.k,0); c.classList.remove('up'); unpose(c); items[l.k].classList.remove('top'); }); B.style.transform=''; lift=null; };
WK.track(feed,{axis:'x',can:s=>mode===3&&F.open&&!busy&&!lift&&!full&&!s.target.closest('.xsv')&&can(s),
  start:s=>grab(at(),s.x,s.y), move:s=>carryTo(s.x,s.y), end:s=>letGo(s.vx,s.vy,s.cancel)});
feed.addEventListener('touchmove',e=>{ if((lift||(cur&&cur.state==='play'))&&e.cancelable) e.preventDefault(); },{passive:false});

/* ---------- video look: in the same card, or edge to edge (B) ---------- */
let bleed=false;
const spread=p=>{ items.forEach((el,k)=>{ if(!el.classList.contains('xvd')||Math.abs(k-p)>1.6) return; const f=clamp(1-Math.abs(k-p)*1.5,0,1); el.style.setProperty('--f',(f*f*(3-2*f)).toFixed(4)); }); };

/* ---------- who gets the finger ---------- */
/* while playing, the picture is the game's; everything below it is the feed's */
const can=s=>{ if(lift||full) return false; if(!cur||(cur.state!=='play'&&cur.state!=='load')) return true; return s.y0<74||s.y0>689+10*F.c; };
let mvT=0, tpT=0;
WK.xp={
 can:s=>mode!==2&&can(s), canX:s=>F.pane!==1?true:mode===1?can(s)&&!(steers(at())&&s.y0>74&&s.y0<690):false,
 get playing(){ return !!cur&&cur.state==='play'; },
 follow(p){ gate(p); if(bleed) spread(p); },
 look(on){ bleed=on; $$('.xlk').forEach(b=>b.classList.toggle('on',on)); hp.classList.toggle('bleed',on); items.forEach(e=>e.style.removeProperty('--f')); if(on) spread(F.p); },
 moved(k){ if(cur&&cur.k!==k) stop(); if(pre&&pre.k!==k) sleep(); hushOne(); rest(k); arrive(k); items.forEach((e,j)=>{ if(j!==k&&e.classList.contains('psd')) e.classList.remove('psd'); }); sv(); clearTimeout(mvT); mvT=setTimeout(()=>{ if(at()!==k) return; if(mode===3&&!kept[REEL[k].id]) hop(); },1900); },
 tap(k){ if(ob){ obEnd(); return true; } if(!REEL[k].game){ if(tpT){ clearTimeout(tpT); tpT=0; } else tpT=setTimeout(()=>{ tpT=0; if(at()!==k) return; const on=!items[k].classList.contains('psd'); pauseV(k,on); if(!on) WK.playVideos(); },250); return false; } if(at()!==k||(cur&&cur.k===k)) return true; if(ready(k)) return openFull(REEL[k].id,{from:card(k)}),true; play(k); return true; },
 save(k){ const id=REEL[k].id; if(kept[id]){ WK.pop($('.f-save em',items[k]),1.25); return true; } const e=$('.f-save em',items[k]), q=WK.rect(e); WK.pop(e,1.25); WK.sparks(root,q.x+q.w/2,q.y+4,['#FFC60A','#fede66']); keep(id); if(cur&&cur.k===k&&mode===1&&REEL[k].game) set(k,'dl'); return true; },
 reset(){ obEnd(); stop(); sleep(); hushNudge(); if(lift){ lift.done=true; lift=null; } busy=false; settle(); items.forEach((_,k)=>under(k,0)); hp.classList.remove('lifting'); $$('.xgh',root).forEach(n=>n.remove()); kept={}; items.forEach((el,k)=>{ if(el.classList.contains('psd')) pauseV(k,false); unpose(card(k)); el.classList.remove('top','hint'); const e=$('.f-save em',el); if(e) e.innerHTML=WK.ic('save',20); if(REEL[k].liked) F.like(k,false); rest(k); }); badge(); paint(); },
 mode(m,quiet){ if(!quiet){ if(m!==2){ obEnd(); obWant=false; } else if(!obSeen||mode===2) obWant=true; } mode=m; L.inst=['fire']; L.saved=['candy','land']; L.upd=[['fire','4.8']]; L.hist=[['still','Played 6h ago',0]]; hp.classList.remove('xm1','xm2','xm3'); hp.classList.add('xm'+m); svS=''; sv(); items.forEach((e,k)=>rest(k)); nudged=false; gate(F.p); arrive(at()); $$('.xsw button',app).forEach((b,i)=>{ if(i<3) b.classList.toggle('on',i===m-1); }); clearTimeout(ndT); clearTimeout(mvT); if(m===3) mvT=setTimeout(hop,1900); try{ history.replaceState(null,'','#'+m); }catch(_){} },
 get m(){return mode}, lib(){ this.mode(mode,true); WK.tab(1,{quiet:true}); }, T, get cur(){return cur}, get pre(){return pre}, get bleed(){return bleed}, get kept(){return kept}
};
const hushOne=()=>{ clearTimeout(ndT); if(nd){ const z=nd; nd=null; z.dead=true; under(z.k,0); unpose(card(z.k)); items[z.k].classList.remove('top'); mark(0); } };

/* ---------- Library: what was kept, first ---------- */
WK.libTop=()=>{ const a=Object.values(kept).sort((x,y)=>y.n-x.n); if(!a.length) return ''; return `<div class="xlib"><h6>From your feed</h6><div class="hscroll"><div>${a.map(s=>`<button type="button" class="xcell ${s.ready?'':'dl'}" data-k="${s.id}"><i><img src="${I+s.r.cover}.webp" alt=""><em>${s.ready?WK.ic('play',15):`<svg class="r" width="34" height="34" viewBox="0 0 34 34"><circle cx="17" cy="17" r="15" style="stroke-dashoffset:${94.2*(1-s.p)}"/></svg>${WK.ic('download',15)}`}</em></i><b>${esc(s.r.name)}</b></button>`).join('')}</div></div></div>`; };
app.addEventListener('click',e=>{ const c=e.target.closest&&e.target.closest('.xcell'); if(!c) return; const s=kept[c.dataset.k]; if(!s) return; if(!s.game) return WK.viewMedia(WK.MEDIA[s.r.media],$('i',c)); if(s.ready) openFull(s.id,{from:$('i',c)}); else WK.pop($('em',c),1.15); });

/* ---------- switch on a phone ---------- */
const x=h(`<div class="xsw">${[1,2,3].map(n=>`<button type="button">${n}</button>`).join('')}<button type="button" class="xlk" aria-label="Video look">${WK.ic('play',10)}</button></div>`); hp.appendChild(x);
$$('button',x).forEach((b,i)=>b.addEventListener('click',e=>{ e.stopPropagation(); if(i===3){ WK.xp.look(!bleed); return; } $('#flows').children[i].click(); }));
})();
