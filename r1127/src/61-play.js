/* a game: its page, the download in the button, joining a room, loading, playing */
(()=>{
const WK=window.WK, {h,$,$$,clamp,lerp,esc,wait}=WK, nav=WK.nav, I=WK.I, app=$('#app'), G=WK.GM, L=WK.lib;
const CAP=`<div class="cap"><button type="button" class="c1" aria-label="More">${WK.ic('more',20)}</button><i></i><button type="button" class="c2" aria-label="Leave">${WK.ic('target',20)}</button></div>`;
const capOn=(el,g,leave)=>{ $('.c1',el).addEventListener('click',()=>WK.shareSheet(`${g.n}${g.by?' · '+g.by:''}`)); $('.c2',el).addEventListener('click',leave); };
WK.launch=(id,o={})=>{ L.played(id); return G[id].land?playLand(id,o):playFull(id,o); };

/* ---- portrait: the card grows into the game ---- */
function playFull(id,o){ const g=G[id], r=o.from?WK.rect(o.from):null; let inst=null, gone=false, ready=!g.real;
  const pg=WK.page('a10',`<div class="pf"><div class="pfg"></div><div class="pfv">${WK.gm(id)}</div><div class="pfl"><div class="pfb" style="background-image:url(${g.cov})"></div><b>${esc(g.n)}</b>${g.by?`<span>by ${esc(g.by)}</span>`:''}<div class="pfbar"><i></i></div><em>Loading 0%</em>${g.tip?`<p>Tip: ${g.tip}</p>`:''}</div></div>${CAP}`,{as:r?'pop':'up',nobar:true});
  const el=pg.el, pf=$('.pf',el), ld=$('.pfl',el), host=$('.pfg',el), cap=$('.cap',el), vv=$('.pfv',el);
  if(r) pg.custom=(p,top)=>{ const q=clamp(p,0,1.02); top.style.background=`rgba(20,14,16,${clamp(p*1.5,0,1)})`; pf.style.left=lerp(r.x,0,q)+'px'; pf.style.top=lerp(r.y,0,q)+'px'; pf.style.width=lerp(r.w,393,q)+'px'; pf.style.height=lerp(r.h,852,q)+'px'; pf.style.borderRadius=lerp(Math.min(40,r.w/4),0,clamp(q,0,1))+'px'; ld.style.opacity=gone?0:clamp(p*1.6-.3,0,1); cap.style.opacity=clamp((p-.6)*2.5,0,1); if(o.from.isConnected) o.from.style.visibility=p<.995&&p>.001?'hidden':''; };
  pg.see=true;
  pg.onShow=async()=>{ pg.see=false; nav.refresh(); if(inst||gone) return;
    if(g.real) WK.games.dark.create(host,{onEvent(){}}).then(x=>{ if(gone){ x.destroy(); return; } inst=x; if(x.resize) x.resize(); ready=true; }).catch(()=>{ ready=true; });
    const t0=performance.now(), bar=$('.pfbar i',el), tx=$('.pfl em',el); let p=0;
    await new Promise(res=>{ const f=()=>{ if(gone) return res(); const t=(performance.now()-t0)/1900, want=ready?1:.92; p=Math.max(p,Math.min(want,1-Math.pow(1-clamp(t,0,1),1.4))); bar.style.width=p*100+'%'; tx.textContent=`Loading ${Math.round(p*100)}%`; if(p>=1) return res(); setTimeout(f,40); }; f(); });
    if(gone) return; if(inst){ inst.resize(); inst.setMode('play'); inst.start(); vv.style.display='none'; }
    await wait(160); pg.key='a11'; if(nav.top()===pg) WK.at('a11'); await WK.tween(380,t=>ld.style.opacity=1-t); ld.style.display='none'; };
  pg.onHide=()=>{ pg.see=true; };
  pg.leaving=()=>{ gone=true; if(inst){ try{ const s=inst.snapshot(); vv.style.display=''; if(s) vv.innerHTML=`<img class="cv" src="${s}" alt="">`; inst.destroy(); }catch(_){} inst=null; } };
  pg.onGone=()=>{ gone=true; if(o.from) o.from.style.visibility=''; if(inst){ inst.destroy(); inst=null; } };
  capOn(el,g,()=>nav.pop());
  return nav.push(pg,{as:pg.as,spring:{response:.46,damping:.92}}); }

/* ---- sideways: turn the phone, load, play ---- */
function playLand(id,o){ const g=G[id], rm=o.room; let gone=false;
  const pl=WK.PLAYERS.slice(0,rm?rm.have:0).concat([['You',I+'pj-you.webp']]);
  const pg=WK.page('f3',`<div class="f3"><div class="pfb" style="background-image:url(${g.cov})"></div><div class="f3c">${WK.ic('rotate',34)}<b>Turn your phone</b><span>This one plays sideways</span></div></div>
   <div class="lnd"><div class="pfv">${WK.gm(id)}</div><div class="pfl ${rm?'rm':''}"><div class="pfb" style="background-image:url(${g.cov})"></div><b>${esc(g.n)}</b><span>${rm?'Joining Mia’s room':'by '+esc(g.by)}</span>${rm?`<div class="rpl">${pl.map(x=>`<div><img src="${x[1]}" alt=""><u>${x[0]}</u></div>`).join('')}</div>`:''}<div class="pfbar"><i></i></div><em>${rm?'Joining':'Loading'} 0%</em>${g.tip&&!rm?`<p>Tip: ${g.tip}</p>`:''}</div>${CAP}</div>`,{as:'fade',nobar:true});
  const el=pg.el, f3=$('.f3',el), ln=$('.lnd',el), ld=$('.pfl',el); ln.style.opacity=0; ln.style.visibility='hidden';
  const turn=async()=>{ if(gone||pg.land) return; pg.land=true; ln.style.visibility=''; nav.refresh(); WK.tween(420,t=>{ f3.style.opacity=1-t; ln.style.opacity=t; }).then(()=>f3.style.display='none'); pg.key=rm?'r3':'f4'; WK.at(pg.key);
    const t0=performance.now(), bar=$('.pfbar i',el), tx=$('.pfl em',el), T=rm?3000:2300;
    await new Promise(res=>{ const f=()=>{ if(gone) return res(); const p=1-Math.pow(1-clamp((performance.now()-t0-300)/T,0,1),1.3); bar.style.width=p*100+'%'; tx.textContent=rm?`Joining ${Math.round(p*100)}% · starts when everyone’s in`:`Loading ${Math.round(p*100)}%`; if(p>=1) return res(); setTimeout(f,40); }; f(); });
    if(gone) return; await wait(200); pg.key='f5'; WK.at('f5'); await WK.tween(380,t=>ld.style.opacity=1-t); ld.style.display='none'; };
  f3.addEventListener('click',turn);
  pg.onShow=()=>{ setTimeout(turn,1500); }; pg.leaving=()=>{ gone=true; }; pg.onGone=()=>{ gone=true; };
  capOn(el,g,()=>nav.pop());
  return nav.push(pg); }

/* ---- the game page ---- */
const gi=(id)=>{ const g=G[id]; return `<div class="di2">${g.by?`<p><span>Creator</span>${esc(g.by)}</p>`:''}${g.tag?`<p><span>Category</span>${g.tag}</p>`:''}<p><span>Size</span>${g.dl||g.sz+' MB'}</p></div>`; };
WK.openGame=(id,{from,room}={})=>{ const g=G[id], r=from?WK.rect(from):null, size=g.dl||g.sz+' MB'; let busy=null, tick=0, likeOn=false;
  const tags=g.tags||[g.tag,size].filter(Boolean), y=480, has=()=>L.inst.includes(id)&&!g.dl||g.got;
  const pg=WK.page(room?'r1':'f1',`<div class="dhero">${WK.gm(id)}<i></i></div>
   <div class="dct"><button type="button" class="rd dgp tap">${WK.ic('play',12)}<span>Gameplay · 0:12</span></button>
   <h2>${esc(g.n)}</h2><div class="dby"><img src="${I}av-${g.av}.webp" alt="">${esc(g.by)}</div><div class="dtg">${tags.map(t=>`<span>${t==='Landscape'?WK.ic('rotate',14):''}${t}</span>`).join('')}</div>
   ${room?`<div class="dpl"><div class="dav">${WK.PLAYERS.slice(0,room.have).map(x=>`<img src="${x[1]}" alt="">`).join('')}<em>${WK.ic('plus',12)}</em></div><b>${room.have}/${room.of} players · ${room.of-room.have} seat${room.of-room.have>1?'s':''} left</b><span>Hosted by Mia · playing in 1 min</span></div>`
   :`<div class="dst"><button type="button" class="l1"><em>${WK.ic('like',20)}</em><u>${g.like||0}</u></button>${g.cm?`<button type="button" class="l2"><em>${WK.ic('cmt',20)}</em><u>${g.cm}</u></button>`:''}<span><em>${WK.ic('plays',20)}</em><u>${g.plays||0}</u></span><button type="button" class="l3"><em>${WK.ic('share',20)}</em></button></div>`}
   <hr style="top:${y}px">
   <div class="scroll dsc"><div>${g.how?`<h3>How to play</h3><ol>${g.how.map((t,i)=>`<li><i>${i+1}</i>${t}</li>`).join('')}</ol>`:g.d?`<p class="dd">${esc(g.d)}</p>`:''}<hr class="in"><button type="button" class="dgi">Game info${WK.ic('down',16)}</button>${gi(id)}<div class="drp"><span>Report game</span><span>Block creator</span></div></div></div>
   <div class="dhold"><i></i><span>Your seat is held · 0:52</span></div>
   <button type="button" class="dbk tap" aria-label="Save">${WK.ic(L.has(id)?'bookmarkS':'bookmark',22)}</button><button type="button" class="dbtn"><i></i><span></span></button><button type="button" class="dx" aria-label="Cancel">${WK.ic('close',14)}</button></div>
   <button type="button" class="rd dbackb" data-back style="left:16px;top:56px" aria-label="Back">${WK.ic('back2',22)}</button>`,{as:'push'});
  const el=pg.el, hero=$('.dhero',el), ct=$('.dct',el), btn=$('.dbtn',el), bs=$('span',btn), bf=$('i',btn), dx=$('.dx',el), hold=$('.dhold',el), bk=$('.dbk',el);
  if(r){ pg.custom=(p,top)=>{ const q=clamp(p,0,1.02); top.style.background=`rgba(20,14,16,${clamp(p*1.3,0,1)})`; hero.style.left=lerp(r.x,0,q)+'px'; hero.style.top=lerp(r.y,0,q)+'px'; hero.style.width=lerp(r.w,393,q)+'px'; hero.style.height=lerp(r.h,300,q)+'px'; hero.style.borderRadius=lerp(20,0,clamp(q,0,1))+'px'; $('i',hero).style.opacity=clamp(p*2-1,0,1); ct.style.opacity=clamp((p-.35)*2,0,1); ct.style.transform=`translateY(${(1-clamp(p,0,1))*40}px)`; $('.dbackb',el).style.opacity=clamp((p-.4)*2,0,1); if(from.isConnected) from.style.visibility=p<.995&&p>.001?'hidden':''; }; }
  const label=()=>{ btn.classList.remove('dl'); dx.style.display='none'; hold.classList.remove('on'); bf.style.width=0; const got=has(); bs.innerHTML=`${WK.ic('play',18)}${room?'Join room':'Play'}${got?'':`<em>${size}</em>`}`; };
  label();
  const seat=on=>{ if(!room) return; const av=$('.dav',el), e=$('em',av); if(on){ const im=h(`<img src="${I}pj-you.webp" alt="" class="you">`); e.replaceWith(im); WK.spring(0,1,p=>im.style.transform=`scale(${p})`,{response:.36,damping:.6}); $('.dpl b',el).textContent=`${room.have+1}/${room.of} · your seat is saved`; hold.classList.add('on'); let s=52; clearInterval(tick); tick=setInterval(()=>{ s=Math.max(0,s-1); $('span',hold).textContent=`Your seat is held · 0:${String(s).padStart(2,'0')}`; },1000); }
    else { clearInterval(tick); const y=$('.you',av); if(y) y.replaceWith(h(`<em>${WK.ic('plus',12)}</em>`)); $('.dpl b',el).textContent=`${room.have}/${room.of} players · ${room.of-room.have} seat${room.of-room.have>1?'s':''} left`; hold.classList.remove('on'); $('span',hold).textContent='Your seat is held · 0:52'; } };
  const stop=()=>{ if(busy){ busy.stop(); busy=null; } seat(false); label(); pg.key=room?'r1':'f1'; WK.at(pg.key); };
  const run=()=>{ if(busy) return; if(has()&&!room) return WK.launch(id,{}); seat(true); btn.classList.add('dl'); dx.style.display='grid'; pg.key=room?'r2':'f2'; WK.at(pg.key); const w=room?'Joining':'Downloading';
    busy=L.dl(id,room?3600:3000,'g:'+id); bs.innerHTML=`${w} <em>0%</em>`; busy.cb.push((p,end)=>{ if(!el.isConnected||!busy) return; bf.style.width=p*100+'%'; bs.innerHTML=`${w} <em>${Math.round(p*100)}%</em>`; if(end){ busy=null; g.got=1; L.install(id); setTimeout(()=>{ if(nav.top()!==pg) return; clearInterval(tick); WK.launch(id,{room}); setTimeout(()=>{ seat(false); label(); pg.key=room?'r1':'f1'; },500); },260); } }); };
  btn.addEventListener('click',run); dx.addEventListener('click',stop);
  bk.addEventListener('click',()=>{ const on=!L.has(id); L.save(id,on); WK.feed.star(id,on); bk.innerHTML=WK.ic(on?'bookmarkS':'bookmark',22); WK.pop(bk,1.15); if(on) WK.toast(`<img src="${g.ic}" alt=""><span>Saved to Library</span><b>View</b>`,{cls:'ft',ms:2600,action:()=>WK.viewSaved()}); });
  $('.dgp',el).addEventListener('click',()=>{ const v=$('video',hero); if(!v) return; if(v.dataset.hold){ delete v.dataset.hold; WK.play(v); } else { v.dataset.hold=1; v.pause(); } $('.dgp svg',el).outerHTML=WK.ic(v.dataset.hold?'pause':'play',12); });
  const l1=$('.l1',el); if(l1){ const n0=+g.like.replace(/,/g,''), e=$('em',l1); l1.addEventListener('click',()=>{ likeOn=!likeOn; e.innerHTML=WK.ic(likeOn?'likeA':'like',20); $('u',l1).textContent=(n0+(likeOn?1:0)).toLocaleString('en-US'); WK.pop(e,1.25); if(likeOn){ const q=WK.rect(e); WK.sparks(el,q.x+q.w/2,q.y+4,['#fede66','#ece290','#9fdcce']); } });
   $('.l3',el).addEventListener('click',()=>WK.shareSheet(`${g.n} · ${g.by}`,()=>WK.toast(`<img src="${g.ic}" alt=""><span>Link copied</span>`,{cls:'ft'})));
   const l2=$('.l2',el); if(l2){ g.r=g.r||{cm:[['moss','mossmaker','2d','Played this with my brother, we screamed the whole time.',9]],count:+g.cm}; $('u',l2).textContent=g.r.count; l2.addEventListener('click',()=>WK.comments(g.r,{dim:.45,count:n=>$('u',l2).textContent=n})); } }
  $('.dgi',el).addEventListener('click',e=>{ const on=e.currentTarget.classList.toggle('on'), box=$('.di2',el); WK.spring(on?0:1,on?1:0,p=>{ box.style.height=$$('p',box).length*30*clamp(p,0,1.05)+'px'; box.style.opacity=clamp(p,0,1); },{response:.34}); });
  pg.onGone=()=>{ clearInterval(tick); if(busy){ busy.stop(); busy=null; } if(from) from.style.visibility=''; };
  return nav.push(pg,{spring:{response:.46,damping:.9}}); };
/* a tile opens its page if it has one, else the game itself */
WK.openTile=(id,from,room)=>room||G[id].det?WK.openGame(id,{from,room}):WK.launch(id,{from});
})();
