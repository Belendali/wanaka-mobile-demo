/* Play & keep: 1 play then download · 2 play above, slide below · 3 (3A) a box on the tab bar · 4 (3B) the Library on its own, a game center · 5 (shown as 4) a reel of smaller cards, tap one to go in. Same feed, same games. */
(()=>{
const WK=window.WK, {h,$,$$,clamp,lerp,esc,wait}=WK, nav=WK.nav, I=WK.I, G=WK.GM, L=WK.lib, F=WK.feed, ENG=WK.ENG, app=$('#app'), root=$('#root');
const REEL=F.REEL, items=F.items, feed=$('.feed',root), hp=$('.hp1',root), tis=$$('.ti',root), COL=['#fede66','#ece290','#9fdcce'];
const T={dl:10000,offer:9000,demo:26000,least:8000,hint:520};      /* ms: download · when the offer may show · demo length · earliest a loss ends it · when the hand shows */
const POSE={sling:1500,neon:520};      /* a still start plays this long behind the picture, then stops on that frame */
const buzz=n=>{ try{ navigator.vibrate&&navigator.vibrate(n); }catch(_){} };
const H2=529, hgt=()=>mode===2?H2:mode===5?721:609+14*F.c, moves=r=>mode===5||r.start==='move'&&mode<3;      /* 3A, 3B: at rest every game stands still, a tap plays it. 4: every game is alive and waits */
const at=()=>F.i, card=k=>$('.fcard',items[k]);
let spinWant=false, mode=1, cur=null, pre=null, busy=false, kept={}, full=null;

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
const seen=k=>at()===k&&!spin&&REEL[k].game&&F.open&&!nav.stack.length&&!full&&!cur;
const ready=k=>{ const s=kept[REEL[k].id]; return !!(s&&s.ready); };
let prT=0, hiT=0;
const arrive=k=>{ clearTimeout(prT); clearTimeout(hiT); prT=0; if(!REEL[k].game) return; hiT=setTimeout(()=>{ if(seen(k)&&!ready(k)) items[k].classList.add('hint'); },T.hint); prT=setTimeout(()=>{ prT=0; if(seen(k)&&!(pre&&pre.k===k)) wake(k); },620); };
const wake=k=>{ sleep(); const r=REEL[k], z=seat(k), q=pre={k,z,on:false}; z.ok().then(async i=>{ if(!i||pre!==q) return; i.resize();
  if(moves(r)){ z.posed=false; if(i.setCalm) i.setCalm(true); i.setMode('attract'); i.start(); }
  else { if(!z.posed){ i.setMode('attract'); i.setMode('play'); i.start(); await wait(POSE[z.eng]||500); if(pre!==q) return; i.setMode('pause'); i.stop(); z.posed=true; } i.snapshot(); }
  q.on=true; items[k].classList.add('live'); }); };
const sleep=()=>{ clearTimeout(hiT); const q=pre; pre=null; if(!q) return; items[q.k].classList.remove('hint'); const i=q.z.inst; if(i){ if(!q.z.posed) i.setMode('attract'); i.stop(); } };
/* it rests while something else is on screen, and comes back with the card */
setInterval(()=>{ const ok=F.open&&!nav.stack.length&&!full&&!document.hidden; if(pre&&pre.on&&!pre.z.posed&&pre.z.inst) ok?pre.z.inst.start():pre.z.inst.stop(); if(ok&&!pre&&!cur&&!prT) arrive(at()); if(ok) rollWait(); if(ok&&obWant&&!document.documentElement.matches('.phone.xfs:not(.xfs-on)')) obShow(); },400);

/* ---------- the button on a game card ---------- */
const LAB={own:['play','Play full game',15],load:['','Loading…'],offer:['download','Download full game',18],end:['download','Download full game',20],dl:['','Downloading'],ready:['play','Jump in',15],hide:null};
const set=(k,s)=>{ const b=$('.xb',items[k]); if(!b||b.dataset.s===s) return; b.dataset.s=s; const l=LAB[s]; if(!l) return; const sp=$('span',b); sp.style.opacity=0; setTimeout(()=>{ sp.innerHTML=(l[0]?WK.ic(l[0],l[2]):'')+`<q>${l[1]}</q>`; sp.style.opacity=''; paint(); },110); };
const rest=k=>{ if(!REEL[k].game) return; items[k].classList.toggle('xown',ready(k)); $('.xtag span',items[k]).textContent=mode===5&&ready(k)?'Full game':'Playable'; set(k,ready(k)&&mode<3?'own':'hide'); };
/* how to play: a soft ring and a dot that moves the way the finger should. The paw is only for the app (onboarding) */
const RING=r=>`<div class="xhint g-${r.gest} ${r.start}"><i><em></em></i></div>`, NEXT=n=>`<svg class="ic" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5.500 6.300v11.400L14.500 12z" fill="currentColor" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round"/><path d="M18.800 5.500v13" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/></svg>`;
items.forEach((el,k)=>{ const r=REEL[k], c=card(k), v=$('video',el);
  c.appendChild(h(`<div class="xtag">${r.game?WK.ic('game',15):WK.ic('play',10)}<span>${r.game?'Playable':'Video'}</span></div>`));
  if(r.game){ el.classList.add('xgm'); v.dataset.hold=1; v.poster=I+'st-'+r.id+'.webp'; v.removeAttribute('src'); v.load(); c.appendChild(h(RING(r))); return; }
  el.classList.add('xvd'); c.appendChild(h(`<div class="xmd"><button type="button" class="xfg"><img src="${I+r.cover}.webp" alt=""><b>${esc(G[r.clip].n)}</b><span>Play the demo</span></button><div class="xpg"><i></i></div></div>`)); c.appendChild(h(`<em class="xpz">${WK.ic('play',30)}</em>`));
  /* its game is right here in the feed: slide to it */
  $('.xfg',c).addEventListener('click',e=>{ e.stopPropagation(); if(!ENG[r.clip]) return WK.launch(r.clip,{from:c}); let j=REEL.findIndex((x,n)=>n>k&&x.game&&x.id===r.clip); if(j<0) j=REEL.findIndex(x=>x.game&&x.id===r.clip); if(mode===5) small(); mode===2?next(k,j):mode===5?roll(j):F.go(j); }); });
const pauseV=(k,on)=>{ const el=items[k], v=$('video',el); el.classList.toggle('psd',on); if(on){ v.dataset.hold=1; v.pause(); } else { delete v.dataset.hold; } };
/* only the video that is mostly on screen runs, and it starts from the start */
const VS=items.map((e,k)=>k).filter(k=>!REEL[k].game), gate=p=>VS.forEach(k=>{ const v=$('video',items[k]), far=Math.abs(k-p)>.55; if(far===!!v.dataset.far) return; if(far){ v.dataset.far=v.dataset.hold=1; v.pause(); try{ v.currentTime=0; }catch(_){} } else { delete v.dataset.far; if(!items[k].classList.contains('psd')) delete v.dataset.hold; WK.playVideos(); } });
(function line(){ requestAnimationFrame(line); const el=items[at()]; if(!el.classList.contains('xvd')) return; const v=$('video',el); if(v.duration) $('.xpg i',el).style.transform=`scaleX(${(v.currentTime/v.duration).toFixed(4)})`; })();
items.forEach((el,k)=>{ const r=REEL[k]; if(!r.game) return; const c=card(k);
  c.appendChild(h(`<div class="xend"><div class="xs"><u></u><b></b></div><button type="button" class="xag">Play again</button></div>`));
  c.appendChild(h(`<button type="button" class="xb" data-s="hide"><i></i><span></span></button>`));
  $('.xb',c).addEventListener('click',e=>{ e.stopPropagation(); press(k); });
  $('.xag',c).addEventListener('click',e=>{ e.stopPropagation(); again(); });
 });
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
  el.classList.add('live','playing'); hp.classList.add('playingNow'); app.classList.add('playingNow'); set(k,mode===1&&kept[r.id]&&kept[r.id].d?'dl':'hide'); buzz(8); if(finger&&(mode!==2||pd===finger.id)) give(finger); else guide(el);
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
/* version 2: the picture is only for playing. The first touch starts the game and is already the game's */
let pd=null; const pdUp=e=>{ if(e.pointerId===pd) pd=null; }; addEventListener('pointerup',pdUp,true); addEventListener('pointercancel',pdUp,true);
feed.addEventListener('pointerdown',e=>{ if(mode!==2||!e.isTrusted||e.button||!e.isPrimary) return; const k=at(); if(!seen(k)||ready(k)||busy||WK.sheets.length||!card(k).contains(e.target)||e.target.closest('button')) return; pd=e.pointerId; play(k,{x:e.clientX,y:e.clientY,id:e.pointerId,type:e.pointerType}); });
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
  c.state='over'; c.ot=performance.now(); c.z.inst.setMode('pause'); items[c.k].classList.remove('playing'); app.classList.remove('playingNow'); hp.classList.remove('playingNow');
  const e=$('.xend',items[c.k]), u=$('u',e), b=$('b',e), r=REEL[c.k], num=r.unit&&c.score>0; e.classList.add('on'); u.textContent=num?r.unit:'That was the demo'; b.className=num?'':'t'; if(num) WK.tween(700,t=>b.textContent=Math.round(c.score*t).toLocaleString('en-US')); else b.textContent=r.name;
  const own=kept[c.id]; if(mode===1) set(c.k,own&&own.ready?'ready':'end'); else set(c.k,own&&own.ready&&mode<3?'own':'hide');
  if(mode===2&&!own&&!nudged) setTimeout(()=>cur===c&&nudge(c.k),700); sv(); if(mode>2&&!own) setTimeout(()=>cur===c&&hop(),650); if(mode===5) setTimeout(()=>cur===c&&big&&once($('.dn',ba),'hop',900),1700); }
function again(){ const c=cur; if(!c) return; $('.xend',items[c.k]).classList.remove('on'); const i=c.z.inst; i.setMode('attract'); i.setMode('play'); i.start(); c.state='play'; c.t=0; c.n=performance.now(); c.score=0; c.shown=0; items[c.k].classList.add('playing'); app.classList.add('playingNow'); hp.classList.add('playingNow'); if($('.xb',items[c.k]).dataset.s!=='dl') set(c.k,kept[c.id]&&kept[c.id].d&&mode===1?'dl':'hide'); sv(); }
function stop(){ const c=cur; if(!c) return; cur=null; unguide(); clearInterval(c.tick); const el=items[c.k]; if(c.z.inst){ c.z.inst.setMode('attract'); c.z.inst.stop(); } c.z.posed=false; el.classList.remove('live','playing','act'); app.classList.remove('playingNow'); hp.classList.remove('playingNow'); $('.xend',el).classList.remove('on'); rest(c.k); WK.playVideos(); }

/* ---------- keep = save (and download, for a game) ---------- */
function keep(id,k){ let s=kept[id]; if(!s){ const r=REEL.find(x=>x.id===id); s=kept[id]={id,r,game:r.game,n:Object.keys(kept).length,p:0}; if(r.game) L.save(id,true); }
  if(s.game&&!s.ready&&!s.d){ s.d=L.dl(id,T.dl); s.t0=performance.now(); s.d.cb.push((p,end)=>{ s.p=end?1:clamp((performance.now()-s.t0)/T.dl,0,1); if(end){ s.ready=true; s.d=null; done(s); } paint(); }); }
  else if(!s.game) s.ready=true;
  REEL.forEach((r,j)=>{ if(r.id===id){ const e=$('.f-save em',items[j]); if(e) e.innerHTML=WK.ic('saveA',20); } }); paint(); pad(); }
let tst=null;
function done(s){ REEL.forEach((r,j)=>{ if(r.id===s.id&&!(cur&&cur.k===j)) rest(j); });
  if(cur&&cur.id===s.id&&mode===1&&!nav.stack.length&&F.open){ set(cur.k,'ready'); buzz([8,40,8]); const c=cur; setTimeout(()=>{ if(cur===c&&!nav.stack.length) openFull(s.id,{from:card(c.k)}); },900); return; }
  if(cur&&cur.id===s.id&&cur.state==='over'&&mode<3) set(cur.k,'own');
  sv(); const lr=$(`.lr[data-g="${s.id}"] .lrd`,root); if(lr&&!lr.classList.contains('go')) lr.hidden=true; buzz(8); if(WK.tabAt()===1) return; s.unseen=true; badge(); if(full||(F.open&&!nav.stack.length&&REEL[at()].id===s.id)) return;
  tst=WK.toast(`<img src="${I+s.r.cover}.webp" alt=""><span>${esc(s.r.name)} is ready</span><b>Play</b>`,{cls:'ft',ms:3200,action:()=>openFull(s.id,{from:null})}); }

/* ---------- the ring on the Library tab ---------- */
const ring=h('<svg class="xring" viewBox="0 0 42 42"><circle class="a" cx="21" cy="21" r="19"/><circle class="b" cx="21" cy="21" r="19"/></svg>'), bd=h('<u class="xbd"></u>'); bd.style.textDecoration='none';
const putRing=()=>{ tis[1].appendChild(ring); (mode===4?lb:tis[1]).appendChild(bd); };
const tab0=WK.tab; WK.tab=(k,o)=>{ if(k!==0&&cur) stop(); if(k!==0) obEnd(); tab0(k,o); putRing(); xtb(); if(k===1){ Object.values(kept).forEach(s=>{ s.unseen=false; if(s.d){ const b=$(`.lr[data-g="${s.id}"] .lrd:not(.go)`,root); if(b) WK.ringDl(b,s.d); } }); badge(); } };
const badge=()=>{ const n=Object.values(kept).filter(s=>s.unseen).length; bd.textContent=n; bd.classList.toggle('on',n>0); };
function paint(){ const on=Object.values(kept).filter(s=>s.d); ring.classList.toggle('on',on.length>0); if(on.length) $('.b',ring).style.strokeDashoffset=119.4*(1-on.reduce((a,s)=>a+s.p,0)/on.length);
  if(cur){ const s=kept[cur.id], b=$('.xb',items[cur.k]); if(s&&b){ b.style.setProperty('--p',b.dataset.s==='dl'?s.p:0); const q=$('q',b); if(q&&b.dataset.s==='dl') q.textContent=`Downloading ${Math.round(s.p*100)}%`; } }
  Object.values(kept).forEach(s=>$$(`.xcell[data-k="${s.id}"]`,root).forEach(c=>{ const o=$('svg.r circle',c); if(o) o.style.strokeDashoffset=94.2*(1-s.p); if(s.ready&&c.classList.contains('dl')){ c.classList.remove('dl'); $('em',c).innerHTML=WK.ic('play',c.classList.contains('xhero')?20:15); WK.pop($('em',c),1.2); } }));
  svRing(); lbPaint(); }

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
  pg.onGone=()=>{ full=null; if(from) from.style.visibility=''; z.host.style.opacity=''; if(z.inst){ z.inst.setMode('attract'); z.inst.stop(); } if(carry){ if(cur===carry) stop(); const c=card(carry.k); c.insertBefore(z.host,c.firstChild); rest(carry.k); } else { z.posed=false; z.host.remove(); } small(); arrive(at()); };
  $('.c1',el).addEventListener('click',()=>WK.shareSheet(`${g.n}${g.by?' · '+g.by:''}`)); $('.c2',el).addEventListener('click',()=>nav.pop());
  buzz(12); return nav.push(pg,{as:'pop',spring:{response:.52,damping:.82}}); }
