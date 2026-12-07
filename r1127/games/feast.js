/* Deep Feast — fish-eat-fish arcade. three.js, everything built in code. */
(()=>{ const WK=window.WK;
WK.game('feast',{ title:'Deep Feast', orient:'portrait', tip:'eat smaller fish, dodge the big ones',
async create(host,opts={}){
const T=await WK.three();
try{ await Promise.race([document.fonts.load('600 40px Poppins'),new Promise(r=>setTimeout(r,800))]); }catch(_){}
const emit=(t,d)=>{ try{ opts.onEvent&&opts.onEvent(t,d); }catch(_){} };
const rnd=(a,b)=>a+Math.random()*(b-a), clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,k)=>a+(b-a)*k, damp=(a,b,l,dt)=>lerp(a,b,1-Math.exp(-l*dt));
const pick=a=>a[Math.random()*a.length|0], TAU=Math.PI*2;
let seed=7; const sr=()=>{ seed=(seed*16807)%2147483647; return seed/2147483647; }, srr=(a,b)=>a+sr()*(b-a);
const hex=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];

/* ---------- DOM ---------- */
const css=(el,s)=>{ el.style.cssText=s; return el; }, div=(s,p)=>{ const d=css(document.createElement('div'),s); (p||host).appendChild(d); return d; };
const R=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
R.outputColorSpace=T.LinearSRGBColorSpace; R.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
const cv=css(R.domElement,'position:absolute;left:0;top:0;width:100%;height:100%;display:block'); host.appendChild(cv);
const vig=div('position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse 85% 75% at 50% 45%,rgba(0,8,30,0) 55%,rgba(0,8,30,.5) 100%)');
const red=div('position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,rgba(190,20,40,0) 35%,rgba(200,20,40,.75) 100%)');
const fade=div('position:absolute;inset:0;pointer-events:none;opacity:0;background:#021433');
const F='font-family:Poppins,system-ui,sans-serif;color:#fff;';
const hud=div('position:absolute;inset:0;pointer-events:none;display:none;'+F);
const hTop=div('position:absolute;left:18px;top:58px;display:flex;flex-direction:column;gap:7px',hud);
const hRow=div('display:flex;align-items:baseline;gap:12px',hTop);
const hScore=div('font-size:30px;line-height:32px;font-weight:600;letter-spacing:-.5px;text-shadow:0 2px 10px rgba(0,20,60,.6);font-variant-numeric:tabular-nums',hRow);
const hTime=div('font-size:15px;line-height:20px;font-weight:500;opacity:.85;text-shadow:0 1px 8px rgba(0,20,60,.7);font-variant-numeric:tabular-nums',hRow);
const hMeter=div('position:relative;width:168px;height:12px;border-radius:6px;background:rgba(0,18,56,.5);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.28);overflow:hidden',hTop);
const hFill=div('position:absolute;left:2px;top:2px;bottom:2px;width:0;border-radius:5px;background:linear-gradient(90deg,#ff7a45,#ffd257)',hMeter);
const hSteps=div('display:flex;gap:5px',hTop), dots=[]; for(let i=0;i<6;i++) dots.push(div('width:8px;height:8px;border-radius:50%;background:rgba(255,255,255,.25);transition:background .2s,transform .25s',hSteps));
const msg=div('position:absolute;left:50%;top:44%;transform:translate(-50%,-50%) scale(.8);opacity:0;transition:opacity .2s,transform .28s cubic-bezier(.2,1.6,.4,1);font-size:30px;font-weight:600;white-space:nowrap;text-shadow:0 4px 24px rgba(0,16,50,.9)',hud);
const ring=div('position:absolute;width:104px;height:104px;margin:-52px 0 0 -52px;border-radius:50%;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.3);background:rgba(255,255,255,.05);opacity:0;transition:opacity .15s',hud);
const knob=div('position:absolute;left:34px;top:34px;width:36px;height:36px;border-radius:50%;background:rgba(255,255,255,.32)',ring);
const pad=div('position:absolute;inset:0;touch-action:none;pointer-events:none;-webkit-user-select:none;user-select:none');

/* ---------- shaders ---------- */
const U={uTime:{value:0},uLure:{value:new T.Vector3()},uLureK:{value:1},uCam:{value:new T.Vector3()},uVH:{value:26},uAsp:{value:.5}};
const GL=`
vec3 sea(float y){ float k=clamp((y+24.)/48.,0.,1.);
 vec3 a=vec3(.008,.07,.23),b=vec3(.015,.215,.53),c=vec3(.03,.42,.82),d=vec3(.3,.78,.97);
 return k<.42?mix(a,b,k/.42):k<.8?mix(b,c,(k-.42)/.38):mix(c,d,(k-.8)/.2); }
float caus(vec2 p,float t){ float c=0.; for(int i=0;i<3;i++){ p=mat2(.8,.6,-.6,.8)*p*1.28+vec2(t*.31,-t*.23); c+=pow(1.-abs(sin(p.x+1.3*sin(p.y+t*.5))),4.); } return c*.5; }`;
const VERT=`
attribute vec3 color; attribute float aJ;
#ifdef USE_INSTANCING
attribute vec4 iA; attribute vec3 iT;
#else
uniform vec4 uA;
#endif
uniform float uTime; uniform vec2 uHinge; varying vec3 vC,vP; varying float vF;
void main(){ vec3 p=position; vC=color; vF=0.;
#ifdef USE_INSTANCING
 vec4 A=iA;
#else
 vec4 A=uA;
#endif
#ifdef FISH
 if(aJ>.5&&aJ<1.5){ vec2 d=p.xy-uHinge; float s=sin(-A.y),c=cos(A.y); p.xy=uHinge+vec2(d.x*c-d.y*s,d.x*s+d.y*c); }
 else if(aJ>2.5&&aJ<3.5){ vec2 d=p.xy-uHinge; float k=A.y*.22*smoothstep(0.,.35,d.x),s=sin(k),c=cos(k); p.xy=uHinge+vec2(d.x*c-d.y*s,d.x*s+d.y*c); }
 else if(aJ>1.5&&aJ<2.5){ p.y+=sin(A.x*.8)*abs(p.z)*.32; p.x-=abs(p.z)*.1; }
 float w=smoothstep(.45,-1.5,p.x); p.z+=sin(A.x+p.x*2.1)*w*w*.62*A.z;
 vF=A.w;
#endif
#ifdef KELP
 float h=aJ; vec3 b=vec3(0.);
 #ifdef USE_INSTANCING
 b=instanceMatrix[3].xyz;
 #endif
 p.x+=(sin(uTime*.9+b.x*.7+h*2.2)*.5+sin(uTime*.53+b.z+h*1.2)*.4)*h*h*.55; p.z+=cos(uTime*.7+b.x+h*1.7)*h*h*.2;
#endif
#ifdef USE_INSTANCING
 vC*=iT; vec4 w4=modelMatrix*instanceMatrix*vec4(p,1.);
#else
 vec4 w4=modelMatrix*vec4(p,1.);
#endif
 vP=w4.xyz; gl_Position=projectionMatrix*viewMatrix*w4; }`;
const FRAG=`
uniform float uTime,uLureK,uFog,uGlow; uniform vec3 uLure,uCam; varying vec3 vC,vP; varying float vF;${GL}
void main(){ vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));
 vec3 L=normalize(vec3(-.45,.8,.55)), V=normalize(uCam-vP);
 float d=dot(n,L)*.5+.5; d=d*d*.75+d*.25; float up=n.y*.5+.5;
 vec3 amb=mix(vec3(.1,.2,.5),vec3(.42,.72,1.),up), lit=vC*(amb*.62+vec3(1.12,1.06,.95)*d*.86);
 float rim=pow(1.-max(dot(n,V),0.),3.); lit+=rim*vec3(.18,.5,.8)*(.25+up*.6);
 float hy=clamp((vP.y+22.)/40.,0.,1.); lit*=.6+hy*.48;
 lit+=vC*caus(vP.xz*.55+vP.y*.22,uTime)*max(n.y,0.)*vec3(.35,.6,.7)*(.25+hy);
 vec3 q=vP-uLure; lit+=vC*vec3(1.,.82,.42)*exp(-dot(q,q)*.09)*(.42*max(dot(n,normalize(-q)),0.)+.08)*uLureK;
 lit=mix(lit,vC*1.15,uGlow);
 float f=1.-exp(-max(-vP.z,0.)*uFog); vec3 fc=sea(vP.y+5.); lit=mix(lit,fc,f);
 float nr=clamp((vP.z-2.5)*.2,0.,1.); lit=mix(lit,sea(vP.y-14.)*.55,nr*.92);
 lit=mix(lit,vec3(1.),vF); gl_FragColor=vec4(lit,1.); }`;
const mats=[], geos=[], texs=[];
const mat=(def,extra={},hinge=[0,0])=>{ const m=new T.ShaderMaterial({vertexShader:VERT,fragmentShader:FRAG,side:T.DoubleSide,defines:def?{[def]:1}:{},
  uniforms:{...U,uA:{value:new T.Vector4(0,0,1,0)},uHinge:{value:new T.Vector2(...hinge)},uFog:{value:.045},uGlow:{value:0},...extra}}); mats.push(m); return m; };

/* ---------- geometry builder ---------- */
function GB(){ const P=[],C=[],J=[]; let jit=.07;
 const o={ set jit(v){jit=v;},
 tri(a,b,c,col,j=0){ const k=1+srr(-jit,jit); P.push(...a,...b,...c); for(const q of [a,b,c]){ C.push(col[0]*k,col[1]*k,col[2]*k); J.push(typeof j==='function'?j(q):j); } },
 quad(a,b,c,d,col,j){ o.tri(a,b,c,col,j); o.tri(a,c,d,col,j); },
 add(g,m,col,j=0){ const q=g.index?g.toNonIndexed():g, p=q.attributes.position, v=new T.Vector3(), a=[]; for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i); if(m) v.applyMatrix4(m); a.push([v.x,v.y,v.z]); }
   for(let i=0;i<a.length;i+=3) o.tri(a[i],a[i+1],a[i+2],typeof col==='function'?col(a[i],a[i+1],a[i+2]):col,j); g.dispose(); },
 spike(base,tip,r,col,j=0){ const d=new T.Vector3(...tip).sub(new T.Vector3(...base)), u=new T.Vector3(0,0,1).cross(d); if(u.lengthSq()<1e-6) u.set(1,0,0); u.normalize(); const w=u.clone().cross(d).normalize(), b=[]; for(let i=0;i<3;i++){ const t=i/3*TAU; b.push([base[0]+(u.x*Math.cos(t)+w.x*Math.sin(t))*r,base[1]+(u.y*Math.cos(t)+w.y*Math.sin(t))*r,base[2]+(u.z*Math.cos(t)+w.z*Math.sin(t))*r]); } for(let i=0;i<3;i++) o.tri(b[i],b[(i+1)%3],tip,col,j); },
 geo(){ const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setAttribute('color',new T.Float32BufferAttribute(C,3)); g.setAttribute('aJ',new T.Float32BufferAttribute(J,1)); geos.push(g); return g; } };
 return o; }
const M4=(x,y,z,sx=1,sy=sx,sz=sx,ry=0,rz=0)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(0,ry,rz)),new T.Vector3(sx,sy,sz));

