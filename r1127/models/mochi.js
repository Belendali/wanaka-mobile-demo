/* WK.mochi(host,opts) -> a turnable 3D kitten, all in code (three 0.160 core only, no files).
   One smooth SDF body (surface nets) with instanced fur shells, separate eyes / nose / whiskers / neckerchief,
   a "being made" look (build 0..1) and idle life. See the contract at the bottom (inst). */
(()=>{
const WK=window.WK; let memo=null;
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, TAU=Math.PI*2;
const ss=(a,b,x)=>{ x=clamp((x-a)/(b-a),0,1); return x*x*(3-2*x); };
const rng=s=>()=>{ s|=0; s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
const norm=v=>{ const l=Math.hypot(v[0],v[1],v[2])||1; return [v[0]/l,v[1]/l,v[2]/l]; };
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
const rest=()=>new Promise(r=>setTimeout(r,0));

/* ================= shape (cat space: +z forward, +y up, +x = the cat's left; ground y=0, ear tips y~1) ================= */
const THETA=.66;                              // body heading at yaw 0
const HC=[0,.688,.235], HY=-.43, HP=-.03, HR=.055; // head centre and resting turn
const NECK=[0,.53,.185];
const HM=(()=>{ const cy=Math.cos(HY),sy=Math.sin(HY),cx=Math.cos(HP),sx=Math.sin(HP),cz=Math.cos(HR),sz=Math.sin(HR);
  const Ry=[cy,0,sy,0,1,0,-sy,0,cy],Rx=[1,0,0,0,cx,-sx,0,sx,cx],Rz=[cz,-sz,0,sz,cz,0,0,0,1];
  const mul=(a,b)=>{ const o=[]; for(let i=0;i<3;i++) for(let j=0;j<3;j++) o.push(a[i*3]*b[j]+a[i*3+1]*b[3+j]+a[i*3+2]*b[6+j]); return o; };
  return mul(mul(Ry,Rx),Rz); })();
const toH=p=>{ const x=p[0]-HC[0],y=p[1]-HC[1],z=p[2]-HC[2]; return [HM[0]*x+HM[3]*y+HM[6]*z,HM[1]*x+HM[4]*y+HM[7]*z,HM[2]*x+HM[5]*y+HM[8]*z]; };
const dirH=q=>[HM[0]*q[0]+HM[1]*q[1]+HM[2]*q[2],HM[3]*q[0]+HM[4]*q[1]+HM[5]*q[2],HM[6]*q[0]+HM[7]*q[1]+HM[8]*q[2]];
const fromH=q=>add(HC,dirH(q));
const EAR_B=[.143,.097,-.012], EAR_Y=norm([.36,.93,-.09]), EAR_Z=(()=>{ const z=[Math.sin(.42),0,Math.cos(.42)]; return norm(add(z,EAR_Y,-dot(z,EAR_Y))); })(), EAR_X=cross(EAR_Y,EAR_Z);
const EYE={x:.0865,y:-.010,R:.0635};
const TP=[[0,.375,-.22],[-.005,.365,-.33],[-.03,.395,-.415],[-.055,.47,-.47],[-.068,.555,-.485],[-.062,.63,-.465],[-.045,.685,-.425]];
const TAIL=(()=>{ const o=[],N=13; for(let i=0;i<=N;i++){ const f=i/N*(TP.length-1),k=Math.min(TP.length-2,f|0),t=f-k,P=j=>TP[clamp(j,0,TP.length-1)]; const a=P(k-1),b=P(k),c=P(k+1),d=P(k+2);
  o.push([0,1,2].map(n=>.5*(2*b[n]+(c[n]-a[n])*t+(2*a[n]-5*b[n]+4*c[n]-d[n])*t*t+(3*b[n]-a[n]-3*c[n]+d[n])*t*t*t))); } return o; })();
const tailR=t=>.056+.012*ss(.1,.75,t);

const sm=(a,b,k)=>{ const h=k-Math.abs(a-b); return (a<b?a:b)-(h>0?h*h/k*.25:0); };
const ell=(x,y,z,a,b,c)=>{ const u=x/a,v=y/b,w=z/c,U=u/a,V=v/b,W=w/c,k0=Math.sqrt(u*u+v*v+w*w),k1=Math.sqrt(U*U+V*V+W*W); return k1<1e-6?-Math.min(a,b,c):k0*(k0-1)/k1; };
const cone=(x,y,z,ax,ay,az,bx,by,bz,r1,r2)=>{ const ux=bx-ax,uy=by-ay,uz=bz-az,px=x-ax,py=y-ay,pz=z-az; let h=(px*ux+py*uy+pz*uz)/(ux*ux+uy*uy+uz*uz); h=h<0?0:h>1?1:h; const dx=px-ux*h,dy=py-uy*h,dz=pz-uz*h; return Math.sqrt(dx*dx+dy*dy+dz*dz)-(r1+(r2-r1)*h); };
const P={torso:0,leg:0,head:0,ear:0,tail:0,t:0,earIn:0,skull:0};   // scratch written by sdf()
function dTorso(x,y,z){
  let d=ell(x,y-.345,z-.15,.142,.165,.142);
  d=sm(d,ell(x,y-.335,z+.02,.14,.148,.22),.09);
  d=sm(d,ell(x,y-.345,z+.175,.15,.155,.145),.09);
  return sm(d,cone(x,y,z,0,.40,.155,0,.58,.20,.125,.108),.07);
}
function dLeg(x,y,z){
  const a=Math.abs(x); let d,dp;
  if(z>-.02){
    d=ell(a-.083,y-.30,z-.175,.074,.135,.088);
    d=sm(d,cone(a,y,z,.085,.28,.182,.083,.065,.2,.064,.05),.05);
    dp=ell(a-.084,y-.036,z-.222,.066,.046,.07);
    for(let i=0;i<4;i++){ const o=-.0405+i*.027, f=(i===0||i===3)?.01:0; dp=sm(dp,ell(a-.084-o,y-.027,z-.272+f,.0185,.026,.026),.012); }
  } else {
    d=ell(a-.102,y-.275,z+.185,.072,.13,.112);
    d=sm(d,cone(a,y,z,.1,.21,-.205,.097,.12,-.235,.066,.052),.05);
    d=sm(d,cone(a,y,z,.097,.12,-.235,.096,.055,-.21,.05,.047),.03);
    dp=ell(a-.096,y-.034,z+.19,.061,.043,.07);
    for(let i=0;i<4;i++){ const o=-.0375+i*.025, f=(i===0||i===3)?.01:0; dp=sm(dp,ell(a-.096-o,y-.025,z+.14+f,.0175,.024,.025),.012); }
  }
  d=sm(d,dp,.035);
  return -sm(-d,y-.0015,.012);               // flat soles
}
function dTail(x,y,z){
  if(z>-.12) return .4;
  let best=1e9,bt=0; const n=TAIL.length-1;
  for(let i=0;i<n;i++){ const a=TAIL[i],b=TAIL[i+1],ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],px=x-a[0],py=y-a[1],pz=z-a[2]; let h=(px*ux+py*uy+pz*uz)/(ux*ux+uy*uy+uz*uz); h=h<0?0:h>1?1:h;
    const dx=px-ux*h,dy=py-uy*h,dz=pz-uz*h,t=(i+h)/n,d=Math.sqrt(dx*dx+dy*dy+dz*dz)-tailR(t); if(d<best){ best=d; bt=t; } }
  P.t=bt; return best;
}
function dSkull(x,y,z){ // head local, no ears
  const a=Math.abs(x);
  let d=ell(x,y-.022,z+.004,.213,.182,.19);
  d=sm(d,ell(a-.108,y+.07,z-.02,.12,.1,.122),.08);
  d=sm(d,ell(x,y+.098,z-.118,.092,.062,.082),.06);
  d=sm(d,ell(x,y+.02,z-.16,.034,.06,.045),.05);                  // bridge
  let m=ell(a-.040,y+.096,z-.188,.050,.0385,.042);               // muzzle puffs
  m=sm(m,ell(x,y+.07,z-.195,.03,.026,.03),.02);
  m=sm(m,ell(x,y+.139,z-.163,.05,.03,.038),.022);               // chin
  return sm(d,m,.024);
}
function dEar(x,y,z){
  const ax=(x<0?-x:x)-EAR_B[0],ay=y-EAR_B[1],az=z-EAR_B[2];
  const ex=EAR_X[0]*ax+EAR_X[1]*ay+EAR_X[2]*az, ey=EAR_Y[0]*ax+EAR_Y[1]*ay+EAR_Y[2]*az, ez=EAR_Z[0]*ax+EAR_Z[1]*ay+EAR_Z[2]*az;
  const r=.503,d=.411,b=.29, px=Math.abs(ex), yy=ey+.062;         // vesica, widest below the base so the tip stays pointed
  const d2=((yy-b)*d>px*b)?Math.sqrt(px*px+(yy-b)*(yy-b)):Math.sqrt((px+d)*(px+d)+yy*yy)-r;
  const z0=4.2*ex*ex-.014, th=lerp(.022,.006,clamp(ey/.2,0,1)), zz=ez-z0;
  P.earIn=Math.min((zz-th*.25)*1.2,-d2-.0005);
  return -sm(-d2,-(Math.abs(zz)-th),.016)-.009;
}
function sdf(x,y,z){
  const t=dTorso(x,y,z), l=dLeg(x,y,z), ta=dTail(x,y,z);
  let d=sm(t,l,.05); d=sm(d,ta,.06);
  const hx=x-HC[0],hy=y-HC[1],hz=z-HC[2],r=hx*hx+hy*hy+hz*hz; let h,e=.5;
  if(r>.25){ h=Math.sqrt(r)-.4; P.skull=h; P.earIn=-1; }
  else { const a=HM[0]*hx+HM[3]*hy+HM[6]*hz,b=HM[1]*hx+HM[4]*hy+HM[7]*hz,c=HM[2]*hx+HM[5]*hy+HM[8]*hz;
    h=dSkull(a,b,c); P.skull=h; if(b>-.06){ e=dEar(a,b,c); } else P.earIn=-1; h=sm(h,e,.04); }
  P.torso=t; P.leg=l; P.tail=ta; P.head=h; P.ear=e;
  return sm(d,h,.05);
}
const grad=(x,y,z,e=.003)=>{ const a=sdf(x+e,y-e,z-e),b=sdf(x-e,y-e,z+e),c=sdf(x-e,y+e,z-e),d=sdf(x+e,y+e,z+e); return [a-b-c+d,-a-b+c+d,-a+b-c+d]; };

async function body(H){
  const lo=[-.31,-.02,-.6], hi=[.31,1.12,.5], nx=Math.ceil((hi[0]-lo[0])/H)+1, ny=Math.ceil((hi[1]-lo[1])/H)+1, nz=Math.ceil((hi[2]-lo[2])/H)+1;
  const V=new Float32Array(nx*ny*nz); const id=(i,j,k)=>i+nx*(j+ny*k);
  /* coarse skip: far from the surface the value only needs its sign */
  let tY=performance.now();
  for(let k=0;k<nz;k++){ const z=lo[2]+k*H; if(performance.now()-tY>24){ await rest(); tY=performance.now(); }
    for(let j=0;j<ny;j++){ const y=lo[1]+j*H; let i=0; while(i<nx){ const v=sdf(lo[0]+i*H,y,z); V[id(i,j,k)]=v; const skip=Math.floor((Math.abs(v)-.04)*.62/H); if(skip>1){ const n=Math.min(nx-1,i+skip-1); for(let q=i+1;q<=n;q++) V[id(q,j,k)]=v; i=n+1; } else i++; } } }
  const cell=new Int32Array(nx*ny*nz).fill(-1), pos=[]; let nV=0;
  const C=[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]], E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]], cv=new Float64Array(8);
  for(let k=0;k<nz-1;k++) for(let j=0;j<ny-1;j++) for(let i=0;i<nx-1;i++){
    let m=0; for(let c=0;c<8;c++){ const v=V[id(i+C[c][0],j+C[c][1],k+C[c][2])]; cv[c]=v; if(v<0) m|=1<<c; }
    if(m===0||m===255) continue;
    let sx=0,sy=0,sz=0,n=0; for(const [a,b] of E){ const va=cv[a],vb=cv[b]; if((va<0)===(vb<0)) continue; const t=va/(va-vb); sx+=C[a][0]+(C[b][0]-C[a][0])*t; sy+=C[a][1]+(C[b][1]-C[a][1])*t; sz+=C[a][2]+(C[b][2]-C[a][2])*t; n++; }
    cell[id(i,j,k)]=nV++; pos.push(lo[0]+(i+sx/n)*H,lo[1]+(j+sy/n)*H,lo[2]+(k+sz/n)*H);
  }
  const idx=[]; const quad=(a,b,c,d,f)=>{ if(a<0||b<0||c<0||d<0) return; if(f) idx.push(a,c,b,a,d,c); else idx.push(a,b,c,a,c,d); };
  for(let k=1;k<nz-1;k++) for(let j=1;j<ny-1;j++) for(let i=1;i<nx-1;i++){
    const v=V[id(i,j,k)]<0;
    if(v!==(V[id(i+1,j,k)]<0)) quad(cell[id(i,j-1,k-1)],cell[id(i,j,k-1)],cell[id(i,j,k)],cell[id(i,j-1,k)],!v);
    if(v!==(V[id(i,j+1,k)]<0)) quad(cell[id(i-1,j,k-1)],cell[id(i-1,j,k)],cell[id(i,j,k)],cell[id(i,j,k-1)],!v);
    if(v!==(V[id(i,j,k+1)]<0)) quad(cell[id(i-1,j-1,k)],cell[id(i,j-1,k)],cell[id(i,j,k)],cell[id(i-1,j,k)],!v);
  }
  await rest();
  const p=new Float32Array(pos), n=new Float32Array(nV*3), aW=new Float32Array(nV*4), aC=new Float32Array(nV*4), aM=new Float32Array(nV*4); tY=performance.now();
  const eyeL=[EYE.x,EYE.y,.15], scarfUp=SCARF.up;
  for(let i=0;i<nV;i++){
    if((i&255)===0&&performance.now()-tY>24){ await rest(); tY=performance.now(); }
    let x=p[i*3],y=p[i*3+1],z=p[i*3+2];
    for(let it=0;it<2;it++){ const d=sdf(x,y,z); if(it&&Math.abs(d)<.0004) break; const g=grad(x,y,z), l=g[0]*g[0]+g[1]*g[1]+g[2]*g[2]; const s=clamp(d*4*.003/l,-.5,.5); const k=clamp(s*Math.sqrt(l),-.012,.012)/Math.sqrt(l); x-=g[0]*k; y-=g[1]*k; z-=g[2]*k; }
    p[i*3]=x; p[i*3+1]=y; p[i*3+2]=z;
    const N=norm(grad(x,y,z)); n[i*3]=N[0]; n[i*3+1]=N[1]; n[i*3+2]=N[2];
    let ao=0,wt=0; for(let s=1;s<=4;s++){ const r=.018*s*s*.62+.008,w=1/s; const ux=N[0]*r,uy=N[1]*r+r*.35,uz=N[2]*r; const d=sdf(x+ux,y+uy,z+uz); ao+=w*clamp(d/(r*(.75+.35*N[1])),0,1); wt+=w; }
    ao=clamp(ao/wt,0,1); ao*=lerp(.55,1,clamp((y+.03)/.14,0,1)*.5+.5*clamp(N[1]+1,0,1));
    sdf(x,y,z); const dT=P.torso,dL=P.leg,dH=P.head,dTa=P.tail,dE=P.ear,t=P.t,eIn=P.earIn,sk=P.skull;
    const dB=Math.min(dT,dL), wH=ss(-.05,.06,Math.min(dB,dTa)-dH), wTail=ss(-.02,.05,Math.min(dB,dH)-dTa), wLeg=ss(-.015,.06,dT-dL)*(1-wH);
    const q=toH([x,y,z]), ear=ss(-.02,.06,sk-dE)*wH;
    const inn=clamp(Math.min(eIn,sk-.008)/.012,-1,1)*(ear>.01?1:0)-(ear>.01?0:1);
    /* fur length */
    let len=.0225; len=lerp(len,.0165,wLeg*.9); len=lerp(len,.027,wTail);
    let hl=.0145+.014*ss(.10,.2,Math.abs(q[0]))*ss(.04,-.06,q[1]); hl+=.006*ss(.15,.2,q[1])*ss(.1,.02,Math.abs(q[0]));
    const face=ss(.02,.14,q[2]); const muz=ss(1.25,.85,Math.hypot(q[0]/.1,(q[1]+.1)/.075))*face; hl=lerp(hl,.0055,Math.max(muz,face*.45*ss(.17,.1,Math.abs(q[0]))*ss(.06,0,q[1])));
    const de=Math.hypot(Math.abs(q[0])-eyeL[0],q[1]-eyeL[1],q[2]-eyeL[2]); hl*=ss(.062,.098,de);
    const dn=Math.hypot(q[0],q[1]+.066,(q[2]-.222)); hl*=ss(.02,.05,dn); { const ax=Math.abs(q[0]),my=-.1035-.0165*Math.sin(Math.PI*Math.min(1,ax/.064*.92+.02))+.0135*Math.pow(ax/.064,3); if(face>.5) hl*=1-.9*ss(.016,.006,Math.abs(q[1]-my))*ss(.08,.062,ax); hl*=1-ss(.02,.009,ax)*ss(-.06,-.07,q[1])*ss(-.125,-.11,q[1])*face; }
    len=lerp(len,hl,wH); len=lerp(len,.0085,ear); len=lerp(len,.004,ear*ss(.0,.6,inn));
    len*=lerp(1,.2,ss(.085,.055,y)*wLeg);
    const sd=dot([x-SCARF.c[0],y-SCARF.c[1],z-SCARF.c[2]],scarfUp); len*=lerp(1,.12,ss(.06,.035,Math.abs(sd))*(1-ss(.5,.9,wH))*(z>.02?1:0)*ss(.3,.2,Math.hypot(x,z-.19)));
    /* comb */
    let c=[x*.6,-.55,-.85]; const ch=ss(.12,.22,z)*(1-wH); c=lerp3(c,[x*1.5,-1,.1],ch); c=lerp3(c,[0,-1,-.05],wLeg);
    if(wTail>.01){ const k=Math.min(TAIL.length-2,Math.floor(t*(TAIL.length-1))); c=lerp3(c,norm(add(TAIL[k+1],TAIL[k],-1)),wTail); }
    let hc=norm([q[0],q[1]+.05,q[2]-.22-.14]); hc=lerp3(hc,[q[0]*2.4,-.25,-.4],ss(.1,.17,Math.abs(q[0]))*ss(.05,-.05,q[1])); hc=lerp3(hc,[Math.sign(q[0])*.3,.95,-.1],ear);
    c=lerp3(c,dirH(hc),wH); const k=dot(c,N); c=norm(add(c,N,-k));
    aW.set([wH,wTail*t,ear*(q[0]<0?-1:1),(1-wH)*(1-wLeg)*(1-wTail)],i*4);
    aC.set([len,ao,wLeg,wTail],i*4); aM.set([c[0],c[1],c[2],inn],i*4);
  }
  return {p,n,aW,aC,aM,idx:new Uint32Array(idx),nV};
}
const lerp3=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];