const launch0=WK.launch; WK.launch=(id,o)=>ENG[id]?openFull(id,o):launch0(id,o);

/* ---------- pictures that fly ---------- */
const shot=k=>{ const HH=Math.round(hgt()), c=document.createElement('canvas'); c.width=377; c.height=HH; const g=c.getContext('2d'); let s=$('video',items[k]), w=s.videoWidth, hh=s.videoHeight;
  const z=cur&&cur.k===k?(cur.state!=='load'||items[k].classList.contains('live'))&&cur.z:pre&&pre.k===k&&pre.on&&pre.z;
  try{ if(z&&z.inst){ const cv=$('canvas',z.host); z.inst.snapshot(); if(cv){ s=cv; w=cv.width; hh=cv.height; } } }catch(_){}
  try{ if(!w||(s.readyState!=null&&s.readyState<2)) throw 0; const m=Math.max(377/w,HH/hh); g.drawImage(s,(377-w*m)/2,(HH-hh*m)/2,w*m,hh*m); return c; }catch(_){ const im=h(`<img src="${REEL[k].game?I+'st-'+REEL[k].id:WK.V+REEL[k].clip}.webp" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">`); return im; } };
/* from = {x,y,w,h,rot}; to = {x,y} */
const fly=(pic,from,to,o={})=>{ const e=h(`<div class="xgh" style="left:${from.x}px;top:${from.y}px;width:${from.w}px;height:${from.h}px;border-radius:${from.rad||40}px"></div>`); e.appendChild(pic); root.appendChild(e); const x0=from.x+from.w/2, y0=from.y+from.h/2, r0=from.rot||0, up=o.up==null?-70:o.up, sc=o.s==null?.07:o.s;
  return WK.tween(o.ms||520,t=>{ const q=1-Math.pow(1-t,1.6), x=lerp(x0,to.x,q), y=lerp(y0,to.y,q*q*.45+q*.55)+up*Math.sin(Math.PI*q), s=lerp(1,sc,1-Math.pow(1-q,1.7)); e.style.transform=`translate(${x-x0}px,${y-y0}px) rotate(${lerp(r0,o.rot||0,q)}deg) scale(${s})`; e.style.opacity=q>.86?Math.max(0,(1-q)/.14):1; },t=>t).then(()=>e.remove()); };
