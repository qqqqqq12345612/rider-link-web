'use strict';
if(typeof riderCatalog==='undefined')importScripts('catalog.js?v=31');
const catalog=riderCatalog();
let custom=catalog.rules(),pausedAt=null;
function restore(){
 if(pausedAt===null)return;
 const delta=now()-pausedAt;
 pausedAt=null;until+=delta;
 if(phase==='race'){clock=now()+150;actions=[18,50]}
 notice();
}
// One host, one invited seat. The wall clock for physics lives in this worker.
const now=()=>performance.now();
const pilots=[null,null],scores=[0,0],checks=new Map();
let ruleset=0,track=0,seconds=90,phase='waiting',round=0,match='',index=0,clock=0,actions=[],until=Infinity;
const pick=n=>crypto.getRandomValues(new Uint32Array(1))[0]%n;
const code=Array.from({length:6},()=>'23456789ABCDEFGHJKMNPQRSTUVWXYZ'[pick(31)]).join('');
const tell=(i,m)=>postMessage({i,m});
const both=m=>{tell(0,m);if(pilots[1])tell(1,m)};
const notice=()=>both({type:'room',code,ruleset,custom,stage:phase,track,duration:seconds,wins:scores,people:pilots.map(p=>p&&{name:p.name,ready:p.ready,slot:p.slot,loaded:p.loaded,assist:p.assist,kit:p.kit,online:true})});
function reset(message,keep=false){
 phase='waiting';if(!keep){scores.fill(0);round=0}actions=[];checks.clear();until=Infinity;match='';
 for(const p of pilots)if(p){p.ready=false;p.loaded=false;p.result=null}
 both({type:'abort',message});notice();
}
function prepare(){
 if(!pilots.every(p=>p?.ready))return;
 if(scores.some(v=>v>=custom.wins)){scores.fill(0);round=0}
 const slots=pilots.map(p=>custom.cars===1?pick(30):p.slot);
 if(custom.cars===2&&slots[0]===slots[1]){
   for(const p of pilots)p.ready=false;
   both({type:'hint',message:'当前规则禁止重复选车，请更换战车。'});notice();return;
 }
 const stage=custom.maps===1?pick(14):custom.maps===2?(track+round)%14:track;
 phase='loading';match=String(pick(2**31));index=0;checks.clear();round++;actions=[];
 for(const p of pilots){p.ready=false;p.loaded=false;p.result=null}
 until=now()+600000;notice();
 both({type:'load',id:match,round,ruleset,custom,kits:pilots.map(p=>p.kit),assists:pilots.map(p=>p.assist),track:stage,duration:seconds,slots,wins:scores,seed:pick(2147483647)});
}
onmessage=({data:{i,m}})=>{
 if(![0,1].includes(i)||!m||typeof m.type!=='string')return;
 if(!i&&m.type==='hold'){pausedAt??=now();return}
 if(!i&&m.type==='resume'){restore();return}
 if(!i&&m.type==='expired'){
   pausedAt=null;pilots[1]=null;
   if(phase!=='score'&&phase!=='waiting')round=Math.max(0,round-1);
   reset('重连超时，已保留已完成局数。可重新发送房间邀请。',true);return;
 }
 if(m.type==='ping')return tell(i,{type:'pong',ts:m.ts});
 if(m.type==='entered'&&!pilots[i]&&phase==='waiting'){
   if(!i&&[0,1,2,3].includes(m.ruleset))ruleset=m.ruleset;
   pilots[i]={name:Array.from(String(m.name||'').replace(/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/g,'')).slice(0,10).join('')||(i?'好友':'房主'),slot:i,ready:false,loaded:false};
   pilots[i].assist=m.assist!==false;pilots[i].kit=catalog.kit(m.kit);
   tell(i,{type:'seat',code,seat:i});notice();return;
 }
 const p=pilots[i];if(!p)return;
 if(m.type==='leave')return both({type:'closed',message:'房间已结束'});
 if(m.type==='abort')return reset('已返回房间，可以重新选车。');
 if(m.type==='pick'&&phase==='waiting'&&!p.ready){
   if(m.kit)p.kit=catalog.kit(m.kit);
   if(typeof m.assist==='boolean')p.assist=m.assist;
   if(Number.isInteger(m.slot)&&m.slot>=0&&m.slot<30)p.slot=m.slot;
   if(!i&&Number.isInteger(m.track)&&m.track>=0&&m.track<14&&[0,60,90,120,180].includes(m.duration)){
     const updated=[0,1,2,3].includes(m.ruleset)?m.ruleset:ruleset;
     const next=catalog.rules(m.custom);
     if(track!==m.track||seconds!==m.duration||updated!==ruleset||JSON.stringify(custom)!==JSON.stringify(next)){
       if(pilots[1])pilots[1].ready=false;
       scores.fill(0);round=0;
     }
     custom=next;
     ruleset=updated;
     track=m.track;seconds=m.duration;
   }
   notice();return;
 }
 if(m.type==='ready'&&(phase==='waiting'||phase==='score')){p.ready=!!m.ready;notice();prepare();return}
 if(m.id!==match)return;
 if(m.type==='loaded'&&phase==='loading'){
  p.loaded=true;notice();
  if(pilots.every(x=>x.loaded)){
    phase='race';clock=now()+200;until=seconds?clock+(seconds+180)*1000:Infinity;notice();both({type:'start',id:match});
  }
  return;
 }
 if(phase!=='race')return;
 if(m.type==='input'&&Number.isInteger(m.k)&&m.k>=0&&m.k<(ruleset===3?21:ruleset?19:18)&&actions.length<120)actions.push((m.down?1:-1)*(i*32+m.k+1));
 if(m.type==='check'&&Number.isInteger(m.n)&&m.n%120===0&&m.n<=index&&m.n>index-480&&typeof m.sig==='string'&&m.sig.length<1536){
   const a=checks.get(m.n);
   if(a&&a.i!==i){
     checks.delete(m.n);if(a.sig!==m.sig)return reset('两边模拟状态不同，本局未计分。建议使用相同浏览器版本重试。');
   }else checks.set(m.n,{i,sig:m.sig});
 }
 if(m.type==='finish'&&!p.result&&[-1,0,1].includes(m.winner)&&Number.isInteger(m.n)&&index>150){
   p.result={n:m.n,w:m.winner};until=now()+15000;
   if(pilots.every(x=>x.result)){
     const a=pilots[0].result,b=pilots[1].result;
     if(a.w!==b.w||Math.abs(a.n-b.n)>2)return reset('双方结算不同步，已回到房间。');
     if(a.w>=0)scores[a.w]++;
     phase='score';until=Infinity;
     both({type:'score',id:match,winner:a.w,wins:scores});notice();
   }
 }
};
setInterval(()=>{
 const t=now();
 if(pausedAt!==null)return;
 if(t>until)return reset('等待超时，请重新准备。');
 if(phase!=='race')return;
 let n=5;
 while(t>=clock&&n-->0){
    both([++index,...actions]);actions=[];clock+=1000/60;
    if(index%120===0)checks.delete(index-600);
 }
 if(t-clock>160)clock=t;
},5);