/* ================= parts: one merged mesh (kind: 0 matte, 1 cloth, 2 wet nose, 3 strand, 4 lid line) ================= */
const SCARF=(()=>{ const tilt=.2, up=[0,Math.cos(tilt),Math.sin(tilt)], f=[0,-Math.sin(tilt),Math.cos(tilt)]; return {c:[0,.482,.183],up,f}; })();
const hex=h=>[16,8,0].map(s=>Math.pow((parseInt(h.slice(1),16)>>s&255)/255,2.2));
function parts(){
  const A={p:[],n:[],w:[],c:[],k:[],i:[]};
  const vert=(p,n,w,c,k,u=0,v=0)=>{ A.p.push(...p); A.n.push(...n); A.w.push(...w); A.c.push(...c); A.k.push(k,u,v); return A.p.length/3-1; };
  /* parametric patch, numeric normals */
  const surf=(fn,nu,nv,o)=>{ const g=[],e=1e-3,w=o.w||[1,0,0,0];
    for(let i=0;i<=nu;i++) for(let j=0;j<=nv;j++){ const u=i/nu,v=j/nv, p=fn(u,v); const u0=clamp(u,e,1-e); const du=add(fn(u0+e,v),fn(u0-e,v),-1), dv=add(fn(u0===u?u:u0,v+e),fn(u0===u?u:u0,v-e),-1); let n=cross(du,dv); if(o.flip) n=n.map(q=>-q); n=norm(n);
      g.push(vert(p,n,typeof w==='function'?w(u,v):w,typeof o.col==='function'?o.col(u,v):o.col,o.kind,u*(o.us||1),v*(o.vs||1))); }
    for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){ const a=g[i*(nv+1)+j],b=g[(i+1)*(nv+1)+j],c=g[(i+1)*(nv+1)+j+1],d=g[i*(nv+1)+j+1]; if(o.flip) A.i.push(a,c,b,a,d,c); else A.i.push(a,b,c,a,c,d); } };
  const tube=(pts,rad,seg,o)=>{ const n=pts.length-1; const fr=[]; let up=o.up||[0,1,0];
    for(let i=0;i<=n;i++){ const t=norm(add(pts[o.closed?(i+1)%n:Math.min(n,i+1)],pts[o.closed?(i-1+n)%n:Math.max(0,i-1)],-1)); const s=norm(cross(t,up)); const q=cross(s,t); fr.push([s,q]); }
    const g=[]; for(let i=0;i<=n;i++){ const r=rad(i/n); for(let j=0;j<=seg;j++){ const a=j/seg*TAU, d=add([0,0,0].map((_,x)=>fr[i][0][x]*Math.cos(a)),fr[i][1],Math.sin(a)); g.push(vert(add(pts[i],d,r),norm(d),o.w||[1,0,0,0],typeof o.col==='function'?o.col(i/n):o.col,o.kind||0,i/n,j/seg)); } }
    for(let i=0;i<n;i++) for(let j=0;j<seg;j++){ const a=g[i*(seg+1)+j],b=g[(i+1)*(seg+1)+j]; A.i.push(a,b+1,b,a,a+1,b+1); } };
  const zOn=(x,y,off=0)=>{ let z=.34; for(let i=0;i<60;i++){ const d=dSkull(x,y,z); if(d<.0004) break; z-=d*.9; if(z<-.1) break; } return z+off; };
  /* --- eyes --- */
  const eyes=[]; for(const s of [1,-1]){
    const z=zOn(EYE.x*s,EYE.y), e=.004, nz=norm([dSkull(EYE.x*s+e,EYE.y,z)-dSkull(EYE.x*s-e,EYE.y,z),dSkull(EYE.x*s,EYE.y+e,z)-dSkull(EYE.x*s,EYE.y-e,z),dSkull(EYE.x*s,EYE.y,z+e)-dSkull(EYE.x*s,EYE.y,z-e)]);
    const Z=norm([nz[0]*.62,nz[1]*.35+.0,nz[2]]), X=norm(cross([0,1,0],Z)), Y=cross(Z,X);
    const c=add([EYE.x*s,EYE.y,z],Z,-.0345), R=EYE.R, sy=1.06;
    const on=(a,f)=>{ const q=[Math.cos(a)*Math.sin(f),Math.sin(a)*Math.sin(f)*sy,Math.cos(f)]; return [0,1,2].map(i=>c[i]+R*(X[i]*q[0]+Y[i]*q[1]+Z[i]*q[2])); };
    const ring=[],fi=[]; const M=56; for(let i=0;i<M;i++){ const a=i/M*TAU; let l=.25,h=1.5; for(let b=0;b<18;b++){ const m=(l+h)/2,q=on(a,m); if(dSkull(q[0],q[1],q[2])<0) h=m; else l=m; } fi.push((l+h)/2); }
    for(let i=0;i<M;i++){ let f=0; for(let d=-3;d<=3;d++) f+=fi[(i+d+M)%M]/7; ring.push(fromH(on(i/M*TAU,f-.015))); } ring.push(ring[0]);
    const top=t=>{ const a=t*TAU; return ss(-.2,.9,Math.sin(a))*.0027+ss(.2,1,Math.cos(a)*s)*ss(-.6,.3,Math.sin(a))*.0012; };
    tube(ring,t=>.0026+top(t),8,{col:hex('#2a1107'),kind:4,closed:true,up:dirH(Z)});
    eyes.push({c:fromH(c),X:dirH(X),Y:dirH(Y),Z:dirH(Z),R,sy,s});
  }
  /* --- nose --- */
  { const nz=zOn(0,-.064)-.004; surf((u,v)=>{ const a=v*TAU,f=u*Math.PI, x=Math.sin(f)*Math.cos(a),y=Math.sin(f)*Math.sin(a),z=Math.cos(f); const w=.0275*(1+.42*y)*(1-.22*Math.max(0,y)*Math.abs(x)), dip=-.004*Math.exp(-x*x*14)*Math.max(0,-y)*0;
      return fromH([x*w,-.0635+y*.0165+.0035*Math.abs(x)*Math.max(0,y)+dip,nz+z*.0165-.004*Math.abs(x)-y*.002]); },18,24,{col:(u,v)=>{ const a=v*TAU,f=u*Math.PI,x=Math.sin(f)*Math.cos(a),y=Math.sin(f)*Math.sin(a),z=Math.cos(f); const nd=Math.hypot((Math.abs(x)-.5)/.26,(y+.5)/.2); const d=ss(1.3,.7,nd)*(z>0?1:0); return lerp3(hex('#fba79b'),hex('#9c4038'),d); },kind:2}); }
  /* --- mouth: short stem and a smile on each side --- */
  { const L=(pts,r)=>tube(pts.map(q=>fromH([q[0],q[1],zOn(q[0],q[1],.0012+.0068*Math.exp(-Math.pow(q[0]/.011,2))*ss(-.078,-.092,q[1]))])),r,6,{col:hex('#8a4a30'),kind:0,up:dirH([0,0,1])});
    const st=[]; for(let i=0;i<=6;i++) st.push([0,lerp(-.077,-.1035,i/6)]); L(st,t=>.0015);
    for(const s of [1,-1]){ const q=[]; for(let i=0;i<=18;i++){ const t=i/18; q.push([s*.064*t,-.1035-.0165*Math.sin(Math.PI*Math.min(1,t*.92+.02))+.0135*t*t*t]); } L(q,t=>.0017*(1-ss(.6,1,t)*.75)); } }
  /* --- whiskers --- */
  { const R=rng(5); for(const s of [1,-1]){
      [[.062,-.085,.2,.045,.012],[.067,-.097,.2,-.015,.028],[.06,-.11,.175,-.075,.035]].forEach(([x,y,len,up,dr])=>{ const b=[s*x,y,zOn(s*x,y)-.004],pts=[]; for(let i=0;i<=12;i++){ const t=i/12; pts.push(fromH([b[0]+s*len*t*.93,b[1]+up*t-dr*t*t*1.5,b[2]+.03*t-.1*t*t])); } tube(pts,t=>.00115*(1-t)+.0003,4,{col:hex('#fff3de'),kind:3}); });
      [[.07,.07,.085,.09],[.095,.066,.075,.07]].forEach(([x,y,len,up])=>{ const b=[s*x,y,zOn(s*x,y)-.004],pts=[]; for(let i=0;i<=8;i++){ const t=i/8; pts.push(fromH([b[0]+s*len*t*.7,b[1]+up*t-.02*t*t,b[2]+.04*t-.03*t*t])); } tube(pts,t=>.0008*(1-t)+.0003,4,{col:hex('#fff0d8'),kind:3}); }); } }
  /* --- ear tufts: curved blades from the inner edge --- */
  { const R=rng(11); for(const s of [1,-1]) for(let i=0;i<112;i++){ const t=i/111, ey=lerp(-.005,.165,t)+(R()-.5)*.02, ew=Math.sqrt(.253-(ey+.062)*(ey+.062))-.411+.004;
      const ex0=-ew*(.95-.42*R()*R()), ez0=4.2*ex0*ex0-.014+.012, L=lerp(.088,.045,t)*(.6+R()*.55), aim=lerp(-.35,.8,t)+(R()-.5)*.7, dr=.01+R()*.022, lift=.006+R()*.012;
      const E=(x,y,z)=>{ const q=add(add(add(EAR_B,EAR_X,x),EAR_Y,y),EAR_Z,z); return fromH([q[0]*s,q[1],q[2]]); };
      const pts=[]; for(let k=0;k<=4;k++){ const u=k/4; pts.push(E(ex0+Math.cos(aim)*L*u,ey+Math.sin(aim)*L*u-dr*u*u,ez0+.008+lift*Math.sin(u*2.4))); }
      const base=hex('#f0cf9f'),tip=hex('#fff6e8'); tube(pts,u=>.0023*(1-u*u)+.0002,3,{col:u=>lerp3(base,tip,u),kind:3,w:[1,0,s,0]}); } }
  /* --- neckerchief --- */
  { const W=[.3,0,0,0], red=hex('#cb3a30'), {c,up,f}=SCARF, right=[1,0,0]; const A0=.2;
    const rad=[]; const RN=64; for(let i=0;i<RN;i++){ const a=i/RN*TAU, d=add([0,0,0].map((_,k)=>right[k]*Math.sin(a)),f,Math.cos(a)); let r=.04; for(let k=0;k<40;k++){ const q=add(c,d,r),v=dTorso(q[0],q[1],q[2]); r-=v*.8; if(Math.abs(v)<.0005) break; } rad.push(clamp(r,.08,.17)); }
    const sR=rad.map((_,i)=>{ let s=0; for(let d=-5;d<=5;d++) s+=rad[(i+d+RN)%RN]; return s/11; });
    const rAt=u=>{ const g=((u%1)+1)%1*RN,i=g|0,t=g-i; return lerp(sR[i%RN],sR[(i+1)%RN],t); };
    const ringP=u=>{ const a=u*TAU, d=add([0,0,0].map((_,k)=>right[k]*Math.sin(a)),f,Math.cos(a)), near=Math.exp(-Math.pow(Math.atan2(Math.sin(a-A0),Math.cos(a-A0))/.3,2)); return {p:add(add(c,d,rAt(u)+.011),up,.006*Math.cos(a-2.6)-.008*near),d,near}; };
    surf((u,v)=>{ const {p,d,near}=ringP(u), a=v*TAU, h=lerp(.043,.024,near), t=lerp(.021,.02,near); const ca=Math.cos(a),sa=Math.sin(a);
      const fo=Math.abs(Math.sin(sa*2.5+Math.sin(u*TAU*2+.6)*.85+u*Math.PI)), fold=.82+(.42*Math.pow(fo,.6)+.06*Math.sin(u*TAU*5+sa*4))*Math.max(0,ca)*(1-.5*near); return add(add(p,d,t*ca*fold-.006*sa),up,h*sa*(1+.05*Math.sin(u*TAU*3+1))); },100,36,{col:(u,v)=>{ const a=v*TAU,sa=Math.sin(a),ca=Math.cos(a),fo=Math.abs(Math.sin(sa*2.5+Math.sin(u*TAU*2+.6)*.85+u*Math.PI)); return red.map(q=>q*lerp(1,.42+.58*ss(0,.62,fo),Math.max(0,ca))*(.6+.4*ss(-.95,-.3,sa))); },kind:1,w:W,us:70,vs:18,flip:false});
    const kp=ringP(A0/TAU), out=kp.d, side=norm(cross(up,out)), K=add(add(kp.p,out,.017),up,-.004);
    const loc=(x,y,z)=>add(add(add(K,side,x),up,y),out,z);
    surf((u,v)=>{ const fi=u*Math.PI,a=v*TAU,x=Math.sin(fi)*Math.cos(a),y=Math.cos(fi),z=Math.sin(fi)*Math.sin(a); const rr=1+.1*Math.sin(x*7+y*2.2)*(1-Math.abs(y)*.6); const tw=.25*y; return loc((x*.031*rr+z*tw*.01)*(1+.06*y),y*.036*(1-.1*x*x),z*.027*rr); },22,32,{col:red,kind:1,w:W,us:14,vs:22,flip:true});
    /* two wraps over the knot */
    surf((u,v)=>{ const a=(u*1.15-.08)*Math.PI+Math.PI*.46, b=v*TAU; const cx=-.006+.013*Math.cos(b), rr=.034+.0075*Math.sin(b); return loc(cx+.012*Math.sin(a),-Math.cos(a+1.57)*.0+Math.sin(a-1.57)*-rr*1.05,-Math.cos(a-1.57+Math.PI)*rr*.86); },26,14,{col:red,kind:1,w:W,us:12,vs:8,flip:true});
    const leaf=(dir,len,wd,curl,ph,tw)=>{ const D=norm(dir), path=s=>{ let q=loc(D[0]*len*s+curl*s*s*.02,-.012+D[1]*len*s,-.004+.012*Math.sin(s*2.4)+D[2]*len*s); for(let k=0;k<4;k++){ const v=sdf(q[0],q[1],q[2]); const want=.040-.02*Math.exp(-s*9); if(v<want) q=add(q,out,(want-v)*.9); } return q; };
      const Wd=norm([D[1]*-1,D[0],0]); let wdir=add([0,0,0].map((_,k)=>side[k]*Wd[0]),up,Wd[1]); wdir=norm(add(wdir,out,tw));
      surf((u,v)=>{ const s=u,a=v*TAU, w=wd*1.78*Math.pow(s+.02,.72)*Math.pow(1-s,.62)+.0045*(1-s), q=path(s); const x=Math.cos(a), T=.0016+.0075*(1-s); const bend=.011*Math.cos(x*2.9+ph)*Math.sin(Math.PI*Math.min(1,s*1.1))+.004*Math.sin(x*7+s*5+ph); return add(add(q,wdir,w*x),out,T*Math.sin(a)+bend*(.4+.6*Math.min(1,w/.02))-.016*x*x*s); },34,26,{col:red,kind:1,w:W,us:26,vs:24,flip:true}); };
    leaf([-.16,-1,.1],.152,.040,-.4,.4,.34); leaf([.52,-.86,.06],.158,.040,1,2.2,.1);
  }
  return {p:new Float32Array(A.p),n:new Float32Array(A.n),w:new Float32Array(A.w),c:new Float32Array(A.c),k:new Float32Array(A.k),idx:new Uint32Array(A.i),eyes};
}
function eyeGeo(eyes){
  const p=[],n=[],d=[],i=[],NU=20,NV=44; for(const e of eyes){ const base=p.length/3;
    for(let a=0;a<=NU;a++) for(let b=0;b<=NV;b++){ const f=a/NU*1.45,t=b/NV*TAU, q=[Math.sin(f)*Math.cos(t),Math.sin(f)*Math.sin(t),Math.cos(f)]; for(let k=0;k<3;k++) p.push(e.c[k]+e.R*(e.X[k]*q[0]+e.Y[k]*q[1]*e.sy+e.Z[k]*q[2])); for(let k=0;k<3;k++) n.push(e.X[k]*q[0]+e.Y[k]*q[1]+e.Z[k]*q[2]); d.push(q[0],q[1],q[2],e.s); }
    for(let a=0;a<NU;a++) for(let b=0;b<NV;b++){ const o=base+a*(NV+1)+b; i.push(o,o+NV+1,o+NV+2,o,o+NV+2,o+1); } }
  return {p:new Float32Array(p),n:new Float32Array(n),d:new Float32Array(d),idx:new Uint32Array(i)};
}
/* tileable 3D noise: R strand noise, G soft, B softer, A very soft */
function noise3(){ const N=48,o=new Uint8Array(N*N*N*4),R=rng(3); for(let i=0;i<N*N*N;i++) o[i*4]=R()*255;
  [8,4,12].forEach((c,ch)=>{ const g=new Float32Array(c*c*c); for(let i=0;i<g.length;i++) g[i]=R(); const s=N/c, L=[]; for(let i=0;i<N;i++){ const f=i/s,k=f|0,t=f-k; L.push([k,(k+1)%c,t*t*(3-2*t)]); }
    const C=ch+1; for(let z=0;z<N;z++){ const [a,b,t]=L[z]; for(let y=0;y<N;y++){ const [d,e,u]=L[y]; for(let x=0;x<N;x++){ const [f,h,v]=L[x]; const q=(X,Y,Z)=>g[X+c*(Y+c*Z)]; const m=(Z)=>{ const A=q(f,d,Z)+(q(h,d,Z)-q(f,d,Z))*v,B=q(f,e,Z)+(q(h,e,Z)-q(f,e,Z))*v; return A+(B-A)*u; }; const A=m(a),B=m(b); o[(x+N*(y+N*z))*4+C]=(A+(B-A)*t)*255; } } } });
  return {N,o}; }

