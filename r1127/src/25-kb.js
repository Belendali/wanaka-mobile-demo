/* The phone keyboard, drawn in the app. Real <input>/<textarea> underneath (inputmode=none), so caret, selection, paste and a hardware keyboard work. */
(()=>{
const WK=window.WK, $=WK.$, app=$('#app'), el=$('#kb');
const L={ a:['qwertyuiop','asdfghjkl','zxcvbnm'], n:['1234567890','-/:;()$&@"','.,?!\''], s:['[]{}#%^*+=','_\\|~<>€£¥•','.,?!\''] };
const SH={a:['⇧'],n:['#+='],s:['123']};
let inp=null, mode='a', caps=false, lock=false, open=false, opt={}, type='text', rep=0;
const KH={text:291,num:291};
function key(k,cls,w,label){ return `<button type="button" class="k ${cls||''}" data-k="${WK.esc(k)}" style="${w?`width:${w}px`:''}" tabindex="-1">${label||WK.esc(k)}</button>`; }
const DEL='<svg width="23" height="17" viewBox="0 0 23 17"><path d="M7.600.8 1 8.500l6.600 7.700c.300.300.700.500 1.100.500H20a2.200 2.200 0 0 0 2.200-2.200V2.500A2.200 2.200 0 0 0 20 .300H8.700c-.400 0-.800.200-1.100.500ZM11.200 5.300l6.200 6.400M17.400 5.300l-6.200 6.400" fill="none" stroke="#fff" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const SHIFT=f=>`<svg width="19" height="17" viewBox="0 0 19 17"><path d="M9.500 1 1.500 9h3.700v5.200c0 .9.700 1.600 1.600 1.600h5.400c.9 0 1.600-.7 1.600-1.600V9h3.700L9.500 1Z" fill="${f?'#111':'none'}" stroke="${f?'#111':'#fff'}" stroke-width="1.500" stroke-linejoin="round"/></svg>`;
function draw(){
  if(type==='num'){ el.innerHTML='<div class="np">'+[['1',''],['2','ABC'],['3','DEF'],['4','GHI'],['5','JKL'],['6','MNO'],['7','PQRS'],['8','TUV'],['9','WXYZ']].map(a=>key(a[0],'n',0,`<b>${a[0]}</b><i>${a[1]}</i>`)).join('')+'<span></span>'+key('0','n',0,'<b>0</b>')+key('⌫','n bare',0,DEL)+'</div>'; return; }
  const r=L[mode], up=mode==='a'&&(caps||lock), c=s=>up?s.toUpperCase():s;
  el.innerHTML=`<div class="kr">${[...r[0]].map(k=>key(c(k))).join('')}</div><div class="kr">${[...r[1]].map(k=>key(c(k))).join('')}</div>`
   +`<div class="kr">${key(mode==='a'?'⇧':mode==='n'?'#+=':'123',mode==='a'?'fn sh'+(up?' on':''):'fn sm',43,mode==='a'?SHIFT(up):'')}<span class="gap"></span>${[...r[2]].map(k=>key(c(k),mode==='a'?'':'wide')).join('')}<span class="gap"></span>${key('⌫','fn',43,DEL)}</div>`
   +`<div class="kr">${key(mode==='a'?'123':'ABC','fn sm',88)}${type==='email'?key('space','sp',0,'space')+key('@','')+key('.',''):key('space','sp',0,'space')}${key('↵','fn sm ret'+(opt.ret&&opt.ret!=='return'?' blue':''),92,opt.ret||'return')}</div><div class="foot"><svg width="26" height="26" viewBox="0 0 26 26"><circle cx="13" cy="13" r="11.500" fill="currentColor"/><circle cx="9" cy="10" r="1.600" fill="#2B2A2C"/><circle cx="17" cy="10" r="1.600" fill="#2B2A2C"/><path d="M7 14.500a6 6 0 0 0 12 0Z" fill="#2B2A2C"/></svg>${WK.ic('mic',26)}</div>`;
}
const fire=()=>inp&&inp.dispatchEvent(new Event('input',{bubbles:true}));
function type1(t){ if(!inp) return; const a=inp.selectionStart==null?inp.value.length:inp.selectionStart, b=inp.selectionEnd==null?a:inp.selectionEnd; if(inp.maxLength>0&&inp.value.length-(b-a)+t.length>inp.maxLength) return;
  inp.setRangeText(t,a,b,'end'); fire(); }
function del(){ if(!inp) return; let a=inp.selectionStart, b=inp.selectionEnd; if(a===b) a=Math.max(0,a-1); if(a===b) return; inp.setRangeText('',a,b,'end'); fire(); }
function ret(){ if(opt.onReturn){ opt.onReturn(inp); } else if(inp&&inp.tagName==='TEXTAREA') type1('\n'); else hide(); }
function press(k){
  if(k==='⌫') return del(); if(k==='↵') return ret();
  if(k==='⇧'){ const now=performance.now(); if(now-(press.t||0)<320){ lock=true; caps=true; } else { caps=!(caps||lock); lock=false; } press.t=now; return draw(); }
  if(k==='123'){ mode='n'; return draw(); } if(k==='ABC'){ mode='a'; return draw(); } if(k==='#+='){ mode='s'; return draw(); }
  if(k==='space'){ const v=inp.value, p=inp.selectionStart; if(v[p-1]===' '&&/[a-z0-9]/i.test(v[p-2]||'')){ del(); type1('. '); caps=true; draw(); } else { type1(' '); if(mode!=='a'){ mode='a'; draw(); } } return; }
  type1(k); if(caps&&!lock){ caps=false; draw(); }
}
el.addEventListener('pointerdown',e=>{ e.preventDefault(); e.stopPropagation(); const b=e.target.closest('.k'); if(!b) return; b.classList.add('dn');
  const k=b.dataset.k; if(b.className.split(' ').length<=2||/wide/.test(b.className)) if(k.length===1&&type!=='num'){ const p=WK.h(`<i class="bub">${WK.esc(k)}</i>`); b.appendChild(p); }
  press(k); if(k==='⌫'){ clearInterval(rep); let n=0; rep=setInterval(()=>{ if(n++>4) del(); },90); }
  const up=()=>{ clearInterval(rep); setTimeout(()=>{ b.classList.remove('dn'); const x=b.querySelector('.bub'); if(x) x.remove(); },60); removeEventListener('pointerup',up); removeEventListener('pointercancel',up); }; addEventListener('pointerup',up); addEventListener('pointercancel',up); });
['mousedown','touchstart','click'].forEach(t=>el.addEventListener(t,e=>{ if(t!=='touchstart') e.preventDefault(); e.stopPropagation(); },{passive:t==='touchstart'}));
let a=null, y=1;
const set=v=>{ y=v; const h=KH[type==='num'?'num':'text']; el.style.transform=`translateY(${v*(h+10)}px)`; app.style.setProperty('--kb',((1-v)*h).toFixed(1)+'px'); };
function show(i,o){ inp=i; opt=o||{}; type=opt.type||'text'; mode='a'; caps=!i.value&&type==='text'&&opt.caps!==false; lock=false; draw(); el.classList.add('on'); open=true; app.classList.add('kbon'); if(a) a.stop(); a=WK.spring(y,0,set,{response:.36}); if(opt.onShow) opt.onShow(); }
function hide(){ if(!open) return; open=false; const i=inp; inp=null; app.classList.remove('kbon'); if(i&&document.activeElement===i) i.blur(); if(a) a.stop(); a=WK.spring(y,1,set,{response:.32}); a.done.then(()=>{ if(!open) el.classList.remove('on'); }); const o=opt; if(o.onHide) o.onHide(); }
set(1);
/* bind(input,{type:'text'|'email'|'num', ret:'send', onReturn, onShow, onHide, caps}) */
const bind=(i,o={})=>{ i.setAttribute('inputmode','none'); i.setAttribute('autocomplete','off'); i.setAttribute('autocapitalize','off'); i.setAttribute('autocorrect','off'); i.spellcheck=false;
  i.addEventListener('focus',()=>{ if(inp!==i) show(i,o); });
  i.addEventListener('input',()=>{ if(inp===i&&caps&&!lock&&i.value){ caps=false; draw(); } });
  i.addEventListener('keydown',e=>{ if(e.key==='Enter'&&!(e.shiftKey&&i.tagName==='TEXTAREA')&&!e.isComposing){ e.preventDefault(); if(o.onReturn) o.onReturn(i); else if(i.tagName==='TEXTAREA') type1('\n'); else hide(); } else if(e.key==='Escape') hide(); });
  i.addEventListener('blur',()=>setTimeout(()=>{ if(inp===i&&document.activeElement!==i&&open) hide(); },60));
  return i; };
WK.kb={bind,show,hide,get open(){return open},get input(){return inp},height:()=>KH.text};
/* grow a textarea with its text */
WK.grow=(t,max=110)=>{ const f=()=>{ t.style.height='auto'; t.style.height=Math.min(max,t.scrollHeight)+'px'; }; t.addEventListener('input',f); f(); return f; };
})();
