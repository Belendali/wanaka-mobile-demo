/* Play & keep exploration: one feed of games and videos, three ways to keep a game. Data only. */
(()=>{
const WK=window.WK, G=WK.GM, M=WK.MEDIA;
Object.assign(G.deep,{by:'Wanaka',av:'wanaka',sz:61.2,tip:'eat smaller fish, dodge the big ones'});
['sling','neon'].forEach(k=>{ delete G[k].land; delete G[k].dl; });
WK.ENG={deep:'feast',sling:'sling',neon:'neon',dark:'dark'};
const g={
 deep:{id:'deep',clip:'feast',name:'Deep Feast',by:'Wanaka',av:'wanaka',d:'Eat smaller fish, dodge the big ones.',cover:'c-deep',unit:'Score',start:'move',gest:'slide'},
 sling:{id:'sling',clip:'sling',name:'Slingshot Menace',by:'Leon',av:'leon',d:'Drag back to aim the slingshot. Let go to fire.',cover:'c-sling',unit:'Targets hit',start:'still',gest:'pull'},
 neon:{id:'neon',clip:'neon',name:'Wanaka Neon',by:'Wanaka',av:'wanaka',d:'A neon castle RPG. Clear every hall before dawn.',cover:'c-neon',unit:'Score',start:'still',gest:'tap'},
 dark:{id:'dark',clip:'dark',name:'Dark Room',by:'bowie',av:'bowie',d:'Find the exit before the last torch burns out. Co-op for figuring things out together.',n:['12.4k','86','1.3k'],cover:'c-dark',start:'move',gest:'slide'}};
const vid=(k,cover)=>({id:'v'+k,clip:M[k].clip,name:M[k].t,by:M[k].by,av:M[k].av,d:'Gameplay · '+G[M[k].clip].n,cover,media:k});
const v={a:vid(0,'c-sling'),b:vid(4,'c-m5'),c:vid(2,'c-neon'),d:vid(6,'c-dark')};
/* the same eight, three times round, so a long swipe session never runs out */
const order=[g.deep,v.b,g.sling,v.c,g.neon,v.d,g.dark,v.a, g.sling,v.d,g.deep,v.a,g.dark,v.b,g.neon,v.c, g.neon,v.b,g.dark,v.c,g.deep,v.a,g.sling,v.d];
WK.REEL=order.map(x=>Object.assign({},x,{pill:0,game:!x.clip||!!WK.ENG[x.id]}));
WK.FLOWS=[
 ['1 玩完再下载','游戏卡不会自己玩：点一下开始；Deep Feast、Dark Room 也可以直接左右滑上手。\n玩出感觉时底部弹出 Download full game，试玩结束时它长成大按钮。点了边下边玩（约 10 秒），好了直接接进全屏。\n玩的时候画面归游戏，下面作者那一条还是上下刷。',()=>WK.xp.mode(1)],
 ['2 上面玩，下面滑','上面的画面只管玩：手指一碰就开始，这一下就归游戏。\n下面整块是 App：在里面随便哪儿左滑 = 下一个，右滑 = 存下来（游戏同时开始下载）。玩到一半也能滑，点 Next / Save 也行。\n再点一次「2」重看 onboarding。',()=>WK.xp.mode(2)],
 ['3A 大箱子','tab bar 上站着一个大箱子。点箱子就存；也可以横着把卡片拎起来丢进去，箱子会张开、变大、猫爪伸出来接。\n停着：点一下玩、横着拎、上下刷。玩的时候画面归游戏，在作者那一条上下刷、横着拎。',()=>WK.xp.mode(3)],
 ['3B 游戏中心','Library 单独放到最右边：封面、下载圈、数字都在上面。Home、Create、Chats、Me 合成一条，Create 变回普通按钮。\n存只靠点 Save（就在它正上方），没有拖。横滑是 Top / Rooms，上下刷。',()=>WK.xp.mode(4)],
 ['4 卷轴，点开再玩','一进来卷轴滚一圈停住，中间那张往前凑一点，游戏已经在动，猫爪点一点：点开就直接玩。\n停着：整个屏幕都是 App 的，上下刷（用力甩会多滚几张）、左右换 Top / Rooms。放大之后画面里全归游戏。\n左下角的按钮（或者在下面那条上往上、往下拖）缩回去接着刷，游戏停在那一刻。再点一次「4」重看进场。',()=>WK.xp.mode(5)],
 ['Library','收下来的都在最上面，带下载圈；下好点一下直接玩完整版。',()=>WK.xp.lib()]];
})();
