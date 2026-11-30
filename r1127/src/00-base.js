/* WK base: registry, three loader, coordinates. Shared by the app and the game test page. */
(()=>{
const WK=window.WK=window.WK||{};
WK.games=WK.games||{};
WK.game=(id,def)=>{ def.id=id; WK.games[id]=def; };
let three=null;
WK.three=()=>three||(three=import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js'));
/* how the phone is drawn right now: rot = net clockwise rotation of `land` content on screen, scale = css px per app px */
WK.view={scale:1,rot:0,landRot:0};
/* pointer event -> el's own css px, whatever the transforms above it (uniform scale + multiples of 90deg) */
WK.local=(el,e)=>{
  const r=el.getBoundingClientRect(), w=el.offsetWidth, h=el.offsetHeight;
  const rot=el.closest('.land')?WK.view.landRot:WK.view.rot;
  const side=Math.abs(rot)%180===90, s=(side?r.width/(h||1):r.width/(w||1))||1;
  const dx=(e.clientX-(r.left+r.width/2))/s, dy=(e.clientY-(r.top+r.height/2))/s, a=-rot*Math.PI/180, c=Math.cos(a), n=Math.sin(a);
  return {x:dx*c-dy*n+w/2, y:dx*n+dy*c+h/2};
};
})();
