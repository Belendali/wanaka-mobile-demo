/* WK.dungeon: the stone-crypt kit used by dark.js.
   const kit = WK.dungeon(THREE)   (memoised). Everything is built in code: geometry, textures, light, HUD. */
(()=>{
const WK=window.WK; let memo=null;
WK.dungeon=THREE=>memo||(memo=make(THREE));

function make(THREE){
const TAU=Math.PI*2, clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
const smooth=(a,b,x)=>{ x=clamp((x-a)/(b-a),0,1); return x*x*(3-2*x); };
const angTo=(a,b)=>{ let d=(b-a)%TAU; if(d>Math.PI)d-=TAU; if(d<-Math.PI)d+=TAU; return d; };
const rng=s=>()=>{ s|=0; s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
const cc={}; const C=h=>cc[h]||(cc[h]=new THREE.Color(h));
const _e=new THREE.Euler(),_q=new THREE.Quaternion(),_p=new THREE.Vector3(),_s=new THREE.Vector3();
const T=(x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>new THREE.Matrix4().compose(_p.set(x,y,z),_q.setFromEuler(_e.set(rx,ry,rz)),_s.set(sx,sy,sz));

/* ---------- geometry accumulator: position, normal, aCol (linear rgb), aE (self light) ---------- */
class Geo{
  constructor(){ this.p=[]; this.n=[]; this.c=[]; this.e=[]; }
  get tris(){ return this.p.length/9; }
  tri(a,b,c,col,e=0,n){
    if(!n){ const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
      n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx]; const l=Math.hypot(n[0],n[1],n[2])||1; n=[n[0]/l,n[1]/l,n[2]/l]; }
    this.p.push(...a,...b,...c); this.n.push(...n,...n,...n); for(let i=0;i<3;i++){ this.c.push(col.r,col.g,col.b); this.e.push(e); }
  }
  quad(a,b,c,d,col,e=0){ this.tri(a,b,c,col,e); this.tri(a,c,d,col,e); }
  /* convex part around `o`: orientation fixed automatically */
  face(pts,o,col,m,e=0){
    const [a,b,c]=pts, u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    let k=0; for(const q of pts) k+=n[0]*(q[0]-o[0])+n[1]*(q[1]-o[1])+n[2]*(q[2]-o[2]);
    let ps=k<0?pts.slice().reverse():pts;
    if(m) ps=ps.map(q=>{ _p.set(q[0],q[1],q[2]).applyMatrix4(m); return [_p.x,_p.y,_p.z]; });
    for(let i=1;i<ps.length-1;i++) this.tri(ps[0],ps[i],ps[i+1],col,e);
  }
  cbox(m,w,h,d,b,col,o={}){ // chamfered box, 44 tris
    const hx=w/2,hy=h/2,hz=d/2,O=[0,0,0]; b=Math.min(b,hx*.95,hy*.95,hz*.95);
    const P=(x,y,z,a)=>a===0?[x*hx,y*(hy-b),z*(hz-b)]:a===1?[x*(hx-b),y*hy,z*(hz-b)]:[x*(hx-b),y*(hy-b),z*hz];
    const S=[-1,1], bev=o.edge||col, e=o.e||0;
    for(const s of S){ this.face([P(s,-1,-1,0),P(s,1,-1,0),P(s,1,1,0),P(s,-1,1,0)],O,col,m,e); this.face([P(-1,s,-1,1),P(1,s,-1,1),P(1,s,1,1),P(-1,s,1,1)],O,o.top&&s>0?o.top:col,m,e); this.face([P(-1,-1,s,2),P(1,-1,s,2),P(1,1,s,2),P(-1,1,s,2)],O,col,m,e); }
    for(const s of S) for(const t of S){ this.face([P(s,t,-1,0),P(s,t,1,0),P(s,t,1,1),P(s,t,-1,1)],O,bev,m,e); this.face([P(s,-1,t,0),P(s,1,t,0),P(s,1,t,2),P(s,-1,t,2)],O,bev,m,e); this.face([P(-1,s,t,1),P(1,s,t,1),P(1,s,t,2),P(-1,s,t,2)],O,bev,m,e); }
    for(const x of S) for(const y of S) for(const z of S) this.face([P(x,y,z,0),P(x,y,z,1),P(x,y,z,2)],O,bev,m,e);
    return this;
  }
  add(geo,m,col,o={}){
    const g=geo.index?geo.toNonIndexed():geo, P=g.attributes.position, N=g.attributes.normal, nm=m?new THREE.Matrix3().getNormalMatrix(m):null;
    const v=new THREE.Vector3(), n=new THREE.Vector3(), vs=[], ns=[], e=o.e||0, jit=o.jit||0;
    const H=(x,y,z)=>{ const s=Math.sin(x*127.1+y*311.7+z*74.7+(o.seed||0)*13.37)*43758.5453; return s-Math.floor(s); };
    for(let i=0;i<P.count;i++){ v.fromBufferAttribute(P,i);
      if(jit){ const a=Math.round(v.x*500)/500,b=Math.round(v.y*500)/500,c=Math.round(v.z*500)/500; v.x+=(H(a,b,c)-.5)*jit; v.y+=(H(b,c,a+3)-.5)*jit; v.z+=(H(c,a,b+7)-.5)*jit; }
      const k=o.shade?o.shade(v.x,v.y,v.z):1; if(m) v.applyMatrix4(m); n.fromBufferAttribute(N,i); if(nm) n.applyMatrix3(nm).normalize();
      vs.push([v.x,v.y,v.z,k]); ns.push([n.x,n.y,n.z]); }
    const flip=m&&m.determinant()<0;
    for(let i=0;i<vs.length;i+=3){ const a=vs[i],b=vs[flip?i+2:i+1],c=vs[flip?i+1:i+2], cl=typeof col==='function'?col(a,b,c):col;
      let fn=null; if(o.flat||jit){ const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],wx=c[0]-a[0],wy=c[1]-a[1],wz=c[2]-a[2]; fn=[uy*wz-uz*wy,uz*wx-ux*wz,ux*wy-uy*wx]; const l=Math.hypot(...fn); if(l<1e-9) continue; fn=fn.map(q=>q/l); }
      [[a,ns[i]],[b,ns[flip?i+2:i+1]],[c,ns[flip?i+1:i+2]]].forEach(([q,nn])=>{ this.p.push(q[0],q[1],q[2]); this.n.push(...(fn||nn)); this.c.push(cl.r*q[3],cl.g*q[3],cl.b*q[3]); this.e.push(e); }); }
    return this;
  }
  merge(o,m){ const v=new THREE.Vector3(), nm=m?new THREE.Matrix3().getNormalMatrix(m):null; for(let i=0;i<o.p.length;i+=3){ v.set(o.p[i],o.p[i+1],o.p[i+2]); if(m)v.applyMatrix4(m); this.p.push(v.x,v.y,v.z); v.set(o.n[i],o.n[i+1],o.n[i+2]); if(nm)v.applyMatrix3(nm).normalize(); this.n.push(v.x,v.y,v.z); } for(const q of o.c)this.c.push(q); for(const q of o.e)this.e.push(q); return this; }
  chunks(size){ const M={}; for(let i=0;i<this.p.length;i+=9){ const p=this.p,k=Math.floor((p[i]+p[i+3]+p[i+6])/3/size)+','+Math.floor((p[i+2]+p[i+5]+p[i+8])/3/size), g=M[k]||(M[k]=new Geo()); for(let q=0;q<9;q++){ g.p.push(p[i+q]); g.n.push(this.n[i+q]); g.c.push(this.c[i+q]); } const e=i/3; g.e.push(this.e[e],this.e[e+1],this.e[e+2]); } return Object.values(M); }
  build(){ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3)); g.setAttribute('aCol',new THREE.Float32BufferAttribute(this.c,3)); g.setAttribute('aE',new THREE.Float32BufferAttribute(this.e,1)); g.computeBoundingSphere(); return g; }
}
const U={ // shared unit shapes
  sph:new THREE.SphereGeometry(1,16,11), sphL:new THREE.SphereGeometry(1,10,7), ico:new THREE.IcosahedronGeometry(1,0), ico1:new THREE.IcosahedronGeometry(1,1),
  cyl:(a,b,h,n=10,o=false)=>new THREE.CylinderGeometry(a,b,h,n,1,o), cap:(r,l,s=10)=>new THREE.CapsuleGeometry(r,l,4,s), cone:(r,h,n=8)=>new THREE.ConeGeometry(r,h,n),
  lathe:(pts,n=16)=>new THREE.LatheGeometry(pts.map(q=>new THREE.Vector2(q[0],q[1])),n), torus:(r,t,a=TAU,n=14)=>new THREE.TorusGeometry(r,t,6,n,a)
};
const vary=(col,r,a=.14,h=.05)=>{ const k=1+(r()-.5)*2*a, w=(r()-.5)*2*h; return {r:col.r*k*(1+w),g:col.g*k,b:col.b*k*(1-w)}; };
const mulC=(c,k)=>({r:c.r*k,g:c.g*k,b:c.b*k});

/* ---------- textures ---------- */
let grainTex=null;
function grain(){ if(grainTex) return grainTex; const N=256, h=new Float32Array(N*N), r=rng(7), lat={};
  const L=f=>lat[f]||(lat[f]=Float32Array.from({length:f*f},()=>r()));
  for(const [f,a] of [[6,.42],[13,.28],[29,.18],[61,.1],[120,.07]]){ const g=L(f); for(let y=0;y<N;y++) for(let x=0;x<N;x++){ const fx=x/N*f,fy=y/N*f,ix=fx|0,iy=fy|0; let tx=fx-ix,ty=fy-iy; tx=tx*tx*(3-2*tx); ty=ty*ty*(3-2*ty); const q=(X,Y)=>g[(Y%f)*f+X%f]; h[y*N+x]+=a*lerp(lerp(q(ix,iy),q(ix+1,iy),tx),lerp(q(ix,iy+1),q(ix+1,iy+1),tx),ty); } }
  for(let k=0;k<60;k++){ const cx=r()*N,cy=r()*N,R=1.5+r()*3.5,d=.12+r()*.2; for(let y=-6;y<=6;y++)for(let x=-6;x<=6;x++){ const q=Math.hypot(x,y); if(q<R) h[((cy+y+N|0)%N)*N+((cx+x+N|0)%N)]-=d*(1-q/R); } }
  for(let k=0;k<9;k++){ let x=r()*N,y=r()*N,a=r()*TAU; for(let i=0;i<60;i++){ x+=Math.cos(a); y+=Math.sin(a); a+=(r()-.5)*.7; h[((y+N*4|0)%N)*N+((x+N*4|0)%N)]-=.22; } }
  const d=new Uint8Array(N*N*4); for(let y=0;y<N;y++)for(let x=0;x<N;x++){ const q=(X,Y)=>h[((Y+N)%N)*N+(X+N)%N], i=(y*N+x)*4; d[i]=clamp(128+(q(x-1,y)-q(x+1,y))*420,0,255); d[i+1]=clamp(128+(q(x,y-1)-q(x,y+1))*420,0,255); d[i+2]=clamp(h[y*N+x]*255,0,255); d[i+3]=255; }
  const t=new THREE.DataTexture(d,N,N,THREE.RGBAFormat); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.magFilter=THREE.LinearFilter; t.minFilter=THREE.LinearMipmapLinearFilter; t.generateMipmaps=true; t.anisotropy=4; t.needsUpdate=true; return grainTex=t; }

/* ---------- one light model for everything ----------
   torch: one point light with a falling-colour ramp; shadows = spot shadow map (below the flame) x soft 2D march through the wall distance field
   lm: baked light of all fixed flames; dyn: a few small moving lights; rim: cool edge on characters */
const VERT=`
#include <common>
#include <shadowmap_pars_vertex>
attribute vec3 aCol; attribute float aE; varying vec3 vW; varying vec3 vN; varying vec3 vC; varying float vE;
void main(){
  vec3 wn=normalize(mat3(modelMatrix)*normal); vec3 transformedNormal=normalize((viewMatrix*vec4(wn,0.)).xyz);
  vec4 worldPosition=modelMatrix*vec4(position,1.); vW=worldPosition.xyz; vN=wn; vC=aCol; vE=aE;
  #include <shadowmap_vertex>
  gl_Position=projectionMatrix*viewMatrix*worldPosition;
}`;
const FRAG=`
#include <common>
#include <packing>
uniform bool receiveShadow;
#include <shadowmap_pars_fragment>
varying vec3 vW; varying vec3 vN; varying vec3 vC; varying float vE;
uniform vec3 uTorch,uTorchC,uAmbS,uAmbG,uMoon,uRimC,uTint; uniform float uR,uFlick,uRim,uSpec,uFlash,uTintK,uLMK,uKnee,uEm; uniform sampler2D uSDF,uLM,uGrain; uniform vec2 uInv;
uniform vec4 uDyn[ND]; uniform vec3 uDynC[ND];
float sdf(vec2 p){ return texture2D(uSDF,p*uInv).r*4.; }
float occl(vec2 p,vec2 l,float t){ vec2 d=l-p; float L=length(d); d/=max(L,.001); float r=1.;
  for(int i=0;i<10;i++){ if(t>=L-.12) break; float h=sdf(p+d*t); r=min(r,h/(.17*min(t,L-t)+.03)); t+=max(h*.9,.2); }
  return smoothstep(0.,1.,clamp(r,0.,1.)); }
void main(){
  vec3 N=normalize(vN), V=normalize(cameraPosition-vW), alb=vC;
  #ifdef STONE
    vec3 an=abs(N); vec2 guv=an.y>.6?vW.xz:(an.x>an.z?vW.zy:vW.xy);
    vec3 g1=texture2D(uGrain,guv*.17).rgb, g2=texture2D(uGrain,guv*.56+.37).rgb;
    alb*=.5+.95*(g1.b*.5+g2.b*.5);
    vec2 gr=((g1.rg-.5)*1.1+(g2.rg-.5)*.9); vec3 bn=an.y>.6?vec3(gr.x,0.,gr.y):(an.x>an.z?vec3(0.,gr.y,gr.x):vec3(gr.x,gr.y,0.));
    N=normalize(N+bn*.85);
  #endif
  alb=mix(alb,uTint*dot(alb,vec3(.4,.4,.2))*2.2,uTintK);
  vec3 L=uTorch-vW; float d=length(L); L/=d;
  float ndl=dot(N,L), dif=clamp((ndl+WRAP)/(1.+WRAP),0.,1.), x=clamp(1.-d*d/(uR*uR),0.,1.), att=x*x/(1.+uKnee*d*d)*(.42+.58*smoothstep(.2,1.9,d));
  float sh=1.;
  #if defined(USE_SHADOWMAP) && NUM_SPOT_LIGHT_SHADOWS > 0
    if(receiveShadow && vSpotLightCoord[0].w>0.) sh=getShadow(spotShadowMap[0],spotLightShadows[0].shadowMapSize,spotLightShadows[0].shadowBias,spotLightShadows[0].shadowRadius,vSpotLightCoord[0]);
  #endif
  float oc=att>.001?occl(vW.xz+vN.xz*.34,uTorch.xz,(vN.y>.5&&vW.y>.3)?1.15:.1):0.;
  vec3 tc=mix(uTorchC,uTorchC*vec3(1.02,.6,.33),smoothstep(.12,.8,d/uR));
  vec3 lit=tc*(dif*att*oc*mix(.1,1.,sh));
  float sp=0.;
  if(uSpec>0.){ vec3 Hh=normalize(L+V); sp=pow(max(dot(N,Hh),0.),18.)*att*oc*uSpec; }
  vec3 lm=texture2D(uLM,(vW.xz+vN.xz*.75)*uInv).rgb; lm*=lm; lm*=uLMK*uFlick*(1.-.7*smoothstep(1.6,4.2,vW.y))*(.62+.38*abs(N.y)+.15*N.y);
  lit+=lm;
  for(int i=0;i<ND;i++){ vec3 l=uDyn[i].xyz-vW; float R=uDyn[i].w, q=clamp(1.-dot(l,l)/(R*R+.0001),0.,1.); lit+=uDynC[i]*(q*q*(max(dot(N,normalize(l)),0.)*.75+.25)); }
  vec3 amb=mix(uAmbG,uAmbS,N.y*.5+.5)+uMoon*max(dot(N,normalize(vec3(-.62,.62,.2))),0.);
  float ao=vW.y<.6?mix(.32+.68*smoothstep(-.1,1.1,sdf(vW.xz)),1.,smoothstep(.05,.6,vW.y)):1.;
  vec3 col=alb*(lit*mix(ao,1.,.35)+amb*ao);
  col+=sp*tc*.9;
  float f=pow(1.-max(dot(N,V),0.),2.4);
  float rk=uRim*f*(vE<0.?.22:1.); col+=uRimC*(rk*(.35+.65*smoothstep(-.3,.8,N.y)))+alb*tc*(rk*att*oc*.55);
  col+=vC*(max(vE,0.)*uEm*3.2);
  col=mix(col,vec3(1.,.9,.75)*1.4,uFlash);
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
function world(o={}){
  const nd=o.nd||3, white=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1); white.needsUpdate=true;
  const black=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1); black.needsUpdate=true;
  const u={ uTorch:{value:new THREE.Vector3(0,2,0)}, uTorchC:{value:new THREE.Vector3(1,.8,.5)}, uR:{value:8}, uKnee:{value:.1}, uFlick:{value:1}, uLMK:{value:2.2}, uEm:{value:1},
    uAmbS:{value:new THREE.Vector3(.10,.115,.16)}, uAmbG:{value:new THREE.Vector3(.05,.045,.05)}, uMoon:{value:new THREE.Vector3(.05,.065,.11)},
    uSDF:{value:white}, uLM:{value:black}, uGrain:{value:grain()}, uInv:{value:new THREE.Vector2(1,1)},
    uDyn:{value:Array.from({length:nd},()=>new THREE.Vector4(0,0,0,.001))}, uDynC:{value:Array.from({length:nd},()=>new THREE.Vector3())} };
  const mats=[];
  const mat=(p={})=>{ const m=new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:FRAG,lights:true,
      defines:Object.assign({ND:nd,WRAP:(p.wrap===undefined?.18:p.wrap).toFixed(3)},p.stone?{STONE:1}:{}),
      uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.lights,{uRim:{value:p.rim||0},uRimC:{value:new THREE.Color(p.rimC||'#5a7dc8')},uSpec:{value:p.spec||0},uFlash:{value:0},uTint:{value:new THREE.Color(1,1,1)},uTintK:{value:0}}])});
    for(const k in u) m.uniforms[k]=u[k]; mats.push(m); return m; };
  return {u,nd,mat,dispose(){ mats.forEach(m=>m.dispose()); white.dispose(); black.dispose(); if(u.uSDF.value!==white)u.uSDF.value.dispose(); if(u.uLM.value!==black)u.uLM.value.dispose(); }};
}
/* the spot only feeds the shadow map; shading is done in FRAG */
function torchSpot(scene,o={}){ const s=new THREE.SpotLight(0xffffff,.0001,0,o.angle||1.3,0,0); s.castShadow=true; s.shadow.mapSize.set(1024,1024); s.shadow.camera.near=.35; s.shadow.camera.far=o.far||16; s.shadow.bias=o.bias||-.004; s.shadow.normalBias=.03; s.shadow.radius=o.radius||2.2; scene.add(s,s.target); s.at=(x,y,z)=>{ s.position.set(x,y,z); s.target.position.set(x,0,z+.0001); s.target.updateMatrixWorld(); s.updateMatrixWorld(); }; return s; }

/* ---------- grid level ---------- */
function grid(map,cell,o={}){
  const H=map.length, W=Math.max(...map.map(r=>r.length)), SX=W*cell, SZ=H*cell;
  const ch=(c,r)=>r<0||c<0||r>=H||c>=W?'#':(map[r][c]||'#'), wall=(c,r)=>ch(c,r)==='#', floor=(c,r)=>!wall(c,r);
  const blockers=[]; // tall light blockers: {x,z,r} or {x,z,w,d}
  const colliders=[];
  const near=[]; for(let r=0;r<H;r++)for(let c=0;c<W;c++) if(wall(c,r)){ let n=false; for(let y=-1;y<2;y++)for(let x=-1;x<2;x++) if(floor(c+x,r+y)&&c+x>=0&&r+y>=0&&c+x<W&&r+y<H) n=true; if(n) near.push([c,r]); }
  const K=o.sdfRes||4, w=SX*K|0, h=SZ*K|0; let sd=null;
  function bake(lights){ // distance field + light map
    sd=new Float32Array(w*h); const f=new Uint8Array(w*h*4);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){ const x=(i+.5)/K,z=(j+.5)/K; let d=4;
      if(wall(x/cell|0,z/cell|0)) d=0; else { for(const [c,r] of near){ const dx=Math.max(c*cell-x,0,x-(c+1)*cell),dz=Math.max(r*cell-z,0,z-(r+1)*cell),q=dx*dx+dz*dz; if(q<d*d) d=Math.sqrt(q); }
        for(const b of blockers){ const q=b.r!==undefined?Math.hypot(x-b.x,z-b.z)-b.r:Math.hypot(Math.max(Math.abs(x-b.x)-b.w/2,0),Math.max(Math.abs(z-b.z)-b.d/2,0)); if(q<d) d=Math.max(0,q); } }
      sd[j*w+i]=d; const k=(j*w+i)*4; f[k]=f[k+1]=f[k+2]=clamp(d/4*255,0,255); f[k+3]=255; }
    const tex=new THREE.DataTexture(f,w,h,THREE.RGBAFormat); tex.magFilter=tex.minFilter=THREE.LinearFilter; tex.needsUpdate=true;
    const q=(x,z)=>{ const i=x*K|0,j=z*K|0; return i<0||j<0||i>=w||j>=h?0:sd[j*w+i]; };
    const R=2,lw=SX*R|0,lh=SZ*R|0,acc=new Float32Array(lw*lh*3);
    for(const l of lights){ const i0=Math.max(0,(l.x-l.r)*R|0),i1=Math.min(lw-1,(l.x+l.r)*R|0),j0=Math.max(0,(l.z-l.r)*R|0),j1=Math.min(lh-1,(l.z+l.r)*R|0);
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){ const x=(i+.5)/R,z=(j+.5)/R,dx=l.x-x,dz=l.z-z,d=Math.hypot(dx,dz); if(d>l.r) continue;
        let v=1,t=.25; for(let s=0;s<14&&t<d-.2;s++){ const hh=q(x+dx/d*t,z+dz/d*t); v=Math.min(v,hh/(.22*Math.min(t,d-t)+.05)); t+=Math.max(hh,.2); } v=clamp(v,0,1);
        const y=l.y||1.2, d2=(d*d+y*y*.4)/(l.r*l.r); const a=Math.max(0,1-d2); const k=(j*lw+i)*3, s=a*a/(1+d*d*(l.k||.12))*v*(l.i||1); acc[k]+=l.col.r*s; acc[k+1]+=l.col.g*s; acc[k+2]+=l.col.b*s; } }
    // bleed one step into the walls so wall faces are lit
    const lm=new Uint8Array(lw*lh*4); for(let i=0;i<lw*lh;i++){ for(let k=0;k<3;k++) lm[i*4+k]=clamp(Math.sqrt(acc[i*3+k])*255,0,255); lm[i*4+3]=255; }
    const lt=new THREE.DataTexture(lm,lw,lh,THREE.RGBAFormat); lt.magFilter=lt.minFilter=THREE.LinearFilter; lt.needsUpdate=true;
    return {sdf:tex,lm:lt};
  }
  const dist=(x,z)=>{ const i=x*K|0,j=z*K|0; return i<0||j<0||i>=w||j>=h?0:sd[j*w+i]; };
  const los=(x0,z0,x1,z1,pad=.12)=>{ const dx=x1-x0,dz=z1-z0,d=Math.hypot(dx,dz)||1; let t=0; while(t<d){ const q=dist(x0+dx/d*t,z0+dz/d*t); if(q<pad&&t>.05) return false; t+=Math.max(q*.9,.2); } return true; };
  /* circle vs walls + colliders; moves p in place, returns contact normal or null */
  const collide=(p,r,opt)=>{ let hit=null;
    for(let pass=0;pass<2;pass++){
      const c0=Math.floor((p.x-r)/cell),c1=Math.floor((p.x+r)/cell),r0=Math.floor((p.z-r)/cell),r1=Math.floor((p.z+r)/cell);
      for(let rr=r0;rr<=r1;rr++)for(let c=c0;c<=c1;c++) if(wall(c,rr)){ const h=boxPush(p,r,(c+.5)*cell,(rr+.5)*cell,cell/2,cell/2); if(h) hit=h; }
      for(const b of colliders){ if(b.off||(opt&&opt.skip&&opt.skip(b))) continue; let h; if(b.r!==undefined){ const dx=p.x-b.x,dz=p.z-b.z,d=Math.hypot(dx,dz),m=r+b.r; if(d<m){ const nx=d>1e-4?dx/d:1,nz=d>1e-4?dz/d:0; p.x=b.x+nx*m; p.z=b.z+nz*m; h={x:nx,z:nz,b}; } } else { h=boxPush(p,r,b.x,b.z,b.w/2,b.d/2); if(h) h.b=b; } if(h) hit=h; }
    }
    return hit; };
  /* nav: 0.5 u cells */
  const NR=2,nw=SX*NR|0,nh=SZ*NR|0; let nav=null;
  const buildNav=(rad=.42)=>{ nav=new Uint8Array(nw*nh); const p={}; for(let j=0;j<nh;j++)for(let i=0;i<nw;i++){ p.x=(i+.5)/NR; p.z=(j+.5)/NR; const x=p.x,z=p.z; let bad=wall(x/cell|0,z/cell|0)||!!collide(p,rad); if(bad&&Math.hypot(p.x-x,p.z-z)<.08&&!wall(x/cell|0,z/cell|0)) bad=false; nav[j*nw+i]=bad?1:0; } };
  const free=(x,z)=>{ const i=x*NR|0,j=z*NR|0; return i>=0&&j>=0&&i<nw&&j<nh&&!nav[j*nw+i]; };
  const snap=(x,z)=>{ const ci=x*NR|0,cj=z*NR|0; for(let R=0;R<10;R++) for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){ if(Math.max(Math.abs(i),Math.abs(j))!==R) continue; const a=ci+i,b=cj+j; if(a>=0&&b>=0&&a<nw&&b<nh&&!nav[b*nw+a]) return b*nw+a; } return -1; };
  const gS=new Float32Array(nw*nh),from=new Int32Array(nw*nh),stamp=new Int32Array(nw*nh); let st=0;
  const path=(x0,z0,x1,z1,cost)=>{ const s=snap(x0,z0),e=snap(x1,z1); if(s<0||e<0) return null; st++; const ex=e%nw,ey=e/nw|0, heap=[],push=(n,f)=>{ heap.push([f,n]); let i=heap.length-1; while(i){ const q=(i-1)>>1; if(heap[q][0]<=heap[i][0]) break; [heap[q],heap[i]]=[heap[i],heap[q]]; i=q; } },
      pop=()=>{ const t=heap[0],l=heap.pop(); if(heap.length){ heap[0]=l; let i=0; for(;;){ let a=i*2+1; if(a>=heap.length) break; if(a+1<heap.length&&heap[a+1][0]<heap[a][0]) a++; if(heap[i][0]<=heap[a][0]) break; [heap[i],heap[a]]=[heap[a],heap[i]]; i=a; } } return t[1]; };
    gS[s]=0; from[s]=-1; stamp[s]=st; push(s,0); let n, guard=0;
    while(heap.length&&guard++<14000){ n=pop(); if(n===e) break; const cx=n%nw,cy=n/nw|0;
      for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){ if(!i&&!j) continue; const a=cx+i,b=cy+j; if(a<0||b<0||a>=nw||b>=nh) continue; const k=b*nw+a; if(nav[k]) continue; if(i&&j&&(nav[cy*nw+a]||nav[b*nw+cx])) continue;
        const x=(a+.5)/NR,z=(b+.5)/NR, g=gS[n]+(i&&j?.707:.5)+(cost?cost(x,z):0); if(stamp[k]!==st||g<gS[k]-1e-5){ stamp[k]=st; gS[k]=g; from[k]=n; push(k,g+Math.hypot(a-ex,b-ey)/NR); } } }
    if(n!==e) return null; const out=[]; for(let k=e;k>=0;k=from[k]) out.push({x:(k%nw+.5)/NR,z:((k/nw|0)+.5)/NR}); return out.reverse(); };
  const clear=(a,b)=>{ const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),n=Math.ceil(d/.22); for(let i=1;i<=n;i++) if(!free(a.x+dx*i/n,a.z+dz*i/n)) return false; return true; };
  return {W,H,SX,SZ,cell,ch,wall,floor,near,blockers,colliders,bake,dist,los,collide,buildNav,free,path,clear};
}
function boxPush(p,r,x,z,hw,hd){ const dx=p.x-x,dz=p.z-z, qx=clamp(dx,-hw,hw),qz=clamp(dz,-hd,hd), ex=dx-qx,ez=dz-qz,d2=ex*ex+ez*ez; if(d2>=r*r) return null;
  if(d2>1e-8){ const d=Math.sqrt(d2); p.x=x+qx+ex/d*r; p.z=z+qz+ez/d*r; return {x:ex/d,z:ez/d}; }
  const px=hw-Math.abs(dx),pz=hd-Math.abs(dz); if(px<pz){ const s=dx<0?-1:1; p.x=x+s*(hw+r); return {x:s,z:0}; } const s=dz<0?-1:1; p.z=z+s*(hd+r); return {x:0,z:s}; }

/* ---------- flagstones: jittered voronoi tiles with a bevel, some cracked, some sunken ---------- */
function flagstones(gd,G,o={}){
  const r=rng(o.seed||5), s=o.size||1.35, pts=[], nx=Math.ceil(gd.SX/s)+2, nz=Math.ceil(gd.SZ/s)+2, idx=(i,j)=>pts[(j+1)*(nx+2)+i+1];
  for(let j=-1;j<=nz;j++)for(let i=-1;i<=nx;i++) pts.push([(i+.5+(j&1?.5:0)+(r()-.5)*.86)*s,(j+.5+(r()-.5)*.86)*s]);
  const pal=(o.colors||['#8a7a68','#7d7063','#94836c','#736a62','#86786c']).map(C), cut=(poly,nx,nz,d)=>{ const out=[]; for(let i=0;i<poly.length;i++){ const a=poly[i],b=poly[(i+1)%poly.length],da=a[0]*nx+a[1]*nz-d,db=b[0]*nx+b[1]*nz-d; if(da<=0) out.push(a); if((da<0&&db>0)||(da>0&&db<0)){ const t=da/(da-db); out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]); } } return out; };
  const inset=(poly,k)=>{ let out=poly; const n=poly.length; for(let i=0;i<n;i++){ const a=poly[i],b=poly[(i+1)%n],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz); if(l<1e-4) continue; const ox=dz/l,oz=-dx/l; out=cut(out,ox,oz,a[0]*ox+a[1]*oz-k); if(out.length<3) return null; } return out; };
  const tile=(poly,gap,col,y,tx,tz)=>{ const a=inset(poly,gap); if(!a) return; const bv=.035+r()*.04,b=inset(poly,gap+bv); if(!b||b.length<3){ for(let i=1;i<a.length-1;i++) G.tri([a[0][0],y,a[0][1]],[a[i+1][0],y,a[i+1][1]],[a[i][0],y,a[i][1]],col); return; } let cx=0,cz=0; for(const q of b){ cx+=q[0]; cz+=q[1]; } cx/=b.length; cz/=b.length;
    const top=q=>[q[0],y+(q[0]-cx)*tx+(q[1]-cz)*tz,q[1]], bev=mulC(col,1.12);
    for(let i=1;i<b.length-1;i++) G.tri(top(b[0]),top(b[i+1]),top(b[i]),col);
    // bevel: closest outer vertex by order
    if(a.length===b.length) for(let i=0;i<a.length;i++){ const j=(i+1)%a.length, A=[a[i][0],y-.07,a[i][1]],B=[a[j][0],y-.07,a[j][1]]; G.quad(A,top(b[i]),top(b[j]),B,bev); }
    else { const near=q=>b.reduce((m,p)=>{ const d=(p[0]-q[0])**2+(p[1]-q[1])**2; return d<m[0]?[d,p]:m; },[1e9,null])[1]; for(let i=0;i<a.length;i++){ const j=(i+1)%a.length,p=near(a[i]),q=near(a[j]); G.tri([a[i][0],y-.07,a[i][1]],top(p),[a[j][0],y-.07,a[j][1]],bev); if(p!==q) G.tri(top(p),top(q),[a[j][0],y-.07,a[j][1]],bev); } } };
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){ const c=idx(i,j), cx=c[0]/gd.cell,cz=c[1]/gd.cell; let ok=false; for(const [ox,oz] of [[0,0],[.35,0],[-.35,0],[0,.35],[0,-.35]]) if(gd.floor(Math.floor(cx+ox),Math.floor(cz+oz))) ok=true; if(!ok) continue;
    let poly=[[c[0]-3,c[1]-3],[c[0]+3,c[1]-3],[c[0]+3,c[1]+3],[c[0]-3,c[1]+3]];
    for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++){ if(!a&&!b) continue; const q=idx(clamp(i+a,-1,nx),clamp(j+b,-1,nz)); if(!q||q===c) continue; const dx=q[0]-c[0],dz=q[1]-c[1]; poly=cut(poly,dx,dz,(q[0]+c[0])/2*dx+(q[1]+c[1])/2*dz); if(poly.length<3) break; }
    if(poly.length<3) continue;
    const base=pal[r()*pal.length|0], col=vary(base,r,.16,.04), sunk=r()<.05, y=sunk?-.06:r()*.045, tilt=.03;
    let parts=[poly]; if(r()<(o.crack===undefined?.2:o.crack)){ const a=r()*TAU,n=[Math.cos(a),Math.sin(a)],d=c[0]*n[0]+c[1]*n[1]+(r()-.5)*.3; parts=[cut(poly,n[0],n[1],d),cut(poly,-n[0],-n[1],-d)].filter(p=>p.length>2); }
    for(const p of parts) tile(p,parts.length>1?.009:.012+r()*.012,parts.length>1?vary(col,r,.06,.02):col,y+(parts.length>1?(r()-.5)*.03:0),(r()-.5)*tilt*2,(r()-.5)*tilt*2); }
}
/* ---------- walls: dark core boxes + courses of bevelled bricks on the faces the camera sees ---------- */
function walls(gd,o={}){
  const G=o.G||new Geo(), core=o.core||new Geo(), r=rng(o.seed||9), cell=gd.cell, pal=(o.colors||['#7a6c60','#6c6259','#857463','#62594f']).map(C), dark=C(o.dark||'#2a2522'), tall=o.tall||3.1;
  const F=gd.floor, inn=(c,q)=>c>=0&&q>=0&&c<gd.W&&q<gd.H;
  const height=(c,q)=>{ if(o.height){ const h=o.height(c,q); if(h!==undefined) return h; } const f=(a,b)=>inn(a,b)&&F(a,b); if(f(c,q-1)) return .62; if(f(c-1,q)||f(c-1,q-1)) return f(c,q+1)?2.2:.95; if(f(c,q-2)) return 2.4; return tall; };
  const slab=(m,w,h,d,b,col)=>{ const x=w/2,z=d/2,O=[0,h/2,0],t=[[-x+b,h,-z+b],[x-b,h,-z+b],[x-b,h,z-b],[-x+b,h,z-b]],e=[[-x,h-b,-z],[x,h-b,-z],[x,h-b,z],[-x,h-b,z]],g=[[-x,0,-z],[x,0,-z],[x,0,z],[-x,0,z]]; G.face(t,O,col,m); for(let i=0;i<4;i++){ const j=(i+1)%4; G.face([e[i],e[j],t[j],t[i]],O,mulC(col,1.12),m); if(i===1||i===2) G.face([g[i],g[j],e[j],e[i]],O,col,m); } };
  const hs={}, key=(c,q)=>c+','+q; const list=[]; for(let q=-1;q<=gd.H;q++)for(let c=-1;c<=gd.W;c++){ if(F(c,q)&&inn(c,q)) continue; let n=false; for(let y=-2;y<3;y++)for(let x=-2;x<3;x++) if(inn(c+x,q+y)&&F(c+x,q+y)) n=true; if(!n||(o.skip&&o.skip(c,q))) continue; const h=height(c,q); hs[key(c,q)]=h; list.push([c,q,h]); }
  for(const [c,q,h] of list){ const x0=c*cell,z0=q*cell,x1=x0+cell,z1=z0+cell;
    // core
    const k=.04,y=h-.1, dk=mulC(dark,.8); core.quad([x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0],dk); const side=(nx,nz)=>{ const nh=hs[key(c+nx,q+nz)]||0; if(nh>=h) return; if(nz===1) core.quad([x0,-.1,z1-k],[x1,-.1,z1-k],[x1,y,z1-k],[x0,y,z1-k],dk); if(nx===1) core.quad([x1-k,-.1,z1],[x1-k,-.1,z0],[x1-k,y,z0],[x1-k,y,z1],dk); if(nz===-1) core.quad([x1,-.1,z0],[x0,-.1,z0],[x0,y,z0],[x1,y,z0],dk); if(nx===-1) core.quad([x0,-.1,z0],[x0,-.1,z1],[x0,y,z1],[x0,y,z0],dk); };
    side(0,1); side(1,0); side(0,-1); side(-1,0);
    // caps
    const n=2, st=cell/n; for(let j=0;j<n;j++)for(let i=0;i<n;i++){ const jag=h<1.3?(r()<.14?-.22:(r()-.4)*.26):(r()-.5)*.18, hh=.55, cx=x0+(i+.5)*st, cz=z0+(j+.5)*st; slab(T(cx,h+jag-hh,cz,(r()-.5)*.05,(r()-.5)*.1,(r()-.5)*.05),st*(.96+r()*.07),hh,st*(.96+r()*.07),.07,vary(mulC(pal[r()*pal.length|0],h>2?.6:.85),r,.14,.03)); } }
  // brick faces
  const course=(ax,fix,a0,a1,h0,h,nrm)=>{ let y=h0, k=0; while(y<h-.12){ const chh=Math.min(.46+r()*.16,h-y); let a=a0-(k++&1?.35+r()*.2:r()*.1); while(a<a1){ const l=.65+r()*.75,b0=Math.max(a,a0),b1=Math.min(a+l,a1); a+=l; if(b1-b0<.14) continue; const pr=r()<.05?-.09:r()*.07, bv=.05, g=.014, col=vary(mulC(pal[r()*pal.length|0],.82+.18*smooth(0,1.4,y)),r,.17,.04), bc=mulC(col,1.1);
        const P=(u,v,d)=>ax==='z'?[u,v,fix+d]:[fix+d,v,-u+0], Q=ax==='z'?P:(u,v,d)=>[fix+d,v,u];
        const u0=b0+g,u1=b1-g,v0=y+g,v1=y+chh-g, f=[Q(u0+bv,v0+bv,pr),Q(u1-bv,v0+bv,pr),Q(u1-bv,v1-bv,pr),Q(u0+bv,v1-bv,pr)], b=[Q(u0,v0,-.05),Q(u1,v0,-.05),Q(u1,v1,-.05),Q(u0,v1,-.05)], O=ax==='z'?[(u0+u1)/2,(v0+v1)/2,fix-1]:[fix-1,(v0+v1)/2,(u0+u1)/2];
        G.face(f,O,col); for(let i=0;i<4;i++){ const j=(i+1)%4; G.face([b[i],b[j],f[j],f[i]],O,bc); } }
      y+=chh; } };
  const inList=(c,q)=>hs[key(c,q)];
  for(let q=-1;q<=gd.H;q++){ let c=-1; while(c<=gd.W){ const h=inList(c,q), nb=inList(c,q+1)||0; if(h&&nb<h-.05){ let c1=c; while(inList(c1+1,q)===h&&(inList(c1+1,q+1)||0)===nb) c1++; course('z',(q+1)*cell,c*cell,(c1+1)*cell,nb>0?nb-.2:-.06,h-.05); c=c1+1; } else c++; } }
  for(let c=-1;c<=gd.W;c++){ let q=-1; while(q<=gd.H){ const h=inList(c,q), nb=inList(c+1,q)||0; if(h&&nb<h-.05){ let q1=q; while(inList(c,q1+1)===h&&(inList(c+1,q1+1)||0)===nb) q1++; course('x',(c+1)*cell,q*cell,(q1+1)*cell,nb>0?nb-.2:-.06,h-.05); q=q1+1; } else q++; } }
  return {G,core,height:(c,q)=>hs[key(c,q)]||0};
}

/* ---------- props (all push into a Geo) ---------- */
const STONE='#8d8071', STONE2='#766c62', BONE='#cdbf9f', IRON='#3a3636', WOOD='#5f3d22';
const prop={
  rock(G,x,y,z,s,r,col){ G.add(U.ico1,T(x,y,z,r()*6,r()*6,r()*6,s*(.8+r()*.5),s*(.6+r()*.4),s*(.8+r()*.5)),vary(C(col||STONE2),r,.2,.05),{jit:.42,seed:r()*99}); },
  rubble(G,x,z,R,n,r,col){ for(let i=0;i<n;i++){ const a=r()*TAU,d=Math.sqrt(r())*R,s=(.08+r()*r()*.34)*(1.2-d/R*.6); prop.rock(G,x+Math.cos(a)*d,s*.32,z+Math.sin(a)*d,s,r,col); } },
  pillar(G,x,z,r,o={}){ const c=C(STONE),h=o.h||3.6,R=o.R||.5; G.cbox(T(x,.16,z,0,.1),R*2.9,.32,R*2.9,.07,vary(c,r,.08)); G.add(U.cyl(R*1.18,R*1.34,.28,8),T(x,.46,z,0,.39),vary(c,r,.1),{flat:true});
    let y=.6; const n=Math.max(1,Math.round((h-1)/.85)); for(let i=0;i<n;i++){ const hh=(h-1)/n, tw=(r()-.5)*.5; G.add(U.cyl(R*(1-.03*i)*.98,R*(1-.03*i),hh*.965,9),T(x+(r()-.5)*.03,y+hh/2,z+(r()-.5)*.03,0,tw),vary(c,r,.13,.04),{flat:true,jit:.04,seed:i+x}); y+=hh; }
    if(!o.broken){ G.add(U.cyl(R*1.35,R*.98,.28,8),T(x,h-.26,z,0,.39),vary(c,r,.1),{flat:true}); G.cbox(T(x,h,z,0,.1),R*3,.3,R*3,.07,vary(c,r,.08)); }
    else { for(let i=0;i<5;i++) prop.rock(G,x+(r()-.5)*R*1.2,h-.35+r()*.2,z+(r()-.5)*R*1.2,R*(.4+r()*.25),r,STONE); } },
  fallen(G,x,z,a,len,R,r){ const n=Math.round(len/.8); for(let i=0;i<n;i++){ const t=(i-(n-1)/2)*.84, k=(r()-.5)*.12; G.add(U.cyl(R*.97,R,.8,9),T(x+Math.sin(a)*t+k,R*.92,z+Math.cos(a)*t+k,Math.PI/2+(r()-.5)*.08,0,-a+(r()-.5)*.1).multiply(T(0,0,0,0,r()*6)),vary(C(STONE),r,.15),{flat:true,jit:.05,seed:i}); } },
  sarco(G,x,z,a,r,o={}){ const M=T(x,0,z,0,a), c=vary(C('#8a7c6c'),r,.08), m=(t)=>M.clone().multiply(t); G.cbox(m(T(0,.12,0)),1.5,.24,2.7,.06,mulC(c,.85)); G.cbox(m(T(0,.52,0)),1.24,.62,2.4,.06,c);
    for(const s of [-1,1]) for(let i=-1;i<2;i++) G.cbox(m(T(s*.62,.52,i*.74)),.08,.44,.5,.03,mulC(c,1.12));
    G.cbox(m(T(0,.52,1.2)),.7,.42,.08,.03,mulC(c,1.12));
    const off=o.open||0; if(o.open) G.cbox(m(T(0,.8,0)),1.0,.1,2.14,.01,C('#0c0a0a'));
    const lid=m(T(off*.5,.93-off*.05,off*.25,0,off*.5,off*-.32)); G.cbox(lid,1.42,.2,2.62,.07,mulC(c,1.1)); G.cbox(lid.clone().multiply(T(0,.14,0)),.95,.12,2.1,.05,mulC(c,1.16));
    const L=t=>lid.clone().multiply(t); G.cbox(L(T(0,.24,-.15)),.16,.1,1.3,.03,mulC(c,1.3)); G.cbox(L(T(0,.24,-.35)),.62,.1,.16,.03,mulC(c,1.3)); },
  bone(G,M,len,k=1){ const c=C(BONE); G.add(U.cyl(.035*k,.035*k,len,6),M,c); for(const s of [-1,1]) for(const q of [-1,1]) G.add(U.sphL,M.clone().multiply(T(q*.035*k,s*len/2,0,0,0,0,.055*k)),c); },
  skull(G,M){ const c=C(BONE); G.add(U.sph,M.clone().multiply(T(0,.15,0,0,0,0,.16,.16,.18)),c); G.cbox(M.clone().multiply(T(0,.02,.07)),.17,.12,.16,.03,c); for(const s of [-1,1]) G.add(U.sphL,M.clone().multiply(T(s*.065,.13,.15,0,0,0,.048)),C('#120d0a')); G.add(U.cone(.025,.05,4),M.clone().multiply(T(0,.06,.18)),C('#120d0a')); for(let i=-2;i<3;i++) G.cbox(M.clone().multiply(T(i*.03,-.03,.14)),.022,.04,.02,.004,mulC(c,.75)); },
  skeleton(G,x,z,a,r,lean=0){ // slumped, leaning back
    const M=T(x,.12,z,0,a).multiply(T(0,0,0,-1.1+lean,0,0)), m=t=>M.clone().multiply(t), c=C(BONE);
    for(let i=0;i<7;i++) G.add(U.sphL,m(T(0,i*.1,-.02,0,0,0,.05)),c);
    for(let i=0;i<5;i++) G.add(U.torus(.19-.014*Math.abs(i-2),.022,TAU*.86,12),m(T(0,.2+i*.085,.13,Math.PI/2+.12,0,Math.PI/2+.22+Math.PI)),mulC(c,.92+r()*.1));
    G.add(U.torus(.15,.04,Math.PI,8),m(T(0,0,0,.4,0,Math.PI)),c);
    prop.skull(G,m(T(.04,.74,.03,.7,.3,.25)));
    prop.bone(G,m(T(.27,.5,.1,.3,0,-.5)),.34); prop.bone(G,m(T(.4,.32,.25,1,0,.6)),.34); prop.bone(G,m(T(-.3,.48,.06,.2,0,.7)),.34); prop.bone(G,m(T(-.5,.28,.1,.4,0,.2)),.34);
    const g=T(x,.07,z,0,a), q=t=>g.clone().multiply(t); prop.bone(G,q(T(.16,0,.36,Math.PI/2,0,-.35)),.5,1.1); prop.bone(G,q(T(.36,0,.84,Math.PI/2,0,-.1)),.46); prop.bone(G,q(T(-.2,0,.34,Math.PI/2,0,.6)),.5,1.1); prop.bone(G,q(T(-.55,0,.7,Math.PI/2,0,.2)),.46); },
  bones(G,x,z,n,r,R=.7){ for(let i=0;i<n;i++){ const a=r()*TAU,d=r()*R; if(r()<.22) prop.skull(G,T(x+Math.cos(a)*d,.02,z+Math.sin(a)*d,(r()-.5)*1,r()*6,(r()-.5)*1.2)); else prop.bone(G,T(x+Math.cos(a)*d,.06,z+Math.sin(a)*d,Math.PI/2,r()*6,r()*6),.22+r()*.3,.8+r()*.4); } },
  candles(G,x,y,z,n,r,flames){ for(let i=0;i<n;i++){ const a=i/n*TAU+r(),d=n>1?.1+r()*.12:0,h=.12+r()*.3,px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d; G.add(U.cyl(.05,.065,h,7),T(px,y+h/2,pz),C('#d9c69a')); G.add(U.cyl(.08,.1,.03,8),T(px,y+.015,pz),C('#c5b188')); flames.push({x:px,y:y+h+.01,z:pz,w:.11,h:.26}); } },
  brazier(G,x,z){ const c=C(IRON); for(let i=0;i<3;i++){ const a=i/3*TAU+.4; G.add(U.cyl(.035,.045,1.0,5),T(x+Math.cos(a)*.22,.5,z+Math.sin(a)*.22,Math.sin(a)*.28,0,-Math.cos(a)*-.28),c,{flat:true}); } G.add(U.lathe([[.0,0],[.2,.02],[.36,.16],[.42,.3],[.38,.3],[.3,.18]],12),T(x,.82,z),c); G.add(U.torus(.4,.035),T(x,1.12,z,Math.PI/2),mulC(c,1.5)); for(let i=0;i<6;i++) G.add(U.ico,T(x+Math.cos(i)*.16,1.08,z+Math.sin(i)*.16,i,i,0,.11),C('#ff7a1e'),{flat:true,e:.5}); },
  sconce(G,x,y,z,dx,dz){ const c=C(IRON), a=Math.atan2(dx,dz); const m=t=>T(x,y,z,0,a).multiply(t); G.cbox(m(T(0,0,.05)),.22,.5,.08,.02,c); G.add(U.cyl(.03,.03,.4,6),m(T(0,-.05,.22,Math.PI/2)),c); G.add(U.lathe([[.0,0],[.12,.02],[.22,.18],[.25,.28],[.21,.28]],10),m(T(0,-.08,.4)),c); G.add(U.torus(.23,.025),m(T(0,.2,.4,Math.PI/2)),mulC(c,1.6)); for(let i=0;i<4;i++) G.add(U.ico,m(T(Math.cos(i*1.6)*.09,.17,.4+Math.sin(i*1.6)*.09,i,i,0,.08)),C('#ff7a1e'),{flat:true,e:.5}); },
  banner(G,x,y,z,dx,dz,w,h,hex,r){ const a=Math.atan2(dx,dz), M=T(x,y,z,0,a), n=5, c=C(hex), q=(i,j)=>{ const u=i/n-.5, yy=-j/4*h*(j===4?.86+.2*Math.abs(Math.sin(i*2.3)):1); _p.set(u*w*(1-.06*j/4),yy,.12+Math.sin(i*1.9+j*.6)*.05).applyMatrix4(M); return [_p.x,_p.y,_p.z]; };
    for(let j=0;j<4;j++)for(let i=0;i<n;i++) G.quad(q(i,j+1),q(i+1,j+1),q(i+1,j),q(i,j),mulC(c,(i===0||i===n-1)?1.5:.8+r()*.3)); G.add(U.cyl(.04,.04,w*1.15,6),M.clone().multiply(T(0,.02,.12,0,0,Math.PI/2)),C(WOOD)); },
  chain(G,x,y,z,n){ for(let i=0;i<n;i++) G.add(U.torus(.07,.02,TAU,8),T(x,y-i*.11,z,0,i&1?Math.PI/2:0,0,1,1.25,1),C('#4a4440')); },
  crate(G,x,z,a,s,r){ const M=T(x,s/2,z,0,a),c=vary(C(WOOD),r,.1); G.cbox(M,s*.94,s*.94,s*.94,.02,c); for(const u of [-1,1])for(const v of [-1,1]){ G.cbox(M.clone().multiply(T(u*s*.43,0,v*s*.43)),s*.16,s,s*.16,.02,mulC(c,1.35)); G.cbox(M.clone().multiply(T(0,u*s*.43,v*s*.43)),s,s*.14,s*.14,.02,mulC(c,1.25)); G.cbox(M.clone().multiply(T(v*s*.43,u*s*.43,0)),s*.14,s*.14,s,.02,mulC(c,1.25)); } },
  barrel(G,x,z,r){ const c=vary(C('#6b4426'),r,.1); G.add(U.lathe([[0,0],[.3,0],[.38,.22],[.41,.45],[.38,.68],[.3,.9],[.27,.9],[.27,.84],[0,.84]],10),T(x,0,z),c,{flat:true}); for(const y of [.17,.72]) G.add(U.torus(.385,.025,TAU,10),T(x,y,z,Math.PI/2),C(IRON)); }
};

/* ---------- fx: one instanced draw for flames, glows, embers, dust, rings, blob shadows ---------- */
const FXV=`attribute vec4 iA,iB,iC; uniform float uT; varying vec2 vU; varying vec4 vB,vC; varying float vK;
void main(){ vU=position.xy; vB=iB; vC=iC; vK=iA.w; vec3 p=iA.xyz; vec4 mv;
  if(vK>3.5&&vK<6.5){ p.x+=position.x*iB.x; p.z+=position.y*iB.y; mv=viewMatrix*vec4(p,1.); mv.xyz*=1.-.02/max(length(mv.xyz),.1); }
  else { mv=viewMatrix*vec4(p,1.); vec2 q=position.xy*iB.xy; if(vK<.5) q.y=(position.y*.5+.46)*iB.y; mv.xy+=q; float push=vK>.5&&vK<1.5?min(iB.x*.8,1.6):.12; mv.xyz*=1.-push/max(length(mv.xyz),.1)*step(.0,1.); }
  gl_Position=projectionMatrix*mv; }`;
const FXF=`precision highp float; varying vec2 vU; varying vec4 vB,vC; varying float vK; uniform float uT;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ vec3 c=vC.rgb; float a=0.,I=vB.w; float r=length(vU);
  if(vK<.5){ float y=vU.y*.5+.5, x=vU.x, s=vB.z; float nn=n(vec2(x*1.7+s*7.,y*2.4-uT*3.1+s*3.))*.65+n(vec2(x*3.6-s,y*5.-uT*5.2))*.35;
    x+=(nn-.5)*(.25+1.1*y)*.9+sin(uT*7.+s*9.+y*4.)*.07*y; float w=.66*pow(max(sin(3.1416*pow(clamp(y*1.02,0.,1.),.56)),0.),.8)*(1.-y*.35); float f=w-abs(x)-(nn-.45)*.42*y;
    float o=smoothstep(0.,.1,f), m=smoothstep(.1,.26,f), k=smoothstep(.22,.42,f-.08*y);
    vec3 cc=c*.85*o; cc=mix(cc,mix(c*1.25,vec3(1.,.78,.3),.6),m); cc=mix(cc,vec3(1.,.97,.8)*1.15,k); a=o*I; gl_FragColor=vec4(cc*a,a*.55); return; }
  if(vK<1.5){ a=max(0.,1.-r); a=a*a*(.55+.45*a); gl_FragColor=vec4(c*a*I,a*I*vC.a); return; }
  if(vK<2.5){ a=smoothstep(1.,.0,r); float core=smoothstep(.5,.1,r); gl_FragColor=vec4((c*a*a+vec3(1.,.9,.6)*core*.7)*I,a*I*vC.a); return; }
  if(vK<3.5){ float q=n(vU*1.6+vB.z*17.)*.6+n(vU*3.4-vB.z*9.)*.4; a=smoothstep(1.,.15,r+(q-.5)*.8)*I; gl_FragColor=vec4(c*a,a*vC.a); return; }
  if(vK<4.5){ a=smoothstep(1.,.1,r); a*=a; gl_FragColor=vec4(c*a*I,a*I*vC.a); return; }
  if(vK<5.5){ a=smoothstep(.12,.0,abs(r-.86))+.18*smoothstep(1.,.5,r)*step(r,.9); a*=I; gl_FragColor=vec4(c*a,a*vC.a); return; }
  if(vK<6.5){ float q=n(vU*2.6+vB.z*13.); a=smoothstep(1.,.25,r+(q-.5)*.9)*I; gl_FragColor=vec4(c*a,a*vC.a); return; }
  a=smoothstep(1.,.75,abs(vU.x)+abs(vU.y))*I; gl_FragColor=vec4(c*a,a*vC.a); }`;
function fx(scene,max=640){
  const g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); g.setIndex([0,1,2,0,2,3]);
  const A=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4),B=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4),D=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4); [A,B,D].forEach(a=>a.setUsage(THREE.DynamicDrawUsage)); g.setAttribute('iA',A); g.setAttribute('iB',B); g.setAttribute('iC',D);
  const m=new THREE.ShaderMaterial({vertexShader:FXV,fragmentShader:FXF,uniforms:{uT:{value:0}},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor});
  const mesh=new THREE.Mesh(g,m); mesh.frustumCulled=false; mesh.renderOrder=10; scene.add(mesh);
  const st=[], ps=[]; const TYPE={flame:0,glow:1,ember:2,puff:3,disc:4,ring:5,scorch:6,shard:7};
  const api={ mesh,
    add(type,o){ const q=Object.assign({k:TYPE[type],x:0,y:0,z:0,w:1,h:o.w||1,seed:Math.random(),i:1,r:1,g:.5,b:.1,a:0,on:true},o); st.push(q); return q; },
    remove(q){ const i=st.indexOf(q); if(i>=0) st.splice(i,1); },
    emit(type,o){ if(ps.length>max-st.length-4) ps.shift(); ps.push(Object.assign({k:TYPE[type],x:0,y:0,z:0,vx:0,vy:0,vz:0,g:0,drag:0,life:1,t:0,s0:.1,s1:0,i:1,i1:0,cr:1,cg:.5,cb:.1,a:0,seed:Math.random(),floor:false,wob:0},o)); },
    clear(){ ps.length=0; },
    update(dt,t){ m.uniforms.uT.value=t; for(let i=ps.length-1;i>=0;i--){ const p=ps[i]; p.t+=dt; if(p.t>=p.life){ ps.splice(i,1); continue; } p.vy-=p.g*dt; const k=Math.exp(-p.drag*dt); p.vx*=k; p.vy*=k; p.vz*=k; p.x+=p.vx*dt+(p.wob?Math.sin(t*5+p.seed*40)*p.wob*dt:0); p.y+=p.vy*dt; p.z+=p.vz*dt+(p.wob?Math.cos(t*4.3+p.seed*40)*p.wob*dt:0); if(p.floor&&p.y<.05){ p.y=.05; p.vy*=-.35; p.vx*=.6; p.vz*=.6; } } },
    write(){ let n=0; const a=A.array,b=B.array,d=D.array; const put=(q,w,h,I,x,y,z,r,gg,bb)=>{ const i=n*4; a[i]=x;a[i+1]=y;a[i+2]=z;a[i+3]=q.k; b[i]=w;b[i+1]=h;b[i+2]=q.seed;b[i+3]=I; d[i]=r;d[i+1]=gg;d[i+2]=bb;d[i+3]=q.a; n++; };
      for(const q of st) if(q.on&&q.i>0&&q.k>=4) put(q,q.w,q.h,q.i,q.x,q.y,q.z,q.r,q.g,q.b);
      for(const p of ps){ const f=p.t/p.life,s=lerp(p.s0,p.s1,f),I=lerp(p.i,p.i1,f*f); if(n<max&&p.k>=3) put(p,s,s,I,p.x,p.y,p.z,p.cr,p.cg,p.cb); }
      for(const q of st) if(q.on&&q.i>0&&q.k<4) put(q,q.w,q.h,q.i,q.x,q.y,q.z,q.r,q.g,q.b);
      for(const p of ps){ const f=p.t/p.life,s=lerp(p.s0,p.s1,f),I=lerp(p.i,p.i1,f*f); if(n<max&&p.k<3) put(p,s,s*(p.k===0?2.2:1),I,p.x,p.y,p.z,p.cr,p.cg,p.cb); }
      g.instanceCount=n; A.needsUpdate=B.needsUpdate=D.needsUpdate=true; },
    count:()=>st.length+ps.length, dispose(){ g.dispose(); m.dispose(); } };
  return api;
}

/* ---------- stage: renderer, loop, sizes, modes ---------- */
function stage(host,o){
  const canvas=document.createElement('canvas'); canvas.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%;display:block;touch-action:none'; host.appendChild(canvas);
  const R=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',stencil:false}); R.setPixelRatio(Math.min(2,window.devicePixelRatio||1)); R.setClearColor(o.clear||0x050408,1);
  R.shadowMap.enabled=true; R.shadowMap.type=THREE.PCFShadowMap; R.toneMapping=THREE.ACESFilmicToneMapping; R.toneMappingExposure=o.exposure||1.1;
  const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(o.fov||28,1,.5,120);
  const s={host,canvas,R,scene,camera,w:0,h:0,mode:'attract',t:0,running:false,dirty:true,raf:0,last:0};
  const size=()=>{ const w=host.clientWidth|0,h=host.clientHeight|0; if(!w||!h||(w===s.w&&h===s.h)) return false; s.w=w; s.h=h; R.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix(); o.layout&&o.layout(w,h); s.dirty=true; return true; };
  s.render=()=>{ R.render(scene,camera); s.dirty=false; };
  s.tick=now=>{ s.raf=requestAnimationFrame(s.tick); const dt=Math.min(.05,Math.max(.001,(now-s.last)/1000)); s.last=now; const sized=s.needSize&&size(); s.needSize=false; if(s.mode!=='pause') s.t+=dt; const moved=o.update(dt,s.mode!=='pause'); if(s.mode!=='pause'||moved||sized||s.dirty) s.render(); };
  s.start=()=>{ if(s.running) return; s.running=true; s.last=performance.now(); size(); s.dirty=true; s.raf=requestAnimationFrame(s.tick); };
  s.stop=()=>{ s.running=false; cancelAnimationFrame(s.raf); };
  s.resize=()=>{ if(s.running){ s.needSize=true; return; } if(size()){ o.update(0.0001,false); s.render(); } };
  s.snapshot=q=>{ size(); o.update(0.0001,false); R.render(scene,camera); return canvas.toDataURL('image/jpeg',q||.8); };
  s.destroy=()=>{ s.stop(); scene.traverse(n=>{ if(n.geometry) n.geometry.dispose(); if(n.isSprite&&n.material.map) n.material.map.dispose(); if(n.material&&n.material.dispose) n.material.dispose(); if(n.isLight&&n.shadow&&n.shadow.map) n.shadow.map.dispose(); }); R.renderLists.dispose(); R.dispose(); R.forceContextLoss(); canvas.remove(); };
  s.size=size; return s;
}

/* ---------- HUD + touch ---------- */
const el=(parent,css,html)=>{ const d=document.createElement('div'); d.style.cssText=css; if(html) d.innerHTML=html; parent.appendChild(d); return d; };
function hud(host,o={}){
  const root=el(host,"position:absolute;inset:0;pointer-events:none;font-family:Poppins,system-ui,sans-serif;color:#fff;-webkit-user-select:none;user-select:none;overflow:hidden");
  const vig=el(root,"position:absolute;inset:0;background:radial-gradient(ellipse 78% 70% at 50% 47%,rgba(0,0,0,0) 45%,rgba(3,2,5,.42) 78%,rgba(2,1,4,.78) 100%)");
  const flash=el(root,"position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at center,rgba(220,40,20,0) 35%,rgba(220,40,20,.65) 100%)");
  const overlay=el(root,"position:absolute;inset:0;pointer-events:none;touch-action:none");
  const ctl=el(root,"position:absolute;inset:0;opacity:0;transition:opacity .25s;pointer-events:none");
  const top=el(ctl,"position:absolute;left:0;right:0;top:0");
  const base=el(ctl,"position:absolute;width:108px;height:108px;margin:-54px 0 0 -54px;border-radius:50%;background:rgba(255,255,255,.10);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.24);transition:opacity .2s");
  const knob=el(base,"position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(255,255,255,.42);will-change:transform");
  const btnR=o.btnR||35, C2=TAU*(btnR-2);
  const btn=el(ctl,`position:absolute;width:${btnR*2}px;height:${btnR*2}px;margin:${-btnR}px 0 0 ${-btnR}px;border-radius:50%;background:${o.btnBg||'rgba(255,255,255,.10)'};box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.24);transition:transform .09s;display:flex;align-items:center;justify-content:center;color:#fff`,
    `<svg width="${btnR*2}" height="${btnR*2}" style="position:absolute;inset:0;transform:rotate(-90deg)"><circle cx="${btnR}" cy="${btnR}" r="${btnR-2}" fill="none" stroke="${o.ring||'#ffc765'}" stroke-width="3" stroke-linecap="round" stroke-dasharray="${C2}" stroke-dashoffset="${C2}" style="opacity:0;transition:opacity .3s"/></svg>${o.icon||''}`);
  const ring=btn.querySelector('circle'), icon=btn.lastElementChild;
  const msg=el(root,"position:absolute;left:50%;top:40%;transform:translate(-50%,-50%) scale(.92);opacity:0;transition:opacity .22s,transform .22s;padding:13px 22px;border-radius:18px;background:rgba(16,11,12,.72);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);font-weight:600;font-size:17px;line-height:1.3;white-space:nowrap;text-align:center");
  const S={x:0,y:0,act:false,press:false,held:false} ; let stickId=null,btnId=null,ox=0,oy=0,rest={x:80,y:700},bp={x:340,y:700},W=0,H=0,enabled=false;
  const setBase=(x,y)=>{ base.style.left=x+'px'; base.style.top=y+'px'; };
  const setKnob=(x,y)=>{ knob.style.transform=`translate(${x}px,${y}px)`; };
  const relStick=()=>{ stickId=null; S.act=false; S.x=S.y=0; setKnob(0,0); setBase(rest.x,rest.y); };
  const down=e=>{ if(!enabled) return; const p=WK.local(overlay,e); e.preventDefault(); try{ overlay.setPointerCapture(e.pointerId); }catch(_){}
    const onBtn=Math.hypot(p.x-bp.x,p.y-bp.y)<btnR+(o.btnPad||18)||(o.btnZone&&p.x>W*.56);
    if(onBtn&&btnId===null){ btnId=e.pointerId; S.press=true; S.held=true; btn.style.transform='scale(.9)'; return; }
    if(stickId===null&&p.x<W*.62&&p.y>H*.3){ stickId=e.pointerId; ox=clamp(p.x,60,W-60); oy=clamp(p.y,60,H-60); setBase(ox,oy); mv(p); } };
  const mv=p=>{ const dx=p.x-ox,dy=p.y-oy,d=Math.hypot(dx,dy),m=Math.min(d,42),k=d?m/d:0; setKnob(dx*k,dy*k); const v=d<6?0:Math.min(1,(d-4)/34); S.x=d?dx/d*v:0; S.y=d?dy/d*v:0; S.act=v>0; };
  const move=e=>{ if(e.pointerId===stickId) mv(WK.local(overlay,e)); };
  const up=e=>{ if(e.pointerId===stickId) relStick(); if(e.pointerId===btnId){ btnId=null; S.held=false; btn.style.transform=''; } };
  overlay.addEventListener('pointerdown',down); overlay.addEventListener('pointermove',move); overlay.addEventListener('pointerup',up); overlay.addEventListener('pointercancel',up);
  const api={root,top,ctl,overlay,S,msg,
    /* stick direction in screen space: x right, y down */
    dir(){ return {x:S.x,y:S.y}; },
    take(){ const p=S.press; S.press=false; return p; },
    enable(v){ enabled=v; overlay.style.pointerEvents=v?'auto':'none'; ctl.style.opacity=v?1:0; if(!v){ relStick(); btnId=null; S.held=S.press=false; btn.style.transform=''; } },
    layout(w,h){ W=w; H=h; const land=w>h, big=h>500||w>600; rest=land?{x:(big?50:14)+74,y:h-(big?92:74)}:{x:80,y:h-(big?124:78)}; bp=land?{x:w-(big?50:14)-(btnR+18),y:h-(big?84:66)}:{x:w-btnR-24,y:h-(big?116:70)}; setBase(rest.x,rest.y); btn.style.left=bp.x+'px'; btn.style.top=bp.y+'px'; const k=h<400&&!big?.82:1; base.style.scale=k; btn.style.scale=k; vig.style.background=land?"radial-gradient(ellipse 74% 84% at 50% 48%,rgba(0,0,0,0) 45%,rgba(3,2,5,.4) 80%,rgba(2,1,4,.74) 100%)":"radial-gradient(ellipse 88% 70% at 50% 47%,rgba(0,0,0,0) 45%,rgba(3,2,5,.4) 80%,rgba(2,1,4,.76) 100%)"; },
    cool(f){ ring.setAttribute('stroke-dashoffset',C2*(1-clamp(f,0,1))); ring.style.opacity=f>=1?0:1; if(icon&&icon.style) icon.style.opacity=f>=1?1:.45; },
    say(t,sub,ms=1600){ msg.innerHTML=t+(sub?`<div style="font-weight:400;font-size:13px;opacity:.75;margin-top:2px">${sub}</div>`:''); msg.style.opacity=1; msg.style.transform='translate(-50%,-50%) scale(1)'; clearTimeout(api._m); api._m=setTimeout(()=>api.hush(),ms); },
    hush(){ clearTimeout(api._m); msg.style.opacity=0; msg.style.transform='translate(-50%,-50%) scale(.92)'; },
    flash(rgb='220,40,20',ms=420){ flash.style.background=`radial-gradient(ellipse at center,rgba(${rgb},.08) 25%,rgba(${rgb},.62) 100%)`; flash.style.transition='none'; flash.style.opacity=1; void flash.offsetWidth; flash.style.transition=`opacity ${ms}ms`; flash.style.opacity=0; },
    destroy(){ clearTimeout(api._m); root.remove(); } };
  return api;
}

