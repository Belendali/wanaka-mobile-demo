/* WK core: springs, gestures, pages, sheets, menus, toasts, videos. All sizes in board px (393 x 852). */
(()=>{
const WK=window.WK, W=393, H=852; WK.W=W; WK.H=H;
const $=WK.$=(s,r)=>(r||document).querySelector(s), $$=WK.$$=(s,r)=>[...(r||document).querySelectorAll(s)];
WK.h=html=>{ const t=document.createElement('template'); t.innerHTML=html.trim(); return t.content.firstElementChild; };
WK.esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
WK.wait=ms=>new Promise(r=>setTimeout(r,ms));
const clamp=WK.clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=WK.lerp=(a,b,t)=>a+(b-a)*t;
WK.state={signed:true,linked:false,claimed:false,coins:2480,liked:{},saved:{},me:{name:'Bella',id:'@yy.makes'}};
WK.reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const app=$('#app');

/* ---------- motion ---------- */
/* spring(from,to,cb,{v,response,damping}) -> {done:Promise, stop()} ; v in units per second */
WK.spring=(from,to,cb,o={})=>{
  let x=from, v=o.v||0, stop=false, last=0, res; const w=2*Math.PI/(o.response||.38), z=o.damping==null?1:o.damping;
  const done=new Promise(r=>res=r), eps=o.eps||Math.max(.0006,Math.abs(to-from)*.0008);
  const end=()=>{ if(stop) return; stop=true; cb(to); res(true); };
  if(WK.reduce){ setTimeout(end,0); return {done,stop(){stop=true;res(false);}}; }
  const step=n=>{ if(stop) return; let dt=last?Math.min(.034,(n-last)/1000):1/60; last=n;
    for(let k=4;k--;){ const h=dt/4, a=-w*w*(x-to)-2*z*w*v; v+=a*h; x+=v*h; }
    if(Math.abs(x-to)<eps&&Math.abs(v)<eps*12){ end(); return; }
    cb(x); requestAnimationFrame(step); };
  requestAnimationFrame(step);
  /* rAF stalls in hidden tabs: finish anyway */
  const guard=setTimeout(end,o.max||1600);
  return {done:done.then(r=>{ clearTimeout(guard); return r; }),stop(){ if(!stop){ stop=true; res(false); } },get x(){return x},get v(){return v}};
};
WK.tween=(ms,cb,ease)=>new Promise(r=>{ const t0=performance.now(), e=ease||(t=>1-Math.pow(1-t,3)); let fin=false;
  const end=()=>{ if(fin) return; fin=true; cb(1); r(); };
  const f=n=>{ if(fin) return; const t=clamp((n-t0)/ms,0,1); if(t>=1) return end(); cb(e(t)); requestAnimationFrame(f); };
  requestAnimationFrame(f); setTimeout(end,ms+250); });
WK.ease={out:t=>1-Math.pow(1-t,3),in:t=>t*t*t,io:t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,back:t=>1+2.2*Math.pow(t-1,3)+1.2*Math.pow(t-1,2)};

/* ---------- gestures: one finger owns one thing ---------- */
const G=WK.G={owner:null,panned:false};
/* can something between target and el still scroll that way? */
function scrolls(target,el,ax,d){
  for(let n=target;n&&n!==el&&n!==app;n=n.parentElement){
    if(!n.classList||!n.classList.contains('scroll')&&!n.classList.contains('hscroll')) continue;
    if(ax==='y'&&n.classList.contains('scroll')&&n.scrollHeight>n.clientHeight+1){ if(d<0&&n.scrollTop<n.scrollHeight-n.clientHeight-1) return true; if(d>0&&n.scrollTop>1) return true; }
    if(ax==='x'&&n.classList.contains('hscroll')&&n.scrollWidth>n.clientWidth+1){ if(d<0&&n.scrollLeft<n.scrollWidth-n.clientWidth-1) return true; if(d>0&&n.scrollLeft>1) return true; }
  } return false;
}
WK.scrolls=scrolls;
/* track(el,{axis:'x'|'y'|'xy', can(s), start(s), move(s), end(s), mouseOnly, slop}) ; s = {x0,y0,x,y,dx,dy,vx,vy,target} in app px */
WK.track=(el,o)=>{
  let s=null;
  const pt=(cx,cy)=>{ const r=app.getBoundingClientRect(), k=WK.view.scale||1; return [(cx-r.left)/k,(cy-r.top)/k]; };
  const down=(cx,cy,target,t,touch)=>{ if(G.owner||(o.enabled&&!o.enabled())) { s=null; return; } const [x,y]=pt(cx,cy);
    s={x0:x,y0:y,x,y,dx:0,dy:0,vx:0,vy:0,target,t,touch,lx:x,ly:y,lt:t,on:false,dead:false}; if(o.press) o.press(s); };
  const move=(cx,cy,t,ev)=>{ if(!s||s.dead) return false;
    const [x,y]=pt(cx,cy), dt=t-s.lt; s.x=x; s.y=y;
    if(dt>0){ const k=Math.min(1,dt/24); s.vx=lerp(s.vx,(x-s.lx)/dt*1000,k); s.vy=lerp(s.vy,(y-s.ly)/dt*1000,k); s.lx=x; s.ly=y; s.lt=t; }
    if(!s.on){
      if(G.owner&&G.owner!==s){ s.dead=true; return false; }
      const dx=x-s.x0, dy=y-s.y0, ax=Math.abs(dx)>Math.abs(dy)?'x':'y';
      if(Math.max(Math.abs(dx),Math.abs(dy))<(o.slop||7)) return false;
      const d=ax==='x'?dx:dy; s.axis=ax; s.dir=ax==='x'?(dx<0?'left':'right'):(dy<0?'up':'down');
      if(ev&&ev.cancelable===false||(o.axis&&o.axis!=='xy'&&o.axis!==ax)||(!o.over&&scrolls(s.target,el,ax,d))||(o.can&&!o.can(s))){ s.dead=true; return false; }
      s.on=true; G.owner=s; G.panned=true; s.ox=x; s.oy=y; app.classList.add('panning'); if(o.start) o.start(s);
    }
    s.dx=x-s.ox; s.dy=y-s.oy; if(o.move) o.move(s); return true; };
  const up=(t,cancel)=>{ if(!s) return; const z=s; s=null; if(o.release) o.release(z);
    if(z.on){ if(t-z.lt>90){ z.vx=0; z.vy=0; } G.owner=null; app.classList.remove('panning'); setTimeout(()=>{ G.panned=false; },40); z.cancel=cancel; if(o.end) o.end(z); } };
  if(!o.mouseOnly){
    el.addEventListener('touchstart',e=>{ if(e.touches.length>1){ return; } const t=e.changedTouches[0]; down(t.clientX,t.clientY,e.target,e.timeStamp,true); },{passive:true});
    el.addEventListener('touchmove',e=>{ const t=e.touches[0]; if(t&&move(t.clientX,t.clientY,e.timeStamp,e)&&e.cancelable) e.preventDefault(); },{passive:false});
    el.addEventListener('touchend',e=>up(e.timeStamp)); el.addEventListener('touchcancel',e=>up(e.timeStamp,true));
  }
  el.addEventListener('mousedown',e=>{ if(e.button||!(e.target instanceof Element)) return; down(e.clientX,e.clientY,e.target,e.timeStamp,false); if(!s) return;
    const mm=ev=>{ if(move(ev.clientX,ev.clientY,ev.timeStamp,null)) ev.preventDefault(); }, mu=ev=>{ removeEventListener('mousemove',mm); removeEventListener('mouseup',mu); up(ev.timeStamp); };
    addEventListener('mousemove',mm); addEventListener('mouseup',mu); });
};
/* a drag never ends in a click */
app.addEventListener('click',e=>{ if(G.panned){ e.stopPropagation(); e.preventDefault(); G.panned=false; } },true);
app.addEventListener('dragstart',e=>e.preventDefault());
app.addEventListener('touchstart',()=>{},{passive:true});
const rubber=WK.rubber=(d,dim=H)=>d*dim*.55/(dim+.55*Math.abs(d));

/* mouse drag + momentum on scrolling areas (touch scrolls natively) */
WK.scroller=el=>{
  if(el._wk) return el; el._wk=1; const hz=el.classList.contains('hscroll'); let fly=0, p0=0;
  const get=()=>hz?el.scrollLeft:el.scrollTop, set=v=>{ if(hz) el.scrollLeft=v; else el.scrollTop=v; }, max=()=>hz?el.scrollWidth-el.clientWidth:el.scrollHeight-el.clientHeight;
  WK.track(el,{axis:hz?'x':'y',mouseOnly:true,
    press:()=>cancelAnimationFrame(fly),
    can:s=>{ const d=hz?s.x-s.x0:s.y-s.y0; return d<0?get()<max()-1:get()>1; },
    start:()=>{ p0=get(); el.classList.add('drag'); },
    move:s=>{ const want=p0-(hz?s.dx:s.dy), m=max(), v=clamp(want,0,m), over=want-v; set(v); const c=el.firstElementChild; if(c) c.style.transform=over?(hz?`translateX(${-rubber(over,300)}px)`:`translateY(${-rubber(over,500)}px)`):''; },
    end:s=>{ el.classList.remove('drag'); const c=el.firstElementChild, tr=c&&c.style.transform; let v=-(hz?s.vx:s.vy)/1000, p=get(), t=performance.now();
      if(tr){ const o0=parseFloat(tr.replace(/[^-\d.]+/,'').replace(/^.*\(/,'')); const n=+(tr.match(/-?[\d.]+/)||[0])[0]; WK.spring(n,0,x=>{ c.style.transform=Math.abs(x)<.3?'':(hz?`translateX(${x}px)`:`translateY(${x}px)`); },{response:.4}); return; }
      if(Math.abs(v)<.05) return;
      const step=n=>{ const dt=Math.min(32,n-t); t=n; p+=v*dt; const m=max(); if(p<0||p>m){ set(clamp(p,0,m)); if(c&&!hz){ const dir=p<0?1:-1; const amp=Math.min(46,Math.abs(v)*22)*dir; WK.spring(0,0,x=>{ c.style.transform=Math.abs(x)<.3?'':`translateY(${x}px)`; },{v:amp*18,response:.42}); } return; }
        set(p); v*=Math.pow(.9955,dt); if(Math.abs(v)>.02&&el.isConnected) fly=requestAnimationFrame(step); };
      fly=requestAnimationFrame(step); }});
  el.addEventListener('wheel',()=>cancelAnimationFrame(fly),{passive:true});
  return el;
};
new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{ if(n.nodeType!==1) return; if(n.matches('.scroll,.hscroll')) WK.scroller(n); n.querySelectorAll('.scroll,.hscroll').forEach(WK.scroller); watchVideos(n); }))).observe(app,{childList:true,subtree:true});