/* fish: rows [x, top, bot, half width]; rows after `h` are split in a fixed upper head and a hinged lower jaw */
function fish(o){ const g=GB(), N=o.n||4, c=o.c||0, hi=o.h, rows=o.rows, jawRows=o.jaw, A=hex(o.back), B=hex(o.side), D=hex(o.belly), mo=hex(o.mouth||0x3a0a18), to=hex(o.tongue||0xb8324a);
 const pt=(r,half,i)=>{ const t=-Math.PI/2+Math.PI*i/N, cs=Math.cos(t); return [r[0],c+(half?-r[2]*cs:r[1]*cs),r[3]*Math.sin(t)]; };
 const colr=(y,r)=>{ const k=(y-c)/(Math.max(r[1],r[2])||1); return k>.45?A:k>-.35?B:D; };
 const skin=(a,b,half,j)=>{ for(let i=0;i<N;i++){ const p=pt(a,half,i),q=pt(a,half,i+1),s=pt(b,half,i+1),t=pt(b,half,i), y=(p[1]+q[1]+s[1]+t[1])/4; const cl=colr(y,a); (i+(half?1:0))%2?g.quad(p,q,s,t,cl,j):g.quad(q,s,t,p,cl,j); } };
 const cap=(r,half,j,col)=>{ const m=[r[0]+.02,c+(half?-r[2]:r[1])*.4,0]; for(let i=0;i<N;i++) g.tri(pt(r,half,i),pt(r,half,i+1),m,col,j); };
 for(let i=0;i<rows.length-1;i++){ const a=rows[i],b=rows[i+1], head=a[0]>=hi-.001; skin(a,b,false,head?3:0); if(!head) skin(a,b,true,0); }
 const last=rows[rows.length-1]; cap(last,false,3,B);
 { const r=rows[0]; for(let i=0;i<N;i++){ g.tri(pt(r,false,i),pt(r,false,i+1),[r[0],c,0],B); g.tri(pt(r,true,i),pt(r,true,i+1),[r[0],c,0],B); } }
 for(let i=0;i<jawRows.length-1;i++) skin(jawRows[i],jawRows[i+1],true,1); cap(jawRows[jawRows.length-1],true,1,D);
 /* mouth inside */
 const hd=rows.filter(r=>r[0]>=hi-.001); for(let i=0;i<hd.length-1;i++){ const a=hd[i],b=hd[i+1]; g.quad([a[0],c,-a[3]],[a[0],c,a[3]],[b[0],c,b[3]],[b[0],c,-b[3]],mo,3); }
 for(let i=0;i<jawRows.length-1;i++){ const a=jawRows[i],b=jawRows[i+1]; g.quad([a[0],c-.01,-a[3]],[a[0],c-.01,a[3]],[b[0],c-.01,b[3]],[b[0],c-.01,-b[3]],mo,1); const k=.55; g.quad([a[0],c+.05,-a[3]*k],[a[0],c+.05,a[3]*k],[b[0]-.1,c+.03,b[3]*k*.8],[b[0]-.1,c+.03,-b[3]*k*.8],to,1); }
 const ux=last[0]-.16, lx=jawRows[jawRows.length-1][0]-.18, dk=mo.map(v=>v*.6);
 g.tri([hi,c,0],[ux,c,0],[lx,c,0],dk,q=>q[0]===ux?3:q[0]===lx?1:0); // dark membrane so the open mouth reads from the side
 { const P0=[hi,c,0],P1=[ux,c+.001,0],P2=[lx,c-.001,0]; g.tri(P0,P1,P2,dk,q=>q===P1?3:q===P2?1:0); }
 /* teeth */
 const tooth=(R0,up,k,n)=>{ for(const s of [-1,1]) for(let i=0;i<n;i++){ const f=(i+.5)/n*(R0.length-1)*.98, a=R0[Math.floor(f)], b=R0[Math.min(R0.length-1,Math.floor(f)+1)], t=f-Math.floor(f), x=lerp(a[0],b[0],t), z=lerp(a[3],b[3],t)*.94*s, l=k*srr(.75,1.25)*(i%2?.8:1.1); g.spike([x,c+(up?.02:-.02),z],[x+srr(-.02,.02),c+(up?-l:l),z*.96],k*.42,[.97,.95,.88],up?3:1); }
   for(const z of [-.4,0,.4]){ const r=R0[R0.length-1], l=k*1.05; g.spike([r[0]-.02,c,z*r[3]],[r[0]-.03,c+(up?-l:l),z*r[3]],k*.4,[.97,.95,.88],up?3:1); } };
 if(o.teeth){ tooth(hd,true,o.teeth,o.tn||4); tooth(jawRows,false,o.teeth*.9,o.tn||4); }
 /* fins: flat polygons */
 const fan=(pts,col,j=0)=>{ for(let i=1;i<pts.length-1;i++) g.tri(pts[0],pts[i],pts[i+1],col,j); };
 const fc=hex(o.fin), fd=fc.map(v=>v*.72), x0=rows[0][0];
 const tl=o.tail||.62; for(const s of [1,-1]){ fan([[x0+.06,c,0],[x0-.18,c+s*.1,.03],[x0-tl,c+s*tl*.95,0],[x0-tl*.72,c+s*tl*.32,-.02],[x0-tl*.42,c,0]],s>0?fc:fd); }
 const dz=o.dors||[[-.55,.5],[-.35,1.0],[-.05,.86],[.05,1.08],[.3,.75]]; { const p=dz.map(q=>[q[0],c+q[1],0]); for(let i=0;i<p.length-1;i++){ const b1=[p[i][0]*.9,c+.25,0],b2=[p[i+1][0]*.9,c+.25,0]; g.quad(b1,p[i],p[i+1],b2,i%2?fd:fc); } }
 fan([[-.3,c-.35,0],[-.62,c-.78,.02],[-.45,c-.72,0],[-.42,c-.9,0],[.05,c-.45,0]],fd);
 const pf=o.pec||.55; for(const s of [1,-1]){ const z=rows[Math.min(3,rows.length-1)][3]*.9*s; fan([[.1,c-.2,z],[-.12,c-.28,z],[-.35,c-.5,z+s*pf],[-.2,c-.52,z+s*pf*.85],[.02,c-.5,z+s*pf*.62]],s>0?fc:fd,2); }
 /* stripes / spots / eyes */
 if(o.extra) o.extra(g,c);
 if(o.eye){ const e=o.eye; for(const s of [1,-1]){ const z=e.z*s;
   g.jit=.02; g.add(new T.IcosahedronGeometry(e.r,1),M4(e.x,e.y,z,1,1,.75),hex(e.white||0xf6f4ea),3);
   g.add(new T.IcosahedronGeometry(e.r*(e.p||.5),1),M4(e.x+e.r*.3,e.y-(e.py||0),z+s*e.r*.55,1,1,.5),hex(e.pupil||0x10131c),3);
   g.add(new T.IcosahedronGeometry(e.r*.17,0),M4(e.x+e.r*.46,e.y+e.r*.24,z+s*e.r*.84),[1,1,1],3); g.jit=.07;
   if(e.brow){ const b=hex(e.brow), x=e.x, y=e.y+e.r*.62, r=e.r*1.15, q=z+s*e.r*.5; g.quad([x-r,y+r*.55,q],[x+r*1.05,y-r*.28,q+s*.02],[x+r*1.1,y+r*.1,q-s*.12],[x-r*.8,y+r*.95,q-s*.12],b,3); } } }
 return g.geo(); }

