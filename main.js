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
 const res=await fetch('./'+n+(n==='index.json'?'':'?v=32'));if(!res.ok)throw Error('组件加载失败，请刷新页面。');
 return n==='index.json'?res.json():res.text();
}
let spec=component('index.json').catch(()=>null);
async function gameSpec(){return (await spec)||(spec=await component('index.json'))}
const online=!window.riderBundle;
const library=online?null:gameLibrary({el,say,validate:async file=>{
 const t={file,spec:await gameSpec()};
 await verifyBytes(await fromDisk(t,':first'),t.spec.top);
 await verifyBytes(await fromDisk(t,':last'),t.spec.tail);
}});
const pit=riderPit(el);
let inspect=false,dock=false;
const pref31=(key,v)=>{try{
 const n='rider.31.'+key;
 if(v===undefined)return localStorage.getItem(n);
 localStorage.setItem(n,String(v));
}catch{return null}};
const lastLevel=pref31('quality');
if(['-1','0','1','2','3','4'].includes(lastLevel))el('level').value=lastLevel;
el('level').onchange=()=>pref31('quality',el('level').value);
function sizeDock(){
 if(!task?.dock||!document.body.classList.contains('dock31'))return;
 const box=el('cockpit').getBoundingClientRect(),pane=el('play');
 Object.assign(pane.style,{left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px'});
}
new ResizeObserver(sizeDock).observe(el('cockpit'));
window.addEventListener('resize',sizeDock);window.addEventListener('scroll',sizeDock,{passive:true});
function clearDock(){if(task?.dock)finish('')}
el('dockBtn').onclick=()=>{if(task)return;mode('solo');dock=true;inspect=true;el('start').click();inspect=dock=false};
el('dismiss31').onclick=()=>clearDock();
el('previewBtn').onclick=()=>{if(task?.dock&&task.visible){document.body.classList.remove('dock31');el('play').removeAttribute('style');el('main').hidden=true;task.dock=false;window.riderPort.dock=false;el('play').querySelector('iframe').contentWindow.opt31?.undock();return}if(!task){mode('solo');inspect=true;el('start').click();inspect=false}};
const tabs=['solo','make','join'];
const intro=[
 [online?'在线直玩　 /　无需开房':'本地模式　 /　无需开房','单人游玩',el('summary').textContent,'开始单人游戏　→'],
 ['1 对 1　 /　自定义赛制','创建房间','创建房间后把邀请链接发给一位好友。对方点开就能加入，无需下载游戏。','创建好友房间　↗'],
 ['1 对 1　 /　好友直连','加入好友',online?'粘贴完整的邀请链接，点击进入好友房间。游戏资源自动加载。':'粘贴房主发来的完整邀请链接。有相同版本的游戏文件时，可以选中它来缩短加载时间。','进入好友房间　↗']
];
function inviteCode(s){
 try{
   const u=new URL(s.trim());
   if(u.origin+u.pathname.replace(/index\.html$/,'')!==originPath)return null;
   const m=u.hash.match(/^#join=(rl-[0-9a-f]{32})\.([0-9a-f]{32})$/);return m&&{id:m[1],pass:m[2]};
 }catch{return null}
}
function mode(next){
 if(task?.dock&&task.visible)clearDock();if(task)return;
 selected=next;say('');
 const guest=next==='join',solo=next==='solo';
 el('rules').hidden=guest;el('brains').hidden=!solo||driveMode!==3;
 tabs.forEach(k=>el(k).setAttribute('aria-selected',k===next));
 const copy=intro[tabs.indexOf(next)];
 el('heroMode').textContent=guest?'好友直连':el(driveTabs[driveMode]).textContent;
 ['tagline','headline','summary','start'].forEach((id,i)=>el(id).textContent=copy[i]);
 el('driver').hidden=solo;el('localInfo').hidden=!solo;el('netInfo').hidden=solo;
 el('asGuest').hidden=!guest;el('name').placeholder=guest?'好友':'房主';
 el('invHint').textContent=inviteCode(el('invite').value)?'已识别邀请，驾驶模式跟随房主。':'驾驶模式跟随房主，请粘贴完整链接。';
 library?.render(guest);
}
let driveMode=3;
const driveTabs=['classic','nitro','pro','peak'];
function selectDrive(i){
 driveMode=i;pref31("mode",i);el("heroMode").textContent=el(driveTabs[i]).textContent;driveTabs.forEach((id,n)=>el(id).setAttribute('aria-pressed',n===i));
 el('nitroGuide').hidden=i===0;
 el('proGuide').hidden=el('assistBox').hidden=i<2;el('peakGuide').hidden=i!==3;el('brains').hidden=selected!=='solo'||i!==3;
 el('nitroGuide').querySelector('summary').textContent=i===3?'战斗指南与二段超频':i===2?'进阶操作与车型特性':'氮气用法与车型特性';
 el('ruleHelp').textContent=['保留原版驾驶、漂移与碰撞规则。','K 轻点冲刺 · 长按喷射 · 满氮双击超频 3 秒','K 氮气 · S 急刹 · 双击 A / D 侧闪 · Shift 漂移','2 蓄力 · 3 格挡 · K 超频 · S 急刹 · 双击 A / D 侧闪'][i];
}
driveTabs.forEach((id,i)=>el(id).onclick=()=>selectDrive(i));
const lastMode=pref31('mode');selectDrive(['0','1','2','3'].includes(lastMode)?+lastMode:3);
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
   document.body.classList.remove('dock31');el('play').removeAttribute('style');
   t.leaving=true;t.releaseWeb?.();retire(t);clearTimeout(t.limit);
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
 }catch{lost(t,t.conn)}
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
 const session=t.busy=t.conn;
 try{
   const bytes=await read(t,req.path);
   if(t.conn!==session)return;
   const dc=t.mediaReady&&t.bulk?.readyState==='open'?t.bulk:session.dataChannel;
   for(let p=0;p<bytes.length;p+=16380){
     while(dc.readyState==='open'&&task===t&&t.conn===session&&
      (dc.bufferedAmount>(t.racing?24576:393216)||t.racing&&session.dataChannel.bufferedAmount>2048))await nap(4);
     if(task!==t||t.conn!==session||dc.readyState!=='open')return;
     const a=bytes.subarray(p,p+16380),block=new Uint8Array(a.length+4);
     new DataView(block.buffer).setUint32(0,req.n);block.set(a,4);dc.send(block.buffer);
   }
   dc.send(JSON.stringify({end:req.n,length:bytes.length}));
 }catch{if(t.conn===session)send(t,{end:req.n,length:0})}
 finally{if(t.busy===session)t.busy=null}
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
       if(!a||Math.abs(a)>53||k>20)return;
       tick.push(a);
     }
     received(t,tick);return;
   }
   if(kind===0xf2&&!t.guest&&d.byteLength===6){
     const key=packet.getInt8(5);
     if(key&&Math.abs(key)<=21)t.worker.postMessage({i:1,m:{type:'input',id:String(packet.getUint32(1)),k:Math.abs(key)-1,down:key>0}});
     return;
   }
   if(kind!==0)return;
   const r=t.io;
   if(!t.guest||!r||d.byteLength<5||d.byteLength>16384||new DataView(d).getUint32(0)!==r.n)return;
   if(r.at+d.byteLength-4>r.data.length)return cancelIO(t,'资源校验失败。');
   r.data.set(new Uint8Array(d,4),r.at);r.at+=d.byteLength-4;r.arm();
   if(r.key.startsWith(':')&&((r.at/16380)%12===0||r.at===r.data.length))el('progress').textContent='正在从好友读取本局程序　'+Math.floor(r.at/r.data.length*100)+'%';
   return;
 }
 if(typeof d!=='string'||d.length>4096)return;
 let m;try{m=JSON.parse(d)}catch{return}
 if(!m||typeof m!=='object')return;
 if(control(t,m))return;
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
 if(t.guest)received(t,m.match);
 else t.worker.postMessage({i:1,m:m.match});
}
function priority32(t,key,work){
 t.pending32??=[];
 return new Promise((ok,bad)=>{
   const weight=key.startsWith(':')?0:key.endsWith('.bin')?1:key.endsWith('.mp4')?3:2;
   t.pending32.push({weight,work,ok,bad});
   t.pending32.sort((a,b)=>a.weight-b.weight);
   function pump(){
     if(t.running32)return;
     const next=t.pending32.shift();if(!next)return;
     t.running32=true;
     Promise.resolve().then(next.work).then(next.ok,next.bad).finally(()=>{t.running32=false;pump()});
   }
   queueMicrotask(pump);
 })
}
function read(t,key){
 guard(t);
 if(t.file||t.web){
   if(!t.local)t.local=new Map();
   if(t.local.has(key)){
     const v=t.local.get(key);t.local.delete(key);t.local.set(key,v);return v;
   }
   // Deduplicate asset reads and limit memory by the decoded byte count.
   const v=t.web?t.web(key):fromDisk(t,key);
   t.local.set(key,v);
   v.then(bytes=>{
      if(task!==t)return;
      t.bytes32=(t.bytes32||0)+bytes.byteLength;
      if(key.startsWith(':')||bytes.length>18*1048576){t.local.delete(key);return}
      t.resident??=new Map();t.resident.set(key,bytes.length);
      t.memory=(t.memory||0)+bytes.length;
      const budget=(navigator.deviceMemory<=4?30:54)*1048576;
      for(const k of t.local.keys()){
        if(t.memory<=budget&&t.resident.size<=15)break;
        if(!t.resident.has(k))continue;
        t.memory-=t.resident.get(k);t.resident.delete(k);t.local.delete(k);
      }
   },()=>t.local.delete(key));
   return v;
 }
 if(t.cache.has(key)){
   if(t.kept?.has(key)){const n=t.kept.get(key);t.kept.delete(key);t.kept.set(key,n)}
   return t.cache.get(key)
 }
 // Schedule only one request on the existing media channel. Code and geometry
 // can pass a waiting movie, but never interrupt a partially received frame.
 const job=priority32(t,key,()=>new Promise((yes,no)=>{
    guard(t);
    const n=++t.seq,[a,b]=bytesRange(t,key);
    const length=key.startsWith(':')?b-a:Math.ceil((b-a)*.75);
    const r=t.io={n,at:0,key,yes,no,data:new Uint8Array(length),arm(){
      clearTimeout(r.limit);r.limit=setTimeout(()=>{if(t.io===r)cancelIO(t,'对方的资源传输超时，请重新加入。')},30000)
    }};
    r.arm();send(t,{ask:{path:key,n}});
 }));
 job.catch(()=>{t.cache.delete(key)});
 t.cache.set(key,job);
 // The guest keeps a bounded working set. Pending requests retain their own buffers.
 job.then(data=>{
   t.bytes32=(t.bytes32||0)+data.byteLength;t.kept??=new Map();t.kept.set(key,data.byteLength);
   let bytes=0;for(const n of t.kept.values())bytes+=n;
   for(const [k,n] of t.kept){
     if(bytes<64*1024*1024)break;
     t.cache.delete(k);t.kept.delete(k);bytes-=n;
   }
 },()=>{});
 return job;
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
   t.visible=true;el('play').hidden=false;
   if(t.dock){document.body.classList.add('dock31');el('wait').hidden=true;el('form').hidden=false;
     tabs.forEach(k=>el(k).disabled=false);sizeDock();
   }else el('main').hidden=true;frame.focus();
 }
 const port=window.riderPort={
   io32(){
     let total=t.memory||0;if(t.kept)for(const len of t.kept.values())total+=len;
     return {read:+((t.bytes32||0)/1048576).toFixed(1),kept:+(total/1048576).toFixed(1)}
   },
   local:!!t.file||!!(t.web&&!navigator.connection?.saveData),dock:t.dock,smart:t.level===4,timing:k=>{
     if(task!==t||t.visible)return;
     (t.timeline??={})[k]=Math.round(performance.now()-t.init32);
     const step={models:[.84,'正在准备出场车型'],pose:[.86,'正在编译当前镜头'],shaders:[.93,'正在绘制第一帧'],body:[.55,'正在生成战车模型和展台'],scene:[.8,'正在初始化材质与光照'],menu:[1,'准备就绪']}[k];
     if(step){el('progress').textContent=step[1];el('wait').style.setProperty('--loaded',step[0])}
   },level:t.level===4?1:Math.max(0,t.level),preview:t.preview,setup:pit.setup(),garage:pit.garage,profile:pit.profile,record:pit.record,fx:{...pit.fx(),low:t.level<0,...(t.level<0||pit.fx().stable?{blur:false,trails:false,shake:false}:{}),...(pit.fx().stable?{fov:false}:{})},ruleset:t.ruleset,overdrive:t.ruleset>0,assist:t.assist,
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
   diagnose(){const q=t.delays;return {jitter:q.length>1?q.slice(1).reduce((a,v,i)=>a+Math.abs(v-q[i]),0)/(q.length-1):0,bulk:!!t.bulk,loading:!!(t.io||t.busy),queue:t.conn?.dataChannel.bufferedAmount||0}},
   rtt(){return t.delays.length?t.delays.slice().sort((a,b)=>a-b)[Math.floor(t.delays.length/2)]:null},
   quality(){return ['流畅','标准','高清','极致','智能'][t.level]||'极致流畅'},
   send:m=>{
     if(t!==task)return;
     if(m.type==='leave'){send(t,{bye:true});t.leaving=true}
     if(t.guest){
       if(m.type==='entered')t.entry=m;
       if(m.type==='loaded')t.sentReady=m;
       if(m.type==='finish')t.pendingFinish=m;
       send(t,{match:m});
     }else t.worker.postMessage({i:0,m});
   },
   listen:fn=>{
     t.receive=fn;
     showGame();
     port.send({type:'entered',name:t.name,ruleset:t.ruleset,assist:t.assist,kit:pit.setup().kit});
   }
 });
 if(!t.solo&&!t.guest){
   const localWorker=window.riderBundle?URL.createObjectURL(new Blob([window.riderBundle.worker],{type:'text/javascript'})):null;
   t.worker=new Worker(localWorker||'./match.js?v=32');
   if(localWorker)URL.revokeObjectURL(localWorker);
   t.worker.onerror=()=>fail(t,'房间引擎未能启动，请刷新网页。');
   t.worker.onmessage=({data:{i,m}})=>{
     if(t!==task)return;
     if(i===0){if(m.type==='room')t.racing=m.stage==='race';t.receive?.(m)}
     else {retain(t,m);send(t,{match:m})}
   };
 }
 el('wait').style.setProperty('--loaded',.4);
 let page=window.patchRider(html,n=>files[n],true,t.solo);
 if(t.web)page=page.replaceAll('本地资源读取失败，请重试或检查安装包是否完整。','在线资源加载失败，请检查网络后点击重试。');
 frame.allow=t.solo?'fullscreen; autoplay':'fullscreen; autoplay; clipboard-write';
 frame.title=t.solo?'单人游玩':'好友对战';
 frame.srcdoc=t.solo&&!t.web?page:page.replace('setTimeout(()=>controller.abort(),16000)','setTimeout(()=>controller.abort(),220000)');
 el('play').replaceChildren(frame);
 status('正在装配战车',t.web?'正在加载展台、战车和赛场…':t.solo?'正在从本机读取战车和场地…':'保持页面在前台。加载时间取决于设备性能和房主的上传速度。');
}
el('start').onclick=async()=>{
 if(task?.dock&&task.visible)clearDock();
 if(task)return;
 el('wait').style.setProperty('--loaded',.1);
 const solo=selected==='solo',asGuest=selected==='join';
 const invite=asGuest?inviteCode(el('invite').value):null;
 if(asGuest&&!invite)return say('请粘贴由本网页生成的完整邀请网址。');
 const t=task={init32:performance.now(),solo,dock,preview:inspect,guest:asGuest,level:Number(el('level').value),ruleset:asGuest?0:driveMode,assist:el('assist').checked};
 tabs.forEach(k=>el(k).disabled=true);
 say('');el('form').hidden=true;el('wait').hidden=false;
 t.limit=setTimeout(()=>fail(t,online?'装配超时。请检查网络和浏览器图形加速，再试一次。':solo?'装配超时。请检查原版文件和浏览器图形加速。':'装配超时。请检查网络和浏览器图形加速，重新开房。'),210000);
 try{
   status(online?'正在加载游戏':'正在检查版本',online?'正在连接在线资源…':'正在校验 r10 文件。');
   if(!online){
     t.file=await library.open(asGuest);
     guard(t);
     if(!asGuest&&!t.file)return fail(t,'请先选择电脑上已有的 r10 网页版 HTML 文件。');
   }
   t.spec=await gameSpec();
   guard(t);
   el('wait').style.setProperty('--loaded',.15);
   if(online){
     t.web=await openRiderStream(t);
     guard(t);
     // Start the shared garage in parallel with the two runtime segments.
     read(t,'packs/home.bin').catch(()=>{});
   }
   const getCode=async()=>{
     const pair=t.web?await Promise.all([':first',':last'].map(k=>read(t,k).then(text)))
                    :await Promise.all([verified(t,':first',t.spec.top),verified(t,':last',t.spec.tail)]);
     return pair.join('');
   };
   let code=t.file||t.web?await getCode():null;
   t.webReady=true;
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
