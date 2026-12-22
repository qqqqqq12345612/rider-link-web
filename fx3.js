// UI effects are sampled in render time only. World anchors use the current camera.
function riderFX(cat,opt){
 let blank=true, panel,ctx,canvas,tip,charge,brace,armors,fill,old,acc=0,frames=0,lean=false,noise=35;
 const rand=()=>((noise=(Math.imul(noise,1664525)+1013904223)>>>0)/4294967296);
 const marks=new WeakMap(),bits=[],rings=[],skids=[];
 const make=(tag,id,root)=>{const e=document.createElement(tag);e.id=id;root.appendChild(e);return e};
 function setup(){
  const css=make('style','peakCSS',document.head);
  css.textContent=`
   #peakView{position:absolute;z-index:2;inset:0;width:100%;height:100%;pointer-events:none}
   #peakHUD{position:absolute;top:46%;right:4.9%;z-index:3;transform:translateY(-25%);width:clamp(170px,16vw,254px);font:600 clamp(11px,.92vw,16px)/1.55 "Microsoft YaHei",sans-serif;color:#f3f7ff;background:linear-gradient(100deg,#081323f5,#0c1829a6);padding:9px 12px;border-left:2px solid #ffb455;box-shadow:0 8px 30px #02081b24;border-radius:1px 9px 9px 1px;letter-spacing:.025em;pointer-events:none}
   #peakHUD div{display:flex;justify-content:space-between;align-items:center;gap:5px}
   #peakHUD b{color:#ffce83}#peakHUD small{font-size:.91em;color:#9be5da}
   #peakHUD em{font-style:normal;flex:1;font-size:.92em;border-top:3px solid var(--zone);padding-top:3px;color:var(--zone);text-align:center}
   #peakHUD section{margin:4px 0 9px;height:6px;background:#728ea54d;overflow:hidden;transform:skewX(-18deg)}
   #peakHUD section i{display:block;height:100%;background:linear-gradient(100deg,#ffa646,#fff2aa);transform-origin:left}
   #peakHUD button{flex:1;padding:5px 0;font:inherit;font-size:.95em;pointer-events:auto;border:1px solid #7abfd280;background:#0c1c32cc;color:#c8edff;border-radius:5px;touch-action:none}
   #peakHUD button[data-lit=yes]{background:#8a5323;color:#ffe3a0}
   #peakTip{min-height:1.6em;color:#ffde96;margin:3px 0 4px;white-space:nowrap;text-align:center}
   #peakHUD[hidden],#peakView[hidden]{display:none!important}
   @media(max-height:600px),(max-width:800px){#peakHUD{padding:5px 7px;width:148px;font-size:10px;right:2%;top:43%}#peakHUD section{margin:2px 0 4px}#peakHUD button{padding:3px 0}}
   @media(max-height:470px){#peakHUD{transform:scale(.85) translateY(-50%);transform-origin:top right;top:45%}#peakHUD em{display:none}}
  `;
  panel=make('aside','peakHUD',$('hud'));
  panel.innerHTML='<div><b></b><small></small></div><section><i></i></section><div><em></em><em></em><em></em><em></em></div><p id="peakTip"></p><div><button type="button"></button><button type="button"></button></div>';
  [charge,brace]=panel.querySelectorAll('button');tip=$('peakTip');armors=[...panel.querySelectorAll('em')];fill=panel.querySelector('i');
  [charge,brace].forEach((node,i)=>{
    const k=i?'Digit3':'Digit2';
    node.onpointerdown=e=>{e.preventDefault();node.setPointerCapture(e.pointerId);down(k,'peak'+e.pointerId,e.timeStamp)};
    node.onpointerup=node.onlostpointercapture=node.onpointercancel=e=>upKey(k,'peak'+e.pointerId,e.type!=='pointerup');
    node.oncontextmenu=()=>false;
  });
  canvas=make('canvas','peakView',$('hud'));ctx=canvas.getContext('2d');
 }
 function draw(dt,me){
   const w=innerWidth,h=innerHeight;
   if(blank&&!bits.length&&!rings.length&&!skids.length&&!cars.some(c=>{const z=summit.of(c);return z.hit||z.pulse||z.charge||z.armed||z.guard||z.heat||z.rage||z.second||c.skid||z.broken.some(Boolean)||turbo.tech.body(c).brake}))return;
   blank=false;
   const scale=Math.min(1,1600/w);if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)}
   ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,w,h);
   const dot=p=>{const q=p.clone().project(camera);return q.z>1||q.z< -1?null:[(1+q.x)*w*.5,(1-q.y)*h*.5]};
   const time=performance.now()/1000;
   const cut=lean||opt.low||window.opt31?.lean;
   let shake=0;
   for(const c of cars){
     if(c.out||c.dead)continue;
     const z=summit.of(c),m=marks.get(c)||{hit:0,pulse:0,t:0};
     marks.set(c,m);
     const at=c.p.clone();at.y+=.85;
     if(z.pulse>m.pulse||z.hit>m.hit){
       if(c===me&&z.hit>m.hit&&opt.shake)shake=3;
       const tint=z.pulse>m.pulse?(z.tone==='ice'?'#5ce8ff':'#ff6734'):'#ffca68';
       rings.push({p:at,t:time,tint});
       const axis=side(c.a),f=front(c.a);
       for(let j=0;j<(cut?6:22);j++){
         const v=axis.clone().multiplyScalar((j%2?1:-1)*(3+rand()*11)).addScaledVector(f,rand()*6-3);
         v.y=2+rand()*6;bits.push({p:at,v,t:time,tint});
       }
     }
     m.pulse=z.pulse;m.hit=z.hit;
     if(time-m.t>.038){
       m.t=time;
       if(!cut&&(c.skid||turbo.tech.body(c).brake)&&c.speed>8){
         for(const s of [-1,1]){
           const p=c.p.clone().addScaledVector(side(c.a),s*1.6).addScaledVector(front(c.a),-1.4);
           p.y+=.08;skids.push({p,end:p.clone().addScaledVector(c.v,-.055),t:time});
           bits.push({p,v:V(rand()*4-2,rand()*3,rand()*4-2),t:time,tint:'#ffc062'});
         }
       }
       if(!cut&&(z.heat||z.broken.some(Boolean))){bits.push({p:at.clone().addScaledVector(front(c.a),-2),v:V(rand()*2,4,rand()*2),t:time,tint:z.heat?'#ff4e29':'#ffbd59'})}
     }
     if(z.charge||z.guard||z.armed||z.second||z.rage){
       const q=dot(at.clone().addScaledVector(front(c.a),2.6));
       if(q){
         const color=z.guard?'#62e7ff':z.second?'#ff5635':'#ffc55d',r=Math.min(w*.14,h*2.2/Math.max(3,camera.position.distanceTo(at)));
         const g=ctx.createRadialGradient(...q,0,...q,r);g.addColorStop(0,color+'77');g.addColorStop(1,color+'00');ctx.fillStyle=g;ctx.fillRect(q[0]-r,q[1]-r,r*2,r*2);
         ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(...q,r*.8,r*.24,0,0,Math.PI*2*(z.charge?z.charge/180:1));ctx.stroke();
       }
     }
   }
   function line(a,b,color,n){
     if(!a||!b)return;ctx.strokeStyle=color;ctx.lineWidth=n;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();
   }
   for(const [arr,life] of [[skids,1.15],[bits,.4],[rings,.32]]){
     while(arr.length&&(time-arr[0].t>life||arr.length>180))arr.shift();
     for(const b of arr){
       const t=time-b.t,f=t/life;ctx.globalAlpha=Math.max(0,1-f);
       if(arr===skids)line(dot(b.p),dot(b.end),'#140f1b88',3.8);
       else if(arr===bits){
         const p=b.p.clone().addScaledVector(b.v,t);p.y-=19*t*t;
         line(dot(p),dot(p.clone().addScaledVector(b.v,-.026)),b.tint,1.7);
       }else{
         ctx.strokeStyle=b.tint;ctx.lineWidth=3*(1-f)+.5;ctx.beginPath();
         for(let j=0;j<=40;j++){
           const a=j*Math.PI/20,q=dot(b.p.clone().addScaledVector(front(a),1+6*f+rand()*.19));
           if(q)ctx.lineTo(...q);
         }ctx.stroke();
       }
     }
   }
   ctx.globalAlpha=1;
   if(shake&&opt.shake&&renderer.domElement.animate)renderer.domElement.animate([{transform:'translate(3px,-2px)'},{transform:'translate(-2px,1px)'},{transform:'none'}],{duration:104});
   const drift=summit.of(me).second&&opt.blur!==false;
   blank=!bits.length&&!skids.length&&!rings.length&&!drift&&!cars.some(c=>{const z=summit.of(c);return z.guard||z.armed||z.charge||z.second||z.rage});
   canvas.style.boxShadow=drift?'inset 0 0 8vw #fb472955':'';
   // The GPU handles radial blur, avoiding a full WebGL-to-2D copy.
 }
 function textTo(n,t){if(n.textContent!==t)n.textContent=t}
 return dt=>{
   const show=summit.active()&&state==='fight'&&!cin&&showHUD&&!paused&&cars[localSeat()];
   if(!show){if(panel)panel.hidden=canvas.hidden=true;return}
   if(!panel)setup();panel.hidden=canvas.hidden=false;
   const c=cars[localSeat()],z=summit.of(c),s=turbo.data(c);
   if(old!==c){old=c;skids.length=bits.length=rings.length=0}
   if(opt.auto){frames++;acc+=dt;if(acc>1.8){if(frames/acc<45)lean=true;if(frames/acc>57)lean=false;frames=0;acc=0}}
   textTo(panel.querySelector('b'),cat.skills[z.id][1]);textTo(panel.querySelector('small'),'战意 '+Math.floor(z.power));
   fill.style.transform='scaleX('+z.power/100+')';
   armors.forEach((n,i)=>{
     if(n.dataset.damage!==(z.armor[i]<99.99?'yes':'no'))n.dataset.damage=z.armor[i]<99.99?'yes':'no';
     n.style.setProperty('--zone',z.broken[i]?'#ff7764':z.armor[i]<55?'#ffc15c':'#8ce2cf');
     textTo(n,['前','左','右','后'][i]+(z.broken[i]?'破':Math.ceil(z.armor[i])));
   });
   const keys=summit.buttons;
   textTo(tip,z.second?'二段超频 · '+(s.limit/120).toFixed(1)+'s':z.charge?'蓄力 '+Math.floor(z.charge/1.8)+'% · 松开出击':z.heat?'过热 '+(z.heat/120).toFixed(1)+'s':z.show?z.ev:z.power>=100?(s.limit?'再按 K · 启动二段':'战意已满 · 超频后按 K'):z.chain>1?z.chain+' 连击':'');
   textTo(charge,keys[0]+' '+(z.charge?'释放':z.smashCD?(z.smashCD/120).toFixed(1)+'s':'蓄力'));
   textTo(brace,keys[1]+' '+(z.guard?'迎击':z.guardCD?(z.guardCD/120).toFixed(1)+'s':'格挡'));
   const a=z.charge||z.armed?'yes':'no',b=z.guard?'yes':'no';if(charge.dataset.lit!==a)charge.dataset.lit=a;if(brace.dataset.lit!==b)brace.dataset.lit=b;
   draw(dt,c);
 };
}
