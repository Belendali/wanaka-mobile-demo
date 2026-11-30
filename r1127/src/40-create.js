/* Create: Game | Post(Games|Media), the AI chat, play + comment, publish */
(()=>{
const WK=window.WK, {h,$,$$,clamp,lerp,esc,wait}=WK, nav=WK.nav, I=WK.I, app=$('#app');
const PROMPT='A kid with a torch in a dark dungeon. Find the exit before the torch burns out.';
const S=WK.cs={left:false,notes:[],ver:1,chat:null,built:false};

/* ---------- composer ---------- */
WK.composer=(o)=>{ // {ph,left:'plus'|'x',onSend(text,att),onType(on),auto}
  const el=h(`<div class="cmp"><div class="att" hidden></div><div class="row"><button type="button" class="pl ${o.left==='x'?'x':''}" aria-label="More">${WK.ic('plus',22)}</button><textarea rows="1" placeholder="${esc(o.ph)}"></textarea><button type="button" class="mc tap" aria-label="Voice typing">${WK.ic('mic',22)}</button><button type="button" class="go" aria-label="Send"><span class="wv"><i style="height:8px"></i><i style="height:14px"></i><i style="height:20px"></i><i style="height:14px"></i><i style="height:8px"></i></span><span class="sn">${WK.ic('up',20)}</span></button></div></div>`);
  const ta=$('textarea',el), att=$('.att',el); let at=null, auto=null;
  const fit=()=>{ const tall=el.classList.contains('tall'); el.classList.remove('tall'); ta.style.height='22px'; let sh=ta.scrollHeight; if(sh>46){ el.classList.add('tall'); ta.style.height='22px'; sh=ta.scrollHeight; } ta.style.height=Math.min(88,Math.max(22,sh))+'px';
    el.classList.toggle('has-t',!!ta.value.trim()); if(/@/.test(ta.value)&&!at&&!o.noAt) attach(); };
  const attach=()=>{ at='mochi'; att.hidden=false; att.innerHTML=`<div class="attc"><img src="${I}c-mochi.webp" alt=""><div><b>Mochi</b><span>3D character</span></div></div>`; WK.spring(0,1,p=>{ att.style.height=60*clamp(p,0,1)+'px'; att.firstChild.style.transform=`scale(${.8+.2*p})`; att.style.opacity=clamp(p,0,1); },{response:.32}); };
  ta.addEventListener('input',fit);
  const send=()=>{ const t=ta.value.trim(); if(!t) return; if(auto) auto.stop(); const r=WK.rect(el); ta.value=''; att.hidden=true; const a=at; at=null; fit(); WK.kb.hide(); ta.blur(); o.onSend(t,a,r); };
  WK.kb.bind(ta,{ret:'send',onReturn:send,onShow:()=>{ if(o.onType) o.onType(true); if(o.auto&&!ta.value){ auto=WK.autotype(ta,typeof o.auto==='function'?o.auto():o.auto); } },onHide:()=>{ if(auto) auto.stop(); if(o.onType) o.onType(false,!!ta.value); }});
  const talk=async()=>{ if(el.classList.contains('rec')) return; el.classList.add('rec'); if(o.onType) o.onType(true); const ph=ta.placeholder; ta.placeholder='Listening…'; await wait(900); ta.placeholder=ph; WK.autotype(ta,(typeof o.auto==='function'?o.auto():o.auto)||'',{delay:0,word:true,done:()=>el.classList.remove('rec')}); };
  $('.mc',el).addEventListener('click',talk);
  $('.go',el).addEventListener('click',()=>{ if(el.classList.contains('has-t')) send(); else talk(); });
  $('.pl',el).addEventListener('click',e=>{ const b=e.currentTarget; if(o.onPlus){ b.classList.toggle('x'); o.onPlus(b.classList.contains('x')); } });
  el.addEventListener('click',e=>{ if(e.target===el||e.target.closest('.att')) ta.focus(); });
  return {el,ta,attach,send,fill(t){ if(o.onType) o.onType(true); return WK.autotype(ta,t,{delay:120,word:true}); }};
};

/* ---------- Create ---------- */
let cr=null;
const moreBtn=`<button type="button" class="rd" data-more style="left:337px;top:50px" aria-label="More">${WK.ic('more',20)}</button>`;
function moreMenu(){ WK.menu([{t:'Talk to',right:`<span class="rt">${WK.CAT(20)}Wana ${WK.ic('right',12)}</span>`,fn:()=>WK.talkTo&&WK.talkTo()},{t:'Make a team',fn:()=>WK.makeTeam&&WK.makeTeam()}],{x:166,y:100,w:211,origin:'92% 0',key:'aiMenu'}); }
app.addEventListener('click',e=>{ if(e.target.closest('[data-more]')) moreMenu(); });

WK.openCreate=(i=0,o={})=>{
  const pg=WK.page('aiStart',`<div class="panes"><div class="pane p0"></div><div class="pane p1"></div><div class="pane p2"></div></div>
   <div class="cr-seg abs" style="left:0;top:0;width:393px;height:0"></div>
   <div class="cr-bar"><button type="button" class="rd" data-back style="left:16px;top:50px" aria-label="Close">${WK.ic(o.chat?'arrow':'close',18)}</button>${o.chat?`<button type="button" class="who-p fit tap">${WK.CAT(24)}<span>Wana</span>${WK.ic('down',12)}</button>`:''}
   <div class="cr-tabs"><button type="button" style="left:146px">Game</button><button type="button" style="left:206px">Post</button><i></i></div>${moreBtn}</div><div class="tray"></div>`);
  const el=pg.el, has=(S.left||S.built)&&!o.chat; if(o.chat){ el.classList.add('nc'); $('.cr-bar .who-p',el).addEventListener('click',e=>WK.talkTo({pill:e.currentTarget})); }
  /* pane 0: game */
  const p0=$('.p0',el);
  p0.innerHTML=`<div class="glow"></div>
   <div class="hero"><div class="cat">${WK.CAT(56)}</div><h3>Hi! Let's build together.</h3><p>Make a game, create assets,<br>or talk ideas through.</p><button type="button" class="abs btn wr">${WK.ic('sparkle',16)}Write one for me</button></div>
   ${has?`<div class="retc"><img class="abs cv" style="left:10px;top:9px;width:52px;height:52px;border-radius:14px" src="${I}c-dark.webp" alt=""><b class="abs" style="left:74px;top:14px;font-size:15px;line-height:23px;font-weight:500">Dark Room</b><span class="abs" style="left:74px;top:38px;font-size:12px;line-height:18px;color:rgba(255,255,255,.5)">v2 · edited 2h ago</span><button type="button" class="abs btn w" style="left:212px;top:15px;width:100px;height:40px;font-size:14px">Continue</button></div>`:''}
   <div class="chips" style="top:710px"><button type="button" class="tap">${WK.ic('cam',22)}</button><button type="button" class="tap">${WK.ic('photos',22)}</button><button type="button" class="tap lg">${WK.ic('snap',22)}3D Snap</button></div>`;
  WK.glow($('.glow',p0),pg); p0.classList.toggle('has',has);
  const chips=$('.chips',p0);
  const cmp=WK.composer({ph:'Ask, plan, build anything…',left:'x',auto:()=>S.first==='asset'?WK.ASSET:PROMPT,
    onType:(on,txt)=>{ p0.classList.toggle('typing',on||!!txt); chips.classList.toggle('no',on||!!txt||!open); },
    onPlus:x=>{ open=x; chips.classList.toggle('no',!x); },
    onSend:(t,a,r)=>{ p0.classList.remove('typing'); chips.classList.toggle('no',!open); openChat({text:t,att:a}); }});
  let open=true;
  p0.appendChild(cmp.el);
  let pi=S.first==='asset'?1:0; $('.wr',p0).addEventListener('click',()=>cmp.fill(pi++%2?WK.ASSET:PROMPT));
  const cb=$$('.chips button',p0); cb[1].addEventListener('click',()=>cmp.attach()); cb[2].addEventListener('click',()=>cmp.attach()); cb[0].addEventListener('click',()=>cmp.attach());
  if(has) $('.retc .btn',p0).addEventListener('click',()=>openChat({resume:true}));
  p0.addEventListener('click',e=>{ if(e.target.closest('.cmp,button')) return; if(WK.kb.open) WK.kb.hide(); });
  /* panes 1 + 2: post */
  const post=WK.postPanes($('.p1',el),$('.p2',el),$('.tray',el),pg);
  /* header follows the finger */
  const tabs=$$('.cr-tabs button',el), line=$('.cr-tabs i',el), segw=$('.cr-seg',el);
  const seg=WK.seg(['Games','Media'],{x:16,y:106,w:361,h:44,i:i===2?1:0,linked:true,change:k=>pager.go(1+k),drag:q=>pager.set(1+clamp(q,0,1))}); segw.appendChild(seg.el);
  const keys=['aiStart','postGames','postMedia'];
  const on=p=>{ const t=clamp(p,0,1); line.style.transform=`translateX(${t*53}px) scaleX(${1+Math.sin(t*Math.PI)*.9})`; tabs[0].style.opacity=lerp(.95,.38,t); tabs[1].style.opacity=lerp(.38,.95,t); segw.style.transform=`translateX(${(1-Math.min(1,p))*393}px)`; if(seg) seg.set(clamp(p-1,0,1)); post.at(p); };
  const pager=WK.pager(el,$('.panes',el),{n:3,i,on,can:s=>!o.chat&&!WK.kb.open&&!s.target.closest('.seg,.cmp,.tray'),change:k=>{ pg.key=keys[k]; WK.kb.hide(); WK.at(keys[k]); post.cur(k); }});
  tabs[0].addEventListener('click',()=>pager.go(0)); tabs[1].addEventListener('click',()=>{ if(pager.i===0) pager.go(1); });
  pg.key=keys[i]; post.cur(i); cr={pg,pager};
  pg.onGone=()=>{ if(cr&&cr.pg===pg) cr=null; };
  return nav.push(pg,{as:o.as||'up'}).then(()=>pg);
};
WK.createPager=()=>cr&&cr.pager;

/* ---------- chat with Wana ---------- */
const STEPS1=['Rules & goal','Dungeon map','Hero & torch','Sounds'];
function chatPage(opt={}){
  const pg=WK.page(opt.key||'aiBuilding',`<div class="scroll msgs"><div class="in"></div></div><div class="ch-h"><button type="button" class="rd" data-back style="left:15px;top:50px" aria-label="Back">${WK.ic('arrow',18)}</button><button type="button" class="who-p fit tap">${opt.head||WK.CAT(24)+'<span>Wana</span>'}${opt.nodown?'':WK.ic('down',12)}</button><button type="button" class="rd" ${opt.menu?'data-m2':'data-more'} style="left:336px;top:50px" aria-label="More">${WK.ic('more',20)}</button></div>`);
  const sc=$('.msgs',pg.el), box=$('.in',sc);
  const down=()=>{ if(C.pin) return C.pin(); const t=sc.scrollHeight-sc.clientHeight, f=sc.scrollTop; if(t>f) WK.tween(320,p=>sc.scrollTop=f+(t-f)*p); };
  const pad=()=>{ box.style.paddingBottom=(110+(parseFloat(app.style.getPropertyValue('--kb'))||0)*.92)+'px'; };
  new MutationObserver(()=>{ if(sc.isConnected) pad(); }).observe(app,{attributes:true,attributeFilter:['style']}); pad();
  const add=(n,kind)=>{ box.insertBefore(n,C.tail||null); WK.spring(0,1,p=>{ n.style.transform=kind==='me'?`translateY(${(1-p)*60}px) scale(${.86+.14*p})`:`translateY(${(1-p)*18}px)`; n.style.opacity=clamp(p*1.5,0,1); },{response:.42,damping:.85}).done.then(()=>{ n.style.transform=''; }); down(); return n; };
  const wana=html=>h(`<div class="wm"><div class="av">${opt.av||WK.CAT(28)}</div><div class="bd">${html}</div></div>`);
  const C={pg,sc,box,add,down,busy:false,
    me:t=>add(h(`<div class="ub">${esc(t)}</div>`),'me'),
    async say(html,ms=850){ const n=add(wana('<div class="dots"><i></i><i></i><i></i></div>')); await wait(ms); const b=$('.bd',n); b.innerHTML=html; WK.tween(240,p=>b.style.opacity=p); down(); return n; },
    async build({line,title,sub,steps,ms,done,foot}){ C.busy=true; cmp.ta.placeholder=opt.ph||'Ask Wana anything…';
      const n=await C.say(`${line}<div class="bc"><h4>${title}</h4><p>${sub}</p><div class="bar"><i style="width:0"></i></div>${steps.map((s,i)=>`<div class="st"><em>${WK.ic('check',10)}</em>${s}</div>`).join('')}</div><div class="lv" ${foot?'style="white-space:normal"':''}>${foot||'You can leave. Wana will let you know when it’s ready.'}</div>`);
      const bar=$('.bar i',n), st=$$('.st',n), t0=performance.now(); let k=-1;
      const card=$('.bc',n); WK.spring(0,1,p=>{ card.style.transform=`scale(${.92+.08*p})`; },{response:.4,damping:.8}); down();
      await new Promise(res=>{ const tick=()=>{ const t=clamp((performance.now()-t0)/ms,0,1), q=1-Math.pow(1-t,1.35); bar.style.width=(q*100).toFixed(1)+'%'; const j=Math.min(steps.length-1,Math.floor(q*steps.length*1.0001)); if(j!==k||t>=1){ k=j; st.forEach((e,i)=>{ e.classList.toggle('d',i<k||t>=1); e.classList.toggle('a',i===k&&t<1); }); } if(t>=1) return res(); setTimeout(tick,40); }; tick(); });
      await wait(420); await WK.tween(220,p=>{ n.style.opacity=1-p; n.style.transform=`translateY(${-10*p}px)`; }); n.remove(); C.busy=false; cmp.ta.placeholder=opt.ph||'Ask for a change…'; done(); if(C.q&&C.q.length){ const q=C.q.shift(); setTimeout(()=>C.change(q),900); } },
    ready(line,v){ const n=add(wana(`${line}<div class="rc"><div class="im">${WK.vid('dark','cv')}<b>Dark Room</b><span>v${v} · made just now</span></div><button type="button" class="btn w pb1" style="left:8px">${WK.ic('play',18)}Play</button><button type="button" class="btn g pb2" style="left:167px">Publish</button></div>`));
      const rc=$('.rc',n); WK.spring(0,1,p=>{ rc.style.transform=`scale(${.9+.1*p})`; },{response:.5,damping:.72}).done.then(()=>rc.style.transform='');
      $('.pb1',n).addEventListener('click',()=>playGame($('.im',n),v)); $('.im',n).addEventListener('click',()=>playGame($('.im',n),v)); $('.pb2',n).addEventListener('click',()=>WK.publishGame($('.im',n)));
      setTimeout(down,60); C.card=n; C.pg.key='aiReady'; if(nav.top()===C.pg) WK.at('aiReady'); else if(nav.top()!==C.pg){ WK.toast('Your game is ready.',{cls:'',ms:3200,top:60}); } S.built=true; },
    older(){ if(!C.card) return; const o=C.card, v=S.ver; const n=h(`<div class="old"><img src="${I}c-dark.webp" alt=""><div><b>Dark Room</b><span>v${v} · older version</span></div><button type="button" class="btn g">Play</button></div>`); $('button',n).addEventListener('click',()=>playGame($('img',n),v)); o.replaceWith(n); C.card=null; },
    change(notes,text){ // notes from the game, or a typed change
      const nv=S.ver+1; C.older(); C.pg.key='c2';
      if(notes){ add(h(`<div class="nb"><div class="hd"><img src="${I}c-dark.webp" alt=""><div><b>${notes.length} note${notes.length>1?'s':''} on V${S.ver}</b><span>Dark Room · from the game</span></div></div>${notes.map((t,i)=>`<div class="it"><em>${i+1}</em><span>${esc(t)}</span></div>`).join('')}</div>`),'me'); }
      else C.me(text);
      const n=notes?notes.length:1;
      C.build({line:notes?`Got it. Making V${nv} with your ${n===1?'note':n+' notes'}.`:`Got it. Making V${nv}.`,title:'Dark Room',sub:`Building v${nv} · about 1 min`,steps:(notes||[text]).map(short),ms:5200,done:()=>{ S.ver=nv; C.ready(notes?`V${nv} is ready. ${n===1?'Your note is in.':n===2?'Both notes are in.':'All '+n+' notes are in.'}`:`V${nv} is ready.`,nv); }}); }
  };
  const short=t=>t.length>30?t.slice(0,29).trim()+'…':t;
  const cmp=WK.composer({ph:opt.ph||'Ask Wana anything…',noAt:opt.noAt,auto:opt.auto||(()=>'Brighter torch, I can barely see'),onType:on=>{ if(on) setTimeout(down,380); },onSend:opt.onSend||(t=>{ if(C.busy){ C.me(t); return; } C.change(null,t); })});
  pg.el.appendChild(cmp.el); C.cmp=cmp;
  $('.who-p',pg.el).addEventListener('click',e=>{ if(opt.onHead) opt.onHead(); else if(!opt.nodown) WK.talkTo({pill:e.currentTarget}); }); if(opt.menu) $('[data-m2]',pg.el).addEventListener('click',()=>opt.menu(C));
  pg.onShow=()=>{ WK.at(pg.key); };
  pg.onGone=()=>{ if(!opt.key) S.left=true; };
  return C;
}
WK.chatPage=chatPage;
function openChat({text,att,resume,as}={}){
  if(text&&WK.isAsset&&WK.isAsset(text)) return WK.openAsset({text,att,as});
  if(resume&&S.chat){ const C=S.chat; C.pg.el.classList.remove('off'); return nav.push(C.pg,{as:as||'push'}); }
  const C=S.chat=chatPage(); S.ver=1; S.built=false;
  if(resume){ C.me(PROMPT); C.ready('Your game is ready. Play it, then tell me what to change.',1); C.cmp.ta.placeholder='Ask for a change…'; return nav.push(C.pg,{as:as||'push'}); }
  const p=nav.push(C.pg,{as:as||'push'});
  setTimeout(()=>C.me(text),180);
  setTimeout(()=>C.build({line:'Love it. Building it now.',title:'Dark Room',sub:'Building v1 · about 2 min',steps:STEPS1,ms:8200,done:()=>C.ready('Your game is ready. Play it, then tell me what to change.',1)}),640);
  return p;
}
WK.openChat=openChat;

/* ---------- play it: the card grows into the game ---------- */
let gameInst=null;
async function makeGame(host,v){ try{ if(!WK.games.dark) return null; const inst=await WK.games.dark.create(host,{onEvent(){}}); if(inst.setVersion) inst.setVersion(v>1?2:1); return inst; }catch(e){ console.warn('game',e); return null; } }
function playGame(from,v){
  const r=WK.rect(from), rad=18; let inst=null, gone=false, paused=false;
  const pg=WK.page('p1',`<div class="gv"><div class="gh abs" style="inset:0"></div><div class="vv abs" style="inset:0;transition:opacity .4s">${WK.vid('dark','cv')}</div></div>
   <div class="ui"><button type="button" class="rd" data-back style="left:16px;top:56px;background:rgba(20,14,16,.35)" aria-label="Close">${WK.ic('close',18)}</button><div class="pill pt">Dark Room<i>V${v}</i></div><div class="pill tip">${WK.ic('loc',16)}<span>Paused · tap anything to change it</span></div>
   <div class="layer abs" style="left:0;top:0;width:393px;height:760px;display:none"></div>
   <div class="cin"><button type="button" class="rd">${WK.ic('mic',20)}</button><input placeholder="Type what to change" maxlength="80"><button type="button" class="ok w">${WK.ic('check',20)}</button></div>
   <div class="pb"><button type="button" class="b1 on"><span class="ic1">${WK.ic('pause',18)}</span><span class="t1">Pause</span></button><button type="button" class="b2">${WK.ic('loc',18)}Comment</button><button type="button" class="snd">Send</button></div></div>`,
   {as:'pop',custom(p,top){ const g=$('.gv',top), q=clamp(p,0,1.02); top.style.background=`rgba(20,14,16,${clamp(p*1.6,0,1)})`; g.style.left=lerp(r.x,0,q)+'px'; g.style.top=lerp(r.y,0,q)+'px'; g.style.width=lerp(r.w,393,q)+'px'; g.style.height=lerp(r.h,760,q)+'px'; g.style.borderRadius=p>=1?'0 0 40px 40px':`${lerp(rad,44,q)}px`; $('.ui',top).style.opacity=clamp((p-.6)*2.5,0,1); from.style.visibility=p<.995&&p>.001?'hidden':''; if(inst&&p>=1) inst.resize(); }});
  const el=pg.el, host=$('.gh',el), vv=$('.vv',el), vd=$('video',vv), layer=$('.layer',el), tip=$('.tip span',el), cin=$('.cin',el), inp=$('input',cin), pb=$('.pb',el), b1=$('.b1',el), b2=$('.b2',el), snd=$('.snd',el);
  pg.see=true; let notes=[], edit=null;
  pg.onShow=async()=>{ pg.see=false; if(inst||gone) return; inst=await makeGame(host,v); if(!inst) return; if(gone){ inst.destroy(); return; } inst.resize(); inst.setMode('play'); inst.start(); await wait(250); vv.style.opacity=0; vv.style.pointerEvents='none'; setTimeout(()=>{ vd.dataset.hold='1'; vd.pause(); vv.style.display='none'; },420); };
  pg.onHide=()=>{ pg.see=true; };
  pg.leaving=()=>{ gone=true; if(inst){ try{ const s=inst.snapshot(); if(s){ const im=new Image(); im.className='cv'; im.src=s; vv.style.cssText='position:absolute;inset:0;opacity:1'; vv.innerHTML=''; vv.appendChild(im); } inst.destroy(); }catch(_){} inst=null; } };
  pg.onGone=()=>{ gone=true; from.style.visibility=''; if(inst){ inst.destroy(); inst=null; } };
  const label=()=>{ const n=notes.length; pb.classList.toggle('n',n>0); snd.textContent=n?`Send · ${n}`:'Send'; };
  const pause=on=>{ paused=on; el.classList.toggle('paused',on); b1.classList.toggle('on',!on); b2.classList.toggle('on',on); $('.ic1',el).innerHTML=WK.ic(on?'play':'pause',18); $('.t1',el).textContent=on?'Play':'Pause'; layer.style.display=on?'':'none'; tip.textContent=notes.length?'Tap another spot, or Play to keep going':'Paused · tap anything to change it';
    if(inst){ inst.setMode(on?'pause':'play'); if(on&&inst.poseForEdit&&!notes.length) inst.poseForEdit(); } else { if(on){ vd.dataset.hold='1'; vd.pause(); } else { delete vd.dataset.hold; WK.play(vd); } }
    if(!on){ finish(); } pg.key=on?(notes.length?'p4':'p2'):'p1'; WK.at(pg.key); };
  b1.addEventListener('click',()=>pause(!paused)); b2.addEventListener('click',()=>{ if(!paused) pause(true); });
  const SUG={knight:'Make this knight come alive and chase me',torch:'Brighter torch, I can barely see',goblin:'This goblin is too fast, slow it down a bit',girl:'Make my hero run a little faster'}, SEQ=['Make this knight come alive and chase me','Brighter torch, I can barely see','This goblin is too fast, slow it down a bit'];
  function finish(){ if(!edit) return; const ed=edit; edit=null; ed.auto&&ed.auto.stop(); const t=inp.value.trim(); WK.kb.hide(); cin.classList.remove('on'); if(!t){ ed.pin.remove(); ed.nt.remove(); } else { notes.push(t); ed.nt.innerHTML=esc(t); } inp.value=''; tip.textContent=notes.length?'Tap another spot, or Play to keep going':'Paused · tap anything to change it'; pb.style.visibility=''; label(); }
  layer.addEventListener('click',e=>{ if(edit){ finish(); return; } const l=WK.local(layer,e); let x=l.x, y=l.y, id=null; if(inst&&inst.pick){ const k=inst.pick(x,y); if(k){ id=k.id; x=k.x||x; y=k.y||y; } }
    x=clamp(x,24,369); y=clamp(y,190,720);
    const pin=h(`<div class="pin" style="left:${x}px;top:${y}px"><svg width="30" height="36" viewBox="0 0 30 36"><path d="M15 36C12 31 2 24 2 14a13 13 0 0 1 26 0c0 10-10 17-13 22Z" fill="#fff"/></svg><b>${notes.length+1}</b></div>`);
    const left=x>200, nt=h(`<div class="nt" style="${left?`right:${393-x+24}px`:`left:${x+24}px`};top:${y-40}px">&nbsp;<em>Typing…</em></div>`); layer.append(nt,pin);
    WK.spring(0,1,p=>{ pin.style.transform=`translateY(${(1-p)*-30}px) scale(${p})`; },{response:.34,damping:.6}); WK.spring(0,1,p=>{ nt.style.opacity=clamp(p,0,1); nt.style.transform=`scale(${.8+.2*p})`; nt.style.transformOrigin=left?'100% 50%':'0 50%'; },{response:.34});
    edit={pin,nt}; tip.textContent='Type what to change'; cin.classList.add('on'); inp.focus(); pb.style.visibility='hidden'; const sg=SUG[id]&&!notes.includes(SUG[id])?SUG[id]:SEQ[notes.length%3]; edit.auto=WK.autotype(inp,sg,{delay:650}); pg.key='p3b'; WK.at('p3b'); });
  inp.addEventListener('input',()=>{ if(edit) edit.nt.innerHTML=`${esc(inp.value)||'&nbsp;'}<em>Typing…</em>`; });
  WK.kb.bind(inp,{ret:'done',onReturn:finish,onHide:()=>{ if(edit) finish(); }});
  $('.ok',cin).addEventListener('click',finish); $('.rd',cin).addEventListener('click',()=>{});
  /* Send: Wana starts on it in the chat, the game goes on; back goes to the chat */
  let sent=false;
  snd.addEventListener('click',()=>{ if(edit) finish(); if(!notes.length) return; const ns=notes.slice(), C=S.chat; notes=[]; sent=true; layer.querySelectorAll('.pin,.nt').forEach(n=>n.remove()); label(); pause(false);
    if(!C) return; WK.toast(`${WK.ic('check',16)}Got it. Making V${S.ver+1} with your ${ns.length===1?'note':ns.length+' notes'}.`,{top:120,ms:2400}); if(C.busy) (C.q=C.q||[]).push(ns); else C.change(ns); });
  pg.onBack=()=>{ if(!sent) return; nav.pop({as:'up'}); return false; };
  nav.push(pg,{as:'pop',spring:{response:.46,damping:.92}});
}

/* ---------- publish the game ---------- */
WK.publishGame=()=>{
  const pg=WK.page('aiPublish',`<button type="button" class="rd" data-back style="left:8px;top:46px;background:none" aria-label="Back">${WK.ic('back',22)}</button><div class="ttl" style="top:56px">Publish game</div>
   <div class="fld" style="left:20px;top:100px;width:195px;height:240px"><textarea class="abs ph" style="left:16px;top:14px;width:163px;height:212px;font-size:14px;line-height:20px" maxlength="160">Light your torch and get out before the knight wakes up.</textarea></div>
   <div class="pvb">${WK.vid('dark','cv')}</div>
   <div class="lbl" style="left:20px;top:360px">Name</div><div class="fld" style="left:20px;top:386px;width:353px;height:60px"><input class="abs" style="left:16px;top:0;width:321px;height:60px;font-size:14px;font-weight:500" value="Dark Room" maxlength="40"></div>
   <div class="lbl" style="left:20px;top:466px">Who can play</div><button type="button" class="abs btn w pub" style="left:20px;top:768px;width:353px;height:54px;font-size:16px">Publish</button>`);
  const el=pg.el, who=WK.who(492); el.appendChild(who.el);
  WK.kb.bind($('textarea',el),{ret:'done',onReturn:i=>{ WK.kb.hide(); }}); WK.kb.bind($('input',el),{ret:'done',onReturn:()=>WK.kb.hide()});
  el.addEventListener('click',e=>{ if(!e.target.closest('input,textarea,.fld')) WK.kb.hide(); });
  $('.fld',el).addEventListener('click',()=>$('textarea',el).focus());
  const b=$('.pub',el); b.addEventListener('click',async()=>{ if(b._x) return; b._x=1; b.innerHTML='<i class="spin"></i>'; await wait(850); WK.livePage({key:'aiPublished',title:'Your game is live!',sub:['Anyone can play it now.','Your friends can play it now.','Only you can play it.'][who.i],media:WK.vid('dark','cv'),btn2:'Share',view:'View game',from:$('.pvb',el)}); b._x=0; setTimeout(()=>b.textContent='Publish',500); });
  nav.push(pg);
};

/* ---------- it is live ---------- */
WK.livePage=({key,title,sub,media,btn2,view,from,share})=>{
  const r=WK.rect(from);
  const pg=WK.page(key,`<div class="abs glo" style="left:37px;top:110px;width:320px;height:320px;border-radius:50%;background:#fff;opacity:.06;filter:blur(60px)"></div>
   <div class="lcard"><span class="live">LIVE</span>${media}</div>
   <div class="rest"><div class="abs" style="left:0;right:0;top:486px;text-align:center;font-size:24px;line-height:32px;font-weight:600">${title}</div><div class="abs" style="left:0;right:0;top:524px;text-align:center;font-size:14px;line-height:21px;opacity:.55">${sub}</div>
   <button type="button" class="rnd tap" style="left:130px"><em>${WK.ic('link',22)}</em><span>Copy link</span></button><button type="button" class="rnd tap" style="left:208px"><em>${WK.ic('bub2',24)}</em><span>${btn2}</span></button>
   <button type="button" class="abs btn w dn" style="left:16px;top:717px;width:361px;height:54px;font-size:16px">Done</button><button type="button" class="abs btn vw" style="left:130px;top:778px;width:133px;height:44px;font-size:14px;color:rgba(255,255,255,.75)">${view}</button></div>`,{as:'none'});
  const el=pg.el, card=$('.lcard',el), rest=$('.rest',el), live=$('.live',el);
  const rs=$$('.rnd',el); rs[0].addEventListener('click',()=>{ try{ navigator.clipboard.writeText('wanaka.app').catch(()=>{}); }catch(_){} WK.toast(WK.ic('check',16)+'Link copied',{top:634}); });
  rs[1].addEventListener('click',()=>shareSheet(share||'Dark Room'));
  const home=()=>{ WK.music.stop(); $$('.toast',app).forEach(t=>t.remove()); nav.home(); };
  $('.dn',el).addEventListener('click',home); $('.vw',el).addEventListener('click',home);
  nav.push(pg,{as:'none'}); const x=73,y=126,w=230,hh=320;
  const bg=el.style; 
  const set=p=>{ const W=lerp(r.w,w,p), H=lerp(r.h,hh,p), X=lerp(r.x,x,p), Y=lerp(r.y,y,p); card.style.left=X+'px'; card.style.top=Y+'px'; card.style.width=W+'px'; card.style.height=H+'px'; card.style.borderRadius=lerp(16,28,clamp(p,0,1))+'px'; card.style.transform=`rotate(${3*p}deg)`; };
  set(0); rest.style.opacity=0; live.style.opacity=0; from.style.visibility='hidden';
  WK.spring(0,1,set,{response:.62,damping:.66}).done.then(()=>{ from.style.visibility=''; float(); });
  setTimeout(()=>{ WK.confetti(el); WK.spring(0,1,p=>{ rest.style.opacity=clamp(p,0,1); rest.style.transform=`translateY(${(1-p)*24}px)`; live.style.opacity=clamp(p,0,1); },{response:.5}); },240);
  function float(){ let t0=performance.now(); const f=n=>{ if(!card.isConnected) return; const t=(n-t0)/1000; if(!grab) card.style.transform=`translateY(${Math.sin(t*1.3)*4}px) rotate(${3+Math.sin(t*.9)*.8}deg)`; requestAnimationFrame(f); }; requestAnimationFrame(f); }
  let grab=false; WK.track(card,{axis:'xy',over:true,start:()=>{ grab=true; },move:s=>{ card.style.transform=`translate(${WK.rubber(s.dx,200)*.5}px,${WK.rubber(s.dy,200)*.5}px) rotate(${3+s.dx*.06}deg)`; },end:s=>{ const dx=WK.rubber(s.dx,200)*.5, dy=WK.rubber(s.dy,200)*.5, r0=s.dx*.06; WK.spring(1,0,p=>{ card.style.transform=`translate(${dx*p}px,${dy*p}px) rotate(${3+r0*p}deg)`; },{response:.5,damping:.55}).done.then(()=>grab=false); }});
};
function shareSheet(name,copied){ const s=WK.sheet(`<div class="abs" style="left:20px;top:34px;font-size:16px;line-height:24px;font-weight:600">${esc(name)}</div><button type="button" class="abs btn w a" style="left:20px;top:72px;width:353px;height:54px;font-size:16px">Copy link</button><button type="button" class="abs btn w b" style="left:20px;top:138px;width:353px;height:54px;font-size:16px">Share to another app</button><button type="button" class="abs btn g c" style="left:20px;top:204px;width:353px;height:54px;font-size:16px">Cancel</button>`,{h:292,dim:.45,key:'a7'});
  $('.a',s.el).addEventListener('click',()=>{ s.close(); setTimeout(()=>copied?copied():WK.toast(WK.ic('check',16)+'Link copied',{top:634}),220); }); $('.b',s.el).addEventListener('click',()=>s.close()); $('.c',s.el).addEventListener('click',()=>s.close()); }
WK.shareSheet=shareSheet;
})();
