// Injected into the verified local game. All gameplay timers count physics steps (120 Hz).
function installTurbo(advancedInit,peak){
 const types=[
  ['均衡型',0xff572c,1,1,1,1,1],
  ['爆发型',0xb441ff,1.27,1,1,1,1],
  ['持久型',0xffc329,1,.8,1,1,1],
  ['重装型',0xff8715,1,1,1,1.45,1],
  ['均衡型',0x65baff,1,1,1,1,1],
  ['极速型',0x61deff,1,1,1,1,1.06],
  ['均衡型',0x23f2cc,1,1,1,1,1],
  ['均衡型',0xff4153,1,1,1,1,1],
  ['敏捷型',0xff76cc,1,1,1.25,1,1]
 ].map(([label,tint,kick,drain,turn,impact,top])=>({label,tint,kick,drain,turn,impact,top}));
 const profile=id=>types[id]||types[0];
 const states=new WeakMap();
 let enabled=!!parent.riderPort.overdrive,hotkey='KeyK';
 const keyLabel=()=>hotkey.replace('Key','').replace('Digit','');
 function data(c){
   let s=states.get(c);
   if(!s){
     s={fuel:peak?.active()?peak.of(c).cap:100,pressed:false,age:0,jet:false,dash:0,limit:0,cool:0,combo:0,bank:0,near:0,edgeLock:false,
        notice:'',noticeTime:0,thrust:0,flash:0,car:profile(vehicleId(c))};
     states.set(c,s);
   }
   return s;
 }
 const can=c=>!c.dead&&!c.out&&!c.stun&&!c.ult&&!c.air&&!c.rim&&!c.vault&&!c.falling&&!c.returnTime&&!c.pivotLeft&&!c.drive&&!c.tip&&c.cell>0&&!cin&&!exchange&&!peril;
 function hint(s,t){s.notice=t;s.noticeTime=95}
 function reward(c,n,title){
   if(!enabled||demo)return;
   const s=data(c);
   peak?.trick(c,title);
   const cap=peak?.active()?peak.of(c).cap:100;
   if(s.limit||s.fuel>=cap)return;
   s.fuel=Math.min(cap,s.fuel+n);hint(s,title+' +'+n);
 }
 const tech=advancedInit({data,can,reward,hint});
 tech.configure(parent.riderPort.ruleset>=2,[parent.riderPort.assist]);
 function press(c){
   if(!enabled||!live()||demo)return;
   if(tech.advanced()&&(tech.body(c).brake||pad(c.id).keys.has('KeyS')))return;
   const s=data(c);
   if(peak?.active()&&peak.stage(c))return;
   if(s.pressed||s.cool||s.limit)return;
   if(!can(c)){hint(s,'暂不可用');return}
   s.pressed=true;s.age=0;
   if(s.combo){
     s.fuel=s.combo=s.dash=0;s.limit=360;s.flash=3;if(peak)peak.of(c).counts.boosts++;
   }
 }
 function release(c,cancel){
   if(!enabled||!c)return;
   const s=data(c),tap=s.pressed&&s.age<18;
   s.pressed=false;s.jet=false;
   if(cancel){s.combo=0;return}
   if(!tap||!live()||demo||s.limit||s.cool||s.dash||!can(c))return;
   const cost=20*(peak?.active()?peak.of(c).drain:1);
   if(s.fuel<cost){hint(s,'冲刺需要 '+Math.ceil(cost)+' 氮气');return}
   s.combo=s.fuel>=(peak?.active()?peak.of(c).cap:100)?32:0;
   s.fuel-=cost;s.dash=29;s.flash=1;
 }
 function step(){
   if(!enabled||demo||!live())return;
   for(const c of cars){
     if(c.dead||c.out)continue;
     const s=data(c);
     if(tech.advanced())tech.step(c);
     if(s.noticeTime)s.noticeTime--;
     if(s.cool)s.cool--;
     if(s.combo)s.combo--;
     if(s.bank)s.bank--;
     if(s.pressed)s.age++;
     s.thrust=0;
     if(s.limit){
       s.thrust=can(c)?3:0;
       if(!--s.limit){s.cool=600;s.pressed=false;s.jet=false}
     }else if(s.dash){
       s.thrust=can(c)?1:0;s.dash--;
     }else if(s.pressed&&s.age>=18&&!s.cool&&can(c)&&s.fuel>0){
       if(!s.jet)s.flash=2;
       s.thrust=2;s.jet=true;
       s.fuel=Math.max(0,s.fuel-15*DT*s.car.drain*(peak?.active()?peak.of(c).drain:1));
       if(s.fuel<1e-6){s.fuel=0;s.pressed=s.jet=false}
     }else{
       s.jet=false;
       if(!c.falling)s.fuel=peak?.active()?Math.min(peak.of(c).cap,s.fuel+3*DT*peak.bank(c)):Math.min(100,s.fuel+3*DT);
     }
     peak?.after(c);
     if(!peak?.active()&&!pvp&&mode!=='practice'&&(c.seat??c.id)!==0&&!s.bank&&!s.cool&&!s.thrust&&s.fuel>=20&&can(c)&&c.speed>11&&edgeGap(c.p)>15){
       const d=opponentOf(c)?.p.clone().sub(c.p);
       if(d&&d.length()>19&&d.normalize().dot(front(c.a))>.966){
         s.fuel-=20;s.dash=29;s.bank=420;
       }
     }
     const gap=edgeGap(c.p);
     if(gap>5)s.edgeLock=false;
     if(!s.edgeLock&&gap>0&&gap<3.5&&c.speed>14&&can(c)&&openArena()){
       if(++s.near>=24){s.edgeLock=true;reward(c,5,'贴边')}
     }else s.near=0;
   }
 }
 function apply(c,forward,pace,act,dt){
   const s=data(c);
   if(!s.thrust||!can(c)||act.acc<0||act.wind)return;
   // Equilibrium of the original double-W throttle with its exponential drag.
   const base=32*pace*DRIVE.surgeRatio*dt/Math.expm1(1.48*dt);
   const target=base*(s.thrust===3?(peak?.active()&&peak.of(c).second?2.5:2):s.thrust===2?1.5:1.22)*s.car.top*(peak?.active()?peak.of(c).top:1);
   const current=c.v.dot(forward);
   // Compensate for the stock high-speed drag, including when K is held without W.
   const force=s.thrust===1?205*s.car.kick:s.thrust===3?235*pace:154*pace;
   c.v.addScaledVector(forward,Math.max(0,Math.min(target-current,force*dt*(peak?.active()?peak.power(c):1))));
 }
 function steering(c,speed){
   const s=data(c);
   return s.thrust?1-.39*Math.min(1,Math.max(0,(speed-16)/33))/s.car.turn:1;
 }
 function impact(c,contact,normal,relative,counter,guard){
   const s=data(c),closing=c.v.dot(normal);
   if(counter||contact.slip>0||guard)reward(c,20,'防守反击');
   if(relative>=17&&closing>=17&&front(c.a).dot(normal)>.45){
     reward(c,15,'高速撞击');
     return 1+Math.min(.22,Math.max(0,closing-25)*.007)*s.car.impact;
   }
   return 1;
 }
 function signature(){
   if(!enabled)return '';
   return '/N/'+cars.flatMap(c=>{
     const s=data(c);
     return [Math.round(s.fuel*1000),+s.pressed,s.age,s.dash,s.combo,s.limit,s.cool,s.near,+s.edgeLock,s.thrust];
   }).join('/')+tech.signature();
 }
 function intensity(c){
   return enabled&&state==='fight'&&!demo&&can(c)?data(c).thrust:0;
 }
 function tint(c,j){
   const color=j.material.uniforms.tint.value;
   if(!j.userData.stockTint)j.userData.stockTint=color.clone();
   if(peak?.active()&&peak.of(c).second)color.setHex(0xff4435);else if(intensity(c))color.setHex(data(c).car.tint);
   else color.copy(j.userData.stockTint);
 }
 // The visual layer samples the simulation. It never writes to velocity or the game's RNG.
 let panel,bar,reading,line,button,streaks,who=null,scale=0,last='',after=[],nextTrail=0;
 function build(){
   const style=document.createElement('style');
   style.textContent=`
    #nxPanel {--aqua:#68f7ea;color:var(--aqua);position:relative;width:100%;margin-top:.55em;font-family:Arial,"Microsoft YaHei",sans-serif;text-shadow:0 1px 4px #000}
    @media(min-height:501px) and (pointer:fine){#hud:has(#nxPanel:not([hidden])) #radar{bottom:calc(6% + 12.75em)}}
    @media(max-height:500px) and (pointer:fine){#hud:has(#nxPanel:not([hidden])) #radar{bottom:calc(6% + 11.5em);width:11vh}}
    #nxTop{display:flex;gap:.55em;align-items:baseline;justify-content:space-between;font-size:clamp(11px,.92vw,16px);white-space:nowrap}
    #nxTop strong{font-weight:1000;letter-spacing:.05em;font-style:italic;font-size:1.24em}
    #nxLine{color:#fff5da;font-weight:600;flex:1;overflow:hidden;text-overflow:ellipsis}#nxPct{font-variant-numeric:tabular-nums}
    #nxRail{margin:.23em 0 .2em;overflow:hidden;height:clamp(5px,.55vw,10px);background:#112531de;transform:skew(-16deg);position:relative}
    #nxRail:after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 calc(10% - 2px),#081728 0 10%)}
    #nxBar{height:100%;transform-origin:left center;background:linear-gradient(90deg,#27b4c2,var(--aqua))}
    #nxPanel[data-state=on]{--aqua:#ffbb58}#nxPanel[data-state=cool]{--aqua:#b6c6dd}
    #nxKey{position:relative;font-size:.75em;pointer-events:auto;color:#ecf9ff;background:#09121fc9;border:1px solid #c5e7ff4a;border-radius:5px;font-weight:bold;line-height:1.4;padding:.26em .76em;touch-action:none;cursor:pointer}
    #nxKey:active{background:#db8437;color:#141d26}
    #nxStreaks{position:fixed;inset:0;pointer-events:none;overflow:hidden;mask-image:radial-gradient(ellipse closest-side,transparent 46%,black 119%)}
    #nxStreaks i{position:absolute;top:50%;left:50%;width:65vmax;height:2px;transform-origin:left;animation:nxFly .42s linear infinite;background:linear-gradient(90deg,transparent,rgba(159,230,255,.7) 86%,transparent) 0 0/24% 100% no-repeat}
    @keyframes nxFly{from{background-position:15% 0}to{background-position:124% 0}}
    @media(pointer:coarse){#nxKey{position:fixed;right:35vw;bottom:6vh;min-width:55px;min-height:48px;font-size:14px;border-color:#6af8e5;border-radius:50%}}
    @media(max-height:550px),(max-width:600px){#nxTop{font-size:10px}#nxTop strong{display:none}#nxPanel{margin-top:2px}#nxLine{font-size:10px}}
    @media(prefers-reduced-motion:reduce){#nxStreaks{display:none}}
   `;
   document.head.appendChild(style);
   panel=document.createElement('div');panel.id='nxPanel';
   panel.innerHTML='<div id="nxTop"><strong>N₂O</strong><span id="nxLine"></span><b id="nxPct"></b></div><div id="nxRail"><div id="nxBar"></div></div><button type="button" id="nxKey" aria-label="氮气加速"></button>';
   document.querySelector('.hudSide.left').appendChild(panel);
   bar=$('nxBar');reading=$('nxPct');line=$('nxLine');button=$('nxKey');
   button.onpointerdown=e=>{
     if(!enabled||!live()||e.button!==0)return;
     e.preventDefault();e.stopPropagation();button.setPointerCapture(e.pointerId);
     down('KeyK','nitro'+e.pointerId,e.timeStamp);
   };
   button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>upKey('KeyK','nitro'+e.pointerId,e.type!=='pointerup');
   button.oncontextmenu=e=>e.preventDefault();
   streaks=document.createElement('div');streaks.id='nxStreaks';
   for(let i=0;i<38;i++){
     const x=document.createElement('i'),angle=i*360/38+(i%3)*1.6;
     x.style.cssText='transform:rotate('+angle+'deg);animation-delay:-'+((i*139)%470)+'ms;animation-duration:'+(310+(i%6)*36)+'ms';
     streaks.append(x);
   }
   $('hud').prepend(streaks);
 }
 function clearTrail(){
   for(const slot of after){
     scene.remove(slot.group);slot.mat.dispose();
   }
   nextTrail=0;after=[];
 }
 function trail(c,dt,active){
   for(const slot of after){
     slot.life=Math.max(0,slot.life-dt);
     slot.group.visible=slot.life>0;
     slot.mat.opacity=slot.life*.88;
   }
   if(!active||c.speed<12||quality===0&&mobileRender)return;
   nextTrail-=dt;if(nextTrail>0)return;
   const root=models[c.id]?.root;
   if(!root?.visible)return;
   if(!after.length){
     const parts=[];
     root.traverseVisible(o=>{
       if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||!o.geometry||o.material?.transparent)return;
       const n=o.geometry.index?.count||o.geometry.attributes.position?.count||0;
       if(n>=60&&n<125000)parts.push({o,n});
     });
     parts.sort((a,b)=>b.n-a.n);
     let budget=quality?140000:80000;
     const meshes=parts.filter(p=>{if(p.n>budget)return false;budget-=p.n;return true}).slice(0,9);
     for(let i=0;i<2;i++){
       const group=new T.Group(),mat=new T.MeshBasicMaterial({color:data(c).car.tint,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
       scene.add(group);group.visible=false;
       for(const {o} of meshes){const part=new T.Mesh(o.geometry,mat);part.matrixAutoUpdate=false;group.add(part)}
       after.push({group,mat,meshes,life:0});
     }
   }
   const slot=after.shift();after.push(slot);
   root.updateWorldMatrix(true,true);
   slot.group.children.forEach((o,i)=>{o.matrix.copy(slot.meshes[i].o.matrixWorld);o.matrixWorldNeedsUpdate=true});
   slot.group.visible=true;slot.mat.opacity=.14;slot.life=.16;nextTrail=.075;
 }
 function view(dt){
   const visible=enabled&&!demo&&racing()&&!arrival&&state!=='finish'&&!cars[localSeat()]?.out;
   if(!visible){
     tech.view(null,false);
     if(panel){panel.hidden=true;streaks.hidden=true}
     if(after.length)clearTrail();
     scale=0;who=null;return;
   }
   if(!panel)build();
   const c=cars[localSeat()],s=data(c),kind=intensity(c);
   tech.view(c,true);
   if(c!==who){clearTrail();who=c;last=''}
   const focused=live()&&!cin;
   const amount=focused&&kind?kind===3?1:.62:0;
   scale+=(amount-scale)*(1-Math.exp(-dt*(amount?9:5)));
   panel.hidden=false;
   streaks.hidden=!focused||!kind||!showHUD;
   if(!streaks.hidden)streaks.style.opacity=String(.88*scale);
   if(focused&&!paused&&parent.riderPort.fx?.trails!==false)trail(c,dt,kind===3);
   else if(after.length)clearTrail();
   if(s.flash){
     if(focused&&audioOn){
       sound.note(100,s.flash===3?780:450,.28,.09,'triangle');
       sound.note(360,1350,.34,.06,'noise');
     }
     s.flash=0;
   }
   const pct=Math.floor(s.fuel*100/(peak?.active()?peak.of(c).cap:100)+1e-7);
   const message=s.limit?(peak?.active()&&peak.of(c).second?'二段超频 ':'极限超频 ')+(s.limit*DT).toFixed(1)+'s':s.cool?'冷却 '+(s.cool*DT).toFixed(1)+'s':
     kind===1?'瞬间冲刺':kind===2?'持续喷射':s.noticeTime?s.notice:pct===100?'满氮 · 双击超频':s.car.label;
   const textKey=message+'/'+pct+'/'+kind+'/'+keyLabel()+'/'+touch;
   if(last!==textKey){
     last=textKey;line.textContent=message;reading.textContent=pct+'%';
     bar.style.transform='scaleX('+(pct/100)+')';
     panel.dataset.state=s.cool?'cool':kind?'on':'ready';
     button.textContent=touch?'氮气':keyLabel()+'  冲刺 / 长按喷射';
   }
 }
 return {tech,configure(value,assists){enabled=value>0;tech.configure(value>=2,assists)},get enabled(){return enabled},profile,keyLabel,
   bind(reverse){hotkey=['KeyK','KeyR','KeyT','KeyP',...Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ',l=>'Key'+l),...Array.from('0123456789',l=>'Digit'+l)].find(k=>!reverse.has(k))||'KeyK';peak?.bind(reverse,hotkey)},
   key(k){return enabled&&k===hotkey?'KeyK':peak?.key(k)},
   data,step,press,release,reward,apply,steering,impact,signature,intensity,tint,view,
   lens(){return enabled&&parent.riderPort.fx?.fov!==false?scale*8:0}
 };
}
