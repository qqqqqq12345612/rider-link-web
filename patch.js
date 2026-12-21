function patchRider(html,read,remote=false){
  function edit(a,b){if(html.indexOf(a)<0||html.indexOf(a)!==html.lastIndexOf(a))throw Error('无法适配 '+a);html=html.replace(a,()=>b)}
  const st=html.indexOf('async function readEmbeddedMedia(');
  const en=html.indexOf('// Progressive fallbacks',st);
  if(st<0||en<0)throw Error('媒体加载器版本不匹配');
  html=html.slice(0,st)+('function readEmbeddedMedia(p,o={}){return '+(remote?'parent.riderPort.read(p,o)':'fetch(p,o)')+'}\n')+html.slice(en);
  edit('const arena=null,accountDesk=null;','let arena=null;const accountDesk=null;');
  edit('if(arena)text(\'roomStage\',venueNames[venueId]);','');
  edit('const opening=pvp?series.rounds.length===0:', 'const opening=pvp?false:');
  edit("if (pvp?.pads) {\n    finish={winner,label,record:roundRecord(winner,label)};\n    state='finish';\n    return;\n  }","if(pvp?.pads && !pvp.confirmed){arena.report(winner,label);return;}");
  edit('if(pvp && live())arena.advance();','if(pvp)arena.advance();');
  edit('return {startup,background,needCars,competition,play,', 'return {preview:bodies,startup,background,needCars,competition,play,');
  edit('ox = touch && W<770 ? -.225 : -.18;', 'ox = arena?.visible()?clamp(254/W,.145,.26):touch && W<770 ? -.225 : -.18; if(arena?.visible()){fov*=W<920?1.28:1.145;}');
  edit('oy = H<=740 ? 0.13 : 0.085;', 'oy = arena?.visible()?.28:(H<=740 ? 0.13 : 0.085);');
  edit('const saved=localStorage.getItem(graphicsKey);','const saved=String(parent.riderPort.level);');
  edit('window.ready = 1;', 'window.ready = 1;\n  arena=window.installRiderRoom();');
  edit('</head>',(remote?'<style>'+read('room.css')+'</style>':'<link rel="stylesheet" href="./room.css">')+'<link rel="icon" href="data:,"></head>');
  edit('<script>\nfunction problem(t)',read('panel.html')+(remote?'<script>window.RRlocalFile=true;'+read('room.js')+'</script>':'<script src="./room.js"></script>')+'<script>\nfunction problem(t)');
  edit('<title>骑刃王 · 非官方同人免费试玩 · 单机版</title>','<title>骑刃王 · 好友对战 | 非官方个人试玩</title>');
  return html;
}
if(typeof module!=='undefined')module.exports=patchRider;