async function cpu(){ if(memo) return memo; const t0=performance.now();
  const pt=parts(); await rest(); const nz=noise3(); await rest(); const bd=await body(.0170);
  const fur=[]; for(let i=0;i<bd.idx.length;i+=3){ const a=bd.idx[i],b=bd.idx[i+1],c=bd.idx[i+2]; if(Math.max(bd.aC[a*4],bd.aC[b*4],bd.aC[c*4])>.0022) fur.push(a,b,c); }
  const eg=eyeGeo(pt.eyes); await rest();
  /* wire edges + points over body, neckerchief and eyes */
  const wp=[],ww=[],wi=[]; const addW=(p,w,idx,step)=>{ const b=wp.length/3; for(let i=0;i<p.length;i++) wp.push(p[i]); for(let i=0;i<p.length/3;i++) for(let k=0;k<4;k++) ww.push(typeof w==='function'?w(i,k):w[i*4+k]); const seen=new Set(),n=p.length/3; for(let i=0;i<idx.length;i+=3) for(let e=0;e<3;e++){ const x=idx[i+e],y=idx[i+(e+1)%3]; if(x<y||true){ const a=Math.min(x,y),c=Math.max(x,y),key=a*n+c; if(seen.has(key)) continue; seen.add(key); if(e!==2||step) wi.push(b+a,b+c); } } };
  addW(bd.p,bd.aW,bd.idx,false); addW(eg.p,(i,k)=>k?0:1,eg.idx,false);
  const R=rng(21),cp=[],cw=[],cr=[]; const NP=7200; for(let i=0;i<NP;i++){ let p,w; if(i%9===0){ const k=(R()*pt.p.length/3)|0; p=[pt.p[k*3],pt.p[k*3+1],pt.p[k*3+2]]; w=[0,1,2,3].map(q=>pt.w[k*4+q]); } else { const f=((R()*bd.idx.length/3)|0)*3; let a=R(),b=R(); if(a+b>1){ a=1-a; b=1-b; } const A=bd.idx[f],B=bd.idx[f+1],C=bd.idx[f+2]; p=[0,1,2].map(q=>bd.p[A*3+q]*(1-a-b)+bd.p[B*3+q]*a+bd.p[C*3+q]*b+bd.n[A*3+q]*.006); w=[0,1,2,3].map(q=>bd.aW[A*4+q]); }
    cp.push(...p); cw.push(...w); cr.push(R(),R(),R(),R()); }
  memo={bd,pt,nz,eg,fur:new Uint32Array(fur),wire:{p:new Float32Array(wp),w:new Float32Array(ww),idx:new Uint32Array(wi)},pts:{p:new Float32Array(cp),w:new Float32Array(cw),r:new Float32Array(cr)},ms:0};
  memo.ms=performance.now()-t0; return memo;
}