const libAt=()=>{ const q=WK.rect(mode===4?lb:tis[1]); return {x:q.x+q.w/2,y:q.y+q.h/2}; };
const land=()=>{ if(mode===4){ const p=libAt(); WK.tween(420,t=>{ lb.style.scale=1+.2*Math.sin(t*Math.PI); },t=>t).then(()=>lb.style.scale=''); WK.sparks(root,p.x,p.y-18,COL); buzz(12); return; } const s=tis[1].firstElementChild; if(s&&s.tagName==='svg') WK.tween(320,t=>{ s.style.transform=`scale(${1+.34*Math.sin(t*Math.PI)})`; },t=>t).then(()=>s.style.transform=''); const p=libAt(); WK.sparks(root,p.x,p.y-8,COL); buzz(10); };
/* the next card waits under this one and comes up in place */
let up=null, upS=.9, upO=.3;
const under=(k,q)=>{ if(up&&up.k===k) return; const c=items[k+1]&&card(k+1); if(!c) return; if(q<=0){ c.style.transform=c.style.opacity=''; return; } upS=.9+.07*q; upO=.3+.5*q; c.style.transform=`translate3d(0,${-F.STEP}px,0) scale(${upS})`; c.style.opacity=upO; };
const settle=()=>{ if(up){ up.a.stop(); const {c,f}=up; up=null; c.style.transform=c.style.opacity=f.style.opacity=''; } };
const next=(k,j=items[k+1]?k+1:0)=>{ settle(); const n=items[j], c=card(j), f=$('.finfo',n), s0=j===k+1?upS:.94, o0=j===k+1?upO:.2; c.style.transform=`scale(${s0})`; c.style.opacity=o0; f.style.opacity=0; F.jump(j); if(mode===2) F.slim(false);
  const z=up={k:j-1,c,f}; z.a=WK.spring(0,1,t=>{ if(up!==z) return; c.style.transform=`scale(${lerp(s0,1,t)})`; c.style.opacity=clamp(lerp(o0,1,t*1.3),0,1); f.style.opacity=clamp(t,0,1); },{response:.4,damping:.74}); z.a.done.then(()=>{ if(up===z) settle(); }); };

/* ---------- 2: above = play, below = slide. Left = next, right = save ---------- */
const mk=h('<div class="xmk"><i></i><span></span></div>'); hp.appendChild(mk); let mkD=0;
const P=h('<div class="xpad"></div>'); hp.insertBefore(P,feed);
const S=h(`<div class="xsl"><i class="fl"></i><button type="button" class="l" aria-label="Next">${NEXT(20)}<span>Next</span></button><button type="button" class="r" aria-label="Save">${WK.ic('starS',20)}<span>Save</span></button><div class="kn"><em class="n"><svg width="30" height="14" viewBox="0 0 52 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M13 4 5 12l8 8M39 4l8 8-8 8"/></svg></em><em class="a">${NEXT(22)}</em><em class="b">${WK.ic('starS',24)}</em></div></div>`); hp.appendChild(S);
const kn=$('.kn',S), fl=$('.fl',S); let kx=0, kA=null; const HOT=74;
const knob=dx=>{ const m=Math.abs(dx), d=dx<0?-1:1; kx=d*(m<124?m:Math.min(138,124+(m-124)*.3)); const q=clamp(m/HOT,0,1); kn.style.transform=`translate3d(${kx}px,0,0)`; kn.style.setProperty('--q',q); kn.classList.toggle('ll',dx<-6); kn.classList.toggle('rr',dx>6); kn.classList.toggle('hot',m>HOT);
  fl.style.opacity=q; fl.style.left=(dx>0?151.5:151.5+kx)+'px'; fl.style.width=46+Math.abs(kx)+'px'; fl.classList.toggle('rr',dx>0); S.style.setProperty('--l',dx<0?1-clamp(m/44,0,1):1-.75*q); S.style.setProperty('--r',dx>0?1-clamp(m/44,0,1):1-.75*q); };
const pad=()=>{ const s=kept[REEL[at()].id]; $('.r span',S).textContent=s?'Saved':'Save'; S.classList.toggle('sv',!!s); };
const mark=(dx,k)=>{ if(kA){ kA.stop(); kA=null; } if(mode===2) knob(dx); const m=Math.abs(dx), q=clamp(m/HOT,0,1), d=dx>0?1:-1; if(m<4){ mk.style.opacity=0; mkD=0; return; } if(d!==mkD){ mkD=d; mk.classList.toggle('l',d<0); $('i',mk).innerHTML=d>0?WK.ic('starS',42):NEXT(38); $('span',mk).textContent=d>0?(kept[REEL[k].id]?'Saved':'Save'):'Next'; }
  mk.style.opacity=clamp((m-10)/50,0,1); mk.style.transform=`translateX(${dx*.28}px) scale(${.6+.4*q})`; mk.classList.toggle('hot',m>HOT); };
