const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),ts=require('typescript');
const js=ts.transpileModule(fs.readFileSync(__dirname+'/../src/utils/auth.web.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
async function scenario(status=0,pending=true){
 const data=new Map(pending?[['iq_mobile_tg_pending','student-session']]:[]);let calls=0,token=null;
 class ApiError extends Error{constructor(status){super('test');this.status=status}}
 const exports={};const api={tgCheck:async id=>{assert.equal(id,'student-session');calls++;await new Promise(r=>setTimeout(r,5));if(status)throw new ApiError(status);return {status:'ok',access_token:'student-token'}}};
 vm.runInNewContext(js,{exports,require:()=>({api,ApiError,setToken:async t=>token=t}),process:{env:{}},window:{setTimeout,clearTimeout,localStorage:{getItem:k=>data.get(k),removeItem:k=>data.delete(k)}}});
 const result=await Promise.all([exports.resumePendingTelegramLogin(),exports.resumePendingTelegramLogin()]);
 assert.equal(calls,pending?1:0);assert.equal(result[0],pending&&!status);assert.equal(token,pending&&!status?'student-token':null);
 assert.equal(data.has('iq_mobile_tg_pending'),pending&&!!status&&![403,404,410].includes(status));
}
(async()=>{for(const status of [0,403,404,410,500])await scenario(status);await scenario(0,false);console.log('PASS Safari pending session resumes once, no new login, transient retry, expired cleanup')})().catch(e=>{console.error(e);process.exitCode=1});