/* ================= shaders ================= */
const DEFORM=`
uniform mat3 uHeadM; uniform vec3 uNeck; uniform vec3 uTail; uniform vec2 uEar; uniform float uBreath; uniform vec3 uEarB[2]; uniform vec3 uEarA; uniform float uWag;
vec3 rotA(vec3 v,vec3 k,float a){ float c=cos(a),s=sin(a); return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c); }
void deform(inout vec3 p,inout vec3 n,vec4 w){
  float el=max(w.z,0.), er=max(-w.z,0.);
  if(el>0.){ float a=uEar.x*el; p=rotA(p-uEarB[0],uEarA,a)+uEarB[0]; n=rotA(n,uEarA,a); }
  if(er>0.){ float a=-uEar.y*er; p=rotA(p-uEarB[1],uEarA,a)+uEarB[1]; n=rotA(n,uEarA,a); }
  if(w.y>0.){ vec3 b=vec3(0.,.375,-.25); float t=w.y*w.y*(1.5-.5*w.y); p=rotA(p-b,vec3(0.,1.,0.),uTail.x*t)+b; n=rotA(n,vec3(0.,1.,0.),uTail.x*t);
    vec3 b2=vec3(-.05,.47,-.46); float t2=smoothstep(.45,1.,w.y); p=rotA(p-b2,normalize(vec3(.25,0.,-.97)),uTail.y*t2)+b2; p=rotA(p-b,vec3(1.,0.,0.),uTail.z*t)+b; }
  float br=w.w*smoothstep(.15,.35,p.y); p+=n*br*uBreath*.0075; p.y+=uBreath*.004*smoothstep(.2,.5,p.y);
  p=mix(p,uHeadM*(p-uNeck)+uNeck,w.x); n=mix(n,uHeadM*n,w.x);
}`;
const COMMON=`
precision highp float; precision highp sampler3D;
uniform float uP; uniform sampler3D uNoise;
vec3 lin(vec3 c){ return c*(c*(c*.305306011+.682171111)+.012522878); }
vec3 holo(float y){ vec3 a=vec3(.996,.871,.4),b=vec3(.925,.886,.565),c=vec3(.624,.863,.808); return y<.5?mix(a,b,y*2.):mix(b,c,y*2.-1.); }
float edgeY(float a,float b){ return mix(-.14,1.16,smoothstep(a,b,uP)); }
float below(float y,float e){ return 1.-smoothstep(e-.05,e+.05,y); }
vec3 lit(vec3 alb,vec3 N,vec3 V,float ao,float wrap){
  float d1=clamp((dot(N,normalize(vec3(-.45,.66,.72)))+wrap)/(1.+wrap),0.,1.), d2=clamp((dot(N,normalize(vec3(.8,.12,.6)))+.5)/1.5,0.,1.);
  vec3 amb=mix(vec3(.52,.29,.17),vec3(.64,.52,.45),N.y*.5+.5);
  return alb*(vec3(1.,.93,.83)*1.30*d1*mix(.5,1.,ao)+vec3(1.,.7,.46)*.20*d2*ao+amb*.46*ao*mix(ao,1.,.25));
}
vec3 rimL(vec3 N,vec3 V,float ao){ float f=1.-clamp(dot(N,V),0.,1.); float sd=smoothstep(.1,.85,abs(N.x))+.7*smoothstep(.25,.95,N.y); return vec3(1.,.52,.17)*(f*f*f*1.35+f*f*.18)*sd*(.25+.75*ao); }
vec3 out3(vec3 c){ c*=.86; float l=dot(c,vec3(.3,.55,.15)); c=mix(vec3(l),c,1.08); c=max(c,0.); c=c*(1.+c*.16)/(1.+c*.42); return pow(clamp(c,0.,1.),vec3(1./2.2)); }
vec3 clay(vec3 N,vec3 V,float ao){ return out3(lit(vec3(.46,.425,.40),N,V,ao,.15)+rimL(N,V,ao)*.22); }
vec3 sweep(vec3 c,float y,float a,float b){ float e=edgeY(a,b), on=step(a,uP)*step(uP,b-.0005); float g=exp(-pow((y-e)/.035,2.))*on; return c+holo(clamp(y,0.,1.))*g*.9; }
const float SA=.53,SB=.67,CA=.8,CB=1.;
`;
const FURV=`
attribute vec4 aW; attribute vec4 aC; attribute vec4 aM;
varying vec3 vP,vN,vV,vD; varying vec4 vW,vC; varying vec2 vI;
uniform vec3 uHC; uniform mat3 uHT; varying vec3 vQ;
#ifdef SHELL
attribute float aShell;
#endif
uniform float uFur; uniform float uSway;
${DEFORM}
void main(){ vec3 p=position,n=normal; float h=0.;
#ifdef SHELL
  h=aShell; float L=aC.x*uFur; float cm=h*h*(1.2-.2*h);
  p+=n*L*h*(1.-.28*h)+aM.xyz*L*cm*.95; p.y-=L*cm*.16*(1.-aW.x); p+=aM.xyz*L*h*h*.12*sin(uSway+p.x*11.+p.y*7.+p.z*5.);
#endif
  vP=position; vD=aM.xyz; vQ=uHT*(position-uHC); vW=aW; vC=aC; vI=vec2(aM.w,h);
  deform(p,n,aW); vec4 m=modelViewMatrix*vec4(p,1.); vV=m.xyz; vN=normalMatrix*n; gl_Position=projectionMatrix*m; }`;