const pose=(c,dx)=>{ c.style.transformOrigin='50% 130%'; c.style.transform=`translate3d(${dx}px,0,0) rotate(${dx*.026}deg)`; };
const unpose=c=>{ c.style.transform=c.style.transformOrigin=c.style.visibility=''; };
let sw=null;
/* the whole lower part is the app's, in any state; nothing on the picture is */
WK.track(hp,{axis:'x',can:s=>mode===2&&F.open&&!busy&&!full&&!WK.sheets.length&&s.y0>H2+80,
  start:()=>{ hushNudge(); settle(); const k=at(); sw={k,c:card(k),dx:0,hot:false}; items[k].classList.add('top'); S.classList.add('held'); },
  move:s=>{ if(!sw) return; sw.dx=s.dx; pose(sw.c,s.dx); mark(s.dx,sw.k); under(sw.k,clamp(Math.abs(s.dx)/180,.02,1)); const hot=Math.abs(s.dx)>HOT; if(hot!==sw.hot){ sw.hot=hot; if(hot) buzz(8); } },
  end:s=>{ const z=sw; sw=null; S.classList.remove('held'); if(!z) return; const flick=Math.abs(s.vx)>430&&Math.sign(s.vx)===Math.sign(z.dx)&&Math.abs(z.dx)>24, go=!s.cancel&&(flick||(z.hot&&!(Math.sign(s.vx)!==Math.sign(z.dx)&&Math.abs(s.vx)>260)));
    if(go) return z.dx>0?keepSwipe(z.k,z.dx):dropSwipe(z.k,z.dx);
    back(z.k,z.dx,s.vx); }});
const back=(k,dx,v)=>{ const c=card(k); WK.spring(dx,0,x=>{ pose(c,x); mark(x,k); under(k,clamp(Math.abs(x)/180,.02,1)); },{v:v||0,response:.4,damping:.72}).done.then(()=>{ under(k,0); unpose(c); items[k].classList.remove('top'); mark(0); }); };
/* a tap on Next or Save slides the knob there by itself */
const auto=d=>{ if(busy||sw||full) return; hushNudge(); settle(); const k=at(), c=card(k); busy=true; items[k].classList.add('top'); buzz(6); WK.tween(190,t=>{ const x=d*130*t; pose(c,x); mark(x,k); under(k,clamp(Math.abs(x)/180,.02,1)); },t=>t*(2-t)).then(()=>{ busy=false; d>0?keepSwipe(k,130):dropSwipe(k,-130); }); };
$('.l',S).addEventListener('click',e=>{ e.stopPropagation(); auto(-1); }); $('.r',S).addEventListener('click',e=>{ e.stopPropagation(); auto(1); });
const at0=(k,dx)=>{ const f=bleed&&!REEL[k].game?1:0, y=(80-4*F.c)*(1-f), hh=hgt()+(80-4*F.c)*f, a=dx*.026*Math.PI/180; return {x:8-8*f+dx+Math.sin(a)*hh*.8,y:y+(1-Math.cos(a))*hh*.8,w:377+16*f,h:hh,rot:dx*.026,rad:f?1:40}; };
function keepSwipe(k,dx=0){ if(busy) return; busy=true; const c=card(k), id=REEL[k].id, p=shot(k), f=at0(k,dx); c.style.visibility='hidden'; mkOut(); F.like(k,true);
  fly(p,f,libAt(),{ms:560,up:-110}).then(()=>{ land(); keep(id,k); });
  if(!dx) under(k,.4); next(k); unpose(c); items[k].classList.remove('top'); setTimeout(()=>busy=false,160); }
function dropSwipe(k,dx=0){ if(busy) return; busy=true; const c=card(k), p=shot(k), f=at0(k,dx); c.style.visibility='hidden'; mkOut();
  fly(p,f,{x:-330,y:f.y+f.h/2+60},{ms:380,up:0,s:.94,rot:-20}); const el=items[k];
  if(!dx) under(k,.4); next(k); unpose(c); el.classList.remove('top'); setTimeout(()=>busy=false,160); }
const mkOut=()=>{ mk.classList.remove('hot'); WK.tween(180,t=>{ mk.style.opacity=1-t; }).then(()=>{ mkD=0; }); if(kA) kA.stop(); if(mode===2) kA=WK.spring(kx,0,knob,{response:.42,damping:.68}); };
/* no wheel and no arrow keys up or down here either; left and right keys do the same as the finger */
hp.addEventListener('wheel',e=>{ if(mode===2){ e.preventDefault(); e.stopPropagation(); } },{capture:true,passive:false});
addEventListener('keydown',e=>{ if(mode!==2||!F.open||nav.stack.length||WK.sheets.length||(cur&&cur.state==='play')||!/^Arrow/.test(e.key)) return; e.preventDefault(); e.stopImmediatePropagation(); if(ob) obEnd(); if(e.key==='ArrowRight') auto(1); if(e.key==='ArrowLeft') auto(-1); },true);
/* comments: the shorter picture shrinks from its own height */
const cm0=WK.comments; WK.comments=(r,o={})=>{ if(mode===2&&o.under&&F.open){ const u=o.under, c=card(at()); o=Object.assign({},o,{under:q=>{ u(q); c.style.height=lerp(H2,214,clamp(q,0,1.02))+'px'; }}); } if(mode===5&&F.open&&o.under){ const u=o.under, g=o.gone, c=card(at()); o=Object.assign({},o,{under:q=>{ u(q); const t=clamp(q,0,1.02); c.style.top=lerp(Y5,82,t)+'px'; c.style.height=lerp(H5,214,t)+'px'; cmF=clamp(q,0,1); c.classList.toggle('cmt',q>.1); wheel(F.p); },gone:()=>{ if(g) g(); cmF=0; c.classList.remove('cmt'); wheel(F.p); }}); } return cm0(r,o); };

/* ---------- onboarding: how the app works, with the cat's paw, on the real first card. Any touch takes over ---------- */
const PAW=`<img class="xobf" src="${I}paw-cat2.webp" alt="" draggable="false">`;
const O=h(`<div class="xob"><u class="sc"></u><div class="fg"><s></s>${PAW}</div><div class="xcp"><b></b><button type="button" class="ok">Got it</button></div></div>`);
root.appendChild(O); let ob=null, obWant=false; const obSeen={};
const oF=$('.fg',O), oS=$('.sc',O), oB=$('.xcp b',O);
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2, seg=(u,a,b)=>clamp((u-a)/(b-a),0,1), backE=t=>1+2.2*Math.pow(t-1,3)+1.2*Math.pow(t-1,2);
const paw=(x,y,vis,press=0,rot=0)=>{ oF.style.opacity=vis; oF.style.transform=`translate(${x}px,${y+(1-vis)*22}px) rotate(${rot.toFixed(2)}deg) scale(${1.1-.14*press})`; oF.classList.toggle('dn',press>.5); };
/* 2: the knob and the card move together */
const bSlide=d=>(u,k,c)=>{ const g=ease(seg(u,520,1250)), bk=seg(u,1800,2350), dx=d*124*g*(bk?1-backE(bk):1), press=seg(u,330,500)*(1-seg(u,1760,1900)), vis=seg(u,60,340)*(1-seg(u,1800,2000)), x0=197-d*6, x=x0+d*116*g;
  pose(c,dx); mark(dx,k); under(k,clamp(Math.abs(dx)/180,.02,1)); paw(x,708,vis,press,d*(9*Math.sin(Math.PI*seg(u,520,1250))-3*g)); };
const bTap=(u)=>{ const vis=seg(u,60,340)*(1-seg(u,2050,2300)), press=seg(u,520,640)*(1-seg(u,760,900))+seg(u,1250,1370)*(1-seg(u,1490,1630)); oS.style.opacity=.62*vis; paw(196+26*Math.sin(u/520),360,vis,press,4*Math.sin(u/420)); };
/* 3A: into the box */
const bBox=(u,k,c)=>{ const m=bc(), vis=seg(u,60,340)*(1-seg(u,2280,2480)), press=seg(u,380,520)*(1-seg(u,2180,2280)), l=ease(seg(u,560,960)), g=ease(seg(u,980,1750)), hot=u>1500&&u<2300, inn=seg(u,2150,2420), come=seg(u,2720,3050);
  const x=lerp(150,m.x,g), y=lerp(430,m.y-34,g)-46*Math.sin(Math.PI*g)*.8, s=lerp(1,lerp(.34,.2,g),l)*(1-.8*inn);
  hp.classList.toggle('lifting',u>560&&u<2300); B.classList.toggle('hot',hot); if(u>2300&&!ob.gl){ ob.gl=1; gulp(); } if(u<2200) ob.gl=0;
  if(come>0){ c.style.transformOrigin='50% 50%'; c.style.transform=`scale(${lerp(.94,1,come)})`; c.style.opacity=come; } else { c.style.transformOrigin='142px 354px'; c.style.transform=`translate3d(${x-150}px,${y-430+inn*60}px,0) scale(${s}) rotate(${-6*Math.sin(Math.PI*g)}deg)`; c.style.opacity=1-inn; } c.style.borderRadius='40px';
  under(k,come?1-come:clamp(l,.02,1)); paw(x,y,vis,press,-8*Math.sin(Math.PI*g)); };
