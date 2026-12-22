// One reliable control stream. A second SCTP stream on the same authenticated peer carries media.
const wire=6;
function retire(t){
 clearTimeout(t.retry);clearTimeout(t.deadline);clearInterval(t.heartbeat);
 try{t.bulk?.close();t.candidate?.close()}catch{}
}
function retain(t,m){
 if(Array.isArray(m)){
   t.log[m[0]%960]=m;t.top=m[0];return;
 }
 if(m.type==='load'){t.launch=m;t.start=t.result=null;t.log=[];t.top=0}
 if(m.type==='start')t.start=m;
 if(m.type==='score')t.result=m;
 if(m.type==='abort'){t.launch=t.start=t.result=null;t.log=[];t.top=0}
 if(m.type==='seat')t.seatInfo=m;
 if(m.type==='room')t.roomState=m;
}
function received(t,m){
 if(Array.isArray(m))t.tick=m[0];
 if(m.type==='room')t.racing=m.stage==='race';
 if(m.type==='load'){t.round=m.id;t.tick=0;t.started=t.scored=false;t.sentReady=null;t.pendingFinish=null}
 if(m.type==='start')t.started=true;
 if(m.type==='score')t.scored=true;
 if(m.type==='abort'){t.tick=0;t.round=null;t.started=t.scored=false}
 t.receive?.(m);
}
function resumeHost(t,hello){
 const local=m=>send(t,{match:m});
 if(t.launch){
   const same=hello.round===t.launch.id;
   const n=same&&Number.isInteger(hello.tick)?hello.tick:0;
   if(n<0||n>t.top||t.top-n>960){
     t.worker.postMessage({i:0,m:{type:'abort'}});return;
   }
   if(!same)local(t.launch);
   if(t.start&&(!same||!hello.started))local(t.start);
   for(let j=n+1;j<=t.top;j++)local(t.log[j%960]);
   if(t.result&&(!same||!hello.scored))local(t.result);
 }else if(hello.round)local({type:'abort',message:'房间状态已恢复'});
 if(t.seatInfo&&t.roomState?.people[1])local(t.seatInfo);
 if(t.roomState)local(t.roomState);
 send(t,{resumed:true});
}
function channel(t,c){
 try{
   const data=c.peerConnection.createDataChannel('rider-media-6',{ordered:true});
   data.binaryType='arraybuffer';
   data.onopen=()=>{if(task===t&&c===t.conn)t.bulk=data;else data.close()};
   data.onclose=()=>{if(t.bulk===data)t.bulk=null};
 }catch{}
}
function signal(t){
 Object.assign(t,{top:0,tick:0,log:[],last:performance.now(),since:0});
 if(!window.Peer)return Promise.reject(Error('连接组件加载失败，请刷新网页。'));
 t.peer=new Peer(t.guest?'rg-'+token():t.id,config);
 return new Promise((ok,no)=>{
   const timer=setTimeout(()=>no(Error('信令超时，请重试。')),39000);
   t.connected=()=>{clearTimeout(timer);ok()};
   t.refuse=msg=>{clearTimeout(timer);no(Error(msg))};
   t.peer.on('error',e=>{
     if(task!==t||t.conn?.open)return;
     if(t.since){retry(t);return}
     if(!t.ticket)t.refuse(e.type==='peer-unavailable'?'找不到房间，请向房主要一条新邀请。':errorText);
   });
   t.peer.on('disconnected',()=>{
     if(task===t&&!t.peer.destroyed){try{t.peer.reconnect()}catch{}}
   });
   if(!t.guest)t.peer.on('connection',c=>accept(t,c));
   t.peer.once('open',()=>{
     if(task!==t)return;
     if(t.guest){status('正在连接房主','邀请只在房主开房期间有效。');dial(t)}
     else t.connected();
   });
 });
}
function retry(t,ms=800){
 if(task!==t||!t.since)return;
 clearTimeout(t.retry);
 t.retry=setTimeout(()=>{
   if(task!==t||!t.since)return;
   if(t.peer.disconnected){try{t.peer.reconnect()}catch{}retry(t,1300)}
   else if(t.guest&&!t.candidate)dial(t);
 },ms);
}
function dial(t){
 if(t!==task||t.candidate||t.conn)return;
 let c;
 try{c=t.peer.connect(t.id,{serialization:'raw',reliable:true})}catch{}
 if(!c)return t.since?retry(t):t.refuse(errorText);
 t.candidate=c;
 const drop=()=>{
   if(t.candidate!==c)return;
   t.candidate=null;try{c.close()}catch{}
   if(t.since)retry(t);else t.refuse(errorText);
 };
 const timeout=setTimeout(drop,t.since?4600:25500);
 c.on('error',drop);c.on('close',drop);
 // The dialing side already owns its control stream. Keep PeerJS from
 // replacing that stream when the host creates a second media channel.
 const pc=c.peerConnection,original=pc?.ondatachannel;
 if(pc)pc.ondatachannel=e=>{
   const d=e.channel;if(d.label!=='rider-media-6')return original?.call(pc,e);
   d.binaryType='arraybuffer';d.onmessage=ev=>{if(task===t&&t.conn===c)message(t,ev.data)};
   d.onopen=()=>{if(task===t&&t.conn===c){t.bulk=d;send(t,{mediaReady:true})}};
   d.onclose=()=>{if(t.bulk===d)t.bulk=null};
 };
 c.on('open',()=>{
   if(c!==t.candidate||task!==t)return;
   c.dataChannel.binaryType='arraybuffer';
   c.send(JSON.stringify({auth:t.pass,ruleVersion:wire,ticket:t.ticket,round:t.round,tick:t.tick,started:t.started,scored:t.scored}));
 });
 c.on('data',d=>{
   if(task!==t)return;
   if(t.conn===c)return message(t,d);
   if(t.candidate!==c||typeof d!=='string'||d.length>512)return;
   let a;try{a=JSON.parse(d)}catch{return}
   if(a?.ok&&/^[a-f0-9]{32}$/.test(a.ticket)){
     clearTimeout(timeout);t.candidate=null;t.ticket=a.ticket;bind(t,c);t.connected();return;
   }
   if(a?.deny){
     if(t.since){drop();return}
     t.refuse(a.update?'双方联机版本不兼容。请双方打开最新版大厅，重新开房并发送新邀请。':'房间已满或邀请无效。');
   }
 });
}
function accept(t,c){
 if(task!==t)return c.close();
 const end=setTimeout(()=>{if(t.conn!==c)c.close()},12000);
 c.on('open',()=>{c.dataChannel.binaryType='arraybuffer'});
 c.on('data',d=>{
   if(task!==t)return;
   if(t.conn===c)return message(t,d);
   let h;try{if(typeof d==='string'&&d.length<512)h=JSON.parse(d)}catch{}
   const returning=t.ticket&&h?.ticket===t.ticket&&t.guestId===c.peer;
   if(c!==t.conn&&(!h||h.auth!==t.pass||h.ruleVersion!==wire||t.ticket&&!returning||!t.ticket&&h.ticket)){
     try{c.send(JSON.stringify({deny:true,update:h?.ruleVersion!==wire}));setTimeout(()=>c.close(),250)}catch{}return;
   }
   clearTimeout(end);
   if(returning&&t.conn)lost(t,t.conn);
   t.ticket??=token();t.guestId=c.peer;
   bind(t,c);c.send(JSON.stringify({ok:true,ticket:t.ticket}));channel(t,c);
   if(returning){
     resumeHost(t,h);
     t.worker.postMessage({i:0,m:{type:'resume'}});
   }
 });
}
function lost(t,c){
 if(task!==t||!c||t.conn!==c||t.leaving)return;
 t.conn=null;t.bulk=null;t.mediaReady=false;t.busy=null;
 clearInterval(t.heartbeat);
 try{c.close()}catch{}
 if(t.since)return;
 t.since=Date.now();t.delays.length=0;
 if(!t.guest)t.worker.postMessage({i:0,m:{type:'hold'}});
 t.receive?.({type:'offline'});
 if(!t.receive)status('直连中断，正在重连','请保持本页打开，房间保留 30 秒。');
 if(t.io)clearTimeout(t.io.limit);
 t.deadline=setTimeout(()=>{
   if(task!==t||!t.since)return;
   if(t.guest)return fail(t,'30 秒内未能恢复，请重新打开房主的邀请。');
   t.ticket=null;t.seatInfo=null;t.guestId=null;t.since=0;
   t.worker.postMessage({i:0,m:{type:'expired'}});
 },30000);
 retry(t,350);
}
function bind(t,c){
 const again=!!t.since;
 clearTimeout(t.deadline);clearTimeout(t.retry);clearInterval(t.heartbeat);
 t.since=0;t.conn=c;t.last=performance.now();
 if(again)t.receive?.({type:'online'});
 c.on('close',()=>lost(t,c));c.on('error',()=>lost(t,c));
 t.heartbeat=setInterval(()=>{
    if(task!==t||t.conn!==c)return;
    if(performance.now()-t.last>(t.racing?9500:39000))return lost(t,c);
    send(t,{ping:performance.now()});
 },600);
 if(again&&t.guest&&t.io){
   const r=t.io;r.at=0;r.arm();send(t,{ask:{path:r.key,n:r.n}});
 }
}
function control(t,m){
 if(m.bye===true){t.leaving=true;fail(t,'好友已离开，房间已关闭。');return true}
 if(m.mediaReady&&!t.guest){t.mediaReady=true;return true}
 if(m.resumed&&t.guest){
   if(t.entry)send(t,{match:t.entry});
   if(t.sentReady&&!t.started)send(t,{match:t.sentReady});
   if(t.pendingFinish&&!t.scored)send(t,{match:t.pendingFinish});
   return true;
 }
 return false;
}