const FURF=COMMON+`
varying vec3 vP,vN,vV,vQ,vD; varying vec4 vW,vC; varying vec2 vI; uniform float uSolidFill;
float st(float ph,float w,float s){ float a=abs(fract(ph)-.5)*2.; return 1.-smoothstep(w-s,w+s,a); }
/* coat: returns linear albedo */
vec3 coat(vec3 p,vec3 q,vec4 w,vec4 c,vec4 nz,vec4 nf,out float crm){
  float nL=nz.g-.5, nM=nz.a-.5, nS=nf.g-.5;
  vec3 base=mix(vec3(.885,.540,.225),vec3(.955,.665,.345),clamp(.5+nL*.8+nS*.7,0.,1.));
  vec3 drk=mix(vec3(.665,.295,.070),vec3(.760,.380,.120),clamp(.5+nS*1.4,0.,1.));
  vec3 cream=mix(vec3(.965,.870,.735),vec3(1.,.945,.850),clamp(.5+nL+nS*.6,0.,1.));
  float head=w.x, leg=c.z, tail=c.w, body=clamp(1.-head-tail,0.,1.);
  float s=0.; crm=0.; float brw=0.;
  /* flanks */
  float by=smoothstep(.17,.27,p.y+nL*.05);
  float ph=p.z*13.6+.4*sin(p.y*7.+.4)+nL*.85+nM*.25+nS*.12;
  float fl=st(ph,.40+nM*.3,.24)*by*(1.-smoothstep(.2,.26,p.z)*.75);
  fl=max(fl,(1.-smoothstep(.012,.04,abs(p.x)+nS*.02))*smoothstep(.42,.47,p.y)*.75);
  float lg=st(p.y*15.5+.25*sin(p.z*22.)+nL*.55+nS*.14,.40+nM*.3,.24)*smoothstep(.075,.11,p.y)*(1.-smoothstep(.36,.42,p.y));
  s=mix(fl,lg,smoothstep(.25,.75,leg))*body;
  s=max(s,tail*st(w.y*7.2+.12+nL*.3+nS*.12,.48+nM*.2,.24)*(1.-smoothstep(.74,.8,w.y)));
  /* body cream */
  float wide=mix(.018,.112,smoothstep(.17,.44,p.y));
  float chest=(1.-smoothstep(-.022,.022,abs(p.x)-wide+nL*.06+nS*.045))*smoothstep(.13,.21,p.z)*(1.-smoothstep(.45,.9,leg)*.9);
  float belly=(1.-smoothstep(.2,.262,p.y+nL*.05+nS*.04))*(1.-smoothstep(.2,.6,leg));
  float paw=1.-smoothstep(.083,.105,p.y+nL*.03+nS*.035);
  crm=max(max(chest,belly)*(1.-tail)*(1.-head),paw*(1.-tail)*(1.-head));
  crm=max(crm,tail*smoothstep(.745,.80,w.y+nL*.05+nS*.06));
  if(head>.02){
    float ax=abs(q.x), y=q.y, front=smoothstep(.0,.07,q.z);
    /* forehead fan */
    float u=ax/(.30+3.6*max(y,.0)), fs=0.;
    float fu=u/.056+nM*.35+nS*.22; float k=floor(fu);
    float yl=mix(.045,.075,clamp(k*.5,0.,1.));
    fs=st(fu,.46-.1*k,.16)*smoothstep(yl-.012,yl+.035,y+nS*.02)*(1.-step(2.5,k))*smoothstep(-.10,.0,q.z+y*.55-.02);
    /* back of the head: broken bands */
    float bk=st(q.y*9.+nL*1.1+nS*.25,.34+nM*.3,.2)*(1.-smoothstep(-.05,.02,q.z))*(1.-smoothstep(.07,.11,y))*.75;
    /* cheeks */
    float ck=st((y+.55*(ax-.15)+.02)*17.+nL*.6+nS*.25,.34+nM*.25,.18)*smoothstep(.142,.168,ax+nS*.015)*(1.-smoothstep(.02,.045,y))*smoothstep(-.15,-.12,y)*smoothstep(-.03,.03,q.z);
    /* brows */
    vec2 b=vec2(ax-.09,y+.004); float br=1.-smoothstep(.0065,.0135,abs(length(b*vec2(.92,1.))-.0835)+nS*.005+smoothstep(.012,.05,abs(b.x-.006))*.011); br*=step(.03,b.y)*front;
    float hs=max(fs,max(bk,ck))*(1.-abs(w.z));
    float cp=1.-smoothstep(-.014,.014,length(vec2((ax-.078)/1.02,(y-.019)))-.056+nL*.014+nS*.010);
    cp*=smoothstep(.016,.034,ax+nS*.008)*front; brw=br*.85*head;
    float mz=1.-smoothstep(-.02,.02,length(vec2(ax/1.55,(y+.142)/.90))-.098+nL*.03+nS*.02);
    mz=max(mz*smoothstep(-.02,.05,q.z),(1.-smoothstep(-.155,-.125,y+nL*.02))*smoothstep(-.08,.02,q.z));
    float br2=(1.-smoothstep(.019,.032,ax+nS*.006+.16*max(0.,-y-.04)))*smoothstep(-.085,-.06,y); mz*=1.-br2;
    float hc=max(cp,mz); hs*=1.-hc;
    s=mix(s,hs,head); crm=max(crm*(1.-head),hc*head);
  }
  s*=1.-crm; crm*=1.-brw; s=max(s,brw);
  vec3 col=mix(base,drk,clamp(s*.92,0.,1.));
  col=mix(col,cream,crm);
  return lin(col);
}
void main(){
  vec3 V=normalize(-vV), N=normalize(vN); float y=vP.y, h=vI.y;
  vec4 nz=texture(uNoise,vP*1.35), nf=texture(uNoise,vP*8.3+.31);
  float yw=y+(nz.g-.5)*.07;
  float sol=below(yw,edgeY(SA,SB)), colr=below(yw,edgeY(CA,CB));
#ifdef SHELL
  if(colr<.01) discard;
  vec3 cd=vD*.0026; float s=(texture(uNoise,(vP-cd)*10.5).r+texture(uNoise,vP*10.5).r+texture(uNoise,(vP+cd)*10.5).r)/3.; s=(s-.5)*2.35+.5+(nf.b-.5)*.18;
  float thr=mix(.04,.98,pow(h,.9))+(nf.a-.5)*.26*h+(1.-colr)*1.2;
  float al=smoothstep(thr-.2,thr+.16,s);
  float fz=1.-clamp(dot(N,V),0.,1.); al*=1.-.5*h*smoothstep(.6,1.,fz);
  if(al<.06) discard;
#endif
  float crm; vec3 alb=coat(vP,vQ,vW,vC,nz,nf,crm);
  float inE=smoothstep(-.05,.45,vI.x);
  vec3 pink=lin(mix(vec3(.90,.56,.48),vec3(.965,.70,.62),clamp(smoothstep(.02,.16,vQ.y-.09)*.7+.3*nz.g,0.,1.)));
  float lat=abs(vQ.x)-.143-.387*(vQ.y-.097); pink=mix(pink,lin(vec3(.97,.87,.74)),(1.-smoothstep(-.062,-.012,lat+(nz.g-.5)*.02))*.8);
  alb=mix(alb,pink,inE*step(.2,abs(vW.z)));
  /* tip of each ear a little deeper */
  float ao=vC.y;
  /* toes */
  float ax=abs(vP.x), pf=step(0.,vP.z); float cx=mix(.096,.084,pf), dz=mix(vP.z+.16,vP.z-.245,pf), gp=mix(.025,.027,pf);
  float tx=abs(abs(ax-cx)-.0); float l0=abs(tx), l1=abs(tx-gp); float ln=min(l0,l1);
  float toe=(1.-smoothstep(.0022,.0062,ln))*smoothstep(-.012,.014,dz)*(1.-smoothstep(.04,.06,y))*step(vW.x,.2)*(1.-vC.w);
  alb*=1.-.45*toe;
#ifdef SHELL
  float root=mix(.74,1.08,smoothstep(0.,.9,h)); alb*=mix(1.,root,smoothstep(.003,.02,vC.x))*(.94+.16*(s-.5));
#else
  alb*=mix(1.,.74,smoothstep(.003,.02,vC.x)*colr);
#endif
  vec3 c=lit(alb,N,V,ao,.26);
  float hh=h;
#ifndef SHELL
  hh=.3;
#endif
  c+=rimL(N,V,ao)*mix(.55,1.9,hh)*(1.-.35*inE)*(1.-.5*abs(vW.z));
  c+=alb*pow(1.-clamp(dot(N,V),0.,1.),1.6)*.32*vec3(1.,.84,.62);
  c+=inE*vec3(.30,.10,.05)*.28*ao;
  vec3 fin=out3(c);
  vec3 cl=clay(N,V,ao);
#ifdef SHELL
  fin=sweep(fin,yw,CA,CB); gl_FragColor=vec4(fin,al);
#else
  vec3 o=mix(cl,fin,colr); float a=1.;
  if(uP<.999){
    float f=1.-clamp(dot(N,V),0.,1.); float on=smoothstep(.3,.42,uP);
    vec3 g=holo(clamp(y,0.,1.)); vec3 hf=vec3(.035,.026,.024)+g*(f*f*.45); float ha=on*(.62+.3*f);
    o=mix(hf,o,sol); a=mix(ha,1.,sol); o=sweep(sweep(o,yw,SA,SB),yw,CA,CB);
    if(a<.01) discard;
  }
  gl_FragColor=vec4(o,a);
#endif
}`;
const PARTV=`attribute vec4 aW; attribute vec3 aCol; attribute vec3 aK; varying vec3 vP,vN,vV,vCol,vK;
${DEFORM}
void main(){ vec3 p=position,n=normal; vP=position; vCol=aCol; vK=aK; deform(p,n,aW); vec4 m=modelViewMatrix*vec4(p,1.); vV=m.xyz; vN=normalMatrix*n; gl_Position=projectionMatrix*m; }`;
const PARTF=COMMON+`varying vec3 vP,vN,vV,vCol,vK;
void main(){ vec3 V=normalize(-vV),N=normalize(vN); if(dot(N,V)<0.&&!gl_FrontFacing) N=-N; float y=vP.y; vec4 nz=texture(uNoise,vP*1.35);
  float yw=y+(nz.g-.5)*.07, sol=below(yw,edgeY(SA,SB)), colr=below(yw,edgeY(CA,CB)); if(sol<.5) discard;
  vec3 alb=vCol,c; float k=vK.x;
  if(k<.5||k>3.5){ c=lit(alb,N,V,.9,.2); if(k>3.5){ vec3 Hh=normalize(normalize(vec3(-.35,.75,.6))+V); c+=pow(max(dot(N,Hh),0.),40.)*.25; } }
  else if(k<1.5){
    vec2 uv=vK.yz*1.25; float wv=sin(uv.x*6.283)*sin(uv.y*6.283); float fw=fwidth(uv.x)+fwidth(uv.y); wv*=1.-smoothstep(.35,.9,fw);
    float nn=texture(uNoise,vP*9.).r-.5; alb*=1.+wv*.2+nn*.16+(nz.a-.5)*.2;
    float ao=mix(.55,1.,smoothstep(-.35,.5,N.y*.4+N.z*.6+.2));
    c=lit(alb,N,V,ao,.18); float f=1.-clamp(dot(N,V),0.,1.); c=c*.82+alb*f*f*.25+rimL(N,V,1.)*.10;
    vec3 Hh=normalize(normalize(vec3(-.45,.75,.6))+V); c+=alb*pow(max(dot(N,Hh),0.),14.)*.22;
  } else if(k<2.5){ c=lit(alb,N,V,1.,.25); vec3 Hh=normalize(normalize(vec3(-.3,.7,.65))+V); c+=pow(max(dot(N,Hh),0.),60.)*.55+alb*.08; }
  else { c=lit(alb,N,V,1.,.8)+rimL(N,V,1.)*.4; }
  vec3 o=mix(clay(N,V,.9),out3(c),colr); o=sweep(sweep(o,yw,SA,SB),yw,CA,CB); gl_FragColor=vec4(o,1.); }`;
