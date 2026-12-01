/* Slingshot Menace (landscape), autoplay show piece: a bot draws the big slingshot and knocks every target down.
   Everything is built in code: forest, ruins, box physics, particles. No input, HUD or sound ('play' = 'attract'). */
(()=>{ const WK=window.WK;
WK.game('sling',{ title:'Slingshot Menace', orient:'landscape', tip:'pull back further for a stronger shot',
async create(host,opts={}){
const T=await WK.three();
const ev=(t,d)=>{ try{ opts.onEvent&&opts.onEvent(t,d); }catch(_){} };
const {min,max,abs,sin,cos,sqrt,floor,PI,hypot,exp,pow}=Math, TAU=PI*2;
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, smooth=(a,b,v)=>{ v=clamp((v-a)/(b-a)); return v*v*(3-2*v); };
const damp=(a,b,k,dt)=>lerp(a,b,1-exp(-k*dt));
const rng=s=>()=>{ s|=0; s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return((t^t>>>14)>>>0)/4294967296; };
const R0=rng(7), rr=(a,b,r=R0)=>a+(b-a)*r();
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), C=h=>new T.Color(h), Q=()=>new T.Quaternion(), M=()=>new T.Matrix4();
const trs=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>M().compose(V(x,y,z),Q().setFromEuler(new T.Euler(rx,ry,rz)),V(sx,sy,sz));

/* ------------------------------------------------------------ renderer */
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(min(window.devicePixelRatio||1,2));
renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap;
const cv=renderer.domElement; cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:block'; host.appendChild(cv);
const scene=new T.Scene(), cam=new T.PerspectiveCamera(38,2,.1,160);
const trash=[]; const keep=x=>(trash.push(x),x);

/* ------------------------------------------------------------ geometry kit */
function soup(){ const P=[],N=[],K=[],v=V(),n=V(),lv=V(),ln=V(),nm=new T.Matrix3(),c=C(0),I=M();
  const o={ P,N,K, add(g,m,col,q={}){ m=m||I; g=g.index?g.toNonIndexed():g; if(q.flat!==false) g.computeVertexNormals();
      const p=g.attributes.position, gn=g.attributes.normal; nm.getNormalMatrix(m); let j=1;
      const flip=m.determinant()<0;
      for(let t=0;t<p.count;t+=3){ if(q.jit) j=1+(R0()-.5)*q.jit; for(let k0=0;k0<3;k0++){ const i=t+(flip?2-k0:k0);
        lv.fromBufferAttribute(p,i); ln.fromBufferAttribute(gn,i); v.copy(lv).applyMatrix4(m); n.copy(ln).applyMatrix3(nm).normalize();
        if(typeof col==='function') c.copy(col(v,n,lv,ln)); else c.set(col);
        if(q.edge!==undefined&&max(abs(ln.x),abs(ln.y),abs(ln.z))<.93) c.set(q.edge);
        P.push(v.x,v.y,v.z); N.push(n.x,n.y,n.z); K.push(c.r*j,c.g*j,c.b*j); } } return o; },
    geo(){ const g=keep(new T.BufferGeometry()); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setAttribute('normal',new T.Float32BufferAttribute(N,3)); g.setAttribute('color',new T.Float32BufferAttribute(K,3)); return g; } };
  return o; }
function cbox(w=1,h=1,d=1,b=.08){ const P=[], q=[w/2,h/2,d/2], v=(sx,sy,sz,a)=>{ const s=[sx,sy,sz]; return [0,1,2].map(i=>s[i]*(i===a?q[i]:q[i]-b)); };
  const tri=(a,b2,c)=>{ const ux=b2[0]-a[0],uy=b2[1]-a[1],uz=b2[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx; if(nx*(a[0]+b2[0]+c[0])+ny*(a[1]+b2[1]+c[1])+nz*(a[2]+b2[2]+c[2])<0) P.push(...a,...c,...b2); else P.push(...a,...b2,...c); };
  const quad=(a,b2,c,e)=>{ tri(a,b2,c); tri(a,c,e); };
  for(const s of [-1,1]){ quad(v(s,-1,-1,0),v(s,1,-1,0),v(s,1,1,0),v(s,-1,1,0)); quad(v(-1,s,-1,1),v(1,s,-1,1),v(1,s,1,1),v(-1,s,1,1)); quad(v(-1,-1,s,2),v(1,-1,s,2),v(1,1,s,2),v(-1,1,s,2)); }
  for(const a of [-1,1]) for(const c of [-1,1]){ quad(v(a,c,-1,0),v(a,c,1,0),v(a,c,1,1),v(a,c,-1,1)); quad(v(a,-1,c,0),v(a,1,c,0),v(a,1,c,2),v(a,-1,c,2)); quad(v(-1,a,c,1),v(1,a,c,1),v(1,a,c,2),v(-1,a,c,2)); }
  for(const a of [-1,1]) for(const c of [-1,1]) for(const e of [-1,1]) tri(v(a,c,e,0),v(a,c,e,1),v(a,c,e,2));
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.computeVertexNormals(); return g; }
function tube(pts,rad,sides=7){ const P=[],I=[]; let up=V(0,0,1);
  for(let i=0;i<pts.length;i++){ const d=V().subVectors(pts[min(i+1,pts.length-1)],pts[max(i-1,0)]).normalize(); const a=V().crossVectors(d,up); if(a.lengthSq()<1e-4) a.set(1,0,0); a.normalize(); const b=V().crossVectors(a,d).normalize(); up=b;
    for(let k=0;k<sides;k++){ const t=k/sides*TAU, r=rad[i]*(1+.12*sin(t*3+i)); P.push(pts[i].x+(a.x*cos(t)+b.x*sin(t))*r,pts[i].y+(a.y*cos(t)+b.y*sin(t))*r,pts[i].z+(a.z*cos(t)+b.z*sin(t))*r); } }
  for(let i=0;i<pts.length-1;i++) for(let k=0;k<sides;k++){ const a=i*sides+k,b=i*sides+(k+1)%sides,c=a+sides,e=b+sides; I.push(a,b,c,b,e,c); }
  const last=pts.length-1; P.push(pts[last].x,pts[last].y,pts[last].z); const ci=P.length/3-1; for(let k=0;k<sides;k++) I.push(last*sides+k,last*sides+(k+1)%sides,ci);
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setIndex(I); g.computeVertexNormals(); return g; }
function blob(r,det,amp,seed){ const g=new T.IcosahedronGeometry(r,det), p=g.attributes.position, v=V(); for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i); const n=sin(v.x*3.1+seed)*cos(v.y*2.7+seed*2)*sin(v.z*3.7+seed*3); v.multiplyScalar(1+n*amp); p.setXYZ(i,v.x,v.y,v.z); } g.computeVertexNormals(); return g; }
const tex=(w,h,f)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; f(c.getContext('2d'),w,h); const t=keep(new T.CanvasTexture(c)); t.colorSpace=T.SRGBColorSpace; return t; };
const glowTex=tex(128,128,(x)=>{ const g=x.createRadialGradient(64,64,0,64,64,64); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.18,'rgba(255,255,255,.62)'); g.addColorStop(.45,'rgba(255,255,255,.18)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,128,128); });
const sprite=(col,s,op=1,t=glowTex)=>{ const m=keep(new T.SpriteMaterial({map:t,color:col,transparent:true,opacity:op,blending:T.AdditiveBlending,depthWrite:false})); const o=new T.Sprite(m); o.scale.setScalar(s); return o; };

/* ------------------------------------------------------------ look: one Lambert with painted noise, rim light and coloured air */
const U={t:{value:0}, dark:{value:0}};
const AIR=`uniform float uT; varying vec3 vWP;
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
vec3 airCol(vec3 p){ float s=smoothstep(-15.,13.,p.x+(p.y-5.)*.25); vec3 a=mix(vec3(.012,.045,.085),vec3(.085,.085,.36),s); a=mix(a,vec3(.03,.06,.17),smoothstep(6.,20.,p.y)*.7);
  float g=exp(-length((p.xy-vec2(0.,5.))*vec2(.16,.15))); return mix(a,vec3(.20,.36,.72),g*.9); }
vec3 air(vec3 c,vec3 p){ float d=length(cameraPosition-p); float f=1.-exp(-pow(max(d-9.,0.)*.0335,1.5)); c=mix(c,airCol(p),f);
  float m=smoothstep(-.7,-7.,p.y); return mix(c,mix(vec3(.05,.10,.34),vec3(.14,.20,.62),smoothstep(-14.,14.,p.x)),m*.92); }`;
function mat(o={}){ const m=keep(new T.MeshLambertMaterial({vertexColors:true,side:o.side||T.FrontSide,map:o.map||null}));
  m.onBeforeCompile=s=>{ s.uniforms.uT=U.t;
    s.vertexShader='uniform float uT; varying vec3 vWP;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec3 ip_=vec3(0.);
      #ifdef USE_INSTANCING
      ip_=instanceMatrix[3].xyz;
      #endif
      ${o.sway?`float sw_=${o.sway}; transformed.x+=sin(uT*1.1+ip_.x*.7+ip_.z*.5+transformed.y*.6)*sw_; transformed.z+=cos(uT*.9+ip_.z*.6+ip_.x*.3)*sw_*.6;`:''}
      vec4 w_=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      w_=instanceMatrix*w_;
      #endif
      vWP=(modelMatrix*w_).xyz;`);
    s.fragmentShader=AIR+'\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      diffuseColor.rgb*=${o.noise===undefined?'.80+.40*vn(vWP*1.25)*(.55+.9*vn(vWP*5.3))':o.noise};`)
      .replace('#include <normal_fragment_maps>',o.up?'normal=normalize(normalize(viewMatrix*vec4(0.,1.,.25,0.)).xyz);':'#include <normal_fragment_maps>')
      .replace('#include <opaque_fragment>',`{ vec3 vd_=normalize(vViewPosition); float ri_=pow(1.-clamp(dot(vd_,normal),0.,1.),2.6); vec3 wn_=inverseTransformDirection(normal,viewMatrix);
        outgoingLight+=diffuseColor.rgb*vec3(.55,.75,1.6)*ri_*${(o.rim===undefined?1.2:o.rim).toFixed(2)}*smoothstep(-.35,.75,wn_.y-wn_.z*.45);
        ${o.glow?`outgoingLight+=diffuseColor.rgb*${o.glow};`:''}
        outgoingLight=air(outgoingLight,vWP); }
      #include <opaque_fragment>`); };
  m.customProgramCacheKey=()=>JSON.stringify([o.sway,o.noise,o.rim,o.glow,!!o.map,o.up]); return m; }
const mWorld=mat(), mLeaf=mat({side:T.DoubleSide,sway:'.10*smoothstep(.0,1.,transformed.y)',rim:.5,up:1}), mTree=mat({sway:'.10*smoothstep(3.,13.,transformed.y)',rim:1.5}), mHero=mat({noise:'.92+.16*vn(vWP*3.)',rim:1.5,glow:'.18'});

/* ------------------------------------------------------------ lights + sky */
scene.add(new T.HemisphereLight(0x8ea6ff,0x2c3a24,1.25));
const sun=new T.DirectionalLight(0xd9d2ff,3.1); sun.position.set(-7,15,8); sun.target.position.set(0,0,-7); scene.add(sun,sun.target);
sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0012; sun.shadow.normalBias=.03; { const c=sun.shadow.camera; c.left=-12; c.right=12; c.top=13; c.bottom=-13; c.near=2; c.far=42; }
const back=new T.DirectionalLight(0x6fa8ff,1.3); back.position.set(0,9,-30); scene.add(back);
{ const m=keep(new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{uT:U.t},vertexShader:'varying vec3 vWP; void main(){ vWP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
   fragmentShader:AIR+`void main(){ vec3 d=normalize(vWP-cameraPosition); vec3 p=cameraPosition+d*46.; vec3 c=airCol(p); c=mix(c,mix(vec3(.05,.10,.34),vec3(.14,.20,.62),smoothstep(-14.,14.,p.x)),smoothstep(0.,-9.,p.y)*.9);
     float sh=vn(vec3(p.x*.55,p.y*.05,3.)); c*=.75+.5*sh; gl_FragColor=vec4(c,1.); #include <colorspace_fragment>
     }`}));
  m.fragmentShader=m.fragmentShader.replace('gl_FragColor=vec4(c,1.); #include','gl_FragColor=vec4(c,1.);\n#include');
  const s=new T.Mesh(keep(new T.SphereGeometry(90,24,16)),m); s.renderOrder=-10; s.frustumCulled=false; scene.add(s); }

/* ------------------------------------------------------------ ground: two islands, a chasm, a bridge */
const nz2=(x,z)=>sin(x*.9+z*.35)*.5+sin(z*1.3-x*.4)*.35+sin(x*2.3+z*1.9)*.2+sin(x*4.1-z*3.3)*.1;
const land=(x,z)=>{ const a=1-hypot(x/10.5,(z-2)/7.6), b=1-hypot(x/12.2,(z+18.4)/10.2); return max(a,b)+nz2(x,z)*.035; };
const onBridge=(x,z)=>abs(x)<1.15&&z<-4&&z>-9.6;
const FLOOR=.05, floorY=(x,z)=>land(x,z)>.015||onBridge(x,z)?FLOOR:-40;
{ const nx=86,nz=104,x0=-19,z0=-32,sx=38/nx,sz=46/nz,P=[],K=[],I=[],c=C(0),g1=C('#7f9a35'),g2=C('#b9bb4a'),g3=C('#4d7a3c'),rk=C('#3a3f86'),rk2=C('#27305f'),soil=C('#a8776a');
  for(let j=0;j<=nz;j++) for(let i=0;i<=nx;i++){ const x=x0+i*sx+(R0()-.5)*.25, z=z0+j*sz+(R0()-.5)*.25, L=land(x,z), t=smooth(-.085,.012,L); let y=lerp(-9.5+nz2(x*.4,z*.4)*1.4,0,t); if(t>=1) y=nz2(x*1.7,z*1.7)*.045-.02+smooth(.12,.0,L)*.05; P.push(x,y,z);
      const n=nz2(x*.8+3,z*.8)*.5+.5; if(t<.98){ c.copy(rk2).lerp(rk,n); c.lerp(g3,smooth(.72,.98,t)); } else { c.copy(g3).lerp(g1,clamp(n*1.3)); c.lerp(g2,smooth(.62,1,n)*.8); c.lerp(soil,smooth(.35,.75,nz2(x*.45+9,z*.5+2))*.6); } K.push(c.r,c.g,c.b); }
  for(let j=0;j<nz;j++) for(let i=0;i<nx;i++){ const a=j*(nx+1)+i; I.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2); }
  const g=keep(new T.BufferGeometry()); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setAttribute('color',new T.Float32BufferAttribute(K,3)); g.setIndex(I); g.computeVertexNormals();
  const m=new T.Mesh(g,mat({rim:.25})); m.receiveShadow=true; scene.add(m); }

