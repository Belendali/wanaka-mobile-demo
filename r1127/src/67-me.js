/* Me: the 3D you with falling stickers, posts / games / saved / played, edit stickers, edit avatar */
(()=>{
const WK=window.WK, {h,$,$$,clamp,lerp,esc,wait}=WK, nav=WK.nav, I=WK.I, M='media/me1119/', S=WK.state, G=WK.GM, app=$('#app'), root=$('#root');
const rand=(a,b)=>a+Math.random()*(b-a);
const STK={disc:['Disc',141,152],star:['Star',141,151],like:['First like',151,152],splash:['Splash',151,117],mystery:['Mystery box',152,148],globe:['Globe',153,150],sayhi:['Say hi',135,152],pc:['Retro PC',148,143],bug:['Pixel bug',153,101],coin:['Coin',130,152],zap:['Zap',116,153],ghost:['Ghost',152,139],snack:['Snack',138,137]};
const ORDER=Object.keys(STK), BASE=['disc','star','splash','mystery','globe','pc','bug','zap','ghost'], inSpace=WK.meStk=new Set(BASE);
/* resting places, used when the physics file can not load */
const REST={disc:[57,328],pc:[24,362],bug:[58,376],zap:[35,416],splash:[326,325],ghost:[370,322],mystery:[320,378],star:[360,366],globe:[357,412],like:[96,398],sayhi:[300,418],coin:[120,430],snack:[280,436]};
let el, hero, stk, live=new Map(), phys=null, gen=0, raf=0, on=false, editing=false, snap=null, tab=0, linked=true, made=false, mine='a', bust=null;

/* ---- stickers: real bodies ---- */
const HW=393, HH=455, SC=.27, STEP=1000/60;
let libP=null; const matter=()=>libP||(libP=new Promise(res=>{ if(window.Matter) return res(window.Matter); const s=document.createElement('script'); s.src='https://cdnjs.cloudflare.com/ajax/libs/matter-js/0.19.0/matter.min.js'; s.onload=()=>res(window.Matter); s.onerror=()=>res(null); document.head.appendChild(s); }));
WK.matter=matter;
const HULL=[[64,456],[81,270],[85,250],[89,238],[96,218],[107,196],[117,182],[131,168],[140,162],[149,158],[184,154],[198,154],[211,158],[224,166],[236,178],[247,192],[260,216],[270,240],[275,254],[325,438],[327,448],[323,460],[304,464],[257,466],[139,466],[81,462],[69,460]].map(([x,y])=>({x:196.5+(x-197)*.88,y:166+(y-134)*.937}));
const setup=X=>{ if(!X||phys) return; const {Engine,Bodies,Composite,Vertices}=X, engine=Engine.create({positionIterations:8,velocityIterations:6}), world=engine.world; engine.gravity.y=1;
  Composite.add(world,[Bodies.rectangle(HW/2,HH+40,HW*3,80,{isStatic:true,friction:.7}),Bodies.rectangle(-40,-500,80,2200,{isStatic:true,friction:.1}),Bodies.rectangle(HW+40,-500,80,2200,{isStatic:true,friction:.1})]);
  const hc=Vertices.centre(HULL); Composite.add(world,Bodies.fromVertices(hc.x,hc.y,[HULL],{isStatic:true,friction:.04})); phys={X,engine,world}; };
const place=s=>{ const b=s.b; s.el.style.transform=`translate(${(b.position.x-b.w/2).toFixed(1)}px,${(b.position.y-b.h/2).toFixed(1)}px) rotate(${b.angle.toFixed(3)}rad)`; };
const spawn=(k,x,y)=>{ const [,w0,h0]=STK[k], w=w0*SC, hh=h0*SC, e=h(`<div class="sk" style="width:${w}px;height:${hh}px"><img src="${M}stk-${k}.webp" alt=""></div>`); stk.appendChild(e);
  if(!phys){ const r=REST[k], a=rand(-.5,.5); const b={position:{x:r[0],y:r[1]},angle:a,w,h:hh,k}; const s={b,el:e}; live.set(k,s); WK.spring(-420,0,d=>{ b.position.y=r[1]+d; place(s); },{response:.7,damping:.62}); return; }
  const {Bodies,Body,Composite}=phys.X, b=Bodies.rectangle(x,y,w*.84,hh*.84,{chamfer:{radius:5},restitution:.32,friction:.22,frictionAir:.012,density:.002,angle:rand(-.7,.7)}); Body.setAngularVelocity(b,rand(-.08,.08)); b.k=k; b.w=w; b.h=hh; Composite.add(phys.world,b); const s={b,el:e}; live.set(k,s); place(s); };
const wake=()=>phys&&live.forEach(s=>phys.X.Sleeping.set(s.b,false));
const add=k=>{ inSpace.add(k); if(!el||live.has(k)) return; spawn(k,rand(40,HW-40),rand(-70,-40)); wake(); };
const remove=k=>{ inSpace.delete(k); const s=live.get(k); if(!s) return; live.delete(k); if(phys) phys.X.Composite.remove(phys.world,s.b); s.el.classList.add('out'); setTimeout(()=>s.el.remove(),280); wake(); };
const dropAll=()=>{ const g=++gen; live.forEach(s=>{ if(phys) phys.X.Composite.remove(phys.world,s.b); s.el.remove(); }); live.clear(); ORDER.filter(k=>inSpace.has(k)).forEach((k,i)=>setTimeout(()=>{ if(g!==gen||!inSpace.has(k)||live.has(k)) return; spawn(k,rand(30,HW-30),rand(-60,-30)); },180+i*120)); };
const toss=s=>{ const b=s.b; s.el.classList.remove('hit'); void s.el.offsetWidth; s.el.classList.add('hit'); if(!phys){ const y0=b.position.y; WK.spring(0,0,d=>{ b.position.y=y0-Math.abs(d); b.angle+=.02; place(s); },{v:1500,response:.6,damping:.5}); return; }
  wake(); const {Body}=phys.X, side=b.position.x<HW/2?1:-1; Body.setVelocity(b,{x:rand(-2.2,2.2)+side*1.4,y:rand(-17,-13.5)}); Body.setAngularVelocity(b,rand(-.32,.32)); };
WK.meAdd=k=>{ if(!el) return inSpace.add(k); if(live.has(k)) toss(live.get(k)); else add(k); tiles(); };
/* drag the 3D you: turns all the way round, coasts, then faces you again */
const turner=view=>{ let a=0,v=0,held=false,base=0,rest=0,lt=0; return {start(){ held=true; base=a; v=0; },move(dx){ a=base+dx*.62; },end(vx){ held=false; v=clamp((vx||0)*.62/60,-26,26); },lean(r){ rest=r; },kick(d){ if(!held) v+=d; },
  tick(now){ const t=now||performance.now(), k=Math.min(3,(t-(lt||t))/16.67); lt=t; if(!held){ if(Math.abs(v)>.8&&Math.abs(a-Math.round(a/360)*360-rest)>1||Math.abs(v)>6) v*=Math.pow(.95,k); else { const to=Math.round((a-rest)/360)*360+rest; v+=(to-a)*.012*k; v*=Math.pow(.84,k); } a+=v*k; if(!v&&Math.abs(a)>=360) a%=360; }
   view.yaw=a+Math.sin(t/1900)*3; view.pitch=Math.sin(t/2600)*.012; view.draw(); }}; };
let turn=null, tilt=0, tiltS=0, last=0, acc=0, kick=0;
const loop=t=>{ raf=0; if(!on) return; raf=requestAnimationFrame(loop); if(nav.stack.length&&!nav.stack.every(p=>p.see)) { last=t; return; } const dt=Math.min(t-last,60); last=t; tiltS+=(tilt-tiltS)*.12;
  if(phys){ phys.engine.gravity.x=Math.sin(tiltS); phys.engine.gravity.y=Math.cos(tiltS); acc+=dt; let n=0; while(acc>=STEP&&n<4){ phys.X.Engine.update(phys.engine,STEP); acc-=STEP; n++; } if(n===4) acc=0;
   live.forEach(s=>{ const b=s.b; if(b.position.y>HH+80||b.position.x<-60||b.position.x>HW+60){ phys.X.Body.setPosition(b,{x:rand(40,HW-40),y:-40}); phys.X.Body.setVelocity(b,{x:0,y:0}); } place(s); }); }
  turn.lean(clamp(tiltS*57.3*.35,-12,12)); turn.tick(t); };
const run=()=>{ if(!raf){ last=performance.now(); raf=requestAnimationFrame(loop); } };
/* tilt and shake a real phone */
addEventListener('deviceorientation',e=>{ if(!on||e.beta==null||e.gamma==null) return; const b=e.beta*Math.PI/180, g=e.gamma*Math.PI/180, a=Math.atan2(Math.cos(b)*Math.sin(g),Math.abs(Math.sin(b))+.15); tilt=Math.abs(a)<.05?0:clamp(a,-.85,.85); });
addEventListener('devicemotion',e=>{ const a=e.acceleration; if(!on||!phys||!a||a.x==null) return; const m=Math.hypot(a.x,a.y), n=performance.now(); if(m<2.6||n-kick<90) return; kick=n; live.forEach(s=>{ const b=s.b, v=b.velocity; phys.X.Body.setVelocity(b,{x:v.x+clamp(-a.x*.9,-7,7)*rand(.6,1),y:Math.min(v.y,-clamp(m*.8,2,11)*rand(.45,1))}); phys.X.Body.setAngularVelocity(b,b.angularVelocity+rand(-.12,.12)); }); turn.kick(clamp(-a.x*1.4,-10,10)); });
let asked=false; const ask=()=>{ if(asked) return; asked=true; [window.DeviceOrientationEvent,window.DeviceMotionEvent].forEach(X=>{ if(X&&typeof X.requestPermission==='function') X.requestPermission().catch(()=>{}); }); };

/* ---- the four lists ---- */
const POST=[{t:'Water puzzle',d:'0:31',l:'1.1k',v:'3.2k',img:I+'c-m5.webp',clip:'still'},{t:'Golden rooftops',d:'0:18',l:'1.2k',v:'4.1k',img:I+'t-roof.webp'},{t:'Candy boss fight',d:'0:15',l:'94',v:'512',img:I+'c-candy.webp'}];
const GAME=[['deep','Published','1.2k','4.7k'],['paw','Published','640','2.1k'],['dark','Published','312','986'],['escape','Published','530','1.8k']];
const SAVE=[['sling','Leon','418','2.6k'],['fire','Wanaka','2.3k','9.8k'],['neon','bowie','852','3.4k'],['land','Wanaka','1.6k','6.2k']];
const PLAY=[['deep','24','12,480'],['paw','18','8,960'],['dark','11','6,210'],['escape','7','4,530'],['clash','3','3,870']];
const cnt=(l,v)=>`<u>${WK.ic('like',14)}${l}</u><u>${WK.ic('view',14)}${v}</u>`;
const P0=()=>`<div class="mgr"><button type="button" class="mgc dr" data-d="1"><i><img src="${I}c-m11.webp" alt=""><img src="${I}c-m1.webp" alt=""></i><b>Drafts</b><span>2 posts · auto-saved</span></button>${POST.map((p,i)=>`<button type="button" class="mgc" data-p="${i}"><i><img class="cv" src="${p.img}" alt=""></i><b>${p.t}</b><span>${p.d}<q>${cnt(p.l,p.v)}</q></span></button>`).join('')}</div>`;
const P1=()=>linked?`<div class="mgr">${GAME.map(g=>`<div class="mgc" data-g="${g[0]}"><i><img class="cv" src="${G[g[0]].cov}" alt=""><button type="button" class="btn w mpl">${WK.ic('play',12)}Play</button><button type="button" class="msh" aria-label="Share">${WK.ic('share',14)}</button></i><b>${G[g[0]].n}</b><span>${g[1]}<q>${cnt(g[2],g[3])}</q></span></div>`).join('')}</div>`:`<div class="mln"><em>${WK.ic('gameL',32)}</em><b>Link Wanaka Studio</b><span>Play and share the games you publish on PC.</span><button type="button" class="btn w mlk">Link account</button></div>`;
const P2=()=>`<div class="mgr">${SAVE.map(g=>`<button type="button" class="mgc" data-g="${g[0]}" data-o="1"><i><img class="cv" src="${G[g[0]].cov}" alt=""></i><b>${G[g[0]].n}</b><span>${g[1]}<q>${cnt(g[2],g[3])}</q></span></button>`).join('')}</div>`;
const P3=()=>`<div class="mpr">${PLAY.map(p=>`<button type="button" class="mprw" data-g="${p[0]}"><i><img class="cv" src="${G[p[0]].ic}" alt=""></i><b>${G[p[0]].n}</b><span>Played ${p[1]} times</span><u>${p[2]}</u><em>Best score</em></button>`).join('')}</div>`;
const PS=[P0,P1,P2,P3], IC=['post','game','star','hist'], KEY=['mePosts','meGames','meSaved','mePlayed'];
let pager=null;
const fitH=q=>{ const ps=$$('.mpn',el), a=clamp(Math.floor(q),0,3), b=Math.min(3,a+1), f=clamp(q-a,0,1); $('.mpg',el).style.height=Math.max(340,lerp(ps[a].firstElementChild.offsetHeight,ps[b].firstElementChild.offsetHeight,f))+'px'; };
const T=WK.tabs.me={key:KEY[0],
 mount(e){ el=e; el.innerHTML=`<div class="scroll msc"><div><section class="mhero" style="background-image:url(${M}me-bg.webp)"><div class="mav"></div><div class="mstk"></div>
  <div class="mui"><button type="button" class="mpp"><span>Free plan</span><s></s><b>Upgrade</b>${WK.ic('right',12)}</button><button type="button" class="rd mb1" style="left:289px;top:52px" aria-label="Notifications">${WK.ic('bell',20)}<u></u></button><button type="button" class="rd mb2" style="left:337px;top:52px" aria-label="Settings">${WK.ic('settings',20)}</button>
  <h2>${S.me.name}</h2><em class="mid2">${S.me.id}</em>${[[21,'52','Played'],[97,'12.4K','Likes'],[180,'1.2K','Followers'],[280,'86','Following']].map(x=>`<span class="mct" style="left:${x[0]}px"><b>${x[1]}</b> ${x[2]}</span>`).join('')}
  <button type="button" class="mgl b1" style="left:68px;width:128px">${WK.ic('face',16)}Edit stickers</button><button type="button" class="mgl b2" style="left:204px;width:122px">${WK.ic('meL',16)}Edit avatar</button></div></section>
  <nav class="mtb">${IC.map((n,i)=>`<button type="button" aria-label="${KEY[i].slice(2)}">${WK.ic(n+(i?'L':'S'),24)}</button>`).join('')}<i></i></nav>
  <div class="mpg"><div class="mtk">${PS.map(f=>`<div class="mpn"><div>${f()}</div></div>`).join('')}</div></div></div></div><div class="hscrim"></div>
  <div class="mst"><div class="msth"><b>My stickers</b><button type="button">Library ${WK.ic('right',12)}</button></div><div class="scroll mstl"><div class="mtiles"></div></div></div><div class="mec"><button type="button" class="c">Cancel</button><b>Edit stickers</b><button type="button" class="btn w d">Done</button></div>`;
  hero=$('.mhero',el); stk=$('.mstk',el); bust=WK.bust.view($('.mav',el),{k:mine,w:340}); turn=turner(bust); bust.ready.then(()=>WK.bust.load('b')).catch(()=>{});
  /* a press on a sticker tosses it; a sideways drag turns the 3D */
  hero.addEventListener('pointerdown',ev=>{ ask(); if(ev.target.closest('button')) return; const p=WK.local(hero,ev); let best=8, hit=null; live.forEach(s=>{ const b=s.b, d=Math.hypot(b.position.x-p.x,b.position.y-p.y)-Math.max(b.w,b.h)/2; if(d<best){ best=d; hit=s; } }); if(hit) toss(hit); });
  WK.track(hero,{axis:'x',over:true,start:()=>turn.start(),move:s=>turn.move(s.dx),end:s=>turn.end(s.cancel?0:s.vx)});
  const bs=$$('.mtb button',el), line=$('.mtb i',el), X=[52,140,229,317];
  pager=WK.pager($('.mpg',el),$('.mtk',el),{n:4,i:0,edge:true,on:q=>{ if(!pager) return; line.style.transform=`translateX(${lerp(X[clamp(Math.floor(q),0,3)],X[clamp(Math.ceil(q),0,3)],q-Math.floor(q))}px)`; fitH(q); },can:()=>!editing&&!WK.sheets.length,change:k=>{ tab=k; bs.forEach((b,i)=>b.innerHTML=WK.ic(IC[i]+(i===k?'S':'L'),24)); T.key=KEY[k]; WK.at(T.key); }});
  line.style.transform='translateX(52px)'; bs.forEach((b,i)=>b.addEventListener('click',()=>{ pager.go(i); WK.pop(b,1.12); }));
  requestAnimationFrame(()=>fitH(pager.p)); WK.slimOn($('.msc',el));
  $('.mb1',el).addEventListener('click',()=>{ const d=$('.mb1 u',el); if(d) d.remove(); WK.sysPage(); });
  $('.b1',el).addEventListener('click',()=>edit(true)); $('.b2',el).addEventListener('click',avatar);
  $('.mpg',el).addEventListener('click',ev=>{ const t=ev.target, c=t.closest('.mgc,.mprw'); if(t.closest('.mlk')){ const b=t.closest('.mlk'); b.innerHTML='<i class="spin"></i>'; setTimeout(()=>{ linked=S.linked=true; const pn=$$('.mpn',el)[1].firstElementChild; pn.innerHTML=P1(); fitH(1); WK.tween(260,q=>{ pn.style.opacity=q; pn.style.transform=`translateY(${(1-q)*14}px)`; }); },900); return; }
   if(!c) return; const im=$('i',c); if(c.dataset.d) return WK.openCreate(2); if(c.dataset.p){ const p=POST[+c.dataset.p]; return WK.viewMedia({t:p.t,img:p.img,clip:p.clip,by:S.me.name,av:'bella',n:p.l},im); }
   if(t.closest('.msh')) return WK.shareSheet(G[c.dataset.g].n,()=>WK.toast(`<img src="${G[c.dataset.g].ic}" alt=""><span>Link copied</span>`,{cls:'ft'})); if(c.dataset.o) WK.openTile(c.dataset.g,im); else WK.launch(c.dataset.g,{from:im}); });
  $('.mec .c',el).addEventListener('click',()=>{ ORDER.forEach(k=>{ if(snap.has(k)&&!inSpace.has(k)) add(k); else if(!snap.has(k)&&inSpace.has(k)) remove(k); }); edit(false); });
  $('.mec .d',el).addEventListener('click',()=>edit(false)); $('.msth button',el).addEventListener('click',()=>WK.openRewards({i:1}));
  $('.mtiles',el).addEventListener('click',ev=>{ const t=ev.target.closest('button'); if(!t) return; const k=t.dataset.k; inSpace.has(k)?remove(k):add(k); tiles(); WK.pop(t,1.04); });
  matter().then(X=>{ setup(X); if(on) dropAll(); }); },
 show(){ on=true; run(); if(live.size===0&&(phys||libP)) matter().then(()=>{ if(on&&!live.size) dropAll(); }); }, hide(){ on=false; if(editing) edit(false,true); },
 again(){ $('.msc',el).scrollTo({top:0,behavior:'smooth'}); wake(); live.forEach(s=>toss(s)); } };
function tiles(){ if(!el) return; const b=$('.mtiles',el); if(!b.children.length) b.innerHTML=ORDER.map(k=>`<button type="button" data-k="${k}" aria-label="${STK[k][0]}"><img src="${M}stk-${k}.webp" alt="" style="width:${(STK[k][1]*.3875).toFixed(1)}px;height:${(STK[k][2]*.3875).toFixed(1)}px"><em>${WK.ic('check',12)}</em></button>`).join(''); $$('button',b).forEach(t=>t.classList.toggle('on',inSpace.has(t.dataset.k))); }
function edit(v,quiet){ editing=v; if(v){ snap=new Set(inSpace); tiles(); $('.mstl',el).scrollTop=0; } const sc=$('.msc',el), y=sc.scrollTop; if(v&&y) WK.tween(220,t=>sc.scrollTop=y*(1-t)); sc.style.overflowY=v?'hidden':''; root.classList.toggle('noTab',v); const s=$('.mst',el), ui=$('.mui',el), ec=$('.mec',el);
 ec.style.pointerEvents=v?'auto':'none'; ui.style.pointerEvents=v?'none':''; WK.spring(v?0:1,v?1:0,p=>{ s.style.transform=`translateY(${(1-p)*420}px)`; ui.style.opacity=1-clamp(p,0,1); ec.style.opacity=clamp(p,0,1); },{response:quiet?.01:.42,damping:.86}); T.key=v?'meStk':KEY[tab]; WK.at(T.key); }

/* ---- edit avatar ---- */
const round='<svg viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="9" stroke="#fff" stroke-width="2" stroke-dasharray="8 5"/></svg>';
const hot=(x,y,w,hh,k,l)=>`<button type="button" class="hot" style="left:${x}px;top:${y}px;width:${w}px;height:${hh}px;border-radius:${hh/2}px" data-k="${k}" aria-label="${l}"></button>`;
function avatar(){ made=false; let shown=mine; const pg=WK.page('a1',`<img class="fullp" src="${M}a1-base.webp" alt=""><div class="a1s"><div class="a1x"><i></i></div></div>${hot(16,50,40,40,'x','Close')}${hot(16,746,176,54,'r','Retake')}${hot(202,746,176,54,'d','Done')}`,{as:'up'});
 const e=pg.el, view=WK.bust.view($('.a1x',e),{k:shown,w:430}), t=turner(view); let go=true; const tk=now=>{ if(!go) return; if(nav.top()===pg) t.tick(now); requestAnimationFrame(tk); }; tk(); pg.onGone=()=>{ go=false; view.kill(); };
 WK.track($('.a1s',e),{axis:'x',over:true,start:()=>t.start(),move:s=>t.move(s.dx),end:s=>t.end(s.cancel?0:s.vx)});
 const fresh=()=>{ made=true; shown='b'; view.set('b'); const x=$('.a1x',e); WK.spring(0,1,p=>{ x.style.opacity=clamp(p*1.4,0,1); x.style.transform=`scale(${lerp(.9,1,p)})`; },{response:.6,damping:.8}); setTimeout(()=>t.kick(18),240); };
 e.addEventListener('click',ev=>{ const b=ev.target.closest('.hot'); if(!b) return; if(b.dataset.k==='r') return selfie(fresh); if(b.dataset.k==='d'&&shown!==mine){ mine=shown; bust.set(mine); } nav.pop().then(()=>{ dropAll(); if(b.dataset.k==='d'&&made) setTimeout(()=>turn.kick(18),200); }); }); nav.push(pg); }
function selfie(fresh){ const pg=WK.page('a2',`<img class="fullp" src="${M}a2.webp" alt="Take a selfie">${hot(10,45,40,40,'x','Close')}${hot(56,729,47,47,'s','Upload a photo')}${hot(158,714,77,77,'s','Take photo')}`,{as:'fade'});
 pg.el.addEventListener('click',ev=>{ const b=ev.target.closest('.hot'); if(!b) return; if(b.dataset.k==='x') return nav.pop(); const f=h('<div class="flash"></div>'); pg.el.appendChild(f); setTimeout(()=>look(fresh),220); }); nav.push(pg); }
function look(fresh){ const pg=WK.page('a3',`<img class="fullp" src="${M}a3.webp" alt="Looks good?">${hot(10,45,40,40,'x','Close')}${hot(16,746,175,54,'r','Retake')}${hot(202,746,175,54,'u','Use this')}`,{as:'fade'});
 pg.el.addEventListener('click',ev=>{ const b=ev.target.closest('.hot'); if(!b) return; const k=b.dataset.k; if(k==='u'){ making(fresh); } else if(k==='r') nav.pop(); else { nav.trim(1); nav.pop(); } }); nav.push(pg); }
function making(fresh){ const ST=['Reading your face','Building your 3D body','Painting hair & outfit','Getting game-ready'], AT=[0,.26,.52,.8];
 const pg=WK.page('a4',`<img class="fullp" src="${M}a4-base.webp" alt="Making the 3D you"><div class="scan"><div class="mesh base"></div><div class="mesh lit"></div><div class="sline"></div></div><div class="pct">0%</div><div class="bar4"><i></i></div><ol class="steps4">${ST.map(s=>`<li><span class="i4"><span class="ring"></span><span class="dash">${round}</span><span class="ok4">${WK.ic('check',12)}</span></span>${s}</li>`).join('')}</ol>${hot(16,50,40,40,'x','Close')}${hot(16,748,361,52,'x','Ping me when it’s ready')}`,{as:'fade'});
 const e=pg.el, lis=$$('li',e); let dead=false, t0=performance.now(), step=-1; pg.onGone=()=>dead=true;
 const f=t=>{ if(dead) return; const u=clamp((t-t0)/6200,0,1), p=1-Math.pow(1-u,1.7); $('.pct',e).textContent=Math.round(p*100)+'%'; $('.bar4 i',e).style.width=p*100+'%'; const y=46+(.5-.5*Math.cos((t-t0)/1400*Math.PI))*228; $('.sline',e).style.transform=`translateY(${y}px)`; $('.lit',e).style.setProperty('--sy',(y-40)+'px'); const s=u>=1?4:AT.filter(a=>p>=a).length-1; if(s!==step){ step=s; lis.forEach((li,i)=>li.className=i<s?'done':i===s?'now':''); } if(u>=1){ setTimeout(()=>{ if(dead) return; nav.trim(1); fresh(); nav.pop({as:'fade'}); },600); return; } requestAnimationFrame(f); }; requestAnimationFrame(f);
 e.addEventListener('click',ev=>{ const b=ev.target.closest('.hot'); if(!b) return; nav.trim(1); nav.pop({as:'fade'}); }); nav.push(pg); }
WK.meReset=()=>{ if(mine!=='a'){ mine='a'; if(bust) bust.set('a'); } inSpace.clear(); BASE.forEach(k=>inSpace.add(k)); linked=S.linked=true; tab=0; T.key=KEY[0]; if(el){ if(editing) edit(false,true); pager.jump(0); $$('.mtb button',el).forEach((b,i)=>b.innerHTML=WK.ic(IC[i]+(i===0?'S':'L'),24)); $('.msc',el).scrollTop=0; $$('.mpn',el)[1].firstElementChild.innerHTML=P1(); if(on) dropAll(); } };
WK.meEdit=()=>edit(true); WK.meAvatar=avatar;
})();