const EYEV=`attribute vec4 aD; varying vec3 vP,vN,vV; varying vec4 vD;
${DEFORM}
void main(){ vec3 p=position,n=normal; vP=position; vD=aD; deform(p,n,vec4(1.,0.,0.,0.)); vec4 m=modelViewMatrix*vec4(p,1.); vV=m.xyz; vN=normalMatrix*n; gl_Position=projectionMatrix*m; }`;
const EYEF=COMMON+`varying vec3 vP,vN,vV; varying vec4 vD; uniform vec4 uGaze; uniform vec2 uLid;
void main(){ vec3 V=normalize(-vV),N=normalize(vN),d=normalize(vD.xyz); float y=vP.y; vec4 nz=texture(uNoise,vP*1.35); float yw=y+(nz.g-.5)*.07, sol=below(yw,edgeY(SA,SB)), colr=below(yw,edgeY(CA,CB)); if(sol<.5) discard;
  vec2 g=vD.w>0.?uGaze.xy:uGaze.zw; vec3 gd=normalize(vec3(sin(g.x)*cos(g.y),sin(g.y),cos(g.x)*cos(g.y)));
  float a=acos(clamp(dot(d,gd),-1.,1.)); vec3 rel=d-gd*dot(d,gd); float px=fwidth(a)+.006;
  float ri=.80, rp=.54;
  vec3 scl=lin(vec3(1.,.975,.94))*(1.-.35*smoothstep(.35,.95,d.y+.15*abs(d.x)));
  float t=clamp((a-rp)/(ri-rp),0.,1.); float spoke=texture(uNoise,vec3(normalize(rel+1e-5)*.55+.3)).g;
  vec3 iris=mix(lin(vec3(.56,.30,.075)),lin(vec3(.36,.165,.035)),smoothstep(.35,1.,t)); iris=mix(iris,lin(vec3(.80,.48,.13)),smoothstep(.25,-.65,rel.y/ri)*(.55+.45*spoke)*(1.-smoothstep(.55,1.,t))); iris*=.72+.5*spoke;
  iris*=1.-.65*smoothstep(.0,.6,rel.y/ri);
  vec3 col=mix(scl,lin(vec3(.11,.045,.015)),(1.-smoothstep(ri-.005,ri+px+.02,a)));
  col=mix(col,iris,1.-smoothstep(ri-.075-px,ri-.045,a));
  col=mix(col,vec3(.004,.0025,.002),1.-smoothstep(rp-.01,rp+px+.03,a));
  float dk=1.-.55*smoothstep(.1,.85,d.y)*(1.-smoothstep(.95,1.2,length(d.xy)));
  float irisM=1.-smoothstep(ri-.02,ri+.02,a);
  vec3 c=col*mix(1.15,1.3,irisM)*mix(1.,.8,smoothstep(.3,.9,d.y));
  c*=mix(1.,clamp(.45+.75*dot(N,normalize(vec3(-.2,.5,.8))),0.,1.2),1.-irisM*.7);
  vec3 R=reflect(-V,N); float f=pow(1.-clamp(dot(N,V),0.,1.),4.);
  c+=vec3(.020,.015,.012)*smoothstep(.2,.9,R.y)*smoothstep(1.,.2,abs(R.x))*irisM+vec3(1.,.5,.15)*.18*f;
  vec3 h1=normalize(vec3(.20,.36,.91)), h2=normalize(vec3(-.26,-.22,.94)); float q1=acos(clamp(dot(N,h1),-1.,1.)), q2=acos(clamp(dot(N,h2),-1.,1.));
  float hl=1.-smoothstep(.115-px,.13+px,q1); c=mix(c,vec3(14.),hl); c+=vec3(.9,.62,.38)*(1.-smoothstep(.02,.06,q2))*.28*irisM;
  /* lids */
  float lt=mix(1.25,-.30,uLid.x)-.26*d.x*d.x+.05*d.x*vD.w, lb=mix(-1.25,-.02,uLid.y)-.34*d.x*d.x+.1*uLid.y; float L=max(smoothstep(-.015,.015,d.y-lt),smoothstep(-.015,.015,lb-d.y)); float line=max(1.-smoothstep(.03,.07,abs(d.y-lt)),(1.-smoothstep(.03,.07,abs(d.y-lb)))*step(.01,uLid.y));
  vec3 lidc=lit(lin(vec3(.955,.72,.42)),N,V,.9,.3)*mix(1.,.35,line*.9); c=mix(c,lidc,L); c=mix(c,vec3(.02,.008,.004),line*step(.02,uLid.x+uLid.y)*.9*smoothstep(0.,.1,max(uLid.x,uLid.y)));
  vec3 o=mix(clay(N,V,1.),out3(c),colr); o=sweep(sweep(o,yw,SA,SB),yw,CA,CB); gl_FragColor=vec4(o,1.); }`;