bBox.off=(k,c)=>{ hp.classList.remove('lifting'); B.classList.remove('hot','gulp'); c.style.opacity=c.style.borderRadius=''; under(k,0); unpose(c); };
const bUp=(u,k)=>{ const g=ease(seg(u,480,1080)), bk=seg(u,1500,2000), q=.3*g*(bk?1-backE(bk):1), vis=seg(u,60,340)*(1-seg(u,1450,1650)), press=seg(u,330,470)*(1-seg(u,1400,1520)); F.set(k+q); paw(132,590-200*g,vis,press,4*g); };
bUp.off=k=>F.set(k);
/* 3B: a tap, and where it went */
const bSave=(u,k)=>{ const vis=seg(u,60,340)*(1-seg(u,1300,1500)), press=seg(u,620,740)*(1-seg(u,900,1040)), g=seg(u,1000,1700), q=ease(g), b=WK.rect(lb), x=lerp(317,b.x+b.w/2,q), y=lerp(728,b.y+b.h/2,q*q); Q.style.scale=1-.07*press; paw(306,732,vis,press,62);
  om.style.opacity=g>0&&g<1?1:0; om.style.transform=`translate(${x-22}px,${y-30-26*Math.sin(Math.PI*q)}px) scale(${lerp(1.5,.8,q)})`; lb.style.scale=1+.16*Math.sin(Math.PI*seg(u,1660,2060)); };
const bIn=u=>{ const b=WK.rect(lb), vis=seg(u,60,340)*(1-seg(u,1700,1950)), a=seg(u,500,620)*(1-seg(u,800,950)); paw(b.x+b.w/2-8,b.y+b.h/2,vis,a,58); lb.style.scale=1+.07*Math.sin(u/190)*vis; };
bSave.off=()=>{ om.style.opacity=0; Q.style.scale=lb.style.scale=''; }; bIn.off=()=>{ lb.style.scale=''; };
const SC={2:[['Play up here',2400,bTap],['Slide right to save',2600,bSlide(1)],['Slide left for the next',2600,bSlide(-1)]],
 3:[['Drag it into the box',3300,bBox],['Swipe up for the next',2300,bUp]],
 4:[['Tap to save the game',2200,bSave],['Your games live here',2100,bIn],['Swipe up for the next',2300,bUp]]};
const beat=n=>{ ob.b=n; ob.t0=0; const t=SC[mode][n][0]; if(oB.textContent!==t){ if(!oB.textContent) oB.textContent=t; else { oB.style.opacity=0; setTimeout(()=>{ oB.textContent=t; oB.style.opacity=''; },150); } } };
const obFrame=n=>{ if(!ob) return; requestAnimationFrame(obFrame); if(!ob.t0) ob.t0=n; const L=SC[mode], s=L[ob.b], u=n-ob.t0; s[2](Math.min(u,s[1]),ob.k,ob.c); if(u>=s[1]){ if(s[2].off) s[2].off(ob.k,ob.c); oS.style.opacity=0; beat((ob.b+1)%L.length); } };
const obShow=()=>{ obWant=false; if(ob||!SC[mode]||cur||busy) return; obSeen[mode]=true; hushNudge(); clearTimeout(mvT); const k=at(), c=card(k); ob={k,c,b:0,t0:0,m:mode}; oB.textContent=''; om.src=I+REEL[k].cover+'.webp'; items[k].classList.add('top'); app.classList.add('xobOn'); beat(0); requestAnimationFrame(obFrame); };
function obEnd(){ if(!ob) return; const z=ob; ob=null; app.classList.remove('xobOn'); oF.style.opacity=oS.style.opacity=0; const f=SC[z.m][z.b][2]; if(f.off) f.off(z.k,z.c); under(z.k,0); unpose(z.c); items[z.k].classList.remove('top'); mark(0); }
$('.ok',O).addEventListener('click',e=>{ e.stopPropagation(); buzz(6); obEnd(); });
app.addEventListener('pointerdown',e=>{ if(ob&&!e.target.closest('.xcp')) obEnd(); },true);
const om=h('<img class="xom" alt="">'); O.appendChild(om);

/* show it once by moving, not by telling */
let ndT=0, nd=null, nudged=false;
const hushNudge=()=>{ clearTimeout(ndT); if(nd){ const z=nd; nd=null; z.dead=true; under(z.k,0); unpose(card(z.k)); items[z.k].classList.remove('top'); mark(0); } };
const nudge=k=>{ if(busy||sw||at()!==k||mode!==2) return; nudged=true; const c=card(k), z=nd={k}; items[k].classList.add('top'); WK.tween(1100,t=>{ if(z.dead) return; const x=34*Math.sin(Math.min(1,t*1.15)*Math.PI)*(1-.2*t); pose(c,x); mark(x,k); under(k,clamp(Math.abs(x)/180,.02,1)); },t=>t).then(()=>{ if(z.dead) return; nd=null; under(k,0); unpose(c); mark(0); items[k].classList.remove('top'); }); };

/* ---------- 3A: a big box on the tab bar. 3B: a Save pill, right above the game center ---------- */
const LB='<span class="lb"><i></i><em></em><b></b></span>';
const B=h(`<button type="button" class="xbx" aria-label="Save"><i class="sh"></i><img class="bk" src="${I}box-back.webp" alt=""><div class="in"><img class="cvr" alt=""><img class="pw" src="${I}paw-cat2.webp" alt=""></div><img class="fr" src="${I}box-front.webp" alt="">${LB}</button>`), Q=h(`<button type="button" class="xsp" aria-label="Save">${LB}</button>`); hp.appendChild(B); hp.appendChild(Q);
$$('img',B).forEach(i=>i.draggable=false);
const bIn2=$('.in',B), svB=()=>mode===4?Q:mode===3?B:mode===5?R:null; let svS='';
function sv(){ const b=svB(); if(!b) return; const r=REEL[at()], s=kept[r.id], st=!s?'idle':s.ready?(s.game?'rd':'ok'):'dl', key=mode+st+r.id; if(key!==svS){ svS=key; b.dataset.s=st; if(s) $('.cvr',B).src=I+r.cover+'.webp';
   $('em',b).innerHTML=st==='rd'?WK.ic('play',16):st==='ok'?WK.ic('saveA',18):WK.ic(st==='dl'?'download':'starL',18); $('b',b).textContent=st==='rd'?'Play':st==='ok'?'Saved':st==='dl'?'0%':'Save'; b.setAttribute('aria-label',$('b',b).textContent); } svRing(); }