const inst=(g,m,list,o={})=>{ const n=new T.InstancedMesh(g,m,max(list.length,1)); list.forEach((e,i)=>{ n.setMatrixAt(i,e.m); if(e.c) n.setColorAt(i,e.c); }); n.castShadow=!!o.cast; n.receiveShadow=o.recv!==false; n.frustumCulled=false; scene.add(n); trash.push(n); return n; };
/* pale stone path */
const slabGeo=soup().add(cbox(1,1,1,.09),null,0xd6cff2,{edge:0xf4efff,jit:.06}).geo();
{ const L=[]; const pals=['#ffffff','#e9defa','#dcd6f7','#f6ecf5','#cfc9ea'].map(C);
  const put=(x,z,w,d,y,ry=0)=>L.push({m:trs(x,y,z,rr(-.02,.02),ry+rr(-.04,.04),rr(-.02,.02),w,.34,d),c:pals[floor(R0()*pals.length)].clone().multiplyScalar(rr(.82,1.02))});
  for(let z=6.6;z>-23.5;z-=.66){ const br=z<-4.6&&z>-9.4; const plaza=2.3*exp(-pow((z-.2)/2.2,2)), pl2=1.9*exp(-pow((z+13.2)/2.6,2)); let hw=br?1.05:1.2+plaza+pl2+rr(-.25,.35); const cx=br?0:sin(z*.35)*.28;
    for(let x=-hw;x<hw-.2;){ const w=min(rr(.5,1.15),hw-x); const edge=max(abs(x+w/2)/hw,0); if(br||R0()>edge*edge*.42-.04) put(cx+x+w/2,z+rr(-.03,.03),w-.05,.6,br?-.05:rr(-.12,-.075)); x+=w; } }
  for(const s of [-1,1]) for(let z=-4.7;z>-9.6;z-=1.02) L.push({m:trs(s*1.24,.06,z,0,rr(-.04,.04),0,.3,.42,.96),c:C('#cfc8ee')});
  inst(slabGeo,mWorld,L); }

/* ------------------------------------------------------------ static stone: ruins, arch, urns (merged) */
const ST=[]; // static boxes for physics {p,h}
const stone=soup();
const stoneCol=(a,b)=>{ const A=C(a),B=C(b),o=C(0); return (v,n)=>o.copy(A).lerp(B,clamp(n.y*.5+.5)*.8+.1*sin(v.x*3+v.z*2)); };
const sBox=(x,y,z,w,h,d,o={})=>{ stone.add(cbox(w,h,d,min(.1,w*.16,h*.16)),trs(x,y,z,o.rx||0,o.ry||0,o.rz||0),o.c||stoneCol('#4a4a86','#a79ad6'),{edge:o.e||0xcfc2f2,jit:.08});
  if(o.moss){ for(let i=0;i<4;i++) stone.add(blob(.5,1,.4,x+i*2),trs(x+(i%2-.5)*w*.36+rr(-.06,.06),y+h/2-.02,z+(floor(i/2)-.5)*d*.36,0,rr(0,6),0,w*.62,.17,d*.62),(v,n)=>C(0x56702a).lerp(C(0xb9c255),clamp(n.y)),{jit:.2}); }
  if(o.solid) ST.push({p:V(x,y,z),h:V(w/2,h/2,d/2)}); };
/* ruin walls the menaces hide behind */
const WALL={L:{x:-5.4,z:-13.2,top:1.45},R:{x:5.3,z:-12.2,top:1.3},C:{x:0,z:-17.2,top:1.15}};
sBox(-5.9,.5,-13.2,1.5,1.0,.9,{solid:1}); sBox(-4.65,.4,-13.2,1.0,.8,.9,{solid:1}); sBox(-6.0,1.2,-13.2,1.1,.5,.84,{solid:1,moss:1}); sBox(-4.75,.98,-13.2,.9,.36,.8,{solid:1,moss:1});
sBox(5.9,.5,-12.2,1.3,1.0,.9,{solid:1}); sBox(4.7,.35,-12.2,1.1,.7,.9,{solid:1,moss:1}); sBox(5.85,1.15,-12.2,1.2,.36,.84,{solid:1,moss:1});
sBox(0,.3,-16.6,4.4,.6,2.2,{solid:1}); sBox(0,.78,-17.3,3.2,.42,.8,{solid:1,moss:1});
/* pedestals */
const PED={a:[-2.9,-10.6,1.25],b:[2.95,-11.2,1.5],c:[-8.2,-15.4,2.2],d:[8.0,-15.8,1.9]};
for(const k in PED){ const [x,z,t]=PED[k]; sBox(x,.14,z,1.25,.34,1.25,{solid:1}); sBox(x,t/2,z,.86,t,.86,{solid:1,ry:0}); sBox(x,t-.09,z,1.1,.2,1.1,{e:0xe4daff}); }
/* scattered stones, foreground frames */
for(const [x,y,z,s,ry] of [[-4.7,.32,-1.2,.95,.3],[-5.7,.45,-1.9,1.3,.1],[-5.2,1.0,-2.2,.75,.7],[5.1,.4,-2.2,1.2,.5],[4.2,.28,-1.6,.75,.2],[5.9,.6,-3.1,1.55,.2],[-3.2,.22,3.1,.62,.6],[3.4,.3,2.4,.8,.2],[4.25,.26,2.9,.66,.9],[-8,.4,-11,1.1,.4],[8.6,.4,-11.4,1.2,.2],[-9.4,.5,-18,1.6,.5],[9.6,.5,-19,1.5,.1],[-3.4,.25,-20.6,.8,.6],[3.6,.25,-20.9,.7,.2]]) sBox(x,y,z,s,s*rr(.7,1),s*rr(.8,1.1),{ry,rz:rr(-.06,.06),moss:R0()>.45});
/* steps + arch */
for(let i=0;i<4;i++) sBox(0,.12+i*.24,-21.2-i*.75,7.6-i*.7,.26,1.6,{c:stoneCol('#5d5a9a','#c9bfee')});
sBox(0,.55,-26,6.4,1.1,4,{c:stoneCol('#5d5a9a','#b9afe0')});
const AZ=-25.2, AY=1.1;
for(const s of [-1,1]){ for(let i=0;i<4;i++) sBox(s*(2.75+(i%2)*.06),AY+.45+i*.92,AZ,1.15,.88,1.3,{ry:rr(-.05,.05),rz:rr(-.02,.02),c:stoneCol('#3e3f7c','#8f89c9')});
  sBox(s*4.1,AY+.6,AZ-.1,1.3,1.5,1.1,{c:stoneCol('#38396f','#7d78b8'),moss:1}); sBox(s*5.4,AY+.1,AZ-.2,1.2,1.1,1.1,{c:stoneCol('#38396f','#7d78b8'),moss:1}); }
for(let i=0;i<=8;i++){ const a=PI*i/8; stone.add(cbox(1.06,1.2,1.3,.1),trs(cos(a)*2.8,AY+3.75+sin(a)*2.8,AZ,0,0,a-PI/2),stoneCol('#45458a','#a49ddd'),{edge:0xd9d0ff,jit:.1}); }
stone.add(cbox(1.1,1.5,1.5,.14),trs(0,AY+6.75,AZ+.05),stoneCol('#55559a','#c4bcf2'),{edge:0xe9e2ff});
/* urns with fire */
const urnProf=[[.16,0],[.3,.05],[.22,.16],[.5,.42],[.62,.72],[.52,.95],[.56,1.02],[.44,1.02],[.3,.8]].map(a=>new T.Vector2(a[0],a[1]));
const URN=[[-4.9,-19.2,1.15,1],[4.9,-19.2,1.15,1],[-3.6,-5.1,.55,.6],[3.7,-5.2,.55,.6]];
for(const [x,z,h,s] of URN){ sBox(x,h/2,z,1.0*s+.1,h,1.0*s+.1,{c:stoneCol('#4b4372','#8a79ad')}); sBox(x,h+.04,z,1.2*s+.1,.16,1.2*s+.1,{c:stoneCol('#4b4372','#a08cc0')}); stone.add(new T.LatheGeometry(urnProf,10),trs(x,h+.1,z,0,0,0,s),stoneCol('#513b52','#a87a78'),{jit:.1}); }
/* crooked poles for the swinging lanterns */
const POLE={L:{x:-7.1,z:-11.4,ax:-5.75,ay:4.15},R:{x:7.2,z:-13.6,ax:5.9,ay:4.4}};
for(const k in POLE){ const q=POLE[k], s=Math.sign(q.ax-q.x); stone.add(tube([V(q.x-.1*s,-.3,q.z),V(q.x-.15*s,1.4,q.z),V(q.x+.05*s,2.9,q.z),V(q.x+.3*s,q.ay+.15,q.z),V(q.ax-.2*s,q.ay+.35,q.z),V(q.ax+.15*s,q.ay,q.z)],[.24,.2,.17,.14,.1,.05],6),null,(v,n)=>C(n.y>.2?0x8d7bb5:0x4a3c66),{}); }
{ const m=new T.Mesh(stone.geo(),mWorld); m.castShadow=m.receiveShadow=true; scene.add(m); }

