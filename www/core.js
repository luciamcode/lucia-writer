(function(root){
  "use strict";
  const MAX_TEXT=1000000, MAX_CODE=50000, MAX_EXT=100;
  const templates=[
    {id:"sample-ellipsis",name:"三点リーダーを統一",code:'function run(text) {\n  return text.replace(/…+/g, "……");\n}'},
    {id:"sample-trim",name:"行末の空白を除去",code:'function run(text) {\n  return text.replace(/[ \\t]+(?=\\r?$)/gm, "");\n}'},
    {id:"sample-blank",name:"連続する空行を整理",code:'function run(text) {\n  return text.replace(/(?:\\r?\\n){3,}/g, "\\n\\n");\n}'}
  ];
  function uid(){return globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2)}
  function validateExtension(x){if(!x||typeof x.name!=="string"||!x.name.trim()||x.name.length>100||typeof x.code!=="string"||!x.code.trim()||x.code.length>MAX_CODE)throw Error("拡張機能の名前またはコードが不正です。");return {id:uid(),name:x.name.trim(),code:x.code}}
  function parseExtensions(raw){let obj=JSON.parse(raw);if(obj?.format!=="lucia-writer-extensions"||obj.version!==1||!Array.isArray(obj.extensions)||obj.extensions.length>MAX_EXT)throw Error("対応していない拡張機能ファイルです。");return obj.extensions.map(validateExtension)}
  function exportExtensions(list){return JSON.stringify({format:"lucia-writer-extensions",version:1,extensions:list.map(({name,code})=>({name,code}))},null,2)}
  function fileName(name,ext){return ((name||"無題").replace(/[\\/:*?"<>|\u0000-\u001f]/g,"_").replace(/\.(txt|md|markdown)$/i,"").trim()||"無題").slice(0,140)+"."+ext}
  const api={MAX_TEXT,MAX_CODE,MAX_EXT,templates,uid,validateExtension,parseExtensions,exportExtensions,fileName};if(typeof module==="object")module.exports=api;else root.LW=api;
})(globalThis);
