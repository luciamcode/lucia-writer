"use strict";
// The opaque-origin iframe only relays messages. User code never runs in this frame.
const workerSource = `
"use strict";
const emit = self.postMessage.bind(self);
self.onmessage = async ({data:{code,text}}) => {
  try {
    const execute = new Function("input", '"use strict";\\n' + code + '\\nif(typeof run !== "function") throw Error("run(text) がありません"); return run(input);');
    const out = await execute(text);
    if(typeof out !== "string") throw Error("戻り値は文字列にしてください");
    if(out.length > 1000000) throw Error("結果が長すぎます");
    emit({ok:true, text:out});
  } catch(e) { emit({ok:false, error:String(e?.message || e).slice(0,500)}); }
};
`;
let active=null;
function stop(){if(active){clearTimeout(active.timer);active.worker.terminate();URL.revokeObjectURL(active.url);active=null}}
addEventListener("message", e=>{
  if(e.source!==parent || e.data?.type!=="run")return;
  const {id,code,text}=e.data;
  if(typeof id!=="string" || typeof code!=="string" || typeof text!=="string" || code.length>50000 || text.length>1000000)return;
  stop();
  const reply=data=>{stop();parent.postMessage({type:"result",id,...data},"*")};
  try{
    const url=URL.createObjectURL(new Blob([workerSource],{type:"text/javascript"}));
    let worker;try{worker=new Worker(url)}catch(err){URL.revokeObjectURL(url);throw err}
    active={worker,url,timer:setTimeout(()=>reply({ok:false,error:"実行時間が3秒を超えました。"}),3000)};
    worker.onmessage=({data})=>{if(data?.ok===true && typeof data.text==="string" && data.text.length<=1000000)reply({ok:true,text:data.text});else reply({ok:false,error:typeof data?.error==="string"?data.error.slice(0,500):"不正な実行結果"})};
    worker.onerror=()=>reply({ok:false,error:"拡張機能の実行に失敗しました。"});
    worker.postMessage({code,text});
  }catch(err){reply({ok:false,error:String(err.message||err)})}
});
