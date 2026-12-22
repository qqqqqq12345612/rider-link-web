'use strict';
window.installRiderRoom=function(){
 const el=k=>document.getElementById('rr'+k);
 const port=parent.riderPort,book=parent.riderCatalog();
 let outfit=port.setup.kit,onlineTimer=null;
 const modes=[
  ['Preset','快捷规则',['标准竞技','无限氮气','极限碰撞','随机娱乐','自由练习','自定义']],
  ['wins','赛制',['单局','三局两胜','五局三胜','七局四胜'],[1,2,3,4]],
  ['life','耐久',['标准','50%','150%','200%'],[1,.5,1.5,2]],
  ['gas','氮气',['标准','快速恢复','无限'],[1,2,0]],
  ['ult','绝招',['开启','快速充能','关闭'],[1,2,0]],
  ['mods','战车改装',['允许','禁止'],[1,0]],
  ['maps','场地安排',['指定','随机','轮换'],[0,1,2]],
  ['damage','伤害',['标准','0.5 倍','1.5 倍','2 倍'],[1,.5,1.5,2]],
  ['push','击退',['标准','弱','强','极强'],[1,.7,1.3,1.6]],
  ['traps','升板与铁桩',['开启','关闭'],[1,0]],
  ['cars','选车规则',['自由','随机','禁止同款'],[0,1,2]]];
 const fields=modes.slice(1);
 for(const [k,label,labels,values] of modes){
   const l=document.createElement('label');l.textContent=label;
   const select=document.createElement('select');select.id='rr'+k;
   labels.forEach((n,i)=>select.add(new Option(n,values?values[i]:i)));
   if(!values)select.lastElementChild.disabled=true;
   l.append(select);el('Options').append(l);
 }
 const presets=[{}, {gas:0},{damage:1.5,push:1.6},{maps:1,cars:1},{gas:0,ult:2,damage:.5,life:2,traps:0}].map(book.rules);
 const custom=()=>Object.fromEntries(fields.map(([k])=>[k,Number(el(k).value)]));
 function rulesUI(self){
   const disable=seat!==0||self.ready||room.stage!=='waiting';
   const peak=room.ruleset===3,r=room.custom;
   fields.forEach(([k])=>{el(k).value=r[k];el(k).disabled=disable||k==='mods'&&!peak||k==='gas'&&!room.ruleset});
   const chosen=presets.findIndex((p,i)=>fields.every(([k])=>r[k]===p[k])&&(i===4?room.duration===0:room.duration!==0));
   el('Preset').value=chosen<0?5:chosen;el('Preset').disabled=disable;
   el('Summary').textContent='房间规则　·　'+el('wins').selectedOptions[0].text+'　/　'+el('Preset').selectedOptions[0].text;
   el('Garage').hidden=!peak;el('Slot').disabled=self.ready||r.cars===1;el('Stage').disabled=disable||r.maps===1;
   el('Tune').disabled=self.ready||!r.mods;
   const who=book.skills[onlineVehicles[self.slot]];
   el('Ability').textContent=who[1]+(r.mods?'　·　'+book.cost(self.kit)+' / 100 点':'　·　原厂');
   el('Ability').title=who[2];el('Loadouts').hidden=!peak;
   el('Loadouts').textContent=room.people.map((p,i)=>{
     if(!p)return '';
     const s=book.skills[onlineVehicles[p.slot]];
     return (i===seat?'你':'对方')+' · '+s[1]+'　'+s[2]+'　'+(r.mods?book.cost(p.kit)+' 点':'原厂');
   }).filter(Boolean).join('　/　');
 }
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
   el('Copy').textContent='复制完整邀请';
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
   const delay=previewId>=0;previewId=slot;
   try{
     if(delay)await new Promise(y=>setTimeout(y,280));
     if(previewId!==slot||!inRoom||pvp||room?.stage!=='waiting')return;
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
   el('Ease').hidden=room.ruleset<2;
   el('Assist').checked=self.assist;el('Assist').disabled=self.ready||room.stage!=='waiting';
   el('Mode').disabled=el('Stage').disabled=el('Seconds').disabled=seat!==0||self.ready||room.stage!=='waiting';
   el('Boost').hidden=!room.ruleset;
   el('Boost').textContent=turbo.profile(onlineVehicles[self.slot]).label+' · '+turbo.keyLabel()+(room.ruleset===3?' 氮气 · 2 蓄力 · 3 格挡 · 双击侧闪':room.ruleset===2?' 氮气 · S 急刹 · 双击 A / D 侧闪':' 轻点冲刺 / 长按喷射 / 满氮双击');
   rulesUI(self);
   el('Invite').hidden=seat!==0||!!room.people[1];
   el('Info').textContent=!room.people[1]?'私发完整邀请给好友。双方准备后自动开赛。':'双方准备后自动开赛。'+(seat?'模式、场地和时长由房主选择。':'变更规则后，好友需重新准备。');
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
    case 'hint':msg(d.message);break;
    case 'offline':{
      blocked=true;held.clear();pending.length=0;
      const start=Date.now();
      const paint=()=>wait('直连暂时中断','已暂停对战，正在重连 · 席位保留 '+Math.max(0,Math.ceil(30-(Date.now()-start)/1000))+' 秒');
      clearInterval(onlineTimer);paint();onlineTimer=setInterval(paint,500);break;
    }
    case 'online':
      clearInterval(onlineTimer);blocked=false;wait('');msg('已恢复连接');pump();break;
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
       settle(d.winner,finished?.label||'本局结束');series.wins=d.wins.slice();series.done=d.wins.some(v=>v>=room.custom.wins);
       el('Race').hidden=true;wait('');
     }break;
    case 'abort':
     clearInterval(onlineTimer);
     blocked=false;disconnected=0;resetPlay();drawRoom();msg(d.message);break;
   }
 }
 function stats(){
   const ms=v=>v===null?'测速中':(v<1?'<1':Math.round(v))+' ms';
   const m=link.metrics();
   const t='直连 '+ms(m.direct);
   const check=port.diagnose();
   const hint=disconnected?'正在重连':check.loading?'加载素材':fps&&fps<42?'设备掉帧':m.direct>140||check.jitter>38?'网络波动':'连接稳定';
   el('Stats').textContent=(seat===0?'主':'客')+' · '+hint+'　'+t+'  ⌃';
   if(!el('Detail').hidden){
     const v=port.diagnose(),issue=v.loading?'正在加载素材':fps&&fps<42?'帧率偏低，建议调低画质':m.direct>140?'网络延迟较高':v.jitter>38?'网络有波动':'连接稳定';
     el('Detail').textContent=t+' · 抖动 '+ms(v.jitter)+'\n操作 '+ms(m.operation)+' · '+fps+' FPS\n'+(v.bulk?'独立素材通道':'共用传输通道')+' · '+issue;
   }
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
   Object.assign(config,{seconds:d.duration||3600,level:1,short:false,assist:false,breakApart:false,charge:.62,hitStop:.036,cinema:2.32,wind:.25});
   const fill=()=>{
     if(seq!==serial)return;
     if(platformLoader.needCars(d.slots,fill,()=>send({type:'abort'})))return;
     displayVenue(d.track);mode='duel';mountLineup(0,d.slots);
     if(!platformLoader.play(commit,false))commit();
   };
   function commit(){
     if(seq!==serial)return;
     displayVenue(d.track);mountLineup(0,d.slots);mode='duel';
     summit.configure(d);turbo.configure(d.ruleset,d.assists);
     pvp={seat,raw:seat,modeName:'好友对战',kind:'friend',hostTick:0,confirmed:false,
       pads:[0,1].map(()=>({keys:new Set(),edges:new Set(),hintTime:0}))};
     if(d.round===1||!series)series=blankSeries();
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
   if(k==='CancelAll'){summit.release(c,true);turbo.release(c,true);p.keys.clear();p.edges.clear();cancelRush(c);cancelDrift(c);stopMotor(c,true);return}
   if(k==='CancelRush'){cancelRush(c);return}
   if(k==='CancelDrift'){cancelDrift(c);return}
   if(k==='AirOff'){c.waveLatch=false;cutWave(c);return}
   if(n<0){p.keys.delete(k);if(k==='Digit2')summit.release(c,false);if(k==='KeyK')turbo.release(c,false);if(k==='AirHold'&&!c.waveLatch)cutWave(c);return}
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
   return [Math.round(clock*100),liftTick,...cars.flatMap(c=>[c.p.x,c.p.y,c.p.z,c.v.x,c.v.z,c.a,c.hp,c.cell,c.en].map(v=>Math.round(v*100)))].join('/')+turbo.signature()+summit.signature();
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
 const choose=()=>send({type:'pick',slot:+el('Slot').value,track:+el('Stage').value,duration:+el('Seconds').value,ruleset:+el('Mode').value,assist:el('Assist').checked,kit:outfit,custom:custom()});
 el('Stats').onclick=()=>{el('Detail').hidden=!el('Detail').hidden;stats()};
 el('Tune').onclick=()=>port.garage(a=>{outfit=a;choose()});
 el('Preset').onchange=()=>{
   const i=+el('Preset').value;
   if(i===1&&el('Mode').value==='0')el('Mode').value='3';
   fields.forEach(([k])=>el(k).value=presets[i][k]);el('Seconds').value=i===4?'0':'90';choose();
 };
 for(const [k] of fields)el(k).onchange=choose;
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
