/* #1 #2 #3 #4 open one version · the two video looks */
(()=>{ const WK=window.WK, say=document.querySelector('#say'), d=WK.h('<div class="vlook"><span>视频样式</span><button type="button" class="on">卡片</button><button type="button">铺满</button></div>'); say.after(d); const b=[...d.querySelectorAll('button')]; b.forEach((x,i)=>x.addEventListener('click',()=>{ b.forEach(y=>y.classList.toggle('on',y===x)); WK.xp.look(i===1); })); })();
(()=>{ const go=()=>{ const n=+location.hash.slice(1); if(n>=1&&n<=4) document.querySelector('#flows').children[n-1].click(); }; const first=window.WK_HASH; if(first>=1&&first<=4) document.querySelector('#flows').children[first-1].click(); addEventListener('hashchange',()=>{ if(+location.hash.slice(1)!==WK.xp.m) go(); }); })();
/* phone browser: the document is made taller, one swipe up hides the browser's bars, then it locks there */
(()=>{ const R=document.documentElement, WK=window.WK, stage=document.querySelector('.stage');
  if(!('ontouchstart' in window)||navigator.standalone===true||matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches||!R.classList.contains('phone')) return;
  try{ history.scrollRestoration='manual'; }catch(e){}
  const tall=document.createElement('div'); tall.className='xfs-tall'; document.body.appendChild(tall); R.classList.add('xfs');
  const ov=WK.h('<div class="xfs-ov"><div class="xfs-in"><svg width="40" height="44" viewBox="0 0 40 44" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 20 20 6l14 14M6 38l14-14 14 14"/></svg><b>Swipe up</b><span>to hide the browser bars</span></div><button type="button">Skip</button></div>'); document.body.appendChild(ov);
  const NEED=140; let lock=false, down=0, w=innerWidth, top=innerHeight;
  const set=v=>{ lock=v; R.classList.toggle('xfs-on',v); ov.style.opacity=''; if(v){ w=innerWidth; top=innerHeight; } setTimeout(WK.fit,60); setTimeout(WK.fit,420); };
  const look=()=>{ if(lock) return; ov.style.opacity=String(Math.max(0,1-scrollY/(NEED*1.6))); if(!down&&scrollY>=NEED) set(true); };
  addEventListener('scroll',look,{passive:true});
  ov.lastChild.addEventListener('click',()=>set(true));
  /* the page is taller than the screen: keep the stage as tall as what is really visible */
  const size=()=>{ if(stage.clientHeight<innerHeight-1||stage.style.height) stage.style.height=innerHeight+'px';
    if(innerWidth!==w){ w=innerWidth; top=innerHeight; } top=Math.max(top,innerHeight);
    const a=document.activeElement, typing=a&&/^(INPUT|TEXTAREA)$/.test(a.tagName);
    if(lock&&!typing&&innerHeight>innerWidth&&top-innerHeight>44){ scrollTo(0,0); top=innerHeight; set(false); }   /* the bars came back */
    WK.fit(); };
  addEventListener('resize',size); if(window.visualViewport) visualViewport.addEventListener('resize',size);
  /* locked: a finger never moves the document, only the lists inside the app */
  let x0=0,y0=0,own=null;
  const free=(el,dx,dy)=>{ for(;el&&el!==document.body;el=el.parentElement){ if(/^(INPUT|TEXTAREA)$/.test(el.tagName)) return true; const c=getComputedStyle(el);
    if(Math.abs(dy)>=Math.abs(dx)){ if(/auto|scroll/.test(c.overflowY)&&el.scrollHeight>el.clientHeight+1) return dy>0?el.scrollTop>0:el.scrollTop+el.clientHeight<el.scrollHeight-1; }
    else if(/auto|scroll/.test(c.overflowX)&&el.scrollWidth>el.clientWidth+1) return true; } return false; };
  const C={passive:true,capture:true};
  addEventListener('touchstart',e=>{ down=e.touches.length; x0=e.touches[0].clientX; y0=e.touches[0].clientY; own=null; },C);
  addEventListener('touchmove',e=>{ if(!lock||!e.cancelable) return; const dx=e.touches[0].clientX-x0, dy=e.touches[0].clientY-y0; if(own===null&&Math.abs(dx)+Math.abs(dy)>2) own=e.touches.length===1&&free(e.target,dx,dy); if(!own) e.preventDefault(); },{passive:false,capture:true});
  const up=e=>{ down=e.touches.length; look(); }; addEventListener('touchend',up,C); addEventListener('touchcancel',up,C);
  addEventListener('load',()=>{ if(!lock) scrollTo(0,0); });
  addEventListener('orientationchange',()=>setTimeout(()=>{ w=innerWidth; top=innerHeight; },350));
  window.WK_FS={get lock(){ return lock; },skip:()=>set(true)}; })();
