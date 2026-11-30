/* root page, guide, fit */
(()=>{
const WK=window.WK, {$,$$,h}=WK, nav=WK.nav, app=$('#app'), W=393, H=852;
const root=$('#root');
root.innerHTML=`<img class="abs" style="left:0;top:0;width:393px;height:852px" src="media/1127/foryou.webp" alt="For you"><div class="vcard">${WK.vid('dark','cv')}</div><button type="button" id="plus" aria-label="Create"></button>`;
$('#plus').addEventListener('click',()=>WK.openCreate(0));
WK.rootKey=()=>'foryou';
/* guide */
const FLOWS=[
 ['AI 做游戏','点输入框会自动打字（自己敲键盘就换成你打的）→ 发送 → 制作 → Play 真能玩 → Pause 点画面写评论 → Send 做 V2 → Publish。',()=>{ WK.cs.left=WK.cs.built=false; return WK.openCreate(0,{as:'none'}); }],
 ['发游戏','选 Dark Room，左右滑 Game / Video / Pictures → Next → Post。选 Deep Feast 可以现场 Make a video。',()=>WK.openCreate(1,{as:'none'})],
 ['发视频','点 0:15 那格 → Sound、Text、Trim 都能用，文字可以拖 → Next → Post。',()=>WK.openCreate(2,{as:'none'})],
 ['发照片','连点几张照片 → Next → 左右滑、加文字和音乐 → 选游戏 → Post。',()=>WK.openCreate(2,{as:'none'})],
 ['从首页进','点中间的小猫 ＋ 打开 Create。',()=>{}]];
const say=$('#say'), box=$('#flows');
FLOWS.forEach((f,i)=>{ const b=h(`<button type="button">${f[0]}</button>`); b.addEventListener('click',()=>{ $$('button',box).forEach(x=>x.classList.toggle('on',x===b)); say.textContent=f[1]; WK.music.stop(); nav.reset(); WK.madeReset(); f[2](); }); box.appendChild(b); });
/* fit */
const standalone=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches, touchy='ontouchstart' in window;
WK.fit=()=>{ const R=document.documentElement, w=$('#devwrap'), d=$('#device'), side=innerWidth>innerHeight, phone=touchy?Math.min(innerWidth,innerHeight)<=560:innerWidth<=560;
  R.classList.toggle('phone',phone); app.style.clipPath=''; let s;
  if(phone){ const sg=$('.stage'), SW=sg.clientWidth, SH=sg.clientHeight; w.style.width=SW+'px'; w.style.height=SH+'px';
    if(side){ s=Math.min(SW/W,SH/H); d.style.transform=`translate(${((SW-W*s)/2).toFixed(1)}px,${((SH-H*s)/2).toFixed(1)}px) scale(${s.toFixed(4)})`; }
    else { const top=46, bot=13; s=Math.min(SW/W,SH/(H-top-bot)); app.style.clipPath=`inset(${top}px 0 0 0)`; d.style.transform=`translate(${((SW-W*s)/2).toFixed(1)}px,${(SH-(H-bot)*s).toFixed(1)}px) scale(${s.toFixed(4)})`; } }
  else { const g=$('.guide'), gw=getComputedStyle(g).display==='none'?0:g.offsetWidth+56; s=Math.min(1.12,(innerHeight-40)/(H+20),(innerWidth-32-gw)/(W+20)); d.style.transform=`scale(${s})`; w.style.width=(W+20)*s+'px'; w.style.height=(H+20)*s+'px'; }
  WK.view={scale:s,rot:0,landRot:0}; };
addEventListener('resize',WK.fit); addEventListener('orientationchange',()=>setTimeout(WK.fit,300)); if(window.visualViewport) visualViewport.addEventListener('resize',WK.fit); WK.fit(); addEventListener('load',WK.fit);
$('#kb').insertAdjacentHTML('beforeend','');
/* warm the images */
addEventListener('load',()=>setTimeout(()=>{ ['dark','deep','sling','neon','candy','fire','m1','m2','m3','m4','m5','m6','m7','m10','m11','mochi','gfire','gneon'].forEach(n=>{ const i=new Image(); i.src='r1127/img/c-'+n+'.webp'; }); ['dark','feast'].forEach(v=>[1,2,3].forEach(k=>{ const i=new Image(); i.src='r1127/vid/'+v+'-p'+k+'.webp'; })); WK.three&&WK.three().catch(()=>{}); },500));
const q=location.hash.slice(1), go={create:0,game:0,post:1,media:2}; if(q in go) WK.openCreate(go[q],{as:'none'}); else if(q!=='home') FLOWS.length&&box.firstChild.click();
})();
