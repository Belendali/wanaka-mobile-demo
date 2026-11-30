/* shared pieces for Create: pager, segments, cat, data, sounds */
(()=>{
const WK=window.WK, {h,$,$$,clamp,lerp,esc}=WK, nav=WK.nav, I='r1127/img/', V='r1127/vid/';
WK.I=I;
WK.icons.loc=[18,'<path d="M9 16.200c-2.600-3-5.400-5.400-5.400-9a5.400 5.400 0 0 1 10.800 0c0 3.600-2.800 6-5.400 9ZM9 5v4.400M6.800 7.200h4.400" fill="none" stroke="currentColor" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round"/>'];
WK.icons.bub2=[24,'<path d="M15.500 4H7.800A3.800 3.800 0 0 0 4 7.800v2.700a3.800 3.800 0 0 0 2.600 3.600V17l3-2.600M12.800 8.600h3.800a3.400 3.400 0 0 1 3.400 3.400v1.600a3.400 3.400 0 0 1-2.200 3.200V20l-3.400-3h-1.600a3.400 3.400 0 0 1-3.400-3.400V12a3.400 3.400 0 0 1 3.400-3.400Z" fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round"/>'];
WK.icons.arrow=[18,'<path d="M15 9H3.500M8 4.200 3.200 9 8 13.800" fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round"/>'];
WK.GAMES={ dark:{name:'Dark Room',cover:I+'c-dark.webp',vid:'dark',dur:15,mine:1,made:1}, deep:{name:'Deep Feast',cover:I+'c-deep.webp',vid:'feast',dur:42,mine:1},
 sling:{name:'Slingshot Menace',cover:I+'c-sling.webp',thumb:I+'c-m11.webp'}, neon:{name:'Wanaka Neon',cover:I+'c-neon.webp',thumb:I+'c-gneon.webp'}, candy:{name:'Candy Cane & Bone',cover:I+'c-candy.webp'}, fire:{name:'WANA: Fire',cover:I+'c-fire.webp',thumb:I+'c-gfire.webp'},
 land:{name:'Wanaka Land 2',cover:I+'c-m1.webp'}, still:{name:'Stillwater Garden',cover:I+'c-m5.webp'} };
WK.CAT=(s=28)=>`<svg class="cat" width="${s}" height="${s}" viewBox="0 0 28 28" fill="none"><defs><linearGradient id="wkCat" x1="7.200" y1="1.800" x2="15.900" y2="27.900" gradientUnits="userSpaceOnUse"><stop stop-color="#F8F07C"/><stop offset=".5" stop-color="#D4EC6A"/><stop offset="1" stop-color="#9FDCCE"/></linearGradient></defs><path d="M14 24.100C10.300 24.150 7.200 24.430 4.030 22.520 1.810 21.190.875 18.800.875 16.220.875 13.470 2.780 11.860 4.030 9.400 5 7.470 5.590 5.970 6.920 4.270 7.240 3.870 7.820 3.750 8.300 3.960 9.720 4.580 10.350 5.740 11.770 6.380 12.520 6.720 13.180 6.510 14 6.510 14.770 6.510 15.370 6.630 16.100 6.380 17.670 5.830 18.550 4.810 20.150 4.350 20.660 4.210 21.220 4.400 21.520 4.840 22.610 6.450 22.860 7.920 23.710 9.660 24.910 12.090 27.070 13.510 27.130 16.220 27.180 18.720 26.110 20.970 23.980 22.260 20.790 24.170 17.720 24.050 14 24.100Z" fill="url(#wkCat)"/><g class="eyes" fill="#140F0F"><path d="M13.870 13.490c.4-.03.740.28.770.67.070.97-.880 1.830-2.130 1.920-1.240.09-2.310-.63-2.370-1.600-.03-.4.270-.74.670-.77l3.060-.22Z"/><path d="M21.990 12.950c.4-.04.750.25.780.65.080.970-.860 1.840-2.100 1.950-1.240.1-2.320-.59-2.400-1.560-.04-.4.260-.75.650-.78l3.070-.26Z"/></g></svg>`;

/* ---- pager: pages follow the finger ---- */
WK.pager=(host,tr,o)=>{ // o:{n,w,i,on(p),can(s),change(i),over}
  const w=o.w||393; let p=o.i||0, i=p, a=null, p0=0;
  const set=q=>{ p=q; tr.style.transform=`translate3d(${-q*w}px,0,0)`; if(o.on) o.on(q); };
  const go=(k,v,quiet)=>{ k=clamp(k,0,o.n-1); const ch=k!==i; i=k; if(a) a.stop(); a=WK.spring(p,k,set,{v:v||0,response:.36}); if(ch&&o.change&&!quiet) o.change(k); return a.done; };
  WK.track(host,{axis:'x',can:s=>{ if(o.can&&!o.can(s)) return false; if(i===0&&s.dir==='right'&&o.edge!==true) return false; return true; },
    start:()=>{ if(a) a.stop(); p0=p; },
    move:s=>{ let q=p0-s.dx/w; if(q<0) q=-WK.rubber(-q*w,w)/w; if(q>o.n-1) q=o.n-1+WK.rubber((q-o.n+1)*w,w)/w; set(q); },
    end:s=>{ const v=-s.vx/w; let k=Math.round(p+v*.16); k=clamp(k,Math.round(p0)-1,Math.round(p0)+1); go(k,v); }});
  set(p);
  return {go,set,jump(k){ if(a) a.stop(); i=k; set(k); },get i(){return i},get p(){return p}};
};
/* ---- segmented control: the pill slides, can be dragged ---- */
WK.seg=(labels,o)=>{ // o:{x,y,w,h,pad,i,cls,change(i),free}
  const pad=o.pad==null?4:o.pad, n=labels.length, cw=(o.w-pad*2)/n;
  const el=h(`<div class="seg ${o.cls||''}" style="left:${o.x}px;top:${o.y}px;width:${o.w}px;height:${o.h}px;padding:0 ${pad}px;box-sizing:border-box"><i style="left:${pad}px;top:${pad}px;width:${cw}px;height:${o.h-pad*2}px"></i>${labels.map(l=>`<button type="button">${l}</button>`).join('')}</div>`), pill=$('i',el), bs=$$('button',el);
  let p=o.i||0, i=p, a=null;
  const set=q=>{ p=q; pill.style.transform=`translateX(${q*cw}px)`; const k=Math.round(q); bs.forEach((b,j)=>b.classList.toggle('on',j===k)); };
  const go=(k,quiet)=>{ const ch=k!==i; i=k; if(a) a.stop(); if(!quiet&&o.change&&ch) o.change(k); if(!o.linked||quiet==='anim') a=WK.spring(p,k,set,{response:.32,damping:.86}); };
  bs.forEach((b,j)=>b.addEventListener('click',()=>go(j)));
  let p0=0; WK.track(el,{axis:'x',over:true,start:()=>{ if(a) a.stop(); p0=p; },move:s=>{ const q=clamp(p0+s.dx/cw,-.04,n-.96); set(q); if(o.drag) o.drag(q); },end:s=>{ const k=clamp(Math.round(p+s.vx/cw*.1),0,n-1); const ch=k!==i; i=k; if(a) a.stop(); if(ch&&o.change) o.change(k); if(!o.linked) a=WK.spring(p,k,set,{response:.32,damping:.86}); else if(!ch&&o.change) o.change(k); }});
  set(p); return {el,set:q=>{ i=Math.round(q); set(q); },get i(){return i}};
};
WK.who=(y,change)=>WK.seg(['Everyone','Friends','Only me'],{x:20,y,w:353,h:44,cls:'who',change});
/* text typed by itself, stops as soon as the person types */
WK.autotype=(inp,text,o={})=>{ let dead=false, n=0, mine=inp.value; const fire=()=>inp.dispatchEvent(new Event('input',{bubbles:true}));
  const key=e=>{ if(!dead&&e.isTrusted!==false){ dead=true; if(!o.keep){ inp.value=''; fire(); } } };
  const kd=e=>{ if(['Shift','Meta','Control','Alt','Enter','Escape','Tab'].includes(e.key)) return; key(e); };
  inp.addEventListener('keydown',kd); const kb=$('#kb'); const kp=e=>{ if(e.target.closest('.k')) key(e); }; kb.addEventListener('pointerdown',kp,true);
  const stop=()=>{ dead=true; inp.removeEventListener('keydown',kd); kb.removeEventListener('pointerdown',kp,true); };
  const step=()=>{ if(dead||!inp.isConnected){ stop(); return; } if(n>=text.length){ stop(); if(o.done) o.done(); return; }
    const k=o.word?Math.max(1,(text.indexOf(' ',n+1)<0?text.length:text.indexOf(' ',n+1))-n):1; n+=k; inp.value=text.slice(0,n); fire(); if(inp===document.activeElement) inp.setSelectionRange(n,n); inp.scrollTop=1e4;
    setTimeout(step,o.word?150:26+Math.random()*38); };
  setTimeout(()=>{ if(!dead) step(); },o.delay==null?520:o.delay); return {stop}; };
WK.play=WK.play||(v=>{ const p=v&&v.play(); if(p) p.catch(()=>{}); });
/* a game's moving picture: clip, or its cover slowly moving */
WK.motion=(id,cls)=>{ const g=WK.GAMES[id]; return g&&g.vid?WK.vid(g.vid,'cv '+(cls||'')):`<img class="cv kbn" src="${g?g.cover:id}" alt="">`; };

/* ---- music: short loops made in code (only after a tap) ---- */
let ac=null, timer=0, out=null;
const SONGS=WK.SONGS=[
 {n:'Lo-fi Lagoon',by:'Wana Sounds',d:'0:30',g:'#9fdcce,#4fa6ff',bpm:78,w:'triangle',k:[57,60,64,67,0,64,60,0,53,57,60,64,0,60,57,0],b:[45,0,0,0,41,0,0,0]},
 {n:'8-bit Dash',by:'Pixel Pop',d:'0:24',g:'#ff8db6,#ff7f66',bpm:140,w:'square',k:[72,0,76,79,84,79,76,0,74,0,77,81,86,81,77,0],b:[48,48,55,48,50,50,57,50]},
 {n:'Deep Blue',by:'Calm Club',d:'0:45',g:'#66d4ff,#8c9bff',bpm:64,w:'sine',k:[62,0,69,0,74,0,69,0,60,0,67,0,72,0,67,0],b:[38,0,0,0,36,0,0,0]},
 {n:'Arcade Night',by:'Neon Row',d:'0:38',g:'#b78cff,#ff8fc8',bpm:118,w:'sawtooth',k:[57,0,60,64,57,0,60,65,55,0,59,62,55,0,59,64],b:[33,33,45,33,31,31,43,31]},
 {n:'Sunny Loop',by:'Wana Sounds',d:'0:20',g:'#ffd84d,#fd9a3a',bpm:104,w:'triangle',k:[67,71,74,0,79,0,74,71,65,69,72,0,77,0,72,69],b:[43,0,50,0,41,0,48,0]},
 {n:'Boss Fight',by:'8 Bit Crew',d:'0:33',g:'#ff5a5a,#ff6fa8',bpm:156,w:'square',k:[52,52,64,52,51,51,63,51,50,50,62,50,55,57,58,59],b:[28,28,40,28,27,27,39,27]}];
WK.music={now:-1,play(i){ WK.music.stop(); const s=SONGS[i]; if(!s) return; WK.music.now=i; try{ ac=ac||new (window.AudioContext||window.webkitAudioContext)(); ac.resume(); }catch(_){ return; }
   out=ac.createGain(); out.gain.value=.16; const lp=ac.createBiquadFilter(); lp.frequency.value=s.w==='square'||s.w==='sawtooth'?2400:5000; out.connect(lp); lp.connect(ac.destination);
   const st=60/s.bpm/2; let t=ac.currentTime+.06, n=0; const g0=out;
   const note=(m,w,at,len,vol)=>{ const o=ac.createOscillator(), g=ac.createGain(); o.type=w; o.frequency.value=440*Math.pow(2,(m-69)/12); g.gain.setValueAtTime(0,at); g.gain.linearRampToValueAtTime(vol,at+.012); g.gain.exponentialRampToValueAtTime(.001,at+len); o.connect(g); g.connect(g0); o.start(at); o.stop(at+len+.05); };
   const hat=(at,vol,f)=>{ const b=ac.createBufferSource(), bf=ac.createBuffer(1,2205,44100), d=bf.getChannelData(0); for(let k=0;k<2205;k++) d[k]=(Math.random()*2-1)*Math.pow(1-k/2205,4); b.buffer=bf; const g=ac.createGain(), hp=ac.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=f; g.gain.value=vol; b.connect(hp); hp.connect(g); g.connect(g0); b.start(at); };
   timer=setInterval(()=>{ while(t<ac.currentTime+.25){ const m=s.k[n%s.k.length], b=s.b[Math.floor(n/2)%s.b.length]; if(m) note(m,s.w,t,st*1.7,s.w==='square'?.28:s.w==='sawtooth'?.24:.6); if(n%2===0&&b) note(b,'triangle',t,st*2.2,.8); if(n%4===2) hat(t,.5,1800); hat(t,n%2?.12:.22,7000); if(n%4===0) note(31,'sine',t,.16,1.1); t+=st; n++; } },60); },
  stop(){ clearInterval(timer); WK.music.now=-1; if(out){ const o=out; out=null; try{ o.gain.setTargetAtTime(0,ac.currentTime,.05); setTimeout(()=>o.disconnect(),400); }catch(_){} } }};
WK.confetti=host=>{ const c=['#FEDE66','#9FDCCE','#FF8DB6','#C0F000','#8C9BFF','#FD9A3A']; for(let i=0;i<34;i++){ const e=h(`<i class="conf" style="left:${196+(Math.random()-.5)*120}px;top:270px;background:${c[i%c.length]}"></i>`); host.appendChild(e); const vx=(Math.random()-.5)*520, vy=-260-Math.random()*420, r=Math.random()*900-450; const T=1.3+Math.random()*.7; WK.tween(T*1000,t=>{ const s=t*T; e.style.transform=`translate(${vx*s}px,${vy*s+620*s*s}px) rotate(${r*s}deg) rotateX(${r*2*s}deg)`; e.style.opacity=t>.75?(1-t)*4:1; },t=>t).then(()=>e.remove()); } };
})();
