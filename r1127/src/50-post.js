/* Create · Post: games, media, share a game, editors, publish */
(()=>{
const WK=window.WK, {h,$,$$,clamp,lerp,esc,wait}=WK, nav=WK.nav, I=WK.I, G=WK.GAMES, V='r1127/vid/', app=$('#app');
const MEDIA=[['m1'],['m2','0:15','dark'],['m3'],['m4'],['m5'],['m6','2:05'],['m7','0:33'],['deep'],['m1'],['m10'],['m11','0:27'],['m4']];
const img=k=>k==='deep'?I+'c-deep.webp':I+'c-'+k+'.webp';

/* ---------- Games + Media panes ---------- */
WK.postPanes=(p1,p2,tray,pg)=>{
  const gc=(id,x,y)=>`<button type="button" class="gcell tap" data-g="${id}" style="left:${x}px;top:${y}px"><div class="im"><img class="cv" src="${G[id].cover}" alt=""></div><p>${G[id].name}</p></button>`;
  p1.innerHTML=`<div class="scroll pgrid"><div class="in" style="height:760px"><div class="abs" style="left:16px;top:12px;font-size:13px;line-height:20px;color:rgba(255,255,255,.6);white-space:nowrap">Post the game itself, or a video or pictures of it.</div><b class="abs" style="left:16px;top:48px;font-weight:600">My games</b>${gc('dark',16,80)}${gc('deep',138,80)}<b class="abs" style="left:16px;top:282px;font-weight:600">Played</b>${gc('sling',16,314)}${gc('neon',138,314)}${gc('candy',260,314)}${gc('fire',16,498)}</div></div>`;
  p1.addEventListener('click',e=>{ const b=e.target.closest('[data-g]'); if(b) WK.shareGame(b.dataset.g,$('.im',b)); });
  p2.innerHTML=`<button type="button" class="abs tap rec" style="left:16px;top:166px;font-weight:600;display:flex;align-items:center;gap:4px;line-height:23px">Recents ${WK.ic('down',14)}</button><div class="scroll" style="left:0;top:196px;width:393px;height:656px"><div style="position:relative;height:800px">${MEDIA.map((m,i)=>`<button type="button" class="mcell${m[1]?' v':''}" data-i="${i}" style="left:${[16,138,260][i%3]}px;top:${8+Math.floor(i/3)*161}px"><img class="cv" src="${img(m[0])}" alt="">${m[1]?`<span class="du">${m[1]}</span>`:'<span class="rg"></span>'}</button>`).join('')}</div></div>`;
  const cells=$$('.mcell',p2); let sel=[];
  tray.innerHTML=`<div class="hscroll"><div></div></div><button type="button" class="abs btn w nx" style="left:267px;top:19px;width:110px;height:51px;font-size:15px">Next</button>`;
  const trow=$('.hscroll>div',tray); let ty=1, ta=null, want=1; const tset=q=>{ ty=q; tray.style.transform=`translateY(${q*134}px)`; }; tset(1);
  const show=on=>{ const to=on?0:1; if(to===want) return; want=to; if(ta) ta.stop(); ta=WK.spring(ty,to,tset,{response:.36,damping:.86}); };
  const draw=()=>{ cells.forEach((c,i)=>{ const k=sel.indexOf(i); c.classList.toggle('sel',k>=0); c.classList.toggle('dim',sel.length>0&&k<0&&!!MEDIA[i][1]); const r=$('.rg',c); if(r) r.textContent=k>=0?k+1:''; });
    trow.innerHTML=sel.map(i=>`<img src="${img(MEDIA[i][0])}" data-i="${i}" alt="">`).join(''); $('.nx',tray).textContent=`Next (${sel.length})`; show(sel.length>0&&cur===2); if(cur===2) pg.key=sel.length?'postPhotos':'postMedia'; if(nav.top()===pg) WK.at(pg.key); };
  let cur=0;
  cells.forEach((c,i)=>c.addEventListener('click',()=>{ const m=MEDIA[i]; if(m[1]){ if(sel.length){ WK.tween(260,t=>{ c.style.transform=`translateX(${Math.sin(t*Math.PI*4)*5*(1-t)}px)`; }); return; } WK.editVideo(m,c); return; }
    const k=sel.indexOf(i); if(k>=0) sel.splice(k,1); else if(sel.length<9) sel.push(i); draw(); const n=sel.indexOf(i); if(n>=0){ WK.pop($('.rg',c),1.3); const t=trow.children[n]; if(t) WK.spring(0,1,p=>{ t.style.transform=`scale(${p})`; },{response:.34,damping:.7}).done.then(()=>t.style.transform=''); } }));
  trow.addEventListener('click',e=>{ const b=e.target.closest('[data-i]'); if(!b) return; sel.splice(sel.indexOf(+b.dataset.i),1); draw(); });
  $('.nx',tray).addEventListener('click',()=>{ if(sel.length) WK.editPhotos(sel.map(i=>img(MEDIA[i][0]))); });
  return {at(p){ const k=clamp(p-1,0,1); if(sel.length){ if(ta){ ta.stop(); ta=null; } want=k>.5?0:1; tset(1-k); } },cur(i){ cur=i; show(sel.length>0&&i===2); },clear(){ sel=[]; draw(); }};
};

/* ---------- share a game: Game | Video | Pictures ---------- */
const made={dark:{v:1,p:1},deep:{v:0,p:0}};
WK.madeReset=()=>{ made.dark={v:1,p:1}; made.deep={v:0,p:0}; delete made.sling; delete made.neon; delete made.candy; delete made.fire; };
WK.shareGame=(id,from,o={})=>{
  const g=G[id], M=made[id]=made[id]||{v:0,p:0};
  const pg=WK.page('shGame',`<div class="panes"><div class="pane"></div><div class="pane"></div><div class="pane"></div></div><button type="button" class="rd" data-back style="left:16px;top:50px" aria-label="Back">${WK.ic('back',20)}</button><div class="ttl" style="top:57px;font-size:17px;line-height:26px;font-weight:600">Share ${g.name}</div><button type="button" class="abs btn w nx" style="left:16px;top:764px;width:361px;height:52px;font-size:16px">Next</button>`);
  const el=pg.el, pn=$$('.pane',el), nx=$('.nx',el);
  const blur=(inner)=>`<div class="pv bl"><img src="${G.fire.cover}" alt="">${inner}</div>`;
  pn[0].innerHTML=`<div class="pv gm">${WK.motion(id)}<div class="abs" style="left:0;right:0;bottom:0;height:220px;background:linear-gradient(transparent,rgba(0,0,0,.85))"></div><b class="abs" style="left:20px;top:366px;font-size:22px;line-height:33px;font-weight:600">${g.name}</b><button type="button" class="abs btn w pl" style="left:20px;top:416px;width:230px;height:44px;font-size:15px">${WK.ic('play',16)}Play</button></div><div class="cap13" style="top:660px">Post the game itself. Viewers tap to play it.</div>`;
  const mk=$('.pl',pn[0]); mk.addEventListener('click',()=>peek(id,$('.gm',pn[0])));
  /* video */
  const vEmpty=()=>{ pn[1].innerHTML=blur(`<div class="mid" style="top:140px">${'<div style="display:grid;place-items:center">'+WK.CAT(48)+'</div>'}</div><div class="mid" style="top:196px;font-size:16px;line-height:24px;font-weight:600">No video yet</div><div class="mid" style="top:230px;left:34px;right:34px;font-size:13px;line-height:20px;color:rgba(255,255,255,.7)">Wana plays your game and records the best parts.</div><button type="button" class="abs btn w mkv" style="left:51px;top:296px;width:168px;height:47px;font-size:15px;z-index:1">${WK.ic('sparkle',18)}Make a video</button>`); $('.mkv',pn[1]).addEventListener('click',()=>making(1)); };
  const vDone=anim=>{ pn[1].innerHTML=`<div class="pv">${WK.motion(id)}<div class="tagb" style="left:12px;top:12px">${WK.ic('play',9)}Trailer · 0:15</div><button type="button" class="rmk tap" style="right:12px;top:436px">${WK.ic('sparkle',16)}Remake</button></div><div class="cap13" style="top:660px">The game's own trailer.</div>`; $('.rmk',pn[1]).addEventListener('click',()=>making(1)); if(anim) pop($('.pv',pn[1])); };
  /* pictures */
  const pics=()=>g.vid?[1,2,3].map(i=>V+g.vid+'-p'+i+'.webp'):[g.cover,g.cover,g.cover];
  const pEmpty=()=>{ pn[2].innerHTML=blur(`<div class="mid" style="top:140px"><div style="display:grid;place-items:center">${WK.CAT(48)}</div></div><div class="mid" style="top:196px;font-size:16px;line-height:24px;font-weight:600">No pictures yet</div><div class="mid" style="top:230px;left:40px;right:40px;font-size:13px;line-height:20px;color:rgba(255,255,255,.7)">Wana plays your game and picks 3 great moments.</div><button type="button" class="abs btn w mkp" style="left:48px;top:296px;width:174px;height:47px;font-size:15px;z-index:1">${WK.ic('sparkle',18)}Make pictures</button>`); $('.mkp',pn[2]).addEventListener('click',()=>making(2)); };
  const pDone=anim=>{ pn[2].innerHTML=`<div class="pics"><div class="tr">${pics().map((s,i)=>`<div><img class="cv" src="${s}" alt="" style="${g.vid?'':`object-position:${[20,50,80][i]}% 50%`}"><div class="tagb" style="left:12px;top:12px;height:25px">${i+1}/3</div><button type="button" class="rmk tap" style="right:12px;bottom:12px">${WK.ic('sparkle',16)}Remake</button></div>`).join('')}</div></div><div class="pdots b" style="top:624px"><i class="on"></i><i></i><i></i></div><div class="cap13" style="top:648px">Wana made 3 pictures from the game.</div>`;
    const tr=$('.tr',pn[2]), its=[...tr.children], ds=$$('.pdots i',pn[2]);
    WK.pager($('.pics',pn[2]),tr,{n:3,w:260,edge:false,on:p=>{ its.forEach((e,i)=>{ e.style.opacity=lerp(1,.5,clamp(Math.abs(i-p),0,1)); }); ds.forEach((d,i)=>d.classList.toggle('on',i===Math.round(clamp(p,0,2)))); },can:s=>!(s.x0<34&&s.dir==='right')});
    $$('.rmk',pn[2]).forEach(b=>b.addEventListener('click',()=>making(2))); if(anim) its.forEach((e,i)=>setTimeout(()=>pop(e),i*90)); };
  const pop=e=>WK.spring(0,1,p=>{ e.style.transform=`scale(${.9+.1*p})`; },{response:.45,damping:.65}).done.then(()=>e.style.transform='');
  const busy={1:0,2:0};
  const making=async k=>{ if(busy[k]) return; busy[k]=1; M[k===1?'v':'p']=0; const pane=pn[k]; 
    pane.innerHTML=blur(`<div class="mid" style="top:171px"><div style="display:grid;place-items:center">${WK.CAT(48)}</div></div><div class="mid" style="top:258px;font-size:16px;line-height:24px;font-weight:600">${k===1?'Making a trailer…':'Making pictures…'}</div><div class="bar abs" style="left:55px;top:298px;width:160px;z-index:1;background:rgba(255,255,255,.15)"><i style="width:0"></i></div><div class="mid" style="top:316px;font-size:13px;line-height:20px;color:rgba(255,255,255,.7)">About 20s</div>`)+(k===1?'<div class="cap13" style="top:660px">Wana is playing your game and recording the best parts.</div>':'');
    const bar=$('.bar i',pane), cat=$('.cat',pane), lab=$$('.mid',pane)[2], T=4600, t0=performance.now(); state();
    if(k===1&&g.vid){ const v=h(WK.vid(g.vid,'cv')); v.style.cssText='position:absolute;inset:0;opacity:.0;filter:blur(14px) brightness(.7);transition:opacity 1s'; $('.pv',pane).insertBefore(v,$('.pv',pane).children[1]); setTimeout(()=>v.style.opacity=.9,400); }
    await new Promise(r=>{ const f=()=>{ const t=clamp((performance.now()-t0)/T,0,1); bar.style.width=(100*(1-Math.pow(1-t,1.4)))+'%'; cat.style.transform=`translateY(${-Math.abs(Math.sin(t*22))*7}px)`; lab.textContent='About '+Math.max(1,Math.round(20*(1-t)))+'s'; t<1?setTimeout(f,32):r(); }; f(); });
    M[k===1?'v':'p']=1; busy[k]=0; if(k===1) vDone(1); else pDone(1); state(); WK.playVideos(); };
  const keys=()=>['shGame',busy[1]?'shMaking':M.v?'shVideo':'shVideoE',M.p?'shPics':'shPicE'];
  const ok=i=>i===0||(i===1?M.v:M.p);
  const state=()=>{ nx.disabled=!ok(pager?pager.i:0); pg.key=keys()[pager?pager.i:0]; if(nav.top()===pg) WK.at(pg.key); };
  let pager=null;
  M.v?vDone():vEmpty(); M.p?pDone():pEmpty();
  const seg=WK.seg(['Game','Video','Pictures'],{x:16,y:104,w:361,h:44,linked:true,change:k=>pager.go(k),drag:q=>pager.set(q)}); el.appendChild(seg.el);
  pager=WK.pager(el,$('.panes',el),{n:3,i:o.i||0,on:p=>seg.set(clamp(p,0,2)),can:s=>!s.target.closest('.seg,.pics')&&!(s.x0<34&&s.dir==='right'),change:()=>state()});
  pg.onShow=state; state();
  nx.addEventListener('click',()=>{ const i=pager.i; WK.publishPost({game:id,lock:true,media:i===0?{t:'game',html:WK.motion(id)}:i===1?{t:'video',html:WK.motion(id)}:{t:'pics',list:pics()}}); });
  nav.push(pg,{as:o.as||'push'});
};
/* full-screen look at a game */
function peek(id,from){ const r=WK.rect(from), g=G[id]; const pg=WK.page('p10',`<div class="gv" style="border-radius:0">${WK.motion(id)}</div><button type="button" class="rd" data-back style="left:16px;top:56px;background:rgba(20,14,16,.4)" aria-label="Close">${WK.ic('close',18)}</button><div class="pill pt">${g.name}</div>`,{custom(p,t){ const v=$('.gv',t), q=clamp(p,0,1.02); t.style.background=`rgba(20,14,16,${clamp(p*1.6,0,1)})`; v.style.cssText=`left:${lerp(r.x,0,q)}px;top:${lerp(r.y,0,q)}px;width:${lerp(r.w,393,q)}px;height:${lerp(r.h,852,q)}px;border-radius:${lerp(20,p>=1?0:44,clamp(q,0,1))}px`; $('.rd',t).style.opacity=$('.pt',t).style.opacity=clamp((p-.6)*2.5,0,1); from.style.visibility=p>.001&&p<.999?'hidden':''; }});
  pg.see=true; pg.onShow=()=>{ pg.see=false; }; pg.onGone=()=>from.style.visibility=''; nav.push(pg,{as:'pop',spring:{response:.46,damping:.92}}); }

/* ---------- text on media ---------- */
const COLORS=['#ffffff','#FEDE66','#9FDCCE','#FF8DB6','#C0F000','#140E10'];
const STY=['Classic','Bold','Pixel','Bubble'];
function textEditor(T,done){ // T={t,f,c}
  const pg=WK.page('edText',`<div class="abs" style="inset:0;background:rgba(20,14,16,.55)"></div><button type="button" class="abs btn dn" style="left:318px;top:54px;width:67px;height:40px;font-size:16px">Done</button>
   <textarea class="abs ta" rows="1" maxlength="80" style="left:37px;width:320px;top:250px;text-align:center;font-size:28px;line-height:42px;overflow:hidden;height:42px"></textarea>
   <div class="hscroll abs st" style="left:0;width:393px;bottom:calc(var(--kb,0px) + 14px);height:42px"><div style="display:flex;align-items:center;gap:8px;padding:2px 12px;width:max-content"><button type="button" class="cl tap" style="width:32px;height:32px;border-radius:16px;box-sizing:border-box;border:2px solid #fff;margin:0 0 0 4px;background:conic-gradient(#ff5a5a,#ffd84d,#59d98c,#66d4ff,#b78cff,#ff5a5a)"></button>${STY.map(s=>`<button type="button" class="sty">${s}</button>`).join('')}</div></div>
   <div class="abs pal" style="left:16px;bottom:calc(var(--kb,0px) + 66px);display:none;gap:10px">${COLORS.map(c=>`<button type="button" class="tap" data-c="${c}" style="width:28px;height:28px;border-radius:14px;box-sizing:border-box;border:2px solid #fff;background:${c}"></button>`).join('')}</div>`,{as:'fade',see:true,cls:'clear'});
  const el=pg.el, ta=$('.ta',el), st=$$('.sty',el), pal=$('.pal',el); el.style.background='transparent'; ta.value=T.t||'';
  const look=()=>{ ta.className='abs ta f-'+T.f.toLowerCase(); ta.style.color=T.c; st.forEach(b=>b.classList.toggle('on',b.textContent===T.f)); fit(); };
  const fit=()=>{ ta.style.height='42px'; const H=ta.scrollHeight; ta.style.height=H+'px'; ta.style.top=(300-H/2)+'px'; };
  ta.addEventListener('input',fit); let au=null;
  st.forEach(b=>{ b.addEventListener('pointerdown',e=>e.preventDefault()); b.addEventListener('click',()=>{ T.f=b.textContent; look(); }); }); $('.cl',el).addEventListener('pointerdown',e=>e.preventDefault()); $('.cl',el).addEventListener('click',()=>{ const on=pal.style.display==='none'; pal.style.display=on?'flex':'none'; if(on) [...pal.children].forEach((c,i)=>WK.spring(0,1,p=>{ c.style.transform=`translateY(${(1-p)*14}px) scale(${p})`; },{response:.26+i*.04,damping:.7})); });
  pal.addEventListener('pointerdown',e=>e.preventDefault()); pal.addEventListener('click',e=>{ const b=e.target.closest('[data-c]'); if(b){ T.c=b.dataset.c; look(); WK.pop(b,1.3); } });
  let fin=false; const finish=()=>{ if(fin) return; fin=true; if(au) au.stop(); T.t=ta.value.trim(); nav.pop(); done(T); };
  WK.kb.bind(ta,{ret:'return'}); $('.dn',el).addEventListener('click',finish); el.addEventListener('click',e=>{ if(e.target===el||e.target===el.firstElementChild) finish(); });
  pg.onBack=()=>{ finish(); return false; };
  app.classList.add('te'); pg.leaving=pg.onGone=()=>app.classList.remove('te');
  look(); nav.push(pg,{as:'fade'}); setTimeout(()=>{ ta.focus(); if(!ta.value) au=WK.autotype(ta,'Can you beat my score?',{delay:420}); },120);
}
/* text that can be dragged */
function textLayer(host,T,edit){ let n=$('.tx',host); if(!T.t){ if(n) n.remove(); return; }
  if(!n){ n=h('<div class="tx"></div>'); host.appendChild(n); T.x=null; let x0,y0; const bin=h('<div class="abs" style="left:50%;bottom:26px;width:44px;height:44px;margin-left:-22px;border-radius:22px;background:rgba(0,0,0,.5);display:none;place-items:center;z-index:4"></div>'); bin.innerHTML=WK.ic('del',20); host.appendChild(bin);
    WK.track(n,{axis:'xy',over:true,slop:4,start:()=>{ x0=T.x; y0=T.y; n.classList.add('sel'); bin.style.display='grid'; },move:s=>{ T.x=clamp(x0+s.dx,-n.offsetWidth*.4,host.clientWidth-n.offsetWidth*.6); T.y=clamp(y0+s.dy,10,host.clientHeight-n.offsetHeight-6); const cx=T.x+n.offsetWidth/2; if(Math.abs(cx-host.clientWidth/2)<7) T.x=(host.clientWidth-n.offsetWidth)/2; const del=T.y+n.offsetHeight>host.clientHeight-62&&Math.abs(cx-host.clientWidth/2)<70; bin.style.background=del?'#ff4837':'rgba(0,0,0,.5)'; bin.style.transform=del?'scale(1.15)':''; n.style.opacity=del?.5:1; n._del=del; put(); },end:()=>{ bin.style.display='none'; n.style.opacity=1; if(n._del){ n._del=false; T.t=''; n.remove(); bin.remove(); } }});
    n.addEventListener('click',e=>{ e.stopPropagation(); if(e.target.closest('u')){ T.t=''; n.remove(); bin.remove(); return; } if(n.classList.contains('sel')) edit(); else n.classList.add('sel'); }); }
  const put=()=>{ n.style.transform=`translate(${T.x}px,${T.y}px)`; };
  n.className='tx sel f-'+T.f.toLowerCase(); n.style.color=T.c; n.innerHTML=esc(T.t)+`<u>${WK.ic('close',10)}</u>`;
  if(T.x==null){ T.x=(host.clientWidth-n.offsetWidth)/2; T.y=326; } put(); return n; }
/* sound sheet */
function soundSheet(M,done){
  const s=WK.sheet(`<b class="abs" style="left:16px;top:34px;font-weight:500;line-height:23px">Video sound</b><button type="button" class="sw ${M.vs?'on':''}" style="left:331px;top:31px"><i></i></button>
   <div class="srch" style="top:76px">${WK.ic('search',18)}<input class="ph" placeholder="Search sounds"></div><div class="abs" style="left:16px;top:134px;display:flex;gap:8px"><button type="button" class="chp on">For you</button><button type="button" class="chp">Saved</button></div>
   <div class="scroll" style="left:0;top:182px;width:393px;bottom:0"><div style="padding:2px 16px 60px;min-height:380px">${WK.SONGS.map((x,i)=>`<button type="button" class="snd-r" data-i="${i}"><span class="ar" style="background:linear-gradient(135deg,${x.g})">${WK.ic('sound',20)}<span class="eq"><i></i><i></i><i></i></span></span><span style="flex:1"><b>${x.n}</b><span>${x.by} · ${x.d}</span></span><span class="ck">${WK.ic('check',11)}</span></button>`).join('')}</div></div>`,{h:560,dim:.35,key:'edSound',onClose:()=>done()});
  const rows=$$('.snd-r',s.el), sw=$('.sw',s.el), inp=$('input',s.el), ch=$$('.chp',s.el); const saved=[0,4];
  const draw=()=>rows.forEach((r,i)=>r.classList.toggle('on',M.song===i)); draw();
  rows.forEach((r,i)=>r.addEventListener('click',()=>{ if(M.song===i){ M.song=-1; WK.music.stop(); } else { M.song=i; WK.music.play(i); } draw(); }));
  sw.addEventListener('click',()=>{ M.vs=!M.vs; sw.classList.toggle('on',M.vs); });
  const filt=()=>{ const q=inp.value.trim().toLowerCase(), sv=ch[1].classList.contains('on'); rows.forEach((r,i)=>r.style.display=(!sv||saved.includes(i))&&(!q||WK.SONGS[i].n.toLowerCase().includes(q)||WK.SONGS[i].by.toLowerCase().includes(q))?'':'none'); };
  inp.addEventListener('input',filt); ch.forEach(c=>c.addEventListener('click',()=>{ ch.forEach(x=>x.classList.toggle('on',x===c)); filt(); })); WK.kb.bind(inp,{ret:'search',onReturn:()=>WK.kb.hide()});
}
const tool=(y,ic,t,k)=>`<button type="button" class="tool tap" data-t="${k}" style="top:${y}px"><em>${WK.ic(ic,22)}</em>${t}</button>`;

/* ---------- video editor ---------- */
WK.editVideo=(m,from,o={})=>{
  const gid=m[2]||null, g=gid?G[gid]:null, vid=g?g.vid:null, dur=vid?g.dur:(+m[1].split(':')[0])*60+ +m[1].split(':')[1], src=img(m[0]); const r=from?WK.rect(from):{x:138,y:204,w:117,h:156};
  const M={vs:true,song:-1,a:0,b:dur,dur,vid,src,text:{t:'',f:'Classic',c:'#ffffff'}};
  const pg=WK.page('edVideo',`<div class="ed" style="height:690px">${vid?WK.vid(vid,'cv'):`<img class="cv kbn" src="${src}" alt="">`}<div class="big">${WK.ic('play',26)}</div></div>
   <div class="ui"><button type="button" class="rd" data-back style="left:20px;top:64px;background:rgba(0,0,0,.35)" aria-label="Back">${WK.ic('back',20)}</button><div class="songp" style="display:none"></div>${tool(72,'sound','Sound','s')}${tool(153,'text','Text','t')}${tool(234,'trim','Trim','r')}<div class="prg"><i></i></div><button type="button" class="abs btn w nx" style="left:16px;top:764px;width:361px;height:52px;font-size:16px">Next</button></div>`,
   {custom(p,t){ const e=$('.ed',t), q=clamp(p,0,1.02); t.style.background=`rgba(20,14,16,${clamp(p*1.5,0,1)})`; e.style.left=lerp(r.x,8,q)+'px'; e.style.top=lerp(r.y,50,q)+'px'; e.style.width=lerp(r.w,377,q)+'px'; e.style.height=lerp(r.h,690,q)+'px'; e.style.borderRadius=lerp(12,32,clamp(q,0,1))+'px'; $('.ui',t).style.opacity=clamp((p-.65)*2.9,0,1); if(from) from.style.visibility=p>.001&&p<.999?'hidden':''; }});
  const el=pg.el, ed=$('.ed',el), v=$('video',ed), big=$('.big',ed), prg=$('.prg',el), bar=$('i',prg), song=$('.songp',el); pg.see=true;
  let held=false, t0=performance.now();
  const now=()=>v?v.currentTime:((performance.now()-t0)/1000)%dur;
  const tick=()=>{ if(!el.isConnected) return; if(v&&!scrub){ if(v.currentTime>M.b-.04||v.currentTime<M.a-.25) v.currentTime=M.a; } bar.style.width=clamp((now()-M.a)/(M.b-M.a)*100,0,100)+'%'; requestAnimationFrame(tick); };
  let scrub=false; pg.onShow=()=>{ pg.see=false; requestAnimationFrame(tick); WK.at(pg.key); if(v&&!held) WK.play(v); };
  pg.onHide=()=>{ pg.see=nav.top()!==pg?pg.see:true; };
  pg.leaving=()=>{ WK.music.stop(); }; pg.onGone=()=>{ if(from) from.style.visibility=''; };
  ed.addEventListener('click',e=>{ const n=$('.tx',ed); if(n&&n.classList.contains('sel')&&!e.target.closest('.tx')){ n.classList.remove('sel'); return; } if(!v) return; held=!held; if(held){ v.dataset.hold='1'; v.pause(); } else { delete v.dataset.hold; WK.play(v); } big.classList.toggle('on',held); });
  WK.track(prg,{axis:'xy',over:true,slop:1,press:s=>{ scrub=true; prg.classList.add('on'); seek(s); },move:seek,release:()=>{ scrub=false; prg.classList.remove('on'); }}); function seek(s){ if(v) v.currentTime=M.a+clamp((s.x-24)/345,0,.99)*(M.b-M.a); }
  const drawSong=()=>{ song.style.display=M.song>=0?'':'none'; if(M.song>=0) song.innerHTML=WK.ic('sound',14)+WK.SONGS[M.song].n; };
  const doText=()=>{ const n=$('.tx',ed); if(n) n.style.visibility='hidden'; textEditor(M.text,()=>{ const k=textLayer(ed,M.text,doText); if(k){ k.style.visibility=''; pg.key='edVideo2'; WK.at('edVideo2'); } }); };
  el.addEventListener('click',e=>{ const b=e.target.closest('[data-t]'); if(!b) return; if(b.dataset.t==='s') soundSheet(M,drawSong); else if(b.dataset.t==='t') doText(); else trim(M,v,pg); });
  $('.nx',el).addEventListener('click',()=>{ const n=$('.tx',ed); if(n) n.classList.remove('sel'); WK.publishPost({game:gid,M,media:{t:'video',html:vid?WK.vid(vid,'cv'):`<img class="cv kbn" src="${src}" alt="">`,text:M.text}}); });
  nav.push(pg,{as:o.as||'pop',spring:{response:.46,damping:.92}});
};
/* ---------- trim ---------- */
function trim(M,v0,under){
  const d=M.dur, X0=16, XW=361, MIN=Math.min(3,d*.2); let a=M.a, b=M.b, play=true, t=a;
  const stripBg=M.vid?`background-image:url(${V+M.vid}-strip.webp)`:`background-image:url(${M.src});background-size:100px 56px`;
  const pg=WK.page('edTrim',`<button type="button" class="rd" data-back style="left:16px;top:50px;z-index:3" aria-label="Close">${WK.ic('close',18)}</button><div class="ttl" style="top:58px;font-size:16px;line-height:24px;font-weight:600">Trim</div>
   <div class="abs pv0" style="left:76px;top:110px;width:241px;height:428px;border-radius:20px;overflow:hidden;background:#000">${M.vid?WK.vid(M.vid,'cv'):`<img class="cv" src="${M.src}" alt="">`}<div class="big on" style="width:56px;height:56px;margin:-28px;border-radius:28px">${WK.ic('play',24)}</div></div>
   <div class="tr"><div class="strip" style="${stripBg}"></div><div class="abs dl" style="top:640px;left:16px;height:56px;background:rgba(20,13,15,.65)"></div><div class="abs dr" style="top:640px;height:56px;background:rgba(20,13,15,.65)"></div>
   <div class="abs bx" style="top:640px;height:56px;box-sizing:border-box;border:3px solid #fff;border-left-width:12px;border-right-width:12px;border-radius:10px"><i class="abs" style="left:-7px;top:16px;width:2px;height:18px;border-radius:1px;background:#140d0f"></i><i class="abs" style="right:-7px;top:16px;width:2px;height:18px;border-radius:1px;background:#140d0f"></i></div>
   <div class="abs ha" style="top:628px;width:44px;height:80px;margin-left:-28px"></div><div class="abs hb2" style="top:628px;width:44px;height:80px;margin-left:-16px"></div>
   <div class="abs ph0" style="top:636px;width:2px;height:64px;border-radius:1px;background:#fff;box-shadow:0 0 4px rgba(0,0,0,.6)"></div><div class="abs tb" style="top:610px;width:42px;height:22px;margin-left:-20px;border-radius:8px;background:#fff;color:#140d0f;font-size:12px;line-height:22px;font-weight:500;text-align:center"></div>
   <span class="abs la" style="top:700px;width:50px;margin-left:-25px;text-align:center;font-size:12px;line-height:18px"></span><span class="abs lb" style="top:700px;width:50px;margin-left:-25px;text-align:center;font-size:12px;line-height:18px"></span></div>
   <button type="button" class="abs btn w dn" style="left:16px;top:764px;width:361px;height:52px;font-size:16px">Done</button>`,
   {custom(p,tp){ const e=$('.pv0',tp), q=clamp(p,0,1.02); tp.style.background=`rgba(20,14,16,${clamp(p*1.4,0,1)})`; e.style.left=lerp(8,76,q)+'px'; e.style.top=lerp(50,110,q)+'px'; e.style.width=lerp(377,241,q)+'px'; e.style.height=lerp(690,428,q)+'px'; e.style.borderRadius=lerp(32,20,clamp(q,0,1))+'px'; const o=clamp((p-.35)*1.6,0,1); ['.tr','.dn','.ttl','.rd'].forEach(x=>$(x,tp).style.opacity=o); $('.tr',tp).style.transform=`translateY(${(1-p)*40}px)`; }});
  const el=pg.el, v=$('video',el), big=$('.big',el), q=s=>$(s,el), px=s=>X0+s/d*XW; pg.see=true;
  if(v){ v.addEventListener('loadedmetadata',()=>{ v.currentTime=v0?v0.currentTime:a; },{once:true}); }
  const draw=()=>{ const A=px(a), B=px(b); q('.dl').style.width=(A-X0)+'px'; q('.dr').style.left=B+'px'; q('.dr').style.width=(X0+XW-B)+'px'; q('.bx').style.left=A+'px'; q('.bx').style.width=(B-A)+'px'; q('.ha').style.left=A+'px'; q('.hb2').style.left=B+'px'; q('.la').style.left=clamp(A,30,363)+'px'; q('.lb').style.left=clamp(B,30,363)+'px'; q('.la').textContent=WK.fmt(a); q('.lb').textContent=WK.fmt(b); };
  const head=()=>{ const P=clamp(px(t),px(a)+12,px(b)-12); q('.ph0').style.left=(P-1)+'px'; q('.tb').style.left=(P-1)+'px'; q('.tb').textContent=WK.fmt(t); };
  let drag=false, last=performance.now(); const tick=n=>{ if(!el.isConnected) return; const dt=(n-last)/1000; last=n; if(!drag){ if(v){ t=v.currentTime; if(t>b-.03||t<a-.3){ t=a; v.currentTime=a; } } else if(play){ t+=dt; if(t>b||t<a) t=a; } } head(); requestAnimationFrame(tick); };
  const seek=x=>{ t=x; if(v){ v.currentTime=x; } };
  const setPlay=on=>{ play=on; big.classList.toggle('on',!on); if(v){ if(on){ delete v.dataset.hold; WK.play(v); } else { v.dataset.hold='1'; v.pause(); } } };
  setPlay(true); draw(); head();
  let z0=0, was=true; const hd=(sel,fn)=>WK.track(q(sel),{axis:'xy',over:true,slop:2,press:()=>{ drag=true; was=play; setPlay(false); z0=sel==='.ha'?a:b; },move:s=>{ fn(z0+s.dx/XW*d); draw(); },release:()=>{ drag=false; if(was) setPlay(true); }});
  hd('.ha',x=>{ a=clamp(x,0,b-MIN); seek(a); }); hd('.hb2',x=>{ b=clamp(x,a+MIN,d); seek(Math.max(a,b-.05)); });
  WK.track(q('.strip'),{axis:'xy',over:true,slop:1,press:s=>{ drag=true; was=play; setPlay(false); seek(clamp((s.x-X0)/XW*d,a,b-.05)); },move:s=>seek(clamp((s.x-X0)/XW*d,a,b-.05)),release:()=>{ drag=false; if(was) setPlay(true); }});
  q('.bx').style.pointerEvents='none'; ['.dl','.dr','.ph0','.tb'].forEach(x=>q(x).style.pointerEvents='none');
  q('.pv0').addEventListener('click',()=>setPlay(!play));
  pg.onShow=()=>{ pg.see=false; last=performance.now(); requestAnimationFrame(tick); if(v&&play) WK.play(v); }; pg.leaving=()=>{ if(v0&&v) v0.currentTime=clamp(v.currentTime,M.a,M.b); };
  q('.dn').addEventListener('click',()=>{ M.a=a; M.b=b; nav.pop(); });
  nav.push(pg,{as:'pop',spring:{response:.46,damping:.95}});
}

/* ---------- photos editor ---------- */
WK.editPhotos=(list,o={})=>{
  const M={vs:false,song:-1,texts:list.map(()=>({t:'',f:'Classic',c:'#ffffff'}))};
  const pg=WK.page('edPhotos',`<div class="ed" style="height:622px"><div class="tr" style="position:absolute;inset:0;display:flex;width:${list.length*377}px">${list.map(s=>`<div style="position:relative;flex:none;width:377px;height:622px;overflow:hidden"><img class="cv" src="${s}" alt=""></div>`).join('')}</div></div>
   <button type="button" class="rd" data-back style="left:20px;top:64px;background:rgba(0,0,0,.35)" aria-label="Back">${WK.ic('back',20)}</button><div class="songp" style="display:none"></div>${tool(72,'sound','Sound','s')}${tool(153,'text','Text','t')}<div class="pdots" style="top:650px">${list.map(()=>'<i></i>').join('')}</div>
   <div class="hscroll abs" style="left:0;top:682px;width:393px;height:64px"><div style="display:flex;gap:6px;padding:4px 16px;width:max-content">${list.map((s,i)=>`<button type="button" class="tb tap" data-i="${i}" style="width:42px;height:56px;border-radius:8px;overflow:hidden;box-sizing:border-box;transition:opacity .2s"><img class="cv" src="${s}" alt=""></button>`).join('')}<button type="button" class="ad tap" style="width:42px;height:56px;border-radius:8px;background:rgba(255,255,255,.08);display:grid;place-items:center">${WK.ic('plus',18)}</button></div></div>
   <button type="button" class="abs btn w nx" style="left:16px;top:764px;width:361px;height:52px;font-size:16px">Next</button>`);
  const el=pg.el, ed=$('.ed',el), tr=$('.tr',ed), its=[...tr.children], ds=$$('.pdots i',el), tb=$$('.tb',el), song=$('.songp',el);
  const pager=WK.pager(ed,tr,{n:list.length,w:377,on:p=>{ const k=Math.round(clamp(p,0,list.length-1)); ds.forEach((d,i)=>d.classList.toggle('on',i===k)); tb.forEach((b,i)=>{ b.style.opacity=i===k?1:.6; b.style.boxShadow=i===k?'0 0 0 2px #fff':''; }); },can:s=>!s.target.closest('.tx')&&!(s.x0<34&&s.dir==='right')});
  tb.forEach((b,i)=>b.addEventListener('click',()=>pager.go(i))); $('.ad',el).addEventListener('click',()=>nav.pop());
  const drawSong=()=>{ song.style.display=M.song>=0?'':'none'; if(M.song>=0) song.innerHTML=WK.ic('sound',14)+WK.SONGS[M.song].n; };
  const doText=()=>{ const i=pager.i, n=$('.tx',its[i]); if(n) n.style.visibility='hidden'; textEditor(M.texts[i],()=>{ const T=M.texts[i]; if(T.x==null) T.y=250; const k=textLayer(its[i],T,doText); if(k) k.style.visibility=''; }); };
  ed.addEventListener('click',e=>{ if(!e.target.closest('.tx')) $$('.tx.sel',ed).forEach(n=>n.classList.remove('sel')); });
  el.addEventListener('click',e=>{ const b=e.target.closest('[data-t]'); if(!b) return; if(b.dataset.t==='s') soundSheet(M,drawSong); else doText(); });
  pg.leaving=()=>WK.music.stop();
  $('.nx',el).addEventListener('click',()=>{ $$('.tx.sel',ed).forEach(n=>n.classList.remove('sel')); WK.publishPost({game:null,M,media:{t:'pics',list}}); });
  nav.push(pg,{as:o.as||'push'});
};

/* ---------- publish a post ---------- */
WK.publishPost=({game,lock,media,M})=>{
  let gid=game; const vhtml=()=>media.t==='pics'?`<img class="cv" src="${media.list[0]}" alt="">`:media.html;
  const pg=WK.page(lock?'shPublish':'publish',`<button type="button" class="rd" data-back style="left:8px;top:46px;background:none" aria-label="Back">${WK.ic('back',22)}</button><div class="ttl" style="top:56px">Publish</div>
   <div class="fld" style="left:20px;top:100px;width:195px;height:240px"><textarea class="abs ph" style="left:16px;top:14px;width:163px;height:212px;font-size:15px;line-height:22px" maxlength="200" placeholder="Add a caption…"></textarea></div>
   <div class="pvb">${vhtml()}${media.t==='game'?`<div class="tagb" style="left:8px;top:205px">${WK.ic('play',9)}Game</div>`:media.t==='pics'&&media.list.length>1?`<div class="tagb" style="left:8px;top:8px;height:25px">1/${media.list.length}</div>`:''}</div>
   <div class="lbl" style="left:20px;top:360px">Game</div><button type="button" class="fld gr" style="left:20px;top:386px;width:353px;height:60px;display:flex;align-items:center;padding:0 16px 0 10px;gap:12px;font-size:14px;font-weight:500"></button>
   <div class="lbl" style="left:20px;top:466px">Who can see</div><button type="button" class="abs btn w po" style="left:20px;top:768px;width:353px;height:54px;font-size:16px">Post</button>`);
  const el=pg.el, gr=$('.gr',el), who=WK.who(492); el.appendChild(who.el);
  const draw=a=>{ const g=gid&&G[gid]; gr.innerHTML=(g?`<span style="width:40px;height:40px;border-radius:10px;overflow:hidden;flex:none"><img class="cv" src="${g.thumb||g.cover}" alt=""></span><span style="flex:1">${g.name}</span>`:`<span style="width:40px;height:40px;border-radius:10px;flex:none;background:rgba(255,255,255,.08);display:grid;place-items:center">${WK.ic('plus',22)}</span><span style="flex:1">Add a game</span>`)+(lock?'':WK.ic('right',16)); pg.key=lock?'shPublish':gid?'publish':'publishNo'; if(a) WK.pop(gr.firstChild,1.15); };
  draw();
  if(media.t==='pics'&&media.list.length>1){ let k=0; const im=$('.pvb img',el), tg=$('.pvb .tagb',el); const it=setInterval(()=>{ if(!el.isConnected){ clearInterval(it); return; } k=(k+1)%media.list.length; WK.tween(220,p=>im.style.opacity=1-p).then(()=>{ im.src=media.list[k]; tg.textContent=`${k+1}/${media.list.length}`; WK.tween(260,p=>im.style.opacity=p); }); },2200); }
  if(media.text&&media.text.t) { const t=media.text; $('.pvb',el).appendChild(h(`<div class="abs f-${t.f.toLowerCase()}" style="left:6px;right:6px;top:${clamp(t.y/690*240,8,200)}px;text-align:center;font-size:9px;line-height:1.3;color:${t.c};z-index:2">${esc(t.t)}</div>`)); }
  if(M&&M.vid&&M.a>.1){ const v=$('.pvb video',el); if(v) v.addEventListener('loadedmetadata',()=>v.currentTime=M.a,{once:true}); }
  const ta=$('textarea',el); WK.kb.bind(ta,{ret:'done',onReturn:()=>WK.kb.hide()}); $('.fld',el).addEventListener('click',()=>ta.focus());
  el.addEventListener('click',e=>{ if(!e.target.closest('input,textarea,.fld:not(.gr)')) WK.kb.hide(); });
  if(!lock) gr.addEventListener('click',()=>addGame(gid,k=>{ gid=k; draw(1); WK.at(pg.key); }));
  const po=$('.po',el); po.addEventListener('click',async()=>{ if(po._x) return; po._x=1; po.innerHTML='<i class="spin"></i>'; WK.kb.hide(); await wait(900); WK.music.stop();
    WK.livePage({key:lock?'shPosted':'posted',title:'Your post is live!',sub:['Everyone can see it.','Your friends can see it.','Only you can see it.'][who.i],media:vhtml(),btn2:'Friends',view:'View post',from:$('.pvb',el),share:gid?G[gid].name:'Post'}); po._x=0; setTimeout(()=>po.textContent='Post',500); });
  pg.onShow=()=>WK.at(pg.key);
  nav.push(pg);
};
function addGame(cur,pick){
  const ids=['deep','sling','fire','neon','candy','land','still'], list=cur==='dark'?['dark',...ids]:ids;
  const row=id=>id?`<button type="button" class="grow${id===cur?' on':''}" data-id="${id}" data-n="${G[id].name.toLowerCase()}"><span class="th"><img class="cv" src="${G[id].thumb||G[id].cover}" alt=""></span><span>${G[id].name}</span><i class="ck">${WK.ic('check',10)}</i></button>`:`<button type="button" class="grow${!cur?' on':''}" data-id=""><span class="th"><svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="#fff" stroke-width="1.4"><circle cx="7" cy="7" r="5.6"/><path d="M3.200 10.800l7.600-7.600"/></svg></span><span>No game</span><i class="ck">${WK.ic('check',10)}</i></button>`;
  const s=WK.sheet(`<div class="ttl" style="top:24px;font-size:15px;line-height:23px;font-weight:600">Add a game</div><div class="srch" style="top:62px;height:36px;border-radius:18px">${WK.ic('search',16)}<input class="ph" placeholder="Search games"></div><div class="scroll" style="left:0;top:108px;width:393px;bottom:0"><div style="padding:0 16px 60px;min-height:532px">${row('')}<div class="rp" style="font-size:12px;line-height:18px;color:rgba(255,255,255,.5);margin:12px 0 6px">Recently played</div>${list.map(row).join('')}</div></div>`,{h:640,dim:.5,key:'addGame'});
  const inp=$('input',s.el), rows=$$('.grow',s.el);
  inp.addEventListener('input',()=>{ const q=inp.value.trim().toLowerCase(); rows.forEach(r=>r.style.display=!q||(r.dataset.n||'').includes(q)?'':'none'); });
  WK.kb.bind(inp,{ret:'search',onReturn:()=>WK.kb.hide()});
  rows.forEach(r=>r.addEventListener('click',()=>{ rows.forEach(x=>x.classList.toggle('on',x===r)); setTimeout(()=>{ s.close(); pick(r.dataset.id||null); },160); }));
}
})();