function svRing(){ const b=svB(); if(!b||b.dataset.s!=='dl') return; const s=kept[REEL[at()].id]; if(!s||!s.d) return; b.style.setProperty('--p',s.p); $('b',b).textContent=Math.round(s.p*100)+'%'; }
const once=(el,c,ms)=>{ el.classList.remove(c); void el.offsetWidth; el.classList.add(c); clearTimeout(el['t_'+c]); el['t_'+c]=setTimeout(()=>el.classList.remove(c),ms); };
const hop=()=>{ const b=svB(); if(!b||(mode===5&&!big)||b.dataset.s!=='idle'||lift||ob) return; once(b,'hop',900); };
const bc=()=>({x:306-41*F.c,y:706+10*F.c});      /* the mouth of the box */
const gulp=()=>{ once(B,'gulp',760); const m=bc(); WK.sparks(root,m.x,m.y-22,COL); buzz(12); };
/* the picture goes in between the back and the front of the box */
const drop=(pic,q)=>{ const b=WK.rect(B), z=b.w/164, lx=(q.x-b.x)/z, ly=(q.y-b.y)/z, w=q.w/z, hh=q.h/z, e=h(`<div class="xdp" style="left:${lx}px;top:${ly}px;width:${w}px;height:${hh}px;border-radius:${40*w/377}px"></div>`); e.appendChild(pic); bIn2.appendChild(e); const x0=lx+w/2, y0=ly+hh/2, s1=56/w;
  return WK.tween(600,t=>{ const a=clamp(t/.6,0,1), g=1-Math.pow(1-a,2), d=clamp((t-.56)/.44,0,1), x=lerp(x0,82,g), y=lerp(y0,6,g)-34*Math.sin(Math.PI*g)+d*d*128; e.style.transform=`translate(${x-x0}px,${y-y0}px) rotate(${-8*Math.sin(Math.PI*g)}deg) scale(${lerp(1,s1,g)})`; },t=>t).then(()=>e.remove()); };
const tapSave=e=>{ e.stopPropagation(); const k=at(), r=REEL[k], st=svB().dataset.s; if(busy||lift) return; if(st==='rd') return openFull(r.id,{from:card(k)}); if(st==='dl') return WK.pop($('.lb',svB()),1.06);
  if(st==='ok'){ delete kept[r.id]; REEL.forEach((x,j)=>{ if(x.id===r.id) $('.f-save em',items[j]).innerHTML=WK.ic('save',20); }); sv(); lbPaint(); return; }
  hushNudge(); buzz(6); const p=shot(k), f=at0(k,0); if(mode===5){ keep(r.id); const q=WK.rect(R); WK.sparks(root,q.x+q.w/2,q.y,COL); buzz(12); WK.pop($('.lb',R),1.08); sv(); return; } if(mode===3){ once(B,'open',700); drop(p,f).then(()=>{ gulp(); keep(r.id); sv(); }); } else fly(p,f,libAt(),{ms:540,up:-30,s:.12}).then(()=>{ keep(r.id); land(); sv(); }); };
B.addEventListener('click',tapSave); Q.addEventListener('click',tapSave);
/* pick the card up: pull it sideways */
let lift=null;
const grab=(k,x,y)=>{ if(lift||busy) return false; hushNudge(); settle(); const c=card(k), q=WK.rect(c); lift={k,c,ox:x-q.x,oy:y-q.y,x,y,sx:x,sy:y,s:1,q,hot:false}; c.style.transformOrigin=`${lift.ox}px ${lift.oy}px`; c.classList.add('up'); items[k].classList.add('top'); hp.classList.add('lifting'); buzz(10); const l=lift; l.a=WK.spring(1,.34,s=>{ l.s=s; under(k,clamp((1-s)/.66,.02,1)); carry(); },{response:.36,damping:.7}); return true; };
const carry=()=>{ const l=lift; if(!l||l.done) return; let dx=l.x-l.sx, dy=l.y-l.sy, s=l.s; const BC=bc(), d=Math.hypot(l.x-BC.x,l.y-BC.y), hot=d<112, pull=clamp(1-d/170,0,1); if(hot!==l.hot){ l.hot=hot; buzz(hot?10:4); B.classList.toggle('hot',hot); }
  dx+=(BC.x-l.x)*pull*.5; dy+=(BC.y-40-l.y)*pull*.5; s*=1-.4*pull; l.tx=dx; l.ty=dy; l.ts=s; l.c.style.transform=`translate3d(${dx}px,${dy}px,0) scale(${s}) rotate(${clamp((l.x-l.sx)*.03,-7,7)}deg)`; };
const carryTo=(x,y)=>{ if(lift){ lift.x=x; lift.y=y; carry(); } };
const letGo=(vx=0,vy=0,cancel)=>{ const l=lift; if(!l) return; const c=l.c, BC=bc(), px=l.x+vx*.12, py=l.y+vy*.12, hit=!cancel&&(l.hot||Math.hypot(px-BC.x,py-BC.y)<124); l.a.stop(); hp.classList.remove('lifting'); l.done=true;
  const id=REEL[l.k].id, x0=l.tx||0,y0=l.ty||0,s0=l.ts||l.s;
  if(hit&&!kept[id]){ busy=true; const q=WK.rect(c), p=shot(l.k), k=l.k; c.style.visibility='hidden'; lift=null; drop(p,q).then(()=>{ B.classList.remove('hot'); gulp(); keep(id); sv(); }); next(k); c.classList.remove('up'); unpose(c); items[k].classList.remove('top'); setTimeout(()=>busy=false,420); return; }
  B.classList.remove('hot');
  WK.spring(0,1,t=>{ c.style.transform=`translate3d(${lerp(x0,0,t)}px,${lerp(y0,0,t)}px,0) scale(${lerp(s0,1,t)})`; under(l.k,clamp(1-t,.02,1)); },{response:.42,damping:.74}).done.then(()=>{ under(l.k,0); c.classList.remove('up'); unpose(c); items[l.k].classList.remove('top'); }); lift=null; };
WK.track(feed,{axis:'x',can:s=>mode===3&&F.open&&!busy&&!lift&&!full&&!s.target.closest('.xbx')&&can(s),
  start:s=>grab(at(),s.x,s.y), move:s=>carryTo(s.x,s.y), end:s=>letGo(s.vx,s.vy,s.cancel)});
feed.addEventListener('touchmove',e=>{ if((lift||(cur&&cur.state==='play'))&&e.cancelable) e.preventDefault(); },{passive:false});

/* ---------- 3B: the Library stands alone on the right; Home, Create, Chats and Me share one bar ---------- */
const CRE='<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2.100" stroke-linecap="round" stroke-linejoin="round"><rect x="3.200" y="3.200" width="19.600" height="19.600" rx="6.600"/><path d="M13 8.600v8.800M8.600 13h8.800"/></svg>';
const xb=h(`<div class="xtb">${[['home','Home'],['cre','Create'],['chat','Chats'],['me','Me']].map(a=>`<button type="button" data-t="${a[0]}" aria-label="${a[1]}"></button>`).join('')}</div>`), lb=h(`<button type="button" class="xlb" aria-label="Library"><i></i><img alt=""><svg class="rg" width="84" height="78" viewBox="0 0 84 78"><rect x="2.500" y="2.500" width="79" height="73" rx="29" pathLength="100"/></svg></button>`); $('.tbar',root).after(xb,lb);
const TI4={home:0,chat:2,me:3}; function xtb(){ const n=WK.tabAt(); $$('button',xb).forEach(b=>{ const t=b.dataset.t, on=TI4[t]===n; b.classList.toggle('on',on); b.innerHTML=t==='cre'?CRE:WK.ic(t+(on?'S':'L'),26); }); lb.classList.toggle('on',n===1); $('i',lb).innerHTML=WK.ic(n===1&&!lb.classList.contains('has')?'gameS':'gameL',34); }
xb.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; buzz(6); b.dataset.t==='cre'?WK.openCreate(0):WK.tab(TI4[b.dataset.t]); }); lb.addEventListener('click',()=>{ buzz(6); WK.tab(1); });
function lbPaint(){ const a=Object.values(kept).sort((x,y)=>y.n-x.n), on=a.filter(s=>s.d), s=a[0]; lb.classList.toggle('has',!!s); lb.classList.toggle('dl',on.length>0); if(s){ const u=I+s.r.cover+'.webp', im=$('img',lb); if(im.dataset.u!==u){ im.dataset.u=im.src=u; } } if(on.length) $('rect',lb).style.strokeDashoffset=100*(1-on.reduce((x,y)=>x+y.p,0)/on.length); }
xtb(); putRing();

