"use strict";
const $=id=>document.getElementById(id), text=$("text"), title=$("title"), status=$("status");
const KEY="lucia-writer-v1";
let state={title:"無題.txt",text:"",theme:matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light",extensions:LW.templates.map(x=>({...x}))};
let loadError=false;
try{const raw=localStorage.getItem(KEY);if(raw){const s=JSON.parse(raw);if(typeof s.text!=="string"||s.text.length>LW.MAX_TEXT||typeof s.title!=="string"||!Array.isArray(s.extensions))throw Error("invalid");state={title:s.title,text:s.text,theme:s.theme==="dark"?"dark":"light",extensions:s.extensions.slice(0,LW.MAX_EXT).map(x=>({...LW.validateExtension(x),id:typeof x.id==="string"?x.id:LW.uid()}))}}}catch{loadError=true}
let lastUndo=null, editing=null, pending=null, running=false, scope=null;
function say(msg){status.textContent=msg}
function persist(msg="端末に自動保存済み"){try{localStorage.setItem(KEY,JSON.stringify(state));say(msg);return true}catch{say("自動保存に失敗。外部ファイルへ保存してね。");return false}}
function updateCount(){$("count").textContent=Array.from(text.value).length.toLocaleString("ja-JP")+" 字"}
function syncDraft(){state.title=title.value;state.text=text.value;updateCount();return persist()}
function setTheme(){document.documentElement.dataset.theme=state.theme;$("theme").textContent=state.theme==="dark"?"ライト":"ダーク"}
title.value=state.title;text.value=state.text;text.maxLength=LW.MAX_TEXT;setTheme();updateCount();
say(loadError?"保存データを読み込めませんでした。":"端末内・オフライン");
text.addEventListener("input",()=>{lastUndo=null;$("undo").disabled=true;syncDraft()});
title.addEventListener("input",syncDraft);
$("theme").onclick=()=>{state.theme=state.theme==="dark"?"light":"dark";setTheme();persist()};
function switchTab(id){for(const key of ["edit","ext","help"]){$(key).hidden=key!==id;const tab=$("tab-"+key);tab.classList.toggle("active",key===id);if(key===id)tab.setAttribute("aria-current","page");else tab.removeAttribute("aria-current")}if(id==="ext")renderExtensions()}
for(const key of ["edit","ext","help"])$("tab-"+key).onclick=()=>switchTab(key);
function replaceDraft(name,content){title.value=name;text.value=content;lastUndo=null;$("undo").disabled=true;syncDraft();switchTab("edit")}
$("new").onclick=()=>{if(!text.value||confirm("現在の原稿を消して新規作成する？ 必要な場合は先に保存してね。"))replaceDraft("無題.txt","")};
function plugin(){const p=globalThis.Capacitor;return p?.isNativePlatform?.()?p.Plugins?.LocalFiles:null}
async function saveFile(name,content,mime){try{const p=plugin();if(p){const r=await p.save({name,content,mime});say(r.cancelled?"保存を取り消しました": "ファイルを保存しました");return}if(globalThis.Capacitor?.isNativePlatform?.())throw Error("Androidファイル連携が利用できません");const url=URL.createObjectURL(new Blob([content],{type:mime+";charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);say("ファイルのダウンロードを開始しました")}catch(e){say("保存できません: "+String(e.message||e))}}
$("export-txt").onclick=()=>saveFile(LW.fileName(title.value,"txt"),text.value,"text/plain");
$("export-md").onclick=()=>saveFile(LW.fileName(title.value,"md"),text.value,"text/markdown");
async function browserRead(input,handler){const f=input.files?.[0];input.value="";if(!f)return;try{if(f.size>6000000)throw Error("ファイルが大きすぎます");await handler(f.name,new TextDecoder("utf-8",{fatal:true}).decode(await f.arrayBuffer()))}catch(e){say("読込失敗: "+String(e.message||e))}}
async function openFile(kind,handler){try{const p=plugin();if(p){const r=await p.open({kind});if(!r.cancelled)await handler(r.name,r.content);return}if(globalThis.Capacitor?.isNativePlatform?.())throw Error("Androidファイル連携が利用できません");$(kind==="extensions"?"ext-file":"file").click()}catch(e){say("読込失敗: "+String(e.message||e))}}
function importDraft(name,content){if(content.length>LW.MAX_TEXT)throw Error("原稿は100万UTF-16単位までです");if(text.value&&!confirm("現在の原稿を置き換える？"))return;replaceDraft(name,content.replace(/^\uFEFF/,""))}
$("open").onclick=()=>openFile("draft",importDraft);$("file").onchange=()=>browserRead($("file"),importDraft);
function button(label,fn,primary=false){const b=document.createElement("button");b.textContent=label;b.onclick=fn;if(primary)b.className="primary";return b}
function renderExtensions(){const container=$("extensions");container.replaceChildren();if(!state.extensions.length){const p=document.createElement("p");p.textContent="まだ拡張機能がありません。";container.append(p)}for(const x of state.extensions){const box=document.createElement("div");box.className="extension";const name=document.createElement("strong");name.textContent=x.name;const actions=document.createElement("div");actions.className="toolbar";actions.append(button("実行",()=>{switchTab("edit");chooseScope();run(x)},true),button("編集",()=>editExtension(x)),button("JS保存",()=>saveFile(LW.fileName(x.name,"js"),x.code,"text/javascript")),button("削除",()=>{if(confirm(x.name+" を削除する？")){state.extensions=state.extensions.filter(y=>y.id!==x.id);if(editing===x.id)closeForm();persist();renderExtensions()}}));box.append(name,actions);container.append(box)}}
function editExtension(x){editing=x?.id||null;$("ext-form").hidden=false;$("form-heading").textContent=x?"拡張機能の編集":"新しい拡張機能";$("ext-name").value=x?.name||"";$("ext-code").value=x?.code||'function run(text) {\n  return text;\n}';$("ext-name").focus()}
function closeForm(){$("ext-form").hidden=true;editing=null}
$("add").onclick=()=>editExtension(null);$("cancel-ext").onclick=closeForm;
$("save-ext").onclick=()=>{try{const x=LW.validateExtension({name:$("ext-name").value,code:$("ext-code").value});if(editing){const i=state.extensions.findIndex(y=>y.id===editing);if(i<0)throw Error("拡張機能が見つかりません");state.extensions[i]={...x,id:editing}}else {if(state.extensions.length>=LW.MAX_EXT)throw Error("登録上限は100件です");state.extensions.push(x)}closeForm();persist("拡張機能を登録しました");renderExtensions()}catch(e){say(e.message);alert(e.message)}};
$("export-ext").onclick=()=>saveFile("lucia-extensions.json",LW.exportExtensions(state.extensions),"application/json");
function importExtensions(name,raw){const items=/\.js$/i.test(name)?[LW.validateExtension({name:name.replace(/\.js$/i,""),code:raw})]:LW.parseExtensions(raw);if(state.extensions.length+items.length>LW.MAX_EXT)throw Error("登録上限は100件です");if(!items.length)return;if(!confirm(items.length+" 件の拡張機能を追加する？ 信頼できるコードだけ登録してね。"))return;state.extensions.push(...items);persist(items.length+" 件を読み込みました");renderExtensions()}
$("import-ext").onclick=()=>openFile("extensions",importExtensions);$("ext-file").onchange=()=>browserRead($("ext-file"),importExtensions);
function chooseScope(){let start=text.selectionStart,end=text.selectionEnd;if(start===end){start=0;end=text.value.length}scope={start,end,original:text.value,input:text.value.slice(start,end)}}
$("quick").onclick=()=>{if(running)return;chooseScope();$("scope").textContent=(scope.start===0&&scope.end===scope.original.length?"原稿全体":"選択範囲")+"（"+Array.from(scope.input).length+" 字）";$("choices").replaceChildren(...state.extensions.map(x=>button(x.name,()=>{$("choose").close();run(x)})));if(!state.extensions.length)$("choices").textContent="拡張機能を登録してね。";$("choose").showModal()};
$("close-choose").onclick=()=>$("choose").close();
function run(x){if(running)return;if(!scope)chooseScope();running=true;$("quick").disabled=true;const id=LW.uid();pending={id,scope:{...scope},name:x.name};say("実行中… "+x.name);const frame=$("runner");pending.timer=setTimeout(()=>finish({ok:false,error:"実行環境が応答しませんでした。"}),4500);frame.contentWindow.postMessage({type:"run",id,code:x.code,text:scope.input},"*")}
addEventListener("message",e=>{if(e.source!==$("runner").contentWindow||e.origin!=="null"||!pending||e.data?.type!=="result"||e.data.id!==pending.id)return;finish(e.data)});
let preview=null;
function finish(data){const p=pending;if(!p)return;clearTimeout(p.timer);pending=null;running=false;$("quick").disabled=false;if(!data.ok||typeof data.text!=="string"){say("変換失敗: "+String(data.error||"不正な結果"));return}if(data.text.length+p.scope.original.length-p.scope.input.length>LW.MAX_TEXT){say("変換結果が長すぎます");return}preview={...p.scope,result:data.text};$("preview-info").textContent=p.name+"　"+Array.from(p.scope.input).length+" → "+Array.from(data.text).length+" 字";$("result").value=data.text;$("preview").showModal();say("変換結果を確認してね")}
$("apply").onclick=()=>{if(!preview)return;if(text.value!==preview.original){$("preview").close();say("原稿が変更されたので変換を中止しました");return}lastUndo={before:text.value,after:preview.original.slice(0,preview.start)+preview.result+preview.original.slice(preview.end)};text.value=lastUndo.after;text.setSelectionRange(preview.start,preview.start+preview.result.length);$("undo").disabled=false;$("preview").close();if(syncDraft())say("変換を反映・自動保存しました")};
$("cancel-preview").onclick=()=>{$("preview").close();say("変換を取り消しました")};
$("undo").onclick=()=>{if(lastUndo&&text.value===lastUndo.after){text.value=lastUndo.before;lastUndo=null;$("undo").disabled=true;syncDraft()}};
renderExtensions();