/* ---------- camera: high 3/4 follow ---------- */
function rig(camera,o={}){
  const yaw=o.yaw||0, pitch=o.pitch||.9, f=[-Math.sin(yaw),-Math.cos(yaw)], r=[Math.cos(yaw),-Math.sin(yaw)];
  const c={x:0,z:0,ox:0,oy:0,span:8,shake:0,yaw,pitch,fwd:f,right:r,_v:new THREE.Vector3(),
    place(w,h,t){ const H=h/c.px, dist=H/(2*Math.tan(camera.fov*Math.PI/360)); const up=Math.cos(pitch), s=Math.sin(pitch);
      let tx=c.x,tz=c.z; const a=c.oy/Math.max(.2,s); tx+=f[0]*a+r[0]*c.ox; tz+=f[1]*a+r[1]*c.ox; // look-at so the focus sits at (ox,oy) units off centre
      let sx=0,sy=0; if(c.shake>.001){ sx=Math.sin(t*61)*c.shake; sy=Math.cos(t*53)*c.shake; }
      camera.position.set(tx-f[0]*up*dist+r[0]*sx,s*dist+(o.y||.6)+sy,tz-f[1]*up*dist+r[1]*sx); camera.lookAt(tx+r[0]*sx,(o.y||.6)+sy,tz+r[1]*sx); camera.near=Math.max(.5,dist-14); camera.far=dist+40; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); },
    toScreen(x,y,z,w,h){ c._v.set(x,y,z).project(camera); return {x:(c._v.x*.5+.5)*w,y:(-c._v.y*.5+.5)*h,z:c._v.z}; },
    ground(sx,sy,w,h,y=0){ c._v.set(sx/w*2-1,-(sy/h)*2+1,.5).unproject(camera); const p=camera.position,dx=c._v.x-p.x,dy=c._v.y-p.y,dz=c._v.z-p.z,t=(y-p.y)/dy; return {x:p.x+dx*t,z:p.z+dz*t}; } };
  return c;
}
return {THREE,TAU,clamp,lerp,damp,smooth,angTo,rng,C,T,Geo,U,vary,mulC,world,torchSpot,grid,boxPush,flagstones,walls,prop,fx,stage,hud,rig,el,grain};
}
})();