/* species ---------------------------------------------------------------- */
const base=(k=1,w=1)=>[[-1,.15*k,.14*k,.08*w],[-.65,.34*k,.32*k,.2*w],[-.25,.53*k,.5*k,.33*w],[.12,.58*k,.56*k,.38*w],[.42,.54*k,0,.38*w],[.72,.4*k,0,.31*w],[.96,.2*k,0,.18*w]];
const jawOf=(k=1,w=1,l=1)=>[[.12,.56*k,.56*k,.38*w],[.42,0,.48*k,.36*w],[.12+.56*l,0,.36*k,.3*w],[.12+.8*l,0,.2*k,.2*w]];
const SP={
 min:{ size:.45, pts:10, sp:3.1, geo:fish({rows:base(.72,.8),jaw:jawOf(.6,.75,.8),h:.12,back:0x2fb7a8,side:0x7fe6cf,belly:0xe9fff2,fin:0x27a58f,dors:[[-.4,.3],[-.2,.62],[.1,.5],[.25,.35]],pec:.35,tail:.5,eye:{x:.45,y:.12,z:.27,r:.2,p:.56}}) },
 teal:{ size:.72, pts:15, sp:2.7, geo:fish({rows:base(1,1),jaw:jawOf(1,1,.9),h:.12,back:0xc98a12,side:0xffc73d,belly:0xfff0b4,fin:0xe08a1c,teeth:.1,tn:3,eye:{x:.42,y:.2,z:.36,r:.21,p:.5}}) },
 gold:{ size:1, pts:25, sp:2.9, geo:fish({rows:base(.86,1),jaw:jawOf(.86,1,1),h:.12,back:0xd23b7e,side:0xff79a8,belly:0xffe1e6,fin:0xb52a74,teeth:.12,eye:{x:.44,y:.18,z:.36,r:.19,p:.5},
   extra:(g,c)=>{ for(const s of [1,-1]) for(const x of [-.5,-.12]) g.quad([x,c+.5,s*.2],[x+.12,c+.5,s*.2],[x+.1,c-.38,s*.36],[x-.03,c-.38,s*.36],hex(0xffffff)); }}) },
 blue:{ size:1.28, pts:40, sp:3, geo:fish({rows:[[-1.15,.12,.12,.07],[-.75,.28,.28,.18],[-.28,.45,.43,.3],[.12,.5,.48,.35],[.48,.45,0,.34],[.8,.32,0,.27],[1.08,.15,0,.15]],jaw:[[.12,.5,.48,.35],[.48,0,.42,.33],[.82,0,.3,.26],[1.04,0,.16,.17]],h:.12,back:0x1d46c8,side:0x3f86ff,belly:0xbfe4ff,fin:0x1f3aa8,teeth:.13,tn:4,tail:.74,eye:{x:.46,y:.18,z:.33,r:.17,p:.46,brow:0x17339c}}) },
 vio:{ size:1.6, pts:60, sp:2.5, geo:fish({rows:base(1.12,1.3),jaw:jawOf(1.12,1.3,1.02),h:.12,back:0x5a2bb0,side:0x9257e6,belly:0xe3cdff,fin:0x43208f,teeth:.15,tn:4,eye:{x:.42,y:.24,z:.46,r:.2,p:.42,brow:0x43208f},
   extra:(g,c)=>{ for(let i=0;i<16;i++){ const a=srr(-.2,1)*Math.PI-.9, x=srr(-.6,.1), r=.5; const y=Math.sin(a)*r*1.1, z=Math.cos(a)*r; g.spike([x,c+y*.9,z*.8],[x-.12,c+y*1.45,z*1.35],.08,[.95,.85,1]); } }}) },
 shark:{ size:2.3, pts:100, sp:3.5, geo:fish({rows:[[-1.45,.13,.12,.08],[-1,.25,.22,.17],[-.45,.43,.36,.3],[.05,.52,.42,.4],[.45,.47,0,.4],[.85,.34,0,.33],[1.22,.13,0,.2]],jaw:[[.05,.52,.42,.4],[.45,0,.38,.37],[.78,0,.3,.28],[1.0,0,.16,.18]],h:.05,c:-.04,back:0x3d4356,side:0x6b7288,belly:0xd6dce6,fin:0x343a4c,mouth:0x4a0c18,teeth:.15,tn:6,tail:.95,pec:.8,dors:[[-.4,.3],[-.28,1.12],[-.1,.9],[.22,.42]],eye:{x:.46,y:.2,z:.38,r:.1,p:.62,white:0xffd34a,brow:0x2a2f3e},
   extra:(g,c)=>{ for(const s of [1,-1]) for(let i=0;i<3;i++){ const x=-.14-i*.12; g.quad([x,c+.2,s*.41],[x+.04,c+.2,s*.42],[x+.01,c-.16,s*.42],[x-.03,c-.16,s*.41],hex(0x20242f)); } }}) },
 ang:{ size:2.9, pts:150, sp:3.1, geo:fish({rows:[[-1,.16,.15,.12],[-.6,.42,.4,.32],[-.2,.66,.62,.5],[.1,.72,.7,.56],[.42,.66,0,.55],[.75,.5,0,.46],[1,.28,0,.3]],jaw:[[.1,.72,.7,.56],[.45,0,.66,.58],[.85,0,.52,.5],[1.14,0,.3,.34]],h:.1,c:-.06,back:0x0b1030,side:0x161c48,belly:0x2c2f66,fin:0x0a0e2a,mouth:0x5a1030,teeth:.3,tn:5,tail:.55,pec:.5,eye:{x:.5,y:.3,z:.48,r:.15,p:.4,white:0xff5a4a,pupil:0x1a0010,brow:0x070a20},
   extra:(g)=>{ let p=[.35,.6,0]; const pts=[[.35,.6,0],[.5,1.0,0],[.85,1.28,0],[1.25,1.3,0],[1.5,1.12,0]]; for(let i=0;i<pts.length-1;i++){ const a=pts[i],b=pts[i+1]; g.quad([a[0],a[1]+.035,0],[b[0],b[1]+.035,0],[b[0],b[1]-.035,.0],[a[0],a[1]-.035,0],hex(0x1b2256)); } }}) },
};
const ORDER=['min','teal','gold','blue','vio','shark','ang'], MAXI=26;
const scene=new T.Scene(), cam=new T.PerspectiveCamera(40,.5,1,200);
for(const k of ORDER){ const s=SP[k]; s.key=k; const m=mat('FISH',{},[k==='shark'?.05:.12,k==='shark'?-.04:k==='ang'?-.06:0]); s.mesh=new T.InstancedMesh(s.geo,m,MAXI+30); s.mesh.frustumCulled=false; s.iA=new T.InstancedBufferAttribute(new Float32Array((MAXI+30)*4),4); s.iT=new T.InstancedBufferAttribute(new Float32Array((MAXI+30)*3).fill(1),3); s.geo.setAttribute('iA',s.iA); s.geo.setAttribute('iT',s.iT); s.mesh.count=0; scene.add(s.mesh); }

/* hero ------------------------------------------------------------------- */
const heroGeo=fish({n:5,rows:[[-.92,.17,.15,.1],[-.66,.46,.4,.34],[-.28,.74,.66,.55],[.14,.84,.76,.64],[.5,.76,0,.6],[.8,.55,0,.48],[.98,.3,0,.3]],jaw:[[.14,.84,.76,.64],[.5,0,.74,.62],[.84,0,.58,.52],[1.06,0,.34,.36]],h:.14,c:-.1,
 back:0xe8452e,side:0xff7d3c,belly:0xffe3b0,fin:0x18b8b0,mouth:0x5a0f22,tongue:0xff5f78,teeth:.15,tn:3,tail:.6,pec:.6,dors:[[-.5,.66],[-.42,1.12],[-.18,.9],[-.1,1.2],[.14,.9]],
 extra:(g,c)=>{ for(const s of [1,-1]){ for(const [x,y,r] of [[-.35,.2,.11],[-.18,-.12,.08],[-.5,-.05,.07],[-.12,.36,.07]]) g.add(new T.IcosahedronGeometry(r,0),M4(x,c+y,s*(.52-Math.abs(x)*.12),1,1,.35),hex(0xffb45c)); }
  const st=[[.2,.68],[.26,1.02],[.5,1.28],[.86,1.36],[1.12,1.22]]; for(let i=0;i<st.length-1;i++){ const a=st[i],b=st[i+1],w=.06-.008*i; for(const z of [-1,1]) g.quad([a[0]-w*.4,a[1]+w,z*w],[b[0]-w*.4,b[1]+w,z*w],[b[0]+w*.4,b[1]-w,-z*w],[a[0]+w*.4,a[1]-w,-z*w],hex(0x9b3a2c)); } }});
const heroMat=mat('FISH',{},[.14,-.1]), heroM=new T.Mesh(heroGeo,heroMat), hero=new T.Group(), heroIn=new T.Group(); hero.add(heroIn); heroIn.add(heroM); heroM.frustumCulled=false;
const solid=(g,col,glow=0,f)=>{ const b=GB(); b.jit=0; if(f) f(b); else b.add(g,null,col); const m=new T.Mesh(b.geo(),mat('',{uGlow:{value:glow}})); m.frustumCulled=false; return m; };
const eyes=[]; for(const s of [1,-1]){ const e=new T.Group(); e.position.set(.36,.36,.5*s); heroIn.add(e); const w=solid(new T.IcosahedronGeometry(.31,2),[.99,.98,.94]); w.scale.set(1.04,1.1,.8); e.add(w);
  const pg=new T.Group(); e.add(pg); const pu=solid(null,null,.4,b=>{ b.add(new T.IcosahedronGeometry(.175,2),M4(0,0,.19*s,1,1.08,.45),[.05,.06,.12]); b.add(new T.IcosahedronGeometry(.066,1),M4(.06,.08,.27*s,1,1,.4),[1,1,1]); b.add(new T.IcosahedronGeometry(.03,1),M4(-.05,-.06,.27*s,1,1,.4),[.8,.95,1]); }); pg.add(pu);
  const lid=solid(new T.SphereGeometry(.335,10,5,0,TAU,0,Math.PI*.5),hex(0xe8452e)); lid.scale.z=.82; e.add(lid); eyes.push({e,pg,lid,s}); }
const bulb=solid(new T.IcosahedronGeometry(.13,1),[1,.95,.62],1); bulb.position.set(1.16,1.14,0); heroIn.add(bulb);
/* glow sprites */
function tex(w,h,draw){ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new T.CanvasTexture(c); t.colorSpace=T.NoColorSpace; texs.push(t); return t; }
const glowT=tex(128,128,(g,w)=>{ const r=g.createRadialGradient(64,64,0,64,64,64); r.addColorStop(0,'rgba(255,255,255,1)'); r.addColorStop(.18,'rgba(255,255,255,.55)'); r.addColorStop(.5,'rgba(255,255,255,.14)'); r.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=r; g.fillRect(0,0,w,w); });
const spr=(t,col,s,add=true)=>{ const m=new T.SpriteMaterial({map:t,color:col,transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending}); mats.push(m); const o=new T.Sprite(m); o.scale.set(s,s,1); return o; };
const lureG=spr(glowT,new T.Color(1,.82,.35),2.6); bulb.add(lureG); const haloG=spr(glowT,new T.Color(.5,.34,.12),8); haloG.material.depthTest=false; bulb.add(haloG);
scene.add(hero);
const angG=spr(glowT,new T.Color(1,.35,.45),4), angG2=spr(glowT,new T.Color(.45,.1,.2),11); angG.visible=angG2.visible=false; scene.add(angG,angG2);
const shock=new T.Mesh(new T.RingGeometry(.86,1,48),new T.MeshBasicMaterial({color:0xfff0b8,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide})); geos.push(shock.geometry); mats.push(shock.material); scene.add(shock); let shockT=9, shockR=1;

/* backdrop --------------------------------------------------------------- */
const bgM=new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:U,vertexShader:`varying vec2 vN; void main(){ vN=position.xy; gl_Position=vec4(position.xy,1.,1.); }`,fragmentShader:`
varying vec2 vN; uniform float uTime,uVH,uAsp; uniform vec3 uCam;${GL}
void main(){ vec2 p=vec2(vN.x*uVH*.5*uAsp+uCam.x*.35,vN.y*uVH*.5+uCam.y*.9); float t=uTime;
 vec3 c=sea(p.y+1.5);
 vec2 s=vec2(-7.+uCam.x*.2,33.); vec2 d=p-s; float a=atan(d.x,-d.y)*1.; float r=.55+.45*sin(a*23.+t*.21); r*=.55+.45*sin(a*41.-t*.33+1.3); r+=.35*pow(.5+.5*sin(a*67.+t*.4),3.); r*=.6+.4*sin(a*9.+.8-t*.1);
 float fall=smoothstep(-24.,22.,p.y); c+=vec3(.2,.5,.62)*r*fall*fall*.62;
 c+=vec3(.1,.28,.38)*exp(-dot(d,d)*.0022)*.8;
 float ys=21.-p.y; if(ys<9.){ float q=max(ys,.15)+.9; vec2 w=vec2((p.x-uCam.x*.2)*4.2/q,16./q); float k=caus(w*1.1,t*1.5); float m=smoothstep(9.,0.5,ys); c=mix(c,vec3(.62,.92,1.),m*clamp(k*.75+.1,0.,1.)); c=mix(c,vec3(.86,.98,1.),smoothstep(2.4,-.6,ys)*.75); }
 gl_FragColor=vec4(c,1.); }`}); mats.push(bgM);