/* bright gate */
const gateMat=keep(new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:U.t},vertexShader:'varying vec2 vu; void main(){ vu=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader:`uniform float uT; varying vec2 vu; void main(){ vec2 p=vec2((vu.x-.5)*4.6,vu.y*6.2); float in_=p.y<3.65?step(abs(p.x),2.25):step(length(p-vec2(0.,3.65)),2.3); if(in_<.5) discard;
   float w=sin(p.x*5.+uT*.8)*sin(p.y*1.3-uT*.5)*.5+.5; vec3 c=mix(vec3(.45,.75,1.),vec3(1.,1.,1.),smoothstep(.2,5.6,p.y+w*.5)); gl_FragColor=vec4(c*(.94+.1*w),1.);
   #include <colorspace_fragment>
  }`}));
{ const g=new T.Mesh(keep(new T.PlaneGeometry(4.6,6.2)),gateMat); g.position.set(0,AY+3.1,AZ-.3); scene.add(g); const s=sprite(0x9cc8ff,17,.62); s.position.set(0,AY+3.4,AZ+1.2); scene.add(s); const s2=sprite(0xffffff,9,.5); s2.position.set(0,AY+3.8,AZ+1.3); scene.add(s2); }
const rayMat=keep(new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{uT:U.t},vertexShader:'attribute float seed; varying vec2 vu; varying float vs; void main(){ vu=uv; vs=seed; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader:`uniform float uT; varying vec2 vu; varying float vs; void main(){ float a=smoothstep(0.,.5,vu.x)*smoothstep(1.,.5,vu.x)*pow(vu.y,1.6)*(.45+.35*sin(uT*.5+vs*7.)); gl_FragColor=vec4(vec3(.55,.75,1.)*a*.34,1.);
   #include <colorspace_fragment>
  }`}));
{ const P=[],UV=[],S=[]; const ray=(x,w,spread,len,s)=>{ const y0=AY+5.4,z0=AZ+.4,x2=x*spread,z2=z0+len; const a=[x-w/2,y0,z0],b=[x+w/2,y0,z0],c=[x2+w*1.8,0,z2],d=[x2-w*1.8,0,z2]; P.push(...a,...d,...b,...b,...d,...c); UV.push(0,1,0,0,1,1,1,1,0,0,1,0); for(let i=0;i<6;i++) S.push(s); };
  for(let i=0;i<6;i++) ray(-1.9+i*.76,.5,2.6,13+i%3*2,i); const g=keep(new T.BufferGeometry()); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setAttribute('uv',new T.Float32BufferAttribute(UV,2)); g.setAttribute('seed',new T.Float32BufferAttribute(S,1)); const m=new T.Mesh(g,rayMat); m.frustumCulled=false; m.renderOrder=3; scene.add(m); }

/* urn fire */
const flameTex=tex(64,96,(x)=>{ const g=x.createRadialGradient(32,66,2,32,60,34); g.addColorStop(0,'#fff7d0'); g.addColorStop(.35,'#ffc65a'); g.addColorStop(.7,'rgba(255,110,30,.75)'); g.addColorStop(1,'rgba(255,60,10,0)'); x.fillStyle=g; x.beginPath(); x.moveTo(32,2); x.bezierCurveTo(40,30,62,48,56,72); x.bezierCurveTo(52,94,12,94,8,72); x.bezierCurveTo(2,48,24,34,32,2); x.fill(); });
const flames=URN.map(([x,z,h,s],i)=>{ const f=sprite(0xffffff,1,1,flameTex); f.position.set(x,h+1.45*s,z); f.center.set(.5,.35); scene.add(f); const g=sprite(0xff8a3a,4.6*s,.55); g.position.set(x,h+1.3*s,z); scene.add(g); return {f,g,s,i}; });
const fireL=[-1,1].map(s=>{ const l=new T.PointLight(0xff8b3d,46,13,1.6); l.position.set(s*4.6,3.2,-18.2); scene.add(l); return l; });
const heroL=new T.PointLight(0xaebcff,14,8,1.6); heroL.position.set(.8,3.3,.9); scene.add(heroL);
const decal=(x,z,s,col,op,y=.13)=>{ const m=new T.Mesh(keep(new T.PlaneGeometry(1,1)),keep(new T.MeshBasicMaterial({map:glowTex,color:col,transparent:true,opacity:op,depthWrite:false,blending:T.AdditiveBlending}))); m.rotation.x=-PI/2; m.position.set(x,y,z); m.scale.set(s,s,1); scene.add(m); return m; };
decal(.1,-.6,8.5,0xb9b4ff,.5); decal(0,-12.6,10,0x8f9dff,.26); for(const [x,z,h,s] of URN) decal(x,z,5.2*s,0xff8a3a,.34);

/* ------------------------------------------------------------ trees, leaves, grass */
function tree(seed){ const r=rng(seed), s=soup(), h=15+r()*4, bend=(r()-.5)*2.4, pts=[],rad=[]; for(let i=0;i<=7;i++){ const t=i/7; pts.push(V(bend*t*t+sin(t*5+seed)*.35,h*t,sin(t*4+seed*2)*.4)); rad.push(lerp(.82,.16,pow(t,.7))*(i===0?1.55:1)); }
  const bark=(v,n)=>C(0x2c3268).lerp(C(0x7f86d8),clamp(n.x*.35+n.y*.4+.28)).lerp(C(0x1a3a44),smooth(6,0,v.y)*.4);
  s.add(tube(pts,rad,7),null,bark,{flat:false});
  for(let i=0;i<4;i++){ const t=.3+i*.15+r()*.06, k=floor(t*7), b=pts[k], a=r()*TAU, l=2.2+r()*2.2; s.add(tube([b.clone(),b.clone().add(V(cos(a)*l*.5,.5+r()*.5,sin(a)*l*.5)),b.clone().add(V(cos(a)*l*.8,1.6+r(),sin(a)*l*.8)),b.clone().add(V(cos(a+.4)*l*1.1,2.6+r(),sin(a+.4)*l*1.1))],[.24,.17,.1,.04],5),null,bark,{flat:false}); }
  const c1=C(0x4a2c66),c2=C(0x9a4a6a),c3=C(0xe08a72);
  for(let i=0;i<7;i++){ const k=5+i%3, b=pts[min(k,7)], a=r()*TAU, d=i?1.1+r()*2.1:0, g=blob(1.25+r()*.75,i<2?2:1,.5,seed+i*1.7), p=g.attributes.position; for(let q=0;q<p.count;q++){ const x=p.getX(q),y=p.getY(q),z=p.getZ(q),f=sin(Math.atan2(z,x)*9+i)*.5+.5; if(y<.15) p.setXYZ(q,x*(1+.16*f),y-.55*f,z*(1+.16*f)); }
    s.add(g,trs(b.x+cos(a)*d,b.y-.2+r()*1.2-(i%3)*.5,b.z+sin(a)*d,0,r()*6,0,1.3,.46,1.3),(v,n)=>C(0).copy(c1).lerp(c2,clamp(n.y*.6+.35)).lerp(c3,smooth(.4,1,n.y)*.8),{jit:.28}); }
  return s.geo(); }
{ const tv=[tree(11),tree(23),tree(37)], L=[[],[],[]]; let n=0;
  const put=(x,z,y,s)=>L[n++%3].push({m:trs(x,y,z,rr(-.05,.05),rr(0,TAU),rr(-.06,.06),s*rr(.85,1.1),s,s*rr(.85,1.1)),c:C(0xffffff).multiplyScalar(rr(.7,1.05))});
  for(const [x,z,s,y] of [[-9.6,-3,.95,-1.2],[10.4,-4.6,1,-1.6],[-8.9,-8.2,.8,-6],[9.2,-9.4,.85,-6],[-11.8,-13,1,-.4],[12.4,-12.5,1,-.6],[-10.6,-20,.95,-.2],[10.9,-20.5,1,-.2],[-6.9,-25.5,.95,-.2],[7.2,-25.8,1,-.2],[-13.5,-6.5,1.15,-7],[14.2,-7.5,1.2,-7],[-12.5,3,1,-2],[13,2,1.1,-2]]) put(x,z,y,s);
  for(let i=0;i<24;i++){ const sd=i%2?1:-1; put(sd*rr(12.5,25),rr(-34,0),rr(-9,-6),rr(.95,1.4)); }
  for(let i=0;i<11;i++) put((i%2?1:-1)*rr(4.8,16),rr(-40,-30),rr(-5,-1),rr(.9,1.3));
  L.forEach((l,i)=>inst(tv[i],mTree,l,{cast:false})); }
/* grass tufts */
{ const s=soup(); for(let i=0;i<7;i++){ const a=i/7*TAU+.3, l=.2+(i%3)*.06, hh=.42+(i*37%5)*.07, w=.055; const ca=cos(a),sa=sin(a); const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute([ca*.05-sa*w,0,sa*.05+ca*w, ca*.05+sa*w,0,sa*.05-ca*w, ca*l,hh,sa*l],3)); g.computeVertexNormals(); g.setAttribute('normal',new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0],3)); s.add(g,null,(v)=>C(0x5f7f2c).lerp(C(0xf2e27a),smooth(0,.55,v.y)),{flat:false}); }
  const L=[], L2=[]; const path=(x,z)=>abs(x)<1.5+2.3*exp(-pow((z-.2)/2.2,2))+1.9*exp(-pow((z+13.2)/2.6,2));
  const bad=(x,z)=>ST.some(b=>abs(x-b.p.x)<b.h.x+.15&&abs(z-b.p.z)<b.h.z+.15);
  for(let i=0;i<1500&&L.length<430;i++){ const x=rr(-10.5,10.5), z=rr(-25,6.5); if(land(x,z)<.03||path(x,z)||bad(x,z)) continue; if(nz2(x*1.2,z*1.2)<-.1&&R0()>.15) continue; const k=rr(.55,1.25)*(land(x,z)<.1?1.2:1); L.push({m:trs(x,0,z,0,rr(0,TAU),0,k*1.1,k,k*1.1),c:C('#ffffff').lerp(C(R0()>.5?'#b8d070':'#ffd98a'),R0()*.6).multiplyScalar(rr(.7,1.1))}); }
  inst(s.geo(),mLeaf,L,{recv:false});
  const f=soup(); for(let i=0;i<26;i++){ const a=i*2.4, t=i/26, up=lerp(.5,1.4,1-t), l=lerp(.35,.95,t), w=.16; const d=V(cos(a)*cos(up),sin(up),sin(a)*cos(up)), sd=V(-sin(a),0,cos(a)).multiplyScalar(w); const m=d.clone().multiplyScalar(l*.6), e=d.clone().multiplyScalar(l); e.y-=.14; const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute([0,.05,0,m.x+sd.x,m.y,m.z+sd.z,e.x,e.y,e.z, 0,.05,0,e.x,e.y,e.z,m.x-sd.x,m.y,m.z-sd.z],3)); g.computeVertexNormals(); f.add(g,null,(v,n)=>C(0x8a6f7c).lerp(C(0xfff0c8),clamp(v.y*.95+.15)),{jit:.2}); }
  for(const [x,z,k] of [[-4.0,-2.6,1.2],[-6.6,-.6,1],[6.4,-1.2,1.15],[3.6,-3.4,.8],[-7.4,-9.9,1.1],[7.6,-9.9,1.1],[-3.9,-14.6,.8],[4.2,-15.2,.8],[-9.2,-14.8,1.2],[9.4,-14.2,1.2],[-6.2,-18.6,1],[6.4,-18.2,1],[-3.9,4.2,1.05],[4.9,4.3,1.25],[-5.6,2.6,1.3],[6.2,2.2,1.2]]) L2.push({m:trs(x,0,z,0,rr(0,6),0,k),c:C('#ffffff').lerp(C('#c9b6ff'),R0()*.5).multiplyScalar(rr(.75,1.05))});
  inst(f.geo(),mLeaf,L2,{cast:true,recv:false}); }

/* ------------------------------------------------------------ air: motes + fireflies + falling leaves */
{ const n=170,P=[],S=[]; for(let i=0;i<n;i++){ P.push(rr(-13,13),rr(-2,9),rr(-26,5)); S.push(R0()*100, i<26?1:0); }
  const g=keep(new T.BufferGeometry()); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setAttribute('s',new T.Float32BufferAttribute(S,2));
  const m=keep(new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uT:U.t,map:{value:glowTex},uH:{value:400}},vertexShader:`attribute vec2 s; uniform float uT,uH; varying vec3 vc; varying float va; void main(){ vec3 p=position; float f=s.y; p.x+=sin(uT*(.15+f*.5)+s.x)*(1.2+f); p.y=mod(p.y+2.+uT*(.12)+s.x,11.)-2.; if(f>.5) p.y=1.2+sin(uT*.6+s.x)*1.1; p.z+=cos(uT*(.13+f*.4)+s.x*1.7)*(1.+f); vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; va=(.35+.65*pow(.5+.5*sin(uT*(1.1+f*1.6)+s.x*3.),2.)); vc=f>.5?vec3(1.,.78,.35):vec3(.72,.82,1.); gl_PointSize=uH*(f>.5?.2:.075)/-mv.z; }`,
    fragmentShader:`uniform sampler2D map; varying vec3 vc; varying float va; void main(){ float a=texture2D(map,gl_PointCoord).a*va; gl_FragColor=vec4(vc*a,a);
      #include <colorspace_fragment>
    }`}));
  const p=new T.Points(g,m); p.frustumCulled=false; p.renderOrder=4; scene.add(p); scene.userData.motes=m; }

/* ------------------------------------------------------------ particles + shards */
function Parts(n,add){ const pos=new Float32Array(n*3),col=new Float32Array(n*4),siz=new Float32Array(n),L=[]; for(let i=0;i<n;i++) L.push({on:false,p:V(),v:V(),c:C(0)});
  const g=keep(new T.BufferGeometry()); g.setAttribute('position',new T.BufferAttribute(pos,3)); g.setAttribute('col',new T.BufferAttribute(col,4)); g.setAttribute('siz',new T.BufferAttribute(siz,1));
  const m=keep(new T.ShaderMaterial({transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,uniforms:{map:{value:glowTex},uH:{value:400}},vertexShader:'attribute vec4 col; attribute float siz; uniform float uH; varying vec4 vc; void main(){ vc=col; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; gl_PointSize=siz*uH/-mv.z; }',
    fragmentShader:`uniform sampler2D map; varying vec4 vc; void main(){ float a=texture2D(map,gl_PointCoord).a; gl_FragColor=vec4(vc.rgb,vc.a*a);
      #include <colorspace_fragment>
    }`}));
  const pts=new T.Points(g,m); pts.frustumCulled=false; pts.renderOrder=add?6:5; scene.add(pts); let k=0;
  return { m, emit(p,v,o){ const e=L[k=(k+1)%n]; e.on=true; e.p.copy(p); e.v.copy(v); e.life=e.max=o.life||.6; e.s0=o.s0||.3; e.s1=o.s1===undefined?0:o.s1; e.c.set(o.c); e.a=o.a||1; e.g=o.g||0; e.d=o.d||0; },
    clear(){ L.forEach(e=>e.on=false); },
    step(dt){ for(let i=0;i<n;i++){ const e=L[i]; if(e.on&&(e.life-=dt)<=0) e.on=false; if(!e.on){ siz[i]=0; continue; } e.v.y-=e.g*dt; e.v.multiplyScalar(exp(-e.d*dt)); e.p.addScaledVector(e.v,dt); const t=1-e.life/e.max; pos[i*3]=e.p.x; pos[i*3+1]=e.p.y; pos[i*3+2]=e.p.z; col[i*4]=e.c.r; col[i*4+1]=e.c.g; col[i*4+2]=e.c.b; col[i*4+3]=e.a*(1-t)*min(1,t*12+.3); siz[i]=lerp(e.s0,e.s1,t); }
      g.attributes.position.needsUpdate=g.attributes.col.needsUpdate=g.attributes.siz.needsUpdate=true; } }; }
const glow=Parts(320,true), dust=Parts(120,false);
const SH=90, shGeo=soup().add(new T.TetrahedronGeometry(.5,0),trs(0,0,0,.4,.3,0,1,.7,1),0xffffff).geo(), shards=inst(shGeo,mHero,[],{cast:true}); shards.dispose(); scene.remove(shards);
const shMesh=new T.InstancedMesh(shGeo,mHero,SH); shMesh.castShadow=true; shMesh.frustumCulled=false; scene.add(shMesh); trash.push(shMesh);
const shL=[]; for(let i=0;i<SH;i++){ shL.push({on:false,p:V(),v:V(),q:Q(),w:V(),s:V(1,1,1)}); shMesh.setMatrixAt(i,M().makeScale(0,0,0)); shMesh.setColorAt(i,C(0xffffff)); } let shK=0;
function shard(p,v,col,s,o={}){ const e=shL[shK=(shK+1)%SH]; e.on=true; e.p.copy(p); e.v.copy(v); e.q.setFromEuler(new T.Euler(Math.random()*6,Math.random()*6,0)); e.w.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(18); e.s.set(s,o.flat?s*.12:s*(.5+Math.random()*.6),s); e.life=o.life||2; e.g=o.g===undefined?13:o.g; e.dr=o.dr||0; shMesh.setColorAt(shK,C(col)); shMesh.instanceColor.needsUpdate=true; }
const _m=M(),_q=Q(),_v=V(),_v2=V(),_v3=V(),_s=V();
function stepShards(dt){ for(let i=0;i<SH;i++){ const e=shL[i]; if(!e.on) continue; e.life-=dt; if(e.life<=0){ e.on=false; shMesh.setMatrixAt(i,_m.makeScale(0,0,0)); continue; } e.v.y-=e.g*dt; e.v.multiplyScalar(exp(-e.dr*dt)); e.p.addScaledVector(e.v,dt); const f=floorY(e.p.x,e.p.z)+.05; if(e.p.y<f&&e.p.y>f-.6){ e.p.y=f; e.v.y*=-.35; e.v.x*=.6; e.v.z*=.6; e.w.multiplyScalar(.5); }
    const l=e.w.length(); if(l>.01){ _q.setFromAxisAngle(_v.copy(e.w).divideScalar(l),l*dt); e.q.premultiply(_q); } const k=min(1,e.life*2.5); shMesh.setMatrixAt(i,_m.compose(e.p,e.q,_s.copy(e.s).multiplyScalar(k))); } shMesh.instanceMatrix.needsUpdate=true; }
const rv=(s)=>_v3.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(2*s);
function puff(p,n,col,sz,sp){ for(let i=0;i<n;i++) dust.emit(_v.copy(p).add(rv(.25)),_v2.copy(rv(sp)).setY(abs(_v2.y)*.7+.3),{life:.5+Math.random()*.6,s0:sz*.6,s1:sz*1.9,c:col,a:.34,d:2.4}); }
function sparks(p,n,col,sp,sz=.22,g=6){ for(let i=0;i<n;i++) glow.emit(p,_v2.copy(rv(sp)).setY(_v2.y+sp*.4),{life:.35+Math.random()*.55,s0:sz*(.5+Math.random()*.8),s1:0,c:col,g,d:1.4}); }
function flash(p,col,s){ glow.emit(p,_v2.set(0,0,0),{life:.28,s0:s,s1:s*.4,c:col,a:.95}); glow.emit(p,_v2.set(0,0,0),{life:.5,s0:s*.4,s1:s*1.6,c:col,a:.4}); }
/* light pop rings */
const ringTex=tex(128,128,(x)=>{ x.strokeStyle='#fff'; x.lineWidth=7; x.beginPath(); x.arc(64,64,54,0,TAU); x.stroke(); });
const rings=[]; for(let i=0;i<6;i++){ const s=sprite(0xffffff,0,0,ringTex); s.visible=false; s.renderOrder=7; scene.add(s); rings.push({s,t:9}); } let ringK=0;
function ring(p,col,sz){ const r=rings[ringK=(ringK+1)%rings.length]; r.t=0; r.sz=sz; r.s.visible=true; r.s.position.copy(p); r.s.material.color.set(col); }

/* ------------------------------------------------------------ physics: boxes */
const GR=13; let bodies=[];
const mkBody=o=>{ const b={p:V(o.x,o.y,o.z),q:Q(),v:V(),w:V(),h:o.h,R:new Float64Array(9),cs:new Float64Array(24),sleep:true,still:0,im:o.im===undefined?1/(8*o.h.x*o.h.y*o.h.z*1.15):o.im,ii:0,kind:o.kind||'block',group:o.group||0,rad:o.h.length(),col:o.col,born:o.born||0};
  if(o.ry) b.q.setFromAxisAngle(V(0,1,0),o.ry); const l2=o.h.lengthSq(); b.ii=b.im?b.im*18/(4*l2):0; upd(b); b.p0=b.p.clone(); return b; };
function upd(b){ const {x,y,z,w}=b.q,R=b.R; R[0]=1-2*(y*y+z*z);R[1]=2*(x*y+z*w);R[2]=2*(x*z-y*w);R[3]=2*(x*y-z*w);R[4]=1-2*(x*x+z*z);R[5]=2*(y*z+x*w);R[6]=2*(x*z+y*w);R[7]=2*(y*z-x*w);R[8]=1-2*(x*x+y*y);
  let k=0; const c=b.cs,hx=b.h.x,hy=b.h.y,hz=b.h.z; for(let i=0;i<8;i++){ const a=i&1?hx:-hx,e=i&2?hy:-hy,f=i&4?hz:-hz; c[k++]=b.p.x+R[0]*a+R[3]*e+R[6]*f; c[k++]=b.p.y+R[1]*a+R[4]*e+R[7]*f; c[k++]=b.p.z+R[2]*a+R[5]*e+R[8]*f; } }
const CT=[]; let ctN=0;
function contact(a,b,nx,ny,nz,px,py,pz,d){ const c=CT[ctN]||(CT[ctN]={}); ctN++; c.a=a;c.b=b;c.nx=nx;c.ny=ny;c.nz=nz;c.px=px;c.py=py;c.pz=pz;c.d=d;c.j=0; const vn=relN(c); c.e=vn<-1.2?-vn*.18:0; return vn; }
function relN(c){ const a=c.a,b=c.b; let rx=c.px-a.p.x,ry=c.py-a.p.y,rz=c.pz-a.p.z; let x=a.v.x+a.w.y*rz-a.w.z*ry,y=a.v.y+a.w.z*rx-a.w.x*rz,z=a.v.z+a.w.x*ry-a.w.y*rx;
  if(b&&b.im){ rx=c.px-b.p.x;ry=c.py-b.p.y;rz=c.pz-b.p.z; x-=b.v.x+b.w.y*rz-b.w.z*ry; y-=b.v.y+b.w.z*rx-b.w.x*rz; z-=b.v.z+b.w.x*ry-b.w.y*rx; } return x*c.nx+y*c.ny+z*c.nz; }
const proj=(b,x,y,z)=>{ const R=b.R; return b.h.x*abs(R[0]*x+R[1]*y+R[2]*z)+b.h.y*abs(R[3]*x+R[4]*y+R[5]*z)+b.h.z*abs(R[6]*x+R[7]*y+R[8]*z); };
const inside=(b,x,y,z,t)=>{ const dx=x-b.p.x,dy=y-b.p.y,dz=z-b.p.z,R=b.R; return abs(dx*R[0]+dy*R[1]+dz*R[2])<b.h.x+t&&abs(dx*R[3]+dy*R[4]+dz*R[5])<b.h.y+t&&abs(dx*R[6]+dy*R[7]+dz*R[8])<b.h.z+t; };
function wake(b){ if(!b.im) return; b.still=0; if(!b.sleep) return; b.sleep=false; if(b.group) for(const o of bodies) if(o!==b&&o.group===b.group&&o.sleep) wake(o); }
function pair(a,b){ const dx=a.p.x-b.p.x,dy=a.p.y-b.p.y,dz=a.p.z-b.p.z,rs=a.rad+b.rad; if(dx*dx+dy*dy+dz*dz>rs*rs) return;
  let best=1e9,nx=0,ny=0,nz=0; for(let k=0;k<6;k++){ const s=k<3?a:b,i=(k%3)*3,x=s.R[i],y=s.R[i+1],z=s.R[i+2],d=dx*x+dy*y+dz*z,o=proj(a,x,y,z)+proj(b,x,y,z)-abs(d); if(o<=-.01) return; if(o<best-.004){ best=o; const g=d<0?-1:1; nx=x*g;ny=y*g;nz=z*g; } }
  const ra=proj(a,nx,ny,nz),rb=proj(b,nx,ny,nz); let n=0,vn=0; const ac=a.cs,bc=b.cs;
  for(let i=0;i<24;i+=3){ const d=rb-((ac[i]-b.p.x)*nx+(ac[i+1]-b.p.y)*ny+(ac[i+2]-b.p.z)*nz); if(d>-.01&&d<rb&&inside(b,ac[i],ac[i+1],ac[i+2],.03)){ vn=min(vn,contact(a,b,nx,ny,nz,ac[i],ac[i+1],ac[i+2],d)); n++; } }
  for(let i=0;i<24;i+=3){ const d=ra+((bc[i]-a.p.x)*nx+(bc[i+1]-a.p.y)*ny+(bc[i+2]-a.p.z)*nz); if(d>-.01&&d<ra&&inside(a,bc[i],bc[i+1],bc[i+2],.03)){ vn=min(vn,contact(a,b,nx,ny,nz,bc[i],bc[i+1],bc[i+2],d)); n++; } }
  if(!n){ const w=ra/(ra+rb); vn=contact(a,b,nx,ny,nz,a.p.x-dx*w,a.p.y-dy*w,a.p.z-dz*w,best*.6); }
  if(vn<-.35){ if(b.sleep) wake(b); if(a.sleep) wake(a); }
  if(vn<-2.2){ const k=-vn; knock(a,k,b); if(b.im) knock(b,k,a); } }
function solve(dt){ for(let it=0;it<7;it++) for(let i=0;i<ctN;i++){ const c=CT[i],a=c.a,b=c.b&&c.b.im&&!c.b.sleep?c.b:null; const rx=c.px-a.p.x,ry=c.py-a.p.y,rz=c.pz-a.p.z;
    let x=a.v.x+a.w.y*rz-a.w.z*ry,y=a.v.y+a.w.z*rx-a.w.x*rz,z=a.v.z+a.w.x*ry-a.w.y*rx,sx=0,sy=0,sz=0; const aw=a.sleep?0:1, ima=a.im*aw, iia=a.ii*aw;
    if(b){ sx=c.px-b.p.x;sy=c.py-b.p.y;sz=c.pz-b.p.z; x-=b.v.x+b.w.y*sz-b.w.z*sy; y-=b.v.y+b.w.z*sx-b.w.x*sz; z-=b.v.z+b.w.x*sy-b.w.y*sx; }
    const k1=(X,Y,Z)=>{ const ax=ry*Z-rz*Y,ay=rz*X-rx*Z,az=rx*Y-ry*X; let k=ima+(ax*ax+ay*ay+az*az)*iia; if(b){ const bx=sy*Z-sz*Y,by=sz*X-sx*Z,bz=sx*Y-sy*X; k+=b.im+(bx*bx+by*by+bz*bz)*b.ii; } return k; };
    const ap=(X,Y,Z)=>{ if(aw){ a.v.x+=X*ima;a.v.y+=Y*ima;a.v.z+=Z*ima; a.w.x+=(ry*Z-rz*Y)*iia;a.w.y+=(rz*X-rx*Z)*iia;a.w.z+=(rx*Y-ry*X)*iia; } if(b){ b.v.x-=X*b.im;b.v.y-=Y*b.im;b.v.z-=Z*b.im; b.w.x-=(sy*Z-sz*Y)*b.ii;b.w.y-=(sz*X-sx*Z)*b.ii;b.w.z-=(sx*Y-sy*X)*b.ii; } };
    const vn=x*c.nx+y*c.ny+z*c.nz, bias=min(2.2,max(0,c.d-.012)*.18/dt), kn=k1(c.nx,c.ny,c.nz); if(kn<=0) continue; let l=(max(bias,c.e)-vn)/kn; const o=c.j; c.j=max(0,o+l); l=c.j-o; ap(c.nx*l,c.ny*l,c.nz*l);
    const tx=x-c.nx*vn,ty=y-c.ny*vn,tz=z-c.nz*vn,tl=hypot(tx,ty,tz); if(tl>1e-4){ const ux=tx/tl,uy=ty/tl,uz=tz/tl,f=min(tl/k1(ux,uy,uz),.55*c.j); ap(-ux*f,-uy*f,-uz*f); } } }
function physics(dt){ ctN=0;
  for(const b of bodies){ if(b.sleep||!b.im) continue; b.v.y-=GR*dt; const d=exp(-.25*dt),e=exp(-.9*dt); b.v.multiplyScalar(d); b.w.multiplyScalar(e); const wl=b.w.length(); if(wl>16) b.w.multiplyScalar(16/wl); }
  for(const b of bodies){ if(b.sleep||!b.im) continue; const c=b.cs; let hit=0; for(let i=0;i<24;i+=3){ const f=floorY(c[i],c[i+2]); if(c[i+1]<f&&c[i+1]>f-1.2){ const vn=contact(b,null,0,1,0,c[i],c[i+1],c[i+2],f-c[i+1]); hit=min(hit,vn); } } if(hit<-1.6){ knock(b,-hit,null); } }
  for(let i=0;i<bodies.length;i++){ const a=bodies[i]; for(let j=i+1;j<bodies.length;j++){ const b=bodies[j]; if((a.sleep||!a.im)&&(b.sleep||!b.im)) continue; if(!a.im) pair(b,a); else pair(a,b); } }
  solve(dt);
  for(const b of bodies){ if(b.sleep||!b.im) continue; b.p.addScaledVector(b.v,dt); const q=b.q,x=b.w.x*dt*.5,y=b.w.y*dt*.5,z=b.w.z*dt*.5; const qx=q.x+x*q.w+y*q.z-z*q.y,qy=q.y+y*q.w+z*q.x-x*q.z,qz=q.z+z*q.w+x*q.y-y*q.x,qw=q.w-x*q.x-y*q.y-z*q.z; q.set(qx,qy,qz,qw).normalize(); upd(b);
    if(b.v.lengthSq()<.03&&b.w.lengthSq()<.05){ if((b.still+=dt)>.45){ b.sleep=true; b.v.set(0,0,0); b.w.set(0,0,0); } } else b.still=0; if(b.p.y<-14){ b.dead=true; b.sleep=true; } } }

/* ------------------------------------------------------------ targets */
const runeTex=tex(128,128,(x)=>{ x.translate(64,64); x.lineCap='round'; x.lineJoin='round'; for(const [w,c] of [[18,'rgba(255,150,50,.35)'],[8,'#ffd27a']]){ x.strokeStyle=c; x.lineWidth=w; x.beginPath(); for(let i=0;i<46;i++){ const a=i*.21,r=4+i*.72; x.lineTo(cos(a)*r,sin(a)*r); } x.stroke(); for(let k=0;k<4;k++){ const a=k*PI/2+PI/4; x.beginPath(); x.moveTo(cos(a)*46,sin(a)*46); x.lineTo(cos(a)*56,sin(a)*56); x.stroke(); } } });
const blockGeo=soup().add(cbox(1,1,1,.07),null,stoneCol('#8d86c4','#d7cff5'),{edge:0xf6f0ff,jit:.05}).geo();
const BN=40, blocks=new T.InstancedMesh(blockGeo,mat({rim:1.4,glow:'.10'}),BN); blocks.castShadow=blocks.receiveShadow=true; blocks.frustumCulled=false; scene.add(blocks); trash.push(blocks);
const runeGeo=keep(new T.BoxGeometry(1.02,1.02,1.02)), runes=new T.InstancedMesh(runeGeo,keep(new T.MeshBasicMaterial({map:runeTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending})),8); runes.frustumCulled=false; runes.renderOrder=2; scene.add(runes); trash.push(runes);
for(let i=0;i<BN;i++) blocks.setColorAt(i,C(0xffffff)); for(let i=0;i<8;i++) runes.setColorAt(i,C(0xffffff));
const potGeo=soup().add(new T.LatheGeometry([[0,0],[.3,0],[.36,.08],[.52,.4],[.5,.62],[.3,.82],[.25,.92],[.36,1.02],[.36,1.07],[.22,1.07],[.18,.9]].map(a=>new T.Vector2(a[0],a[1]-.53)),14),null,(v)=>{ const y=v.y; return abs(y+.02)<.1?C(0xffe3b0):abs(y-.16)<.05?C(0x5fd0c9):C(0xa8452f).lerp(C(0xf08a52),clamp(y+.6)); },{flat:false}).geo();
const lampGeo=soup().add(new T.CylinderGeometry(.3,.24,.62,6),null,(v)=>C(0xff9a35).lerp(C(0xfff0b0),smooth(-.25,.2,v.y)*.8)).geo();
const lampCap=(()=>{ const s=soup(); s.add(new T.ConeGeometry(.46,.3,6),trs(0,.46,0),0x5c3b6b,{jit:.2}); s.add(new T.CylinderGeometry(.3,.36,.1,6),trs(0,-.34,0),0x5c3b6b); s.add(new T.TorusGeometry(.09,.025,5,8),trs(0,.66,0),0xd9a55a); for(let i=0;i<6;i++){ const a=(i+.5)/6*TAU; s.add(cbox(.05,.66,.05,.01),trs(sin(a)*.28,0,cos(a)*.28),0x4a3058); } for(let i=0;i<3;i++) s.add(cbox(.05,.26,.05,.01),trs((i-1)*.12,-.5-.05*(i%2),0),0xff7a55); return s.geo(); })();
const lampMat=keep(new T.MeshBasicMaterial({vertexColors:true}));
/* paper masks: four silly faces */
const FACE=[
 (x)=>{ x.fillStyle='#f6ead0'; x.fillRect(0,0,128,128); x.fillStyle='#e8664a'; x.beginPath(); x.ellipse(64,14,60,30,0,0,TAU); x.fill(); x.fillStyle='#2a2347'; x.beginPath(); x.arc(64,52,21,0,TAU); x.fill(); x.fillStyle='#ffd25c'; x.beginPath(); x.arc(64,52,15,0,TAU); x.fill(); x.fillStyle='#2a2347'; x.beginPath(); x.arc(67,55,7,0,TAU); x.fill(); x.lineWidth=6; x.strokeStyle='#2a2347'; x.lineCap='round'; x.beginPath(); x.moveTo(34,92); x.quadraticCurveTo(64,112,96,86); x.stroke(); x.fillStyle='#ff7d9a'; x.beginPath(); x.ellipse(72,108,11,13,.1,0,TAU); x.fill(); },
 (x)=>{ x.fillStyle='#bfe6da'; x.fillRect(0,0,128,128); x.fillStyle='#2a6f7a'; for(let i=0;i<5;i++){ x.beginPath(); x.moveTo(8+i*28,0); x.lineTo(22+i*28,26); x.lineTo(36+i*28,0); x.fill(); } x.fillStyle='#2a2347'; for(const s of [34,94]){ x.beginPath(); x.ellipse(s,54,13,17,0,0,TAU); x.fill(); } x.fillStyle='#fff'; for(const s of [30,92]){ x.beginPath(); x.arc(s,50,5,0,TAU); x.fill(); } x.fillStyle='#2a2347'; x.beginPath(); x.moveTo(26,82); x.quadraticCurveTo(64,126,102,82); x.fill(); x.fillStyle='#fff'; for(let i=0;i<4;i++){ x.beginPath(); x.moveTo(36+i*15,86); x.lineTo(43+i*15,98); x.lineTo(50+i*15,86); x.fill(); } },
 (x)=>{ x.fillStyle='#ffc9a8'; x.fillRect(0,0,128,128); x.fillStyle='#7a3f7d'; x.beginPath(); x.ellipse(64,84,40,14,0,0,TAU); x.fill(); x.beginPath(); x.moveTo(28,80); x.quadraticCurveTo(4,70,10,52); x.quadraticCurveTo(24,70,44,76); x.fill(); x.beginPath(); x.moveTo(100,80); x.quadraticCurveTo(124,70,118,52); x.quadraticCurveTo(104,70,84,76); x.fill(); x.fillStyle='#2a2347'; x.beginPath(); x.arc(42,50,9,0,TAU); x.arc(86,50,9,0,TAU); x.fill(); x.lineWidth=9; x.strokeStyle='#2a2347'; x.lineCap='round'; x.beginPath(); x.moveTo(24,30); x.lineTo(52,40); x.moveTo(104,30); x.lineTo(76,40); x.stroke(); x.fillStyle='#e2506a'; x.beginPath(); x.arc(64,64,10,0,TAU); x.fill(); },
 (x)=>{ x.fillStyle='#d9ccff'; x.fillRect(0,0,128,128); x.fillStyle='#6a55c9'; for(let i=0;i<9;i++){ x.beginPath(); x.arc(14+i%3*50+(floor(i/3)%2)*20,10+floor(i/3)*52,6,0,TAU); x.fill(); } x.fillStyle='#fff'; for(const [a,b,r] of [[38,54,19],[92,48,14]]){ x.beginPath(); x.arc(a,b,r,0,TAU); x.fill(); } x.fillStyle='#2a2347'; x.beginPath(); x.arc(42,56,8,0,TAU); x.arc(90,50,6,0,TAU); x.fill(); x.beginPath(); x.ellipse(64,96,14,17,0,0,TAU); x.fill(); x.fillStyle='#ff8fb0'; x.beginPath(); x.ellipse(64,104,8,7,0,0,TAU); x.fill(); } ];
const faceTex=FACE.map(f=>tex(128,128,x=>{ f(x); x.globalAlpha=.10; for(let i=0;i<160;i++){ x.fillStyle=i%2?'#000':'#fff'; x.fillRect(Math.random()*128,Math.random()*128,1+Math.random()*14,1.2); } x.globalAlpha=1; }));
const shapeR=[a=>.74+.05*cos(a*2),a=>.72+.10*pow(abs(cos(a*2.5+PI/4)),2),a=>.70+.10*pow(abs(sin(a)),2)+.04*cos(a*4),a=>.72+.07*cos(a*5+.6)];
function maskGeo(k){ const P=[],U2=[],I=[],n=30,rs=5; P.push(0,0,.12); U2.push(.5,.5); for(let r=1;r<=rs;r++) for(let i=0;i<n;i++){ const a=i/n*TAU,q=r/rs,R=shapeR[k](a)*q,x=cos(a)*R,y=sin(a)*R; P.push(x,y,.12-.34*x*x-.12*y*y); U2.push(.5+x/1.62,.5+y/1.62); }
  for(let i=0;i<n;i++) I.push(0,1+i,1+(i+1)%n); for(let r=0;r<rs-1;r++) for(let i=0;i<n;i++){ const a=1+r*n+i,b=1+r*n+(i+1)%n; I.push(a,a+n,b,b,a+n,b+n); }
  const g=keep(new T.BufferGeometry()); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setAttribute('uv',new T.Float32BufferAttribute(U2,2)); g.setAttribute('color',new T.Float32BufferAttribute(P.map(()=>1),3)); g.setIndex(I); g.computeVertexNormals(); return g; }
const maskG=[0,1,2,3].map(maskGeo), maskM=faceTex.map(t=>mat({map:t,side:T.DoubleSide,noise:'1.',rim:.3,glow:'.34'}));
const menaceBody=(()=>{ const s=soup(), c=(v)=>C(0x231b48).lerp(C(0x5b48a6),clamp(v.y+.7)); s.add(new T.ConeGeometry(.6,1.6,10,1),trs(0,-.35,-.18),c); s.add(blob(.46,1,.1,2),trs(0,.1,-.2),c); for(const k of [-1,1]){ s.add(new T.ConeGeometry(.13,.55,5),trs(k*.42,.62,-.1,0,0,-k*.5),0x8f7be0); s.add(blob(.15,1,.05,1),trs(k*.74,-.42,.06),0x4a3a92); } return s.geo(); })();
const menaceBodyM=mat({noise:'1.',rim:2.2,glow:'.2'});
const ropeM=keep(new T.MeshBasicMaterial({color:0x2a2048})), ropeG=keep(new T.CylinderGeometry(.03,.03,1,5));

let targets=[], tDown=0;
const groupT=new T.Group(); scene.add(groupT);
const LAY=[
 /* 1 */ s=>{ s.stack(0,.6,-16.1,[[-.85,0,1],[.85,0,1],[0,1,1,'b'],[0,2,.86,'rune']]); s.pot(PED.a); s.pot(PED.b); s.lamp('L'); s.menace('R',0,{a:0}); s.menace('L',1,{a:1.6}); },
 /* 2 */ s=>{ s.tower(-3.7,0,-9.7,3); s.tower(3.5,0,-9.6,2); s.lamp('R'); s.menace('C',2,{a:.6,slide:1.5}); s.pot(PED.c); s.pot(PED.d); s.menace('R',3,{a:2}); },
 /* 3 */ s=>{ s.gate(0,-11.6); s.pot(PED.a); s.pot(PED.b); s.lamp('L'); s.lamp('R'); s.menace('L',3,{a:.8}); s.menace('C',1,{a:2.2,slide:1.2}); } ];
let gid=1; const RUNEC=0xd8622e;
function build(k){ clearTargets(); const g={}; let d=0; const nb=o=>{ const b=mkBody({...o,born:d}); d+=.045; bodies.push(b); return b; };
  for(const s of ST) bodies.push(mkBody({x:s.p.x,y:s.p.y,z:s.p.z,h:s.h,im:0,kind:'static'}));
  const addT=t=>{ t.down=false; t.born=d; d+=.07; targets.push(t); return t; };
  const tint=()=>C('#ffffff').lerp(C(['#f4c9d6','#c9d4ff','#ffe6c4'][floor(R0()*3)]),R0()*.55).multiplyScalar(rr(.86,1));
  g.stack=(x,y,z,L)=>{ const id=gid++; for(const [ox,lv,s,f] of L){ const hh=.46; const b=nb({x:x+ox,y:y+hh+lv*hh*2,z,h:f==='b'?V(1.15,hh,.5):V(s*.5,hh*s/ (s>.99?1:s*1.0),.5*min(1,s+.02)),group:id,ry:rr(-.05,.05),col:tint()}); if(f==='rune'){ b.col.set(RUNEC); addT({kind:'rune',b}); } } };
  g.tower=(x,y,z,n)=>{ const id=gid++; for(let i=0;i<n;i++) nb({x:x+rr(-.04,.04),y:FLOOR+.42+i*.84,z:z+rr(-.04,.04),h:V(.5,.42,.5),group:id,ry:rr(-.12,.12),col:tint()}); addT({kind:'rune',b:nb({x,y:FLOOR+.4+n*.84,z,h:V(.4,.4,.4),group:id,ry:.2,col:C(RUNEC)})}); };
  g.gate=(x,z)=>{ const id=gid++; for(const s of [-1,1]) for(let i=0;i<3;i++) nb({x:x+s*1.15,y:FLOOR+.4+i*.8,z,h:V(.4,.4,.45),group:id,ry:rr(-.06,.06),col:tint()}); nb({x,y:FLOOR+2.4+.22,z,h:V(1.7,.22,.48),group:id,col:tint()}); for(const s of [-1,1]) addT({kind:'rune',b:nb({x:x+s*.9,y:FLOOR+2.84+.36,z,h:V(.36,.36,.36),group:id,ry:s*.2,col:C(RUNEC)})}); };
  g.pot=([x,z,t])=>{ const m=new T.Mesh(potGeo,mHero); m.castShadow=true; groupT.add(m); const b=nb({x,y:t+.02+.53,z,h:V(.4,.53,.4),kind:'pot',col:C(0xffffff)}); b.mesh=m; b.t=addT({kind:'pot',b}); };
  g.lamp=k2=>{ const q=POLE[k2], gr=new T.Group(); const a=new T.Mesh(lampGeo,lampMat), c=new T.Mesh(lampCap,mHero), s=sprite(0xff9d45,3.4,.75), rope=new T.Mesh(ropeG,ropeM); c.castShadow=true; gr.add(a,c,s); gr.scale.setScalar(1.25); groupT.add(gr,rope); addT({kind:'lamp',gr,s,rope,ax:q.ax,ay:q.ay,az:q.z,len:1.35,th:.4*(k2==='L'?1:-1),om:0,ph:k2==='L'?0:2,pos:V(),on:true}); };
  g.menace=(w,face,o)=>{ const q=WALL[w], gr=new T.Group(), m=new T.Mesh(maskG[face],maskM[face]), b=new T.Mesh(menaceBody,menaceBodyM); m.castShadow=true; gr.add(b,m); groupT.add(gr); addT({kind:'menace',gr,mask:m,body:b,face,x:q.x,z:q.z-1.0,top:q.top,t0:o.a,slide:o.slide||0,pos:V(q.x,0,q.z-1),up:0,cyc:o.a}); };
  LAY[k%LAY.length](g); layout=k%LAY.length; tDown=0; }
function clearTargets(){ for(const t of targets){ if(t.s) t.s.material.dispose(); } groupT.clear(); targets=[]; bodies=[]; }
const pick=t=>t.kind==='rune'||t.kind==='pot'?t.b.p:t.pos;
function knock(b,k,o){ // called by physics with impact speed
  if(b.dead) return; if(b.kind==='pot'&&k>3.2){ breakPot(b); return; }
  if(b.kind==='lampBody'&&k>1.5){ breakLamp(b); return; }
  if(k>3&&clock-(b.kt||0)>.12){ b.kt=clock; _v.copy(b.p); _v.y-=b.h.y*.6; puff(_v.clone(),2,0x9a93c8,.5,.8);  if(k>5) shake=max(shake,.10); } }
function breakPot(b){ if(b.dead) return; b.dead=true; b.sleep=true; const p=b.p.clone(); groupT.remove(b.mesh); for(let i=0;i<14;i++) shard(_v.copy(p).add(rv(.3)),_v2.copy(rv(3.2)).add(V(0,3,0)).addScaledVector(b.v,.4),[0xd8683f,0xa8452f,0xffd9a0,0x5fd0c9][i%4],.2+Math.random()*.22); puff(p,6,0xd39a78,.7,1.4); sparks(p,10,0xffd27a,3.4);  downT(b.t,p); }
function breakLamp(b){ if(b.dead) return; b.dead=true; b.sleep=true; const p=b.p.clone(); groupT.remove(b.gr); b.gr.visible=false; for(let i=0;i<9;i++) shard(_v.copy(p).add(rv(.2)),_v2.copy(rv(3)).add(V(0,2.6,0)),[0x5c3b6b,0xffb04a,0xfff0b0][i%3],.16+Math.random()*.16); sparks(p,26,0xffa53f,4.6,.3); flash(p,0xffb35a,4.4); puff(p,4,0x7a5a78,.6,1);  downT(b.t,p); }
function downT(t,p){ if(!t||t.down) return; t.down=true; tDown++; ring(p,t.kind==='menace'?0xff9ab8:0xffcf7a,2.6); flash(p,0xffe2a0,2.6); sparks(p,12,0xfff2c0,3.2,.2,2);  cheer=.9; ev('score',{left:targets.length-tDown,total:targets.length});
  if(tDown===targets.length&&phase==='run'){ slow=.95; focus.copy(p); } }

/* ------------------------------------------------------------ the kid and the big fork */
const rig=new T.Group(); scene.add(rig); const RS=1.22, RZ=-1.1; rig.scale.setScalar(RS); rig.position.z=RZ;
const forkG=(()=>{ const s=soup(), wood=(v,n)=>C(0x7d5238).lerp(C(0xe3b98a),clamp(n.y*.35+n.z*.35+n.x*.1+.45)); s.add(tube([V(0,-.15,0),V(.02,.3,0),V(-.01,.72,0),V(0,.92,0)],[.17,.12,.125,.16],8),null,wood,{flat:false});
  for(const k of [-1,1]) s.add(tube([V(0,.8,0),V(k*.2,1.0,.01),V(k*.46,1.18,.02),V(k*.6,1.46,0),V(k*.62,1.84,-.02)],[.14,.125,.11,.1,.085],8),null,wood,{flat:false});
  for(const k of [-1,1]){ s.add(new T.CylinderGeometry(.115,.12,.16,8),trs(k*.62,1.68,-.01),0xe86a3c,{jit:.15}); s.add(new T.CylinderGeometry(.11,.115,.04,8),trs(k*.62,1.58,-.01),0xffe1a8); }
  for(let i=0;i<4;i++) s.add(new T.CylinderGeometry(.15-.003*i,.15,.07,8),trs(0,.42+i*.085,0,0,0,rr(-.12,.12)),i%2?0x3f8f94:0x2f6f82,{jit:.2});
  for(const [x,y,r] of [[-.3,1.14,.9],[.34,1.06,-.7],[.06,.96,.2]]){ s.add(new T.ConeGeometry(.07,.3,4),trs(x,y+.12,-.04,.2,0,r),0x9fe06a); }
  return s.geo(); })();
const fork=new T.Mesh(forkG,mHero); fork.castShadow=true; fork.position.set(0,0,-.35); rig.add(fork);
const kid=new T.Group(); rig.add(kid); const torso=new T.Group(); kid.add(torso);
const prof=a=>a.map(p=>new T.Vector2(p[0],p[1]));
{ const s=soup(); const cl=(v)=>v.y<.24?C(0xffb454):C(0x1f3fa8).lerp(C(0x5aa0ff),smooth(.2,1.05,v.y)); s.add(new T.LatheGeometry(prof([[.36,.12],[.47,.14],[.46,.24],[.39,.5],[.3,.78],[.2,.95],[.02,.99]]),14),null,cl,{flat:false});
  s.add(new T.TorusGeometry(.2,.085,6,12),trs(0,.93,0,PI/2,0,0,1,1,.9),0xff8a3c,{flat:false});
  s.add(cbox(.3,.26,.16,.05),trs(.34,.46,.16,0,.5,0),0x9a5f3a,{edge:0xd99a5c}); s.add(cbox(.31,.1,.18,.04),trs(.34,.55,.17,0,.5,0),0xc07a45,{edge:0xe9b073});
  const m=new T.Mesh(s.geo(),mHero); m.castShadow=true; torso.add(m); }
const head=new T.Group(); head.position.set(0,1.0,0); torso.add(head);
{ const s=soup(); const hc=(v)=>C(0x2a55cf).lerp(C(0x7fbaff),smooth(-.1,.5,v.y)); s.add(new T.SphereGeometry(.33,16,12),trs(0,.22,.02,0,0,0,1,1.02,1.04),hc,{flat:false}); s.add(tube([V(0,.4,.1),V(.07,.6,.2),V(.22,.7,.3),V(.4,.62,.36),V(.5,.44,.38)],[.25,.19,.13,.09,.03],8),null,hc,{flat:false}); for(const k of [-1,1]) s.add(tube([V(k*.17,.42,-.02),V(k*.27,.6,0),V(k*.3,.72,.03)],[.12,.08,.015],6),null,(v)=>C(0x2a55cf).lerp(C(0xffb06a),smooth(.5,.72,v.y)),{flat:false});
  s.add(new T.SphereGeometry(.26,14,10),trs(0,.19,-.12),0xf4cfae,{flat:false}); for(const k of [-1,1]) s.add(new T.SphereGeometry(.035,6,5),trs(k*.1,.2,-.365),0x1c1638,{flat:false}); s.add(new T.SphereGeometry(.04,6,5),trs(0,.12,-.375),0xff9f7a,{flat:false});
  const m=new T.Mesh(s.geo(),mHero); m.castShadow=true; head.add(m); }
const mkPart=(f,o={})=>{ const s=soup(); f(s); const m=new T.Mesh(s.geo(),mHero); m.castShadow=o.cast!==false; return m; };
const arms=[-1,1].map(k=>{ const m=mkPart(s=>{ s.add(new T.CylinderGeometry(.075,.11,.4,7),trs(0,0,-.2,PI/2,0,0),0x3d74e0,{flat:false}); s.add(new T.SphereGeometry(.09,8,6),trs(0,0,-.43),0xf4cfae,{flat:false}); s.add(new T.CylinderGeometry(.1,.1,.06,7),trs(0,0,-.37,PI/2,0,0),0xf3e6cf); }); m.userData.k=k; torso.add(m); m.position.set(k*.27,.8,-.02); return m; });
const feet=[-1,1].map(k=>{ const m=mkPart(s=>s.add(cbox(.2,.18,.3,.06),trs(0,.09,-.04),0x4a2f4a,{edge:0x7d5570})); kid.add(m); m.position.set(k*.17,0,0); return m; });
const tails=[-1,1].map(k=>{ const g=new T.Group(); g.position.set(k*.07,.95,.2); const segs=[]; let par=g; for(let i=0;i<3;i++){ const m=mkPart(s=>s.add(cbox(.15-.02*i,.05,.24,.02),trs(0,0,.11),i===2?0xffd27a:0xff7a35,{edge:0xffb070})); const j=new T.Group(); if(i) j.position.z=.21; j.add(m); par.add(j); segs.push(j); par=j; } torso.add(g); return {g,segs,k}; });
const pouch=mkPart(s=>{ s.add(new T.SphereGeometry(.2,10,8,0,TAU,0,PI*.6),trs(0,0,.04,PI/2,0,0,1,.7,1),0x7a4a35,{flat:false}); }); pouch.material=mHero; rig.add(pouch);
const bandM=keep(new T.MeshBasicMaterial({color:0xffb27a})), bandG=keep(new T.BoxGeometry(.06,.1,1)); bandG.translate(0,0,.5); const bands=[-1,1].map(k=>{ const m=new T.Mesh(bandG,bandM); m.userData.k=k; rig.add(m); return m; });
const ballG=keep(new T.IcosahedronGeometry(.2,1)), ballM=keep(new T.MeshBasicMaterial({color:0xdffcff}));
const held=new T.Group(); held.add(new T.Mesh(ballG,ballM)); const heldG=sprite(0x58d8ff,1.5,.85); held.add(heldG); rig.add(held);
const REST=V(0,1.5,-.38);

/* aim preview */
const DOTS=30, dots=new T.InstancedMesh(keep(new T.SphereGeometry(.052,8,6)),keep(new T.MeshBasicMaterial({color:0xe8fbff,transparent:true,opacity:.92,depthTest:true})),DOTS); dots.frustumCulled=false; dots.renderOrder=3; scene.add(dots); trash.push(dots);
const mark=sprite(0x9ff0ff,1,0,tex(128,128,x=>{ x.strokeStyle='#fff'; x.lineWidth=8; x.beginPath(); x.arc(64,64,46,0,TAU); x.stroke(); x.lineWidth=6; x.lineCap='round'; for(let k=0;k<4;k++){ const a=k*PI/2; x.beginPath(); x.moveTo(64+cos(a)*36,64+sin(a)*36); x.lineTo(64+cos(a)*58,64+sin(a)*58); x.stroke(); } x.fillStyle='#fff'; x.beginPath(); x.arc(64,64,8,0,TAU); x.fill(); })); mark.material.depthTest=false; mark.renderOrder=8; scene.add(mark);

/* ------------------------------------------------------------ shots */
const PITCH=.36, VMIN=9.2, VMAX=20.5, SR=.22, P0=V(), D0=V();
function launch(yaw,pw,p,v){ const s=lerp(VMIN,VMAX,pw); p.set(-sin(yaw)*.5,1.56*RS,RZ-.5*cos(yaw)); v.set(-sin(yaw)*cos(PITCH)*s,sin(PITCH)*s,-cos(yaw)*cos(PITCH)*s); }
const balls=[]; for(let i=0;i<4;i++){ const g=new T.Group(), m=new T.Mesh(ballG,ballM), s=sprite(0x58d8ff,1.9,.9); m.castShadow=true; g.add(m,s); g.visible=false; scene.add(g); balls.push({g,s,on:false,p:V(),v:V(),t:0,hits:0}); }
function closest(b,p,o){ const dx=p.x-b.p.x,dy=p.y-b.p.y,dz=p.z-b.p.z,R=b.R,x=clamp(dx*R[0]+dy*R[1]+dz*R[2],-b.h.x,b.h.x),y=clamp(dx*R[3]+dy*R[4]+dz*R[5],-b.h.y,b.h.y),z=clamp(dx*R[6]+dy*R[7]+dz*R[8],-b.h.z,b.h.z); return o.set(b.p.x+R[0]*x+R[3]*y+R[6]*z,b.p.y+R[1]*x+R[4]*y+R[7]*z,b.p.z+R[2]*x+R[5]*y+R[8]*z); }
const hitR=t=>t.kind==='menace'?.78:t.kind==='lamp'?.56:.5;
function fire(yaw,pw){ let b=balls.find(q=>!q.on)||balls.reduce((a,c)=>c.t>a.t?c:a); b.on=true; b.t=0; b.hits=0; b.home=null; b.far=0; launch(yaw,pw,b.p,b.v); b.g.visible=true; b.g.position.copy(b.p); recoil=1; kick=.6+pw*.6;  sparks(b.p,8,0x7fe6ff,2,.2,0); shots++; lastBall=b; ev('shot'); }
let shots=0,lastBall=null;
function stepBall(b,dt){ b.t+=dt; b.v.y-=GR*dt; b.p.addScaledVector(b.v,dt);
  if(b.home&&!b.home.down){ const h=b.home, q=h.kind==='rune'?_v.copy(h.b.p).setY(max(.7,h.b.p.y-.4)):_v.copy(pick(h)), dx=q.x-b.p.x, dz=q.z-b.p.z, D=hypot(dx,dz), hs=hypot(b.v.x,b.v.z); if(D>.5&&dz<0&&b.t>.15){ const t=D/max(hs,4), k=min(1,dt*5); b.v.x=lerp(b.v.x,dx/t,k); b.v.z=lerp(b.v.z,dz/t,k); b.v.y=lerp(b.v.y,(q.y-b.p.y)/t+.5*GR*t,k); } }
  for(const t of targets){ if(t.down) continue; if(t.kind==='menace'&&t.up>.25||t.kind==='lamp'&&t.on){ const r=hitR(t)+SR; if(b.p.distanceToSquared(t.pos)<r*r){ if(t.kind==='menace') hitMenace(t,b); else hitLamp(t,b); b.hits++; } } }
  for(const o of bodies){ if(o.dead) continue; const c=closest(o,b.p,_v); const d2=c.distanceToSquared(b.p); if(d2<SR*SR){ let n=_v2.subVectors(b.p,c); let d=sqrt(d2); if(d<1e-4) n.copy(b.v).negate().normalize(); else n.divideScalar(d); b.p.copy(c).addScaledVector(n,SR+.002); 
      const rx=c.x-o.p.x,ry=c.y-o.p.y,rz=c.z-o.p.z; const vx=b.v.x-(o.v.x+o.w.y*rz-o.w.z*ry),vy=b.v.y-(o.v.y+o.w.z*rx-o.w.x*rz),vz=b.v.z-(o.v.z+o.w.x*ry-o.w.y*rx); const vn=vx*n.x+vy*n.y+vz*n.z; if(vn>=0) continue;
      const im=1/2.6; let k=im; if(o.im){ wake(o); const ax=ry*n.z-rz*n.y,ay=rz*n.x-rx*n.z,az=rx*n.y-ry*n.x; k+=o.im+(ax*ax+ay*ay+az*az)*o.ii; } const j=-(1.28)*vn/k; b.v.addScaledVector(n,j*im);
      if(o.im){ o.v.addScaledVector(n,-j*o.im); o.v.y+=min(1.2,j*o.im*.12); o.w.x-=(ry*n.z-rz*n.y)*j*o.ii; o.w.y-=(rz*n.x-rx*n.z)*j*o.ii; o.w.z-=(rx*n.y-ry*n.x)*j*o.ii; }
      if(vn<-2){ flash(c.clone(),0x9ff0ff,1.6+min(2,-vn*.1)); sparks(c,9,0x9ff0ff,3); puff(c,3,0xa59fd0,.5,1);  shake=max(shake,min(.16,-vn*.011)); if(o.kind==='pot') breakPot(o); else if(o.im){ for(let i=0;i<4;i++) shard(c,_v3.copy(rv(2.4)).add(V(0,2,0)),0xb7aee6,.1+Math.random()*.12,{life:1.2}); } b.hits++; } } }
  const f=floorY(b.p.x,b.p.z); if(b.p.y<f+SR&&b.p.y>f-.8&&b.v.y<0){ if(b.v.y<-2){ puff(_v.set(b.p.x,f+.1,b.p.z),4,0x8f9a6a,.55,1.1); sparks(b.p,5,0x9ff0ff,2);  } b.p.y=f+SR; b.v.y*=-.38; b.v.x*=.72; b.v.z*=.72; b.far++; }
  if(b.p.y<-8||b.t>3.4||(b.t>.5&&b.v.lengthSq()<.5)) { b.on=false; b.g.visible=false; if(b.p.y>-2){ flash(b.p,0x58d8ff,1.4); } } }
function hitMenace(t,b){ const p=t.pos.clone(); t.hit=1; t.hv=V(b.v.x*.35,6.2,b.v.z*.25); t.hw=V(9,12*(Math.random()-.5),14*(Math.random()>.5?1:-1)); groupT.attach(t.mask); t.gr.visible=false; b.v.multiplyScalar(.5); for(let i=0;i<16;i++) shard(_v.copy(p).add(rv(.4)),_v2.copy(rv(3.6)).add(V(0,2.4,0)),[0xf6ead0,0xff9ab8,0xd9ccff,0xbfe6da,0xffd27a][i%5],.16+Math.random()*.14,{flat:1,g:4.5,dr:1.6,life:2.6}); puff(p,8,0x4a3a92,.9,1.5);  shake=max(shake,.12); downT(t,p); }
function hitLamp(t,b){ t.on=false; t.rope.visible=false; const body=mkBody({x:t.pos.x,y:t.pos.y,z:t.pos.z,h:V(.36,.5,.36),kind:'lampBody'}); body.gr=t.gr; body.t=t; body.v.copy(b.v).multiplyScalar(.5); body.v.y+=1.5; body.w.set(rr(-5,5),rr(-3,3),rr(-6,6)); body.sleep=false; bodies.push(body); t.body=body; b.v.multiplyScalar(.45); sparks(t.pos,18,0xffa53f,3.6,.26); flash(t.pos,0xffc06a,2.4);  }

/* ------------------------------------------------------------ vignette */
const ui=document.createElement('div'); ui.style.cssText='position:absolute;inset:0;pointer-events:none;background:radial-gradient(120% 105% at 50% 48%,rgba(8,6,30,0) 52%,rgba(8,6,30,.30) 78%,rgba(6,4,24,.66) 100%)'; host.appendChild(ui);

/* ------------------------------------------------------------ game state */
const ROUND=40; let mode='attract', layout=0, phase='run', phaseT=0, time=ROUND, clock=0, started=false, slow=0, shake=0, recoil=0, kick=0, cheer=0, spin=0;
const focus=V(0,1,-12); let aim={on:false,pw:0,yaw:0,tp:0,ty:0}, cancel=false;
function fresh(k){ build(k); time=ROUND; phase='run'; phaseT=0; slow=0;  balls.forEach(b=>{ b.on=false; b.g.visible=false; }); aim.on=false; aim.tp=aim.ty=0; bot.s='think'; bot.t=.75; }
const bot={s:'think',t:1,yaw:0,pw:0,tgt:null,miss:0,k:0};
const gauss=()=>(Math.random()+Math.random()+Math.random()-1.5)/1.5;
function solveShot(p){ // yaw + power that passes through p with the fixed pitch
  let yaw=Math.atan2(-p.x,-p.z), pw=.5; for(let i=0;i<3;i++){ launch(yaw,pw,_v,_v2); const dx=p.x-_v.x,dz=p.z-_v.z,D=hypot(dx,dz),H=p.y-_v.y; yaw=Math.atan2(-dx,-dz); const q=D*Math.tan(PITCH)-H; if(q<.05) return {yaw,pw:1,t:1}; const v2=GR*D*D/(2*cos(PITCH)**2*q), v=sqrt(v2); pw=clamp((v-VMIN)/(VMAX-VMIN)); var t=D/(v*cos(PITCH)); } return {yaw,pw,t}; }
function botStep(dt){ if(phase!=='run'){ aim.on=false; return; } bot.t-=dt;
  if(bot.s==='think'){ if(bot.t>0) return; const alive=targets.filter(t=>!t.down&&(t.kind!=='lamp'||t.on)&&clock-buildT>1); if(!alive.length) return; let c=alive.filter(t=>t.kind!=='menace'||t.up>.6&&t.vis<1.2); if(!c.length) c=alive.filter(t=>t.kind!=='menace'); if(!c.length) return; bot.tgt=c.reduce((a,b)=>abs(pick(b).x-(bot.lx||0))+Math.random()*4<abs(pick(a).x-(bot.lx||0))+Math.random()*4?b:a);
    const p=aimPoint(bot.tgt,1.5), s=solveShot(p); const bad=bot.miss<1&&Math.random()<.14; bot.miss=bad?bot.miss+1:0; bot.yaw=s.yaw+(bad?(Math.random()>.5?1:-1)*rr(.05,.10):gauss()*.012); bot.pw=clamp(s.pw+(bad?rr(-.10,.10):gauss()*.010),.02,1); bot.over=rr(.04,.16); bot.sw=rr(-.10,.10); bot.lx=p.x; bot.dur=rr(.5,.68); bot.t=bot.dur; bot.s='pull'; aim.on=true; aim.tp=0; aim.ty=bot.yaw*.2; bot.bad=bad; }
  else if(bot.s==='pull'){ const k=smooth(0,1,1-max(0,bot.t)/bot.dur); aim.tp=k*min(1,bot.pw+bot.over); aim.ty=bot.yaw*lerp(.2,1,k)+bot.sw*sin(k*PI); if(bot.t<=0){ bot.s='fine'; bot.dur=rr(.26,.4); bot.t=bot.dur; bot.y1=aim.ty; bot.p1=aim.tp; if(!bot.bad){ const s=solveShot(aimPoint(bot.tgt,.62)); bot.yaw=s.yaw+gauss()*.01; bot.pw=clamp(s.pw+gauss()*.008,.02,1); } } }
  else if(bot.s==='fine'){ const k=smooth(0,1,1-max(0,bot.t)/bot.dur); aim.tp=lerp(bot.p1,bot.pw,k); aim.ty=lerp(bot.y1,bot.yaw,k); if(bot.t<=0){ bot.s='hold'; bot.t=rr(.08,.2); } }
  else if(bot.s==='hold'){ if(bot.t<=0){ if(bot.tgt.kind==='lamp'&&!bot.bad&&bot.tgt.on){ const s=solveShot(aimPoint(bot.tgt,.0)); aim.yaw=aim.ty=s.yaw; aim.pw=aim.tp=s.pw; } release(); if(lastBall) lastBall.home=bot.bad?null:bot.tgt; bot.s='think'; bot.t=rr(.5,.72); } } }
function aimPoint(t,lead){ if(t.kind==='rune') return t.b.p.clone().setY(max(.7,t.b.p.y-.5)); if(t.kind==='pot') return t.b.p.clone(); if(t.kind==='lamp'){ const s=solveShot(t.pos).t; const th=lampAt(t,clock+lead+s); return V(t.ax+sin(th)*t.len,t.ay-cos(th)*t.len,t.az); } return t.pos.clone(); }
const lampAt=(t,c)=>sin(c*1.75+t.ph)*.34+sin(c*.7+t.ph)*.1;
function release(){ if(!aim.on) return; aim.on=false; if(aim.pw<.06){ return; } fire(aim.yaw,aim.pw); }
let buildT=0;
function next(win){ phase=win?'win':'lose'; phaseT=0; aim.on=false; }

const baseP=V(), baseL=V(), cP=V(0,3,6), cL=V(0,1.5,-6); let zoom=0, fovK=38;
function camera(dt,snap){ const a=cam.aspect, nar=smooth(1.9,1.2,a); const pw=aim.on?aim.pw:0, yw=aim.yaw;
  baseP.set(-sin(yw)*-1.1*pw*1.6+.25*sin(clock*.23),lerp(3.95,4.2,nar)-.2*pw+.06*sin(clock*.31),lerp(7.0,7.9,nar)+.55*pw);
  baseL.set(-sin(yw)*4.4*(aim.on?1:.25)+.2*sin(clock*.19),lerp(1.12,1.35,nar)+.1*pw,-8);
  if(lastBall&&lastBall.on&&!slow){ baseL.x=lerp(baseL.x,lastBall.p.x*.6,.35); baseL.y=lerp(baseL.y,clamp(lastBall.p.y,1,4),.16); baseP.z-=.5; }
  if(slow>0||phase==='win'&&phaseT<.9){ const k=.42; baseP.lerp(_v.set(focus.x*.75,focus.y+1.6,focus.z+8.2),k); baseL.lerp(focus,.75); }
  const k=snap?999:slow>0?3.2:4.2; cP.x=damp(cP.x,baseP.x,k,dt); cP.y=damp(cP.y,baseP.y,k,dt); cP.z=damp(cP.z,baseP.z,k,dt); cL.x=damp(cL.x,baseL.x,k,dt); cL.y=damp(cL.y,baseL.y,k,dt); cL.z=damp(cL.z,baseL.z,k,dt);
  cam.position.copy(cP); if(shake>0){ cam.position.x+=(Math.random()-.5)*shake; cam.position.y+=(Math.random()-.5)*shake; } cam.lookAt(cL); const f=lerp(36,43,nar)-kick*1.2+pw*1.5; if(abs(f-fovK)>.01||snap){ fovK=f; cam.fov=f; cam.updateProjectionMatrix(); } }

const tipW=[V(),V()], pv=V(), pd=V();
function pose(dt){ const y=aim.yaw, pw=aim.pw; rig.rotation.y=damp(rig.rotation.y,y,14,dt); const jig=recoil>0?sin(recoil*22)*recoil*.16:0;
  pv.copy(REST); pv.z+=pw*1.12+jig*-2; pv.y-=pw*.42; held.position.copy(pv); pouch.position.copy(pv); pouch.position.z+=.06; held.visible=recoil<.45; held.scale.setScalar(recoil>0?clamp(1-recoil*2):1); heldG.material.opacity=.55+.3*pw+.1*sin(clock*9);
  for(const b of bands){ const k=b.userData.k; b.position.set(k*.62,1.68,-.37); _v.set(k*.1,pv.y,pv.z+.04); const d=pd.subVectors(_v,b.position); const l=d.length(); b.scale.set(1-pw*.35,1-pw*.35,l); b.quaternion.setFromUnitVectors(_v2.set(0,0,1),d.divideScalar(l)); }
  const run=phase==='win'?clamp(phaseT*2):0, hop=cheer>0||run?abs(sin(clock*9))*(.16+.16*run):0; const kz=.36+pw*1.0, lean=pw*.26;
  kid.position.set(0,hop,damp(kid.position.z,kz,16,dt)); kid.rotation.y=damp(kid.rotation.y,run?PI*.86:0,7,dt); torso.rotation.x=damp(torso.rotation.x,lean-(recoil>0?recoil*.5:0),14,dt); torso.position.y=-.03*pw+.012*sin(clock*2.4); head.rotation.x=damp(head.rotation.x,-lean*.8+.06,12,dt); head.rotation.z=sin(clock*1.3)*.04;
  feet[0].position.z=-.12*pw+.02; feet[1].position.z=.22*pw; feet[1].rotation.y=-.3*pw;
  for(const a of arms){ const k=a.userData.k; if(run||cheer>.0&&!aim.on){ a.rotation.set(1.15+sin(clock*12+k)*.2,k*-.45,0); a.scale.z=1; } else { torso.updateMatrix(); _v.set(k*.1,pv.y-.05,pv.z+.05).sub(kid.position); _v.applyMatrix4(_m.copy(torso.matrix).invert()); _v.sub(a.position); const l=_v.length(); a.quaternion.setFromUnitVectors(_v2.set(0,0,-1),_v.divideScalar(l)); a.scale.z=clamp(l/.48,.6,1.9); } }
  for(const t of tails){ t.g.rotation.y=t.k*.25+sin(clock*2+t.k)*.12; t.segs.forEach((s,i)=>{ s.rotation.x=(i?0.12:.5)+sin(clock*4.2-i*.9+t.k)*.16-(recoil>0?recoil*.5:0)-hop*1.2; s.rotation.y=sin(clock*3.1-i*.8+t.k*2)*.14; }); } }
function preview(){ const show=aim.on&&aim.pw>.06; mark.material.opacity=0; if(!show){ for(let i=0;i<DOTS;i++) dots.setMatrixAt(i,_m.makeScale(0,0,0)); dots.instanceMatrix.needsUpdate=true; return; }
  launch(aim.yaw,aim.pw,P0,D0); let n=0,hit=null,tgt=false; const p=_v3.copy(P0), v=D0, dt=.0125, every=6, off=floor((clock*9)%every); 
  for(let i=1;i<400;i++){ v.y-=GR*dt; p.addScaledVector(v,dt); if(i>2&&i%every===off&&n<DOTS){ const k=lerp(1.25,.75,n/DOTS); dots.setMatrixAt(n++,_m.makeScale(k,k,k).setPosition(p)); }
    for(const t of targets) if(!t.down&&(t.kind==='menace'&&t.up>.25||t.kind==='lamp'&&t.on)&&p.distanceTo(t.pos)<hitR(t)+SR){ hit=p; tgt=true; } if(!hit) for(const b of bodies) if(!b.dead&&closest(b,p,_v).distanceToSquared(p)<SR*SR){ hit=p; tgt=b.kind!=='static'; break; }
    if(!hit&&p.y<floorY(p.x,p.z)+SR&&p.y>-.5) hit=p; if(hit||p.y<-5) break; }
  for(let i=n;i<DOTS;i++) dots.setMatrixAt(i,_m.makeScale(0,0,0)); dots.instanceMatrix.needsUpdate=true; dots.material.color.set(tgt?0xffdc9a:0xe8fbff);
  if(hit){ mark.position.copy(hit); mark.material.opacity=tgt?1:.8; mark.material.color.set(tgt?0xffc766:0x9ff0ff); mark.scale.setScalar((tgt?1.5:1.15)*(1+.06*sin(clock*8))); } }

function step(dt){ const real=dt; if(slow>0){ slow-=real; dt*=.22; } clock+=dt; U.t.value=clock;
  shake=max(0,shake-real*.55); recoil=max(0,recoil-dt*2.2); kick=damp(kick,0,5,real); cheer=max(0,cheer-dt);
  if(mode!=='play') botStep(dt); else if(phase!=='run') aim.on=false;
  aim.pw=aim.on?damp(aim.pw,aim.tp,20,real):damp(aim.pw,0,34,real); aim.yaw=damp(aim.yaw,aim.ty,18,real);
  /* targets */
  for(const t of targets){ t.age=clock-buildT-t.born; if(t.kind==='lamp'){ if(t.on){ t.th=lampAt(t,clock); t.pos.set(t.ax+sin(t.th)*t.len,t.ay-cos(t.th)*t.len,t.az); t.gr.position.copy(t.pos); t.gr.rotation.z=t.th; t.gr.scale.setScalar(1.25*back1(clamp(t.age*2.4))); t.rope.position.set(t.ax+sin(t.th)*(t.len-.8)*.5,t.ay-cos(t.th)*(t.len-.8)*.5,t.az); t.rope.rotation.z=t.th; t.rope.scale.y=t.len-.78; t.rope.visible=t.age>.1; } else if(!t.down&&t.body){ t.gr.position.copy(t.body.p); t.gr.quaternion.copy(t.body.q); t.pos.copy(t.body.p); if(t.body.p.y<-3) { t.body.dead=true; downT(t,t.body.p); } } t.s.material.opacity=.62+.1*sin(clock*7+t.ph); }
    else if(t.kind==='menace'){ if(!t.down){ t.cyc+=dt; const per=5.2, c=t.cyc%per, u=c<.45?back1(c/.45):c<3.5?1:c<3.9?1-smooth(3.5,3.9,c):0; t.vis=c; t.up=t.age<.3?0:u; const sx=t.slide?sin(t.cyc*1.15)*t.slide:sin(t.cyc*1.7)*.16; t.pos.set(t.x+sx,lerp(-.55,t.top+.42,t.up),t.z); t.gr.position.copy(t.pos); t.gr.rotation.set(-.08,0,sin(t.cyc*3.1)*.10+sx*-.1); const sq=1+sin(t.cyc*6.2)*.025; t.gr.scale.set(1.12/sq,1.12*sq,1.12); }
      else if(t.hit){ t.hit+=dt; t.hv.y-=GR*.8*dt; t.mask.position.addScaledVector(t.hv,dt); t.mask.rotation.x+=t.hw.x*dt; t.mask.rotation.z+=t.hw.z*dt; t.mask.rotation.y+=t.hw.y*dt; if(t.mask.position.y<.3&&t.hv.y<0&&land(t.mask.position.x,t.mask.position.z)>0){ t.mask.position.y=.3; t.hv.multiplyScalar(.4); t.hv.y*=-.8; t.hw.multiplyScalar(.5); } const s=1.12*clamp(2.2-t.hit*.9); t.mask.scale.setScalar(max(.001,s)); if(t.hit>2.6){ t.hit=0; groupT.remove(t.mask); } } } }
  for(let i=0;i<2;i++){ for(const b of balls) if(b.on) stepBall(b,dt/2); physics(dt/2); }
  for(const b of balls) if(b.on){ b.g.position.copy(b.p); glow.emit(b.p,_v2.copy(b.v).multiplyScalar(.06),{life:.42,s0:.62,s1:0,c:0x3fc6ff,a:.5}); if(Math.random()<.5) glow.emit(b.p,_v2.copy(rv(.8)),{life:.6,s0:.16,s1:0,c:0xc8f6ff,g:2}); }
  for(const t of targets) if(t.kind==='rune'&&!t.down){ const b=t.b; const dy=b.p0.y-b.p.y, mv=hypot(b.p.x-b.p0.x,b.p.z-b.p0.z); if(dy>.55||mv>1.0||b.R[4]<.5){ downT(t,b.p); t.off=.6; } }
  if(bodies.some(b=>b.dead)) bodies=bodies.filter(b=>!b.dead||b.kind==='block');
  /* draw instanced blocks */
  let n=0,r=0; for(const b of bodies){ if(b.kind==='pot'&&b.mesh){ const k=back1(clamp((clock-buildT-b.born)*2.6)); b.mesh.position.copy(b.p); b.mesh.quaternion.copy(b.q); b.mesh.scale.setScalar(max(.001,k)); } if(b.kind!=='block'||n>=BN||b.dead) continue; const k=back1(clamp((clock-buildT-b.born)*2.6)); blocks.setMatrixAt(n,_m.compose(b.p,b.q,_s.set(b.h.x*2*k,b.h.y*2*k,b.h.z*2*k))); blocks.setColorAt(n,b.col); n++; }
  for(const t of targets) if(t.kind==='rune'&&r<8){ const b=t.b, k=back1(clamp((clock-buildT-b.born)*2.6)); if(t.off!==undefined) t.off=max(0,t.off-dt); const gl=t.down?t.off*2.4:1.0+.25*sin(clock*4+r); if(b.dead||gl<=.01) continue; runes.setMatrixAt(r,_m.compose(b.p,b.q,_s.set(b.h.x*2.02*k,b.h.y*2.02*k,b.h.z*2.02*k))); runes.setColorAt(r,C(0xffffff).multiplyScalar(gl)); r++; }
  blocks.count=n; runes.count=r; blocks.instanceMatrix.needsUpdate=runes.instanceMatrix.needsUpdate=true; if(blocks.instanceColor) blocks.instanceColor.needsUpdate=true; if(runes.instanceColor) runes.instanceColor.needsUpdate=true;
  glow.step(dt); dust.step(dt); stepShards(dt); for(const q of rings){ if(q.t>1) { q.s.visible=false; continue; } q.t+=dt*2.2; q.s.scale.setScalar(q.sz*(.2+1.1*(1-pow(1-min(1,q.t),3)))); q.s.material.opacity=clamp(1-q.t)*.9; }
  for(const f of flames){ const w=.86+.1*sin(clock*11+f.i*2)+.06*sin(clock*23+f.i); f.f.scale.set(.95*f.s*(1.06-.1*w),1.65*f.s*w,1); f.g.material.opacity=.5+.12*sin(clock*9+f.i*3); if(Math.random()<dt*2.2) glow.emit(_v.copy(f.f.position),_v2.copy(rv(.3)).setY(1.1),{life:1.2,s0:.1*f.s,s1:0,c:0xff9a45,d:.5}); } fireL.forEach((l,i)=>l.intensity=44+8*sin(clock*10+i*2)+5*sin(clock*23+i));
  pose(dt); preview(); camera(real);
  /* rules */
  if(phase==='run'){ time-=dt; if(tDown===targets.length&&slow<=.25) next(true); else if(time<=0){ time=0; next(false); } }
  else { phaseT+=real; if(phaseT>1.5){ const k=layout+1; fresh(k); buildT=clock; } } }
const back1=t=>{ t=clamp(t)-1; return t*t*(2.4*t+1.4)+1; };

/* ------------------------------------------------------------ one finger: pull back, let go */
const pad=document.createElement('div'); pad.style.cssText='position:absolute;inset:0;touch-action:none;pointer-events:none;user-select:none;-webkit-user-select:none'; host.appendChild(pad); let pid=null, ox=0, oy=0;
pad.addEventListener('pointerdown',e=>{ if(mode!=='play'||phase!=='run'||pid!==null) return; pid=e.pointerId; try{ pad.setPointerCapture(pid); }catch(_){} const q=WK.local(pad,e); ox=q.x; oy=q.y; aim.on=true; aim.tp=0; aim.pw=0; aim.ty=0; e.preventDefault(); });
pad.addEventListener('pointermove',e=>{ if(e.pointerId!==pid) return; const q=WK.local(pad,e); aim.tp=clamp((q.y-oy)/150); aim.ty=clamp((q.x-ox)/300,-.42,.42); });
const padUp=e=>{ if(e.pointerId!==pid) return; pid=null; if(aim.on) release(); }; pad.addEventListener('pointerup',padUp); pad.addEventListener('pointercancel',padUp);

/* ------------------------------------------------------------ loop + contract */
let W=0,H=0,raf=0,last=0,running=false,dead=false;
function resize(){ const w=host.clientWidth,h=host.clientHeight; if(!w||!h||w===W&&h===H) return; W=w; H=h; renderer.setPixelRatio(min(window.devicePixelRatio||1,2)); renderer.setSize(w,h,false); cam.aspect=w/h; cam.updateProjectionMatrix(); const u=h*renderer.getPixelRatio(); glow.m.uniforms.uH.value=dust.m.uniforms.uH.value=scene.userData.motes.uniforms.uH.value=u; camera(1/60,true); renderer.render(scene,cam); }
function frame(now){ if(!running) return; raf=requestAnimationFrame(frame); let dt=clamp((now-last)/1000||0,0,.05); last=now; if(mode!=='pause') step(dt); renderer.render(scene,cam); }
const api={ resize,
  setMode(m){ if(m===mode) return; const was=mode; mode=m; pad.style.pointerEvents=m==='play'?'auto':'none'; if(m==='play'&&was==='attract'){ fresh(0); buildT=clock; } if(m!=='pause') aim.on=false; },
  start(){ if(running||dead) return; running=true; last=performance.now(); raf=requestAnimationFrame(frame); },
  stop(){ running=false; cancelAnimationFrame(raf); },
  restart(){ fresh(0); buildT=clock; },
  snapshot(){ renderer.render(scene,cam); return cv.toDataURL('image/jpeg',.8); },
  setSound(){},
  destroy(){ if(dead) return; dead=true; api.stop(); clearTargets(); trash.forEach(x=>{ try{ x.dispose&&x.dispose(); }catch(_){} }); sun.shadow.map&&sun.shadow.map.dispose(); renderer.dispose(); renderer.forceContextLoss(); cv.remove(); ui.remove(); pad.remove(); },
  get _debug(){ return {phase,mode,layout,time,tDown,total:targets.length,shots,info:renderer.info.render,bodies:bodies.length,left:targets.filter(t=>!t.down).map(t=>t.kind+' '+pick(t).toArray().map(n=>n.toFixed(1)).join(',')).join('; ')}; } };
W=H=0; fresh(0); buildT=clock; resize();
setTimeout(()=>ev('ready'),0);
return api;
}});
})();
