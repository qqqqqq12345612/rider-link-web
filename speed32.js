// Hooks for r10. Keep gameplay, deterministic inputs, collisions and its match clock intact.
function tuneEngine32(html){
 function patch(a,b){
   const i=html.indexOf(a);
   if(i<0||html.indexOf(a,i+1)>=0)throw Error('3.2 适配失败 '+a.slice(0,55));
   html=html.slice(0,i)+b+html.slice(i+a.length);
 }
 const inject=(a,b)=>patch(a,b+a);
 inject('const graphicsKey=', 'const ride32=window.ride32=('+installRide32.toString()+')();\n');
 // Submit only the visible graph. compileAsync normally includes every hidden mesh
 // (including vehicles in the workshop and separate cinema sets).
 patch('await renderer.compileAsync(scene, camera);','await ride32.compile();');
 patch('  update(0);\n  draw(0.01);\n  requireGraphics();',
 '  ride32.mark("models");update(0);ride32.mark("pose");await ride32.prime();ride32.mark("shaders");draw(0.01);ride32.mark("draw");requireGraphics();');
 patch('optics31.boot();window.ready = 1;', 'optics31.boot();ride32.boot();window.ready = 1;');
 patch("for(const t of [.76,5.68,9.06])","for(const t of (initialMode==='practice'||parent.riderPort.send?[]:[.76,5.68,9.06]))");
 patch('for(let k=0;k<5;k++){\n      drawRadar();','for(let k=0;k<2;k++){\n      drawRadar();');
 // Keep the first real impact and ult draws behind the loading cover.
 patch('timer=setTimeout(r,6000)','timer=setTimeout(r,parent.riderPort.send?2400:1150)');
 patch('await warmBattle(onlineKits);await warmPresentation();',
   'ride32.mark("core");await warmBattle(onlineKits);ride32.mark("warm");await warmPresentation();');
 patch("const id=++token;\n    job={locked:false,onCancel};","const id=++token;ride32.mark('queue');\n    job={locked:false,onCancel};");
 patch("job=null;mask(false);next();","job=null;mask(false);ride32.mark('play');next();");
 patch("const ok=()=>id===token&&!stopForGraphics();","const ok=()=>id===token&&!stopForGraphics();");
 // Prioritise small, shared game packs after the user settles on a vehicle.
 inject('  function needCars(ids,next,onCancel){',
 "  function ahead32(){if(parent.riderPort.dock||!parent.riderPort.local||job||warmed||state!=='home')return;const ok=()=>!job&&!warmed&&state==='home'&&!document.hidden; (async()=>{for(const id of ['kit0','fire','wings','sfx','lift']){if(!ok())return;await get(id);await new Promise(r=>setTimeout(r,60))}})().catch(()=>{});}\n");
 patch('return {preview:bodies,startup,background,','return {ahead32,preview:bodies,startup,background,');
 patch('if(renderer.info.render.calls>0)trialPerf.drawn(now);','ride32.record(now);if(renderer.info.render.calls>0)trialPerf.drawn(now);');
 patch('    update(dt);\n    draw(dt);','    ride32.begin();update(dt);ride32.draw();draw(dt);');

 patch('DPR=optics31.size(graphicsTarget());','DPR=ride32.detailScale(optics31.size(graphicsTarget()));');
 patch('Math.abs(optics31.size(graphicsTarget())-DPR)','Math.abs(ride32.detailScale(optics31.size(graphicsTarget()))-DPR)');
 patch('liveCrowd.lens();optics31.frame(dt);','ride32.tick();liveCrowd.lens();optics31.frame(dt);');
 patch('if(actors.visible&&quality>0&&(!mobileRender||quality>=2)){','if(actors.visible&&quality>0&&!optics31.lean&&(!mobileRender||quality>=2)){');
 patch('  m.mantle.update(c,dt);','  ride32.car(m,c);m.mantle.update(c,dt);');
 // Preserve particle simulation and RNG. Limit only decorative instance writes.
 inject('    o3.position.copy(a.p);', '    if(count>=(parent.riderPort.fx.low?96:optics31.lean?176:quality===0?320:800))continue;\n');
 patch('    let r = a.r * sqrt(f);','    let r = a.r * sqrt(f)*min(1,camera.position.distanceToSquared(a.p)*.084);');
 patch('const streamer=i%5===1;', 'const streamer=i%5===1;');
 patch('a.stream?5.68:a.metal?4.28:2.65','a.stream?4.8:a.metal?3.86:2.54');
 patch('shade.material.opacity=.68/(1+.36*air);','shade.material.opacity=.72/(1+.58*air);');
 patch('    veil.opacity=.31-cinematic*.17;', '    veil.opacity=(optics31.lean?.16:.245)-cinematic*.105;');
 patch('    for(const {m,base,s} of haze){','    if(!optics31.lean||ride32.sample()%3===0)for(const {m,base,s} of haze){');
 patch('  const track=dish(0,R,0,cutForLifts(sand(),2),mobileRender?80:112,mobileRender?192:256);','  const track=dish(0,R,0,cutForLifts(sand(),2),mobileRender?80:quality===0?96:112,mobileRender?192:quality===0?224:256);');
 patch('dish(0,radius,0,trackPaint(),mobileRender?112:160,mobileRender?240:384);','dish(0,radius,0,trackPaint(),mobileRender?112:quality===0?124:160,mobileRender?240:quality===0?288:384);');
 patch('dust.material.opacity=.62*(1-q);','dust.material.opacity=.46*(1-q);');
 patch('shade.material.opacity=.71*clamp(h);','shade.material.opacity=.79*clamp(h);');
 patch('w?1.2+2.9*pulse:1.97','w?1.18+2.45*pulse:1.75');
 patch('const oldest=cache.keys().next().value,prior=cache.get(oldest)', 'const oldest=cache.keys().next().value,prior=cache.get(oldest)');

 // Scene materials and mesh density. The height functions and all hit volumes are untouched.
 patch('const n=mobileRender?224:320,m=mobileRender?90:144;','const n=mobileRender?224:quality===0?256:320,m=mobileRender?90:quality===0?112:144;');
 patch('roughnessFactor=clamp(roughnessFactor+.05+forgeSteel*.18,.20,.76);','roughnessFactor=clamp(roughnessFactor+.085+forgeSteel*.19,.265,.80);');
 patch('gilded.emissiveIntensity=.46;','gilded.emissiveIntensity=.39;');
 patch('std(0xffffff,.19,.35,{map:tex(c),envMapIntensity:.79})','std(0xffffff,.17,.44,{map:tex(c),envMapIntensity:.675})');
 patch('normalScale:new T.Vector2(.26,.32),roughnessMap:rough,envMapIntensity:1.07','normalScale:new T.Vector2(.24,.29),roughnessMap:rough,envMapIntensity:.92');
 patch('std(0xffffff,.018,.89,{map:tex(c)})','std(0xfff9f3,.018,.87,{map:tex(c),envMapIntensity:.88})');
 patch('bumpMap:micro,bumpScale:.081,envMapIntensity:.18','bumpMap:micro,bumpScale:.074,envMapIntensity:.155');
 patch('const surface=std(0xffffff,.32,.61,{map:tex(c),envMapIntensity:.58});','const surface=std(0xffffff,.30,.655,{map:tex(c),envMapIntensity:.52});');
 patch('const top=cutForLifts(std(0xffffff,.39,.545,{map}));','const top=cutForLifts(std(0xffffff,.35,.596,{map,envMapIntensity:.9}));');
 patch('for(let i=1;i<=9;i++)stroke(r+i*size*.099,roll(.023,.059),i%3?\'#56341727\':\'#fff4a446\');',
 'for(let i=1;i<=9;i++){const width=roll(.031,.066);if(i%2||r<9)stroke(r+i*size*.099,width,i%3?"#56341720":"#fff4a436")}');
 patch('const face=std(0xffffff,.04,.82,{map:tex(c),envMapIntensity:.57});','const face=std(0xffffff,.04,.84,{map:tex(c),envMapIntensity:.53});');
 patch('const m=std(0xffffff,.05,.68,{map:tex(c),side:T.DoubleSide,envMapIntensity:.5});','const m=std(0xffffff,.05,.74,{map:tex(c),side:T.DoubleSide,envMapIntensity:.46});');
 return html;
}
function installRide32(){
 const port=parent.riderPort,fx=port.fx||{},now=()=>performance.now();
 const marks=Object.create(null);
 function mark(k){marks[k]=Math.round(now());port.timing?.(k)}
 let trailSample;
 function compile(){
   // Warm the two light effects and the contact shadow used on the first hit.
   // They are hidden while the launch screen is being drawn.
   const touch=[];
   scene.traverse(o=>{
     const m=o.material;
     if(m?.isShaderMaterial&&/^varying vec2 (?:local;varying float lens;|st;varying vec2 arena;)/.test(m.vertexShader))touch.push(o);
     else if(m?.isMeshBasicMaterial&&m.map&&m.color?.getHex()===0x090510)touch.push(o)
   });
   // The boost trail is created on demand. Compile its program without attaching
   // a mesh to the scene or changing the vehicle or the simulation clock.
   if(port.send||port.ruleset){
     if(!trailSample)trailSample=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
     touch.push(trailSample)
   }
   const visible={traverseVisible(){},traverse(cb){scene.traverseVisible(cb);touch.forEach(cb)}};
   return renderer.compileAsync(visible,camera,scene)
 }
 async function prime(){
   scene.updateMatrixWorld();
   const target=renderer.getRenderTarget();
   try{renderer.setRenderTarget(composer.readBuffer);await compile()}
   finally{renderer.setRenderTarget(target)}
 }
 // Per-frame data stays in this frame. No telemetry leaves the device.
 const frames=new Float32Array(480),work=new Float32Array(480),renders=new Float32Array(480);
 let cursor=0,used=0,beg=0,sim=0,prior=0,last=0,panel,shown=!!fx.stats,firstKey=0,latency=0;
 const wheelGeo=new WeakSet(),lod=new WeakMap(),rigs=new Set();
 let farCount=0,shadows=0,frameId=0;
 const onFrame=()=>state==='fight'&&!paused&&!cin&&!arrival;
 function info(){
   const sort=v=>Array.from(v.subarray(0,used)).sort((a,b)=>a-b);
   const a=sort(frames),pct=(v,p=.95)=>+(v[Math.floor(used*p)]||0).toFixed(1);
   return {fps:Math.round(used*1000/Math.max(1,a.reduce((s,t)=>s+t,0))),frames:used,p95:pct(a),p99:pct(a,.99),slow:a.filter(n=>n>50).length,sim:pct(sort(work)),submit:pct(sort(renders)),calls:renderer.info.render.calls,tri:renderer.info.render.triangles,keys:latency,far:farCount,shadows,marks:{...marks},io:port.io32?.()}
 }
 function boot(){
   panel=document.createElement('div');panel.id='speed32';panel.hidden=!shown;
   panel.style.cssText='position:fixed;z-index:77;top:24%;left:1.35%;max-width:46vw;pointer-events:none;background:#071726dd;color:#aaf9e4;padding:7px 11px;border-left:2px solid #67e4c1;border-radius:4px;white-space:pre-line;font:600 clamp(10px,.87vw,14px)/1.55 Consolas,"Microsoft YaHei",sans-serif';
   document.body.append(panel);
   addEventListener('keydown',e=>{
     if(e.code==='F8'&&!e.repeat){e.preventDefault();panel.hidden=!(shown=!shown);last=0}
     if((shown||watching)&&onFrame()&&!e.repeat&&/^(Key[WASDKJUE]|Digit[23]|Arrow)/.test(e.code)&&!firstKey)firstKey=now()
   },true);
   document.addEventListener('visibilitychange',()=>{prior=firstKey=0});
   setTimeout(()=>platformLoader?.ahead32(),320);
   mark('ready');
 }
 let watching=false;
 function begin(){if(shown||watching)beg=now()}
 function draw(){if(shown||watching)sim=now()}
 function record(t){
   if(!shown&&!watching){prior=0;return}
   const end=now(),dt=t-prior;
   if(firstKey){latency=Math.round(end-firstKey);firstKey=0}
   if(prior&&dt>0&&dt<3000&&beg&&sim>=beg){
     frames[cursor]=dt;work[cursor]=sim-beg;renders[cursor]=end-sim;
     cursor=(cursor+1)%frames.length;used=Math.min(used+1,frames.length)
   }
   prior=t;
   if(shown&&end-last>=500){
     const v=info(),s=optics31.metrics(),io=v.io;
     last=end;
     const ping=port.rtt?.();
     panel.textContent=v.fps+' FPS  ·  P95 '+v.p95+' ms   '+(s.auto?'智能 '+s.stage:'手动')+'\n更新 '+v.sim+'   绘制提交 '+v.submit+' ms\n长帧 '+v.slow+' / '+v.frames+'   按键至提交 '+(v.keys||'–')+' ms\n绘制 '+v.calls+'   '+(v.tri/10000).toFixed(1)+' 万面'+(io?'\n读取 '+io.read+' MB   缓存 '+io.kept+' MB':'')+(port.send?'\n直连 '+(ping>0?Math.round(ping)+' ms':'测量中')+(port.diagnose?.().loading?'   传输中':''):'')+'\nF8 收起';
   }
 }
 // Flatten six quads into one draw per car. Keep local wheel offsets and use per-corner
 // heights on banked terrain, including steering and vault transitions.
 function footprint(m){
   if(wheelGeo.has(m.under)||m.under.children.length!==6)return;
   const pieces=m.under.children.slice(),xyz=[],uv=[],colors=[],ids=[];
   for(let i=0;i<pieces.length;i++){
     const q=pieces[i],g=q.geometry; q.updateMatrix();
     const point=new T.Vector3();
     for(let j=0;j<4;j++){
       point.fromBufferAttribute(g.attributes.position,j).applyMatrix4(q.matrix);
       xyz.push(point.x,point.y,point.z);
       uv.push(g.attributes.uv.getX(j),g.attributes.uv.getY(j));
       colors.push(1,1,1,i===0?.7:i===1?.62:.94)
     }
     for(const ix of g.index.array)ids.push(ix+i*4);
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3).setUsage(T.DynamicDrawUsage));
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   geo.setAttribute('color',new T.Float32BufferAttribute(colors,4));geo.setIndex(ids);
   const material=pieces[0].material.clone();material.vertexColors=true;material.opacity=1;
   const cast=new T.Mesh(geo,material);cast.frustumCulled=false;cast.name='Contact 3.2';
   for(const o of pieces){m.under.remove(o);o.geometry.dispose();o.material.dispose()}
   m.under.add(cast);wheelGeo.add(m.under);shadows++;
   const small=[];
   m.root.traverse(o=>{
     if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||!o.visible||o.material?.transparent||!o.geometry?.attributes?.position||o.geometry.attributes.position.count>3200)return;
     if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();
     if(o.geometry.boundingSphere.radius<.24)small.push(o)
   });
   lod.set(m,{geo,small,little:false,bank:false});rigs.add(m);
 }
 const q32=new T.Vector3(),normal32=new T.Vector3();
 function car(m,c){
   footprint(m);
   const r=lod.get(m);if(!r)return;
   if(m.under.visible){
     const bank=isBanked()&&racing()&&!arrival&&!gantry.presenting;
     if(bank||r.bank){
       const pos=r.geo.attributes.position,p=m.root.position;
       normal32.set(0,1,0).applyQuaternion(m.root.quaternion);
       for(let i=0;i<pos.count;i++){
         let y=.026;
         if(bank){
           q32.set(pos.getX(i),0,pos.getZ(i)).applyQuaternion(m.root.quaternion);
           const v=trackHeight(p.x+q32.x,p.z+q32.z)-p.y-q32.y;
           y=.04+Math.max(-.44,Math.min(.44,v/Math.max(.64,normal32.y)));
         }
         pos.setY(i,y)
       }
       pos.needsUpdate=true;r.bank=bank
     }
   }
   const d=camera.position.distanceToSquared(m.root.position);
   const limit=quality>1?49:optics31.lean?24:35;
   const far=onFrame()&&c.id!==localSeat()&&d>(limit-(r.little?5:0))**2;
   if(far!==r.little){for(const o of r.small)o.visible=!far;r.little=far}
 }
 function releaseRig(m){
   const r=lod.get(m);if(r?.little){for(const o of r.small)o.visible=true;r.little=false}
   rigs.delete(m)
 }
 let lastMove=0,detail=1;
 function still(){
   const t=now();
   if(state!=='garage'||port.dock||quality<1||fx.low||optics31.lean){lastMove=t;return false}
   return garage.freeze&&t-lastMove>420;
 }
 function move(){lastMove=now()}
 for(const k of ['pointerdown','pointermove','wheel'])addEventListener(k,e=>{if(k!=='pointermove'||e.buttons)move()},{passive:true});
 function detailScale(d){
   if(detail===1||d>=1.65)return d;
   return Math.min(d*detail,1.65,Math.sqrt(4400000/W/H),pixelEdge/Math.max(W,H))
 }
 function tick(){
   const target=still()?1.18:1;
   if(detail!==target){detail=target;resize()}
   if(optics31.lean&&mirror)mirror.visible=false;
   farCount=0;
   for(const m of rigs){if(!models.includes(m))releaseRig(m);else if(lod.get(m).little)farCount++}
   frameId++;
 }
 function sample(){return frameId}
 return {compile,prime,mark,marks,boot,begin,draw,record,car,tick,detailScale,info,sample,watch(v){watching=!!v;cursor=used=prior=0},get detail(){return detail}};
}
