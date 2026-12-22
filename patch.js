function patchRider(html,read,remote=false,solo=false){
  function edit(a,b){if(html.indexOf(a)<0||html.indexOf(a)!==html.lastIndexOf(a))throw Error('无法适配 '+a);html=html.replace(a,()=>b)}
  const st=html.indexOf('async function readEmbeddedMedia(');
  const en=html.indexOf('// Progressive fallbacks',st);
  if(st<0||en<0)throw Error('媒体加载器版本不匹配');
  html=html.slice(0,st)+('function readEmbeddedMedia(p,o={}){return '+(remote?'parent.riderPort.read(p,o)':'fetch(p,o)')+'}\n')+html.slice(en);
  edit('const saved=localStorage.getItem(graphicsKey);','const saved=String(parent.riderPort.level);');
  edit('const graphicsKey=', 'const optics31=window.opt31=('+window.installFinish31.toString()+')();\nconst graphicsKey=');
  edit('DPR=graphicsTarget();','DPR=optics31.size(graphicsTarget());');
  edit('Math.abs(graphicsTarget()-DPR)','Math.abs(optics31.size(graphicsTarget())-DPR)');
  edit('window.ready = 1;', 'optics31.boot();window.ready = 1;');
  edit('liveCrowd.lens();','liveCrowd.lens();optics31.frame(dt);');
  edit('if (config.shake && hitGlow','if (config.shake && !parent.riderPort.fx.stable && hitGlow');
  edit('sin(realT * 118) * hitGlow * 0.17','sin(realT * 112) * hitGlow * 0.102');
  edit('cos(realT * 72) * hitGlow * 0.085','cos(realT * 69) * hitGlow * 0.052');
  edit('1 / shadowFPS &&','1 / (optics31.lean?Math.min(18,shadowFPS):shadowFPS) &&');
  edit('if(hit>.012){vec2 q=hit*d*.00345;', 'if(hit>.012){vec2 q=hit*d*'+(window.riderPort.fx?.stable?'0.':'0.00235')+';');
  edit('float hot=smoothstep(.64,2.1','float hot=smoothstep(.68,2.1');
  edit('vec2 p=u-.5;c*=1.-.56*dot(p,p)', 'vec2 p=u-.5;c*=1.-.47*dot(p,p)');
  edit('gameAutoQuality=level===4;', 'optics31.manual();gameAutoQuality=level===4;');
  edit('show = (id, v) => ($(id).hidden = !v),','show = (id, v) => {const el=$(id);if(el.hidden!==!v)el.hidden=!v;return !v},');
  edit('if(phoneApp&&!phoneApp.tick(now))', "if(!pvp&&!demo&&!arrival&&last&&(state==='home'||state==='garage')&&now-last<(parent.riderPort.dock?31:15)){requestAnimationFrame(animate);return;}if(phoneApp&&!phoneApp.tick(now))");
  edit('if(!wet&&venueId!==8&&venueId!==9)return;', 'if(!wet&&venueId!==8&&venueId!==9&&venueId!==2)return;');
  edit('min(42,speed*1.9)*(quality?1:.49)', 'min(36,speed*1.68)*(optics31.lean?.29:quality?.82:.40)');
  edit('p.y=.16;\n    const v=c.v.clone().multiplyScalar(-.09)', 'p.y=.16+groundY(p);\n    const v=c.v.clone().multiplyScalar(-.09)');
  edit('steelCity.light();pickLevel(config.level);displayVenue(chosenVenue);','steelCity.light();pickLevel(config.level);');
  edit('await get(\'home\');requireGraphics();endWatch();', "await get('home');requireGraphics();endWatch();parent.riderPort.timing('body');");
  edit("await bodies([selectedSlot(driverId),selectedSlot(rivals[driverId])]);", "await bodies([selectedSlot(driverId),selectedSlot(rivals[driverId])]);parent.riderPort.timing('scene');");
  edit('return {startup,background,needCars,competition,play,', 'return {preview:bodies,startup,background,needCars,competition,play,');
  html=window.tuneEngine32(html);
  const peakCode='const summit=('+window.installSummit.toString()+')(('+window.riderCatalog.toString()+')());\n';
  edit('const ARENA_KEYS=',peakCode+'const ARENA_KEYS=');
  edit('function roundRecord(winner, label) {','function roundRecord(winner, label) {summit.save(winner,label);');
  edit('function startUlt(c) {','function startUlt(c) {if(pvp&&summit.rules.ult===0)return;');
  edit('const hasLifts=()=>venueId===1','const hasLifts=()=>summit.rules.traps&&venueId===1');
  edit('const hasPylons=()=>isCrown()', 'const hasPylons=()=>summit.rules.traps&&isCrown()');
  edit("if (!carry && !film) series = blankSeries();","if (!carry && !film) series = blankSeries();summit.beforeRace();");
  edit("series.done = series.wins.some(n => n >= 2);","series.done = series.wins.some(n => n >= summit.rules.wins);");
  edit("mode === 'practice' ? 0 : DT","mode === 'practice' || pvp&&summit.infinite ? 0 : DT");
  edit("mode === 'practice'\n      ? '∞'","(mode === 'practice'||pvp&&summit.infinite) ? '∞'");
  if(!solo||window.riderPort.overdrive){
    edit('const ARENA_KEYS=', 'const turbo=('+window.installTurbo.toString()+')('+window.installRaceTech.toString()+',summit);\nconst ARENA_KEYS=');
    edit("'CancelRush','CancelDrift','CancelAll'];","'CancelRush','CancelDrift','CancelAll','KeyK','Digit2','Digit3'];");
    edit('reverse=new Map(codes.map(k=>[bindings[k],k]));','reverse=new Map(codes.map(k=>[bindings[k],k]));turbo.bind(reverse);');
    edit('enabled&&valid(key)?reverse.get(key):key','enabled&&valid(key)?(reverse.get(key)||turbo.key(key)):key');
    edit('const inputSources=new Map([',"const inputSources=new Map(['KeyK','Digit2','Digit3',");
    edit('function driverPress(c,code){',"function driverPress(c,code){if(code==='KeyK'){turbo.press(c);return}summit.input(c,code);turbo.tech.input(c,code);");
    edit('keys.delete(code);arena?.release(code,cancelled);',"if(code==='Digit2'&&!pvp)summit.release(A,cancelled);if(code==='KeyK'&&!pvp)turbo.release(A,cancelled);keys.delete(code);arena?.release(code,cancelled);");
    edit('function clearInputSources(){','function clearInputSources(){if(!pvp&&turbo.enabled){turbo.release(A,true);summit.release(A,true)}');
    edit('function physics() {','function physics() {summit.step();turbo.step();');
    edit('c.en = min(100, c.en + 8 * gained);',"c.en = min(100, c.en + 8 * gained);turbo.reward(c,10,'漂移');turbo.tech.drift(c);");
    edit('if (c.faceTime > 0) steer = max(steer, 3.6);','if (c.faceTime > 0) steer = max(steer, 3.6);if(turbo.enabled)steer*=turbo.steering(c,speed);if(turbo.tech.advanced())steer*=turbo.tech.steer(c,speed)*summit.factor(c,speed);');
    edit('} else if (c.ult <= 0) c.v.multiplyScalar(Math.exp(-dt * (c.drive ? 0.49 : 1.55)));',
      'if(turbo.enabled){turbo.apply(c,f,pace,act,dt);turbo.tech.apply(c,f,act,dt)}\n  } else if (c.ult <= 0) c.v.multiplyScalar(Math.exp(-dt * (c.drive ? 0.49 : 1.55)));');
    edit('const lifeA=A.hp,lifeB=B.hp;',`const lifeA=A.hp,lifeB=B.hp;
    summit.before(A,B,n,relative);const nxImpulse=turbo.enabled?[
      turbo.impact(A,a,n,relative,riposte===A,resolved?.kind==='brace'&&bu&&A.cell),
      turbo.impact(B,b,neg,relative,riposte===B,resolved?.kind==='brace'&&au&&B.cell)]:null;`);
    edit('let tangent = c.v.clone().addScaledVector(dir, -c.v.dot(dir));','if(nxImpulse&&!big)push*=nxImpulse[1-c.id];if(turbo.tech.advanced()&&!big&&!resolved)[push,damage]=turbo.tech.changeHit(c,dir,push,damage);[push,damage]=summit.impact(c,cars[1-c.id],push,damage);\n    let tangent = c.v.clone().addScaledVector(dir, -c.v.dot(dir));');
    edit('knock(B, b, a, neg, -advantage, bu, au);','knock(B, b, a, neg, -advantage, bu, au);turbo.tech.collision(A,B,n,lifeA,lifeB,!big&&!resolved);summit.collide(A,B);');
    edit('if (steer) steer.rotation.y = c.turn * 0.29*idle;\n  });','if (steer) steer.rotation.y = c.turn * 0.29*idle;\n  });\n  turbo.tech.predict(c,m,dt);');
    edit('camera.fov = fov;','camera.fov = optics31.lens(fov,turbo.lens(),dt,snap);');
    edit('const [ex, ey, ez] = m.exhaust;','const [ex, ey, ez] = m.exhaust;const nxLevel=preview?0:turbo.intensity(c);');
    edit('len = jet * (0.89 + 0.11 * sin(60 * realT));','len = (nxLevel?[0,2.45,2.7,3.6][nxLevel]:jet)*(0.89+0.11*sin(60*realT));if(turbo.enabled||j.userData.stockTint)turbo.tint(c,j);');
    edit('if (jet > 0.28)','if (jet > 0.28||nxLevel)');
    edit('if (((c.skid || c.pivotLeft) && load > 0.24) || turnArc>.1 || c.rim?.step>=1) {','if ((nxLevel&&c.speed>22&&abs(c.turn)>.42)||((c.skid || c.pivotLeft) && load > 0.24) || turnArc>.1 || c.rim?.step>=1) {');
    edit('sound.engine(vehicle.speed,bladeRate(vehicle),','sound.engine(vehicle.speed,bladeRate(vehicle)+turbo.intensity(vehicle)*.12,');
    edit('steelContact.step(dt);','steelContact.step(dt);turbo.view(dt);summit.hud(dt);');
  }
  if(!solo||window.riderPort.overdrive){
    edit('const traction = drift ? 1.97 : c.boost > 0 ? 11.4 : 9.8;', 'const traction=(drift?1.97:c.boost>0?11.4:9.8)*(summit.active()?summit.of(c).grip:1);');
    edit('dt * force * motorPower(c) * accel', 'dt * force * (summit.active()?summit.power(c):1) * motorPower(c) * accel');
    edit('dt * friction));','dt * friction*(summit.active()&&accel>0?summit.power(c)/summit.of(c).top:1)));');
    edit('speed > 25.8*pace*','speed > 25.8*pace*(summit.active()?summit.of(c).top:1)*');
    edit('return ai(c, o, dt);','return summit.tactics(c,o,ai(c,o,dt));');
    edit('function installSummit(catalog){','function installSummit(catalog){const visuals=('+window.riderFX.toString()+');');
  }
  edit("for(let j=0;j<2;j++) markers[j].classList.toggle", "while(markers.length<summit.rules.wins)$(id).append(markers[0].cloneNode());for(let j=0;j<markers.length;j++)markers[j].hidden=j>=summit.rules.wins;for(let j=0;j<summit.rules.wins;j++) markers[j].classList.toggle");
  edit("levelNames[config.level]+' AI'","summit.active()?summit.aiLabel:levelNames[config.level]+' AI'");
  if(solo){
    edit('</head>',`<link rel="icon" href="data:,"><style>
      #tools #changeMode{display:inline-flex;align-items:center;gap:.55em;width:auto;padding:0 1.05em;border-radius:2em;color:#ffdda1;border-color:#ffda9380}
      #changeMode span{font-size:.85em;font-weight:bold}
      @media(max-width:450px){#home .brand{display:none}}
    </style></head>`);
    edit('<div id="tools" class="row" hidden>',`<div id="tools" class="row" hidden>
      <button class="icon" id="changeMode" type="button" title="回到大厅，可创建房间或加入好友"><span>‹　切换模式</span></button>`);
    edit('window.ready = 1;',`window.ready = 1;
      document.getElementById('changeMode').onclick=()=>parent.riderPort.finish('已返回大厅，可直接切换模式。');
      parent.riderPort.ready();if(parent.riderPort.preview)window.setTimeout(()=>$('inspect').click(),120);`);
    edit('function problem(t){',`function problem(t){
      if(!window.ready){parent.riderPort.finish(String(t));return;}`);
    edit('onclick="location.reload()" id="reload" hidden>重新加载','onclick="parent.riderPort.finish()" id="reload" hidden>返回大厅');
    return html;
  }
  edit('const arena=null,accountDesk=null;','let arena=null;const accountDesk=null;');
  edit('if(arena)text(\'roomStage\',venueNames[venueId]);','');
  edit('const opening=pvp?series.rounds.length===0:', 'const opening=pvp?false:');
  edit("if (pvp?.pads) {\n    finish={winner,label,record:roundRecord(winner,label)};\n    state='finish';\n    return;\n  }","if(pvp?.pads && !pvp.confirmed){arena.report(winner,label);return;}");
  edit('if(pvp && live())arena.advance();','if(pvp)arena.advance();');

  edit('ox = touch && W<770 ? -.225 : -.18;', 'ox = arena?.visible()?clamp(254/W,.145,.26):touch && W<770 ? -.225 : -.18; if(arena?.visible()){fov*=W<920?1.28:1.145;}');
  edit('oy = H<=740 ? 0.13 : 0.085;', 'oy = arena?.visible()?.28:(H<=740 ? 0.13 : 0.085);');
  edit('window.ready = 1;', 'window.ready = 1;\n  arena=window.installRiderRoom();');
  edit('</head>',(remote?'<style>'+read('room.css')+'</style>':'<link rel="stylesheet" href="./room.css">')+'<link rel="icon" href="data:,"></head>');
  edit('<script>\nfunction problem(t)',read('panel.html')+(remote?'<script>window.RRlocalFile=true;'+read('room.js')+'</script>':'<script src="./room.js"></script>')+'<script>\nfunction problem(t)');
  edit('<title>骑刃王 · 非官方同人免费试玩 · 单机版</title>','<title>骑刃王 · 好友对战 | 非官方个人试玩</title>');
  return html;
}
if(typeof module!=='undefined')module.exports=patchRider;