/* ---------- pages ---------- */
const stackEl=$('#stack'), rootEl=$('#root'), shade=WK.h('<div class="shade"></div>');
const nav=WK.nav={stack:[],busy:false};
const base={key:'',el:rootEl,root:true};
nav.top=()=>nav.stack[nav.stack.length-1]||base; nav.under=()=>nav.stack[nav.stack.length-2]||base;
WK.page=(key,html,o={})=>{ const el=typeof html==='string'?WK.h(`<div class="pg ${o.cls||''}">${html}</div>`):html; if(!el.classList.contains('pg')) el.classList.add('pg'); el.dataset.key=key; return Object.assign({key,el},o); };
const T={ // how a page looks at progress p (0 = gone, 1 = here)
  push(p,t,u){ t.style.transform=`translateX(${(1-p)*W}px)`; u.style.transform=`translateX(${-p*W*.28}px)`; shade.style.opacity=p*.42; },
  up(p,t,u){ t.style.transform=`translateY(${(1-p)*H}px)`; shade.style.opacity=p*.5; },
  fade(p,t){ t.style.opacity=clamp(p,0,1); },
  pop(p,t){ t.style.opacity=clamp(p*1.4,0,1); t.style.transform=`scale(${.94+.06*p})`; },
  none(){},
};
const clean=e=>{ e.style.transform=''; e.style.opacity=''; };
function place(pg){ const u=nav.under().el; if(pg.as==='push'||pg.as==='up'){ stackEl.insertBefore(shade,pg.el); shade.style.display='block'; shade.style.opacity=0; } else shade.style.display='none'; return u; }
let anim=null;
function settle(){ if(anim){ const a=anim; anim=null; a.stop(); a.fin(); } }
nav.settle=settle;
function change(){ const t=nav.top(); nav.stack.forEach((p,i)=>{ const under=i<nav.stack.length-1&&!nav.stack.slice(i+1).some(q=>q.see); p.el.classList.toggle('off',under); });
  rootEl.classList.toggle('off',nav.stack.length>0&&!nav.stack.every(q=>q.see));
  app.classList.toggle('island',!!t.land); app.classList.toggle('nobar',!!t.nobar); if(WK.fit) WK.fit();
  WK.at(t.root?WK.rootKey():t.key); playVideos(); }