/* ---------- 4: a smaller card on a reel, like a scroll. Everything is the app's until the card is tapped and grows; then everything in it is the game's ---------- */
const ROLL=494, Y5=182, H5=480, PLS='<svg width="30" height="30" viewBox="0 0 30 30" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><path d="M12.500 4.500v8h-8M4.500 4.500l8 8M17.500 25.500v-8h8M25.500 25.500l-8-8"/></svg>';
const wt=h('<div class="xwt"></div>'), R=h(`<button type="button" class="xbs" aria-label="Save">${LB}</button>`), ba=h(`<div class="xba"><button type="button" class="dn" aria-label="Back to the feed">${PLS}</button><div class="nm"><b></b><span></span></div></div>`); ba.appendChild(R); hp.appendChild(wt); hp.appendChild(ba);
const tp=h(`<div class="xtp"><i></i><i></i><b></b><img src="${I}paw-cat2.webp" alt="" draggable="false"></div>`); hp.appendChild(tp);
let big=false, z5=0, zA=null, zK=0, cmF=0; $('.nm b',ba).textContent=REEL[0].name; $('.nm span',ba).textContent=REEL[0].by;
/* the reel: the card before and the card after roll away and fade */
const NR=items.length, off=(k,p)=>{ const d=((k-p)%NR+NR)%NR; return d>NR/2?d-NR:d; };
const wheel=p=>items.forEach((el,k)=>{ const d=off(k,p), m=Math.abs(d), g=Math.sign(d), t=el.style; if(m>=1.5){ if(t.visibility!=='hidden') t.visibility='hidden'; return; } const n=Math.min(1,m), y=d>0?-H5/2:H5/2, near=clamp(1-m*1.6,0,1), f=lerp(1,lerp(lerp(.95,1.06,foc),1,Math.max(clamp(z5,0,1),cmF)),near); t.visibility=''; t.setProperty('--d',n.toFixed(3)); t.transformOrigin=`196.5px ${Y5+H5/2}px`;
  t.translate=`0px ${(p*F.STEP+d*ROLL+g*(z5*150+foc*15)*n).toFixed(2)}px`; t.transform=(m>.001?`translateY(${y}px) perspective(900px) rotateX(${(-34*g*Math.min(1.3,m)).toFixed(2)}deg) scale(${(1-.1*n).toFixed(4)}) translateY(${-y}px)`:'')+` scale(${f.toFixed(4)})`; t.opacity=m<.001?'':((1-.36*n)*(1-Math.max(clamp(z5,0,1),cmF)*n)).toFixed(3); });
/* it stops in the middle: the card comes a little closer, and asks for a tap */
let foc=0, focTo=0, fA=null, spin=null, cutT=0, met=false, lastR=0;
const focus=on=>{ const to=on?1:0; if(to===focTo) return; focTo=to; if(fA) fA.stop(); beckon(); fA=WK.spring(foc,to,q=>{ foc=q; wheel(F.p); },on?{response:.5,damping:.5}:{response:.26,damping:.9}); if(on){ buzz(6); setTimeout(beckon,460); } };
function beckon(){ const k=at(), on=mode===5&&!big&&focTo===1&&foc>.7&&!spin&&!spinWant&&REEL[k].game&&F.open&&!nav.stack.length&&!WK.sheets.length&&!full; hp.classList.toggle('beck',on); hp.classList.toggle('paw5',!met); items.forEach((e,j)=>e.classList.toggle('beck5',on&&j===k)); }
setInterval(()=>{ if(mode===5) beckon(); },400);
/* the way in: the reel rolls by and lands */
const rollWait=()=>{ if(spinWant&&mode===5&&F.open&&!nav.stack.length&&!full&&!document.hidden&&!document.documentElement.matches('.phone.xfs:not(.xfs-on)')) rollIn(); };
const rollIn=()=>{ spinWant=false; const k=at(), z=spin={k}, n=7, t0=performance.now(), ms=1700; focus(false); foc=0; sleep(); const fr=now=>{ if(spin!==z) return; const t=clamp((now-t0)/ms,0,1), u=t-1, q=1+1.5*u*u*u+.5*u*u; F.set(k-n+n*q); feed.style.opacity=clamp(t*8,0,1); if(t<1) return requestAnimationFrame(fr); land5(); }; requestAnimationFrame(fr); };
const land5=()=>{ if(!spin) return; const k=spin.k; spin=null; feed.style.opacity=''; gate(k); arrive(k); F.go(k); };
feed.addEventListener('pointerdown',()=>{ if(spin){ cutT=performance.now(); land5(); } },true);
const roll=k=>{ const p=F.p; if(Math.abs(k-p)>NR/2) F.set(p+(k>p?NR:-NR)); F.go(k); };
const unwheel=()=>items.forEach((el,k)=>{ el.style.cssText=`transform:translateY(${k*F.STEP}px)`; });
const zset=q=>{ z5=q; const c=clamp(q,0,1); items[zK].style.setProperty('--z',q.toFixed(4)); hp.style.setProperty('--zc',c.toFixed(4)); ba.style.transform=`translateY(${(1-q)*112}px)`; ba.style.opacity=clamp(q*2-.4,0,1); wheel(F.p); };
const zTo=(to,v)=>{ if(zA) zA.stop(); zA=WK.spring(z5,to,zset,{response:to?.44:.42,damping:to?.74:.82,v:v||0}); return zA.done; };
const tell=k=>{ zK=k; $('.nm b',ba).textContent=REEL[k].name; $('.nm span',ba).textContent=REEL[k].by; };
const go5=on=>{ const c=cur; if(!c) return; c.state=on?'play':'hold'; items[c.k].classList.toggle('playing',on); app.classList.toggle('playingNow',on); hp.classList.toggle('playingNow',on); const i=c.z.inst; if(on){ i.setMode('play'); i.start(); c.n=performance.now(); } else { unguide(); i.setMode('pause'); i.stop(); try{ i.snapshot(); }catch(_){} } };
const blow=k=>{ if(big||busy||full||spin||performance.now()-cutT<400) return; obEnd(); big=true; met=true; beckon(); tell(k); F.slim(false); buzz(8); items[k].classList.add('top'); app.classList.add('xbig'); sv(); zTo(1); if(!REEL[k].game) return; if(cur&&cur.k===k&&cur.state==='hold') go5(true); else play(k); };
const small=(v,now)=>{ if(!big) return; big=false; buzz(6); const c=cur, k=zK; if(c){ if(c.state==='play') go5(false); else if(c.state!=='full') stop(); } if(REEL[k].game===undefined||!REEL[k].game){ if(items[k].classList.contains('psd')) pauseV(k,false); WK.playVideos(); } app.classList.remove('xbig'); const end=()=>{ if(big) return; items[k].classList.remove('top'); beckon(); }; if(now){ if(zA) zA.stop(); zset(0); end(); } else zTo(0,v).then(end); };
$('.dn',ba).addEventListener('click',e=>{ e.stopPropagation(); small(); });
R.addEventListener('click',e=>tapSave(e));
/* the strip under the picture: pull it up or down and the card comes back with the finger */
WK.track(ba,{axis:'y',can:()=>big&&!full&&!WK.sheets.length,start:()=>{ if(zA) zA.stop(); },move:s=>zset(1-.62*clamp(Math.abs(s.dy)/240,0,1)),end:s=>{ if(!s.cancel&&(Math.abs(s.dy)>64||Math.abs(s.vy)>420)) small(); else zTo(1); }});

