// The garage, accessibility options and history never leave the player's device.
function riderPit(el){
 const cat=riderCatalog(),storeKey='rider.peak.v3',modes=['经典','超频','进阶 2.0','巅峰 3.0'];
 const seeds=[[1,4,3,1,3,0],[3,2,0,2,0,2],[0,1,2,0,2,1]];
 const clean=i=>Number.isSafeInteger(i)&&i>=0&&i<100000000?i:0;
 const stats=['speed','damage','hits','perfect','evades','blocks','breaks','boosts','second','chain','slam'];
 const safeRound=r=>{
   if(!r||!Array.isArray(r.sides)||![2,4].includes(r.sides.length)||!r.sides.every(x=>x&&Number.isInteger(x.id)&&cat.skills[x.id])||![0,1].includes(r.seat)||![-1,0,1].includes(r.winner))throw Error('记录格式有误');
   return {when:Number.isSafeInteger(r.when)&&r.when>0&&r.when<1e14?r.when:Date.now(),net:!!r.net,seat:r.seat,winner:r.winner,drive:modes[r.drive]?+r.drive:0,mode:['duel','squad','hp','ring'].includes(r.mode)?r.mode:'duel',
     sides:r.sides.map(x=>({id:x.id,...Object.fromEntries(stats.map(k=>[k,clean(x[k])]))}))};
 };
 function read(x){
   if(x?.version!==3||!Array.isArray(x.slots)||x.slots.length!==3||!x.slots.every(a=>cat.cost(a)<=100)||!Array.isArray(x.rounds))throw Error('请选择 3.0 的存档');
   return {version:3,active:[0,1,2].includes(x.active)?x.active:0,slots:x.slots.map(cat.kit),rounds:x.rounds.slice(-1500).map(safeRound),
    level:cat.levels[x.level]?Number(x.level):2,style:cat.styles[x.style]?Number(x.style):0,
    fx:{stats:x.fx?.stats===true,compact:x.fx?.compact===true,stable:x.fx?.stable===true,alpha:[.76,.86,.96,1].includes(x.fx?.alpha)?x.fx.alpha:.96,scale:[.85,1,1.1].includes(x.fx?.scale)?x.fx.scale:1,fov:x.fx?.fov!==false,shake:x.fx?.shake!==false,blur:x.fx?.blur!==false,trails:x.fx?.trails!==false,auto:x.fx?.auto!==false}};
 }
 const initial=()=>read({version:3,slots:seeds,rounds:[]});
 let db=initial(),limited=false;
 try{const saved=localStorage.getItem(storeKey);if(saved)db=read(JSON.parse(saved))}catch{limited=true}
 const modal=el('pit'),body=el('pitBody'),tip=el('pitTip'),option=(v,t)=>new Option(t,v);
 let callback=null,last=null,chosen=0,sample=0,work=[],draft31=[];
 function save(){
   try{localStorage.setItem(storeKey,JSON.stringify(db));limited=false}catch{limited=true}
   el('kitName').textContent='方案 '+(db.active+1)+'　·　'+cat.cost(db.slots[db.active])+' / 100';
   el('count3').textContent=db.rounds.length+' 局';
   if(limited)tip.textContent='本机存储受限，请导出备份。';
 }
 const select=(node,labels,i)=>{node.replaceChildren(...labels.map((l,j)=>option(j,l)));node.value=i};
 select(el('cpuLevel'),cat.levels,db.level);select(el('cpuStyle'),cat.styles.map(l=>l+'型'),db.style);
 for(const [id,k] of [['cpuLevel','level'],['cpuStyle','style']])el(id).onchange=()=>{db[k]=+el(id).value;save()};
 function show(title){
   el('pitTitle').textContent=title;tip.textContent=limited?'本机存储受限，请导出备份。':'';
   if(!modal.open)modal.showModal();
   body.scrollTop=0;
 }
 modal.onclose=()=>{callback=null;el('play').querySelector('iframe')?.focus()};
 function garage(fn){
   callback=fn;chosen=db.active;draft31=db.slots.map(s=>s.slice());work=draft31[chosen];paint();show('改装车库');
 }
 function paint(){
   body.innerHTML='<div class="presets"></div><div class="budget"><span>改装预算</span><strong id="credits"></strong></div><progress id="points" max="100"></progress><div class="parts"></div><div class="fit"><button id="stock">恢复原厂</button><button id="fit">保存并装配</button></div><p class="fine">方案适用于所选战车。房主关闭改装后双方使用原厂部件。基础车型的各款涂装共用同一被动。</p><div class="skillRow"><select aria-label="查看战车技能" id="skillCar"></select><strong id="perkName"></strong></div><p id="perk"></p>';
   select(el('skillCar'),cat.skills.map(s=>s[0]),sample);
   el('skillCar').onchange=()=>{sample=+el('skillCar').value;el('perkName').textContent=cat.skills[sample][1];el('perk').textContent=cat.skills[sample][2]};
   el('skillCar').onchange();
   db.slots.forEach((a,i)=>{
     const bt=document.createElement('button');bt.id='preset'+i;bt.textContent='方案 '+(i+1)+(db.active===i?' · 已装配':'');bt.setAttribute('aria-pressed',i===chosen);
     bt.onclick=()=>{chosen=i;work=draft31[i];paint()};body.querySelector('.presets').append(bt);
   });
   const stats31=a=>{
     const [e,b,t,r,n,k]=a;
     return [
       ['极速修正', (e===1?1.15:e===2?.95:e===3?1.05:e===4?.95:1)*(n===3?.97:1)],
       ['加速修正',(e===1?.92:e===2?1.25:e===3?1.1:1)*(r===1?1.1:r===2?.88:1)],
       ['转向修正',(e===3?.9:1)*(b===1?.95:1)*(t===1?.96:t===3?1.15:1)*(r===1?1.07:r===3?.9:1)*(k===3?1.04:1)],
       ['抓地修正',t===1?1.3:t===2?.88:t===3?.92:1],
       ['氮气容量',n===1?1.25:n===2?.9:1],
       ['回氮速度',n===1?.85:n===2?1.45:1]
     ];
   };
   const summary=document.createElement('section');summary.id='Delta31';
   body.querySelector('.parts').after(summary);
   function compare(n){
     const before=stats31(db.slots[db.active]),now=stats31(work);
     summary.innerHTML='<div class="budget"><b>整车参数</b><span>已装配　→　当前草稿</span></div>'+now.map(([name,f],j)=>{
       const x=Math.round(before[j][1]*100),y=Math.round(f*100);
       return '<div class="stat31"><span>'+name+'</span><i style="--pct:'+Math.min(100,y*.66)+'%;--was:'+Math.min(100,x*.66)+'%"></i><small>'+x+' → <b data-better="'+Math.sign(y-x)+'">'+y+(j===4?'':'%')+'</b></small></div>';
     }).join('')+'<p>原厂修正为 100%。受击、反击等条件效果请看部件说明。</p><b>'+(n>100?'超预算 '+(n-100)+' 点':'可用 '+(100-n)+' 点')+'</b>';
   }
   function calc(){
     const n=cat.cost(work);compare(n);el('points').value=n;el('credits').textContent=n+' / 100';el('fit').disabled=n>100;
     el('credits').style.color=n>100?'#ff907a':'#92efdc';tip.textContent=n>100?'预算超出 '+(n-100)+' 点，请替换部件。':'';
   }
   cat.parts.forEach(([label,...options],i)=>{
     const row=document.createElement('label');
     row.innerHTML='<span>'+label+'</span><select id="mod'+i+'"></select><small></small>';
     const node=row.querySelector('select');select(node,options.map(([n,c])=>n+'　'+c+' 点'),work[i]);
     node.onchange=()=>{work[i]=+node.value;row.querySelector('small').textContent=options[work[i]][2];calc()};
     node.onchange();body.querySelector('.parts').append(row);
   });
   el('stock').onclick=()=>{work=draft31[chosen]=cat.stock();paint()};
   el('fit').onclick=()=>{
     if(cat.cost(work)>100)return;
     db.slots[chosen]=work.slice();db.active=chosen;save();callback?.(work.slice());modal.close();
   };
 }
 function options(){
   body.innerHTML='<p class="fine">这些选项只改变本机画面。画质可在大厅单独选择。</p>';
   for(const [k,n] of Object.entries({stable:'稳定镜头 · 关闭动态视野、震屏、模糊和残影',compact:'精简战斗仪表',stats:'性能信息 · F8 显示或收起',fov:'动态视野',shake:'碰撞震屏',blur:'二段超频动态模糊',trails:'高速车身残影',auto:'低帧率自动减少粒子'})){
     const row=document.createElement('label');row.className='switch';row.textContent=n;
     const node=document.createElement('input');node.type='checkbox';node.id='fx31_'+k;node.checked=db.fx[k];node.onchange=()=>{db.fx[k]=node.checked;save();syncFx31()};row.append(node);body.append(row);
   }
   function syncFx31(){for(const id of ['shake','blur','fov','trails']){
     const node=el('fx31_'+id);node.disabled=db.fx.stable;node.checked=!db.fx.stable&&db.fx[id];
   }}
   syncFx31();
   for(const [id,title,values] of [['scale','技能仪表大小',[.85,1,1.1]],['alpha','技能仪表不透明度',[.76,.86,.96,1]]]){
     const l=document.createElement('label');l.className='switch';l.textContent=title;
     const s=document.createElement('select');s.id='fx31_'+id;
     for(const v of values)s.add(new Option(Math.round(v*100)+'%',v));s.value=db.fx[id];
     s.onchange=()=>{db.fx[id]=Number(s.value);save()};l.append(s);body.append(l);
   }
   body.insertAdjacentHTML('beforeend','<p class="fine">巅峰模式在战意满 100 后可二段超频。完美漂移 +10，极限闪避或精准格挡 +20，高速撞击 +10，破甲或反击 +15。先满氮双击 K，再在极限超频中按一次 K。</p>');
   show('画面与操作');
 }
 function profile(){
   const all=db.rounds,n=all.length,me=r=>r.sides[r.seat];
   let wins=0,best=0,run=0,peak=0,chain=0,damage=0;const freq=cat.skills.map(()=>0);
   for(const r of all){
     if(r.winner===r.seat){wins++;run++;best=Math.max(best,run)}else run=0;
     const x=me(r);peak=Math.max(peak,x.speed);chain=Math.max(chain,x.chain);damage+=x.damage;freq[x.id]++;
   }
   const total=k=>all.reduce((x,r)=>x+me(r)[k],0);
   body.innerHTML='<div class="records"></div><h3>最近对局</h3><div id="matches"></div><div class="fit"><button id="backup">导出存档</button><button id="restore">导入存档</button><input hidden type="file" id="localSave" accept=".json,application/json"></div><p class="fine">本机保存最多 1500 局，训练和演示不计入。存档含改装、设置和战绩，不含游戏文件或邀请。D 盘与网页可通过导入导出迁移。</p>';
   for(const [k,v] of Object.entries({'对局':n,'胜率':n?Math.round(wins*100/n)+'%':'—','最高连胜':best,'极速 km/h':peak,'总伤害':damage,'最高连击':chain,'完美漂移':total('perfect'),'精准格挡':total('blocks'),'极限闪避':total('evades'),'破甲':total('breaks'),'二段超频':total('second'),'常用战车':n?cat.skills[freq.indexOf(Math.max(...freq))][0]:'—'})){
     const a=document.createElement('div');a.innerHTML='<small>'+k+'</small><strong>'+v+'</strong>';body.querySelector('.records').append(a);
   }
   if(!n)el('matches').textContent='完成一局正式比赛后，这里会出现双方数据。';
   for(const r of all.slice(-15).reverse()){
     const row=document.createElement('details'),a=document.createElement('summary');
     a.textContent=(r.winner<0?'平局':r.winner===r.seat?'胜利':'落败')+'　'+(r.net?'联机':'单人')+' · '+modes[r.drive]+'　'+cat.skills[me(r).id][0]+'　'+new Date(r.when).toLocaleDateString();row.append(a);
     r.sides.forEach((s,i)=>{const p=document.createElement('p');p.textContent=(i===r.seat?'你 · ':'')+cat.skills[s.id][0]+'　伤害 '+s.damage+'　极速 '+s.speed+'　命中 '+s.hits+'　连击 '+s.chain+'　漂移 '+s.perfect+'　格挡 '+s.blocks+'　破甲 '+s.breaks+'　超频 '+s.boosts;p.className='fine';row.append(p)});
     el('matches').append(row);
   }
   el('backup').onclick=()=>{
     const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));a.download='骑刃王3.0-车手存档.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
   };
   el('restore').onclick=()=>el('localSave').click();
   el('localSave').onchange=async e=>{
     const f=e.target.files[0];if(!f)return;
     try{
       if(f.size>3600000)throw Error();
       const imported=read(JSON.parse(await f.text()));
       if(!confirm('用存档中的三套改装和 '+imported.rounds.length+' 局记录覆盖当前车手档案？'))return;
       db=imported;el('cpuLevel').value=db.level;el('cpuStyle').value=db.style;save();profile();if(!limited)tip.textContent='已导入车手档案。';
     }catch{tip.textContent='无法读取这份 3.0 存档，原档案未改动。'}
   };
   show('车手档案');
 }
 el('pitClose').onclick=()=>modal.close();el('garageBtn').onclick=()=>garage();el('profile').onclick=profile;el('fxBtn').onclick=options;
 save();
 return {garage,profile,setup:()=>({level:db.level,style:db.style,kit:db.slots[db.active].slice()}),fx:()=>({...db.fx}),
   record(r){try{last=safeRound(r);db.rounds.push(last);if(db.rounds.length>1500)db.rounds.shift();save()}catch(e){console.warn('未保存本局记录',e)}}
 };
}