nav.refresh=change;
function reveal(u){ u.classList.remove('off'); }
/* push(page,{as}) */
nav.push=(pg,o={})=>{ settle(); WK.kb&&WK.kb.hide();
  const prev=nav.top(); pg.as=o.as||pg.as||'push'; nav.stack.push(pg); stackEl.appendChild(pg.el);
  const u=place(pg); if(prev.onHide) prev.onHide(); if(pg.land){ change(); }
  if(pg.mount) pg.mount(); WK.at(pg.key);
  const f=pg.custom||T[pg.as]; let fin; const done=new Promise(r=>fin=r);
  const end=()=>{ clean(pg.el); clean(u); if(pg.custom) pg.custom(1,pg.el,u); shade.style.display='none'; change(); if(pg.onShow) pg.onShow(); fin(); };
  if(pg.as==='none'&&!pg.custom){ end(); return done; }
  f(0,pg.el,u);
  const a=WK.spring(0,1,p=>f(p,pg.el,u),o.spring||(pg.as==='fade'?{response:.3}:pg.as==='up'?{response:.46}:{response:.42}));
  anim={stop:a.stop,fin:end}; a.done.then(ok=>{ if(ok&&anim&&anim.fin===end){ anim=null; end(); } }); return done; };
/* take the top page away (after its transition) */
nav.pop=(o={})=>{ settle(); if(!nav.stack.length) return Promise.resolve(); WK.kb&&WK.kb.hide();
  const pg=nav.stack[nav.stack.length-1], as=o.as||pg.as, u=nav.under().el, f=(o.as?null:pg.custom)||T[as]||T.fade;
  reveal(u); nav.under().el.classList.remove('off'); if((as==='push'||as==='up')&&!pg.custom){ stackEl.insertBefore(shade,pg.el); shade.style.display='block'; }
  if(pg.onHide) pg.onHide(); if(pg.leaving) pg.leaving();
  nav.stack.pop(); if(pg.land) change();
  let fin; const done=new Promise(r=>fin=r);
  const end=()=>{ clean(u); shade.style.display='none'; pg.el.remove(); if(pg.onGone) pg.onGone(); change(); const t=nav.top(); if(t.onShow) t.onShow(true); fin(); };
  if(o.instant||as==='none'){ end(); return done; }
  const from=o.from==null?1:o.from;
  const a=WK.spring(from,0,p=>f(p,pg.el,u),Object.assign({response:as==='up'?.42:.38},o.spring||{},{v:o.v||0}));
  anim={stop:a.stop,fin:end}; a.done.then(ok=>{ if(ok&&anim&&anim.fin===end){ anim=null; end(); } }); return done; };
