/* The light behind "Hi! Let's build together.": the board's three blurred ellipses, as one slow fluid.
   One WebGL canvas for the whole app (moved into whichever page is open). Without WebGL the same three
   ellipses drift with CSS. All sizes in board px. */
(()=>{
const WK=window.WK;
const TOP=330, W=393, H=852-TOP, R=.5;   // the canvas covers y 330..852, drawn at half size
const FALL='<i style="left:-70px;top:523px;width:300px;height:220px;background:#f8f07c;opacity:.32;filter:blur(50px)"></i><i style="left:190px;top:573px;width:280px;height:200px;background:#9fdcce;opacity:.34;filter:blur(50px)"></i><i style="left:70px;top:653px;width:260px;height:130px;background:#d4ec6a;opacity:.5;filter:blur(35px)"></i>';
const VS='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FS=`precision highp float;
uniform vec2 uRes; uniform float uT,uIn;
// ellipse blurred by s: soft coverage from the distance along the ray
float blob(vec2 p,vec2 c,vec2 r,float s){
  vec2 q=p-c; float l=length(q), d=max(length(q/r),1e-3); float sd=l-l/d;
  return 1./(1.+exp(1.702*sd/s));
}
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec2 p=vec2(gl_FragCoord.x/uRes.x*${W}.,${TOP}.+(1.-gl_FragCoord.y/uRes.y)*${H}.);
  float t=uT;
  // the fluid: soft sine warp, each turn carried by the last (gentle, so the light stays blurred)
  vec2 q=p/150.;
  q+=.17*vec2(sin(q.y*1.25+t*.66),cos(q.x*1.10-t*.57+1.7));
  q+=.10*vec2(sin(q.y*1.90-t*.50+2.4),cos(q.x*1.75+t*.61+.6));
  q+=.045*vec2(sin(q.y*2.90+t*.74+4.1),cos(q.x*2.70-t*.69+3.3));
  vec2 w=q*150.;
  // each light also wanders on its own path, around where the board has it
  vec2 y1=vec2( 80.,633.)+vec2(34.*sin(t*.62),     26.*cos(t*.47+.5));
  vec2 c1=vec2(330.,673.)+vec2(38.*cos(t*.53+1.2), 30.*sin(t*.66+.3));
  vec2 g1=vec2(200.,714.)+vec2(52.*sin(t*.44+2.1), 16.*sin(t*.74+1.1));
  float lift=(1.-uIn)*90.;
  vec2 o=vec2(0.,lift);
  float b1=1.+.10*sin(t*.73), b2=1.+.10*sin(t*.61+2.), b3=1.+.12*sin(t*.83+4.);
  float k1=blob(w,y1+o,vec2(150.,110.)*b1,50.);
  float k2=blob(w,c1+o,vec2(140.,100.)*b2,50.);
  float k3=blob(w,g1+o,vec2(130., 65.)*b3,35.);
  // light running through it
  float f=sin(w.x*.021+w.y*.030-t*.95)*.5+.5, e=sin(w.x*-.027+w.y*.019+t*.78+1.4)*.5+.5;
  k1*=.32*(.80+.42*f); k2*=.34*(.80+.42*e); k3*=.50*(.82+.34*f*e+.10*e);
  vec3 c=vec3(0.); float a=0.;
  c=mix(c,vec3(.973,.941,.486),k1); a=a+(1.-a)*k1;
  c=mix(c,vec3(.624,.863,.808),k2); a=a+(1.-a)*k2;
  c=mix(c,vec3(.831,.925,.416),k3); a=a+(1.-a)*k3;
  float m=smoothstep(${TOP}.,${TOP+90}.,p.y)*uIn;
  float n=(hash(gl_FragCoord.xy+fract(t)*17.)-.5)/255.;
  gl_FragColor=vec4(c*m+n,a*m);
}`;
let cv=null, gl=null, U=null, dead=false, host=null, page=null, raf=0, T=40, last=0, inAt=0;
function init(){
  if(gl||dead) return !dead;
  cv=document.createElement('canvas'); cv.width=Math.round(W*R); cv.height=Math.round(H*R);
  cv.style.cssText=`position:absolute;left:0;top:${TOP}px;width:${W}px;height:${H}px;pointer-events:none`;
  try{
    gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
    const sh=(k,src)=>{ const s=gl.createShader(k); gl.shaderSource(s,src); gl.compileShader(s); if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const pr=gl.createProgram(); gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS)); gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS)); gl.linkProgram(pr);
    if(!gl.getProgramParameter(pr,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr); const b=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const a=gl.getAttribLocation(pr,'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    gl.disable(gl.BLEND); gl.viewport(0,0,cv.width,cv.height);
    U={res:gl.getUniformLocation(pr,'uRes'),t:gl.getUniformLocation(pr,'uT'),i:gl.getUniformLocation(pr,'uIn')}; gl.uniform2f(U.res,cv.width,cv.height);
    cv.addEventListener('webglcontextlost',e=>{ e.preventDefault(); dead=true; gl=null; if(host){ cv.remove(); host.innerHTML=FALL; host.classList.add('css'); } });
  }catch(e){ console.warn('glow: CSS fallback',e.message); dead=true; gl=null; }
  return !dead;
}
const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
function draw(now){
  const p=Math.min(1,(now-inAt)/1300), e=still()?1:1-Math.pow(1-p,3);
  gl.uniform1f(U.t,still()?6:T); gl.uniform1f(U.i,e); gl.drawArrays(gl.TRIANGLES,0,3);
}
function loop(now){
  raf=0; if(!gl||!cv.isConnected) return;
  // rest while another page covers this one; go on from the same place when it shows again
  const dt=Math.min(.05,(now-last)/1000); last=now;
  if(!page||!page.el.classList.contains('off')){ T+=dt; draw(now); }
  if(!still()) raf=requestAnimationFrame(loop);
}
/* put the light into `el` (class glow) of page `pg` */
WK.glow=(el,pg)=>{
  host=el; page=pg||null;
  if(!init()){ el.innerHTML=FALL; el.classList.add('css'); return; }
  el.textContent=''; el.appendChild(cv); const n=performance.now(); last=inAt=n; draw(n); if(!raf) raf=requestAnimationFrame(loop);
};
})();
