/* Library: Games (Installed / Saved / History / Updates) | Media */
(()=>{
const WK=window.WK, {h,$,$$,clamp,lerp,esc}=WK, nav=WK.nav, I=WK.I, G=WK.GM, L=WK.lib;
const CH=['Installed','Saved','History','Updates'], KEYS=['libInstalled','libSaved','libHistory','libUpdates'];
let el, pager, chip=1, list;
const sum=()=>L.inst.reduce((a,id)=>a+G[id].sz,0).toFixed(1);
const none=(t,s,b)=>`<div class="lem"><img src="${I}emp-cat.webp" alt=""><b>${t}</b><span>${s}</span><button type="button" class="btn w lex">${b}</button></div>`;
const EMPTY=none('No games yet','Games you save, play or install<br>will show up here.','Explore games');
const html=()=>{ if(chip===0) return L.inst.length?`<h6>${L.inst.length} games · ${sum()} MB on this phone</h6>`+L.inst.map(id=>WK.row(id,G[id].sz+' MB')).join(''):EMPTY;
 if(chip===1) return L.saved.length?L.saved.map(id=>WK.row(id,G[id].sz+' MB')).join(''):EMPTY;
 if(chip===2){ const a=L.hist.filter(x=>!x[2]), b=L.hist.filter(x=>x[2]); return (a.length?'<h6>Today</h6>'+a.map(x=>WK.row(x[0],x[1],{nodl:x[0]==='dark'})).join(''):'')+(b.length?'<h6>This week</h6>'+b.map(x=>WK.row(x[0],x[1])).join(''):''); }
 return L.upd.length?`<h6 class="uph">${L.upd.length} update${L.upd.length>1?'s':''}<button type="button" class="upa">Update all</button></h6>`+L.upd.map(x=>WK.row(x[0],`New version · ${x[1]} MB`,{nodl:1,btn:'Update'}).replace('class="btn w lrp"','class="btn w lrp" data-u="1"')).join(''):`<div class="upn">All games are up to date</div>`; };
const dot=()=>{ const d=$('.lch u',el); if(d) d.style.display=L.upd.length?'':'none'; };
const draw=dir=>{ list.innerHTML=(WK.libTop?WK.libTop():'')+html(); dot(); if(dir) WK.spring(0,1,p=>{ list.style.opacity=clamp(p,0,1); list.style.transform=`translateX(${(1-p)*dir*40}px)`; },{response:.34}).done.then(()=>list.style.transform=''); };
const setChip=(k,quiet)=>{ const d=Math.sign(k-chip); chip=k; $$('.lch button',el).forEach((b,i)=>b.classList.toggle('on',i===k)); $('.lsc',el).scrollTop=0; draw(quiet?0:d); T.key=KEYS[k]; if(!quiet) WK.at(T.key); };
const update=b=>{ const r=b.closest('.lr'), id=r.dataset.g; if(b.dataset.u==='2') return; b.dataset.u='2'; b.classList.add('upg'); b.innerHTML='<i></i><span>0%</span>'; const d=L.dl(id,2400,'u:'+id);
 d.cb.push((p,end)=>{ if(!b.isConnected) return; $('i',b).style.width=p*100+'%'; $('span',b).textContent=Math.round(p*100)+'%'; if(end){ b.innerHTML=WK.ic('check',16); WK.pop(b,1.1); setTimeout(()=>{ const H=r.offsetHeight; WK.spring(1,0,q=>{ r.style.height=H*clamp(q,0,1)+'px'; r.style.opacity=clamp(q,0,1); r.style.marginBottom=12*clamp(q,0,1)+'px'; },{response:.36}).done.then(()=>{ r.remove(); if(chip===3){ const t=$('.uph',list); if(L.upd.length&&t) t.firstChild.textContent=`${L.upd.length} update${L.upd.length>1?'s':''}`; else draw(); } }); dot(); },600); } }); };
const T=WK.tabs.lib={key:KEYS[1],
 mount(e){ el=e; el.innerHTML=`<div class="lpg"><div class="ltk"><div class="lp0"><div class="hscroll lch"><div>${CH.map((c,i)=>`<button type="button" class="${i===chip?'on':''}">${c}${i===3?'<u></u>':''}</button>`).join('')}</div></div><div class="scroll lsc"><div class="lls"></div></div></div><div class="lp0"><div class="scroll lmd"><div>${WK.mcols(WK.MEDIA.map((m,k)=>[m,k]))}</div></div></div></div></div><div class="ltop"><button type="button" class="hs" aria-label="Search">${WK.ic('search',22)}</button><button type="button" class="ht" style="left:141px">Games</button><button type="button" class="ht" style="left:208px">Media</button><i class="hu"></i></div><div class="hscrim"></div>`;
  list=$('.lls',el); const hts=$$('.ht',el), hu=$('.hu',el), on=p=>{ const t=clamp(p,0,1), m=i=>hts[i].offsetLeft+hts[i].offsetWidth/2-6; hu.style.transform=`translateX(${lerp(m(0),m(1),t)}px) scaleX(${1+Math.sin(t*Math.PI)*.9})`; hts[0].style.opacity=lerp(.95,.38,t); hts[1].style.opacity=lerp(.38,.95,t); };
  pager=WK.pager($('.lpg',el),$('.ltk',el),{n:2,on,can:()=>!WK.sheets.length,change:k=>{ T.key=k?'libMedia':KEYS[chip]; WK.at(T.key); }}); T.on=()=>on(pager.p);
  hts.forEach((b,k)=>b.addEventListener('click',()=>pager.go(k))); $('.hs',el).addEventListener('click',()=>WK.openSearch());
  $('.lch',el).addEventListener('click',e=>{ const b=e.target.closest('button'); if(b){ setChip($$('.lch button',el).indexOf(b)); WK.pop(b,1.05); } });
  el.addEventListener('click',e=>{ const u=e.target.closest('.lrp[data-u]'); if(u) return update(u); if(e.target.closest('.upa')) return $$('.lrp[data-u="1"]',list).forEach((b,i)=>setTimeout(()=>update(b),i*260)); if(e.target.closest('.lex')) WK.homePane(0); });
  WK.slimOn($('.lsc',el)); WK.slimOn($('.lmd',el)); draw(); requestAnimationFrame(T.on); },
 show(){ draw(); requestAnimationFrame(T.on); }, again(){ if(pager.i) pager.go(0); } };
L.on.push(()=>{ if(el) dot(); });
/* from the "Saved to Library" toast */
WK.viewSaved=()=>{ const go=()=>{ WK.tab(1,{quiet:true}); pager.jump(0); setChip(1,true); const r=$('.lr',list); if(r) WK.spring(0,1,p=>{ r.style.transform=`scale(${.92+.08*p})`; },{response:.5,damping:.5}); }; if(nav.stack.length){ nav.trim(0); go(); nav.pop({as:'fade'}); } else go(); };
WK.libReset=()=>{ L.reset(); chip=1; T.key=KEYS[1]; if(el){ pager.jump(0); setChip(1,true); } WK.feed&&['dark','still','neon','sling'].forEach(id=>WK.feed.star(id,L.has(id))); };
WK.feed.star('still',true);

/* ---- a video opens from its card, pulls down to close ---- */
WK.viewMedia=(m,from)=>{ const r=WK.rect(from), pg=WK.page('media1',`<div class="mvw">${m.clip?WK.vid(m.clip,'cv'):`<img class="cv kbn" src="${m.img}" alt="">`}</div><div class="mvi"><b>${esc(m.t)}</b><span><img src="${I}av-${m.av}.webp" alt="">${esc(m.by)}</span><button type="button" class="mvl"><em>${WK.ic('like',20)}</em><u>${m.n}</u></button></div><button type="button" class="rd mvx" data-back style="left:16px;top:56px" aria-label="Close">${WK.ic('close',18)}</button>`,{as:'pop',nobar:true}); pg.see=true;
 const el=pg.el, v=$('.mvw',el), inf=$('.mvi',el), x=$('.mvx',el); let dy=0, sc=1;
 pg.custom=(p,top)=>{ const q=clamp(p,0,1.02); top.style.background=`rgba(10,6,8,${clamp(p*1.4,0,1)})`; v.style.left=lerp(r.x,0,q)+'px'; v.style.top=lerp(r.y,0+dy,q)+'px'; v.style.width=lerp(r.w,393,q)+'px'; v.style.height=lerp(r.h,699,q)+'px'; v.style.borderRadius=lerp(20,32,clamp(q,0,1))+'px'; v.style.transform=sc<1?`scale(${lerp(1,sc,q)})`:''; inf.style.opacity=x.style.opacity=clamp((p-.5)*2,0,1)*(dy?0:1); from.style.visibility=p<.995&&p>.001?'hidden':''; };
 pg.onGone=()=>from.style.visibility=''; pg.onShow=()=>{ pg.see=true; };
 WK.track(el,{axis:'y',over:true,move:s=>{ dy=s.dy<0?WK.rubber(s.dy,200)*.4:s.dy; sc=1-Math.min(.25,Math.max(0,dy)/1400); v.style.top=dy+'px'; v.style.transform=`scale(${sc})`; el.style.background=`rgba(10,6,8,${1-Math.min(.7,Math.max(0,dy)/400)})`; inf.style.opacity=x.style.opacity=1-Math.min(1,Math.abs(dy)/120); },
  end:s=>{ if(!s.cancel&&(dy>110||s.vy>500)) nav.pop(); else { const d0=dy; WK.spring(1,0,p=>{ dy=d0*p; sc=1-Math.min(.25,Math.max(0,dy)/1400); v.style.top=dy+'px'; v.style.transform=`scale(${sc})`; el.style.background='rgba(10,6,8,1)'; inf.style.opacity=x.style.opacity=1; },{response:.34}); } }});
 v.addEventListener('click',()=>{ const k=$('video',v); if(!k) return; if(k.dataset.hold){ delete k.dataset.hold; WK.play(k); } else { k.dataset.hold=1; k.pause(); } });
 let on=false; $('.mvl',el).addEventListener('click',e=>{ on=!on; const m2=$('em',el); m2.innerHTML=WK.ic(on?'likeA':'like',20); WK.pop(m2,1.25); if(on){ const q=WK.rect(m2); WK.sparks(el,q.x+10,q.y+4,['#fede66','#ece290','#9fdcce']); } });
 nav.push(pg,{as:'pop',spring:{response:.44,damping:.9}}); };
$('#app').addEventListener('click',e=>{ const c=e.target.closest('.mdc'); if(c){ WK.kb.hide(); WK.viewMedia(WK.MEDIA[+c.dataset.m],$('i',c)); } });
})();