/* drop pages under the top one silently (so back goes to the root or to key) */
nav.trim=(keep=0)=>{ const t=nav.stack.pop(); while(nav.stack.length>keep){ const p=nav.stack.pop(); if(p.onHide) p.onHide(); p.el.remove(); if(p.onGone) p.onGone(); } if(t) nav.stack.push(t); };
nav.replace=async(pg,o={})=>{ const old=nav.top(); await nav.push(pg,Object.assign({as:'fade'},o)); const i=nav.stack.indexOf(old); if(i>=0){ nav.stack.splice(i,1); old.el.remove(); if(old.onGone) old.onGone(); pg.as=o.leave||old.as; } change(); };
/* modal finished: land on the root with the top page sliding away */
nav.home=async(o={})=>{ if(!nav.stack.length) return; nav.trim(0); change(); await nav.pop(Object.assign({as:'up'},o)); };
nav.reset=()=>{ settle(); WK.closeAll(); while(nav.stack.length){ const p=nav.stack.pop(); if(p.onHide) p.onHide(); p.el.remove(); if(p.onGone) p.onGone(); } shade.style.display='none'; clean(rootEl); change(); };
nav.has=k=>nav.stack.some(p=>p.key===k);
/* back by dragging from the left edge: the page follows the finger */
let bk=null;
WK.track(stackEl,{axis:'x',over:true,can:s=>{ const t=nav.top(); return s.dir==='right'&&s.x0<34&&!t.root&&t.as==='push'&&t.swipeBack!==false&&!t.land&&!overEl.children.length; },
  start:()=>{ settle(); const t=nav.top(); bk={t,u:nav.under().el}; reveal(bk.u); stackEl.insertBefore(shade,t.el); shade.style.display='block'; WK.kb&&WK.kb.hide(); },
  move:s=>T.push(1-clamp(s.dx/W,0,1),bk.t.el,bk.u),
  end:s=>{ const p=1-clamp(s.dx/W,0,1), go=(s.vx>350||(p<.62&&s.vx>-250))&&!s.cancel, v=-s.vx/W;
    if(go){ if(bk.t.onBack&&bk.t.onBack()===false){ cancel(); return; } nav.pop({as:'push',from:p,v:Math.min(v,0)}); }
    else cancel();
    function cancel(){ const b=bk; const a=WK.spring(p,1,q=>T.push(q,b.t.el,b.u),{response:.34}); const fin=()=>{ clean(b.t.el); clean(b.u); shade.style.display='none'; change(); }; anim={stop:a.stop,fin}; a.done.then(ok=>{ if(ok&&anim&&anim.fin===fin){ anim=null; fin(); } }); } }});
