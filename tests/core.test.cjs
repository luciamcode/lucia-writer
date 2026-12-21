const {test}=require("node:test"), assert=require("node:assert/strict"),LW=require("../www/core.js");
test("拡張機能 JSON 往復",()=>{const xs=LW.parseExtensions(LW.exportExtensions(LW.templates));assert.deepEqual(xs.map(x=>[x.name,x.code]),LW.templates.map(x=>[x.name,x.code]));assert.notEqual(xs[0].id,LW.templates[0].id)});
test("不正なフォーマット・上限",()=>{assert.throws(()=>LW.parseExtensions('{}'));assert.throws(()=>LW.validateExtension({name:"",code:"x"}));assert.throws(()=>LW.validateExtension({name:"x",code:"x".repeat(50001)}))});
test("ファイル名",()=>{assert.equal(LW.fileName("櫻陽.txt","md"),"櫻陽.md");assert.equal(LW.fileName("a/b?","txt"),"a_b_.txt")});
