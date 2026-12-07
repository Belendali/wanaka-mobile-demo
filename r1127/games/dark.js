/* Dark Room: a girl with a torch in a crypt. Needs dungeon.js loaded first. */
(()=>{ const WK=window.WK;
const MAP=[
'###################',
'###.........#######',
'###.........##....#',
'###...............#',
'###...............#',
'###.........##....#',
'###.........##....#',
'####..########..###',
'####..########..###',
'####..########..###',
'##..........####..#',
'##................#',
'##................#',
'##..........##....#',
'##..........#######',
'##..........#######',
'##..........#######',
'#######..##########',
'#######..##########',
'#####......########',
'#####......########',
'#####......########',
'#####......########',
'###################'];
const YAW=.47, PITCH=.9;
WK.game('dark',{ title:'Dark Room', orient:'portrait', tip:'stay near the torch, it lights the way',
async create(host,opts){
  const THREE=await WK.three(), K=WK.dungeon(THREE), {T,C,Geo,U,clamp,lerp,damp,smooth,angTo,TAU,mulC}=K;
  const gd=K.grid(MAP,2), W=K.world({nd:4}), u=W.u, r=K.rng(21), emit=(t,d)=>{ try{ opts&&opts.onEvent&&opts.onEvent(t,d); }catch(_){} };
  const STAT={x:15,z:24.2}, DOOR={x:15,z:2.0}, anim=[];
  let st, hud, F, cam, fxFlames=[], lights=[], version=1;

  /* ----- level ----- */
  const stoneM=W.mat({stone:1,wrap:.12}), propM=W.mat({stone:1,wrap:.2}), charM=()=>W.mat({rim:.5,wrap:.3});
  const floorG=new Geo(); K.flagstones(gd,floorG,{seed:11,size:1.42});
  for(let j=0;j<MAP.length;j++)for(let i=0;i<19;i++) if(gd.floor(i,j)) floorG.quad([i*2-.3,-.07,j*2-.3],[i*2-.3,-.07,j*2+2.3],[i*2+2.3,-.07,j*2+2.3],[i*2+2.3,-.07,j*2-.3],C('#33291f'));
  const wl=K.walls(gd,{seed:4}), P=new Geo(), cf=[];
  const circ=(x,z,rr,tall)=>{ gd.colliders.push({x,z,r:rr}); if(tall) gd.blockers.push({x,z,r:rr*.8}); }, box=(x,z,w,d)=>gd.colliders.push({x,z,w,d});
  const props=[]; const tag=(label,x,y,z,rad,id)=>props.push({id:id||'prop',label,x,y,z,rad});
  const pillar=(x,z,o)=>{ K.prop.pillar(P,x,z,r,o); circ(x,z,(o&&o.R||.5)*1.3,!(o&&o.broken)); tag('Pillar',x,o&&o.broken?.7:1.4,z,.9); };
  const sconce=(x,z,dx,dz)=>{ K.prop.sconce(P,x,1.75,z,dx,dz); fxFlames.push({x:x+dx*.4,y:1.9,z:z+dz*.4,w:.34,h:.95,k:1}); lights.push({x:x+dx*.55,z:z+dz*.55,y:1.4,r:4.6,i:.36,col:C('#ff9436')}); tag('Wall torch',x+dx*.4,2.1,z+dz*.4,.6); };
  const brazier=(x,z)=>{ K.prop.brazier(P,x,z); circ(x,z,.5); fxFlames.push({x,y:1.12,z,w:.46,h:1.15,k:1}); lights.push({x,z,y:1.4,r:5.2,i:.42,col:C('#ff9436')}); tag('Brazier',x,1.3,z,.7); };
  const candle=(x,z,n,y=0)=>{ K.prop.candles(P,x,y,z,n,r,cf); lights.push({x,z,y:.5,r:2.5,i:.26,col:C('#ffa648')}); tag('Candles',x,y+.25,z,.5); };
  const sarco=(x,z,a,o)=>{ K.prop.sarco(P,x,z,a,r,o); const c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a)); box(x,z,1.5*c+2.6*s,2.6*c+1.5*s); tag('Sarcophagus',x,.8,z,1.2); };
  const skel=(x,z,a)=>{ K.prop.skeleton(P,x,z,a,r); circ(x,z,.5); tag('Skeleton',x,.4,z,.8); };
  const rubble=(x,z,R,n)=>{ K.prop.rubble(P,x,z,R,n,r); if(R>.9) circ(x,z,R*.45); tag('Rubble',x,.2,z,R*.7); };
  // statue hall x4..24 z20..34
  pillar(8,23.2); pillar(19.6,22.8); pillar(7.6,30.6,{h:1.5,broken:true}); pillar(21.6,30.2); sarco(11.2,22.0,.22,{open:.45}); sarco(6.0,26.6,1.25,{open:.2});
  K.prop.fallen(P,10.3,24.9,.75,2.6,.46,r); box(10.3,24.9,2.3,2.2); tag('Fallen pillar',10.3,.5,24.9,1.3); rubble(11.9,26.3,.7,9); rubble(9.6,32.6,.9,12); rubble(12.6,33.0,1.1,16); rubble(5.2,33.0,1.0,14); rubble(22.9,21.1,1.1,16); rubble(13.0,22.2,.8,10); rubble(18.6,26.6,.6,8);
  skel(17.8,28.0,-2.3); skel(4.9,23.4,1.2); K.prop.bones(P,21.4,28.3,7,r,.8); K.prop.bones(P,9.6,27.4,7,r,.9); K.prop.bones(P,17.6,32.9,6,r,.8); K.prop.bones(P,12.3,28.9,4,r,.8);
  candle(23.3,23.9,3); candle(4.7,29.6,4); candle(16.8,22.9,2); sconce(14.2,20,0,1); sconce(4,25,1,0); K.prop.banner(P,16.6,2.8,20.05,0,1,1.3,2.1,'#7a1f1c',r); K.prop.banner(P,22.4,2.8,20.05,0,1,1.3,2.1,'#7a1f1c',r); K.prop.crate(P,23.2,32.9,.3,.9,r); K.prop.crate(P,22.2,33.3,.9,.7,r); K.prop.barrel(P,23.2,31.7,r); box(22.9,32.6,1.6,2.2); K.prop.chain(P,20.4,2.6,20.1,9);
  // plinth
  const PC=C('#8c8071'); P.cbox(T(STAT.x,.14,STAT.z,0,0),3.0,.28,3.0,.08,mulC(PC,.85)); P.cbox(T(STAT.x,.4,STAT.z),2.4,.3,2.4,.08,mulC(PC,.95)); P.cbox(T(STAT.x,.86,STAT.z),1.75,.7,1.75,.07,PC); P.cbox(T(STAT.x,1.24,STAT.z),2.06,.2,2.06,.06,mulC(PC,1.12)); P.cbox(T(STAT.x,.86,STAT.z+.9),1.0,.34,.06,.02,mulC(PC,1.25)); P.cbox(T(STAT.x+.9,.86,STAT.z),.06,.34,1.0,.02,mulC(PC,1.25)); const PLH=1.34;
  gd.colliders.push({x:STAT.x,z:STAT.z,w:2.7,d:2.7,plinth:true}); gd.blockers.push({x:STAT.x,z:STAT.z,r:.75}); K.prop.rubble(P,STAT.x-1.8,STAT.z+1.5,.7,8,r);
  // gallery + east corridor
  pillar(26,25.6,{R:.42}); sconce(29,20+2,0,1); gd.ch; rubble(34.8,26.8,.8,10); K.prop.bones(P,30,25.8,8,r,1); skel(34.9,22.2,-.6); candle(32.4,20.9,3); K.prop.barrel(P,25.0,22.7,r); circ(25,22.7,.45);
  candle(29.4,16.2,2); rubble(31.3,18.8,.6,8);
  // ossuary x28..36 z4..14
  sconce(31.5,4,0,1); sarco(34.4,5.8,.1,{open:.5}); K.prop.bones(P,30,12.4,16,r,1.2); K.prop.bones(P,34.6,11.4,14,r,1.2); skel(29.0,5.2,.5); skel(35.1,9.2,-1.7); candle(34.9,12.9,4); pillar(29.6,11,{h:1.3,broken:true}); rubble(33.4,13,.9,12);
  // sarcophagus hall x6..24 z2..14
  pillar(10,5.2); pillar(20,5.2); pillar(10,11.4); pillar(20,11.6,{h:1.8,broken:true}); sarco(7.6,8.4,0); sarco(13.4,12.0,1.57,{open:.4}); sarco(22.2,12.6,.15); brazier(12.4,3.2); brazier(17.6,3.2); sconce(6,6,1,0); candle(7.2,12.9,4); candle(22.9,3.0,3); skel(16.6,12.9,2.9); K.prop.bones(P,14.4,8.2,8,r,1); rubble(21.2,12.9,1.1,14); rubble(6.9,3.2,1,14); K.prop.banner(P,8.4,2.8,2.05,0,1,1.3,2.1,'#27524a',r); K.prop.banner(P,21.6,2.8,2.05,0,1,1.3,2.1,'#27524a',r);
  // west corridor, start room x10..22 z38..46
  candle(8.8,17,2); rubble(11.2,15.4,.5,7); sconce(16,38-.0,0,1); candle(10.9,44.4,4); sarco(20.4,41,0,{open:.25}); skel(11.0,39.4,.9); rubble(20.6,45,1,14); K.prop.crate(P,13,45.2,.2,.9,r); K.prop.barrel(P,14.2,45.3,r); box(13.5,45.2,2,1);
  // exit door on the north wall of the sarcophagus hall
  const DG=new Geo(); P.cbox(T(DOOR.x-1.25,1.3,DOOR.z+.1),.5,2.7,.5,.07,PC); P.cbox(T(DOOR.x+1.25,1.3,DOOR.z+.1),.5,2.7,.5,.07,PC); P.cbox(T(DOOR.x,2.75,DOOR.z+.1),3.1,.45,.56,.08,mulC(PC,1.1)); P.cbox(T(DOOR.x,3.05,DOOR.z+.1),.6,.5,.6,.1,mulC(PC,1.2));
  for(let i=0;i<5;i++) DG.cbox(T(DOOR.x-.8+i*.4,1.25,DOOR.z+.02),.38,2.5,.16,.03,K.vary(C('#4a3220'),r,.15)); for(const y of [.6,1.9]) DG.cbox(T(DOOR.x,y,DOOR.z+.1),2,.16,.08,.02,C('#39363a')); const GR=C('#2fe0a8'); for(let i=0;i<8;i++){ const a=i/8*TAU; DG.cbox(T(DOOR.x+Math.cos(a)*.5,1.3+Math.sin(a)*.5,DOOR.z+.13,0,0,a),.09,.2,.04,.01,GR,{e:.2}); } DG.cbox(T(DOOR.x,1.3,DOOR.z+.13,0,0,.78),.22,.22,.05,.01,GR,{e:.25}); for(const s of [-1,1]) for(let i=0;i<4;i++) DG.cbox(T(DOOR.x+s*1.25,.6+i*.55,DOOR.z+.37),.1,.24,.03,.01,GR,{e:.18});
  lights.push({x:DOOR.x,z:DOOR.z+1,y:1,r:6.5,i:.6,col:C('#2fe0b0')}); tag('Exit door',DOOR.x,1.4,DOOR.z+.2,1.5,'door');
  for(const c of cf) fxFlames.push(Object.assign({k:.22},c));
  const bk=gd.bake(lights); u.uSDF.value.dispose(); u.uLM.value.dispose(); u.uSDF.value=bk.sdf; u.uLM.value=bk.lm; u.uInv.value.set(1/gd.SX,1/gd.SZ); gd.buildNav(.45);

  /* ----- stage ----- */
  st=K.stage(host,{fov:26,exposure:1.16,update,layout}); const {scene,camera}=st;
  cam=K.rig(camera,{yaw:YAW,pitch:PITCH,y:.7}); hud=K.hud(host,{icon:'<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="position:relative"><path d="M12 2.6c.4 2.6 3.6 4 3.6 7.3a3.6 3.6 0 0 1-7.2 0c0-1.6.9-2.5 1.6-3.4.3 1 .9 1.4 1.3 1.5.5-1.6-.2-3.4.7-5.4z"/><path d="M9.4 16h5.2M10 18.7h4M10.8 21.4h2.4"/></svg>'});
  const mesh=(G,m,cast,recv=true)=>{ const q=new THREE.Mesh(G.build(),m); q.castShadow=!!cast; q.receiveShadow=recv; q.matrixAutoUpdate=false; scene.add(q); return q; };
  for(const g of floorG.chunks(13)) mesh(g,stoneM,false); mesh(wl.core,stoneM,false); for(const g of wl.G.chunks(13)) mesh(g,stoneM,false); for(const g of P.chunks(13)) mesh(g,propM,true); mesh(DG,propM,false);
  { // what throws the long wall shadows: plain boxes, never drawn
    const S=new Geo(); for(const [c,q] of gd.near) S.cbox(T(c*2+1,1.6,q*2+1),1.9,3.2,1.9,.01,C('#000')); const sm=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}); const q=new THREE.Mesh(S.build(),sm); q.castShadow=true; scene.add(q); }
  const spot=K.torchSpot(scene,{angle:1.32,far:20}); F=K.fx(scene,620); u.uAmbS.value.set(.062,.07,.1); u.uAmbG.value.set(.03,.028,.034); u.uMoon.value.set(.034,.045,.085);

  /* ----- people ----- */
  const bone=(par,G,m,x,y,z,cast=true)=>{ const b=new THREE.Group(); b.position.set(x,y,z); if(G){ const q=new THREE.Mesh(G.build(),m); q.castShadow=cast; q.receiveShadow=true; b.add(q); b.mesh=q; } par.add(b); return b; };
  const G0=f=>{ const g=new Geo(); f(g); return g; };
  function makeGirl(){
    const m=charM(), root=new THREE.Group(), sk=C('#e0a37c'), yl=C('#f2ab1c'), jn=C('#3f78b8'), bt=C('#7a3526'), hr=C('#33201a'); scene.add(root); root.scale.setScalar(1.14); const body=bone(root,null,m,0,0,0);
    const leg=s=>{ const th=bone(body,G0(g=>g.add(U.cap(.112,.26),T(0,-.19,0,0,0,0,1,1,1.05),jn)),m,s*.115,.74,0); const sh=bone(th,G0(g=>{ g.add(U.cyl(.1,.088,.3,10),T(0,-.16,0),jn); g.add(U.torus(.088,.024,TAU,12),T(0,-.29,0,Math.PI/2),mulC(jn,1.35)); g.add(U.cyl(.08,.085,.1,9),T(0,-.31,0),bt); g.add(U.sph,T(0,-.35,.045,0,0,0,.085,.062,.15),bt); g.cbox(T(0,-.395,.045),.16,.035,.3,.012,mulC(bt,.5)); }),m,0,-.35,0); return {th,sh}; };
    const L=leg(1),R=leg(-1);
    const tor=bone(body,G0(g=>{ g.add(U.lathe([[0,-.04],[.15,-.04],[.205,.0],[.225,.06],[.215,.2],[.215,.32],[.19,.42],[.12,.485],[.07,.5],[0,.5]],16),T(0,0,0,0,0,0,1,1,.78),yl,{shade:(x,y)=>.78+.3*smooth(0,.4,y)+(Math.sin(Math.atan2(x,.1)*0+y*70)>.2?.04:0)}); g.add(U.torus(.2,.035,TAU,16),T(0,-.02,0,Math.PI/2,0,0,1,.78,1),mulC(yl,.72)); g.add(U.torus(.085,.032,TAU,12),T(0,.5,0,Math.PI/2,0,0,1,.9,1),mulC(yl,.8)); g.add(U.cyl(.06,.06,.1,8),T(0,.54,0),sk); g.add(U.sph,T(0,-.06,0,0,0,0,.18,.1,.14),jn); }),m,0,.78,0);
    const head=bone(tor,G0(g=>{ g.add(U.sph,T(0,.1,0,0,0,0,.215,.225,.21),sk); g.add(U.sph,T(0,.07,.205,0,0,0,.03,.026,.03),mulC(sk,1.05)); for(const s of [-1,1]){ g.add(U.sph,T(s*.08,.11,.185,0,0,0,.034,.044,.02),C('#1a1010')); g.add(U.sphL,T(s*.072,.125,.203,0,0,0,.01),C('#ffffff'),{e:.1}); g.cbox(T(s*.082,.18,.19,0,0,s*-.12),.07,.018,.02,.006,hr); g.add(U.sph,T(s*.13,.05,.165,0,0,0,.035,.022,.02),C('#e07f62')); } g.cbox(T(0,.02,.2),.06,.014,.02,.005,C('#8a3a2c'));
      const q=K.rng(3); g.add(U.sph,T(0,.14,-.04,0,0,0,.235,.225,.225),hr,{e:-1}); for(let i=0;i<150;i++){ const a=q()*TAU, y=-.2+q()*.5; if(Math.cos(a)>.5&&y<.2) continue; const rr=y<0?.235+q()*.03:Math.sqrt(Math.max(.015,1-(y/.33)**2))*.235; g.add(U.ico1,T(Math.sin(a)*rr*1.08,y+.05,Math.cos(a)*rr-.045,q()*6,q()*6,0,.045+q()*.032),mulC(hr,.8+q()*.5),{e:-1}); } for(let i=0;i<13;i++){ const t=(i-6)/6; g.add(U.ico1,T(t*.2,.27-.07*t*t,.14-.09*t*t,q(),q(),0,.05),mulC(hr,.9+q()*.4),{e:-1}); } }),m,0,.52,0); head.scale.setScalar(.87);
    const aL=bone(tor,G0(g=>{ g.add(U.cap(.07,.2),T(.04,-.13,0,0,0,.28),yl); g.add(U.cap(.062,.17),T(.1,-.36,.03,-.25,0,.1),mulC(yl,1.05)); g.add(U.torus(.058,.022,TAU,10),T(.11,-.46,.05,1.3),mulC(yl,.75)); g.add(U.sph,T(.115,-.52,.065,0,0,0,.06,.07,.05),sk); }),m,.2,.42,0);
    const aR=bone(tor,G0(g=>{ g.add(U.cap(.07,.2),T(-.08,-.1,.04,-.35,0,-.75),yl); g.add(U.cap(.062,.18),T(-.2,-.1,.2,-1.0,0,-.35),mulC(yl,1.05)); g.add(U.torus(.058,.022,TAU,10),T(-.235,-.03,.3,.4,-.5),mulC(yl,.75)); g.add(U.sph,T(-.245,0,.35,0,0,0,.062),sk); }),m,-.2,.42,0,false);
    const torch=bone(aR,G0(g=>{ const wd=C('#6a4022'); g.add(U.cyl(.042,.03,.62,7),T(0,.1,0),wd,{flat:true}); g.add(U.cyl(.075,.05,.18,7),T(0,.42,0),C('#3b2a20'),{flat:true}); g.add(U.torus(.066,.014,TAU,8),T(0,.36,0,Math.PI/2),C('#8a6a40')); g.add(U.ico,T(0,.5,0,0,0,0,.07),C('#ffb347'),{e:.9}); }),m,-.25,.02,.37,false); torch.rotation.set(.22,0,.16);
    const tip=new THREE.Object3D(); tip.position.set(0,.52,0); torch.add(tip);
    return {root,body,L,R,tor,head,aL,aR,torch,tip,m,ph:0};
  }
  function makeGoblin(){
    const m=W.mat({rim:.55,wrap:.25,rimC:'#a04a58'}), root=new THREE.Group(), red=C('#8f1d1a'), rd2=C('#651314'), cl=C('#33201c'), eye=C('#ffb31e'); scene.add(root); const body=bone(root,null,m,0,0,0);
    const leg=s=>bone(body,G0(g=>{ g.add(U.cap(.075,.14),T(0,-.12,.02,-.3),red); g.add(U.cap(.055,.14),T(0,-.3,0,.35),red); g.add(U.sph,T(0,-.4,.07,0,0,0,.075,.045,.14),rd2); for(let i=-1;i<2;i++) g.add(U.cone(.022,.07,5),T(i*.045,-.41,.2,Math.PI/2),C('#d8c9a0')); }),m,s*.14,.44,0);
    const L=leg(1),R=leg(-1);
    const tor=bone(body,G0(g=>{ g.add(U.lathe([[0,-.05],[.17,-.04],[.2,.06],[.2,.2],[.23,.34],[.15,.46],[0,.48]],10),T(0,0,0,.35,0,0,1,1,.85),red,{flat:true}); g.add(U.lathe([[.235,-.16],[.24,-.02],[.21,.08],[.2,.08]],9),T(0,0,0,.2),cl,{flat:true,jit:.04}); g.add(U.torus(.205,.03,TAU,10),T(0,.06,.03,Math.PI/2+.3),C('#6b4a22')); for(let i=0;i<4;i++) g.add(U.cone(.045,.16,4),T(0,.12+i*.11,-.2+i*.07,-1.0),rd2,{flat:true}); }),m,0,.46,0);
    const head=bone(tor,G0(g=>{ g.add(U.ico1,T(0,.12,.06,0,0,0,.27,.23,.25),red); g.add(U.ico1,T(0,-.02,.15,0,0,0,.18,.12,.17),red); g.add(U.cone(.07,.24,6),T(0,.06,.36,1.75),rd2); for(const s of [-1,1]){ g.add(U.cone(.11,.52,5),T(s*.4,.2,-.04,-.25,0,s*-1.2,1,1,.45),red,{flat:true}); g.add(U.cone(.06,.36,4),T(s*.38,.2,.0,-.25,0,s*-1.2,1,1,.4),C('#d65a4a'),{flat:true}); g.add(U.sph,T(s*.115,.15,.27,0,s*.3,s*.35,.07,.042,.04),eye,{e:.5}); g.cbox(T(s*.12,.215,.27,0,0,s*.45),.16,.05,.1,.02,rd2); g.add(U.cone(.045,.22,5),T(s*.13,.36,.04,-.25,0,s*-.25),C('#3a2320'),{flat:true}); } g.cbox(T(0,-.07,.27),.22,.04,.06,.01,C('#1a0a08')); for(let i=-2;i<3;i++) g.add(U.cone(.02,.065,4),T(i*.045,-.06,.31,i%2?0:Math.PI),C('#efe3c0')); }),m,0,.46,.14);
    const arm=s=>bone(tor,G0(g=>{ g.add(U.cap(.06,.18),T(s*.05,-.12,.03,-.2,0,s*.3),red); g.add(U.cap(.052,.2),T(s*.1,-.33,.1,-.6,0,0),red); g.add(U.sph,T(s*.1,-.46,.2,0,0,0,.075),rd2); for(let i=-1;i<2;i++) g.add(U.cone(.02,.1,4),T(s*.1+i*.04,-.5,.26,2.3),C('#d8c9a0')); if(s<0){ g.add(U.cyl(.028,.028,.16,6),T(s*.1,-.44,.22,1.2),C('#4a2e1a')); g.cbox(T(s*.1,-.42,.31,1.2),.16,.04,.05,.01,C('#6a6a70')); g.cbox(T(s*.1,-.33,.55,1.2),.085,.5,.02,.009,C('#b9c0cc')); g.add(U.cone(.06,.14,4),T(s*.1,-.215,.83,1.2,0,0,1,1,.25),C('#b9c0cc'),{flat:true}); } }),m,s*.22,.36,.06);
    const aL=arm(1),aR=arm(-1); root.scale.setScalar(1.12);
    return {root,body,L,R,tor,head,aL,aR,m,ph:0,eye:F.add('glow',{w:.75,r:1,g:.5,b:.08,i:.4}),blob:F.add('disc',{w:.62,r:0,g:0,b:0,a:1,i:.55})};
  }
  function makeKnight(){
    const m=W.mat({rim:.16,wrap:.2,stone:1}), root=new THREE.Group(), s1=C('#7d7a78'), s2=C('#66635f'), s3=C('#94908a'), dk=C('#211f1e'); scene.add(root); const body=bone(root,null,m,0,0,0);
    const leg=s=>bone(body,G0(g=>{ g.add(U.cyl(.15,.12,.42,8),T(0,-.22,0),s2,{flat:true}); g.add(U.ico1,T(0,-.45,.05,0,0,0,.135),s3,{flat:true}); g.add(U.cone(.06,.14,5),T(0,-.45,.19,Math.PI/2),s3,{flat:true}); g.add(U.cyl(.125,.1,.42,8),T(0,-.68,0),s1,{flat:true}); g.cbox(T(0,-.92,.07),.22,.16,.42,.05,s2); g.cbox(T(0,-.9,.24),.2,.1,.14,.04,s3); }),m,s*.2,1.0,0);
    const L=leg(1),R=leg(-1);
    const tor=bone(body,G0(g=>{ g.add(U.lathe([[.0,-.1],[.27,-.08],[.3,.04],[.27,.16],[.34,.42],[.37,.58],[.27,.72],[.1,.78],[0,.78]],10),T(0,0,0,0,.3,0,1,1,.8),s1,{flat:true}); g.cbox(T(0,.44,.27,-.12),.44,.36,.1,.05,s3); g.cbox(T(0,.1,.2),.5,.1,.16,.03,dk); for(let i=-2;i<3;i++) g.cbox(T(Math.sin(i*.6)*.31,-.16,Math.cos(i*.6)*.26,-.15,i*.6),.21,.32,.07,.02,i&1?s2:s1); for(let i=2;i<5;i++) g.cbox(T(Math.sin(i*1.2+1)*.29,-.14,Math.cos(i*1.2+1)*.25,-.1,i*1.2+1),.22,.28,.07,.02,s2); g.cbox(T(0,.02,-.26,.1),.62,1.3,.06,.02,s2); }),m,0,1.06,0);
    const head=bone(tor,G0(g=>{ g.add(U.cyl(.23,.2,.34,8),T(0,.14,0,0,.39),s1,{flat:true}); g.add(U.cyl(.02,.23,.2,8),T(0,.41,0,0,.39),s3,{flat:true}); g.cbox(T(0,.12,.2,0,.0),.09,.4,.08,.025,s3); g.cbox(T(0,.19,.205),.34,.065,.05,.01,dk); for(let i=-2;i<3;i++) if(i) g.cbox(T(i*.055,.02,.205),.022,.13,.03,.006,dk); g.cbox(T(0,.5,-.05,.2),.06,.22,.42,.02,s2); g.cbox(T(0,-.06,0),.36,.1,.36,.04,s2); }),m,0,.8,.02);
    const visor=bone(head,G0(g=>{ for(const s of [-1,1]) g.cbox(T(s*.088,.19,.222),.12,.045,.03,.008,C('#6fd0ff'),{e:1.3}); }),m,0,0,0,false); visor.visible=false;
    const arm=s=>{ const a=bone(tor,G0(g=>{ g.add(U.sph,T(s*.05,.02,0,0,0,0,.2,.17,.2),s3,{flat:true}); g.add(U.sph,T(s*.08,-.1,0,0,0,0,.16,.1,.17),s2,{flat:true}); g.add(U.cyl(.1,.09,.28,8),T(s*.06,-.24,0),s1,{flat:true}); }),m,s*.4,.58,0); const f=bone(a,G0(g=>{ g.add(U.ico1,T(0,0,0,0,0,0,.1),s3,{flat:true}); g.add(U.cyl(.095,.11,.3,8),T(0,-.18,0),s2,{flat:true}); g.cbox(T(0,-.36,0),.16,.16,.17,.05,s3); }),m,s*.06,-.38,0); return {a,f}; };
    root.scale.setScalar(1.3); const aL=arm(1),aR=arm(-1);
    const sw=bone(body,G0(g=>{ g.add(U.cyl(.035,.035,.3,7),T(0,.12,0),dk); g.add(U.ico1,T(0,.3,0,0,0,0,.065),s3,{flat:true}); g.cbox(T(0,-.04,0),.56,.08,.1,.025,s3); g.cbox(T(0,-.62,0),.13,1.1,.045,.02,s1); g.add(U.cone(.09,.22,4),T(0,-1.25,0,Math.PI,Math.PI/4,0,1,1,.35),s1,{flat:true}); }),m,0,1.36,.42);
    return {root,body,L,R,tor,head,visor,aL,aR,sw,m,ph:0,glow:F.add('glow',{w:.8,r:.35,g:.75,b:1,i:0}),blob:F.add('disc',{w:.9,r:0,g:0,b:0,a:1,i:0})};
  }
  const girl=Object.assign(makeGirl(),{x:14,z:40,vx:0,vz:0,f:Math.PI,sp:0,blob:F.add('disc',{w:.5,r:0,g:0,b:0,a:1,i:.5})});
  const gobs=[Object.assign(makeGoblin(),{route:[[19.5,31.4],[21.5,24.6],[26.5,23.5],[33,24],[26.5,23],[18.4,27.6],[9,25],[7,32]]}),Object.assign(makeGoblin(),{route:[[17,8],[26,8],[32,9],[26,7.4],[15,6],[8,11.4],[9,16],[8.6,11]]})];
  const knight=Object.assign(makeKnight(),{x:STAT.x,z:STAT.z,y:PLH,f:.35,state:'statue',t:0,sp:0});
  const torchF={flame:F.add('flame',{w:.3,h:.78,r:1,g:.42,b:.06}),glow:F.add('glow',{w:2.3,r:1,g:.5,b:.16,i:.5}),pool:F.add('disc',{w:5.2,h:5.2,r:1,g:.5,b:.16,a:0,i:.1})};
  for(const f of fxFlames){ f.fl=F.add('flame',{x:f.x,y:f.y,z:f.z,w:f.w*1.1,h:f.h,r:1,g:.4,b:.06}); f.gl=F.add('glow',{x:f.x,y:f.y+f.h*.35,z:f.z,w:f.k>.5?1.7:.62,r:1,g:.5,b:.16,i:f.k>.5?.42:.3}); }
  const doorGlow=F.add('glow',{x:DOOR.x,y:1.4,z:DOOR.z+.4,w:2.6,h:2.4,r:.15,g:1,b:.72,i:.22});
  const alertRing=F.add('ring',{w:.1,r:1,g:.8,b:.35,i:0,a:0});

  /* ----- state ----- */
  const ROUTE=[[13.4,29],[13.2,26.6],[9.4,28.4],[7.6,25.2],[9.2,21],[9,17],[9,12.6],[12,9.6],[15,5.6],[17.4,8],[25,8],[31.6,7.2],[31.6,11.4],[31,17],[32.6,23.4],[27,23.6],[22.6,24.4],[18.4,29.6]];
  let bot={i:0,path:null,pt:0,rep:0,stuck:0,lx:0,lz:0,wait:0}, burst=0, burstCD=0, shake=0, focus=null, last={}, edit=null, T0=0, lightK=1, fl=1;
  function layout(w,h){ hud.layout(w,h); }
  const pxu=(w,h)=>Math.min(w/6.3,h/6.0,78);
  function resetGob(g,i){ const p=g.route[0]; Object.assign(g,{x:p[0],z:p[1],f:0,ri:0,state:'patrol',t:0,path:null,rep:0,sp:0,kx:0,kz:0}); }
  function reset(){ edit=null; focus=null; girl.vx=girl.vz=0; burst=0; burstCD=0; F.clear(); gobs.forEach(resetGob);
    if(st.mode==='attract'){ girl.x=14.2; girl.z=32.2; girl.f=Math.PI-.5; bot.i=0; } else { girl.x=15.6; girl.z=31.4; girl.f=Math.PI-.4; }
    if(st.mode!=='attract'){ gobs[0].x=22.4; gobs[0].z=25.2; gobs[0].ri=2; }
    bot.path=null; bot.wait=0; resetKnight(); cam.x=girl.x; cam.z=girl.z; cam.ox=0; cam.oy=camOy(); cam.snap=true; st.dirty=true; emit('score',0); }
  function resetKnight(){ Object.assign(knight,{x:STAT.x,z:STAT.z,y:PLH,f:.35,state:'statue',t:0,sp:0,path:null,rep:0}); const p=gd.colliders.find(b=>b.plinth); p.w=p.d=2.7; }
  const camOy=()=>st.h>st.w*1.4?-.35:0;

  /* ----- behaviour ----- */
  const follow=(a,tx,tz,dt,cost)=>{ a.rep-=dt; if(!a.path||a.rep<=0){ a.path=gd.path(a.x,a.z,tx,tz,cost)||[{x:tx,z:tz}]; a.pt=0; a.rep=.45+Math.random()*.2; }
    const p=a.path; while(a.pt<p.length-1&&Math.hypot(p[a.pt].x-a.x,p[a.pt].z-a.z)<.5) a.pt++; let k=a.pt; for(let i=Math.min(p.length-1,a.pt+9);i>a.pt;i--) if(gd.clear(a,p[i])){ k=i; break; } a.pt=Math.max(a.pt,0); const q=p[k], dx=q.x-a.x,dz=q.z-a.z,d=Math.hypot(dx,dz)||1; return {x:dx/d,z:dz/d,d}; };
  const gobCost=(x,z)=>{ let c=0; for(const g of gobs) if(g.state!=='stun'){ const d=Math.hypot(g.x-x,g.z-z); if(d<3) c+=(3-d)*.8; } if(knight.state==='chase'){ const d=Math.hypot(knight.x-x,knight.z-z); if(d<3) c+=(3-d); } return c; };
  function doBurst(){ if(burstCD>0) return; burst=2; burstCD=5; shake=Math.max(shake,.05); alertRing.x=girl.x; alertRing.z=girl.z; alertRing.y=.06; alertRing.t=.55; const p=last.tip; for(let i=0;i<26;i++){ const a=Math.random()*TAU,s=1.5+Math.random()*3.5; F.emit('ember',{x:p.x,y:p.y,z:p.z,vx:Math.cos(a)*s,vy:Math.random()*2.5,vz:Math.sin(a)*s,g:3,drag:1.6,life:.6+Math.random()*.6,s0:.09,s1:.02,cr:1,cg:.55,cb:.12,i:1.2}); }
    for(const g of gobs) if(Math.hypot(g.x-girl.x,g.z-girl.z)<5){ g.state='stun'; g.t=2.6; const d=Math.hypot(g.x-girl.x,g.z-girl.z)||1; g.kx=(g.x-girl.x)/d*5; g.kz=(g.z-girl.z)/d*5; } if(knight.state==='chase'&&Math.hypot(knight.x-girl.x,knight.z-girl.z)<4.5) knight.stun=1.2; }
  function stepGirl(dt){
    let mx=0,mz=0,want=0;
    if(st.mode==='play'){ const d=hud.dir(); const l=Math.hypot(d.x,d.y); want=l; mx=cam.right[0]*d.x-cam.fwd[0]*d.y; mz=cam.right[1]*d.x-cam.fwd[1]*d.y; if(hud.take()) doBurst(); hud.cool(1-burstCD/5); }
    else { const [tx,tz]=ROUTE[bot.i%ROUTE.length]; if(Math.hypot(tx-girl.x,tz-girl.z)<.8){ bot.i++; bot.path=null; if(bot.i%5===2) bot.wait=.7; } bot.wait-=dt; if(bot.wait<=0){ bot.x=girl.x; bot.z=girl.z; const s=follow(bot,tx,tz,dt,gobCost); mx=s.x; mz=s.z; want=.94; }
      const ng=gobs.reduce((m,g)=>Math.min(m,g.state==='chase'?Math.hypot(g.x-girl.x,g.z-girl.z):9),9); if(ng<2.3) doBurst();
      bot.stuck+=dt; if(bot.stuck>1.1){ if(Math.hypot(girl.x-bot.lx,girl.z-bot.lz)<.35&&bot.wait<-.5){ bot.i++; bot.path=null; } bot.lx=girl.x; bot.lz=girl.z; bot.stuck=0; } }
    const sp=3.1*want; girl.vx=damp(girl.vx,mx*sp,10,dt); girl.vz=damp(girl.vz,mz*sp,10,dt); const ox=girl.x,oz=girl.z; girl.x+=girl.vx*dt; girl.z+=girl.vz*dt; gd.collide(girl,.34);
    for(const g of gobs){ const dx=girl.x-g.x,dz=girl.z-g.z,d=Math.hypot(dx,dz); if(d<.62&&d>.01){ girl.x=g.x+dx/d*.62; girl.z=g.z+dz/d*.62; gd.collide(girl,.34); } }
    girl.sp=damp(girl.sp,Math.hypot(girl.x-ox,girl.z-oz)/dt,12,dt); if(Math.hypot(girl.vx,girl.vz)>.4) girl.f+=angTo(girl.f,Math.atan2(girl.vx,girl.vz))*(1-Math.exp(-11*dt));
  }
  function stepGob(g,dt){
    const d=Math.hypot(girl.x-g.x,girl.z-g.z), slow=version===2?.6:1; g.t-=dt; let v=0,dir=null;
    if(g.state==='patrol'){ const p=g.route[g.ri%g.route.length]; if(Math.hypot(p[0]-g.x,p[1]-g.z)<.7){ g.ri++; g.path=null; g.rest=.4+Math.random()*.8; } g.rest=(g.rest||0)-dt; if(g.rest<=0){ dir=follow(g,p[0],p[1],dt); v=1.5*slow; } g.cool=(g.cool||0)-dt; if(d<5.6&&g.cool<=0&&gd.los(g.x,g.z,girl.x,girl.z)){ g.state='alert'; g.t=.5; g.path=null; } }
    else if(g.state==='alert'){ g.f+=angTo(g.f,Math.atan2(girl.x-g.x,girl.z-g.z))*(1-Math.exp(-14*dt)); if(g.t<=0){ g.state='chase'; g.t=6; } }
    else if(g.state==='chase'){ dir=follow(g,girl.x,girl.z,dt); v=2.75*slow*(d<1.2?.25:1); if(d<.9&&!(g.lunge>0)){ g.lunge=.8; } if(g.t<=0||d>9){ g.state='patrol'; g.cool=3.5; g.path=null; } }
    else if(g.state==='stun'){ if(g.t<=0){ g.state='patrol'; g.cool=2.5; g.path=null; } if(Math.random()<dt*7) F.emit('ember',{x:g.x+(Math.random()-.5)*.5,y:1.45,z:g.z+(Math.random()-.5)*.5,vy:.3,life:.5,s0:.07,cr:1,cg:.85,cb:.3}); }
    if(g.lunge>0) g.lunge-=dt; const ox=g.x,oz=g.z; g.kx=damp(g.kx,0,5,dt); g.kz=damp(g.kz,0,5,dt); g.x+=(dir?dir.x*v:0)*dt+g.kx*dt; g.z+=(dir?dir.z*v:0)*dt+g.kz*dt; gd.collide(g,.34); const sp=Math.hypot(g.x-ox,g.z-oz)/dt; g.sp=damp(g.sp,sp,10,dt); if(dir&&v>.2) g.f+=angTo(g.f,Math.atan2(dir.x,dir.z))*(1-Math.exp(-9*dt));
  }
  function stepKnight(dt){
    const k=knight; k.t+=dt; k.stun=(k.stun||0)-dt; if(version!==2) return; const d=Math.hypot(girl.x-k.x,girl.z-k.z);
    if(k.state==='statue'){ if(d<(st.mode==='play'?7.8:5.6)&&k.t>.7){ k.state='wake'; k.t=0; } }
    else if(k.state==='wake'){ shake=Math.max(shake,.035); if(Math.random()<dt*40) F.emit('puff',{x:k.x+(Math.random()-.5)*1.1,y:k.y+Math.random()*2,z:k.z+(Math.random()-.5)*1.1,vy:-.4,life:1,s0:.12,s1:.5,cr:.34,cg:.3,cb:.27,a:1,i:.5}); if(k.t>1.15){ k.state='step'; k.t=0; k.sx=k.x; k.sz=k.z; let a=Math.atan2(girl.x-k.x,girl.z-k.z),best=null; for(let i=0;i<12&&!best;i++){ const b=a+(i&1?1:-1)*Math.ceil(i/2)*.45,x=k.x+Math.sin(b)*2.15,z=k.z+Math.cos(b)*2.15; if(gd.free(x,z)&&Math.hypot(x-girl.x,z-girl.z)>1) best=[x,z,b]; } best=best||[k.x,k.z+2.15,0]; k.tx=best[0]; k.tz=best[1]; k.f2=best[2]; } }
    else if(k.state==='step'){ const q=clamp(k.t/.85,0,1); k.x=lerp(k.sx,k.tx,smooth(0,1,q)); k.z=lerp(k.sz,k.tz,smooth(0,1,q)); k.y=PLH*(1-smooth(.25,1,q*q))+Math.sin(q*Math.PI)*.25; k.f+=angTo(k.f,k.f2)*(1-Math.exp(-6*dt)); if(q>=1){ k.y=0; k.state='chase'; k.t=0; stomp(k,1); } }
    else if(k.state==='chase'){ const dir=follow(k,girl.x,girl.z,dt); const v=k.stun>0?.25:d<1.95?0:2.05; const ox=k.x,oz=k.z; k.x+=dir.x*v*dt; k.z+=dir.z*v*dt; gd.collide(k,.45); k.sp=damp(k.sp,Math.hypot(k.x-ox,k.z-oz)/dt,8,dt); const fa=d<3?Math.atan2(girl.x-k.x,girl.z-k.z):Math.atan2(dir.x,dir.z); k.f+=angTo(k.f,fa)*(1-Math.exp(-5*dt)); if(d<2.1&&!(k.sw>0)&&k.stun<=0) k.sw=1.1; if(k.sw>0){ const b=k.sw; k.sw-=dt; if(b>.55&&k.sw<=.55) stomp(k,.7); } if(k.sp<.3&&d>2.5){ k.jam=(k.jam||0)+dt; if(k.jam>1.2){ k.path=null; k.jam=0; } } else k.jam=0; }
  }
  function stomp(k,p){ shake=Math.max(shake,.07*p); for(let i=0;i<7;i++){ const a=Math.random()*TAU; F.emit('puff',{x:k.x+Math.cos(a)*.3,y:.1,z:k.z+Math.sin(a)*.3,vx:Math.cos(a)*1.2,vz:Math.sin(a)*1.2,vy:.25,drag:2.5,life:.7,s0:.14,s1:.55,cr:.3,cg:.26,cb:.22,a:1,i:.34*p}); } }

  /* ----- poses ----- */
  function poseAll(dt,t){
    { const g=girl, w=clamp(g.sp/3,0,1); g.ph+=g.sp*dt*3.05; const s=Math.sin(g.ph),c=Math.cos(g.ph); g.root.position.set(g.x,0,g.z); g.root.rotation.y=g.f; g.body.position.y=Math.abs(c)*.055*w-.02*w+Math.sin(t*2.2)*.006; g.body.rotation.set(.1*w,0,s*.035*w);
      for(const [L,k] of [[g.L,1],[g.R,-1]]){ const a=s*k; L.th.rotation.x=-a*.72*w; L.sh.rotation.x=Math.max(0,(c*k)*.5+.45)*1.0*w+.03; } g.tor.rotation.set(0,s*.13*w,-s*.03*w); g.head.rotation.set(.03-.06*w+Math.sin(t*1.7)*.02,-s*.09*w+Math.sin(t*.8)*.16*(1-w),0); g.aL.rotation.set(s*.75*w,0,.1+Math.sin(t*2.2)*.02); g.aR.rotation.set(Math.sin(t*2.6)*.03-s*.07*w-burst*.22,0,Math.sin(t*1.9)*.025); g.blob.x=g.x; g.blob.y=.05; g.blob.z=g.z; }
    for(const g of gobs){ const w=clamp(g.sp/2,0,1); g.ph+=g.sp*dt*4.6; const s=Math.sin(g.ph); g.root.position.set(g.x,0,g.z); g.root.rotation.y=g.f+(g.state==='stun'?Math.sin(t*16)*.2:0); const al=g.state==='alert'?Math.sin(clamp(g.t/.5,0,1)*Math.PI):0; g.body.position.y=Math.abs(Math.cos(g.ph))*.08*w+al*.22+Math.sin(t*3+g.route[0][0])*.012; g.body.rotation.set(.12*w,0,s*.08*w); g.L.rotation.x=s*.8*w; g.R.rotation.x=-s*.8*w; const ch=g.state==='chase'||g.state==='alert'; g.tor.rotation.x=.1+(ch?.12:0); g.head.rotation.set(-.22-(ch?.1:0),Math.sin(t*1.3+g.x)*.3*(1-w),Math.sin(t*2)*.05); const lu=g.lunge>0?Math.sin(g.lunge/.8*Math.PI):0; g.aL.rotation.set(-s*.6*w-(ch?.5:.1),0,.18+(g.state==='stun'?.9:0)); g.aR.rotation.set(s*.5*w-(ch?.75:.15)-lu*1.4,0,-.18-(g.state==='stun'?.9:0)); g.blob.x=g.x; g.blob.y=.05; g.blob.z=g.z;
      const e=.36,y=1.28*1; g.eye.x=g.x+Math.sin(g.f)*e; g.eye.z=g.z+Math.cos(g.f)*e; g.eye.y=y+g.body.position.y; const faceCam=clamp(-(Math.sin(g.f)*cam.fwd[0]+Math.cos(g.f)*cam.fwd[1])+.35,0,1); g.eye.i=faceCam*(.28+.12*Math.sin(t*9+g.x)+(ch?.3:0)); g.eye.w=g.eye.h=ch?.95:.72; }
    { const k=knight, live=k.state==='chase'||k.state==='step', wk=k.state==='wake'?smooth(0,1.1,k.t):live?1:0; k.ph+=k.sp*dt*2.1; const w=live?clamp(k.sp/1.6,0,1):0, s=Math.sin(k.ph), ps=k._s||0; k._s=s; if(live&&w>.3&&ps*s<0){ shake=Math.max(shake,.026); for(let i=0;i<3;i++) F.emit('puff',{x:k.x+(Math.random()-.5)*.4,y:.06,z:k.z+(Math.random()-.5)*.4,vy:.2,life:.6,s0:.1,s1:.4,cr:.3,cg:.26,cb:.22,a:1,i:.2}); }
      const jx=k.state==='wake'?Math.sin(t*60)*.018*wk:0; k.root.position.set(k.x+jx,k.y,k.z); k.root.rotation.y=k.f; k.body.position.y=live?Math.abs(Math.cos(k.ph))*.06*w:0; k.body.rotation.set(.05*w,0,s*.05*w); k.L.rotation.x=s*.6*w; k.R.rotation.x=-s*.6*w; k.tor.rotation.set(0,s*.14*w,0); k.head.rotation.set(live?.04:.1,live?-s*.1*w:0,0);
      const A=live?1:0; const sw=k.sw>0?clamp(1-k.sw/1.1,0,1):-1, up=sw<0?0:sw<.45?smooth(0,.45,sw):1-smooth(.5,.62,sw);
      // statue: both hands on the pommel; alive: sword in the right hand
      k.aR.a.rotation.set(lerp(-.62,-.15-s*.35*w-up*2.3,A),0,lerp(.42,-.12,A)); k.aR.f.rotation.set(lerp(-.75,-.75+up*.3,A),0,lerp(.25,0,A)); k.aL.a.rotation.set(lerp(-.62,s*.5*w-.1,A),0,lerp(-.42,.14,A)); k.aL.f.rotation.set(lerp(-.75,-.5,A),0,lerp(-.25,0,A));
      if(A&&k.sw.parent!==undefined){} if(A&&k.swb.parent!==k.aR.f){ k.aR.f.add(k.swb); k.swb.position.set(0,-.36,.02); k.swb.rotation.set(-Math.PI/2+.1,0,0); k.swb.rotation.order='XYZ'; k.swb.rotation.set(1.75+Math.PI,0,0); } if(!A&&k.swb.parent!==k.body){ k.body.add(k.swb); k.swb.position.set(0,1.3,.44); k.swb.rotation.set(0,0,0); }
      k.visor.visible=wk>.2; k.m.uniforms.uTintK.value=version===2?(live||wk>0?.75:.55):0; k.m.uniforms.uTint.value.set(.3,.35,.42); k.m.uniforms.uSpec.value=version===2?.14:0; const hy=k.y+2.68+k.body.position.y; k.glow.x=k.x+Math.sin(k.f)*.4; k.glow.z=k.z+Math.cos(k.f)*.4; k.glow.y=hy; k.glow.i=wk*(.26+.05*Math.sin(t*8)); k.blob.i=k.y<.3?.55:0; k.blob.x=k.x; k.blob.z=k.z; k.blob.y=.05; }
  }
  knight.swb=knight.sw; knight.sw=0;
  const tipV=new THREE.Vector3();
  function lightAll(dt,t){
    fl=.93+.05*Math.sin(t*11.3)+.035*Math.sin(t*17.9+1.3)+.03*Math.sin(t*29.1);
    girl.root.updateMatrixWorld(true); girl.tip.getWorldPosition(tipV); last.tip=tipV; const b=burst>0?Math.min(1,burst*1.6)*Math.min(1,(2-burst)*9+.2):0, v2=version===2;
    u.uTorch.value.set(tipV.x,tipV.y+.22,tipV.z); const I=(v2?9.5:4.9)*fl*(1+b*.75); if(v2) u.uTorchC.value.set(I,I*.72,I*.42); else u.uTorchC.value.set(I,I*.56,I*.185); u.uR.value=(v2?11.2:8.0)*(1+b*.3); u.uKnee.value=v2?.14:.17; u.uFlick.value=.9+.1*Math.sin(t*7)+.05*Math.sin(t*13.7);
    spot.at(tipV.x,tipV.y+.55,tipV.z);
    const f=torchF; f.flame.x=tipV.x; f.flame.y=tipV.y-.1; f.flame.z=tipV.z; f.flame.w=(v2?.36:.3)*(1+b*.5); f.flame.h=(v2?.95:.8)*(1+b*.55)*(.95+.1*Math.sin(t*9)); f.glow.x=tipV.x; f.glow.y=tipV.y+.2; f.glow.z=tipV.z; f.glow.w=f.glow.h=(v2?3.1:2.3)*(1+b*.4); f.glow.i=(v2?.62:.46)*fl*(1+b*.5); f.pool.x=tipV.x; f.pool.y=.12; f.pool.z=tipV.z; f.pool.i=(v2?.1:.07)*(1+b);
    const D=u.uDyn.value,DC=u.uDynC.value; gobs.forEach((g,i)=>{ D[i].set(g.eye.x,g.eye.y,g.eye.z,2.2); const k=.4+(g.state==='chase'?.3:0); DC[i].set(1.1*k,.28*k,.06*k); }); D[2].set(knight.glow.x,knight.glow.y,knight.glow.z,3.4); const q=knight.glow.i*2.4; DC[2].set(.3*q,.75*q,1.1*q); D[3].set(DOOR.x,1.3,DOOR.z+.9,4.5); const dq=.45+.1*Math.sin(t*2); DC[3].set(.1*dq,1*dq,.75*dq); doorGlow.i=.2+.05*Math.sin(t*2);
    if(alertRing.t>0){ alertRing.t-=dt; const k=1-alertRing.t/.55; alertRing.w=alertRing.h=.6+k*4.6; alertRing.i=(1-k)*.8; } else alertRing.i=0;
    for(const f of fxFlames) f.gl.i=(f.k>.5?.4:.28)*(.9+.1*Math.sin(t*8+f.x*3)+.06*Math.sin(t*19+f.z));
  }
  let eT=0;
  function particles(dt,t){ eT-=dt; if(eT<=0){ eT=.045; const p=tipV; F.emit('ember',{x:p.x+(Math.random()-.5)*.14,y:p.y+.2,z:p.z+(Math.random()-.5)*.14,vx:(Math.random()-.5)*.5-girl.vx*.12,vy:.8+Math.random()*1.1,vz:(Math.random()-.5)*.5-girl.vz*.12,wob:.5,drag:.6,life:.8+Math.random()*1.3,s0:.045+Math.random()*.025,s1:.01,cr:1,cg:.5,cb:.1,i:1});
      if(Math.random()<.5){ const a=Math.random()*TAU,d=1+Math.random()*4.5; F.emit('ember',{x:girl.x+Math.cos(a)*d,y:.2+Math.random()*2.4,z:girl.z+Math.sin(a)*d,vx:.12,vy:.12+Math.random()*.2,vz:-.1,wob:.35,life:2+Math.random()*2,s0:.022,s1:.02,cr:1,cg:.62,cb:.25,i:.0+.55,i1:0}); }
      for(const f of fxFlames) if(f.k>.5&&Math.random()<.16&&Math.hypot(f.x-girl.x,f.z-girl.z)<14) F.emit('ember',{x:f.x+(Math.random()-.5)*.2,y:f.y+.3,z:f.z+(Math.random()-.5)*.2,vx:(Math.random()-.5)*.3,vy:.7+Math.random()*.8,vz:(Math.random()-.5)*.3,wob:.4,life:1+Math.random(),s0:.05,s1:.01,cr:1,cg:.5,cb:.1}); } }

  /* ----- frame ----- */
  function update(dt,run){
    const t=st.t; if(run){ burst=Math.max(0,burst-dt); burstCD=Math.max(0,burstCD-dt); if(st.mode==='idle'){ girl.vx=damp(girl.vx,0,10,dt); girl.vz=damp(girl.vz,0,10,dt); girl.sp=damp(girl.sp,0,12,dt); } else { stepGirl(dt); gobs.forEach(g=>stepGob(g,dt)); stepKnight(dt); } poseAll(dt,t); lightAll(dt,t); particles(dt,t); F.update(dt,t); F.write(); shake=damp(shake,0,7,dt); }
    else if(st.dirty){ poseAll(.0001,t); lightAll(0,t); F.write(); shake=0; }
    const px=pxu(st.w,st.h); cam.px=px; cam.shake=shake; let tx=girl.x+girl.vx*.18,tz=girl.z+girl.vz*.18,oy=camOy(),ox=0;
    if(edit){ ox=edit.ox*st.w/px; oy=edit.oy*st.h/px; }
    if(focus){ const o=where(focus); if(o){ tx=lerp(girl.x,o.x,.62); tz=lerp(girl.z,o.z,.62); ox=0; oy=0; } }
    const k=cam.snap?1:1-Math.exp(-(run?4.2:5.5)*Math.min(.05,dt)), ax=cam.x,az=cam.z,ay=cam.oy,ab=cam.ox; cam.x=lerp(cam.x,tx,k); cam.z=lerp(cam.z,tz,k); cam.ox=lerp(cam.ox,ox,k); cam.oy=lerp(cam.oy,oy,k); cam.snap=false; cam.place(st.w,st.h,t);
    return Math.abs(cam.x-ax)+Math.abs(cam.z-az)+Math.abs(cam.oy-ay)+Math.abs(cam.ox-ab)>.0008;
  }

  /* ----- picking ----- */
  const nearGob=()=>{ if(last.gob!==undefined&&last.gobOn) return gobs[last.gob]; return gobs.reduce((m,g)=>Math.hypot(g.x-girl.x,g.z-girl.z)<Math.hypot(m.x-girl.x,m.z-girl.z)?g:m); };
  function where(id){ if(id==='knight') return {x:knight.x,y:knight.y+2.1,z:knight.z}; if(id==='torch') return {x:tipV.x,y:tipV.y+.2,z:tipV.z}; if(id==='goblin'){ const g=nearGob(); return {x:g.x,y:1.15,z:g.z}; } if(id==='girl') return {x:girl.x,y:1.0,z:girl.z}; if(id==='door') return {x:DOOR.x,y:1.4,z:DOOR.z+.2}; if(id==='prop') return last.prop||null; if(id==='floor') return last.floor||null; return null; }
  const scr=o=>cam.toScreen(o.x,o.y,o.z,st.w,st.h);
  function pick(x,y){ const px=cam.px, C=[]; const test=(id,label,pts,rad,bias,extra)=>{ let d=1e9; for(const p of pts){ const s=scr(p); d=Math.min(d,Math.hypot(s.x-x,s.y-y)); } const e=d-rad*px; if(e<Math.max(0,46-rad*px)) C.push({id,label,e:Math.max(-rad*px,e)-bias,extra}); };
    test('torch','Torch',[where('torch'),{x:tipV.x,y:tipV.y-.2,z:tipV.z}],.3,14);
    const kn=[]; for(let i=0;i<=6;i++) kn.push({x:knight.x,y:knight.y+i*.46,z:knight.z}); if(knight.y>.5) for(let i=0;i<4;i++) kn.push({x:STAT.x,y:i*.34,z:STAT.z}); test('knight','Knight statue',kn,.5,10);
    gobs.forEach((g,i)=>test('goblin','Goblin',[{x:g.x,y:.4,z:g.z},{x:g.x,y:.85,z:g.z},{x:g.x,y:1.25,z:g.z}],.42,12,{gob:i}));
    test('girl','Girl',[0,.4,.8,1.2,1.55].map(q=>({x:girl.x,y:q,z:girl.z})),.28,6);
    for(const p of props) test(p.id,p.label,[p],p.rad*.8,p.id==='door'?6:-6,{prop:p});
    const out=(id,label,o)=>{ const s=scr(o); return {id,label,x:s.x,y:s.y}; };
    if(C.length){ C.sort((a,b)=>a.e-b.e); const c=C[0]; if(c.extra&&c.extra.gob!==undefined){ last.gob=c.extra.gob; last.gobOn=true; } if(c.id==='prop') last.prop=c.extra.prop; return out(c.id,c.label,where(c.id)); }
    const g=cam.ground(x,y,st.w,st.h,0); const cx=Math.floor(g.x/2),cz=Math.floor(g.z/2); if(gd.floor(cx,cz)){ last.floor={x:g.x,y:0,z:g.z}; return {id:'floor',label:'Floor',x,y}; }
    let near=false; for(let j=-2;j<3;j++)for(let i=-2;i<3;i++) if(gd.floor(cx+i,cz+j)&&cx+i>=0&&cz+j>=0&&cx+i<gd.W&&cz+j<gd.H) near=true; if(near){ last.prop={x:g.x,y:0,z:g.z}; return {id:'prop',label:'Wall',x,y}; } return null; }

  const inst={
    resize(){ st.resize(); },
    setMode(m){ if(m===st.mode&&inst._m) return; const p=inst._m; inst._m=m; st.mode=m; hud.enable(m==='play'); hud.hush(); if(m==='play'){ if(p==='attract'||!p) reset(); edit=null; focus=null; } if(m==='attract'){ if(p!=='attract') reset(); } if(m==='idle'){ if(p==='attract'||!p) reset(); } st.dirty=true; },
    start(){ st.start(); }, stop(){ st.stop(); }, restart(){ reset(); }, setSound(){},
    destroy(){ hud.destroy(); st.destroy(); W.dispose(); F.dispose(); },
    snapshot(){ return st.snapshot(.8); },
    setVersion(v){ version=v===2?2:1; if(version===1) resetKnight(); st.dirty=true; },
    pick(x,y){ if(!st.w) st.size(); return pick(x,y); },
    anchor(id){ const o=where(id); if(!o) return {x:0,y:0,visible:false}; const s=scr(o); return {x:s.x,y:s.y,visible:s.z<1&&s.x>-10&&s.y>-10&&s.x<st.w+10&&s.y<st.h+10}; },
    focus(id){ focus=id||null; st.dirty=true; },
    poseForEdit(){ const s=STAT, R=cam.right,Fw=cam.fwd; resetKnight(); gobs.forEach(resetGob); last.gobOn=false; F.clear(); girl.x=s.x-1.85*R[0]-2.9*Fw[0]; girl.z=s.z-1.85*R[1]-2.9*Fw[1]; girl.vx=girl.vz=girl.sp=0; girl.f=Math.atan2(R[0]*.45+Fw[0],R[1]*.45+Fw[1]); burst=burstCD=0; const g=gobs[0]; g.x=girl.x+2.2*R[0]-5.1*Fw[0]; g.z=girl.z+2.2*R[1]-5.1*Fw[1]; g.f=Math.atan2(-R[0]-.35*Fw[0],-R[1]-.35*Fw[1]); g.state='patrol'; g.rest=2.5; g.cool=2.5; g.ri=2; edit={ox:0,oy:-.015}; focus=null; bot.path=null; cam.x=girl.x; cam.z=girl.z; cam.snap=true; for(let i=0;i<24;i++){ poseAll(.016,st.t); lightAll(.016,st.t); particles(.03,st.t); F.update(.03,st.t); } F.write(); st.dirty=true; },
    /* test hooks */ _dbg:()=>({girl:{x:girl.x,z:girl.z},i:bot.i,gob:gobs.map(g=>[g.state,+g.x.toFixed(1),+g.z.toFixed(1)]),kn:[knight.state,+knight.x.toFixed(1),+knight.z.toFixed(1)],info:st.R.info.render,fx:F.count()}), _step:(n,dt)=>{ for(let i=0;i<n;i++){ st.t+=dt; update(dt,true); } }
  };
  hud.enable(false); st.size(); inst._m=undefined; st.mode='attract'; reset();
  inst.setMode('attract'); await Promise.resolve(); emit('ready'); return inst;
}});
})();