/* any [data-back] goes back */
app.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-back]'); if(!b) return; const t=nav.top(); if(t.onBack&&t.onBack()===false) return; nav.pop(); });

/* ---------- sheets ---------- */
const overEl=$('#over'); WK.sheets=[];
/* sheet(html|el,{key,h,dim,bg,under(p),onClose,onShow,drag}) -> {el,close,h} */
WK.sheet=(html,o={})=>{
  nav.settle();
  const wrap=WK.h(`<div class="sheetwrap"><div class="scrim"></div><div class="sheet ${o.cls||''}"><i class="grab"></i></div></div>`), el=$('.sheet',wrap), scrim=$('.scrim',wrap);
  const c=typeof html==='string'?WK.h(`<div class="sheetin">${html}</div>`):html; el.appendChild(c);
  if(o.h) el.style.height=o.h+'px';
  overEl.appendChild(wrap);
  const dim=o.dim==null?.45:o.dim; let p=0, a=null, closed=false, h=o.h||el.offsetHeight;
  const set=q=>{ p=q; el.style.transform=`translateY(${(1-q)*(h+20)}px)`; scrim.style.opacity=clamp(q,0,1)*dim; if(o.under) o.under(q); };
  set(0);
  const go=(to,v)=>{ if(a) a.stop(); a=WK.spring(p,to,set,{response:to?.4:.34,v:v||0}); return a.done; };
  const S={el,wrap,key:o.key,close(q){ if(closed) return Promise.resolve(); closed=true; WK.kb&&WK.kb.hide(); const i=WK.sheets.indexOf(S); if(i>=0) WK.sheets.splice(i,1); wrap.style.pointerEvents='none'; if(o.onClose) o.onClose();
      const z=go(0,q&&q.v); z.then(()=>{ wrap.remove(); if(o.onGone) o.onGone(); WK.at(null); playVideos(); }); return z; }, get h(){return h}, setH(v){ h=v; el.style.height=v+'px'; }, set};
  WK.sheets.push(S);
  scrim.addEventListener('click',()=>{ if(o.modal) return; S.close(); });
  let p0=1;
  if(o.drag!==false) WK.track(el,{axis:'y',can:s=>!closed&&(s.dir==='down'||p<1),start:()=>{ if(a) a.stop(); p0=p; WK.kb&&WK.kb.hide(); },
    move:s=>{ const d=s.dy<0?rubber(s.dy,160)*.35:s.dy; set(p0-d/h); },
    end:s=>{ if(!s.cancel&&(s.vy>520||(p<.66&&s.vy>-200))) S.close({v:-s.vy/h}); else go(1,-s.vy/h*.4); }});
  if(o.key) WK.at(o.key);
  S.shown=go(1); if(o.onShow) S.shown.then(o.onShow); playVideos(); return S;
};
WK.closeAll=()=>{ WK.kb&&WK.kb.hide(); WK.sheets.splice(0).forEach(s=>s.wrap.remove()); overEl.innerHTML=''; $$('.toast',app).forEach(t=>t.remove()); };

