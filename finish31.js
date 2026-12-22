// Loaded inside the mounted r10 scene. Geometry here is render-only. No game RNG or collision hooks.
function installFinish31(){
 const port=parent.riderPort, fx=port.fx||{};
 let auto=!!port.smart;
 const gold=0xffbe56,white=0xfff2d4,carbon=0x273343;
 // stripe, edge, sector count, diffuse film, film opacity, wear, peak exposure
 const art=[
  [0xacf5f3,white,24,0x678fa5,.035,1,.93],
  [0xaedced,gold,32,0x4e677b,.052,2,.91],
  [0xffd898,0xfff0bc,24,0xab6238,.045,3,.9],
  [0x72e2db,white,28,0x316e88,.069,1,.855],
  [0xffd794,white,40,0x9f452e,.058,3,.91],
  [0xffca69,white,40,0x28344b,.088,2,.855],
  [0xff9859,0xffd180,32,0x702c21,.05,2,.857],
  [0xff8351,0xffe7a0,32,0x702630,.043,2,.88],
  [0xfff3bc,0x463729,24,0xa66f45,.065,3,.89],
  [0xffcb83,0xffedd8,20,0xc0824c,.045,1,.94],
  [0xc7e7eb,white,32,0x407887,.05,1,.905],
  [0x7eeaf5,0xddeaff,36,0x354588,.081,2,.85],
  [0x76d7ff,0xffc369,24,0x2c486b,.063,2,.91],
  [0xffdfa3,0x49291c,20,0xb06c38,.057,4,.92]
 ];
 let slowFrames=0,slowest=0;
 let key='',root,beacons=[],stage=0,lastSample=0,frames=0,bad=0,steady=0,queued=0,rate=0;
 let focus=0,ready=false,ceiling=.24;
 const painted=new WeakSet(),rigs=new WeakSet();
 // Each strip batch uses one translucent draw, following the actual height field and clipped square.
 function batch(){
   const pos=[],rgb=[],idx=[],color=new T.Color();
   function point(x,z,c,h){
     pos.push(x,(isBanked()?trackHeight(x,z):0)+h,z);
     color.setHex(c);rgb.push(color.r,color.g,color.b);
   }
   function strip(seq,w,c,h=.049){
     for(let i=0;i<seq.length;i++){
       const [x,z]=seq[i],a=seq[Math.max(0,i-1)],b=seq[Math.min(i+1,seq.length-1)];
       const dx=b[0]-a[0],dz=b[1]-a[1],s=w*.5/(Math.hypot(dx,dz)||1),j=pos.length/3;
       point(x-dz*s,z+dx*s,c,h);point(x+dz*s,z-dx*s,c,h);
       if(i)idx.push(j-2,j-1,j,j-1,j+1,j);
     }
   }
   function arc(r,a,b,w,c,x=0,z=0,count){
     const n=count||Math.max(2,Math.ceil((b-a)*r/(isBanked()?1.35:3)));
     const row=[];
     for(let j=0;j<=n;j++){
       const t=a+(b-a)*j/n,dx=Math.cos(t),dz=Math.sin(t);
       const radius=squareStage()&&r>26?radialEdge({x:dx,z:dz},r-R):r;
       row.push([x+radius*dx,z+radius*dz]);
     }
     strip(row,w,c);
   }
   function line(x,z,u,v,w,c){
     const n=isBanked()?Math.ceil(Math.hypot(u-x,v-z)/.94):1,seq=[];
     for(let j=0;j<=n;j++)seq.push([x+(u-x)*j/n,z+(v-z)*j/n]);
     strip(seq,w,c);
   }
   function mount(alpha,order=1){
     if(!pos.length)return;
     const geo=new T.BufferGeometry();
     geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
     geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(idx);
     const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:alpha,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
     mat.forceSinglePass=true;
     const m=new T.Mesh(geo,mat);m.name='3.2 • track '+venueId;m.renderOrder=order;root.add(m);return m;
   }
   return {arc,strip,line,mount};
 }
 function remove(){
   if(!root)return;
   root.removeFromParent();
   for(const m of root.children){m.material.dispose();m.geometry.dispose()}
   root=null;beacons.length=0;
 }
 function paintTrack(){
   remove();root=new T.Group();root.name='3.2 • '+venueNames[venueId];scene.add(root);
   const [a,b,n,tint,alpha,kind]=art[venueId],tau=2*Math.PI,ink=batch(),fine=batch(),scuff=batch();
   const {arc,line,strip}=ink;
   // Continuous boundary uses an exact inset at all eight corners.
   if(squareStage()){
     for(const d of [1.25,1.8]){
       const p=42-d,q=28+d*(1-Math.SQRT2);
       strip([[p,q],[q,p],[-q,p],[-p,q],[-p,-q],[-q,-p],[q,-p],[p,-q],[p,q]],.22,d<1.3?b:a);
     }
     for(const x of [-1,1])for(const z of [-1,1])for(let i=0;i<10;i++){
       const u=29+i*1.05;line(x*u,z*(66-u),x*(u-.18),z*(64.8-u),.29,b);
     }
   }else{
     arc(R-1.22,0,tau,.38,carbon);arc(R-1.22,0,tau,.21,b);
     for(let j=0;j<n;j++){
       const t=j*tau/n;
       arc(R-2,t,t+tau/n*(venueId===7?.65:.84),.18,a);
       const u=Math.cos(t),v=Math.sin(t);
       line(u*(R-2.1),v*(R-2.1),u*(R-(j%4?2.6:3.35)),v*(R-(j%4?2.6:3.35)),j%4?.13:.27,b);
     }
   }
   const gate=(x,z,ang,r,shade)=>{
     const at=(i,k)=>[x+i*Math.cos(ang)-k*Math.sin(ang),z+i*Math.sin(ang)+k*Math.cos(ang)];
     for(const d of [-1,1])strip([at(d*r,-.82),at(d*r,.4),at(d*(r-.65),1.12)],.17,shade);
   };
   for(const k of [-1,1])gate(0,k*pitGrid(),k>0?Math.PI:0,5.58,a);
   switch(venueId){
    case 0:
     for(let j=0;j<8;j++){const s=j*tau/8;arc(25,s+.08,s+.62,.18,a);arc(25.48,s+.08,s+.23,.13,b)}
     break;
    case 1:
     for(let j=0;j<2;j++){
       const l=batch();
       for(const p of padsOnDeck.filter(p=>p.bank===j)){
         for(const s of [-1,1]){
           const x=p.x+s*(p.hx+.27),z=p.z+s*(p.hz+.27);
           line(x,p.z-p.hz,x,p.z+p.hz,.12,a);line(p.x-p.hx,z,p.x+p.hx,z,.12,carbon);
           for(let i=-3;i<=3;i+=1.5){
             if(p.alongX)l.strip([[p.x+i-.48,z+s*.76],[p.x+i,z+s*.22],[p.x+i+.48,z+s*.76]],.23,gold);
             else l.strip([[x+s*.76,p.z+i-.48],[x+s*.22,p.z+i],[x+s*.76,p.z+i+.48]],.23,gold);
           }
         }
       }
       beacons.push(l.mount(.65,3));
     }break;
    case 2:
     for(let j=0;j<4;j++)for(const k of [-1,1])for(const s of [-1,1]){
       const d=k*(BOWL.shoulder+j*1.22-2);line(d,s*4,d+.5*k,s*5.5,.18,j%2?carbon:a);
     }break;
    case 3:
     for(let j=0;j<12;j++){const t=j*tau/12;for(let k=0;k<3;k++)arc(30+k*.59,t+k*.026,t+.29,.13,k===2?b:a)}
     break;
    case 4:
     for(let j=0;j<3;j++){
       const l=batch();for(const p of pylons.filter(p=>p.bank===j)){
         arc(2.3,0,tau,.26,carbon,p.x,p.z,24);arc(2.55,0,tau,.14,a,p.x,p.z,28);
         for(let s=0;s<8;s++)l.arc(2.94,s*tau/8,s*tau/8+.54,.38,gold,p.x,p.z,5);
       }beacons.push(l.mount(.65,3));
     }break;
    case 5:
     for(const k of [-1,1])for(const s of [-1,1]){
       for(let j=0;j<9;j++){const u=j*4.5+19;line(k*u,s*(16+j*.84),k*(u+3.2),s*(16.7+j*.84),.24,a)}
       for(const r of [30,31.5,33])strip([[s*4,k*r],[s*6,k*(r+.7)],[s*8,k*r]],.18,a);
       gate(k*22,s*8,k*Math.PI/2,2.05,a);
     }break;
    case 6:
     for(const k of [-1,1])for(const s of [-1,1])for(let j=0;j<6;j++){
       let r=18+j*5;line(10*k,s*r,10*k,s*(r+3),.2,b);line(k*r,10*s,k*(r+3),10*s,.2,b);
     }break;
    case 7:
     for(let j=0;j<16;j++){let t=j*tau/16;arc(21.6,t,t+.32,.22,a);arc(36,t+.125,t+.37,.21,b)}
     break;
    case 8:
     for(let j=0;j<24;j++){const t=j*tau/24;arc(33,t,t+.2,.46,carbon);arc(33,t,t+.2,.23,a)}
     break;
    case 9:
     for(let j=0;j<4;j++){const t=j*Math.PI/2;arc(20,t+.14,t+1.42,.17,a);arc(20.52,t+.14,t+.33,.18,b)}
     break;
    case 10:
     for(let j=0;j<24;j++){let t=j*tau/24;for(let i=0;i<3;i++)arc(30+i*3,t+i*.043,t+.15+i*.043,.21,a)}
     break;
    case 11:
     for(let j=0;j<6;j++){let t=j*tau/6,point=(u,r)=>[r*Math.cos(u),r*Math.sin(u)];
       strip([point(t-.27,25.1),point(t,28),point(t+.27,25.1)],.22,a);
       strip([point(t-.04,27),point(t,27.5),point(t+.04,27)],.15,b)}
     break;
    case 12:for(const s of [-1,1])for(let j=-2;j<=2;j++)line(s*37,j*9-1.5,s*37,j*9+1.5,.18,a);break;
    case 13:
     for(let j=0;j<16;j++){let t=j*tau/16;arc(29,t,t+.34,.22,b);arc(29.4,t,t+.32,.18,a)}
   }
   // Local, seeded rubber scuffs and shallow wear along the racing line.
   let seed31=3883+venueId;
   const rand=()=>((seed31=Math.imul(1664525,seed31)+1013904223>>>0)/4294967296);
   for(let j=0;j<(fx.low?16:54);j++){
     const r=(.24+rand()*.65)*R,t=rand()*tau,len=.045+rand()*.145;
     for(let k=0;k<2;k++)scuff.arc(r+k*1.63,t,t+len,.095+rand()*.14,kind===3?0x683319:0x1e1822,0,0,6);
   }
   for(let j=0;j<12;j++){
     const t=tau*j/12,r=R*.38;
     fine.arc(r,t+.065,t+.32,.12,kind===4?b:tint);
   }
   // Pigment, seams and surface repairs use the existing three batches and the
   // venue's height field. Never consume the simulation's random sequence.
   const polar=(q,r)=>[Math.cos(q)*r,Math.sin(q)*r];
   const stitch=(r,count,width,color,duty=.54)=>{for(let i=0;i<count;i++){
     const angle=tau*i/count;fine.arc(r,angle,angle+duty*tau/count,width,color)
   }};
   const nick=(q,r,len,width,color)=>{
     const p=polar(q,r),d=polar(q+1.57,len);
     scuff.line(...p,p[0]+d[0],p[1]+d[1],width,color)
   };
   const bronze=0xc28d60,iron=0x202d3b,cream=0xffe9be;
   const den=fx.low?1:2;
   switch(venueId){
    case 0:
     fine.arc(R-1.68,0,tau,.53,iron);stitch(R-2.85,12,.085,0xa2ebed,.79);
     for(let i=0;i<24;i++)nick(i*tau/24,R-3.3,1.7,.19,0x132d41);break;
    case 1:
     for(const p of padsOnDeck){
       const {x,z,hx,hz}=p;
       for(const s of [-1,1]){
         fine.line(x-hx,z+s*(hz+.13),x+hx,z+s*(hz+.13),.135,0xc9dcea);
         for(const k of [-1,1]){
           const u=x+k*(hx+.55),v=z+s*(hz+.55);
           fine.arc(.17,0,tau,.1,iron,u,v,8);fine.line(u-.1,v,u+.1,v,.06,cream)
         }
       }
     }break;
    case 2:
     for(const sign of [-1,1])for(let i=0;i<46*den;i++){
       const x=sign*(BOWL.shoulder-4+rand()*8),z=rand()*20-10;
       scuff.line(x,z,x+sign*(.6+rand()*1.3),z+.25,.046+rand()*.12,i%3?0x5f3b27:cream)
     }break;
    case 3:
     for(let j=0;j<12;j++){
       const q=tau*j/12;scuff.line(...polar(q,12),...polar(q,R-3),.11,0x10273a);
       for(let i=0;i<8;i++)nick(q+rand()*.48,32+rand()*(R-35),rand()*2.25,.05+rand()*.12,0x91d4da)
     }
     stitch(R-3.5,16,.11,0x86dbdf,.36);break;
    case 4:
     for(const p of pylons){
       scuff.arc(2.09,0,tau,.51,0x3d160d,p.x,p.z,30);
       for(let j=0;j<10*den;j++){
         const q=rand()*tau,x=p.x+3.42*Math.cos(q),z=p.z+3.42*Math.sin(q);
         scuff.line(x,z,x+rand()*.64,z+rand()*.41,.06+rand()*.12,j%3?0x5b3020:cream)
       }
     }break;
    case 5:
     for(const sign of [-1,1])for(const k of [-1,1]){
       const marks=[];
       for(let i=0;i<23;i++)marks.push([sign*(11+1.8*i),k*(12+i*.36+i*i*.012)]);
       scuff.strip(marks,.56,iron);scuff.strip(marks.map(([x,z])=>[x,z+k*1.7]),.39,iron);
       for(let j=3;j<22;j+=3){const [x,z]=marks[j];fine.line(x,z,x+sign*1.6,z+.65*k,.13,a)}
     }break;
    case 6:
     for(const s of [-1,1])for(const k of [-1,1]){
       scuff.line(s*7.3,k*12,s*7.3,k*49,.68,iron);scuff.line(k*12,s*7.3,k*49,s*7.3,.68,iron);
       for(let j=16;j<=44;j+=7){fine.line(s*9.6,k*j,s*8.3,k*(j+1),.13,bronze);fine.line(k*j,s*9.6,k*(j+1),s*8.3,.13,bronze)}
     }break;
    case 7:
     stitch(14.4,12,.36,0xe2723b,.86);stitch(34,20,.15,iron,.65);stitch(R-3.35,32,.5,0xffbd87,.29);break;
    case 8:
     fine.arc(32.58,0,tau,.23,0x5a3214);
     for(let j=0;j<72*den;j++)nick(rand()*tau,R-5-rand()*8,.22+rand(),.055+rand()*.16,0x76451c);break;
    case 9:
     for(let j=0;j<18;j++){const q=tau*j/18;
       scuff.line(...polar(q,28),...polar(q,35),.10,0x5c3729);
       fine.arc(29.3,q,q+.18,.105,0xd8a580)
     }break;
    case 10:
     for(let j=0;j<16;j++){
       const q=tau*j/16;
       scuff.strip(Array.from({length:19},(_,n)=>polar(q+.018*n,27.92+n*.79)),.27,0x20364b)
     }break;
    case 11:
     for(let j=0;j<6;j++){
       const q=j*tau/6;fine.strip([polar(q-.35,39),polar(q,34),polar(q+.35,39)],.16,0x20426d);
       fine.arc(34,q-.065,q+.065,.13,0xa3fbff)
     }break;
    case 12:
     for(const s of [-1,1])for(let j=-3;j<=3;j++){
       const q=j*8;fine.arc(.22,0,tau,.14,iron,s*38.2,q,9);fine.arc(.22,0,tau,.14,iron,q,s*38.2,9);
       scuff.line(s*35,q,s*38.6,q,.18,0x193450);
       scuff.line(q,s*35,q,s*38.6,.18,0x193450)
     }break;
    case 13:
     for(let j=0;j<14;j++){
       const q=j*tau/14+.11*rand(),r=30+rand()*3;
       scuff.strip([polar(q,r),polar(q-.013,r+1.4),polar(q+.009,r+2.2),polar(q,r+3.8)],.15,0x3f2c24)
     }
     stitch(R-2.86,14,.18,0x6b3522,.35);break;
   }
   scuff.mount(alpha+.062,0);fine.mount(.36);ink.mount(.76,2);
 }

 function metal(m){
   if(!m?.isMeshStandardMaterial||painted.has(m))return;
   painted.add(m);
   const k=(m.name||'').toLowerCase();
   if(/rubber|tyre|tread|tire/.test(k)){m.roughness=.91;m.metalness=.018;m.envMapIntensity=.57;m.color.multiplyScalar(1.24)}
   else if(/gold|tin|gun|silver|steel|ice|ink|metal|chrome|blade/.test(k)){
     m.roughness=Math.max(.365,Math.min(.58,m.roughness*(/silver|blade|gold/.test(k)?.86:.987)));
     m.envMapIntensity=Math.min(1.45,m.envMapIntensity*1.075);
     if(k==='ink'||k==='gun')m.color.multiplyScalar(1.145);
   }else if(/red|ruby|claret|paint|blue|pearl|enamel/.test(k)){
     m.roughness=Math.max(.29,Math.min(.52,m.roughness*.91));
     if(m.clearcoat>0){m.clearcoat=Math.min(.8,m.clearcoat+.065);m.clearcoatRoughness=.255}
   }
   if(!fx.low&&m.map?.isTexture&&!m.map.isVideoTexture&&m.map.generateMipmaps){
     const an=Math.min(quality>=2?12:4,renderer.capabilities.getMaxAnisotropy());
     if(m.map.anisotropy<an){m.map.anisotropy=an;m.map.needsUpdate=true}
   }
 }
 function finishCar(m){
   if(!m?.root||rigs.has(m.root))return;
   rigs.add(m.root);
   m.root.traverse(o=>{if(o.isMesh){if(Array.isArray(o.material))o.material.forEach(metal);else metal(o.material)}});
 }
 function sceneLook(){
   const a=art[venueId];
   renderer.toneMappingExposure=a[6]*[1,.99,1,.985,1,.985,.975,.97,.994,1,1,.968,.992,.99][venueId];
   ceiling=[.216,.216,.23,.178,.224,.186,.195,.212,.214,.206,.2,.175,.202,.21][venueId];
   root.visible=!arrival&&!cin&&state!=='garage';
 }
 function prep(){
   if(!ready)return;
   const v=String(venueId);
   if(key!==v){key=v;paintTrack();sceneLook()}
   for(const m of models)finishCar(m);
 }
 function size(dpr){
   return dpr*(stage===2?.88:1);
 }
 function manual(){auto=false;stage=0;bad=steady=0}
 function tier(n){
   stage=n;bad=steady=0;
   resize();
   bloom.enabled=quality>0&&hdrAvailable&&!stage;
   if(mirror&&stage)mirror.visible=false;
 }
 function frame(dt){
   if(!ready)return;
   prep();
   const active=state==='fight'&&!cin&&!arrival&&!paused;
   bloom.strength=Math.min(ceiling,bloom.strength);
   if(active&&!stage&&!fx.low&&fx.blur!==false&&summit.active()&&summit.of(cars[localSeat()]).second)U.hit.value=Math.max(.44,U.hit.value);
   const t=performance.now();
   if(auto&&active&&dt>0){
     if(!lastSample||t-lastSample>2400){lastSample=t;frames=0}
     frames++;if(dt>.0205)slowFrames++;slowest=Math.max(slowest,dt);
     if(t-lastSample>=1100){
       rate=frames*1000/(t-lastSample);lastSample=t;frames=0;
       const strained=rate<49||slowFrames>Math.max(3,rate*.12);
       bad=strained?bad+1:0;steady=!strained&&rate>57&&slowest<.05?steady+1:0;
       slowFrames=slowest=0;
       if(bad>=2&&stage<2&&t>queued){tier(stage+1);queued=t+6000}
     }
   }else if(!active){
     if(auto&&state==='home'&&steady>=7&&stage&&t>queued){tier(stage-1);queued=t+8000}
     lastSample=slowFrames=slowest=bad=0;
   }
   const visible=!arrival&&!cin&&state!=='garage';
   if(root.visible!==visible)root.visible=visible;
   if(active&&beacons.length){
     const steel=venueId===1;
     for(let i=0;i<beacons.length;i++){
       const ok=steel?hasLifts():hasPylons(),p=steel?liftState():postPhase(i),lit=ok&&(!steel||p.bank===i);
       const m=beacons[i];
       m.visible=!!(lit&&(p.warning||p.height>0||p.raised));
       if(m.visible){m.material.opacity=p.warning?.74+.21*Math.cos(liftTick*.115):.97;
         m.material.color.setHex(p.warning?0xfff5e2:0xff5042)}
     }
   }else for(const m of beacons)m.visible=false;
   if(!active&&fx.stable)focus=0;
   if(root.visible&&scene.fog?.isFogExp2){
     if(venueId===0)scene.fog.density=.0059;
     if(venueId===3)scene.fog.density=.00405;
   }
 }
 function lens(v,add,dt,snap){
   const aim=fx.stable?0:Math.min(7,add);
   focus+= (aim-focus)*(snap?1:1-Math.exp(-dt*12));
   return v+focus;
 }
 function metrics(){return {venue:venueId,decals:root?.children.length,stage,auto,stable:!!fx.stable}}
 function boot(){
   if(ready)return;
   ready=true;prep();ui();

 }

 function ui(){
   const css=document.createElement('style');css.textContent=`
   :root{--a31:#80ecda;--g31:#ffd18a;--ui31:rgba(7,18,30,.87)}
   #home.fxbg{background:linear-gradient(90deg,#071320e8,#10233799 31%,transparent 65%),linear-gradient(0deg,#050d1cba,transparent 23%)}
   #home #title{font-size:min(6.75vw,11vh);letter-spacing:.06em;color:#fff5dc;text-shadow:0 4px 18px #061021ad}
   #hero #tabs{display:flex;gap:.45em;flex-wrap:wrap;border:0}
   #hero #tabs button,#hero #matchConfig button,#hero #venuePick,#hero #venueGridBtn,#openWorkshop,#changeMode,#garage .pills button{border-radius:7px;border:1px solid #82a8bd57;background:#0c1e30cc;color:#d8eff6;letter-spacing:.035em}
   #hero #tabs button{padding:.55em .83em;line-height:1.25;font-size:.94em}
   #hero #tabs button.active,#hero #tabs button[aria-pressed=true],#hero #matchConfig .chosen,#garage .pills button.chosen{color:#0a2029;background:var(--a31);border-color:var(--a31);text-shadow:none}
   #hero #hint{color:#e4eff3;text-shadow:0 1px 3px #060f1a}#matchup,#hero #venueNo{color:var(--g31)}
   #hero #start,#score #restart{clip-path:none;border-radius:9px;background:linear-gradient(108deg,#ffe4ab,#ffba5a);color:#231a13;font-style:normal;border:0;box-shadow:0 6px 18px #140b052b}
   #score #verdict{background:linear-gradient(100deg,#081625d1,#101c2ed1);padding:1.4em 1.7em;border:1px solid #7395ab50;border-radius:14px;border-top:3px solid var(--g31)}
   #scoreStats{color:#bdd4df}#scoreStats b,#score #conclusion{color:var(--g31)}
   #tools .icon,#tools #changeMode,#fold31,#score #back{background:var(--ui31);border:1px solid #5e7b92b3;border-radius:8px;color:#e3f5ff}
   #tools #changeMode span{color:var(--a31)}
   #setup31{font-weight:650;font-size:.94em;color:var(--a31);display:flex;gap:.65em;align-items:center}
   #setup31 select{color:white;border:1px solid #7ba6b75c;background:#102132;padding:.37em .68em;border-radius:6px;font:inherit;cursor:pointer}
   #setup31 select:focus-visible,#home button:focus-visible,#fold31:focus-visible{outline:2px solid var(--a31)}
   html.dock31 #garage{pointer-events:none}html.dock31 canvas{pointer-events:auto}
   .drive31 #matchConfig>:not(#setup31),.drive31 label:has(#difficulty){display:none!important}
   #hud #status{background:linear-gradient(180deg,#040f1cc9,#08152465 68%,transparent);text-shadow:0 2px 4px #03101c}
   #hud #km{font-variant-numeric:tabular-nums;color:#fff3d6}#hud #range{border-radius:4px}
   #hud #peakHUD{top:auto;bottom:17.8%;right:4.7%;width:clamp(176px,17.3vw,272px);transform:scale(var(--hudsize,1));transform-origin:right bottom;background:linear-gradient(112deg,#081828ef,#0d1d2de0);opacity:var(--hudalpha,.96);padding:7px 10px;border:1px solid #87bade57;border-left:2px solid #83ead9;border-radius:7px;letter-spacing:0;line-height:1.27}
   #hud #peakHUD em{display:block;border-radius:1px;font-size:0;padding:0;height:4px;overflow:hidden}
   #hud #peakHUD em[data-damage="yes"]{height:auto;font-size:.94em;font-weight:bold;border-top-width:2px;padding:1px}
   #hud #peakHUD section{height:4px;margin:4px 0 5px;transform:none}
   #hud #peakHUD button{color:#e7f3f7;padding:3px 0}
   #hud #peakHUD button[data-lit=yes]{background:#fccc79;color:#1f1508}
   #hud #practice{flex-wrap:wrap;justify-content:center}
   #hud #peakTip{min-height:0;margin:3px 0;line-height:1.38;font-size:.94em}
   #hud.compact31 #peakHUD b,#hud.compact31 #peakHUD em:not([data-damage=yes]){display:none}
   #hud.compact31 #peakHUD{width:clamp(146px,14vw,222px)}
   #hud.compact31 #v2Guide{display:none}#hud #practice{background:linear-gradient(#071522bd,#1017216b);padding:4px 8px;border-radius:7px;max-width:96%}
   #practice.fold31 button:not(#fold31):not(#cameraMode):not(#aiMode):not(#middle){display:none!important}
   #practice #fold31{color:var(--a31);order:-2}
   @media(max-height:640px),(max-width:860px){#hud #peakHUD{right:3%;bottom:19%;padding:5px 7px;width:162px;font-size:10px}#score #verdict{padding:.65em 1em}#hero #tabs button{font-size:.85em;padding:.5em .57em}}
   @media(max-height:475px){#hud #peakHUD{right:2%;bottom:23%;width:136px}#hud #peakHUD b{display:none}#hero #title{font-size:8vh}#hud #peakTip{white-space:normal}}
   @media(pointer:coarse){#hud #peakHUD{bottom:29%;right:2.2%}#hud #peakHUD button{min-height:29px}}
   `;
   document.head.append(css);
   if(port.dock){
     document.documentElement.classList.add('dock31');
     css.textContent+='.dock31 #garage .pills,.dock31 #garage .safeStage>button,.dock31 #garage .safeStage>div:not(.pills),.dock31 #garage p,.dock31 #garage small,.dock31 #home,.dock31 #tools{display:none!important}';
   }
   const hud=$('hud');hud.classList.toggle('compact31',!!fx.compact);
   hud.style.setProperty('--hudalpha',String(fx.alpha||.96));hud.style.setProperty('--hudsize',String(fx.scale||1));
   const fold=document.createElement('button');fold.id='fold31';
   let folded=true;try{folded=localStorage.getItem('rider31.practice')!=='full'}catch{}
   const refresh=()=>{fold.textContent=folded?'展开训练 ＋':'收起训练 −';fold.setAttribute('aria-expanded',String(!folded));$('practice').classList.toggle('fold31',folded)};
   fold.onclick=()=>{folded=!folded;refresh();fold.blur();try{localStorage.setItem('rider31.practice',folded?'small':'full')}catch{}};
   $('practice').prepend(fold);refresh();
   if(!port.send&&port.ruleset===3){
     document.documentElement.classList.add('drive31');
     const wrap=document.createElement('div');wrap.id='setup31';wrap.textContent='巅峰 3.0';
     const pair=['cpuLevel','cpuStyle'].map(k=>{
       const orig=parent.document.getElementById(k),sel=orig.cloneNode(true);sel.removeAttribute('id');sel.value=orig.value;
       sel.setAttribute('aria-label',k==='cpuLevel'?'AI 难度':'战术');
       sel.onchange=()=>{orig.value=sel.value;orig.onchange();summit.adjust(+pair[0].value,+pair[1].value);sel.blur()};
       wrap.append(sel);return sel;
     });
     $('matchConfig').append(wrap);
   }
   for(const id of ['garage','score','home'])$(id).setAttribute('data-release','3.2');
   if(fx.stable){const checkbox=$('shake');if(checkbox){checkbox.checked=false;checkbox.disabled=true}}
   if(port.timing)port.timing('menu');
   window.addEventListener('blur',()=>{clearInputSources();driveControls.clear()});
   document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInputSources();driveControls.clear();keys.clear();edges.clear()}});
   // Release GPU allocations when the whole frame is retired, never during an in-page switch.
   window.addEventListener('pagehide',e=>{if(!e.persisted){
     remove();composer.dispose?.();renderer.dispose?.();renderer.forceContextLoss?.();
     sound.ctx?.close?.().catch(()=>{});
   }},{once:true});
 }
 return {frame,boot,lens,size,metrics,manual,prep,undock(){document.documentElement.classList.remove('dock31');resize()},get lean(){return stage>0},get smart(){return auto}};
}
