/* Rewards: Earn | Stickers, claim, exchange, challenges, a new sticker */
(()=>{
const WK=window.WK, {h,$,$$,clamp,lerp,esc,wait}=WK, nav=WK.nav, I=WK.I, S=WK.state, K='media/me1119/stk-';
const num=n=>n.toLocaleString('en-US'), coin=s=>WK.ic('coin',s);
const fresh=()=>({claimed:false,ready:{t1:1,c1:1},got:{},newStk:true,sec:72,left:18}); let R=fresh(), cur=null;
WK.rewardsReset=()=>{ R=fresh(); S.coins=2480; };
const DAYS=[['Day 1','ok'],['Today','+45'],['Day 3','+50'],['Day 4','+55'],['Day 5','+65'],['Day 6','+80'],['Day 7','+120']];
const row=(k,ic,t,sub,amt,q,p,act)=>`<div class="rwr" data-k="${k}"><div class="rti">${WK.ic(ic,22)}</div><div class="rtx"><b>${t}</b>${sub?`<span>${sub}</span>`:''}<em>${amt}<u>${q}</u></em>${p==null?'':`<i><s style="width:${p*100}%"></s></i>`}</div><button type="button" class="btn rta ${act==='Claim'?'w':act==='Go'?'go2':'dn2'}">${act}</button></div>`;
const c=n=>`${coin(12)}<a>+${n}</a>`;
const act=(k,n,d)=>R.got[k]?'Done':d;
const T=()=>[
 [`<p><span>1 of 3 done</span><u>Resets in 8h 12m</u></p>`+row('t1','compass','Try 2 different games','Play each for 30 seconds',c(50),'2/2',1,act('t1',50,'Claim'))+row('t2','flag','Arcade relay','Play 3 different games for 30s each',`${WK.ic('adskip',12)}<a>+1 ad skip card</a>`,'1/3',.3,'Go')+row('t3','rotate','Comeback round','Play, switch, come back · 20s each','','',null,'Go')],
 [`<p><span>1 of 3 done</span><u>Resets in 8h 12m</u></p>`+row('p1','clock','Play 5 min today','',c(80),'<z>1:12</z>/5:00',.2,'Go')+row('p2','clock','Play 15 min today','',c(150),'<z>1:12</z>/15:00',.1,'Go')+row('p3','clock','Play 1 min today','',c(40),'1:00/1:00',1,'Done')],
 [`<p><span>2 of 6 done</span><button type="button" class="seeall">See all ${WK.ic('right',10)}</button></p>`+row('c1','rank','Reach Top 10 in a game','',c(200),'#3',null,act('c1',200,'Claim'))+row('c2','starL','Beat your best 10 times','',c(100),'7/10',.7,'Go')+row('c3','gameL','Play 100 different games','',c(500),'52/100',.52,'Go')]];
const AMT={t1:50,c1:200};
/* coins fly from a button up to the balance, the number counts up */
function earn(n,from,el){ const b=$('.wbal',el), ico=$('.wic',el), a=S.coins; S.coins+=n; if(from&&ico){ const p=WK.rect(from), q=WK.rect(ico); for(let k=0;k<7;k++){ const d=h(`<div class="fly">${coin(18)}</div>`); el.appendChild(d); const x0=p.x+p.w/2, y0=p.y+p.h/2, x1=q.x+q.w/2-9, y1=q.y+q.h/2-9, bx=(Math.random()-.5)*150; setTimeout(()=>WK.tween(620,t=>{ d.style.transform=`translate(${lerp(x0,x1,t)+bx*Math.sin(t*Math.PI)}px,${lerp(y0,y1,t)-30*Math.sin(t*Math.PI)}px) scale(${1.1-.4*t})`; d.style.opacity=t>.9?(1-t)*10:1; },WK.ease.io).then(()=>{ d.remove(); if(k===2) WK.pop(ico,1.2); }),k*45); } }
 if(b) setTimeout(()=>WK.tween(700,t=>b.textContent=num(Math.round(lerp(a,S.coins,t)))),from?420:0); }
const go=()=>{ WK.homePane(1); nav.home(); };
const claimRow=(b,el)=>{ const k=b.closest('.rwr').dataset.k; if(!AMT[k]||R.got[k]) return; R.got[k]=1; R.ready[k]=0; earn(AMT[k],b,el); b.className='btn rta dn2'; b.textContent='Done'; WK.pop(b,1.1); dots(); };
const dots=()=>{ if(!cur) return; const bs=$$('.rseg button',cur); [bs[0],bs[2]].forEach((b,i)=>b.classList.toggle('dot',!!R.ready[i?'c1':'t1'])); };

WK.openRewards=(o={})=>{
  const pg=WK.page('earnT',`<div class="rpg"><div class="rtk"><div class="scroll rp0"><div></div></div><div class="scroll rp1"><div></div></div></div></div>
   <div class="rtop"><button type="button" class="rback" data-back aria-label="Back">${WK.ic('back2',24)}</button><button type="button" class="rht" style="left:145px">Earn</button><button type="button" class="rht" style="left:193px">Stickers</button><i class="hu"></i></div>`,{as:'push'});
  const el=pg.el, e0=$('.rp0>div',el), hts=$$('.rht',el), hu=$('.hu',el); cur=el; let seg=0;
  e0.innerHTML=`<div class="rc1"><div class="wic">${coin(36)}</div><b class="wbal">${num(S.coins)}</b><span>Coin balance</span><button type="button" class="btn w wex">Exchange</button></div>
   <div class="rc2"><div class="stf">${WK.ic('streak',40)}</div><b>Login streak</b><span class="stl"></span><div class="std"></div><button type="button" class="btn stb"></button></div>
   <div class="rc3"><div class="plg">${WK.ic('gift',44)}</div><b>Played today · <z>1:12</z></b><span>+10 every 30s · next in <z>0:18</z></span><i><s></s></i></div>
   <div class="rc4"><div class="rslot"></div><div class="rlist"></div></div>`;
  const streak=()=>{ $('.stl',el).textContent=R.claimed?'Day 2 claimed · see you tomorrow':'Day 2 of your streak'; $('.std',el).innerHTML=DAYS.map((d,i)=>{ const ok=i===0||i===1&&R.claimed; return `<div class="${ok?'ok':i===1?'now':i===6?'gf':''}">${ok?WK.ic('check',16):`${i===6?WK.ic('gift',18):coin(14)}<u>${d[1]}</u>`}<em>${d[0]}</em></div>`; }).join(''); const b=$('.stb',el); b.className='btn stb '+(R.claimed?'off2':'w'); b.innerHTML=R.claimed?'Come back tomorrow for +50':'Claim&nbsp; ·&nbsp; +45 coins'; };
  streak();
  const list=$('.rlist',el), tabs=WK.seg(['Tasks','Playtime','Challenges'],{x:6,y:6,w:341,h:44,pad:4,cls:'rseg',change:k=>{ seg=k; const was=list.innerHTML; list.innerHTML=T()[k][0]; WK.tween(220,t=>{ list.style.opacity=t; list.style.transform=`translateY(${(1-t)*10}px)`; }); pg.key=['earnT','earnP','earnC'][k]; WK.at(pg.key); }}); $('.rslot',el).appendChild(tabs.el); list.innerHTML=T()[0][0]; dots();
  /* time played ticks on */
  const zs=$$('.rc3 z',el), bar=$('.rc3 s',el), paint=()=>{ zs[0].textContent=WK.fmt(R.sec); zs[1].textContent='0:'+String(R.left).padStart(2,'0'); bar.style.width=(1-R.left/30)*100+'%'; $$('.rlist z',el).forEach(z=>z.textContent=WK.fmt(R.sec)); }; paint();
  const iv=setInterval(()=>{ if(nav.top()!==pg) return; R.sec++; R.left--; if(R.left<=0){ R.left=30; earn(10,$('.plg',el),el); WK.pop($('.plg',el),1.15); } paint(); },1000);
  $('.stb',el).addEventListener('click',e=>{ if(R.claimed) return; R.claimed=true; const b=e.currentTarget;
    const s=WK.sheet(`<div class="skf">${WK.ic('streak',64)}</div><b class="skn">+45 coins</b><span class="sks">2-day streak&nbsp; ·&nbsp; +50 tomorrow</span><button type="button" class="abs btn w ok2" style="left:20px;top:176px;width:353px;height:54px;font-size:16px">Done</button>`,{h:262,key:'earnS',onClose:()=>{ earn(45,$('.std .now',el)||b,el); streak(); const d=$$('.std>div',el)[1]; WK.spring(0,1,p=>d.style.transform=`scale(${p})`,{response:.4,damping:.55}).done.then(()=>d.style.transform=''); WK.pop($('.stf',el),1.2); }});
    $('.ok2',s.el).addEventListener('click',()=>s.close()); const f=$('.skf',s.el); WK.spring(0,1,p=>f.style.transform=`scale(${p}) rotate(${(1-p)*-20}deg)`,{response:.55,damping:.5}); });
  el.addEventListener('click',e=>{ const b=e.target.closest('.rta'); if(b){ if(b.textContent==='Claim') claimRow(b,el); else if(b.textContent==='Go') go(); return; } if(e.target.closest('.seeall')) challenges(el); });
  $('.wex',el).addEventListener('click',()=>exchange(el));
  stickers($('.rp1>div',el),pg);
  const on=p=>{ const t=clamp(p,0,1), m=i=>hts[i].offsetLeft+hts[i].offsetWidth/2-6; hu.style.transform=`translateX(${lerp(m(0),m(1),t)}px) scaleX(${1+Math.sin(t*Math.PI)*.9})`; hts[0].style.opacity=lerp(.95,.38,t); hts[1].style.opacity=lerp(.38,.95,t); };
  let seen=false; const pager=WK.pager($('.rpg',el),$('.rtk',el),{n:2,i:o.i||0,on,can:s=>!s.target.closest('.seg')&&!(s.dir==='right'&&s.x0<34),change:k=>{ pg.key=k?'stick':['earnT','earnP','earnC'][seg]; WK.at(pg.key); if(k&&R.newStk){ R.newStk=false; setTimeout(()=>newSticker(),700); } }});
  hts.forEach((b,k)=>b.addEventListener('click',()=>pager.go(k)));
  pg.onGone=()=>{ clearInterval(iv); cur=null; }; pg.onShow=()=>{ list.innerHTML=T()[seg][0]; dots(); $('.wbal',el).textContent=num(S.coins); paint(); on(pager.p); };
  requestAnimationFrame(()=>on(pager.p)); return nav.push(pg,{as:o.as}); };

/* ---- exchange ---- */
function exchange(el){ const OP=[[50,500],[100,1000],[200,2000]]; let k=1;
  const s=WK.sheet(`<b class="exh">Exchange for credits</b><span class="exb">${coin(12)} ${num(S.coins)} coins</span><div class="exo">${OP.map((x,i)=>`<button type="button" class="${i===1?'on':''}"><b>${x[0]}</b><u>credits</u><span>${num(x[1])} coins</span></button>`).join('')}</div><span class="exn">10 coins = 1 credit. Up to 200 credits a week.</span><button type="button" class="abs btn w exg" style="left:20px;top:240px;width:353px;height:54px;font-size:16px">Exchange 1,000 coins</button>`,{h:329,key:'exch'});
  const bs=$$('.exo button',s.el), g=$('.exg',s.el); const set=i=>{ k=i; bs.forEach((b,j)=>b.classList.toggle('on',j===i)); g.textContent=`Exchange ${num(OP[i][1])} coins`; g.disabled=OP[i][1]>S.coins; WK.pop(bs[i],1.05); };
  bs.forEach((b,i)=>b.addEventListener('click',()=>set(i)));
  g.addEventListener('click',async()=>{ g.innerHTML='<i class="spin"></i>'; await wait(700); const a=S.coins; S.coins-=OP[k][1]; const bal=$('.wbal',el); WK.tween(700,t=>bal.textContent=num(Math.round(lerp(a,S.coins,t)))); await s.close();
    const d=WK.sheet(`<div class="exd">EXCHANGED</div><b class="skn" style="top:78px">+${OP[k][0]} credits</b><span class="sks" style="top:126px">Added to your Studio account</span><button type="button" class="abs btn w u1" style="left:20px;top:158px;width:353px;height:54px;font-size:16px">Use in Studio</button><button type="button" class="abs btn u2" style="left:20px;top:222px;width:353px;height:34px;font-size:14px;font-weight:500;opacity:.6">Done</button>`,{h:279,key:'exched'});
    WK.confetti(d.wrap); const n=$('.skn',d.el); WK.spring(0,1,p=>n.style.transform=`scale(${.6+.4*p})`,{response:.45,damping:.5}); $('.u1',d.el).addEventListener('click',()=>d.close()); $('.u2',d.el).addEventListener('click',()=>d.close()); }); }

/* ---- all challenges ---- */
function challenges(back){ const pg=WK.page('chall',`<div class="scroll chs"><div><h5>Ready to claim</h5>${row('c1','rank','Reach Top 10 in a game','',c(200),'#3',null,act('c1',200,'Claim'))}<h5>In progress</h5>${row('x1','rank','Reach #1 in a game','',c(500),'Best #3',null,'Go')}${row('x2','starS','Beat your best 10 times','',c(100),'7/10',.7,'Go')}${row('x3','sparkle','Play 7 days in a row','',c(150),'4/7',.58,'Go')}${row('x4','gameL','Play 100 different games','',c(500),'52/100',.52,'Go')}<h5>Completed</h5>${row('x5','rank','Reach Top 100 in a game','',c(100),'#3',null,'Done')}</div></div><div class="rtop"><button type="button" class="rback" data-back aria-label="Back">${WK.ic('back2',24)}</button><b class="rtt">Challenges</b></div>`,{as:'push'});
  pg.el.addEventListener('click',e=>{ const b=e.target.closest('.rta'); if(!b) return; if(b.textContent==='Claim') claimRow(b,pg.el); else if(b.textContent==='Go') go(); }); nav.push(pg); }

/* ---- stickers ---- */
const ST=[['like','First like'],['disc','Disc',1],['star','Star',1],['splash','Splash',1],['mystery','Mystery box',1],['globe','Globe',1],['pc','Retro PC',1],['bug','Pixel bug',1],['zap','Zap',1],['ghost','Ghost',1],['sayhi','Say hi'],['coin','Coin'],['snack','Snack']];
const NO=[['Hit Maker','1k plays on a game'],['Crowd Fave','1k likes in total'],['Party Host','Host a party room'],['World Wanderer','52 of 100 games'],['On a Roll','4 of 7 days'],['Studio Pro','Publish 10 games'],['Jam Winner','Win a game jam']];
const LAU=f=>`<svg class="lau ${f}" width="41" height="73" viewBox="0 0 41 73" fill="none"><path d="M29.350 68.670 25.350 66.170 21.750 63.170 18.550 59.570 15.950 55.670 13.850 51.370 12.350 46.870 11.550 42.270 11.350 37.470 11.850 32.770 13.050 28.170 14.750 23.770 17.150 19.670 20.050 15.870 23.450 12.670 27.350 9.870 31.550 7.570" stroke="#B8996B" stroke-opacity=".8" stroke-width="1.400" stroke-linecap="round"/><g fill="#B8996B">${[[21.33,68.91,3.25,7,92.5],[26.08,61.87,2.75,6,155.5],[12.09,58.3,3.25,7,113.5],[19.06,53.42,2.75,6,176.5],[7.26,45.08,3.25,7,134.5],[15.51,43.02,2.75,6,-162.5],[7.5,31,3.25,7,155.5],[15.94,32.04,2.75,6,-141.5],[12.76,17.95,3.25,7,176.5],[20.27,21.94,2.75,6,-120.5],[22.36,7.65,3.25,7,-162.5],[27.93,14.06,2.75,6,-99.5],[33.72,6.72,3,6.5,-110]].map(a=>`<ellipse cx="${a[0]}" cy="${a[1]}" rx="${a[2]}" ry="${a[3]}" transform="rotate(${a[4]} ${a[0]} ${a[1]})" opacity="${a[2]===2.75?.75:.95}"/>`).join('')}</g></svg>`;
function stickers(box,pg){ const inS=k=>WK.meStk?WK.meStk.has(k):!!(ST.find(x=>x[0]===k)||[])[2];
  box.innerHTML=`<div class="beam"></div><div class="stn">13</div><div class="stt">Stickers</div>${LAU('l')}${LAU('r')}<p class="stp">13 of 20 collected · make, publish<br>and play to get more</p><h5 class="sh1">Collected <u>13</u></h5><div class="sgr">${ST.map(x=>`<button type="button" class="sit" data-k="${x[0]}"><i><img src="${K+x[0]}.webp" alt=""></i><b>${x[1]}</b>${x[0]==='like'?'<em>New</em>':inS(x[0])?'<span>In your space</span>':''}</button>`).join('')}</div><h5 class="sh2">Not yet <u>7</u></h5><div class="sgr n">${NO.map((x,i)=>`<div class="sit"><i><img class="nsi" src="${I}ns-${i}.webp" alt=""></i><b>${x[0]}</b><span>${x[1]}</span></div>`).join('')}</div>`;
  box.addEventListener('click',e=>{ const b=e.target.closest('button.sit'); if(!b) return; const im=$('img',b); WK.spring(0,0,p=>im.style.transform=`translateY(${-Math.abs(p)*.6}px) rotate(${p*.35}deg)`,{v:420,response:.5,damping:.32}).done.then(()=>im.style.transform=''); if(b.dataset.k==='like'){ setTimeout(newSticker,180); } }); }
function newSticker(){ const pg=WK.page('newStick',`<div class="nsb"></div><div class="nsg"></div><img class="nsh" src="${K}like.webp" alt="">${[[73,217,22],[312,187,16],[295,266,11],[65,406,13],[325,390,22]].map((s,i)=>`<i class="nsp ${i===0||i===4?'lm':''}" style="left:${s[0]-s[2]/2}px;top:${s[1]-s[2]/2}px;width:${s[2]}px;height:${s[2]}px;animation-delay:${i*.35}s"></i>`).join('')}<div class="nst">NEW STICKER</div><b class="nsn">Explorer</b><span class="nsx">You played 50 games&nbsp; ·&nbsp; 2026.11.18</span><button type="button" class="abs btn w nsa" style="left:20px;top:699px;width:353px;height:54px;font-size:16px">Add to profile</button><button type="button" class="abs nsl">Later — it waits in your sticker library</button>`,{as:'fade'}); pg.see=true;
  const el=pg.el, im=$('.nsh',el); pg.onShow=()=>{}; WK.spring(0,1,p=>im.style.transform=`scale(${p}) rotate(${(1-p)*-60}deg)`,{response:.7,damping:.52});
  WK.track(el,{axis:'x',over:true,move:s=>im.style.transform=`perspective(700px) rotateY(${s.dx*.5}deg)`,end:s=>{ const a=s.dx*.5; WK.spring(a,0,q=>im.style.transform=`perspective(700px) rotateY(${q}deg)`,{response:.6,damping:.4}); }});
  $('.nsl',el).addEventListener('click',()=>nav.pop()); $('.nsa',el).addEventListener('click',()=>{ nav.trim(0); WK.tab(3,{quiet:true}); nav.pop({as:'fade'}).then(()=>WK.meAdd&&WK.meAdd('like')); });
  nav.push(pg); }
WK.newSticker=newSticker;
})();
