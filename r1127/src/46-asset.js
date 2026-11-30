/* Create > a 3D asset: 4 takes > pick one > making > a real model you can turn > viewer. The model itself is r1127/models/mochi.js (WK.mochi). */
(()=>{
const WK=window.WK, {h,$,$$,clamp,lerp,esc,wait}=WK, nav=WK.nav, I=WK.I, app=WK.$('#app'), S=WK.cs;
WK.ASSET='A cute cat character for my game';
WK.isAsset=t=>/\b(character|asset|3d|model|mascot|prop)\b/i.test(t||'')&&!/@mochi/i.test(t||'');
const TAKES=['take-1','take-2','take-3','take-4'];

/* a live model in `host`: drag turns it and it keeps spinning, tap pokes it. o:{axis,zoom,auto} */
function stage(host,o={}){
  const M={inst:null,yaw:o.yaw||0,pitch:0,z:1,vy:0,vp:0,hold:false,dead:false,on:true,free:o.free||false}; let raf=0, last=0, idle=0, tw=null, sw=0;
  const loop=n=>{ raf=0; if(M.dead||!M.on) return; const dt=Math.min(.04,(n-last)/1000||0); last=n;
    if(!M.hold){ M.yaw+=M.vy*dt; M.pitch+=M.vp*dt; const k=Math.exp(-dt*2.1); M.vy*=k; M.vp*=k; idle+=dt; const back=clamp(idle-.15,0,1); M.pitch+=(0-M.pitch)*(1-Math.exp(-dt*2.4*back)); if(!M.free&&!tw&&idle>.6){ const a0=Math.sin(sw*.9)*.34; sw+=dt; M.yaw+=Math.sin(sw*.9)*.34-a0; } }
    M.pitch=clamp(M.pitch,-.75,.75); if(M.inst) M.inst.turn(M.yaw,M.pitch); raf=requestAnimationFrame(loop); };
  M.start=()=>{ M.on=true; if(M.inst){ M.inst.resize(); M.inst.start(); } if(!raf){ last=performance.now(); raf=requestAnimationFrame(loop); } };
  M.stop=()=>{ M.on=false; if(raf) cancelAnimationFrame(raf); raf=0; if(M.inst) M.inst.stop(); };
  M.destroy=()=>{ M.dead=true; M.stop(); if(M.inst){ try{ M.inst.destroy(); }catch(_){} M.inst=null; } };
  M.ready=(async()=>{ try{ const i=await WK.mochi(host,o.opts||{}); if(M.dead){ i.destroy(); return null; } M.inst=i; i.resize(); i.turn(M.yaw,M.pitch); if(M.on){ i.start(); } return i; }catch(e){ console.warn('3D model: picture instead',e&&e.message); if(!M.dead) host.innerHTML=`<img src="${I}take-1.webp" alt="" style="position:absolute;left:8%;top:12%;width:84%">`; return null; } })();
  M.to=(y,ms)=>{ const f=M.yaw; tw={}; const t=tw; return WK.tween(ms,p=>{ if(tw===t) M.yaw=lerp(f,y,p); },x=>1-Math.pow(1-x,3.2)).then(()=>{ if(tw===t){ tw=null; idle=0; } }); };
  const K=.0105; let two=false, d0=0, z0=1, moved=false;
  WK.track(o.pad||host,{axis:o.axis||'x',over:true,slop:5,enabled:()=>!two,
    press:()=>{ moved=false; },
    start:()=>{ M.hold=true; M.free=true; tw=null; M.vy=M.vp=0; moved=true; M.y0=M.yaw; M.p0=M.pitch; if(o.onTurn) o.onTurn(); },
    move:s=>{ if(two) return; M.yaw=M.y0+s.dx*K; if(o.axis==='xy') M.pitch=clamp(M.p0+s.dy*K*.75,-.75,.75); },
    end:s=>{ M.hold=false; idle=0; if(!two&&!s.cancel){ M.vy=clamp(s.vx*K,-9,9); } }});
  (o.pad||host).addEventListener('click',()=>{ if(M.inst&&M.inst.poke) M.inst.poke(); idle=0; });
  if(o.zoom){ const el=o.pad||host, dist=e=>Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY), set=z=>{ M.z=z; if(M.inst) M.inst.zoom(z); };
    el.addEventListener('touchstart',e=>{ if(e.touches.length===2){ two=true; d0=dist(e); z0=M.z; M.hold=true; } },{passive:true});
    el.addEventListener('touchmove',e=>{ if(two&&e.touches.length>1){ e.preventDefault(); let z=z0*dist(e)/d0; if(z>2) z=2+(z-2)*.3; if(z<.8) z=.8-(.8-z)*.3; set(z); } },{passive:false});
    const up=e=>{ if(two&&e.touches.length<2){ M.hold=false; idle=0; WK.spring(M.z,clamp(M.z,.8,2),set,{response:.35}); setTimeout(()=>two=false,60); } };
    el.addEventListener('touchend',up); el.addEventListener('touchcancel',up);
    el.addEventListener('wheel',e=>{ e.preventDefault(); set(clamp(M.z*Math.exp(-e.deltaY*.0022),.8,2)); if(o.onTurn) o.onTurn(); },{passive:false}); }
  M.start(); return M;
}

/* ---- the chat ---- */
let cur=null;
WK.openAsset=({text,att,as}={})=>{
  let busy=false;
  const C=WK.chatPage({asset:true,auto:()=>'',onSend:t=>{ if(busy){ C.me(t); return; } if(C.shot) make(C.me(t)); else { C.me(t); takes(); } }}); C.pg.key='asTakes'; C.shot=null; cur=C;
  const {box,sc}=C; let st=null, card=null, pinned=null;
  /* keep a message near the top: a spacer under the last message gives it room */
  const sp=h('<div class="spcr"></div>'); box.appendChild(sp); C.tail=sp; box.style.minHeight='0';
  let pt=0; const roll=(t,ms,e)=>{ const id=++pt, f=sc.scrollTop; if(Math.abs(t-f)>1) WK.tween(ms,p=>{ if(id===pt) sc.scrollTop=f+(t-f)*p; },e); };
  sc.addEventListener('touchstart',()=>{ pt++; },{passive:true}); sc.addEventListener('wheel',()=>{ pt++; },{passive:true});
  C.pin=()=>{ if(!pinned){ const t=sc.scrollHeight-sc.clientHeight; if(t>sc.scrollTop) roll(t,320); return; }
    sp.style.height='0px'; const y=pinned.offsetTop-118, need=sc.clientHeight-(box.offsetHeight-y); if(box.offsetHeight-y<sc.clientHeight) sp.style.height=need+'px'; else sp.style.height='0px';
    const over=box.offsetHeight-y-sc.clientHeight; roll(over>2?y+over:y,420,WK.ease.io); };
  const ping=()=>{ if(nav.top()!==C.pg){ const t=WK.toast(`<img src="${I}mochi-ref.webp" alt=""><span>Mochi is ready in 3D.</span><b>View</b>`,{cls:'ft',ms:5200,top:60,action:()=>{ WK.closeAll(); nav.push(C.pg,{as:'push'}); }}); t.style.top='60px'; } };
  const takes=async()=>{ busy=true; C.pg.key='asTakes';
    const n=await C.say(`Here are 4 takes. Pick one to make it 3D.<div class="ac tk"><div class="tg">${TAKES.map((t,i)=>`<button type="button" class="tl ld" data-i="${i}" aria-label="Take ${i+1}"><img src="${I+t}.webp" alt=""><em>${WK.ic('check',14)}</em></button>`).join('')}</div><button type="button" class="btn w mk">Make it 3D</button></div>`,1300);
    const ac=$('.ac',n), tl=$$('.tl',n), mk=$('.mk',n); let sel=-1, used=false; C.down();
    WK.spring(0,1,p=>{ ac.style.transform=`scale(${.94+.06*p})`; },{response:.4,damping:.8}).done.then(()=>ac.style.transform='');
    tl.forEach((b,i)=>setTimeout(()=>{ b.classList.remove('ld'); const im=$('img',b); WK.spring(0,1,p=>{ im.style.transform=`scale(${.6+.4*p})`; im.style.opacity=clamp(p*1.6,0,1); },{response:.46,damping:.62}); if(i===3) busy=false; },420+i*330));
    const pick=i=>{ if(used||tl[i].classList.contains('ld')) return; const first=sel<0; sel=i; tl.forEach((b,k)=>{ b.classList.toggle('on',k===i); b.classList.toggle('dm',k!==i); }); WK.pop($('img',tl[i]),1.06);
      if(first) WK.spring(0,1,p=>{ ac.style.height=lerp(325,381,p)+'px'; mk.style.opacity=clamp(p*1.4-.3,0,1); mk.style.transform=`translateY(${(1-p)*14}px)`; if(!pinned) sc.scrollTop=sc.scrollHeight; },{response:.4,damping:.82}); mk.style.pointerEvents=i?'none':'auto'; mk.classList.toggle('dis',!!i); C.pg.key='asPicked'; WK.at('asPicked'); };
    tl.forEach((b,i)=>b.addEventListener('click',()=>pick(i)));
    mk.addEventListener('click',()=>{ if(used) return; used=true; mk.style.pointerEvents='none'; C.shot=I+TAKES[sel]+'.webp'; C.look=sel; WK.tween(200,p=>{ mk.style.opacity=1-p; }); WK.tween(180,q=>{ ac.style.height=lerp(381,325,q)+'px'; }).then(()=>C.pin());
      const b=h(`<div class="ub im"><i><img src="${sel?C.shot:I+'mochi-ref.webp'}" class="${sel?'':'full'}" alt=""></i>Make this one 3D</div>`); pinned=b; C.add(b,'me'); /* the picked take flies into the bubble */
      fly($('img',tl[sel]),$('i',b)); make(b); }); };
  const fly=(from,to)=>{ const a=WK.rect(from); const g=h(`<img src="${from.src}" alt="" style="position:absolute;z-index:4;left:0;top:0;width:${a.w}px;height:${a.h}px;pointer-events:none;transform-origin:0 0">`); C.pg.el.appendChild(g); to.style.visibility='hidden';
    WK.spring(0,1,p=>{ const b=WK.rect(to), x=lerp(a.x,b.x,p), y=lerp(a.y,b.y,p), k=lerp(1,b.w/a.w,p); g.style.transform=`translate(${x}px,${y-40*Math.sin(Math.PI*clamp(p,0,1))}px) scale(${k})`; },{response:.6,damping:.88}).done.then(()=>{ to.style.visibility=''; g.remove(); }); };
  const make=async(bub)=>{ busy=true; pinned=bub; C.pin(); C.pg.key='asMaking'; if(st){ st.destroy(); st=null; }
    await wait(560);
    const n=await C.say(`On it. About a minute. You can leave, I'll ping you when it's ready.<div class="ac mkg"><div class="mp"><img src="${C.shot}" alt=""><div class="sw2"></div><b>Making the 3D model…</b><div class="bar"><i style="width:0"></i></div><span>About 1 min</span></div></div>`,900);
    if(nav.top()===C.pg) WK.at('asMaking'); const ac=$('.ac',n), bar=$('.bar i',n); C.pin(); WK.spring(0,1,p=>{ ac.style.transform=`scale(${.94+.06*p})`; },{response:.4,damping:.8}).done.then(()=>ac.style.transform='');
    const t0=performance.now(), ms=6200; await wait(700);
    /* the model gets ready while the bar runs */
    const m3=h('<div class="m3"><div class="m3h"></div><em class="ch l">3D model</em><em class="ch r">Drag to turn</em></div>'); const s3=stage($('.m3h',m3),{axis:'x',yaw:-Math.PI*2,pad:m3,onTurn:()=>$('.ch.r',m3).classList.add('no'),opts:{look:C.look||0}}); s3.stop(); s3.ready.then(i=>{ if(i&&i.build) i.build(0); });
    await new Promise(r=>{ const f=()=>{ const t=clamp((performance.now()-t0)/ms,0,1); bar.style.width=(100*(1-Math.pow(1-t,1.5))).toFixed(1)+'%'; t<1?setTimeout(f,40):r(); }; f(); });
    await wait(260); ready(n,m3,s3); };
  const ready=async(old,m3,s3)=>{ await WK.tween(200,p=>{ old.style.opacity=1-p; }); old.remove();
    const n=h(`<div class="wm"><div class="av">${WK.CAT(28)}</div><div class="bd">Mochi is ready in 3D.<div class="ac rd3"><b>Mochi</b><span>3D character</span><button type="button" class="btn w vw">View</button></div><div class="sv">Saved to My assets. Type <b>@Mochi</b> in any chat to use it.</div></div></div>`); card=n; C.add(n);
    const ac=$('.ac',n); ac.insertBefore(m3,ac.firstChild); WK.spring(0,1,p=>{ ac.style.transform=`scale(${.95+.05*p})`; },{response:.5,damping:.76}).done.then(()=>ac.style.transform='');
    busy=false; C.pg.key='asReady'; C.pin(); if(nav.top()===C.pg) WK.at('asReady'); else { C.unseen=1; ping(); }
    st=s3; if(!C.gone&&nav.top()===C.pg) st.start();
    const mine=st; st.ready.then(i=>{ if(!i||!i.build) return; i.resize(); i.build(0); WK.tween(1700,p=>{ if(mine.inst) i.build(p); },WK.ease.io); mine.to(0,2300); });
    const open=()=>viewer(m3,mine,C); $('.vw',n).addEventListener('click',open); };
  C.pg.mount=()=>{ if(st){ st.start(); if(C.unseen){ C.unseen=0; const t=st; t.yaw=-Math.PI*2; t.to(0,2300); } } };
  C.pg.onShow=()=>{ WK.at(C.pg.key); if(st) st.start(); C.pin(); };
  C.pg.onHide=()=>{ if(st) st.stop(); };
  C.pg.onGone=()=>{ if(st) st.stop(); };
  C.cmp.ta.placeholder='Ask for a change…';
  const p=nav.push(C.pg,{as:as||'push'});
  setTimeout(()=>C.me(text),180); setTimeout(takes,700);
  return p;
};

/* ---- viewer: the same model grows out of the card ---- */
function viewer(from,card,C){
  const r=WK.rect(from), host0=$('.m3h',from); let m=null, gone=false;
  const pg=WK.page('asViewer',`<div class="vbg"></div><div class="vst"><div class="vmd"></div><img class="vrf" src="${I}mochi-ref.webp" alt=""><i class="vf t"></i><i class="vf b"></i></div>
   <div class="vui"><button type="button" class="rd" data-back style="left:16px;top:50px" aria-label="Back">${WK.ic('back',20)}</button><b class="vt">Mochi</b><button type="button" class="rd" style="left:337px;top:50px" aria-label="More">${WK.ic('more',20)}</button><div class="vh">Drag to turn · Pinch to zoom</div><div class="vn">Saved to My assets · type <b>@Mochi</b> in any chat</div><button type="button" class="btn w vd" data-back>Done</button></div>`,
   {as:'pop',cls:'vw3',custom(p,el){ const q=clamp(p,0,1.03), s=$('.vmd',el), k=lerp(r.h/560,1,q); $('.vbg',el).style.opacity=clamp(p*1.5,0,1); s.style.transform=`translate(${lerp(r.x+r.w/2-196.5,0,q)}px,${lerp(r.y+r.h/2-430,0,q)}px) scale(${k})`; $('.vui',el).style.opacity=clamp((p-.45)*2,0,1); host0.style.visibility=p>.002?'hidden':''; $$('.vf',el).forEach(f=>f.style.opacity=clamp((p-.7)*3.4,0,1)); }});
  const el=pg.el, md=$('.vmd',el), rf=$('.vrf',el), hint=$('.vh',el); pg.see=true;
  const sg=WK.seg(['3D model','Reference'],{x:74,y:100,w:244,h:44,cls:'vsg',change:i=>tab(i)}); $('.vui',el).appendChild(sg.el);
  let x=0, xa=null; const tab=i=>{ if(xa) xa.stop(); xa=WK.spring(x,i,q=>{ x=q; const c=clamp(q,0,1); md.style.opacity=1-c; if(!pg.see) md.style.transform=`scale(${1-.06*c})`; rf.style.opacity=c; rf.style.transform=`scale(${.94+.06*c})`; },{response:.36}); hint.style.opacity=i?0:1; md.style.pointerEvents=i?'none':''; if(m) m.hold=!!i; };
  m=stage(md,{axis:'xy',zoom:true,yaw:card.yaw,free:true,pad:$('.vst',el),onTurn:()=>{ hint.style.opacity=0; },opts:{look:C.look||0,big:true}}); m.pitch=card.pitch;
  pg.mount=()=>{ if(m.inst) m.inst.resize(); };
  pg.onShow=()=>{ pg.see=false; m.start(); if(m.inst) m.inst.resize(); };
  pg.onHide=()=>{ pg.see=true; };
  pg.leaving=()=>{ pg.see=true; tab(0); card.yaw=m.yaw; card.pitch=0; const z=m.z; if(Math.abs(z-1)>.01) WK.spring(z,1,q=>{ m.z=q; if(m.inst) m.inst.zoom(q); },{response:.3}); };
  pg.onGone=()=>{ gone=true; host0.style.visibility=''; m.destroy(); };
  if(WK._v3) return; WK._v3=1; Promise.race([m.ready,wait(700)]).then(()=>{ WK._v3=0; m.yaw=card.yaw; m.pitch=card.pitch; nav.push(pg,{spring:{response:.5,damping:.9}}); });
}
})();
