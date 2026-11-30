/* Home · For you: a vertical feed that follows the finger. Bars go compact on the way down the feed, back to normal on the way up. */
(()=>{
const WK=window.WK, {h,$,$$,clamp,lerp,esc}=WK, nav=WK.nav, I=WK.I, app=$('#app'), root=$('#root'), S=WK.state;
const STEP=712;
WK.icons.likeW=[20,WK.icons.likeA[1].replace('url(#wkG2)','currentColor')];
WK.icons.arrowR=[20,'<path d="M3.500 10h13M11.500 5l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'];
const REEL=[
 {id:'dark',name:'Dark Room',by:'bowie',av:'bowie',d:'Find the exit before the last torch burns out. Co-op for figuring things out together.',n:['12.4k','86','1.3k'],cover:'c-dark',
  cm:[['mochi','mochi','2h','Made it out with 3 seconds of torch left. My hands are still shaking.',25,1],['nekoium','nekoium','5h','Co-op tip: one of you holds the torch, the other reads the walls.',18],['cienly','cienly','1d','Is there a way to relight the torch?',3,0,'View 1 reply'],['moss','mossmaker','2d','Played this with my brother, we screamed the whole time.',9]]},
 {id:'still',name:'Stillwater Garden',by:'Wanaka',av:'wanaka',d:'Wander a quiet harbor town and grow your garden.',cover:'c-m5'},
 {id:'neon',name:'Wanaka Neon',by:'Wanaka',av:'wanaka',d:'A neon castle RPG. Clear every hall before dawn.',cover:'c-neon'},
 {id:'sling',name:'Slingshot Menace',by:'Leon',av:'leon',d:'Drag back to aim the slingshot. Let go to fire.',cover:'c-sling'}];
REEL.forEach(r=>{ r.cm=r.cm||[]; r.count=r.n?+r.n[1]:0; });
const item=(r,i)=>`<section class="fi" style="transform:translateY(${i*STEP}px)" data-i="${i}">
 <div class="fcard">${WK.vid(r.id,'cv')}</div>
 <div class="finfo"><button type="button" class="fav tap" aria-label="${esc(r.by)}"><img src="${I}av-${r.av}.webp" alt=""></button><button type="button" class="ffol" aria-label="Follow">${WK.ic('plus',9)}</button>
  <b>${esc(r.name)}</b><span>${esc(r.by)}</span>
  <div class="fst">${[['like','Like'],['cmt','Comments'],['save','Save']].map((x,k)=>`<button type="button" class="f-${x[0]}" aria-label="${x[1]}"><em>${WK.ic(x[0],20)}</em>${r.n?`<u>${r.n[k]}</u>`:''}</button>`).join('')}<button type="button" class="f-share" aria-label="Share"><em>${WK.ic('share',20)}</em></button></div>
  <p>${esc(r.d)}</p></div></section>`;
root.innerHTML=`<div class="feed"><div class="ftrack">${REEL.map(item).join('')}</div></div>
 <div class="htop"><button type="button" class="hs" aria-label="Search">${WK.ic('search',22)}</button><button type="button" class="ht">Top</button><button type="button" class="ht on">For you</button><button type="button" class="ht">Rooms</button><i class="hu"></i><i class="hd"></i><button type="button" class="hg" aria-label="Rewards">${WK.ic('gift',22)}</button></div>
 <div class="hbot"></div><div class="tbar"><i class="tshell"></i>${[['homeS','Home'],['libL','Library'],['chatL','Inbox'],['meL','Me']].map((x,k)=>`<button type="button" class="ti ${k?'':'on'}" aria-label="${x[1]}">${WK.ic(x[0],26)}</button>`).join('')}<button type="button" id="plus" aria-label="Create"><img src="${I}tabcat2.webp" alt=""><span>${WK.ic('plus',19)}</span></button></div>`;
const feed=$('.feed',root), track=$('.ftrack',root), items=$$('.fi',root), vids=items.map(x=>$('video',x));

/* ---- the bars: c = 0 normal, 1 compact ---- */
const hs=$('.hs',root), hts=$$('.ht',root), hu=$('.hu',root), hd=$('.hd',root), hg=$('.hg',root), shell=$('.tshell',root), tis=$$('.ti',root), plus=$('#plus');
const TX=[[113,125],[156,162],[224,220]], TI=[[60.5,95.4],[124.5,143],[268.5,251.2],[332.5,299.3]];
let c=0, cTo=0, cA=null;
const bars=q=>{ c=q; const k=clamp(q,0,1);
  hs.style.transform=`translate(0,${lerp(0,-2,q)}px) scale(${lerp(1,16/22,q)})`; hg.style.transform=`translate(${lerp(0,0,q)}px,${lerp(0,-2,q)}px) scale(${lerp(1,16/22,q)})`;
  hts.forEach((t,i)=>{ t.style.transform=`translate(${lerp(TX[i][0],TX[i][1],q)}px,${lerp(50,49.5,q)}px) scale(${lerp(1,12/14,q)})`; t.style.opacity=i===1?lerp(.95,.75,k):lerp(.38,.38,k); });
  hu.style.transform=`translate(${lerp(176,178.5,q)}px,${lerp(72,68.5,q)}px) scaleX(${lerp(1,10/12,q)})`; hu.style.opacity=lerp(.95,.75,k);
  hd.style.transform=`translate(${lerp(275,264,q)}px,${lerp(50,49,q)}px) scale(${lerp(1,.8,q)})`;
  const L=lerp(26.5,68.5,q), T=lerp(776,786,q), W=lerp(340,256,q), H=lerp(52,42,q); shell.style.cssText=`left:${L}px;top:${T}px;width:${W}px;height:${H}px;border-radius:${H/2}px`;
  tis.forEach((b,i)=>b.style.transform=`translate(${lerp(TI[i][0],TI[i][1],q)-22}px,${lerp(802,807,q)-22}px) scale(${lerp(1,22/26,q)})`);
  plus.style.transform=`translate(0,${lerp(0,4,q)}px) scale(${lerp(1,.857,q)})`;
  root.style.setProperty('--c',q.toFixed(4)); };
const slim=on=>{ const to=on?1:0; if(to===cTo) return; cTo=to; if(cA) cA.stop(); cA=WK.spring(c,to,bars,{response:.42,damping:.9}); };
bars(0);

/* ---- the feed ---- */
let p=0, i=0, a=null, p0=0;
const set=q=>{ p=q; track.style.transform=`translate3d(0,${-q*STEP}px,0)`; };
const near=()=>{ vids.forEach((v,k)=>{ if(Math.abs(k-i)<=1) v.preload='auto'; }); };
const go=(k,v)=>{ k=clamp(k,0,REEL.length-1); if(k!==i) slim(k>i); i=k; if(a) a.stop(); const b=a=WK.spring(p,k,set,{v:v||0,response:.4,damping:.94}); near();
  a.done.then(ok=>{ if(ok&&a===b) vids.forEach((v,n)=>{ if(n!==i&&v.currentTime>.2) try{ v.currentTime=0; }catch(_){} }); }); return a.done; };
WK.track(feed,{axis:'y',can:()=>!WK.sheets.length,
  start:()=>{ if(a) a.stop(); p0=p; },
  move:s=>{ let q=p0-s.dy/STEP; const m=REEL.length-1; if(q<0) q=-WK.rubber(-q*STEP,STEP*.6)/STEP; if(q>m) q=m+WK.rubber((q-m)*STEP,STEP*.6)/STEP; set(q); if(s.dy<-24&&p0<m) slim(true); else if(s.dy>24) slim(false); },
  end:s=>{ const v=-s.vy/STEP, b=Math.round(p0); let k=Math.abs(s.dy)>110||Math.abs(s.vy)>380?b+(s.dy<0?1:-1):b; if(s.cancel||(s.dy<0&&s.vy>200)||(s.dy>0&&s.vy<-200)) k=b; if(k===b||k<0||k>REEL.length-1) slim(b>0&&s.dy<0); go(k,clamp(v,-6,6)); }});
let wh=0, wt=0, wl=0;
feed.addEventListener('wheel',e=>{ e.preventDefault(); if(WK.sheets.length) return; const n=performance.now(); if(n-wt>160) wh=0; wt=n; if(n-wl<620) return; wh+=e.deltaY; if(Math.abs(wh)>36){ wl=n; const k=i+(wh>0?1:-1); wh=0; if(k<0||k>REEL.length-1){ if(a) a.stop(); a=WK.spring(p,i,set,{v:k<0?-1.1:1.1,response:.36}); slim(k>0); } else go(k); } },{passive:false});
addEventListener('keydown',e=>{ if(nav.stack.length||WK.sheets.length||/INPUT|TEXTAREA/.test(document.activeElement&&document.activeElement.tagName)) return; if(e.key==='ArrowDown'){ e.preventDefault(); go(i+1); } if(e.key==='ArrowUp'){ e.preventDefault(); go(i-1); } });
near(); WK.feed={go,get i(){return i},reset(){ cTo=1; slim(false); if(a) a.stop(); i=0; set(0); }};

/* ---- like · save · comments · share ---- */
const host=$('.feed',root), COL=['#fede66','#ece290','#9fdcce'];
const like=(k,on)=>{ const r=REEL[k], b=$('.f-like',items[k]), e=$('em',b); if(on==null) on=!r.liked; if(on===!!r.liked) { if(on) WK.pop(e,1.25); return; } r.liked=on; e.innerHTML=WK.ic(on?'likeA':'like',20); WK.pop(e,1.25); if(on){ const q=WK.rect(e); WK.sparks(root,q.x+q.w/2,q.y+4,COL); } };
const save=k=>{ const r=REEL[k], e=$('.f-save em',items[k]); r.saved=!r.saved; e.innerHTML=WK.ic(r.saved?'saveA':'save',20); WK.pop(e,1.25); $$('.toast',app).forEach(t=>t.remove());
  if(r.saved){ const q=WK.rect(e); WK.sparks(root,q.x+q.w/2,q.y+4,['#FFC60A','#fede66']); WK.toast(`<img src="${I+r.cover}.webp" alt=""><span>Saved to Library</span><b>View</b>`,{cls:'ft',ms:2600,action:()=>{}}); } };
const share=k=>{ const r=REEL[k]; WK.shareSheet(`${r.name} · ${r.by}`,()=>WK.toast(`<img src="${I+r.cover}.webp" alt=""><span>Link copied</span>`,{cls:'ft'})); };
items.forEach((el,k)=>{ $('.f-like',el).addEventListener('click',()=>like(k)); $('.f-save',el).addEventListener('click',()=>save(k)); $('.f-share',el).addEventListener('click',()=>share(k)); $('.f-cmt',el).addEventListener('click',()=>comments(k));
  $('.ffol',el).addEventListener('click',e=>{ const b=e.currentTarget; if(b.classList.contains('ok')) return; b.classList.add('ok'); b.innerHTML=WK.ic('check',9); WK.pop(b,1.3); setTimeout(()=>{ WK.tween(220,t=>{ b.style.transform=`scale(${1-t})`; }).then(()=>b.remove()); },900); });
  /* double tap likes, where the finger is */
  let lt=0, lx=0, ly=0; $('.fcard',el).addEventListener('click',e=>{ const n=performance.now(), r=app.getBoundingClientRect(), s=WK.view.scale||1, x=(e.clientX-r.left)/s, y=(e.clientY-r.top)/s;
    if(n-lt<320&&Math.hypot(x-lx,y-ly)<40){ lt=0; like(k,true); const b=h(`<div class="bigl" style="left:${x-44}px;top:${y-44}px">${WK.ic('likeA',88)}</div>`); root.appendChild(b); const rot=(Math.random()-.5)*30; WK.spring(0,1,q=>{ b.style.transform=`rotate(${rot}deg) scale(${.4+.6*q})`; b.style.opacity=clamp(q*2,0,1); },{response:.34,damping:.5}); WK.sparks(root,x,y-30,COL); setTimeout(()=>WK.tween(260,t=>{ b.style.transform=`translateY(${-40*t}px) rotate(${rot}deg) scale(${1+.15*t})`; b.style.opacity=1-t; }).then(()=>b.remove()),420); }
    else { lt=n; lx=x; ly=y; } }); });

function comments(k){ const r=REEL[k], el=items[k], card=$('.fcard',el), v=vids[k], c0=c; v.dataset.keep=1;
  const row=x=>`<div class="cr"><img src="${I}${x[0]==='you'?'pj-you':'av-'+x[0]}.webp" alt=""><div><span>${esc(x[1])}&nbsp; ·&nbsp; ${x[2]}</span><p>${esc(x[3])}</p><i><button type="button" class="rp">Reply</button>${x[6]?`<button type="button" class="rp">${x[6]}</button>`:''}</i></div><button type="button" class="cl ${x[5]?'on':''}" aria-label="Like"><em>${WK.ic(x[5]?'likeW':'like',16)}</em><u>${x[4]||''}</u></button></div>`;
  const none=`<div class="cn"><b>No comments yet</b><span>Be the first to say how it went.</span></div>`;
  const title=()=>r.count?`${r.count} comment${r.count>1?'s':''}`:'Comments';
  const s=WK.sheet(`<b class="abs ctt" style="left:20px;top:31px;font-size:16px;line-height:24px;font-weight:600">${title()}</b><div class="scroll cls"><div class="cmin">${r.cm.length?r.cm.map(row).join(''):none}</div></div><div class="cinp"><input placeholder="Add a comment…" aria-label="Add a comment"><button type="button" class="csd" aria-label="Send">${WK.ic('arrowR',20)}</button></div>`,
   {h:548,dim:0,key:'a3',cls:'cs',under:q=>{ const x=clamp(q,0,1.02); card.style.top=lerp(80-4*c0,82,x)+'px'; card.style.height=lerp(609+14*c0,214,x)+'px'; card.style.borderRadius=lerp(40,28,clamp(x,0,1))+'px'; },
    onClose:()=>{ $('input',s.el).blur(); },onGone:()=>{ delete v.dataset.keep; card.style.top=card.style.height=card.style.borderRadius=''; }});
  const inp=$('input',s.el), sd=$('.csd',s.el), list=$('.cls',s.el), box=$(".cmin",s.el);
  inp.addEventListener('input',()=>sd.classList.toggle('on',!!inp.value.trim()));
  const send=()=>{ const t=inp.value.trim(); if(!t) return; inp.value=''; sd.classList.remove('on'); WK.kb.hide(); inp.blur(); const x=['you',S.me.name,'now',t,0]; r.cm.unshift(x); r.count++; const cn=$('.cn',box); if(cn) cn.remove(); const n=h(row(x)); box.insertBefore(n,box.firstChild); list.scrollTop=0; const H=n.offsetHeight; WK.spring(0,1,q=>{ n.style.height=H*clamp(q,0,1)+'px'; n.style.opacity=clamp(q,0,1); n.style.transform=`scale(${.9+.1*q})`; },{response:.4,damping:.85}).done.then(()=>{ n.style.height=n.style.transform=''; });
    $('.ctt',s.el).textContent=title(); const u=$('.f-cmt u',el); if(u) u.textContent=r.count; };
  WK.kb.bind(inp,{ret:'send',onReturn:send}); sd.addEventListener('click',send);
  box.addEventListener('click',e=>{ const l=e.target.closest('.cl'); if(l){ const on=l.classList.toggle('on'), u=$('u',l), m=$('em',l); m.innerHTML=WK.ic(on?'likeW':'like',16); WK.pop(m,1.25); const v2=(+u.textContent||0)+(on?1:-1); u.textContent=v2||''; return; }
    const rp=e.target.closest('.rp'); if(rp&&rp.textContent==='Reply') inp.focus(); });
}
plus.addEventListener('click',()=>WK.openCreate(0));
})();
