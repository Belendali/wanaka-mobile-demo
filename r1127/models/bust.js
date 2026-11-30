/* WK.bust: the 3D you. Two real models (a = before Edit avatar, b = after), made smaller from the Meshy files.
   r1127/models/bust-a.js / bust-b.js hold the mesh, r1127/img/bust-*.webp the colour and roughness pictures.
   One WebGL renderer draws for every place; each view is a small 2D canvas with a still picture under it. */
(()=>{
const WK=window.WK, I='r1127/img/', BOX={w:2.24,h:2.12,cy:.03}, DIST=7, AR=BOX.w/BOX.h; let core=null; const data={}, wait={};
WK.bustData=(k,s)=>{ data[k]=s; if(wait[k]) wait[k](s); };
const js=k=>data[k]?Promise.resolve(data[k]):new Promise((res,rej)=>{ wait[k]=res; const s=document.createElement('script'); s.src='r1127/models/bust-'+k+'.js'; s.onerror=rej; document.head.appendChild(s); });
const start=()=>core||(core=(async()=>{ const T=await WK.three(), cv=document.createElement('canvas'), r=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,premultipliedAlpha:true,powerPreference:'high-performance'}); r.setClearColor(0,0); r.outputColorSpace=T.SRGBColorSpace; r.toneMapping=T.NoToneMapping;
 const sc=new T.Scene(), cam=new T.PerspectiveCamera(2*Math.atan(BOX.h/2/DIST)*180/Math.PI,AR,1,20); cam.position.set(0,BOX.cy,DIST);
 /* a small photo studio: the panels are what shines in the hair and the lips */
 const en=new T.Scene(), wall=new T.Mesh(new T.SphereGeometry(10,32,16),new T.MeshBasicMaterial({color:new T.Color(.36,.335,.33),side:T.BackSide})); en.add(wall);
 const panel=(x,y,z,w,h,p,tint)=>{ const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(p*tint[0],p*tint[1],p*tint[2]),side:T.DoubleSide})); m.position.set(x,y,z); m.lookAt(0,0,0); en.add(m); };
 panel(-4.5,4.2,4.5,4,4,3.6,[1,.97,.94]); panel(5.5,2.2,2.5,2,5,2.2,[1,.95,.92]); panel(0,7,-1,6,3,2.4,[1,1,1]); panel(-6,1,-4,2,6,3,[1,.9,.86]); panel(6,2,-5,2,6,3.2,[.94,.96,1]); panel(0,-6,3,6,3,.5,[1,.85,.8]);
 const pm=new T.PMREMGenerator(r); sc.environment=pm.fromScene(en,.03).texture;
 const key=new T.DirectionalLight(0xfff4ea,1.25); key.position.set(-2.2,3,4.5); sc.add(key); const rim=new T.DirectionalLight(0xfff0e6,1); rim.position.set(3,2.4,-4); sc.add(rim);
 const pivot=new T.Group(); sc.add(pivot); return {T,r,sc,cam,pivot,cv,models:{}}; })());
const pic=(T,src,srgb)=>new Promise((res,rej)=>new T.TextureLoader().load(src,t=>{ t.flipY=false; if(srgb) t.colorSpace=T.SRGBColorSpace; t.anisotropy=4; res(t); },undefined,rej));
const load=k=>start().then(c=>c.models[k]||(c.models[k]=(async()=>{ const T=c.T, [s,map,mr]=await Promise.all([js(k),pic(T,I+`bust-${k}.webp`,true),pic(T,I+`bust-${k}-mr.webp`)]);
  const bin=atob(s), b=new Uint8Array(bin.length); for(let i=0;i<b.length;i++) b[i]=bin.charCodeAt(i); delete data[k];
  const [,n,m,w]=new Uint32Array(b.buffer,0,4), pad=x=>(x+3)&~3; let o=16; const take=(X,l)=>{ const a=new X(b.buffer,o,l); o+=pad(a.byteLength); return a; };
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(take(Int16Array,n*4),4,true)); g.setAttribute('normal',new T.BufferAttribute(take(Int8Array,n*4),4,true)); g.setAttribute('uv',new T.BufferAttribute(take(Uint16Array,n*2),2,true)); g.setIndex(new T.BufferAttribute(take(w===4?Uint32Array:Uint16Array,m),1)); g.boundingSphere=new T.Sphere(new T.Vector3(),2);
  const mesh=new T.Mesh(g,new T.MeshPhysicalMaterial({map,roughnessMap:mr,metalnessMap:mr,roughness:.95,metalness:1,specularIntensity:.62,envMapIntensity:1,side:T.DoubleSide})); mesh.scale.setScalar(32767/32000); mesh.visible=false; c.pivot.add(mesh);
  c.r.initTexture(map); c.r.initTexture(mr); return mesh; })()));
/* host gets <img> + <canvas>; width in board px, height follows */
WK.bust={ar:AR,load,view(host,o){ const img=document.createElement('img'), cv=document.createElement('canvas'), V={k:o.k||'a',yaw:0,pitch:0,on:true,el:cv,img}; img.alt='Your 3D avatar'; host.classList.add('bust'); host.append(img,cv);
  const poster=()=>{ img.src=I+`bust-${V.k}-still.webp`; img.style.opacity=1; cv.style.opacity=0; }; poster();
  const px=()=>{ const s=Math.min(2.5,devicePixelRatio||1)*Math.max(.8,Math.min(1.4,WK.view.scale||1)); return [Math.round(o.w*s),Math.round(o.w/AR*s)]; };
  V.draw=()=>{ const c=V.c, m=V.mesh; if(!c||!m||V.dead) return; const [w,h]=px(); if(c.w!==w||c.h!==h){ c.r.setPixelRatio(1); c.r.setSize(w,h,false); c.w=w; c.h=h; } if(cv.width!==w||cv.height!==h){ cv.width=w; cv.height=h; }
   for(const x of c.pivot.children) x.visible=x===m; c.pivot.rotation.set(V.pitch,V.yaw*Math.PI/180,0,'XYZ'); c.r.render(c.sc,c.cam); const g=cv.getContext('2d'); g.globalCompositeOperation='copy'; g.drawImage(c.cv,0,0); if(img.style.opacity!=='0'){ cv.style.opacity=1; img.style.opacity=0; } };
  V.set=k=>{ V.k=k; V.mesh=null; poster(); return load(k).then(m=>{ if(V.dead||V.k!==k) return; V.mesh=m; return core.then(c=>{ V.c=c; V.draw(); }); }).catch(e=>console.warn('3D avatar: picture instead',e&&e.message)); };
  V.kill=()=>{ V.dead=true; }; V.ready=V.set(V.k); return V; }};
})();