const WIREV=`attribute vec4 aW; varying float vY; varying vec3 vP; uniform float uPush;
${DEFORM}
void main(){ vec3 p=position,n=vec3(0.,1.,0.); vP=p; vY=p.y; deform(p,n,aW); vec4 m=modelViewMatrix*vec4(p,1.); m.xyz*=.9975; gl_Position=projectionMatrix*m; }`;
const WIREF=COMMON+`varying float vY; varying vec3 vP; void main(){ float n=texture(uNoise,vP*2.2).g; float yw=vY+(texture(uNoise,vP*1.35).g-.5)*.07; float on=smoothstep(0.,.18,smoothstep(.3,.5,uP)*1.2-n*.9-.02); float off=below(yw,edgeY(SA,SB)); float a=on*(1.-off)*.62; if(a<.01) discard; gl_FragColor=vec4(holo(clamp(vY,0.,1.)),a); }`;
const PTSV=`attribute vec4 aW; attribute vec4 aR; varying float vA; varying vec3 vC; uniform float uP,uTime,uPx;
${DEFORM}
vec3 holo(float y){ vec3 a=vec3(.996,.871,.4),b=vec3(.925,.886,.565),c=vec3(.624,.863,.808); return y<.5?mix(a,b,y*2.):mix(b,c,y*2.-1.); }
void main(){ vec3 p=position,n=vec3(0.,1.,0.); float y=p.y; deform(p,n,aW);
  float t=clamp((uP/.35-aR.x*.42)/.58,0.,1.); float e=1.-pow(1.-t,3.);
  float th=aR.y*6.2832, ph=acos(2.*aR.z-1.), r=.42+.5*pow(aR.w,.6); vec3 s=vec3(sin(ph)*cos(th)*.62,cos(ph)*.62,sin(ph)*sin(th)*.62)*r*1.25+vec3(0.,.5,0.);
  vec3 q=mix(s,p,e); float sw=(1.-e)*(2.4+aR.x*1.6); float c=cos(sw),sn=sin(sw); q.xz=mat2(c,-sn,sn,c)*q.xz; q.y+=sin(th*3.+uTime*1.2)*.02*(1.-e);
  float born=smoothstep(0.,.12,uP-aR.x*.06); float fade=1.-smoothstep(.40+aR.y*.05,.50+aR.y*.07,uP);
  float tw=.65+.35*sin(uTime*5.+aR.w*40.); vA=born*fade*tw*mix(.62,.5,e); vC=holo(clamp(q.y,0.,1.));
  vec4 m=modelViewMatrix*vec4(q,1.); gl_Position=projectionMatrix*m; gl_PointSize=uPx*(.95+1.7*aR.w*aR.w*aR.w)*mix(1.3,1.,e)/(-m.z); }`;
