'use strict';
// Store only a read-only file reference. Opening it is deferred until the user starts a game.
function gameLibrary({el,say,validate}){
 const local=window.riderPrivate;
 const supported=!local&&typeof window.showOpenFilePicker==='function'&&window.isSecureContext;
 let handle=null,file=null,guest=false,busy=false;
 function record(action,value){
   return new Promise((resolve,reject)=>{
     const req=indexedDB.open('rider-link-web-local',1);
     req.onupgradeneeded=()=>req.result.createObjectStore('sources');
     req.onerror=req.onblocked=()=>reject(Error('无法打开本机文件记录。'));
     req.onsuccess=()=>{
       const db=req.result;
       try{
         const tx=db.transaction('sources',action==='get'?'readonly':'readwrite');
         const store=tx.objectStore('sources');
         const op=action==='put'?store.put(value,'r10'):store[action]('r10');
         tx.oncomplete=()=>resolve(op.result);
         tx.onabort=()=>reject(tx.error);
       }catch(e){reject(e)}
       finally{db.close()}
     };
   });
 }
 function render(){
   el('included').hidden=!local;el('source').hidden=!!local;
   if(local)return;
   const name=handle?.name||file?.name;
   el('start').disabled=el('pick').disabled=el('once').disabled=el('forget').disabled=busy;
   el('fileTitle').textContent=handle?'已记住本机原版':file?'本次使用的原版':guest?'本机游戏 · 可跳过':'本机游戏 · r10 网页版';
   el('chosen').textContent=name||(guest?'从房主按需读取':'选择原版 HTML');
   el('browse').textContent=name?'更换':supported?'选择并记住':'浏览…';
   el('forget').hidden=!name;
   el('forget').textContent=handle?'忘记此文件':'取消选择';
   el('once').hidden=!supported||!!name;
   el('where').textContent=handle?'直接开始即可。如浏览器询问文件读取权限，请点「允许」。':
      file?'本次打开有效，切换模式时无需重选。':
      guest?'有同版原文件时，选择它可缩短等待时间。':
      supported?'首次选择或拖入约 389 MB 的 r10 单机 HTML。浏览器只记住文件引用，无需重复选择。':
      '选择约 389 MB 的 r10 单机 HTML。可用桌面版 Edge 或 Chrome 记住文件。';
 }
 function lock(on){busy=on;render()}
 async function restore(){
   if(!supported)return render();
   lock(true);
   try{
     const saved=await Promise.race([record('get'),new Promise(resolve=>setTimeout(resolve,2500))]);
     if(saved?.kind==='file'&&typeof saved.getFile==='function')handle=saved;
   }catch{}
   finally{lock(false)}
 }
 function checkSize(f){
   if(f.size!==408199283)throw Error('请选择 r10 原版单机 HTML（约 389 MB）。');
 }
 async function choose(f,h){
   if(!f||busy)return;
   say('');lock(true);
   try{
     checkSize(f);
     if(h){
       await validate(f);
       try{await record('put',h);handle=h;file=null}
       catch{file=f;handle=null;say('浏览器无法记住文件，本次仍可使用。')}
     }else{
       if(handle)await record('delete');
       handle=null;file=f;
     }
   }catch(e){say(e.message||'读取失败，请重新选择原版文件。')}
   finally{lock(false)}
 }
 el('pick').onclick=async()=>{
   if(!supported)return el('game').click();
   try{
     const [h]=await window.showOpenFilePicker({id:'rider-r10',multiple:false,types:[{description:'r10 原版单机网页',accept:{'text/html':['.html']}}]});
     await choose(await h.getFile(),h);
   }catch(e){
     if(e.name!=='AbortError'){
       say('浏览器暂时无法记住文件，请选择「仅本次使用」。');
       el('once').hidden=false;
     }
   }
 };
 const picker=el('pick');
 picker.ondragover=e=>{e.preventDefault();e.dataTransfer.dropEffect='copy';picker.classList.add('over')};
 picker.ondragleave=()=>picker.classList.remove('over');
 picker.ondrop=async e=>{
   e.preventDefault();picker.classList.remove('over');
   const item=e.dataTransfer.items[0],f=e.dataTransfer.files[0];
   if(!f||busy)return;
   let h;
   if(supported)try{h=await item.getAsFileSystemHandle()}catch{}
   await choose(f,h?.kind==='file'?h:null);
 };
 el('once').onclick=()=>el('game').click();
 el('game').onchange=()=>{
   const f=el('game').files[0];el('game').value='';choose(f,null);
 };
 el('forget').onclick=async()=>{
   lock(true);
   try{
     if(handle)await record('delete');
     file=handle=null;say('已取消选择，电脑上的文件仍然保留。');
   }catch{say('无法清除记录，请重新打开网页后再试。')}
   finally{lock(false)}
 };
 restore();
 return {
   render(asGuest){guest=asGuest;render()},
   async open(asGuest){
     if(local)return local;
     if(!handle)return file;
     try{
       const options={mode:'read'};
       const permission=asGuest?await handle.queryPermission(options):await handle.requestPermission(options);
       if(permission!=='granted'){
         if(asGuest)return null;
         throw Error('需要读取权限。');
       }
       const current=await handle.getFile();
       checkSize(current);
       return current;
     }catch{
       if(asGuest)return null;
       throw Error('无法读取已记住的原版。请允许读取，或点击「更换」选择原文件。');
     }
   }
 };
}
