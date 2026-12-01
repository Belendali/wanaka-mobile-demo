/* root page, guide, fit */
(()=>{
const WK=window.WK, {$,$$,h}=WK, nav=WK.nav, app=$('#app'), W=393, H=852;
/* guide */
const FLOWS=WK.FLOWS||[
 ['AI 做游戏','点输入框会自动打字（自己敲键盘就换成你打的）→ 发送 → 制作 → Play 真能玩 → Pause 点画面写评论 → Send 后可以继续玩，点左上角返回对话看 V2 → Publish。',()=>{ WK.cs.left=WK.cs.built=false; WK.cs.first='game'; return WK.openCreate(0,{as:'none'}); }],
 ['AI 做 3D 模型','点输入框会自动打字 → 发送 → 出 4 张图 → 点一张 → Make it 3D → 做好后拖着转、点一下它会动 → View 放大看，双指缩放。',()=>{ WK.cs.left=WK.cs.built=false; WK.cs.first='asset'; return WK.openCreate(0,{as:'none'}); }],
 ['发游戏','选 Dark Room，左右滑 Game / Video / Pictures → Next → Post。选 Deep Feast 可以现场 Make a video。',()=>WK.openCreate(1,{as:'none'})],
 ['发视频','点 0:15 那格 → Sound、Text、Trim 都能用，文字可以拖 → Next → Post。',()=>WK.openCreate(2,{as:'none'})],
 ['发照片','连点几张照片 → Next → 左右滑、加文字和音乐 → 选游戏 → Post。',()=>WK.openCreate(2,{as:'none'})],
 ['首页上下滑','上下滑换游戏（鼠标拖、滚轮都行）。往下看时上下栏会变小；双击点赞，点评论时画面缩上去继续动。点小猫 ＋ 打开 Create。',()=>{}],
 ['点赞、评论、转发','点赞（或双击画面）、收藏、评论、转发都能点。评论能自己写、能发；收藏后点 View 会去 Library。等 1.5 秒右下角出现 Play full game。',()=>{}],
 ['Topic rooms','Top | For you | Rooms 左右滑。Rooms 里上面的分类能筛选；点 Join 进游戏页 → Join room → 手机自动横过来 → 进游戏，◉ 退出。',()=>{ WK.homePane(2); }],
 ['Reward center','首页右上角礼物进来。Claim 领金币、Exchange 换 credits、三个任务页都能切；右边 Stickers 会弹新贴纸。',()=>WK.openRewards({as:'none'})],
 ['Search','首页、Library、Chats 左上（右上）角的放大镜。会自动打 wana，自己打字就换成你的。',()=>WK.openSearch()],
 ['Library','Installed / Saved / History / Updates 能切，下载按钮转圈，Update all 会一条条更新。左滑是 Media，点视频放大、下拉关。',()=>WK.tab(1,{quiet:true})],
 ['Chat','右上角 ＋：新聊天、新群、邀请。Fishing trip 里发 Build it，三个助手一起做游戏；再发 @Wana 只改一处。左上筛选能只看助手。',()=>WK.tab(2,{quiet:true})],
 ['Me','贴纸掉下来，点一下抛起来；拖 3D 会转。Edit stickers 增减贴纸，Edit avatar 自拍生成新 3D。下面四个列表左右滑。',()=>WK.tab(3,{quiet:true})]];
const say=$('#say'), box=$('#flows');
FLOWS.forEach((f,i)=>{ const b=h(`<button type="button">${f[0]}</button>`); b.addEventListener('click',()=>{ $$('button',box).forEach(x=>x.classList.toggle('on',x===b)); say.textContent=f[1]; WK.music.stop(); nav.reset(); WK.xp&&WK.xp.reset(); WK.feed.reset(); WK.madeReset(); WK.libReset(); WK.rewardsReset(); WK.chatsReset(); WK.meReset(); f[2](); }); box.appendChild(b); });
/* fit */
const fit0={land:false,t:0};
const standalone=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches, touchy='ontouchstart' in window;
WK.fit=()=>{ const R=document.documentElement, w=$('#devwrap'), d=$('#device'), side=innerWidth>innerHeight, phone=touchy?Math.min(innerWidth,innerHeight)<=560:innerWidth<=560, land=!!nav.top().land;
  R.classList.toggle('phone',phone); app.style.clipPath=''; let s;
  if(phone){ const sg=$('.stage'), SW=sg.clientWidth, SH=sg.clientHeight; w.style.width=SW+'px'; w.style.height=SH+'px';
    if(side&&land){ s=Math.min(SW/H,SH/W); d.style.transform=`translate(${((SW-H*s)/2).toFixed(1)}px,${((SH+W*s)/2).toFixed(1)}px) rotate(-90deg) scale(${s.toFixed(4)})`; }
    else if(side){ s=Math.min(SW/W,SH/H); d.style.transform=`translate(${((SW-W*s)/2).toFixed(1)}px,${((SH-H*s)/2).toFixed(1)}px) scale(${s.toFixed(4)})`; }
    else { const top=46, bot=13; s=Math.min(SW/W,SH/(H-top-bot)); app.style.clipPath=`inset(${top}px 0 0 0)`; d.style.transform=`translate(${((SW-W*s)/2).toFixed(1)}px,${(SH-(H-bot)*s).toFixed(1)}px) scale(${s.toFixed(4)})`; } }
  else { const g=$('.guide'), gw=getComputedStyle(g).display==='none'?0:g.offsetWidth+56; if(land!==!!fit0.land){ const tr='.55s cubic-bezier(.3,.9,.3,1)'; d.style.transition='transform '+tr; w.style.transition=`width ${tr},height ${tr}`; clearTimeout(fit0.t); fit0.t=setTimeout(()=>{ d.style.transition=w.style.transition=''; },620); fit0.land=land; }
    if(land){ s=Math.min(1.12,(innerHeight-40)/(W+20),(innerWidth-32-gw)/(H+20)); d.style.transform=`translate(0px,${((W+20)*s).toFixed(1)}px) rotate(-90deg) scale(${s})`; w.style.width=(H+20)*s+'px'; w.style.height=(W+20)*s+'px'; }
    else { s=Math.min(1.12,(innerHeight-40)/(H+20),(innerWidth-32-gw)/(W+20)); d.style.transform=`translate(0px,0px) rotate(0deg) scale(${s})`; w.style.width=(W+20)*s+'px'; w.style.height=(H+20)*s+'px'; } }
  WK.view={scale:s,rot:land&&(side||!phone)?-90:0,landRot:0}; };
addEventListener('resize',WK.fit); addEventListener('orientationchange',()=>setTimeout(WK.fit,300)); if(window.visualViewport) visualViewport.addEventListener('resize',WK.fit); WK.fit(); addEventListener('load',WK.fit);
$('#kb').insertAdjacentHTML('beforeend','');
/* warm the images */
addEventListener('load',()=>setTimeout(()=>{ ['dark','deep','sling','neon','candy','fire','m1','m2','m3','m4','m5','m6','m7','m10','m11','mochi','gfire','gneon','m1'].forEach(n=>{ const i=new Image(); i.src='r1127/img/c-'+n+'.webp'; }); ['dark','feast'].forEach(v=>[1,2,3].forEach(k=>{ const i=new Image(); i.src='r1127/vid/'+v+'-p'+k+'.webp'; })); ['rm-candy','rm-neon','rm-sling','t-roof','emp-cat','qr','team-fish','team-stroll','fr-bowie','fr-mochi','fr-kiki','fr-leo','fr-nana','av-bella','bust-a-still','bust-b-still'].forEach(n=>{ const i=new Image(); i.src='r1127/img/'+n+'.webp'; }); ['me-bg','a1-base','a2','a3','a4-base'].forEach(n=>{ const i=new Image(); i.src='media/me1119/'+n+'.webp'; }); WK.matter&&WK.matter(); WK.bust&&WK.bust.load('a').catch(()=>{}); WK.three&&WK.three().catch(()=>{}); },500));
const q=location.hash.slice(1); if(q==='asset'){ WK.cs.first='asset'; WK.openCreate(0,{as:'none'}); }
const tb={library:1,chats:2,me:3}; if(q in tb) WK.tab(tb[q],{quiet:true}); else if(q==='rooms') WK.homePane(2); else if(q==='rewards') WK.openRewards({as:'none'}); else if(q==='search') WK.openSearch();
const go={create:0,game:0,post:1,media:2}; if(q in go) WK.openCreate(go[q],{as:'none'}); else if(!['home','asset','library','chats','me','rooms','rewards','search'].includes(q)) FLOWS.length&&box.firstChild.click();
})();