/* ---------- menus ---------- */
/* menu(items,{x,y,w,origin,key}) items: {t,ic,fn,red,sub,img} */
WK.menu=(items,o={})=>{
  const wrap=WK.h(`<div class="menuwrap"><div class="menu" style="left:${o.x}px;top:${o.y}px;width:${o.w||211}px;transform-origin:${o.origin||'90% 0'}">${items.map((it,i)=>it==='-'?'<hr>':`<button type="button" data-i="${i}" class="${it.red?'red':''}${it.on?' on':''}">${it.ic?WK.ic(it.ic,18):''}<span>${it.t}</span>${it.right||''}</button>`).join('')}</div></div>`), m=$('.menu',wrap);
  overEl.appendChild(wrap); const prev=WK.cur; if(o.key) WK.at(o.key);
  const set=p=>{ m.style.opacity=clamp(p*1.5,0,1); m.style.transform=`scale(${.7+.3*p})`; }; set(0); WK.spring(0,1,set,{response:.28,damping:.82});
  let gone=false; const close=()=>{ if(gone) return; gone=true; wrap.style.pointerEvents='none'; if(o.onClose) o.onClose(); WK.spring(1,0,set,{response:.22}).done.then(()=>wrap.remove()); };
  wrap.addEventListener('click',e=>{ const b=e.target.closest('button'); close(); if(b){ const it=items[+b.dataset.i]; if(it&&it.fn) it.fn(); } else WK.at(null); });
  return {close,el:m};
};