const bg=new T.Mesh(new T.PlaneGeometry(2,2),bgM); geos.push(bg.geometry); bg.frustumCulled=false; bg.renderOrder=-10; scene.add(bg);

/* reef ------------------------------------------------------------------- */
const WX=21, WT=16.5, WB=-15.6; // play bounds
{ const g=GB(); g.jit=.1; const H=(x,z)=>-19.2+Math.sin(x*.31+z*.2)*.9+Math.sin(x*.13-z*.35)*1.1+(z<-4?(-4-z)*.16:0)+(z<-3?Math.max(0,Math.abs(x)-19)*.5:0)-Math.max(0,z)*.5;
 const st=2.2; for(let x=-46;x<46;x+=st) for(let z=-34;z<3;z+=st){ const p=[[x,H(x,z),z],[x+st,H(x+st,z),z],[x+st,H(x+st,z+st),z+st],[x,H(x,z+st),z+st]]; g.quad(p[0],p[1],p[2],p[3],[.46,.6,.68]); }
 const rock=(x,y,z,sx,sy,sz,col)=>{ const ge=new T.IcosahedronGeometry(1,1), p=ge.attributes.position; const jm=new Map(); for(let i=0;i<p.count;i++){ const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(2)).join(); if(!jm.has(k)) jm.set(k,srr(.78,1.2)); const s=jm.get(k); p.setXYZ(i,p.getX(i)*s,p.getY(i)*s,p.getZ(i)*s); } g.add(ge,M4(x,y,z,sx,sy,sz,srr(0,6),srr(-.2,.2)),col); };
 const R1=[.2,.25,.42],R2=[.26,.29,.5],R3=[.3,.27,.46];
 /* side walls */ for(const s of [-1,1]) for(let y=-20;y<14;y+=3){ const k=1-(y+20)/44; rock(s*(WX+5.4-k*2.2+srr(-.6,.6)),y,srr(-6,-1),srr(2,3.4)*(.6+k),srr(2,3.2),srr(2,3),pick([R1,R2,R3])); if(sr()<.7) rock(s*(WX+4+srr(-.6,.6)),y+srr(-1,1),srr(-11,-6),srr(1.4,2.6),srr(1.6,2.8),2,pick([R1,R2])); }
 /* floor rocks + arches + far spires */ for(let i=0;i<34;i++){ const z=srr(-12,-1.5), x=srr(-26,26); rock(x,H(x,z)+srr(0,.5),z,srr(.8,2.4),srr(.7,2),srr(.8,2),pick([R1,R2,R3])); }
 for(const [x,z,h] of [[-13,-9,9],[-9.5,-10,5.5],[12,-11,11],[15.5,-8,6.5],[2,-17,13],[-20,-18,17],[23,-18,16],[-4,-22,8]]) for(let y=0;y<h;y+=1.5){ const k=1-y/h; rock(x+srr(-.5,.5)+Math.sin(y*.35+x)*.9,-19+y,z+srr(-.4,.4),1+1.9*k,1.5,1+1.7*k,pick([R1,R2])); }
 /* arch */ for(let i=0;i<=13;i++){ const a=Math.PI*i/13; rock(3.5+Math.cos(a)*5.2,-18.6+Math.sin(a)*6.6,-5.5+Math.sin(a)*.8,srr(1.05,1.5),srr(.95,1.4),1.3,pick([R1,R2,R3])); }
 /* corals */ const CC=[0xff5f8f,0xff9a4a,0xc65cff,0x4fe0d0,0xffd25c,0xff6f61].map(hex);
 const tube=(x,y,z,n,col)=>{ for(let i=0;i<n;i++){ const h=srr(.8,2.1), r=srr(.16,.3), dx=srr(-.6,.6), dz=srr(-.4,.4); g.add(new T.CylinderGeometry(r*1.25,r*.8,h,6,1,true),M4(x+dx,y+h/2,z+dz,1,1,1,0,-dx*.3),col); g.add(new T.CylinderGeometry(r*.95,r*.95,.02,6),M4(x+dx+dx*.3*h*.5,y+h-.12,z+dz),col.map(v=>v*.35)); } };
 const fanC=(x,y,z,s,col)=>{ const go=(p,a,l,w,d)=>{ const q=[p[0]+Math.sin(a)*l,p[1]+Math.cos(a)*l,p[2]+srr(-.1,.1)]; g.quad([p[0]-w*Math.cos(a),p[1]+w*Math.sin(a),p[2]],[p[0]+w*Math.cos(a),p[1]-w*Math.sin(a),p[2]],[q[0]+w*.7*Math.cos(a),q[1]-w*.7*Math.sin(a),q[2]],[q[0]-w*.7*Math.cos(a),q[1]+w*.7*Math.sin(a),q[2]],col); if(d>0) for(const k of [-.45,.05,.5]) if(sr()<.9) go(q,a+k+srr(-.12,.12),l*.72,w*.72,d-1); }; go([x,y,z],srr(-.15,.15),s*.62,s*.085,3); };
 const brain=(x,y,z,r,col)=>g.add(new T.IcosahedronGeometry(r,1),M4(x,y,z,1,.7,1),col);
 const anem=(x,y,z,col)=>{ for(let i=0;i<14;i++){ const a=srr(0,TAU), r=srr(.1,.5), l=srr(.6,1.1); g.spike([x+Math.cos(a)*r*.5,y,z+Math.sin(a)*r*.5],[x+Math.cos(a)*r*1.5,y+l,z+Math.sin(a)*r*1.5],.09,col.map(v=>v*srr(.8,1.1))); } };
 for(let i=0;i<46;i++){ const z=i<16?srr(-2.5,.6):srr(-9,-2.5), x=srr(-24,24), y=H(x,z)-.1, c=pick(CC), k=i%4; k===0?tube(x,y,z,4,c):k===1?fanC(x,y,z,srr(1.4,2.6),c):k===2?brain(x,y+.2,z,srr(.5,1.1),c):anem(x,y,z,c); }
 for(const s of [-1,1]) for(let i=0;i<9;i++){ const y=-17+i*2.6+srr(-.5,.5), x=s*(WX+2.1+i*.12), z=srr(-2.2,-.4); i%2?fanC(x,y,z,srr(1.2,1.9),pick(CC)):tube(x,y,z,3,pick(CC)); }
 const m=new T.Mesh(g.geo(),mat('',{uFog:{value:.05}})); m.frustumCulled=false; scene.add(m); }
/* kelp */
{ const g=GB(); g.jit=.06; const n=14, ex=y=>Math.sin(y*9)*.1; for(let i=0;i<n;i++){ const y0=i/n,y1=(i+1)/n, f=y=>(.2+.12*Math.sin(y*21+.6))*(1-Math.pow(y,2.2))+.03, c0=[.08+.5*y0*y0,.4+.42*y0,.34-.05*y0]; g.quad([ex(y0)-f(y0),y0,-.08],[ex(y0),y0,.1],[ex(y1),y1,.1],[ex(y1)-f(y1),y1,-.08],c0,q=>q[1]); g.quad([ex(y0),y0,.1],[ex(y0)+f(y0)*.9,y0,-.08],[ex(y1)+f(y1)*.9,y1,-.08],[ex(y1),y1,.1],c0.map(v=>v*.72),q=>q[1]); }
 const N=58, m=new T.InstancedMesh(g.geo(),mat('KELP',{uFog:{value:.05}}),N), iA=new T.InstancedBufferAttribute(new Float32Array(N*4),4), iT=new T.InstancedBufferAttribute(new Float32Array(N*3),3); m.geometry.setAttribute('iA',iA); m.geometry.setAttribute('iT',iT); m.frustumCulled=false;
 for(let i=0;i<N;i++){ const near=i<9, z=near?srr(3.5,5):srr(-12,-1.2), cl=Math.floor(i/4), x=near?(i%2?1:-1)*srr(11,24):-24+((cl*37)%49)+srr(-1.6,1.6); m.setMatrixAt(i,M4(x,-20,z,near?1.5:srr(.8,1.3),near?srr(2.6,4.6):srr(5,14),1,srr(-.5,.5))); const t=pick([[1,1,1],[.8,1.1,1],[1.3,1,.7],[.7,.9,1.3]]); iT.setXYZ(i,...t); } scene.add(m); }
