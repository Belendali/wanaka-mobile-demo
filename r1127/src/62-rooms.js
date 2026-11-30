/* Home · Top (collections) and Home · Rooms, and Search */
(()=>{
const WK=window.WK, {h,$,$$,clamp,esc}=WK, nav=WK.nav, I=WK.I, G=WK.GM;

/* ---- Top ---- */
const TOP=[['sling',1],['fire',1],['neon',1],['candy',0]], p0=WK.pane(0);
p0.innerHTML=`<div class="scroll hsc"><div class="tpl">${TOP.map(([id,f])=>{ const g=G[id]; return `<button type="button" class="tc" data-g="${id}"><i>${id==='candy'?`<img class="cv kbn" src="${g.cov}" alt="">`:WK.gm(id)}</i><em>${g.tag}${g.multi?WK.ic('multi',14):''}</em>${f?`<u>${WK.ic('laurelL',12)}<s>Featured</s>${WK.ic('laurelR',12)}</u>`:''}<b>${esc(g.n)}</b><span><img src="${I}av-${g.av}.webp" alt="">${esc(g.by)}</span><q><a>${WK.ic('like',16)}${g.like}</a><a>${WK.ic('plays',16)}${g.plays}</a></q></button>`; }).join('')}</div></div><div class="hscrim"></div>`;
WK.slimOn($('.scroll',p0));
p0.addEventListener('click',e=>{ const c=e.target.closest('.tc'); if(c) WK.openTile(c.dataset.g,$('i',c)); });

/* ---- Rooms ---- */
const CH=['All','Runner','Shooter','Dress-up','Pet','Puzzle','Party'], p2=WK.pane(2); let chip=0;
p2.innerHTML=`<div class="scroll hsc"><div class="rms"><div class="hscroll rch"><div>${CH.map((c,i)=>`<button type="button" class="${i?'':'on'}">${c}</button>`).join('')}</div></div>
 <div class="rhd"><b>Public rooms</b><button type="button">See all</button></div><div class="rbox"></div><div class="rhd"><b>Multiplayer games</b></div><div class="rgr"></div></div></div><div class="hscrim"></div>`;
const card=r=>{ const g=G[r.g]; return `<div class="rmc" data-g="${r.g}"><button type="button" class="rim"><img class="cv" src="${r.cov}" alt=""></button><b>${esc(g.n)}</b><div class="rav">${WK.PLAYERS.slice(0,r.have).map(x=>`<img src="${x[1]}" alt="">`).join('')}</div><span style="left:${10+14*r.have+12}px">${r.have}/${r.of}</span><button type="button" class="btn w rjo">Join</button></div>`; };
const tile=id=>{ const g=G[id]; return `<div class="rgc" data-g="${id}"><button type="button" class="rim"><img class="cv" src="${g.room||g.cov}" alt=""></button><b>${esc(g.n)}</b><button type="button" class="btn w rpy">Play</button></div>`; };
const ALL=['candy','sling','land','still','fire','neon'];
const draw=anim=>{ const t=CH[chip], rs=chip?WK.ROOMS.filter(r=>G[r.g].tag===t):WK.ROOMS, gs=chip?ALL.filter(id=>G[id].tag===t):ALL, box=$('.rbox',p2), gr=$('.rgr',p2);
  box.innerHTML=rs.length?`<div class="hscroll rrow"><div>${rs.map(card).join('')}</div></div>`:`<div class="rnone">${WK.ic('friend',22)}<b>No open rooms right now</b><span>Play any game below to start one</span></div>`;
  gr.innerHTML=(gs.length?gs:ALL).map(tile).join(''); $('.rhd button',p2).style.visibility=rs.length>1?'':'hidden';
  if(anim) [...$$('.rmc,.rnone',box),...$$('.rgc',gr)].forEach((e,i)=>{ e.style.opacity=0; setTimeout(()=>WK.spring(0,1,p=>{ e.style.opacity=clamp(p,0,1); e.style.transform=`translateY(${(1-p)*16}px) scale(${.96+.04*p})`; },{response:.36}).done.then(()=>e.style.transform=''),i*28); }); };
draw(); WK.slimOn($('.hsc',p2));
$('.rch',p2).addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; const bs=$$('.rch button',p2); chip=bs.indexOf(b); bs.forEach((x,i)=>x.classList.toggle('on',i===chip)); WK.pop(b,1.06); const sc=$('.rch',p2); sc.scrollTo({left:b.offsetLeft-150,behavior:'smooth'}); draw(true); });
$('.rhd button',p2).addEventListener('click',()=>{ const r=$('.rrow',p2); if(r) r.scrollTo({left:1e4,behavior:'smooth'}); });
p2.addEventListener('click',e=>{ const c=e.target.closest('.rmc,.rgc'); if(!c||!e.target.closest('button')) return; const id=c.dataset.g, im=$('.rim',c); WK.openTile(id,im,c.classList.contains('rmc')?WK.ROOMS.find(r=>r.g===id):null); });

/* ---- search: all games and videos ---- */
WK.openSearch=(o={})=>{
  const pg=WK.page('libSearch',`<div class="scroll ssc"><div class="sin"></div></div><div class="stop"></div><div class="sfd">${WK.ic('search',18)}<input aria-label="Search"><button type="button" class="sx" aria-label="Clear">${WK.ic('close',10)}</button></div><button type="button" class="sca">Cancel</button>`,{as:'fade'});
  const el=pg.el, inp=$('input',el), box=$('.sin',el), x=$('.sx',el); let auto=null;
  const IDS=['neon','fire','land','dark','candy','sling','still'];
  const draw=()=>{ const q=inp.value.trim().toLowerCase(); x.style.visibility=q?'':'hidden'; const hit=t=>t.toLowerCase().includes(q);
    const gs=IDS.filter(id=>!q||hit(G[id].n)||hit(G[id].by||'')&&q.length>3&&hit(G[id].n)), ms=WK.MEDIA.map((m,k)=>[m,k]).filter(([m])=>!q||hit(m.t)||hit(m.by)).sort((a,b)=>(hit(b[0].t)?1:0)-(hit(a[0].t)?1:0));
    box.innerHTML=(gs.length?`<h5>Games</h5>${gs.map(id=>WK.row(id,G[id].sz+' MB')).join('')}`:'')+(ms.length?`<h5 class="md">Media</h5>${WK.mcols(ms)}`:'')+(gs.length||ms.length?'':'<h5 class="no">No results</h5>'); };
  inp.addEventListener('input',draw); WK.kb.bind(inp,{ret:'search',onReturn:()=>WK.kb.hide()});
  x.addEventListener('click',()=>{ if(auto) auto.stop(); inp.value=''; draw(); inp.focus(); });
  $('.sca',el).addEventListener('click',()=>nav.pop()); $('.ssc',el).addEventListener('scroll',()=>{ if(WK.kb.open&&$('.ssc',el).scrollTop>30) WK.kb.hide(); },{passive:true});
  pg.onShow=back=>{ if(back) return; inp.focus(); auto=WK.autotype(inp,'wana',{delay:1100}); }; pg.onGone=()=>{ if(auto) auto.stop(); };
  draw(); return nav.push(pg); };
})();
