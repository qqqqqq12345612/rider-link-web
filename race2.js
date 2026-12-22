// 2.0 driving rules run at the same fixed rate on each peer. Visual prediction stays outside physics.
function installRaceTech({data,can,reward,hint}){
 let enabled=false,assist=[true,true];
 const masses=[1,1.05,1.04,1.17,1.10,.95,1.07,.94,.88,.93,1.12,.91,1.16,1.09];
 const mass=c=>masses[vehicleId(c)]||1;
 const pilot=c=>c.seat??c.id;
 const human=c=>pvp||pilot(c)===0;
 const windowMin=.31,windowMax=.59;
 const advanced=()=>enabled&&!demo;
 function configure(on,values){
   enabled=on;
   assist=[values?.[0]!==false,values?.[1]!==false];
 }
 function body(c){
   const s=data(c);
   return s.pro??={brake:0,feint:0,dir:0,tap:0,lastDir:0,dodgeCD:0,threat:null,evade:0,
     drift:0,grip:0,perfect:0,contact:0,impact:'',impactTone:'',threatDistance:0,
     assist:human(c)&&assist[pilot(c)],yaw:0,pitch:0};
 }
 function braking(c){
   const s=data(c),b=body(c);
   if(s.limit)s.cool=600;
   s.limit=s.dash=s.combo=s.age=s.thrust=s.flash=0;s.pressed=s.jet=false;
   b.brake=44;b.feint=b.perfect=b.tap=b.evade=0;b.threat=null;
   c.boost=0;c.surge=false;c.surgeArmed=false;
   if(c.skid){c.skid=false;c.driftTime=0}
   hint(s,'紧急制动');
 }
 function input(c,k,bot=false){
   if(!advanced()||!live()||(!bot&&!human(c)))return;
   const s=data(c),b=body(c);
   if(k==='KeyS'){
     if(s.limit||s.jet||s.dash||s.pressed||s.thrust||b.perfect||
       (can(c)&&c.v.dot(front(c.a))>19))braking(c);
     return;
   }
   if(k!=='KeyA'&&k!=='KeyD')return;
   const d=k==='KeyA'?1:-1;
   if(b.dodgeCD||b.brake||s.limit||c.skid||!can(c)||pad(c.id).keys.has('ShiftLeft')){
     b.tap=0;return;
   }
   if(!b.tap||b.lastDir!==d){b.lastDir=d;b.tap=29;return}
   b.tap=0;
   if(c.speed<4){hint(s,'提速后侧闪');return}
   if(s.fuel<15){hint(s,'侧闪需要 15%');return}
   const target=opponentOf(c);
   b.threat=null;b.evade=0;b.threatDistance=0;
   if(target&&!target.out&&!target.dead&&!target.falling){
     const dx=target.p.clone().sub(c.p),dv=c.v.clone().sub(target.v),speed=dv.lengthSq();
     const t=dx.dot(dv)/Math.max(.1,speed);
     if(speed>144&&t>.06&&t<.85&&dx.clone().addScaledVector(dv,-t).length()<4.8){
       b.threat=target;b.threatDistance=dx.length();b.evade=Math.ceil((t+.27)*120);
     }
   }
   b.dir=d;b.feint=22;b.dodgeCD=156;b.grip=0;
   s.fuel-=15;s.combo=0;
   hint(s,d>0?'向左侧闪':'向右侧闪');
 }
 function step(c){
   const b=body(c);
   for(const k of ['brake','feint','tap','dodgeCD','grip','perfect','contact'])if(b[k])b[k]--;
   if(b.evade){
     const o=b.threat;
     if(!o||c.stun||c.hit||c.falling||o.out||o.dead||o.falling||o.hit){b.evade=0;b.threat=null}
     else {
       const d=c.p.distanceTo(o.p);
       if(d>b.threatDistance+.35&&b.threatDistance<9){
         reward(c,20,'极限闪避');b.evade=0;
       }else {b.threatDistance=Math.min(b.threatDistance,d);b.evade--}
       if(!b.evade)b.threat=null;
     }
   }
   if(c.stun||c.ult||c.falling||c.rim||c.dead||cin||exchange||peril){
     b.feint=b.brake=b.perfect=b.tap=0;
   }
   if(c.vault&&human(c)&&!c.falling&&!c.stun&&!c.ult&&!cin){
     const keys=pad(c.id).keys,dir=+keys.has('KeyA')-keys.has('KeyD');
     c.a+=dir*DT*.94;
     c.omega*=Math.exp(-DT*2.4);
   }
 }
 function steer(c,speed){
   const b=body(c),load=mass(c);
   if(c.skid)return (1+(1-load)*.43);
   if(b.brake)return .63;
   const high=clamp((speed-19)/26);
   return (1+(1-load)*.72)*(1+high*.12);
 }
 function apply(c,f,act,dt){
   if(!advanced()||!can(c))return;
   const b=body(c),left=side(c.a),m=mass(c);
   if(b.brake){
     const speed=c.v.length();
     if(speed>0)c.v.multiplyScalar(Math.max(0,1-(116/m)*dt/speed));
     c.turn*=Math.exp(-9*dt);c.omega*=Math.exp(-11*dt);c.brake=.26;
     return;
   }
   if(b.feint){
     const rate=1-Math.exp(-36*dt);
     c.v.addScaledVector(left,(b.dir*24/m-c.v.dot(left))*rate);
     return;
   }
   if(b.perfect&&!c.skid&&act.acc>=0&&!act.wind){
     c.v.addScaledVector(f,Math.min(Math.max(0,39-c.v.dot(f)),93*dt));
   }
   if(!c.skid&&!c.faceTime&&!c.hold&&c.speed>12&&b.assist&&Math.abs(act.turn||0)<.02){
     const along=c.v.dot(f),lateral=c.v.dot(left);
     if(along>9){
       const k=1-Math.exp(-dt*(b.grip?4.5:2.5));
       c.a+=Math.atan2(lateral,along)*k;
       c.v.addScaledVector(left,-lateral*k);
       c.omega*=Math.exp(-dt*5.5);
       c.turn*=Math.exp(-dt*14);
     }
   }
 }
 function drift(c){
   if(!advanced()||c.driftTime<windowMin||c.driftTime>windowMax||pad(c.id).keys.has('ShiftLeft'))return;
   const b=body(c);
   if(b.brake||b.feint)return;
   b.perfect=30;b.grip=55;b.drift++;
   reward(c,10,'完美漂移');hint(data(c),'完美漂移 · 提速');
 }
 function changeHit(c,dir,push,damage){
   const face=front(c.a).dot(dir),m=mass(c);
   const scale=face>.59?.93:face<-.55?1.13:1.06;
   return [Math.min(40,push*(face>.59?.96:1.045)/m),Math.min(56,damage*scale)];
 }
 function collision(a,b,n,beforeA,beforeB,normal){
   if(!advanced())return;
   for(const [car,other,sign,life,otherLife] of [[a,b,1,beforeA,beforeB],[b,a,-1,beforeB,beforeA]]){
     const q=body(car);q.evade=q.feint=q.perfect=q.tap=0;q.threat=null;
     const angle=front(car.a).dot(n)*sign;
     const lost=Math.max(0,Math.round(life-car.hp)),dealt=Math.max(0,Math.round(otherLife-other.hp));
     const label=angle>.59?'正面':angle<-.55?'车尾':'侧面';
     q.impact=(normal?label+'碰撞':'交锋')+'　造成 '+dealt+'　承受 '+lost;
     q.impactTone=dealt>=lost?'win':'loss';q.contact=115;
   }
 }
 // Only the unsynchronized steering-wheel and suspension visuals anticipate held input.
 function predict(c,m,dt){
   if(!advanced()||!pvp||c.id!==localSeat()||!live())return;
   const b=body(c),confirmed=pad(c.id).keys;
   const diff=k=>Number(arena.isHeld(k))-Number(confirmed.has(k));
   const free=can(c),yaw=free?clamp(diff('KeyA')-diff('KeyD'),-1,1):0;
   const pitch=free?diff('KeyS')-diff('KeyW'):0;
   const k=1-Math.exp(-Math.min(.05,dt)*29);
   b.yaw+=(yaw-b.yaw)*k;b.pitch+=(pitch-b.pitch)*k;
   m.chassis.rotation.z+=b.yaw*.026;m.chassis.rotation.x+=b.pitch*.027;
   for(const wheel of m.wheels)if(wheel.steer)wheel.steer.rotation.y+=b.yaw*.18;
 }
 function signature(){
   if(!enabled)return '';
   return '/2/'+cars.flatMap(c=>{
     const b=body(c);
     return [Number(b.assist),b.brake,b.feint,b.dir,b.tap,b.lastDir,b.dodgeCD,b.evade,b.grip,b.perfect];
   }).join(',');
 }
 let guide,tip,cursor,impact;
 function build(){
   guide=document.createElement('div');guide.id='v2Guide';
   guide.innerHTML='<span id="v2Hint"></span><div id="v2Meter"><i></i></div>';
   $('nxPanel').appendChild(guide);
   tip=$('v2Hint');cursor=$('v2Meter').firstElementChild;
   impact=document.createElement('div');impact.id='v2Impact';$('hud').appendChild(impact);
   const css=document.createElement('style');
   css.textContent=`
     #v2Guide{position:absolute;bottom:0;left:calc(100% + .85em);width:clamp(154px,14vw,235px);white-space:nowrap;border-left:2px solid #6ce3dc;background:linear-gradient(90deg,#081625dd,#08162530);padding:6px 10px;color:#cfede9;font-weight:600;font-size:clamp(10px,.88vw,16px);line-height:1.6}
     #v2Guide[data-lit=yes]{color:#ffdd8b;border-color:#ffc164}
     #v2Meter{height:6px;position:relative;margin:4px 0;background:linear-gradient(to right,#6e8799 31%,#ffc857 31% 59%,#6e8799 59%)}
     #v2Meter i{position:absolute;top:-3px;width:3px;height:12px;background:white;box-shadow:0 0 4px #000;transform:none}
     #v2Impact{position:absolute;top:29%;left:50%;transform:translateX(-50%);white-space:nowrap;background:linear-gradient(90deg,transparent,#0e1929ed 15% 85%,transparent);font:700 clamp(12px,1vw,18px)/1.7 "Microsoft YaHei",sans-serif;padding:4px 32px;color:#8bf2d3;pointer-events:none}
     #v2Impact[data-tone=loss]{color:#ffb483}
     @media(max-width:1030px),(pointer:coarse){#v2Guide{left:0;bottom:-2.8em;font-size:10px;padding:2px 5px}#v2Guide:has(#v2Meter:not([hidden])){bottom:-3.5em}}
     @media(max-height:540px){#v2Guide{bottom:0;left:103%;width:144px}#v2Guide:has(#v2Meter:not([hidden])){bottom:0}#v2Impact{top:33%;font-size:11px}}
   `;
   document.head.appendChild(css);
 }
 function view(c,visible){
   if(!enabled||!visible){
     if(guide)guide.hidden=impact.hidden=true;
     return;
   }
   if(!guide)build();
   guide.hidden=false;
   const b=body(c),drifting=!!c.skid,perfect=c.driftTime>=windowMin&&c.driftTime<=windowMax;
   const hintText=b.brake?'急刹中':c.vault?'A / D · 空中调整':drifting?(perfect?'现在松开 Shift！':c.driftTime>windowMax?'已过最佳区间':'漂移蓄力 · 金区松手'):
      b.perfect?'完美漂移 · 提速':b.feint?'侧闪中':b.dodgeCD?'侧闪冷却 '+(b.dodgeCD/120).toFixed(1)+'s':'S 急刹  ·  双击 A / D 侧闪';
   if(tip.textContent!==hintText)tip.textContent=hintText;
   guide.dataset.lit=drifting&&perfect||b.perfect?'yes':'no';
   cursor.parentNode.hidden=!drifting;
   if(drifting)cursor.style.left=Math.min(100,c.driftTime*100)+'%';
   impact.hidden=!b.contact||!!cin;
   if(!impact.hidden){
     if(impact.textContent!==b.impact)impact.textContent=b.impact;
     impact.dataset.tone=b.impactTone;impact.style.opacity=String(Math.min(1,b.contact/24));
   }
 }
 return {configure,advanced,body,input,step,steer,apply,drift,changeHit,collision,predict,signature,view};
}
