// Fixed-step rules. Only the render layer is allowed to depend on local presentation settings.
function installSummit(catalog){
 const port=parent.riderPort,states=new WeakMap();
 let rules=catalog.rules(),kits=[catalog.kit(port.setup?.kit),catalog.stock()],on=port.ruleset===3;
 let level=port.setup?.level??2,style=port.setup?.style??0;
 const active=()=>on&&!demo,seat=c=>c.seat??c.id;
 let render,infinite=false,recording=false;
 function hud(dt){if(on||render)(render??=visuals(catalog,port.fx||{}))(dt)}
 let controls=['Digit2','Digit3'];
 function configure(d){
   infinite=d.duration===0;on=d.ruleset===3;rules=catalog.rules(d.custom);kits=d.kits.map(catalog.kit);
   if(!rules.mods)kits=[catalog.stock(),catalog.stock()];
 }
 function of(c){
   if(states.has(c))return states.get(c);
   const [e,b,t,a,n,k]=on?kits[seat(c)]||catalog.stock():catalog.stock();
   const z={e,b,t,a,n,k,id:vehicleId(c),cap:n===1?125:n===2?90:100,drain:(e===4?.8:e===2?1.12:1)*(n===3?.82:1),
    top:[1,1.15,.95,1.05,.95][e]*(n===3?.97:1),motor:[1,.92,1.25,1.1,1][e]*(a===1?1.1:a===2?.88:1),
    turn:(e===3?.9:1)*(b===1?.95:1)*(t===1?.96:t===3?1.15:1)*(a===1?1.07:a===3?.9:1)*(k===3?1.04:1),
    regen:n===1?.85:n===2?1.45:1,grip:t===1?1.3:t===2?.88:t===3?.92:1,
    power:0,second:false,heat:0,charge:0,armed:0,tier:0,smashCD:0,guard:0,guardCD:0,riposte:0,
    slow:0,passiveCD:0,rage:0,used:false,armor:[100,100,100,100],broken:[0,0,0,0],
    chain:0,span:0,separated:true,extra:false,ev:'',show:0,pulse:0,tone:'',hit:0,
    aiTimer:0,aiChoice:0,aiDrift:0,age:0,counts:{hits:0,perfect:0,evades:0,blocks:0,breaks:0,boosts:0,second:0,chain:0,slam:0}};
   states.set(c,z);return z;
 }
 const fuel=c=>turbo.data(c);
 const add=(z,n)=>z.power=Math.min(100,z.power+n*(z.k===1?1.25:1));
 function notice(z,text,time=104){z.ev=text;z.show=time}
 function pulse(z,tone){z.pulse=37;z.tone=tone}
 function gain(c,n){
   const s=fuel(c);if(!s.limit)s.fuel=Math.min(of(c).cap,s.fuel+n);
 }
 function trick(c,name){
   const z=of(c);
   if(name==='完美漂移'){z.counts.perfect++;if(active()){add(z,10);if(z.id===8)gain(c,12)}}
   if(name==='极限闪避'){z.counts.evades++;if(active()){
     add(z,20);if(z.id===11&&!z.passiveCD){turbo.tech.body(c).dodgeCD=0;z.passiveCD=480;notice(z,'瞬影 · 侧闪就绪')}
   }}
   if(active()&&name==='防守反击')add(z,15);
 }
 function stage(c){
   const s=fuel(c),z=of(c);
   if(!active()||!s.limit||s.pressed||z.second)return false;
   if(z.power<100){notice(z,'二段需要 100 战意');return true}
   if(!free(c))return true;
   z.power=0;z.second=true;s.limit=180;s.flash=3;s.pressed=true;
   z.counts.second++;notice(z,'二段超频',155);pulse(z,'fire');return true;
 }
 function free(c){return live()&&!c.dead&&!c.out&&!c.stun&&!c.ult&&!c.falling&&!c.air&&!c.vault&&!c.rim&&!c.drive&&!c.tip&&c.cell>0&&!cin&&!peril&&!exchange}
 function input(c,code){
   if(!active()||!free(c))return;
   const z=of(c),s=fuel(c);
   if(code==='Digit2'&&!z.smashCD&&!z.guard&&!z.charge&&!z.armed){
     if(s.fuel<10){notice(z,'蓄力需要 10 氮气');return}
     z.charge=1;notice(z,'蓄力中 · 松开出击',40);
   }
   if(code==='Digit3'&&!z.guardCD&&!z.charge&&!z.armed){
     z.guard=30;z.guardCD=z.k===2?108:144;notice(z,'迎击 · 0.25 秒',30);pulse(z,'ice');
   }
   if(code==='KeyS'){z.charge=z.armed=0}
 }
 function release(c,cancel){
   if(!active()||!c)return;
   const z=of(c),hold=z.charge;z.charge=0;
   if(!hold||cancel||!free(c))return;
   const s=fuel(c);
   if(s.fuel<10){notice(z,'氮气不足');return}
   z.tier=Math.min(3,Math.floor(hold/60));z.armed=106;
   z.smashCD=z.k===2?180:240;s.fuel-=10;
   c.v.addScaledVector(front(c.a),8+z.tier*2.5).clampLength(0,85);
   notice(z,z.tier?'重击就绪  +'+15*z.tier+'%':'快速出击',95);
 }
 function pilot(c,o){
   if(!free(c)||!o||o.out||o.dead||mode==='practice'||pvp)return;
   const z=of(c),s=fuel(c);
   if(z.charge>=(level>=3?125:65))release(c,false);
   if(z.aiTimer>0)return;
   z.aiTimer=[85,57,35,22,13][level];
   const delta=o.p.clone().sub(c.p),range=delta.length(),f=front(c.a);
   const approach=delta.dot(c.v.clone().sub(o.v))/Math.max(1,range);
   const line=f.dot(delta)/Math.max(1,range),eta=(range-6)/Math.max(1,approach);
   z.aiChoice=style||((c.hp<38||edgeGap(c.p)<9)?2:o.hp<38?1:1+Math.floor(z.age/420)%5);
   if(!level||edgeGap(c.p)<6)return;
   if(level>=3&&approach>8&&eta>.01&&eta<.255&&line>.45&&!z.guardCD&&(z.aiChoice===2||level===4||decision()<.55))input(c,'Digit3');
   else if(level>=2&&z.aiChoice===4&&line>.65&&eta>.28&&eta<.57&&c.speed>6&&!z.guard&&!turbo.tech.body(c).dodgeCD){
     const dir=c.p.dot(side(c.a))>0?'KeyD':'KeyA';
     turbo.tech.input(c,dir,true);turbo.tech.input(c,dir,true);
   }else if(level>=2&&range>17&&line>.8&&z.aiChoice===1&&!z.charge&&!z.smashCD)input(c,'Digit2');
   if(s.limit&&z.power===100&&range>14){s.pressed=false;stage(c)}
   else if(!s.limit&&!s.dash&&!s.cool&&!s.pressed&&line>.95&&range>22&&edgeGap(c.p)>13&&!z.charge){
     if(s.fuel>=z.cap&&level>=3&&(z.aiChoice===3||z.power===100)){s.limit=360;s.fuel=0;s.flash=3;z.counts.boosts++}
     else if(s.fuel>=20&&z.aiChoice!==2){s.dash=29;s.fuel-=20;s.flash=1}
   }
 }
 function tactics(c,o,act){
   if(!active()||pvp||mode==='practice'||c.strategy==='rescue'||c.strategy==='catch'||c.waitCue)return act;
   const z=of(c),d=c.p.distanceTo(o.p),gap=edgeGap(c.p);
   if(level===0){act.acc*=.78;act.turn*=.72;act.wind=false;return act}
   if(gap<6)return act;
   if(z.aiChoice===1&&d<23&&act.acc>0)act.acc=1;
   if(z.aiChoice===2&&d<17&&!act.wind){act.acc=d<9?-.32:Math.min(.32,act.acc);act.airKey=true}
   if(z.aiChoice===3&&d>14&&act.acc>0){act.boostKey=true;act.wind=false;act.acc=1}
   if(z.aiChoice===4&&level>=2&&Math.abs(act.turn)>.45&&c.speed>10&&d>12&&c.no>18)act.drift=true;
   if(z.aiChoice===5&&d>9&&d<29){
     const inward=o.p.clone().normalize(),v=o.p.clone().addScaledVector(inward,-5).sub(c.p);
     act.turn=clamp(angle(Math.atan2(v.x,v.z)-c.a)*2,-1,1);
   }
   if(level>=3&&d>10&&d<35&&act.acc>0&&!act.wind&&z.aiChoice!==5){
     const v=o.p.clone().addScaledVector(o.v,level===4?.34:.18).sub(c.p);
     act.turn=mix(act.turn,clamp(angle(Math.atan2(v.x,v.z)-c.a)*2,-1,1),level===4?.62:.36);
   }
   if(z.charge||z.guard){act.wind=false;act.tap=false}
   return act;
 }
 function step(){
   if(!live()||demo)return;
   for(const c of cars){
     if(c.out||c.dead)continue;
     if(rules.ult===2)c.en=Math.min(100,c.en+18*DT);
     if(!on)continue;
     const z=of(c),s=fuel(c),o=opponentOf(c);
     z.age++;
     for(const k of ['guard','guardCD','riposte','heat','smashCD','armed','slow','passiveCD','rage','span','pulse','show','hit','aiTimer'])if(z[k]>0)z[k]--;
     if(!z.span){z.chain=0;z.extra=false}
     if(!z.separated&&o&&c.p.distanceTo(o.p)>9)z.separated=true;
     for(let i=0;i<4;i++)if(z.broken[i]){if(!--z.broken[i])z.armor[i]=35}
       else if(z.armor[i]<100)z.armor[i]=Math.min(100,z.armor[i]+.025);
     if(z.id===0&&c.hp<30&&!z.used){z.used=true;z.rage=600;notice(z,'龙魂觉醒 · 5 秒');pulse(z,'fire')}
     if(z.second&&!s.limit){z.second=false;z.heat=600;s.cool=600;notice(z,'过热 · 降温中')}
     if(z.charge){if(!free(c))z.charge=0;else z.charge=Math.min(180,z.charge+1)}
     if(!pvp&&seat(c)!==0)pilot(c,o);
   }
 }
 function power(c){const z=of(c);return z.motor*(z.rage?1.18:1)*(z.slow?.78:1)*(z.charge?.75:1)}
 function bank(c){const z=of(c);return z.regen*(z.heat?.45:1)}
 function after(c){
   if(!turbo.enabled||demo)return;
   const s=fuel(c),z=of(c);
   if(rules.gas===0&&!s.limit)s.fuel=z.cap;
   else if(rules.gas===2&&!s.thrust&&!s.limit)s.fuel=Math.min(z.cap,s.fuel+3*DT);
 }
 function factor(c,speed){
   const z=of(c);return z.turn*(c.skid&&z.t===2?1.24:1)*(z.charge?.62:1);
 }
 function face(c,n){
   const d=front(c.a).dot(n);
   return d>.59?0:d<-.55?3:side(c.a).dot(n)>0?1:2;
 }
 function before(a,b,n,relative){
   if(!active())return;
   for(const [c,d] of [[a,n],[b,n.clone().negate()]]){
     const z=of(c);
     z.zone=face(c,d);z.approach=c.v.dot(d);z.valid=z.approach>3&&z.separated&&relative>5;
     z.catch=!!z.guard&&z.zone===0&&relative>3;z.crack=-1;
     z.dealt=false;
   }
 }
 function impact(c,other,push,damage){
   push*=rules.push;damage*=rules.damage/rules.life;
   if(!active())return [push,damage];
   const z=of(c),a=of(other),i=z.zone;
   let attack=(a.rage?1.18:1)*(a.b===3?.95:a.b===4?(other.speed>=30?1.18:.94):a.b===5?(a.riposte?1.25:.96):1);
   if(a.id===2&&i===3)attack*=1.18;
   if(a.armed&&a.zone===0)attack*=1+a.tier*.15;
   if(a.extra)attack*=1.16;
   if(a.riposte)attack*=1.2;
   let pressure=(a.b===1?1.16:a.b===2?.95:1)*(a.id===5&&other.speed>33.33?1.16:1)*(a.id===10?1+Math.min(4,a.chain)*.05:1);
   pressure*=z.a===3?.81:1;
   if(z.id===3&&i===0)pressure*=.75;
   let loss=damage*attack*(z.a===1?1.12:z.a===2?.86:1)*(i===0&&z.b===3?.86:1)*(z.broken[i]?1.2:1);
   if(z.catch){pressure*=.5;loss*=.4}
   if(loss>0&&a.valid&&!z.broken[i]){
     const erosion=(29+Math.min(14,loss*.52))*(a.b===2?1.45:1)*(a.id===1?1+.15*Math.min(a.chain,4):1)*(a.id===4&&(i===1||i===2)?1.35:1)*(z.id===12?.72:1)*(z.catch?.3:1);
     z.armor[i]=Math.max(0,z.armor[i]-erosion);
     if(!z.armor[i]){z.broken[i]=600;a.crack=i}
   }
   a.dealt=loss>0&&a.valid;
   return [Math.min(65,push*pressure),Math.min(190,loss)];
 }
 function collide(a,b){
   for(const [c,other] of [[a,b],[b,a]]){
     const z=of(c),v=of(other);
     if(!active()){if(c.speed>3)z.counts.hits++;continue}
     z.hit=28;
     if(z.dealt){
       z.counts.hits++;z.separated=false;z.extra=false;
       if(z.approach>17)add(z,10);
       if(z.armed&&z.zone===0){z.counts.slam++;z.armed=0;notice(z,'蓄力命中  +'+z.tier*15+'%')}
       if(z.riposte){add(z,15);z.riposte=0;notice(z,'反击命中')}
       if(z.id===9&&!z.passiveCD&&(v.zone===1||v.zone===2)){v.slow=144;z.passiveCD=480;notice(z,'蛛网牵制')}
       z.span=540;z.chain++;z.counts.chain=Math.max(z.chain,z.counts.chain);
       if(z.chain>=2){
         if(z.chain===2||z.chain===3)gain(c,z.chain===2?5:10);
         if(z.id===7)gain(c,6);
         if(z.chain>=4)z.extra=true;
         notice(z,z.chain+' 连击'+(z.extra?' · 下一击强化':''));
         if(z.chain>=5)pulse(z,'fire');
       }
       if(z.crack>=0){add(z,z.id===13?35:15);z.counts.breaks++;notice(z,['正面','左侧','右侧','车尾'][z.crack]+'破甲 · 5 秒');pulse(z,'fire')}
     }
     if(z.catch){
       z.guard=0;z.counts.blocks++;z.riposte=z.k===3?246:174;gain(c,z.id===6?27:15);add(z,20);
       notice(z,'精准格挡 · 反击就绪',130);pulse(z,'ice');
     }
     z.charge=0;
   }
 }
 function signature(){
   if(!active())return '';
   return '/3/'+cars.map(c=>{
     const z=of(c);return [z.power,+z.second,z.heat,z.charge,z.armed,z.tier,z.guard,z.guardCD,z.riposte,z.smashCD,z.chain,z.span,+z.separated,z.slow,z.rage,z.passiveCD,...z.armor.map(v=>Math.round(v*100)),...z.broken].join(',');
   }).join('/');
 }
 function save(winner,label){
   if(!recording||demo||mode==='practice'||!port.record||!cars.length)return;
   recording=false;
   const sides=cars.map(c=>({id:vehicleId(c),speed:Math.round(c.peak*3.6),damage:Math.round(c.damage),...of(c).counts}));
   port.record({when:Date.now(),seat:localSeat(),winner,label,drive:on?3:typeof turbo==='undefined'||!turbo.enabled?0:turbo.tech.advanced()?2:1,mode,net:!!pvp,sides});
 }
 function bind(reverse,nitro){
   const slots=['Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9','Digit0','Minus','Equal','BracketLeft','BracketRight'];
   controls=slots.filter(k=>k!==nitro&&!reverse.has(k)).slice(0,2);
 }
 function key(k){if(!on)return;const i=controls.indexOf(k);if(i>=0)return i?'Digit3':'Digit2'}
 function beforeRace(){
   recording=!demo&&mode!=='practice';
   if(active()&&!pvp)config.level=[0,1,2,2,2][level];
 }
 return {adjust(l,s){if(!pvp){level=l;style=s}},active,configure,of,bind,key,stage,step,after,bank,factor,trick,input,release,impact,before,collide,power,tactics,signature,save,beforeRace,
   hud,get infinite(){return infinite},get aiLabel(){return catalog.levels[level]+' AI'},get rules(){return rules},get buttons(){return controls.map(k=>k.replace('Digit',''))}};
}
