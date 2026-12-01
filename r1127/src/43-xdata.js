/* Play & keep exploration: one feed of games and videos, three ways to keep a game. Data only. */
(()=>{
const WK=window.WK, G=WK.GM, M=WK.MEDIA;
Object.assign(G.deep,{by:'Wanaka',av:'wanaka',sz:61.2,tip:'eat smaller fish, dodge the big ones'});
['sling','neon'].forEach(k=>{ delete G[k].land; delete G[k].dl; });
WK.ENG={deep:'feast',sling:'sling',neon:'neon',dark:'dark'};
const g={
 deep:{id:'deep',clip:'feast',name:'Deep Feast',by:'Wanaka',av:'wanaka',d:'Eat smaller fish, dodge the big ones.',cover:'c-deep',unit:'Score',start:'move',hint:'Slide to swim'},
 sling:{id:'sling',clip:'sling',name:'Slingshot Menace',by:'Leon',av:'leon',d:'Drag back to aim the slingshot. Let go to fire.',cover:'c-sling',unit:'Targets hit',start:'still',hint:'Tap to start'},
 neon:{id:'neon',clip:'neon',name:'Wanaka Neon',by:'Wanaka',av:'wanaka',d:'A neon castle RPG. Clear every hall before dawn.',cover:'c-neon',unit:'Score',start:'still',hint:'Tap to start'},
 dark:{id:'dark',clip:'dark',name:'Dark Room',by:'bowie',av:'bowie',d:'Find the exit before the last torch burns out. Co-op for figuring things out together.',n:['12.4k','86','1.3k'],cover:'c-dark',start:'move',hint:'Slide to walk'}};
const vid=(k,cover)=>({id:'v'+k,clip:M[k].clip,name:M[k].t,by:M[k].by,av:M[k].av,d:'Gameplay · '+G[M[k].clip].n,cover,media:k});
const v={a:vid(0,'c-sling'),b:vid(4,'c-m5'),c:vid(2,'c-neon'),d:vid(6,'c-dark')};
/* the same eight, three times round, so a long swipe session never runs out */
const order=[g.deep,v.b,g.sling,v.c,g.neon,v.d,g.dark,v.a, g.sling,v.d,g.deep,v.a,g.dark,v.b,g.neon,v.c, g.neon,v.b,g.dark,v.c,g.deep,v.a,g.sling,v.d];
WK.REEL=order.map(x=>Object.assign({},x,{pill:0,game:!x.clip||!!WK.ENG[x.id]}));
WK.FLOWS=[
 ['1 玩完再下载','游戏卡不会自己玩：点一下开始；Deep Feast、Dark Room 也可以直接左右滑上手。\n玩出感觉时底部弹出 Download full game，试玩结束时它长成大按钮。点了边下边玩（约 10 秒），好了直接接进全屏。\n玩的时候画面归游戏，下面作者那一条还是上下刷。',()=>WK.xp.mode(1)],
 ['2 右滑收下','上下是正常刷。右滑 = 喜欢，飞进 Library 并开始下载；左滑 = 不喜欢，可以 Undo。视频右滑只收藏。\n点一下开始玩；玩的时候在下面作者那一条左右滑。',()=>WK.xp.mode(2)],
 ['3 拖进 Save','右下角一直有一个大的 Save。点它就存；也可以横着拖，把卡片拎起来扔进去。存完变成下载圈，好了就变 Play。\n点一下开始玩。',()=>WK.xp.mode(3)],
 ['Library','收下来的都在最上面，带下载圈；下好点一下直接玩完整版。',()=>WK.xp.lib()]];
})();