const PTSF=`precision highp float; varying float vA; varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=(1.-smoothstep(.35,1.,d))*.8+(1.-smoothstep(0.,.5,d))*.5; a*=vA; if(a<.01) discard; gl_FragColor=vec4(vC*1.05,a); }`;
const BGV=`varying vec2 vU; void main(){ vU=position.xy; gl_Position=vec4(position.xy,.9999,1.); }`;
const BGF=`precision highp float; varying vec2 vU; uniform vec2 uAsp; uniform vec2 uCtr; uniform float uGlow; float hs(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){ vec2 p=(vU-uCtr)*uAsp; p.y*=.92; float r=length(p); float g=exp(-r*r*5.2)*.62+exp(-r*r*1.9)*.28; float edge=smoothstep(1.,.72,abs(vU.x))*smoothstep(1.,.7,abs(vU.y)); vec2 ee=1.-vU*vU; edge=smoothstep(0.,.75,ee.x)*smoothstep(0.,.75,ee.y); g*=edge; float a=g*.86*uGlow; a+=(hs(gl_FragCoord.xy)-.5)/255.*1.5*step(.004,a); gl_FragColor=vec4(vec3(.40,.205,.065),max(a,0.)); }`;
const GRV=`varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const GRF=`precision highp float; varying vec3 vP; uniform float uVis,uHop; float hs(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float bl(vec2 p,vec2 c,vec2 r){ vec2 d=(p-c)/r; return exp(-dot(d,d)); }
void main(){ vec2 p=vP.xz; float pool=exp(-dot(p*vec2(1.05,.95),p*vec2(1.05,.95))*5.5);
  float sh=0.; for(int i=0;i<2;i++){ float s=i==0?1.:-1.; sh=max(sh,bl(p,vec2(.084*s,.222),vec2(.085,.1))); sh=max(sh,bl(p,vec2(.096*s,-.18),vec2(.082,.1))); }
  float bd=bl(p,vec2(0.,.0),vec2(.23,.4));
  float s=clamp(sh*.95+bd*.62,0.,1.)*(1.-.55*uHop); float ga=pool*.30*uVis, a=ga*(1.-s)+s*.92*uVis*smoothstep(0.,.35,pool+.25);
  vec3 c=mix(vec3(.36,.185,.065),vec3(.012,.006,.005),a>0.?clamp(s*.92*uVis/max(a,.001),0.,1.):0.); a+=(hs(gl_FragCoord.xy)-.5)/255.*1.5*step(.004,a); gl_FragColor=vec4(c,max(a,0.)); }`;

WK.mochi=async(host,opts={})=>{
  const THREE=await WK.three(), G=await cpu(), SHELLS=opts.shells||11;
  const canvas=document.createElement('canvas'); canvas.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%;display:block;pointer-events:none';
  host.appendChild(canvas);
  const R=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'}); R.setPixelRatio(Math.min(2,window.devicePixelRatio||1)); R.setClearColor(0,0); R.outputColorSpace=THREE.LinearSRGBColorSpace; R.toneMapping=THREE.NoToneMapping; R.info.autoReset=true;
  const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(20,1,.2,30), root=new THREE.Group(), cat=new THREE.Group(); scene.add(root); root.add(cat); cat.position.z=.04; // spin centre
  const nt=new THREE.Data3DTexture(G.nz.o,G.nz.N,G.nz.N,G.nz.N); nt.format=THREE.RGBAFormat; nt.minFilter=THREE.LinearMipmapLinearFilter; nt.magFilter=THREE.LinearFilter; nt.wrapS=nt.wrapT=nt.wrapR=THREE.RepeatWrapping; nt.generateMipmaps=true; nt.unpackAlignment=1; nt.needsUpdate=true;
  const headT=new THREE.Matrix3().set(HM[0],HM[3],HM[6],HM[1],HM[4],HM[7],HM[2],HM[5],HM[8]);
  const eb=s=>{ const q=add(EAR_B,EAR_Y,.0); return new THREE.Vector3(...fromH([q[0]*s,q[1],q[2]])); };
  const U={uP:{value:1},uTime:{value:0},uNoise:{value:nt},uHeadM:{value:new THREE.Matrix3()},uNeck:{value:new THREE.Vector3(...NECK)},uTail:{value:new THREE.Vector3()},uEar:{value:new THREE.Vector2()},uBreath:{value:0},uEarB:{value:[eb(1),eb(-1)]},uEarA:{value:new THREE.Vector3(...dirH([0,0,1]))},uWag:{value:0},uFur:{value:1},uSway:{value:0},uHC:{value:new THREE.Vector3(...HC)},uHT:{value:headT},uGaze:{value:new THREE.Vector4()},uLid:{value:new THREE.Vector2()},uPx:{value:1},uAsp:{value:new THREE.Vector2(1,1)},uCtr:{value:new THREE.Vector2()},uGlow:{value:1},uVis:{value:1},uHop:{value:0},uPush:{value:0},uSolidFill:{value:0}};
  const mats=[],geos=[];
  const M=(vs,fs,o={})=>{ const m=new THREE.ShaderMaterial({uniforms:U,vertexShader:vs,fragmentShader:fs,transparent:true,...o}); mats.push(m); return m; };
  const BA=(a,n)=>new THREE.BufferAttribute(a,n);
  const geo=(at,idx,g)=>{ g=g||new THREE.BufferGeometry(); for(const k in at) g.setAttribute(k,BA(at[k][0],at[k][1])); if(idx) g.setIndex(BA(idx,1)); geos.push(g); return g; };
  const put=(o,ro,par=cat)=>{ o.frustumCulled=false; o.renderOrder=ro; par.add(o); return o; };
  const bAt={position:[G.bd.p,3],normal:[G.bd.n,3],aW:[G.bd.aW,4],aC:[G.bd.aC,4],aM:[G.bd.aM,4]};
  const bgG=geo({position:[new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3]});
  const bg=put(new THREE.Mesh(bgG,M(BGV,BGF,{depthTest:false,depthWrite:false})),-10,scene);
  const grG=geo({position:[new Float32Array([-1.1,.001,-1.1,-1.1,.001,1.1,1.1,.001,1.1,1.1,.001,-1.1]),3]},new Uint32Array([0,1,2,0,2,3]));
  const ground=put(new THREE.Mesh(grG,M(GRV,GRF,{depthWrite:false,side:THREE.DoubleSide})),-5,root); ground.position.z=.04;
  const base=put(new THREE.Mesh(geo(bAt,G.bd.idx),M(FURV,FURF)),1);
  const partG=geo({position:[G.pt.p,3],normal:[G.pt.n,3],aW:[G.pt.w,4],aCol:[G.pt.c,3],aK:[G.pt.k,3]},G.pt.idx);
  const part=put(new THREE.Mesh(partG,M(PARTV,PARTF,{side:THREE.DoubleSide})),0);
  const eye=put(new THREE.Mesh(geo({position:[G.eg.p,3],normal:[G.eg.n,3],aD:[G.eg.d,4]},G.eg.idx),M(EYEV,EYEF)),0);
  const sg=geo(bAt,G.fur,new THREE.InstancedBufferGeometry()); const sh=new Float32Array(SHELLS); for(let i=0;i<SHELLS;i++) sh[i]=(i+1)/SHELLS; sg.setAttribute('aShell',new THREE.InstancedBufferAttribute(sh,1)); sg.instanceCount=SHELLS;
  const fur=put(new THREE.Mesh(sg,M(FURV,FURF,{defines:{SHELL:1}})),5);
  const wire=put(new THREE.LineSegments(geo({position:[G.wire.p,3],aW:[G.wire.w,4]},G.wire.idx),M(WIREV,WIREF,{depthWrite:false})),3);
  const pts=put(new THREE.Points(geo({position:[G.pts.p,3],aW:[G.pts.w,4],aR:[G.pts.r,4]}),M(PTSV,PTSF,{depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending})),6);
  const S={yaw:0,pitch:0,zoom:1,p:1,alive:true,run:false,t:0,last:0,w:0,h:0,raf:0,dead:false};
  const A={blink:1.6,bt:-1,twL:3,twR:4.4,ta:-1,tb:-1,look:1,lookT:1,lookN:3.2,wx:0,wy:0,poke:-1,gx:0,gy:0,hy:0,hp:0,hr:0}; const R0=rng(opts.seed||77);
  const tmp=new THREE.Vector3(), q3=new THREE.Matrix4(), eu=new THREE.Euler(), inv=new THREE.Matrix4(), rr=new THREE.Matrix4();
  const hMat=new THREE.Matrix4().set(HM[0],HM[1],HM[2],0,HM[3],HM[4],HM[5],0,HM[6],HM[7],HM[8],0,0,0,0,1), hInv=hMat.clone().transpose();

  function frame(){
    const W=S.w||1,Hh=S.h||1, sc=Math.min(W/1.17,Hh/1.27)*S.zoom, k=clamp((S.zoom-1)/1.1,0,1);
    root.rotation.y=THETA+S.yaw; root.updateMatrixWorld(true);
    tmp.set(HC[0],HC[1]-.03,HC[2]).applyMatrix4(cat.matrixWorld);
    const el=.075+S.pitch, vis=Hh/sc, D=(vis/2)/Math.tan(cam.fov*Math.PI/360);
    const D0=(Hh/(sc/S.zoom)/2)/Math.tan(cam.fov*Math.PI/360);
    const tx=tmp.x*k*.85, ty=lerp(.487,tmp.y,k*.85), tz=tmp.z*k*.6;
    cam.aspect=W/Hh; cam.position.set(tx,ty+Math.sin(el)*D,tz+Math.cos(el)*D); cam.up.set(0,1,0); cam.lookAt(tx,ty,tz); cam.near=Math.max(.05,D-2); cam.far=D+3; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    U.uPx.value=R.getPixelRatio()*Hh*.0052/Math.tan(cam.fov*Math.PI/360)*1.0;
    tmp.set(0,.52,0).project(cam); U.uCtr.value.set(tmp.x,tmp.y); const ue=sc/1; U.uAsp.value.set(W/2/ue*1.55,Hh/2/ue*1.55);
    U.uVis.value=ss(-.06,.1,el)*ss(.5,.95,S.p)*1+ss(-.06,.1,el)*.35*ss(.1,.4,S.p)*(1-ss(.5,.95,S.p)); U.uGlow.value=ss(0,.4,S.p);
    void D0;
  }
  function life(dt){
    const on=S.alive?1:0, t=S.t; let lidT=0,lidB=0,earL=0,earR=0,hop=0,sq=0,nod=0,tailK=1;
    U.uTime.value=t; U.uSway.value=t*1.7*on;
    U.uBreath.value=on*Math.sin(t*2.1);
    /* blink */
    if(on){ A.blink-=dt; if(A.blink<0&&A.bt<0){ A.bt=0; A.blink=2.4+R0()*3.2; if(R0()<.18) A.blink=.28; } }
    if(A.bt>=0){ A.bt+=dt; const x=A.bt/.19; lidT=x<1?Math.sin(Math.PI*clamp(x,0,1)):0; lidT=Math.min(1,lidT*1.25); if(x>=1){ A.bt=-1; } }
    /* ears */
    if(on){ A.twL-=dt; A.twR-=dt; if(A.twL<0){ A.ta=0; A.twL=3+R0()*5; } if(A.twR<0){ A.tb=0; A.twR=3.5+R0()*5; } }
    const tw=x=>x<0?0:Math.sin(x/.42*Math.PI*3)*Math.exp(-x*6)*.2; if(A.ta>=0){ A.ta+=dt; earL+=tw(A.ta); if(A.ta>.7) A.ta=-1; } if(A.tb>=0){ A.tb+=dt; earR+=tw(A.tb); if(A.tb>.7) A.tb=-1; }
    earL+=on*.018*Math.sin(t*.9); earR+=on*.018*Math.sin(t*.8+1);
    /* poke */
    if(A.poke>=0){ A.poke+=dt; const x=A.poke/.72; if(x>=1) A.poke=-1; else { const crouch=Math.sin(Math.PI*clamp(x/.22,0,1)), air=clamp((x-.18)/.5,0,1), land=clamp((x-.68)/.32,0,1); hop=Math.sin(Math.PI*air)*.085; sq=-crouch*.05+Math.sin(Math.PI*air)*.035-Math.sin(Math.PI*land)*.045*(1-land*.4); const e=ss(0,.18,x)*(1-ss(.72,1,x)); lidB=Math.max(lidB,e*.92); lidT=Math.max(lidT,e*.36); earL-=.2*e; earR-=.2*e; nod=-.09*Math.sin(Math.PI*x); tailK=1+2.2*e; } }
    /* gaze: viewer direction in head space */
    rr.makeRotationY(-(THETA+S.yaw)); tmp.copy(cam.position).sub(root.position); tmp.y-=HC[1]; tmp.applyMatrix4(rr).sub(new THREE.Vector3(HC[0],0,HC[2])); tmp.applyMatrix4(hInv).normalize();
    const vy=Math.atan2(tmp.x,tmp.z), vp=Math.asin(clamp(tmp.y,-1,1)), see=ss(1.75,1.05,Math.abs(vy));
    if(on){ A.lookN-=dt; if(A.lookN<0){ if(A.lookT){ A.lookT=0; A.wx=(R0()-.5)*.5; A.wy=(R0()-.5)*.22; A.lookN=.8+R0()*1.2; } else { A.lookT=1; A.lookN=2.6+R0()*3; } } }
    A.look+=(A.lookT-A.look)*(1-Math.exp(-dt*11));
    const wk=A.look*see, gx=lerp(A.wx*(1-A.look),clamp(vy,-.42,.42),wk), gy=lerp(A.wy*(1-A.look),clamp(vp-.02,-.22,.24),wk); const gk=dt>0?1-Math.exp(-dt*16):1; A.gx+=(gx-A.gx)*gk; A.gy+=(gy-A.gy)*gk;
    U.uGaze.value.set(clamp(A.gx-.10,-.42,.42)+0,A.gy-.015,clamp(A.gx+.10,-.42,.42),A.gy-.015);
    /* head */
    const wantY=on*(.055*Math.sin(t*.53)+.03*Math.sin(t*1.13+2)+wk*clamp(vy+.24,-.5,.5)*.22), wantP=on*(.02*Math.sin(t*.71+1)-wk*clamp(vp,-.3,.3)*.18)+nod, wantR=on*(.035*Math.sin(t*.43+.5)+.012*Math.sin(t*1.3)); const hk=dt>0?1-Math.exp(-dt*6):1; A.hy+=(wantY-A.hy)*hk; A.hp+=(wantP-A.hp)*(dt>0?1-Math.exp(-dt*14):1); A.hr+=(wantR-A.hr)*hk;
    eu.set(A.hp,A.hy,A.hr,'YXZ'); q3.makeRotationFromEuler(eu); rr.copy(hMat).multiply(q3).multiply(hInv); U.uHeadM.value.setFromMatrix4(rr);
    U.uTail.value.set(on*(.2*Math.sin(t*1.25)+.07*Math.sin(t*2.7+1))*tailK+(tailK-1)*.14*Math.sin(t*19),on*(.18*Math.sin(t*1.25-1))*Math.min(tailK,1.6)+(tailK-1)*.12*Math.sin(t*19-1),on*.04*Math.sin(t*.9+2));
    U.uEar.value.set(earL,earR); U.uLid.value.set(clamp(lidT,0,1),clamp(lidB,0,1)); U.uHop.value=clamp(hop/.085,0,1);
    cat.position.y=hop; cat.scale.set(1-sq*.5,1+sq,1-sq*.5);
  }
  function render(dt=0){ if(S.dead||!S.w) return; frame(); life(dt); const p=S.p; U.uP.value=p;
    bg.visible=p>.001; ground.visible=U.uVis.value>.002; base.visible=p>.3; part.visible=eye.visible=p>.52; fur.visible=p>.8; wire.visible=p>.3&&p<.69; pts.visible=p>.001&&p<.58;
    R.render(scene,cam); }
  function tick(now){ if(!S.run) return; S.raf=requestAnimationFrame(tick); const dt=S.last?clamp((now-S.last)/1000,0,.05):.016; S.last=now; S.t+=dt; render(dt); }
  const inst={ canvas,
    start(){ if(S.run||S.dead) return; S.run=true; S.last=0; S.raf=requestAnimationFrame(tick); },
    stop(){ S.run=false; cancelAnimationFrame(S.raf); },
    resize(){ const w=host.clientWidth,h=host.clientHeight; if(!w||!h||(w===S.w&&h===S.h)) return; S.w=w; S.h=h; R.setSize(w,h,false); if(!S.run) render(0); },
    turn(y,p){ S.yaw=+y||0; S.pitch=clamp(+p||0,-.35,.6); if(!S.run) render(0); },
    zoom(z){ S.zoom=clamp(+z||1,.7,2.4); if(!S.run) render(0); },
    build(p){ S.p=clamp(+p||0,0,1); if(!S.run) render(0); },
    alive(on){ S.alive=!!on; if(!S.run) render(0); },
    poke(){ A.poke=0; },
    snapshot(){ const b=bg.visible; if(S.dead) return ''; frame(); life(0); U.uP.value=S.p; bg.visible=false; ground.visible=false; base.visible=S.p>.3; R.render(scene,cam); const d=canvas.toDataURL('image/png'); bg.visible=b; render(0); return d; },
    destroy(){ if(S.dead) return; inst.stop(); S.dead=true; geos.forEach(g=>g.dispose()); mats.forEach(m=>m.dispose()); nt.dispose(); R.dispose(); R.forceContextLoss(); canvas.remove(); },
    _:{S,A,R,U,o:{base,part,eye,fur,wire,pts,bg,ground},get info(){ return {calls:R.info.render.calls,tris:R.info.render.triangles,build:Math.round(G.ms),body:G.bd.idx.length/3,fur:G.fur.length/3,parts:G.pt.idx.length/3}; },step(dt){ S.t+=dt; render(dt); }}
  };
  bg.visible=ground.visible=base.visible=part.visible=eye.visible=fur.visible=wire.visible=pts.visible=true;
  try{ if(R.compileAsync) await Promise.race([R.compileAsync(scene,cam),new Promise(r=>setTimeout(r,2500))]); }catch(_){}
  inst.resize();
  return inst;
};
})();
