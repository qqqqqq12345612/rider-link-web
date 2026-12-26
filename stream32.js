'use strict';
// Immutable, content-addressed r10 assets. No file picker, local handle or
// service worker is needed. Both seats load their own verified copy.
async function openRiderStream(t) {
 const controller=new AbortController();
 t.releaseWeb=()=>controller.abort();
 const base=new URL('play/r10/',location.href);
 let transferred=0;
 const progress=()=>{
   if(t!==task||t.visible||t.webReady)return;
   el('progress').textContent='正在加载启动资源　'+(transferred/1048576).toFixed(1)+' MB';
   el('wait').style.setProperty('--loaded',Math.min(.38,.15+.23*transferred/6000000));
 };
 async function fetchPart(name,size,check){
   for(let attempt=0;attempt<3;attempt++){
     guard(t);
     const abort=new AbortController();
     const stop=()=>abort.abort();
     controller.signal.addEventListener('abort',stop,{once:true});
     let timer;
     const reset=()=>{clearTimeout(timer);timer=setTimeout(stop,35000)};
     try{
       reset();
       const r=await fetch(new URL(name,base),{signal:abort.signal,cache:attempt?'reload':'force-cache',credentials:'omit',referrerPolicy:'no-referrer'});
       if(!r.ok)throw Error('HTTP '+r.status);
       let raw;
       if(size&&r.body){
         const reader=r.body.getReader();raw=new Uint8Array(size);
         let at=0;
         while(true){
           const {done,value}=await reader.read();
           if(done)break;
           reset();
           if(at+value.length>size)throw Error('size');
           raw.set(value,at);at+=value.length;transferred+=value.length;progress();
         }
         if(at!==size)throw Error('size');
       }else raw=new Uint8Array(await r.arrayBuffer());
       clearTimeout(timer);
       const result=await check(raw);guard(t);return result;
     }catch(e){
       stop();guard(t);
       if(attempt===2)throw Error('游戏资源加载失败，请检查网络并重试。');
       if(!t.visible&&!t.webReady)el('progress').textContent='正在重试加载…';
       await nap(450*(attempt+1));
     }finally{clearTimeout(timer);controller.signal.removeEventListener('abort',stop)}
   }
 }
 if(typeof DecompressionStream!=='function'||!crypto.subtle)throw Error('请使用新版 Edge、Chrome 或 Safari 打开游戏网址。');
 const meta=await fetchPart('index.json',0,raw=>{
   const obj=JSON.parse(text(raw));
   if(obj[':first']?.[0]!==t.spec.top||obj[':last']?.[0]!==t.spec.tail)throw Error('version');
   return obj;
 });
 return key=>{
   if(!Object.hasOwn(meta,key))throw Error('未知游戏资源。');
   const [digest,bytes,stored]=meta[key];
   if(!/^[0-9a-f]{64}$/.test(digest)||!(stored>0&&stored<=33554432))throw Error('资源清单异常。');
   return fetchPart(digest.slice(0,24)+'.bin',stored,async raw=>{
     let value=raw;
     if(key.startsWith(':')){
       const stream=new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'));
       value=new Uint8Array(await new Response(stream).arrayBuffer());
     }
     if(value.length!==bytes)throw Error('length');
     await verifyBytes(value,digest);
     return value;
   });
 };
}