/* ---------- toast ---------- */
let toastT=0;
WK.toast=(html,o={})=>{ $$('.toast',app).forEach(t=>t.remove()); clearTimeout(toastT);
  const t=WK.h(`<div class="toast ${o.cls||''}" style="${o.top!=null?`top:${o.top}px`:''}">${html}</div>`); app.appendChild(t);
  WK.spring(0,1,p=>{ t.style.opacity=clamp(p,0,1); t.style.transform=`translate(-50%,${(1-p)*18}px)`; },{response:.34,damping:.8});
  const out=()=>{ clearTimeout(toastT); WK.tween(220,p=>{ t.style.opacity=1-p; t.style.transform=`translate(-50%,${p*8}px)`; }).then(()=>t.remove()); };
  toastT=setTimeout(out,o.ms||2000); t.addEventListener('click',e=>{ if(o.action&&e.target.closest('b')) { t.remove(); o.action(); } }); return t; };

/* ---------- videos: play only what is on screen ---------- */
const io=new IntersectionObserver(es=>es.forEach(e=>{ e.target._in=e.isIntersecting; tend(e.target); }),{threshold:.05});
function watchVideos(n){ const vs=n.tagName==='VIDEO'?[n]:n.querySelectorAll('video'); vs.forEach(v=>{ if(v._wk) return; v._wk=1; v.muted=v.muted!==false; v.playsInline=true; io.observe(v); }); }
function covered(v){ const top=nav.top(), pg=v.closest('.pg'); if(v.closest('#over')) return false; if(WK.sheets.length&&!v.dataset.keep) return false; return pg&&pg!==top.el&&pg.classList.contains('off'); }
function tend(v){ if(v.dataset.hold) return; const ok=v._in&&!document.hidden&&!covered(v)&&v.isConnected; if(ok){ if(v.paused){ const p=v.play(); if(p) p.catch(()=>{}); } } else if(!v.paused) v.pause(); }
function playVideos(){ $$('video',app).forEach(tend); }
WK.playVideos=playVideos; document.addEventListener('visibilitychange',playVideos);
/* vid('dark') -> looping muted clip with its poster */
WK.V='r1127/vid/';
WK.vid=(id,cls)=>`<video class="${cls||''}" src="${WK.V+id}.mp4" poster="${WK.V+id}.webp" muted loop playsinline preload="metadata" disablepictureinpicture></video>`;

/* ---------- where are we (guide + hash) ---------- */
WK.cur=null; WK.rootKey=()=>'foryou'; WK.onAt=[];
WK.at=k=>{ if(k===null||k===undefined) { const t=nav.top(), s=WK.sheets[WK.sheets.length-1]; k=s&&s.key||(t.root?WK.rootKey():t.key); } if(!k) return; WK.cur=k; WK.onAt.forEach(f=>f(k)); };
WK.jumps={}; WK.jump=(k,fn)=>{ (Array.isArray(k)?k:[k]).forEach(x=>WK.jumps[x]=fn); };
/* small helpers */
WK.rect=el=>{ const r=el.getBoundingClientRect(), a=app.getBoundingClientRect(), k=WK.view.scale||1; return {x:(r.left-a.left)/k,y:(r.top-a.top)/k,w:r.width/k,h:r.height/k}; };
WK.fmt=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
/* tap feedback sparks around a point (like / save) */
WK.sparks=(host,x,y,cols)=>{ for(let i=0;i<6;i++){ const a=Math.PI*(1.05+.18*i), d=WK.h(`<i class="spark" style="left:${x}px;top:${y}px;background:${cols[i%cols.length]}"></i>`); host.appendChild(d);
  WK.tween(520,t=>{ d.style.transform=`translate(${Math.cos(a)*26*t}px,${Math.sin(a)*26*t+10*t*t}px) scale(${1-t*.7})`; d.style.opacity=1-t*t; }).then(()=>d.remove()); } };
WK.pop=(el,k=1.25)=>WK.tween(260,t=>{ el.style.transform=`scale(${1+(k-1)*Math.sin(t*Math.PI)})`; },t=>t).then(()=>el.style.transform='');
})();
