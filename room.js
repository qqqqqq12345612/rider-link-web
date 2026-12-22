'use strict';
window.installRiderRoom=function(){
 const el=k=>document.getElementById('rr'+k);
 const port=parent.riderPort;
 let room=null,seat=-1,code='',match='',inRoom=false,net=true,peerHere=false;
 let lobby=true,connecting=false,blocked=false,disconnected=0,finished=null,active=false,saved=null,latency=0;
 let index=0,preparing=false,chosen=0,chosenBefore=0,serial=0,remaking=false;
 const held=new Set(),packets=[],pending=[],times=[];
 const msg=t=>{el('Msg').textContent=t};
 const send=m=>port.send(m);
 function frame(d){if(active&&!finished&&d[0]>index){packets.push(d);pump()}}
 function updateLink(){
   el('QR').hidden=el('Net').hidden=true;
   el('URL').value=port.url;
   el('Copy').textContent='复制好友链接';
 }
 el('Copy').onclick=async()=>{
   try{await navigator.clipboard.writeText(port.url);msg('已复制。只发给你邀请的那位好友。')}
   catch{el('URL').select();msg(document.execCommand('copy')?'已复制。':'请按 Ctrl+C 复制链接。')}
 };
 const median=()=>times.length?times.slice().sort((a,b)=>a-b)[Math.floor(times.length/2)]:null;
 let fps=0,frames=0,stamp=0;
 function updateScreen(){
   const t=performance.now();frames++;
   if(t-stamp>=600){fps=Math.round(frames*1000/(t-stamp));stamp=t;frames=0}
   pump();
 }
 const link={
   newRound(){pending.length=times.length=0;frames=fps=0;stamp=performance.now()},
   key(k,down){pending.push({a:(seat*32+k+1)*(down?1:-1),t:performance.now()});if(pending.length>80)pending.shift();send({type:'input',id:match,k,down})},
   appliedKey(a){
     const j=pending.findIndex(e=>e.a===a);if(j<0)return;
     times.push(performance.now()-pending.splice(j,1)[0].t);if(times.length>80)times.shift();
   },
   metrics:()=>({direct:port.rtt(),operation:median(),samples:times.length,fps})
 };
 const names=onlineVehicles.map((v,i)=>roster[v].name+' · '+modelLabel[i]);
 const options=(node,arr)=>arr.forEach((x,i)=>node.add(new Option(x,i)));
 options(el('Slot'),names);options(el('Stage'),venueNames);
 function panel(showIt){
   lobby=showIt;el('').hidden=!showIt;
   if(showIt){
     show('home',false);show('tools',false);el('Open').hidden=true;
   }else if(!inRoom&&state==='home'){menuViews();el('Open').hidden=false}
 }
 function gate(){el('Gate').hidden=true;el('Room').hidden=!inRoom}
 let previewId=-1;
 async function preview(slot){
   if(!lobby||!inRoom||room?.stage!=='waiting'||pvp||slot===previewId)return;
   previewId=slot;
   try{
     await platformLoader.preview([slot]);
     if(!lobby||!inRoom||room?.stage!=='waiting'||pvp||previewId!==slot||platformLoader.busy)return;
     mountLineup(0,[slot,slot===1?6:1],undefined,true);resetShowroomCars();
   }catch{previewId=-1;msg('车辆预览未载入，准备时会再试一次。')}
 }
 function drawRoom(){
   if(!room||seat===-1)return;
   const self=room.people[seat];if(!self)return;
   peerHere=!!room.people[1-seat]?.online;stats();
   el('Number').textContent=code;
   room.people.forEach((p,i)=>{
     const area=el('Peers').children[i];area.replaceChildren();
     const name=document.createElement('span'),info=document.createElement('em');
     name.textContent=(i?'客席':'房主')+(seat===i?' · 你':'')+'　'+(p?.name||'等待好友');
     info.textContent=p?(names[p.slot].split(' · ')[0]+'　'+(!p.online?'断线':p.loaded?'已装配':p.ready?'已准备':'选车中')):'空席';
     area.append(name,info);
   });
   el('Slot').value=self.slot;el('Stage').value=room.track;el('Seconds').value=room.duration;
   el('Mode').value=String(room.ruleset);
   el('Mode').dataset.turbo=room.ruleset?'yes':'no';
   el('Ease').hidden=room.ruleset!==2;
   el('Assist').checked=self.assist;el('Assist').disabled=self.ready||room.stage!=='waiting';
   el('Mode').disabled=el('Stage').disabled=el('Seconds').disabled=seat!==0||self.ready||room.stage!=='waiting';
   el('Boost').hidden=!room.ruleset;
   el('Boost').textContent=turbo.profile(onlineVehicles[self.slot]).label+' · '+turbo.keyLabel()+(room.ruleset===2?' 氮气 · S 急刹 · 双击 A / D 侧闪':' 轻点冲刺 / 长按喷射 / 满氮双击');
   el('Slot').disabled=self.ready;
   el('Invite').hidden=seat!==0||!!room.people[1];
   el('Info').textContent=!room.people[1]?'把上面的链接私发给一位好友，双方都准备后自动开赛。':'双方准备后自动开赛。'+(seat?'模式、场地和时长由房主选择。':'变更规则后，好友需重新准备。');
   el('Ready').textContent=self.ready?'已准备 · 点击取消':'准备比赛';
   el('Ready').disabled=room.stage!=='waiting'||blocked;
   if(!el('Invite').hidden)updateLink();
   preview(self.slot);
   if(room.stage==='score'&&state==='score')api.resultButton();
 }
 function wait(title,detail,ask=false){
   el('Cover').hidden=!title;el('Wait').textContent=title||'';el('WaitInfo').textContent=detail||'';
   el('Stay').hidden=!ask;el('Return').hidden=!ask;el('Out').textContent=ask?'退出房间':'离开房间';
 }
 function resetPlay(){
   link.newRound('');
   previewId=-1;
   serial++;packets.length=0;held.clear();active=false;preparing=false;finished=null;match='';index=0;remaking=false;
   pvp=null;el('Race').hidden=true;wait('');
   if(platformLoader.busy)platformLoader.cancel();
   if(saved){
     Object.assign(config,saved);saved=null;
     mode='duel';displayVenue(chosenBefore);home();
   }else if(!platformLoader.busy&&state==='home'){mountLineup(driverId);resetShowroomCars()}
   panel(true);
 }
 function leave(message='你已离开房间'){
   if(inRoom)send({type:'leave'});
   inRoom=false;port.finish(message);
 }
 function receive(d){
   if(Array.isArray(d)){frame(d);return}
   switch(d.type){
    case 'seat':
     inRoom=true;seat=d.seat;code=d.code;gate();msg('');break;
    case 'room':
     room=d;drawRoom();break;
    case 'error':case 'closed':leave(d.message,false);break;
    case 'load':prepare(d);break;
    case 'start':if(match===d.id&&pvp){active=true;preparing=false;blocked=false;wait('');el('Race').hidden=false;stats()}break;
    case 'score':
     if(d.id===match&&pvp&&!pvp.confirmed){
       active=false;pvp.confirmed=true;packets.length=0;held.clear();
       settle(d.winner,finished?.label||'本局结束');series.wins=d.wins.slice();series.done=d.wins.some(v=>v>=2);
       el('Race').hidden=true;wait('');
     }break;
    case 'abort':
     blocked=false;disconnected=0;resetPlay();drawRoom();msg(d.message);break;
   }
 }
 function stats(){
   const ms=v=>v===null?'测速中':(v<1?'<1':Math.round(v))+' ms';
   const m=link.metrics();
   const t='直连 '+ms(m.direct);
   el('Stats').textContent=(room?.ruleset===2?'2.0':code)+' · '+(seat===0?'主':'客')+' · '+t+(m.operation==null?'':' · 操作 '+ms(m.operation))+(fps?' · '+fps+' FPS':'');
   el('Stats').style.color=m.direct>140?'#ffc377':'#9aeedb';
   el('Path').hidden=!peerHere;el('Path').dataset.direct='yes';
   el('Path').textContent=t+'　·　浏览器点对点　·　'+port.quality();
 }
 function prepare(d){
   const seq=++serial;match=d.id;index=0;blocked=false;remaking=false;active=false;finished=null;preparing=true;
   link.newRound(match);
   held.clear();packets.length=0;panel(false);wait('');el('Race').hidden=true;
   if(!saved){saved={...config};chosenBefore=venueId}
   pvp=null;
   Object.assign(config,{seconds:d.duration,level:1,short:false,assist:false,breakApart:false,charge:.62,hitStop:.036,cinema:2.32,wind:.25});
   const fill=()=>{
     if(seq!==serial)return;
     if(platformLoader.needCars(d.slots,fill,()=>send({type:'abort'})))return;
     displayVenue(d.track);mode='duel';mountLineup(0,d.slots);
     if(!platformLoader.play(commit,false))commit();
   };
   function commit(){
     if(seq!==serial)return;
     displayVenue(d.track);mountLineup(0,d.slots);mode='duel';
     turbo.configure(d.ruleset,d.assists);
     pvp={seat,raw:seat,modeName:'好友对战',kind:'friend',hostTick:0,confirmed:false,
       pads:[0,1].map(()=>({keys:new Set(),edges:new Set(),hintTime:0}))};
     if(d.round===1)series=blankSeries();
     series.wins=d.wins.slice();series.done=false;
     begin(false,0,d.round>1,true);
     camYaw=seat?Math.PI:0;camera.position.set(0,6,(seat?1:-1)*(GRID+11));camera.lookAt(0,1,0);
     pilotSeed=d.seed;chosen=d.seed;
     wait('战车装配完成','正在等待对方加载赛场和车型…');
     send({type:'loaded',id:match});
   }
   fill();
 }
 function apply(n){
   link.appliedKey(n);
   const id=Math.abs(n)>32?1:0,c=cars[id],k=ARENA_KEYS[(Math.abs(n)-1)%32],p=pad(id);
   if(!k)return;
   if(k==='CancelAll'){turbo.release(c,true);p.keys.clear();p.edges.clear();cancelRush(c);cancelDrift(c);stopMotor(c,true);return}
   if(k==='CancelRush'){cancelRush(c);return}
   if(k==='CancelDrift'){cancelDrift(c);return}
   if(k==='AirOff'){c.waveLatch=false;cutWave(c);return}
   if(n<0){p.keys.delete(k);if(k==='KeyK')turbo.release(c,false);if(k==='AirHold'&&!c.waveLatch)cutWave(c);return}
   if((state==='count'&&!allowedDuringCount(k))||p.keys.has(k))return;
   p.keys.add(k);
   if(live()&&contestInput(k,id))return;
   p.edges.add(k);if(live()||k==='KeyU')driverPress(c,k);
   if(live()&&(k==='KeyQ'||k==='Space'))startUlt(c);
 }
 function simulation(){
   if(state==='count'){
     const old=Math.ceil(countdown);countdown=Math.max(0,countdown-DT);
     if(countdown<1e-7)countdown=0;
     if(Math.ceil(countdown)!==old)sound.note(countdown?465:956,423,.42,.29,'sine');
     if(!countdown){state='fight';show('gameCamera',true);say('开赛',.48)}
     return;
   }
   if(!live()||finished)return;
   for(const p of pvp.pads)p.hintTime=Math.max(0,p.hintTime-DT);
   const info=pad(seat);if(info.hintTime>0&&info.hint)say(info.hint,info.hintTime);
   slow=impactRate(DT,cin?timeline(DT):1);dtAccum+=slow*DT;
   while(dtAccum+1e-10>=DT&&live()&&!finished){
     dtAccum=Math.max(0,dtAccum-DT);physics();
     if(stop>0){dtAccum=0;break}
   }
 }
 function signature(){
   return [Math.round(clock*100),liftTick,...cars.flatMap(c=>[c.p.x,c.p.y,c.p.z,c.v.x,c.v.z,c.a,c.hp,c.cell,c.en].map(v=>Math.round(v*100)))].join('/')+turbo.signature();
 }
 function pump(){
   if(!pvp||!active||blocked||finished)return;
   while(packets.length&&!finished){
     const a=packets.shift();if(a[0]<=index)continue;
     if(a[0]!==index+1){send({type:'abort'});active=false;return}
     index=a[0];pvp.hostTick=index;
     const old=seed;seed=chosen;
     try{
       for(let i=1;i<a.length;i++)apply(a[i]);
       simulation();simulation();
     }finally{chosen=seed;seed=old}
     if(index%120===0&&!finished)send({type:'check',id:match,n:index,sig:signature()});
   }
 }
 function input(k,press){if(!pvp||blocked||finished||!active)return;const n=ARENA_KEYS.indexOf(k);if(n>=0)link.key(n,press)}
 const api={
  network:(details=false)=>link.metrics(details),
  visible:()=>lobby,advance:updateScreen,aimTime:s=>s.t,pressing:()=>held.has('KeyJ')||held.has('Space'),
  replyLeft:()=>Math.max(0,.7-(cin?.t||0)),isHeld:k=>held.has(k),
  key(k){
    if(lobby||preparing&&!active&&!pvp)return true;
    if(!pvp)return false;
    if(k==='Escape'){api.toggleExit();return true}
    if(!el('Cover').hidden)return true;
    if(k==='Enter'&&state==='score'){api.prepare();return true}
    if(['KeyH','KeyC','F3'].includes(k))return false;
    if(ARENA_KEYS.includes(k)&&!held.has(k)&&active&&!blocked){
      if(state==='count'&&!allowedDuringCount(k))return true;
      held.add(k);input(k,true);
    }
    return true;
  },
  release(k,cancel){if(held.delete(k)){input(k,false);if(cancel&&k==='ShiftLeft')input('CancelDrift',true);if(cancel&&k==='KeyJ')input('CancelRush',true)}},
  releaseAll(){if(held.size){held.clear();input('CancelAll',true)}},
  report(winner,label){
    if(finished)return;finished={winner,label};send({type:'finish',id:match,winner,n:index});
  },
  prepare(){
    if(!pvp||state!=='score'||!room||room.stage!=='score')return;
    remaking=!remaking;send({type:'ready',ready:remaking});api.resultButton();
  },
  resultButton(){
    const other=room?.people?.[1-seat];
    text('restart',remaking?'等待对方 · 取消':(series.done?'再战一场':'下一局')+(other?.ready?' · 对方已准备':''));
    text('back','返回房间');
  },
  back(){send({type:'abort'})},
  reset(){if(inRoom)leave('已退出本场比赛。')},
  toggleExit(){
    if(blocked||!active)return;
    if(!el('Cover').hidden){wait('');return}
    api.releaseAll();wait('要退出这场对战吗？','比赛时间继续。回到房间将中止本场，双方可以重新选车。',true)
  },
  entryStatus(){},voteEntry(){}
 };
 const choose=()=>send({type:'pick',slot:+el('Slot').value,track:+el('Stage').value,duration:+el('Seconds').value,ruleset:+el('Mode').value,assist:el('Assist').checked});
 for(const key of ['Slot','Stage','Seconds','Mode','Assist'])el(key).onchange=choose;
 el('Ready').onclick=()=>{platformLoader.unlock();send({type:'ready',ready:!room.people[seat].ready})};
 el('Leave').onclick=el('Out').onclick=()=>leave('已退出房间。');
 el('Return').onclick=api.back;el('Stay').onclick=()=>wait('');
 el('Exit').onclick=api.toggleExit;el('Open').onclick=()=>panel(true);
 el('Solo').onclick=()=>panel(false);el('Notice').onclick=()=>$('trialOpen').click();
 $('back').onclick=()=>pvp?api.back():home();
 $('loadBack').addEventListener('click',()=>{if(inRoom)send({type:'abort'})});
 el('').addEventListener('keydown',e=>e.stopPropagation());
 setInterval(()=>{if(inRoom)stats();if(lobby&&state==='home'){show('home',false);show('tools',false)}},700);
 port.listen(receive);
 panel(true);gate();return api;
};
