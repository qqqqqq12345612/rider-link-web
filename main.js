'use strict';
const el=id=>document.getElementById(id);
const say=t=>{el('note').textContent=t};
const nap=n=>new Promise(res=>setTimeout(res,n));
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
const text=u=>new TextDecoder().decode(u);
let selected='solo',task=null;
const originPath=window.riderBundle?.site||location.origin+location.pathname.replace(/index\.html$/,'');
async function component(n){
 if(window.riderBundle)return window.riderBundle[n];
 const res=await fetch('./'+n+(n==='index.json'?'':'?v=5'));if(!res.ok)throw Error('组件加载失败，请刷新页面。');
 return n==='index.json'?res.json():res.text();
}
let spec=component('index.json').catch(()=>null);
async function gameSpec(){return (await spec)||(spec=await component('index.json'))}
const library=gameLibrary({el,say,validate:async file=>{
 const t={file,spec:await gameSpec()};
 await verifyBytes(await fromDisk(t,':first'),t.spec.top);
 await verifyBytes(await fromDisk(t,':last'),t.spec.tail);
}});
const tabs=['solo','make','join'];
const intro=[
 ['本地模式　 /　无需开房','单人游玩',el('summary').textContent,'开始单人游戏　→'],
 ['1 对 1　 /　三局两胜','创建房间','创建房间后把邀请链接发给一位好友。对方点开就能加入，无需下载游戏。','创建好友房间　↗'],
 ['1 对 1　 /　好友直连','加入好友','粘贴房主发来的完整邀请链接。有相同版本的游戏文件时，可以选中它来缩短加载时间。','进入好友房间　↗']
];
function inviteCode(s){
 try{
   const u=new URL(s.trim());
   if(u.origin+u.pathname.replace(/index\.html$/,'')!==originPath)return null;
   const m=u.hash.match(/^#join=(rl-[0-9a-f]{32})\.([0-9a-f]{32})$/);return m&&{id:m[1],pass:m[2]};
 }catch{return null}
}
function mode(next){
 if(task)return;
 selected=next;say('');
 const guest=next==='join',solo=next==='solo';
 el('rules').hidden=guest;
 tabs.forEach(k=>el(k).setAttribute('aria-selected',k===next));
 const copy=intro[tabs.indexOf(next)];
 ['tagline','headline','summary','start'].forEach((id,i)=>el(id).textContent=copy[i]);
 el('driver').hidden=solo;el('localInfo').hidden=!solo;el('netInfo').hidden=solo;
 el('asGuest').hidden=!guest;el('name').placeholder=guest?'好友':'房主';
 el('invHint').textContent=inviteCode(el('invite').value)?'已识别邀请，驾驶模式跟随房主。':'驾驶模式跟随房主，请粘贴完整链接。';
 library.render(guest);
}
let driveMode=2;
const driveTabs=['classic','nitro','pro'];
function selectDrive(i){
 driveMode=i;driveTabs.forEach((id,n)=>el(id).setAttribute('aria-pressed',n===i));
 el('nitroGuide').hidden=i===0;
 el('proGuide').hidden=el('assistBox').hidden=i!==2;
 el('nitroGuide').querySelector('summary').textContent=i===2?'进阶操作与车型特性':'氮气用法与车型特性';
 el('ruleHelp').textContent=['保留原版驾驶、漂移与碰撞规则。','K 轻点冲刺 · 长按喷射 · 满氮双击超频 3 秒','K 氮气 · S 急刹 · 双击 A / D 侧闪 · Shift 漂移'][i];
}
driveTabs.forEach((id,i)=>el(id).onclick=()=>selectDrive(i));
selectDrive(2);
function syncHash(){
 if(task)return;
 if(location.hash.startsWith('#join='))el('invite').value=location.href;
 mode(location.hash.startsWith('#join=')?'join':'solo');
}
tabs.forEach((k,i)=>{
 el(k).onclick=()=>mode(k);
 el(k).onkeydown=e=>{
   const dir=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
   if(dir&&!task){e.preventDefault();mode(tabs[(i+dir+tabs.length)%tabs.length]);el(selected).focus()}
 };
});
el('invite').oninput=()=>{el('invHint').textContent=inviteCode(el('invite').value)?'已识别邀请。':'请使用本网页版生成的完整链接。'};
syncHash();window.addEventListener('hashchange',syncHash);
function status(title,detail=''){el('status').textContent=title;el('progress').textContent=detail}
function finish(message){
 const t=task;task=null;
 if(t){
   clearInterval(t.beat);clearTimeout(t.limit);
   tabs.forEach(k=>el(k).disabled=false);
   try{t.worker?.terminate();t.peer?.destroy()}catch{}
   if(t.io)cancelIO(t,'房间已结束');
 }
 el('play').hidden=true;el('play').replaceChildren();el('main').hidden=false;
 el('wait').hidden=true;el('form').hidden=false;window.riderPort=null;
 el(selected).focus({preventScroll:true});
 say(message||'已返回大厅。');
}
function fail(t,message){if(task===t)finish(message)}
el('cancel').onclick=()=>finish('已取消。');
window.addEventListener('pagehide',()=>{if(task)finish()});
function guard(t){if(t!==task)throw Error('已结束游戏。')}
const errorText='未能建立直连。请确认房主仍在线，或切换网络。若网络不允许直连，可改用原来的 Windows 中继模式。';
const config={config:{iceServers:[{urls:'stun:stun.cloudflare.com:3478'}]}};
async function signal(t){
 if(!window.Peer)throw Error('连接组件加载失败，请刷新网页。');
 t.peer=new Peer(t.guest?'rg-'+token():t.id,config);
 t.peer.on('error',e=>{
   if(t.conn?.open||task!==t)return;
   fail(t,e.type==='peer-unavailable'?'找不到房间，链接可能已过期。请向房主要一条新邀请。':errorText)
 });
 t.peer.on('disconnected',()=>{
   if(t===task&&!t.conn?.open&&t.peer&&!t.peer.destroyed){
     try{t.peer.reconnect()}catch{fail(t,'信令服务断开，请重新创建房间。')}
   }
 });
 if(!t.guest)t.peer.on('connection',c=>accept(t,c));
 await new Promise((yes,no)=>{
   const timer=setTimeout(()=>no(Error('信令服务没有响应，请稍后重试。')),22000);
   t.peer.once('open',()=>{clearTimeout(timer);yes()});
 });
 guard(t);
 if(!t.guest)return;
 status('正在连接房主','邀请只在房主开房期间有效。');
 const c=t.peer.connect(t.id,{serialization:'raw',reliable:true});
 await new Promise((yes,no)=>{
   const timer=setTimeout(()=>no(Error(errorText)),26000);
   c.on('open',()=>{c.dataChannel.binaryType='arraybuffer';c.send(JSON.stringify({auth:t.pass,ruleVersion:5}))});
   c.on('data',d=>{
     if(t!==task)return;
     if(t.conn){message(t,d);return}
     if(typeof d!=='string')return;
     try{
       const a=JSON.parse(d);
       if(a.update){clearTimeout(timer);no(Error('双方需使用新版大厅，请刷新后重新开房。'))}
       else if(a.ok){clearTimeout(timer);bind(t,c);yes()}
       else if(a.deny){clearTimeout(timer);no(Error('房间已满或邀请无效。'))}
     }catch{}
   });
 });
}
function accept(t,c){
 if(task!==t)return c.close();
 const end=setTimeout(()=>{if(t.conn!==c)c.close()},12000);
 c.on('open',()=>{c.dataChannel.binaryType='arraybuffer'});
 c.on('data',d=>{
   if(task!==t)return;
   if(t.conn===c){message(t,d);return}
   let auth,ruleVersion;try{if(typeof d==='string'&&d.length<150)({auth,ruleVersion}=JSON.parse(d))}catch{}
   if(t.conn||auth!==t.pass){
      try{c.send(JSON.stringify({deny:true}));setTimeout(()=>c.close(),250)}catch{}return;
   }
   if(ruleVersion!==5){c.send(JSON.stringify({deny:true,update:true}));setTimeout(()=>c.close(),250);return}
   clearTimeout(end);bind(t,c);
   c.send(JSON.stringify({ok:true}));
 });
}
function bind(t,c){
 t.conn=c;t.last=performance.now();
 c.on('close',()=>fail(t,'另一位车手已离开或直连中断。请重新开房。'));
 c.on('error',()=>fail(t,'直连中断，请重新开房。'));
 t.beat=setInterval(()=>{
    if(t!==task)return;
    if(performance.now()-t.last>35000)return fail(t,'好友连接超时，房间已关闭。');
    send(t,{ping:performance.now()});
 },800);
}
function send(t,data){
 if(task!==t||!t.conn?.open)return;
 try{
   const m=data.match;
   // 0xf1 = authoritative tick + signed controls, 0xf2 = round ID + signed guest key.
   // Resource blocks use a big-endian request counter with a zero high byte.
   if(!t.guest&&Array.isArray(m)){
     const bytes=new Int8Array(4+m.length);
     bytes[0]=0xf1;new DataView(bytes.buffer).setUint32(1,m[0]);
     for(let j=1;j<m.length;j++)bytes[j+4]=m[j];
     t.conn.dataChannel.send(bytes.buffer);
   }else if(t.guest&&m?.type==='input'){
     const bytes=new Int8Array(6);
     bytes[0]=0xf2;new DataView(bytes.buffer).setUint32(1,Number(m.id));
     bytes[5]=(m.down?1:-1)*(m.k+1);
     t.conn.dataChannel.send(bytes.buffer);
   }else t.conn.send(JSON.stringify(data));
 }catch{fail(t,'连接已断开。')}
}
function bytesRange(t,key){
 if(key===':first')return [0,t.spec.first];
 if(key===':last')return [t.spec.last,t.spec.size];
 const v=Object.hasOwn(t.spec.files,key)?t.spec.files[key]:null;
 if(!Array.isArray(v))throw Error('未知游戏资源。');
 return v;
}
async function fromDisk(t,key){
 const [a,b]=bytesRange(t,key);
 const part=t.file.slice(a,b);
 if(key.startsWith(':'))return new Uint8Array(await part.arrayBuffer());
 const raw=await part.text();
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(raw);
 const s=atob(raw),v=new Uint8Array(s.length);
 for(let i=0;i<s.length;i++)v[i]=s.charCodeAt(i);
 return v;
}
async function provide(t,req){
 if(t.guest||t.busy||typeof req.path!=='string'||!Number.isSafeInteger(req.n)||req.n<1)return;
 t.busy=true;
 try{
   const bytes=await fromDisk(t,req.path);
   const dc=t.conn.dataChannel;
   for(let p=0;p<bytes.length;p+=16380){
     while(dc.readyState==='open'&&dc.bufferedAmount>(t.racing?49152:320000))await nap(4);
     if(task!==t||dc.readyState!=='open')return;
     const a=bytes.subarray(p,p+16380),block=new Uint8Array(a.length+4);
     new DataView(block.buffer).setUint32(0,req.n);block.set(a,4);dc.send(block.buffer);
   }
   send(t,{end:req.n,length:bytes.length});
 }catch{send(t,{end:req.n,length:0})}
 finally{t.busy=false}
}
function cancelIO(t,reason){
 const old=t.io;if(!old)return;
 clearTimeout(old.limit);t.io=null;old.no(Error(reason));
}
function message(t,d){
 if(task!==t)return;
 t.last=performance.now();
 if(d instanceof ArrayBuffer){
   if(d.byteLength<5)return;
   const packet=new DataView(d),kind=packet.getUint8(0);
   if(kind===0xf1&&t.guest&&d.byteLength<=125){
     const tick=[packet.getUint32(1)];
     for(let j=5;j<d.byteLength;j++){
       const a=packet.getInt8(j),k=(Math.abs(a)-1)%32;
       if(!a||Math.abs(a)>51||k>18)return;
       tick.push(a);
     }
     t.receive?.(tick);return;
   }
   if(kind===0xf2&&!t.guest&&d.byteLength===6){
     const key=packet.getInt8(5);
     if(key&&Math.abs(key)<=19)t.worker.postMessage({i:1,m:{type:'input',id:String(packet.getUint32(1)),k:Math.abs(key)-1,down:key>0}});
     return;
   }
   if(kind!==0)return;
   const r=t.io;
   if(!t.guest||!r||d.byteLength<5||d.byteLength>16384||new DataView(d).getUint32(0)!==r.n)return;
   if(r.at+d.byteLength-4>r.data.length)return cancelIO(t,'资源校验失败。');
   r.data.set(new Uint8Array(d,4),r.at);r.at+=d.byteLength-4;r.arm();
   if(r.key.startsWith(':'))el('progress').textContent='正在从好友读取本局程序　'+Math.floor(r.at/r.data.length*100)+'%';
   return;
 }
 if(typeof d!=='string'||d.length>4096)return;
 let m;try{m=JSON.parse(d)}catch{return}
 if(!m||typeof m!=='object')return;
 if(Number.isFinite(m.ping))return send(t,{pong:m.ping});
 if(Number.isFinite(m.pong)){
   const ms=performance.now()-m.pong;if(ms>=0&&ms<12000){t.delays.push(ms);if(t.delays.length>11)t.delays.shift()}return;
 }
 if(m.ask&&!t.guest)return void provide(t,m.ask);
 if(t.guest&&t.io&&m.end===t.io.n){
   const r=t.io;
   if(!m.length||m.length!==r.at||r.data.length-r.at>2)return cancelIO(t,'本局资源读取失败。');
   t.io=null;clearTimeout(r.limit);r.yes(r.data.subarray(0,r.at));return;
 }
 if(!m.match)return;
 if(t.guest)t.receive?.(m.match);
 else t.worker.postMessage({i:1,m:m.match});
}
function read(t,key){
 guard(t);
 if(t.file)return fromDisk(t,key);
 if(t.cache.has(key))return t.cache.get(key);
 const job=t.queue.then(()=>new Promise((yes,no)=>{
    guard(t);
    const n=++t.seq,[a,b]=bytesRange(t,key);
    const length=key.startsWith(':')?b-a:Math.ceil((b-a)*.75);
    const r=t.io={n,at:0,key,yes,no,data:new Uint8Array(length),arm(){
      clearTimeout(r.limit);r.limit=setTimeout(()=>{if(t.io===r)cancelIO(t,'对方的资源传输超时，请重新加入。')},30000)
    }};
    r.arm();send(t,{ask:{path:key,n}});
 }));
 t.queue=job.catch(()=>{t.cache.delete(key)});
 t.cache.set(key,job);return job;
}
async function verifyBytes(b,hash){
 const digest=await crypto.subtle.digest('SHA-256',b);
 const h=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
 if(h!==hash)throw Error('原版文件不匹配或不是指定的 r10 网页版，已停止运行。');
}
async function verified(t,key,hash){
 const bytes=await read(t,key);await verifyBytes(bytes,hash);return text(bytes);
}
function launch(t,html,files){
 guard(t);
 const frame=document.createElement('iframe');
 function showGame(){
   guard(t);clearTimeout(t.limit);
   el('play').hidden=false;el('main').hidden=true;frame.focus();
 }
 const port=window.riderPort={
   level:t.level,ruleset:t.ruleset,overdrive:t.ruleset>0,assist:t.assist,
   finish:msg=>setTimeout(()=>fail(t,msg),60),
   read:async(path,o={})=>{
     if(!path.startsWith('./media/'))throw Error('不支持的资源。');
     if(o.signal?.aborted)throw new DOMException('Aborted','AbortError');
     const data=await read(t,path.slice(8));
     return new Response(data,{headers:{'Content-Type':path.endsWith('.mp4')?'video/mp4':path.endsWith('.mp3')?'audio/mpeg':'application/octet-stream'}});
   }
 };
 if(t.solo)port.ready=showGame;
 else Object.assign(port,{
   url:originPath+'#join='+t.id+'.'+t.pass,
   rtt(){return t.delays.length?t.delays.slice().sort((a,b)=>a-b)[Math.floor(t.delays.length/2)]:null},
   quality(){return ['流畅','标准','高清'][t.level]},
   send:m=>{
     if(t!==task)return;
     if(t.guest)send(t,{match:m});else t.worker.postMessage({i:0,m});
   },
   listen:fn=>{
     t.receive=fn;
     showGame();
     port.send({type:'entered',name:t.name,ruleset:t.ruleset,assist:t.assist});
   }
 });
 if(!t.solo&&!t.guest){
   const localWorker=window.riderBundle?URL.createObjectURL(new Blob([window.riderBundle.worker],{type:'text/javascript'})):null;
   t.worker=new Worker(localWorker||'./match.js?v=5');
   if(localWorker)URL.revokeObjectURL(localWorker);
   t.worker.onerror=()=>fail(t,'房间引擎未能启动，请刷新网页。');
   t.worker.onmessage=({data:{i,m}})=>{
     if(t!==task)return;
     if(i===0){if(m.type==='room')t.racing=m.stage==='race';t.receive?.(m)}
     else send(t,{match:m});
   };
 }
 const page=window.patchRider(html,n=>files[n],true,t.solo);
 frame.allow=t.solo?'fullscreen; autoplay':'fullscreen; autoplay; clipboard-write';
 frame.title=t.solo?'单人游玩':'好友对战';
 frame.srcdoc=t.solo?page:page.replace('setTimeout(()=>controller.abort(),16000)','setTimeout(()=>controller.abort(),220000)');
 el('play').replaceChildren(frame);
 status('正在装配战车',t.solo?'正在从本机读取战车和场地…':'保持页面在前台。加载时间取决于设备性能和房主的上传速度。');
}
el('start').onclick=async()=>{
 if(task)return;
 const solo=selected==='solo',asGuest=selected==='join';
 const invite=asGuest?inviteCode(el('invite').value):null;
 if(asGuest&&!invite)return say('请粘贴由本网页生成的完整邀请网址。');
 const t=task={solo,guest:asGuest,level:Number(el('level').value),ruleset:asGuest?0:driveMode,assist:el('assist').checked};
 tabs.forEach(k=>el(k).disabled=true);
 say('');el('form').hidden=true;el('wait').hidden=false;
 t.limit=setTimeout(()=>fail(t,solo?'装配超时。请检查原版文件和浏览器图形加速。':'装配超时。请检查网络和浏览器图形加速，重新开房。'),210000);
 try{
   status('正在检查版本','正在校验 r10 文件。');
   t.file=await library.open(asGuest);
   guard(t);
   if(!asGuest&&!t.file)return fail(t,'请先选择电脑上已有的 r10 网页版 HTML 文件。');
   t.spec=await gameSpec();
   guard(t);
   const getCode=async()=>await verified(t,':first',t.spec.top)+await verified(t,':last',t.spec.tail);
   let code=t.file?await getCode():null;
   guard(t);
   if(solo)return launch(t,code,null);
   Object.assign(t,{id:invite?.id||'rl-'+token(),pass:invite?.pass||token(),
     delays:[],queue:Promise.resolve(),cache:new Map(),seq:0,name:el('name').value.trim()||(asGuest?'好友':'房主')});
   const files=Object.fromEntries(await Promise.all(['room.js','room.css','panel.html'].map(async n=>[n,await component(n)])));
   guard(t);status('正在连接信令服务','请保持本页面打开。');
   await signal(t);guard(t);
   if(!code){status('正在读取好友资源');code=await getCode()}
   launch(t,code,files);
 }catch(e){fail(t,e.message||'启动失败，请重试。')}
};