/* ---------- video look: in the same card, or edge to edge (B) ---------- */
let bleed=false;
const spread=p=>{ items.forEach((el,k)=>{ if(!el.classList.contains('xvd')||Math.abs(k-p)>1.6) return; const f=clamp(1-Math.abs(k-p)*1.5,0,1); el.style.setProperty('--f',(f*f*(3-2*f)).toFixed(4)); }); };

/* ---------- who gets the finger ---------- */
/* while playing, the picture is the game's; everything below it is the feed's */
const can=s=>{ if(lift||full||big) return false; if(!cur||(cur.state!=='play'&&cur.state!=='load')) return true; return s.y0<74||s.y0>689+10*F.c; };
let mvT=0, tpT=0;
WK.xp={
 can:s=>mode!==2&&can(s), canX:s=>F.pane!==1?true:mode===1||mode>3?can(s)&&!(steers(at())&&s.y0>74&&s.y0<690):false,
 get playing(){ return !!cur&&cur.state==='play'; },
 get pitch(){ return mode===5?ROLL:0; },
 follow(p){ if(mode===5){ wheel(p); const r=Math.round(p); if(r!==lastR){ lastR=r; buzz(3); } if(spin) return; focus(Math.abs(p-r)<.012); } gate(p); if(bleed) spread(p); },
 look(on){ bleed=on; $$('.xlk').forEach(b=>b.classList.toggle('on',on)); hp.classList.toggle('bleed',on); items.forEach(e=>e.style.removeProperty('--f')); if(on) spread(F.p); },
 moved(k){ if(cur&&cur.k!==k) stop(); if(pre&&pre.k!==k) sleep(); hushOne(); rest(k); arrive(k); items.forEach((e,j)=>{ if(j!==k&&e.classList.contains('psd')) e.classList.remove('psd'); }); sv(); clearTimeout(mvT); mvT=setTimeout(()=>{ if(at()!==k) return; if(mode>2&&!kept[REEL[k].id]) hop(); },1900); pad(); if(mode===2) F.slim(false); },
 tap(k){ if(mode===5&&!big){ if(at()!==k) roll(k); else if(REEL[k].game&&ready(k)) openFull(REEL[k].id,{from:card(k)}); else blow(k); return true; } if(!REEL[k].game){ if(tpT){ clearTimeout(tpT); tpT=0; } else tpT=setTimeout(()=>{ tpT=0; if(at()!==k) return; const on=!items[k].classList.contains('psd'); pauseV(k,on); if(!on) WK.playVideos(); },250); return false; } if(at()!==k) return true; if(cur&&cur.k===k){ if(mode===2&&cur.state==='over'&&performance.now()-cur.ot>700) again(); return true; } if(ready(k)) return openFull(REEL[k].id,{from:card(k)}),true; play(k); return true; },
 save(k){ const id=REEL[k].id; if(kept[id]){ WK.pop($('.f-save em',items[k]),1.25); return true; } const e=$('.f-save em',items[k]), q=WK.rect(e); WK.pop(e,1.25); WK.sparks(root,q.x+q.w/2,q.y+4,['#FFC60A','#fede66']); keep(id); sv(); if(cur&&cur.k===k&&mode===1&&REEL[k].game) set(k,'dl'); return true; },
 reset(){ obEnd(); small(0,true); stop(); sleep(); hushNudge(); if(lift){ lift.done=true; lift=null; } busy=false; settle(); items.forEach((_,k)=>under(k,0)); hp.classList.remove('lifting'); $$('.xgh,.xdp',root).forEach(n=>n.remove()); B.classList.remove('hot','open','gulp','hop'); S.classList.remove('held'); mark(0); kept={}; items.forEach((el,k)=>{ if(el.classList.contains('psd')) pauseV(k,false); unpose(card(k)); el.classList.remove('top','hint'); const e=$('.f-save em',el); if(e) e.innerHTML=WK.ic('save',20); if(REEL[k].liked) F.like(k,false); rest(k); }); badge(); paint(); pad(); lbPaint(); },
 mode(m,quiet){ if(!quiet){ obEnd(); obWant=!!SC[m]&&(!obSeen[m]||mode===m); } small(0,true); if(m!==mode) sleep(); if(cur&&cur.state==='hold') stop(); const was=mode, sk=spin&&spin.k; mode=m; spin=null; spinWant=false; if(sk!==null) F.set(sk); feed.style.opacity=''; if(m===5){ F.slim(false); foc=focTo=0; met=false; wheel(F.p); if(!quiet) spinWant=true; else focus(true); } else if(was===5) unwheel(); app.classList.toggle('xv4',m===4); app.classList.toggle('xv5',m===5); L.inst=['fire']; L.saved=['candy','land']; L.upd=[['fire','4.8']]; L.hist=[['still','Played 6h ago',0]]; hp.classList.remove('xm1','xm2','xm3','xm4','xm5'); hp.classList.add('xm'+m); Object.values(pool).forEach(z=>{ if(z.inst) z.inst.resize(); }); putRing(); xtb(); pad(); knob(0); svS=''; sv(); items.forEach((e,k)=>rest(k)); nudged=false; gate(F.p); beckon(); if(m!==5) arrive(at()); else if(spinWant) setTimeout(rollWait,90); $$('.xsw button',app).forEach((b,i)=>{ if(i<5) b.classList.toggle('on',i===m-1); }); clearTimeout(ndT); clearTimeout(mvT); if(m>2&&!obWant) mvT=setTimeout(hop,1900); try{ history.replaceState(null,'','#'+m); }catch(_){} },
 get m(){return mode}, lib(){ this.mode(mode,true); WK.tab(1,{quiet:true}); }, T, get cur(){return cur}, get pre(){return pre}, get bleed(){return bleed}, get big(){return big}, get kept(){return kept}
};
const hushOne=()=>{ clearTimeout(ndT); if(nd){ const z=nd; nd=null; z.dead=true; under(z.k,0); unpose(card(z.k)); items[z.k].classList.remove('top'); mark(0); } };

/* ---------- Library: what was kept, first ---------- */
WK.libTop=()=>{ const a=Object.values(kept).sort((x,y)=>y.n-x.n); if(!a.length) return ''; const cell=(s,c='')=>`<button type="button" class="xcell ${c} ${s.ready?'':'dl'}" data-k="${s.id}"><i><img src="${I+s.r.cover}.webp" alt=""><em>${s.ready?WK.ic('play',c?20:15):`<svg class="r" width="34" height="34" viewBox="0 0 34 34"><circle cx="17" cy="17" r="15" style="stroke-dashoffset:${94.2*(1-s.p)}"/></svg>${WK.ic('download',15)}`}</em></i><b>${esc(s.r.name)}</b></button>`;
 if(mode===4) return `<div class="xlib xgc">${cell(a[0],'xhero')}${a.length>1?`<div class="hscroll"><div>${a.slice(1).map(s=>cell(s)).join('')}</div></div>`:''}</div>`;
 return `<div class="xlib"><h6>From your feed</h6><div class="hscroll"><div>${a.map(s=>cell(s)).join('')}</div></div></div>`; };
app.addEventListener('click',e=>{ const c=e.target.closest&&e.target.closest('.xcell'); if(!c) return; const s=kept[c.dataset.k]; if(!s) return; if(!s.game) return WK.viewMedia(WK.MEDIA[s.r.media],$('i',c)); if(s.ready) openFull(s.id,{from:$('i',c)}); else WK.pop($('em',c),1.15); });

/* ---------- switch on a phone ---------- */
const x=h(`<div class="xsw">${['1','2','3A','3B','4'].map(n=>`<button type="button">${n}</button>`).join('')}<button type="button" class="xlk" aria-label="Video look">${WK.ic('play',10)}</button></div>`); hp.appendChild(x);
$$('button',x).forEach((b,i)=>b.addEventListener('click',e=>{ e.stopPropagation(); if(i===5){ WK.xp.look(!bleed); return; } $('#flows').children[i].click(); }));
})();