/* light shafts in the water */
const shaftM=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:U,vertexShader:`varying vec2 vU; varying float vI; uniform float uTime; void main(){ vU=uv; vI=instanceMatrix[3].x*.37+instanceMatrix[3].z; gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.); }`,fragmentShader:`varying vec2 vU; varying float vI; uniform float uTime; void main(){ float x=abs(vU.x-.5)*2.; float a=pow(1.-x,1.6)*smoothstep(0.,.75,vU.y)*(.35+.3*sin(uTime*.5+vI*5.)+.2*sin(uTime*.83+vI*9.)); gl_FragColor=vec4(vec3(.35,.72,.9)*a*.23,1.); }`}); mats.push(shaftM);
{ const g=new T.PlaneGeometry(1,1); geos.push(g); const N=9, m=new T.InstancedMesh(g,shaftM,N); m.frustumCulled=false; for(let i=0;i<N;i++){ m.setMatrixAt(i,M4(-26+i*6.4+srr(-2,2),5+srr(-3,2),srr(-9,3),srr(2,5.5),38,1,0,-.24-srr(0,.12))); } scene.add(m); }
/* jellyfish */
const jelM=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:U,vertexShader:`attribute vec3 color; attribute float aJ; attribute vec3 iT; varying vec3 vC,vN2; varying float vK; uniform float uTime; void main(){ vec3 p=position; float ph=uTime*1.7+instanceMatrix[3].z*3.; float s=sin(ph); if(aJ>.5){ float h=-p.y; p.x+=sin(ph*.8+h*1.7+p.z*4.)*h*.14; p.z+=cos(ph*.7+h*1.4+p.x*4.)*h*.12; p.y*=1.+s*.08; } else { float r=1.-p.y; p.xz*=1.+s*.12*r; p.y*=1.-s*.1; }
 vC=color*iT; vK=aJ; vec4 w=modelMatrix*instanceMatrix*vec4(p,1.); vN2=normalize(mat3(viewMatrix*modelMatrix*instanceMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,fragmentShader:`varying vec3 vC,vN2; varying float vK; void main(){ float f=pow(1.-abs(vN2.z),1.5); float a=vK>.5?.34:.16+f*.75; gl_FragColor=vec4(vC*a,1.); }`}); mats.push(jelM);
const jel=[]; let jelMesh; { const b=GB(); b.jit=.03; b.add(new T.SphereGeometry(1,14,7,0,TAU,0,Math.PI*.55),M4(0,0,0,1,.85,1),[1,1,1],0); b.add(new T.SphereGeometry(.5,8,5,0,TAU,0,Math.PI*.6),M4(0,.1,0,1,.8,1),[1.2,1.2,1.2],0); for(let i=0;i<9;i++){ const a=i/9*TAU, r=i%2?.75:.35, x=Math.cos(a)*r,z=Math.sin(a)*r, L=i%2?2.6:3.4, w=i%2?.05:.12; for(let k=0;k<8;k++){ const y0=-k/8*L,y1=-(k+1)/8*L,wa=w*(1-k/9),wb=w*(1-(k+1)/9); b.quad([x-wa,y0,z],[x+wa,y0,z],[x+wb,y1,z],[x-wb,y1,z],[.9,.9,.9],1); } }
 const g=b.geo(); g.computeVertexNormals(); jelMesh=new T.InstancedMesh(g,jelM,7); jelMesh.frustumCulled=false; const iT=new T.InstancedBufferAttribute(new Float32Array(21),3); g.setAttribute('iT',iT); for(let i=0;i<7;i++){ jel.push({x:-20+i*6.4+srr(-1.5,1.5),y:srr(-10,9),z:srr(-8,-3),s:srr(.75,1.5),p:srr(0,6)}); iT.setXYZ(i,...pick([[1,.45,.85],[.5,.75,1],[.75,.5,1],[.4,1,.9]])); } scene.add(jelMesh); }
/* far school */
const school=[]; for(let i=0;i<18;i++) school.push({x:srr(-6,6),y:srr(-2.2,2.2),z:srr(-17,-12),p:srr(0,6),s:srr(.5,.8)});
/* points: plankton + bubbles */
const ptV=`attribute float aS,aA; attribute vec3 aC; varying float vA; varying vec3 vC; uniform float uPx; void main(){ vA=aA; vC=aC; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=aS*uPx/-m.z; }`;
const ptM=(frag,add)=>{ const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,uniforms:{uPx:{value:800}},vertexShader:ptV,fragmentShader:`varying float vA; varying vec3 vC; void main(){ vec2 q=gl_PointCoord-.5; float r=length(q)*2.; ${frag} }`}); mats.push(m); return m; };
const planktonM=ptM('if(r>1.) discard; gl_FragColor=vec4(vC*pow(1.-r,2.)*vA,1.);',true), bubM=ptM('if(r>1.) discard; float e=smoothstep(.62,.92,r)*(1.-smoothstep(.92,1.,r)); float h=smoothstep(.3,.0,length(q-vec2(-.17,-.17))); gl_FragColor=vec4(vec3(.75,.95,1.)*vC,(e*.75+h*.9+.1)*vA);',false), puffM=ptM('if(r>1.) discard; gl_FragColor=vec4(vC*pow(1.-r,1.4)*vA,1.);',true);
const pts=(n,m)=>{ const g=new T.BufferGeometry(), A=(k)=>new T.BufferAttribute(new Float32Array(n*k),k); g.setAttribute('position',A(3)); g.setAttribute('aS',A(1)); g.setAttribute('aA',A(1)); g.setAttribute('aC',A(3)); geos.push(g); const o=new T.Points(g,m); o.frustumCulled=false; scene.add(o); return o; };
const PL=120, plank=pts(PL,planktonM), pl=[]; for(let i=0;i<PL;i++){ pl.push({x:rnd(-30,30),y:rnd(-22,22),z:rnd(-12,7),s:rnd(.08,.26),p:rnd(0,6)}); const c=pick([[.6,.95,1],[.9,1,.8],[1,.85,.6],[.5,.8,1]]); plank.geometry.attributes.aC.setXYZ(i,...c); plank.geometry.attributes.aS.setX(i,pl[i].s*2); }
const BN=150, bubO=pts(BN,bubM), bub=[]; for(let i=0;i<BN;i++) bub.push({t:0}); let bi=0;
const PN=70, puffO=pts(PN,puffM), puf=[]; for(let i=0;i<PN;i++) puf.push({t:0}); let pi2=0;
const bubble=(x,y,z,n,sp=1,s=.3)=>{ for(let i=0;i<n;i++){ const b=bub[bi=(bi+1)%BN]; b.x=x+rnd(-.3,.3); b.y=y+rnd(-.3,.3); b.z=z+rnd(-.2,.6); b.vx=rnd(-1,1)*sp; b.vy=rnd(-.4,1)*sp; b.s=s*rnd(.4,1.3); b.t=b.T=rnd(.6,1.5); } };
const puff=(x,y,z,n,col,sp=3,s=.6)=>{ for(let i=0;i<n;i++){ const b=puf[pi2=(pi2+1)%PN], a=rnd(0,TAU), v=rnd(.3,1)*sp; b.x=x; b.y=y; b.z=z+.6; b.vx=Math.cos(a)*v; b.vy=Math.sin(a)*v; b.s=s*rnd(.5,1.3); b.t=b.T=rnd(.35,.75); b.c=col; } };
/* bits */
const BIT=48, bitG=GB(); bitG.jit=.2; bitG.add(new T.TetrahedronGeometry(.16,0),null,[1,1,1]); const bitM=new T.InstancedMesh(bitG.geo(),mat(''),BIT); { const iA=new T.InstancedBufferAttribute(new Float32Array(BIT*4),4); bitM.geometry.setAttribute('iA',iA); } const bitT=new T.InstancedBufferAttribute(new Float32Array(BIT*3).fill(1),3); bitM.geometry.setAttribute('iT',bitT); bitM.frustumCulled=false; scene.add(bitM);
const bits=[]; for(let i=0;i<BIT;i++) bits.push({t:0}); let bti=0;
const bitBurst=(x,y,n,col)=>{ for(let i=0;i<n;i++){ bti=(bti+1)%BIT; const b=bits[bti], a=rnd(0,TAU), v=rnd(2,6); b.x=x; b.y=y; b.z=rnd(0,.8); b.vx=Math.cos(a)*v; b.vy=Math.sin(a)*v; b.r=rnd(0,6); b.t=b.T=rnd(.4,.8); b.s=rnd(.6,1.4); bitT.setXYZ(bti,...col); } bitT.needsUpdate=true; };
/* pops */
const popTex={}; const ptx=(s,col)=>popTex[s+col]||(popTex[s+col]=tex(256,128,(g)=>{ g.font='600 64px Poppins, sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.lineJoin='round'; g.lineWidth=14; g.strokeStyle='rgba(6,24,72,.92)'; g.strokeText(s,128,66); g.fillStyle=col; g.fillText(s,128,66); }));
const pops=[]; for(let i=0;i<10;i++){ const s=spr(glowT,0xffffff,1,false); s.material.depthTest=false; s.renderOrder=20; s.visible=false; scene.add(s); pops.push({s,t:0}); } let poi=0;
const pop=(x,y,str,col='#fff6d8',k=1)=>{ const p=pops[poi=(poi+1)%pops.length]; p.s.material.map=ptx(str,col); p.s.material.needsUpdate=true; { const hw=vh*U.uAsp.value*zoom/2-k*1.5*zoom; x=hw>0?clamp(x,camX-hw,camX+hw):camX; for(const o of pops) if(o!==p&&o.t>o.T*.45&&Math.abs(o.x-x)<1.8*zoom&&Math.abs(o.y-y)<.95*zoom) y=o.y+1*zoom; } p.x=x; p.y=y; p.k=k; p.t=p.T=.85; p.s.visible=true; };

/* ---------- audio ---------- */
const snd=(()=>{ let ac,mas,on=false,ambN=[]; const A=()=>{ if(!ac){ ac=new (window.AudioContext||window.webkitAudioContext)(); mas=ac.createGain(); mas.gain.value=0; mas.connect(ac.destination); } return ac; };
 const noiseBuf=()=>{ const b=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate), d=b.getChannelData(0); let l=0; for(let i=0;i<d.length;i++){ l=(l+.02*(Math.random()*2-1))/1.02; d[i]=l*3.5; } return b; };
 return { set(v){ on=v; if(v){ A(); ac.resume&&ac.resume(); if(!ambN.length){ const s=ac.createBufferSource(); s.buffer=noiseBuf(); s.loop=true; const f=ac.createBiquadFilter(); f.type='lowpass'; f.frequency.value=420; const g=ac.createGain(); g.gain.value=.35; s.connect(f).connect(g).connect(mas); s.start(); ambN.push(s); [98,146.8,196].forEach((fr,i)=>{ const o=ac.createOscillator(), gg=ac.createGain(), l=ac.createOscillator(), lg=ac.createGain(); o.type='sine'; o.frequency.value=fr; gg.gain.value=.03; l.frequency.value=.07+i*.05; lg.gain.value=.02; l.connect(lg).connect(gg.gain); o.connect(gg).connect(mas); o.start(); l.start(); ambN.push(o,l); }); } }
   if(ac) mas.gain.setTargetAtTime(v?.5:0,ac.currentTime,.12); },
 tone(f,d=.15,type='sine',v=.3,f2){ if(!on||!ac) return; const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain(); o.type=type; o.frequency.setValueAtTime(f,t); if(f2) o.frequency.exponentialRampToValueAtTime(f2,t+d); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(v,t+.008); g.gain.exponentialRampToValueAtTime(.0008,t+d); o.connect(g).connect(mas); o.start(t); o.stop(t+d+.03); },
 bub(){ if(!on||!ac) return; for(let i=0;i<3;i++) setTimeout(()=>snd.tone(rnd(380,760),.09,'sine',.12,rnd(900,1500)),i*45); },
 kill(){ ambN.forEach(n=>{ try{n.stop();}catch(_){} }); ambN=[]; if(ac) ac.close().catch(()=>{}); ac=null; } }; })();

/* ---------- state ---------- */
const PS=[.88,1.12,1.42,1.76,2.12,2.55], NEED=[6,8,9,10,11,1e9], RUN=45;
const P={x:0,y:0,vx:0,vy:0,yaw:-.35,pit:0,jaw:.12,size:.85,ph:0,sq:0,sqv:0,dead:0,blink:2,mood:0,inv:0,roll:0};
let mode='pause', G={}, fishes=[], shake=0, slow=0, camX=0, camY=0, zoom=1, time=0, W=0, H=0, vh=26, running=false, raf=0, last=0, over=0, fadeT=0, demo=true, introT=0, calm=false;   /* calm: at rest it only swims; nothing is eaten, nothing attacks */
const inp={on:false,id:null,ox:0,oy:0,x:0,y:0,keys:{}};
function level(){ return G.lv; }
function reset(attract){ G={score:0,lv:attract?1:0,xp:0,t:RUN,combo:0,comboT:0,ang:rnd(9,12),sh:attract?3:6,spawn:0,eaten:0}; fishes=[]; over=0; P.dead=0; P.x=0; P.y=1; P.vx=4; P.vy=0; P.size=PS[G.lv]; P.inv=1.2; P.jaw=.12; shake=0; slow=0; zoom=1+G.lv*.05; camX=P.x; camY=clampCam(P.y,1); hero.visible=true; inp.on=false; ring.style.opacity=0; msg.style.opacity=0; red.style.opacity=0; hudSync(true); for(let i=0;i<20;i++) spawn(true); }
const fmt=n=>String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g,',');
let hudC={}; function hudSync(f){ if(f) hudC={}; const s=fmt(G.score), tt=Math.max(0,Math.ceil(G.t)), w=Math.round(clamp(G.xp/NEED[G.lv],0,1)*164); if(hudC.s!==s) hScore.textContent=hudC.s=s; if(hudC.t!==tt){ hudC.t=tt; hTime.textContent='0:'+String(tt).padStart(2,'0'); hTime.style.color=tt<=8?'#ffb3a0':'#fff'; } const ww=G.lv>=5?164:w; if(hudC.w!==ww){ hudC.w=ww; hFill.style.width=ww+'px'; } if(hudC.l!==G.lv){ hudC.l=G.lv; dots.forEach((d,i)=>{ d.style.background=i<=G.lv?'#ffd257':'rgba(255,255,255,.25)'; d.style.transform=i===G.lv?'scale(1.25)':'none'; }); } }
function clampCam(y,z){ const hh=vh*z/2; const lo=-22+hh, hi=22-hh; return lo>hi?0:clamp(y,lo,hi); }
function say(t){ msg.textContent=t; msg.style.opacity=1; msg.style.transform='translate(-50%,-50%) scale(1)'; }

/* ---------- fish life ---------- */
function count(k){ let n=0; for(const f of fishes) if(f.k===k) n++; return n; }
function spawn(anywhere,force){ const lv=G.lv, hw=vh*U.uAsp.value*zoom/2, hh=vh*zoom/2; let k=force;
 if(!k){ const r=Math.random(), eat=['min','teal','gold','blue','vio'].filter(q=>SP[q].size<P.size*.9), big=['teal','gold','blue','vio'].filter(q=>SP[q].size>P.size*1.08);
   if(r<.74||!big.length){ k=eat.length>2&&Math.random()<.72?pick(eat.slice(-2)):pick(eat); } else k=big[Math.random()<.65?0:Math.min(big.length-1,1)]; }
 const s=SP[k], side=Math.random()<.5?-1:1; let x,y,tries=0;
 do{ if(anywhere){ x=rnd(-WX,WX); y=rnd(WB,WT); } else if(Math.random()<.7){ x=camX+side*(hw+s.size*1.6+1); y=camY+rnd(-hh,hh)*.9; } else { x=camX+rnd(-hw,hw); y=camY+(Math.random()<.5?-1:1)*(hh+s.size*1.5+1); } tries++; } while(tries<6&&Math.hypot(x-P.x,y-P.y)<5+s.size*1.5);
 const mk=(dx,dy)=>{ const f={k,s,x:x+dx,y:clamp(y+dy,WB,WT),z:rnd(-.5,.5),size:s.size*rnd(.94,1.06),dir:x>P.x?-1:1,vx:0,vy:0,ph:rnd(0,6),jaw:.1,yaw:0,wob:rnd(0,6),hunt:0,warn:0,tint:rnd(.92,1.08),flee:0,age:0}; f.yaw=f.dir>0?-.28:-(Math.PI-.28); fishes.push(f); return f; };
 const f=mk(0,0); if(k==='min'&&!force) for(let i=0;i<2+Math.random()*3;i++) mk(rnd(-1.6,1.6),rnd(-1.1,1.1)); else if(k==='teal'&&G.lv<3&&Math.random()<.4) mk(rnd(-1.5,1.5),rnd(-1,1));
 return f; }
function eat(f){ G.comboT=1.7; G.combo++; const b=G.combo>=10?3:G.combo>=5?2:1, pt=f.s.pts*b; G.score+=pt; G.eaten++; G.xp+=(f.size<P.size*.45?1:f.size<P.size*.7?1.4:1.8)*(mode==='play'?1:.62);
 pop(f.x,Math.max(f.y,P.y)+P.size*1.15,'+'+pt,b>2?'#ffd257':b>1?'#ffe9a6':'#ffffff',.7+Math.min(.35,f.size*.2)); if(G.combo===5||G.combo===10) pop(P.x,P.y+P.size*1.9,'x'+b,'#ff9d6b',1.5);
 const col={min:[.5,.95,.82],teal:[1,.78,.25],gold:[1,.5,.68],blue:[.3,.55,1],vio:[.6,.38,.92],shark:[.5,.54,.62],ang:[.2,.2,.45]}[f.k];
 bitBurst(f.x,f.y,5+f.size*3|0,col); bubble(f.x,f.y,0,6+f.size*3|0,2.2,.3+f.size*.1); puff(f.x,f.y,0,3,[col[0]*.35,col[1]*.35,col[2]*.35],3.4,.4+f.size*.25);
 P.sqv+=5.5; P.jaw=0; P.chomp=.16; P.mood=1; slow=Math.max(slow,f.size>1?.07:.035); shake=Math.max(shake,.05+f.size*.06);
 snd.tone(300+Math.min(G.combo,12)*45,.13,'triangle',.25,520+Math.min(G.combo,12)*60); snd.bub(); if(mode==='play') emit('score',G.score);
 if(G.xp>=NEED[G.lv]&&G.lv<5){ G.xp=0; G.lv++; shockT=0; shockR=P.size; pop(P.x,P.y+P.size*2.1,'Bigger!','#8ff5e2',1.35); bubble(P.x,P.y,.4,26,4.5,.45); puff(P.x,P.y,.5,12,[.4,.3,.1],7,.8); shake=.35; slow=.14; P.sqv+=9; P.inv=Math.max(P.inv,.7); [523,659,784,1046].forEach((q,i)=>setTimeout(()=>snd.tone(q,.22,'triangle',.2),i*70)); } }
function die(f){ if(mode!=='play'){ /* the bot always slips away */ const a=Math.atan2(P.y-f.y,P.x-f.x); P.vx=Math.cos(a)*17; P.vy=Math.sin(a)*17; P.inv=1; bubble(P.x,P.y,0,14,3,.35); f.hunt=0; f.calm=3; P.mood=-1; return; }
 P.dead=1; hero.visible=false; f.jaw=0; f.chomp=.3; bubble(P.x,P.y,0,34,4,.4); bitBurst(P.x,P.y,14,[1,.5,.25]); puff(P.x,P.y,.5,14,[.9,.35,.2],6,1); shake=.8; slow=.35; red.style.opacity=.9; over=1.75; say('Eaten!'); snd.tone(180,.5,'sawtooth',.25,50); emit('hit'); emit('lose',{score:G.score}); ring.style.opacity=0; }

function bot(){ let best=null,bs=1e9; const px=P.x,py=P.y; for(const f of fishes){ if(f.size>P.size*.92) continue; const dx=f.x-px,dy=f.y-py,d=Math.hypot(dx,dy); let s=d-f.size*2.6-(dx*P.vx+dy*P.vy)/(d+.1)*.14; if(Math.abs(f.x)>WX-1||f.y>WT||f.y<WB) s+=8; s+=Math.abs(f.y+2)*.22+Math.max(0,-8-f.y)*1.2; for(const q of fishes) if(q.size>P.size*1.05&&Math.hypot(q.x-f.x,q.y-f.y)<q.size*1.5+2.2) s+=9; if(f===G.tgt) s-=1.2; if(s<bs){ bs=s; best=f; } }
 G.tgt=best; let ax=0,ay=0; if(best){ const d=Math.hypot(best.x-px,best.y-py)||1; ax=(best.x+best.vx*.15-px)/d; ay=(best.y+best.vy*.15-py)/d; } else { ax=Math.cos(time*.6)-px*.05; ay=Math.sin(time*.9)*.7-py*.05; }
 let dang=0; for(const f of fishes){ if(f.size<=P.size*1.05) continue; const dx=px-f.x,dy=py-f.y,d=Math.hypot(dx,dy), r=f.size*1.5+P.size+3; if(d<r){ const w=Math.pow((r-d)/r,1.3)*3.4; ax+=dx/d*w-(dy/d)*w*.35*(ax*-dy+ay*dx>0?1:-1); ay+=dy/d*w+(dx/d)*w*.35*(ax*-dy+ay*dx>0?1:-1); dang=Math.max(dang,(r-d)/r); } }
 const m=3.2; if(px>WX-m) ax-=(px-WX+m)*.9; if(px<-WX+m) ax+=(-WX+m-px)*.9; if(py>WT-m) ay-=(py-WT+m)*.9; if(py<WB+m) ay+=(WB+m-py)*.9;
 P.scare=dang; const l=Math.hypot(ax,ay)||1; return [ax/l*Math.min(1,l+.25),ay/l*Math.min(1,l+.25)]; }
function steer(){ if(mode!=='play') return calm||mode==='idle'?[Math.sin(time*.55)*.5,Math.sin(time*.9)*.14]:bot(); let x=0,y=0; const k=inp.keys; if(k.l) x-=1; if(k.r) x+=1; if(k.u) y+=1; if(k.d) y-=1; if(x||y){ const l=Math.hypot(x,y); return [x/l,y/l]; } if(inp.on){ let dx=inp.x-inp.ox,dy=inp.y-inp.oy; const l=Math.hypot(dx,dy); if(l<4) return [0,0]; const m=Math.min(1,l/46); return [dx/l*m,-dy/l*m]; } return [0,0]; }

/* ---------- update ---------- */
function update(dt0){ if(mode==='pause'){ shake=0; return; } time+=dt0; U.uTime.value=time;
 let dt=dt0; if(slow>0){ slow-=dt0; dt*=.22; }
 if(introT>0) introT-=dt;
 /* player */
 if(!P.dead&&!over){ const [ix,iy]=steer(), sp=9.2+G.lv*.75; P.vx=damp(P.vx,ix*sp,ix||iy?6.5:3,dt); P.vy=damp(P.vy,iy*sp,ix||iy?6.5:3,dt); P.x+=P.vx*dt; P.y+=P.vy*dt; if(P.x>WX){P.x=WX;P.vx*=-.2;} if(P.x<-WX){P.x=-WX;P.vx*=-.2;} if(P.y>WT){P.y=WT;P.vy*=-.2;} if(P.y<WB){P.y=WB;P.vy*=-.2;}
   if(mode==='play'){ let d=0; for(const f of fishes) if(f.size>P.size*1.05){ const r=f.size*1.4+P.size+2.6, q=Math.hypot(f.x-P.x,f.y-P.y); if(q<r) d=Math.max(d,(r-q)/r); } P.scare=d; }
 } else { P.vx*=Math.exp(-3*dt); P.vy*=Math.exp(-3*dt); if(over&&!P.dead){ P.x+=P.vx*dt; P.y+=P.vy*dt; } }
 const spd=Math.hypot(P.vx,P.vy); P.ph-=dt*(5+spd*1.5); if(P.inv>0) P.inv-=dt; if((calm||mode==='idle')&&mode!=='play') P.inv=.5;
 if(Math.abs(P.vx)>.6) P.face=P.vx>0?1:-1; const yt=(P.face||1)>0?-.42:-(Math.PI-.42); P.yaw=damp(P.yaw,yt,11,dt); P.pit=damp(P.pit,clamp(Math.atan2(P.vy,Math.abs(P.vx)+2.2)*.85,-.8,.8),9,dt);
 P.size=damp(P.size,PS[G.lv],4,dt); P.sqv+=-P.sq*190*dt; P.sqv*=Math.exp(-9*dt); P.sq+=P.sqv*dt;
 if(Math.random()<dt*(1+spd*.35)&&!P.dead) bubble(P.x-Math.sign(P.vx||1)*P.size,P.y,0,1,.5,.16+P.size*.07);
 /* fish */
 const hw=vh*U.uAsp.value*zoom/2, hh=vh*zoom/2; let near=0;
 for(let i=fishes.length-1;i>=0;i--){ const f=fishes[i]; f.age+=dt; const dx=P.x-f.x,dy=P.y-f.y,d=Math.hypot(dx,dy)||.01, big=f.size>P.size*1.05, small=f.size<P.size*.92; let ax=f.dir,ay=Math.sin(time*.8+f.wob)*.28, sp=f.s.sp*.62, jt=.1+Math.sin(time*2+f.wob)*.05;
   if(f.calm>0) f.calm-=dt;
   const hunter=f.k==='shark'||f.k==='ang';
   if(P.dead||over){ } else if(small&&d<3.4+P.size*1.1){ f.flee=1; ax=-dx/d; ay=-dy/d; sp=f.s.sp*(1.18); jt=.5; if(Math.abs(f.x)>WX-1) ax=-Math.sign(f.x); }
   else if(big&&!(f.calm>0)&&P.inv<=0){ const rr=hunter?15:4.6+f.size*1.5; if(d<rr&&(f.hunt>0||f.huntN!==1||hunter)){ if(f.hunt<=0&&(!f.huntN||hunter&&f.huntN<2)){ f.hunt=hunter?rnd(4.5,6):rnd(1.8,2.8); f.huntN=(f.huntN||0)+1; pop(f.x,f.y+f.size*1.1,'!','#ff6b5e',1.3+f.size*.15); snd.tone(140,.25,'square',.08,110); } if(f.hunt>0){ ax=dx/d; ay=dy/d; sp=f.s.sp*(hunter?1.62:1.35)*(mode==='play'?1:.86)+(d<f.size*2.4?1.4:0); jt=d<f.size*2.6?.75:.3; } } }
   if(f.hunt>0){ f.hunt-=dt; if(f.hunt<=0){ f.calm=4; if(hunter&&f.huntN>=2||P.dead) f.leave=1; } }
   if(f.leave){ ax=f.dir; ay=.05; sp=f.s.sp*1.2; }
   if(f.x>WX+1.5&&!f.leave&&f.hunt<=0&&!hunter) f.dir=-1; if(f.x<-WX-1.5&&!f.leave&&f.hunt<=0&&!hunter) f.dir=1; if(f.y>WT-.5) ay-=.8; if(f.y<WB+.5) ay+=.8;
   const l=Math.hypot(ax,ay)||1; f.vx=damp(f.vx,ax/l*sp,f.hunt>0?2.6:3.4,dt); f.vy=damp(f.vy,ay/l*sp*(f.flee||f.hunt>0?1:.6),3,dt); f.x+=f.vx*dt; f.y+=f.vy*dt; f.flee=0;
   if(Math.abs(f.vx)>.4){ const nd=f.vx>0?1:-1; if(f.hunt>0||small) f.dir=nd; f.yaw=damp(f.yaw,nd>0?-.28:-(Math.PI-.28),6,dt); }
   if(f.chomp>0){ f.chomp-=dt; jt=0; } f.jaw=damp(f.jaw,jt,12,dt); f.ph-=dt*(4+Math.hypot(f.vx,f.vy)*2.2/Math.sqrt(f.size));
   if(f.k==='ang'&&f.z<-.4) f.z=damp(f.z,0,1.1,dt);
   /* contact */
   if(!P.dead&&!over){ const fx=Math.cos(P.yaw)*P.size*.55, reach=P.size*.95+f.size*.62; const md=Math.hypot(P.x+fx-f.x,P.y-f.y);
     if(small&&!((calm||mode==='idle')&&mode!=='play')){ if(md<reach+1.1) near=Math.max(near,1-(md-reach)/1.1); if(md<reach*.82+.15){ f.x+=(P.x+fx-f.x)*Math.min(1,dt*9); f.y+=(P.y-f.y)*Math.min(1,dt*9); } if(md<reach*.74||d<P.size*.8){ eat(f); fishes.splice(i,1); continue; } }
     else if(big){ const mx=f.x+Math.cos(f.yaw)*f.size*.6; if(Math.hypot(mx-P.x,f.y-P.y)<f.size*.62+P.size*.42&&P.inv<=0) die(f); }
     else if(d<(f.size+P.size)*.55){ const k=((f.size+P.size)*.55-d); f.x-=dx/d*k; f.y-=dy/d*k; P.vx+=dx/d*2; P.vy+=dy/d*2; P.sqv+=1.5; } }
   const off=Math.abs(f.x-camX)>hw+14+f.size*2||Math.abs(f.y-camY)>hh+14+f.size*2; if(off||Math.abs(f.x)>WX+12) fishes.splice(i,1); }
 /* jaw & face */
 if(P.chomp>0){ P.chomp-=dt; P.jaw=damp(P.jaw,0,40,dt); } else P.jaw=damp(P.jaw,.24+Math.sin(time*2.2)*.05+near*.68+(P.scare>.25?.18:0),16,dt);
 P.mood=damp(P.mood,0,1.6,dt);
 /* director */
 if(!over){ G.t-=mode==='play'?dt:mode==='idle'?0:dt*.75; if(G.comboT>0){ G.comboT-=dt; if(G.comboT<=0) G.combo=0; }
   G.spawn-=dt; let onScr=0; for(const f of fishes) if(f.size<P.size*.92&&Math.abs(f.x-camX)<hw+7&&Math.abs(f.y-camY)<hh+7) onScr++; if(G.spawn<=0&&fishes.length<40){ spawn(false, onScr<8?pick(['min','teal','gold','blue','vio'].filter(q=>SP[q].size<P.size*.9).slice(-2)):null); G.spawn=onScr<8?.14:.4; }
   G.sh-=dt; if(G.sh<=0&&G.lv<5){ if(count('shark')<1){ const f=spawn(false,'shark'); f.huntN=mode==='play'&&G.t>38?1:0; } G.sh=rnd(8,12); } if(G.lv>=5&&G.sh<=0){ spawn(false,'shark'); G.sh=4; }
   G.ang-=dt; if(G.ang<=0){ if(!count('ang')){ const s=Math.random()<.5?-1:1; const f=spawn(false,'ang'); f.x=camX+s*(hw+5.5); f.y=camY-hh*.35; f.dir=-s; f.yaw=f.dir>0?-.28:-(Math.PI-.28); f.z=-9; } G.ang=rnd(13,17); }
   if(G.t<=0){ if(mode==='play'){ over=2; say('Score '+fmt(G.score)); emit('win',{score:G.score}); [523,659,784].forEach((q,i)=>setTimeout(()=>snd.tone(q,.35,'sine',.22),i*110)); } else { fadeT=.9; over=.45; } } }
 else { over-=dt0; if(over<=0){ over=0; reset(mode!=='play'); } }
 if(mode==='play') hudSync();
 /* particles */
 for(const b of bub) if(b.t>0){ b.t-=dt; b.vy+=(2.2-b.vy)*dt*1.6; b.vx*=Math.exp(-2*dt); b.x+=b.vx*dt+Math.sin(time*6+b.y*3)*dt*.3; b.y+=b.vy*dt; }
 for(const b of puf) if(b.t>0){ b.t-=dt; b.vx*=Math.exp(-4*dt); b.vy*=Math.exp(-4*dt); b.x+=b.vx*dt; b.y+=b.vy*dt; }
 for(const b of bits) if(b.t>0){ b.t-=dt; b.vx*=Math.exp(-3*dt); b.vy=b.vy*Math.exp(-3*dt)-1.5*dt; b.x+=b.vx*dt; b.y+=b.vy*dt; b.r+=dt*8; }
 for(const p of pops) if(p.t>0){ p.t-=dt0; p.y+=dt0*1.8*(p.t/p.T); if(p.t<=0) p.s.visible=false; }
 if(shockT<1) shockT+=dt0*2;
 shake=damp(shake,0,7,dt0);
 /* camera */
 const zt=1+G.lv*.055; zoom=damp(zoom,zt,2.5,dt0); const hw2=vh*U.uAsp.value*zoom/2, lx=Math.max(0,WX+3.2-hw2); camX=damp(camX,clamp(P.x+P.vx*.16,-lx,lx),4.2,dt0); camY=damp(camY,clampCam(P.y+P.vy*.12,zoom),4.2,dt0);
 if(red.style.opacity>0&&!P.dead) red.style.opacity=0;
}
const m4=new T.Matrix4(), q1=new T.Quaternion(), q2=new T.Quaternion(), Yx=new T.Vector3(0,1,0), Zx=new T.Vector3(0,0,1), vv=new T.Vector3(), sv=new T.Vector3();
function draw(){
 const n={}; for(const k of ORDER) n[k]=0; let ang=null;
 const put=(s,x,y,z,yaw,pit,sc,ph,jaw,amp,fl,t)=>{ const i=n[s.key]++; if(i>=MAXI+30) return; q1.setFromAxisAngle(Yx,yaw); q2.setFromAxisAngle(Zx,pit); q1.multiply(q2); m4.compose(vv.set(x,y,z),q1,sv.set(sc,sc,sc)); s.mesh.setMatrixAt(i,m4); s.iA.setXYZW(i,ph,jaw,amp,fl); s.iT.setXYZ(i,t,t,t); };
 for(const f of fishes){ put(f.s,f.x,f.y,f.z,f.yaw,clamp(Math.atan2(f.vy,Math.abs(f.vx)+1)*.6,-.6,.6),f.size,f.ph,f.jaw,f.k==='ang'?.5:1,0,f.tint); if(f.k==='ang') ang=f; }
 for(const s of school){ const t=time*.25, ox=((t*3+s.p*.2)%64)-32; put(SP.min,ox+s.x+Math.sin(time+s.p)*.3,4+Math.sin(t*1.7)*2+s.y+Math.sin(time*.8+s.p*2)*.3,s.z,-.1,0,s.s,-time*9+s.p,.05,1,0,.8); }
 for(const k of ORDER){ const s=SP[k]; s.mesh.count=Math.min(n[k],MAXI+30); s.mesh.instanceMatrix.needsUpdate=true; s.iA.needsUpdate=true; s.iT.needsUpdate=true; }
 angG.visible=angG2.visible=!!ang; if(ang){ const c=Math.cos(ang.yaw), k=ang.size; angG.position.set(ang.x+c*1.5*k,ang.y+1.1*k,ang.z-Math.sin(ang.yaw)*1.5*k+.2); angG2.position.copy(angG.position); const s=3+Math.sin(time*5)*.5; angG.scale.set(s,s,1); }
 /* hero */
 const st=clamp(P.sq,-.3,.3), run=clamp(Math.hypot(P.vx,P.vy)*.008,0,.1); hero.position.set(P.x,P.y,0); hero.rotation.set(0,P.yaw,P.pit,'YXZ'); heroIn.scale.set(P.size*(1+run-st*.8),P.size*(1-run*.8+st),P.size*(1-run*.8+st*.6)); heroIn.position.y=Math.sin(time*2.6)*.06*P.size;
 heroMat.uniforms.uA.value.set(P.ph,P.jaw,.85,P.inv>0&&mode==='play'&&P.inv<1&&!over?.12+.12*Math.sin(time*22):0);
 const bl=(P.blink-=.016)<0?1:0; if(P.blink<-.12) P.blink=rnd(1.5,4); const sc=clamp((P.scare||0)*1.8,0,1), hap=clamp(P.mood,0,1);
 for(const e of eyes){ const es=1+sc*.2; e.e.scale.set(es,es,es); const lk=G.tgt&&mode!=='play'?G.tgt:null; e.pg.position.x=damp(e.pg.position.x,.08+clamp(P.vx*.008*(P.face||1),-.02,.06),.1,1); e.pg.position.y=damp(e.pg.position.y,clamp(P.vy*.012,-.1,.1),.1,1); const ps=1-sc*.4+near2*.12; e.pg.scale.set(ps,ps,1); e.lid.rotation.z=bl?-.1:1.32-hap*.6+sc*.35; e.lid.visible=true; }
 bulb.getWorldPosition(U.uLure.value); const lg=1+Math.sin(time*4.3)*.12; lureG.scale.set(2.3*lg,2.3*lg,1); U.uLureK.value=P.dead?0:lg;
 shock.position.set(P.x,P.y,.5); const sk=1-Math.pow(1-Math.min(1,shockT),3); shock.scale.setScalar(shockR*(1+sk*4.5)); shock.material.opacity=shockT<1?(1-shockT)*.8:0; shock.visible=shockT<1;
 /* jelly, points, bits */
 for(let i=0;i<jel.length;i++){ const j=jel[i], y=j.y+Math.sin(time*.35+j.p)*2.2; m4.compose(vv.set(j.x+Math.sin(time*.2+j.p)*1.5,y,j.z),q1.setFromAxisAngle(Zx,Math.sin(time*.5+j.p)*.16),sv.set(j.s,j.s,j.s)); jelMesh.setMatrixAt(i,m4); } jelMesh.instanceMatrix.needsUpdate=true;
 { const a=plank.geometry.attributes; for(let i=0;i<PL;i++){ const p=pl[i]; let x=p.x+Math.sin(time*.3+p.p)*1.2, y=p.y+Math.sin(time*.23+p.p*2)*1; x=camX+((x-camX+90)%60)-30; y=camY+((y-camY+66)%44)-22; a.position.setXYZ(i,x,y,p.z); a.aA.setX(i,.28+.4*Math.max(0,Math.sin(time*1.3+p.p*5))); } a.position.needsUpdate=a.aA.needsUpdate=a.aS.needsUpdate=true; }
 const fl=(o,arr,al,gr)=>{ const a=o.geometry.attributes; for(let i=0;i<arr.length;i++){ const b=arr[i]; if(b.t>0){ const k=b.t/b.T; a.position.setXYZ(i,b.x,b.y,b.z); a.aS.setX(i,b.s*2*(gr?1.4-k*.4:1)); a.aA.setX(i,Math.min(1,k*2.5)*al); if(b.c) a.aC.setXYZ(i,...b.c); else a.aC.setXYZ(i,1,1,1); } else a.aS.setX(i,0); } a.position.needsUpdate=a.aS.needsUpdate=a.aA.needsUpdate=a.aC.needsUpdate=true; };
 fl(bubO,bub,.85); fl(puffO,puf,.7,1);
 for(let i=0;i<BIT;i++){ const b=bits[i]; if(b.t>0){ q1.setFromAxisAngle(vv.set(.6,.6,.52),b.r); const s=b.s*(b.t/b.T)*1.3; m4.compose(vv.set(b.x,b.y,b.z),q1,sv.set(s,s,s)); } else m4.makeScale(0,0,0); bitM.setMatrixAt(i,m4); } bitM.instanceMatrix.needsUpdate=true;
 for(const p of pops) if(p.t>0){ const k=1-p.t/p.T, s=p.k*(k<.16?k/.16*1.25:k<.28?1.25-(k-.16)/.12*.25:1)*2.1*zoom; p.s.position.set(p.x,p.y+.4,2); p.s.scale.set(s*2,s,1); p.s.material.opacity=k>.7?(1-k)/.3:1; }
 if(fadeT>0){ fade.style.opacity=clamp(1-Math.abs(fadeT-.45)/.45,0,1); } else fade.style.opacity=0;
 const dist=vh*zoom/2/Math.tan(cam.fov*Math.PI/360), sx=(Math.random()-.5)*shake*1.6, sy=(Math.random()-.5)*shake*1.6; cam.position.set(camX+sx,camY+sy,dist); cam.lookAt(camX+sx*.6,camY+sy*.6,0); U.uCam.value.copy(cam.position); U.uVH.value=vh*zoom;
 R.render(scene,cam); }
let near2=0;
function frame(t){ if(!running) return; raf=requestAnimationFrame(frame); const dt=Math.min(.05,Math.max(0,(t-last)/1000)); last=t; if(fadeT>0) fadeT-=dt; update(dt); draw(); }

/* ---------- input ---------- */
const dn=e=>{ if(mode!=='play'||inp.on) return; const p=WK.local(pad,e); inp.on=true; inp.id=e.pointerId; inp.ox=inp.x=p.x; inp.oy=inp.y=p.y; try{ pad.setPointerCapture(e.pointerId); }catch(_){} ring.style.left=p.x+'px'; ring.style.top=p.y+'px'; knob.style.transform='none'; ring.style.opacity=1; e.preventDefault(); };
const mv=e=>{ if(!inp.on||e.pointerId!==inp.id) return; const p=WK.local(pad,e); inp.x=p.x; inp.y=p.y; let dx=p.x-inp.ox,dy=p.y-inp.oy; const l=Math.hypot(dx,dy), M=50; if(l>M){ inp.ox+=dx*(1-M/l); inp.oy+=dy*(1-M/l); dx*=M/l; dy*=M/l; ring.style.left=inp.ox+'px'; ring.style.top=inp.oy+'px'; } knob.style.transform='translate('+dx*.68+'px,'+dy*.68+'px)'; };
const upx=e=>{ if(e.pointerId!==inp.id) return; inp.on=false; inp.id=null; ring.style.opacity=0; };
pad.addEventListener('pointerdown',dn); pad.addEventListener('pointermove',mv); pad.addEventListener('pointerup',upx); pad.addEventListener('pointercancel',upx);
const KM={ArrowLeft:'l',a:'l',A:'l',ArrowRight:'r',d:'r',D:'r',ArrowUp:'u',w:'u',W:'u',ArrowDown:'d',s:'d',S:'d'};
const kd=e=>{ const k=KM[e.key]; if(!k||mode!=='play') return; const a=document.activeElement; if(a&&/INPUT|TEXTAREA/.test(a.tagName)) return; inp.keys[k]=1; e.preventDefault(); }, ku=e=>{ const k=KM[e.key]; if(k) inp.keys[k]=0; };
window.addEventListener('keydown',kd); window.addEventListener('keyup',ku);

/* ---------- instance ---------- */
const inst={
 resize(){ const w=host.clientWidth|0,h=host.clientHeight|0; if(!w||!h||(w===W&&h===H)) return; W=w; H=h; R.setSize(w,h,false); const a=w/h; vh=Math.sqrt(225/a); if(a>1) vh=Math.max(vh,11.5); cam.aspect=a; cam.updateProjectionMatrix(); U.uAsp.value=a; const px=h*R.getPixelRatio()/(2*Math.tan(cam.fov*Math.PI/360)); for(const m of [planktonM,bubM,puffM]) m.uniforms.uPx.value=px; hTop.style.top=(h>700?58:14)+'px'; hTop.style.left=(a>1.6?58:18)+'px'; camY=clampCam(camY,zoom); if(G.t!==undefined) draw(); },
 setMode(m){ if(m===mode) return; const was=mode; mode=m; const pl=m==='play'; hud.style.display=pl?'block':'none'; pad.style.pointerEvents=pl?'auto':'none'; inp.on=false; inp.keys={}; ring.style.opacity=0;
   if(pl){ if(demo){ demo=false; reset(false); } hudSync(true); } else if(m==='idle'){ /* idle: the fish waits in its own run; play picks it up */ if(demo||G.t===undefined){ demo=false; reset(false); } } else if(m==='attract'){ if(!demo||G.t===undefined){ demo=true; reset(true); } } },
 start(){ if(running) return; running=true; last=performance.now(); raf=requestAnimationFrame(frame); },
 stop(){ running=false; cancelAnimationFrame(raf); },
 restart(){ reset(demo); },
 setCalm(v){ calm=!!v; },
 snapshot(){ draw(); return cv.toDataURL('image/jpeg',.8); },
 setSound(v){ snd.set(!!v); },
 destroy(){ inst.stop(); window.removeEventListener('keydown',kd); window.removeEventListener('keyup',ku); snd.kill(); geos.forEach(g=>g.dispose()); mats.forEach(m=>m.dispose()); texs.forEach(t=>t.dispose()); for(const k of ORDER) SP[k].mesh.dispose(); R.dispose(); R.forceContextLoss(); [cv,vig,red,fade,hud,pad].forEach(e=>e.remove()); },
 get debug(){ return {P,G,fishes,info:R.info.render}; }
};
W=0; inst.resize(); reset(true); inst.resize(); draw(); emit('ready'); return inst;
}});
})();
